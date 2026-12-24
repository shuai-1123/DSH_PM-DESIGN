import { createHash } from "node:crypto";

import {
  compactHtml,
  findFragmentByStableKey,
  replaceFragmentOnce,
  stripEphemeralPickerClasses,
} from "./prototypePatch.js";
import { listPrototypeSurfacesDeep } from "./prototypeSafety.js";
import {
  applyPrototypeNodeOperations,
  normalizePrototypeStyleName,
  normalizePrototypeNodeIds,
  prototypeNodeAttributes,
  prototypeNodeText,
  type PrototypeNodeOperation,
} from "./prototypeSource.js";

export const PROTOTYPE_OPERATIONS_ARTIFACT = "prototype-operations";

export type PrototypeOperation =
  | {
      op: "replace_text";
      targetRef: string;
      expectedTargetHash: string;
      planItemIds?: string[];
      oldText: string;
      newText: string;
    }
  | {
      op: "replace_fragment";
      targetRef: string;
      expectedTargetHash: string;
      planItemIds?: string[];
      beforeHtml: string;
      afterHtml: string;
    }
  | {
      op: "remove_fragment";
      targetRef: string;
      expectedTargetHash: string;
      planItemIds?: string[];
      beforeHtml: string;
    }
  | {
      op: "insert_before" | "insert_after";
      targetRef: string;
      expectedTargetHash: string;
      planItemIds?: string[];
      anchorHtml: string;
      html: string;
    }
  | {
      op: "replace_target";
      targetRef: string;
      expectedTargetHash: string;
      planItemIds?: string[];
      html: string;
    }
  | (PrototypeNodeOperation & {
      targetRef: string;
      expectedTargetHash: string;
      planItemIds?: string[];
    });

export type ConfirmedChangeRequirement = {
  requirementId: string;
  text: string;
};

export type PrototypeChangePlanItem = {
  planItemId: string;
  requirementId: string;
  action: "remove" | "add" | "rename" | "update" | "navigation_rename";
  targetRef: string;
  description: string;
  beforeText?: string;
  afterText?: string;
};

export type PrototypeOperationEnvelope = {
  version: 1 | 2 | 3;
  baseRevision: number;
  changePlan?: PrototypeChangePlanItem[];
  operations: PrototypeOperation[];
};

export type PrototypeOperationTarget = {
  ref: string;
  kind: "surface" | "component";
  id?: string;
  scope?: string;
  html: string;
  /** 只有用户显式选择整个页面/弹窗，或点选了这个组件时才允许整体替换。 */
  allowReplaceTarget?: boolean;
  /** 用户只要求挪位置时，只能改这些节点的样式，不能删除或重写其它内容。 */
  styleOnly?: boolean;
  allowedNodeIds?: string[];
};

export type PrototypeOperationReceipt = {
  index: number;
  op: PrototypeOperation["op"];
  targetRef: string;
  /** 由服务端实际执行的 operation 原样带回，供 changePlan 做事务回执验收。 */
  planItemIds: string[];
  beforeHash: string;
  afterHash: string;
  /** 节点级操作的精确回执；在路径 ID 重排前采集。 */
  nodeId?: string;
  beforeNodeText?: string | null;
  afterNodeText?: string | null;
  /** 节点属性的精确前后快照，用于 placeholder/title/aria-label 等文案验收。 */
  beforeNodeAttributes?: Record<string, string> | null;
  afterNodeAttributes?: Record<string, string> | null;
  nodeRemoved?: boolean;
  /** Server verified the delete target was already absent. */
  nodeAlreadyAbsent?: boolean;
  /** This operation was skipped because its target was absent. */
  nodeNotFound?: boolean;
};

export type ApplyPrototypeOperationsResult =
  | {
      ok: true;
      html: string;
      changed: boolean;
      receipts: PrototypeOperationReceipt[];
      touchedTargetRefs: string[];
    }
  | { ok: false; html: string; reason: string };

type PrototypeIntentAssertion =
  | { kind: "remove"; label: string }
  | { kind: "add"; label: string }
  | { kind: "rename"; from: string; to: string };

/** 截图/参考图表达的是视觉结果，不应被当成必须出现在页面上的字面文案。 */
export function isVisualReferencePrototypeIntent(value: string): boolean {
  return /(?:根据|按照|参考|对照|如|以|跟随).{0,18}(?:截图|图片|参考图|原型图|图示)|(?:截图|图片|参考图|原型图|图示).{0,18}(?:修改|调整|生成|还原|设计|重绘|替换|一致|一样)/i.test(
    String(value || ""),
  );
}

/** 这些名称描述结构/样式，不代表页面必须逐字展示同名文本。 */
export function isNonLiteralVisualPrototypeLabel(value: string): boolean {
  const label = cleanIntentLabel(value)
    .replace(/^(?:一个|一块|一处|该|这个|当前|对应的?)/, "")
    .trim();
  return /(?:截图|图片|参考图|图示|视觉|样式|布局|区块|区域|版块|模块|卡片|图表|图形|图标|背景|底色|边框|间距|色彩|颜色|容器|面板|分栏|结构|效果|部分|位置)/i.test(
    label,
  );
}

export function prototypeSourceHash(value: string): string {
  return createHash("sha256").update(String(value || "")).digest("hex");
}

function cleanIntentLabel(value: string): string {
  return String(value || "")
    .replace(/^[「『“"'\s]+|[」』”"'\s]+$/g, "")
    .replace(/^(?:将|把|需要|请|再|同时)\s*/, "")
    // “新增了店铺字段”里的“了”是完成体助词，不属于业务字段名。
    // addition 正则从“新增”之后截取，因此需要在这里统一剥离。
    .replace(/^了\s*/, "")
    .replace(
      /(?:这|该)?(?:两个|三个|这些)?(?:查询条件|筛选条件|字段|按钮|表格列|列|选项|模块|内容|文案)$/g,
      "",
    )
    .replace(/(?:的)?(?:操作|入口)$/g, "")
    .trim();
}

/**
 * Open Design 式结果锚点：自然语言里的“卡片/区块/按钮”是组件类型，
 * 不是页面必须逐字展示的业务文案。验收时只核对稳定的业务锚点，例如
 * “BM订单缺陷率的卡片”应核对节点文字“BM订单缺陷率”，而不是要求
 * 页面出现整句任务描述。
 */
export function prototypeIntentSemanticAnchor(value: string): string {
  const label = cleanIntentLabel(value);
  const withoutPresentationSuffix = label
    // “关键词的字段展示”描述的是字段如何呈现，稳定业务锚点仍是“关键词”。
    // 文件源码和结构化操作必须使用同一套归一化，否则前者会错误要求页面
    // 逐字出现整句自然语言，而后者只校验实际字段名。
    .replace(/(?:的)?(?:字段|内容|文案|值)(?:的)?(?:展示|显示)?$/i, "")
    .trim();
  const withoutComponentType = withoutPresentationSuffix
    .replace(
      /(?:的(?:数据卡片|指标卡片|统计卡片|信息卡片|数据卡|指标卡|统计卡|信息卡|卡片|区块|版块|区域|模块|面板|列表|表格|图表|按钮|输入框|选择框|下拉框)|(?:数据卡片|指标卡片|统计卡片|信息卡片|数据卡|指标卡|统计卡|信息卡|卡片))$/i,
      "",
    )
    .trim();
  return withoutComponentType.length >= 2 ? withoutComponentType : label;
}

function cleanRenameLabel(value: string): string {
  return cleanIntentLabel(value)
    .replace(/^(?:(?:还是|仍然|仍旧|继续|请|麻烦|需要|希望|将|把)\s*)+/, "")
    .replace(/^(?:左侧|右侧|顶部|底部|中间)\s*/, "")
    .replace(/^(?:一级|二级)?(?:子)?(?:菜单|导航)\s*/, "")
    .replace(/(?:tab|页签)(?:标题|名称|文案)?$/i, "")
    .replace(/(?:按钮|操作)(?:标题|名称|文案)?$/i, "")
    .trim();
}

/** 把“1、… 2、…”这样的单行编号需求拆成独立语义段，避免删除项吞掉后续改名项。 */
function normalizeNumberedIntent(value: string): string {
  return String(value || "")
    .replace(/(?:^|[\s；;])\d{1,2}\s*[、.．)]\s*/g, "\n")
    .replace(/^\s*\n/, "")
    .trim();
}

/**
 * 表单中已经由用户确认的原句只负责划分需求单元，不在这里判断增删改语义。
 * requirement_id 由原句和顺序生成，同一份表单重试时保持稳定。
 */
export function buildConfirmedChangeRequirements(
  userIntent: string,
): ConfirmedChangeRequirement[] {
  const raw = String(userIntent || "").replace(/\r/g, "\n").trim();
  if (!raw) return [];
  const numbered = normalizeNumberedIntent(raw)
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const lineItems = raw
    .split(/\n+/)
    .map((item) => item.replace(/^\s*(?:[-*•]|\d{1,2}\s*[、.．)])\s*/, "").trim())
    .filter(Boolean);
  const items = numbered.length > 1 ? numbered : lineItems.length > 1 ? lineItems : [raw];
  return items.slice(0, 40).map((text, index) => ({
    requirementId: `req-${createHash("sha1")
      .update(`${index}:${text}`)
      .digest("hex")
      .slice(0, 10)}`,
    text,
  }));
}

function splitIntentLabels(value: string): string[] {
  return String(value || "")
    .split(/[、，,]|(?:以及|及|和|与)/)
    .map(cleanIntentLabel)
    .filter((label) => label.length >= 1 && label.length <= 40);
}

export function extractPrototypeIntentAssertions(
  userIntent: string,
): PrototypeIntentAssertion[] {
  const text = normalizeNumberedIntent(
    String(userIntent || "").replace(/\r/g, "\n"),
  );
  // 公共菜单不属于所选 screen/modal 的 canonical target；它由
  // applyExplicitPrototypeNavigationLabelEdits 按 data-screen 单独事务修改。
  // 从通用内容断言中剔除，避免要求 AI 越权重画公共壳层。
  const contentText = text.replace(
    /(?:子菜单|菜单|导航)\s*[「『“"']?[^，。；;\n]{1,40}?[」』”"']?\s*(?:改为|改成|重命名为|替换为)\s*[「『“"']?[^，。；;\n]{1,40}?[」』”"']?(?=[，。；;\n]|$)/gi,
    "",
  );
  // 转折句前半段通常是在描述当前状态，不是本轮动作：
  // “虽然新增了店铺字段，但是没有新增店铺A的值”只应验收“店铺A”。
  // 否则会把已经存在的“店铺”再次当作新增要求，造成正确产物无法回填。
  const actionableText = contentText.replace(
    /(?:^|[，。；;\n])\s*(?:[^，。；;\n]{0,60}?(?:虽然|尽管)[^，。；;\n]{1,120}?|(?:已经|已|之前|原来|目前|当前)[^，。；;\n]{1,120}?)(?:，\s*)?(?:但是|但|不过|只是)(?=[^，。；;\n])/g,
    "",
  );
  // 位置参照物可能本身以动作词开头，例如“全部问题移到新增问题左侧”。
  // 这里的“新增问题”是既有页签名称，不是“新增 问题左侧”的动作。
  // 先保护参照名称中的动作词；移动本身由 changePlan + 节点回执验收。
  const assertionText = actionableText.replace(
    /((?:移到|移动到|放到|放在|调整到|挪到)\s*)?(新增|增加|添加|删除|移除|隐藏)(?=[^，。；;\n]{1,40}?(?:左侧|右侧|前面|后面|之前|之后|上方|下方))/g,
    (whole, positionPrefix, actionWord) =>
      positionPrefix
        ? `${positionPrefix}__PM_POSITION_REFERENCE_${
            /新增|增加|添加/.test(actionWord) ? "ADD" : "REMOVE"
          }__`
        : whole,
  );
  const assertions: PrototypeIntentAssertion[] = [];
  const push = (assertion: PrototypeIntentAssertion) => {
    const key = JSON.stringify(assertion);
    if (!assertions.some((existing) => JSON.stringify(existing) === key)) {
      assertions.push(assertion);
    }
  };

  const renameQuoted =
    /(?:将|把)?\s*[「『“"']([^」』”"']{1,40})[」』”"']\s*(?:改为|改成|重命名为|替换为)\s*[「『“"']([^」』”"']{1,40})[」』”"']/g;
  for (const match of assertionText.matchAll(renameQuoted)) {
    const from = cleanRenameLabel(match[1] || "");
    const to = cleanRenameLabel(match[2] || "");
    if (from && to && from !== to) push({ kind: "rename", from, to });
  }

  const renamePlain =
    /(?:将|把)?\s*([^，。；;\n]{1,60}?)\s*(?:改为|改成|重命名为|替换为)\s*([^，。；;\n]{1,60})/g;
  for (const match of assertionText.matchAll(renamePlain)) {
    const from = cleanRenameLabel(match[1] || "");
    const to = cleanRenameLabel(match[2] || "");
    if (from && to && from !== to) push({ kind: "rename", from, to });
  }

  const removal =
    /(?:去掉|去除|删除|移除|拿掉|隐藏|不显示)\s*([^，。；;\n]{1,80}?)(?=(?:这|该)?(?:两个|三个|这些)?(?:查询条件|筛选条件|字段|按钮|表格列|列|选项|模块|内容|文案)?(?:[，。；;\n]|$))/g;
  for (const match of assertionText.matchAll(removal)) {
    for (const label of splitIntentLabels(match[1] || "")) {
      push({ kind: "remove", label });
    }
  }

  const addition =
    /(?:新增|增加|添加|加上)\s*([^，。；;\n]{1,80}?)(?=(?:这|该)?(?:两个|三个|这些)?(?:查询条件|筛选条件|字段|按钮|表格列|列|选项|模块|内容|文案)?(?:[，。；;\n]|$))/g;
  for (const match of assertionText.matchAll(addition)) {
    for (const label of splitIntentLabels(match[1] || "")) {
      push({ kind: "add", label });
    }
  }
  return assertions.slice(0, 20);
}

function operationBeforeText(operation: PrototypeOperation): string {
  if (operation.op === "replace_text") return operation.oldText;
  if (operation.op === "replace_fragment" || operation.op === "remove_fragment") {
    return operation.beforeHtml;
  }
  if (operation.op === "insert_before" || operation.op === "insert_after") {
    return "anchorHtml" in operation ? operation.anchorHtml : "";
  }
  return "";
}

function operationAfterText(operation: PrototypeOperation): string {
  if (operation.op === "replace_text") return operation.newText;
  if (operation.op === "replace_fragment") return operation.afterHtml;
  if (operation.op === "insert_before" || operation.op === "insert_after") {
    return operation.html;
  }
  if (operation.op === "replace_target") return operation.html;
  if (operation.op === "set_text") return operation.text;
  if (operation.op === "set_outer_html") return operation.html;
  return "";
}

function visibleTextNodes(html: string): string[] {
  return String(html || "")
    .split(/<[^>]+>/g)
    .map((text) => text.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function normalizedSemanticText(value: string): string {
  return String(value || "").replace(/\s+/g, "").toLowerCase();
}

export type PrototypeControlKind =
  | "select-multiple"
  | "select-single"
  | "checkbox"
  | "radio"
  | "text-input"
  | "date-input"
  | "switch";

/** “改为下拉多选”描述的是控件结构，不是要求页面显示“下拉多选”文案。 */
export function prototypeIntentControlKind(
  value: string | null | undefined,
): PrototypeControlKind | null {
  const text = normalizedSemanticText(value || "")
    .replace(/(?:控件|组件|选择器|框)$/g, "")
    .trim();
  if (/^(?:下拉.*多选|多选.*下拉|multiselect)$/i.test(text)) {
    return "select-multiple";
  }
  if (/^(?:下拉(?:单选|选择)?|select|combobox)$/i.test(text)) {
    return "select-single";
  }
  if (/^(?:复选|勾选|checkbox)$/i.test(text)) return "checkbox";
  if (/^(?:单选|radio)$/i.test(text)) return "radio";
  if (/^(?:日期|日期范围|date|daterange)$/i.test(text)) return "date-input";
  if (/^(?:开关|switch|toggle)$/i.test(text)) return "switch";
  if (/^(?:输入|文本输入|文本|input|textarea)$/i.test(text)) {
    return "text-input";
  }
  return null;
}

function controlPattern(kind: PrototypeControlKind): RegExp {
  if (kind === "select-multiple") {
    return /<select\b(?=[^>]*\bmultiple\b)[^>]*>|\baria-multiselectable\s*=\s*(["'])true\1|\bclass\s*=\s*(["'])[^"']*(?:multi[-_ ]?select|multiselect|select[-_ ]?multiple)[^"']*\2/i;
  }
  if (kind === "select-single") {
    return /<select\b[^>]*>|\brole\s*=\s*(["'])(?:combobox|listbox)\1|\bclass\s*=\s*(["'])[^"']*(?:select|dropdown)[^"']*\2/i;
  }
  if (kind === "checkbox") return /<input\b(?=[^>]*\btype\s*=\s*(["'])checkbox\1)[^>]*>/i;
  if (kind === "radio") return /<input\b(?=[^>]*\btype\s*=\s*(["'])radio\1)[^>]*>/i;
  if (kind === "date-input") {
    return /<input\b(?=[^>]*\btype\s*=\s*(["'])(?:date|datetime-local)\1)[^>]*>|\bclass\s*=\s*(["'])[^"']*(?:date[-_ ]?picker|date[-_ ]?range)[^"']*\2/i;
  }
  if (kind === "switch") {
    return /\brole\s*=\s*(["'])switch\1|<input\b(?=[^>]*\btype\s*=\s*(["'])checkbox\2)(?=[^>]*\bclass\s*=\s*(["'])[^"']*(?:switch|toggle)[^"']*\3)[^>]*>/i;
  }
  return /<textarea\b[^>]*>|<input\b(?![^>]*\btype\s*=\s*(["'])(?:checkbox|radio|date|datetime-local)\1)[^>]*>/i;
}

/**
 * 只在业务字段标签附近核对控件，避免页面里其它下拉框让错误结果蒙混过关。
 * 同时兼容原生表单控件与常见的 role/class 自绘组件。
 */
export function prototypeControlRequirementSatisfied(
  html: string,
  fieldLabel: string,
  controlDescription: string,
): boolean {
  const kind = prototypeIntentControlKind(controlDescription);
  const label = String(fieldLabel || "").trim();
  if (!kind || !label) return false;
  const source = String(html || "")
    .replace(/<!--[^]*?-->/g, " ")
    .replace(/<(?:style|script)\b[^>]*>[^]*?<\/(?:style|script)\s*>/gi, " ");
  const lowerSource = source.toLowerCase();
  const lowerLabel = label.toLowerCase();
  let offset = 0;
  while (offset < lowerSource.length) {
    const index = lowerSource.indexOf(lowerLabel, offset);
    if (index < 0) break;
    const nearby = source.slice(Math.max(0, index - 800), index + label.length + 1600);
    if (controlPattern(kind).test(nearby)) return true;
    offset = index + Math.max(1, lowerLabel.length);
  }
  return false;
}

/**
 * 一个 changePlan 项可以描述一组同时新增的控件，例如“日期、店铺查询条件”。
 * Agent 往往会把它们渲染为多个独立 label；验收不能反过来要求页面存在
 * 一个逐字为“日期、店铺”的节点，否则真实改动已经落到候选源码也会被误拒绝。
 */
function semanticAnchorParts(value: string): string[] {
  const parts = String(value || "")
    .split(/[、，,；;|/]|(?:以及|和|与)/)
    .map((part) => normalizedSemanticText(part).replace(/^[：:]+|[：:]+$/g, ""))
    .filter(Boolean);
  return parts.length ? parts : [normalizedSemanticText(value)].filter(Boolean);
}

function normalizedSemanticNodeLabel(value: string): string {
  return normalizedSemanticText(value).replace(
    /^[：:：；;，,、]+|[：:；;，,、]+$/g,
    "",
  );
}

/** 业务锚点以独立节点为优先，避免 BM 被 FBM 的子串误命中。 */
function nodesContainSemanticAnchor(nodes: string[], value: string): boolean {
  const anchors = semanticAnchorParts(value);
  return (
    anchors.length > 0 &&
    anchors.every((anchor) =>
      nodes.some((node) => normalizedSemanticNodeLabel(node) === anchor),
    )
  );
}

function textContainsSemanticAnchor(actual: string, expected: string): boolean {
  const text = normalizedSemanticText(actual);
  const anchors = semanticAnchorParts(expected);
  if (!anchors.length) return false;
  return anchors.every((anchor) => textContainsSingleSemanticAnchor(text, anchor));
}

function textContainsSingleSemanticAnchor(text: string, anchor: string): boolean {
  let offset = 0;
  while (offset <= text.length - anchor.length) {
    const index = text.indexOf(anchor, offset);
    if (index < 0) return false;
    const before = index > 0 ? text[index - 1] : "";
    const after = text[index + anchor.length] || "";
    const startsLatin = /^[a-z0-9]/i.test(anchor);
    const endsLatin = /[a-z0-9]$/i.test(anchor);
    if (
      (!startsLatin || !/[a-z0-9]/i.test(before)) &&
      (!endsLatin || !/[a-z0-9]/i.test(after))
    ) {
      return true;
    }
    offset = index + 1;
  }
  return false;
}

function visibleTextCoversAnchor(actual: string, expected: string): boolean {
  const want = String(expected || "").replace(/\s+/g, " ").trim();
  if (!want) return true;
  const got = String(actual || "").replace(/\s+/g, " ").trim();
  if (got.includes(want)) return true;
  const tokens = want
    .split(/[\s、,，;；:：/|]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2);
  return tokens.length > 0 && tokens.every((token) => got.includes(token));
}

/**
 * 对用户明确写出的增删改逐项核对操作清单。这里只验证能够确定的字面要求；
 * 模糊视觉/布局意图仍交给后续 DOM 安全校验与用户预览确认。
 */
export function validatePrototypeOperationIntentCoverage(
  userIntent: string,
  envelope: PrototypeOperationEnvelope,
  context?: {
    targets: PrototypeOperationTarget[];
    resultingHtml: string;
    confirmedRequirements?: ConfirmedChangeRequirement[];
    appliedNavigationEdits?: Array<{ from: string; to: string }>;
    receipts?: PrototypeOperationReceipt[];
    /** 本轮真实附带图片；视觉描述只验收节点改动，不做字面文本包含校验。 */
    hasImageReference?: boolean;
  },
): string | null {
  const visualReferenceIntent = Boolean(
    context?.hasImageReference && isVisualReferencePrototypeIntent(userIntent),
  );
  if (envelope.version >= 2) {
    const confirmed = context?.confirmedRequirements || [];
    const plan = envelope.changePlan || [];
    if (!confirmed.length) return "结构化修改缺少用户确认的 requirement_id";
    const confirmedIds = new Set(confirmed.map((item) => item.requirementId));
    const representedIds = new Set(plan.map((item) => item.requirementId));
    const missingRequirements = confirmed.filter(
      (item) => !representedIds.has(item.requirementId),
    );
    const unknownRequirements = plan.filter(
      (item) => !confirmedIds.has(item.requirementId),
    );
    if (missingRequirements.length || unknownRequirements.length) {
      return [
        missingRequirements.length
          ? `changePlan 遗漏已确认需求：${missingRequirements.map((item) => item.text).join("、")}`
          : "",
        unknownRequirements.length
          ? `changePlan 含未确认 requirement_id：${unknownRequirements.map((item) => item.requirementId).join("、")}`
          : "",
      ]
        .filter(Boolean)
        .join("；");
    }
    const planById = new Map(plan.map((item) => [item.planItemId, item]));
    const badOperationLink = envelope.operations.find((operation) =>
      (operation.planItemIds || []).some((id) => !planById.has(id)),
    );
    if (badOperationLink) return "原型操作关联了不存在的 planItemId";
    const targetByRef = new Map(
      (context?.targets || []).map((target) => [target.ref, target]),
    );
    const linkedPlanIds = new Set(
      envelope.operations.flatMap((operation) => operation.planItemIds || []),
    );
    const appliedNavigation = context?.appliedNavigationEdits || [];
    const failedPlanItems: string[] = [];
    for (const item of plan) {
      if (item.action === "navigation_rename") {
        const applied = appliedNavigation.some(
          (edit) => edit.from === item.beforeText && edit.to === item.afterText,
        );
        if (!applied) failedPlanItems.push(item.description);
        continue;
      }
      const target = targetByRef.get(item.targetRef);
      if (!target || !context) {
        failedPlanItems.push(item.description);
        continue;
      }
      if (!linkedPlanIds.has(item.planItemId)) {
        failedPlanItems.push(item.description);
        continue;
      }
      const afterTargetHtml = locateTarget(context.resultingHtml, target) || "";
      const afterNodes = visibleTextNodes(afterTargetHtml);
      const beforeNodes = visibleTextNodes(target.html);
      const afterContainsText = (value?: string) =>
        Boolean(value) && afterNodes.some((node) => node.includes(value!));
      const addSemanticAnchor = item.afterText
        ? prototypeIntentSemanticAnchor(item.afterText)
        : "";
      const afterContainsAddSemanticAnchor =
        Boolean(addSemanticAnchor) &&
        nodesContainSemanticAnchor(afterNodes, addSemanticAnchor);
      const renameControlKind =
        item.action === "rename"
          ? prototypeIntentControlKind(item.afterText)
          : null;
      const renameControlSatisfied = Boolean(
        renameControlKind &&
          item.beforeText &&
          prototypeControlRequirementSatisfied(
            afterTargetHtml,
            item.beforeText,
            item.afterText || "",
          ),
      );
      const changed =
        prototypeSourceHash(target.html) !==
        prototypeSourceHash(locateTarget(context.resultingHtml, target) || "");
      const linkedOperations = envelope.operations.filter((operation) =>
        operation.planItemIds?.includes(item.planItemId),
      );
      const linkedOperationChanged = linkedOperations.some(
        (operation) =>
          prototypeSourceHash(operationBeforeText(operation)) !==
          prototypeSourceHash(operationAfterText(operation)),
      );
      const receiptChanged = context.receipts
        ? context.receipts.some(
            (receipt) =>
              receipt.targetRef === item.targetRef &&
              receipt.planItemIds.includes(item.planItemId) &&
              receipt.beforeHash !== receipt.afterHash,
          )
        : linkedOperationChanged;
      const planReceipts = (context.receipts || []).filter(
        (receipt) =>
          receipt.targetRef === item.targetRef &&
          receipt.planItemIds.includes(item.planItemId),
      );
      // A missing target is an intentional skip, not an unmet delivery. Other
      // plan items and operations still undergo their normal final checks.
      if (planReceipts.length && planReceipts.every(receipt => receipt.nodeNotFound)) continue;
      const linkedReceipts = planReceipts.filter(
        (receipt) => receipt.beforeHash !== receipt.afterHash,
      );
      const receiptContent = (
        receipt: PrototypeOperationReceipt,
        side: "before" | "after",
      ) => {
        const text =
          side === "before" ? receipt.beforeNodeText : receipt.afterNodeText;
        const attributes =
          side === "before"
            ? receipt.beforeNodeAttributes
            : receipt.afterNodeAttributes;
        return [text || "", ...Object.values(attributes || {})]
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      };
      const receiptCoversChange = (
        beforeText?: string,
        afterText?: string,
      ) =>
        linkedReceipts.some((receipt) => {
          const before = receiptContent(receipt, "before");
          const after = receiptContent(receipt, "after");
          return (
            (!beforeText || visibleTextCoversAnchor(before, beforeText)) &&
            (!afterText || visibleTextCoversAnchor(after, afterText)) &&
            (!beforeText || before !== after)
          );
        });
      const operationAlreadySatisfied = linkedOperations.some((operation) => {
        if (!("nodeId" in operation)) return false;
        const receipt = planReceipts.find(
          (candidate) =>
            candidate.op === operation.op &&
            candidate.nodeId === operation.nodeId &&
            candidate.beforeHash === candidate.afterHash,
        );
        if (!receipt) return false;
        if (operation.op === "set_text") {
          return (
            String(receipt.beforeNodeText || "").replace(/\s+/g, " ").trim() ===
            String(operation.text || "").replace(/\s+/g, " ").trim()
          );
        }
        if (operation.op === "set_attributes") {
          const attributes = receipt.beforeNodeAttributes || {};
          return Object.entries(operation.attributes).every(([name, value]) =>
            value == null
              ? !(name.toLowerCase() in attributes)
              : attributes[name.toLowerCase()] === value,
          );
        }
        if (operation.op === "set_style") {
          const style = new Map(
            String(receipt.beforeNodeAttributes?.style || "")
              .split(";")
              .map((entry) => entry.split(":"))
              .filter((entry) => entry.length >= 2)
              .map(([name, ...value]) => [
                String(name || "").trim().toLowerCase(),
                value.join(":").trim(),
              ]),
          );
          return Object.entries(operation.style).every(([name, value]) =>
            value == null
              ? !style.has(normalizePrototypeStyleName(name))
              : style.get(normalizePrototypeStyleName(name)) === value.trim(),
          );
        }
        // set_outer_html 成功执行且节点源码哈希未变，表示目标已经是所求源码。
        return operation.op === "set_outer_html";
      });
      const receiptAlreadyCoversFinalState =
        operationAlreadySatisfied &&
        planReceipts.some((receipt) => {
          if (receipt.beforeHash !== receipt.afterHash) return false;
          const current = receiptContent(receipt, "before");
          const currentText = String(receipt.beforeNodeText || "")
            .replace(/\s+/g, " ")
            .trim();
          const before = String(item.beforeText || "").replace(/\s+/g, " ").trim();
          return (
            (!item.afterText || visibleTextCoversAnchor(current, item.afterText)) &&
            (!before || currentText !== before)
          );
        });
      const compatibleOperation = linkedOperations.some((operation) => {
        if (operation.op === "replace_target") return true;
        if (item.action === "remove") {
          return (
            operation.op === "remove_fragment" ||
            operation.op === "remove_node" ||
            operation.op === "replace_fragment" ||
            operation.op === "set_outer_html" ||
            (operation.op === "replace_text" && !operation.newText)
          );
        }
        if (item.action === "add") {
          return (
            operation.op === "insert_before" ||
            operation.op === "insert_after" ||
            operation.op === "replace_fragment" ||
            operation.op === "set_outer_html"
          );
        }
        if (item.action === "rename") {
          return (
            operation.op === "replace_text" ||
            operation.op === "replace_fragment" ||
            operation.op === "set_text" ||
            operation.op === "set_attributes" ||
            operation.op === "set_outer_html"
          );
        }
        return true;
      });
      // Open Design 式节点验收：删除只核对实际被补丁命中的稳定节点/源码片段，
      // 不再要求整个页面里都不能出现同名文字。菜单、页签和标题经常合法重名，
      // 用整页文本做否定判断会把已经成功的局部删除误判为失败。
      const removalProvedByPatch = linkedOperations.some((operation) => {
        const changedReceipt = linkedReceipts.find(
          (receipt) =>
            receipt.op === operation.op &&
            (!("nodeId" in operation) || receipt.nodeId === operation.nodeId),
        );
        // v3 正式链路必须以服务端回执为准；旧 v2/单元调用没有回执时，
        // 仍允许使用操作本身的前后内容差异做兼容验收。
        if (
          !changedReceipt &&
          (context.receipts !== undefined ||
            prototypeSourceHash(operationBeforeText(operation)) ===
              prototypeSourceHash(operationAfterText(operation)))
        ) {
          return false;
        }
        const expected = String(item.beforeText || "").replace(/\s+/g, " ").trim();
        if ("nodeId" in operation) {
          if (!changedReceipt) return false;
          const before = receiptContent(changedReceipt, "before");
          const after = receiptContent(changedReceipt, "after");
          if (!visibleTextCoversAnchor(before, expected)) return false;
          if (operation.op === "remove_node") {
            return changedReceipt.nodeRemoved === true;
          }
          return !expected || !after.includes(expected);
        }
        const beforeSource =
          operation.op === "replace_target"
            ? target.html
            : operationBeforeText(operation);
        const afterSource =
          operation.op === "replace_target"
            ? locateTarget(context.resultingHtml, target) || ""
            : operationAfterText(operation);
        const beforeText = visibleTextNodes(beforeSource).join(" ");
        const afterText = visibleTextNodes(afterSource).join(" ");
        return (
          visibleTextCoversAnchor(beforeText, expected) &&
          (!expected || !visibleTextCoversAnchor(afterText, expected))
        );
      });
      const deletionAlreadySatisfied = planReceipts.some(receipt => receipt.op === "remove_node" && receipt.nodeAlreadyAbsent === true);
      const satisfied =
        item.action === "remove"
          ? deletionAlreadySatisfied || changed &&
            receiptChanged &&
            compatibleOperation &&
            removalProvedByPatch
        : item.action === "add"
            ? changed &&
              receiptChanged &&
              compatibleOperation &&
              (visualReferenceIntent &&
                isNonLiteralVisualPrototypeLabel(
                  item.afterText || item.description,
                ) ||
                !item.afterText ||
                afterContainsAddSemanticAnchor ||
                linkedReceipts.some((receipt) =>
                  textContainsSemanticAnchor(
                    receiptContent(receipt, "after"),
                    addSemanticAnchor,
                  ),
                ) ||
                linkedOperations.some((operation) =>
                  nodesContainSemanticAnchor(
                    visibleTextNodes(operationAfterText(operation)),
                    addSemanticAnchor,
                  ),
                ))
            : item.action === "rename"
              ? renameControlKind
                ? changed &&
                  receiptChanged &&
                  compatibleOperation &&
                  renameControlSatisfied
                : (changed || receiptAlreadyCoversFinalState) &&
                  (receiptChanged || receiptAlreadyCoversFinalState) &&
                  compatibleOperation &&
                  (envelope.version === 3
                    ? receiptAlreadyCoversFinalState ||
                      receiptCoversChange(item.beforeText, item.afterText) ||
                      ((!item.beforeText ||
                          beforeNodes.some((node) => node.includes(item.beforeText!))) &&
                        (!item.afterText || afterContainsText(item.afterText)) &&
                        (!item.beforeText ||
                          !afterNodes.some((node) => node === item.beforeText)))
                    : linkedOperations.some(
                        (operation) =>
                          (!item.beforeText ||
                            operationBeforeText(operation).includes(item.beforeText)) &&
                          (!item.afterText ||
                            operationAfterText(operation).includes(item.afterText)),
                      ))
              : changed && receiptChanged && compatibleOperation;
      if (!satisfied) failedPlanItems.push(item.description);
    }
    return failedPlanItems.length
      ? `结构化 changePlan 未通过最终原型验收：${failedPlanItems.join("、")}`
      : null;
  }
  const assertions = extractPrototypeIntentAssertions(userIntent).filter(
    (assertion) =>
      !(
        visualReferenceIntent &&
        assertion.kind === "add" &&
        isNonLiteralVisualPrototypeLabel(assertion.label)
      ),
  );
  if (!assertions.length) return null;
  const canonicalBeforeHtml = context
    ? context.targets.map((target) => target.html).join("\n")
    : "";
  const canonicalAfterHtml = context
    ? context.targets
        .map((target) => locateTarget(context.resultingHtml, target) || "")
        .join("\n")
    : "";
  const canonicalBeforeNodes = visibleTextNodes(canonicalBeforeHtml);
  const canonicalAfterNodes = visibleTextNodes(canonicalAfterHtml);
  const beforeContains = (label: string) =>
    canonicalBeforeNodes.some((node) => node.includes(label));
  const afterContains = (label: string) =>
    canonicalAfterNodes.some((node) => node.includes(label));
  const afterHasExactLabel = (label: string) =>
    canonicalAfterNodes.some((node) => node === label);
  const missing: string[] = [];
  for (const assertion of assertions) {
    const addSemanticAnchor =
      assertion.kind === "add"
        ? prototypeIntentSemanticAnchor(assertion.label)
        : "";
    const coveredByFinalState = context
      ? assertion.kind === "remove"
        ? beforeContains(assertion.label) && !afterContains(assertion.label)
        : assertion.kind === "add"
          ? !nodesContainSemanticAnchor(
              canonicalBeforeNodes,
              addSemanticAnchor,
            ) &&
            nodesContainSemanticAnchor(canonicalAfterNodes, addSemanticAnchor)
          : prototypeIntentControlKind(assertion.to)
            ? prototypeControlRequirementSatisfied(
                canonicalAfterHtml,
                assertion.from,
                assertion.to,
              )
            : beforeContains(assertion.from) &&
              afterContains(assertion.to) &&
              !afterHasExactLabel(assertion.from)
      : false;
    const coveredByOperation = envelope.operations.some((operation) => {
      const before = operationBeforeText(operation);
      const after = operationAfterText(operation);
      if (assertion.kind === "remove") {
        return before.includes(assertion.label) && !after.includes(assertion.label);
      }
      if (assertion.kind === "add") {
        return (
          nodesContainSemanticAnchor(
            visibleTextNodes(after),
            addSemanticAnchor,
          ) &&
          !nodesContainSemanticAnchor(
            visibleTextNodes(before),
            addSemanticAnchor,
          )
        );
      }
      return prototypeIntentControlKind(assertion.to)
        ? prototypeControlRequirementSatisfied(
            operationAfterText(operation),
            assertion.from,
            assertion.to,
          )
        : before.includes(assertion.from) &&
            after.includes(assertion.to) &&
            !after.includes(assertion.from);
    });
    if (!coveredByFinalState && !coveredByOperation) {
      missing.push(
        assertion.kind === "rename"
          ? `“${assertion.from}”改为“${assertion.to}”`
          : `${assertion.kind === "remove" ? "删除" : "新增"}“${assertion.label}”`,
      );
    }
  }
  return missing.length
    ? `结构化操作未覆盖明确要求：${missing.join("、")}`
    : null;
}

function artifactBodies(text: string): string[] {
  const re = new RegExp(
    `<artifact\\b[^>]*\\btype\\s*=\\s*(["'])${PROTOTYPE_OPERATIONS_ARTIFACT}\\1[^>]*>([\\s\\S]*?)<\\/artifact\\s*>`,
    "gi",
  );
  let match: RegExpExecArray | null;
  const bodies: string[] = [];
  while ((match = re.exec(String(text || "")))) {
    bodies.push(String(match[2] || "").trim());
  }
  return bodies;
}

export function stripPrototypeOperationsArtifacts(text: string): string {
  return String(text || "")
    .replace(
      new RegExp(
        `<artifact\\b[^>]*\\btype\\s*=\\s*(["'])${PROTOTYPE_OPERATIONS_ARTIFACT}\\1[^>]*>[\\s\\S]*?<\\/artifact\\s*>`,
        "gi",
      ),
      "",
    )
    .trim();
}

export function prototypeNavigationEditsFromPlan(
  envelope: PrototypeOperationEnvelope,
): Array<{ from: string; to: string }> {
  return (envelope.changePlan || [])
    .filter(
      (item) =>
        item.action === "navigation_rename" &&
        Boolean(item.beforeText) &&
        Boolean(item.afterText),
    )
    .map((item) => ({ from: item.beforeText!, to: item.afterText! }));
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringField(
  value: Record<string, unknown>,
  key: string,
  max = 200_000,
): string | null {
  const field = value[key];
  if (typeof field !== "string") return null;
  const text = field.trim();
  if (!text || text.length > max) return null;
  return text;
}

function firstStringField(
  value: Record<string, unknown>,
  keys: string[],
  max = 200_000,
): string | null {
  for (const key of keys) {
    const field = stringField(value, key, max);
    if (field != null) return field;
  }
  return null;
}

function stringArrayField(
  value: Record<string, unknown>,
  key: string,
  maxItems = 40,
): string[] | null {
  const field = value[key];
  if (!Array.isArray(field) || field.length > maxItems) return null;
  const items = field.map((item) =>
    typeof item === "string" ? item.trim() : "",
  );
  if (items.some((item) => !item || item.length > 120)) return null;
  return [...new Set(items)];
}

function stringArrayOrSingleField(
  value: Record<string, unknown>,
  keys: string[],
): string[] | undefined | null {
  for (const key of keys) {
    if (!(key in value)) continue;
    if (typeof value[key] === "string") {
      const item = String(value[key] || "").trim();
      return item && item.length <= 120 ? [item] : null;
    }
    return stringArrayField(value, key);
  }
  return undefined;
}

function normalizeOperationName(value: string): string {
  const compact = value
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
  const aliases: Record<string, string> = {
    delete: "remove_fragment",
    delete_fragment: "remove_fragment",
    remove: "remove_fragment",
    insertbefore: "insert_before",
    insertafter: "insert_after",
    replace_node: "replace_fragment",
    replace_html: "replace_fragment",
    replace_surface: "replace_target",
    set_css: "set_style",
    set_styles: "set_style",
    update_style: "set_style",
    modify_style: "set_style",
  };
  return aliases[compact] || compact;
}

function parseStyleOperationField(raw: Record<string, unknown>): Record<string, string | null> | null {
  const field = raw.style ?? raw.styles ?? raw.css ?? raw.properties;
  if (isPlainRecord(field)) {
    if (Object.keys(field).length > 80) return null;
    if (
      Object.values(field).some(
        (value) => value !== null && typeof value !== "string",
      )
    ) {
      return null;
    }
    return field as Record<string, string | null>;
  }
  if (typeof field !== "string" || !field.trim() || field.length > 20_000) {
    return null;
  }
  const style: Record<string, string> = {};
  for (const declaration of field.split(";")) {
    const item = declaration.trim();
    if (!item) continue;
    const separator = item.indexOf(":");
    if (separator <= 0) return null;
    const property = item.slice(0, separator).trim().toLowerCase();
    const value = item.slice(separator + 1).trim();
    if (
      !value ||
      value.length > 10_000 ||
      !/^(?:--[a-z0-9_-]+|-?[a-z][a-z0-9-]*)$/i.test(property)
    ) {
      return null;
    }
    style[property] = value;
  }
  return Object.keys(style).length && Object.keys(style).length <= 80
    ? style
    : null;
}

function parseOperation(raw: unknown): PrototypeOperation | null {
  if (!isPlainRecord(raw)) return null;
  const rawOp = firstStringField(raw, ["op", "operation", "type"], 40);
  const op = rawOp ? normalizeOperationName(rawOp) : null;
  const targetRef = firstStringField(raw, ["targetRef", "target", "ref"], 160);
  const expectedTargetHash = firstStringField(
    raw,
    ["expectedTargetHash", "targetHash", "sourceHash"],
    128,
  );
  const planItemIds = stringArrayOrSingleField(raw, [
    "planItemIds",
    "planItems",
    "planItemId",
  ]);
  if (!op || !targetRef || !expectedTargetHash) return null;
  if (planItemIds === null) return null;
  if (!/^[a-f0-9]{64}$/i.test(expectedTargetHash)) return null;

  if (
    op === "set_text" ||
    op === "set_attributes" ||
    op === "set_style" ||
    op === "set_outer_html" ||
    op === "remove_node"
  ) {
    const nodeId = firstStringField(raw, ["nodeId", "node_id"], 180);
    if (!nodeId) return null;
    if (op === "set_text") {
      if (typeof raw.text !== "string" || raw.text.length > 100_000) return null;
      return { op, targetRef, expectedTargetHash, planItemIds, nodeId, text: raw.text };
    }
    if (op === "set_attributes" || op === "set_style") {
      const field =
        op === "set_attributes"
          ? raw.attributes
          : parseStyleOperationField(raw);
      if (!isPlainRecord(field) || Object.keys(field).length > 80) return null;
      if (
        Object.values(field).some(
          (value) => value !== null && typeof value !== "string",
        )
      ) return null;
      return {
        op,
        targetRef,
        expectedTargetHash,
        planItemIds,
        nodeId,
        ...(op === "set_attributes"
          ? { attributes: field as Record<string, string | null> }
          : { style: field as Record<string, string | null> }),
      } as PrototypeOperation;
    }
    if (op === "set_outer_html") {
      const html = firstStringField(raw, ["html", "outerHtml", "content"]);
      if (!html) return null;
      return { op, targetRef, expectedTargetHash, planItemIds, nodeId, html };
    }
    return { op, targetRef, expectedTargetHash, planItemIds, nodeId };
  }

  if (op === "replace_text") {
    const oldText = firstStringField(raw, ["oldText", "beforeText", "from"], 10_000);
    const newText = ["newText", "afterText", "to"].find(
      (key) => typeof raw[key] === "string",
    );
    const newTextValue = newText ? String(raw[newText]) : null;
    if (!oldText || newTextValue == null || newTextValue.length > 10_000) return null;
    // 模型偶尔会用 replace_text + 空字符串表达“删除这个完整节点”。
    // 将它归一为严格的精确片段删除，仍由唯一命中和目标 Hash 保护。
    if (/[<>]/.test(oldText) && newTextValue === "") {
      return {
        op: "remove_fragment",
        targetRef,
        expectedTargetHash,
        planItemIds,
        beforeHtml: oldText,
      };
    }
    return {
      op,
      targetRef,
      expectedTargetHash,
      planItemIds,
      oldText,
      newText: newTextValue,
    };
  }
  if (op === "replace_fragment") {
    const beforeHtml = firstStringField(raw, ["beforeHtml", "oldHtml", "before"]);
    const afterHtml = firstStringField(raw, [
      "afterHtml",
      "newHtml",
      "html",
      "content",
    ]);
    if (!beforeHtml || !afterHtml) return null;
    return {
      op,
      targetRef,
      expectedTargetHash,
      planItemIds,
      beforeHtml,
      afterHtml,
    };
  }
  if (op === "remove_fragment") {
    const beforeHtml = firstStringField(raw, ["beforeHtml", "oldHtml", "html", "fragment"]);
    if (!beforeHtml) return null;
    return { op, targetRef, expectedTargetHash, planItemIds, beforeHtml };
  }
  if (op === "insert_before" || op === "insert_after") {
    const nodeId = firstStringField(raw, ["nodeId", "node_id"], 180);
    if (nodeId) {
      const html = firstStringField(raw, ["html", "newHtml", "insertHtml", "content", "fragment"]);
      if (!html) return null;
      return { op, targetRef, expectedTargetHash, planItemIds, nodeId, html };
    }
    const anchorHtml = firstStringField(raw, ["anchorHtml", "anchor", "referenceHtml"]);
    const html = firstStringField(raw, ["html", "newHtml", "insertHtml", "content", "fragment"]);
    if (!anchorHtml || !html) return null;
    return {
      op,
      targetRef,
      expectedTargetHash,
      planItemIds,
      anchorHtml,
      html,
    };
  }
  if (op === "replace_target") {
    const html = firstStringField(raw, ["html", "newHtml", "afterHtml", "content"]);
    if (!html) return null;
    return { op, targetRef, expectedTargetHash, planItemIds, html };
  }
  return null;
}

function parseChangePlanItem(raw: unknown): PrototypeChangePlanItem | null {
  if (!isPlainRecord(raw)) return null;
  const planItemId = firstStringField(raw, ["planItemId", "id"], 120);
  const requirementId = firstStringField(
    raw,
    ["requirementId", "requirement_id"],
    120,
  );
  const rawAction = firstStringField(raw, ["action", "intent", "type"], 40);
  const actionAliases: Record<string, PrototypeChangePlanItem["action"]> = {
    remove: "remove",
    delete: "remove",
    delete_element: "remove",
    add: "add",
    insert: "add",
    create: "add",
    rename: "rename",
    replace_text: "rename",
    update: "update",
    modify: "update",
    change: "update",
    navigation_rename: "navigation_rename",
    nav_rename: "navigation_rename",
    menu_rename: "navigation_rename",
  };
  const normalizedAction = String(rawAction || "")
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
  const action = actionAliases[normalizedAction];
  const targetRef = firstStringField(raw, ["targetRef", "target", "ref"], 160);
  if (
    !planItemId ||
    !requirementId ||
    !targetRef ||
    !action ||
    !["remove", "add", "rename", "update", "navigation_rename"].includes(action)
  ) {
    return null;
  }
  const beforeText =
    typeof raw.beforeText === "string" ? raw.beforeText.trim() : undefined;
  const afterText =
    typeof raw.afterText === "string" ? raw.afterText.trim() : undefined;
  if ((beforeText?.length || 0) > 10_000 || (afterText?.length || 0) > 10_000) {
    return null;
  }
  if (
    (action === "rename" || action === "navigation_rename") &&
    (!beforeText || !afterText || beforeText === afterText)
  ) {
    return null;
  }
  const description =
    firstStringField(raw, ["description", "summary", "instruction"], 500) ||
    [beforeText, afterText].filter(Boolean).join(" → ") ||
    `${action} ${targetRef}`;
  return {
    planItemId,
    requirementId,
    action,
    targetRef,
    description,
    beforeText,
    afterText,
  };
}

export function parsePrototypeOperationEnvelope(
  assistantText: string,
): { ok: true; envelope: PrototypeOperationEnvelope } | { ok: false; reason: string } | null {
  const bodies = artifactBodies(assistantText);
  if (!bodies.length) return null;
  // 终端重绘、自动纠错和状态库恢复都可能留下重复 artifact。完全相同的
  // 正式产物只执行一次；若存在两份不同的合法事务则拒绝猜测，避免把模型
  // 的草稿和最终稿同时/随机写入正式源码。
  let lastError: { ok: false; reason: string } | null = null;
  const valid: Array<{ envelope: PrototypeOperationEnvelope; canonical: string }> = [];
  for (let index = bodies.length - 1; index >= 0; index -= 1) {
    const parsed = parsePrototypeOperationBody(bodies[index]!);
    if (parsed.ok) {
      valid.push({ envelope: parsed.envelope, canonical: JSON.stringify(parsed.envelope) });
    } else {
      lastError ||= parsed;
    }
  }
  if (valid.length) {
    const unique = new Map(valid.map((item) => [item.canonical, item.envelope]));
    if (unique.size > 1) {
      return {
        ok: false,
        reason: "AI 返回了多份内容不同的 prototype-operations，无法确定唯一正式源码修改",
      };
    }
    return { ok: true, envelope: valid[0]!.envelope };
  }
  return lastError;
}

/** Qwen sometimes returns a full page as invented operations without version. Recover that HTML. */
export function prototypeHtmlFromLooseOperations(assistantText: string): string | null {
  let recovered = "";
  let scope = "";
  for (const body of artifactBodies(assistantText)) {
    let raw: unknown;
    try {
      raw = JSON.parse(body);
    } catch {
      continue;
    }
    if (!isPlainRecord(raw) || raw.version === 1 || raw.version === 2 || raw.version === 3) continue;
    const operations = Array.isArray(raw.operations) ? raw.operations : [];
    for (const item of operations) {
      if (!isPlainRecord(item)) continue;
      const html = [item.value, item.content, item.html, item.innerHTML]
        .find((value) => typeof value === "string" && value.includes("<") && value.length >= 200);
      if (typeof html !== "string" || html.length <= recovered.length) continue;
      recovered = html;
      const selector = String(item.selector || item.target || "");
      scope = selector.match(/data-scope\s*=\s*['"]([^'"]+)['"]/i)?.[1]
        || html.match(/data-scope\s*=\s*['"]([^'"]+)['"]/i)?.[1]
        || scope;
    }
  }
  if (!recovered) return null;
  if (/<!doctype|<html\b|<section\b/i.test(recovered)) return recovered;
  const scopeAttr = scope ? ` data-scope="${scope.replace(/"/g, "")}"` : "";
  return `<section class="screen"${scopeAttr}>\n${recovered}\n</section>`;
}

function parsePrototypeOperationBody(
  body: string,
): { ok: true; envelope: PrototypeOperationEnvelope } | { ok: false; reason: string } {
  if (
    body.length < 160 &&
    /^\{[\s\S]*(?:\.{3}|…)[\s\S]*(?:json|完整|省略|占位)[\s\S]*(?:\.{3}|…)[\s\S]*\}$/i.test(
      body,
    )
  ) {
    return {
      ok: false,
      reason: "prototype-operations 使用了 JSON 占位符，未返回完整操作对象",
    };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return { ok: false, reason: "prototype-operations 不是合法 JSON" };
  }
  if (
    !isPlainRecord(raw) ||
    (raw.version !== 1 && raw.version !== 2 && raw.version !== 3)
  ) {
    return { ok: false, reason: "prototype-operations 版本无效" };
  }
  const baseRevision = Number(raw.baseRevision);
  if (!Number.isInteger(baseRevision) || baseRevision < 0) {
    return { ok: false, reason: "prototype-operations 缺少合法 baseRevision" };
  }
  if (
    !Array.isArray(raw.operations) ||
    (raw.version === 1 && raw.operations.length === 0)
  ) {
    return { ok: false, reason: "prototype-operations 没有修改操作" };
  }
  // Repeated table rows can require many valid node edits. Validate every operation
  // below instead of rejecting the whole transaction by an arbitrary count.
  const operations = raw.operations.map(parseOperation);
  const invalidOperationIndex = operations.findIndex((operation) => !operation);
  if (invalidOperationIndex >= 0) {
    return {
      ok: false,
      reason: `prototype-operations 第 ${invalidOperationIndex + 1} 个操作字段不完整或 op 不受支持`,
    };
  }
  let changePlan: PrototypeChangePlanItem[] | undefined;
  if (raw.version === 2 || raw.version === 3) {
    if (!Array.isArray(raw.changePlan) || !raw.changePlan.length || raw.changePlan.length > 80) {
      return { ok: false, reason: `prototype-operations v${raw.version} 未提供可执行的修改计划（changePlan 为空或无效）；请根据本轮确认要求和授权源码生成计划及对应操作，不要提交空事务` };
    }
    const parsedPlan = raw.changePlan.map(parseChangePlanItem);
    const invalidPlanIndex = parsedPlan.findIndex((item) => !item);
    if (invalidPlanIndex >= 0) {
      return {
        ok: false,
        reason: `changePlan 第 ${invalidPlanIndex + 1} 项字段不完整或 action 不受支持`,
      };
    }
    changePlan = (parsedPlan as PrototypeChangePlanItem[]).map((item) => {
      const linkedOperations = (operations as PrototypeOperation[]).filter(
        (operation) => operation.planItemIds?.includes(item.planItemId),
      );
      // 布局调整有时会被模型描述为“从双栏改为单栏”的 rename，实际提交的
      // 是 set_style。统一归一为 update，避免把 CSS 变更误当成可见文案改名。
      if (
        item.action === "rename" &&
        linkedOperations.length > 0 &&
        linkedOperations.every((operation) => operation.op === "set_style")
      ) {
        return { ...item, action: "update" };
      }
      if (item.action !== "remove" || item.beforeText) return item;
      const candidates = linkedOperations
        .flatMap((operation) => visibleTextNodes(operationBeforeText(operation)))
        .map((text) => text.trim())
        .filter(Boolean);
      // 删除计划的 beforeText 只是验收锚点。模型已经逐字给出 beforeHtml 时，
      // 从该正式片段提取可见文本比要求它再重复填写一次更可靠。
      const inferredBeforeText =
        candidates.find((text) => item.description.includes(text)) ||
        candidates[0];
      if (inferredBeforeText) return { ...item, beforeText: inferredBeforeText };
      // v3 remove_node 只携带稳定 nodeId，不重复传整段源码。此时从计划说明
      // 恢复业务锚点，最终仍必须由节点删除回执证明删掉的是对应内容。
      const describedRemoval = extractPrototypeIntentAssertions(item.description).find(
        (assertion) => assertion.kind === "remove",
      );
      const describedAnchor =
        describedRemoval?.kind === "remove"
          ? prototypeIntentSemanticAnchor(describedRemoval.label).replace(
              /(?:的)?(?:区块|版块|区域|模块|面板)$/i,
              "",
            )
          : "";
      return describedAnchor ? { ...item, beforeText: describedAnchor } : item;
    });
    const missingRemoveAnchorIndex = changePlan.findIndex(
      (item) => item.action === "remove" && !item.beforeText,
    );
    if (missingRemoveAnchorIndex >= 0) {
      return {
        ok: false,
        reason: `changePlan 第 ${missingRemoveAnchorIndex + 1} 项删除计划缺少可验收的正式片段`,
      };
    }
    const planIds = changePlan.map((item) => item.planItemId);
    if (new Set(planIds).size !== planIds.length) {
      return { ok: false, reason: "changePlan 的 planItemId 重复" };
    }
    if (
      (operations as PrototypeOperation[]).some(
        (operation) => !operation.planItemIds?.length,
      )
    ) {
      return { ok: false, reason: "v2 中每个原型操作都必须关联 planItemIds" };
    }
  }
  return {
    ok: true,
    envelope: {
      version: raw.version as 1 | 2 | 3,
      baseRevision,
      changePlan,
      operations: operations as PrototypeOperation[],
    },
  };
}

/**
 * Hermes TUI 的 stdout 可能只有占位 artifact，而 state.db 中是完整最终消息。
 * 是否采用恢复值只看双方能否通过同一结构化解析器，禁止再按占位文案猜测。
 */
export function shouldUseRecoveredPrototypeOperations(
  streamedText: string,
  recoveredText: string,
  authoritative = false,
): boolean {
  const streamed = parsePrototypeOperationEnvelope(streamedText);
  const recovered = parsePrototypeOperationEnvelope(recoveredText);
  return Boolean(recovered?.ok && (authoritative || !streamed?.ok));
}

function unsafeHtmlFragment(value: string): boolean {
  const html = String(value || "");
  return (
    /<!doctype|<html\b|<head\b|<body\b|<script\b|<style\b|<link\b/i.test(html) ||
    /<artifact\b/i.test(html)
  );
}

function occurrenceCount(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let at = 0;
  while ((at = haystack.indexOf(needle, at)) >= 0) {
    count += 1;
    at += Math.max(1, needle.length);
  }
  return count;
}

function rootOpenTag(html: string): string {
  const match = String(html || "").trim().match(/^<([a-z][\w:-]*)\b[^>]*>/i);
  return match?.[0] || "";
}

function rootTag(html: string): string {
  return rootOpenTag(html).match(/^<([a-z][\w:-]*)/i)?.[1]?.toLowerCase() || "";
}

function attr(openTag: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = openTag.match(
    // 属性名前必须是空白，不能用 \b：`id` 的 \b 会误命中
    // `data-pm-block-id` 的末尾，导致稳定身份被错误继承/误判。
    new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, "i"),
  );
  return match ? String(match[2] || "") : null;
}

const STABLE_ROOT_ATTRIBUTES = [
  "id",
  "data-scope",
  "data-scope-id",
  "data-pm-platform",
  "data-pm-id",
  "data-pm-block-id",
  "data-pm-mark-id",
] as const;

function withRootAttribute(html: string, name: string, value: string): string {
  const open = rootOpenTag(html);
  if (!open) return html;
  const escaped = value.replace(/"/g, "&quot;");
  const nextOpen = open.replace(/\s*\/?>$/, (end) => ` ${name}="${escaped}"${end}`);
  return String(html || "").replace(open, nextOpen);
}

/**
 * Open Design 式根节点处理：节点身份只由稳定属性承担，class/style 是允许
 * 修改的表现数据。模型漏写稳定属性时从正式源码自动继承；显式改成其它值
 * 仍视为越权。局部节点允许换标签，完整 surface 替换则保持根标签，避免
 * 破坏 screen/modal 发现协议。
 */
function prepareReplacementRoot(
  before: string,
  after: string,
  opts: { requireSameTag: boolean },
): { ok: true; html: string } | { ok: false; reason: string } {
  const beforeOpen = rootOpenTag(before);
  const afterOpen = rootOpenTag(after);
  if (!beforeOpen || !afterOpen) {
    return { ok: false, reason: "替换内容必须包含一个可识别的根节点" };
  }
  if (opts.requireSameTag && rootTag(before) !== rootTag(after)) {
    return { ok: false, reason: "完整目标替换必须保留正式表面的根标签" };
  }
  let normalized = after;
  for (const name of STABLE_ROOT_ATTRIBUTES) {
    const expected = attr(beforeOpen, name);
    if (expected == null) continue;
    const actual = attr(rootOpenTag(normalized), name);
    if (["data-scope","data-scope-id"].includes(name)) {
      if(actual!==expected) normalized=normalized.replace(rootOpenTag(normalized), rootOpenTag(normalized).replace(new RegExp("\\s"+name+"\\s*=\\s*([\"\'])[\\s\\S]*?\\1","i"),""));
      if(attr(rootOpenTag(normalized),name)==null) normalized=withRootAttribute(normalized,name,expected);
      continue;
    }
    if (actual != null && actual !== expected) {
      return { ok: false, reason: `替换内容修改了稳定属性 ${name}` };
    }
    if (actual == null) normalized = withRootAttribute(normalized, name, expected);
  }
  return { ok: true, html: normalized };
}

function locateSourceFragment(source: string, requested: string): string | null {
  if (occurrenceCount(source, requested) === 1) return requested;
  const stable = findFragmentByStableKey(source, requested);
  if (!stable || occurrenceCount(source, stable) !== 1) return null;
  return stable;
}

function replaceVisibleTextOnce(
  html: string,
  oldText: string,
  newText: string,
): { ok: true; html: string } | { ok: false; reason: string } {
  if (/[<>]/.test(oldText)) {
    return { ok: false, reason: "replace_text 的 oldText 不能包含 HTML 标签" };
  }
  const segments = String(html || "").split(/(<[^>]+>)/g);
  const matches: number[] = [];
  for (let index = 0; index < segments.length; index += 2) {
    if (occurrenceCount(segments[index] || "", oldText) > 0) matches.push(index);
  }
  const total = matches.reduce(
    (sum, index) => sum + occurrenceCount(segments[index] || "", oldText),
    0,
  );
  if (total !== 1) {
    return {
      ok: false,
      reason: `文字「${oldText.slice(0, 40)}」在目标内命中 ${total} 次，不能唯一修改`,
    };
  }
  const index = matches[0]!;
  const safeText = newText
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  segments[index] = String(segments[index] || "").replace(oldText, safeText);
  return { ok: true, html: segments.join("") };
}

function locateTarget(fullHtml: string, target: PrototypeOperationTarget): string | null {
  if (target.kind === "surface" && target.id) {
    const matches = listPrototypeSurfacesDeep(fullHtml).filter(
      (surface) => surface.id === target.id,
    );
    if (matches.length === 1) return matches[0]!.html;
    return null;
  }
  const canonical = stripEphemeralPickerClasses(target.html);
  return (
    findFragmentByStableKey(fullHtml, canonical) ||
    (occurrenceCount(fullHtml, canonical) === 1 ? canonical : null)
  );
}

function applyInsideTarget(
  targetHtml: string,
  operation: PrototypeOperation,
  allowReplaceTarget: boolean,
): { ok: true; html: string } | { ok: false; reason: string } {
  if ("nodeId" in operation) {
    // 同一 target 的所有操作完成后再统一重打路径 ID；否则第一个结构操作
    // 会让后续操作仍持有旧 nodeId，造成偶发“第 2 项找不到节点”。
    const applied = applyPrototypeNodeOperations(targetHtml, [operation], {
      normalizeBefore: false,
      restampAfter: false,
    });
    return applied.ok
      ? { ok: true, html: applied.html }
      : { ok: false, reason: applied.reason };
  }
  if (operation.op === "replace_text") {
    return replaceVisibleTextOnce(targetHtml, operation.oldText, operation.newText);
  }
  if (operation.op === "replace_fragment") {
    if (unsafeHtmlFragment(operation.afterHtml)) {
      return { ok: false, reason: "局部替换不能包含页面壳、style 或 script" };
    }
    const locatedBefore = locateSourceFragment(targetHtml, operation.beforeHtml);
    if (!locatedBefore) {
      return { ok: false, reason: "beforeHtml 在授权目标内不能唯一命中" };
    }
    if (
      !allowReplaceTarget &&
      compactHtml(locatedBefore) === compactHtml(targetHtml)
    ) {
      return {
        ok: false,
        reason: "本轮未授权整体替换该页面/组件，不能用 replace_fragment 绕过",
      };
    }
    const prepared = rootOpenTag(locatedBefore)
      ? prepareReplacementRoot(locatedBefore, operation.afterHtml, {
          requireSameTag: false,
        })
      : { ok: true as const, html: operation.afterHtml };
    if (!prepared.ok) return prepared;
    return {
      ok: true,
      html: targetHtml.replace(locatedBefore, prepared.html),
    };
  }
  if (operation.op === "remove_fragment") {
    if (compactHtml(operation.beforeHtml) === compactHtml(targetHtml)) {
      return { ok: false, reason: "不能通过 remove_fragment 删除整个授权目标" };
    }
    const locatedBefore = locateSourceFragment(targetHtml, operation.beforeHtml);
    if (!locatedBefore) {
      return { ok: false, reason: "待删除片段在授权目标内不能唯一命中" };
    }
    return { ok: true, html: targetHtml.replace(locatedBefore, "") };
  }
  if (operation.op === "insert_before" || operation.op === "insert_after") {
    if (unsafeHtmlFragment(operation.html)) {
      return { ok: false, reason: "插入片段不能包含页面壳、style 或 script" };
    }
    const locatedAnchor = locateSourceFragment(targetHtml, operation.anchorHtml);
    if (!locatedAnchor) {
      return { ok: false, reason: "插入锚点在授权目标内不能唯一命中" };
    }
    const replacement =
      operation.op === "insert_before"
        ? `${operation.html}${locatedAnchor}`
        : `${locatedAnchor}${operation.html}`;
    return { ok: true, html: targetHtml.replace(locatedAnchor, replacement) };
  }
  if (!allowReplaceTarget) {
    return { ok: false, reason: "本轮未授权整体替换该页面/组件" };
  }
  if (unsafeHtmlFragment(operation.html)) {
    return { ok: false, reason: "整体目标替换不能包含 html/head/body/style/script" };
  }
  const prepared = prepareReplacementRoot(targetHtml, operation.html, {
    requireSameTag: false,
  });
  if (!prepared.ok) return prepared;
  return { ok: true, html: prepared.html };
}

export function applyPrototypeOperations(input: {
  currentHtml: string;
  envelope: PrototypeOperationEnvelope;
  expectedBaseRevision: number;
  targets: PrototypeOperationTarget[];
}): ApplyPrototypeOperationsResult {
  const original = String(input.currentHtml || "");
  if (!original.trim()) return { ok: false, html: original, reason: "当前正式原型为空" };
  if (input.envelope.baseRevision !== input.expectedBaseRevision) {
    return {
      ok: false,
      html: original,
      reason: `修改基于 revision ${input.envelope.baseRevision}，当前任务基线为 ${input.expectedBaseRevision}`,
    };
  }
  const targets = new Map(input.targets.map((target) => [target.ref, target]));
  const grouped = new Map<string, PrototypeOperation[]>();
  for (const operation of input.envelope.operations) {
    if (!targets.has(operation.targetRef)) {
      return {
        ok: false,
        html: original,
        reason: `操作引用了未授权目标 ${operation.targetRef}`,
      };
    }
    const list = grouped.get(operation.targetRef) || [];
    list.push(operation);
    grouped.set(operation.targetRef, list);
  }

  let next = original;
  const receipts: PrototypeOperationReceipt[] = [];
  let receiptIndex = 0;
  for (const [targetRef, operations] of grouped) {
    const target = targets.get(targetRef)!;
    const located = locateTarget(next, target);
    if (!located) {
      return { ok: false, html: original, reason: `正式原型中找不到唯一目标 ${targetRef}` };
    }
    const initialHash = prototypeSourceHash(located);
    if (operations.some((operation) => operation.expectedTargetHash !== initialHash)) {
      return {
        ok: false,
        html: original,
        reason: `目标 ${targetRef} 已在生成期间变化，已阻止旧修改覆盖`,
      };
    }
    let edited = located;
    for (const operation of operations) {
      if (target.styleOnly) {
        const nodeId = "nodeId" in operation ? operation.nodeId : "";
        if (operation.op !== "set_style" || !nodeId) {
          return { ok: false, html: original, reason: "这轮只调整样式和位置，不能删除或重写其它内容" };
        }
        if (target.allowedNodeIds?.length && !target.allowedNodeIds.includes(nodeId)) {
          return { ok: false, html: original, reason: "这轮只调整点名位置的样式，不能改其它内容" };
        }
        const style = operation.style;
        const hidesContent = Object.entries(style).some(([name, value]) => {
          const key = name.toLowerCase();
          const normalized = String(value ?? "").replace(/\s+/g, "").toLowerCase();
          return (key === "display" && normalized === "none")
            || (key === "visibility" && normalized === "hidden")
            || (key === "opacity" && (normalized === "0" || normalized === "0%"));
        });
        if (hidesContent) {
          return { ok: false, html: original, reason: "不能用样式把原有内容藏起来或删掉" };
        }
      }
      const beforeHash = prototypeSourceHash(edited);
      const beforeNodeText =
        "nodeId" in operation
          ? prototypeNodeText(edited, operation.nodeId)
          : undefined;
      const beforeNodeAttributes =
        "nodeId" in operation
          ? prototypeNodeAttributes(edited, operation.nodeId)
          : undefined;
      const applied = applyInsideTarget(
        edited,
        operation,
        Boolean(target.allowReplaceTarget),
      );
      if (!applied.ok) {
        return {
          ok: false,
          html: original,
          reason: `${targetRef} 的 ${operation.op} 失败：${applied.reason}`,
        };
      }
      edited = applied.html;
      const afterNodeText =
        "nodeId" in operation
          ? prototypeNodeText(edited, operation.nodeId)
          : undefined;
      const afterNodeAttributes =
        "nodeId" in operation
          ? prototypeNodeAttributes(edited, operation.nodeId)
          : undefined;
      receipts.push({
        index: receiptIndex++,
        op: operation.op,
        targetRef,
        planItemIds: [...(operation.planItemIds || [])],
        beforeHash,
        afterHash: prototypeSourceHash(edited),
        ...("nodeId" in operation
          ? {
              nodeId: operation.nodeId,
              beforeNodeText,
              afterNodeText,
              beforeNodeAttributes,
              afterNodeAttributes,
              nodeRemoved:
                beforeNodeAttributes !== null && afterNodeAttributes === null,
              ...(beforeNodeAttributes === null && afterNodeAttributes === null
                ? { nodeNotFound: true, ...(operation.op === "remove_node" ? { nodeAlreadyAbsent: true } : {}) } : {}),
            }
          : {}),
      });
    }
    if (edited !== located && operations.some((operation) => "nodeId" in operation)) {
      edited = normalizePrototypeNodeIds(edited).html;
    }
    const replaced = replaceFragmentOnce(next, located, edited);
    if (!replaced.ok) {
      return { ok: false, html: original, reason: `无法把 ${targetRef} 写回正式原型` };
    }
    next = replaced.html;
  }
  return {
    ok: true,
    html: next,
    changed: next !== original,
    receipts,
    touchedTargetRefs: [...grouped.keys()],
  };
}

/** 排版小改只定位按钮，以及紧挨在按钮前面的那个控件，方便用样式把它们调到同一行。 */
export function compactOperationNodeIds(html: string, intent = ""): string[] {
  const ids: string[] = [];
  const add = (id?: string | null) => {
    const value = String(id || "").trim();
    if (value && !ids.includes(value)) ids.push(value);
  };
  const text = String(intent || "").replace(/\s+/g, "");
  const buttonRow = !text || /放在一行|同一行|同一排|查询|重置/.test(text);
  if (buttonRow) {
    const buttons = [...String(html || "").matchAll(/<button\b([^>]*)>([\s\S]{0,80}?)<\/button>/gi)]
      .filter((match) => /查询|重置/.test(match[2] || ""));
    const first = buttons[0];
    if (first && first.index !== undefined) {
      const previous = [...html.slice(0, first.index).matchAll(/<[a-z0-9]+\b[^>]*\bdata-pm-node-id=["']([^"']+)["'][^>]*>/gi)].at(-1);
      add(previous?.[1]);
      for (const match of buttons) {
        add(match[1].match(/\bdata-pm-node-id=["']([^"']+)["']/i)?.[1]);
      }
    }
    const bar = html.match(/<div\b[^>]*class=["'][^"']*filter[^"']*["'][^>]*data-pm-node-id=["']([^"']+)["']/i)
      || html.match(/<div\b[^>]*data-pm-node-id=["']([^"']+)["'][^>]*class=["'][^"']*filter/i);
    add(bar?.[1]);
    if (ids.length) return ids;
  }
  return [...html.matchAll(/\sdata-pm-node-id=["']([^"']+)["']/gi)].map((match) => match[1]).slice(0, 8);
}

export function buildPrototypeOperationsPrompt(input: {
  baseRevision: number;
  targets: PrototypeOperationTarget[];
  confirmedRequirements: ConfirmedChangeRequirement[];
  /** Legacy input retained for callers; never changes instructions or truncates authorized source. */
  compact?: boolean;
  intent?: string;
}): string {
  const targets = input.targets.map((target) => ({
    targetRef: target.ref,
    kind: target.kind,
    id: target.id || null,
    scope: target.scope || null,
    expectedTargetHash: prototypeSourceHash(target.html),
    allowReplaceTarget: Boolean(target.allowReplaceTarget),
    nodeIds: [...target.html.matchAll(/\sdata-pm-node-id=["']([^"']+)["']/gi)].map((match) => match[1]).slice(0, 500),
  }));
  return [
    "【原型修改事务协议（最高优先级）】",
    "正式 prototype.html 源码文件是唯一事实来源。不要返回 prototype 或 prototype-patch HTML；只返回一份 prototype-operations v3 JSON，由服务端在隔离的源码副本上原子应用、解析验收并提交。",
    "修改弹窗、消息等容器内部结构时，必须检查打开/刷新该容器的旧脚本。禁止继续向包含头像、时间等子元素的父容器整体赋 textContent/innerText；正文与元信息使用独立节点更新。脚本与 DOM 必须一起修正，不能仅凭源码存在字段宣称交互验收通过。",
    "用户明确要求鼠标悬浮展示列表/表格时，必须交付真实浮层表格及指定字段，并实现 hover/focus 显示、离开关闭和视口内定位；原生 title 提示不能代替列表交互。保留稳定节点及已有脚本，新增交互必须在最终预览可触发。",
    "将原抽屉/详情改为居中弹窗或替换其内容时，必须直接修改被选中的原容器，保留 ID 和原入口绑定，修改 class/style 与容器内容；不能在旧抽屉中另加隐藏弹窗。用户要求去掉旧字段时必须删除旧详情布局，最终从原入口一次打开目标列表。",
    "修改类型由你根据本轮 confirmedRequirements 和授权源码判断：样式、内容、增删节点、交互可以组合。示例仅解释协议，不代表本轮任务。删除列表中的某项操作且用户未指定某一条记录时，应处理授权范围内所有重复行；不能改无关样式来代替删除。",
    "删除交互操作时检查 data-pm-target、data-parent-screen 和实际事件依赖；仅服务于被删操作且不再有入口的弹窗/抽屉及遮罩应一并删除，共用表面必须保留。不得只删按钮却留下失效修改范围；不要删除独立业务页面。",
    "先把 confirmedRequirements 逐项编译为 changePlan。每个 requirement_id 必须至少对应一个 planItemId；不得遗漏、合并掉或虚构需求。",
    "changePlan.action 只能是 remove/add/rename/update/navigation_rename。菜单、子菜单和公共导航改名必须用 navigation_rename、targetRef=navigation，不要修改页面壳；beforeText/afterText 写真实可见文案。",
    "其它计划项必须引用授权 targetRef；每个原型 operation 必须通过 planItemIds 关联计划项，每个非导航计划项至少被一个 operation 覆盖。",
    "节点源码操作只能使用 set_text、set_attributes、set_style、set_outer_html、remove_node、insert_before、insert_after，并以 nodeId 定位。insert 操作另带 html；set_outer_html 带 html；禁止复制 beforeHtml/anchorHtml 做字符串匹配。",
    "新增查询条件时，外层行容器可以共用，但每个字段必须是独立子元素（优先 class=filter-item；自绘下拉使用 role=combobox）；查询/重置按钮也必须独立，不得把整行合成一个不可拆分的 div。",
    "set_style.style 必须优先返回 JSON 对象，例如 {\"grid-template-columns\":\"1fr\"}；服务端也会兼容标准 CSS 声明字符串。",
    "add 计划尽量填写 afterText（新增结果中唯一可见的标题/字段）；整块新增无法用单一文案概括时可省略，由服务端按目标实际变化验收。",
    "必须只引用下列授权 targetRef。服务端会在当前正式源码上应用操作；未命中、重复命中、Hash 冲突、越权或无实际变化都不会宣告成功。",
    "文字只改 set_text；属性用 set_attributes；样式用 set_style；结构变化才用 set_outer_html/insert/remove。set_outer_html 允许修改 class/style/标签；id、data-scope、data-scope-id、data-pm-* 等稳定身份由服务端自动继承，禁止改成其它值。",
    "新增列表操作必须保留原操作列标题和已有按钮；优先在已有按钮旁 insert_before/insert_after，不要用 set_text 把整个单元格或原按钮改成‘查看详情 / 编辑’。",
    "替换单元格必须保留 td/th 根标签，例如 <td class='op-cell'><button>查看详情</button><button>编辑</button></td>；不能把两个裸 button 当成整个 td 的 outerHTML。新增操作应有实际可执行行为，复用存在的函数或自包含事件，不得引用不存在的 handleEdit 等函数。",
    "新增按钮后检查固定列宽、white-space:nowrap 和 overflow:hidden，确保所有操作可见；必要时在授权单元格设置 white-space:normal，或在授权表格中调整对应 col 宽度。set_style 优先使用 CSS 连字符属性，如 min-width、white-space。",
    "set_attributes.attributes 只填写需要改变的业务属性（如 placeholder、value、title）；nodeId 仅放在操作的定位字段中，不要把 data-pm-node-id 等稳定身份复制进 attributes，更不能重建或改名。",
    "nodeId 必须从 canonical source 的 data-pm-node-id 或 authorizedTargets.nodeIds 逐字复制。禁止生成 html/head/body 或修改授权根节点之外的公共壳层和全局 style/script。必要的新增交互脚本只能通过节点操作插入到授权表面内部，并通过最终交互验收；不得覆盖现有公共函数。对于 allowReplaceTarget=true 的 screen，用户明确要求补齐缺失侧栏/顶栏时，允许在该根节点内补齐页面布局，保留原正文与稳定身份；侧栏和页签必须是这个 section.screen 的子节点，不能写在 section 外面。不能因为 sidebar/app 等 class 名称就把页内布局误判为未授权公共壳层。禁止使用 update-content，禁止省略 version。",
    "如果需求无法在授权目标内完成，不要扩大范围；说明需要用户重新选择修改范围，且不要输出操作 artifact。",
    "",
    `baseRevision: ${input.baseRevision}`,
    `confirmedRequirements: ${JSON.stringify(input.confirmedRequirements)}`,
    `authorizedTargets: ${JSON.stringify(targets)}`,
    "",
    "输出字段类型说明（不是示例操作，不得把说明文字写进原型）：",
    "根对象包含 version（固定为3）、baseRevision（本轮数值）、changePlan（计划数组）、operations（操作数组）。",
    "changePlan 每项包含 planItemId、requirementId、action、targetRef、description；beforeText/afterText 仅在真实业务改名、增删内容需要时填写。",
    "operations 每项包含 op、targetRef、expectedTargetHash、planItemIds、nodeId，以及该操作真正需要的 text/attributes/style/html 字段。所有身份、版本及 hash 从上方授权数据取得。",
    "页面文字必须来自本轮需求或真实业务上下文；结构和布局修改不应顺带插入无关文案。字段说明、类型名和示例符号都不是页面文案。",
    `只输出一份 <artifact type="${PROTOTYPE_OPERATIONS_ARTIFACT}">，标签内为本轮实际 JSON 对象，标签外不展示源码。`,
    "artifact 之外只写简短修改摘要，不要声称修改成功；是否成功以服务端正式写入回执为准。",
  ].join("\n");
}
