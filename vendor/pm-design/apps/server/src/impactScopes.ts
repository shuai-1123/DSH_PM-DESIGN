/** 从需求清单 / PRD 解析「影响范围」条目标题（与前端左侧目录同源） */

import {
  parsePrdImpactScopes,
  parsePrdPageScopes,
} from "../../web/src/impactScope.ts";

function stripScopeTitle(s: string): string {
  return s
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十百零]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
    .trim();
}

function headingLevel(line: string): number {
  const m = line.match(/^(#{1,6})\s+/);
  return m ? m[1].length : 0;
}

/** 支持 ## / **粗体** / 纯文本「三、影响范围」 */
function findImpactScopeBounds(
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

function scopeModuleKey(value: string): string {
  return stripScopeTitle(String(value || ""))
    .replace(/\s+/g, "")
    .replace(/(?:主页|页面|页)$/u, "")
    .toLowerCase();
}

/**
 * 用户显式删除影响范围时，同步从 PRD 的“影响功能模块”目录移除对应项。
 */
export function removePrdImpactScopeModules(
  prd: string,
  titles: string[],
): { content: string; removed: boolean } {
  const source = String(prd || "");
  const lines = source.split(/\r?\n/);
  const bounds = findImpactScopeBounds(lines);
  const targetKeys = new Set(
    titles.map(scopeModuleKey).filter(Boolean),
  );
  if (!bounds || !targetKeys.size) return { content: source, removed: false };

  const splitRow = (row: string) => {
    const cells = row.split("|").map((cell) => cell.trim());
    return cells[0] === "" && cells.at(-1) === ""
      ? cells.slice(1, -1)
      : cells.filter(Boolean);
  };
  const removedIndexes = new Set<number>();
  const body = lines.slice(bounds.start, bounds.end);
  const tableHeader = body.findIndex((line) => {
    if (!/^\s*\|/.test(line)) return false;
    return splitRow(line).some((cell) =>
      /影响功能模块|影响模块|功能模块/.test(cell),
    );
  });

  if (tableHeader >= 0) {
    const header = splitRow(body[tableHeader]!);
    const moduleIndex = header.findIndex((cell) =>
      /影响功能模块|影响模块|功能模块/.test(cell),
    );
    for (let index = tableHeader + 1; index < body.length; index++) {
      const raw = body[index] || "";
      if (!/^\s*\|/.test(raw)) continue;
      if (/^\s*\|?\s*:?-{2,}/.test(raw)) continue;
      const module = splitRow(raw)[moduleIndex] || "";
      if (targetKeys.has(scopeModuleKey(module))) {
        removedIndexes.add(bounds.start + index);
      }
    }
  } else {
    for (let index = bounds.start; index < bounds.end; index++) {
      const match = lines[index]?.match(
        /影响功能模块\s*[:：]\s*(.*?)\s*$/,
      );
      if (!match || !targetKeys.has(scopeModuleKey(match[1]))) continue;
      removedIndexes.add(index);
      // 清理该记录相邻的端口/影响点字段，但不触碰其它模块或详细章节。
      const previous = index - 1;
      if (previous >= bounds.start && /^\s*端口\s*[:：]/.test(lines[previous] || "")) {
        removedIndexes.add(previous);
      }
      for (let cursor = index + 1; cursor < bounds.end; cursor++) {
        const text = (lines[cursor] || "").trim();
        if (!text) continue;
        if (/影响功能模块\s*[:：]/.test(text)) break;
        if (/^影响点\s*[:：]/.test(text)) removedIndexes.add(cursor);
        break;
      }
    }
  }

  // Historical PRDs also use Markdown lists for the impact directory.
  // Match a complete item inside this section; never remove title mentions in
  // other pages, explanatory paragraphs or similarly named sibling scopes.
  for (let index = bounds.start; index < bounds.end; index++) {
    const item = lines[index]?.match(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/);
    if (item && targetKeys.has(scopeModuleKey(item[1]))) removedIndexes.add(index);
  }

  if (!removedIndexes.size) return { content: source, removed: false };
  const content = lines
    .filter((_, index) => !removedIndexes.has(index))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
  return { content, removed: content !== source };
}

/** Remove only the detailed PRD section belonging to the deleted scope. */
export function removePrdScopeSection(
  prd: string,
  scopeId: string,
  titles: string[],
): { content: string; removed: boolean } {
  const source = String(prd || "");
  const lines = source.split(/\r?\n/);
  const targetKeys = new Set(titles.map(scopeModuleKey).filter(Boolean));
  const scopeMarker = scopeId.trim();
  const directoryBounds = findImpactScopeBounds(lines);
  let start = -1;
  let level = 0;
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(#{2,6})\s+(.+?)\s*$/);
    if (!match) continue;
    if (directoryBounds && i >= directoryBounds.start && i < directoryBounds.end) continue;
    const nextHeading = lines.slice(i + 1).findIndex(line => headingLevel(line) > 0 && headingLevel(line) <= match[1].length);
    const end = nextHeading < 0 ? lines.length : i + 1 + nextHeading;
    const hasMarker = Boolean(scopeMarker && lines.slice(i + 1, end).some(line =>
      line.match(/<!--\s*scope_id:\s*([^\s>]+)\s*-->/)?.[1] === scopeMarker,
    ));
    if (!hasMarker && !targetKeys.has(scopeModuleKey(match[2]))) continue;
    start = i;
    level = match[1].length;
    break;
  }
  if (start < 0) return { content: source, removed: false };
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const nextLevel = headingLevel(lines[i]);
    if (nextLevel > 0 && nextLevel <= level) { end = i; break; }
  }
  const content = [...lines.slice(0, start), ...lines.slice(end)]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
  return { content, removed: content !== source };
}

/**
 * 从文档「影响范围」区块解析条目标题。
 * 支持：影响功能模块: xxx / Markdown 表 / 列表 / ### 子标题。
 */
export function parseImpactScopeTitles(
  doc: string,
  _options?: { preferImpactPoint?: boolean },
): string[] {
  const text = (doc || "").trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const bounds = findImpactScopeBounds(lines);
  if (!bounds) return [];

  const { start, end, sectionLevel } = bounds;
  const body = lines.slice(start, end);
  const titles: string[] = [];
  const seen = new Set<string>();

  const push = (raw: string) => {
    const clean = stripScopeTitle(
      raw
        .replace(/^\[(?: |x|X)\]\s*/, "")
        .replace(/^[*\-+]\s*/, "")
        .replace(/^\d+[.)]\s*/, "")
        .trim(),
    );
    if (
      !clean ||
      /^(不做|out\s*of\s*scope|备注|说明|端口|影响点)/i.test(clean)
    ) {
      return;
    }
    const trimmed = clean
      .replace(/^(?:WEB|Web|web|移动|APP|小程序)\s*端?\s*[\/|｜]\s*/i, "")
      .trim();
    if (!trimmed || trimmed.length > 60) return;
    const key = trimmed.replace(/\s+/g, "").toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    titles.push(trimmed);
  };

  // PRD 与前端目录共用同一个模块解析器；传入 options 表示 PRD 严格模式，
  // 即使模块为空也不再降级到小标题或列表。
  const moduleTitles = parsePrdImpactScopes(doc).map((item) => item.title);
  if (moduleTitles.length || _options) return moduleTitles;

  // 3) ### 子标题
  let hasSub = false;
  for (const line of body) {
    const hm = line.match(/^(#{3,6})\s+(.+?)\s*$/);
    if (hm && hm[1].length > sectionLevel) {
      hasSub = true;
      push(hm[2]);
    }
  }
  if (hasSub) return titles;

  // 4) 列表
  for (const line of body) {
    const lm = line.match(
      /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/,
    );
    if (lm) {
      if (/^引用/.test(lm[1].trim())) continue;
      push(lm[1]);
    }
  }
  return titles;
}

export type PrdImpactScopeValidation = {
  ok: boolean;
  modules: string[];
  errors: string[];
};

export type ScopedPrdImpactScopeValidation = PrdImpactScopeValidation & {
  /** 本次局部写入前就已存在、且本次没有新增或恶化的结构问题。 */
  inheritedErrors: string[];
};

/**
 * 旧 PRD 一次性迁移：仅在完全缺少“影响范围”章节时，根据已固化绑定补目录表。
 * 不解析原型、不猜第一屏，也不改任何现有页面章节正文。
 */
export function migrateLegacyPrdImpactScopeSection(
  prd: string,
  boundScopeTitles: string[],
): string {
  const source = String(prd || "").trim();
  if (!source) return source;
  const lines = source.split(/\r?\n/);
  if (findImpactScopeBounds(lines)) return source;
  const titles = [...new Set(
    boundScopeTitles.map((title) => stripScopeTitle(String(title || ""))).filter(Boolean),
  )];
  if (!titles.length) return source;
  const rows = titles
    .map((title) => `| Web | ${title} | ${title}功能 |`)
    .join("\n");
  const section = [
    "## 三、影响范围",
    "",
    "| 端口 | 影响功能模块 | 影响点 |",
    "| --- | --- | --- |",
    rows,
  ].join("\n");
  const firstHeadingEnd = lines.findIndex((line, index) => index > 0 && /^#{1,2}\s+/.test(line));
  if (firstHeadingEnd > 0) {
    return [
      ...lines.slice(0, firstHeadingEnd),
      "",
      section,
      "",
      ...lines.slice(firstHeadingEnd),
    ].join("\n").replace(/\n{3,}/g, "\n\n");
  }
  return `${source}\n\n${section}`;
}

/**
 * 严格校验 PRD 影响范围：目录来自模块，但每行仍必须有非空、唯一的影响点，
 * 且每个模块必须存在同名页面章节。失败时禁止静默降级到影响点/第一屏。
 */
export function validatePrdImpactScopeStructure(
  prd: string,
): PrdImpactScopeValidation {
  const lines = String(prd || "").split(/\r?\n/);
  const bounds = findImpactScopeBounds(lines);
  if (!bounds) {
    // 允许“页面型 PRD”不写影响范围章节：首次绑定时由页面标题建立
    // scope_id。只要确实能解析出页面章节，就不要求虚构影响点表。
    const pageTitles = parsePrdPageScopes(prd)
      .map((page) => page.title)
      .filter(Boolean);
    if (pageTitles.length) {
      return { ok: true, modules: [...new Set(pageTitles)], errors: [] };
    }
    return { ok: false, modules: [], errors: ["缺少 PRD「影响范围」章节"] };
  }
  const body = lines.slice(bounds.start, bounds.end);
  const rows: Array<{ module: string; point: string; row: number }> = [];
  const splitRow = (row: string) => {
    const cells = row.split("|").map((cell) => cell.trim());
    return cells[0] === "" && cells.at(-1) === ""
      ? cells.slice(1, -1)
      : cells.filter(Boolean);
  };

  const tableHeader = body.findIndex((line) => {
    if (!/^\s*\|/.test(line)) return false;
    return splitRow(line).some((cell) => /影响功能模块|影响模块|功能模块/.test(cell));
  });
  if (tableHeader >= 0) {
    const header = splitRow(body[tableHeader]);
    const moduleIdx = header.findIndex((cell) => /影响功能模块|影响模块|功能模块/.test(cell));
    const pointIdx = header.findIndex((cell) => /^影响点$/.test(cell));
    for (let index = tableHeader + 1; index < body.length; index++) {
      const raw = body[index].trim();
      if (!/^\|/.test(raw)) {
        if (rows.length) break;
        continue;
      }
      if (/^\|?\s*:?-{2,}/.test(raw)) continue;
      const cells = splitRow(raw);
      const module = stripScopeTitle(cells[moduleIdx] || "");
      const point = pointIdx >= 0 ? stripScopeTitle(cells[pointIdx] || "") : "";
      if (module || point) rows.push({ module, point, row: bounds.start + index + 1 });
    }
  } else {
    let current: { module: string; point: string; row: number } | null = null;
    for (let index = 0; index < body.length; index++) {
      const raw = body[index].trim();
      const moduleMatch = raw.match(/影响功能模块\s*[:：]\s*(.*?)\s*$/);
      if (moduleMatch) {
        if (current) rows.push(current);
        current = {
          module: stripScopeTitle(moduleMatch[1]),
          point: "",
          row: bounds.start + index + 1,
        };
        continue;
      }
      const pointMatch = raw.match(/影响点\s*[:：]\s*(.*?)\s*$/);
      if (pointMatch && current) current.point = stripScopeTitle(pointMatch[1]);
    }
    if (current) rows.push(current);
  }

  const errors: string[] = [];
  if (!rows.length) errors.push("影响范围内未找到「影响功能模块」");
  const pointSeen = new Set<string>();
  for (const row of rows) {
    if (!row.module) errors.push(`第 ${row.row} 行影响功能模块为空`);
    if (!row.point) {
      errors.push(`「${row.module || `第 ${row.row} 行`}」的影响点为空`);
      continue;
    }
    const pointKey = row.point.replace(/\s+/g, "").toLowerCase();
    if (pointSeen.has(pointKey)) errors.push(`影响点「${row.point}」重复`);
    pointSeen.add(pointKey);
  }

  const modules = [...new Set(rows.map((row) => row.module).filter(Boolean))];
  const chapterTitles = lines
    .map((line) => {
      const md = line.match(/^#{2}\s+(.+?)\s*$/);
      if (md) return stripScopeTitle(md[1]);
      const plain = line.trim().match(/^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*(\S.+)$/);
      return plain ? stripScopeTitle(plain[1]) : "";
    })
    .filter(Boolean);
  const compatible = (a: string, b: string) => {
    const norm = (value: string) =>
      value.replace(/\s+/g, "").replace(/(?:主页|页面|页)$/u, "").toLowerCase();
    return Boolean(norm(a)) && norm(a) === norm(b);
  };
  for (const module of modules) {
    if (!chapterTitles.some((title) => compatible(title, module))) {
      errors.push(`影响功能模块「${module}」找不到同名 PRD 章节`);
    }
  }
  return { ok: errors.length === 0, modules, errors };
}

/**
 * 当页原型生成 PRD 时，只改当前影响范围章节。旧 PRD 的其它范围可能已有
 * 结构欠账；只要本轮没有产生新的结构错误，就不能让这些历史问题阻断当前页。
 * “全部原型”生成不使用此宽容入口，仍由 validatePrdImpactScopeStructure 全量验收。
 */
export function validateScopedPrdImpactScopeUpdate(
  existingPrd: string,
  nextPrd: string,
): ScopedPrdImpactScopeValidation {
  const next = validatePrdImpactScopeStructure(nextPrd);
  if (next.ok) return { ...next, inheritedErrors: [] };

  const existing = validatePrdImpactScopeStructure(existingPrd);
  if (existing.ok) return { ...next, inheritedErrors: [] };

  const existingErrors = new Set(existing.errors);
  const introducedErrors = next.errors.filter(
    (error) => !existingErrors.has(error),
  );
  if (introducedErrors.length) {
    return {
      ok: false,
      modules: next.modules,
      errors: introducedErrors,
      inheritedErrors: next.errors.filter((error) => existingErrors.has(error)),
    };
  }

  return {
    ok: true,
    modules: next.modules,
    errors: [],
    inheritedErrors: next.errors,
  };
}

/** 生成写入 PRD Skill / 提示词的「必须按此拆章」说明 */
export function formatPrdScopeInstruction(scopes: string[]): string {
  if (!scopes.length) {
    return [
      "需求清单中尚未解析到「影响范围」条目。",
      "请先根据 Brief 推断 2～5 个页面/模块名，用 ## 精确作为二级标题拆章；",
      "并在文首用列表写出这些名称，便于后续原型 data-scope 对齐。",
    ].join("");
  }
  const list = scopes.map((s, i) => `${i + 1}. ${s}`).join("\n");
  return [
    "必须严格按下列「影响功能模块」生成目录与页面章节，且标题文字与下列名称完全一致（不要加「1、」编号前缀）：",
    list,
    "",
    "必须包含 `## 三、影响范围`，并使用表头 `| 端口 | 影响功能模块 | 影响点 |`；每个模块一行，影响点必填且不得重名。",
    "影响功能模块是目录唯一来源；禁止用影响点、其它章节或第一屏代替模块。",
    "",
    "拆章方式二选一：",
    "A. 推荐：每个影响范围单独一个二级标题 `## 条目原文`",
    "B. 亦可：在 `## 功能说明`（或同类章节）下，用三级标题 `### 条目原文`（文字仍须完全一致）",
    "",
    "禁止把它们合并进笼统的「功能需求」一大段而不出现同名标题；每一项都要有独立可验收描述。",
    "背景 / 方案评估等总述可以另写，但页面级章节标题必须能与影响范围逐字对齐。",
  ].join("\n");
}
