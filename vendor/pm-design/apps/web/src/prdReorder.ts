/**
 * 按影响范围顺序重排 PRD 中同名 ## / ### 章节（用于左侧目录拖拽/上移下移后同步全文顺序）。
 */

import { isFenceClose, matchFenceOpen } from "./mdFences";

type PrdSectionHit = {
  title: string;
  level: number;
  start: number;
  end: number;
  markdown: string;
};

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

function headingLevel(line: string): number {
  const m = line.match(/^(#{1,6})\s+/);
  return m ? m[1].length : 0;
}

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

function listPrdSections(md: string): PrdSectionHit[] {
  const lines = String(md || "").split(/\r?\n/);
  const inFence = buildInFenceFlags(lines);
  const hits: PrdSectionHit[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (inFence[i]) continue;
    const m = lines[i].match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!m) continue;
    const level = m[1].length;
    const title = m[2].trim();
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      if (inFence[j]) continue;
      const lvl = headingLevel(lines[j]);
      if (lvl > 0 && lvl <= level) {
        end = j;
        break;
      }
    }
    hits.push({
      title,
      level,
      start: i,
      end,
      markdown: lines.slice(i, end).join("\n").trimEnd(),
    });
  }
  return hits;
}

function findSectionByTitle(
  sections: PrdSectionHit[],
  wantTitle: string,
): PrdSectionHit | null {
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

function splitPipeRow(line: string): string[] {
  const text = String(line || "").trim();
  if (!text.includes("|")) return [];
  const body = text.replace(/^\|\s*/, "").replace(/\s*\|$/, "");
  return body.split("|").map((cell) => cell.trim());
}

/** 将「影响功能模块」表格中的模块行按目录顺序重排。 */
export function reorderPrdImpactModules(
  prd: string,
  orderedTitles: string[],
): string {
  const text = String(prd ?? "");
  const titles = (orderedTitles || [])
    .map((t) => stripTitle(String(t || "").trim()))
    .filter(Boolean);
  if (!text.trim() || titles.length < 2) return text;

  const lines = text.split(/\r?\n/);
  let sectionStart = -1;
  let sectionEnd = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const heading = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
    if (!heading || !/^影响范围/.test(stripTitle(heading[2]))) continue;
    sectionStart = i + 1;
    const level = heading[1].length;
    for (let j = sectionStart; j < lines.length; j++) {
      const next = lines[j].match(/^(#{1,6})\s+/);
      if (next && next[1].length <= level) {
        sectionEnd = j;
        break;
      }
    }
    break;
  }
  if (sectionStart < 0) return text;

  let header = -1;
  let moduleColumn = -1;
  for (let i = sectionStart; i + 1 < sectionEnd; i++) {
    const cells = splitPipeRow(lines[i]);
    if (!cells.length || !cells.some((cell) => /影响功能模块/.test(cell))) {
      continue;
    }
    if (!/^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) continue;
    header = i;
    moduleColumn = cells.findIndex((cell) => /影响功能模块/.test(cell));
    break;
  }
  if (header < 0 || moduleColumn < 0) return text;

  const rowIndexes: number[] = [];
  const rowByTitle = new Map<string, number[]>();
  for (let i = header + 2; i < sectionEnd; i++) {
    if (!/^\s*\|.*\|\s*$/.test(lines[i])) break;
    const cells = splitPipeRow(lines[i]);
    const key = stripTitle(cells[moduleColumn] || "");
    if (!key) continue;
    rowIndexes.push(i);
    const list = rowByTitle.get(key) || [];
    list.push(i);
    rowByTitle.set(key, list);
  }
  if (rowIndexes.length < 2) return text;

  const orderedRows: number[] = [];
  const used = new Set<number>();
  for (const title of titles) {
    const candidates = rowByTitle.get(title) || [];
    const hit = candidates.find((index) => !used.has(index));
    if (hit == null) continue;
    used.add(hit);
    orderedRows.push(hit);
  }
  if (orderedRows.length < 2) return text;
  const currentRows = rowIndexes.filter((index) => used.has(index));
  const alreadyOrdered = currentRows.every(
    (index, position) => index === orderedRows[position],
  );
  if (alreadyOrdered) return text;

  const replacements = new Map<number, string>();
  currentRows.forEach((index, position) => {
    replacements.set(index, lines[orderedRows[position]]);
  });
  const out = lines.map((line, index) => replacements.get(index) || line);
  return out.join("\n");
}

/**
 * 按 orderedTitles 重排 PRD 中已匹配的章节。
 * - 只动能匹配到的 ## / ###（优先同级）
 * - 文首/未匹配章节位置尽量保留
 * - 顺序已一致或可匹配不足 2 章时原样返回
 */
export function reorderPrdByScopeTitles(
  prd: string,
  orderedTitles: string[],
): string {
  const text = reorderPrdImpactModules(prd, orderedTitles);
  const titles = (orderedTitles || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean);
  if (!text.trim() || titles.length < 2) return text;

  const sections = listPrdSections(text);
  const used = new Set<number>();
  const orderedHits: PrdSectionHit[] = [];
  for (const title of titles) {
    const hit = findSectionByTitle(
      sections.filter((s) => !used.has(s.start)),
      title,
    );
    if (!hit) continue;
    used.add(hit.start);
    orderedHits.push(hit);
  }
  if (orderedHits.length < 2) return text;

  // 只重排同一标题层级，避免把 ### 页和 ## 总述搅在一起
  const level = orderedHits[0].level;
  const levelHits = orderedHits.filter((h) => h.level === level);
  if (levelHits.length < 2) return text;

  const byPos = [...levelHits].sort((a, b) => a.start - b.start);
  const alreadyOrdered = byPos.every((h, i) => h.start === levelHits[i].start);
  if (alreadyOrdered) return text;

  const matchedStarts = new Set(byPos.map((h) => h.start));
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  let emitted = false;
  while (i < lines.length) {
    if (matchedStarts.has(i)) {
      if (!emitted) {
        for (let k = 0; k < levelHits.length; k++) {
          if (k > 0) {
            if (out.length && out[out.length - 1] !== "") out.push("");
          }
          out.push(...levelHits[k].markdown.split(/\r?\n/));
        }
        if (out.length && out[out.length - 1] !== "") out.push("");
        emitted = true;
      }
      const hit = byPos.find((h) => h.start === i);
      i = hit ? hit.end : i + 1;
      continue;
    }
    out.push(lines[i]);
    i += 1;
  }

  const joined = out.join("\n").replace(/\n{3,}/g, "\n\n");
  const trimmed = joined.replace(/\s+$/g, "");
  const reorderedSections = text.endsWith("\n") ? `${trimmed}\n` : trimmed;
  return reorderPrdImpactModules(reorderedSections, orderedTitles);
}
