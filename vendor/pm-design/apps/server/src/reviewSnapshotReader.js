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
exports.readWindow = readWindow;
exports.createReviewSnapshotReader = createReviewSnapshotReader;
var parse5_1 = require("parse5");
var reviewPrototypeEvidence_js_1 = require("./reviewPrototypeEvidence.js");
var attr = function (n, key) { var _a; return ((_a = n.attrs.find(function (a) { return a.name === key; })) === null || _a === void 0 ? void 0 : _a.value) || ''; };
function readWindow(content, args) {
    var offset = args.offset === undefined ? 0 : args.offset, limit = args.limit === undefined ? 10000 : args.limit;
    if (!Number.isSafeInteger(offset) || Number(offset) < 0 || !Number.isSafeInteger(limit) || Number(limit) < 1 || Number(limit) > 20000)
        throw Error('读取范围无效，offset须为非负整数，limit为1到20000');
    var start = Number(offset);
    if (start > content.length)
        throw Error('读取位置超出材料范围');
    var end = Math.min(content.length, start + Number(limit));
    return { content: content.slice(start, end), offset: start, totalCharacters: content.length, nextOffset: end < content.length ? end : null, complete: end === content.length };
}
function createReviewSnapshotReader(materials) {
    var html = materials.prototype.content, doc = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true }), nodes = [];
    function walk(n) { if ('tagName' in n)
        nodes.push(n); if ('childNodes' in n)
        for (var _i = 0, _a = n.childNodes; _i < _a.length; _i++) {
            var c = _a[_i];
            walk(c);
        } }
    walk(doc);
    var elementText = function (node) { return node.childNodes.map(function (n) { return n.nodeName === '#text' ? n.value : ''; }).join(''); };
    var pageNodes = nodes.filter(function (n) { return attr(n, 'id') && (/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n, 'class')) || attr(n, 'role') === 'dialog'); });
    var overview = (0, reviewPrototypeEvidence_js_1.reviewPrototypeEvidence)(html);
    var pages = pageNodes.map(function (n) { var _a, _b; return ({ id: attr(n, 'id'), title: attr(n, 'data-title') || attr(n, 'data-scope') || attr(n, 'id'), kind: /(?:^|\s)screen(?:\s|$)/.test(attr(n, 'class')) ? 'screen' : 'overlay', parentPageId: attr(n, 'data-parent-screen') || attr(n, 'data-host-screen') || null, fields: ((_a = overview.pages.find(function (p) { return p.id === attr(n, 'id'); })) === null || _a === void 0 ? void 0 : _a.fields) || [], controls: ((_b = overview.pages.find(function (p) { return p.id === attr(n, 'id'); })) === null || _b === void 0 ? void 0 : _b.controls) || [] }); });
    var raw = function (node) { var loc = node.sourceCodeLocation; if (!loc)
        throw Error('页面源码位置不可用'); return html.slice(loc.startOffset, loc.endOffset); };
    var descendants = function (node) { var ids = new Set(); function visit(n) { if ('tagName' in n && attr(n, 'id'))
        ids.add(attr(n, 'id')); if ('childNodes' in n)
        for (var _i = 0, _a = n.childNodes; _i < _a.length; _i++) {
            var child = _a[_i];
            visit(child);
        } } visit(node); return ids; };
    return {
        list: function () { return { prototypeRevision: materials.prototype.revision, prdRevision: materials.prd.revision, pages: pages, scriptCount: overview.scriptCount, staticOnly: true }; },
        document: function (args) { if (args.kind !== 'prd' && args.kind !== 'requirements')
            throw Error('只能读取本轮PRD或需求背景'); return __assign({ kind: args.kind, revision: args.kind === 'prd' ? materials.prd.revision : undefined }, readWindow(args.kind === 'prd' ? materials.prd.content : materials.requirements || '', args)); },
        page: function (args) {
            var _a;
            if (typeof args.pageId !== 'string' || !['structure', 'scripts', 'styles'].includes(String(args.part)))
                throw Error('请提供本轮页面ID及structure/scripts/styles');
            var node = pageNodes.find(function (n) { return attr(n, 'id') === args.pageId; });
            if (!node)
                throw Error('页面不在本轮快照中');
            var title = attr(node, 'data-scope'), owned = pageNodes.filter(function (n) { return n !== node && (!(attr(n, 'class').split(/\s+/).includes('screen'))) && (attr(n, 'data-parent-screen') === args.pageId || title && attr(n, 'data-scope') === title); });
            var ids = new Set(__spreadArray(__spreadArray([], descendants(node), true), owned.flatMap(function (n) { return __spreadArray([], descendants(n), true); }), true));
            var content;
            if (args.part === 'structure')
                content = __spreadArray([raw(node)], owned.filter(function (n) { var parent = n.parentNode; while (parent) {
                    if (parent === node)
                        return false;
                    parent = 'parentNode' in parent ? parent.parentNode : null;
                } return true; }).map(raw), true).join('\n');
            else {
                var assets = nodes.filter(function (n) { return n.tagName === (args.part === 'scripts' ? 'script' : 'style'); });
                var relevant_1 = function (asset) { return __spreadArray([], ids, true).some(function (id) { return elementText(asset).includes(id); }); };
                // Related assets first; shared/delegated code remains readable through pagination.
                content = __spreadArray(__spreadArray([], assets.filter(relevant_1), true), assets.filter(function (n) { return !relevant_1(n); }), true).map(function (asset, index) { return "<!-- ".concat(args.part, " block ").concat(index + 1, " -->\n").concat(raw(asset)); }).join('\n');
            }
            return __assign({ pageId: args.pageId, title: (_a = pages.find(function (p) { return p.id === args.pageId; })) === null || _a === void 0 ? void 0 : _a.title, part: args.part, prototypeRevision: materials.prototype.revision, includesRelatedOverlays: args.part === 'structure' }, readWindow(content, args));
        }
    };
}
