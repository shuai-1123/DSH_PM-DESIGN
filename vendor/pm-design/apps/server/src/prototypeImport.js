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
exports.prepareImportedPrototype = prepareImportedPrototype;
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var prototypeStyleMapping_js_1 = require("./prototypeStyleMapping.js");
var parse5_1 = require("parse5");
var node_vm_1 = require("node:vm");
var prototypeSource_js_1 = require("./prototypeSource.js");
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var get = function (n, k) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var put = function (n, k, v) { n.attrs || (n.attrs = []); var a = n.attrs.find(function (a) { return a.name === k; }); if (a)
    a.value = v;
else
    n.attrs.push({ name: k, value: v }); };
/** Import-only preparation. Resolve ownership from explicit bindings or DOM
 * containment, never from the fact that a project happens to have one scope. */
function prepareImportedPrototype(source, bindings) {
    if (bindings === void 0) { bindings = []; }
    var structureError = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(source);
    if (structureError)
        throw new Error("\u539F\u578B\u5BFC\u5165\u6821\u9A8C\u5931\u8D25\uFF1A".concat(structureError));
    var normalized = (0, prototypeNodeIdentity_js_1.stampPrototypeNodeIds)((0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(source)).html;
    var root = (/(?:<!doctype\s+html|<html\b)/i.test(normalized) ? (0, parse5_1.parse)(normalized) : (0, parse5_1.parseFragment)(normalized));
    var nodes = [];
    var collect = function (n) { if (n.tagName)
        nodes.push(n); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var child = _a[_i];
        collect(child);
    } };
    collect(root);
    var byScopeId = new Map(), bySurfaceId = new Map();
    var add = function (map, id, title) { if (!id || !title)
        return; var set = map.get(id) || new Set(); set.add(title); map.set(id, set); };
    for (var _i = 0, bindings_1 = bindings; _i < bindings_1.length; _i++) {
        var b = bindings_1[_i];
        add(byScopeId, b.scopeId || '', b.title || '');
        add(bySurfaceId, b.surfaceId || '', b.title || '');
    }
    var ids = new Set();
    for (var _a = 0, nodes_1 = nodes; _a < nodes_1.length; _a++) {
        var n = nodes_1[_a];
        var id = get(n, 'id');
        if (id) {
            if (ids.has(id))
                throw new Error("\u539F\u578B\u5BFC\u5165\u6821\u9A8C\u5931\u8D25\uFF1A\u91CD\u590D id\u300C".concat(id, "\u300D\uFF0C\u65E0\u6CD5\u552F\u4E00\u5B9A\u4F4D\u7F16\u8F91\u8282\u70B9"));
            ids.add(id);
        }
        add(byScopeId, get(n, 'data-scope-id'), get(n, 'data-scope'));
        add(bySurfaceId, id, get(n, 'data-scope'));
        if (n.tagName === 'script' && !get(n, 'src')) {
            var type = get(n, 'type').toLowerCase();
            if (!type || /^(?:text|application)\/(?:java|ecma)script$/.test(type)) {
                try {
                    new node_vm_1.Script((n.childNodes || []).map(function (c) { return c.value || ''; }).join(''));
                }
                catch (error) {
                    throw new Error("\u539F\u578B\u5BFC\u5165\u6821\u9A8C\u5931\u8D25\uFF1A\u4EA4\u4E92\u811A\u672C\u8BED\u6CD5\u9519\u8BEF\uFF1A".concat(error.message));
                }
            }
        }
    }
    var scopeRepairs = 0, surfaceIdsAdded = 0, surfaces = 0;
    var unique = function (values) { return (values === null || values === void 0 ? void 0 : values.size) === 1 ? __spreadArray([], values, true)[0] : ''; };
    var visit = function (n, parentScope, parentSurfaceId) {
        var classes = get(n, 'class').split(/\s+/);
        var surface = /^(section|div|aside)$/.test(n.tagName || '') && classes.some(function (c) { return ['screen', 'modal', 'drawer'].includes(c); });
        var scopeId = get(n, 'data-scope-id');
        var host = get(n, 'data-parent-screen') || get(n, 'data-host-screen');
        var ownScope = get(n, 'data-scope');
        var scope = ownScope || (scopeId ? unique(byScopeId.get(scopeId)) : host ? unique(bySurfaceId.get(host)) : unique(bySurfaceId.get(get(n, 'id'))) || parentScope);
        if (surface) {
            surfaces++;
            if (!scope)
                throw new Error("\u539F\u578B\u5BFC\u5165\u6821\u9A8C\u5931\u8D25\uFF1A".concat(get(n, 'id') || get(n, 'data-pm-node-id') || '表面', " \u7F3A\u5C11\u660E\u786E\u7684 data-scope\uFF0C\u8BF7\u4E3A\u9875\u9762/\u5F39\u7A97/\u62BD\u5C49\u6807\u6CE8\u8303\u56F4\u6216\u5BBF\u4E3B\u9875"));
            if (!ownScope) {
                put(n, 'data-scope', scope);
                scopeRepairs++;
            }
            if (!host && parentSurfaceId && scope === parentScope)
                put(n, 'data-parent-screen', parentSurfaceId);
            if (!get(n, 'id')) {
                var id = 'pm-surface-' + get(n, 'data-pm-node-id');
                if (ids.has(id))
                    throw new Error('自动生成的表面 id 冲突');
                put(n, 'id', id);
                ids.add(id);
                surfaceIdsAdded++;
            }
        }
        for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            visit(child, scope, surface ? get(n, 'id') : parentSurfaceId);
        }
    };
    visit(root, '', '');
    if (!surfaces)
        throw new Error('原型导入校验失败：缺少可编辑的 screen/modal/drawer 表面');
    var content = (0, prototypeSource_js_1.normalizePrototypeNodeIds)((0, parse5_1.serialize)(root)).html;
    var interactionErrors = (0, prototypeSafety_js_1.validateImportedPrototypeInteractionContract)(content);
    if (interactionErrors.length)
        throw new Error("\u539F\u578B\u5BFC\u5165\u6821\u9A8C\u5931\u8D25\uFF1A".concat(interactionErrors.join('；')));
    return { content: (0, prototypeSource_js_1.normalizePrototypeNodeIds)((0, prototypeStyleMapping_js_1.annotatePrototypeStyleComponents)(content)).html, report: { editable: true, surfaces: surfaces, scopeRepairs: scopeRepairs, surfaceIdsAdded: surfaceIdsAdded } };
}
