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
exports.repairDuplicateAutoActionBindings = repairDuplicateAutoActionBindings;
var parse5_1 = require("parse5");
var acorn_1 = require("acorn");
/** Undo a specific legacy sanitizer mutation, never an authored multi-step flow.
 * The auto modal marker, a different real data-pm-target and a prepended openModal
 * followed by authored code must all agree. Preserve every business script byte. */
function repairDuplicateAutoActionBindings(source) {
    var _a, _b, _c, _d, _e;
    if (!source.includes('data-pm-auto-action'))
        return source;
    var doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    var nodes = [];
    var walk = function (node) { if (node.tagName)
        nodes.push(node); for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
        var child = _a[_i];
        walk(child);
    } };
    walk(doc);
    var attr = function (node, name) { var _a, _b; return ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var byId = new Map();
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var node = nodes_1[_i];
        var id = attr(node, 'id');
        if (id)
            byId.set(id, __spreadArray(__spreadArray([], (byId.get(id) || []), true), [node], false));
    }
    var automatic = new Map();
    for (var _f = 0, nodes_2 = nodes; _f < nodes_2.length; _f++) {
        var node = nodes_2[_f];
        if (attr(node, 'data-pm-auto-action') && ((_a = byId.get(attr(node, 'id'))) === null || _a === void 0 ? void 0 : _a.length) === 1)
            automatic.set(attr(node, 'id'), node);
    }
    var edits = [];
    var detached = new Set();
    var escape = function (s) { return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
    var _loop_1 = function (node) {
        var target = attr(node, 'data-pm-target');
        if (!target || ((_b = byId.get(target)) === null || _b === void 0 ? void 0 : _b.length) !== 1 || automatic.has(target))
            return "continue";
        var handler = attr(node, 'onclick'), loc = (_d = (_c = node.sourceCodeLocation) === null || _c === void 0 ? void 0 : _c.attrs) === null || _d === void 0 ? void 0 : _d.onclick;
        if (!handler || !loc)
            return "continue";
        try {
            var tree = (0, acorn_1.parse)(handler, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
            var consumed_1 = 0;
            var removed = [];
            for (var _m = 0, _o = tree.body; _m < _o.length; _m++) {
                var statement = _o[_m];
                var call = statement.type === 'ExpressionStatement' && statement.expression;
                var id = (call === null || call === void 0 ? void 0 : call.type) === 'CallExpression' && ((_e = call.callee) === null || _e === void 0 ? void 0 : _e.type) === 'Identifier' && call.callee.name === 'openModal' && call.arguments.length === 1 && call.arguments[0].type === 'Literal' ? call.arguments[0].value : null;
                if (typeof id !== 'string' || !automatic.has(id))
                    break;
                consumed_1 = statement.end;
                removed.push(id);
            }
            var remainder = handler.slice(consumed_1).trim();
            if (!removed.length || !remainder || !tree.body.some(function (statement) { return statement.start >= consumed_1 && statement.type !== 'EmptyStatement'; }))
                return "continue";
            edits.push({ start: loc.startOffset, end: loc.endOffset, text: "onclick=\"".concat(escape(remainder), "\"") });
            removed.forEach(function (id) { return detached.add(id); });
        }
        catch ( /* Unknown authored syntax is not a safe migration target. */_p) { /* Unknown authored syntax is not a safe migration target. */ }
    };
    for (var _g = 0, nodes_3 = nodes; _g < nodes_3.length; _g++) {
        var node = nodes_3[_g];
        _loop_1(node);
    }
    var html = source;
    for (var _h = 0, _j = edits.sort(function (a, b) { return b.start - a.start; }); _h < _j.length; _h++) {
        var edit = _j[_h];
        html = html.slice(0, edit.start) + edit.text + html.slice(edit.end);
    }
    if (!detached.size)
        return html;
    // Remove only untouched system placeholders made unreachable by this repair.
    // A shared or subsequently edited dialog remains in the document.
    var cleaned = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    var removals = [];
    var text = function (n) { return n.nodeName === '#text' ? n.value : (n.childNodes || []).map(text).join(''); };
    var scan = function (node) {
        var id = attr(node, 'id'), loc = node.sourceCodeLocation;
        if (detached.has(id) && attr(node, 'data-pm-auto-action') && (loc === null || loc === void 0 ? void 0 : loc.endTag)) {
            var content = text(node).replace(/\s+/g, '');
            var placeholder = /^(?:详情|编辑|新增)×?示例字段示例值关闭$/.test(content) || /^删除确认×?确认删除该条记录吗？此操作仅用于原型演示。取消删除$/.test(content) || /^导出×?确认导出当前列表数据？关闭$/.test(content) || /^导入×?按模板整理后上传。支持\.xlsx\/.xls。点击选择文件，或将文件拖到此处关闭$/.test(content);
            var outside = (html.slice(0, loc.startOffset) + html.slice(loc.endOffset)).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
            if (placeholder && !outside.includes(id))
                removals.push({ start: loc.startOffset, end: loc.endOffset });
        }
        for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            scan(child);
        }
    };
    scan(cleaned);
    for (var _k = 0, _l = removals.sort(function (a, b) { return b.start - a.start; }); _k < _l.length; _k++) {
        var edit = _l[_k];
        html = html.slice(0, edit.start) + html.slice(edit.end);
    }
    return html;
}
