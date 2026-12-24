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
exports.classifyPrototypePage = classifyPrototypePage;
exports.prototypeHandlerReferences = prototypeHandlerReferences;
exports.buildPrototypePageModel = buildPrototypePageModel;
exports.ownedPrototypePageIds = ownedPrototypePageIds;
exports.prototypeDomPageModel = prototypeDomPageModel;
exports.prototypeDomScreens = prototypeDomScreens;
var prototypePlatform_1 = require("./prototypePlatform");
var acorn_1 = require("acorn");
var tokens = function (value) { return String(value || '').toLowerCase().split(/\s+/).filter(Boolean); };
var excluded = new Set(['script', 'style', 'template', 'textarea', 'title']);
var structural = new Set(['modal-header', 'modal-body', 'modal-footer', 'modal-close', 'drawer-header', 'drawer-body', 'drawer-footer', 'drawer-close']);
function classifyPrototypePage(tag, attrs, mobileOwner) {
    if (mobileOwner === void 0) { mobileOwner = false; }
    if (excluded.has(tag))
        return null;
    var c = tokens(attrs.class);
    if (c.some(function (t) { return structural.has(t); }) || c.some(function (t) { return /^(?:modal|drawer)-overlay$/.test(t); }))
        return null;
    if (c.includes('screen'))
        return 'screen';
    if (c.includes('drawer'))
        return 'drawer';
    if (c.includes('modal') || tag === 'dialog' || attrs.role === 'dialog' || attrs.role === 'alertdialog')
        return 'modal';
    var declared = attrs['data-pm-surface-kind'];
    if (['screen', 'modal', 'drawer'].includes(declared))
        return declared;
    if (mobileOwner && attrs.id && ['detail', 'page', 'screen'].includes(attrs['data-pm-component']) && c.some(function (t) { return /(?:^|[-_])page$/.test(t); }))
        return 'screen';
    // Legacy data-scope roots remain supported, never promote controls or fields.
    if ((attrs['data-scope'] || attrs['data-title'] || attrs['data-scope-id'] && attrs.id) && !['a', 'button', 'input', 'select', 'option', 'label', 'span', 'p', 'td', 'th', 'li', 'img', 'svg'].includes(tag)) {
        if (/drawer|抽屉|侧滑/i.test(attrs.id + ' ' + (attrs['data-title'] || attrs['data-scope'])))
            return 'drawer';
        if (attrs['data-parent-screen'] || attrs['data-host-screen'])
            return 'modal';
        if (/modal|dialog|弹窗|对话框|浮层|弹层/i.test(attrs.id + ' ' + (attrs['data-title'] || attrs['data-scope'])))
            return 'modal';
        return 'screen';
    }
    return null;
}
/** Read literal references from event ASTs; authored function names carry no meaning. */
function prototypeHandlerReferences(source) {
    var result = new Set();
    var tree;
    try {
        tree = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
    }
    catch (_a) {
        return [];
    }
    var walk = function (node) {
        if (!node || typeof node !== 'object')
            return;
        if (node.type === 'CallExpression')
            for (var _i = 0, _a = node.arguments || []; _i < _a.length; _i++) {
                var arg = _a[_i];
                if (arg.type === 'Literal' && typeof arg.value === 'string')
                    result.add(arg.value);
            }
        for (var _b = 0, _c = Object.entries(node); _b < _c.length; _b++) {
            var _d = _c[_b], key = _d[0], value = _d[1];
            if (key === 'start' || key === 'end')
                continue;
            if (Array.isArray(value))
                value.forEach(walk);
            else if (value && typeof value === 'object')
                walk(value);
        }
    };
    walk(tree);
    return __spreadArray([], result, true);
}
function buildPrototypePageModel(nodes) {
    var _a, _b, _c, _d;
    var pages = [], issues = [];
    var byNode = new Map();
    var ancestors = function (index) { var _a, _b; var out = []; for (var i = (_a = nodes[index]) === null || _a === void 0 ? void 0 : _a.parent; i >= 0; i = (_b = nodes[i]) === null || _b === void 0 ? void 0 : _b.parent)
        out.push(i); return out; };
    var _loop_1 = function (i) {
        var n = nodes[i], a = n.attrs;
        var host = ancestors(i).map(function (j) { return byNode.get(j); }).find(function (p) { return (p === null || p === void 0 ? void 0 : p.kind) === 'screen'; });
        var owner = a['data-parent-screen'] || a['data-host-screen'] || a['data-pm-owner'] || a['data-pm-library-owner'];
        var mobileOwner = Boolean((host === null || host === void 0 ? void 0 : host.platform) === 'mobile' && owner === host.id);
        var kind = classifyPrototypePage(n.tag, a, mobileOwner);
        if (!kind)
            return "continue";
        var explicitParent = a['data-parent-screen'] || a['data-host-screen'] || (mobileOwner ? owner : '');
        var heading = ((_a = nodes.find(function (child, index) { return index > i && ancestors(index).includes(i) && (/^h[1-4]$/.test(child.tag) || tokens(child.attrs.class).some(function (c) { return c === 'modal-title' || c === 'drawer-title'; })); })) === null || _a === void 0 ? void 0 : _a.text) || '';
        var label = a['data-title'] || a['aria-label'] || (kind !== 'screen' ? heading : '');
        var p = { manual: a['data-pm-builder'] === '1', id: a.id || '', kind: kind, scope: a['data-scope'] || (mobileOwner ? host === null || host === void 0 ? void 0 : host.scope : '') || '', scopeId: a['data-scope-id'] || '', title: label || a['data-scope'] || a.id || '', label: label, platform: (0, prototypePlatform_1.resolvePrototypePlatform)(a), parentId: explicitParent || null, embedded: a['data-pm-embedded'] === '1', root: false, shared: false, nodeIndex: i, start: n.start, end: n.end };
        byNode.set(i, p);
        pages.push(p);
    };
    for (var i = 0; i < nodes.length; i++) {
        _loop_1(i);
    }
    var _loop_2 = function (i) {
        var p = pages[i], a = nodes[p.nodeIndex].attrs;
        var declared = tokens(a.class).some(function (c) { return ['screen', 'modal', 'drawer'].includes(c); }) || a['data-pm-surface-kind'] || a['data-scope-id'] || a.role === 'dialog' || nodes[p.nodeIndex].tag === 'dialog';
        if (!declared && pages.some(function (child) { return child !== p && child.kind === 'screen' && ancestors(child.nodeIndex).includes(p.nodeIndex); })) {
            pages.splice(i, 1);
            byNode.delete(p.nodeIndex);
        }
    };
    // A legacy scoped wrapper is not a second page when it contains a declared screen.
    for (var i = pages.length - 1; i >= 0; i--) {
        _loop_2(i);
    }
    var byId = new Map();
    var duplicates = new Set();
    for (var _i = 0, pages_1 = pages; _i < pages_1.length; _i++) {
        var p = pages_1[_i];
        if (p.id) {
            if (byId.has(p.id)) {
                duplicates.add(p.id);
                issues.push({ code: 'duplicate-page-id', id: p.id });
            }
            else
                byId.set(p.id, p);
        }
    }
    var incoming = new Map();
    for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.inNav)
            continue;
        var owner = byNode.get(i) || ancestors(i).map(function (j) { return byNode.get(j); }).find(Boolean);
        if (!(owner === null || owner === void 0 ? void 0 : owner.id))
            continue;
        var handlers = Object.entries(n.attrs).filter(function (_a) {
            var k = _a[0];
            return /^on/.test(k);
        }).map(function (_a) {
            var v = _a[1];
            return v;
        }).join(' ');
        var target = n.attrs['data-pm-target'] || '';
        var targets = __spreadArray([target, n.attrs['aria-controls'], ((_b = n.attrs.href) === null || _b === void 0 ? void 0 : _b.startsWith('#')) ? n.attrs.href.slice(1) : ''], prototypeHandlerReferences(handlers), true).filter(Boolean);
        for (var _e = 0, targets_1 = targets; _e < targets_1.length; _e++) {
            var id = targets_1[_e];
            if (id !== owner.id && byId.has(id)) {
                var set = incoming.get(id) || new Set();
                set.add(owner.id);
                incoming.set(id, set);
            }
        }
    }
    var _loop_3 = function (p) {
        var n = nodes[p.nodeIndex], a = n.attrs;
        var enclosing = ancestors(p.nodeIndex).map(function (j) { return byNode.get(j); }).find(Boolean);
        var explicitOwner = a['data-pm-owner'] || a['data-pm-library-owner'];
        if (!p.parentId && explicitOwner && explicitOwner !== p.id && byId.has(explicitOwner))
            p.parentId = explicitOwner;
        if (!p.parentId && (enclosing === null || enclosing === void 0 ? void 0 : enclosing.id) && (!p.scopeId || !enclosing.scopeId || p.scopeId === enclosing.scopeId) && (p.kind !== 'screen' || !p.scope || !enclosing.scope || p.scope === enclosing.scope))
            p.parentId = enclosing.id;
        var triggers = incoming.get(p.id);
        if (!p.parentId && (triggers === null || triggers === void 0 ? void 0 : triggers.size) === 1 && (p.kind !== 'screen' || !p.scope))
            p.parentId = __spreadArray([], triggers, true)[0];
        if (!p.parentId && triggers && triggers.size > 1)
            p.shared = true;
        var parent_1 = p.parentId ? byId.get(p.parentId) : undefined;
        if (p.parentId && (!parent_1 || duplicates.has(p.parentId) || p.scopeId && parent_1.scopeId && p.scopeId !== parent_1.scopeId)) {
            issues.push({ code: parent_1 && p.scopeId && parent_1.scopeId && p.scopeId !== parent_1.scopeId ? 'foreign-page-owner' : 'unresolved-page-owner', id: p.id });
        }
        var scopeKey = function (value) { return value.replace(/\s+/g, '').toLowerCase(); };
        var otherScopeRoot = parent_1 && pages.some(function (other) { return other !== p && other.kind === 'screen' && other.id !== parent_1.id && !other.parentId && other.scope && scopeKey(other.scope) === scopeKey(p.scope) && !ancestors(other.nodeIndex).includes(parent_1.nodeIndex); });
        if (parent_1 && p.scope && parent_1.scope && scopeKey(p.scope) !== scopeKey(parent_1.scope) && !(p.scopeId && p.scopeId === parent_1.scopeId) && otherScopeRoot) {
            // A known independent scope contradicts the legacy parent hint. A detail's
            // display name alone is not such evidence; explicit ownership still wins.
            issues.push({ code: 'foreign-page-owner', id: p.id });
        }
        if (duplicates.has(p.id))
            p.embedded = true;
    };
    for (var _f = 0, pages_2 = pages; _f < pages_2.length; _f++) {
        var p = pages_2[_f];
        _loop_3(p);
    }
    for (var _g = 0, pages_3 = pages; _g < pages_3.length; _g++) {
        var p = pages_3[_g];
        var seen = new Set([p.id]);
        var parent_2 = p.parentId;
        while (parent_2) {
            if (seen.has(parent_2)) {
                issues.push({ code: 'cyclic-page-owner', id: p.id });
                p.parentId = null;
                p.embedded = true;
                break;
            }
            seen.add(parent_2);
            parent_2 = ((_c = byId.get(parent_2)) === null || _c === void 0 ? void 0 : _c.parentId) || null;
        }
        p.root = !p.parentId && !p.embedded && !p.shared && !nodes[p.nodeIndex].attrs['data-pm-auto-action'];
    }
    // Inherit platform only from a proven owning page, never from a neighbour.
    for (var pass = 0; pass < pages.length; pass++) {
        var changed = false;
        for (var _h = 0, pages_4 = pages; _h < pages_4.length; _h++) {
            var p = pages_4[_h];
            if (!p.platform && p.parentId) {
                var v = (_d = byId.get(p.parentId)) === null || _d === void 0 ? void 0 : _d.platform;
                if (v) {
                    p.platform = v;
                    changed = true;
                }
            }
        }
        if (!changed)
            break;
    }
    var auxiliaries = nodes.flatMap(function (n, nodeIndex) { return tokens(n.attrs.class).some(function (c) { return c === 'modal-overlay' || c === 'drawer-overlay'; }) ? [{ id: n.attrs.id || '', parentId: n.attrs['data-parent-screen'] || n.attrs['data-host-screen'] || ancestors(nodeIndex).map(function (j) { var _a; return (_a = byNode.get(j)) === null || _a === void 0 ? void 0 : _a.id; }).find(Boolean) || null, start: n.start, end: n.end, nodeIndex: nodeIndex }] : []; });
    return { pages: pages, issues: issues, auxiliaries: auxiliaries };
}
function ownedPrototypePageIds(model, rootId, scopeId, includeScopeSiblings) {
    if (includeScopeSiblings === void 0) { includeScopeSiblings = false; }
    var root = model.pages.filter(function (p) { return p.id === rootId; });
    if (root.length !== 1 || model.issues.some(function (i) { return i.id === rootId && i.code === 'duplicate-page-id'; }))
        return [];
    scopeId = scopeId || root[0].scopeId;
    if (model.issues.some(function (i) { return i.id === rootId && i.code === 'cyclic-page-owner'; }))
        return [rootId];
    var owned = new Set([rootId]);
    if (includeScopeSiblings && scopeId) {
        var _loop_4 = function (page) {
            if (page.id && page.scopeId === scopeId && !page.shared && !model.issues.some(function (i) { return i.id === page.id && ['cyclic-page-owner', 'duplicate-page-id'].includes(i.code); }))
                owned.add(page.id);
        };
        for (var _i = 0, _a = model.pages; _i < _a.length; _i++) {
            var page = _a[_i];
            _loop_4(page);
        }
    }
    for (var pass = 0; pass < model.pages.length; pass++) {
        var changed = false;
        var _loop_5 = function (p) {
            if (!p.id || owned.has(p.id) || p.shared || model.issues.some(function (i) { return i.id === p.id && ['foreign-page-owner', 'cyclic-page-owner', 'duplicate-page-id'].includes(i.code); }) || !p.parentId || !owned.has(p.parentId))
                return "continue";
            if (scopeId && p.scopeId && p.scopeId !== scopeId)
                return "continue";
            owned.add(p.id);
            changed = true;
        };
        for (var _b = 0, _c = model.pages; _b < _c.length; _b++) {
            var p = _c[_b];
            _loop_5(p);
        }
        if (!changed)
            break;
    }
    return __spreadArray([], owned, true);
}
var domCache = new WeakMap();
var semanticClass = function (value) { return tokens(value).filter(function (t) { return __spreadArray(['screen', 'modal', 'drawer', 'modal-overlay', 'drawer-overlay'], structural, true).includes(t) || /(?:^|[-_])page$/.test(t); }).sort().join(' '); };
var semanticMutation = function (records) { return records.some(function (r) { return r.type === 'childList' ? __spreadArray(__spreadArray([], r.addedNodes, true), r.removedNodes, true).some(function (n) { return n.nodeType === 1; }) : r.attributeName !== 'class' || semanticClass(r.oldValue || '') !== semanticClass(r.target.getAttribute('class') || ''); }); };
/** DOM adapter: the browser's parsed tree uses the same classifier and ownership model. */
function prototypeDomPageModel(doc) {
    var _a;
    var cached = domCache.get(doc);
    if (!cached && typeof ((_a = doc.defaultView) === null || _a === void 0 ? void 0 : _a.MutationObserver) === 'function') {
        var observer = new doc.defaultView.MutationObserver(function (records) { var entry = domCache.get(doc); if (entry && semanticMutation(records))
            entry.dirty = true; });
        observer.observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'id', 'role', 'data-scope', 'data-title', 'aria-label', 'data-scope-id', 'data-pm-platform', 'data-parent-screen', 'data-host-screen', 'data-pm-owner', 'data-pm-library-owner', 'data-pm-component', 'data-pm-embedded', 'data-pm-auto-action', 'data-pm-surface-kind', 'data-pm-target', 'onclick', 'onchange', 'onsubmit'] });
        cached = { dirty: true, observer: observer };
        domCache.set(doc, cached);
    }
    if (cached && semanticMutation(cached.observer.takeRecords()))
        cached.dirty = true;
    if ((cached === null || cached === void 0 ? void 0 : cached.value) && !cached.dirty)
        return cached.value;
    var nodes = [], elements = [];
    var visit = function (el, parent, inNav) { var tag = el.tagName.toLowerCase(); if (excluded.has(tag))
        return; var index = nodes.length; elements.push(el); nodes.push({ tag: tag, attrs: Object.fromEntries(Array.from(el.attributes, function (a) { return [a.name, a.value]; })), parent: parent, start: -1, end: -1, text: /^h[1-4]$/.test(tag) || tokens(el.getAttribute('class') || '').some(function (c) { return c === 'modal-title' || c === 'drawer-title'; }) ? (el.textContent || '').replace(/\s+/g, ' ').trim() : undefined, inNav: inNav || tag === 'nav' }); for (var _i = 0, _a = Array.from(el.children); _i < _a.length; _i++) {
        var child = _a[_i];
        visit(child, index, inNav || tag === 'nav');
    } };
    if (doc.documentElement)
        visit(doc.documentElement, -1, false);
    var value = { model: buildPrototypePageModel(nodes), elements: elements };
    if (cached) {
        cached.value = value;
        cached.dirty = false;
    }
    return value;
}
function prototypeDomScreens(doc) { var _a = prototypeDomPageModel(doc), model = _a.model, elements = _a.elements; return model.pages.filter(function (p) { return p.kind === 'screen'; }).map(function (p) { return elements[p.nodeIndex]; }); }
