"use strict";
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FENCE_OPEN_RE = void 0;
exports.isRealArtifactOpenAt = isRealArtifactOpenAt;
exports.rangeContains = rangeContains;
exports.computeSkipRanges = computeSkipRanges;
exports.findClosedArtifactTags = findClosedArtifactTags;
exports.validateHtmlArtifact = validateHtmlArtifact;
exports.recoverStandaloneHtmlDocument = recoverStandaloneHtmlDocument;
exports.recoverHtmlDocumentFromMarkdownFence = recoverHtmlDocumentFromMarkdownFence;
exports.recoverStreamingPrototypeHtml = recoverStreamingPrototypeHtml;
exports.wrapPrototypePreviewDocument = wrapPrototypePreviewDocument;
exports.extractStreamArtifactFromText = extractStreamArtifactFromText;
exports.createArtifactStreamFeed = createArtifactStreamFeed;
/**
 * Artifact 流式解析（移植 Open Design apps/web artifact 模块）
 * - markdown 围栏内不误认 <artifact>
 * - 无标签时从 ```html 围栏 / 独立 HTML 文档找回原型
 * - validateHtmlArtifact 门槛后再进 iframe 预览
 */
var prototypeSanitize_1 = require("./prototypeSanitize");
exports.FENCE_OPEN_RE = /^```(\w[\w+-]*)?\s*$/;
var FENCE_CLOSE_RE = /^```\s*$/;
var INLINE_CODE_RE = /`[^`]+`/g;
var MD_HEADER_RE = /^#{1,4}\s+/;
var MD_LIST_RE = /^\s*[-*+]\s+/;
var MD_ORDERED_RE = /^\s*\d+\.\s+/;
var ARTIFACT_OPEN = "<artifact";
var ARTIFACT_CLOSE = "</artifact>";
var HTML_DOC_START_RE = /^(?:<!doctype\s+html\b|<html\b)/i;
var HTML_FENCE_RE = /```(?:html|HTML)\s*\n([\s\S]*?)\n```/g;
/** `<artifact` 后必须是空白，避免 prose 误匹配 */
function isRealArtifactOpenAt(text, index) {
    var ch = text.charAt(index + ARTIFACT_OPEN.length);
    return ch === "" || /\s/.test(ch);
}
function rangeContains(ranges, pos) {
    for (var _i = 0, ranges_1 = ranges; _i < ranges_1.length; _i++) {
        var _a = ranges_1[_i], start = _a[0], end = _a[1];
        if (pos >= start && pos < end)
            return true;
    }
    return false;
}
/** 跳过 markdown 围栏 / 行内 code / 标题行内的 `<` */
function computeSkipRanges(text) {
    var ranges = [];
    var proseLineRanges = [];
    var pos = 0;
    var inFence = false;
    var fenceStart = -1;
    var proseStart = -1;
    var flushProse = function (end) {
        if (proseStart >= 0 && end > proseStart) {
            proseLineRanges.push([proseStart, end]);
        }
        proseStart = -1;
    };
    while (pos < text.length) {
        var nl = text.indexOf("\n", pos);
        var lineEnd = nl === -1 ? text.length : nl;
        var line = text.slice(pos, lineEnd);
        var hasNl = nl !== -1;
        if (inFence) {
            if (hasNl && FENCE_CLOSE_RE.test(line)) {
                inFence = false;
                ranges.push([fenceStart, nl + 1]);
                fenceStart = -1;
            }
        }
        else if (hasNl && exports.FENCE_OPEN_RE.test(line)) {
            flushProse(pos);
            inFence = true;
            fenceStart = pos;
        }
        else if (line.trim() === "") {
            flushProse(pos);
        }
        else if (MD_HEADER_RE.test(line) ||
            MD_LIST_RE.test(line) ||
            MD_ORDERED_RE.test(line)) {
            flushProse(pos);
            proseLineRanges.push([pos, lineEnd]);
        }
        else if (proseStart < 0) {
            proseStart = pos;
        }
        if (!hasNl)
            break;
        pos = nl + 1;
    }
    if (inFence)
        flushProse(text.length);
    else
        flushProse(text.length);
    for (var _i = 0, proseLineRanges_1 = proseLineRanges; _i < proseLineRanges_1.length; _i++) {
        var _a = proseLineRanges_1[_i], start = _a[0], end = _a[1];
        INLINE_CODE_RE.lastIndex = 0;
        var slice = text.slice(start, end);
        var m = void 0;
        while ((m = INLINE_CODE_RE.exec(slice))) {
            ranges.push([start + m.index, start + m.index + m[0].length]);
        }
    }
    return {
        ranges: ranges,
        unclosedFenceStart: inFence ? fenceStart : null,
    };
}
function parseArtifactAttrs(openTag) {
    var _a, _b;
    var attrs = {};
    var re = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    var m;
    while ((m = re.exec(openTag))) {
        attrs[m[1]] = (_b = (_a = m[2]) !== null && _a !== void 0 ? _a : m[3]) !== null && _b !== void 0 ? _b : "";
    }
    return attrs;
}
/**
 * 只识别 Markdown 围栏和行内代码之外的完整 artifact。
 * 模型的规划文字经常会把 `<artifact ...>` 当示例写进反引号；普通正则会
 * 从这个假开标签一直吞到后面的真闭标签，进而把整段思考误存为文档。
 */
function findClosedArtifactTags(text) {
    var src = String(text || "");
    var ranges = computeSkipRanges(src).ranges;
    var out = [];
    var openRe = /<artifact\b/gi;
    var closeRe = /<\/artifact\s*>/gi;
    var open;
    while ((open = openRe.exec(src))) {
        if (rangeContains(ranges, open.index))
            continue;
        var gt = src.indexOf(">", open.index + open[0].length);
        if (gt === -1)
            break;
        closeRe.lastIndex = gt + 1;
        var close_1 = null;
        while ((close_1 = closeRe.exec(src))) {
            if (!rangeContains(ranges, close_1.index))
                break;
        }
        if (!close_1)
            break;
        out.push({
            attrs: parseArtifactAttrs(src.slice(open.index, gt + 1)),
            body: src.slice(gt + 1, close_1.index),
            start: open.index,
            end: closeRe.lastIndex,
        });
        openRe.lastIndex = closeRe.lastIndex;
    }
    return out;
}
function findNextArtifactOpen(text, from, ranges) {
    var pos = from;
    while (pos <= text.length) {
        var idx = text.indexOf(ARTIFACT_OPEN, pos);
        if (idx === -1)
            return -1;
        if (!rangeContains(ranges, idx) && isRealArtifactOpenAt(text, idx)) {
            return idx;
        }
        pos = idx + ARTIFACT_OPEN.length;
    }
    return -1;
}
/** Open Design validateHtmlArtifact（预览门槛） */
function validateHtmlArtifact(content, opts) {
    var _a;
    var n = String(content || "").replace(/^\uFEFF/, "").trim();
    if (!n.length)
        return { ok: false, reason: "empty content" };
    var min = (_a = opts === null || opts === void 0 ? void 0 : opts.minChars) !== null && _a !== void 0 ? _a : ((opts === null || opts === void 0 ? void 0 : opts.partial) ? 32 : 64);
    if (n.length < min) {
        return {
            ok: false,
            reason: "content too short (".concat(n.length, " chars, need \u2265").concat(min, ")"),
        };
    }
    if (HTML_DOC_START_RE.test(n))
        return { ok: true };
    if ((opts === null || opts === void 0 ? void 0 : opts.partial) &&
        /<(section|div)\b[^>]*\b(?:screen|modal|drawer)\b/i.test(n)) {
        return { ok: true };
    }
    return { ok: false, reason: "not a complete HTML document" };
}
/** 末尾完整 `</html>` 的独立文档 */
function recoverStandaloneHtmlDocument(text) {
    var t = String(text || "").replace(/^\uFEFF/, "").trim();
    if (/<\/html\s*>$/i.test(t) && validateHtmlArtifact(t).ok)
        return t;
    var cleaned = (0, prototypeSanitize_1.stripPrototypeLeadingProse)(t);
    var start = (0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(cleaned);
    if (start >= 0) {
        var slice = cleaned.slice(start).trim();
        if (/<\/html\s*>$/i.test(slice) && validateHtmlArtifact(slice).ok) {
            return slice;
        }
    }
    return null;
}
/** 唯一闭合的 ```html 围栏 */
function recoverHtmlDocumentFromMarkdownFence(text) {
    var src = String(text || "");
    HTML_FENCE_RE.lastIndex = 0;
    var hit = null;
    var count = 0;
    var m;
    while ((m = HTML_FENCE_RE.exec(src))) {
        var body = (m[1] || "").replace(/^\uFEFF/, "").trim();
        if (/<\/html\s*>$/i.test(body) && validateHtmlArtifact(body).ok) {
            hit = body;
            count += 1;
        }
    }
    return count >= 1 ? hit : null;
}
/** 流式未闭合：有 doctype/html 或 .screen 片段即可预览 */
function recoverStreamingPrototypeHtml(text) {
    var cleaned = (0, prototypeSanitize_1.stripPrototypeLeadingProse)(String(text || ""));
    var docStart = (0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(cleaned);
    if (docStart >= 0) {
        var slice = cleaned.slice(docStart).trim();
        if (validateHtmlArtifact(slice, { partial: true, minChars: 48 }).ok) {
            return slice;
        }
    }
    var fragStart = (0, prototypeSanitize_1.findPrototypeSurfaceFragmentStart)(cleaned);
    if (fragStart >= 0) {
        var frag = cleaned.slice(fragStart).trim();
        if (validateHtmlArtifact(frag, { partial: true, minChars: 40 }).ok) {
            return wrapPrototypePreviewDocument(frag);
        }
    }
    return null;
}
/** Open Design lj()：片段包进最小 HTML 壳 */
function wrapPrototypePreviewDocument(body) {
    var b = String(body || "").trim();
    if (!b)
        return "";
    if (HTML_DOC_START_RE.test(b))
        return b;
    return "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head><body>".concat(b, "</body></html>");
}
function artifactTypeToDocType(rawType, body, expected) {
    var raw = String(rawType || "").toLowerCase();
    if (raw === "prototype-patch" || raw === "prototype_patch")
        return null;
    // 结构化原型操作是服务端事务输入，不是可预览 HTML。即使当前回合
    // expectedType=prototype，也必须等正式 document_saved 后再刷新 iframe。
    if (raw === "prototype-operations" || raw === "prototype_operations") {
        return null;
    }
    if (raw === "prd_review" || raw === "prd-review")
        return null;
    if (raw === "requirements" || raw === "prd" || raw === "prototype") {
        return raw;
    }
    if (/text\/html|^html$/i.test(raw))
        return "prototype";
    if (HTML_DOC_START_RE.test(body.trim()))
        return "prototype";
    if (expected === "requirements" || expected === "prd" || expected === "prototype") {
        return expected;
    }
    return null;
}
function findLastUnclosedArtifact(text) {
    var _a = computeSkipRanges(text), ranges = _a.ranges, unclosedFenceStart = _a.unclosedFenceStart;
    var lastOpen = -1;
    var lastAttrs = "";
    var pos = 0;
    while (pos < text.length) {
        var idx = findNextArtifactOpen(text, pos, ranges);
        if (idx === -1)
            break;
        if (unclosedFenceStart !== null && idx >= unclosedFenceStart)
            break;
        var gt_1 = text.indexOf(">", idx);
        if (gt_1 === -1) {
            lastOpen = idx;
            lastAttrs = text.slice(idx);
            break;
        }
        var close_2 = text.indexOf(ARTIFACT_CLOSE, gt_1);
        if (close_2 === -1) {
            lastOpen = idx;
            lastAttrs = text.slice(idx, gt_1 + 1);
            break;
        }
        pos = close_2 + ARTIFACT_CLOSE.length;
    }
    if (lastOpen === -1)
        return null;
    var gt = text.indexOf(">", lastOpen);
    if (gt === -1)
        return null;
    var attrs = parseArtifactAttrs(lastAttrs || text.slice(lastOpen, gt + 1));
    var body = text.slice(gt + 1);
    if (body.trim().length < 8)
        return null;
    return { attrs: attrs, body: body };
}
/** Open Design Ku()：从助手全文抽出可预览 artifact / 原型 HTML */
function extractStreamArtifactFromText(text, expectedType) {
    var _a, _b;
    var src = String(text || "");
    // 1) 已闭合 artifact
    var closedHits = [];
    for (var _i = 0, _c = findClosedArtifactTags(src); _i < _c.length; _i++) {
        var hit = _c[_i];
        var rawType = hit.attrs.type || "";
        var body = hit.body.trim();
        var docType = artifactTypeToDocType(rawType, body, expectedType);
        if (!docType || body.length < 8)
            continue;
        closedHits.push({
            type: docType,
            content: body,
            partial: false,
            source: "artifact-closed",
        });
    }
    if (closedHits.length) {
        if (expectedType) {
            var preferred = closedHits.filter(function (h) { return h.type === expectedType; });
            if (preferred.length)
                return preferred[preferred.length - 1];
        }
        return closedHits[closedHits.length - 1];
    }
    // 2) 未闭合 artifact（fence-aware）
    var open = findLastUnclosedArtifact(src);
    if (open) {
        var docType = artifactTypeToDocType(open.attrs.type || "", open.body, expectedType);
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
        var standalone = (_b = (_a = recoverStandaloneHtmlDocument(src)) !== null && _a !== void 0 ? _a : recoverHtmlDocumentFromMarkdownFence(src)) !== null && _b !== void 0 ? _b : recoverStreamingPrototypeHtml(src);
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
/** Open Design IE()：增量 feed 解析 */
function createArtifactStreamFeed() {
    var state = {
        inside: false,
        buffer: "",
        identifier: "",
        artifactType: "",
        title: "",
        content: "",
    };
    function feed(chunk) {
        var _a, ranges, unclosedFenceStart, openIdx, gt, close_3, attrs, closeIdx, safe, delta_1, delta;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    state.buffer += String(chunk || "");
                    _b.label = 1;
                case 1:
                    if (!(state.buffer.length > 0)) return [3 /*break*/, 24];
                    if (!!state.inside) return [3 /*break*/, 17];
                    _a = computeSkipRanges(state.buffer), ranges = _a.ranges, unclosedFenceStart = _a.unclosedFenceStart;
                    openIdx = findNextArtifactOpen(state.buffer, 0, ranges);
                    if (!(openIdx === -1)) return [3 /*break*/, 4];
                    if (!state.buffer) return [3 /*break*/, 3];
                    return [4 /*yield*/, { type: "text", delta: state.buffer }];
                case 2:
                    _b.sent();
                    _b.label = 3;
                case 3:
                    state.buffer = "";
                    return [2 /*return*/];
                case 4:
                    if (!(unclosedFenceStart !== null && openIdx >= unclosedFenceStart)) return [3 /*break*/, 7];
                    if (!state.buffer) return [3 /*break*/, 6];
                    return [4 /*yield*/, { type: "text", delta: state.buffer }];
                case 5:
                    _b.sent();
                    _b.label = 6;
                case 6:
                    state.buffer = "";
                    return [2 /*return*/];
                case 7:
                    gt = state.buffer.indexOf(">", openIdx);
                    if (!(gt === -1)) return [3 /*break*/, 10];
                    if (!(openIdx > 0)) return [3 /*break*/, 9];
                    return [4 /*yield*/, { type: "text", delta: state.buffer.slice(0, openIdx) }];
                case 8:
                    _b.sent();
                    state.buffer = state.buffer.slice(openIdx);
                    _b.label = 9;
                case 9: return [2 /*return*/];
                case 10:
                    close_3 = state.buffer.indexOf(ARTIFACT_CLOSE, gt);
                    if (!(close_3 === -1)) return [3 /*break*/, 14];
                    if (!(openIdx > 0)) return [3 /*break*/, 12];
                    return [4 /*yield*/, { type: "text", delta: state.buffer.slice(0, openIdx) }];
                case 11:
                    _b.sent();
                    state.buffer = state.buffer.slice(openIdx);
                    _b.label = 12;
                case 12:
                    attrs = parseArtifactAttrs(state.buffer.slice(0, gt + 1));
                    state.inside = true;
                    state.identifier = attrs.identifier || "";
                    state.artifactType = attrs.type || "";
                    state.title = attrs.title || "";
                    state.content = "";
                    state.buffer = state.buffer.slice(gt + 1);
                    return [4 /*yield*/, {
                            type: "artifact:start",
                            identifier: state.identifier,
                            artifactType: state.artifactType,
                            title: state.title,
                        }];
                case 13:
                    _b.sent();
                    return [3 /*break*/, 1];
                case 14:
                    if (!(openIdx > 0)) return [3 /*break*/, 16];
                    return [4 /*yield*/, { type: "text", delta: state.buffer.slice(0, openIdx) }];
                case 15:
                    _b.sent();
                    _b.label = 16;
                case 16:
                    state.buffer = state.buffer.slice(close_3 + ARTIFACT_CLOSE.length);
                    return [3 /*break*/, 1];
                case 17:
                    closeIdx = state.buffer.indexOf(ARTIFACT_CLOSE);
                    if (!(closeIdx === -1)) return [3 /*break*/, 20];
                    safe = Math.max(0, state.buffer.length - (ARTIFACT_CLOSE.length - 1));
                    if (!(safe > 0)) return [3 /*break*/, 19];
                    delta_1 = state.buffer.slice(0, safe);
                    state.content += delta_1;
                    state.buffer = state.buffer.slice(safe);
                    return [4 /*yield*/, { type: "artifact:chunk", identifier: state.identifier, delta: delta_1 }];
                case 18:
                    _b.sent();
                    _b.label = 19;
                case 19: return [2 /*return*/];
                case 20:
                    delta = state.buffer.slice(0, closeIdx);
                    if (!delta) return [3 /*break*/, 22];
                    state.content += delta;
                    return [4 /*yield*/, { type: "artifact:chunk", identifier: state.identifier, delta: delta }];
                case 21:
                    _b.sent();
                    _b.label = 22;
                case 22: return [4 /*yield*/, {
                        type: "artifact:end",
                        identifier: state.identifier,
                        fullContent: state.content,
                    }];
                case 23:
                    _b.sent();
                    state.buffer = state.buffer.slice(closeIdx + ARTIFACT_CLOSE.length);
                    state.inside = false;
                    state.identifier = "";
                    state.artifactType = "";
                    state.title = "";
                    state.content = "";
                    return [3 /*break*/, 1];
                case 24: return [2 /*return*/];
            }
        });
    }
    function flush() {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!state.inside)
                        return [2 /*return*/];
                    if (!state.buffer) return [3 /*break*/, 2];
                    state.content += state.buffer;
                    return [4 /*yield*/, {
                            type: "artifact:chunk",
                            identifier: state.identifier,
                            delta: state.buffer,
                        }];
                case 1:
                    _a.sent();
                    state.buffer = "";
                    _a.label = 2;
                case 2: return [2 /*return*/];
            }
        });
    }
    return { feed: feed, flush: flush };
}
