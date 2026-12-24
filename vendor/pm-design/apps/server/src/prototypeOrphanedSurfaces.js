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
exports.pruneNewlyOrphanedPrototypeSurfaces = pruneNewlyOrphanedPrototypeSurfaces;
exports.safelyRemovedPrototypeSurfaceIds = safelyRemovedPrototypeSurfaceIds;
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
var acorn_1 = require("acorn");
var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var kind = function (n) { return attr(n, 'class').split(/\s+/).find(function (c) { return ['screen', 'modal', 'drawer'].includes(c); }); };
var inside = function (n, parent) { for (var p = n; p; p = p.parentNode)
    if (p === parent)
        return true; return false; };
var owner = function (n) { for (var p = n.parentNode; p; p = p.parentNode)
    if (kind(p) === 'screen')
        return attr(p, 'id'); return ''; };
var referenceAttrs = new Set(['data-pm-target', 'data-target', 'data-modal-target', 'data-drawer-target', 'data-open', 'aria-controls', 'href']);
var quoted = function (text, id) { return __spreadArray([], text.matchAll(/(['"])(.*?)\1/g), true).some(function (m) { return m[2] === id || m[2] === '#' + id; }); };
function inspect(html) {
    var nodes = [];
    var walk = function (n) { if (['script', 'style', 'template'].includes(n.tagName)) {
        nodes.push(n);
        return;
    } nodes.push(n); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        walk(c);
    } };
    walk((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html, { sourceCodeLocationInfo: true }));
    return nodes;
}
function opens(node, id) {
    return (node.attrs || []).some(function (a) { return referenceAttrs.has(a.name)
        ? a.value.split(/\s+/).some(function (v) { return v === id || v === '#' + id; })
        : /^on/.test(a.name) && quoted(a.value, id); });
}
/** A remaining script-bound entry is evidence against deletion. No business-label matching. */
function scriptEntryExists(nodes, id) {
    var inline = nodes.flatMap(function (n) { return (n.attrs || []).filter(function (a) { return /^on/.test(a.name); }).map(function (a) { return a.value; }); });
    var walk = function (node, visit) { if (!node || typeof node !== 'object')
        return; visit(node); for (var _i = 0, _a = Object.entries(node); _i < _a.length; _i++) {
        var _b = _a[_i], key = _b[0], value = _b[1];
        if (key === 'parent')
            continue;
        if (Array.isArray(value))
            value.forEach(function (n) { return walk(n, visit); });
        else if (value && typeof value === 'object')
            walk(value, visit);
    } };
    var _loop_1 = function (script) {
        var source = (script.childNodes || []).map(function (n) { return n.value || ''; }).join('');
        // Unknown external runtime may still open the surface. Be conservative.
        if (attr(script, 'src'))
            return { value: true };
        try {
            var ast = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: attr(script, 'type') === 'module' ? 'module' : 'script' });
            var found_1 = false;
            walk(ast, function (n) {
                var _a, _b, _c, _d, _e;
                if (n.type === 'CallExpression' && ((_b = (_a = n.callee) === null || _a === void 0 ? void 0 : _a.property) === null || _b === void 0 ? void 0 : _b.name) === 'addEventListener' && quoted(source.slice(n.start, n.end), id))
                    found_1 = true;
                var functionName = n.type === 'FunctionDeclaration' ? (_c = n.id) === null || _c === void 0 ? void 0 : _c.name :
                    n.type === 'VariableDeclarator' && ['ArrowFunctionExpression', 'FunctionExpression'].includes((_d = n.init) === null || _d === void 0 ? void 0 : _d.type) ? (_e = n.id) === null || _e === void 0 ? void 0 : _e.name : null;
                if (functionName && quoted(source.slice(n.start, n.end), id)) {
                    // Arguments and whitespace do not make a surviving handler unreachable.
                    if (inline.some(function (code) { return code.includes(functionName); }))
                        found_1 = true;
                }
            });
            if (found_1)
                return { value: true };
        }
        catch (_b) {
            return { value: true };
        }
    };
    for (var _i = 0, _a = nodes.filter(function (n) { return n.tagName === 'script'; }); _i < _a.length; _i++) {
        var script = _a[_i];
        var state_1 = _loop_1(script);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    return false;
}
/** Remove only newly orphaned, same-owner overlays after their last explicit
 * opening control was removed. Existing orphans, screens, shared surfaces and
 * uncertain script-only navigation are preserved. No semantic guessing. */
function pruneNewlyOrphanedPrototypeSurfaces(before, after) {
    if (!before || before === after)
        return { html: after, removedSurfaceIds: [] };
    var old = inspect(before), next = inspect(after);
    var edits = [], removedSurfaceIds = [];
    var _loop_2 = function (panel) {
        var id = attr(panel, 'id'), parentId = attr(panel, 'data-parent-screen') || owner(panel);
        if (!parentId || attr(panel, 'data-pm-keep') === 'true')
            return "continue";
        var candidates = next.filter(function (n) { return attr(n, 'id') === id; });
        if (candidates.length !== 1)
            return "continue";
        var current = candidates[0];
        if (!['modal', 'drawer'].includes(kind(current) || '') || attr(current, 'data-pm-keep') === 'true')
            return "continue";
        if ((attr(current, 'data-parent-screen') || owner(current)) !== parentId)
            return "continue";
        var oldOpeners = old.filter(function (n) { return !inside(n, panel) && opens(n, id); });
        if (!oldOpeners.length || oldOpeners.some(function (n) { return owner(n) !== parentId; }))
            return "continue";
        // Dropping only a binding or disabling/hiding a button is not deleting an operation.
        if (oldOpeners.some(function (n) {
            var stable = attr(n, 'id') || attr(n, 'data-pm-node-id');
            return !stable || next.some(function (candidate) { return attr(candidate, 'id') === stable || attr(candidate, 'data-pm-node-id') === stable; });
        }))
            return "continue";
        if (next.some(function (n) { return !inside(n, current) && opens(n, id); }) || scriptEntryExists(next, id))
            return "continue";
        var location_1 = current.sourceCodeLocation;
        if (!(location_1 === null || location_1 === void 0 ? void 0 : location_1.endOffset))
            return "continue";
        edits.push({ start: location_1.startOffset, end: location_1.endOffset });
        removedSurfaceIds.push(id);
        for (var _c = 0, _d = next.filter(function (n) { return attr(n, 'data-close') === id && /\b(?:[\w-]*overlay|[\w-]*mask|backdrop)\b/.test(attr(n, 'class')); }); _c < _d.length; _c++) {
            var mask = _d[_c];
            var loc = mask.sourceCodeLocation;
            if (loc === null || loc === void 0 ? void 0 : loc.endOffset)
                edits.push({ start: loc.startOffset, end: loc.endOffset });
        }
    };
    for (var _i = 0, _a = old.filter(function (n) { return ['modal', 'drawer'].includes(kind(n) || '') && attr(n, 'id'); }); _i < _a.length; _i++) {
        var panel = _a[_i];
        _loop_2(panel);
    }
    var outer = edits.filter(function (e, i) { return !edits.some(function (p, j) { return j !== i && p.start <= e.start && p.end >= e.end && (p.start < e.start || p.end > e.end || j < i); }); }).sort(function (a, b) { return b.start - a.start; });
    var html = after;
    for (var _b = 0, outer_1 = outer; _b < outer_1.length; _b++) {
        var e = outer_1[_b];
        html = html.slice(0, e.start) + html.slice(e.end);
    }
    return { html: html, removedSurfaceIds: removedSurfaceIds };
}
/** Re-prove cascade deletions from source rather than trusting an AI removal list.
 * Temporarily restore missing overlays so the same conservative cleanup can check
 * deleted controls, surviving scripts, shared entries and explicit keep markers. */
function safelyRemovedPrototypeSurfaceIds(before, after, allowedOwnerIds) {
    if (!allowedOwnerIds.length || before === after)
        return new Set();
    var old = inspect(before), next = inspect(after), owners = new Set(allowedOwnerIds);
    var restored = [];
    var _loop_3 = function (panel) {
        var id = attr(panel, 'id'), parentId = attr(panel, 'data-parent-screen') || owner(panel);
        if (!owners.has(parentId) || next.some(function (n) { return attr(n, 'id') === id; }))
            return "continue";
        // Losing the owner page is never a legitimate cascade.
        if (!next.some(function (n) { return attr(n, 'id') === parentId && kind(n) === 'screen'; }))
            return "continue";
        var loc = panel.sourceCodeLocation;
        if (!(loc === null || loc === void 0 ? void 0 : loc.endOffset))
            return "continue";
        var html = before.slice(loc.startOffset, loc.endOffset);
        if (!attr(panel, 'data-parent-screen')) {
            var escaped = parentId.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
            html = html.replace(/^(<[^\s>]+)/, "$1 data-parent-screen=\"".concat(escaped, "\""));
        }
        restored.push(html);
    };
    for (var _i = 0, _a = old.filter(function (n) { return ['modal', 'drawer'].includes(kind(n) || '') && attr(n, 'id'); }); _i < _a.length; _i++) {
        var panel = _a[_i];
        _loop_3(panel);
    }
    if (!restored.length)
        return new Set();
    var restoredHtml = after.replace(/<\/body\s*>/i, function () { return restored.join('') + '</body>'; });
    var candidate = restoredHtml === after ? after + restored.join('') : restoredHtml;
    return new Set(pruneNewlyOrphanedPrototypeSurfaces(before, candidate).removedSurfaceIds);
}
