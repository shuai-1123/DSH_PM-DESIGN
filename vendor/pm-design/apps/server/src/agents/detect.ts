import {visibleXiaopModels,selectedXiaopModel} from '../../../shared/xiaopModels.js';
import {currentXiaopAgentRequest} from '../xiaopAgentContext.js';
import {isApiProvider,ADDITIONAL_API_PROVIDERS} from '../../../shared/apiProviders.js';
import fs from "node:fs";
import { findCachedHarness } from "./harness.js";
import which from "which";
import { probeAgentModels, type AgentModelOption } from "./models.js";
import {
  findCursorAgentBinaries,
  getLocalAgentEnv,
  getLocalRuntimeInfo,
} from "./localPath.js";
import { loadAgentSettings, type AgentId } from "./settings.js";

export type DetectResult = {
  id: AgentId;
  label: string;
  available: boolean;
  path: string | null;
  command: string;
  hint: string;
  currentModel: string | null;
  provider: string | null;
  models: AgentModelOption[];
  authOk: boolean | null;
  authHint: string;
  visionCapable: boolean;
  visionHint: string;
};

const LABELS: Array<{
  id: Exclude<AgentId, "demo">;
  label: string;
  hint: string;
}> = [
  {
    id: "hermes",
    label: "Hermes",
    hint: "请在本机安装 hermes，并保证终端能执行（或在设置中改命令）",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    hint: "请到侧栏「Agent 配置」填写 DeepSeek API Key",
  },
  ...Object.entries(ADDITIONAL_API_PROVIDERS).map(([id,config])=>({id:id as 'kimi'|'glm'|'qwen',label:config.label,hint:`请到设置中的「Agent」填写 ${config.label} API Key`})),
  {
    id: "codex",
    label: "Codex",
    hint: "请在本机安装 codex；首次请终端运行 codex login",
  },
  { id: "harness", label: "DeepSeek Harness", hint: "需要 Node.js >=24.9；安装 npm install -g @deepseek-ai/dsh@0.2.2-rc.1，或填写已有 dsh 的路径" },
  { id: "codebuddy", label: "CodeBuddy", hint: "请安装 npm install -g @tencent-ai/codebuddy-code，然后在终端运行 codebuddy 完成登录；也可在设置中填写命令路径" },
  {
    id: "cursor",
    label: "Cursor",
    hint: "请安装 Cursor Agent CLI：curl https://cursor.com/install -fsS | bash，然后运行 agent login",
  },
  {
    id: "openclaw",
    label: "OpenClaw",
    hint: "请在本机安装 openclaw（或在设置中改命令）",
  },
];

/** Cursor：优先 settings 命令，其次 agent / cursor-agent，再扫版本目录绝对路径 */
async function resolveCommandPath(
  preferred: string,
  envPath: string,
  fallbacks: string[] = [],
  absoluteFallbacks: string[] = [],
): Promise<string | null> {
  const tried = new Set<string>();
  for (const cmd of [preferred, ...fallbacks]) {
    const name = String(cmd || "").trim();
    if (!name || tried.has(name)) continue;
    tried.add(name);
    // 用户在设置里填了绝对路径
    if (name.includes("/") || name.includes("\\")) {
      try {
        if (fs.existsSync(name)) return name;
      } catch {
        /* continue */
      }
    }
    try {
      const resolved = await which(name, { path: envPath });
      if (resolved) return resolved;
    } catch {
      /* continue */
    }
  }
  for (const abs of absoluteFallbacks) {
    const p = String(abs || "").trim();
    if (!p || tried.has(p)) continue;
    tried.add(p);
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      /* continue */
    }
  }
  return null;
}

/**
 * 探测结果缓存。上传图片、确认结构化表单、真正开始生成会连续查询状态；
 * 45 秒会导致用户填写表单后再次扫描全部 CLI。设置变更会主动失效缓存，
 * 因此这里保留 5 分钟既能及时响应配置变化，也能避开重复的模型/登录探测。
 */
const DETECT_TTL_MS = 5 * 60_000;
let detectCache: { at: number; value: DetectResult[] } | null = null;
let detectInflight: Promise<DetectResult[]> | null = null;
const selectedCache = new Map<AgentId, { at: number; value: DetectResult[] }>();
const selectedInflight = new Map<AgentId, Promise<DetectResult[]>>();

export function invalidateDetectCache() {
  detectCache = null;
  detectInflight = null;
  selectedCache.clear();
  selectedInflight.clear();
}

/**
 * 扫描本机 AI 智能体 CLI（软件跑在哪台电脑，就扫哪台的 PATH）。
 * @param force 强制重新探测（改设置 / 切模型后用）
 */
async function detectInstalledAgents(force = false, onlyAgent?: AgentId): Promise<DetectResult[]> {
  if (!force && detectCache && Date.now() - detectCache.at < DETECT_TTL_MS) {
    return detectCache.value;
  }
  if (!force && onlyAgent) {
    const cached = selectedCache.get(onlyAgent);
    if (cached && Date.now() - cached.at < DETECT_TTL_MS) return cached.value;
    const inflight = selectedInflight.get(onlyAgent);
    if (inflight) return inflight;
  }
  if (!force && !onlyAgent && detectInflight) return detectInflight;

  const run = (async () => {
    const settings = loadAgentSettings();
    const env = getLocalAgentEnv();
    // 每个 Agent 的 PATH、登录和模型能力互不依赖。串行探测时单个 CLI
    // 的超时会累加成数十秒，并在上传图片后被误认为“识图中”；并行后
    // 首次探测耗时取最慢的一个，而不是所有 Agent 耗时之和。
    const detected = await Promise.all(
      LABELS.filter(item => !onlyAgent || item.id === onlyAgent).map(async (item): Promise<DetectResult> => {
        if(process.env.PM_MOBILE_AI_EXECUTOR==='1' && item.id==='hermes')return {id:item.id,label:'小P',available:true,path:'platform-xiaop',command:'platform-xiaop',hint:'平台隔离小P',currentModel:null,provider:'xiaop',models:[],authOk:true,authHint:'',visionCapable:false,visionHint:'请使用文字需求'};
        const cfg = settings[item.id];
        let resolved: string | null = null;
        let preflightModelInfo: Awaited<
          ReturnType<typeof probeAgentModels>
        > | null = null;
        if (isApiProvider(item.id)) {
          // 原生 API 智能体不依赖本机 CLI；一次探测同时用于可用性与模型信息，
          // 避免上传图片时重复访问一次远端 API。
          preflightModelInfo = await probeAgentModels(item.id, item.id+"-api");
          resolved = preflightModelInfo.authOk ? item.id+"-api" : null;
        } else if (item.id === "cursor") {
          resolved = await resolveCommandPath(
            cfg.command,
            env.PATH || "",
            ["agent", "cursor-agent"],
            findCursorAgentBinaries(),
          );
        } else {
          resolved = await resolveCommandPath(
            cfg.command,
            env.PATH || "",
            item.id === "codex" ? ["codex", "codex.cmd", "codex.exe"] : item.id === "codebuddy" ? ["codebuddy", "codebuddy.cmd", "codebuddy.exe", "cbc", "cbc.cmd", "codebuddy-code"] : [],
            item.id === "harness" && cfg.command === "dsh" ? findCachedHarness() : [],
          );
        }

        let modelInfo = {
          currentModel: null as string | null,
          provider: null as string | null,
          models: [] as AgentModelOption[],
          authOk: null as boolean | null,
          authHint: item.hint,
          visionCapable: false,
          visionHint: "该 Agent 尚未接入图片输入",
        };

        if (preflightModelInfo) {
          modelInfo = preflightModelInfo;
        } else if (resolved) {
          try {
            modelInfo = await probeAgentModels(item.id, resolved);
          } catch {
            /* ignore probe errors */
          }
        }

        const preferred = (cfg.model || "").trim();
        const currentModel =
          preferred || modelInfo.currentModel || modelInfo.models[0]?.id || null;

        return {
          id: item.id,
          label: item.label,
          available: Boolean(resolved),
          path: resolved,
          command: cfg.command,
          hint: item.hint,
          currentModel,
          provider: modelInfo.provider,
          models: modelInfo.models,
          authOk:
            isApiProvider(item.id)
              ? modelInfo.authOk
              : resolved
                ? modelInfo.authOk
                : false,
          authHint:
            isApiProvider(item.id)
              ? modelInfo.authHint
              : resolved
                ? modelInfo.authHint
                : item.hint,
          visionCapable: Boolean(modelInfo.visionCapable),
          visionHint: modelInfo.visionHint,
        };
      }),
    );

    const results: DetectResult[] = [...detected, {
      id: "demo",
      label: "演示模式",
      available: true,
      path: null,
      command: "demo",
      hint: "不调用本机 Agent，用内置模板生成，方便无 CLI 时体验",
      currentModel: null,
      provider: null,
      models: [],
      authOk: true,
      authHint: "本地模板，无需登录",
      visionCapable: false,
      visionHint: "演示模式不能识别用户上传图片",
    }];

    if (onlyAgent) {
      selectedCache.set(onlyAgent, { at: Date.now(), value: results });
      // A subsequent cached full-status read must not restore an older catalog.
      if(detectCache)detectCache.value=detectCache.value.map(item=>item.id===onlyAgent?results.find(next=>next.id===onlyAgent)||item:item);
    } else detectCache = { at: Date.now(), value: results };
    return results;
  })();

  if (onlyAgent) selectedInflight.set(onlyAgent, run);
  else detectInflight = run;
  try {
    return await run;
  } finally {
    if (onlyAgent) {
      if (selectedInflight.get(onlyAgent) === run) selectedInflight.delete(onlyAgent);
    } else if (detectInflight === run) detectInflight = null;
  }
}

export function getAgentRuntimeBanner() {
  return getLocalRuntimeInfo();
}

export async function detectAgents(force=false,onlyAgent?:AgentId):Promise<DetectResult[]>{
 const local=onlyAgent==='xiaop'?[]:await detectInstalledAgents(force,onlyAgent);
 if(onlyAgent&&onlyAgent!=='xiaop')return local;
 const req=currentXiaopAgentRequest();
 const status=req?await (await import('../xiaopTransport.js')).xiaopServiceStatus(req):{configured:false,message:'请登录云端账号后使用小P'};
 const configured=status.configured===true;
 const catalog='models' in status&&Array.isArray(status.models)?visibleXiaopModels(status.models):[];
 const currentModel=selectedXiaopModel(catalog,'','defaultModel' in status?String(status.defaultModel||''):'')||null;
 return [...local,{id:'xiaop',label:'PM Design官方',available:configured,path:null,command:'',hint:status.message||'使用当前账号的云端小P',currentModel,provider:'xiaop',models:catalog.map(model=>({id:model.id,label:model.name})),authOk:configured,authHint:status.message||'',visionCapable:false,visionHint:'当前修改入口请使用文字说明'}];
}
