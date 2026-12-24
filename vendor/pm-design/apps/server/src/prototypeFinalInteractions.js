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
exports.missingFinalPrototypeHandlers = missingFinalPrototypeHandlers;
exports.prototypeInteractionRepairInstruction = prototypeInteractionRepairInstruction;
var acorn_1 = require("acorn");
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
var browserFunctions = new Set(("alert confirm prompt setTimeout setInterval clearTimeout clearInterval parseInt parseFloat Number String Boolean Date BigInt Symbol Object Array Function RegExp Error TypeError Map Set WeakMap WeakSet Promise URL URLSearchParams FormData File Blob Image Audio Option Event CustomEvent MouseEvent DOMParser XMLSerializer MutationObserver ResizeObserver IntersectionObserver AbortController isNaN isFinite encodeURI decodeURI encodeURIComponent decodeURIComponent escape unescape open close print focus blur scroll scrollTo scrollBy requestAnimationFrame cancelAnimationFrame queueMicrotask fetch atob btoa structuredClone getComputedStyle matchMedia reportError addEventListener removeEventListener dispatchEvent click submit requestSubmit reset checkValidity reportValidity setCustomValidity select setSelectionRange setRangeText showPicker scrollIntoView").split(" "));
function walk(node, visit) {
    visit(node);
    for (var _i = 0, _a = Object.values(node); _i < _a.length; _i++) {
        var value = _a[_i];
        if (Array.isArray(value))
            value.forEach(function (child) { if (child === null || child === void 0 ? void 0 : child.type)
                walk(child, visit); });
        else if (value && typeof value === "object" && value.type)
            walk(value, visit);
    }
}
function bindingNames(node, names) {
    if (!node)
        return;
    if (node.type === "Identifier")
        names.add(node.name);
    else if (node.type === "RestElement")
        bindingNames(node.argument, names);
    else if (node.type === "AssignmentPattern")
        bindingNames(node.left, names);
    else if (node.type === "ArrayPattern")
        node.elements.forEach(function (item) { return bindingNames(item, names); });
    else if (node.type === "ObjectPattern")
        node.properties.forEach(function (item) { return bindingNames(item.type === "RestElement" ? item.argument : item.value, names); });
}
function globalMember(node) {
    var _a;
    if ((node === null || node === void 0 ? void 0 : node.type) !== "MemberExpression" || !["window", "globalThis", "self"].includes((_a = node.object) === null || _a === void 0 ? void 0 : _a.name))
        return undefined;
    return !node.computed ? node.property.name : node.property.type === "Literal" && typeof node.property.value === "string" ? node.property.value : null;
}
/** Static, definite missing entry points only. Never executes generated code on
 * the server, guesses business behavior, or treats arbitrary member calls as globals.
 * Dynamic global registration/external dependencies remain runtime-check territory. */
function missingFinalPrototypeHandlers(html, targetHtml) {
    if (targetHtml === void 0) { targetHtml = html; }
    var definitions = new Set();
    var handlers = [];
    var dynamic = false;
    var visitHtml = function (node, scripts) {
        var _a, _b;
        var attrs = new Map((_a = node.attrs) === null || _a === void 0 ? void 0 : _a.map(function (attr) { return [attr.name, attr.value]; }));
        if (scripts && node.tagName === "script") {
            var type = (attrs.get("type") || "").trim().toLowerCase();
            if (type && !["module", "text/javascript", "application/javascript"].includes(type))
                return;
            if (attrs.has("src")) {
                dynamic = true;
                return;
            }
            var source = (node.childNodes || []).map(function (child) { return child.value || ""; }).join("");
            try {
                var tree = (0, acorn_1.parse)(source, { ecmaVersion: "latest", sourceType: type === "module" ? "module" : "script" });
                if (type !== "module")
                    for (var _i = 0, _c = tree.body; _i < _c.length; _i++) {
                        var statement = _c[_i];
                        if (["FunctionDeclaration", "ClassDeclaration"].includes(statement.type))
                            bindingNames(statement.id, definitions);
                        if (statement.type === "VariableDeclaration")
                            statement.declarations.forEach(function (declaration) { return bindingNames(declaration.id, definitions); });
                    }
                walk(tree, function (node) {
                    var _a, _b, _c, _d, _e, _f;
                    if (node.type === "AssignmentExpression") {
                        var name_1 = globalMember(node.left);
                        if (name_1 === null)
                            dynamic = true;
                        else if (name_1)
                            definitions.add(name_1);
                    }
                    if (node.type === "CallExpression") {
                        if (["eval", "Function"].includes((_a = node.callee) === null || _a === void 0 ? void 0 : _a.name))
                            dynamic = true;
                        if (((_c = (_b = node.callee) === null || _b === void 0 ? void 0 : _b.object) === null || _c === void 0 ? void 0 : _c.name) === "Object" && ["assign", "defineProperty", "defineProperties"].includes((_e = (_d = node.callee) === null || _d === void 0 ? void 0 : _d.property) === null || _e === void 0 ? void 0 : _e.name) && ["window", "globalThis", "self"].includes((_f = node.arguments[0]) === null || _f === void 0 ? void 0 : _f.name))
                            dynamic = true;
                    }
                });
            }
            catch (_d) {
                dynamic = true;
            } // The existing syntax gate reports this precisely.
        }
        if (!scripts)
            for (var _e = 0, attrs_1 = attrs; _e < attrs_1.length; _e++) {
                var _f = attrs_1[_e], name_2 = _f[0], value = _f[1];
                if (/^on[a-z]+$/.test(name_2))
                    handlers.push(value);
            }
        (_b = node.childNodes) === null || _b === void 0 ? void 0 : _b.forEach(function (child) { return visitHtml(child, scripts); });
    };
    visitHtml((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html), true);
    if (dynamic)
        return [];
    visitHtml((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(targetHtml), false);
    var missing = new Set();
    var _loop_1 = function (handler) {
        try {
            var tree = (0, acorn_1.parse)(handler, { ecmaVersion: "latest", allowReturnOutsideFunction: true });
            var locals_1 = new Set();
            var availabilityChecks_1 = new Set();
            // Conservative for nested local functions: never report their parameters
            // or declarations as missing global entry points.
            walk(tree, function (node) {
                var _a;
                if (node.type === "VariableDeclarator")
                    bindingNames(node.id, locals_1);
                if (["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(node.type)) {
                    bindingNames(node.id, locals_1);
                    node.params.forEach(function (param) { return bindingNames(param, locals_1); });
                }
                if (node.type === "CatchClause")
                    bindingNames(node.param, locals_1);
                if (node.type === "UnaryExpression" && node.operator === "typeof") {
                    var name_3 = ((_a = node.argument) === null || _a === void 0 ? void 0 : _a.type) === "Identifier" ? node.argument.name : globalMember(node.argument);
                    if (name_3)
                        availabilityChecks_1.add(name_3);
                }
            });
            walk(tree, function (node) {
                var _a;
                if (node.type !== "CallExpression" || node.optional)
                    return;
                var bare = ((_a = node.callee) === null || _a === void 0 ? void 0 : _a.type) === "Identifier";
                var name = bare ? node.callee.name : globalMember(node.callee);
                if (name && !browserFunctions.has(name) && !definitions.has(name) && !availabilityChecks_1.has(name) && !(bare && locals_1.has(name)))
                    missing.add(name);
            });
        }
        catch ( /* Handler syntax is outside this definite-missing-name check. */_a) { /* Handler syntax is outside this definite-missing-name check. */ }
    };
    for (var _i = 0, handlers_1 = handlers; _i < handlers_1.length; _i++) {
        var handler = handlers_1[_i];
        _loop_1(handler);
    }
    return __spreadArray([], missing, true);
}
function prototypeInteractionRepairInstruction(reason) {
    if (!/最终交互验收|交互函数.*(?:脚本|缺失)|独立预览交互依赖/.test(reason))
        return "";
    return "【交互定向补全】先将当前候选与正式底稿合并理解，只修复报错的交互入口。原稿已有函数应复用，不能删除或重写无关公共脚本；仅在确实新增交互时，按原始业务要求实现函数、必要数据和调用依赖。已有页面的新增脚本放在获授权 screen/modal/drawer 内，保证随目标片段一同交付；首次生成须交付完整 HTML/CSS/JS。不要返回空函数、只提示成功或吞掉异常来冒充实现，不删除按钮规避检查，不扩大授权范围。保留已完成的字段和样式，补全后检查引用、定义和目标节点一致，再交付原型供系统重新验收。";
}
