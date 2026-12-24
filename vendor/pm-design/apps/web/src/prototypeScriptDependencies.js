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
exports.selectPrototypeScriptDependencies = selectPrototypeScriptDependencies;
var acorn_1 = require("acorn");
function walk(node, visit) {
    if (!node || typeof node !== 'object')
        return;
    if (typeof node.type === 'string')
        visit(node);
    for (var _i = 0, _a = Object.values(node); _i < _a.length; _i++) {
        var value = _a[_i];
        if (Array.isArray(value))
            value.forEach(function (child) { return walk(child, visit); });
        else if (value && typeof value === 'object')
            walk(value, visit);
    }
}
function dependencies(node) {
    var references = new Set(), bound = new Set();
    walk(node, function (n) {
        var _a;
        if (n.type === 'Identifier')
            references.add(n.name);
        if ((n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression')) {
            if ((_a = n.id) === null || _a === void 0 ? void 0 : _a.name)
                bound.add(n.id.name);
            for (var _i = 0, _b = n.params || []; _i < _b.length; _i++) {
                var param = _b[_i];
                if (param.type === 'Identifier')
                    bound.add(param.name);
            }
        }
        if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier')
            bound.add(n.id.name);
    });
    for (var _i = 0, bound_1 = bound; _i < bound_1.length; _i++) {
        var name_1 = bound_1[_i];
        references.delete(name_1);
    }
    return references;
}
/** Copy only referenced top-level declarations from shared authored scripts.
 * Their initialization blocks, old page data and unrelated handlers stay out. */
function selectPrototypeScriptDependencies(shared, markup, owned) {
    var blocks = new Map();
    for (var _i = 0, shared_1 = shared; _i < shared_1.length; _i++) {
        var source = shared_1[_i];
        var tree = void 0;
        try {
            tree = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: 'script' });
        }
        catch (_a) {
            continue;
        }
        for (var _b = 0, _c = tree.body; _b < _c.length; _b++) {
            var node = _c[_b];
            if (node.type === 'FunctionDeclaration' && node.id)
                blocks.set(node.id.name, { source: source.slice(node.start, node.end), node: node });
            if (node.type === 'VariableDeclaration')
                for (var _d = 0, _e = node.declarations; _d < _e.length; _d++) {
                    var declaration = _e[_d];
                    if (declaration.id.type === 'Identifier')
                        blocks.set(declaration.id.name, { source: node.kind + ' ' + source.slice(declaration.start, declaration.end) + ';', node: declaration });
                }
        }
    }
    var ownedBindings = new Set(), pending = new Set();
    for (var _f = 0, _g = markup.matchAll(/\bon[a-z]+\s*=\s*(["'])([\s\S]*?)\1/gi); _f < _g.length; _f++) {
        var attribute = _g[_f];
        for (var _h = 0, _j = attribute[2].matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g); _h < _j.length; _h++) {
            var call = _j[_h];
            pending.add(call[1]);
        }
    }
    for (var _k = 0, owned_1 = owned; _k < owned_1.length; _k++) {
        var source = owned_1[_k];
        var tree = void 0;
        try {
            tree = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: 'script' });
        }
        catch (_l) {
            continue;
        }
        walk(tree, function (node) {
            var _a, _b, _c;
            if (node.type === 'FunctionDeclaration' && node.id)
                ownedBindings.add(node.id.name);
            if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier')
                ownedBindings.add(node.id.name);
            if (node.type === 'AssignmentExpression' && ((_a = node.left) === null || _a === void 0 ? void 0 : _a.type) === 'MemberExpression' && ((_b = node.left.object) === null || _b === void 0 ? void 0 : _b.name) === 'window' && !node.left.computed)
                ownedBindings.add(node.left.property.name);
            if (node.type === 'CallExpression' && node.callee.type === 'Identifier')
                pending.add(node.callee.name);
            if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && !node.callee.computed && ['window', 'globalThis'].includes((_c = node.callee.object) === null || _c === void 0 ? void 0 : _c.name))
                pending.add(node.callee.property.name);
        });
    }
    var selected = new Map();
    var ids = new Set(__spreadArray([], markup.matchAll(/\bid=["']([^"']+)["']/g), true).map(function (match) { return match[1]; }));
    var queue = __spreadArray([], pending, true);
    while (queue.length) {
        var name_2 = queue.shift();
        if (selected.has(name_2) || ownedBindings.has(name_2))
            continue;
        var block = blocks.get(name_2);
        if (!block)
            continue;
        // A helper tied to another scope's concrete node is not a shared dependency.
        var foreign = __spreadArray([], block.source.matchAll(/(getElementById|querySelector)\s*\(\s*["']([^"']+)["']/g), true).some(function (match) {
            var _a;
            var id = match[1] === 'getElementById' ? match[2] : (_a = /^#([\w-]+)$/.exec(match[2])) === null || _a === void 0 ? void 0 : _a[1];
            return !!id && !ids.has(id);
        });
        if (foreign)
            continue;
        selected.set(name_2, block.source);
        for (var _m = 0, _o = dependencies(block.node); _m < _o.length; _m++) {
            var dependency = _o[_m];
            if (blocks.has(dependency) && !selected.has(dependency))
                queue.push(dependency);
        }
    }
    // Initialize transitive constants before their consumers; functions remain hoisted.
    var ordered = [], visiting = new Set(), done = new Set();
    function emit(name) {
        if (done.has(name) || visiting.has(name))
            return;
        visiting.add(name);
        for (var _i = 0, _a = dependencies(blocks.get(name).node); _i < _a.length; _i++) {
            var dependency = _a[_i];
            if (selected.has(dependency))
                emit(dependency);
        }
        visiting.delete(name);
        done.add(name);
        ordered.push(selected.get(name));
    }
    for (var _p = 0, _q = selected.keys(); _p < _q.length; _p++) {
        var name_3 = _q[_p];
        emit(name_3);
    }
    return ordered.join('\n');
}
