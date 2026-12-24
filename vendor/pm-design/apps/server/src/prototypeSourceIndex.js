"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
exports.buildPrototypeSourceIndex = buildPrototypeSourceIndex;
var prototypePages_js_1 = require("../../shared/prototypePages.js");
var node_crypto_1 = require("node:crypto");
var parse5_1 = require("parse5");
var prototypeInteractionTargets_js_1 = require("./prototypeInteractionTargets.js");
var cached = new Map();
/** An index, never a replacement for the complete editable file or its dependencies. */
function buildPrototypeSourceIndex(html, ids, scopes, revision) {
    var sourceDigest = (0, node_crypto_1.createHash)('sha256').update(html).digest('hex');
    var key = sourceDigest + JSON.stringify([ids, scopes, revision]);
    var prior = cached.get(key);
    if (prior)
        return prior;
    var starts = [0];
    for (var i = 0; i < html.length; i++)
        if (html[i] === '\n')
            starts.push(i + 1);
    var line = function (offset) { var lo = 0, hi = starts.length; while (lo + 1 < hi) {
        var mid = (lo + hi) >> 1;
        if (starts[mid] <= offset)
            lo = mid;
        else
            hi = mid;
    } return lo + 1; };
    var document = (0, prototypeInteractionTargets_js_1.interactionDocument)(html);
    var initial = ids.length ? ids : document.nodes.filter(function (n) { return (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id') && scopes.includes((0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'data-scope')); }).map(function (n) { return (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id'); });
    var allowed = new Set(initial.flatMap(function (id) { return __spreadArray([], document.ownedIds(id), true); }));
    var selectors = new Set(), dependencyText = [];
    var entries = [], dependencies = [];
    var root = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    function visit(n, owner) {
        if (owner === void 0) { owner = ''; }
        var isSurface = /(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test((0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'class')) || (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'role') === 'dialog' || !!(0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'data-parent-screen');
        if (isSurface && (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id'))
            owner = (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id');
        if (allowed.has(owner)) {
            if ((0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id'))
                selectors.add('#' + (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id'));
            for (var _i = 0, _a = (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'class').split(/\s+/).filter(Boolean); _i < _a.length; _i++) {
                var c = _a[_i];
                selectors.add('.' + c);
            }
        }
        var loc = n.sourceCodeLocation;
        var handlers = (n.attrs || []).filter(function (a) { return /^on/.test(a.name); }).map(function (a) { return a.value; });
        if (loc && allowed.has(owner) && (!['script', 'style'].includes(n.tagName)) &&
            ((0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id') || (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'data-pm-node-id') || ['th', 'tbody', 'label', 'button', 'input', 'select', 'textarea'].includes(n.tagName))) {
            entries.push({ id: (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'id'), nodeId: (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'data-pm-node-id'), tag: n.tagName,
                label: ((0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'aria-label') || (0, prototypeInteractionTargets_js_1.interactionAttr)(n, 'placeholder') || (['th', 'label', 'button'].includes(n.tagName) ? (0, prototypeInteractionTargets_js_1.interactionText)(n) : '')).replace(/\s+/g, ' ').trim().slice(0, 100),
                start: line(loc.startOffset), end: line(loc.endOffset), handlers: handlers });
        }
        if (loc && ['script', 'style'].includes(n.tagName)) {
            var value = (n.childNodes || []).map(function (c) { return c.value || ''; }).join('');
            var symbols = n.tagName === 'script' ? __spreadArray([], value.matchAll(/\b(?:function\s+|(?:const|let|var)\s+)([\w$]+)\s*(?:\(|=)/g), true).map(function (m) { return m[1]; }) : [];
            dependencyText.push(value);
            dependencies.push({ kind: n.tagName, start: line(loc.startOffset), end: line(loc.endOffset), symbols: __spreadArray([], new Set(symbols), true), priority: 'shared; read if needed' });
        }
        if (!['script', 'style', 'template'].includes(n.tagName))
            for (var _b = 0, _c = n.childNodes || []; _b < _c.length; _b++) {
                var c = _c[_b];
                visit(c, owner);
            }
    }
    visit(root);
    var used = entries.flatMap(function (e) { return e.handlers; }).join('\n');
    var _loop_1 = function (index, dependency) {
        if (dependency.symbols.some(function (name) { return used.includes(name); }))
            dependency.priority = 'direct handler dependency; read with target';
        else if (dependency.kind === 'style' && __spreadArray([], selectors, true).some(function (selector) { return dependencyText[index].includes(selector); }))
            dependency.priority = 'target selector dependency; read with target';
    };
    for (var _i = 0, _a = dependencies.entries(); _i < _a.length; _i++) {
        var _b = _a[_i], index = _b[0], dependency = _b[1];
        _loop_1(index, dependency);
    }
    var important = entries.filter(function (e) { return e.id || e.handlers.length || ['th', 'tbody', 'label', 'input', 'select', 'textarea', 'button'].includes(e.tag); });
    var result = JSON.stringify({ baseRevision: revision, sourceDigest: sourceDigest, totalLines: starts.length,
        dynamicPages: (0, prototypePages_js_1.parsePrototypePages)(html).pages.filter(function (page) { var _a; return ((_a = page.auto) === null || _a === void 0 ? void 0 : _a.dynamic) && (!ids.length || ids.includes(page.id)); }).map(function (page) { return ({ id: page.id, title: page.title, functionName: page.auto.ref.functionName, start: page.auto.ref.start, end: page.auto.ref.end, parentId: page.parentId }); }),
        targets: important.slice(0, 64).map(function (e) { return (__assign(__assign({}, e), { label: e.label.slice(0, 60), handlers: __spreadArray([], new Set(e.handlers.flatMap(function (h) { return __spreadArray([], h.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g), true).map(function (m) { return m[1]; }); })), true).slice(0, 16) })); }), indexedTargets: Math.min(64, important.length), totalTargets: important.length, dependencies: dependencies.map(function (d) { return (__assign(__assign({}, d), { symbols: __spreadArray(__spreadArray([], d.symbols.filter(function (name) { return used.includes(name); }), true), d.symbols.filter(function (name) { return !used.includes(name); }), true).slice(0, 24) })); }),
        guidance: 'Start with target ranges and direct handler dependencies. Full prototype.html remains available; read more whenever dependencies require it. Index refers to the base version; re-locate after edits. This index is partial; the file and task remain complete. For one-line source, locate by IDs instead of dumping the entire line.' });
    cached.set(key, result);
    if (cached.size > 8)
        cached.delete(cached.keys().next().value);
    return result;
}
