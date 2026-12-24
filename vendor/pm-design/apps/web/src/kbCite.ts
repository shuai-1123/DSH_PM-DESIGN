/**
 * PRD 内知识库引用：用 pm-kb-cite 围栏落盘，
 * 预览渲染为蓝色「知识库引用」标签，点击后整页居中弹窗查看原文。
 *
 * 注意：答案里常有 ``` 代码块，外层围栏必须比内容里最长的 ` 串更长，
 * 否则 Markdown 会提前结束，弹窗变成空白、后面章节也会乱。
 */

import {
  isFenceClose,
  matchFenceOpen,
} from "./mdFences";

export type PmKbCitePayload = {
  query: string;
  answer: string;
};

/** 外层围栏长度 = 正文中最长反引号串 + 1（至少 3） */
function fenceTicksFor(body: string): string {
  let longest = 2;
  const matches = String(body || "").match(/`+/g);
  if (matches) {
    for (const m of matches) longest = Math.max(longest, m.length);
  }
  return "`".repeat(longest + 1);
}

/** 生成可写入 PRD 的 Markdown 围栏 */
export function toPmKbCiteFence(payload: PmKbCitePayload): string {
  const query = String(payload.query || "").trim();
  const answer = String(payload.answer || "").trim();
  const head = query ? `query: ${query}\n\n` : "";
  const body = `${head}${answer}`.replace(/\s+$/, "");
  const ticks = fenceTicksFor(body);
  return `${ticks}pm-kb-cite\n${body}\n${ticks}`;
}

/** 解析围栏正文（首行可为 query: …；或 hoist 后的 ref:id） */
export function parsePmKbCiteBody(raw: string): PmKbCitePayload {
  const text = String(raw || "")
    .replace(/\n$/, "")
    .trim();
  if (!text) return { query: "", answer: "" };

  // hoist 后的短引用，需由 MarkdownView 用 cites map 还原
  const refOnly = text.match(/^ref:\s*(\S+)\s*$/i);
  if (refOnly) {
    return { query: "", answer: "" };
  }

  const m = text.match(/^query:\s*(.+?)\s*\n+([\s\S]*)$/i);
  if (m) {
    return { query: m[1].trim(), answer: m[2].trim() };
  }
  // 只有 query、没有正文
  const onlyQuery = text.match(/^query:\s*(.+?)\s*$/i);
  if (onlyQuery) {
    return { query: onlyQuery[1].trim(), answer: "" };
  }
  return { query: "", answer: text };
}

function fileNameFromPath(path: string): string {
  const base = String(path || "")
    .replace(/\\/g, "/")
    .split("/")
    .pop() || "";
  return base.replace(/\.(md|markdown|txt|html?)$/i, "").trim();
}

function isBriefLikeCiteQuery(query: string): boolean {
  const t = String(query || "").replace(/\s+/g, " ").trim();
  if (!t) return true;
  if (/^可能影响点[·.\s]/.test(t)) return true;
  if (/请根据|生成完整PRD|当前需求清单|生成模式/.test(t)) return true;
  return t.length > 48 && /需求|PRD|原型/.test(t);
}

/**
 * 蓝标标题：优先原文文档名。旧引用若把 Brief 写进 query，则从引用正文还原。
 */
export function citeSourceDocumentTitle(query: string, answer: string): string {
  const text = String(answer || "");
  const table = text.match(
    /\|[^\n]*文件名[^\n]*\|\s*\n\|[^\n]*---[^\n]*\|\s*\n\|\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|/,
  );
  if (table) {
    const name = table[1].replace(/[`*]/g, "").trim();
    if (name && name !== "—" && name !== "知识库" && name !== "知识库片段") {
      return name;
    }
    const fromPath = fileNameFromPath(table[2]);
    if (fromPath) return fromPath;
  }
  const sourceLine = text.match(/^来源[：:]\s*(.+)$/m)?.[1]?.trim() || "";
  if (sourceLine && !/^(sources|llwiki)\//i.test(sourceLine)) {
    return sourceLine.replace(/\.(md|markdown)$/i, "").trim();
  }
  const quoted = text.match(/知识库[「"]([^」"]+)[」"]/);
  if (quoted?.[1] && !isBriefLikeCiteQuery(quoted[1])) {
    return quoted[1].replace(/\s+\/\s+.*$/, "").trim();
  }
  const q = String(query || "")
    .replace(/^可能影响点[·.\s]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (q && !isBriefLikeCiteQuery(String(query || ""))) return q;
  const fromPath = fileNameFromPath(text.match(/^路径[：:]\s*(.+)$/m)?.[1] || "");
  return fromPath;
}

/** 从 hoist 短正文里取出 ref id */
export function parsePmKbCiteRefId(raw: string): string | null {
  const m = String(raw || "")
    .trim()
    .match(/^ref:\s*(\S+)\s*$/i);
  return m ? m[1] : null;
}

function headingLevel(line: string): number {
  const m = line.match(/^(#{1,6})\s+/);
  return m ? m[1].length : 0;
}

function removeKnowledgeCitationSection(md: string): string {
  const lines = String(md || "").split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{1,6}\s*知识库引用\s*$/i.test(line.trim()));
  if (start < 0) return md;
  const level = headingLevel(lines[start]!.trim());
  let end = start + 1;
  while (end < lines.length) {
    const nextLevel = headingLevel(lines[end]!.trim());
    if (nextLevel > 0 && nextLevel <= level) break;
    end += 1;
  }
  lines.splice(start, end - start);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd();
}

/** 统计文中知识库引用围栏数量 */
export function countPmKbCiteFences(md: string): number {
  let n = 0;
  const lines = String(md || "").split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const open = matchFenceOpen(lines[i]);
    const lang = open?.info.split(/\s+/)[0]?.toLowerCase() || "";
    if (!open || lang !== "pm-kb-cite") {
      i += 1;
      continue;
    }
    n += 1;
    i += 1;
    while (i < lines.length && !isFenceClose(lines[i], open)) i += 1;
    if (i < lines.length) i += 1;
  }
  return n;
}

/** 一键清除文中全部知识库引用围栏 */
export function removeAllPmKbCiteFences(md: string): string {
  const lines = String(md || "").split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const open = matchFenceOpen(lines[i]);
    const lang = open?.info.split(/\s+/)[0]?.toLowerCase() || "";
    if (!open || lang !== "pm-kb-cite") {
      out.push(lines[i]);
      i += 1;
      continue;
    }
    i += 1;
    while (i < lines.length && !isFenceClose(lines[i], open)) i += 1;
    if (i < lines.length) i += 1;
    // 去掉引用两侧多余空行
    while (out.length && !String(out[out.length - 1] || "").trim()) out.pop();
    while (i < lines.length && !String(lines[i] || "").trim()) i += 1;
    if (out.length) out.push("");
  }
  return out
    .join("\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .replace(/^\n+/, "")
    .replace(/\n+$/, "\n");
}

/** 按完整围栏正文精确删除一条知识库引用。 */
export function removePmKbCiteFenceMatching(
  md: string,
  targetBody: string,
): string {
  const lines = String(md || "").split(/\r?\n/);
  const target = String(targetBody || "").trim();
  if (!target) return String(md || "");
  const out: string[] = [];
  let i = 0;
  let removed = false;

  while (i < lines.length) {
    const open = matchFenceOpen(lines[i]);
    const lang = open?.info.split(/\s+/)[0]?.toLowerCase() || "";
    if (!open || lang !== "pm-kb-cite") {
      out.push(lines[i]);
      i += 1;
      continue;
    }

    const start = i;
    i += 1;
    const body: string[] = [];
    while (i < lines.length && !isFenceClose(lines[i], open)) {
      body.push(lines[i]);
      i += 1;
    }
    if (i < lines.length) i += 1;

    if (!removed && body.join("\n").trim() === target) {
      removed = true;
      while (out.length && !out[out.length - 1]!.trim()) out.pop();
      while (i < lines.length && !lines[i]!.trim()) i += 1;
      if (out.length && i < lines.length) out.push("");
      continue;
    }
    out.push(...lines.slice(start, i));
  }

  if (!removed) return String(md || "");
  let next = out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd();
  if (countPmKbCiteFences(next) === 0) {
    next = removeKnowledgeCitationSection(next);
  }
  return next ? `${next}\n` : "";
}

function stripTitle(s: string): string {
  return String(s || "")
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

type SectionHit = {
  title: string;
  level: number;
  start: number;
  end: number;
};

function listSections(md: string): SectionHit[] {
  const lines = String(md || "").split(/\r?\n/);
  const inFenceFlags = new Array<boolean>(lines.length).fill(false);
  {
    let open = null as ReturnType<typeof matchFenceOpen>;
    for (let i = 0; i < lines.length; i++) {
      if (open) {
        inFenceFlags[i] = true;
        if (isFenceClose(lines[i], open)) open = null;
        continue;
      }
      open = matchFenceOpen(lines[i]);
      if (open) inFenceFlags[i] = true;
    }
  }

  const hits: SectionHit[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (inFenceFlags[i]) continue;
    const m = lines[i].match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!m) continue;
    const level = m[1].length;
    const title = m[2].trim();
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      if (inFenceFlags[j]) continue;
      const lvl = headingLevel(lines[j]);
      if (lvl > 0 && lvl <= level) {
        end = j;
        break;
      }
    }
    hits.push({ title, level, start: i, end });
  }
  return hits;
}

function findSection(
  sections: SectionHit[],
  wantTitle: string,
): SectionHit | null {
  const want = stripTitle(wantTitle);
  if (!want) return null;
  const exact = sections.find((s) => stripTitle(s.title) === want);
  if (exact) return exact;
  return (
    sections.find(
      (s) =>
        stripTitle(s.title).includes(want) ||
        want.includes(stripTitle(s.title)),
    ) || null
  );
}

/**
 * 在光标偏移处插入知识库围栏；无有效偏移时落到文末。
 */
export function insertKbCiteAtOffset(
  prd: string,
  fence: string,
  offset?: number | null,
): string {
  const chunk = String(fence || "").trim();
  if (!chunk) return String(prd || "");
  const text = String(prd || "");
  const insert = `\n\n${chunk}\n\n`;
  if (offset == null || offset < 0 || offset > text.length) {
    if (!text.trim()) return `${chunk}\n`;
    return `${text.replace(/\s*$/, "")}${insert}`.replace(/\n{4,}/g, "\n\n\n");
  }
  return `${text.slice(0, offset)}${insert}${text.slice(offset)}`.replace(
    /\n{4,}/g,
    "\n\n\n",
  );
}

/**
 * 把知识库引用围栏插入 PRD：
 * - 有当前影响范围标题时，插到该章节末尾；
 * - 否则插到全文末尾。
 * @deprecated 优先用 insertKbCiteAtOffset（光标位置）
 */
export function appendKbCiteToPrd(
  prd: string,
  fence: string,
  scopeTitle?: string | null,
): string {
  const chunk = String(fence || "").trim();
  if (!chunk) return String(prd || "");
  const text = String(prd || "");
  const title = String(scopeTitle || "").trim();
  if (title) {
    const hit = findSection(listSections(text), title);
    if (hit) {
      const lines = text.split(/\r?\n/);
      const before = lines.slice(0, hit.end);
      const after = lines.slice(hit.end);
      while (before.length && !String(before[before.length - 1] || "").trim()) {
        before.pop();
      }
      return [...before, "", chunk, "", ...after]
        .join("\n")
        .replace(/\n{4,}/g, "\n\n\n")
        .replace(/^\n+/, "")
        .replace(/\n+$/, "\n");
    }
  }
  return insertKbCiteAtOffset(text, chunk, null);
}
