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
exports.MAX_PROGRESSIVE_PREVIEW_BYTES = void 0;
exports.buildProgressivePrototypeDocument = buildProgressivePrototypeDocument;
exports.visibleProgressivePreview = visibleProgressivePreview;
var parse5_1 = require("parse5");
exports.MAX_PROGRESSIVE_PREVIEW_BYTES = 1024 * 1024;
var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var pages = function (n) { return !!attr(n, 'id') && (n.tagName === 'main' || /(^|\s)(screen|modal|drawer)(\s|$)/.test(attr(n, 'class')) || n.tagName === 'dialog' || attr(n, 'role') === 'dialog' || !!attr(n, 'data-screen') || !!attr(n, 'data-scope') || !!attr(n, 'data-scope-id') || attr(n, 'data-pm-surface-kind') === 'screen'); };
/** Preview copies only. Partial scripts, handlers and navigation never execute. */
function buildProgressivePrototypeDocument(source, options) {
    var _a, _b, _c, _d;
    if (options === void 0) { options = {}; }
    if (!source.trim() || source.length > exports.MAX_PROGRESSIVE_PREVIEW_BYTES)
        return null;
    var doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    var all = [];
    var collect = function (n) { var _a; all.push(n); (_a = n.childNodes) === null || _a === void 0 ? void 0 : _a.forEach(collect); };
    collect(doc);
    var body = all.find(function (n) { return n.tagName === 'body'; }), head = all.find(function (n) { return n.tagName === 'head'; });
    if (!body || !head)
        return null;
    var roots = all.filter(pages);
    var target = options.surfaceId ? roots.find(function (n) { return attr(n, 'id') === options.surfaceId; }) : undefined;
    var selected = target || (options.selectFirst ? roots[0] : undefined) || roots.find(function (n) { return !!options.scopeId && attr(n, 'data-scope-id') === options.scopeId; }) || roots.find(function (n) { return !!options.scopeTitle && attr(n, 'data-scope') === options.scopeTitle; });
    if ((options.surfaceId || options.scopeId || options.scopeTitle) && roots.length && !selected)
        return null;
    if (selected) {
        var _loop_1 = function (root) {
            var cur = selected;
            var ancestor = false;
            while (cur) {
                if (cur === root)
                    ancestor = true;
                cur = cur.parentNode;
            }
            if (!ancestor && root !== selected) {
                var cur_1 = root;
                var nested = false;
                while (cur_1) {
                    if (cur_1 === selected)
                        nested = true;
                    cur_1 = cur_1.parentNode;
                }
                if (!nested && root.parentNode)
                    root.parentNode.childNodes = (_a = root.parentNode.childNodes) === null || _a === void 0 ? void 0 : _a.filter(function (n) { return n !== root; });
            }
        };
        // Retain its ancestors (shared chrome/layout); remove sibling page roots.
        for (var _i = 0, roots_1 = roots; _i < roots_1.length; _i++) {
            var root = roots_1[_i];
            _loop_1(root);
        }
        selected.attrs = (selected.attrs || []).filter(function (a) { return !['hidden', 'inert', 'aria-hidden'].includes(a.name); });
        var classes = selected.attrs.find(function (a) { return a.name === 'class'; });
        if (classes) {
            if (!classes.value.split(/\s+/).includes('active'))
                classes.value += ' active';
        }
        else
            selected.attrs.push({ name: 'class', value: 'active' });
        var style = selected.attrs.find(function (a) { return a.name === 'style'; });
        if (style)
            style.value = style.value.replace(/(^|;)\s*display\s*:\s*none\s*(?:!important)?\s*(?=;|$)/gi, '$1');
        if (selected.tagName === 'dialog')
            selected.attrs.push({ name: 'open', value: '' });
        selected.attrs.push({ name: 'data-pm-progressive-target', value: '1' });
    }
    var forbidden = new Set(['script', 'iframe', 'frame', 'object', 'embed', 'base', 'template', 'noscript']);
    var clean = function (n) {
        var _a, _b, _c;
        n.attrs = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.filter(function (a) { return !/^on/i.test(a.name) && !['srcdoc', 'action', 'formaction', 'target', 'autofocus'].includes(a.name) && !(a.name === 'href' && n.tagName !== 'link') && !/^(?:javascript|vbscript):/i.test(a.value.trim()); });
        n.childNodes = (_b = n.childNodes) === null || _b === void 0 ? void 0 : _b.filter(function (child) { var _a; return !forbidden.has(child.tagName || '') && !(child.tagName === 'style' && !((_a = child.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.endTag)) && !(child.tagName === 'meta' && !!attr(child, 'http-equiv')) && !(child.tagName === 'link' && attr(child, 'rel') !== 'stylesheet'); });
        (_c = n.childNodes) === null || _c === void 0 ? void 0 : _c.forEach(clean);
    };
    clean(doc);
    var substance = function (n) { var _a, _b; return /(^|\s)pm-ui-card(\s|$)/.test(attr(n, 'class')) || (n.nodeName === '#text' && !!((_a = n.value) === null || _a === void 0 ? void 0 : _a.trim())) || ['input', 'button', 'img', 'table', 'svg', 'canvas', 'select', 'textarea'].includes(n.tagName || '') || !!((_b = n.childNodes) === null || _b === void 0 ? void 0 : _b.some(function (child) { return child.tagName !== 'style' && substance(child); })); };
    if (!substance(selected || body))
        return null;
    var csp = "default-src 'none'; style-src 'unsafe-inline' https: http:; img-src data: blob: https: http:; font-src data: https: http:; script-src 'none'; connect-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'none'";
    var guards = (0, parse5_1.parse)("<html><head><meta http-equiv=\"Content-Security-Policy\" content=\"".concat(csp, "\"><style>[data-pm-progressive-target]{visibility:visible!important;opacity:1!important}body{margin:0}*,*::before,*::after{animation:none!important;transition:none!important}</style></head></html>"));
    var guardHead = (_d = (_c = (_b = guards.childNodes) === null || _b === void 0 ? void 0 : _b.find(function (n) { return n.tagName === 'html'; })) === null || _c === void 0 ? void 0 : _c.childNodes) === null || _d === void 0 ? void 0 : _d.find(function (n) { return n.tagName === 'head'; });
    head.childNodes = __spreadArray(__spreadArray([], ((guardHead === null || guardHead === void 0 ? void 0 : guardHead.childNodes) || []), true), (head.childNodes || []), true);
    return (0, parse5_1.serialize)(doc);
}
function visibleProgressivePreview(preview, context) {
    return !!preview && !context.hasExistingPrototype && !context.viewingHistory && preview.baseRevision === context.revision && ((!!preview.scopeId && preview.scopeId === context.scopeId) || (!preview.scopeId && !!preview.surfaceId && preview.surfaceId === context.surfaceId) || (!preview.scopeId && !preview.surfaceId && !context.scopeId && !context.surfaceId));
}
