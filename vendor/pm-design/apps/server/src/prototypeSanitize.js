"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractBestPrototypeHtmlFromMessyArtifact = exports.stripPrototypeLeadingProse = exports.cleanPrototypeHtmlForPreview = void 0;
exports.repairEscapedPrototypeHtml = repairEscapedPrototypeHtml;
exports.dedupeExactPrototypeCssRules = dedupeExactPrototypeCssRules;
exports.sanitizePrototypeContent = sanitizePrototypeContent;
exports.sanitizePrototypeCandidateSource = sanitizePrototypeCandidateSource;
exports.preserveAuthoredPrototypeSource = preserveAuthoredPrototypeSource;
var prototypeLocalRepair_js_1 = require("./prototypeLocalRepair.js");
var compileComponentsPrototype_ts_1 = require("../../web/src/compileComponentsPrototype.ts");
var prototypeDialogStructure_js_1 = require("../../web/src/prototypeDialogStructure.js");
var cssScopeRules_js_1 = require("./cssScopeRules.js");
var prototypeInlineVisibility_js_1 = require("./prototypeInlineVisibility.js");
/**
 * 原型 HTML 落库前消毒：还原 JSON 过转义，避免 class=\"screen\" 导致整站解析失败；
 * 并切掉 artifact 前大段英文思考文，避免 iframe 把说明刷成「预览」。
 */
var prototypeCssReachability_js_1 = require("./prototypeCssReachability.js");
var prototypeActionInteractions_js_1 = require("./prototypeActionInteractions.js");
var prototypeFreeStyleBaseline_js_1 = require("./prototypeFreeStyleBaseline.js");
var prototypeOverlayBaseline_js_1 = require("./prototypeOverlayBaseline.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeMenuDisplayOnly_js_1 = require("./prototypeMenuDisplayOnly.js");
var prototypeScriptQuoteRepair_js_1 = require("./prototypeScriptQuoteRepair.js");
var prototypeSanitize_ts_1 = require("../../web/src/prototypeSanitize.ts");
var prototypeSanitize_ts_2 = require("../../web/src/prototypeSanitize.ts");
Object.defineProperty(exports, "cleanPrototypeHtmlForPreview", { enumerable: true, get: function () { return prototypeSanitize_ts_2.cleanPrototypeHtmlForPreview; } });
Object.defineProperty(exports, "stripPrototypeLeadingProse", { enumerable: true, get: function () { return prototypeSanitize_ts_2.stripPrototypeLeadingProse; } });
Object.defineProperty(exports, "extractBestPrototypeHtmlFromMessyArtifact", { enumerable: true, get: function () { return prototypeSanitize_ts_2.extractBestPrototypeHtmlFromMessyArtifact; } });
function extractPrototypeFromEmbeddedJson(src) {
    var marker = '"prototype":"';
    var at = src.indexOf(marker);
    if (at < 0)
        return null;
    var i = at + marker.length;
    var out = "";
    while (i < src.length) {
        var ch = src[i];
        if (ch === "\\") {
            var n = src[i + 1];
            if (n === undefined)
                break;
            if (n === "n")
                out += "\n";
            else if (n === "r")
                out += "\r";
            else if (n === "t")
                out += "\t";
            else if (n === '"' || n === "\\" || n === "/")
                out += n;
            else if (n === "u" && /^[0-9a-fA-F]{4}/.test(src.slice(i + 2, i + 6))) {
                out += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16));
                i += 6;
                continue;
            }
            else
                out += n;
            i += 2;
            continue;
        }
        if (ch === '"')
            break;
        out += ch;
        i += 1;
    }
    if (!/<!DOCTYPE html|<html[\s>]|class=["']screen\b/i.test(out))
        return null;
    if ((out.match(/\b(?:class|id)=["']/g) || []).length < 3)
        return null;
    return out;
}
/**
 * 还原被 JSON.stringify 过的原型 HTML，或从误写入的快照 JSON 中抽出 prototype。
 */
function repairEscapedPrototypeHtml(html) {
    var src = String(html || "");
    if (!src)
        return src;
    // An HTML document may legitimately contain JSON examples. Never replace
    // the outer document with a nested snapshot's prototype. Truncated HTML
    // spliced with snapshot JSON is corruption, not an escaped document.
    var markerAt = src.indexOf('"prototype":"');
    if (markerAt >= 0 && /<!doctype\s+html|<html[\s>]/i.test(src.slice(0, markerAt))) {
        if (!/<\/html\s*>(?:\s|<!--[\s\S]*?-->)*$/i.test(src)) {
            throw new Error("原型内容损坏：HTML 中混入快照数据，已阻止自动覆盖。请从完整源码历史或分享版本恢复。");
        }
        return src;
    }
    var fromJson = extractPrototypeFromEmbeddedJson(src);
    if (fromJson)
        return fromJson;
    var escAttr = (src.match(/=\s*\\"/g) || []).length;
    var normalAttr = (src.match(/=\s*"/g) || []).length;
    if (escAttr < 8 || escAttr <= normalAttr)
        return src;
    var unescaped = "";
    try {
        unescaped = JSON.parse("\"".concat(src.replace(/\u2028|\u2029/g, ""), "\""));
    }
    catch (_a) {
        unescaped = src
            .replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) {
            return String.fromCharCode(parseInt(h, 16));
        })
            .replace(/\\n/g, "\n")
            .replace(/\\r/g, "\r")
            .replace(/\\t/g, "\t")
            .replace(/\\"/g, '"')
            .replace(/\\\//g, "/")
            .replace(/\\\\/g, "\\");
    }
    var nextClass = (unescaped.match(/class="/g) || []).length;
    if (nextClass >= 8 && nextClass > normalAttr)
        return unescaped;
    return src;
}
/**
 * AI/组件合并异常时，可能把同一批 CSS 规则反复追加进一个 style，最终膨胀到几十 MB。
 * 这里只删除字节完全相同的顶层规则，保留最后出现位置及层叠顺序，不改变正常层叠语义。
 */
function dedupeExactPrototypeCssRules(content) {
    return String(content || "").replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, function (full, open, css, close) {
        if (css.length < 256000)
            return full;
        return "".concat(open).concat((0, cssScopeRules_js_1.dedupeCssRuleBlocks)(css)).concat(close);
    });
}
/** 原型保存/读取时统一消毒 */
function sanitizePrototypeContent(content, options) {
    if (options === void 0) { options = {}; }
    if (!options.legacyPresentationRepair)
        return preserveAuthoredPrototypeSource(content);
    var repaired = repairEscapedPrototypeHtml(String(content || ""));
    // 顺序：修 onclick 漏码 → 菜单仅展示 → 稳定 id → 修脚本 → 补操作弹窗 → 去重弹窗 → 再修脚本 → 底线 CSS。
    return (0, prototypeOverlayBaseline_js_1.ensureOverlayPanelBaseline)((0, prototypeFreeStyleBaseline_js_1.ensureFreeNoStyleVisualBaseline)((0, prototypeScriptQuoteRepair_js_1.repairPrototypeScriptNestedQuotes)((0, prototypeActionInteractions_js_1.repairMisplacedAutoActionOverlays)((0, prototypeActionInteractions_js_1.dedupeSemanticPrototypeOverlays)((0, prototypeActionInteractions_js_1.ensureActionOverlayInteractions)((0, prototypeActionInteractions_js_1.repairMisplacedAutoActionOverlays)((0, prototypeScriptQuoteRepair_js_1.repairPrototypeScriptNestedQuotes)((0, prototypeSafety_js_1.ensureStablePrototypeSurfaceIds)((0, prototypeMenuDisplayOnly_js_1.ensurePrototypeMenusDisplayOnly)((0, prototypeScriptQuoteRepair_js_1.repairPrototypeOnclickInnerHtmlBleed)(dedupeExactPrototypeCssRules((0, prototypeCssReachability_js_1.pruneImpossiblePrototypeCss)((0, prototypeInlineVisibility_js_1.repairInlineSurfaceVisibility)((0, prototypeDialogStructure_js_1.repairDetachedPrototypePages)((0, prototypeDialogStructure_js_1.repairDetachedPrototypeDialogs)((0, prototypeSanitize_ts_1.cleanPrototypeHtmlForPreview)(repaired)))))))))))))))));
}
/** Validation must not manufacture page changes, CSS coverage or new dialogs.
 * Presentation enrichment remains in the save/preview pipeline, after acceptance.
 */
/** Legacy repair is an explicit system-component operation, never an AI default. */
function sanitizePrototypeCandidateSource(content, options) {
    if (options === void 0) { options = {}; }
    if (!options.legacyPresentationRepair)
        return (0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(content) ? (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)(content).html : preserveAuthoredPrototypeSource(content);
    if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(content))
        content = (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)(content).html;
    return (0, prototypeLocalRepair_js_1.repairPrototypeLocally)((0, prototypeScriptQuoteRepair_js_1.repairPrototypeScriptNestedQuotes)((0, prototypeSafety_js_1.ensureStablePrototypeSurfaceIds)((0, prototypeScriptQuoteRepair_js_1.repairPrototypeOnclickInnerHtmlBleed)(dedupeExactPrototypeCssRules((0, prototypeSanitize_ts_1.cleanPrototypeHtmlForPreview)(repairEscapedPrototypeHtml(String(content || ""))))))));
}
/** Decode the artifact envelope without rewriting valid business HTML/CSS/JS. */
function preserveAuthoredPrototypeSource(content) {
    var repaired = repairEscapedPrototypeHtml(String(content || ''));
    var fenced = repaired.match(/^\s*```(?:html|xml)?\s*\n([\s\S]*?)\n```\s*$/i);
    if (fenced)
        return fenced[1];
    return /^\s*</.test(repaired) ? repaired : (0, prototypeSanitize_ts_1.stripPrototypeLeadingProse)(repaired);
}
