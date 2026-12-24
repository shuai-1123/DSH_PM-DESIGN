"use strict";
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pruneImpossiblePrototypeCss = pruneImpossiblePrototypeCss;
var cssScopeRules_js_1 = require("./cssScopeRules.js");
/** Remove only selectors that cannot match: conflicting IDs on one element.
 * Keep descendant selectors: scripts may legitimately reparent elements.
 * Repeated scope merges used to prefix unrelated screen IDs onto existing CSS. */
function pruneImpossiblePrototypeCss(html) {
    var styles = __spreadArray([], html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true);
    if (styles.reduce(function (n, m) { return n + m[1].length; }, 0) < 256000)
        return html;
    var withoutStyles = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
    var knownIds = new Set();
    for (var _i = 0, _a = [
        /\bid\s*=\s*["']([^"']+)["']/gi,
        /\.id\s*=\s*["']([^"']+)["']/g,
        /setAttribute\(\s*["']id["']\s*,\s*["']([^"']+)["']/g,
        /getElementById\(\s*["']([^"']+)["']/g,
    ]; _i < _a.length; _i++) {
        var pattern = _a[_i];
        for (var _b = 0, _c = withoutStyles.matchAll(pattern); _b < _c.length; _b++) {
            var match = _c[_b];
            knownIds.add(match[1]);
        }
    }
    var inspect = function (selector) {
        // Escaped identifiers need a full CSS parser. Preserve them conservatively.
        if (selector.includes("\\"))
            return { impossible: false, ids: [] };
        var plain = selector.replace(/\/\*[\s\S]*?\*\//g, " ");
        var quote = "", brackets = 0, functions = 0, compoundId = "";
        var ident = /[\p{L}\p{N}_-]/u;
        var ids = [];
        for (var i = 0; i < plain.length; i++) {
            var ch = plain[i];
            if (quote) {
                if (ch === quote)
                    quote = "";
                continue;
            }
            if (ch === '"' || ch === "'") {
                quote = ch;
                continue;
            }
            if (ch === "[") {
                brackets++;
                continue;
            }
            if (ch === "]" && brackets) {
                brackets--;
                continue;
            }
            if (brackets)
                continue;
            if (ch === "(") {
                functions++;
                continue;
            }
            if (ch === ")" && functions) {
                functions--;
                continue;
            }
            // IDs inside :is/:not/:has are independent selector arguments. Outer
            // generated prefixes remain visible and can still be proven impossible.
            if (functions)
                continue;
            if (/\s/.test(ch) || ch === ">" || ch === "+" || ch === "~") {
                compoundId = "";
                continue;
            }
            if (ch !== "#")
                continue;
            var end = i + 1;
            while (end < plain.length && ident.test(plain[end]))
                end++;
            var id = plain.slice(i + 1, end);
            if (!id)
                continue;
            ids.push(id);
            if (compoundId && compoundId !== id)
                return { impossible: true, ids: ids };
            compoundId = id;
            i = end - 1;
        }
        return { impossible: false, ids: ids };
    };
    return html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, function (full, open, css, close) {
        if (css.length < 256000)
            return full;
        var next = (0, cssScopeRules_js_1.mapCssRuleSelectors)(css, function (selector) {
            var result = inspect(selector);
            if (result.impossible)
                return "";
            // A selector constrained by a static ID absent from markup and every
            // ID-producing script can never match this self-contained prototype.
            if (result.ids.some(function (id) { return !knownIds.has(id); }))
                return "";
            return selector;
        });
        return "".concat(open).concat(next).concat(close);
    });
}
