/**
 * 按影响范围目录顺序，重排需求分析「影响范围」下的列表项 / 子标题。
 * 与左侧拖拽顺序对齐，避免仅存 navOrder、清单正文仍是旧序。
 */

function stripTitle(s: string): string {
  return String(s || "")
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
    .replace(/^\[(?: |x|X)\]\s*/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function headingLevel(line: string): number {
  const m = line.match(/^(#{1,6})\s+/);
  return m ? m[1].length : 0;
}

function findImpactScopeBounds(
  lines: string[],
): { start: number; end: number; sectionLevel: number } | null {
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
    if (!m) continue;
    const title = stripTitle(m[2]);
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
  return null;
}

type BodyBlock = {
  title: string;
  lines: string[];
};

/** 把影响范围正文拆成「标题 → 块」；支持 ### 子标题或 - / 1. 列表 */
function parseScopeBodyBlocks(
  body: string[],
  sectionLevel: number,
): { blocks: BodyBlock[]; preface: string[] } {
  const preface: string[] = [];
  const blocks: BodyBlock[] = [];

  let subTitle = "";
  let subLines: string[] = [];
  const flushSub = () => {
    if (!subTitle) return;
    blocks.push({ title: subTitle, lines: subLines });
    subTitle = "";
    subLines = [];
  };

  let sawSub = false;
  for (const line of body) {
    const hm = line.match(/^(#{3,6})\s+(.+?)\s*$/);
    if (hm && hm[1].length > sectionLevel) {
      sawSub = true;
      flushSub();
      subTitle = hm[2].trim();
      subLines = [line];
      continue;
    }
    if (sawSub) {
      if (subTitle) subLines.push(line);
      else preface.push(line);
    } else {
      preface.push(line);
    }
  }
  flushSub();

  if (blocks.length) {
    return { blocks, preface };
  }

  // 列表项模式
  const listBlocks: BodyBlock[] = [];
  const listPreface: string[] = [];
  for (const line of body) {
    const lm = line.match(
      /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/,
    );
    if (lm) {
      listBlocks.push({ title: lm[1].trim(), lines: [line] });
    } else if (!listBlocks.length) {
      listPreface.push(line);
    } else {
      // 挂到上一项（说明续行）
      listBlocks[listBlocks.length - 1].lines.push(line);
    }
  }
  return { blocks: listBlocks, preface: listPreface };
}

/**
 * 按 orderedTitles 重排需求分析「影响范围」条目。
 * 未匹配到的块保持相对位置，插在已匹配块之后。
 */
export function reorderRequirementsImpactScopes(
  requirements: string,
  orderedTitles: string[],
): string {
  const text = String(requirements ?? "");
  const titles = (orderedTitles || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean);
  if (!text.trim() || titles.length < 2) return text;

  const lines = text.split(/\r?\n/);
  const bounds = findImpactScopeBounds(lines);
  if (!bounds) return text;

  const { start, end, sectionLevel } = bounds;
  const body = lines.slice(start, end);
  const { blocks, preface } = parseScopeBodyBlocks(body, sectionLevel);
  if (blocks.length < 2) return text;

  const used = new Set<number>();
  const ordered: BodyBlock[] = [];
  for (const title of titles) {
    const want = stripTitle(title);
    if (!want) continue;
    const idx = blocks.findIndex(
      (b, i) => !used.has(i) && stripTitle(b.title) === want,
    );
    if (idx < 0) continue;
    used.add(idx);
    ordered.push(blocks[idx]);
  }
  if (ordered.length < 2) return text;

  const already =
    ordered.length === blocks.length &&
    ordered.every((b, i) => b === blocks[i]);
  if (already) return text;

  for (let i = 0; i < blocks.length; i++) {
    if (!used.has(i)) ordered.push(blocks[i]);
  }

  const nextBody: string[] = [];
  for (const line of preface) nextBody.push(line);
  if (preface.length && preface[preface.length - 1] !== "") nextBody.push("");
  for (let i = 0; i < ordered.length; i++) {
    if (i > 0 && nextBody.length && nextBody[nextBody.length - 1] !== "") {
      // 列表项之间通常不强制空行；子标题块保留块内原样
    }
    nextBody.push(...ordered[i].lines);
  }

  const out = [
    ...lines.slice(0, start),
    ...nextBody,
    ...lines.slice(end),
  ];
  const joined = out.join("\n").replace(/\n{3,}/g, "\n\n");
  const trimmed = joined.replace(/\s+$/g, "");
  return text.endsWith("\n") ? `${trimmed}\n` : trimmed;
}
