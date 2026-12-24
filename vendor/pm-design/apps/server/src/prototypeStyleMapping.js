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
exports.annotatePrototypeStyleComponents = annotatePrototypeStyleComponents;
exports.resolvePrototypeStyleModules = resolvePrototypeStyleModules;
var parse5_1 = require("parse5");
var styleModules_js_1 = require("../../shared/styleModules.js");
var attr = function (n, k) { var _a, _b; return ((_b = (_a = n === null || n === void 0 ? void 0 : n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var surface = function (n) { return attr(n, 'class').split(/\s+/).find(function (c) { return ['screen', 'modal', 'drawer'].includes(c); }); };
var text = function (n) { return n.nodeName === '#text' ? n.value || '' : (n.childNodes || []).filter(function (c) { return !['script', 'style'].includes(c.tagName); }).map(text).join(' ').slice(0, 500); };
function role(n, owner) {
    var explicit = attr(n, 'data-pm-component');
    if ((0, styleModules_js_1.isStyleModule)(explicit))
        return explicit;
    var kind = surface(n), cls = attr(n, 'class');
    if (kind === 'drawer')
        return 'drawer';
    if (kind === 'modal') {
        var pending = __spreadArray([], (n.childNodes || []), true);
        var heading = void 0;
        while (pending.length) {
            var child = pending.shift();
            if (/^h[1-6]$/.test((child === null || child === void 0 ? void 0 : child.tagName) || '') || /\b(?:modal-header|modal-title|dialog-title)\b/.test(attr(child, 'class'))) {
                heading = child;
                break;
            }
            if (!['script', 'style'].includes(child === null || child === void 0 ? void 0 : child.tagName))
                pending.push.apply(pending, ((child === null || child === void 0 ? void 0 : child.childNodes) || []));
        }
        // Footer actions such as “确认保存” must not turn an edit form into a notice dialog.
        var label = attr(n, 'data-title') || attr(n, 'aria-label') || (heading ? text(heading).slice(0, 100) : '');
        return /删除|确认|警告|提示/.test(label) ? 'notice' : /详情|详细/.test(label) ? 'detail' : 'formDialog';
    }
    if (kind === 'screen')
        return /详情|详细/.test(attr(n, 'data-title')) ? 'detail' : 'foundation';
    if (n.tagName === 'table' || /\b(?:data-table|data-list)\b/.test(cls))
        return 'list';
    if (/\b(?:query|filter|search)(?:-form|-bar|-panel|-section|-area)?\b/i.test(cls))
        return 'query';
    if (n.tagName === 'nav' || n.tagName === 'aside' && !/overlay|drawer/.test(cls))
        return 'menu';
    if ((n.tagName === 'header' || /\b(?:topbar|top-bar|page-tabs)\b/.test(cls)) && (!owner || surface(owner) === 'screen'))
        return 'topbar';
    if (n.tagName === 'button' || /\b(?:toolbar|actions|action-bar)\b/.test(cls))
        return 'action';
    if (n.tagName === 'dl')
        return 'detail';
    return undefined;
}
function tree(html) {
    var root = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    var nodes = [];
    var walk = function (n, owner) {
        if (!n.tagName) {
            for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
                var c = _a[_i];
                walk(c, owner);
            }
            return;
        }
        if (['script', 'style', 'template'].includes(n.tagName))
            return;
        var own = surface(n) ? n : owner;
        nodes.push({ node: n, owner: own, role: role(n, own) });
        for (var _b = 0, _c = n.childNodes || []; _b < _c.length; _b++) {
            var c = _c[_b];
            walk(c, own);
        }
    };
    walk(root, null);
    return nodes;
}
/** Attribute-only patches preserve script bytes, CSS and unauthorized surfaces. */
function annotatePrototypeStyleComponents(html, allowed) {
    var _a, _b, _c;
    var nodes = tree(html), used = new Set(nodes.map(function (x) { return attr(x.node, 'id'); }).filter(Boolean));
    var edits = [];
    var seq = 0;
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var _d = nodes_1[_i], node = _d.node, owner = _d.owner, role_1 = _d.role;
        if (!role_1 || !owner || !((_a = node.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.startTag))
            continue;
        if (((_b = allowed === null || allowed === void 0 ? void 0 : allowed.surfaceIds) === null || _b === void 0 ? void 0 : _b.length) ? !allowed.surfaceIds.includes(attr(owner, 'id')) : ((_c = allowed === null || allowed === void 0 ? void 0 : allowed.scopes) === null || _c === void 0 ? void 0 : _c.length) ? !allowed.scopes.includes(attr(owner, 'data-scope')) : false)
            continue;
        var ownerId = attr(owner, 'id');
        if (!ownerId)
            continue;
        var attributes = {};
        if (!attr(node, 'data-pm-component'))
            attributes['data-pm-component'] = role_1;
        if (!attr(node, 'data-pm-owner'))
            attributes['data-pm-owner'] = ownerId;
        if (!attr(node, 'id')) {
            var id = void 0;
            do {
                id = ownerId + '--' + role_1 + '-' + (++seq);
            } while (used.has(id));
            used.add(id);
            attributes.id = id;
        }
        var added = Object.entries(attributes).map(function (_a) {
            var k = _a[0], v = _a[1];
            return " ".concat(k, "=\"").concat(v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), "\"");
        }).join('');
        if (added) {
            var at = node.sourceCodeLocation.startTag.endOffset - 1;
            if (html[at - 1] === '/')
                at--;
            edits.push({ at: at, text: added });
        }
    }
    for (var _e = 0, _f = edits.sort(function (a, b) { return b.at - a.at; }); _e < _f.length; _e++) {
        var edit = _f[_e];
        html = html.slice(0, edit.at) + edit.text + html.slice(edit.at);
    }
    return html;
}
function resolvePrototypeStyleModules(html, ids, description, scopes) {
    if (scopes === void 0) { scopes = []; }
    var nodes = tree(html);
    var selected = nodes.filter(function (x) { return ['id', 'data-pm-node-id', 'data-pm-block-id'].some(function (key) { return ids.includes(attr(x.node, key)); }) && (!scopes.length || scopes.includes(attr(x.owner, 'data-scope'))); });
    if (!ids.length || selected.length !== new Set(ids).size)
        return { modules: null, reason: '目标无法唯一匹配，保留完整样式', relatedIds: [] };
    var roots = selected.map(function (x) { return x.node; });
    var isWithin = function (n, r) {
        for (var p = n; p; p = p.parentNode)
            if (p === r)
                return true;
        return false;
    };
    var candidates = nodes.filter(function (x) { return roots.some(function (r) { return isWithin(x.node, r); }); });
    var relatedIds = __spreadArray([], new Set(candidates.map(function (x) { return attr(x.node, 'data-pm-target'); }).filter(Boolean)), true);
    var related = nodes.filter(function (x) { return relatedIds.includes(attr(x.node, 'id')) && (!scopes.length || scopes.includes(attr(x.owner, 'data-scope'))); });
    var available = new Set(__spreadArray(__spreadArray([], candidates, true), related, true).map(function (x) { return x.role; }).filter(Boolean));
    var required = selected.map(function (x) { return x.role; }).filter(function (r) { return r && r !== 'foundation'; });
    // A button inside a query/form inherits that component's override, not just generic button tokens.
    for (var _i = 0, selected_1 = selected; _i < selected_1.length; _i++) {
        var selectedNode = selected_1[_i];
        var _loop_1 = function (parent_1) {
            var ancestor = nodes.find(function (x) { return x.node === parent_1; });
            if (!ancestor)
                return "continue";
            if (ancestor.role && ancestor.role !== 'foundation')
                required.push(ancestor.role);
            if (surface(parent_1))
                return "break";
        };
        for (var parent_1 = selectedNode.node.parentNode; parent_1; parent_1 = parent_1.parentNode) {
            var state_1 = _loop_1(parent_1);
            if (state_1 === "break")
                break;
        }
    }
    var modules = __spreadArray([], new Set(__spreadArray(__spreadArray([], required, true), available, true)), true);
    if (!modules.length || modules.every(function (r) { return r === 'foundation'; }))
        return { modules: null, reason: '组件用途不明确，保留完整样式', relatedIds: relatedIds };
    return { modules: modules, reason: '依据授权稳定 ID、组件标记和关联目标提供样式，由 AI 判断适用定义', relatedIds: relatedIds };
}
