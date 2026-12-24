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
exports.interactionText = exports.interactionAttr = void 0;
exports.interactionDocument = interactionDocument;
exports.interactionIssueMessage = interactionIssueMessage;
var prototypePages_js_1 = require("../../shared/prototypePages.js");
var parse5_1 = require("parse5");
var interactionAttr = function (node, key) { var _a, _b; return ((_b = (_a = node === null || node === void 0 ? void 0 : node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
exports.interactionAttr = interactionAttr;
var interactionText = function (node) { return node.nodeName === '#text' ? node.value : ['script', 'style', 'template'].includes(node.tagName) ? '' : (node.childNodes || []).map(exports.interactionText).join(''); };
exports.interactionText = interactionText;
var clean = function (s) { return s.replace(/\s+/g, ' ').trim(); };
var isSurface = function (n) { return !!(0, exports.interactionAttr)(n, 'id') && (/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test((0, exports.interactionAttr)(n, 'class')) || (0, exports.interactionAttr)(n, 'role') === 'dialog' || !!(0, exports.interactionAttr)(n, 'data-parent-screen')); };
/** Shared by source checks and browser checks. Ownership never crosses an unrelated scope. */
function interactionDocument(html) {
    var nodes = [];
    var visit = function (n) { if (['script', 'style', 'template'].includes(n.tagName))
        return; nodes.push(n); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        visit(c);
    } };
    visit((0, parse5_1.parse)(html));
    var byId = new Map(nodes.filter(function (n) { return (0, exports.interactionAttr)(n, 'id'); }).map(function (n) { return [(0, exports.interactionAttr)(n, 'id'), n]; }));
    var owner = function (n) { for (var p = n; p; p = p.parentNode)
        if (isSurface(p))
            return p; };
    var scope = function (n) { for (var p = n; p; p = p.parentNode) {
        var value = (0, exports.interactionAttr)(p, 'data-scope');
        if (value)
            return value;
    } return ''; };
    var surfaces = nodes.filter(isSurface);
    var pageModel = (0, prototypePages_js_1.parsePrototypePages)(html);
    var ownedIds = function (id) { return new Set(id ? (0, prototypePages_js_1.ownedPrototypePageIds)(pageModel, id) : pageModel.pages.map(function (page) { return page.id; })); };
    var names = function (n) { var labelled = (0, exports.interactionAttr)(n, 'aria-labelledby').split(/\s+/).map(function (id) { return (0, exports.interactionText)(byId.get(id) || {}); }).join(' '); var associated = nodes.filter(function (l) { return l.tagName === 'label' && (0, exports.interactionAttr)(l, 'for') === (0, exports.interactionAttr)(n, 'id') && (0, exports.interactionAttr)(n, 'id'); }).map(exports.interactionText).join(' '); var wrapping = ''; for (var p = n.parentNode; p; p = p.parentNode)
        if (p.tagName === 'label') {
            wrapping = (0, exports.interactionText)(p);
            break;
        } return __spreadArray([], new Set([(0, exports.interactionAttr)(n, 'aria-label'), labelled, associated, wrapping, (0, exports.interactionText)(n), (0, exports.interactionAttr)(n, 'placeholder'), (0, exports.interactionAttr)(n, 'name'), (0, exports.interactionAttr)(n, 'title')].map(clean).filter(Boolean)), true); };
    var path = function (n) { var _a, _b; var parts = []; var _loop_1 = function (p) {
        var siblings = ((_b = (_a = p.parentNode) === null || _a === void 0 ? void 0 : _a.childNodes) === null || _b === void 0 ? void 0 : _b.filter(function (s) { return s.tagName === p.tagName; })) || [p];
        parts.unshift(p.tagName + ':nth-of-type(' + (siblings.indexOf(p) + 1) + ')');
    }; for (var p = n; p === null || p === void 0 ? void 0 : p.tagName; p = p.parentNode) {
        _loop_1(p);
    } return parts.join(' > '); };
    var controls = function (ref) {
        var allowed = ownedIds(ref.surfaceId), root = ref.surfaceId ? byId.get(ref.surfaceId) : undefined;
        if (ref.surfaceId && !root)
            return [];
        return nodes.filter(function (n) {
            if (!n.tagName)
                return false;
            var owning = owner(n);
            var inRoot = root && (n === root || (function () { for (var p = n.parentNode; p; p = p.parentNode)
                if (p === root)
                    return true; return false; })());
            if (ref.surfaceId && !(owning ? allowed.has((0, exports.interactionAttr)(owning, 'id')) : inRoot))
                return false;
            if (ref.triggerId)
                return (0, exports.interactionAttr)(n, 'id') === ref.triggerId;
            if (!__spreadArray(['button', 'a', 'input', 'select', 'textarea'], (ref.event === 'submit' ? ['form'] : []), true).includes(n.tagName) && (0, exports.interactionAttr)(n, 'role') !== 'button' && !(0, exports.interactionAttr)(n, 'onclick'))
                return false;
            return names(n).includes(clean(ref.label));
        }).map(function (n) { return ({ id: (0, exports.interactionAttr)(n, 'id'), path: path(n), names: names(n), binding: (0, exports.interactionAttr)(n, 'on' + (ref.event || 'click')) || (0, exports.interactionAttr)(n, 'href'), targetId: (0, exports.interactionAttr)(n, 'data-pm-target') || (0, exports.interactionAttr)(n, 'aria-controls') }); });
    };
    return { nodes: nodes, byId: byId, ownedIds: ownedIds, controls: controls };
}
function interactionIssueMessage(issue) { return "[".concat(issue.code, "] ").concat(issue.outcome === 'unverifiable' ? '交互定位未确认' : '本轮交互验收失败', "\uFF1A").concat(issue.reason, "\uFF08\u9875\u9762=").concat(issue.surfaceId || '完整原型', "\uFF1B\u64CD\u4F5C=").concat(issue.label, "\uFF09"); }
