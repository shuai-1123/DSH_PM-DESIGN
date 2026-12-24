/**
 * 对话意图三路径（对齐产品流程图）：
 * 1) 涉及修改需求 → change_scope 结构化表单 → 查项目情况 → 改写并渲染到 PRD/原型
 * 2) 新需求（需求分析 / PRD / 原型）→ discovery 结构化表单 → 按所选调用对应 Skill
 * 3) 其它（非三件套产物）→ AI 直接实时对话，不发表单
 *
 * 原型 HTML 不通过通用文档上下文注入；按范围和点选修改都由服务端附加
 * 已校验的 canonical 最小源码。
 */

import {isPrototypeOnlyCreation} from "./prototypeOnlyContext.js";
import { isLightweightChatBrief } from "./agents/runner.js";

/** Agent 已明确说明目标未获授权时，重新确认范围，不强迫它生成越界产物。 */
export function isPrototypeScopeSelectionConflict(reply: string): boolean {
  if (/<artifact\b/i.test(reply)) return false;
  return /(?:不在本次授权|不在.{0,16}可修改范围|未选择的表面|未授权的(?:弹窗|页面|抽屉))/.test(reply) &&
    /(?:原型修改范围|重新.{0,8}(?:选择|勾选)|勾选)/.test(reply);
}

export type ChatIntent = "modify" | "new_work" | "other";

/** Natural-language routing follows AI; writes still require explicit scope confirmation. */
export function reconcileChatIntent(
  ruleIntent: ChatIntent | null,
  aiIntent: ChatIntent,
): ChatIntent {
  return aiIntent;
}

export function isCommandUserMessage(content: string): boolean {
  const t = String(content || "").trim();
  // 兼容 — – − - 等多种破折号（复制粘贴易变体）
  return (
    /^\[form answers\s*[—–\-−]/i.test(t) ||
    /^\[next\s*[—–\-−]/i.test(t) ||
    /^\[patch\s*[—–\-−]/i.test(t) ||
    /^\[change\s*[—–\-−]/i.test(t)
  );
}

/** 用户点了「根据需求分析生成 PRD」 */
export function isGeneratePrdMessage(content: string): boolean {
  return /^\s*\[next\s*[—–\-−]\s*generate_prd\]/i.test(String(content || ""));
}

/** 用户从聊天框快捷操作显式生成需求分析。 */
export function isGenerateRequirementsMessage(content: string): boolean {
  return /^\s*\[next\s*[—–\-−]\s*generate_requirements\]/i.test(
    String(content || ""),
  );
}

/**
 * 本回合只允许写文档（需求分析/PRD），禁止落库原型。
 * 例外：discovery 选了 proto_only。
 */
export function isDocWriteWithoutProtoMessage(content: string): boolean {
  const message = String(content || "");
  if (isGenerateRequirementsMessage(message)) return true;
  if (isGeneratePrdMessage(message)) return true;
  if (/^\s*\[form answers\s*[—–\-−]\s*req_clarify\]/i.test(message)) return true;
  if (/^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message)) {
    const protoOnly =
      /(?:pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]|只需画原型\s*[\[（(]*value:\s*proto_only)/i.test(
        message,
      );
    return !protoOnly;
  }
  return false;
}

/** 带产物的指令：禁止 Hermes --resume，避免旧会话带偏任务 */
export function isForceFullPromptMessage(content: string): boolean {
  return isCommandUserMessage(content);
}

/**
 * 兼容旧桌面端：旧版会把完整 PRD 拼进 generate_prototype 用户消息。
 * 服务端始终以数据库当前 revision 为唯一事实源，避免同一提示词重复携带两份 PRD。
 */
export function stripEmbeddedPrototypePrd(content: string): string {
  const message = String(content || "");
  if (!/^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message)) {
    return message;
  }
  return message
    .replace(
      /\n【当前\s*PRD(?:（[^】]*）)?】\s*\n[\s\S]*$/i,
      "\n【PRD 来源】\n服务端按影响范围读取数据库当前 PRD，并且只注入一次。",
    )
    .trim();
}

/** 历史里是否已走过 discovery 表单 */
export function historyHasDiscoveryAnswers(
  history: Array<{ role: string; content: string }>,
): boolean {
  return history.some(
    (m) =>
      m.role === "user" &&
      String(m.content || "").includes("[form answers — discovery]"),
  );
}

function substantiveLen(kind: "requirements" | "prd" | "prototype", raw: string): boolean {
  const t = String(raw || "").trim();
  if (!t) return false;
  if (kind === "prototype") {
    return (
      (/<(?:html|section|div|body)\b/i.test(t) && t.length > 80) || t.length > 200
    );
  }
  return t.length > 40;
}

/** 纯问答 / 解释，不像要改产品或开新稿 */
function looksLikeDocQuestion(message: string): boolean {
  const m = String(message || "").trim();
  if (!m) return false;
  const ask =
    /[?？]\s*$/.test(m) ||
    /^(什么|怎么|如何|为什么|为啥|能否|可以吗)/.test(m) ||
    /我?(如何|怎么|怎样)(能够|才能|可以)?/.test(m);
  if (ask && !/改|修改|调整|做成|生成|画一|加一[个个]|删|去掉|去除|移除|换成/.test(m)) {
    return true;
  }
  if (
    /写了什么|是什么意思|解释一下|帮我看看|看一下|总结一下|有没有/.test(m) &&
    !/改成|改掉|加上|删掉|生成|画/.test(m)
  ) {
    return true;
  }
  return false;
}

/**
 * 明确的位置调整指令。
 *
 * 这类表达经常省略「修改 / 移动」等动作词，例如：
 * 「caseID 应该在获取历史信息下方」。它已经给出了目标和目标位置，
 * 应直接进入 change_scope，而不是让 AI 再追问是否要修改。
 */
export function looksLikePositionalProductEdit(message: string): boolean {
  const m = String(message || "").trim();
  if (!m) return false;
  const position =
    /(?:上方|下方|前方|后方|前面|后面|之前|之后|左侧|右侧|顶部|底部)/;
  return (
    /(?:应该|应当|需要|需).{0,80}(?:在|放到|放在|置于|位于|移到|移动到|挪到|调整到).{0,80}(?:上方|下方|前方|后方|前面|后面|之前|之后|左侧|右侧|顶部|底部)/.test(
      m,
    ) ||
    (/(?:放到|放在|置于|位于|移到|移动到|挪到|调整到)/.test(m) &&
      position.test(m))
  );
}

function looksLikeModifyProduct(message: string): boolean {
  const m = String(message || "");
  // 含软改口吻：「不需要本周合计」「有点乱」「我的意思是…」也要走 change_scope
  return (
    looksLikePositionalProductEdit(m) ||
    /改|修改|调整|优化|修复|换成|改成|去掉|去除|移除|撤掉|清除|删除|增加|加上|新增|补上|挪|移动|放大|缩小|按钮|弹窗|抽屉|筛选项|交互|样式|布局|文案|字段|列表页|详情页|影响范围|不需要|不要了|别要|别再|别显示|拿掉|删掉|有点乱|太乱|挤成|并排|重做|重画|重绘|重新绘制|重新生成|重新调整|我的意思是|希望改成|应该是|应该按|排期条|甘特/.test(
      m,
    )
  );
}

function looksLikeNewWork(message: string): boolean {
  const m = String(message || "");
  return /帮我做|做一个|做一款|从零|新需求|新项目|完整流程|设计一[个款]|生成.?需求|生成.{0,16}(?:页面|界面|原型)|绘制.{0,8}(?:页面|界面|原型)|根据.{0,8}(?:截图|图片).{0,12}(?:生成|绘制|还原|重绘)|写.?需求分析|写.?PRD|画.?原型|只要.?分析|跳过.?分析|只需.?原型|产品设计|输出一?[个份张]?|输出.+页面|设计.+页面|做.+页面|新的页面|页面原型|直接设计/.test(
    m,
  );
}

/**
 * 智能体意图识别（规则兜底版）。
 * 正式对话优先走 AI 分类（chatIntentAi）；命令消息由调用方先拦截。
 */
export function classifyChatIntent(opts: {
  message: string;
  requirements?: string | null;
  prd?: string | null;
  prototype?: string | null;
  /** 已有影响范围条目数（>0 更倾向走修改表单） */
  scopeTitleCount?: number;
}): ChatIntent {
  const msg = String(opts.message || "").trim();
  if (!msg || isCommandUserMessage(msg)) return "other";

  const modify = looksLikeModifyProduct(msg);
  const neu = looksLikeNewWork(msg);
  // 先认改产品 / 新需求，避免短句「加上日期」被当成闲聊（≤16 字）
  if (!modify && !neu && isLightweightChatBrief(msg)) return "other";
  if (!modify && !neu && looksLikeDocQuestion(msg)) return "other";
  if (looksLikeDocQuestion(msg) && !modify) return "other";

  const hasReq = substantiveLen("requirements", opts.requirements || "");
  const hasPrd = substantiveLen("prd", opts.prd || "");
  const hasProto = substantiveLen("prototype", opts.prototype || "");
  const hasSome = hasReq || hasPrd || hasProto;
  const scopeN = Number(opts.scopeTitleCount || 0);
  // 左侧已有绑定范围本身就代表这是现有产品；不能因文档摘要较短，
  // 把“去除某查询条件”误判成新需求或普通对话。
  const canModify = scopeN > 0 || hasSome;

  // 已有产物 + 改动语气 → 修改路径
  if (canModify && modify) return "modify";
  // 已有产物 + 「再做/新做一块」也多半是改现有产品，走修改表单
  if (canModify && neu && (hasPrd || hasProto || scopeN > 0)) return "modify";
  // 尚无实质文档 / 明确新开 → 新需求路径
  if (!hasSome && (neu || msg.length >= 12)) return "new_work";
  if (!hasReq && neu) return "new_work";
  if (neu && !modify) return "new_work";
  if (modify && canModify) return "modify";
  return "other";
}

/**
 * 新需求：走 discovery 结构化表单。
 * 「在吗」等闲聊不会进这里。
 */
export function shouldOfferDiscoveryForm(opts: {
  message: string;
  history: Array<{ role: string; content: string }>;
  requirements?: string | null;
  prd?: string | null;
  prototype?: string | null;
  scopeTitleCount?: number;
  /** 若已由 AI/规则算好意图，则不再用关键词重判 */
  intent?: ChatIntent;
}): boolean {
  const msg = String(opts.message || "").trim();
  if (!msg || isCommandUserMessage(msg)) return false;

  const intent =
    opts.intent ??
    classifyChatIntent({
      message: msg,
      requirements: opts.requirements,
      prd: opts.prd,
      prototype: opts.prototype,
      scopeTitleCount: opts.scopeTitleCount,
    });
  if (intent !== "new_work") return false;
  if (opts.intent) return true; // Respect the AI/UI decision, not another keyword classifier.

  const reqLen = String(opts.requirements || "").trim().length;
  // 已有实质需求分析时，默认不再弹 discovery（改产品走 change_scope）
  if (reqLen > 40 && !/从零|重新生成需求分析|全新需求|新开一[个份]/.test(msg)) {
    return false;
  }
  // 已交过 discovery 且仍无需求分析：允许再出一次（上次可能只闲聊或中断）
  if (historyHasDiscoveryAnswers(opts.history) && reqLen > 40) {
    return /从零|重新生成需求分析|全新需求|新开一[个份]/.test(msg);
  }
  return true;
}

/**
 * 每个需求的首轮必须先经过结构化确认，不允许直接进入自由对话。
 * 若调用方已经判定要弹 change_scope，则由修改表单接管，不再弹 discovery。
 */
export function shouldForceFirstTurnForm(opts: {
  message: string;
  history: Array<{ role: string; content: string }>;
  changeScopeForm: boolean;
}): boolean {
  const message = String(opts.message || "").trim();
  if (!message || isCommandUserMessage(message) || opts.changeScopeForm) {
    return false;
  }
  return !opts.history.some((item) => item.role === "user");
}

/** 服务端下发的 discovery 表单（不调模型） */
export function buildDiscoveryFormMessage(): string {
  return `好的。

<question-form id="discovery">
{
  "lang": "zh-CN",
  "title": "快速确认",
  "description": "先选择生成模式，然后点继续。选择澄清流程时，AI 会先通过 grill-me Skill 动态提问，信息充分后生成 AI 问题清单，由你决定何时生成需求分析。",
  "questions": [
    {
      "id": "pipeline",
      "label": "生成模式",
      "type": "radio",
      "required": true,
      "default": "full_pipeline",
      "options": [
        {"label": "澄清需求 → 需求分析 → PRD → 原型", "value": "clarify_pipeline"},
        {"label": "需求分析 → PRD → 原型", "value": "full_pipeline"},
        {"label": "只要需求分析", "value": "req_only"},
        {"label": "需求分析 → PRD（不生成原型）", "value": "prd_from_brief"},
        {"label": "只需画原型", "value": "proto_only"}
      ]
    }
  ]
}
</question-form>`;
}

/** 仅“澄清需求”流程进入 grill-me 多轮访谈。 */
export function shouldStartRequirementsInterview(message: string): boolean {
  const value = String(message || "").trim();
  if (!/^\[form answers\s*[—–\-−]\s*discovery\]/i.test(value)) {
    return false;
  }
  return isClarifyPipeline(value);
}

/** 访谈完成后先停在 AI 问题清单，等待用户手动生成需求分析。 */
export function isClarifyPipeline(message: string): boolean {
  return /pipeline\s*[:=]\s*clarify_pipeline|\[value:\s*clarify_pipeline\]/i.test(
    String(message || ""),
  );
}

/**
 * 按本轮消息决定往提示词塞哪些文档。
 * 原型 HTML 永不走通用文档注入；修改路径只使用服务端校验后的最小源码。
 */
export function selectDocsForChatPrompt(
  message: string,
  docs: {
    requirements?: string | null;
    prd?: string | null;
    prototype?: string | null;
  },
): { requirements?: string; prd?: string; prototype?: string } {
  const msg = String(message || "");
  if(isPrototypeOnlyCreation(msg))return {};
  const isPatch = msg.startsWith("[patch — prototype]");
  const isScoped =
    msg.startsWith("[change — scoped]") ||
    msg.startsWith("[form answers — change_scope]");
  const isDiscovery = msg.startsWith("[form answers — discovery]");
  const isNext = msg.startsWith("[next —");
  const isGeneratePrototype =
    /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(msg);
  const isReqClarify = msg.startsWith("[form answers — req_clarify]");
  const needsDocs =
    isPatch || isScoped || isDiscovery || isNext || isReqClarify;

  if (!needsDocs) {
    return {};
  }

  const out: { requirements?: string; prd?: string; prototype?: string } = {};
  // 根据 PRD 绘制原型时只给当前范围 PRD，不再混入需求分析，避免两份
  // 语义来源冲突；proto_only 不属于 generate_prototype，仍按 Brief 工作。
  if (!isGeneratePrototype && docs.requirements?.trim()) {
    out.requirements = docs.requirements;
  }
  if (docs.prd?.trim()) out.prd = docs.prd;
  // 点选和按范围修改的正式目标源码都由路由生成 canonical 上下文；
  // 禁止在这里回退注入整份原型。
  return out;
}

/**
 * 给智能体的「影响范围名称清单」（非全文）。
 * 服务端已优先拦截 modify → change_scope；此处作兜底说明。
 */
export function formatScopeDirectoryHint(titles: string[]): string {
  const list = (titles || []).map((t) => String(t || "").trim()).filter(Boolean);
  if (!list.length) return "";
  return [
    "【影响范围目录（仅名称）】",
    "若本轮未被服务端拦截且用户要改产品，可输出 <question-form id=\"change_scope\">，选项用下列名称；闲聊/问答则直接短答，不要发表单。",
    ...list.map((t) => `- ${t}`),
    "",
  ].join("\n");
}
