import {resolvePrototypePlatform} from '../../shared/prototypePlatform';
import {parsePrototypePages} from '../../shared/prototypePages';
import {stripPrdChangeLog} from "./prdChangeLog";
import { isStudioDocumentPage } from "./studioPages";
import { PROTOTYPE_RESPONSIVE_CSS } from "./prototypeResponsive";
import { isFenceClose, matchFenceOpen } from "./mdFences";
import { parse, parseFragment } from "parse5";

export type PrototypeSurfaceKind = "screen" | "modal" | "drawer";

/** 影响范围 ↔ PRD / 原型 的手动绑定覆盖 */
export type ScopeBindingOverride = {
  directoryConfirmed?: boolean;
  scopeId: string;
  title?: string;
  prdTitle?: string | null;
  surfaceKind?: PrototypeSurfaceKind | null;
  surfaceId?: string | null;
  manual?: boolean;
  /** 目录来源：manual = 用户新增的影响范围（不依赖需求清单） */
  source?: "requirements" | "manual";
  /** 弹窗宿主屏 id */
  parentScreenId?: string | null;
  /** 搭建器区块（存绑定表，编译进原型 HTML） */
  blocks?: unknown[];
  /** 图片转原型时填写的需求描述（据此生成 PRD） */
  brief?: string | null;
  /** 端类型：web / mobile，决定底层原型壳 */
  platform?: "web" | "mobile" | null;
  /** 原型创作模式；仅在尚无实际原型时允许切换。 */
  prototypeMode?: "ai" | "manual" | null;
  /** 页面类型。空着就是影响范围。 */
  pageKind?: "background" | "flowchart" | "mindmap" | "board" | null;
  /** 手建需求背景、流程图、思维导图的内容 */
  pageContent?: string | null;
  /** 从需求分析自动生成的页面标记 */
  assetKey?: string | null;
};

export type ScopeLinkStatus =
  | "ok"
  | "prd_missing"
  | "proto_missing"
  | "both_missing"
  | "stale";

export type ImpactScope = {
  id: string;
  title: string;
  /** 需求清单中该范围的说明（若有） */
  requirementsMarkdown?: string;
  /** PRD 中匹配的 Markdown 片段（右侧展示） */
  prdMarkdown: string;
  /** 原型 HTML 中匹配的 screen id（宿主页；弹窗时也可能有） */
  screenId?: string;
  /** 对应原型表面类型 */
  surfaceKind?: PrototypeSurfaceKind;
  /** 弹窗 / 抽屉根节点 id */
  overlayId?: string;
  /** 弹层所在宿主屏 id */
  parentScreenId?: string;
  /** 是否来自用户手动绑定 */
  bindingMode?: "auto" | "manual";
  /** 是否为用户新增的影响范围条目（非需求清单解析） */
  isManualScope?: boolean;
  /** 端类型（手建影响范围） */
  platform?: "web" | "mobile" | null;
  /** 联动健康状态（供左侧状态点） */
  linkStatus?: ScopeLinkStatus;
  /** 匹配到的 PRD 章节标题（用于设置面板回显） */
  matchedPrdTitle?: string;
};

export type PrototypeSurface = {
  kind: PrototypeSurfaceKind;
  id: string;
  title: string;
  parentScreenId?: string;
  /** 来自 data-pm-platform，缺省则未知 */
  platform?: "web" | "mobile" | null;
};

function stripScopeTitle(s: string): string {
  return s
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .replace(/^(?:设计一个|实现|开发|优化|完善)\s*/i, "")
    .trim();
}

/** 「影响范围」区块的起止行（## / **粗体** / 纯文本「三、影响范围」） */
function findRequirementsImpactScopeBounds(
  lines: string[],
): { start: number; end: number; sectionLevel: number } | null {
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
    if (!m) continue;
    const title = stripScopeTitle(m[2]);
    if (!/^影响范围/.test(title)) continue;
    const sectionLevel = m[1].length;
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      const lvl = headingLevel(lines[j]);
      if (lvl > 0 && lvl <= sectionLevel) {
        end = j;
        break;
      }
    }
    return { start: i + 1, end, sectionLevel };
  }

  for (let i = 0; i < lines.length; i++) {
    const bm = lines[i].match(/^\*\*(.+?)\*\*\s*$/);
    if (!bm) continue;
    const title = stripScopeTitle(bm[1]);
    if (!/^影响范围/.test(title)) continue;
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      const line = lines[j].trim();
      const hm = line.match(/^(#{1,6})\s+/);
      if (hm && hm[1].length <= 2) {
        end = j;
        break;
      }
      const nextBold = line.match(/^\*\*(.+?)\*\*\s*$/);
      if (nextBold && !/^影响范围/.test(stripScopeTitle(nextBold[1]))) {
        end = j;
        break;
      }
    }
    return { start: i + 1, end, sectionLevel: 3 };
  }

  // 纯文本：「三、影响范围」/「3、影响范围」（PRD 常漏写 #）
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    const m = t.match(
      /^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*(影响范围.*)$/,
    );
    if (!m) continue;
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j].trim();
      if (
        /^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*\S/.test(next) ||
        /^#{1,2}\s+\S/.test(next)
      ) {
        end = j;
        break;
      }
    }
    return { start: i + 1, end, sectionLevel: 2 };
  }

  return null;
}

function isMetaPrdSectionTitle(title: string): boolean {
  const raw = stripScopeTitle(title);
  // 「5、数据需求」去掉序号后再判，避免元章节被当成页面
  const t = raw.replace(/^\d+[,，、.]\s*/, "").trim();
  return /^(背景|目标|影响范围|产品解决方案|功能说明|数据需求|数据统计|风险|待决|需求背景|需求清单|需求流程|方案评估|业务背景|用户与场景|全局规则|业务流程图|流程说明|单据说明|方案取舍|一句话|补充说明|修订记录|版本说明|目录|概述|摘要|验收标准|非功能|术语|附录)/.test(
    t,
  );
}

/**
 * 无 ## 标题时：识别「四、排期看板主页」这类纯文本一级章节（模型常漏写 #）。
 * 只收一级章，不把「1、功能入口」等小节当成切章点（否则匹配到的正文几乎为空，切换影响范围像没切 PRD）。
 */
export function parsePlainPrdPageSections(prd: string): Array<{
  id: string;
  title: string;
  markdown: string;
  level: number;
}> {
  const text = String(prd || "").trim();
  if (!text) return [];
  const lines = text.split(/\r?\n/);
  const starts: Array<{ index: number; rawTitle: string }> = [];

  const isSubSectionTitle = (body: string) =>
    /^(功能入口|功能列表|查询条件|操作说明|表单说明|数据状态说明|数据状态|规则说明|异常处理|字段说明|交互说明|业务流程图)/.test(
      body.trim(),
    );

  const nextLooksLikePageBody = (from: number) => {
    let k = from + 1;
    while (k < lines.length && !lines[k].trim()) k++;
    const next = k < lines.length ? lines[k].trim() : "";
    return (
      /^形态\s*[：:]/.test(next) ||
      /^(?:#{1,6}\s*)?(?:\d+[、.．]|\d+\.\d+)\s*(?:功能入口|功能列表|查询条件|操作说明|表单说明|数据状态|规则说明|异常处理|弹窗)/.test(
        next,
      )
    );
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    // 中文序号一级章：四、排期看板主页（跳过元章节）
    const cn = line.match(
      /^([一二三四五六七八九十百零]+)[、.．]\s*(.+?)\s*$/,
    );
    if (cn) {
      const body = cn[2].trim();
      if (isMetaPrdSectionTitle(body) || isSubSectionTitle(body)) continue;
      starts.push({ index: i, rawTitle: `${cn[1]}、${body}` });
      continue;
    }
    // 阿拉伯数字：仅当下一行是「形态：/1、功能入口」才当页面章；「1、功能入口」本身不当切点
    const ar = line.match(/^(\d+)[、.．]\s*(.+?)\s*$/);
    if (ar && !/^\d+\.\d+/.test(line)) {
      const body = ar[2].trim();
      if (isMetaPrdSectionTitle(body) || isSubSectionTitle(body)) continue;
      if (!nextLooksLikePageBody(i)) continue;
      starts.push({ index: i, rawTitle: `${ar[1]}、${body}` });
    }
  }
  if (!starts.length) return [];

  const out: Array<{
    id: string;
    title: string;
    markdown: string;
    level: number;
  }> = [];
  const seen = new Set<string>();
  for (let i = 0; i < starts.length; i++) {
    const cur = starts[i]!;
    const end = i + 1 < starts.length ? starts[i + 1]!.index : lines.length;
    const title = stripScopeTitle(cur.rawTitle);
    const key = normalizeTitle(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const body = lines.slice(cur.index, end).join("\n").trim();
    out.push({
      id: `prd-plain-${key}`,
      title: cur.rawTitle,
      markdown: body,
      level: 2,
    });
  }
  return out;
}

/**
 * 从 PRD 抽出「页面级」章节（用于匹配与无清单时的目录兜底）。
 * 优先 ## 非元章节；否则纯文本「四、页名」；再退到功能说明下的 ###。
 */
export function parsePrdPageScopes(prd: string): Array<{
  id: string;
  title: string;
  markdown: string;
  matchedPrdTitle: string;
}> {
  const sections = parsePrdMatchableSections(prd);
  const h2Pages = sections.filter(
    (s) => s.level === 2 && !isMetaPrdSectionTitle(s.title),
  );
  let pages = h2Pages.length
    ? h2Pages
    : parsePlainPrdPageSections(prd);
  if (!pages.length) {
    pages = sections.filter((s) => !isMetaPrdSectionTitle(s.title));
  }

  const out: Array<{
    id: string;
    title: string;
    markdown: string;
    matchedPrdTitle: string;
  }> = [];
  const seen = new Set<string>();
  for (const s of pages) {
    const title = stripScopeTitle(s.title);
    const key = normalizeTitle(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `prd-${key}`,
      title,
      markdown: s.markdown,
      matchedPrdTitle: s.title,
    });
  }
  return out;
}

function normalizeTitle(s: string): string {
  // 仅省略尾部功能说明“（含…）”；平台/版本等括号仍表示不同页面。
  return stripScopeTitle(s)
    .replace(/[（(]含[^（）()]+[）)]\s*$/, "")
    .replace(/(?:-&gt;|→|⇒)/gi, "->")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * 样机申请同款对齐：去「四、」序号后同名即可。
 * 仅当只差「页 / 页面 / 主页」时视为同一页；不剥括号、不用包含关系（避免串台）。
 */
export function titlesCompatibleForScope(a: string, b: string): boolean {
  const left = String(a || "").trim();
  const right = String(b || "").trim();
  // 「1」这类纯数字名称会被当成列表序号剥掉。先认原文，避免目录对不上自己。
  if (left && right && left.toLowerCase() === right.toLowerCase()) return true;
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const suffixes = ["页", "页面", "主页"];
  for (const suf of suffixes) {
    if (na === nb + suf || nb === na + suf) return true;
  }
  return false;
}

/** 精确同名优先；其次仅差页缀且唯一命中 */
function findUniqueCompatible<T>(
  items: T[],
  titleOf: (item: T) => string,
  want: string,
): T | undefined {
  // 禁止用 normalizeTitle 空串互比：「1」与「2」剥序号后都是 ""，会串台。
  const exact = items.filter((it) => {
    const left = String(titleOf(it) || "").trim();
    const right = String(want || "").trim();
    return Boolean(left && right && left.toLowerCase() === right.toLowerCase());
  });
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return exact[0];
  const soft = items.filter((it) =>
    titlesCompatibleForScope(titleOf(it), want),
  );
  if (soft.length === 1) return soft[0];
  if (soft.length > 1) {
    return [...soft].sort(
      (a, b) =>
        normalizeTitle(titleOf(b)).length - normalizeTitle(titleOf(a)).length,
    )[0];
  }
  return undefined;
}

function headingLevel(line: string): number {
  const m = line.match(/^(#{1,6})\s+/);
  return m ? m[1].length : 0;
}

/** 预计算每行是否位于代码围栏内（含开闭行） */
function buildInFenceFlags(lines: string[]): boolean[] {
  const flags = new Array<boolean>(lines.length).fill(false);
  let open: ReturnType<typeof matchFenceOpen> = null;
  for (let i = 0; i < lines.length; i++) {
    if (open) {
      flags[i] = true;
      if (isFenceClose(lines[i], open)) open = null;
      continue;
    }
    open = matchFenceOpen(lines[i]);
    if (open) flags[i] = true;
  }
  return flags;
}

/**
 * 按指定标题层级切分 Markdown 章节（默认二级 ##）。
 * level=3 时用于匹配「## 功能说明」下的 ### 页面章节。
 * 围栏内的标题不会切开章节（避免知识库引用正文把章节截断）。
 */
export function parseMarkdownSections(
  md: string,
  idPrefix = "sec",
  level = 2,
): Array<{ id: string; title: string; markdown: string; level: number }> {
  const text = (md || "").trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const inFence = buildInFenceFlags(lines);
  const scopes: Array<{
    id: string;
    title: string;
    markdown: string;
    level: number;
  }> = [];
  let currentId = "";
  let currentTitle = "";
  let currentStart = -1;
  const startRe = new RegExp(`^(#{${level}})\\s+(.+?)\\s*$`);

  const flush = (end: number) => {
    if (currentStart < 0) return;
    scopes.push({
      id: currentId,
      title: currentTitle,
      markdown: lines.slice(currentStart, end).join("\n").trim(),
      level,
    });
    currentId = "";
    currentTitle = "";
    currentStart = -1;
  };

  for (let i = 0; i < lines.length; i++) {
    if (inFence[i]) continue;
    const lvl = headingLevel(lines[i]);
    const startM = lines[i].match(startRe);
    if (startM) {
      flush(i);
      currentTitle = startM[2].trim();
      currentId = `${idPrefix}-${normalizeTitle(currentTitle) || String(i)}`;
      currentStart = i;
      continue;
    }
    // 遇到更高级标题（# 更少），结束当前块（避免 ### 章节吞掉后面的 ##）
    if (currentStart >= 0 && lvl > 0 && lvl < level) {
      flush(i);
    }
  }
  flush(lines.length);

  if (!scopes.length && text && level === 2) {
    return [{ id: `${idPrefix}-all`, title: "全文", markdown: text, level: 2 }];
  }
  return scopes;
}

/**
 * 取某 ## 章节正文内的 ### 子章节（如「功能说明」下的页面章）。
 */
export function parseMarkdownSubSections(
  md: string,
  parentTitleRe: RegExp,
  subLevel = 3,
): Array<{ id: string; title: string; markdown: string; level: number }> {
  const text = (md || "").trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const inFence = buildInFenceFlags(lines);
  let parentStart = -1;
  let parentLevel = 2;

  for (let i = 0; i < lines.length; i++) {
    if (inFence[i]) continue;
    const m = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
    if (!m) continue;
    const title = stripScopeTitle(m[2]);
    if (parentTitleRe.test(title)) {
      parentStart = i + 1;
      parentLevel = m[1].length;
      break;
    }
  }
  if (parentStart < 0) return [];

  let parentEnd = lines.length;
  for (let i = parentStart; i < lines.length; i++) {
    if (inFence[i]) continue;
    const lvl = headingLevel(lines[i]);
    if (lvl > 0 && lvl <= parentLevel) {
      parentEnd = i;
      break;
    }
  }

  const slice = lines.slice(parentStart, parentEnd).join("\n");
  return parseMarkdownSections(slice, "prd-sub", subLevel);
}

/**
 * PRD 可匹配章节：优先 ##；同时收录 ###（Skill 允许「功能说明」下用 ### 对齐影响范围）。
 * 同名时 ## 优先于 ###。
 */
export function parsePrdMatchableSections(prd: string): Array<{
  id: string;
  title: string;
  markdown: string;
  level: number;
}> {
  const h2 = parseMarkdownSections(prd, "prd", 2).filter(
    (s) => s.title !== "全文",
  );
  const featureH3 = parseMarkdownSubSections(
    prd,
    /^功能说明|^页面功能|^功能需求|^核心功能/,
    3,
  );
  const h3 =
    featureH3.length > 0
      ? featureH3
      : parseMarkdownSections(prd, "prd3", 3);
  // 跳过明显非页面的结构小标题，避免误匹配
  const skipH3 =
    /^(影响范围识别|补充识别|方案[一二三四五六七八九十\d]|方案评估|功能入口|表单说明|规则说明|字段说明|交互说明|异常|风险)/;
  const pageH3 = h3.filter((s) => !skipH3.test(stripScopeTitle(s.title)));

  const out: Array<{
    id: string;
    title: string;
    markdown: string;
    level: number;
  }> = [...h2];
  const seen = new Set(h2.map((s) => normalizeTitle(s.title)));
  for (const s of pageH3) {
    const key = normalizeTitle(s.title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  // 无可用 Markdown 标题时，补纯文本「四、页面」章节，避免切影响范围对不上 PRD
  if (!out.some((s) => !isMetaPrdSectionTitle(s.title))) {
    for (const s of parsePlainPrdPageSections(prd)) {
      const key = normalizeTitle(s.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(s);
    }
  }
  return out;
}

/** @deprecated 使用 parseMarkdownSections；保留别名兼容旧调用 */
export function parsePrdScopes(prd: string) {
  return parseMarkdownSections(prd, "prd");
}

type ReqScopeItem = { id: string; title: string; markdown: string };

/**
 * 从需求清单解析「影响范围」条目。
 * 支持：
 * - ## 影响范围 下的列表项（- / * / 1. / checkbox）
 * - ## 影响范围 下的 ### 子标题
 */
export function parseRequirementsScopes(requirements: string): ReqScopeItem[] {
  return parseImpactScopeSectionItems(requirements, "req");
}

/**
 * 只从 PRD「影响范围」区块取目录项（权威来源）。
 * 支持：
 * - `影响功能模块: 排期看板主页`（唯一目录来源）
 * - Markdown 表的「影响功能模块」列
 * - 列表项 / ### 子标题（同需求清单）
 * 不扫其它章节，不做模糊猜测。
 */
export function parsePrdImpactScopes(prd: string): ReqScopeItem[] {
  return parseImpactScopeSectionItems(prd, "prd-impact");
}

/**
 * 判断 PRD 是否明确写了「影响范围」章节。
 *
 * 这是“无影响范围章节时按页面标题建立 scope”的边界：只有完全没有该
 * 章节才允许标题兜底；章节存在但内容不完整时，必须交给结构校验报错，
 * 不能把影响点或第一屏悄悄当成影响范围。
 */
export function hasPrdImpactScopeSection(prd: string): boolean {
  return findRequirementsImpactScopeBounds(String(prd || "").split(/\r?\n/)) !== null;
}

/** 解析文档中「影响范围」区块正文为目录项 */
function parseImpactScopeSectionItems(
  doc: string,
  idPrefix: string,
): ReqScopeItem[] {
  const text = (doc || "").trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const bounds = findRequirementsImpactScopeBounds(lines);
  if (!bounds) return [];

  const { start, end, sectionLevel } = bounds;
  const body = lines.slice(start, end);
  const items: ReqScopeItem[] = [];
  const seen = new Set<string>();

  const push = (title: string, markdown: string) => {
    const clean = stripScopeTitle(
      title
        .replace(/^\[(?: |x|X)\]\s*/, "")
        .replace(/^[*\-+]\s*/, "")
        .replace(/^\d+[.)]\s*/, "")
        .trim(),
    );
    if (!clean || /^(不做|out\s*of\s*scope|备注|说明|端口|影响点)/i.test(clean)) {
      return;
    }
    // 去掉「WEB 端 /」之类前缀残留
    const trimmed = clean
      .replace(/^(?:WEB|Web|web|移动|APP|小程序)\s*端?\s*[\/|｜]\s*/i, "")
      .trim();
    if (!trimmed) return;
    const key = normalizeTitle(trimmed);
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push({
      id: `${idPrefix}-${key}`,
      title: trimmed,
      markdown: markdown.trim() || `- ${trimmed}`,
    });
  };

  // 唯一规则：左侧目录只取 PRD 的“影响功能模块”。“影响点”只做完整性校验，
  // 不能成为目录，也不能在模块缺失时充当运行时兜底。
  for (const line of body) {
    const raw = line.trim();
    if (!raw || /^\|/.test(raw)) continue;
    const m = raw.match(/影响功能模块\s*[:：]\s*(.+?)\s*$/);
    if (m) push(m[1], line);
  }
  if (items.length) return items;

  // Markdown 表也只读取“影响功能模块”列。
  {
    let headerIdx = -1;
    let modCol = -1;
    const splitRow = (row: string): string[] => {
      const parts = row.split("|").map((c) => c.trim());
      if (parts.length >= 2 && parts[0] === "" && parts[parts.length - 1] === "") {
        return parts.slice(1, -1);
      }
      return parts.filter(Boolean);
    };
    for (let i = 0; i < body.length; i++) {
      const row = body[i].trim();
      if (!/^\|/.test(row)) continue;
      const cols = splitRow(row);
      const moduleIdx = cols.findIndex((c) =>
        /影响功能模块|影响模块|功能模块/.test(c),
      );
      const idx = moduleIdx;
      if (idx >= 0) {
        headerIdx = i;
        modCol = idx;
        break;
      }
    }
    if (headerIdx >= 0 && modCol >= 0) {
      for (let i = headerIdx + 1; i < body.length; i++) {
        const row = body[i].trim();
        if (!/^\|/.test(row)) {
          if (items.length) break;
          continue;
        }
        if (/^\|?\s*:?-{2,}/.test(row)) continue;
        const cols = splitRow(row);
        const cell = cols[modCol] || "";
        if (cell && !/^[-:]+$/.test(cell)) push(cell, row);
      }
    }
  }
  if (items.length) return items;

  // PRD 运行时禁止再把影响点、列表或章节标题降级成范围。
  // 旧格式只允许由 scope_bindings 的一次性迁移流程处理。
  if (idPrefix === "prd-impact") return [];

  // 3) ### 子标题
  let subTitle = "";
  let subStart = -1;
  let subLines: string[] = [];
  const flushSub = () => {
    if (subTitle && subStart >= 0) {
      push(subTitle, subLines.join("\n"));
    }
    subTitle = "";
    subStart = -1;
    subLines = [];
  };

  for (let i = 0; i < body.length; i++) {
    const line = body[i];
    const hm = line.match(/^(#{3,6})\s+(.+?)\s*$/);
    if (hm && hm[1].length > sectionLevel) {
      flushSub();
      subTitle = hm[2].trim();
      subStart = i;
      subLines = [line];
      continue;
    }
    if (subStart >= 0) {
      subLines.push(line);
    }
  }
  flushSub();
  if (items.length) return items;

  // 4) 列表项
  for (const line of body) {
    const lm = line.match(
      /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/,
    );
    if (lm) {
      // 跳过「引用需求清单影响范围」这类说明行当标题
      const t = lm[1].trim();
      if (/^引用/.test(t)) continue;
      push(t, line);
    }
  }

  return items;
}

function matchByTitle<T extends { id: string; title: string }>(
  items: T[],
  title: string,
  _index?: number,
): T | undefined {
  const norm = normalizeTitle(title);
  if (!norm) return undefined;
  // 样机申请同款：精确标题 / 仅差页缀；禁止 includes 与按序号兜底
  return (
    findUniqueCompatible(items, (s) => s.title, title) ||
    items.find((s) => normalizeTitle(s.id) === norm)
  );
}

/** 从 PRD 章节「功能入口」推断整页 / 弹窗 / 抽屉（避免操作说明里「弹窗关闭」误判） */
function parsePrdEntrySurfaceKind(
  prdMarkdown: string,
): PrototypeSurfaceKind | undefined {
  const lines = String(prdMarkdown || "").split(/\n/);
  let inEntry = false;
  const entryLines: string[] = [];
  for (const line of lines.slice(0, 40)) {
    if (/^\*\*[^*]*功能入口[^*]*\*\*/.test(line.trim())) {
      inEntry = true;
      continue;
    }
    if (inEntry) {
      if (/^---/.test(line.trim()) || /^\*\*[^*]+\*\*/.test(line.trim())) {
        break;
      }
      if (line.trim()) entryLines.push(line);
    }
  }
  const entry = entryLines.join("\n");
  if (!entry) return undefined;
  if (/以弹窗形式|弹窗形式打开|以对话框|以浮层/i.test(entry)) return "modal";
  if (/以抽屉|侧滑形式/i.test(entry)) return "drawer";
  if (
    /自动跳转|跳转至|进入.*页|列表页|独立页|侧边导航|菜单进入|整页/i.test(
      entry,
    )
  ) {
    return "screen";
  }
  return undefined;
}

/** 从标题 / PRD 文案推断表面类型 */
export function inferSurfaceKind(
  title: string,
  prdMarkdown?: string,
): PrototypeSurfaceKind {
  const meta = parsePrdSurfaceMeta(prdMarkdown || "");
  if (meta.kind) return meta.kind;

  const entryKind = parsePrdEntrySurfaceKind(prdMarkdown || "");
  if (entryKind) return entryKind;

  if (/(抽屉|侧滑|Drawer)/i.test(title)) return "drawer";
  if (/(弹窗|对话框|浮层|弹层|Modal|Dialog)/i.test(title)) return "modal";

  return "screen";
}

/** 从 PRD 章节前几行读「形态 / 宿主」标注 */
export function parsePrdSurfaceMeta(prdMarkdown: string): {
  kind?: PrototypeSurfaceKind;
  parentTitle?: string;
} {
  const head = String(prdMarkdown || "").split(/\n/).slice(0, 12).join("\n");
  const kindLine = head.match(
    /(?:^|\n)\s*(?:[-*]\s*)?(?:\*\*)?(?:形态|类型|组件|交互形态)(?:\*\*)?\s*[:：]\s*(.+)/i,
  );
  const parentLine = head.match(
    /(?:^|\n)\s*(?:[-*]\s*)?(?:\*\*)?(?:宿主屏?|所在页|父级|归属页)(?:\*\*)?\s*[:：]\s*(.+)/i,
  );
  let kind: PrototypeSurfaceKind | undefined;
  if (kindLine) {
    const v = kindLine[1].replace(/[*_`]/g, "").trim();
    if (/抽屉|侧滑|drawer/i.test(v)) kind = "drawer";
    else if (/弹窗|对话框|浮层|modal|dialog/i.test(v)) kind = "modal";
    else if (/页|screen|页面/i.test(v)) kind = "screen";
  }
  const parentTitle = parentLine
    ? parentLine[1].replace(/[*_`]/g, "").trim()
    : undefined;
  return { kind, parentTitle };
}

type ParsedHtmlAttribute = { name: string; value: string };
type ParsedHtmlSourceLocation = {
  startOffset: number;
  endOffset: number;
  startTag?: { startOffset: number; endOffset: number };
  endTag?: { startOffset: number; endOffset: number };
};
type ParsedHtmlNode = {
  nodeName: string;
  tagName?: string;
  attrs?: ParsedHtmlAttribute[];
  childNodes?: ParsedHtmlNode[];
  parentNode?: ParsedHtmlNode;
  value?: string;
  sourceCodeLocation?: ParsedHtmlSourceLocation | null;
};

type ParsedPrototypeSurface = {
  surface: PrototypeSurface;
  node: ParsedHtmlNode;
};

/**
 * 只扫描开标签提取表面元数据。左侧目录只需要 id/class/data-scope 等属性，
 * 用 parse5 构建数 MB 的完整 DOM 树会占用主线程，且手动范围判断还会重复解析。
 */
function scanPrototypeOpenTags(
  source: string,
): Array<{ tag: string; attrs: Map<string, string> }> {
  const decodeAttribute = (value: string) =>
    String(value || "")
      .replace(/&#(\d+);/g, (_full, code: string) =>
        String.fromCodePoint(Number(code)),
      )
      .replace(/&#x([0-9a-f]+);/gi, (_full, code: string) =>
        String.fromCodePoint(Number.parseInt(code, 16)),
      )
      .replace(/&gt;/gi, ">")
      .replace(/&lt;/gi, "<")
      .replace(/&quot;/gi, '"')
      .replace(/&apos;|&#39;/gi, "'")
      .replace(/&amp;/gi, "&");
  const out: Array<{ tag: string; attrs: Map<string, string> }> = [];
  const tagRe = /<([a-z][\w:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(String(source || "")))) {
    const attrs = new Map<string, string>();
    const attrRe = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let attr: RegExpExecArray | null;
    while ((attr = attrRe.exec(match[2] || ""))) {
      attrs.set(
        String(attr[1] || "").toLowerCase(),
        decodeAttribute(attr[2] ?? attr[3] ?? attr[4] ?? ""),
      );
    }
    out.push({ tag: String(match[1] || "").toLowerCase(), attrs });
  }
  return out;
}

function collectPrototypeSurfacesFast(html: string): PrototypeSurface[] {
  const out: PrototypeSurface[] = [];
  const seen = new Set<string>();
  const push = (surface: PrototypeSurface) => {
    const key = `${surface.kind}:${surface.id || normalizeTitle(surface.title)}`;
    if ((!surface.id && !surface.title) || seen.has(key)) return;
    seen.add(key);
    out.push(surface);
  };

  for (const { tag, attrs } of scanPrototypeOpenTags(html)) {
    const classes = new Set(
      String(attrs.get("class") || "")
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    );
    const id = String(attrs.get("id") || "");
    const dataScope = String(attrs.get("data-scope") || "");
    const dataTitle = String(attrs.get("data-title") || "");
    const explicitlyEmbedded = attrs.get("data-pm-embedded") === "1";
    const hosted = Boolean(
      attrs.get("data-parent-screen") || attrs.get("data-host-screen"),
    );

    if (tag === "section" && classes.has("screen")) {
      if (!explicitlyEmbedded && !hosted) {
        const scope = dataScope || dataTitle;
        push({
          kind: "screen",
          id: id || normalizeTitle(scope),
          title: scope || id,
          platform:
            resolvePrototypePlatform(Object.fromEntries(attrs)),
        });
      }
      continue;
    }

    const structural = [
      "modal-header",
      "modal-body",
      "modal-footer",
      "modal-close",
      "drawer-header",
      "drawer-body",
      "drawer-footer",
      "drawer-close",
    ].some((name) => classes.has(name));
    const overlay =
      classes.has("modal-overlay") || classes.has("drawer-overlay");
    // class=" modal" 这类前导空格仍算 modal；同时兼容损坏的 class=" modal"="".
    const panel =
      classes.has("modal") ||
      classes.has("drawer") ||
      /(^|\s)modal(\s|$)/i.test(String(attrs.get("class") || "")) ||
      /(^|\s)drawer(\s|$)/i.test(String(attrs.get("class") || ""));
    if (!structural && !overlay && panel && id && !explicitlyEmbedded) {
      const kind: PrototypeSurfaceKind = classes.has("drawer")
        ? "drawer"
        : "modal";
      // 弹层标题优先 data-title（详情/导出），禁止用页面 data-scope 抢一级影响范围绑定。
      const title = dataTitle || dataScope || id;
      push({
        kind,
        id,
        title,
        parentScreenId:
          attrs.get("data-parent-screen") ||
          attrs.get("data-host-screen") ||
          undefined,
      });
      continue;
    }

    // 历史稿可能只写 data-scope，没有标准 class。
    const scope = dataScope || dataTitle;
    if (!scope || explicitlyEmbedded || classes.has("screen")) continue;
    let kind: PrototypeSurfaceKind = "screen";
    if (classes.has("drawer") || /drawer/i.test(id)) kind = "drawer";
    else if (
      classes.has("modal") ||
      /modal|dialog/i.test(id) ||
      hosted ||
      /-detail$/i.test(id)
    ) {
      kind = "modal";
    } else kind = inferSurfaceKind(scope);
    push({
      kind,
      id: id || normalizeTitle(scope),
      // 挂在宿主页下的历史弹层：标题仍优先 data-title，避免与页面同名抢绑。
      title: hosted ? dataTitle || dataScope || id : scope,
      parentScreenId:
        attrs.get("data-parent-screen") ||
        attrs.get("data-host-screen") ||
        undefined,
    });
  }
  return out;
}

function parseHtmlSourceTree(source: string): ParsedHtmlNode {
  const options = { sourceCodeLocationInfo: true } as const;
  const fragment = !/(?:<!doctype\s+html|<html\b)/i.test(source);
  return (fragment
    ? parseFragment(source, options)
    : parse(source, options)) as unknown as ParsedHtmlNode;
}

function htmlAttr(node: ParsedHtmlNode, name: string): string {
  const wanted = name.toLowerCase();
  return (
    node.attrs?.find((item) => item.name.toLowerCase() === wanted)?.value || ""
  );
}

function htmlClassTokens(node: ParsedHtmlNode): Set<string> {
  return new Set(
    htmlAttr(node, "class")
      .split(/\s+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

function walkHtmlElements(
  root: ParsedHtmlNode,
  visit: (node: ParsedHtmlNode) => void,
) {
  for (const child of root.childNodes || []) {
    if (child.tagName) visit(child);
    walkHtmlElements(child, visit);
  }
}

function findHtmlElementById(
  root: ParsedHtmlNode,
  id: string,
): ParsedHtmlNode | null {
  let found: ParsedHtmlNode | null = null;
  walkHtmlElements(root, (node) => {
    if (!found && htmlAttr(node, "id") === id) found = node;
  });
  return found;
}

function htmlTextContent(node: ParsedHtmlNode): string {
  if (node.nodeName === "#text") return node.value || "";
  return (node.childNodes || []).map(htmlTextContent).join("");
}

function titleFromOverlayNode(node: ParsedHtmlNode): string {
  let title = "";
  walkHtmlElements(node, (child) => {
    if (title || !/^h[1-4]$/i.test(String(child.tagName || ""))) return;
    title = htmlTextContent(child).replace(/\s+/g, " ").trim();
  });
  return title;
}

function collectPrototypeSurfaces(html: string): ParsedPrototypeSurface[] {
  const source = String(html || "");
  if (!source.trim()) return [];
  const root = parseHtmlSourceTree(source);
  const out: ParsedPrototypeSurface[] = [];
  const seen = new Set<string>();

  const push = (node: ParsedHtmlNode, surface: PrototypeSurface) => {
    const key = `${surface.kind}:${surface.id || normalizeTitle(surface.title)}`;
    if ((!surface.id && !surface.title) || seen.has(key)) return;
    seen.add(key);
    out.push({ node, surface });
  };

  walkHtmlElements(root, (node) => {
    const tag = String(node.tagName || "").toLowerCase();
    const classes = htmlClassTokens(node);
    if (tag !== "section" || !classes.has("screen")) return;
    if (htmlAttr(node, "data-pm-embedded") === "1") return;
    if (
      htmlAttr(node, "data-parent-screen") ||
      htmlAttr(node, "data-host-screen")
    ) {
      return;
    }
    const id = htmlAttr(node, "id");
    const scope =
      htmlAttr(node, "data-scope") || htmlAttr(node, "data-title");
    push(node, {
      kind: "screen",
      id: id || normalizeTitle(scope),
      title: scope || id,
      platform:
        resolvePrototypePlatform({"data-pm-platform":htmlAttr(node,"data-pm-platform"),"data-platform":htmlAttr(node,"data-platform")}),
    });
  });

  walkHtmlElements(root, (node) => {
    const tag = String(node.tagName || "").toLowerCase();
    if (!/^(?:div|aside|section)$/.test(tag)) return;
    const classes = htmlClassTokens(node);
    if (
      [
        "modal-header",
        "modal-body",
        "modal-footer",
        "modal-close",
        "drawer-header",
        "drawer-body",
        "drawer-footer",
        "drawer-close",
      ].some((name) => classes.has(name))
    ) {
      return;
    }
    const isOverlayRoot =
      classes.has("modal-overlay") || classes.has("drawer-overlay");
    const isPanel = classes.has("modal") || classes.has("drawer");
    if (isOverlayRoot || !isPanel) return;
    if (htmlAttr(node, "data-pm-embedded") === "1") return;
    const id = htmlAttr(node, "id");
    if (!id) return;
    const kind: PrototypeSurfaceKind = classes.has("drawer")
      ? "drawer"
      : "modal";
    const scope = htmlAttr(node, "data-scope");
    const dataTitle = htmlAttr(node, "data-title");
    push(node, {
      kind,
      id,
      title: dataTitle || titleFromOverlayNode(node) || scope || id,
      parentScreenId:
        htmlAttr(node, "data-parent-screen") ||
        htmlAttr(node, "data-host-screen") ||
        undefined,
    });
  });

  // 兼容没有标准 screen / modal / drawer class、但显式标了 data-scope 的节点。
  walkHtmlElements(root, (node) => {
    const scope = htmlAttr(node, "data-scope");
    if (!scope || htmlAttr(node, "data-pm-embedded") === "1") return;
    const classes = htmlClassTokens(node);
    if (classes.has("screen")) return;
    if (out.some((item) => item.node === node)) return;
    if (
      out.some(
        (item) =>
          normalizeTitle(item.surface.title) === normalizeTitle(scope),
      )
    ) {
      return;
    }
    const id = htmlAttr(node, "id") || normalizeTitle(scope);
    let kind: PrototypeSurfaceKind = "screen";
    if (classes.has("drawer") || /drawer/i.test(id)) kind = "drawer";
    else if (classes.has("modal") || /modal|dialog/i.test(id)) kind = "modal";
    else kind = inferSurfaceKind(scope);
    push(node, {
      kind,
      id,
      title: scope,
      parentScreenId:
        htmlAttr(node, "data-parent-screen") ||
        htmlAttr(node, "data-host-screen") ||
        undefined,
    });
  });

  return out;
}

/** 原型里该 id 是否为内嵌表面（表单整页 / 快捷链接页等，不应占影响范围） */
export function isEmbeddedPrototypeSurface(
  html: string,
  surfaceId: string,
): boolean {
  const id = String(surfaceId || "").trim();
  if (!id || !html?.trim()) return false;
  const hit = scanPrototypeOpenTags(html).find(
    ({ attrs }) => attrs.get("id") === id,
  );
  if (!hit) return false;
  return (
    hit.attrs.get("data-pm-embedded") === "1" ||
    Boolean(
      hit.attrs.get("data-parent-screen") ||
        hit.attrs.get("data-host-screen"),
    )
  );
}

/** 解析原型中的屏 / 弹窗 / 抽屉（均可靠 data-scope 或标题对齐 PRD） */
export function parsePrototypeSurfaces(html: string): PrototypeSurface[] {
  return parsePrototypePages(html).pages.filter(page=>page.kind!=='screen'||page.root).map(page=>({kind:page.kind,id:page.id,title:page.kind==='screen'?page.scope||page.title:page.label||page.scope||page.title,parentScreenId:page.parentId||undefined,platform:page.platform||undefined}));
}

/** 从原型 HTML 提取可切换屏幕（兼容旧调用） */
export function parsePrototypeScreens(
  html: string,
): Array<{ id: string; title: string }> {
  return parsePrototypeSurfaces(html)
    .filter((s) => s.kind === "screen")
    .map((s) => ({ id: s.id, title: s.title }));
}

function preferSurfaceMatch(
  candidates: PrototypeSurface[],
): PrototypeSurface | undefined {
  if (!candidates.length) return undefined;
  // 一级影响范围优先绑整页 screen：弹窗/抽屉常与页面共用 data-scope，
  // 旧逻辑优先 parentScreenId 会把「测试1105」绑到 screen-…-detail。
  return (
    candidates.find(
      (s) => s.kind === "screen" && !s.parentScreenId && !/overlay$/i.test(s.id),
    ) ||
    candidates.find((s) => s.kind === "screen" && !/overlay$/i.test(s.id)) ||
    candidates.find((s) => !s.parentScreenId && !/overlay$/i.test(s.id)) ||
    candidates.find((s) => !/overlay$/i.test(s.id)) ||
    candidates.find((s) => s.parentScreenId) ||
    candidates[0]
  );
}

function resolveSurfaceForScope(
  title: string,
  prdMarkdown: string,
  surfaces: PrototypeSurface[],
  index?: number,
): PrototypeSurface | undefined {
  const meta = parsePrdSurfaceMeta(prdMarkdown);
  const wantKind =
    meta.kind || inferSurfaceKind(title, prdMarkdown);
  const rawTitle = String(title || "").trim();
  const norm = normalizeTitle(title);
  // 「1」「2」等纯数字名称 normalize 为空：只允许字面精确匹配，禁止空串互比。
  if (!rawTitle) return undefined;

  const byTitle = (list: PrototypeSurface[]) => {
    const exactTitle = list.filter((s) => {
      const st = String(s.title || "").trim();
      return Boolean(st && st.toLowerCase() === rawTitle.toLowerCase());
    });
    if (exactTitle.length) return preferSurfaceMatch(exactTitle);
    if (!norm) return undefined;
    const exactId = list.filter((s) => normalizeTitle(s.id) === norm);
    if (exactId.length) return preferSurfaceMatch(exactId);
    // 仅差「页/页面/主页」且唯一：对齐样机申请；禁止 includes（出库单 ≠ 出库单（小程序））
    const soft = findUniqueCompatible(list, (s) => s.title, title);
    return soft;
  };

  const preferred = surfaces.filter((s) => {
    if (s.kind !== wantKind) return false;
    // 找整页时排除挂在宿主下的子表面（含被误标成 screen 的 detail 弹窗）
    if (wantKind === "screen" && s.parentScreenId) return false;
    return true;
  });
  // 禁止按序号兜底：清单顺序与原型屏顺序常不一致，会把统计页绑到列表等其它范围
  // 影响功能模块默认代表页面。不能在找不到同名 screen 时跨类型退回
  // 同名 modal/drawer，否则整页内新生成的弹窗会被误当成一级影响范围。
  // PRD 明确写“弹窗/抽屉”时 inferSurfaceKind 会把 wantKind 设为对应类型，
  // 仍可正常建立一个显式的弹层范围。
  const hit = byTitle(preferred);

  // 同名 screen + modal 并存时：未明确标注形态则优先整页（避免确认框抢主页面）
  if (
    (hit?.kind === "modal" || hit?.parentScreenId) &&
    !meta.kind &&
    wantKind === "screen"
  ) {
    const screenHit = surfaces.find(
      (s) =>
        s.kind === "screen" &&
        !s.parentScreenId &&
        (normalizeTitle(s.title) === norm ||
          String(s.title || "").trim().toLowerCase() === rawTitle.toLowerCase()),
    );
    if (screenHit) return screenHit;
  }

  if (!hit) return undefined;

  // 补宿主屏：PRD 标注优先
  if ((hit.kind === "modal" || hit.kind === "drawer") && !hit.parentScreenId) {
    if (meta.parentTitle) {
      const p = findUniqueCompatible(
        surfaces.filter((s) => s.kind === "screen"),
        (s) => s.title,
        meta.parentTitle,
      );
      if (p) return { ...hit, parentScreenId: p.id };
    }
  }
  return hit;
}

/**
 * 按用户保存的目录顺序排列影响范围。
 * navOrder 里没有的新条目（新清单项 / 新手建）排在末尾，保持彼此相对顺序。
 */
export function applyScopeNavOrder<T extends { id: string }>(
  scopes: T[],
  navOrder?: string[] | null,
): T[] {
  if (!scopes.length) return scopes;
  const order = (navOrder || [])
    .map((id) => String(id || "").trim())
    .filter(Boolean);
  if (!order.length) return scopes;
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...scopes].sort((a, b) => {
    const ra = rank.has(a.id) ? rank.get(a.id)! : 1e9;
    const rb = rank.has(b.id) ? rank.get(b.id)! : 1e9;
    if (ra !== rb) return ra - rb;
    return 0;
  });
}

/** 把当前目录 id 合并进已存顺序：保留旧序，新 id 追加末尾，去掉已不存在的 id */
export function mergeScopeNavOrder(
  scopeIds: string[],
  navOrder?: string[] | null,
): string[] {
  const ids = scopeIds.map((id) => String(id || "").trim()).filter(Boolean);
  const idSet = new Set(ids);
  const kept = (navOrder || [])
    .map((id) => String(id || "").trim())
    .filter((id) => id && idSet.has(id));
  const keptSet = new Set(kept);
  for (const id of ids) {
    if (!keptSet.has(id)) kept.push(id);
  }
  return kept;
}

/**
 * 以 PRD「影响范围」区块为主目录（只取该段里的模块名，不瞎匹配其它章）。
 * 无该段时再退到需求清单影响范围 / 原型整页；手建项仍追加。
 * 点击后按样机申请同款对齐：去序号同名，仅差「页/页面/主页」且唯一也可。
 */
export function buildImpactScopes(
  requirements: string,
  prd: string,
  prototypeHtml: string,
  bindings?: ScopeBindingOverride[],
  navOrder?: string[] | null,
  bindingsAuthoritative = false,
): ImpactScope[] {
  prd = stripPrdChangeLog(prd);
  const prdImpactScopes = parsePrdImpactScopes(prd);
  const hasImpactScopeSection = hasPrdImpactScopeSection(prd);
  const reqScopes = parseRequirementsScopes(requirements);
  const prdPageScopes = parsePrdPageScopes(prd);
  const prdScopes = parsePrdMatchableSections(prd);
  const surfaces = parsePrototypeSurfaces(prototypeHtml);
  const screens = surfaces.filter((s) => s.kind === "screen");
  const embeddedSurfaceIds = new Set(
    scanPrototypeOpenTags(prototypeHtml)
      .filter(
        ({ attrs }) =>
          attrs.get("data-pm-embedded") === "1" ||
          Boolean(
            attrs.get("data-parent-screen") ||
              attrs.get("data-host-screen"),
          ),
      )
      .map(({ attrs }) => String(attrs.get("id") || ""))
      .filter(Boolean),
  );

  const bindingById = new Map<string, ScopeBindingOverride>();
  const bindingByTitle = new Map<string, ScopeBindingOverride>();
  for (const b of bindings || []) {
    if (!b?.scopeId) continue;
    bindingById.set(b.scopeId, b);
    const t = normalizeTitle(b.title || "");
    if (t) bindingByTitle.set(t, b);
  }

  const findBinding = (id: string, title: string) =>
    bindingById.get(id) ||
    bindingByTitle.get(normalizeTitle(title)) ||
    (bindings || []).find(
      (b) =>
        normalizeTitle(b.prdTitle || "") === normalizeTitle(title) ||
        normalizeTitle(b.title || "") === normalizeTitle(title),
    );

  const toScope = (
    id: string,
    title: string,
    opts?: { requirementsMarkdown?: string; index?: number },
  ): ImpactScope => {
    const binding = findBinding(id, title);
    const useManual = Boolean(binding?.manual);
    const displayTitle = String(binding?.title || "").trim() || title;

    // —— PRD：样机申请同款（去序号同名；仅差页缀且唯一）。禁止 includes / 序号兜底 ——
    let prdHit:
      | { title: string; markdown: string }
      | undefined;
    const prdWant = String(binding?.prdTitle || "").trim();
    if (prdWant) {
      prdHit =
        findUniqueCompatible(prdScopes, (s) => s.title, prdWant) ||
        prdScopes.find(
          (s) => normalizeTitle(s.id) === normalizeTitle(prdWant),
        );
    }
    if (!prdHit) {
      const norm = normalizeTitle(title);
      prdHit =
        findUniqueCompatible(prdScopes, (s) => s.title, title) ||
        prdScopes.find((s) => normalizeTitle(s.id) === norm);
    }
    if (!prdHit && displayTitle !== title) {
      prdHit = findUniqueCompatible(prdScopes, (s) => s.title, displayTitle);
    }

    const prdMissing = !prdHit;
    const prdMarkdown =
      prdHit?.markdown ||
      `（暂无对应 PRD 章节「${displayTitle}」。请在 PRD 用与影响范围同名的 ## 标题，或在「功能说明」下用同名的 ### 标题；也可在左侧点「联动设置」手动指定。）`;

    // —— 原型 ——
    let surface: PrototypeSurface | undefined;
    let surfaceStale = false;
    const hasBoundSurfaceId = Boolean(String(binding?.surfaceId || "").trim());
    // 有 binding.surfaceId 就优先（含自动回填），避免仅靠标题/序号误绑到统计页
    if (hasBoundSurfaceId) {
      const wantKind = binding!.surfaceKind || undefined;
      surface = surfaces.find(
        (s) =>
          s.id === binding!.surfaceId &&
          (!wantKind || s.kind === wantKind),
      );
      if (!surface) {
        surface = surfaces.find((s) => s.id === binding!.surfaceId);
      }
      // 误把整页绑到详情/导入等子弹窗时，回退到同范围真实 screen。
      if (
        surface &&
        (wantKind === "screen" || !wantKind) &&
        (surface.kind !== "screen" || surface.parentScreenId)
      ) {
        const hostId = surface.parentScreenId || "";
        const repaired =
          (hostId &&
            surfaces.find(
              (s) => s.kind === "screen" && !s.parentScreenId && s.id === hostId,
            )) ||
          surfaces.find(
            (s) =>
              s.kind === "screen" &&
              !s.parentScreenId &&
              normalizeTitle(s.title) === normalizeTitle(displayTitle),
          );
        if (repaired) surface = repaired;
      }
      if (!surface) {
        // 绑定了尚未生成的屏（如新建「2」）：禁止再按标题兜底，
        // 否则「2」剥序号后空串会误命中 data-scope="1"。
        if (useManual) surfaceStale = true;
      }
    }
    if (!surface && !hasBoundSurfaceId) {
      surface = resolveSurfaceForScope(
        displayTitle,
        prdMarkdown,
        surfaces,
        opts?.index,
      );
      if (!surface && displayTitle !== title) {
        surface = resolveSurfaceForScope(
          title,
          prdMarkdown,
          surfaces,
          opts?.index,
        );
      }
    }

    const meta = parsePrdSurfaceMeta(prdMarkdown);

    let parentScreenId = surface?.parentScreenId;
    if (useManual && binding?.parentScreenId) {
      parentScreenId = binding.parentScreenId;
    }
    if (!parentScreenId && meta.parentTitle) {
      parentScreenId = findUniqueCompatible(
        screens,
        (s) => s.title,
        meta.parentTitle,
      )?.id;
    }

    const surfaceKind =
      (useManual && binding?.surfaceKind) ||
      binding?.surfaceKind ||
      surface?.kind ||
      inferSurfaceKind(title, prdMarkdown);

    // 绑定 surfaceId 尚未写入 HTML 时仍保留该 id，预览按 id 取不到则显示空态，
    // 绝不能落到另一范围的屏上。
    const pendingSurfaceId = hasBoundSurfaceId
      ? String(binding!.surfaceId).trim()
      : "";

    const screenId =
      surfaceKind === "screen"
        ? surface?.id || pendingSurfaceId || undefined
        : parentScreenId ||
          matchByTitle(screens, meta.parentTitle || title, opts?.index)?.id;

    const overlayId =
      surfaceKind === "modal" || surfaceKind === "drawer"
        ? surface?.id || pendingSurfaceId || undefined
        : undefined;

    // 以 HTML 里是否真有表面为准；仅有 pending surfaceId 仍算缺失，避免空范围显示「已联动」
    const protoMissing = !surface;

    let linkStatus: ScopeLinkStatus;
    if (surfaceStale || (useManual && binding?.prdTitle && prdMissing)) {
      linkStatus = "stale";
    } else if (prdMissing && protoMissing) {
      linkStatus = "both_missing";
    } else if (prdMissing) {
      linkStatus = "prd_missing";
    } else if (protoMissing) {
      linkStatus = "proto_missing";
    } else {
      linkStatus = "ok";
    }

    return {
      id,
      title: displayTitle,
      requirementsMarkdown: opts?.requirementsMarkdown,
      prdMarkdown,
      screenId,
      surfaceKind,
      overlayId,
      parentScreenId:
        surfaceKind === "modal" || surfaceKind === "drawer"
          ? parentScreenId || screenId
          : undefined,
      bindingMode: useManual ? "manual" : "auto",
      // source=manual，或旧数据只写了 manual:true
      isManualScope:
        binding?.source === "manual" || Boolean(binding?.manual),
      platform:
        binding?.platform === "web" || binding?.platform === "mobile"
          ? binding.platform
          : surface?.platform === "web" || surface?.platform === "mobile"
            ? surface.platform
            : null,
      linkStatus,
      matchedPrdTitle: prdHit?.title,
    };
  };

  if(bindings?.some(binding=>binding.directoryConfirmed)){
   const rank=new Map((navOrder||[]).map((id,index)=>[id,index]));
   return bindings.filter(binding=>binding.scopeId&&binding.title&&!isStudioDocumentPage(binding)).sort((a,b)=>(rank.get(a.scopeId)??9999)-(rank.get(b.scopeId)??9999)).map((binding,index)=>({...toScope(binding.scopeId,binding.title!,{index}),title:binding.title!,screenId:binding.surfaceId||undefined,platform:binding.platform||null}));
  }
  // 主路径：已固化的 scope_bindings 是唯一事实来源；只有首次尚无绑定时，
  // 才从 PRD「影响功能模块」或无影响章节 PRD 的页面标题编译目录。
  // 禁止每次渲染重新从 Markdown 猜测。
  let scopes: ImpactScope[];
  const persistedBindings = (bindings || []).filter(
    (b) => b.scopeId && b.title && !isStudioDocumentPage(b),
  );
  if (persistedBindings.length) {
    const rank = new Map((navOrder || []).map((id, index) => [id, index]));
    scopes = [...persistedBindings]
      .sort(
        (a, b) =>
          (rank.get(a.scopeId) ?? Number.MAX_SAFE_INTEGER) -
          (rank.get(b.scopeId) ?? Number.MAX_SAFE_INTEGER),
      )
      .map((binding, index) =>
        toScope(binding.scopeId, binding.title!, { index }),
      );
  } else if (bindingsAuthoritative) {
    // A persisted empty binding list is intentional (e.g. the last scope was
    // deleted); do not recreate it from a retained shared prototype.
    scopes = [];
  } else if (prdImpactScopes.length) {
    scopes = prdImpactScopes.map((r, i) => {
      const reqHit = reqScopes.find(
        (x) => normalizeTitle(x.title) === normalizeTitle(r.title),
      );
      return toScope(r.id, r.title, {
        requirementsMarkdown: reqHit?.markdown || r.markdown,
        index: i,
      });
    });
  } else if (!hasImpactScopeSection && prdPageScopes.length) {
    // 手写 PRD 可能没有“影响范围”章节。此时以页面级标题作为首次目录
    // 候选，随后由服务端固化为 scope_bindings；不再依赖运行时模糊匹配。
    scopes = prdPageScopes.map((page, i) =>
      toScope(page.id, page.title, { index: i }),
    );
  } else if (!hasImpactScopeSection && reqScopes.length) {
    scopes = reqScopes.map((r, i) =>
      toScope(r.id, r.title, {
        requirementsMarkdown: r.markdown,
        index: i,
      }),
    );

  } else {
    // Only explicit builder markers identify legacy user-created pages. Unmarked
    // generated HTML never creates a directory without user confirmation.
    scopes = parsePrototypePages(prototypeHtml).pages.filter(page=>page.manual&&page.root).map((page,index)=>({...toScope(`${page.kind}-${page.id}`,page.scope||page.title,{index}),isManualScope:true}));
  }

  // 追加用户手动新增的影响范围（不在需求清单里）
  const seenKeys = new Set(
    scopes.map((s) => `${s.id}|${normalizeTitle(s.title)}`),
  );
  for (const b of bindings || []) {
    if (isStudioDocumentPage(b)) continue;
    if (b.source !== "manual") continue;
    const title = String(b.title || "").trim();
    if (!title) continue;
    // 表单整页 / 快捷链接等内嵌表面：即使曾误写入 binding，也不进目录
    const sid = String(b.surfaceId || "").trim();
    if (sid && embeddedSurfaceIds.has(sid)) {
      continue;
    }

    // 已有同 scopeId，或旧版 manual-xxx 与 screen-/modal-xxx 实为同一条
    const already =
      scopes.find((s) => s.id === b.scopeId) ||
      scopes.find((s) => {
        if (!b.scopeId.startsWith("manual-")) return false;
        const rest = b.scopeId.slice("manual-".length);
        return (
          s.id === `screen-${rest}` ||
          s.id === `modal-${rest}` ||
          s.screenId === rest ||
          s.overlayId === rest
        );
      }) ||
      (sid
        ? scopes.find(
            (s) => s.screenId === sid || s.overlayId === sid,
          )
        : undefined);

    if (already) {
      already.isManualScope = true;
      if (b.platform === "web" || b.platform === "mobile") {
        already.platform = b.platform;
      }
      continue;
    }

    // 同名 + 同端已在目录中：不再追加（避免空清单时「表面推导 + 手建绑定」各一条）
    const titleKey = normalizeTitle(title);
    const plat =
      b.platform === "mobile" || b.platform === "web" ? b.platform : null;
    const sameTitlePlat = scopes.find((s) => {
      if (normalizeTitle(s.title) !== titleKey) return false;
      if (!plat) return true;
      return (s.platform || "web") === plat;
    });
    if (sameTitlePlat) {
      sameTitlePlat.isManualScope = true;
      if (plat) sameTitlePlat.platform = plat;
      continue;
    }

    const key = `${b.scopeId}|${titleKey}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const scope = toScope(b.scopeId, title);
    scope.isManualScope = true;
    if (b.platform === "web" || b.platform === "mobile") {
      scope.platform = b.platform;
    }
    // 手动条目允许暂无 PRD；有原型即可视为可用
    if (
      scope.linkStatus === "prd_missing" ||
      scope.linkStatus === "both_missing"
    ) {
      const hasProto =
        (scope.surfaceKind === "screen" && scope.screenId) ||
        ((scope.surfaceKind === "modal" || scope.surfaceKind === "drawer") &&
          scope.overlayId);
      if (hasProto) scope.linkStatus = "ok";
    }
    scopes.push(scope);
  }

  return applyScopeNavOrder(scopes, navOrder);
}

/** 扫描 PRD 可绑章节（供联动设置下拉） */
export function listPrdBindingCandidates(prd: string): Array<{
  title: string;
  level: number;
  label: string;
}> {
  return parsePrdMatchableSections(prd)
    .filter((s) => !isMetaPrdSectionTitle(s.title))
    .map((s) => ({
      title: stripScopeTitle(s.title),
      level: s.level,
      label: `${"#".repeat(s.level)} ${stripScopeTitle(s.title)}`,
    }));
}

/**
 * 整页影响范围若误绑到详情/导入等子弹窗，改回真正的一级 screen。
 * 分享快照、插件回填和工作室预览共用。
 */
export function resolvePrimaryScreenSurfaceId(
  html: string,
  opts?: {
    surfaceId?: string | null;
    title?: string | null;
    surfaceKind?: PrototypeSurfaceKind | string | null;
  },
): string {
  const sid = String(opts?.surfaceId || "").trim();
  const kind = String(opts?.surfaceKind || "screen").trim() || "screen";
  if (kind === "modal" || kind === "drawer") return sid;
  const surfaces = parsePrototypeSurfaces(html);
  const title = String(opts?.title || "").trim();
  const pickScreen = (candidate?: PrototypeSurface) =>
    candidate && candidate.kind === "screen" && !candidate.parentScreenId
      ? candidate.id
      : "";

  if (sid) {
    const hit = surfaces.find((s) => s.id === sid);
    const direct = pickScreen(hit);
    if (direct) return direct;
    if (hit?.parentScreenId) {
      const host = surfaces.find((s) => s.id === hit.parentScreenId);
      const repaired = pickScreen(host);
      if (repaired) return repaired;
    }
  }
  if (title) {
    const byTitle = surfaces.find(
      (s) =>
        s.kind === "screen" &&
        !s.parentScreenId &&
        (String(s.title || "").trim().toLowerCase() === title.toLowerCase() ||
          normalizeTitle(s.title) === normalizeTitle(title)),
    );
    if (byTitle?.id) return byTitle.id;
  }
  return sid;
}

/** 批量纠正整页绑定里的弹窗子表面 id。 */
export function repairScreenScopeBindings<
  T extends {
    title?: string | null;
    surfaceId?: string | null;
    surfaceKind?: PrototypeSurfaceKind | string | null;
    parentScreenId?: string | null;
  },
>(html: string, bindings: T[]): { bindings: T[]; changed: boolean } {
  let changed = false;
  const next = bindings.map((binding) => {
    const kind = binding.surfaceKind || "screen";
    if (kind === "modal" || kind === "drawer") return binding;
    const repaired = resolvePrimaryScreenSurfaceId(html, {
      surfaceId: binding.surfaceId,
      title: binding.title,
      surfaceKind: kind,
    });
    if (!repaired || repaired === String(binding.surfaceId || "").trim()) {
      return binding;
    }
    changed = true;
    return {
      ...binding,
      surfaceKind: "screen" as const,
      surfaceId: repaired,
      parentScreenId: null,
    };
  });
  return { bindings: next, changed };
}

export { listPrototypeBindingCandidates } from "./prototypeBindingCandidates";

/**
 * 修复常见原型缺陷：弹窗/遮罩默认应隐藏，仅在加 .show 时出现。
 * 否则像「订单详情」这类 fixed 弹层会叠在所有屏上。
 */
/**
 * 按「允许的影响范围标题」剔除原型里串入的外来整页（如其它项目的「TMS-合同数据统计」）。
 * 保留：清单/手建标题对应屏、内嵌屏（data-pm-embedded）、以及仍被允许屏引用的宿主。
 */
export function stripForeignPrototypeScreens(
  html: string,
  allowedTitles: string[],
): string {
  const src = String(html || "");
  if (!src.trim()) return src;
  const allowed = new Set(
    (allowedTitles || [])
      .map((t) => normalizeTitle(t))
      .filter(Boolean),
  );
  if (!allowed.size) return src;

  const surfaces = collectPrototypeSurfaces(src).filter(
    (item) => item.surface.kind === "screen",
  );
  const removeRanges: Array<{ start: number; end: number }> = [];
  for (const { surface: s, node } of surfaces) {
    if (!s.id) continue;
    const key = normalizeTitle(s.title || s.id);
    if (key && allowed.has(key)) continue;
    if (
      allowedTitles.some((t) => titlesCompatibleForScope(t, s.title || s.id))
    ) {
      continue;
    }
    // 仅在 parse5 能给出完整 section 源码边界时允许删除；不完整 HTML 保持原样。
    const location = node.sourceCodeLocation;
    if (!location?.startTag || !location.endTag) continue;
    let end = location.endOffset;
    while (end < src.length && /\s/.test(src[end])) end += 1;
    removeRanges.push({ start: location.startOffset, end });
  }
  if (!removeRanges.length) return src;

  let next = src;
  for (const range of removeRanges.sort((a, b) => b.start - a.start)) {
    next = next.slice(0, range.start) + next.slice(range.end);
  }
  return next;
}

/** 查询区把「下单开始日期」写在输入框旁边时，收成提示文字，避免挤成两行。查询和重置保持同一组。 */
function stabilizeQueryStyle(html: string): string {
  let next = String(html || "").replace(
    /<(div|label)\b([^>]*)>(\s*)<span\b([^>]*)>([^<]{1,32})<\/span>(\s*)<input\b([^>]*\btype=["']date["'][^>]*)>/gi,
    (full, tag: string, boxAttrs: string, gap: string, spanAttrs: string, text: string, mid: string, inputAttrs: string) => {
      const label = String(text || "").trim();
      if (!/日期|时间/.test(label) || /data-pm-query-label=["']hidden["']/i.test(spanAttrs)) return full;
      const safe = label.replace(/"/g, "");
      let input = inputAttrs;
      if (!/\bplaceholder\s*=/i.test(input)) input += ` placeholder="${safe}"`;
      if (!/\baria-label\s*=/i.test(input)) input += ` aria-label="${safe}"`;
      const span = spanAttrs.replace(/\sstyle=(["'])[\s\S]*?\1/i, "");
      return `<${tag}${boxAttrs}>${gap}<span${span} data-pm-query-label="hidden" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">${label}</span>${mid}<input${input}>`;
    },
  );
  next = next.replace(
    /(<button\b[^>]*>\s*查询\s*<\/button>)(\s*)(<button\b[^>]*>\s*重置\s*<\/button>)/g,
    (full, query: string, _space: string, reset: string, offset: number, src: string) => {
      if (/data-pm-query-actions/.test(src.slice(Math.max(0, offset - 120), offset))) return full;
      return `<span data-pm-query-actions="1" style="display:inline-flex;flex-wrap:nowrap;gap:18px;align-items:center">${query}${reset}</span>`;
    },
  );
  return next;
}

export function sanitizePrototypeOverlays(html: string): string {
  if (!html?.trim()) return html;
  // 去掉旧版 sanitize，统一打 v8（遮罩内白卡片不再被整页 .modal 规则撑满）
  let next = html.replace(
    /<style\b[^>]*\bdata-pm-sanitize-overlays-v\d+\b[^>]*>[\s\S]*?<\/style>\s*/gi,
    "",
  );
  // 已上传的分享快照仍可能带旧 WeUI 全局隐藏规则。只清理这两组
  // 已知规则，保留业务弹窗自身的显隐逻辑和其他样式。
  next = next.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_tag, attrs, css) => {
    // 旧手建公共样式把非手建 screen 强制设为 block，破坏原作者的 flex/grid。
    // 只移除这个已知兼容规则的 display，保留业务选择器与其它声明。
    const layoutSafeCss = css.replace(
      /(\.screen\.active:not\(\[data-pm-builder=["']1["']\]\)\s*\{)([^}]*)(\})/g,
      (_rule: string, open: string, body: string, close: string) =>
        open + body.replace(/(?:^|;)\s*display\s*:\s*block\s*!important\s*;?/gi, ";") + close,
    );
    const cleaned = layoutSafeCss.replace(
      /\.(screen|modal)\[data-pm-platform=["']mobile["']\]\s+\.modal-header\s*,\s*\.\1\[data-pm-platform=["']mobile["']\]\s+\.modal-body\s*,\s*\.\1\[data-pm-platform=["']mobile["']\]\s+\.modal-footer\s*\{\s*display\s*:\s*none\s*(?:!important)?\s*;?\s*\}/gi,
      "",
    );
    return `<style${attrs}>${cleaned}</style>`;
  });
  next = stabilizeQueryStyle(next);
  if (next.includes("data-pm-sanitize-overlays-v8")) return next;

  const css = `<style data-pm-sanitize-overlays-v8>
${PROTOTYPE_RESPONSIVE_CSS}
/* PM Design：整页默认只显示 .active，避免统计页等叠在业务页上 */
html body .screen:not(.active) {
  display: none !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
html body .screen.active:not([data-pm-builder="1"]) {
  visibility: visible !important;
  pointer-events: auto !important;
}
html body .screen.active[data-pm-builder="1"] {
  visibility: visible !important;
  pointer-events: auto !important;
}
/*
 * 兼容旧原型：首屏常是 body > .app，真正的 .screen 在壳内；后续 AI 页面
 * 却是 body 的直接子节点。只隐藏内层 screen 会留下 800px 的旧菜单壳，把
 * 当前页整体推到视口下方。宿主壳没有 active screen 时必须一起退出布局。
 */
html body > :not(.screen):has(.screen):not(:has(.screen.active)),
/* Deleting the last screen leaves its legacy .app shell with no .screen.
   Hide that shell only while a separate body-level screen is active. */
html body:has(> .screen.active) > .app:not(.screen):not(:has(.screen.active)) {
  display: none !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
/* 弹层默认隐藏，避免每屏都露出弹窗 */
.modal:not(.show):not(.active):not(.open):not(.visible):not(.is-open):not(.is-visible) {
  display: none !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
.modal.show, .modal.active, .modal.open, .modal.visible, .modal.is-open, .modal.is-visible {
  display: var(--pm-surface-display, block) !important;
  visibility: visible !important;
  pointer-events: auto !important;
}
/*
 * 遮罩里的白卡片也常带 class="modal"。其它页的全局 .modal{inset:0} 和上面的
 * 显隐规则会把它撑成整页；这里强制回到「卡片」角色，遮罩负责铺满与居中。
 */
.modal-mask > .modal,
[class*="-mask"] > .modal,
.modal-overlay > .modal,
[class*="-overlay"] > .modal,
.om-overlay > .modal,
.om-overlay > .om-modal {
  position: relative !important;
  inset: auto !important;
  left: auto !important;
  top: auto !important;
  right: auto !important;
  bottom: auto !important;
  transform: none !important;
  display: flex !important;
  visibility: visible !important;
  pointer-events: auto !important;
  max-width: min(92vw, 960px);
  max-height: 88vh;
}
/* 标准三段式弹窗按标题、表单、按钮纵向排列；不覆盖自定义弹窗布局。 */
.modal:is(.show, .active, .open, .visible, .is-open, .is-visible):has(> .modal-header):has(> .modal-body):has(> .modal-footer) {
  flex-direction: column !important;
}
.modal-overlay:not(.show):not(.active):not(.open):not(.visible):not(.is-open):not(.is-visible),
.drawer-overlay:not(.show):not(.active):not(.open):not(.visible):not(.is-open):not(.is-visible),
.drawer:not(.show):not(.active):not(.open):not(.visible):not(.is-open):not(.is-visible) {
  display: none !important;
}
.modal-overlay.show, .modal-overlay.active, .modal-overlay.open, .modal-overlay.visible, .modal-overlay.is-open, .modal-overlay.is-visible,
.drawer-overlay.show, .drawer-overlay.active, .drawer-overlay.open, .drawer-overlay.visible, .drawer-overlay.is-open, .drawer-overlay.is-visible,
.drawer.show, .drawer.active, .drawer.open, .drawer.visible, .drawer.is-open, .drawer.is-visible {
  display: var(--pm-surface-display, flex) !important;
  visibility: visible !important;
}
/*
 * 整页原型经常为列表表格设置很大的全局 min-width（例如 1560px）。
 * 弹窗/抽屉是独立表面，不能继承该规则，否则右侧字段虽然已回填 DOM，
 * 仍会被弹层内容区裁掉，造成「AI 说已修改但页面看不到」的假象。
 */
html body .modal table,
html body .drawer table,
html body [role="dialog"] table {
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  table-layout: fixed;
}
html body .modal th,
html body .modal td,
html body .drawer th,
html body .drawer td,
html body [role="dialog"] th,
html body [role="dialog"] td {
  min-width: 0 !important;
  overflow-wrap: anywhere;
}
/* 旧手建弹窗也必须独立定位，不能依赖原型是否自带弹窗基础样式。 */
.modal[data-pm-builder="1"] {
  position:fixed !important;
  top:50% !important;
  left:50% !important;
  right:auto !important;
  bottom:auto !important;
  transform:translate(-50%,-50%) !important;
  z-index:1001 !important;
}
.modal[data-pm-builder="1"]:is(.show, .active) {
  display:flex !important;
  flex-direction:column !important;
}
.modal-overlay:has(+ .modal[data-pm-builder="1"]) {
  position:fixed !important;
  inset:0 !important;
  background:rgba(0,0,0,.45);
  z-index:1000 !important;
}
/* 手建整页：左侧空菜单 + 右侧内容（盖住原原型壳） */
.screen[data-pm-builder="1"].active{
  display:flex !important;
  position:fixed !important;
  inset:0 !important;
  z-index:50 !important;
  overflow:hidden !important;
  padding:0 !important;
  margin:0 !important;
  max-width:none !important;
  width:100% !important;
  height:100% !important;
  box-sizing:border-box !important;
  background:#f0f2f5 !important;
}
.pm-page-shell{display:flex;width:100%;height:100%;min-height:100%}
.pm-page-sider{width:200px;flex-shrink:0;background:#001529}
.pm-page-main{flex:1;min-width:0;overflow:auto;padding:24px;background:#f0f2f5}
body.pm-builder-mode .sidebar,
body.pm-builder-mode .sider,
body.pm-builder-mode .side-menu,
body.pm-builder-mode .layout-sider,
body.pm-builder-mode .topbar,
body.pm-builder-mode .top-bar,
body.pm-builder-mode .app-header,
body.pm-builder-mode .layout-header,
body.pm-builder-mode .page-header,
body.pm-builder-mode .tabs{
  display:none !important;
}
/* 样式要求左侧整列侧栏。模型常把 flex 写在不存在的 .app 上，本页就缩成一块菜单。 */
html body .screen.active:not([data-pm-platform="mobile"]):not([data-pm-embedded="1"]):has(> aside),
html body .screen.active:not([data-pm-platform="mobile"]):not([data-pm-embedded="1"]):has(> nav){
  display:flex !important;
  flex-direction:row !important;
  align-items:stretch !important;
  width:100% !important;
  height:100vh !important;
  min-height:100vh !important;
  overflow:hidden !important;
}
html body .screen.active:not([data-pm-platform="mobile"]) > :is(aside,nav){
  flex:0 0 auto !important;
  align-self:stretch !important;
  min-height:100% !important;
  overflow:auto !important;
}
html body .screen.active:not([data-pm-platform="mobile"]) > :is(aside,nav) + *{
  flex:1 1 auto !important;
  min-width:0 !important;
  display:flex !important;
  flex-direction:column !important;
  min-height:0 !important;
}
html body .screen.active:not([data-pm-platform="mobile"]) > :is(aside,nav) + * > header{
  flex:0 0 auto !important;
  width:100% !important;
}
</style>`;

  if (/<\/head>/i.test(next)) {
    return next.replace(/<\/head>/i, `${css}</head>`);
  }
  if (/<body[^>]*>/i.test(next)) {
    return next.replace(/<body([^>]*)>/i, `<body$1>${css}`);
  }
  return css + next;
}

/** 激活原型中与影响范围对应的表面（屏 / 弹窗 / 抽屉） */
/** 预览切屏 id 是否与某屏的 id / data-scope 对齐（含「页」后缀兼容） */
function screenIdMatchesSurface(
  screenId: string,
  id: string,
  scopeName: string,
): boolean {
  const sid = String(screenId || "").trim();
  if (!sid) return false;
  const elId = String(id || "").trim();
  const scope = String(scopeName || "").trim();
  if (elId === sid || scope === sid) return true;
  // 走 titlesCompatibleForScope：纯数字「1」「2」不会因 normalize 空串互比串台
  if (titlesCompatibleForScope(scope, sid)) return true;
  if (titlesCompatibleForScope(elId, sid)) return true;
  return false;
}

/** 若切屏后没有任何 .screen.active，激活第一屏，避免 iframe 全白 */
function ensureAtLeastOneActiveScreen(html: string): string {
  const src = String(html || "");
  if (!/\bclass=["'][^"']*\bscreen\b/i.test(src)) return src;
  const openRe =
    /<[a-z][\w:-]*\b[^>]*\bclass=["']([^"']*\bscreen\b[^"']*)["'][^>]*>/gi;
  const matches: Array<{ full: string; classes: string; index: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(src))) {
    matches.push({ full: m[0], classes: m[1] || "", index: m.index });
  }
  if (!matches.length) return src;
  if (matches.some((x) => /\bactive\b/i.test(x.classes))) return src;
  const keep = matches[0];
  const patched = keep.full.replace(
    /\bclass=["']([^"']*)["']/i,
    (_all, cls: string) => {
      const next = `${String(cls).replace(/\bactive\b/g, "").trim()} active`.trim();
      return `class="${next}"`;
    },
  );
  return src.slice(0, keep.index) + patched + src.slice(keep.index + keep.full.length);
}

export function activatePrototypeScope(
  html: string,
  scope?: Partial<
    Pick<
      ImpactScope,
      "screenId" | "overlayId" | "surfaceKind" | "parentScreenId" | "title"
    >
  > | null,
): string {
  if (!html?.trim()) return html;
  let next = sanitizePrototypeOverlays(html);

  const screenId =
    scope?.surfaceKind === "modal" || scope?.surfaceKind === "drawer"
      ? scope.parentScreenId || scope.screenId
      : scope?.screenId;
  const overlayId =
    scope?.surfaceKind === "modal" || scope?.surfaceKind === "drawer"
      ? scope.overlayId
      : undefined;
  const openOverlay = Boolean(overlayId);
  const targetMarker = String(screenId || "").replace(
    /[&"<>]/g,
    (ch) =>
      ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[
        ch
      ] || ch,
  );

  // 无任何定位信息时仅做弹层默认隐藏
  if (!screenId && !overlayId) return next;

  if (screenId) {
    next = next.replace(
      /(<[a-z][\w:-]*\b[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/gi,
      (full, a, classes, b) => {
        const idMatch = full.match(/\bid=["']([^"']+)["']/i);
        const id = idMatch?.[1] || "";
        const scopeMatch = full.match(/\bdata-scope=["']([^"']+)["']/i);
        const scopeName = scopeMatch?.[1] || "";
        const hit = screenIdMatchesSurface(screenId, id, scopeName);
        let cls = classes.replace(/\bactive\b/g, "").replace(/\s+/g, " ").trim();
        if (hit) cls = `${cls} active`.trim();
        let tag = `${a}${cls}${b}`;
        const forced = hit
          ? /data-pm-builder=["']1["']/i.test(full)
            ? "display:flex!important;visibility:visible!important;pointer-events:auto!important"
            : "visibility:visible!important;pointer-events:auto!important"
          : "display:none";
        if (/\bstyle=["'][^"']*["']/i.test(tag)) {
          tag = tag.replace(
            /\bstyle=(["'])([^"']*)\1/i,
            (_m, q: string, style: string) =>
              `style=${q}${String(style)
                .replace(/(?:display|visibility|pointer-events)\s*:[^;]+;?/gi, "")
                .trim()}${String(style).trim() ? ";" : ""}${forced}${q}`,
          );
        } else {
          tag = tag.replace(/>$/, ` style="${forced}">`);
        }
        return tag;
      },
    );

    next = next.replace(
      /(<button[^>]*\bclass=["'])([^"']*\btab\b[^"']*)(["'][^>]*>)/gi,
      (full, a, classes, b) => {
        const ds = full.match(/\bdata-screen=["']([^"']+)["']/i)?.[1] || "";
        const hit = screenIdMatchesSurface(screenId, ds, ds);
        let cls = classes.replace(/\bactive\b/g, "").replace(/\s+/g, " ").trim();
        if (hit) cls = `${cls} active`.trim();
        return `${a}${cls}${b}`;
      },
    );
  }

  const boot = `<meta name="pm-target-screen" content="${targetMarker}"><script>
(function(){
  var screenId = ${JSON.stringify(screenId || "")};
  var overlayId = ${JSON.stringify(overlayId || "")};
  var openOverlay = ${openOverlay ? "true" : "false"};

  function norm(s){ return String(s||'').replace(/\\s+/g,'').toLowerCase(); }
  function compatible(a,b){
    a=norm(a); b=norm(b);
    if(!a||!b) return false;
    if(a===b) return true;
    var suf=['页','页面','主页'];
    for(var i=0;i<suf.length;i++){
      if(a===b+suf[i]||b===a+suf[i]) return true;
    }
    return false;
  }

  // 先关掉所有弹层，避免串屏
  document.querySelectorAll('.modal.show, .modal-overlay.show, .drawer.show, .drawer-overlay.show').forEach(function(el){
    el.classList.remove('show');
  });

  if (screenId) {
    var screens = document.querySelectorAll('.screen');
    if (screens.length) {
      screens.forEach(function(s){ s.classList.remove('active'); });
      var hit = document.getElementById(screenId)
        || document.querySelector('[data-scope="'+screenId+'"]')
        || null;
      if (!hit) {
        document.querySelectorAll('.screen').forEach(function(s){
          var sc = s.getAttribute('data-scope') || '';
          var sid = s.id || '';
          if (compatible(sc, screenId) || compatible(sid, screenId)) hit = s;
        });
      }
      if (hit && hit.classList && hit.classList.contains('screen')) {
        hit.classList.add('active');
      } else if (hit) {
        var host = hit.closest ? hit.closest('.screen') : null;
        if (host) host.classList.add('active');
      }
      var activeScreen = document.querySelector('.screen.active');
      if (activeScreen && getComputedStyle(activeScreen).display === 'none') {
        activeScreen.style.setProperty('display', activeScreen.getAttribute('data-pm-builder') === '1' ? 'flex' : 'block', 'important');
      }
      // 目标不存在时保持空白；禁止回退第一屏，否则用户切换未生成的影响范围时
      // 会误以为每个范围都生成了同一份原型。

      // 手建整页：关掉侧栏/顶栏，内容铺满
      var active = document.querySelector('.screen.active');
      if (active && active.getAttribute('data-pm-builder') === '1') {
        document.body.classList.add('pm-builder-mode');
      } else {
        document.body.classList.remove('pm-builder-mode');
      }
    }
    document.querySelectorAll('.tab').forEach(function(t){
      t.classList.toggle('active', t.getAttribute('data-screen') === screenId);
    });
  } else {
    document.body.classList.remove('pm-builder-mode');
  }

  if (openOverlay && overlayId) {
    var node = document.getElementById(overlayId);
    if (node) {
      var panelId = overlayId;
      var maskId = overlayId;
      if (/overlay$/i.test(overlayId)) {
        maskId = overlayId;
        panelId = overlayId.replace(/overlay$/i, '');
      } else if (/modal$/i.test(overlayId)) {
        panelId = overlayId;
        maskId = overlayId + 'Overlay';
      } else if (/drawer$/i.test(overlayId)) {
        panelId = overlayId;
        maskId = overlayId + 'Overlay';
      }
      var panel = document.getElementById(panelId);
      var mask = document.getElementById(maskId);
      if (panel) { panel.classList.add('show'); panel.classList.add('active'); }
      if (mask && mask !== panel) { mask.classList.add('show'); mask.classList.add('active'); }
      // 若弹层写在某屏内部，确保宿主屏可见
      var parentScreen = (panel || node).closest ? (panel || node).closest('.screen') : null;
      if (parentScreen) {
        document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
        parentScreen.classList.add('active');
      }
    }
  }
})();
</script>`;

  // 静态加上 .show / .active，供 Figma 转图层（不依赖脚本执行时机）
  if (overlayId) {
    const { panelId, maskId } = resolveModalPairIds(overlayId);
    next = addShowClassToElement(next, panelId);
    if (maskId !== panelId) next = addShowClassToElement(next, maskId);
  }

  // 只有完全没有指定目标时才做历史稿兜底；指定目标不存在必须保持无激活屏。
  if (!screenId) next = ensureAtLeastOneActiveScreen(next);

  if (/<\/body>/i.test(next)) {
    next = next.replace(/<\/body>/i, `${boot}</body>`);
  } else {
    next = next + boot;
  }
  return next;
}

function escapeRegExp(s: string) {
  return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 弹窗 panel 与遮罩 mask 的常见 id 配对（与原型 openModal 约定一致） */
function resolveModalPairIds(overlayId: string): {
  panelId: string;
  maskId: string;
} {
  if (/overlay$/i.test(overlayId)) {
    return {
      maskId: overlayId,
      panelId: overlayId.replace(/overlay$/i, ""),
    };
  }
  if (/modal$/i.test(overlayId) || /drawer$/i.test(overlayId)) {
    return { panelId: overlayId, maskId: `${overlayId}Overlay` };
  }
  return { panelId: overlayId, maskId: `${overlayId}Overlay` };
}

function addShowClassToElement(html: string, elementId: string): string {
  if (!elementId) return html;
  let next = html;
  next = next.replace(
    new RegExp(
      `(<(?:div|aside|section)[^>]*\\bid=["']${escapeRegExp(elementId)}["'][^>]*\\bclass=["'])([^"']*)(["'])`,
      "i",
    ),
    (_full, a, classes, b) => {
      let cls = String(classes)
        .replace(/\bshow\b/g, "")
        .replace(/\bactive\b/g, "")
        .replace(/\s+/g, " ")
        .trim();
      cls = `${cls} show active`.trim();
      return `${a}${cls}${b}`;
    },
  );
  next = next.replace(
    new RegExp(
      `(<(?:div|aside|section)[^>]*\\bclass=["'])([^"']*)(["'][^>]*\\bid=["']${escapeRegExp(elementId)}["'])`,
      "i",
    ),
    (_full, a, classes, b) => {
      if (/\bshow\b/i.test(classes)) return `${a}${classes}${b}`;
      let cls = String(classes)
        .replace(/\bshow\b/g, "")
        .replace(/\bactive\b/g, "")
        .replace(/\s+/g, " ")
        .trim();
      cls = `${cls} show active`.trim();
      return `${a}${cls}${b}`;
    },
  );
  return next;
}

/** @deprecated 请用 activatePrototypeScope；保留给只传 screenId 的旧调用 */
export function activatePrototypeScreen(html: string, screenId?: string): string {
  if (!screenId) return sanitizePrototypeOverlays(html || "");
  return activatePrototypeScope(html, {
    screenId,
    surfaceKind: "screen",
  });
}

/** 按章节标题从完整 PRD 中取出对应片段（支持 ## 与「功能说明」下 ###） */
export function extractPrdSectionByTitle(prd: string, title: string): string {
  if (!prd || !title) return "";
  const sections = parsePrdMatchableSections(prd);
  const hit = findUniqueCompatible(sections, (s) => s.title, title);
  return hit?.markdown || "";
}

/**
 * 取出当前影响范围对应的原型 HTML 片段（屏 / 弹窗 / 抽屉的 outerHTML）。
 * 弹窗会尽量附带同 id 的遮罩层，便于单独粘贴预览。
 */
let scopeExtractionSource='';
const scopeExtractionCache=new Map<string,string>();
/** Exact source and scope identity keep PRD/status renders from reparsing the
 * complete prototype. Results are immutable strings; cache only one source. */
export function extractScopePrototypeHtml(
  fullHtml: string,
  scope?: Partial<
    Pick<
      ImpactScope,
      "title" | "screenId" | "overlayId" | "surfaceKind" | "parentScreenId" | "platform"
    >
  > | null,
): string {
  const source=String(fullHtml||'');
  if(source!==scopeExtractionSource){scopeExtractionSource=source;scopeExtractionCache.clear();}
  const key=JSON.stringify([scope?.title,scope?.screenId,scope?.overlayId,scope?.surfaceKind,scope?.parentScreenId,scope?.platform]);
  if(scopeExtractionCache.has(key))return scopeExtractionCache.get(key)!;
  const result=extractScopePrototypeHtmlUncached(source,scope);
  while(scopeExtractionCache.size>=64)scopeExtractionCache.delete(scopeExtractionCache.keys().next().value!);
  scopeExtractionCache.set(key,result);
  return result;
}

function extractScopePrototypeHtmlUncached(
  fullHtml: string,
  scope?: Partial<
    Pick<
      ImpactScope,
      "title" | "screenId" | "overlayId" | "surfaceKind" | "parentScreenId" | "platform"
    >
  > | null,
): string {
  const html = String(fullHtml || "").trim();
  if (!html || !scope) return "";

  const isOverlay =
    scope.surfaceKind === "modal" || scope.surfaceKind === "drawer";

  if (typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      let el: Element | null = null;

      if (isOverlay && scope.overlayId) {
        el = doc.getElementById(scope.overlayId);
      }
      if (!el && !isOverlay && scope.screenId) {
        el = doc.getElementById(scope.screenId);
      }
      // An explicit binding must never borrow a namesake or its host page.
      const explicitId = isOverlay ? scope.overlayId : scope.screenId;
      if (!el && explicitId) return "";
      if (!el && scope.title) {
        const nodes = Array.from(doc.querySelectorAll("[data-scope]")).filter(
          (n) => n.getAttribute("data-pm-embedded") !== "1",
        );
        el =
          findUniqueCompatible(
            nodes,
            (n) => n.getAttribute("data-scope") || "",
            scope.title,
          ) || null;
      }
      if (!el) return "";
      // The exact host-bound ID is authoritative; AI platform hints cannot hide it.

      const parts: string[] = [];
      const id = el.id || "";
      if (id) {
        const mask =
          doc.getElementById(`${id}Overlay`) ||
          doc.getElementById(`${id}-overlay`) ||
          doc.getElementById(`${id}_overlay`);
        if (mask && mask !== el) parts.push(mask.outerHTML);
      }
      parts.push(el.outerHTML);
      return parts.join("\n");
    } catch {
      /* fall through to regex */
    }
  }

  // 无 DOMParser 时：按 id 粗切 section
  const sid = isOverlay
    ? scope.overlayId
    : scope.screenId;
  if (!sid) return "";
  const openRe = new RegExp(
    `<(section|div|aside|main|article)\\b[^>]*\\bid=["']${sid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i",
  );
  const m = openRe.exec(html);
  if (!m || m.index == null) return "";
  // The same host-identity rule applies without DOMParser.

  const tag = m[1].toLowerCase();
  const start = m.index;
  const lower = html.toLowerCase();
  const openTok = `<${tag}`;
  const closeTok = `</${tag}>`;
  let depth = 1;
  let i = start + m[0].length;
  while (i < html.length && depth > 0) {
    const nextOpen = lower.indexOf(openTok, i);
    const nextClose = lower.indexOf(closeTok, i);
    if (nextClose < 0) return "";
    if (nextOpen >= 0 && nextOpen < nextClose) {
      const after = lower[nextOpen + openTok.length];
      if (after === " " || after === ">" || after === "\n" || after === "\t") {
        depth += 1;
      }
      i = nextOpen + openTok.length;
      continue;
    }
    depth -= 1;
    i = nextClose + closeTok.length;
    if (depth === 0) return html.slice(start, i);
  }
  return "";
}
