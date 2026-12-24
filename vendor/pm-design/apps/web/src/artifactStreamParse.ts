/**
 * Artifact 流式解析（移植 Open Design apps/web artifact 模块）
 * - markdown 围栏内不误认 <artifact>
 * - 无标签时从 ```html 围栏 / 独立 HTML 文档找回原型
 * - validateHtmlArtifact 门槛后再进 iframe 预览
 */
import {
  findPrototypeHtmlDocumentStart,
  findPrototypeSurfaceFragmentStart,
  stripPrototypeLeadingProse,
} from "./prototypeSanitize";

export const FENCE_OPEN_RE = /^```(\w[\w+-]*)?\s*$/;
const FENCE_CLOSE_RE = /^```\s*$/;
const INLINE_CODE_RE = /`[^`]+`/g;
const MD_HEADER_RE = /^#{1,4}\s+/;
const MD_LIST_RE = /^\s*[-*+]\s+/;
const MD_ORDERED_RE = /^\s*\d+\.\s+/;
const ARTIFACT_OPEN = "<artifact";
const ARTIFACT_CLOSE = "</artifact>";
const HTML_DOC_START_RE = /^(?:<!doctype\s+html\b|<html\b)/i;
const HTML_FENCE_RE = /```(?:html|HTML)\s*\n([\s\S]*?)\n```/g;

export type HtmlArtifactValidation = { ok: true } | { ok: false; reason: string };

/** `<artifact` 后必须是空白，避免 prose 误匹配 */
export function isRealArtifactOpenAt(text: string, index: number): boolean {
  const ch = text.charAt(index + ARTIFACT_OPEN.length);
  return ch === "" || /\s/.test(ch);
}

export function rangeContains(
  ranges: Array<[number, number]>,
  pos: number,
): boolean {
  for (const [start, end] of ranges) {
    if (pos >= start && pos < end) return true;
  }
  return false;
}

/** 跳过 markdown 围栏 / 行内 code / 标题行内的 `<` */
export function computeSkipRanges(text: string): {
  ranges: Array<[number, number]>;
  unclosedFenceStart: number | null;
} {
  const ranges: Array<[number, number]> = [];
  const proseLineRanges: Array<[number, number]> = [];
  let pos = 0;
  let inFence = false;
  let fenceStart = -1;
  let proseStart = -1;

  const flushProse = (end: number) => {
    if (proseStart >= 0 && end > proseStart) {
      proseLineRanges.push([proseStart, end]);
    }
    proseStart = -1;
  };

  while (pos < text.length) {
    const nl = text.indexOf("\n", pos);
    const lineEnd = nl === -1 ? text.length : nl;
    const line = text.slice(pos, lineEnd);
    const hasNl = nl !== -1;

    if (inFence) {
      if (hasNl && FENCE_CLOSE_RE.test(line)) {
        inFence = false;
        ranges.push([fenceStart, nl + 1]);
        fenceStart = -1;
      }
    } else if (hasNl && FENCE_OPEN_RE.test(line)) {
      flushProse(pos);
      inFence = true;
      fenceStart = pos;
    } else if (line.trim() === "") {
      flushProse(pos);
    } else if (
      MD_HEADER_RE.test(line) ||
      MD_LIST_RE.test(line) ||
      MD_ORDERED_RE.test(line)
    ) {
      flushProse(pos);
      proseLineRanges.push([pos, lineEnd]);
    } else if (proseStart < 0) {
      proseStart = pos;
    }

    if (!hasNl) break;
    pos = nl + 1;
  }

  if (inFence) flushProse(text.length);
  else flushProse(text.length);

  for (const [start, end] of proseLineRanges) {
    INLINE_CODE_RE.lastIndex = 0;
    const slice = text.slice(start, end);
    let m: RegExpExecArray | null;
    while ((m = INLINE_CODE_RE.exec(slice))) {
      ranges.push([start + m.index, start + m.index + m[0].length]);
    }
  }

  return {
    ranges,
    unclosedFenceStart: inFence ? fenceStart : null,
  };
}

function parseArtifactAttrs(openTag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(openTag))) {
    attrs[m[1]] = m[2] ?? m[3] ?? "";
  }
  return attrs;
}

export type ClosedArtifactTag = {
  attrs: Record<string, string>;
  body: string;
  start: number;
  end: number;
};

/**
 * 只识别 Markdown 围栏和行内代码之外的完整 artifact。
 * 模型的规划文字经常会把 `<artifact ...>` 当示例写进反引号；普通正则会
 * 从这个假开标签一直吞到后面的真闭标签，进而把整段思考误存为文档。
 */
export function findClosedArtifactTags(text: string): ClosedArtifactTag[] {
  const src = String(text || "");
  const { ranges } = computeSkipRanges(src);
  const out: ClosedArtifactTag[] = [];
  const openRe = /<artifact\b/gi;
  const closeRe = /<\/artifact\s*>/gi;
  let open: RegExpExecArray | null;

  while ((open = openRe.exec(src))) {
    if (rangeContains(ranges, open.index)) continue;
    const gt = src.indexOf(">", open.index + open[0].length);
    if (gt === -1) break;

    closeRe.lastIndex = gt + 1;
    let close: RegExpExecArray | null = null;
    while ((close = closeRe.exec(src))) {
      if (!rangeContains(ranges, close.index)) break;
    }
    if (!close) break;

    out.push({
      attrs: parseArtifactAttrs(src.slice(open.index, gt + 1)),
      body: src.slice(gt + 1, close.index),
      start: open.index,
      end: closeRe.lastIndex,
    });
    openRe.lastIndex = closeRe.lastIndex;
  }
  return out;
}

function findNextArtifactOpen(
  text: string,
  from: number,
  ranges: Array<[number, number]>,
): number {
  let pos = from;
  while (pos <= text.length) {
    const idx = text.indexOf(ARTIFACT_OPEN, pos);
    if (idx === -1) return -1;
    if (!rangeContains(ranges, idx) && isRealArtifactOpenAt(text, idx)) {
      return idx;
    }
    pos = idx + ARTIFACT_OPEN.length;
  }
  return -1;
}

/** Open Design validateHtmlArtifact（预览门槛） */
export function validateHtmlArtifact(
  content: string,
  opts?: { partial?: boolean; minChars?: number },
): HtmlArtifactValidation {
  const n = String(content || "").replace(/^\uFEFF/, "").trim();
  if (!n.length) return { ok: false, reason: "empty content" };
  const min = opts?.minChars ?? (opts?.partial ? 32 : 64);
  if (n.length < min) {
    return {
      ok: false,
      reason: `content too short (${n.length} chars, need ≥${min})`,
    };
  }
  if (HTML_DOC_START_RE.test(n)) return { ok: true };
  if (
    opts?.partial &&
    /<(section|div)\b[^>]*\b(?:screen|modal|drawer)\b/i.test(n)
  ) {
    return { ok: true };
  }
  return { ok: false, reason: "not a complete HTML document" };
}

/** 末尾完整 `</html>` 的独立文档 */
export function recoverStandaloneHtmlDocument(text: string): string | null {
  const t = String(text || "").replace(/^\uFEFF/, "").trim();
  if (/<\/html\s*>$/i.test(t) && validateHtmlArtifact(t).ok) return t;
  const cleaned = stripPrototypeLeadingProse(t);
  const start = findPrototypeHtmlDocumentStart(cleaned);
  if (start >= 0) {
    const slice = cleaned.slice(start).trim();
    if (/<\/html\s*>$/i.test(slice) && validateHtmlArtifact(slice).ok) {
      return slice;
    }
  }
  return null;
}

/** 唯一闭合的 ```html 围栏 */
export function recoverHtmlDocumentFromMarkdownFence(text: string): string | null {
  const src = String(text || "");
  HTML_FENCE_RE.lastIndex = 0;
  let hit: string | null = null;
  let count = 0;
  let m: RegExpExecArray | null;
  while ((m = HTML_FENCE_RE.exec(src))) {
    const body = (m[1] || "").replace(/^\uFEFF/, "").trim();
    if (/<\/html\s*>$/i.test(body) && validateHtmlArtifact(body).ok) {
      hit = body;
      count += 1;
    }
  }
  return count >= 1 ? hit : null;
}

/** 流式未闭合：有 doctype/html 或 .screen 片段即可预览 */
export function recoverStreamingPrototypeHtml(text: string): string | null {
  const cleaned = stripPrototypeLeadingProse(String(text || ""));
  const docStart = findPrototypeHtmlDocumentStart(cleaned);
  if (docStart >= 0) {
    const slice = cleaned.slice(docStart).trim();
    if (validateHtmlArtifact(slice, { partial: true, minChars: 48 }).ok) {
      return slice;
    }
  }
  const fragStart = findPrototypeSurfaceFragmentStart(cleaned);
  if (fragStart >= 0) {
    const frag = cleaned.slice(fragStart).trim();
    if (validateHtmlArtifact(frag, { partial: true, minChars: 40 }).ok) {
      return wrapPrototypePreviewDocument(frag);
    }
  }
  return null;
}

/** Open Design lj()：片段包进最小 HTML 壳 */
export function wrapPrototypePreviewDocument(body: string): string {
  const b = String(body || "").trim();
  if (!b) return "";
  if (HTML_DOC_START_RE.test(b)) return b;
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${b}</body></html>`;
}

export type StreamArtifactHit = {
  type: "prototype" | "requirements" | "prd";
  content: string;
  partial: boolean;
  source: "artifact-open" | "artifact-closed" | "standalone-html" | "html-fence" | "streaming-html";
};

function artifactTypeToDocType(
  rawType: string,
  body: string,
  expected?: "requirements" | "prd" | "prototype" | null,
): StreamArtifactHit["type"] | null {
  const raw = String(rawType || "").toLowerCase();
  if (raw === "prototype-patch" || raw === "prototype_patch") return null;
  // 结构化原型操作是服务端事务输入，不是可预览 HTML。即使当前回合
  // expectedType=prototype，也必须等正式 document_saved 后再刷新 iframe。
  if (raw === "prototype-operations" || raw === "prototype_operations") {
    return null;
  }
  if (raw === "prd_review" || raw === "prd-review") return null;
  if (raw === "requirements" || raw === "prd" || raw === "prototype") {
    return raw;
  }
  if (/text\/html|^html$/i.test(raw)) return "prototype";
  if (HTML_DOC_START_RE.test(body.trim())) return "prototype";
  if (expected === "requirements" || expected === "prd" || expected === "prototype") {
    return expected;
  }
  return null;
}

function findLastUnclosedArtifact(text: string): {
  attrs: Record<string, string>;
  body: string;
} | null {
  const { ranges, unclosedFenceStart } = computeSkipRanges(text);
  let lastOpen = -1;
  let lastAttrs = "";
  let pos = 0;

  while (pos < text.length) {
    const idx = findNextArtifactOpen(text, pos, ranges);
    if (idx === -1) break;
    if (unclosedFenceStart !== null && idx >= unclosedFenceStart) break;

    const gt = text.indexOf(">", idx);
    if (gt === -1) {
      lastOpen = idx;
      lastAttrs = text.slice(idx);
      break;
    }
    const close = text.indexOf(ARTIFACT_CLOSE, gt);
    if (close === -1) {
      lastOpen = idx;
      lastAttrs = text.slice(idx, gt + 1);
      break;
    }
    pos = close + ARTIFACT_CLOSE.length;
  }

  if (lastOpen === -1) return null;
  const gt = text.indexOf(">", lastOpen);
  if (gt === -1) return null;
  const attrs = parseArtifactAttrs(lastAttrs || text.slice(lastOpen, gt + 1));
  const body = text.slice(gt + 1);
  if (body.trim().length < 8) return null;
  return { attrs, body };
}

/** Open Design Ku()：从助手全文抽出可预览 artifact / 原型 HTML */
export function extractStreamArtifactFromText(
  text: string,
  expectedType?: "requirements" | "prd" | "prototype" | null,
): StreamArtifactHit | null {
  const src = String(text || "");

  // 1) 已闭合 artifact
  const closedHits: StreamArtifactHit[] = [];
  for (const hit of findClosedArtifactTags(src)) {
    const rawType = hit.attrs.type || "";
    const body = hit.body.trim();
    const docType = artifactTypeToDocType(rawType, body, expectedType);
    if (!docType || body.length < 8) continue;
    closedHits.push({
      type: docType,
      content: body,
      partial: false,
      source: "artifact-closed",
    });
  }
  if (closedHits.length) {
    if (expectedType) {
      const preferred = closedHits.filter((h) => h.type === expectedType);
      if (preferred.length) return preferred[preferred.length - 1];
    }
    return closedHits[closedHits.length - 1];
  }

  // 2) 未闭合 artifact（fence-aware）
  const open = findLastUnclosedArtifact(src);
  if (open) {
    const docType = artifactTypeToDocType(open.attrs.type || "", open.body, expectedType);
    if (docType) {
      return {
        type: docType,
        content: open.body,
        partial: true,
        source: "artifact-open",
      };
    }
  }

  // 3) 原型回合：Open Design 式 HTML 找回（无 artifact 标签）
  if (expectedType === "prototype" || expectedType == null) {
    const standalone =
      recoverStandaloneHtmlDocument(src) ??
      recoverHtmlDocumentFromMarkdownFence(src) ??
      recoverStreamingPrototypeHtml(src);
    if (standalone) {
      return {
        type: "prototype",
        content: standalone,
        partial: !/<\/html\s*>$/i.test(standalone.trim()),
        source: standalone.includes("```")
          ? "html-fence"
          : /<\/?html/i.test(standalone)
            ? "streaming-html"
            : "standalone-html",
      };
    }
  }

  return null;
}

export type ArtifactFeedEvent =
  | { type: "text"; delta: string }
  | { type: "artifact:start"; identifier: string; artifactType: string; title: string }
  | { type: "artifact:chunk"; identifier: string; delta: string }
  | { type: "artifact:end"; identifier: string; fullContent: string };

/** Open Design IE()：增量 feed 解析 */
export function createArtifactStreamFeed() {
  const state = {
    inside: false,
    buffer: "",
    identifier: "",
    artifactType: "",
    title: "",
    content: "",
  };

  function* feed(chunk: string): Generator<ArtifactFeedEvent> {
    state.buffer += String(chunk || "");
    while (state.buffer.length > 0) {
      if (!state.inside) {
        const { ranges, unclosedFenceStart } = computeSkipRanges(state.buffer);
        const openIdx = findNextArtifactOpen(state.buffer, 0, ranges);
        if (openIdx === -1) {
          if (state.buffer) yield { type: "text", delta: state.buffer };
          state.buffer = "";
          return;
        }
        if (unclosedFenceStart !== null && openIdx >= unclosedFenceStart) {
          if (state.buffer) yield { type: "text", delta: state.buffer };
          state.buffer = "";
          return;
        }
        const gt = state.buffer.indexOf(">", openIdx);
        if (gt === -1) {
          if (openIdx > 0) {
            yield { type: "text", delta: state.buffer.slice(0, openIdx) };
            state.buffer = state.buffer.slice(openIdx);
          }
          return;
        }
        const close = state.buffer.indexOf(ARTIFACT_CLOSE, gt);
        if (close === -1) {
          // partial open — hold from open tag
          if (openIdx > 0) {
            yield { type: "text", delta: state.buffer.slice(0, openIdx) };
            state.buffer = state.buffer.slice(openIdx);
          }
          const attrs = parseArtifactAttrs(state.buffer.slice(0, gt + 1));
          state.inside = true;
          state.identifier = attrs.identifier || "";
          state.artifactType = attrs.type || "";
          state.title = attrs.title || "";
          state.content = "";
          state.buffer = state.buffer.slice(gt + 1);
          yield {
            type: "artifact:start",
            identifier: state.identifier,
            artifactType: state.artifactType,
            title: state.title,
          };
          continue;
        }
        // complete tag in buffer but we only handle via closed regex in batch mode
        if (openIdx > 0) {
          yield { type: "text", delta: state.buffer.slice(0, openIdx) };
        }
        state.buffer = state.buffer.slice(close + ARTIFACT_CLOSE.length);
        continue;
      }

      const closeIdx = state.buffer.indexOf(ARTIFACT_CLOSE);
      if (closeIdx === -1) {
        const safe = Math.max(0, state.buffer.length - (ARTIFACT_CLOSE.length - 1));
        if (safe > 0) {
          const delta = state.buffer.slice(0, safe);
          state.content += delta;
          state.buffer = state.buffer.slice(safe);
          yield { type: "artifact:chunk", identifier: state.identifier, delta };
        }
        return;
      }
      const delta = state.buffer.slice(0, closeIdx);
      if (delta) {
        state.content += delta;
        yield { type: "artifact:chunk", identifier: state.identifier, delta };
      }
      yield {
        type: "artifact:end",
        identifier: state.identifier,
        fullContent: state.content,
      };
      state.buffer = state.buffer.slice(closeIdx + ARTIFACT_CLOSE.length);
      state.inside = false;
      state.identifier = "";
      state.artifactType = "";
      state.title = "";
      state.content = "";
    }
  }

  function* flush(): Generator<ArtifactFeedEvent> {
    if (!state.inside) return;
    if (state.buffer) {
      state.content += state.buffer;
      yield {
        type: "artifact:chunk",
        identifier: state.identifier,
        delta: state.buffer,
      };
      state.buffer = "";
    }
  }

  return { feed, flush };
}
