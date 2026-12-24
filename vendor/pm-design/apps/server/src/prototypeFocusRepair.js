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
exports.guardPrototypeDomFocus = guardPrototypeDomFocus;
var acorn_1 = require("acorn");
/** Guard only standalone, zero-argument focus on DOM lookups and immutable
 * aliases. No business reads, custom focus methods or exception swallowing. */
function guardPrototypeDomFocus(source) {
    var ast;
    try {
        ast = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: 'module' });
    }
    catch (_a) {
        return source;
    }
    var root = { bindings: new Map() }, scopes = new WeakMap();
    var writes = new Set();
    var children = function (n) { return Object.entries(n).flatMap(function (_a) {
        var key = _a[0], v = _a[1];
        return key === 'parent' ? [] : Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object' && typeof x.type === 'string'; }) : v && typeof v === 'object' && typeof v.type === 'string' ? [v] : [];
    }); };
    var patternNames = function (n) { return !n ? [] : n.type === 'Identifier' ? [n.name] : n.type === 'RestElement' ? patternNames(n.argument) : n.type === 'AssignmentPattern' ? patternNames(n.left) : n.type === 'ArrayPattern' ? n.elements.flatMap(patternNames) : n.type === 'ObjectPattern' ? n.properties.flatMap(function (p) { return patternNames(p.type === 'RestElement' ? p.argument : p.value); }) : []; };
    var collect = function (n, parent) {
        var scope = n === ast ? root : /^(?:BlockStatement|FunctionExpression|FunctionDeclaration|ArrowFunctionExpression|CatchClause)$/.test(n.type) ? { parent: parent, bindings: new Map() } : parent;
        scopes.set(n, scope);
        for (var _i = 0, _a = __spreadArray(__spreadArray([], (n.params || []), true), [n.param], false); _i < _a.length; _i++) {
            var param = _a[_i];
            for (var _b = 0, _c = patternNames(param); _b < _c.length; _b++) {
                var name_1 = _c[_b];
                scope.bindings.set(name_1, null);
            }
        }
        if (['FunctionDeclaration', 'ClassDeclaration'].includes(n.type) && n.id)
            parent.bindings.set(n.id.name, null);
        if (n.type === 'FunctionExpression' && n.id)
            scope.bindings.set(n.id.name, null);
        if (n.type === 'VariableDeclarator' && n.id.type !== 'Identifier')
            for (var _d = 0, _e = patternNames(n.id); _d < _e.length; _d++) {
                var name_2 = _e[_d];
                scope.bindings.set(name_2, null);
            }
        if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier')
            scope.bindings.set(n.id.name, n.init);
        if (n.type === 'AssignmentExpression')
            for (var _f = 0, _g = patternNames(n.left); _f < _g.length; _f++) {
                var name_3 = _g[_f];
                writes.add(name_3);
            }
        if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier')
            writes.add(n.argument.name);
        for (var _h = 0, _j = children(n); _h < _j.length; _h++) {
            var child = _j[_h];
            collect(child, scope);
        }
    };
    collect(ast, root);
    var domLookup = function (n) { return (n === null || n === void 0 ? void 0 : n.type) === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && ['querySelector', 'getElementById', 'closest'].includes(n.callee.property.name); };
    var domReceiver = function (n, scope) {
        if (domLookup(n))
            return true;
        if ((n === null || n === void 0 ? void 0 : n.type) !== 'Identifier' || writes.has(n.name))
            return false;
        for (var current = scope; current; current = current.parent) {
            if (current.bindings.has(n.name))
                return domLookup(current.bindings.get(n.name));
        }
        return false;
    };
    var edits = [];
    var visit = function (n) {
        var _a;
        if (n.type === 'ExpressionStatement') {
            var call = n.expression, member = call === null || call === void 0 ? void 0 : call.callee;
            if ((call === null || call === void 0 ? void 0 : call.type) === 'CallExpression' && !call.optional && call.arguments.length === 0 && (member === null || member === void 0 ? void 0 : member.type) === 'MemberExpression' && !member.optional && !member.computed && member.property.name === 'focus' && domReceiver(member.object, scopes.get(n))) {
                // Preserve whitespace/comments between the receiver and property.
                var between = source.slice(member.object.end, member.property.start);
                var dot = (_a = __spreadArray([], (0, acorn_1.tokenizer)(between, { ecmaVersion: 'latest' }), true).find(function (t) { return t.type.label === '.'; })) === null || _a === void 0 ? void 0 : _a.start;
                if (dot !== undefined)
                    edits.push(member.object.end + dot);
            }
        }
        for (var _i = 0, _b = children(n); _i < _b.length; _i++) {
            var child = _b[_i];
            visit(child);
        }
    };
    visit(ast);
    var result = source;
    for (var _i = 0, _b = edits.sort(function (a, b) { return b - a; }); _i < _b.length; _i++) {
        var at = _b[_i];
        result = result.slice(0, at) + '?' + result.slice(at);
    }
    return result;
}
