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
exports.repairPrototypeClosingTags = repairPrototypeClosingTags;
exports.repairPrototypeLocally = repairPrototypeLocally;
var parse5_1 = require("parse5");
var scopeBuilder_ts_1 = require("../../web/src/scopeBuilder.ts");
var VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
var OPTIONAL = new Set(['html', 'head', 'body', 'p', 'li', 'dt', 'dd', 'rt', 'rp', 'optgroup', 'option', 'colgroup', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th']);
/** Insert only end tags already implied by the HTML parser. Preserve source bytes and never guess raw script/style boundaries. */
function repairPrototypeClosingTags(source) {
    var root = (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true });
    var edits = [];
    var unsafe = false;
    var walk = function (node, depth) {
        var loc = node.sourceCodeLocation, tag = node.tagName;
        if ((loc === null || loc === void 0 ? void 0 : loc.startTag) && !loc.endTag && tag && node.namespaceURI === 'http://www.w3.org/1999/xhtml' && !VOID.has(tag) && !OPTIONAL.has(tag)) {
            if (['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'plaintext'].includes(tag))
                unsafe = true;
            else if (loc.endOffset >= loc.startTag.endOffset)
                edits.push({ at: loc.endOffset, depth: depth, tag: tag });
        }
        for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            walk(child, depth + 1);
        }
        // Template content is inert and can contain fragments intentionally; leave it untouched.
    };
    walk(root, 0);
    if (unsafe || edits.length > 100)
        return source;
    var grouped = new Map();
    for (var _i = 0, edits_1 = edits; _i < edits_1.length; _i++) {
        var edit = edits_1[_i];
        grouped.set(edit.at, __spreadArray(__spreadArray([], (grouped.get(edit.at) || []), true), [edit], false));
    }
    var result = source;
    for (var _a = 0, _b = __spreadArray([], grouped, true).sort(function (a, b) { return b[0] - a[0]; }); _a < _b.length; _a++) {
        var _c = _b[_a], at = _c[0], group = _c[1];
        result = result.slice(0, at) + group.sort(function (a, b) { return b.depth - a.depth; }).map(function (e) { return "</".concat(e.tag, ">"); }).join('') + result.slice(at);
    }
    return result;
}
function repairPrototypeLocally(source) { return (0, scopeBuilder_ts_1.repairMissingBoundSurfaceTargets)(repairPrototypeClosingTags(source)); }
