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
exports.createInteractionDependencies = createInteractionDependencies;
var acorn_1 = require("acorn");
function walk(node, visit) {
    if ('tagName' in node)
        visit(node);
    if ('childNodes' in node)
        for (var _i = 0, _a = node.childNodes; _i < _a.length; _i++) {
            var child = _a[_i];
            walk(child, visit);
        }
}
// Inspect code as data only; never execute imported scripts. Follow named local
// handlers and their helpers so an indirect openEdit() does not lose its dialog.
function createInteractionDependencies(doc) {
    var definitions = new Map();
    var add = function (name, code) { return definitions.set(name, __spreadArray(__spreadArray([], (definitions.get(name) || []), true), [code], false)); };
    walk(doc, function (node) {
        if (node.tagName !== 'script' || node.attrs.some(function (a) { return a.name === 'src'; }))
            return;
        var code = node.childNodes.map(function (n) { return 'value' in n ? n.value : ''; }).join('');
        try {
            var ast = (0, acorn_1.parse)(code, { ecmaVersion: 'latest', sourceType: 'script' });
            for (var _i = 0, _a = ast.body; _i < _a.length; _i++) {
                var statement = _a[_i];
                if (statement.type === 'FunctionDeclaration' && statement.id)
                    add(statement.id.name, code.slice(statement.start, statement.end));
                if (statement.type === 'VariableDeclaration')
                    for (var _b = 0, _c = statement.declarations; _b < _c.length; _b++) {
                        var declaration = _c[_b];
                        if (declaration.id.type === 'Identifier' && declaration.init)
                            add(declaration.id.name, '(' + code.slice(declaration.init.start, declaration.init.end) + ')');
                    }
            }
        }
        catch ( /* Import validation owns malformed scripts. */_d) { /* Import validation owns malformed scripts. */ }
    });
    return function (roots) {
        var references = new Set();
        var pending = [];
        var seen = new Set();
        var inspect = function (code) {
            try {
                var ast = (0, acorn_1.parse)(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
                var visit_1 = function (value) {
                    if (!value || typeof value !== 'object')
                        return;
                    if (value.type === 'Identifier')
                        pending.push(value.name);
                    if (value.type === 'Literal' && typeof value.value === 'string')
                        references.add(value.value.replace(/^#/, ''));
                    if (value.type === 'TemplateLiteral' && value.expressions.length === 0)
                        references.add(value.quasis[0].value.cooked);
                    for (var _i = 0, _a = Object.values(value); _i < _a.length; _i++) {
                        var child = _a[_i];
                        if (Array.isArray(child))
                            child.forEach(visit_1);
                        else if (child && typeof child === 'object')
                            visit_1(child);
                    }
                };
                visit_1(ast);
            }
            catch ( /* Non-JavaScript attribute values are handled directly below. */_a) { /* Non-JavaScript attribute values are handled directly below. */ }
        };
        for (var _i = 0, roots_1 = roots; _i < roots_1.length; _i++) {
            var root = roots_1[_i];
            walk(root, function (node) {
                for (var _i = 0, _a = node.attrs; _i < _a.length; _i++) {
                    var attr = _a[_i];
                    if (attr.name.startsWith('on'))
                        inspect(attr.value);
                    else if (attr.name.startsWith('data-') || attr.name === 'href')
                        references.add(attr.value.replace(/^#/, ''));
                }
            });
        }
        while (pending.length) {
            var name_1 = pending.pop();
            if (seen.has(name_1))
                continue;
            seen.add(name_1);
            for (var _a = 0, _b = definitions.get(name_1) || []; _a < _b.length; _a++) {
                var code = _b[_a];
                inspect(code);
            }
        }
        return references;
    };
}
