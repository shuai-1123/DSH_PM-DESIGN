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
var node_fs_1 = require("node:fs");
var parse5_1 = require("parse5");
var cssScopeRules_js_1 = require("../cssScopeRules.js");
var original = JSON.parse(node_fs_1.default.readFileSync('/tmp/crm-prototype-before-repair.json', 'utf8'));
var html = original.document.content;
var ids = new Set();
var scripts = [];
function visit(node) {
    for (var _i = 0, _a = node.attrs || []; _i < _a.length; _i++) {
        var attr = _a[_i];
        if (attr.name === 'id')
            ids.add(attr.value);
    }
    if (node.tagName === 'script')
        scripts.push((node.childNodes || []).map(function (n) { return n.value || ''; }).join(''));
    for (var _b = 0, _c = node.childNodes || []; _b < _c.length; _b++) {
        var child = _c[_b];
        visit(child);
    }
    if (node.content)
        visit(node.content);
}
visit((0, parse5_1.parse)(html));
var js = scripts.join('\n');
var removed = 0;
var missing = new Set();
var content = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, function (_, open, css, close) {
    // Keep complex selectors unchanged; only remove stale generated component scopes.
    return open + (0, cssScopeRules_js_1.mapCssRuleSelectors)(css, function (selector) {
        if (/\\/.test(selector))
            return selector;
        var plain = selector.replace(/\[[^\]]*\]/g, '');
        while (/\([^()]*\)/.test(plain))
            plain = plain.replace(/\([^()]*\)/g, '');
        if (/[()]/.test(plain))
            return selector;
        var scopedIds = __spreadArray([], plain.matchAll(/#([\p{L}\p{N}_-]+)/gu), true).map(function (m) { return m[1]; });
        var stale = scopedIds.find(function (id) { return /^(lib-|pm-)/.test(id) && !ids.has(id) && !js.includes(id); });
        if (!stale)
            return selector;
        missing.add(stale);
        removed++;
        return '';
    }) + close;
});
var strip = function (s) { return s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>'); };
if (strip(content) !== strip(html))
    throw Error('Non-CSS content changed');
node_fs_1.default.writeFileSync('../../output/crm-performance-repair/before.json', JSON.stringify(original));
node_fs_1.default.writeFileSync('../../output/crm-performance-repair/candidate.html', content);
node_fs_1.default.writeFileSync('../../output/crm-performance-repair/report.json', JSON.stringify({ revision: original.document.revision, before: html.length, after: content.length, removedSelectors: removed, staleScopeIds: __spreadArray([], missing, true), nonCssUnchanged: true }, null, 2));
console.log({ before: html.length, after: content.length, removedSelectors: removed, staleScopeIds: missing.size });
