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
exports.prepareCanvasPage = prepareCanvasPage;
exports.composeCanvasPages = composeCanvasPages;
exports.composeCanvasMutation = composeCanvasMutation;
exports.canvasLegacyPageIds = canvasLegacyPageIds;
exports.restoredCanvasPage = restoredCanvasPage;
var cssScopeRules_js_1 = require("./cssScopeRules.js");
var parse5_1 = require("parse5");
var acorn_1 = require("acorn");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var walk = function (n, fn) {
    fn(n);
    for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        walk(c, fn);
    }
};
/** The new pages own their CSS and JS namespace; existing source bytes are never serialized. */
function prepareCanvasPage(source, page) {
    if (Buffer.byteLength(source, 'utf8') > 1000000)
        throw Error('单页原型超过大小限制');
    if (!/<\/html\s*>/i.test(source))
        throw Error('页面尚未交付完整 HTML 文件');
    var doc = (0, parse5_1.parse)(source);
    var body, root;
    var styles = [], scripts = [];
    walk(doc, function (n) {
        if (n.tagName === 'body')
            body = n;
        if (attr(n, 'id') === page.surfaceId)
            root = n;
        if (n.tagName === 'style' || n.tagName === 'link')
            styles.push(n);
        if (n.tagName === 'script')
            scripts.push(n);
    });
    var ids = new Set();
    walk(doc, function (n) {
        var _a;
        var id = attr(n, 'id');
        if (!id)
            return;
        if (ids.has(id))
            throw Error('页面存在重复 ID：' + id);
        ids.add(id);
        if (id !== page.surfaceId && !id.startsWith(page.surfaceId + '-') && !((_a = page.legacyIds) === null || _a === void 0 ? void 0 : _a.has(id)))
            throw Error('子元素 ID 必须使用页面前缀 ' + page.surfaceId + '-');
    });
    if (!root || !body)
        throw Error('找不到宿主分配的页面根节点');
    var set = function (key, value) {
        var a = root.attrs.find(function (a) { return a.name === key; });
        if (a)
            a.value = value;
        else
            root.attrs.push({ name: key, value: value });
    };
    set('data-scope-id', page.scopeId);
    set('data-scope', page.title);
    set('data-pm-platform', page.platform);
    set('data-pm-surface-kind', 'screen');
    set('data-pm-canvas-page', '1');
    var prefix = page.id.replace(/[^a-zA-Z0-9]/g, '_') + '_';
    var executable = function (script) { return !attr(script, 'type') || /^(?:module|(?:application|text)\/(?:java|ecma)script)$/i.test(attr(script, 'type')); };
    for (var _i = 0, scripts_1 = scripts; _i < scripts_1.length; _i++) {
        var script = scripts_1[_i];
        if (attr(script, 'src'))
            throw Error('页面脚本必须自包含');
        if (!executable(script))
            continue;
        var text = script.childNodes.map(function (n) { return n.value || ''; }).join('');
        var ast = (0, acorn_1.parse)(text, { ecmaVersion: 'latest', sourceType: attr(script, 'type') === 'module' ? 'module' : 'script' });
        for (var _a = 0, _b = ast.body; _a < _b.length; _a++) {
            var statement = _b[_a];
            var names = [];
            if (['FunctionDeclaration', 'ClassDeclaration'].includes(statement.type) && statement.id)
                names.push(statement.id.name);
            if (statement.type === 'VariableDeclaration')
                for (var _c = 0, _d = statement.declarations; _c < _d.length; _c++) {
                    var d = _d[_c];
                    if (d.id.type !== 'Identifier')
                        throw Error('顶层脚本变量请使用页面专用名称');
                    names.push(d.id.name);
                }
            if (names.some(function (n) { return !n.startsWith(prefix); }))
                throw Error('顶层脚本名称必须以 ' + prefix + ' 开头，以免并行页面互相覆盖');
        }
    }
    var inspectScript = function (node) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j;
        if (!node || typeof node !== 'object')
            return;
        if (node.type === 'AssignmentExpression' && ((_a = node.left) === null || _a === void 0 ? void 0 : _a.type) === 'MemberExpression' && ['window', 'globalThis', 'self'].includes((_b = node.left.object) === null || _b === void 0 ? void 0 : _b.name)) {
            var name_1 = node.left.computed ? (_c = node.left.property) === null || _c === void 0 ? void 0 : _c.value : (_d = node.left.property) === null || _d === void 0 ? void 0 : _d.name;
            if (typeof name_1 !== 'string' || !name_1.startsWith(prefix))
                throw Error('全局脚本赋值必须使用本页命名空间');
        }
        if (node.type === 'CallExpression' && ((_f = (_e = node.callee) === null || _e === void 0 ? void 0 : _e.object) === null || _f === void 0 ? void 0 : _f.name) === 'document' && ((_g = node.callee.property) === null || _g === void 0 ? void 0 : _g.name) === 'getElementById' && typeof ((_h = node.arguments[0]) === null || _h === void 0 ? void 0 : _h.value) === 'string') {
            var id = node.arguments[0].value;
            if (id !== page.surfaceId && !id.startsWith(page.surfaceId + '-') && !((_j = page.legacyIds) === null || _j === void 0 ? void 0 : _j.has(id)))
                throw Error('脚本不能查询其它页面的元素 ID');
        }
        for (var _i = 0, _k = Object.values(node); _i < _k.length; _i++) {
            var value = _k[_i];
            if (Array.isArray(value))
                value.forEach(inspectScript);
            else if (value && typeof value === 'object')
                inspectScript(value);
        }
    };
    for (var _e = 0, _f = scripts.filter(executable); _e < _f.length; _e++) {
        var script = _f[_e];
        inspectScript((0, acorn_1.parse)(script.childNodes.map(function (n) { return n.value || ''; }).join(''), { ecmaVersion: 'latest', sourceType: attr(script, 'type') === 'module' ? 'module' : 'script' }));
    }
    var resources = [];
    var _loop_1 = function (n) {
        n.attrs.push({ name: 'data-pm-canvas-owner', value: page.surfaceId });
        if (n.tagName === 'style') {
            var css = n.childNodes.map(function (c) { return c.value || ''; }).join('');
            n.childNodes = [{ nodeName: '#text', value: (0, prototypeSafety_js_1.scopeCssToSurfaceId)((0, cssScopeRules_js_1.mapCssRuleSelectors)(css, function (selector) {
                        var s = selector.trim();
                        if (/^(?:html\s+)?body$|^html$|^:root$/.test(s))
                            return '#' + page.surfaceId;
                        if (s === '*')
                            return '#' + page.surfaceId + ', #' + page.surfaceId + ' *';
                        return selector;
                    }), page.surfaceId), parentNode: n }];
        }
        if (n.parentNode)
            n.parentNode.childNodes = n.parentNode.childNodes.filter(function (c) { return c !== n; });
        resources.push((0, parse5_1.serializeOuter)(n));
    };
    for (var _g = 0, _h = __spreadArray(__spreadArray([], styles, true), scripts, true); _g < _h.length; _g++) {
        var n = _h[_g];
        _loop_1(n);
    }
    // A worker cannot silently discard body siblings; require its UI in the assigned root.
    if (body.childNodes.some(function (n) { return n !== root && n.tagName && !['script', 'style', 'link'].includes(n.tagName); }))
        throw Error('页面和关联弹窗必须放在分配的根节点内');
    var rootHtml = (0, parse5_1.serializeOuter)(root);
    return { fragment: rootHtml + resources.join('\n'), html: '<!doctype html><html><head></head><body>' + rootHtml + resources.join('\n') + '</body></html>' };
}
function composeCanvasPages(base, fragments) { var source = (0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(base || ''); var addition = fragments.join('\n'); return /<\/body>/i.test(source) ? source.replace(/<\/body>/i, addition + '\n</body>') : source.trim() ? source + '\n' + addition : '<!doctype html><html><head><meta charset="utf-8"></head><body>' + addition + '</body></html>'; }
/** Replace only confirmed page roots and their previously owned resources. */
function composeCanvasMutation(base, pages) {
    var source = (0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(base || '');
    var replacements = [];
    var doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    var modified = new Map(pages.filter(function (p) { return p.operation === 'modify'; }).map(function (p) { return [p.surfaceId, p]; }));
    var found = new Set();
    walk(doc, function (n) {
        var id = attr(n, 'id'), owner = attr(n, 'data-pm-canvas-owner'), loc = n.sourceCodeLocation;
        if (modified.has(id) && loc) {
            if (found.has(id))
                throw Error('已有页面 ID 重复，无法替换：' + id);
            found.add(id);
            replacements.push({ start: loc.startOffset, end: loc.endOffset, text: modified.get(id).fragment });
        }
        else if (owner && modified.has(owner) && loc && ['style', 'script', 'link'].includes(n.tagName))
            replacements.push({ start: loc.startOffset, end: loc.endOffset, text: '' });
    });
    for (var _i = 0, _a = modified.keys(); _i < _a.length; _i++) {
        var id = _a[_i];
        if (!found.has(id))
            throw Error('待修改的页面已不存在：' + id);
    }
    var disjoint = replacements.filter(function (item) { return !replacements.some(function (other) { return other !== item && other.start <= item.start && other.end >= item.end; }); });
    for (var _b = 0, _c = disjoint.sort(function (a, b) { return b.start - a.start; }); _b < _c.length; _b++) {
        var item = _c[_b];
        source = source.slice(0, item.start) + item.text + source.slice(item.end);
    }
    var added = pages.filter(function (p) { return p.operation !== 'modify'; }).map(function (p) { return p.fragment; });
    return added.length ? composeCanvasPages(source, added) : source;
}
function canvasLegacyPageIds(source, surfaceId) {
    var ids = new Set();
    var root;
    walk((0, parse5_1.parse)(source), function (node) { if (attr(node, 'id') === surfaceId)
        root = node; });
    if (root)
        walk(root, function (node) { var id = attr(node, 'id'); if (id)
            ids.add(id); });
    return ids;
}
/** A previously accepted page can be reused without re-scoping its CSS. */
function restoredCanvasPage(page) {
    if (page.fragment)
        return { html: page.html, fragment: page.fragment };
    var doc = (0, parse5_1.parse)(page.html, { sourceCodeLocationInfo: true });
    var body;
    walk(doc, function (n) { if (n.tagName === 'body')
        body = n; });
    if (!body || !page.html.trim())
        throw Error('已完成页面缺少可恢复的内容');
    var loc = body.sourceCodeLocation;
    return { html: page.html, fragment: (loc === null || loc === void 0 ? void 0 : loc.startTag) && (loc === null || loc === void 0 ? void 0 : loc.endTag) ? page.html.slice(loc.startTag.endOffset, loc.endTag.startOffset) : body.childNodes.map(function (node) { return (0, parse5_1.serializeOuter)(node); }).join('') };
}
