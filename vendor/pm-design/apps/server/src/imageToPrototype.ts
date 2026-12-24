import { AGENT_GENERATION_TIMEOUT_MS } from "./generationTimeout.js";
import {compileComponentsPrototype} from '../../web/src/compileComponentsPrototype.ts';
import {GenerationArtifactCache,generationCacheKey} from './generationArtifactCache.js';
import {getDb} from './db.js';
import {loadAgentSettings} from './agents/settings.js';
import { retryRecognition } from "./agents/transientNetwork.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { extractArtifact } from "./skills.js";
import { runGeneration } from "./agents/runner.js";
import type { AgentId } from "./agents/settings.js";
import type { LogicTracker } from "./agentLogicSteps.js";
import { percentFromLogicSteps } from "./agentLogicSteps.js";
import { SYSTEM_BUILDER_COMPONENT_CATALOG } from "./prototypeGenerationMode.js";

export type ImageToPrototypeBlock = Record<string, unknown>;

export type ImageToPrototypeResult = {
  blocks: ImageToPrototypeBlock[];
  /** 系统组件表达不了的区域：可嵌入主区的 HTML 片段 */
  freeHtml: string;
};

export type ImageToPrototypeProgress = {
  percent: number;
  message: string;
  step: string;
};

/** 识图与后续需求合并均使用智能体统一 15 分钟时限。 */
const RECOGNIZE_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;
const ADJUST_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;

function catalogLines(): string {
  return SYSTEM_BUILDER_COMPONENT_CATALOG.map(
    (c) => `- \`${c.type}\` ${c.label}（${c.platforms}）`,
  ).join("\n");
}

const BLOCK_SCHEMA = `只输出 <artifact> 包裹的一个 JSON 对象（不要 Markdown 解释）：
{
  "blocks": [ /* 系统组件，能映射的必须放这里 */ ],
  "freeHtml": "可选字符串。截图里系统组件表达不了的区域，写成可嵌入页面主区的 HTML 片段（不要 html/body/整页壳，不要新增全局 style/script）"
}

【优先级】先映射系统组件 → 目录里没有对应能力时，该部分写入 freeHtml。禁止因缺组件而漏掉截图可见区域；禁止把本可用组件表达的内容只写进 freeHtml。

【系统组件目录（仅这些算「已有」）】
${catalogLines()}

blocks 每项必须是下列类型之一：
- {"id":"q-1","type":"query","title":"查询条件","fields":[{"id":"f-1","label":"关键词","control":"input|select|daterange"}]}
- {"id":"t-1","type":"table","title":"数据列表","columns":[{"id":"c-1","label":"列名"}],"actions":["详情","编辑"],"actionModals":{}}
- {"id":"a-1","type":"action","title":"新增","style":"primary|default","modalSurfaceId":null}
- {"id":"m-1","type":"modal","title":"弹窗","modalVariant":"tip|form","bodyText":"说明","fields":[{"id":"f-1","label":"名称","control":"input"}],"primaryBtn":"确认","cancelBtn":"取消","bindActionKey":"action:a-1 或 table:t-1:编辑","surfaceId":null}
- {"id":"menu-1","type":"menu","title":"菜单名","menuLevel":"1|2","parentMenuId":null 或一级菜单 id}
- {"id":"d-1","type":"detail","title":"表单/详情","interactType":"modal|page","fields":[{"id":"f-1","label":"名称","control":"input"}]}
- {"id":"sc-1","type":"shortcut","title":"快捷入口","columns":2,"items":[{"id":"i-1","title":"入口名"}]}
- {"id":"cl-1","type":"cardList","title":"卡片列表","fields":[{"id":"f-1","label":"字段"}]}
- {"id":"back-1","type":"back","title":"返回"}
- {"id":"pt-1","type":"pageTitle","title":"页面标题"}

格式规则：弹窗须 bindActionKey；二级菜单须 parentMenuId；id 用短英文唯一串。
查询时间筛选项：外层 label 固定写「时间」，control 用 daterange，把「创建时间/更新时间」等放进 options（不要把「创建时间」当外层标签，也不要拆成多个时间字段）。
表格若有行内按钮：columns 最后一列必须是「操作」，按钮文案放进 actions，不要把列名塞进 actions。
工具栏 type=action 必须写 style：主按钮 "primary"，次按钮 "default"（不可省略；同屏常有主+次，禁止全部写成同一种）。
纯组件页可将 freeHtml 设为 "" 或缺省；也可只有 freeHtml、blocks 为空数组（整页都无法映射时）。
freeHtml 不要写列表底部分页（共 N 条、N条/页、前往、页码），也不要写 html/body/main 壳。`;

/** 把 data URL 写成临时图片；Hermes 再复制一份到 ~/.hermes/images 便于识图 */
export function writeImageTempFile(
  imageDataUrl: string,
  imageName?: string,
  opts?: { forHermes?: boolean },
): { filePath: string; mime: string } {
  const m = String(imageDataUrl || "").match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s,
  );
  if (!m) {
    throw new Error("图片格式无效，请上传 PNG / JPG / WebP");
  }
  const mime = m[1];
  const b64 = m[2];
  const buf = Buffer.from(b64, "base64");
  if (buf.length > 8 * 1024 * 1024) {
    throw new Error("图片不能超过 8MB");
  }
  const ext =
    mime.includes("png")
      ? ".png"
      : mime.includes("webp")
        ? ".webp"
        : mime.includes("gif")
          ? ".gif"
          : ".jpg";
  const safe =
    String(imageName || "screenshot")
      .replace(/[^\w.\u4e00-\u9fff-]+/g, "_")
      .slice(0, 40) || "screenshot";
  const fileName = `pm-design-img2proto-${Date.now()}-${safe}${ext}`;
  const filePath = path.join(os.tmpdir(), fileName);
  fs.writeFileSync(filePath, buf);

  if (opts?.forHermes) {
    try {
      const hermesDir = path.join(os.homedir(), ".hermes", "images");
      fs.mkdirSync(hermesDir, { recursive: true });
      const hermesPath = path.join(hermesDir, fileName);
      fs.copyFileSync(filePath, hermesPath);
      return { filePath: hermesPath, mime };
    } catch {
      /* 退回 tmp */
    }
  }
  return { filePath, mime };
}

/** 第一步：只识图（强调列顺序与操作列，禁止编造） */
export function buildRecognizeFromImagePrompt(input: {
  scopeTitle: string;
  imagePath: string;
}): string {
  return `你是产品原型搭建助手。附图已通过 --image 附带，请直接查看截图像素并忠实输出原型 JSON（系统组件 + 必要时 freeHtml）。

【影响范围】${input.scopeTitle}
【截图文件】${input.imagePath}（已作为附图附加，请看图，不要只根据文件名猜测）

【硬性规则 · 只认图 · 优先系统组件 · 宁可少不可编】
1. 先判断每一块 UI 能否映射到系统组件目录；能映射的必须写入 blocks，不要塞进 freeHtml。
2. 表头列名从左到右逐字抄写进 table.columns，顺序与截图一致。
3. 若行内有「编辑/删除/详情/绑定…」等链接或按钮：
   - columns 最后一列必须是「操作」；
   - 这些按钮文案放进 table.actions（不要漏「操作」列）。
4. 查询区只抄截图上能看见的筛选项标签；**查询/重置/搜索属于查询组件内置按钮，禁止再输出 type=action**。
   工具栏上的业务按钮（新增、导出、批量…）才抄成 type=action，并按外观写 style：
   - style="primary"：实心/填充色（蓝、绿、品牌色底 + 白字）的主操作，如「新增」「创建」「保存」「确定」。
   - style="default"：描边/白底灰边/浅灰底的次按钮，如「取消」「导出」「批量解除」等弱样式。
   - 同一行常有「一个主按钮 + 若干次按钮」，必须按截图区分，禁止全部写成 primary 或全部写成 default。
   - 页面结构顺序必须是：查询条件 → 工具栏操作按钮 → 数据列表（不要把工具栏按钮放到查询上面或列表下面）。
5. 目录没有对应能力的区域写入 freeHtml，用**带内联 style 的简洁 HTML**还原可见结构与文案（白底卡片、表头、色条等），禁止只丢纯文本。
6. **禁止**把下列形态写成 type=table（系统「数据列表」不支持）：甘特图 / Gantt / 时间轴 / 里程碑条 / 看板 Kanban / 泳道墙 / 复杂图表。这些必须进 freeHtml，并用 div+style 画出示意（行名 + 色条/列卡片即可）。
7. 查询条件：**全页只允许一个 type=query**；fields 里同一标签只出现一次，禁止把筛选项再抄进 table.columns 或第二份 query。
   时间类筛选项（创建时间/更新时间/日期区间等）合并为**一个**字段：label="时间"、control="daterange"、options 放时间类型；标签尽量短（去掉「（模糊）」等括注）。
8. **不要抄列表底部分页器**：如「共 N 条」「N条/页」「前往 N 页」、页码 1 2 3…、上一页/下一页。系统列表组件不含分页，分页是通用壳，写入 freeHtml 只会变成脏文案，直接省略。
9. freeHtml 禁止包含 html/body/main/section 等整页壳标签（片段会嵌进已有主区）；**可以**写 style="…" 内联样式与 class。
10. 禁止添加截图中没有的列/字段（例如图上没有「价格」「库存」就不要写）。
11. 看不清的文字写「（模糊）」，不要用常见模板字段顶替。
12. 本步不要读取任何需求描述。
13. 直接输出 JSON 对象，不要解释，不要只回 session_id。

${BLOCK_SCHEMA}`;
}

/**
 * 第二步：只叠加需求明确要求的增删改；禁止重写整表、禁止丢掉识图列
 */
export function buildMergeBriefIntoBlocksPrompt(input: {
  scopeTitle: string;
  brief: string;
  recognizedJson: string;
}): string {
  return `你是产品原型搭建助手。

【任务】在「识图结果」上，仅叠加「需求描述」明确要求的改动，输出最终 JSON 对象（含 blocks 与 freeHtml）。

【影响范围】${input.scopeTitle}

【识图结果（必须当骨架保留）】
${input.recognizedJson}

【需求描述】
${input.brief.trim()}

【硬性规则】
1. 默认完整保留识图结果的 blocks（菜单、查询字段、表格列、操作列、行内 actions、工具栏按钮含 style）与 freeHtml。
2. 只处理需求里带「新增/增加/加上/添加/删除/改名」的明确项：
   - 「查询…新增 A」→ 只往 query.fields 加 A
   - 「列表…新增 B」→ 只往 table.columns 加 B（插在「操作」列之前）
   - 「操作…新增 C」→ 只往 table.actions 加 C（不要把 C 当成新列，除非需求写「列/字段」）
3. 禁止因为需求提到某个词，就把它同时塞进查询、列、actions。
4. 禁止删除或改名识图已有的列（除非需求明确要求删除/改名）。
5. 禁止发明需求未写、识图也没有的字段。
6. 新增的工具栏按钮：若需求未说明样式，默认 style="default"；若写「主按钮/高亮/实心」则用 primary。
7. 需求要求增加系统组件目录没有的能力时，可追加/改写 freeHtml；能映射到组件的仍优先进 blocks。
8. 合并时仍勿写入列表分页器（共 N 条 / N条/页 / 前往 N 页 / 页码串）；若识图结果误带了分页文案，输出前删掉。
9. 若需求为空或无可执行改动，原样输出识图 JSON（勿改已有 action.style；可清掉误带的分页 freeHtml）。
10. 直接输出完整 JSON 对象。

${BLOCK_SCHEMA}`;
}

const FREE_HTML_TYPES = new Set(["freehtml", "free_html", "html", "aihtml"]);

/**
 * 清洗识图 freeHtml：去掉列表底部分页器、误带的整页壳标签、截坏的标签碎片。
 * 例：「共 418 条50条/页<123456...9>前往1页」「ain>」不应出现在原型里。
 */
export function sanitizeImageToPrototypeFreeHtml(raw: string): string {
  return stripPrototypeChromeNoise(String(raw || ""));
}

/** 判断一段纯文本是否像列表底部分页器 */
export function looksLikePaginationText(raw: string): boolean {
  const t = String(raw || "")
    .replace(/<[^>]+>/g, "")
    .replace(/[\s\u00a0,&nbsp;]/gi, "");
  if (!t) return false;
  if (/共\d+条/.test(t)) return true;
  if (/\d+条\/?页/.test(t)) return true;
  if (/每页\d+条/.test(t)) return true;
  if (/前往\d*页|跳至\d*页/.test(t)) return true;
  // 不要单凭「首页」：小程序底栏也常写「首页」
  if (/(上一页|下一页|尾页)/.test(t) && /\d/.test(t)) return true;
  if (
    /首页/.test(t) &&
    /(上一页|下一页|尾页|共\d+条|\d+条\/?页|前往\d*页)/.test(t)
  ) {
    return true;
  }
  // 纯页码串：123456...9 / 1 2 3 … 9
  if (
    t.length >= 4 &&
    t.length <= 40 &&
    /^[\d.<…\.\-]+$/.test(t) &&
    (t.match(/\d/g) || []).length >= 3
  ) {
    return true;
  }
  const keys = (t.match(/共\d*条|条\/?页|每页|前往|上一页|下一页/g) || []).length;
  return keys >= 2 && t.length < 100;
}

/**
 * 去掉原型主区/freeHtml 里的分页壳、破损标签；可多次调用。
 */
export function stripPrototypeChromeNoise(raw: string): string {
  let s = String(raw || "").trim();
  if (!s) return "";

  s = s.replace(/<!DOCTYPE[^>]*>/gi, "");
  s = s.replace(/<\/?(?:html|head|body|main|section)\b[^>]*>/gi, "");
  s = s.replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "");

  // class 分页节点（非贪婪，多趟）
  for (let pass = 0; pass < 6; pass++) {
    const before = s;
    s = s.replace(
      /<(div|nav|ul|ol)\b[^>]*\b(?:pagination|ant-pagination|el-pagination|pm-pagination|pager|page-bar|pagebar)\b[^>]*>[\s\S]*?<\/\1>/gi,
      "",
    );
    s = s.replace(
      /<(div|nav|ul|ol|p|span|li|aside)\b[^>]*>([\s\S]*?)<\/\1>/gi,
      (full, _tag, body: string) =>
        looksLikePaginationText(body) ? "" : full,
    );
    if (s === before) break;
  }

  s = s.replace(
    /共\s*[\d,]+\s*条[\s\S]{0,100}?(?:\d+\s*条\s*\/\s*页|每\s*页[\s\S]{0,20}?\d+\s*条)/gi,
    "",
  );
  s = s.replace(/\d+\s*条\s*\/\s*页/gi, "");
  s = s.replace(/每\s*页\s*(显示)?\s*\d+\s*条/gi, "");
  s = s.replace(/前往\s*\d*\s*页/gi, "");
  s = s.replace(/跳至\s*\d*\s*页/gi, "");
  s = s.replace(
    /<span\b[^>]*>\s*前往\s*<\/span>\s*<span\b[^>]*>\s*\d*\s*<\/span>\s*<span\b[^>]*>\s*页\s*<\/span>/gi,
    "",
  );
  s = s.replace(/(?:^|[\s"'>;])\/?ain\s*>/gi, " ");
  s = s.replace(/(^|[^A-Za-z/])ain\s*>/gi, "$1");

  s = s.replace(/<(div|p|span|nav|ul|ol|li)\b[^>]*>\s*<\/\1>/gi, "");
  s = s.replace(/^(?:\s*<\/div>\s*)+|(?:\s*<\/div>\s*)+$/gi, "").trim();
  s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

  if (!s || !/[0-9A-Za-z\u4e00-\u9fff]/.test(s)) return "";
  if (looksLikePaginationText(s)) return "";
  return s;
}

function normalizeFreeHtmlChunk(raw: unknown): string {
  if (typeof raw === "string") {
    return sanitizeImageToPrototypeFreeHtml(raw);
  }
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    return sanitizeImageToPrototypeFreeHtml(
      String(o.html || o.content || o.body || o.markup || ""),
    );
  }
  return "";
}

function splitBlocksAndFreeHtml(
  items: unknown[],
): ImageToPrototypeResult {
  const blocks: ImageToPrototypeBlock[] = [];
  const freeParts: string[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const b = item as ImageToPrototypeBlock;
    const type = String(b.type || "")
      .trim()
      .toLowerCase();
    if (FREE_HTML_TYPES.has(type)) {
      const html = normalizeFreeHtmlChunk(b);
      if (html) freeParts.push(html);
      continue;
    }
    if (type) blocks.push(b);
  }
  return { blocks, freeHtml: freeParts.join("\n") };
}

function coerceImageToPrototypeResult(
  parsed: unknown,
): ImageToPrototypeResult | null {
  if (Array.isArray(parsed)) {
    if (!parsed.length) return null;
    const split = splitBlocksAndFreeHtml(parsed);
    if (!split.blocks.length && !split.freeHtml) return null;
    return split;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as Record<string, unknown>;
  const fromBlocks = Array.isArray(obj.blocks)
    ? splitBlocksAndFreeHtml(obj.blocks)
    : { blocks: [] as ImageToPrototypeBlock[], freeHtml: "" };
  const topFree = normalizeFreeHtmlChunk(
    obj.freeHtml ?? obj.free_html ?? obj.html ?? "",
  );
  const freeHtml = [topFree, fromBlocks.freeHtml].filter(Boolean).join("\n");
  const blocks = fromBlocks.blocks;
  if (!blocks.length && !freeHtml) return null;
  return { blocks, freeHtml };
}

/** 解析识图/合并结果：支持 {blocks,freeHtml} 对象，或兼容旧版纯数组 */
export function parseImageToPrototypeResult(
  text: string,
): ImageToPrototypeResult {
  const artifact = extractArtifact(text) || text;
  const trimmed = artifact.trim();
  if (/^session_id:\s*\S+\s*$/i.test(trimmed)) {
    throw new Error(
      "Agent 只返回了会话号、没有识图结果（可能卡住或未启用视觉）。请重试，或改用 Codex",
    );
  }
  const candidates = [
    trimmed,
    ...(trimmed.match(/```(?:json)?\s*([\s\S]*?)```/gi) || []).map((m) =>
      m.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim(),
    ),
  ];
  const objectMatch = trimmed.match(/\{[\s\S]*\}/);
  if (objectMatch) candidates.push(objectMatch[0]);
  const arrayMatch = trimmed.match(/\[[\s\S]*\]/);
  if (arrayMatch) candidates.push(arrayMatch[0]);

  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c) as unknown;
      const result = coerceImageToPrototypeResult(parsed);
      if (result) return result;
    } catch {
      /* try next */
    }
  }
  throw new Error(
    "未能解析出原型组件。请确认 Hermes/Codex 支持识图，并换一张更清晰的截图重试",
  );
}

/** @deprecated 兼容旧调用：只取 blocks */
export function parseBlocksFromAgentText(text: string): ImageToPrototypeBlock[] {
  return parseImageToPrototypeResult(text).blocks;
}

async function runAgentPrompt(opts: {
  agent: AgentId;
  prompt: string;
  brief: string;
  timeoutMs: number;
  imagePaths?: string[];
  signal?: AbortSignal;
  /** 长任务心跳（秒），用于进度条不要假死 */
  onTick?: (elapsedSec: number) => void;
}): Promise<string> {
  opts.signal?.throwIfAborted();
  let full = "";
  let artifact: string | null = null;
  const t0 = Date.now();
  const tick = setInterval(() => {
    try {
      opts.onTick?.(Math.round((Date.now() - t0) / 1000));
    } catch {
      /* ignore */
    }
  }, 8000);
  try {
    for await (const ev of runGeneration({
      agent: opts.agent,
      kind: "prototype",
      prompt: opts.prompt,
      brief: opts.brief,
      streamOnly: true,
      timeoutMs: opts.timeoutMs,
      imagePaths: opts.imagePaths,
      signal: opts.signal,
    })) {
      if (ev.type === "delta") full += ev.text;
      if (ev.type === "artifact") artifact = ev.content;
      if (ev.type === "error") {
        throw new Error(ev.message || "识别失败");
      }
    }
  } finally {
    clearInterval(tick);
  }
  return artifact || full;
}

/** 展示名：步骤文案里用，避免出现小写 cursor */
function agentDisplayName(id: AgentId | string): string {
  if (id === "hermes") return "Hermes";
  if (id === "deepseek") return "DeepSeek";
  if (id === "codex") return "Codex";
  if (id === "cursor") return "Cursor";
  if (id === "openclaw") return "OpenClaw";
  if (id === "demo") return "演示模式";
  return String(id);
}

function ensureId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function tableColumns(
  b: ImageToPrototypeBlock,
): Array<Record<string, unknown>> {
  return Array.isArray(b.columns)
    ? (b.columns as Array<Record<string, unknown>>)
    : [];
}

function tableActions(b: ImageToPrototypeBlock): string[] {
  return Array.isArray(b.actions) ? (b.actions as string[]).map(String) : [];
}

/**
 * 规范化工具栏按钮主/次样式。
 * 模型若漏写 style，按文案兜底；避免缺省时全部变成主按钮。
 */
export function inferActionButtonStyle(
  style: unknown,
  title: unknown,
): "primary" | "default" {
  const s = String(style || "").trim().toLowerCase();
  if (
    s === "primary" ||
    s === "main" ||
    s === "primarybtn" ||
    s === "主" ||
    s === "主按钮" ||
    s === "强调"
  ) {
    return "primary";
  }
  if (
    s === "default" ||
    s === "secondary" ||
    s === "ghost" ||
    s === "outline" ||
    s === "次" ||
    s === "次按钮" ||
    s === "普通"
  ) {
    return "default";
  }
  const t = String(title || "").trim();
  // 查询/重置属于查询组件内置，不应作为工具栏 action；若仍漏网按次按钮处理
  if (/^(搜索|查询|重置)$/.test(t)) {
    return "default";
  }
  if (/^(新增|新建|创建|保存|确定|确认|提交|发布|立即)/.test(t)) {
    return "primary";
  }
  if (/重置|取消|导出|返回|关闭|批量解除|刷新|下载|清空/.test(t)) {
    return "default";
  }
  return "default";
}

/** 给识图/合并结果补全 action.style */
export function ensureActionButtonStyles(
  blocks: ImageToPrototypeBlock[],
): ImageToPrototypeBlock[] {
  return dropQueryBuiltinActionBlocks(blocks).map((b) => {
    if (b.type !== "action") return b;
    return {
      ...b,
      style: inferActionButtonStyle(b.style, b.title),
    };
  });
}

/**
 * 查询组件已自带「查询/重置/搜索」，识图再输出会错位。
 * 已是表格行内操作的文案也不应再占工具栏。
 */
export function dropQueryBuiltinActionBlocks(
  blocks: ImageToPrototypeBlock[],
): ImageToPrototypeBlock[] {
  const tableActionNames = new Set<string>();
  for (const b of blocks) {
    if (b.type !== "table") continue;
    for (const a of tableActions(b)) {
      const n = String(a || "").trim();
      if (n) tableActionNames.add(n);
    }
  }
  return blocks.filter((b) => {
    if (b.type !== "action") return true;
    const title = String(b.title || "").trim();
    if (/^(查询|重置|搜索)$/.test(title)) return false;
    if (tableActionNames.has(title)) return false;
    return true;
  });
}

/** 查询字段按标签去重（同一「订单号」只留一份） */
export function dedupeQueryFieldsInBlocks(
  blocks: ImageToPrototypeBlock[],
): ImageToPrototypeBlock[] {
  let sawQuery = false;
  return blocks
    .map((b) => {
      if (b.type !== "query") return b;
      if (sawQuery) return null; // 只保留第一份查询
      sawQuery = true;
      const fields = Array.isArray(b.fields)
        ? (b.fields as Array<Record<string, unknown>>)
        : [];
      const seen = new Set<string>();
      const nextFields: Array<Record<string, unknown>> = [];
      for (const f of fields) {
        const label = String(f.label || "")
          .trim()
          .replace(/[:：]\s*$/, "");
        if (!label) continue;
        const key = label.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        nextFields.push({ ...f, label });
      }
      return { ...b, fields: nextFields };
    })
    .filter(Boolean) as ImageToPrototypeBlock[];
}

/** 需求是否真的需要再跑一轮 Agent 合并（多数描述只是说明，本地补丁即可） */
export function briefNeedsAgentMerge(brief: string): boolean {
  const t = String(brief || "").trim();
  if (!t) return false;
  const { queryAdds, columnAdds, actionAdds } = parseBriefIntents(t);
  if (queryAdds.length || columnAdds.length || actionAdds.length) return true;
  return /删除|去掉|移除|改名|改为|改成|不要|取消显示|隐藏列|增加字段|新增字段/.test(
    t,
  );
}

const UNSUPPORTED_LIST_RE =
  /甘特|gantt|时间轴|里程碑|看板|kanban|泳道|timeline|燃尽|热力|雷达图|饼图|折线|柱状|图表墙/i;

/** 系统「数据列表」表达不了的形态（甘特/看板等） */
export function looksLikeUnsupportedListVisual(
  block: ImageToPrototypeBlock,
  scopeTitle = "",
): boolean {
  if (block.type !== "table") return false;
  const title = `${scopeTitle} ${String(block.title || "")}`;
  if (UNSUPPORTED_LIST_RE.test(title)) return true;
  const labels = tableColumns(block)
    .map((c) => String(c.label || ""))
    .join(" ");
  if (UNSUPPORTED_LIST_RE.test(labels)) return true;
  // 列名像任务+起止时间且很少业务列 → 更像甘特
  const cols = tableColumns(block)
    .map((c) => String(c.label || "").trim())
    .filter((l) => l && !/操作/.test(l));
  const hasTask = cols.some((l) => /任务|事项|活动|名称|标题/.test(l));
  const hasTime = cols.some((l) =>
    /开始|结束|工期|进度|计划开始|计划结束|实际开始|实际结束/.test(l),
  );
  // 影响范围名含看板/甘特，且表结构像任务时间轴时，才降级（避免普通业务表误杀）
  if (
    hasTask &&
    hasTime &&
    cols.length <= 6 &&
    /甘特|gantt|看板|看版|时间轴|排期/i.test(scopeTitle)
  ) {
    return true;
  }
  return false;
}

/** 把不支持的 table 转成带样式的 freeHtml 示意（甘特/看板） */
export function buildStyledUnsupportedListHtml(
  block: ImageToPrototypeBlock,
): string {
  const title = String(block.title || "数据视图").trim() || "数据视图";
  const cols = tableColumns(block)
    .map((c) => String(c.label || "").trim())
    .filter((l) => l && !/操作/.test(l));
  const isKanban = /看板|kanban|泳道/i.test(`${title} ${cols.join(" ")}`);
  const rows = ["示例任务 A", "示例任务 B", "示例任务 C"];

  if (isKanban) {
    const lanes = cols.length >= 2 ? cols.slice(0, 4) : ["待处理", "进行中", "已完成"];
    const laneHtml = lanes
      .map(
        (lane, i) => `<div style="flex:1;min-width:140px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px">
  <div style="font-size:13px;font-weight:600;color:#334155;margin-bottom:8px">${escapeHtml(lane)}</div>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:12px;color:#475569;margin-bottom:6px">${escapeHtml(rows[i % rows.length])}</div>
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;font-size:12px;color:#94a3b8">卡片示意</div>
</div>`,
      )
      .join("\n");
    return `<div class="pm-ai-chart pm-ai-kanban" style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden">
  <div style="padding:12px 14px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:600;color:#0f172a">${escapeHtml(title)}</div>
  <div style="display:flex;gap:10px;padding:12px;overflow-x:auto">${laneHtml}</div>
</div>`;
  }

  // 默认甘特/时间轴示意
  const bars = [
    { name: rows[0], left: 8, width: 42, color: "#3b82f6" },
    { name: rows[1], left: 22, width: 36, color: "#10b981" },
    { name: rows[2], left: 40, width: 28, color: "#f59e0b" },
  ];
  const barHtml = bars
    .map(
      (b) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #f1f5f9">
  <div style="width:96px;flex-shrink:0;font-size:12px;color:#334155">${escapeHtml(b.name)}</div>
  <div style="flex:1;position:relative;height:22px;background:linear-gradient(90deg,#f8fafc 0%,#f1f5f9 100%);border-radius:4px">
    <div style="position:absolute;left:${b.left}%;width:${b.width}%;top:4px;height:14px;border-radius:4px;background:${b.color};opacity:.92"></div>
  </div>
</div>`,
    )
    .join("\n");
  const colHint = cols.length
    ? `<div style="font-size:11px;color:#94a3b8;padding:0 14px 8px">字段示意：${escapeHtml(cols.slice(0, 6).join(" · "))}</div>`
    : "";
  return `<div class="pm-ai-chart pm-ai-gantt" style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden">
  <div style="padding:12px 14px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:600;color:#0f172a">${escapeHtml(title)}</div>
  ${colHint}
  <div style="padding:4px 14px 12px">${barHtml}</div>
</div>`;
}

function escapeHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 把系统列表表达不了的 table 挪到 freeHtml（带样式），避免落成空白无样式表格。
 */
export function promoteUnsupportedTablesToFreeHtml(
  result: ImageToPrototypeResult,
  scopeTitle = "",
): ImageToPrototypeResult {
  const keep: ImageToPrototypeBlock[] = [];
  const freeParts: string[] = [];
  if (result.freeHtml.trim()) freeParts.push(result.freeHtml.trim());
  for (const b of result.blocks) {
    if (looksLikeUnsupportedListVisual(b, scopeTitle)) {
      freeParts.push(buildStyledUnsupportedListHtml(b));
      continue;
    }
    keep.push(b);
  }
  // freeHtml 若几乎无样式且只是裸文本，包一层卡片
  const freeHtml = freeParts
    .map((chunk) => ensureFreeHtmlHasBasicStyle(chunk))
    .filter(Boolean)
    .join("\n");
  return {
    blocks: dedupeQueryFieldsInBlocks(dropQueryBuiltinActionBlocks(keep)),
    freeHtml,
  };
}

/** freeHtml 太「裸」时补一层卡片壳，避免预览像没样式 */
export function ensureFreeHtmlHasBasicStyle(html: string): string {
  const s = String(html || "").trim();
  if (!s) return "";
  if (/style\s*=|pm-ai-chart|border-radius|background\s*:/i.test(s)) return s;
  // 已有复杂结构则只加外层
  return `<div class="pm-ai-chart" style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:12px 14px;color:#334155;font-size:13px;line-height:1.5">${s}</div>`;
}

/** 识图/合并结果统一清洗 */
export function normalizeImageToPrototypeResult(
  result: ImageToPrototypeResult,
  scopeTitle = "",
): ImageToPrototypeResult {
  const blocks = dedupeQueryFieldsInBlocks(
    ensureActionButtonStyles(result.blocks),
  );
  return promoteUnsupportedTablesToFreeHtml(
    { blocks, freeHtml: sanitizeImageToPrototypeFreeHtml(result.freeHtml) },
    scopeTitle,
  );
}

/** 合并后：若新结果丢掉了识图里的 style，用识图结果补回 */
function restoreActionStylesFromRecognized(
  recognized: ImageToPrototypeBlock[],
  merged: ImageToPrototypeBlock[],
): ImageToPrototypeBlock[] {
  const orig = recognized.filter((b) => b.type === "action");
  if (!orig.length) return merged;
  return merged.map((b) => {
    if (b.type !== "action") return b;
    const hit =
      orig.find((o) => String(o.id || "") === String(b.id || "")) ||
      orig.find((o) => String(o.title || "") === String(b.title || ""));
    if (!hit) return b;
    const hasStyle = String(b.style || "").trim() !== "";
    if (hasStyle) return b;
    return { ...b, style: hit.style };
  });
}

/** 合并结果若丢掉识图列过多，视为失败 */
export function isMergeTooDestructive(
  recognized: ImageToPrototypeBlock[],
  merged: ImageToPrototypeBlock[],
): boolean {
  const origTable = recognized.find((b) => b.type === "table");
  const newTable = merged.find((b) => b.type === "table");
  if (!origTable) return false;
  if (!newTable) return true;
  const origCols = tableColumns(origTable)
    .map((c) => String(c.label || "").trim())
    .filter(Boolean);
  const newCols = new Set(
    tableColumns(newTable)
      .map((c) => String(c.label || "").trim())
      .filter(Boolean),
  );
  if (!origCols.length) return false;
  const kept = origCols.filter((c) => newCols.has(c)).length;
  return kept / origCols.length < 0.6;
}

/** 把识图里有、合并结果丢掉的列/操作补回去；保证有行操作时存在「操作」列 */
export function reconcileWithRecognized(
  recognized: ImageToPrototypeBlock[],
  merged: ImageToPrototypeBlock[],
): ImageToPrototypeBlock[] {
  const next = JSON.parse(JSON.stringify(merged)) as ImageToPrototypeBlock[];
  const origTable = recognized.find((b) => b.type === "table");
  const newTable = next.find((b) => b.type === "table");
  if (origTable && newTable) {
    const origCols = tableColumns(origTable);
    const cols = tableColumns(newTable);
    const have = new Set(cols.map((c) => String(c.label || "").trim()));
    for (const c of origCols) {
      const label = String(c.label || "").trim();
      if (label && !have.has(label)) {
        const opIdx = cols.findIndex((x) =>
          /操作/.test(String(x.label || "")),
        );
        const copy = { ...c, id: c.id || ensureId("c") };
        if (opIdx >= 0) cols.splice(opIdx, 0, copy);
        else cols.push(copy);
        have.add(label);
      }
    }
    const origActs = tableActions(origTable);
    const acts = tableActions(newTable);
    for (const a of origActs) {
      if (a && !acts.includes(a)) acts.push(a);
    }
    // 有行内操作则必须有操作列
    if (acts.length && !cols.some((c) => /操作/.test(String(c.label || "")))) {
      cols.push({ id: ensureId("c"), label: "操作" });
    }
    newTable.columns = cols;
    newTable.actions = acts;
  }

  const origQuery = recognized.find((b) => b.type === "query") as
    | (ImageToPrototypeBlock & { fields?: Array<Record<string, unknown>> })
    | undefined;
  const newQuery = next.find((b) => b.type === "query") as
    | (ImageToPrototypeBlock & { fields?: Array<Record<string, unknown>> })
    | undefined;
  if (origQuery && newQuery) {
    const fields = Array.isArray(newQuery.fields) ? newQuery.fields : [];
    const have = new Set(fields.map((f) => String(f.label || "").trim()));
    for (const f of origQuery.fields || []) {
      const label = String(f.label || "").trim();
      if (label && !have.has(label)) {
        fields.push({ ...f, id: f.id || ensureId("f") });
        have.add(label);
      }
    }
    newQuery.fields = fields;
  }
  return next;
}

type BriefIntent = {
  queryAdds: string[];
  columnAdds: string[];
  actionAdds: string[];
};

/** 从需求描述解析「加到查询 / 列表列 / 行操作」三类意图（按分句，保守） */
export function parseBriefIntents(brief: string): BriefIntent {
  const queryAdds: string[] = [];
  const columnAdds: string[] = [];
  const actionAdds: string[] = [];
  if (!brief.trim()) return { queryAdds, columnAdds, actionAdds };

  const pushUnique = (arr: string[], v: string) => {
    const s = v.trim();
    if (s.length < 2 || s.length > 16) return;
    if (/^(字段|列|查询|操作|按钮|的)$/.test(s)) return;
    if (!arr.includes(s)) arr.push(s);
  };

  const cleanLabel = (raw: string) =>
    String(raw || "")
      .replace(/^(的)/, "")
      .replace(/(字段|列|的查询|查询|的操作|操作|按钮)$/g, "")
      .trim();

  // 先按中文逗号/句号切开，避免跨句误匹配
  const clauses = brief
    .split(/[，。；;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    const addIdx = clause.search(/新增|增加|加上|添加/);
    if (addIdx < 0) continue;
    const head = clause.slice(0, addIdx);
    const tail = clause.slice(addIdx).replace(/^(新增|增加|加上|添加)\s*/, "");
    const items = tail
      .split(/[、,/和与及]/)
      .map((x) => x.trim())
      .filter(Boolean);

    const toQuery = /查询/.test(head) || /^查询/.test(clause);
    const toActionOnly =
      (/^操作/.test(clause) || /操作(?:项|按钮)?$/.test(head.trim())) &&
      !/查询|列表/.test(head);
    const toList = /列表|表格|表头/.test(head) || /^列表/.test(clause);

    for (const item of items) {
      // 「产品型号的操作」→ 行操作，不是列
      if (
        /的操作$/.test(item) ||
        (/操作$/.test(item) && !/字段|列/.test(item))
      ) {
        pushUnique(actionAdds, cleanLabel(item));
        continue;
      }
      if (toQuery) {
        pushUnique(queryAdds, cleanLabel(item));
        continue;
      }
      if (toActionOnly) {
        pushUnique(actionAdds, cleanLabel(item));
        continue;
      }
      if (toList) {
        pushUnique(columnAdds, cleanLabel(item));
        continue;
      }
    }
  }

  // 专名兜底（仅当对应上下文出现）
  if (/查询/.test(brief) && /MSKU/.test(brief)) pushUnique(queryAdds, "MSKU");
  if (/列表/.test(brief) && /MSKU/.test(brief)) pushUnique(columnAdds, "MSKU");
  if (/查询/.test(brief) && /产品型号/.test(brief)) {
    pushUnique(queryAdds, "产品型号");
  }
  if (/绑定产品型号/.test(brief)) pushUnique(actionAdds, "绑定产品型号");

  return { queryAdds, columnAdds, actionAdds };
}

/**
 * 本地保守合并：只按解析出的意图追加，不重写识图表头
 */
export function applyBriefHintsLocally(
  blocks: ImageToPrototypeBlock[],
  brief: string,
): ImageToPrototypeBlock[] {
  const next = JSON.parse(JSON.stringify(blocks)) as ImageToPrototypeBlock[];
  const { queryAdds, columnAdds, actionAdds } = parseBriefIntents(brief);
  if (!queryAdds.length && !columnAdds.length && !actionAdds.length) {
    return next;
  }

  let query = next.find((b) => b.type === "query") as
    | (ImageToPrototypeBlock & { fields?: Array<Record<string, unknown>> })
    | undefined;
  let table = next.find((b) => b.type === "table") as
    | (ImageToPrototypeBlock & {
        columns?: Array<Record<string, unknown>>;
        actions?: string[];
      })
    | undefined;

  if (queryAdds.length) {
    if (!query) {
      query = {
        id: ensureId("q"),
        type: "query",
        title: "查询条件",
        fields: [],
      };
      next.unshift(query);
    }
    const fields = Array.isArray(query.fields) ? query.fields : [];
    for (const label of queryAdds) {
      if (fields.some((f) => String(f.label || "") === label)) continue;
      fields.push({
        id: ensureId("f"),
        label: /时间|日期/.test(label) ? "时间" : label,
        control: /时间|日期/.test(label) ? "daterange" : "input",
        ...(/时间|日期/.test(label)
          ? {
              options: ["创建时间", "更新时间", "完成时间"].includes(label)
                ? ["创建时间", "更新时间", "完成时间"]
                : [label, "创建时间", "更新时间", "完成时间"],
              sample: label === "时间" || label === "日期" ? "创建时间" : label,
            }
          : {}),
      });
    }
    query.fields = fields;
  }

  if (columnAdds.length || actionAdds.length) {
    if (!table) {
      table = {
        id: ensureId("t"),
        type: "table",
        title: "数据列表",
        columns: [{ id: ensureId("c"), label: "操作" }],
        actions: [],
        actionModals: {},
      };
      next.push(table);
    }
    const cols = Array.isArray(table.columns) ? table.columns : [];
    for (const label of columnAdds) {
      if (cols.some((c) => String(c.label || "") === label)) continue;
      const opIdx = cols.findIndex((c) => /操作/.test(String(c.label || "")));
      const col = { id: ensureId("c"), label };
      if (opIdx >= 0) cols.splice(opIdx, 0, col);
      else cols.push(col);
    }
    const actions = Array.isArray(table.actions) ? table.actions.map(String) : [];
    for (const label of actionAdds) {
      if (!actions.includes(label)) actions.push(label);
    }
    if (actions.length && !cols.some((c) => /操作/.test(String(c.label || "")))) {
      cols.push({ id: ensureId("c"), label: "操作" });
    }
    table.columns = cols;
    table.actions = actions;
  }

  return next;
}

/**
 * 图片转原型：
 * 1) 严格识图（优先系统组件，无对应组件则 freeHtml）
 * 2) 合并需求（失败则本地保守补丁）；合并过猛则回退并补丁
 */
export async function runImageToPrototype(opts: {
  agent: AgentId;
  brief: string;
  scopeTitle: string;
  imageDataUrl: string;
  imageName?: string;
  onProgress?: (p: ImageToPrototypeProgress) => void;
  /** 逻辑步骤可视化（与进度条并行） */
  logic?: LogicTracker;
  signal?: AbortSignal;
  cacheScope?:{owner:string;projectId:string;revision:number|null};
}): Promise<ImageToPrototypeResult> {
  opts.signal?.throwIfAborted();
  const brief = opts.brief.trim();
  if (!brief) throw new Error("请填写需求描述");
  if (!opts.imageDataUrl.startsWith("data:image/")) {
    throw new Error("请上传界面截图");
  }

  const logic = opts.logic;
  const report = (p: ImageToPrototypeProgress) => {
    try {
      logic?.flush();
      const percent = logic
        ? Math.max(p.percent, percentFromLogicSteps(logic.steps))
        : p.percent;
      opts.onProgress?.({ ...p, percent });
    } catch {
      /* ignore listener errors */
    }
  };

  if (opts.agent === "demo") {
    throw new Error(
      "演示模式无法查看图片。请在设置中切换为 Hermes 或 Codex（需支持视觉的模型），再点「图片转原型」",
    );
  }

  let cache:GenerationArtifactCache|undefined,cacheKey='';
  if(opts.cacheScope){try{cache=new GenerationArtifactCache(getDb());cacheKey=generationCacheKey({entry:'image-components',scope:opts.cacheScope,agent:opts.agent,settings:loadAgentSettings()[opts.agent],brief,scopeTitle:opts.scopeTitle,image:opts.imageDataUrl});}catch{cache=undefined;}}
  const accepted=(value:ImageToPrototypeResult)=>{opts.signal?.throwIfAborted();logic?.start('validate','正在本地编译组件和交互结构');compileComponentsPrototype({pages:[{title:opts.scopeTitle||'当前页',blocks:value.blocks,freeHtml:value.freeHtml}]});logic?.done('validate','本地编译通过');try{if(cache&&opts.cacheScope)cache.put(opts.cacheScope.owner,cacheKey,JSON.stringify(value));}catch{}return value;};
  if (cache && opts.cacheScope) {
    try {
      const hit = cache.get(opts.cacheScope.owner, cacheKey);
      if (hit) {
        const result = normalizeImageToPrototypeResult(parseImageToPrototypeResult(hit), opts.scopeTitle);
        if (!result.blocks.length && !result.freeHtml.trim()) throw Error('empty cached result');
        opts.signal?.throwIfAborted();
        for (const phase of ['prepare', 'plan', 'recognize', 'merge']) logic?.skip(phase, '复用同版本、同截图和需求的已校验结果');
        const validated = accepted(result);
        report({percent:88, message:'已复用识图结果，等待客户端保存', step:'done'});
        return validated;
      }
    } catch {
      opts.signal?.throwIfAborted();
      try { cache.delete(opts.cacheScope.owner, cacheKey); } catch { /* 缓存不可用不阻断生成 */ }
    }
  }
  logic?.start("prepare", "正在准备截图…");
  report({ percent: 6, message: "正在准备截图…", step: "prepare" });

  const { filePath } = writeImageTempFile(opts.imageDataUrl, opts.imageName, {
    forHermes: opts.agent === "hermes",
  });
  const cleanupPaths = new Set([filePath]);
  const tmpGuess = path.join(os.tmpdir(), path.basename(filePath));
  if (tmpGuess !== filePath && fs.existsSync(tmpGuess)) {
    cleanupPaths.add(tmpGuess);
  }
  logic?.done("prepare");

  const started = Date.now();
  const scopeTitle = opts.scopeTitle || "当前页";
  console.log(
    `[image-to-prototype] start agent=${opts.agent} scope=${scopeTitle} image=${filePath}`,
  );

  try {
    // 识图与合并都用用户所选 agent（不再因本机有 Codex 就强行切换）
    const visionAgent = opts.agent;
    console.log(
      `[image-to-prototype] visionAgent=${visionAgent} mergeAgent=${opts.agent}`,
    );

    logic?.start('plan','确定识图范围和结构化输出协议');
    const recognitionPrompt=buildRecognizeFromImagePrompt({scopeTitle,imagePath:filePath});
    logic?.done('plan');
    logic?.start(
      "recognize",
      `${agentDisplayName(visionAgent)} 识图中…`,
    );
    report({
      percent: 12,
      message: `正在识图（${agentDisplayName(visionAgent)}，优先系统组件）…`,
      step: "recognize",
    });
    console.log("[image-to-prototype] step1 recognize image…");
    const recognizeText = await retryRecognition((remainingMs) => runAgentPrompt({
      agent: visionAgent,
      signal: opts.signal,
      prompt: recognitionPrompt,
      brief: `严格识图：${scopeTitle}`,
      timeoutMs: remainingMs,
      imagePaths: [filePath],
      onTick: (sec) => {
        // 识图阶段：12% → 52%，并刷新文案避免像卡住
        const pct = Math.min(52, 12 + Math.floor(sec / 5));
        report({
          percent: pct,
          message: `正在识图（${agentDisplayName(visionAgent)}，已 ${sec} 秒）…`,
          step: "recognize",
        });
      },
    }), RECOGNIZE_TIMEOUT_MS, () => {
      report({percent: 12, step: "recognize", message: `${agentDisplayName(visionAgent)} 连接超时，正在自动重试识图（1/1）…`});
    }, 1500, opts.signal);
    opts.signal?.throwIfAborted();
    let recognizedResult = parseImageToPrototypeResult(recognizeText);
    if (!recognizedResult.blocks.length && !recognizedResult.freeHtml) {
      throw new Error("识图未得到任何组件或自由 HTML，请换更清晰的截图后重试");
    }
    // 识图后本地校正：操作列、样式、查询去重、甘特/看板→带样式 freeHtml
    recognizedResult = normalizeImageToPrototypeResult(
      {
        blocks: reconcileWithRecognized(
          recognizedResult.blocks,
          recognizedResult.blocks,
        ),
        freeHtml: recognizedResult.freeHtml,
      },
      scopeTitle,
    );
    logic?.done(
      "recognize",
      `已识别 ${recognizedResult.blocks.length} 个系统组件`,
    );
    if (recognizedResult.freeHtml.trim()) {
      logic?.done("free", "含自由 HTML 区域");
    } else {
      logic?.skip("free", "本页均可映射为系统组件");
    }
    console.log(
      `[image-to-prototype] step1 ok blocks=${recognizedResult.blocks.length} freeHtml=${recognizedResult.freeHtml ? "yes" : "no"} ms=${Date.now() - started}`,
    );

    // 多数需求描述无需再烧一轮 Agent（可省约 90 秒）
    const needAgentMerge = briefNeedsAgentMerge(brief);
    if (!needAgentMerge) {
      logic?.start("merge", "按需求描述执行本地交互补丁");
      const patched = normalizeImageToPrototypeResult(
        {
          blocks: applyBriefHintsLocally(recognizedResult.blocks, brief),
          freeHtml: recognizedResult.freeHtml,
        },
        scopeTitle,
      );
      console.log(
        `[image-to-prototype] skip agent merge (local only) blocks=${patched.blocks.length} ms=${Date.now() - started}`,
      );
      logic?.done("merge", "需求无结构改动，已跳过二次合并");
      // 保存阶段由客户端事务提交确认。
      report({
        percent: 88,
        message: "识图完成，正在返回结果…",
        step: "done",
      });
      return accepted(patched);
    }

    logic?.start("merge", "正在叠加需求描述…");
    report({
      percent: 58,
      message: `识图完成（${recognizedResult.blocks.length} 个组件${recognizedResult.freeHtml ? " + 自由HTML" : ""}），正在合并需求描述…`,
      step: "merge",
    });
    console.log("[image-to-prototype] step2 merge brief into blocks…");
    try {
      const mergeText = await runAgentPrompt({
        agent: opts.agent,
        signal: opts.signal,
        prompt: buildMergeBriefIntoBlocksPrompt({
          scopeTitle,
          brief,
          recognizedJson: JSON.stringify(
            {
              blocks: recognizedResult.blocks,
              freeHtml: recognizedResult.freeHtml,
            },
            null,
            2,
          ),
        }),
        brief,
        timeoutMs: ADJUST_TIMEOUT_MS,
        onTick: (sec) => {
          const pct = Math.min(82, 58 + Math.floor(sec / 4));
          report({
            percent: pct,
            message: `正在合并需求描述（已 ${sec} 秒）…`,
            step: "merge",
          });
        },
      });
      opts.signal?.throwIfAborted();
      let merged = parseImageToPrototypeResult(mergeText);
      if (merged.blocks.length || merged.freeHtml) {
        if (
          recognizedResult.blocks.length &&
          isMergeTooDestructive(recognizedResult.blocks, merged.blocks)
        ) {
          console.warn(
            "[image-to-prototype] step2 too destructive, use local patch on recognized",
          );
          merged = {
            blocks: applyBriefHintsLocally(recognizedResult.blocks, brief),
            freeHtml: recognizedResult.freeHtml || merged.freeHtml,
          };
        } else {
          merged = {
            blocks: reconcileWithRecognized(
              recognizedResult.blocks,
              merged.blocks.length
                ? merged.blocks
                : recognizedResult.blocks,
            ),
            freeHtml: merged.freeHtml || recognizedResult.freeHtml,
          };
          merged = {
            blocks: applyBriefHintsLocally(merged.blocks, brief),
            freeHtml: merged.freeHtml,
          };
        }
        merged = normalizeImageToPrototypeResult(
          {
            blocks: restoreActionStylesFromRecognized(
              recognizedResult.blocks,
              merged.blocks,
            ),
            freeHtml: merged.freeHtml,
          },
          scopeTitle,
        );
        console.log(
          `[image-to-prototype] step2 ok blocks=${merged.blocks.length} freeHtml=${merged.freeHtml ? "yes" : "no"} ms=${Date.now() - started}`,
        );
        logic?.done("merge", "需求已合并");
        // 保存阶段由客户端事务提交确认。
        report({
          percent: 88,
          message: "需求已合并，正在返回结果…",
          step: "done",
        });
        return accepted(merged);
      }
    } catch (err) {
      opts.signal?.throwIfAborted();
      console.warn(
        "[image-to-prototype] step2 merge failed, local conservative patch",
        err instanceof Error ? err.message : err,
      );
    }

    const patched = normalizeImageToPrototypeResult(
      {
        blocks: applyBriefHintsLocally(recognizedResult.blocks, brief),
        freeHtml: recognizedResult.freeHtml,
      },
      scopeTitle,
    );
    console.log(
      `[image-to-prototype] fallback blocks=${patched.blocks.length} freeHtml=${patched.freeHtml ? "yes" : "no"} ms=${Date.now() - started}`,
    );
    logic?.done("merge", "已用本地规则合并需求");
    // 保存阶段由客户端事务提交确认。
    report({
      percent: 88,
      message: "已用本地规则合并需求，正在返回结果…",
      step: "done",
    });
    return accepted(patched);
  } catch (err) {
    logic?.failRunning(err instanceof Error ? err.message : String(err));
    console.error(
      `[image-to-prototype] fail ms=${Date.now() - started}`,
      err instanceof Error ? err.message : err,
    );
    throw err;
  } finally {
    for (const p of cleanupPaths) {
      try {
        fs.unlinkSync(p);
      } catch {
        /* ignore */
      }
    }
  }
}
