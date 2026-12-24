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
exports.pairedPrototypeBackdrops = pairedPrototypeBackdrops;
exports.authoredOverlayPanelIds = authoredOverlayPanelIds;
exports.repairLegacyOverlayPanelWrapping = repairLegacyOverlayPanelWrapping;
exports.carryPrototypeBackdrops = carryPrototypeBackdrops;
exports.repairMissingPrototypeBackdrops = repairMissingPrototypeBackdrops;
var parse5_1 = require("parse5");
var escapeRe = function (value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
var attr = function (node, name) { var _a, _b; return ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var classes = function (node) { return attr(node, 'class').split(/\s+/).filter(Boolean); };
function parsed(html) { var nodes = []; var visit = function (node) { if (node.tagName)
    nodes.push(node); for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
    var child = _a[_i];
    visit(child);
} }; visit((0, parse5_1.parse)(html, { sourceCodeLocationInfo: true })); return nodes; }
/** Pair by explicit DOM relationships or conventional IDs, never handler names. */
function pairedPrototypeBackdrops(panel, nodes) {
    var id = attr(panel, 'id');
    if (!id)
        return [];
    var ids = new Set([id + 'Overlay', id.replace(/(?:Modal|Drawer)$/, '') + 'Overlay', id + '-overlay', id + '-mask', id + 'Backdrop', id + '-backdrop']);
    return nodes.filter(function (node) { return node !== panel && classes(node).some(function (c) { return /(?:^|[-_])(?:mask|overlay|backdrop)(?:$|[-_])/.test(c); }) &&
        (ids.has(attr(node, 'id')) || ['data-close', 'data-pm-target', 'aria-controls'].some(function (key) { return attr(node, key) === id; })); });
}
/** Match only root selectors; descendant/header rules do not describe the panel. */
function rootRules(html, node) {
    var css = __spreadArray([], html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true).map(function (m) { return m[1]; }).join('\n');
    return __spreadArray([], css.matchAll(/([^{}]+)\{([^{}]*)\}/g), true).filter(function (_a) {
        var selectors = _a[1];
        return selectors.split(',').some(function (raw) {
            var _a;
            var selector = raw.replace(/\/\*[\s\S]*?\*\//g, '').trim();
            if (!/^(?:#[\w-]+)?(?:\.[\w-]+)*$/.test(selector) || !selector)
                return false;
            var id = (_a = selector.match(/^#([\w-]+)/)) === null || _a === void 0 ? void 0 : _a[1];
            if (id && id !== attr(node, 'id'))
                return false;
            return __spreadArray([], selector.matchAll(/\.([\w-]+)/g), true).every(function (m) { return classes(node).includes(m[1]); });
        });
    }).map(function (m) { return m[2]; }).join(';') + ';' + attr(node, 'style');
}
function authoredPanel(html, node, nodes) {
    var id = attr(node, 'id');
    if (!id)
        return false;
    var masks = pairedPrototypeBackdrops(node, nodes).filter(function (n) { return n.parentNode === node.parentNode || node.parentNode === n; });
    if (masks.length !== 1)
        return false;
    var rules = rootRules(html, node);
    // A separately positioned, bounded card owns its header/body/footer layout.
    return /position\s*:\s*(?:fixed|absolute)\b/i.test(rules) && /width\s*:\s*(?:\d+(?:px|rem)|(?:min|max|clamp)\()/i.test(rules);
}
function authoredOverlayPanelIds(html) {
    var nodes = parsed(html);
    return new Set(nodes.filter(function (n) { return classes(n).some(function (c) { return c === 'modal' || c === 'drawer'; }) && authoredPanel(html, n, nodes); }).map(function (n) { return attr(n, 'id'); }));
}
/** Remove only the exact legacy baseline rule family. Its terminal rule bounds
 * the removal so subsequent author CSS is never consumed. */
function stripOwnedBaseline(html, id) {
    var escaped = escapeRe(id);
    var pattern = new RegExp('/\\*\\s*pm-overlay-baseline:' + escaped + '\\s*\\*/[\\s\\S]*?#' + escaped + ' \\.modal-footer button\\.primary\\s*\\{[^}]*\\}', 'g');
    return html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, function (_, open, css, close) { return open + css.replace(pattern, '') + close; });
}
/** Repair old saved documents only where a generated baseline and a separate
 * authored card can both be proven. No authored panel IDs or handlers change. */
function repairLegacyOverlayPanelWrapping(source) {
    var ids = __spreadArray([], source.matchAll(/\/\*\s*pm-overlay-baseline:([\w-]+)\s*\*\//g), true).map(function (m) { return m[1]; });
    if (!ids.length)
        return source;
    var clean = source;
    for (var _i = 0, ids_1 = ids; _i < ids_1.length; _i++) {
        var id = ids_1[_i];
        clean = stripOwnedBaseline(clean, id);
    }
    var nodes = parsed(clean), repairIds = new Set(nodes.filter(function (n) { return ids.includes(attr(n, 'id')) && authoredPanel(clean, n, nodes); }).map(function (n) { return attr(n, 'id'); }));
    if (!repairIds.size)
        return source;
    var result = source;
    for (var _a = 0, repairIds_1 = repairIds; _a < repairIds_1.length; _a++) {
        var id = repairIds_1[_a];
        result = stripOwnedBaseline(result, id);
    }
    var edits = [];
    for (var _b = 0, _c = parsed(result); _b < _c.length; _b++) {
        var node = _c[_b];
        if (!repairIds.has(attr(node, 'id')))
            continue;
        var children = (node.childNodes || []).filter(function (n) { return n.tagName; });
        if (children.length !== 1 || classes(children[0]).join(' ') !== 'modal-dialog')
            continue;
        var wrapper = children[0], loc = wrapper.sourceCodeLocation;
        if (!(loc === null || loc === void 0 ? void 0 : loc.startTag) || !(loc === null || loc === void 0 ? void 0 : loc.endTag) || attr(wrapper, 'id') || attr(wrapper, 'style'))
            continue;
        if (!(wrapper.childNodes || []).some(function (n) { return classes(n).some(function (c) { return /^modal-(?:header|body|footer)$/.test(c); }); }))
            continue;
        edits.push({ start: loc.startTag.startOffset, end: loc.startTag.endOffset }, { start: loc.endTag.startOffset, end: loc.endTag.endOffset });
    }
    for (var _d = 0, _e = edits.sort(function (a, b) { return b.start - a.start; }); _d < _e.length; _d++) {
        var e = _e[_d];
        result = result.slice(0, e.start) + result.slice(e.end);
    }
    return result;
}
/** Carry an empty, uniquely paired backdrop together with its authorized panel.
 * A backdrop is a dependency, not a second independently selectable surface. */
function carryPrototypeBackdrops(source, target, panelIds) {
    var _a, _b;
    var sourceNodes = parsed(source), targetNodes = parsed(target), edits = [];
    var ids = new Set(targetNodes.map(function (n) { return attr(n, 'id'); }).filter(Boolean));
    var _loop_1 = function (panel) {
        var id = attr(panel, 'id');
        if (!id || panelIds && !panelIds.has(id) || !classes(panel).some(function (c) { return c === 'modal' || c === 'drawer'; }))
            return "continue";
        var originals = sourceNodes.filter(function (n) { return attr(n, 'id') === id; });
        if (originals.length !== 1)
            return "continue";
        var masks = pairedPrototypeBackdrops(originals[0], sourceNodes);
        if (masks.length !== 1)
            return "continue";
        var mask = masks[0], maskId = attr(mask, 'id'), loc = mask.sourceCodeLocation;
        if (ids.has(maskId) || !(loc === null || loc === void 0 ? void 0 : loc.endTag) || !((_a = panel.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.startTag))
            return "continue";
        if (mask.parentNode !== originals[0].parentNode || ((_b = mask.childNodes) === null || _b === void 0 ? void 0 : _b.some(function (n) { return n.tagName || n.nodeName === '#text' && n.value.trim(); })))
            return "continue";
        if (sourceNodes.filter(function (n) { return attr(n, 'id') === maskId; }).length !== 1)
            return "continue";
        edits.push({ at: panel.sourceCodeLocation.startOffset, text: source.slice(loc.startOffset, loc.endOffset) });
        ids.add(maskId);
    };
    for (var _i = 0, targetNodes_1 = targetNodes; _i < targetNodes_1.length; _i++) {
        var panel = targetNodes_1[_i];
        _loop_1(panel);
    }
    var result = target;
    for (var _c = 0, _d = edits.sort(function (a, b) { return b.at - a.at; }); _c < _d.length; _c++) {
        var edit = _d[_c];
        result = result.slice(0, edit.at) + edit.text + result.slice(edit.at);
    }
    return result;
}
/** Compatibility for old saves that dropped the mask but retained an authored
 * centered card and the author's conventional paired-mask open/close script. */
function repairMissingPrototypeBackdrops(source) {
    var _a;
    if (!/\b(?:modal|drawer)\b/.test(source))
        return source;
    var nodes = parsed(source), scripts = nodes.filter(function (n) { return n.tagName === 'script'; }).map(function (n) { var _a, _b, _c, _d; return source.slice((_b = (_a = n.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.startTag) === null || _b === void 0 ? void 0 : _b.endOffset, (_d = (_c = n.sourceCodeLocation) === null || _c === void 0 ? void 0 : _c.endTag) === null || _d === void 0 ? void 0 : _d.startOffset); }).join('\n');
    var edits = [];
    var _loop_2 = function (node) {
        var id = attr(node, 'id'), loc = node.sourceCodeLocation;
        var drawer = classes(node).includes('drawer');
        if (!classes(node).includes('modal') && !drawer || !(loc === null || loc === void 0 ? void 0 : loc.startTag) || !/^[_a-zA-Z][\w-]*$/.test(id))
            return "continue";
        if (nodes.filter(function (n) { return attr(n, 'id') === id; }).length !== 1)
            return "continue";
        var maskId = id + 'Overlay';
        if (nodes.some(function (n) { return [maskId, id.replace(/(?:Modal|Drawer)$/, '') + 'Overlay'].includes(attr(n, 'id')); }))
            return "continue";
        var parent_1 = node.parentNode, insideMask = false;
        while (parent_1) {
            if (classes(parent_1).some(function (c) { return /overlay|mask/.test(c); }))
                insideMask = true;
            parent_1 = parent_1.parentNode;
        }
        if (insideMask)
            return "continue";
        var rules = rootRules(source, node);
        var aligned = drawer ? /(?:right|left)\s*:\s*0(?:px)?(?:;|$)/.test(rules) : /left\s*:\s*50%/.test(rules) && /top\s*:\s*50%/.test(rules) && /translate\s*\(\s*-50%\s*,\s*-50%\s*\)/.test(rules);
        if (!aligned || !/position\s*:\s*(?:fixed|absolute)\b/i.test(rules) || !/width\s*:\s*(?:\d+(?:px|rem)|(?:min|max|clamp)\()/.test(rules) || /inset\s*:\s*0/.test(rules))
            return "continue";
        if (!scripts.includes(maskId) && !/[\w$]+\s*\+\s*['"]Overlay['"]/.test(scripts))
            return "continue";
        var z = Number(((_a = __spreadArray([], rules.matchAll(/z-index\s*:\s*(\d+)/g), true).at(-1)) === null || _a === void 0 ? void 0 : _a[1]) || 1001) - 1;
        edits.push({ at: loc.startOffset, text: "<style data-pm-restored-backdrop=\"".concat(id, "\">#").concat(maskId, "{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:").concat(z, "}#").concat(maskId, ":is(.show,.active,.open,.visible,.is-open,.is-visible){display:block}</style><div class=\"").concat(drawer ? 'drawer-overlay' : 'modal-overlay', "\" id=\"").concat(maskId, "\" data-pm-restored-backdrop=\"1\"></div>") });
    };
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var node = nodes_1[_i];
        _loop_2(node);
    }
    var result = source;
    for (var _b = 0, _c = edits.sort(function (a, b) { return b.at - a.at; }); _b < _c.length; _b++) {
        var edit = _c[_b];
        result = result.slice(0, edit.at) + edit.text + result.slice(edit.at);
    }
    return result;
}
