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
exports.ownedPrototypePageIds = void 0;
exports.parsePrototypePages = parsePrototypePages;
exports.removeOwnedPrototypePageCode = removeOwnedPrototypePageCode;
var prototypeAutoPageIndex_1 = require("./prototypeAutoPageIndex");
var prototypeDynamicPageDeletion_1 = require("./prototypeDynamicPageDeletion");
var parse5_1 = require("parse5");
var prototypePageRules_1 = require("./prototypePageRules");
var prototypePageRules_2 = require("./prototypePageRules");
Object.defineProperty(exports, "ownedPrototypePageIds", { enumerable: true, get: function () { return prototypePageRules_2.ownedPrototypePageIds; } });
var cache = new Map();
/** Read only: source offsets refer to exact original bytes, never serialize business HTML. */
function parsePrototypePages(source) {
    source = String(source || '');
    var previous = cache.get(source);
    if (previous)
        return structuredClone(previous);
    var root = /(?:<!doctype\s+html|<html\b)/i.test(source) ? (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true }) : (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true });
    var nodes = [];
    var text = function (node) { return node.nodeName === '#text' ? node.value || '' : (node.childNodes || []).map(text).join(''); };
    var visit = function (n, parent, inNav) { var _a, _b; var tag = String(n.tagName || '').toLowerCase(); if (['script', 'style', 'template', 'textarea', 'title'].includes(tag))
        return; var index = parent; if (tag) {
        index = nodes.length;
        var loc = n.sourceCodeLocation;
        nodes.push({ tag: tag, attrs: Object.fromEntries((n.attrs || []).map(function (a) { return [a.name, a.value]; })), parent: parent, start: (_a = loc === null || loc === void 0 ? void 0 : loc.startOffset) !== null && _a !== void 0 ? _a : -1, end: (_b = loc === null || loc === void 0 ? void 0 : loc.endOffset) !== null && _b !== void 0 ? _b : -1, text: /^h[1-4]$/.test(tag) || (n.attrs || []).some(function (a) { return a.name === 'class' && /(?:^|\s)(?:modal|drawer)-title(?:\s|$)/.test(a.value); }) ? text(n).replace(/\s+/g, ' ').trim() : undefined, inNav: inNav || tag === 'nav' });
    } for (var _i = 0, _c = n.childNodes || []; _i < _c.length; _i++) {
        var child = _c[_i];
        visit(child, index, inNav || tag === 'nav');
    } };
    visit(root, -1, false);
    var result = (0, prototypePageRules_1.buildPrototypePageModel)(nodes);
    var discovered = (0, prototypeAutoPageIndex_1.discoverPrototypeAutoPages)(source);
    var _loop_1 = function (entry) {
        if (result.pages.some(function (page) { return page.id === entry.id; })) {
            if (!entry.dynamic)
                return "continue";
            result.issues.push({ code: 'duplicate-page-id', id: entry.id });
        }
        var parent_1 = discovered.find(function (p) { return p.id === entry.parentId; });
        result.pages.push({ id: entry.id, kind: entry.kind || 'screen', scope: (parent_1 === null || parent_1 === void 0 ? void 0 : parent_1.title) || entry.title, scopeId: '', title: entry.title, label: entry.title, platform: entry.platform, parentId: entry.parentId, embedded: false, root: !entry.parentId, shared: false, nodeIndex: -1, start: entry.ref.start, end: entry.ref.end, auto: entry });
    };
    for (var _i = 0, discovered_1 = discovered; _i < discovered_1.length; _i++) {
        var entry = discovered_1[_i];
        _loop_1(entry);
    }
    result.pages.sort(function (a, b) { return a.start - b.start; });
    if (source.length <= 4000000) {
        while (cache.size >= 3)
            cache.delete(cache.keys().next().value);
        cache.set(source, structuredClone(result));
    }
    return result;
}
function removeOwnedPrototypePageCode(source, rootId, scopeId) {
    var _a, _b;
    if (scopeId === void 0) { scopeId = ''; }
    var model = parsePrototypePages(source);
    var matches = model.pages.filter(function (p) { return p.id === rootId; });
    if (matches.length !== 1)
        throw new Error(matches.length ? '页面 ID 重复，不能确定删除目标' : '未找到待删除页面');
    var rootPage = matches[0];
    if (rootPage.auto && !rootPage.auto.dynamic) {
        var stamped = (0, prototypeAutoPageIndex_1.indexUnmarkedPrototypeSource)(source);
        if (stamped !== source)
            return removeOwnedPrototypePageCode(stamped, rootId, scopeId);
    }
    scopeId = scopeId || rootPage.scopeId;
    var ids = new Set((0, prototypePageRules_1.ownedPrototypePageIds)(model, rootId, scopeId, true));
    if ((_a = rootPage.auto) === null || _a === void 0 ? void 0 : _a.dynamic)
        return { content: (0, prototypeDynamicPageDeletion_1.removeDynamicPrototypePages)(source, model.pages.filter(function (p) { var _a; return ids.has(p.id) && ((_a = p.auto) === null || _a === void 0 ? void 0 : _a.dynamic); }).map(function (p) { return p.auto; })), ownedIds: __spreadArray([], ids, true) };
    var doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    var nodes = [];
    var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var visit = function (n) { if (n.tagName)
        nodes.push(n); if (!['script', 'style', 'template'].includes(n.tagName))
        for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            visit(child);
        } };
    visit(doc);
    var owned = new Set();
    var changed = true;
    while (changed) {
        changed = false;
        var _loop_2 = function (n) {
            if (owned.has(n))
                return "continue";
            var id = attr(n, 'id'), explicit = attr(n, 'data-scope-id');
            if (explicit && scopeId && explicit !== scopeId)
                return "continue";
            var owners = ['data-pm-owner', 'data-pm-library-owner', 'data-pm-canvas-owner', 'data-parent-screen', 'data-host-screen'].map(function (k) { return attr(n, k); }).filter(Boolean);
            var shared = model.pages.some(function (p) { return p.id === id && p.shared; });
            var nonOwnedPage = model.pages.some(function (p) { return p.id === id; }) && !ids.has(id);
            if (shared || nonOwnedPage)
                return "continue";
            if (ids.has(id) || scopeId && explicit === scopeId || owned.has(n.parentNode) || owners.some(function (owner) { return ids.has(owner); }) || id && __spreadArray([], ids, true).some(function (owner) { return [owner + 'Overlay', owner + 'Backdrop', owner + '-overlay', owner + '_overlay'].includes(id); })) {
                owned.add(n);
                if (id)
                    ids.add(id);
                changed = true;
            }
        };
        for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
            var n = nodes_1[_i];
            _loop_2(n);
        }
    }
    var edits = nodes.filter(function (n) { return owned.has(n) && !owned.has(n.parentNode); }).map(function (n) { return n.sourceCodeLocation; }).filter(Boolean).sort(function (a, b) { return b.startOffset - a.startOffset; });
    var content = source;
    var _loop_3 = function (loc) {
        // Independently scoped pages can be physically nested in legacy markup.
        // Preserve their exact source by lifting them out of the removed owner.
        var protectedPages = model.pages.filter(function (p) { return p.id && !ids.has(p.id) && p.start > loc.startOffset && p.end <= loc.endOffset; });
        var preserved = protectedPages.filter(function (p) { return !protectedPages.some(function (parent) { return parent.start < p.start && parent.end >= p.end; }); }).map(function (p) { return source.slice(p.start, p.end); }).join('');
        content = content.slice(0, loc.startOffset) + preserved + content.slice(loc.endOffset);
    };
    for (var _c = 0, edits_1 = edits; _c < edits_1.length; _c++) {
        var loc = edits_1[_c];
        _loop_3(loc);
    }
    content = (0, prototypeDynamicPageDeletion_1.removeDeletedStaticPageNavigation)(content, __spreadArray([], ids, true), (_b = model.pages.find(function (p) { return p.root && p.kind === 'screen' && !ids.has(p.id); })) === null || _b === void 0 ? void 0 : _b.id);
    return { content: content, ownedIds: __spreadArray([], ids, true) };
}
