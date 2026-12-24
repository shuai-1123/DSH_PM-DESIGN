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
exports.validateCompletePrototypeFile = validateCompletePrototypeFile;
var parse5_1 = require("parse5");
var acorn_1 = require("acorn");
var cssScopeRules_js_1 = require("./cssScopeRules.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var tidy = function (s) { return s.replace(/\s+/g, ' ').trim(); };
var astKey = function (n) { return JSON.stringify(n, function (k, v) { return ['start', 'end', 'loc', 'raw'].includes(k) ? undefined : v; }); };
/** Read-only diff guard. Never extracts, rewrites or re-merges the candidate. */
function validateCompletePrototypeFile(base, candidate, policy) {
    if (!policy.allowedSurfaceIds.length && !policy.allowedScopes.length)
        return null;
    var before = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(base), after = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(candidate);
    var owned = new Set(policy.allowedSurfaceIds);
    if (!owned.size)
        for (var _i = 0, before_1 = before; _i < before_1.length; _i++) {
            var s = before_1[_i];
            if (s.id && policy.allowedScopes.includes(s.scope || ''))
                owned.add(s.id);
        }
    var _loop_1 = function (s) {
        if (s.id && !before.some(function (old) { return old.id === s.id; }) &&
            (s.parentScreenId && owned.has(s.parentScreenId) || policy.allowMissingSurfaceCreation && policy.allowedScopes.includes(s.scope || '') && !before.some(function (old) { return old.scope === s.scope; })))
            owned.add(s.id);
    };
    // Descendants already inside an authorised page belong to that page. New
    // sibling surfaces require an existing authorised parent, never self-authority.
    for (var _a = 0, after_1 = after; _a < after_1.length; _a++) {
        var s = after_1[_a];
        _loop_1(s);
    }
    if (!base.trim()) {
        if (after.length && after.every(function (s) { return !policy.allowedScopes.length || policy.allowedScopes.includes(s.scope || ''); }))
            return null;
        return '完整文件没有本轮授权的新页面';
    }
    var _loop_2 = function (id) {
        if (before.some(function (s) { return s.id === id; }) && !after.some(function (s) { return s.id === id; }))
            return { value: "\u5B8C\u6574\u6587\u4EF6\u4E22\u5931\u6388\u6743\u8868\u9762 ".concat(id, "\uFF0C\u8BF7\u4FDD\u7559\u7A33\u5B9A ID") };
    };
    for (var _b = 0, _c = policy.allowedSurfaceIds; _b < _c.length; _b++) {
        var id = _c[_b];
        var state_1 = _loop_2(id);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    var _loop_3 = function (old) {
        var next = after.find(function (s) { return s.id === old.id; });
        if (!next)
            return "continue";
        var _loop_4 = function (name_1) {
            var get = function (html) { var value = ''; var walk = function (n) { if (attr(n, 'id') === old.id)
                value = attr(n, name_1); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
                var c = _a[_i];
                walk(c);
            } }; walk((0, parse5_1.parse)(html)); return value; };
            if (get(old.html) !== get(next.html))
                return { value: "\u5B8C\u6574\u6587\u4EF6\u6539\u53D8\u4E86\u76EE\u6807 ".concat(old.id, " \u7684\u7A33\u5B9A\u5C5E\u6027 ").concat(name_1) };
        };
        for (var _f = 0, _g = ['data-scope', 'data-scope-id', 'data-pm-platform', 'data-parent-screen']; _f < _g.length; _f++) {
            var name_1 = _g[_f];
            var state_3 = _loop_4(name_1);
            if (typeof state_3 === "object")
                return state_3;
        }
    };
    for (var _d = 0, _e = before.filter(function (s) { return s.id && owned.has(s.id); }); _d < _e.length; _d++) {
        var old = _e[_d];
        var state_2 = _loop_3(old);
        if (typeof state_2 === "object")
            return state_2.value;
    }
    var allIds = new Set(), ownedIds = new Set(__spreadArray(__spreadArray([], owned, true), __spreadArray([], owned, true).flatMap(function (id) { return [id + 'Overlay', id + 'Backdrop']; }), true)), ownedClasses = new Set(), lockedClasses = new Set();
    var css = function (source) { return __spreadArray([], source.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi), true); };
    var scripts = function (source) { return __spreadArray([], source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi), true); };
    var index = function (source) {
        var walk = function (n, inside) {
            if (inside === void 0) { inside = false; }
            inside = inside || owned.has(attr(n, 'id'));
            var id = attr(n, 'id');
            if (id) {
                allIds.add(id);
                if (inside)
                    ownedIds.add(id);
            }
            for (var _i = 0, _a = attr(n, 'class').split(/\s+/).filter(Boolean); _i < _a.length; _i++) {
                var c = _a[_i];
                (inside ? ownedClasses : lockedClasses).add(c);
            }
            for (var _b = 0, _c = n.childNodes || []; _b < _c.length; _b++) {
                var child = _c[_b];
                walk(child, inside);
            }
        };
        walk((0, parse5_1.parse)(source));
    };
    index(base);
    index(candidate);
    var comparable = function (source) {
        var walk = function (n) {
            if (owned.has(attr(n, 'id')))
                return null;
            if (n.tagName === 'style' || n.tagName === 'script')
                return null;
            // A backdrop can be removed when its exact owning modal becomes a page.
            if (__spreadArray([], owned, true).some(function (id) { return attr(n, 'id') === id + 'Overlay' || attr(n, 'id') === id + 'Backdrop'; }))
                return null;
            if (n.nodeName === '#comment')
                return null;
            if (n.nodeName === '#text')
                return tidy(n.value || '') || null;
            return [n.tagName || n.nodeName, (n.attrs || []).map(function (a) { return [a.name, a.value]; }).sort(), (n.childNodes || []).map(walk).filter(function (x) { return x !== null; })];
        };
        return JSON.stringify(walk((0, parse5_1.parse)((0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(source))));
    };
    if (comparable(base) !== comparable(candidate))
        return '完整文件改动涉及未授权的页面、菜单或文档结构，请还原范围外改动；系统不会截取片段覆盖原文件';
    var isOwnedSelector = function (selector) {
        var _a;
        // A positive scoped ancestor is required; :not(#target), sibling escapes and
        // broad tag selectors do not grant permission over the rest of the document.
        if (/[+~]/.test(selector))
            return false;
        var id = selector.match(/^(?:#([\w-]+)|:where\(#([\w-]+)\)|:is\(#([\w-]+)\))(?=[\s.#[:>]|$)/);
        if (id)
            return ownedIds.has(id[1] || id[2] || id[3]);
        var cls = (_a = selector.match(/^\.([\w-]+)(?=[\s.#[:>]|$)/)) === null || _a === void 0 ? void 0 : _a[1];
        return !!cls && ownedClasses.has(cls) && !lockedClasses.has(cls);
    };
    var lockedCss = function (source) { return css(source).map(function (m) {
        var residual = (0, cssScopeRules_js_1.mapCssRuleSelectors)(m[2], function (s) { return isOwnedSelector(s) ? '' : s; });
        // Empty media containers have no effect; keep all nonempty conditions and
        // unknown at-rules intact for comparison, including keyframes and imports.
        var cleaned = residual, last = '';
        while (last !== cleaned) {
            last = cleaned;
            cleaned = cleaned.replace(/@[^{}]+\{\s*\}/g, '');
        }
        return cleaned.trim() ? tidy(m[1]) + '\0' + tidy(cleaned) : '';
    }).filter(Boolean).join('\n'); };
    if (lockedCss(base) !== lockedCss(candidate))
        return '完整文件修改了未授权的公共 CSS；请将新增样式限定到目标 ID，保留其他页面及响应式规则';
    var scriptError = validateScriptDiff(scripts(base).map(function (m) { return ({ attrs: m[1], body: m[2] }); }), scripts(candidate).map(function (m) { return ({ attrs: m[1], body: m[2] }); }), ownedIds, allIds, new Set(before.filter(function (s) { return s.id && owned.has(s.id) && s.parentScreenId; }).map(function (s) { return s.parentScreenId; })));
    return scriptError;
}
function validateScriptDiff(before, after, owned, allIds, parents) {
    if (JSON.stringify(before) === JSON.stringify(after))
        return null;
    var statements = function (source) {
        var tree = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: 'script' });
        var result = [];
        var visit = function (nodes, prefix) {
            var _a, _b;
            var index = 0;
            for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
                var node = nodes_1[_i];
                // Inspect a shared IIFE by individual statements rather than treating its
                // entire body as authorised because it happens to mention the target once.
                var call = node.type === 'ExpressionStatement' && ((_a = node.expression) === null || _a === void 0 ? void 0 : _a.type) === 'CallExpression' ? node.expression : null;
                if (call && ['ArrowFunctionExpression', 'FunctionExpression'].includes((_b = call.callee) === null || _b === void 0 ? void 0 : _b.type) && !call.arguments.length && call.callee.body.type === 'BlockStatement') {
                    if (call.callee.params.length)
                        throw new Error('带参数的公共脚本闭包需要保持不变');
                    visit(call.callee.body.body, prefix + 'iife' + index++ + '/');
                    continue;
                }
                if (node.type === 'VariableDeclaration') {
                    for (var _c = 0, _d = node.declarations; _c < _d.length; _c++) {
                        var d = _d[_c];
                        result.push({ key: prefix + 'var:' + astKey(d.id), source: source.slice(d.start, d.end), node: __assign({ kind: node.kind }, d) });
                    }
                }
                else
                    result.push({ key: prefix + (node.type === 'FunctionDeclaration' ? 'fn:' + node.id.name : 'stmt:' + index++), source: source.slice(node.start, node.end), node: node });
            }
        };
        visit(tree.body, '');
        return result;
    };
    var locked = new Set(__spreadArray([], allIds, true).filter(function (id) { return !owned.has(id); }));
    var withoutParentVisibility = function (source) {
        for (var _i = 0, parents_1 = parents; _i < parents_1.length; _i++) {
            var id = parents_1[_i];
            var escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            source = source.replace(new RegExp('(?:document\\.getElementById|get)\\(\\s*["\']' + escaped + '["\']\\s*\\)\\.(?:style\\.display|hidden)', 'g'), 'parentVisibility');
        }
        return source;
    };
    var references = function (source, ids) { return __spreadArray([], ids, true).some(function (id) { return source.includes(JSON.stringify(id)) || source.includes("'" + id + "'") || source.includes('#' + id); }); };
    var sharedBranchOnly = function (previous, next) {
        if (previous.type !== 'FunctionDeclaration' || next.type !== previous.type)
            return false;
        if (astKey(__assign(__assign({}, previous), { body: null })) !== astKey(__assign(__assign({}, next), { body: null })))
            return false;
        var oldBody = previous.body.body;
        var index = 0;
        for (var _i = 0, _a = next.body.body; _i < _a.length; _i++) {
            var statement = _a[_i];
            if (index < oldBody.length && astKey(statement) === astKey(oldBody[index])) {
                index++;
                continue;
            }
            var condition = statement.type === 'IfStatement' && !statement.alternate ? statement.test : null;
            // Only a positive comparison to an owned ID may branch ahead of otherwise
            // unchanged generic logic. Do not authorise a rewritten generic function
            // just because it happens to contain the target ID somewhere in its body.
            if (!condition || condition.type !== 'BinaryExpression' || condition.operator !== '===')
                return false;
            var sides = [condition.left, condition.right];
            if (!sides.some(function (n) { return n.type === 'Literal' && owned.has(n.value); }) || !sides.some(function (n) { return n.type === 'Identifier' && previous.params.some(function (p) { return p.type === 'Identifier' && p.name === n.name; }); }))
                return false;
        }
        return index === oldBody.length;
    };
    try {
        // External scripts and script attributes cannot be swapped to bypass checks.
        if (JSON.stringify(before.filter(function (s) { return s.attrs.trim(); }).map(function (s) { return tidy(s.attrs); })) !== JSON.stringify(after.filter(function (s) { return s.attrs.trim(); }).map(function (s) { return tidy(s.attrs); })))
            return '完整文件修改了公共 script 属性或外部脚本';
        var old = before.flatMap(function (s) { return statements(s.body); }), next = after.flatMap(function (s) { return statements(s.body); });
        // Unchanged units (including scripts for other pages) must survive verbatim
        // semantically. A changed unit must name the target and no locked DOM ID.
        var remaining = __spreadArray([], next, true);
        var _loop_5 = function (item) {
            var same = remaining.findIndex(function (n) { return astKey(n.node) === astKey(item.node); });
            if (same >= 0) {
                remaining.splice(same, 1);
                return "continue";
            }
            if (references(withoutParentVisibility(item.source), locked))
                return { value: '完整文件修改了其他页面依赖的公共脚本，请保持该脚本分支不变' };
            var replacement = remaining.find(function (n) { return n.key === item.key; });
            if (replacement && !references(item.source, owned) && !sharedBranchOnly(item.node, replacement.node))
                return { value: '公共函数的范围外逻辑发生变化，请保留原逻辑并使用目标 ID 条件分支' };
            if (!replacement || !references(replacement.source, owned))
                return { value: '完整文件删除或改写了无法归属授权目标的脚本，请保留公共逻辑并添加目标专用分支' };
        };
        for (var _i = 0, old_1 = old; _i < old_1.length; _i++) {
            var item = old_1[_i];
            var state_4 = _loop_5(item);
            if (typeof state_4 === "object")
                return state_4.value;
        }
        for (var _a = 0, remaining_1 = remaining; _a < remaining_1.length; _a++) {
            var item = remaining_1[_a];
            if (!references(item.source, owned) || references(withoutParentVisibility(item.source), locked))
                return '完整文件新增或修改的脚本未限定到授权目标，请使用目标稳定 ID 并保留其他页面行为';
        }
    }
    catch (error) {
        return '完整文件脚本差异校验失败：' + (error instanceof Error ? error.message : String(error));
    }
    return null;
}
