"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.guardMissingScopeDeletionEventTargets = guardMissingScopeDeletionEventTargets;
var acorn_1 = require("acorn");
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
/** Missing optional DOM targets must not abort all subsequent page initialization.
 * Only direct static ID/simple-class event bindings are changed; existing targets,
 * strings, dynamic selectors and unrelated business logic remain untouched. */
function guardMissingScopeDeletionEventTargets(html) {
    var _a, _b, _c, _d;
    var ids = new Set(), classes = new Set();
    var scripts = [];
    function collect(n) { for (var _i = 0, _a = n.attrs || []; _i < _a.length; _i++) {
        var a = _a[_i];
        if (a.name === 'id')
            ids.add(a.value);
        if (a.name === 'class')
            for (var _b = 0, _c = a.value.split(/\s+/); _b < _c.length; _b++) {
                var c = _c[_b];
                classes.add(c);
            }
    } if (n.tagName === 'script')
        scripts.push(n); for (var _d = 0, _e = n.childNodes || []; _d < _e.length; _d++) {
        var c = _e[_d];
        collect(c);
    } }
    collect((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html));
    var edits = [];
    var _loop_1 = function (n) {
        var type = (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'type'; })) === null || _b === void 0 ? void 0 : _b.value;
        if (type && !/^(module|(?:text|application)\/(?:java|ecma)script)$/i.test(type))
            return "continue";
        var loc = n.sourceCodeLocation;
        if (!(loc === null || loc === void 0 ? void 0 : loc.startTag))
            return "continue";
        var offset = loc.startTag.endOffset, source = html.slice(offset, (_d = (_c = loc.endTag) === null || _c === void 0 ? void 0 : _c.startOffset) !== null && _d !== void 0 ? _d : loc.endOffset);
        var tree = void 0;
        try {
            tree = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: type === 'module' ? 'module' : 'script', allowReturnOutsideFunction: true });
        }
        catch (_g) {
            return "continue";
        }
        function visit(node) {
            var _a, _b, _c, _d, _e;
            if (!node || typeof node !== 'object')
                return;
            var m = node.type === 'CallExpression' ? node.callee : null, q = (m === null || m === void 0 ? void 0 : m.type) === 'MemberExpression' && !m.computed && !m.optional && ((_a = m.property) === null || _a === void 0 ? void 0 : _a.name) === 'addEventListener' ? m.object : null;
            if ((q === null || q === void 0 ? void 0 : q.type) === 'CallExpression' && ((_b = q.arguments) === null || _b === void 0 ? void 0 : _b.length) === 1 && ((_c = q.arguments[0]) === null || _c === void 0 ? void 0 : _c.type) === 'Literal' && typeof q.arguments[0].value === 'string') {
                var callee = q.callee, method = (callee === null || callee === void 0 ? void 0 : callee.type) === 'MemberExpression' && !callee.computed && ((_d = callee.object) === null || _d === void 0 ? void 0 : _d.name) === 'document' ? (_e = callee.property) === null || _e === void 0 ? void 0 : _e.name : null, selector = q.arguments[0].value;
                var missing = false;
                if (method === 'getElementById')
                    missing = !ids.has(selector);
                if (method === 'querySelector' && /^\.[A-Za-z_][\w-]*$/.test(selector))
                    missing = !classes.has(selector.slice(1));
                if (method === 'querySelector' && /^#[A-Za-z_][\w-]*$/.test(selector))
                    missing = !ids.has(selector.slice(1));
                if (missing) {
                    var dot = source.lastIndexOf('.', m.property.start);
                    if (dot >= q.end && source.slice(dot, m.property.start).trim() === '.')
                        edits.push({ start: offset + dot, end: offset + dot + 1 });
                }
            }
            for (var _i = 0, _f = Object.entries(node); _i < _f.length; _i++) {
                var _g = _f[_i], key = _g[0], value = _g[1];
                if (key === 'start' || key === 'end')
                    continue;
                if (Array.isArray(value))
                    for (var _h = 0, value_1 = value; _h < value_1.length; _h++) {
                        var child = value_1[_h];
                        visit(child);
                    }
                else if (value && typeof value === 'object')
                    visit(value);
            }
        }
        visit(tree);
    };
    for (var _i = 0, scripts_1 = scripts; _i < scripts_1.length; _i++) {
        var n = scripts_1[_i];
        _loop_1(n);
    }
    var result = html;
    for (var _e = 0, _f = edits.sort(function (a, b) { return b.start - a.start; }); _e < _f.length; _e++) {
        var edit = _f[_e];
        result = result.slice(0, edit.start) + '?.' + result.slice(edit.end);
    }
    return result;
}
