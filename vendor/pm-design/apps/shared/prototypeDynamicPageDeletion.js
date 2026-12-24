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
exports.removeDynamicPrototypePages = removeDynamicPrototypePages;
exports.removeDeletedStaticPageNavigation = removeDeletedStaticPageNavigation;
var parse5_1 = require("parse5");
var acorn_1 = require("acorn");
var prototypeAutoPageIndex_1 = require("./prototypeAutoPageIndex");
var lit = function (n) { return (n === null || n === void 0 ? void 0 : n.type) === 'Literal' ? n.value : (n === null || n === void 0 ? void 0 : n.type) === 'TemplateLiteral' && !n.expressions.length ? n.quasis.map(function (q) { return q.value.cooked; }).join('') : undefined; };
function walk(n, fn, parent) {
    if (parent === void 0) { parent = null; }
    if (!n || typeof n !== 'object')
        return;
    fn(n, parent);
    for (var _i = 0, _a = Object.entries(n); _i < _a.length; _i++) {
        var _b = _a[_i], k = _b[0], v = _b[1];
        if (['parentNode', 'sourceCodeLocation'].includes(k))
            continue;
        if (Array.isArray(v)) {
            for (var _c = 0, v_1 = v; _c < v_1.length; _c++) {
                var c = v_1[_c];
                walk(c, fn, n);
            }
        }
        else if (v && typeof v === 'object')
            walk(v, fn, n);
    }
}
var name = function (n) { return (n === null || n === void 0 ? void 0 : n.type) === 'Identifier' ? n.name : (n === null || n === void 0 ? void 0 : n.type) === 'MemberExpression' && !n.computed ? name(n.object) + '.' + n.property.name : ''; };
/** Edits are recalculated from the current source; a DOM snapshot is never a deletion authority. */
function removeDynamicPrototypePages(source, requested) {
    var _a, _b;
    var fresh = (0, prototypeAutoPageIndex_1.discoverPrototypeAutoPages)(source);
    var ids = new Set(requested.map(function (e) { return e.id; }));
    var removed = fresh.filter(function (e) { return e.dynamic && ids.has(e.id); });
    if (removed.length !== ids.size)
        throw new Error('动态页面源码已变化，请刷新后重试');
    var remaining = fresh.filter(function (e) { return e.dynamic && !ids.has(e.id); });
    var removedCalls = new Set();
    for (var _i = 0, removed_1 = removed; _i < removed_1.length; _i++) {
        var e = removed_1[_i];
        for (var _c = 0, _d = (e.template + ' ' + source.slice(e.ref.start, e.ref.end)).matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g); _c < _d.length; _c++) {
            var m = _d[_c];
            removedCalls.add(m[1]);
        }
    }
    var edits = [], doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    var attr = function (n, k) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var matches = function (n, e) { var _a, _b; return n.type === 'CallExpression' && name(n.callee).replace(/^window\./, '') === e.ref.functionName && ((_a = lit(n.arguments[0])) !== null && _a !== void 0 ? _a : '') === ((_b = e.ref.argument) !== null && _b !== void 0 ? _b : ''); };
    var add = function (start, end, text) {
        if (text === void 0) { text = ''; }
        if (start >= 0 && end >= start)
            edits.push({ start: start, end: end, text: text });
    };
    var _loop_1 = function (e) {
        var r = e.ref;
        if (r.kind === 'property') {
            var end = r.end;
            while (/\s/.test(source[end] || '') && end < source.length)
                end++;
            if (source[end] === ',')
                end++;
            add(r.start, end);
        }
        else if (r.kind === 'case')
            add(r.start, r.end);
        // A function declaration is safe to remove as a unit. Expressions keep their binding
        // and become a redirect/no-op so shared listeners never reference a missing symbol.
        else if (r.kind === 'function') {
            var fallback = remaining.find(function (p) { return p.ref.containerId === r.containerId; });
            var invoke = fallback ? "".concat(fallback.ref.functionName, "(").concat(fallback.ref.argument ? JSON.stringify(fallback.ref.argument) : '', ");") : '';
            // Retain the AST-proven function shape, including object methods, async
            // functions and their bindings. Replace only its exclusive implementation.
            if (Number.isInteger(r.bodyStart) && source[r.bodyStart] === '{')
                add(r.bodyStart + 1, r.bodyEnd - 1, invoke);
            else
                add(r.start, r.end, "()=>{".concat(invoke, "}"));
        }
        else if (r.kind === 'renderer' && r.parameter && Number.isInteger(r.bodyStart) && source[r.bodyStart] === '{') {
            var fallback = remaining.find(function (p) { return p.ref.functionName === r.functionName; });
            add((_a = r.instrumentAt) !== null && _a !== void 0 ? _a : r.bodyStart + 1, (_b = r.instrumentAt) !== null && _b !== void 0 ? _b : r.bodyStart + 1, "\nif(".concat(r.parameter, "===").concat(JSON.stringify(r.argument), "){").concat(fallback ? "return ".concat(r.functionName, "(").concat(JSON.stringify(fallback.ref.argument), ");") : 'return;', "}\n"));
        }
    };
    for (var _e = 0, removed_2 = removed; _e < removed_2.length; _e++) {
        var e = removed_2[_e];
        _loop_1(e);
    }
    var helperDefinitions = [];
    var visit = function (n) {
        var _a, _b, _c;
        if (n.tagName === 'script' && !attr(n, 'src') && !((_a = n.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return /^data-pm-/.test(a.name); }))) {
            var loc = n.sourceCodeLocation;
            if (loc === null || loc === void 0 ? void 0 : loc.startTag) {
                var offset_1 = loc.startTag.endOffset;
                var ast = void 0;
                try {
                    ast = (0, acorn_1.parse)(source.slice(offset_1, (_c = (_b = loc.endTag) === null || _b === void 0 ? void 0 : _b.startOffset) !== null && _c !== void 0 ? _c : loc.endOffset), { ecmaVersion: 'latest', sourceType: attr(n, 'type') === 'module' ? 'module' : 'script' });
                }
                catch (_d) {
                    return;
                }
                walk(ast, function (node, parent) {
                    var _a;
                    if (node.type === 'FunctionDeclaration' && ((_a = node.id) === null || _a === void 0 ? void 0 : _a.name) && removedCalls.has(node.id.name))
                        helperDefinitions.push({ name: node.id.name, start: offset_1 + node.start, end: offset_1 + node.end });
                    if (node.type !== 'CallExpression')
                        return;
                    var target = removed.find(function (e) { return matches(node, e); });
                    if (!target)
                        return;
                    var start = offset_1 + node.start, end = offset_1 + node.end;
                    if (edits.some(function (e) { return e.start <= start && e.end >= end; }))
                        return;
                    var replacement = remaining.find(function (e) { return e.ref.functionName === target.ref.functionName; }) || remaining.find(function (e) { return e.ref.containerId === target.ref.containerId; });
                    add(start, end, replacement ? "".concat(replacement.ref.functionName, "(").concat(replacement.ref.argument ? JSON.stringify(replacement.ref.argument) : '', ")") : 'void 0');
                });
            }
        }
        else if (n.tagName) {
            var _loop_3 = function (a) {
                if (/^on/.test(a.name)) {
                    var ast = void 0;
                    try {
                        ast = (0, acorn_1.parse)(a.value, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
                    }
                    catch (_h) {
                        return "continue";
                    }
                    var target_1 = false;
                    walk(ast, function (node) { if (removed.some(function (e) { return matches(node, e); }))
                        target_1 = true; });
                    if (target_1) {
                        var loc = n.sourceCodeLocation;
                        if (loc)
                            add(loc.startOffset, loc.endOffset);
                        return "break";
                    }
                }
            };
            for (var _i = 0, _e = n.attrs || []; _i < _e.length; _i++) {
                var a = _e[_i];
                var state_1 = _loop_3(a);
                if (state_1 === "break")
                    break;
            }
        }
        if (!['script', 'style', 'template'].includes(n.tagName))
            for (var _f = 0, _g = n.childNodes || []; _f < _g.length; _f++) {
                var c = _g[_f];
                visit(c);
            }
    };
    visit(doc);
    // An exclusive helper is removed only when every remaining reference is inside
    // that helper itself. Shared helpers and renderer functions retain their bytes.
    var pruning = true;
    while (pruning) {
        pruning = false;
        var _loop_2 = function (helper) {
            if (edits.some(function (e) { return e.start <= helper.start && e.end >= helper.end; }))
                return "continue";
            if (remaining.some(function (e) { return e.ref.functionName === helper.name; }))
                return "continue";
            var escaped = helper.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            var refs = __spreadArray([], source.matchAll(new RegExp('\\b' + escaped + '\\b', 'g')), true).map(function (m) { return m.index; });
            if (refs.every(function (at) { return at >= helper.start && at < helper.end || edits.some(function (e) { return e.start <= at && e.end > at; }); })) {
                add(helper.start, helper.end);
                pruning = true;
            }
        };
        for (var _f = 0, helperDefinitions_1 = helperDefinitions; _f < helperDefinitions_1.length; _f++) {
            var helper = helperDefinitions_1[_f];
            _loop_2(helper);
        }
    }
    // Resolve nested edits once; never apply the same offset twice.
    var unique = edits.filter(function (e, i) { return !edits.some(function (outer, j) { return j !== i && outer.start <= e.start && outer.end >= e.end && (outer.start < e.start || outer.end > e.end || j < i); }); }).sort(function (a, b) { return b.start - a.start; });
    var result = source;
    for (var _g = 0, unique_1 = unique; _g < unique_1.length; _g++) {
        var e = unique_1[_g];
        result = result.slice(0, e.start) + e.text + result.slice(e.end);
    }
    return result;
}
/** Remove exact navigation calls to deleted static pages, including the startup route. */
function removeDeletedStaticPageNavigation(source, deletedIds, fallbackId) {
    var _a, _b;
    var ids = new Set(deletedIds), functions = new Set(), doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true }), nodes = [], edits = [];
    var visit = function (n) { if (n.tagName)
        nodes.push(n); if (!['script', 'style', 'template'].includes(n.tagName))
        for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
            var c = _a[_i];
            visit(c);
        } };
    visit(doc);
    var attr = function (n, k) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var _loop_4 = function (n) {
        if (n.tagName === 'script')
            return "continue";
        var remove = false;
        for (var _g = 0, _h = n.attrs || []; _g < _h.length; _g++) {
            var a = _h[_g];
            if (a.name === 'href' && ids.has(a.value.replace(/^#/, ''))) {
                remove = true;
                continue;
            }
            if (!/^on/.test(a.name))
                continue;
            var ast = void 0;
            try {
                ast = (0, acorn_1.parse)(a.value, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
            }
            catch (_j) {
                continue;
            }
            walk(ast, function (node) { if (node.type !== 'CallExpression' || !ids.has(lit(node.arguments[0])))
                return; var fn = name(node.callee); if (fn && !fn.startsWith('document.')) {
                functions.add(fn);
                remove = true;
            } });
        }
        var loc = n.sourceCodeLocation;
        if (remove && loc && ['a', 'button'].includes(n.tagName))
            edits.push({ start: loc.startOffset, end: loc.endOffset, text: '' });
    };
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var n = nodes_1[_i];
        _loop_4(n);
    }
    var _loop_5 = function (n) {
        var loc = n.sourceCodeLocation;
        if (!(loc === null || loc === void 0 ? void 0 : loc.startTag))
            return "continue";
        var offset = loc.startTag.endOffset;
        var ast = void 0;
        try {
            ast = (0, acorn_1.parse)(source.slice(offset, (_b = (_a = loc.endTag) === null || _a === void 0 ? void 0 : _a.startOffset) !== null && _b !== void 0 ? _b : loc.endOffset), { ecmaVersion: 'latest', sourceType: attr(n, 'type') === 'module' ? 'module' : 'script' });
        }
        catch (_k) {
            return "continue";
        }
        walk(ast, function (node) { if (node.type !== 'CallExpression' || !functions.has(name(node.callee)) || !ids.has(lit(node.arguments[0])))
            return; edits.push({ start: offset + node.start, end: offset + node.end, text: fallbackId ? "".concat(name(node.callee), "(").concat(JSON.stringify(fallbackId), ")") : 'void 0' }); });
    };
    for (var _c = 0, _d = nodes.filter(function (n) { var _a; return n.tagName === 'script' && !attr(n, 'src') && !((_a = n.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return /^data-pm-/.test(a.name); })); }); _c < _d.length; _c++) {
        var n = _d[_c];
        _loop_5(n);
    }
    var result = source;
    for (var _e = 0, _f = edits.sort(function (a, b) { return b.start - a.start; }); _e < _f.length; _e++) {
        var e = _f[_e];
        result = result.slice(0, e.start) + e.text + result.slice(e.end);
    }
    return result;
}
