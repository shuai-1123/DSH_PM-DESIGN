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
exports.reviewPrototypeEvidence = reviewPrototypeEvidence;
var parse5_1 = require("parse5");
var acorn_1 = require("acorn");
var node_crypto_1 = require("node:crypto");
var cache = new Map();
var attr = function (n, k) { var _a; return ((_a = n.attrs.find(function (a) { return a.name === k; })) === null || _a === void 0 ? void 0 : _a.value) || ''; };
function collect(source) {
    var pages = [], scripts = [], inlineHandlers = [];
    function text(n) { return n.nodeName === '#text' ? n.value : 'childNodes' in n ? n.childNodes.map(text).join('') : ''; }
    function walk(n, page) {
        if ('tagName' in n) {
            if (attr(n, 'class').split(/\s+/).includes('screen')) {
                page = { id: attr(n, 'id'), title: attr(n, 'data-scope') || attr(n, 'data-title') || attr(n, 'id'), controls: [], fields: [] };
                pages.push(page);
            }
            if (page && ['th', 'label', 'dt', 'h1', 'h2', 'h3', 'h4'].includes(n.tagName)) {
                var field = text(n).trim().slice(0, 160);
                if (field && !page.fields.includes(field))
                    page.fields.push(field);
            }
            if (n.tagName === 'script')
                scripts.push(text(n));
            if (page && ['button', 'input', 'textarea', 'select'].includes(n.tagName))
                page.controls.push({ id: attr(n, 'id'), name: (attr(n, 'aria-label') || attr(n, 'placeholder') || text(n)).trim().slice(0, 100), type: n.tagName });
            for (var _i = 0, _a = n.attrs; _i < _a.length; _i++) {
                var a = _a[_i];
                if (/^on[a-z]+$/.test(a.name))
                    inlineHandlers.push({ target: attr(n, 'id') || n.tagName, event: a.name.slice(2), code: a.value.slice(0, 400) });
            }
        }
        if ('childNodes' in n)
            for (var _b = 0, _c = n.childNodes; _b < _c.length; _b++) {
                var child = _c[_b];
                walk(child, page);
            }
    }
    walk((0, parse5_1.parse)(source));
    var parsedScripts = 0, unparsedScripts = 0, eventBindingCount = 0;
    var bindings = new Set(), functions = new Set();
    var _loop_1 = function (code) {
        if (!code.trim())
            return "continue";
        var ast = void 0;
        try {
            ast = (0, acorn_1.parse)(code, { ecmaVersion: 'latest', sourceType: 'script' });
            parsedScripts++;
        }
        catch (_a) {
            unparsedScripts++;
            return "continue";
        }
        var visit = function (n) {
            var _a, _b, _c, _d, _e;
            if (!n || typeof n !== 'object')
                return;
            if (n.type === 'FunctionDeclaration' && ((_a = n.id) === null || _a === void 0 ? void 0 : _a.name))
                functions.add(n.id.name);
            if (n.type === 'CallExpression' && ((_b = n.callee) === null || _b === void 0 ? void 0 : _b.type) === 'MemberExpression' && ((_c = n.callee.property) === null || _c === void 0 ? void 0 : _c.name) === 'addEventListener' || n.type === 'AssignmentExpression' && ((_d = n.left) === null || _d === void 0 ? void 0 : _d.type) === 'MemberExpression' && /^on[a-z]+$/.test(((_e = n.left.property) === null || _e === void 0 ? void 0 : _e.name) || '')) {
                eventBindingCount++;
                bindings.add(code.slice(n.start, Math.min(n.end, n.start + 500)));
            }
            for (var _i = 0, _f = Object.entries(n); _i < _f.length; _i++) {
                var _g = _f[_i], key = _g[0], value = _g[1];
                if (['start', 'end', 'loc'].includes(key))
                    continue;
                if (Array.isArray(value))
                    for (var _h = 0, value_1 = value; _h < value_1.length; _h++) {
                        var item = value_1[_h];
                        visit(item);
                    }
                else if (value && typeof value === 'object')
                    visit(value);
            }
        };
        visit(ast);
    };
    for (var _i = 0, scripts_1 = scripts; _i < scripts_1.length; _i++) {
        var code = scripts_1[_i];
        _loop_1(code);
    }
    return { kind: '静态交互结构摘要，不是浏览器执行结果', pages: pages, scriptCount: scripts.length, scriptCharacters: scripts.reduce(function (a, s) { return a + s.length; }, 0), parsedScripts: parsedScripts, unparsedScripts: unparsedScripts, inlineHandlerCount: inlineHandlers.length, inlineHandlerExamples: inlineHandlers.slice(0, 30), eventBindingCount: eventBindingCount, eventBindingExamples: __spreadArray([], bindings, true).slice(0, 25), functionExamples: __spreadArray([], functions, true).slice(0, 60), note: '完整源码仍在本轮材料中。摘要中的代码仅是代表片段，不可用片段长度判断完整实现缺失。未执行点击、页面渲染或后端请求。' };
}
function reviewPrototypeEvidence(source) {
    var key = (0, node_crypto_1.createHash)('sha256').update(source).digest('hex');
    var hit = cache.get(key);
    if (hit)
        return hit;
    var result = collect(source);
    cache.set(key, result);
    if (cache.size > 3)
        cache.delete(cache.keys().next().value);
    return result;
}
