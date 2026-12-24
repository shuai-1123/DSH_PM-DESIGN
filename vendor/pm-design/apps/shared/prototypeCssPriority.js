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
exports.prioritizePrototypeComponentCss = prioritizePrototypeComponentCss;
var cssScopeRules_js_1 = require("./cssScopeRules.js");
var stateKey = function (selector) { return __spreadArray([], selector.matchAll(/:(?:hover|focus-visible|focus-within|focus|active|checked|disabled|enabled|target)\b|\.(?:show|active|open|visible|is-open|is-visible|is-active|current|selected|has-error)\b|\[(?:hidden|open)(?:[\s=\]])/g), true).map(function (m) { return m[0]; }).sort().join('|'); };
var selectorKey = function (selector) { return selector.replace(/\s+/g, ' ').trim(); };
/** Scoping a copied public rule must not promote it above explicit component
 * rules. Only byte-equivalent public copies are lowered; custom component rules,
 * unmatched interaction states and other components keep their precedence. */
function prioritizePrototypeComponentCss(source) {
    var blocks = __spreadArray([], source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true);
    if (!blocks.length)
        return source;
    var publicRules = new Set();
    var key = function (selector, context, body) { return JSON.stringify([selectorKey(selector), context, body.trim()]); };
    for (var _i = 0, blocks_1 = blocks; _i < blocks_1.length; _i++) {
        var block = blocks_1[_i];
        (0, cssScopeRules_js_1.mapCssRuleSelectors)(block[1], function (selector, context, body) {
            if (!selector.includes('#')) {
                publicRules.add(key(selector, context, body));
                // Surface isolation replaces `.app .screen...` with the stable root ID.
                // Remember that equivalent public selector too; it is still fallback CSS.
                var local = selector.replace(/^(?:(?:html|body)(?:\.[\w-]+)?\s*(?:>\s*)?)+/i, '');
                var screen_1 = local.match(/(?:^|[\s>+~])\.screen(?=[.#[:\s>+~]|$)/i);
                if (screen_1 && screen_1.index !== undefined)
                    publicRules.add(key(local.slice(screen_1.index + screen_1[0].length), context, body));
            }
            return selector;
        });
    }
    var scoped = function (selector, context, body) {
        var root = selector.match(/^#([^\s.#:[>+~()]+)(.*)$/s);
        if (!root)
            return null;
        var rest = root[2], global = rest.trim();
        return { id: root[1], rest: rest, copied: publicRules.has(key(global, context, body)) };
    };
    var explicitStates = new Set();
    for (var _a = 0, blocks_2 = blocks; _a < blocks_2.length; _a++) {
        var block = blocks_2[_a];
        (0, cssScopeRules_js_1.mapCssRuleSelectors)(block[1], function (selector, context, body) {
            var info = scoped(selector, context, body);
            if (info && !info.copied)
                explicitStates.add(JSON.stringify([info.id, stateKey(selector)]));
            return selector;
        });
    }
    return source.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, function (full, open, css, close) {
        var changed = false;
        var normalized = (0, cssScopeRules_js_1.mapCssRuleSelectors)(css, function (selector, context, body) {
            var info = scoped(selector, context, body);
            if (!(info === null || info === void 0 ? void 0 : info.copied) || !explicitStates.has(JSON.stringify([info.id, stateKey(selector)])))
                return selector;
            changed = true;
            return ":where(#".concat(info.id, ")").concat(info.rest);
        });
        return changed ? open + normalized + close : full;
    });
}
