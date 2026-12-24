import {projectNewScopeTitles,newScopeChoiceId} from '../../shared/projectChangeScopes.js';
import { SIMPLE_PROTOTYPE_PRESENTATION_RULE } from "./systemSkillContracts.js";
/**
 * 已有需求清单 + PRD + 原型时：先让用户确认「影响范围 / 改动范围」，
 * 再带着收窄后的上下文去改，减少 AI 改错页、漏改 PRD。
 *
 * 影响范围选项 = 本需求已有的影响范围目录（与左侧目录一致），
 * 绝不用用户的改动说明、也不把 PRD 说明文字当成选项。
 */
import { isLightweightChatBrief } from "./agents/runner.js";
import {
  classifyChatIntent,
  isCommandUserMessage,
  type ChatIntent,
} from "./chatTurnPolicy.js";
import { titlesCompatibleForScope } from "../../web/src/impactScope.ts";
import { isStudioDocumentPage } from "../../web/src/studioPages.ts";
import { listPrdSections } from "./prdMerge.js";
import {
  DEFAULT_PROTOTYPE_GENERATION_MODE,
  generationModeLabel,
  normalizePrototypeGenerationMode,
  type PrototypeGenerationMode,
} from "./prototypeGenerationMode.js";
import {
  collectPrototypeSurfaceChoices,
  listPrototypeSurfacesDeep,
} from "./prototypeSafety.js";
import type { ScopeBinding } from "./scopeBindings.js";

export type ChangeTarget = "prototype_only" | "prd_only" | "both";

export type ChangeScopePlan = {
  reasoningMode?: "light" | "full";
  useStyleSkill?: boolean;
  visualStyle?: { id: string; name: string; prompt: string };
  scopes: string[];
  newScopes?: string[];
  /** 影响范围对应端类型；由服务端从固化的 scope_bindings 注入，不信任表单文本。 */
  scopePlatforms?: Record<string, "web" | "mobile">;
  /** 用户在结构化表单中选择的页面/弹窗/抽屉稳定 ID。 */
  prototypeSurfaceIds?: string[];
  changeTarget: ChangeTarget;
  userIntent: string;
  /** 改原型时的生成模式 */
  generationMode: PrototypeGenerationMode;
  /**
   * 用户没有引用样式 Skill 时，由服务端按正式原型判断：
   * true 表示至少一个所选影响范围已有原型页，本轮沿用该页样式；
   * false 表示所选范围都还没有原型页，才允许 AI 灵活设计样式。
   */
  inheritExistingPageStyle?: boolean;
  /** 本轮所选范围里还没有原型页、允许灵活设计样式的标题。 */
  flexibleStyleScopes?: string[];
  /**
   * 本轮原型怎么交回。operations 只适合改静态节点；
   * 页面由脚本绘制时用 artifact，文件型 Agent 用 source。
   */
  prototypeDelivery?: "operations" | "artifact" | "source";
};

export type BoundChatScope = {
  scopeId: string;
  scopeTitle: string;
};

/**
 * 原型表面可以使用“端/模块 - 页面”的命名空间，但这不应产生新的左侧
 * 影响范围。只要命名空间中的一个完整分段与目录标题一致，就把该表面列为
 * 当前目录下独立的“原型修改范围”。禁止普通包含匹配，避免同名短词串台。
 */
function prototypeScopeMatchesDirectoryTitle(
  surfaceScope: string | null | undefined,
  directoryTitle: string,
): boolean {
  const raw = String(surfaceScope || "").trim();
  if (!raw) return false;
  if (titlesCompatibleForScope(raw, directoryTitle)) return true;
  return raw
    .split(/\s+(?:-|—|→|⇒|>|\/|｜)\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .some((part) => titlesCompatibleForScope(part, directoryTitle));
}

function prototypeChoiceBelongsToDirectory(
  choice: ReturnType<typeof collectPrototypeSurfaceChoices>[number],
  directoryTitle: string,
  bindings: ScopeBinding[],
  allChoices: ReturnType<typeof collectPrototypeSurfaceChoices> = [],
): boolean {
  if (bindings.some(b => b.surfaceId === choice.id && !titlesCompatibleForScope(b.title, directoryTitle))) return false;
  if (prototypeScopeMatchesDirectoryTitle(choice.scope, directoryTitle)) {
    return true;
  }
  const binding = bindings.find((item) =>
    titlesCompatibleForScope(item.title, directoryTitle),
  );
  const rootSurfaceId = String(binding?.surfaceId || "").trim();
  let id: string | null = choice.id;
  const visited = new Set<string>();
  while (id && !visited.has(id)) {
    if (bindings.some(b => b.surfaceId === id && !titlesCompatibleForScope(b.title, directoryTitle))) return false;
    if (id === rootSurfaceId) return true;
    visited.add(id);
    const ancestor: (typeof allChoices)[number] | undefined = id === choice.id ? choice : allChoices.find(item => item.id === id);
    if (ancestor && prototypeScopeMatchesDirectoryTitle(ancestor.scope, directoryTitle)) return true;
    id = ancestor?.parentScreenId || null;
  }
  return false;
}

/**
 * 影响范围改名后，已经打开的旧表单可能仍提交旧标题。线程和 binding 共享
 * 稳定 scope_id，因此只在旧标题确实属于同一 scope_id 时将计划规范到当前标题；
 * 其它范围的标题仍交给 validateBoundChangeScope 严格阻断。
 */
export function canonicalizeBoundChangeScopePlan(
  plan: ChangeScopePlan,
  thread: BoundChatScope,
  bindings: ScopeBinding[],
): ChangeScopePlan {
  const binding = bindings.find((item) => item.scopeId === thread.scopeId);
  if (!binding) return plan;
  const selected = plan.scopes.map((scope) => scope.trim()).filter(Boolean);
  if (selected.length !== 1) return plan;
  const aliases = new Set(
    [binding.title, thread.scopeTitle, binding.prdTitle]
      .map((title) => String(title || "").trim())
      .filter(Boolean),
  );
  if (!aliases.has(selected[0])) return plan;
  return { ...plan, scopes: [binding.title] };
}

/** 将数据库中固化的平台身份附加到本轮计划，避免依赖用户或模型猜测端类型。 */
export function attachScopePlatforms(
  plan: ChangeScopePlan,
  bindings: ScopeBinding[],
): ChangeScopePlan {
  const scopePlatforms: Record<string, "web" | "mobile"> = {};
  for (const scopeTitle of plan.scopes) {
    const exact = bindings.find((binding) => binding.title === scopeTitle);
    if (exact?.platform === "web" || exact?.platform === "mobile") {
      scopePlatforms[scopeTitle] = exact.platform;
    }
  }
  return { ...plan, scopePlatforms };
}

export function resolveBoundScopeFromPlan(
  plan: ChangeScopePlan,
  bindings: ScopeBinding[],
):
  | { ok: true; scope: BoundChatScope }
  | { ok: false; error: string } {
  const selected = plan.scopes.map((scope) => scope.trim()).filter(Boolean);
  if (selected.length !== 1) {
    return {
      ok: false,
      error: "历史会话每次修改必须在表单中选择且只选择一个影响范围",
    };
  }
  const matches = bindings.filter((binding) => binding.title === selected[0]);
  if (matches.length !== 1) {
    return {
      ok: false,
      error:
        matches.length > 1
          ? `影响范围「${selected[0]}」存在多个绑定，无法唯一确定 scope_id`
          : `影响范围「${selected[0]}」尚未建立 scope_id 绑定`,
    };
  }
  return {
    ok: true,
    scope: {
      scopeId: matches[0].scopeId,
      scopeTitle: matches[0].title,
    },
  };
}

/**
 * 范围对话固定在其稳定 scope_id；兼容改名前的旧标题，但禁止跨范围。
 * 项目默认对话通过 resolveProjectChangeScopePlan 独立解析多范围。
 */
export function resolveChangeExecutionScope(
  plan: ChangeScopePlan,
  thread: BoundChatScope | null,
  bindings: ScopeBinding[],
):
  | { ok: true; plan: ChangeScopePlan; scope: BoundChatScope }
  | { ok: false; error: string } {
  const canonicalPlan = thread
    ? canonicalizeBoundChangeScopePlan(plan, thread, bindings)
    : plan;
  if(thread){
    const binding=bindings.find(b=>b.scopeId===thread.scopeId);
    if(!binding)return {ok:false,error:'当前对话绑定的影响范围已不存在'};
    if(canonicalPlan.newScopes?.length||canonicalPlan.scopes.length!==1||canonicalPlan.scopes[0]!==binding.title)return {ok:false,error:`当前对话只能修改「${binding.title}」`};
  }
  const resolved = resolveBoundScopeFromPlan(canonicalPlan, bindings);
  if (!resolved.ok) return resolved;
  return { ok: true, plan: canonicalPlan, scope: resolved.scope };
}

/** Project threads can address several confirmed scopes without inheriting a
 * single thread binding. Unknown scopes require explicit creation confirmation. */
export function resolveProjectChangeScopePlan(plan:ChangeScopePlan,bindings:ScopeBinding[],html:string):
 {ok:true;plan:ChangeScopePlan;scope:null}|{ok:false;error:string}{
 const selected=[...new Set(plan.scopes.map(s=>s.trim()).filter(Boolean))];
 const newScopes=plan.newScopes||[];
 if(!selected.length)return {ok:false,error:'请选择影响范围或填写新增影响范围'};
 if(newScopes.some(title=>bindings.some(b=>isStudioDocumentPage(b)&&b.title===title)))return {ok:false,error:'新增影响范围不能与需求背景、流程图或思维导图目录重名'};
 if(newScopes.some(s=>s.length>80))return {ok:false,error:'新增影响范围名称不能超过80个字符'};
 for(const title of selected){
  const matches=bindings.filter(b=>b.title===title&&!isStudioDocumentPage(b));
  if(matches.length>1)return {ok:false,error:`影响范围「${title}」存在多个绑定`};
  if(!matches.length&&!newScopes.includes(title))return {ok:false,error:`影响范围「${title}」尚未确认创建`};
 }
 const choices=collectPrototypeSurfaceChoices(html);
 const ids:string[]=[];
 for(const id of plan.prototypeSurfaceIds||[]){
  if(newScopes.some(title=>newScopeChoiceId(title)===id))continue;
  const pending=bindings.some(b=>selected.includes(b.title)&&(id===`pending-scope:${b.scopeId}`||id===b.surfaceId)&&!choices.some(c=>c.id===id));
  if(pending)continue;
  const choice=choices.find(c=>c.id===id);
  if(!choice||!selected.some(title=>prototypeChoiceBelongsToDirectory(choice,title,bindings,choices)))return {ok:false,error:`原型页面「${id}」不属于本轮确认范围`};
  ids.push(id);
 }
 return {ok:true,scope:null,plan:{...plan,scopes:selected,prototypeSurfaceIds:ids}};
}

/**
 * 决定本轮真正写入哪个范围。结构化表单优先级最高；只有未提交表单时，
 * 才沿用线程绑定，并按稳定 ID 同步为当前标题。
 */
export function chooseChangeExecutionScope(
  formScope: BoundChatScope | null,
  threadScope: BoundChatScope | null,
  bindings: ScopeBinding[],
): BoundChatScope | null {
  if (formScope) return formScope;
  if (!threadScope) return null;
  const current = bindings.find((binding) => binding.scopeId === threadScope.scopeId);
  return current
    ? { scopeId: current.scopeId, scopeTitle: current.title }
    : threadScope;
}

/**
 * 修改回填的唯一范围守卫：线程稳定 ID、表单范围、原型表面必须属于同一绑定。
 * 标题只用于展示和核对当前绑定名称，不能用模糊文字匹配跨范围兜底。
 */
export function validateBoundChangeScope(
  plan: ChangeScopePlan,
  thread: BoundChatScope,
  bindings: ScopeBinding[],
  prototypeHtml: string,
): string | null {
  const binding = bindings.find((item) => item.scopeId === thread.scopeId);
  if (!binding) {
    return `当前对话绑定的影响范围已不存在（scope_id: ${thread.scopeId}）`;
  }
  const selectedScopes = plan.scopes.map((scope) => scope.trim()).filter(Boolean);
  if (
    selectedScopes.length !== 1 ||
    selectedScopes[0] !== binding.title
  ) {
    return `当前对话绑定「${binding.title}」，表单不能修改「${selectedScopes.join("、") || "未选择"}」`;
  }
  if (plan.changeTarget === "prd_only") return null;

  const selectedSurfaceIds = (plan.prototypeSurfaceIds || [])
    .map((id) => String(id || "").trim())
    .filter(Boolean);
  if (!selectedSurfaceIds.length) return null;

  const rootSurfaceId = String(binding.surfaceId || "").trim();
  if (!rootSurfaceId) {
    // 这是该影响范围第一次生成原型，不是跨范围修改。真正的创建权限与
    // 最终 data-scope 隔离由 chat/prototype workspace 统一校验；这里若
    // 提前阻断，会让一个合法的 scope 永远没有机会获得首个 surfaceId。
    return null;
  }
  const surfaces = listPrototypeSurfacesDeep(prototypeHtml);
  const byId = new Map(
    surfaces
      .filter((surface) => surface.id)
      .map((surface) => [surface.id!, surface]),
  );
  for (const surfaceId of selectedSurfaceIds) {
    const surface = byId.get(surfaceId);
    if (!surface) {
      return `所选原型页面「${surfaceId}」不存在`;
    }
    const choices = collectPrototypeSurfaceChoices(prototypeHtml);
    const choice = choices.find(item => item.id === surfaceId);
    const belongsToBinding = choice && prototypeChoiceBelongsToDirectory(
      choice, binding.title, bindings, choices,
    );
    if (!belongsToBinding) {
      return `原型页面「${surfaceId}」不属于当前影响范围「${binding.title}」`;
    }
  }
  return null;
}

function norm(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/[#*_`]/g, "")
    .replace(/\s+/g, "")
    .replace(/[（(].*?[）)]/g, "");
}

/** 列表项「名称：说明」只取名称，避免把说明整段当成影响范围 */
function scopeOptionTitle(raw: string): string {
  let t = String(raw || "").trim();
  if (!t) return "";
  // 「订单列表：支持筛选与导出…」→ 订单列表
  const colon = t.search(/[：:]/);
  if (colon > 0 && colon <= 40) {
    const left = t.slice(0, colon).trim();
    const right = t.slice(colon + 1).trim();
    if (left && right.length >= 4) t = left;
  }
  return t;
}

function isGenericScopeTitle(title: string): boolean {
  const t = String(title || "")
    .replace(/[*_`]/g, "")
    .trim();
  return /^(背景|目标|背景与目标|影响范围|产品解决方案|功能说明|功能需求|数据需求|风险|待决|验收|非功能|附录|概述|目录|备注|说明)$/i.test(
    t,
  );
}

/** 三件套是否都已有实质内容 */
export function hasDesignTriad(docs: {
  requirements?: string | null;
  prd?: string | null;
  prototype?: string | null;
}): boolean {
  const req = String(docs.requirements || "").trim();
  const prd = String(docs.prd || "").trim();
  const proto = String(docs.prototype || "").trim();
  if (req.length < 20 || prd.length < 20 || proto.length < 80) return false;
  // 原型至少像 HTML
  if (!/<(?:html|section|div|body)\b/i.test(proto) && proto.length < 200) {
    return false;
  }
  return true;
}

/**
 * 收集可选影响范围（与左侧目录同源）：
 * 1) 项目已有绑定目录时，以绑定目录为唯一事实来源；不能再混入 PRD 子章节
 * 未建立绑定目录时返回空；调用方必须提示“影响范围结构不完整”，
 * 不能在运行时重新解析 Markdown 或回退到第一个章节。
 */
export function collectChangeScopeTitles(input: {
  requirements?: string | null;
  prd?: string | null;
  /** 本需求影响范围目录标题（绑定表 / 左侧列表） */
  projectScopeTitles?: string[];
  /** @deprecated 并入 projectScopeTitles */
  manualTitles?: string[];
}): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (raw: string) => {
    const t = scopeOptionTitle(raw);
    if (!t || isGenericScopeTitle(t)) return;
    if (t.length > 60) return;
    const key = norm(t);
    if (!key || seen.has(key)) return;
    // 「需求排期看板」与「需求排期看板页」等同一条，避免确认表单出现两个选项
    if (out.some((existing) => titlesCompatibleForScope(existing, t))) return;
    seen.add(key);
    out.push(t);
  };

  // 左侧已经有目录时必须严格同源。否则一个绑定页面可能因 PRD 中还写了
  // 模块名、页面名、抽屉名，而在确认表单里被错误拆成多个影响范围。
  for (const t of input.projectScopeTitles || []) push(t);
  for (const t of input.manualTitles || []) push(t);
  return out;
}

/** 根据用户话，在「已有影响范围名」里预勾；不会从说明里造新选项 */
export function guessScopesFromMessage(
  message: string,
  allScopes: string[],
): string[] {
  const msg = String(message || "");
  const msgNorm = norm(msg);
  if (!msgNorm || !allScopes.length) return [];
  const hits: string[] = [];
  for (const title of allScopes) {
    const t = norm(title);
    if (!t || t.length < 2) continue;
    // 只认「话里提到了某个范围名」，不把整段说明当成范围
    if (msgNorm.includes(t)) {
      hits.push(title);
      continue;
    }
    const short = t
      .replace(/(小程序|移动端|web端|web|移动)$/i, "")
      .trim();
    if (short.length >= 2 && short !== t && msgNorm.includes(short)) {
      hits.push(title);
    }
  }
  return hits;
}

/** 根据用户话预选改动目标 */
export function guessChangeTarget(message: string): ChangeTarget {
  const m = String(message || "");
  const wantProto =
    /原型|页面|界面|按钮|弹窗|表单|列表|筛选项|交互|样式|布局|HTML/i.test(m);
  const wantPrd =
    /PRD|prd|文档|验收|字段说明|业务规则|流程说明|需求说明/i.test(m);
  if (wantProto && !wantPrd) return "prototype_only";
  if (wantPrd && !wantProto) return "prd_only";
  if (wantProto && wantPrd) return "both";
  // 修改模式的常规诉求优先落到可视原型；只有用户明确同时提到 PRD
  // 与原型时才联动修改，避免一个普通页面调整意外改写文档。
  return "prototype_only";
}

/**
 * 意图 = 修改需求时：服务端下发 change_scope（影响范围 + 改动范围）。
 * 闲聊 / 纯问答 / 新需求 discovery 不走这里。
 */
export function shouldOfferChangeScopeForm(
  message: string,
  docs: {
    requirements?: string | null;
    prd?: string | null;
    prototype?: string | null;
  },
  projectScopeTitles?: string[],
  intentOverride?: ChatIntent,
): boolean {
  const msg = String(message || "").trim();
  if (!msg || isCommandUserMessage(msg)) return false;

  const scopeTitles = collectChangeScopeTitles({
    requirements: docs.requirements,
    prd: docs.prd,
    projectScopeTitles,
  });
  if (!scopeTitles.length) return false;

  const intent =
    intentOverride ??
    classifyChatIntent({
      message: msg,
      requirements: docs.requirements,
      prd: docs.prd,
      prototype: docs.prototype,
      scopeTitleCount: scopeTitles.length,
    });
  // 先完成规则/AI 意图识别，再判断是否只是短闲聊。否则「放到标题下方」
  // 这类简短但明确的操作会在识别为 modify 之前被提前拦掉。
  if (isLightweightChatBrief(msg) && intent !== "modify") return false;
  return intent === "modify";
}

/** 生成助手回合里的 question-form 文本（不调模型） */
export function lockedGenerationModesByScope(bindings: ScopeBinding[], html: string): Record<string, "free" | "components"> {
  const surfaces = listPrototypeSurfacesDeep(html);
  const modes: Record<string, "free" | "components"> = {};
  for (const binding of bindings) {
    const surface = surfaces.find(s => s.id === binding.surfaceId);
    if (!surface) continue;
    modes[binding.title] = /\bdata-pm-builder\s*=\s*["']?1["']?/i.test(surface.html)
      ? "components" : "free";
  }
  return modes;
}

export function buildChangeScopeFormMessage(input: {
  userMessage: string;
  scopeTitles: string[];
  projectWide?: boolean;
  prototypeHtml?: string | null;
  /** 已固化目录；用于给尚未创建 HTML 的影响范围补“待创建”选项。 */
  scopeBindings?: ScopeBinding[];
  /** 页面当前选中的影响范围；存在时优先作为唯一默认值。 */
  currentScopeTitle?: string | null;
  guessedScopes?: string[];
  guessedTarget?: ChangeTarget;
}): string {
  const documentTitles = new Set(
    (input.scopeBindings || [])
      .filter((binding) => isStudioDocumentPage(binding))
      .map((binding) => String(binding.title || "").trim())
      .filter(Boolean),
  );
  const titles = input.scopeTitles.filter(
    (title) => title.trim() && !documentTitles.has(title.trim()),
  );
  if(!input.projectWide&&!titles.some(title=>title.trim()))throw new Error("没有可用的影响范围，请先创建或恢复范围目录，不能生成空的修改表单");
  const guessed =
    input.guessedScopes?.filter((t) => titles.includes(t)) || [];
  const currentScope = titles.find((title) =>
    titlesCompatibleForScope(title, String(input.currentScopeTitle || "")),
  );
  // 页面当前范围是第一优先级；没有页面上下文时才用唯一项或话中明确提及项兜底。
  const defaults = currentScope
    ? [currentScope]
    : titles.length === 1
      ? titles
      : guessed;
  const lockedModesByScope = lockedGenerationModesByScope(input.scopeBindings || [], String(input.prototypeHtml || ""));
  const defaultLockedMode = defaults.map(title => lockedModesByScope[title]).find(Boolean);
  const target = input.guessedTarget || "prototype_only";
  const options = titles.map((t) => ({
    label: t,
    value: t,
  }));
  const allPrototypeChoices = collectPrototypeSurfaceChoices(
    String(input.prototypeHtml || ""),
  );
  // 保留每个可选目录的独立选项，切换目录时 UI 同步切换；授权仍由服务端复核。
  const pendingChoiceIds = new Set<string>();
  const choicesByScope = Object.fromEntries(titles.map(scopeTitle => {
    const choices = allPrototypeChoices.filter(choice =>
      prototypeChoiceBelongsToDirectory(choice, scopeTitle, input.scopeBindings || [], allPrototypeChoices),
    );
    const binding = (input.scopeBindings || []).find(item => titlesCompatibleForScope(item.title, scopeTitle));
    if (!choices.length && binding) {
      const id = String(binding.surfaceId || "").trim() || `pending-scope:${binding.scopeId}`;
      // 已存在但绑定冲突的节点不能冒充“待创建”。
      if (!allPrototypeChoices.some(choice => choice.id === id)) {
        const kind = binding.surfaceKind === "modal" || binding.surfaceKind === "drawer" ? binding.surfaceKind : "screen";
        const kindLabel = kind === "modal" ? "待创建弹窗" : kind === "drawer" ? "待创建抽屉" : "待创建页面";
        choices.push({id, label: `${kindLabel}｜${binding.title}`, scope: binding.title, kind, parentScreenId: binding.parentScreenId || null});
        pendingChoiceIds.add(id);
      }
    }
    return [scopeTitle, choices];
  }));
  const prototypeChoices = [...new Map((defaults.length ? defaults : titles)
    .flatMap(title => choicesByScope[title] || []).map(choice => [choice.id, choice])).values()];
  // Only a single available target is preselected; descriptions never guess or expand selection.
  const guessedPrototype = target !== "prd_only" && defaults.length > 0 && prototypeChoices.length === 1
    ? [prototypeChoices[0].id]
    : [];
  const body = {
    lang: "zh-CN",
    title: "确认修改范围",
    questions: [
      ...(input.projectWide ? [{id:"newScopes",label:"新增影响范围",type:"textarea",required:false,placeholder:"填写需要新增的页面名称，一行一个"}] : []),
      {
        id: "scopes",
        label: "影响范围",
        type: "select",
        required: true,
        maxSelections: input.projectWide ? 99 : titles.length === 1 ? 1 : 99,
        defaultValue: defaults,
        options,
      },
      {
        id: "changeTarget",
        label: "改动范围",
        type: "radio",
        required: true,
        defaultValue: target,
        options: [
          { label: "只改原型", value: "prototype_only" },
          { label: "只改 PRD", value: "prd_only" },
          { label: "原型 & PRD 都改", value: "both" },
        ],
      },
      {
        id: "prototypeSurfaceIds",
        label: "原型修改范围",
        type: "select",
        required: false,
        maxSelections: Math.max(1, ...Object.values(choicesByScope).map(choices => choices.length)),
        optionsByScope: Object.fromEntries(Object.entries(choicesByScope).map(([title, choices]) =>
          [title, choices.map(choice => ({label: choice.label, value: choice.id}))],
        )),
        defaultValue: guessedPrototype,
        options: prototypeChoices.map((choice) => ({
          label: choice.label,
          value: choice.id,
        })),
      },
      {
        id: "generationMode",
        label: "生成模式",
        type: "radio",
        required: true,
        defaultValue: defaultLockedMode || "free",
        lockedModesByScope,
        designDefaultsByScope: Object.fromEntries(titles.map(title => {
          const binding = (input.scopeBindings || []).find(b => titlesCompatibleForScope(b.title, title));
          const exists = allPrototypeChoices.some(c => !pendingChoiceIds.has(c.id) && titlesCompatibleForScope(c.scope, title));
          return [title, {platform: binding?.platform === "mobile" ? "mobile" : "web", hasPrototype: exists}];
        })),
        options: [
          {
            label: "用系统组件生成",
            value: "components",
          },
          {
            label: "AI自由生成",
            value: "free",
          },
        ],
      },
      {
        id: "reasoningMode",
        label: "推理模式",
        type: "radio",
        required: false,
        defaultValue: "light",
        options: [{label:"轻量",value:"light"},{label:"全量",value:"full"}],
      },
      {
        id: "userIntent",
        label: "改动说明",
        type: "textarea",
        required: true,
        defaultValue: String(input.userMessage || "").replace(/(?:^|\n)本轮修改目标：(只改原型（prototype_only）|只改 PRD（prd_only）)。先确认授权页面和影响范围；保留范围外内容和已有交互。(?=\n|$)/g, "").trim(),
      },
    ],
  };
  return `好的，先确认要改哪里。

<question-form id="change_scope">
${JSON.stringify(body, null, 2)}
</question-form>`;
}

/** 解析 [form answers — change_scope] */
export function parseChangeScopeFormAnswers(
  message: string,
): ChangeScopePlan | null {
  const text = String(message || "");
  if (!text.startsWith("[form answers — change_scope]")) return null;

  const scopes: string[] = [];
  const prototypeSurfaceIds: string[] = [];
  let newScopes:string[]=[];
  // 兼容旧客户端/缺字段表单时也遵循当前产品默认值：只改原型。
  let changeTarget: ChangeTarget = "prototype_only";
  let userIntent = "";
  let reasoningMode: ChangeScopePlan["reasoningMode"];
  let visualStyle: ChangeScopePlan["visualStyle"];
  let useStyleSkill = true;
  let generationMode: PrototypeGenerationMode =
    DEFAULT_PROTOTYPE_GENERATION_MODE;

  // Keep multiline change instructions, including bullet lists, until another form field.
  const fieldLabel = /^(?:新增影响范围|newScopes|推理模式|reasoningMode|使用样式Skill|样式Skill|影响范围|scopes|原型修改范围|prototypeSurfaceIds|改动范围|changeTarget|生成模式|generationMode|改动说明|userIntent)$/;
  let readingIntent = false;
  let readingNewScopes = false;
  for (const line of text.split("\n")) {
    const candidate = line.match(/^\s*-\s*([^:：]+)[:：]\s*(.*)$/);
    if(readingNewScopes && (!candidate || !fieldLabel.test(candidate[1].trim()))){
      newScopes=projectNewScopeTitles([...newScopes,line].join("\n"));continue;
    }
    readingNewScopes=Boolean(candidate&&/^(?:新增影响范围|newScopes)$/.test(candidate[1].trim()));
    if (readingIntent && (!candidate || !fieldLabel.test(candidate[1].trim()))) {
      userIntent += "\n" + line;
      continue;
    }
    readingIntent = Boolean(candidate && /^(?:改动说明|userIntent)$/.test(candidate[1].trim()));
    const m = line.match(/^\s*-\s*([^:：]+)[:：]\s*(.+)\s*$/);
    if (!m) continue;
    const label = m[1].trim();
    let value = m[2].trim();
    if (value === "(skipped)") continue;

    if (label === "推理模式" || label === "reasoningMode") {
      const valueId=value.match(/\[value:\s*([^\]]+)\]/)?.[1] || value;
      reasoningMode = valueId === "full" || valueId === "全量" ? "full" : "light";
    } else if (label === "使用样式Skill") {
      useStyleSkill = true; // Legacy yes/no field no longer disables the required style.
    } else if (label === "样式Skill") {
      try {
        const style = JSON.parse(value);
        if (typeof style.id === "string" && typeof style.name === "string" && (style.prompt === undefined || typeof style.prompt === "string" && style.prompt.length <= 120000)) {
          visualStyle = {id:style.id,name:style.name,prompt:style.prompt || ""};
        }
      } catch { /* legacy or malformed optional style */ }
    } else if(label === "新增影响范围" || label === "newScopes"){
      newScopes=projectNewScopeTitles(value);
    } else if (label === "影响范围" || label === "scopes") {
      // "A [value: A], B [value: B]" 或 "A, B"
      const parts = value.split(",").map((x) => x.trim()).filter(Boolean);
      for (const p of parts) {
        const vm = p.match(/\[value:\s*([^\]]+)\]/);
        const title = (vm?.[1] || p.replace(/\s*\[value:[^\]]+\]/, "")).trim();
        if (title) scopes.push(title);
      }
    } else if (
      label === "原型修改范围" ||
      label === "prototypeSurfaceIds"
    ) {
      const parts = value.split(",").map((x) => x.trim()).filter(Boolean);
      for (const p of parts) {
        const vm = p.match(/\[value:\s*([^\]]+)\]/);
        const id = (vm?.[1] || p.replace(/\s*\[value:[^\]]+\]/, "")).trim();
        if (id && !prototypeSurfaceIds.includes(id)) prototypeSurfaceIds.push(id);
      }
    } else if (label === "改动范围" || label === "changeTarget") {
      const vm = value.match(/\[value:\s*([^\]]+)\]/);
      const v = (vm?.[1] || value).trim();
      if (v === "prototype_only" || /只改原型/.test(value)) {
        changeTarget = "prototype_only";
      } else if (v === "prd_only" || /只改\s*PRD/i.test(value)) {
        changeTarget = "prd_only";
      } else {
        changeTarget = "both";
      }
    } else if (label === "生成模式" || label === "generationMode") {
      const vm = value.match(/\[value:\s*([^\]]+)\]/);
      generationMode = normalizePrototypeGenerationMode(vm?.[1] || value);
    } else if (label === "改动说明" || label === "userIntent") {
      userIntent = value;
    }
  }

  if (!userIntent.trim()) {
    // 兜底：整段去掉表单头
    userIntent = text
      .replace(/^\[form answers — change_scope\]\s*/i, "")
      .trim();
  }
  for(const title of newScopes)if(!scopes.includes(title))scopes.push(title);
  if (!scopes.length || !userIntent.trim()) return null;
  // Missing legacy selection is resolved to the platform default by the route.
  return {
    scopes,
    ...(newScopes.length?{newScopes}:{}),
    prototypeSurfaceIds,
    ...(reasoningMode ? {reasoningMode} : {}),
    changeTarget,
    useStyleSkill,
    userIntent: userIntent.trim(),
    ...(changeTarget !== "prd_only" && visualStyle ? {visualStyle} : {}),
    generationMode,
  };
}

/** 没选样式 Skill 时：已有原型页沿用该页样式；还没有页面才让 AI 灵活设计。 */
export function visualDesignInstruction(plan: ChangeScopePlan): string {
  return plan.changeTarget === "prd_only" ? "" : "【视觉设计方式】默认引用对应端的样式 Skill；本轮只应用到授权组件及描述涉及的改动，不代表全页换肤授权。缺失组件或字段使用同端官方样式补充，用户明确要求优先。";
}

/** 表单确认后，改写成给 Agent 的结构化指令 */
export function formatScopedChangeMessage(plan: ChangeScopePlan): string {
  const targetLabel =
    plan.changeTarget === "prototype_only"
      ? "只改原型"
      : plan.changeTarget === "prd_only"
        ? "只改 PRD"
        : "原型与 PRD 一起改";
  const generationMode =
    plan.generationMode || DEFAULT_PROTOTYPE_GENERATION_MODE;
  const scopeList = plan.scopes.map((s, i) => `${i + 1}. ${s}`).join("\n");
  const scopePlatformList = plan.scopes
    .map((scope, i) => {
      const platform = plan.scopePlatforms?.[scope];
      const label =
        platform === "mobile"
          ? "移动端（mobile）"
          : platform === "web"
            ? "Web端（web）"
            : "未标注（保持正式原型现状）";
      return `${i + 1}. ${scope}：${label}`;
    })
    .join("\n");
  const hasMobileScope = plan.scopes.some(
    (scope) => plan.scopePlatforms?.[scope] === "mobile",
  );
  const selectedPrototypeSurfaceIds = plan.prototypeSurfaceIds || [];
  const prototypeSurfaceList = selectedPrototypeSurfaceIds.length
    ? selectedPrototypeSurfaceIds.map((id, i) => `${i + 1}. ${id}`).join("\n")
    : "按已确认影响范围定位全部所属原型代码，再根据改动说明修改；禁止修改其它影响范围";
  const artifactRules: string[] = [];
  if (
    plan.changeTarget === "prd_only" ||
    plan.changeTarget === "both"
  ) {
    artifactRules.push(
      `- 输出 <artifact type="prd">：只更新下列影响范围对应的 \`##\`/\`###\` 章节（标题文字须一致）；其它章节不要删改。可只输出待更新章节。`,
    );
  }
  if (
    plan.changeTarget === "prototype_only" ||
    plan.changeTarget === "both"
  ) {
    artifactRules.push(
      plan.prototypeDelivery === "artifact"
        ? `- ${SIMPLE_PROTOTYPE_PRESENTATION_RULE}不要返回 prototype-operations，也不要重写整份原型，不要交绘制函数。<artifact type="prototype"> 里只放被点名的根节点，把要看见的内容和点击事件直接写进去。根标签、id、data-scope 和根 class 保持原样。没点名的页面和弹窗不要输出。`
        : plan.prototypeDelivery === "source"
          ? `- 本轮直接修改隔离的 prototype.html。不要在回复中返回 prototype HTML 或 prototype-operations。`
          : `- 既有原型必须按服务端随后附加的 <artifact type="prototype-operations"> 事务协议提交最小操作；不要直接返回整页 prototype HTML。`,
      `- 由 AI 判断样式影响范围，保留范围外外观与既有级联，不以 style 标签数量或选择器写法限制实现；禁止改写 switchScreen 等公共脚本；禁止合并或删除「开启 SN / 未开启 SN」等配对页与 data-pm-embedded 内嵌页。`,
      `- 带 data-pm-block-id 的组件只做外科更新；无标记的 AI HTML 正文必须保留。`,
      `- 服务端会按影响范围外科合并并做落库前校验；若你改坏其它屏，本次原型不会保存。`,
      plan.prototypeDelivery === "artifact"
        ? `- 【既有原型编辑契约】以服务端附带的正式目标表面为底稿做局部修改。页面和交互按页面呈现硬性规则直接写在根节点上。不要重写整份原型，不要输出 html/head/body，不得重画未授权页面，不得返回整屏组件 JSON，也不要返回 prototype-operations。`
        : `- 【既有原型编辑契约】无论选择哪种生成模式，都必须以服务端附带的正式目标表面为基线生成精确操作；生成模式只决定新插入组件的来源，不得重画未授权页面，不得返回整屏组件 JSON。`,
      `- 新增列表字段时，必须同时新增表头及每条现有示例记录对应的单元格和值；不能只增加表头。字段顺序、列定义、数据源和行渲染保持一致（含动态渲染、查询刷新及新增/编辑后的行）。根据字段含义提供合理、类型一致的示例值；无法确定的值使用明确的“待补充”占位，不把示例当作真实业务数据。同步调整相关 colspan，保持表头与数据列对齐，不修改无关字段。`,
      `- 根表面的 data-pm-platform 是稳定平台身份：必须沿用正式源码中的 web/mobile 值，禁止删除、改写或把移动端表面降级成 Web。`,
    );
    if (hasMobileScope) {
      artifactRules.push(
        `- 【移动端契约】本轮包含移动端影响范围：使用手机单列布局、移动端标题/返回/底栏导航与触控尺寸；禁止生成桌面侧栏、宽表格壳或固定 PC 宽度。`,
        `- 新增在移动端宿主页下的详情、编辑、新建、弹窗和抽屉必须继承 mobile 平台，不得写成 web。`,
      );
    }
    if (generationMode === "free") {
      artifactRules.push(
        `- 【自由生成落点】只画上面列出的影响范围；已有 .screen/.modal/.drawer 按稳定 id 与正式稿宿主归属定位，保留旧 data-scope 即可；新建表面填写当前范围名并绑定宿主 id；合并后预览停在这些范围上，不要整站重画。`,
        `- 默认样式引用只提供当前任务所需的组件规范，不代表整页换肤授权。按稳定 ID 和用户描述修改点名组件；保留未点名的 DOM、CSS 与业务。只有用户明确要求整页重设计才可调整所选整页的视觉布局。关联 ID 仅用于识别样式及交互依赖，不自动扩展写入范围。`,
      );
    }
  }
  if (plan.changeTarget === "prototype_only") {
    artifactRules.push(`- 不要输出 PRD artifact。`);
  }
  if (plan.changeTarget === "prd_only") {
    artifactRules.push(`- 不要输出原型 artifact。`);
  }

  return `[change — scoped]
改动目标：${plan.changeTarget}（${targetLabel}）
生成模式：${generationMode}（${generationModeLabel(generationMode)}）
影响范围（仅改这些）：
${scopeList}

影响范围端类型（以 scope_bindings 为准）：
${scopePlatformList}

原型修改范围（稳定 surface id，仅改这些）：
${prototypeSurfaceList}

用户要求：
${plan.userIntent}

${visualDesignInstruction(plan)}

${plan.changeTarget !== "prd_only" && plan.visualStyle ? `【视觉样式模版】${plan.visualStyle.name}
以下为用户本轮明确选择的样式。组件专属规则优先于基础风格及旧原型 Skill 中的默认视觉描述；用户本轮明确要求优先。仅应用于授权修改范围，不根据样式示例新增业务字段或页面。
${plan.visualStyle.prompt}
【视觉样式模版结束】` : ""}

【硬性范围】
${artifactRules.join("\n")}
- 先用一两句中文说明改了什么，再输出 artifact。
- 不要用 markdown 代码围栏包裹整个 artifact。`;
}

/** 只保留选定影响范围的 PRD 章节，供提示词使用 */
export function slicePrdForScopes(prd: string, scopes: string[]): string {
  const sections = listPrdSections(prd || "");
  if (!sections.length || !scopes.length) {
    return String(prd || "");
  }
  const picked: string[] = [];
  for (const want of scopes) {
    const w = norm(want);
    const hit =
      sections.find((s) => norm(s.title) === w) ||
      sections.find(
        (s) =>
          norm(s.title).includes(w) || w.includes(norm(s.title)),
      );
    if (hit) picked.push(hit.markdown);
  }
  if (!picked.length) return String(prd || "");
  return picked.join("\n\n");
}

/** Never present an empty authorization selector or fabricate a target from prose. */
export function emptyChangeScopeAction(input:{scopeTitles:string[];requirements?:string|null;prd?:string|null;prototype?:string|null}):'create'|'repair'|null{
 if(input.scopeTitles.some(title=>title.trim()))return null;
 return [input.requirements,input.prd,input.prototype].some(value=>String(value||'').trim())?'repair':'create';
}
