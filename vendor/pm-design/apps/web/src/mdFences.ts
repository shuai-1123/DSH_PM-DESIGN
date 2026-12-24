/**
 * Markdown 围栏（``` / ~~~）行扫描：跳过代码块内部的标题行，
 * 避免知识库引用、流程图等围栏里的 ## 被当成正文目录或章节边界。
 */

export type FenceOpen = {
  ticks: string;
  marker: "`" | "~";
  info: string;
};

/** 匹配围栏起始行（最多 3 空格缩进） */
export function matchFenceOpen(line: string): FenceOpen | null {
  const m = String(line || "").match(/^ {0,3}([`~]{3,})([^`~]*)$/);
  if (!m) return null;
  const ticks = m[1];
  const marker = ticks[0] as "`" | "~";
  if (![...ticks].every((c) => c === marker)) return null;
  return { ticks, marker, info: m[2].trim() };
}

/** 是否为与 open 匹配的结束围栏行 */
export function isFenceClose(line: string, open: FenceOpen): boolean {
  const m = String(line || "").match(/^ {0,3}([`~]+)[ \t]*$/);
  if (!m) return false;
  const ticks = m[1];
  if (ticks[0] !== open.marker) return false;
  if (![...ticks].every((c) => c === open.marker)) return false;
  return ticks.length >= open.ticks.length;
}

/**
 * 逐行扫描；inFence=true 表示该行位于某围栏内（含开/闭行）。
 * 回调可返回 true 提前结束。
 */
export function forEachMarkdownLine(
  md: string,
  fn: (line: string, index: number, inFence: boolean) => boolean | void,
): void {
  const lines = String(md || "").split(/\r?\n/);
  let open: FenceOpen | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (open) {
      const closing = isFenceClose(line, open);
      if (fn(line, i, true) === true) return;
      if (closing) open = null;
      continue;
    }
    const nextOpen = matchFenceOpen(line);
    if (nextOpen) {
      open = nextOpen;
      if (fn(line, i, true) === true) return;
      continue;
    }
    if (fn(line, i, false) === true) return;
  }
}

/** 仅正文行（围栏外）调用 visitor */
export function forEachNonFenceLine(
  md: string,
  fn: (line: string, index: number) => boolean | void,
): void {
  forEachMarkdownLine(md, (line, index, inFence) => {
    if (inFence) return;
    return fn(line, index);
  });
}

/**
 * 拆出所有 `pm-kb-cite` 围栏正文，原文替换为短 ref 围栏，
 * 避免答案里的嵌套 ``` 被 Markdown 解析器提前截断。
 */
export function hoistPmKbCiteFences(md: string): {
  markdown: string;
  cites: Record<string, string>;
} {
  const lines = String(md ?? "").split(/\r?\n/);
  const cites: Record<string, string> = {};
  const out: string[] = [];
  let i = 0;
  let n = 0;

  while (i < lines.length) {
    const open = matchFenceOpen(lines[i]);
    const infoLang = open?.info.split(/\s+/)[0]?.toLowerCase() || "";
    if (!open || infoLang !== "pm-kb-cite") {
      out.push(lines[i]);
      i += 1;
      continue;
    }
    i += 1;
    const body: string[] = [];
    while (i < lines.length && !isFenceClose(lines[i], open)) {
      body.push(lines[i]);
      i += 1;
    }
    if (i < lines.length) i += 1; // 跳过闭合行（若无闭合则吃到文末）
    const id = String(n++);
    cites[id] = body.join("\n");
    out.push("```pm-kb-cite");
    out.push(`ref:${id}`);
    out.push("```");
  }

  return { markdown: out.join("\n"), cites };
}

/** 仅提取全文中每条知识库引用的完整正文（按出现顺序） */
export function listPmKbCiteBodies(md: string): string[] {
  const lines = String(md ?? "").split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const open = matchFenceOpen(lines[i]);
    const infoLang = open?.info.split(/\s+/)[0]?.toLowerCase() || "";
    if (!open || infoLang !== "pm-kb-cite") {
      i += 1;
      continue;
    }
    i += 1;
    const body: string[] = [];
    while (i < lines.length && !isFenceClose(lines[i], open)) {
      body.push(lines[i]);
      i += 1;
    }
    if (i < lines.length) i += 1;
    out.push(body.join("\n"));
  }
  return out;
}

function kbCiteQueryKey(body: string): string {
  const m = String(body || "").match(/^query:\s*(.+?)\s*(?:\n|$)/i);
  return m ? m[1].trim().toLowerCase() : "";
}

/**
 * 用全文中的完整引用，补全章节切片里被截断的 pm-kb-cite 围栏。
 * 分享快照里旧版章节常在引用内部的 ## 处被切开，导致弹窗只剩半截。
 */
export function repairPmKbCiteFences(sectionMd: string, fullMd: string): string {
  const section = String(sectionMd || "");
  const full = String(fullMd || "");
  if (!section.trim() || !full.trim()) return section;

  const fullBodies = listPmKbCiteBodies(full);
  if (!fullBodies.length) return section;

  const lines = section.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  let used = new Set<number>();

  while (i < lines.length) {
    const open = matchFenceOpen(lines[i]);
    const infoLang = open?.info.split(/\s+/)[0]?.toLowerCase() || "";
    if (!open || infoLang !== "pm-kb-cite") {
      out.push(lines[i]);
      i += 1;
      continue;
    }
    i += 1;
    const bodyLines: string[] = [];
    let closed = false;
    while (i < lines.length) {
      if (isFenceClose(lines[i], open)) {
        closed = true;
        i += 1;
        break;
      }
      bodyLines.push(lines[i]);
      i += 1;
    }
    const partial = bodyLines.join("\n");
    const q = kbCiteQueryKey(partial);
    let bestIdx = -1;
    let bestLen = -1;
    for (let fi = 0; fi < fullBodies.length; fi++) {
      if (used.has(fi)) continue;
      const fb = fullBodies[fi];
      const fq = kbCiteQueryKey(fb);
      const queryHit = q && fq && q === fq;
      const prefixHit =
        partial.trim().length > 0 &&
        (fb.startsWith(partial.trim()) ||
          partial.trim().startsWith(fb.slice(0, Math.min(80, fb.length))));
      if (!queryHit && !prefixHit && closed && fb === partial) {
        bestIdx = fi;
        bestLen = fb.length;
        break;
      }
      if (queryHit || prefixHit || (!closed && fb.includes(partial.trim()))) {
        if (fb.length > bestLen) {
          bestLen = fb.length;
          bestIdx = fi;
        }
      }
    }
    const body =
      bestIdx >= 0 && fullBodies[bestIdx].length >= partial.length
        ? fullBodies[bestIdx]
        : partial;
    if (bestIdx >= 0) used.add(bestIdx);

    // 按正文里最长反引号串决定外层围栏长度
    let longest = 2;
    const ticksMatch = body.match(/`+/g);
    if (ticksMatch) {
      for (const t of ticksMatch) longest = Math.max(longest, t.length);
    }
    const ticks = "`".repeat(longest + 1);
    out.push(`${ticks}pm-kb-cite`);
    out.push(body.replace(/\s+$/, ""));
    out.push(ticks);
    if (out.length && out[out.length - 1] !== "") out.push("");
  }

  return out.join("\n").replace(/\n{4,}/g, "\n\n\n");
}

/**
 * 章节里的短引用正文，优先用全文里更长的同名/同前缀引用替换。
 */
export function resolvePmKbCiteBodies(
  localCites: Record<string, string>,
  fullMd: string,
): Record<string, string> {
  const fullBodies = listPmKbCiteBodies(fullMd);
  if (!fullBodies.length) return localCites;
  const used = new Set<number>();
  const out: Record<string, string> = {};
  for (const [id, partial] of Object.entries(localCites)) {
    const q = kbCiteQueryKey(partial);
    let bestIdx = -1;
    let bestLen = partial.length;
    for (let fi = 0; fi < fullBodies.length; fi++) {
      if (used.has(fi)) continue;
      const fb = fullBodies[fi];
      const fq = kbCiteQueryKey(fb);
      const queryHit = Boolean(q && fq && q === fq);
      const prefixHit =
        partial.trim().length > 0 && fb.startsWith(partial.trim());
      if ((queryHit || prefixHit) && fb.length >= bestLen) {
        bestLen = fb.length;
        bestIdx = fi;
      }
    }
    if (bestIdx >= 0) {
      used.add(bestIdx);
      out[id] = fullBodies[bestIdx];
    } else {
      out[id] = partial;
    }
  }
  return out;
}

