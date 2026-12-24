import type {TimingSamples} from './generationTimingStore.js';
/**
 * AI 调用逻辑步骤（非 token 流）：给前端展示「正在做什么」的清单。
 * 只反映本系统真实编排节点，不假装模型内部思维链。
 *
 * 覆盖：对话生成 / 点选改 / 范围改 / 图片转原型 / 一键生成（需求·PRD·原型）
 */

import type { PrototypeGenerationMode } from "./prototypeGenerationMode.js";
import {
  DEFAULT_PROTOTYPE_GENERATION_MODE,
  generationModeLabel,
} from "./prototypeGenerationMode.js";

export type LogicStepStatus =
  | "pending"
  | "running"
  | "done"
  | "skipped"
  | "error";

export type LogicStep = {
  id: string;
  label: string;
  detail?: string;
  status: LogicStepStatus;
  elapsedMs?: number;
  etaMs?: number;
};

export type LogicStepSeed = {
  id: string;
  label: string;
  detail?: string;
};

export type LogicPlan = {
  title: string;
  steps: LogicStepSeed[];
};

/** SSE：整份步骤清单（可多次推送，前端以最新为准） */
export function logicEvent(steps: LogicStep[], title?: string) {
  return {
    type: "logic" as const,
    title: title || "处理步骤",
    steps,
  };
}

/** 根据步骤状态估算进度百分比（弹窗进度条用） */
export function percentFromLogicSteps(steps: LogicStep[]): number {
  if (!steps.length) return 0;
  const weight: Record<LogicStepStatus, number> = {
    pending: 0,
    running: 0.45,
    done: 1,
    skipped: 1,
    error: 1,
  };
  const sum = steps.reduce((acc, s) => acc + weight[s.status], 0);
  return Math.max(1, Math.min(99, Math.round((sum / steps.length) * 100)));
}

const phaseSamples=new Map<string,number[]>();

export function createLogicTracker(
  send: (payload: unknown) => void,
  seeds: LogicStepSeed[],
  opts?: { title?: string; now?: () => number; profile?: string; timingStore?: TimingSamples },
) {
  const title = opts?.title || "处理步骤";
  const steps: LogicStep[] = seeds.map((s) => ({
    id: s.id,
    label: s.label,
    detail: s.detail,
    status: "pending" as const,
  }));

  const now=opts?.now||Date.now;
  const started=new Map<string,number>();
  let previous='';
  const flush = () => {
    const time=now();
    for(const step of steps){
      if(step.status==='running'&&!started.has(step.id))started.set(step.id,time);
      if(step.status!=='running'&&started.has(step.id)){
        const duration=Math.max(0,time-started.get(step.id)!);
        step.elapsedMs=(step.elapsedMs||0)+duration;
        if(opts?.profile&&step.status==='done'){
          try{opts.timingStore?.record(opts.profile,step.id,duration);}catch{/* Metrics must never interrupt generation. */}
          const key=opts.profile+':'+step.id;const samples=phaseSamples.get(key)||[];phaseSamples.set(key,[...samples,duration].slice(-20));
          if(phaseSamples.size>500)phaseSamples.delete(phaseSamples.keys().next().value!);
        }
        started.delete(step.id);
      }
    }
    const event=logicEvent(steps.map(step=>{
      if(step.status!=='running')return {...step};
      const elapsed=Math.floor(Math.max(0,time-(started.get(step.id)??time))/1000)*1000;
      let samples=phaseSamples.get((opts?.profile||'')+':'+step.id)||[];
      if(opts?.profile&&opts.timingStore){try{samples=opts.timingStore.read(opts.profile,step.id);}catch{/* Use in-memory samples when storage is unavailable. */}}
      const median=samples.length>=3?[...samples].sort((a,b)=>a-b)[Math.floor(samples.length/2)]:undefined;
      return {...step,elapsedMs:(step.elapsedMs||0)+elapsed,...(median===undefined?{}:{etaMs:Math.max(0,median-elapsed)})};
    }),title);
    const signature=JSON.stringify(event);
    if(signature===previous)return;
    try {
      send(event);previous=signature;
    } catch {
      /* ignore */
    }
  };

  flush();

  const find = (id: string) => steps.find((s) => s.id === id);

  const api = {
    title,
    steps,
    flush,
    start(id: string, detail?: string) {
      if (!find(id)) return;
      for (const s of steps) {
        if (s.id === id) {
          s.status = "running";
          if (detail !== undefined) s.detail = detail;
        } else if (s.status === "running") {
          s.status = "done";
        }
      }
      flush();
    },
    done(id: string, detail?: string, elapsedMs?: number) {
      const s = find(id);
      if (!s) return;
      s.status = "done";
      if (elapsedMs !== undefined && Number.isFinite(elapsedMs) && elapsedMs >= 0) {
        s.elapsedMs = elapsedMs;
        started.delete(id);
      }
      if (detail !== undefined) s.detail = detail;
      flush();
    },
    skip(id: string, detail?: string) {
      const s = find(id);
      if (!s) return;
      s.status = "skipped";
      if (detail !== undefined) s.detail = detail;
      flush();
    },
    fail(id: string, detail?: string) {
      const s = find(id);
      if (!s) return;
      s.status = "error";
      if (detail !== undefined) s.detail = detail;
      flush();
    },
    failRunning(detail?: string) {
      for (const s of steps) {
        if (s.status === "running") {
          s.status = "error";
          if (detail !== undefined) s.detail = detail;
        }
      }
      flush();
    },
    doneMany(ids: string[]) {
      for (const id of ids) {
        const s = find(id);
        if (s && s.status !== "skipped" && s.status !== "error") {
          s.status = "done";
        }
      }
      flush();
    },
    /** 收尾：有产物才完成；无产物则进行中/保存步骤报错，其余 pending 跳过。 */
    settle(opts?: { saved?: boolean; saveDetail?: string }) {
      const explicitlyUnsaved = opts?.saved === false;
      for (const s of steps) {
        if (s.status === "running") {
          s.status = explicitlyUnsaved ? "error" : "done";
          if (explicitlyUnsaved && !s.detail) {
            s.detail = opts?.saveDetail || "未产出可保存内容";
          }
        } else if (s.status === "pending" && s.id !== "save") {
          s.status = "skipped";
          if (!s.detail) s.detail = "本轮未用到";
        }
      }
      const save = find("save");
      if (
        save &&
        (save.status === "pending" ||
          (explicitlyUnsaved && save.status === "done"))
      ) {
        save.status = explicitlyUnsaved ? "error" : "done";
        save.detail =
          opts?.saveDetail ||
          (opts?.saved ? "已保存" : "本轮无文档落库");
      }
      flush();
    },
  };

  return api;
}

export type LogicTracker = ReturnType<typeof createLogicTracker>;

function createTrackerFromPlan(
  send: (payload: unknown) => void,
  plan: LogicPlan,
): LogicTracker {
  return createLogicTracker(send, plan.steps, { title: plan.title });
}

// ——— 各流程步骤计划 ———

/** 点选局部改原型 */
function planPatch(opts: {
  changeTarget?: "prototype_only" | "prd_only" | "both" | null;
}): LogicPlan {
  const steps: LogicStepSeed[] = [
    { id: "parse", label: "解析点选区域与改动说明" },
    {
      id: "ai",
      label: "调用 AI 改写选中内容",
      detail: "只改点选范围，点选外不动",
    },
  ];
  if (opts.changeTarget !== "prd_only") {
    steps.push({
      id: "merge",
      label: "合并回现有原型",
      detail: "保留点选外页面与其它组件",
    });
  }
  if (opts.changeTarget !== "prototype_only") {
    steps.push({ id: "prd", label: "按章节同步 PRD（如有）" });
  }
  steps.push({ id: "save", label: "安全校验并保存" });
  return { title: "点选修改", steps };
}

/** 确认影响范围后改原型 / PRD */
function planScopedChange(opts: {
  generationMode: PrototypeGenerationMode;
  changeTarget?: "prototype_only" | "prd_only" | "both" | null;
}): LogicPlan {
  const mode = opts.generationMode;
  const modeLabel = generationModeLabel(mode);
  const target = opts.changeTarget || "both";
  const steps: LogicStepSeed[] = [
    { id: "digest", label: "查项目情况（原型及文档数据）" },
    { id: "scope", label: "确认修改范围" },
    { id: "mode", label: `确认生成模式：${modeLabel}` },
  ];

  if (target !== "prd_only") {
    if (mode === "library") {
      steps.push({
        id: "library",
        label: "匹配原型库页面",
        detail: "命中则基于库改造；未命中降级系统组件",
      });
    }
    if (mode === "free") {
      steps.push({ id: "ai", label: "调用 AI 改写原型 HTML" });
    } else {
      steps.push({
        id: "map",
        label: "将需求映射为系统组件",
        detail: "调用 AI · 查询 / 列表 / 操作 / 弹窗等",
      });
      steps.push({
        id: "free",
        label: "非组件区域用自由 HTML",
        detail: "系统组件目录盖不住时降级",
      });
      steps.push({ id: "merge", label: "合并组件与非组件内容" });
    }
    steps.push({
      id: "merge_scope",
      label: "只合并选定影响范围进现有原型",
    });
  } else {
    steps.push({ id: "ai", label: "调用 AI 改写 PRD 章节" });
  }

  if (target !== "prototype_only") {
    steps.push({ id: "prd_merge", label: "按影响范围合并 PRD 章节" });
  }
  steps.push({ id: "save", label: "安全校验并保存" });
  return { title: "按范围改动", steps };
}

/** 对话生成原型 */
function planChatPrototype(mode: PrototypeGenerationMode): LogicPlan {
  return { title: '生成原型', steps: [
    {id:'digest',label:'需求理解：读取当前上下文'},
    {id:'mode',label:`结构规划：${generationModeLabel(mode)}`},
    {id:mode==='free'?'ai':'map',label:mode==='free'?'生成页面 HTML':'生成页面结构 JSON'},
    {id:'interactions',label:'交互逻辑：解析与合并操作'},
    {id:'validate',label:'本地编译与安全校验'},
    {id:'save',label:'保存与回填'},
  ]};
}

/** 对话生成 PRD */
function planChatPrd(): LogicPlan {
  return {
    title: "生成 PRD",
    steps: [
      // [对话改版] 汇总步骤暂关闭
      // { id: "digest", label: "汇总需求清单 / 原型上下文" },
      { id: "ai", label: "调用 AI 撰写 PRD" },
      { id: "save", label: "保存 PRD 文档" },
    ],
  };
}

/** 对话：需求评审（不落库） */
function planChatPrdReview(): LogicPlan {
  return {
    title: "需求评审",
    steps: [
      // [对话改版] 汇总步骤暂关闭
      // { id: "digest", label: "读取当前 PRD / 需求清单" },
      { id: "ai", label: "按评审清单检查完整性" },
      { id: "report", label: "输出评审报告" },
    ],
  };
}

/** 对话整理需求分析 */
function planChatRequirements(hasImages?: boolean): LogicPlan {
  const steps: LogicStepSeed[] = [];
  if (hasImages) {
    steps.push({ id: "ocr", label: "查看参考图 / 识别图片内容" });
  }
  steps.push(
    // [对话改版] 汇总步骤暂关闭
    // { id: "digest", label: "汇总 Brief 与知识库引用" },
    { id: "ai", label: "调用 AI 整理需求分析" },
    { id: "save", label: "保存需求分析" },
  );
  return { title: "整理需求分析", steps };
}

/** 普通对话：不先走「汇总」步骤清单，直接等 AI 流式吐字 */
function planChatGeneral(hasImages?: boolean): LogicPlan {
  if (hasImages) {
    return {
      title: "对话",
      steps: [
        { id: "ocr", label: "查看参考图" },
        { id: "ai", label: "调用 AI 回复" },
      ],
    };
  }
  return {
    title: "对话",
    steps: [{ id: "ai", label: "调用 AI 回复" }],
  };
}

/** 根据对话意图构建步骤清单 */
export function buildChatLogicPlan(opts: {
  message: string;
  isPatch: boolean;
  skillKind: "requirements" | "prd" | "prototype" | "prd_review" | null;
  generationMode?: PrototypeGenerationMode | null;
  changeTarget?: "prototype_only" | "prd_only" | "both" | null;
  hasImages?: boolean;
}): LogicPlan {
  const mode = opts.generationMode || DEFAULT_PROTOTYPE_GENERATION_MODE;

  if (opts.isPatch) {
    if (opts.changeTarget === 'prd_only') return planPatch({changeTarget: opts.changeTarget});
    const plan = planChatPrototype('free');
    plan.title = '点选修改';
    plan.steps[0] = {id:'parse',label:'需求理解：解析点选区域与说明'};
    return plan;
  }

  if (
    opts.message.startsWith("[change — scoped]") ||
    opts.message.startsWith("[form answers — change_scope]")
  ) {
    if (opts.changeTarget === 'prd_only') return planScopedChange({generationMode:mode,changeTarget:opts.changeTarget});
    const plan = planChatPrototype('free');
    plan.title = '按范围改动';
    plan.steps[1] = {id:'mode',label:`结构规划：确认范围与${generationModeLabel(mode)}`};
    return plan;
  }

  if (opts.skillKind === "prototype") return planChatPrototype(mode);
  if (opts.skillKind === "prd") return planChatPrd();
  if (opts.skillKind === "prd_review") return planChatPrdReview();
  if (opts.skillKind === "requirements") {
    return planChatRequirements(opts.hasImages);
  }
  return planChatGeneral(opts.hasImages);
}

/** 兼容旧调用：只返回 steps 数组 */
export function buildChatLogicPlanSteps(
  opts: Parameters<typeof buildChatLogicPlan>[0],
): LogicStepSeed[] {
  return buildChatLogicPlan(opts).steps;
}

/** 图片转原型 */
export function buildImageToPrototypeLogicPlan(): LogicPlan {
  return {title:'图片转原型',steps:[
    {id:'prepare',label:'需求理解与截图准备'},
    {id:'plan',label:'页面结构规划'},
    {id:'recognize',label:'HTML 与组件结构生成'},
    {id:'merge',label:'交互与需求逻辑处理'},
    {id:'validate',label:'本地编译校验'},
    {id:'write',label:'保存与回填',detail:'等待客户端事务提交确认'},
  ]};
}

/** 一键生成（需求清单 / PRD / 原型面板） */
export function buildGenerateLogicPlan(opts: {
  kind: "requirements" | "prd" | "prototype";
  useExisting?: boolean;
  fromBrief?: boolean;
  fromPrototype?: boolean;
  mergeScopes?: boolean;
  generationMode?: PrototypeGenerationMode | null;
}): LogicPlan {
  if (opts.kind === "requirements") {
    return {
      title: "生成需求分析",
      steps: [
        // [对话改版] 汇总步骤暂关闭
        { id: "digest", label: "准备需求上下文" },
        { id: "ai", label: "调用 AI 整理需求分析" },
        { id: "save", label: "保存需求分析" },
      ],
    };
  }

  if (opts.kind === "prd") {
    const steps: LogicStepSeed[] = [
      // [对话改版] 汇总步骤暂关闭
      { id: "digest", label: "准备 PRD 上下文" },
      { id: "ai", label: "调用 AI 撰写 PRD" },
    ];
    if (opts.mergeScopes) {
      steps.push({
        id: "merge",
        label: "按影响范围合并 PRD 章节",
        detail: "只更新选定章节，其它章保留",
      });
    }
    steps.push({ id: "save", label: "保存 PRD 文档" });
    return { title: "生成 PRD", steps };
  }

  const mode = opts.generationMode || DEFAULT_PROTOTYPE_GENERATION_MODE;
  const steps: LogicStepSeed[] = [
    {id:'digest',label:'需求理解：解析当前上下文'},
    {id:'mode',label:'结构规划：确定范围与输出协议'},
    {id:mode==='free'?'ai':'map',label:mode==='free'?'生成页面 HTML':'生成页面结构 JSON'},
    {id:'interactions',label:'交互逻辑：本地编译与修复'},
    {id:'validate',label:'本地校验'},
    {id:'save',label:'保存与回填'},
  ];
  return { title: "生成原型", steps };
}

export function startLogicTracker(
  send: (payload: unknown) => void,
  plan: LogicPlan,
): LogicTracker {
  return createTrackerFromPlan(send, plan);
}

/** 根据落库 HTML 回填组件/自由 HTML 相关步骤文案 */
export function applyPrototypeOutcomeToLogic(
  tracker: LogicTracker,
  opts: {
    mode: PrototypeGenerationMode;
    blockCount: number;
    usedFreeFallback: boolean;
  },
) {
  const { mode, blockCount, usedFreeFallback } = opts;
  if (mode === "free") {
    tracker.done("ai", "已生成自由 HTML 原型");
    return;
  }
  if (mode === "library") {
    tracker.done("library");
  }
  if (blockCount > 0) {
    tracker.done("map", `已识别约 ${blockCount} 个系统组件节点`);
    if (usedFreeFallback) {
      tracker.done("free", "部分区域已用自由 HTML");
    } else {
      tracker.done("free", "本页主要落在系统组件上");
    }
    tracker.done("merge", "组件与正文已合成一页");
  } else {
    tracker.done("map", "未映射到系统组件标记");
    tracker.done("free", "已按规则降级为自由 HTML");
    tracker.done("merge", "以自由 HTML 为主写入");
  }
}
