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
exports.discoverPrototypeAutoPages = discoverPrototypeAutoPages;
exports.indexUnmarkedPrototypeSource = indexUnmarkedPrototypeSource;
exports.autoPageSourceHtml = autoPageSourceHtml;
exports.assertUnrelatedAutoPagesRetained = assertUnrelatedAutoPagesRetained;
var parse5_1 = require("parse5");
var acorn_1 = require("acorn");
var prototypeIdentityDigest_1 = require("./prototypeIdentityDigest");
var attr = function (n, k) { var _a, _b; return ((_b = (_a = n === null || n === void 0 ? void 0 : n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var text = function (n) { return (n === null || n === void 0 ? void 0 : n.nodeName) === '#text' ? n.value : ['script', 'style', 'template'].includes(n === null || n === void 0 ? void 0 : n.tagName) ? '' : ((n === null || n === void 0 ? void 0 : n.childNodes) || []).map(text).join(''); };
var walk = function (node, visit, parent) {
    if (parent === void 0) { parent = null; }
    if (!node || typeof node !== 'object')
        return;
    visit(node, parent);
    for (var _i = 0, _a = Object.entries(node); _i < _a.length; _i++) {
        var _b = _a[_i], key = _b[0], value = _b[1];
        if (['parent', 'parentNode', 'loc', 'sourceCodeLocation'].includes(key))
            continue;
        if (Array.isArray(value)) {
            for (var _c = 0, value_1 = value; _c < value_1.length; _c++) {
                var child = value_1[_c];
                if (child && typeof child === 'object')
                    walk(child, visit, node);
            }
        }
        else if (value && typeof value === 'object')
            walk(value, visit, node);
    }
};
var literal = function (n) { return (n === null || n === void 0 ? void 0 : n.type) === 'Literal' && typeof n.value === 'string' ? n.value : (n === null || n === void 0 ? void 0 : n.type) === 'TemplateLiteral' && !n.expressions.length ? n.quasis.map(function (q) { return q.value.cooked; }).join('') : null; };
var identifier = function (n) { var _a; return (n === null || n === void 0 ? void 0 : n.type) === 'Identifier' ? n.name : (n === null || n === void 0 ? void 0 : n.type) === 'MemberExpression' && !n.computed ? identifier(n.object) + '.' + ((_a = n.property) === null || _a === void 0 ? void 0 : _a.name) : ''; };
var markup = function (node) { var best = ''; walk(node, function (n) { var value = n.type === 'TemplateLiteral' ? n.quasis.map(function (q) { return q.value.cooked || ''; }).join('') : literal(n); if (value && /<[a-z][\w:-]*\b/i.test(value) && value.length > best.length)
    best = value; }); return best; };
var heading = function (html) { var doc = (0, parse5_1.parseFragment)(html); var result = ''; var visit = function (n) { if (!result && (/^h[1-3]$/.test(n.tagName || '') || attr(n, 'role') === 'heading'))
    result = text(n).replace(/\s+/g, ' ').trim(); if (!['script', 'style', 'template'].includes(n.tagName))
    for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        visit(c);
    } }; visit(doc); return result; };
var pageId = function (key) { return 'pm-auto-' + (0, prototypeIdentityDigest_1.prototypeIdentityDigest)(key, 16); };
function htmlNodes(source) { var doc = /<html\b|<!doctype/i.test(source) ? (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true }) : (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true }); var nodes = []; var visit = function (n) { if (n.tagName)
    nodes.push(n); if (!['script', 'style', 'template'].includes(n.tagName))
    for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        visit(c);
    } }; visit(doc); return nodes; }
function isMarked(n) { return /(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n, 'class')) || !!attr(n, 'data-pm-surface-kind') || !!attr(n, 'data-scope') || !!attr(n, 'data-scope-id') || n.tagName === 'dialog' || ['dialog', 'alertdialog'].includes(attr(n, 'role')); }
function isInsideMarked(n) { for (var p = n; p; p = p.parentNode)
    if (isMarked(p))
        return true; return false; }
function getDocumentTarget(n, variables, seen) {
    var _a;
    if (seen === void 0) { seen = new Set(); }
    if ((n === null || n === void 0 ? void 0 : n.type) === 'Identifier') {
        if (seen.has(n.name))
            return '';
        seen.add(n.name);
        var value = variables.get(n.name);
        if ((value === null || value === void 0 ? void 0 : value.type) === 'CallExpression' && identifier(value.callee) === 'document.createElement')
            return '@binding:' + n.name;
        return getDocumentTarget(value, variables, seen);
    }
    if (identifier(n) === 'document.body')
        return '@body';
    if ((n === null || n === void 0 ? void 0 : n.type) === 'CallExpression' && identifier(n.callee) === 'document.getElementById')
        return literal(n.arguments[0]) || '';
    if ((n === null || n === void 0 ? void 0 : n.type) === 'CallExpression' && identifier(n.callee) === 'document.querySelector') {
        var selector = literal(n.arguments[0]);
        if (selector === 'body')
            return '@body';
        return ((_a = selector === null || selector === void 0 ? void 0 : selector.match(/^#([\w-]+)$/)) === null || _a === void 0 ? void 0 : _a[1]) || '';
    }
    return '';
}
function discoverPrototypeAutoPages(source) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
    if (!source.trim())
        return [];
    var nodes = htmlNodes(source), byId = new Map(nodes.filter(function (n) { return attr(n, 'id'); }).map(function (n) { return [attr(n, 'id'), n]; }));
    var scripts = nodes.filter(function (n) { var _a; return n.tagName === 'script' && !attr(n, 'src') && !((_a = n.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return /^data-pm-/.test(a.name); })) && (!attr(n, 'type') || /^(module|(?:text|application)\/(?:java|ecma)script)$/i.test(attr(n, 'type'))); });
    var entries = [], functions = [], variables = new Map(), objects = new Map();
    var calls = [];
    var staticTargets = new Set(), selectors = new Set();
    var _loop_1 = function (script) {
        var loc = script.sourceCodeLocation;
        if (!(loc === null || loc === void 0 ? void 0 : loc.startTag))
            return "continue";
        var offset = loc.startTag.endOffset, body = source.slice(offset, (_b = (_a = loc.endTag) === null || _a === void 0 ? void 0 : _a.startOffset) !== null && _b !== void 0 ? _b : loc.endOffset);
        var ast = void 0;
        try {
            ast = (0, acorn_1.parse)(body, { ecmaVersion: 'latest', sourceType: attr(script, 'type') === 'module' ? 'module' : 'script' });
        }
        catch (_5) {
            return "continue";
        }
        walk(ast, function (n, parent) {
            var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
            if (n.type === 'VariableDeclarator' && ((_a = n.id) === null || _a === void 0 ? void 0 : _a.type) === 'Identifier') {
                variables.set(n.id.name, n.init);
                if (((_b = n.init) === null || _b === void 0 ? void 0 : _b.type) === 'ObjectExpression')
                    objects.set(n.id.name, { node: n.init, offset: offset, scriptEnd: (_d = (_c = loc.endTag) === null || _c === void 0 ? void 0 : _c.startOffset) !== null && _d !== void 0 ? _d : loc.endOffset });
            }
            if (n.type === 'FunctionDeclaration' && ((_e = n.id) === null || _e === void 0 ? void 0 : _e.name))
                functions.push({ name: n.id.name, node: n, offset: offset, scriptEnd: (_g = (_f = loc.endTag) === null || _f === void 0 ? void 0 : _f.startOffset) !== null && _g !== void 0 ? _g : loc.endOffset });
            if (n.type === 'VariableDeclarator' && ((_h = n.id) === null || _h === void 0 ? void 0 : _h.type) === 'Identifier' && ['ArrowFunctionExpression', 'FunctionExpression'].includes((_j = n.init) === null || _j === void 0 ? void 0 : _j.type))
                functions.push({ name: n.id.name, node: n.init, offset: offset, scriptEnd: (_l = (_k = loc.endTag) === null || _k === void 0 ? void 0 : _k.startOffset) !== null && _l !== void 0 ? _l : loc.endOffset });
            if (n.type === 'AssignmentExpression' && ['ArrowFunctionExpression', 'FunctionExpression'].includes((_m = n.right) === null || _m === void 0 ? void 0 : _m.type)) {
                var name_1 = identifier(n.left);
                if (/^(?:window\.)?[A-Za-z_$][\w$]*$/.test(name_1))
                    functions.push({ name: name_1.replace(/^window\./, ''), node: n.right, offset: offset, scriptEnd: (_p = (_o = loc.endTag) === null || _o === void 0 ? void 0 : _o.startOffset) !== null && _p !== void 0 ? _p : loc.endOffset });
            }
            if (n.type === 'CallExpression') {
                var name_2 = identifier(n.callee);
                if (name_2 && n.arguments.length <= 1)
                    calls.push({ name: name_2.replace(/^window\./, ''), argument: literal(n.arguments[0]), node: n, offset: offset, scriptEnd: (_r = (_q = loc.endTag) === null || _q === void 0 ? void 0 : _q.startOffset) !== null && _r !== void 0 ? _r : loc.endOffset });
                if (name_2 === 'document.querySelectorAll') {
                    var selector = literal(n.arguments[0]);
                    if (selector && /^\.[\w-]+$/.test(selector) && /\.(?:display|classList)|\bhidden\b/.test(body))
                        selectors.add(selector.slice(1));
                }
            }
        });
    };
    for (var _i = 0, scripts_1 = scripts; _i < scripts_1.length; _i++) {
        var script = scripts_1[_i];
        _loop_1(script);
    }
    for (var _s = 0, objects_1 = objects; _s < objects_1.length; _s++) {
        var _t = objects_1[_s], owner = _t[0], object = _t[1];
        for (var _u = 0, _v = object.node.properties; _u < _v.length; _u++) {
            var property = _v[_u];
            if (property.type !== 'Property' || property.computed || !['FunctionExpression', 'ArrowFunctionExpression'].includes((_c = property.value) === null || _c === void 0 ? void 0 : _c.type))
                continue;
            var key = (_d = property.key.name) !== null && _d !== void 0 ? _d : literal(property.key);
            if (typeof key !== 'string' || !/^[$A-Z_a-z][$\w]*$/.test(key))
                continue;
            functions.push({ name: owner + '.' + key, node: property.value, offset: object.offset, scriptEnd: object.scriptEnd });
        }
    }
    var _loop_2 = function (n) {
        if (['script', 'style', 'template'].includes(n.tagName))
            return "continue";
        var _loop_8 = function (a) {
            if (/^on/.test(a.name)) {
                var ast = void 0;
                try {
                    ast = (0, acorn_1.parse)(a.value, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
                }
                catch (_8) {
                    return "continue";
                }
                walk(ast, function (x) { if (x.type === 'CallExpression') {
                    var name_3 = identifier(x.callee).replace(/^window\./, '');
                    if (name_3 && x.arguments.length <= 1) {
                        var argument = literal(x.arguments[0]);
                        calls.push({ name: name_3, argument: argument, label: text(n).trim(), inline: n });
                        if (argument && byId.has(argument) && (!name_3.startsWith('document.') || /\.hidden\s*=|\.style\.display\s*=|\.classList\.(?:add|toggle|remove)/.test(a.value)))
                            staticTargets.add(argument);
                    }
                } });
            }
        };
        for (var _6 = 0, _7 = n.attrs || []; _6 < _7.length; _6++) {
            var a = _7[_6];
            _loop_8(a);
        }
    };
    // Inline navigation is evidence even when the function name is authored freely.
    for (var _w = 0, nodes_1 = nodes; _w < nodes_1.length; _w++) {
        var n = nodes_1[_w];
        _loop_2(n);
    }
    var usedContainers = new Set();
    var _loop_3 = function (fn) {
        var containerId = '';
        var maps = new Set(), switches = [];
        walk(fn.node.body, function (n) {
            var _a, _b, _c, _d, _e;
            if (n.type === 'AssignmentExpression' && ((_a = n.left) === null || _a === void 0 ? void 0 : _a.type) === 'MemberExpression' && ['innerHTML', 'outerHTML', 'textContent'].includes((_b = n.left.property) === null || _b === void 0 ? void 0 : _b.name)) {
                var id = getDocumentTarget(n.left.object, variables);
                if (id)
                    containerId = id;
            }
            if (n.type === 'CallExpression' && ((_c = n.callee) === null || _c === void 0 ? void 0 : _c.type) === 'MemberExpression' && ['replaceChildren', 'appendChild', 'append'].includes((_d = n.callee.property) === null || _d === void 0 ? void 0 : _d.name)) {
                var id = getDocumentTarget(n.callee.object, variables);
                if (id)
                    containerId = id;
            }
            if (n.type === 'MemberExpression' && ((_e = n.object) === null || _e === void 0 ? void 0 : _e.type) === 'Identifier' && objects.has(n.object.name))
                maps.add(n.object.name);
            if (n.type === 'SwitchStatement')
                switches.push(n);
        });
        var container = containerId === '@body' ? nodes.find(function (n) { return n.tagName === 'body'; }) : containerId.startsWith('@binding:') ? { tagName: literal((_f = (_e = variables.get(containerId.slice(9))) === null || _e === void 0 ? void 0 : _e.arguments) === null || _f === void 0 ? void 0 : _f[0]), attrs: [], parentNode: nodes.find(function (n) { return n.tagName === 'body'; }) } : byId.get(containerId);
        if (!container || !['body', 'main', 'div', 'section', 'article'].includes(container.tagName) || isInsideMarked(container))
            return "continue";
        // Transient notifications are feedback, not navigable pages. A function name alone is not a page.
        var transientHint = [fn.name, containerId, attr(container, 'class')].join(' ');
        var businessMarkup = /<(?:h[1-3]|main|section|form|table|input|select|textarea)\b/i.test(markup(fn.node));
        if (['status', 'alert', 'log', 'tooltip'].includes(attr(container, 'role')) || attr(container, 'aria-live') || (/(?:toast|snackbar|notify|notification|tooltip)/i.test(transientHint) && !businessMarkup))
            return "continue";
        var parameter = ((_h = (_g = fn.node.params) === null || _g === void 0 ? void 0 : _g[0]) === null || _h === void 0 ? void 0 : _h.name) || ((_l = (_k = (_j = fn.node.params) === null || _j === void 0 ? void 0 : _j[0]) === null || _k === void 0 ? void 0 : _k.left) === null || _l === void 0 ? void 0 : _l.name) || '';
        var fnCalls = calls.filter(function (c) { return c.name === fn.name; });
        var add = function (key, ref, template) {
            var _a, _b, _c, _d, _e, _f, _g;
            var call = fnCalls.find(function (c) { return (c.argument || '') === key && c.label; });
            var title = heading(template) || (call === null || call === void 0 ? void 0 : call.label) || key || heading(markup(fn.node)) || fn.name;
            if (!title)
                return;
            entries.push({ id: pageId(fn.name + '\0' + key), title: title, platform: (function () { for (var n = container; n; n = n.parentNode) {
                    var p = attr(n, 'data-pm-platform');
                    if (p === 'mobile' || p === 'web')
                        return p;
                } return null; })(), parentId: null, ref: __assign(__assign(__assign(__assign({}, ref), { functionName: fn.name }), (key ? { argument: key } : {})), { containerId: containerId, parameter: parameter, bodyStart: fn.offset + (((_a = fn.node.body) === null || _a === void 0 ? void 0 : _a.start) || 0), bodyEnd: fn.offset + (((_b = fn.node.body) === null || _b === void 0 ? void 0 : _b.end) || 0), instrumentAt: fn.offset + ((_e = (_d = (((_c = fn.node.body) === null || _c === void 0 ? void 0 : _c.body) || []).filter(function (n, i, all) { return n.directive && all.slice(0, i).every(function (x) { return x.directive; }); }).at(-1)) === null || _d === void 0 ? void 0 : _d.end) !== null && _e !== void 0 ? _e : (((_f = fn.node.body) === null || _f === void 0 ? void 0 : _f.start) || 0) + 1), scriptEnd: fn.scriptEnd, expressionBody: ((_g = fn.node.body) === null || _g === void 0 ? void 0 : _g.type) !== 'BlockStatement' }), template: template, dynamic: true });
            usedContainers.add(containerId);
        };
        for (var _9 = 0, maps_1 = maps; _9 < maps_1.length; _9++) {
            var mapName = maps_1[_9];
            var object = objects.get(mapName);
            var props = object.node.properties.filter(function (p) { return p.type === 'Property' && !p.computed && markup(p.value); });
            if (props.length < 1)
                continue;
            for (var _10 = 0, props_1 = props; _10 < props_1.length; _10++) {
                var property = props_1[_10];
                var key = (_m = property.key.name) !== null && _m !== void 0 ? _m : literal(property.key);
                if (typeof key !== 'string')
                    continue;
                add(key, { kind: 'property', start: object.offset + property.start, end: object.offset + property.end, scriptStart: object.offset, owner: mapName, key: key }, markup(property.value));
            }
        }
        if (entries.some(function (e) { return e.ref.functionName === fn.name; }))
            return "continue";
        for (var _11 = 0, switches_1 = switches; _11 < switches_1.length; _11++) {
            var branch = switches_1[_11];
            for (var _12 = 0, _13 = branch.cases; _12 < _13.length; _12++) {
                var item = _13[_12];
                var key = literal(item.test), template = markup(item);
                if (key && template)
                    add(key, { kind: 'case', start: fn.offset + item.start, end: fn.offset + item.end, scriptStart: fn.offset, key: key }, template);
            }
        }
        if (entries.some(function (e) { return e.ref.functionName === fn.name; }))
            return "continue";
        var argumentsUsed = __spreadArray([], new Set(fnCalls.map(function (c) { return c.argument; }).filter(function (x) { return x !== null; })), true);
        if (argumentsUsed.length)
            for (var _14 = 0, argumentsUsed_1 = argumentsUsed; _14 < argumentsUsed_1.length; _14++) {
                var key = argumentsUsed_1[_14];
                add(key, { kind: 'renderer', start: fn.offset + fn.node.start, end: fn.offset + fn.node.end, scriptStart: fn.offset }, markup(fn.node));
            }
        else if (fnCalls.length)
            add('', { kind: 'function', start: fn.offset + fn.node.start, end: fn.offset + fn.node.end, scriptStart: fn.offset }, markup(fn.node));
    };
    for (var _x = 0, functions_1 = functions; _x < functions_1.length; _x++) {
        var fn = functions_1[_x];
        _loop_3(fn);
    }
    // Resolve child pages from template-local controls. Global menus declare roots.
    var rootIds = new Set(entries.filter(function (e) { return calls.some(function (c) { return c.name === e.ref.functionName && (c.argument || '') === (e.ref.argument || '') && c.inline; }); }).map(function (e) { return e.id; }));
    var incoming = new Map();
    var _loop_4 = function (entry) {
        for (var _15 = 0, _16 = htmlNodes(entry.template); _15 < _16.length; _15++) {
            var node = _16[_15];
            var inNav = false;
            for (var parent_1 = node; parent_1; parent_1 = parent_1.parentNode)
                if (parent_1.tagName === 'nav')
                    inNav = true;
            if (inNav)
                continue;
            for (var _17 = 0, _18 = node.attrs || []; _17 < _18.length; _17++) {
                var attribute = _18[_17];
                if (!/^on/.test(attribute.name))
                    continue;
                var tree = void 0;
                try {
                    tree = (0, acorn_1.parse)(attribute.value, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
                }
                catch (_19) {
                    continue;
                }
                walk(tree, function (call) {
                    if (call.type !== 'CallExpression')
                        return;
                    var fn = identifier(call.callee).replace(/^window\./, '');
                    var arg = literal(call.arguments[0]) || '';
                    for (var _i = 0, entries_4 = entries; _i < entries_4.length; _i++) {
                        var target = entries_4[_i];
                        if (target.id !== entry.id && target.ref.functionName === fn && (target.ref.argument || '') === arg) {
                            var set = incoming.get(target.id) || new Set();
                            set.add(entry.id);
                            incoming.set(target.id, set);
                        }
                    }
                });
            }
        }
    };
    for (var _y = 0, entries_1 = entries; _y < entries_1.length; _y++) {
        var entry = entries_1[_y];
        _loop_4(entry);
    }
    for (var _z = 0, entries_2 = entries; _z < entries_2.length; _z++) {
        var entry = entries_2[_z];
        var parents = incoming.get(entry.id);
        if (!rootIds.has(entry.id) && (parents === null || parents === void 0 ? void 0 : parents.size) === 1)
            entry.parentId = __spreadArray([], parents, true)[0];
    }
    // Static unmarked siblings are identified by actual navigation/toggle evidence.
    var candidates = nodes.filter(function (n) { return !isMarked(n) && !isInsideMarked(n) && !usedContainers.has(attr(n, 'id')) && ['main', 'section', 'article', 'div'].includes(n.tagName) && !!n.sourceCodeLocation && ((staticTargets.has(attr(n, 'id'))) || attr(n, 'class').split(/\s+/).some(function (c) { return selectors.has(c); })) && (!!heading(source.slice(n.sourceCodeLocation.startOffset, n.sourceCodeLocation.endOffset)) || calls.some(function (c) { return c.inline && c.argument === attr(n, 'id') && c.label && !c.name.startsWith('document.'); })); });
    if (!candidates.length && !entries.length && !nodes.some(function (n) { return isMarked(n) && n.tagName !== 'dialog' && !['dialog', 'alertdialog'].includes(attr(n, 'role')) && !/(?:^|\s)(modal|drawer)(?:\s|$)/.test(attr(n, 'class')); })) {
        var mains = nodes.filter(function (n) { var _a, _b; return n.tagName === 'main' && !!heading(source.slice(((_a = n.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.startOffset) || 0, ((_b = n.sourceCodeLocation) === null || _b === void 0 ? void 0 : _b.endOffset) || 0)); });
        if (mains.length === 1)
            candidates.push(mains[0]);
        else {
            var roots = nodes.filter(function (n) { var _a; return ((_a = n.parentNode) === null || _a === void 0 ? void 0 : _a.tagName) === 'body' && ['div', 'section', 'article'].includes(n.tagName) && n.sourceCodeLocation && heading(source.slice(n.sourceCodeLocation.startOffset, n.sourceCodeLocation.endOffset)); });
            if (roots.length === 1)
                candidates.push(roots[0]);
            else {
                var body = nodes.find(function (n) { var _a; return n.tagName === 'body' && ((_a = n.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.startTag); });
                if (body && heading(source))
                    candidates.push(body);
            }
        }
    }
    var _loop_5 = function (n) {
        var loc = n.sourceCodeLocation;
        var template = source.slice(loc.startOffset, loc.endOffset), title = attr(n, 'aria-label') || ((_o = calls.find(function (c) { return c.inline && c.argument === attr(n, 'id') && (function () { for (var p = c.inline; p; p = p.parentNode)
            if (['nav', 'aside'].includes(p.tagName))
                return true; return false; })(); })) === null || _o === void 0 ? void 0 : _o.label) || heading(template) || attr(n, 'id');
        if (!title)
            return "continue";
        var knownView = attr(n, 'class').split(/\s+/).some(function (c) { return selectors.has(c); });
        var popup = !knownView && ((_p = n.attrs) === null || _p === void 0 ? void 0 : _p.some(function (a) { return a.name === 'hidden'; })) && calls.some(function (c) { return c.inline && c.argument === attr(n, 'id') && c.name === 'document.getElementById' && /\.hidden\s*=\s*false/.test((c.inline.attrs || []).map(function (a) { return a.value; }).join(' ')); });
        entries.push({ kind: popup ? 'modal' : 'screen', id: attr(n, 'id') || pageId(n.tagName + '\0' + title), title: title, platform: attr(n, 'data-pm-platform') === 'mobile' ? 'mobile' : null, parentId: null, ref: { kind: 'static', start: loc.startOffset, end: loc.endOffset }, template: template, dynamic: false });
    };
    for (var _0 = 0, candidates_1 = candidates; _0 < candidates_1.length; _0++) {
        var n = candidates_1[_0];
        _loop_5(n);
    }
    // Infer static children from actual local navigation, with global menus as roots.
    var staticPages = entries.filter(function (e) { return !e.dynamic; }), staticIncoming = new Map(), globalStatic = new Set();
    var _loop_6 = function (c) {
        var target = staticPages.find(function (e) { return e.id === c.argument; });
        if (!target)
            return "continue";
        var inMenu = false;
        for (var p = c.inline; p; p = p.parentNode)
            if (['nav', 'aside'].includes(p.tagName))
                inMenu = true;
        if (inMenu) {
            globalStatic.add(target.id);
            return "continue";
        }
        var at = (_q = c.inline.sourceCodeLocation) === null || _q === void 0 ? void 0 : _q.startOffset;
        var owner = staticPages.filter(function (e) { return e.id !== target.id && at >= e.ref.start && at < e.ref.end; }).sort(function (a, b) { return (a.ref.end - a.ref.start) - (b.ref.end - b.ref.start); })[0];
        if (owner) {
            var set = staticIncoming.get(target.id) || new Set();
            set.add(owner.id);
            staticIncoming.set(target.id, set);
        }
    };
    for (var _1 = 0, _2 = calls.filter(function (c) { return c.inline && c.argument; }); _1 < _2.length; _1++) {
        var c = _2[_1];
        _loop_6(c);
    }
    for (var _3 = 0, staticPages_1 = staticPages; _3 < staticPages_1.length; _3++) {
        var e = staticPages_1[_3];
        var parents = staticIncoming.get(e.id);
        if (!globalStatic.has(e.id) && (parents === null || parents === void 0 ? void 0 : parents.size) === 1)
            e.parentId = __spreadArray([], parents, true)[0];
    }
    for (var _4 = 0, entries_3 = entries; _4 < entries_3.length; _4++) {
        var e = entries_3[_4];
        var seen = new Set([e.id]);
        var _loop_7 = function (p) {
            if (seen.has(p)) {
                e.parentId = null;
                return out_p_1 = p, "break";
            }
            seen.add(p);
            p = ((_r = entries.find(function (x) { return x.id === p; })) === null || _r === void 0 ? void 0 : _r.parentId) || null;
            out_p_1 = p;
        };
        var out_p_1;
        for (var p = e.parentId; p;) {
            var state_1 = _loop_7(p);
            p = out_p_1;
            if (state_1 === "break")
                break;
        }
    }
    return entries;
}
/** Add only host identities to static markup. Business script and CSS bytes survive. */
function indexUnmarkedPrototypeSource(source) {
    var _a;
    var entries = discoverPrototypeAutoPages(source).filter(function (e) { return !e.dynamic; });
    var result = source;
    for (var _i = 0, _b = entries.sort(function (a, b) { return b.ref.start - a.ref.start; }); _i < _b.length; _i++) {
        var e = _b[_i];
        var open_1 = (_a = source.slice(e.ref.start).match(/^<[A-Za-z][\w:-]*\b(?:[^>"']|"[^"]*"|'[^']*')*>/)) === null || _a === void 0 ? void 0 : _a[0];
        if (!open_1)
            continue;
        var escape_1 = function (s) { return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
        var attrs = " data-pm-surface-kind=\"".concat(e.kind || 'screen', "\" data-scope=\"").concat(escape_1(e.title), "\"");
        if (e.parentId)
            attrs += " data-parent-screen=\"".concat(escape_1(e.parentId), "\"");
        if (!/\bid\s*=/i.test(open_1))
            attrs += " id=\"".concat(escape_1(e.id), "\"");
        result = result.slice(0, e.ref.start) + open_1.replace(/>$/, attrs + '>') + result.slice(e.ref.start + open_1.length);
    }
    return result;
}
function autoPageSourceHtml(source, entry) { return entry.dynamic ? entry.template : source.slice(entry.ref.start, entry.ref.end); }
/** Precise identity protection for automatically discovered pages outside the task. */
function assertUnrelatedAutoPagesRetained(before, after, scopes, surfaceIds) {
    if (surfaceIds === void 0) { surfaceIds = []; }
    var old = discoverPrototypeAutoPages(before), next = discoverPrototypeAutoPages(after);
    if (!old.length)
        return;
    var normalize = function (v) { return v.replace(/\s+/g, '').toLowerCase(); };
    var allowed = new Set(surfaceIds);
    var _loop_9 = function (e) {
        if (scopes.some(function (s) { return normalize(s) === normalize(e.title); }))
            allowed.add(e.id);
    };
    for (var _i = 0, old_1 = old; _i < old_1.length; _i++) {
        var e = old_1[_i];
        _loop_9(e);
    }
    var changed = true;
    while (changed) {
        changed = false;
        for (var _a = 0, old_2 = old; _a < old_2.length; _a++) {
            var e = old_2[_a];
            if (e.parentId && allowed.has(e.parentId) && !allowed.has(e.id)) {
                allowed.add(e.id);
                changed = true;
            }
        }
    }
    var retainedIds = new Set(htmlNodes(after).map(function (n) { return attr(n, 'id'); }).filter(Boolean));
    var missing = old.filter(function (e) { return !allowed.has(e.id) && !retainedIds.has(e.id) && !next.some(function (n) { return n.id === e.id; }) && next.filter(function (n) { return n.title === e.title && n.platform === e.platform; }).length !== 1; });
    if (missing.length)
        throw new Error('候选原型遗漏非本次需求页面：' + missing.map(function (e) { return e.title; }).join('、') + '；正式原型保持不变');
}
