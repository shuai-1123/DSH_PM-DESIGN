/**
 * 原型「生成模式」：原型库 / 系统组件优先 / AI 自由 HTML。
 * 选原型库但匹配不到 → 降级系统组件；选组件但系统没有 → 降级自由生成。
 */

import {
  formatLibraryBasePromptBlock,
  resolveLibraryGeneration,
  type PrototypeLibraryItem,
} from "./prototypeLibrary.js";
import { SIMPLE_PROTOTYPE_PRESENTATION_RULE } from "./systemSkillContracts.js";

export type PrototypeGenerationMode = "library" | "components" | "free";

export const DEFAULT_PROTOTYPE_GENERATION_MODE: PrototypeGenerationMode =
  "free";

/** 系统已有、可优先使用的搭建组件（与前端 BuilderBlockType 对齐） */
export const SYSTEM_BUILDER_COMPONENT_CATALOG = [
  { type: "query", label: "查询条件", platforms: "web/mobile" },
  { type: "table", label: "列表", platforms: "web/mobile" },
  { type: "action", label: "操作项/按钮行", platforms: "web/mobile" },
  { type: "modal", label: "弹窗", platforms: "web/mobile" },
  { type: "menu", label: "菜单/底栏导航", platforms: "web/mobile" },
  { type: "detail", label: "表单/详情（整页或弹窗）", platforms: "web/mobile" },
  { type: "back", label: "返回", platforms: "mobile" },
  { type: "pageTitle", label: "页面标题", platforms: "mobile" },
  { type: "shortcut", label: "快捷卡片", platforms: "mobile" },
  { type: "cardList", label: "卡片列表", platforms: "mobile" },
] as const;

export function normalizePrototypeGenerationMode(
  raw: unknown,
): PrototypeGenerationMode {
  const s = String(raw || "")
    .trim()
    .toLowerCase();
  if (
    s === "free" ||
    s === "ai_free" ||
    s === "html" ||
    /自由/.test(String(raw || ""))
  ) {
    return "free";
  }
  if (
    s === "library" ||
    s === "proto_library" ||
    s === "prototype_library" ||
    /原型库|已有原型/.test(String(raw || ""))
  ) {
    return "library";
  }
  if (
    s === "components" ||
    s === "component" ||
    s === "builder" ||
    /组件|系统组件/.test(String(raw || ""))
  ) {
    return "components";
  }
  return DEFAULT_PROTOTYPE_GENERATION_MODE;
}

export function generationModeLabel(mode: PrototypeGenerationMode): string {
  if (mode === "free") return "AI自由生成";
  if (mode === "library") return "用已有原型库生成";
  return "用系统组件生成";
}

/** 从用户消息 / 表单答案里解析生成模式 */
export function parseGenerationModeFromText(
  text: string,
): PrototypeGenerationMode | null {
  const t = String(text || "");
  if (!t.trim()) return null;

  const tagged = t.match(
    /【生成模式】\s*(?:generationMode\s*=\s*)?(library|components|free|component|html|proto_library)/i,
  );
  if (tagged?.[1]) return normalizePrototypeGenerationMode(tagged[1]);

  const line = t.match(
    /生成模式[：:]\s*(library|components|free|用已有原型库生成|用系统组件生成|AI自由生成|系统组件|自由生成|原型库)/i,
  );
  if (line?.[1]) return normalizePrototypeGenerationMode(line[1]);

  const formLine = t.match(
    /^\s*-\s*(?:生成模式|generationMode)\s*[:：]\s*(.+)\s*$/im,
  );
  if (formLine?.[1]) {
    const vm = formLine[1].match(/\[value:\s*([^\]]+)\]/);
    return normalizePrototypeGenerationMode(vm?.[1] || formLine[1]);
  }
  return null;
}

export function formatGenerationModeBlock(
  mode: PrototypeGenerationMode,
): string {
  return `【生成模式】generationMode=${mode}（${generationModeLabel(mode)}）`;
}

/** 从 [next — generate_prototype] 消息解析「仅覆盖」影响范围 */
export function parsePrototypeFocusScopes(message: string): string[] {
  const text = String(message || "");
  const m = text.match(/【仅覆盖影响范围】\s*([^\n【]+)/);
  if (!m?.[1]) return [];
  return m[1]
    .split(/[,，、]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 是否像可合并的原型 HTML（含 screen/modal/drawer 或整页文档） */
export function looksLikePrototypeHtmlSurface(content: string): boolean {
  const c = String(content || "");
  if (/<(section|div)\b[^>]*\b(screen|modal|drawer)\b/i.test(c)) return true;
  if (/<!DOCTYPE\s+html|<html[\s>]/i.test(c) && /class\s*=\s*["'][^"']*\bscreen\b/i.test(c)) {
    return true;
  }
  return false;
}

function catalogLines(): string {
  return SYSTEM_BUILDER_COMPONENT_CATALOG.map(
    (c) => `- \`${c.type}\` ${c.label}（${c.platforms}）`,
  ).join("\n");
}

function formatComponentsRules(opts?: {
  hasSelectedBuilderBlock?: boolean;
  preamble?: string;
}): string {
  const selectedNote =
    opts?.hasSelectedBuilderBlock === false
      ? `
- **本次点选区域不是系统组件**（无 data-pm-block-id）：对本处改动请按「AI自由生成」改 HTML 片段；不要假装改组件配置。`
      : opts?.hasSelectedBuilderBlock === true
        ? `
- **本次点选落在系统组件上**：尽量保持 data-pm-block-id / data-pm-block-type，只改该组件内外必要结构；不要拆掉组件标记。`
        : "";

  const head = opts?.preamble
    ? `【生成模式：${opts.preamble}】`
    : "【生成模式：用系统组件生成】";

  // 点选改组件：仍改 HTML 片段；整页生成：只输出结构化 JSON，由本机渲染器编译（与手建同款）
  if (
    opts?.hasSelectedBuilderBlock === true ||
    opts?.hasSelectedBuilderBlock === false
  ) {
    return `${head}
- ${SIMPLE_PROTOTYPE_PRESENTATION_RULE}
- 点选改稿：保持系统组件标记（data-pm-block-id / type）；无组件区可改自由 HTML。能看见的内容直接写在页面上，不要用脚本把列表画出来。
- **系统组件目录**：
${catalogLines()}
- 列表页顺序必须是：查询条件 → 操作项 → 列表。
- 操作打开表单须用 \`pmOpenBoundSurface('表面id')\`。${selectedNote}`;
  }

  return `${head}
- ${SIMPLE_PROTOTYPE_PRESENTATION_RULE}
- **禁止直接输出完整 HTML 文档**。只输出 \`<artifact type="prototype">\` 内的 **JSON**（不要 markdown 围栏、不要解释）。
- 系统编译列表时直接写出示例行和点击按钮，不要再配一段脚本把表格画出来。freeHtml 也只写已经能看见的 HTML；打开、关闭、切换用点击事件。不要在 freeHtml 里用 innerHTML 拼接列表或临时生成弹窗。
- 本机将用与手建**同一套组件渲染器**编译成可交互高保真原型；你负责映射组件与字段，不负责手写 class。
- **系统组件目录（仅这些算「已有」）**：
${catalogLines()}
- JSON 格式：
\`\`\`
{
  "pages": [
    {
      "title": "与影响范围/PRD ## 标题完全一致",
      "platform": "web",
      "kind": "screen",
      "blocks": [ /* 系统组件 */ ],
      "freeHtml": "仅目录没有的能力才写；可嵌主区的 HTML 片段，不要整页壳",
      "freeHtmlPlace": "auto|start|afterQuery|beforeTable|afterTable|end"
    },
    {
      "title": "新建xxx",
      "platform": "web",
      "kind": "screen",
      "embedded": true,
      "parentTitle": "列表页标题",
      "blocks": [{ "id":"d1","type":"detail","title":"新建xxx","interactType":"page","fields":[...],"actions":["返回","保存"] }]
    }
  ]
}
\`\`\`
- platform 只能是 \`web\` 或 \`mobile\`，必须服从需求覆盖端口及 scope_bindings；移动端范围必须输出 \`"platform":"mobile"\`，禁止因为示例是 web 而默认成 web。
- 移动端宿主页下自动补齐的新建、编辑、详情、弹窗也必须继承 \`mobile\`；Web 与移动端同名时仍按 platform 分开生成，不得共用表面。
- blocks 类型示例：
  - query: \`{"id":"q1","type":"query","title":"查询条件","fields":[{"id":"f1","label":"单号","control":"input|select|date|daterange"}]}\`
  - action: \`{"id":"a1","type":"action","title":"新建","style":"primary|default","modalSurfaceId":null}\`（查询/重置勿再写 action）
  - table: \`{"id":"t1","type":"table","title":"列表","columns":[{"id":"c1","label":"列名"}],"actions":["详情","编辑"],"actionModals":{}}\`
  - detail: \`{"id":"d1","type":"detail","title":"表单","interactType":"page|modal","fields":[...],"actions":["保存"]}\`
  - menu / modal / 移动端 back·pageTitle·shortcut·cardList 按目录使用
- **能力匹配**：有对应组件类型就必须进 blocks；只有目录没有的能力才进 freeHtml。禁止把列表/表单整页只写进 freeHtml。
- **列表页**：每页 blocks 顺序语义为 查询 → 操作项 → 列表；不要平铺详情/编辑。
- **表单绑定（必须）**：
  - 工具栏「新建/新增/创建」→ 另建 embedded 整页表单（interactType=page），parentTitle=列表标题；action.modalSurfaceId 可先 null（服务端会自动绑定）。
  - 行内「编辑」→ 弹窗或整页表单（按 PRD；默认 modal）；「详情/更多」→ 默认整页；写入 table.actions，actionModals 可先空。
- freeHtml 不要写分页器、不要 html/body/整页壳；系统会标记为「AI生成」且默认不可删除。
- freeHtmlPlace：统计/指标卡用 afterQuery；说明/提示用 afterTable；列表页不确定时用 beforeTable 或 auto（勿一律放末尾）。
- 每个列表页只保留 **一份** query + **一份** table；不要重复输出。
- 每个宿主页 title 必须与 PRD 影响范围章节名一致；内嵌表单 title 用「新建/编辑/详情+业务名」。
- 编码：UTF-8 简体中文。${selectedNote}`;
}

/** 写入 Agent 提示：组件优先 + 无组件则自由降级；库模式见 resolve */
export function formatGenerationModeAgentRules(
  mode: PrototypeGenerationMode,
  opts?: {
    hasSelectedBuilderBlock?: boolean;
    libraryMatched?: PrototypeLibraryItem[];
    libraryNote?: string;
  },
): string {
  if (mode === "free") {
    return `【生成模式：AI自由生成】
- ${SIMPLE_PROTOTYPE_PRESENTATION_RULE}
- **流程不变**：用户已在结构化表单里选好影响范围 / 改动目标；你只负责按表单画 HTML，不要再发确认表单。
- 直接输出可交互 HTML 表面（.screen / .modal / .drawer），**不必**套系统组件，也**不要**输出 pages/blocks JSON。
- 每个表面必须带 \`data-scope\`，文字与表单勾选的影响范围名一致；画完后预览会落在这些影响范围上。
- 平台必须服从需求覆盖端口及 scope_bindings：移动端根表面必须带 \`data-pm-platform="mobile"\`，Web 根表面带 \`data-pm-platform="web"\`；已有表面的平台属性必须原样保留。
- 移动端使用对应端的 Skill 和用户要求实现布局与导航；保留 mobile 平台标识和真实交互，其弹窗和抽屉继承宿主页的 mobile 平台，不套用桌面系统组件。预览器提供设备视口，不要重复嵌套设备外壳。
- 已有整站原型时：只输出本次要改的表面即可（可带或不带完整 <!DOCTYPE>）；服务端会按影响范围外科合并，其它屏原样保留。
- 禁止重写未勾选范围的屏、禁止删配对页、禁止新增全局 style / 改写 switchScreen。
- **结构与视觉**：布局、CSS 类名、控件结构、尺寸和滚动方式服从当前 Skill 与用户要求，不要求 .filter-item、pm-block 或任何系统组件骨架。只保留预览和范围定位必需的 surface 标识；交互真实可用，内容和操作不得因裁切而不可访问。`;
  }

  if (mode === "library") {
    const matched = opts?.libraryMatched || [];
    if (matched.length) {
      return `${formatLibraryBasePromptBlock(matched)}
${opts?.libraryNote ? `\n${opts.libraryNote}` : ""}`;
    }
    // 未匹配：降级组件规则
    return formatComponentsRules({
      hasSelectedBuilderBlock: opts?.hasSelectedBuilderBlock,
      preamble:
        "用已有原型库生成 → 未匹配到库条目，已降级为系统组件（无组件再降级自由 HTML）",
    });
  }

  return formatComponentsRules({
    hasSelectedBuilderBlock: opts?.hasSelectedBuilderBlock,
  });
}

/**
 * 解析用户所选模式；若为 library 则做名称匹配并可能降级。
 * 供 chat / skills 注入提示词。
 */
export function resolveGenerationModeForPrompt(opts: {
  userId: string;
  mode: PrototypeGenerationMode | null | undefined;
  matchTexts: string[];
  hasSelectedBuilderBlock?: boolean;
}): { rules: string; note: string; effectiveMode: PrototypeGenerationMode } {
  const mode = opts.mode || DEFAULT_PROTOTYPE_GENERATION_MODE;
  if (mode !== "library") {
    return {
      rules: formatGenerationModeAgentRules(mode, {
        hasSelectedBuilderBlock: opts.hasSelectedBuilderBlock,
      }),
      note: "",
      effectiveMode: mode,
    };
  }
  const resolved = resolveLibraryGeneration(opts.userId, opts.matchTexts);
  if (resolved.effectiveMode === "library") {
    return {
      rules: formatGenerationModeAgentRules("library", {
        libraryMatched: resolved.matched,
        libraryNote: resolved.note,
        hasSelectedBuilderBlock: opts.hasSelectedBuilderBlock,
      }),
      note: resolved.note,
      effectiveMode: "library",
    };
  }
  return {
    rules: formatGenerationModeAgentRules("library", {
      libraryMatched: [],
      hasSelectedBuilderBlock: opts.hasSelectedBuilderBlock,
    }),
    note: resolved.note,
    effectiveMode: "components",
  };
}

/** 统计 HTML 里可编辑的系统组件节点数（排除 action-row 外壳等） */
export function countBuilderBlocksInHtml(html: string): number {
  return (
    String(html || "").match(
      /data-pm-block-type\s*=\s*["'](?:query|table|action|detail|menu|modal|cardList|shortcut|back|pageTitle)["']/gi,
    ) || []
  ).length;
}

/**
 * 组件模式结果说明：若几乎没有组件标记，视为已按规则降级为自由生成。
 */
export function describeComponentsModeOutcome(
  mode: PrototypeGenerationMode,
  html: string,
  libraryNote?: string,
): { usedFallback: boolean; note: string } {
  if (mode === "library" && libraryNote) {
    return { usedFallback: /降级/.test(libraryNote), note: libraryNote };
  }
  if (mode !== "components") {
    return { usedFallback: false, note: mode === "library" ? "" : "" };
  }
  const n = countBuilderBlocksInHtml(html);
  if (n > 0) {
    return {
      usedFallback: false,
      note: `（生成模式：系统组件；本稿含约 ${n} 个组件节点）`,
    };
  }
  return {
    usedFallback: true,
    note: "（生成模式原选「系统组件」，但本稿未映射到已有组件，已按规则降级为 AI 自由生成）",
  };
}
