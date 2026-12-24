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
exports.missingPrdSubsections = missingPrdSubsections;
var prdMerge_js_1 = require("./prdMerge.js");
/** Reject summary-only rewrites that silently drop existing page subsections. */
function missingPrdSubsections(existing, generated, titles) {
    var missing = [];
    var sections = function (chapter) { return __spreadArray([], chapter.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '').matchAll(/^###\s+(.+)$/gm), true).map(function (m) { return m[1].replace(/^\d+(?:[.．]\d+)*(?:[、.．]\s*|\s+)/, '').trim(); }); };
    for (var _i = 0, titles_1 = titles; _i < titles_1.length; _i++) {
        var title = titles_1[_i];
        var before = sections((0, prdMerge_js_1.extractGeneratedScopeChapter)(existing, title) || '');
        var after = new Set(sections((0, prdMerge_js_1.extractGeneratedScopeChapter)(generated, title) || ''));
        for (var _a = 0, before_1 = before; _a < before_1.length; _a++) {
            var heading = before_1[_a];
            if (!after.has(heading))
                missing.push("".concat(title, " / ").concat(heading));
        }
    }
    return missing;
}
