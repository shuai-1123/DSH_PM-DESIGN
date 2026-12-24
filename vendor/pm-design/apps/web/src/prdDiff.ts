import { diffChars, diffLines } from "diff";

export type PrdDiffPart = {
  value: string;
  type: "same" | "add" | "del" | "inline";
};

const INLINE_ADD_CLASS = "prd-diff-inline-add";
const INLINE_DEL_CLASS = "prd-diff-inline-del";

type CharChange = {
  value: string;
  added?: boolean;
  removed?: boolean;
};

function escapeInlineHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function inlineSpan(value: string, type: "add" | "del"): string {
  const className = type === "add" ? INLINE_ADD_CLASS : INLINE_DEL_CLASS;
  return `<span class="${className}">${escapeInlineHtml(value)}</span>`;
}

/** 相邻的删除+新增属于“修改”：只展示当前新文字并标红，不重复展示旧文字。 */
function renderCharChanges(changes: CharChange[]): string {
  const out: string[] = [];
  let cluster: CharChange[] = [];

  const flushCluster = () => {
    if (!cluster.length) return;
    const hasAdded = cluster.some((change) => change.added);
    const hasRemoved = cluster.some((change) => change.removed);
    if (hasAdded && hasRemoved) {
      // 修改：短公共片段也属于被改写的新文字，例如“单选→选择”整体标红“选择”。
      const currentText = cluster
        .filter((change) => !change.removed)
        .map((change) => change.value)
        .join("");
      if (currentText) out.push(inlineSpan(currentText, "add"));
    } else {
      cluster.forEach((change) => {
        if (change.added) out.push(inlineSpan(change.value, "add"));
        else if (change.removed) out.push(inlineSpan(change.value, "del"));
        else out.push(change.value);
      });
    }
    cluster = [];
  };

  for (const change of changes) {
    const unchangedLength =
      !change.added && !change.removed ? Array.from(change.value).length : 0;
    // 两个及以上连续未变字符可明确分隔两个独立改动；单个公共字符留在修改簇内。
    if (unchangedLength >= 2) {
      flushCluster();
      out.push(change.value);
    } else {
      cluster.push(change);
    }
  }
  flushCluster();
  return out.join("");
}

function singleMarkdownLine(value: string): {
  line: string;
  newline: string;
} | null {
  const newline = value.endsWith("\n") ? "\n" : "";
  const line = newline ? value.slice(0, -1) : value;
  return line.includes("\n") ? null : { line, newline };
}

function markdownLines(value: string): string[] {
  return value.match(/[^\n]*\n|[^\n]+$/g) || [];
}

/**
 * 标题、引用和列表的结构前缀不能参与字符 diff，否则可能破坏 Markdown。
 * 只在前缀一致时做段内合并。
 */
function splitMarkdownPrefix(line: string): { prefix: string; body: string } {
  const match = line.match(
    /^(\s{0,3}(?:(?:#{1,6}|>)\s+|(?:[-+*]|\d+[.)])\s+))(.*)$/,
  );
  return match
    ? { prefix: match[1], body: match[2] }
    : { prefix: "", body: line };
}

function inlineDiffMarkdown(removedValue: string, addedValue: string): string | null {
  const removedLine = singleMarkdownLine(removedValue);
  const addedLine = singleMarkdownLine(addedValue);
  if (!removedLine || !addedLine) return null;

  const removed = splitMarkdownPrefix(removedLine.line);
  const added = splitMarkdownPrefix(addedLine.line);
  if (removed.prefix !== added.prefix || !removed.body || !added.body) return null;

  // 代码围栏、HTML 块的结构较敏感，继续走整块增删兜底。
  // Markdown 表格允许进入字符级 diff，但只有单元格文字变化时才通过下方校验；
  // 管道符或 Markdown 控制字符本身变化会回退整块差异。
  if (
    /^(?:```|~~~|<)/.test(removed.body.trimStart()) ||
    /^(?:```|~~~|<)/.test(added.body.trimStart()) ||
    /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(removed.body) ||
    /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(added.body)
  ) {
    return null;
  }

  const changes = diffChars(removed.body, added.body);
  const unchangedLength = changes.reduce(
    (sum, change) => sum + (!change.added && !change.removed ? change.value.length : 0),
    0,
  );
  const longestLength = Math.max(removed.body.length, added.body.length);
  // 完全不同的两段不做字符级混排，避免生成难以阅读的一整行红字。
  if (!longestLength || unchangedLength / longestLength < 0.5) return null;

  // 若改动本身包含 Markdown 控制字符，包 span 可能改变原格式，安全回退整块差异。
  if (
    changes.some(
      (change) =>
        (change.added || change.removed) && /[`*_\[\]<>|]/.test(change.value),
    )
  ) {
    return null;
  }

  const merged = renderCharChanges(changes);
  return `${added.prefix}${merged}${addedLine.newline || removedLine.newline}`;
}

type MarkdownTableRow = {
  cells: string[];
  newline: string;
  separator: boolean;
};

function parseMarkdownTableRow(value: string): MarkdownTableRow | null {
  const single = singleMarkdownLine(value);
  if (!single) return null;
  const text = single.line.trim();
  if (!text || !text.includes("|") || (!text.startsWith("|") && !text.endsWith("|"))) {
    return null;
  }

  const body = text.replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let cell = "";
  let escaped = false;
  let inCode = false;
  for (const char of body) {
    if (escaped) {
      cell += char;
      escaped = false;
      continue;
    }
    if (char === "\\") {
      cell += char;
      escaped = true;
      continue;
    }
    if (char === "`") {
      inCode = !inCode;
      cell += char;
      continue;
    }
    if (char === "|" && !inCode) {
      cells.push(cell.trim());
      cell = "";
      continue;
    }
    cell += char;
  }
  cells.push(cell.trim());
  if (cells.length < 2) return null;
  return {
    cells,
    newline: single.newline,
    separator: cells.every((item) => /^:?-{3,}:?$/.test(item.trim())),
  };
}

function renderMarkdownTableRow(cells: string[], newline = "\n"): string {
  return `| ${cells.join(" | ")} |${newline || "\n"}`;
}

function normalizeTableKey(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[`*_~\[\]]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function charSimilarity(previous: string, current: string): number {
  const longest = Math.max(previous.length, current.length);
  if (!longest) return 1;
  const same = diffChars(previous, current).reduce(
    (sum, change) =>
      sum + (!change.added && !change.removed ? change.value.length : 0),
    0,
  );
  return same / longest;
}

function diffTableCell(previous: string, current: string): string | null {
  if (previous === current) return current;
  const changes = diffChars(previous, current);
  if (
    changes.some(
      (change) =>
        (change.added || change.removed) && /[<>|]/.test(change.value),
    )
  ) {
    return null;
  }
  return renderCharChanges(changes);
}

function markWholeTableCell(value: string, type: "add" | "del"): string {
  if (!value.trim()) return value;
  return inlineSpan(value, type);
}

function diffMarkdownTableBlocks(
  removedValue: string,
  addedValue: string,
): string[] | null {
  const removedRows = markdownLines(removedValue).map(parseMarkdownTableRow);
  const addedRows = markdownLines(addedValue).map(parseMarkdownTableRow);
  if (
    !removedRows.length ||
    !addedRows.length ||
    removedRows.some((row) => row == null) ||
    addedRows.some((row) => row == null)
  ) {
    return null;
  }
  const oldRows = removedRows as MarkdownTableRow[];
  const newRows = addedRows as MarkdownTableRow[];
  const oldColumnCount = oldRows[0].cells.length;
  const newColumnCount = newRows[0].cells.length;
  if (
    oldColumnCount !== newColumnCount ||
    oldRows.some((row) => row.cells.length !== oldColumnCount) ||
    newRows.some((row) => row.cells.length !== newColumnCount)
  ) {
    return null;
  }

  const used = new Set<number>();
  const output: string[] = [];
  for (const newRow of newRows) {
    if (newRow.separator) {
      const separatorIndex = oldRows.findIndex(
        (row, index) => !used.has(index) && row.separator,
      );
      if (separatorIndex < 0) return null;
      used.add(separatorIndex);
      output.push(renderMarkdownTableRow(newRow.cells, newRow.newline));
      continue;
    }

    const key = normalizeTableKey(newRow.cells[0]);
    const candidates = oldRows
      .map((row, index) => ({ row, index }))
      .filter(
        ({ row, index }) =>
          !used.has(index) &&
          !row.separator &&
          normalizeTableKey(row.cells[0]) === key,
      )
      .sort(
        (a, b) =>
          charSimilarity(b.row.cells.join("|"), newRow.cells.join("|")) -
          charSimilarity(a.row.cells.join("|"), newRow.cells.join("|")),
      );
    const matched = candidates[0];
    if (!matched) {
      output.push(
        renderMarkdownTableRow(
          newRow.cells.map((cell) => markWholeTableCell(cell, "add")),
          newRow.newline,
        ),
      );
      continue;
    }

    used.add(matched.index);
    const cells = newRow.cells.map((cell, cellIndex) =>
      diffTableCell(matched.row.cells[cellIndex], cell),
    );
    if (cells.some((cell) => cell == null)) return null;
    output.push(renderMarkdownTableRow(cells as string[], newRow.newline));
  }

  // 当前表格中已不存在的行保留为删除行；行移动因为已按首列键匹配，不会落入这里。
  oldRows.forEach((row, index) => {
    if (used.has(index) || row.separator) return;
    output.push(
      renderMarkdownTableRow(
        row.cells.map((cell) => markWholeTableCell(cell, "del")),
        row.newline,
      ),
    );
  });
  return output;
}

function markMarkdownTableBlock(
  value: string,
  type: "add" | "del",
): string[] | null {
  const parsed = markdownLines(value).map(parseMarkdownTableRow);
  if (!parsed.length || parsed.some((row) => row == null)) return null;
  return (parsed as MarkdownTableRow[]).map((row) =>
    renderMarkdownTableRow(
      row.separator
        ? row.cells
        : row.cells.map((cell) => markWholeTableCell(cell, type)),
      row.newline,
    ),
  );
}

type MarkdownTableBlock = {
  start: number;
  end: number;
  value: string;
  key: string;
  columns: number;
};

type TablePlaceholder = {
  previous?: string;
  current?: string;
};

const TABLE_PLACEHOLDER_RE = /^<!--pm-prd-table:([\w-]+)-->\s*$/;

function findMarkdownTableBlocks(markdown: string): {
  lines: string[];
  blocks: MarkdownTableBlock[];
} {
  const lines = markdownLines(markdown);
  const blocks: MarkdownTableBlock[] = [];
  for (let index = 0; index < lines.length - 1; index += 1) {
    const header = parseMarkdownTableRow(lines[index]);
    const separator = parseMarkdownTableRow(lines[index + 1]);
    if (
      !header ||
      header.separator ||
      !separator?.separator ||
      header.cells.length !== separator.cells.length
    ) {
      continue;
    }
    let end = index + 2;
    while (end < lines.length) {
      const row = parseMarkdownTableRow(lines[end]);
      if (!row || row.cells.length !== header.cells.length) break;
      end += 1;
    }
    blocks.push({
      start: index,
      end,
      value: lines.slice(index, end).join(""),
      key: header.cells.map(normalizeTableKey).join("|"),
      columns: header.cells.length,
    });
    index = end - 1;
  }
  return { lines, blocks };
}

function maskMarkdownTables(previous: string, current: string): {
  previous: string;
  current: string;
  placeholders: Map<string, TablePlaceholder>;
} {
  const oldDoc = findMarkdownTableBlocks(previous);
  const newDoc = findMarkdownTableBlocks(current);
  const placeholders = new Map<string, TablePlaceholder>();
  const usedOld = new Set<number>();
  const oldIds = new Map<number, string>();
  const newIds = new Map<number, string>();

  newDoc.blocks.forEach((block, newIndex) => {
    let oldIndex = oldDoc.blocks.findIndex(
      (candidate, index) => !usedOld.has(index) && candidate.key === block.key,
    );
    // 标题文字调整时 key 会变化；表格位置和列数一致仍视为同一张表。
    if (
      oldIndex < 0 &&
      oldDoc.blocks[newIndex] &&
      !usedOld.has(newIndex) &&
      oldDoc.blocks[newIndex].columns === block.columns
    ) {
      oldIndex = newIndex;
    }
    if (oldIndex < 0) {
      const id = `new-${newIndex}`;
      newIds.set(newIndex, id);
      placeholders.set(id, { current: block.value });
      return;
    }
    usedOld.add(oldIndex);
    const id = `pair-${newIndex}`;
    oldIds.set(oldIndex, id);
    newIds.set(newIndex, id);
    placeholders.set(id, {
      previous: oldDoc.blocks[oldIndex].value,
      current: block.value,
    });
  });
  oldDoc.blocks.forEach((block, oldIndex) => {
    if (usedOld.has(oldIndex)) return;
    const id = `old-${oldIndex}`;
    oldIds.set(oldIndex, id);
    placeholders.set(id, { previous: block.value });
  });

  const mask = (
    lines: string[],
    blocks: MarkdownTableBlock[],
    ids: Map<number, string>,
  ) => {
    const byStart = new Map(blocks.map((block, index) => [block.start, { block, index }]));
    const output: string[] = [];
    for (let index = 0; index < lines.length; index += 1) {
      const hit = byStart.get(index);
      if (!hit) {
        output.push(lines[index]);
        continue;
      }
      const id = ids.get(hit.index);
      if (id) output.push(`<!--pm-prd-table:${id}-->\n`);
      index = hit.block.end - 1;
    }
    return output.join("");
  };

  return {
    previous: mask(oldDoc.lines, oldDoc.blocks, oldIds),
    current: mask(newDoc.lines, newDoc.blocks, newIds),
    placeholders,
  };
}

function expandTablePlaceholders(
  parts: PrdDiffPart[],
  placeholders: Map<string, TablePlaceholder>,
): PrdDiffPart[] {
  const output: PrdDiffPart[] = [];
  for (const part of parts) {
    const lines = markdownLines(part.value);
    let plain = "";
    const flushPlain = () => {
      if (!plain) return;
      output.push({ value: plain, type: part.type });
      plain = "";
    };
    for (const line of lines) {
      const match = line.trim().match(TABLE_PLACEHOLDER_RE);
      if (!match) {
        plain += line;
        continue;
      }
      const table = placeholders.get(match[1]);
      if (!table) {
        plain += line;
        continue;
      }
      flushPlain();
      let tableLines: string[] | null = null;
      if (table.previous != null && table.current != null) {
        tableLines = diffMarkdownTableBlocks(table.previous, table.current);
      } else if (table.current != null) {
        tableLines = markMarkdownTableBlock(table.current, "add");
      } else if (table.previous != null) {
        tableLines = markMarkdownTableBlock(table.previous, "del");
      }
      if (tableLines) {
        output.push(
          ...tableLines.map((value) => ({ value, type: "inline" as const })),
        );
      }
    }
    flushPlain();
  }
  return output;
}

function inlineDiffBlock(removedValue: string, addedValue: string): string[] | null {
  const removedLines = markdownLines(removedValue);
  const addedLines = markdownLines(addedValue);
  if (!removedLines.length || removedLines.length !== addedLines.length) return null;
  const merged = removedLines.map((line, index) =>
    inlineDiffMarkdown(line, addedLines[index]),
  );
  return merged.every((line): line is string => line != null) ? merged : null;
}

/**
 * 相对上一版做「按行」对比（保留 Markdown 结构，便于预览仍按格式渲染）：
 * - add：新增/改动行 → 标红
 * - del：删除行 → 删除线
 *
 * 说明：不用词级 diffWords，否则会把 #、列表、表格等拆碎成纯文本，预览格式全乱。
 */
export function buildPrdDiffParts(
  previous: string,
  current: string,
  options?: { compareAgainstEmpty?: boolean },
): PrdDiffPart[] {
  const curr = current || "";
  const prev = previous || "";
  if (!curr && !prev) return [{ value: "（空）", type: "same" }];
  // 没有上一版快照时不做「全文当新增」：交给预览走普通 Markdown
  if (!prev.trim()) {
    if (curr && options?.compareAgainstEmpty) {
      return [{ value: curr, type: "add" }];
    }
    return curr
      ? [{ value: curr, type: "same" }]
      : [{ value: "（空）", type: "same" }];
  }
  if (!curr.trim()) {
    return [{ value: prev, type: "del" }];
  }
  if (prev === curr) return [{ value: curr, type: "same" }];

  const tableMasked = maskMarkdownTables(prev, curr);
  const lineParts = diffLines(tableMasked.previous, tableMasked.current);
  const result: PrdDiffPart[] = [];
  for (let index = 0; index < lineParts.length; index += 1) {
    const part = lineParts[index];
    const next = lineParts[index + 1];
    if (part.removed && next?.added) {
      const tableLines = diffMarkdownTableBlocks(part.value, next.value);
      if (tableLines) {
        result.push(
          ...tableLines.map((value) => ({ value, type: "inline" as const })),
        );
        index += 1;
        continue;
      }
      const inlineLines = inlineDiffBlock(part.value, next.value);
      if (inlineLines) {
        result.push(
          ...inlineLines.map((value) => ({
            value,
            type: "inline" as const,
          })),
        );
        index += 1;
        continue;
      }
    }
    if (part.added || part.removed) {
      const tableLines = markMarkdownTableBlock(
        part.value,
        part.added ? "add" : "del",
      );
      if (tableLines) {
        result.push(
          ...tableLines.map((value) => ({ value, type: "inline" as const })),
        );
        continue;
      }
    }
    if (part.added) result.push({ value: part.value, type: "add" });
    else if (part.removed) result.push({ value: part.value, type: "del" });
    else result.push({ value: part.value, type: "same" });
  }
  return expandTablePlaceholders(
    result.filter((part) => part.value.length > 0),
    tableMasked.placeholders,
  );
}

export function prdHasVisibleDiff(
  previous: string,
  current: string,
  options?: { hasPreviousVersion?: boolean },
): boolean {
  const curr = current || "";
  const prev = previous || "";
  // 没有上一版 → 不标红（否则会把整篇最新稿当成「新增」全红）
  if (!prev.trim() && !options?.hasPreviousVersion) return false;
  if (!curr.trim() && !prev.trim()) return false;
  return prev !== curr;
}

/**
 * Markdown 表格、列表等块结构必须在同一次 Markdown 解析中保持连续。
 * 字符级 inline 标记已经自带样式，因此可与相邻 same 内容安全合并；
 * 整块新增/删除仍单独保留，继续使用外层红色块样式。
 */
export function mergePrdDiffRenderParts(
  parts: PrdDiffPart[],
): PrdDiffPart[] {
  const merged: PrdDiffPart[] = [];
  let text = "";
  let hasInline = false;

  const flush = () => {
    if (!text) return;
    merged.push({ value: text, type: hasInline ? "inline" : "same" });
    text = "";
    hasInline = false;
  };

  for (const part of parts) {
    if (part.type === "same" || part.type === "inline") {
      text += part.value;
      hasInline ||= part.type === "inline";
      continue;
    }
    flush();
    merged.push(part);
  }
  flush();
  return merged;
}
