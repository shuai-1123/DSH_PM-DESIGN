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
exports.LIBRARY_RUNTIME_SOURCE = void 0;
exports.dedupePrototypeResources = dedupePrototypeResources;
var parse5_1 = require("parse5");
var attr = function (node, name) { var _a; return ((_a = node.attrs.find(function (a) { return a.name === name; })) === null || _a === void 0 ? void 0 : _a.value) || ''; };
exports.LIBRARY_RUNTIME_SOURCE = "\nif(typeof window.switchScreen!==\"function\")window.switchScreen=function switchScreen(id){var el=document.getElementById(id);if(!el)return;document.querySelectorAll('.screen').forEach(function(s){s.classList.toggle('active',s===el)});document.body.classList.toggle('pm-builder-mode',el.getAttribute('data-pm-builder')==='1');};\nif(typeof window.openModal!==\"function\")window.openModal=function openModal(id){var el=document.getElementById(id);if(el)el.classList.add('show');var mask=document.getElementById(id+'Overlay');if(mask)mask.classList.add('show');};\nif(typeof window.closeModal!==\"function\")window.closeModal=function closeModal(id){var el=document.getElementById(id);if(el)el.classList.remove('show','active');var mask=document.getElementById(id+'Overlay');if(mask)mask.classList.remove('show','active');};\n";
function cssBlocks(css) {
    var chunks = [];
    var start = 0, open = -1, depth = 0, brackets = 0, quote = '', comment = false;
    for (var i = 0; i < css.length; i++) {
        var ch = css[i];
        if (comment) {
            if (ch === '*' && css[i + 1] === '/') {
                comment = false;
                i++;
            }
            continue;
        }
        if (ch === '\\') {
            i++;
            continue;
        }
        if (quote) {
            if (ch === quote)
                quote = '';
            continue;
        }
        if (ch === '/' && css[i + 1] === '*') {
            comment = true;
            i++;
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            continue;
        }
        if (ch === '(' || ch === '[')
            brackets++;
        if (ch === ')' || ch === ']')
            brackets--;
        if (brackets < 0)
            return null;
        if (brackets)
            continue;
        if (ch === '{') {
            if (!depth)
                open = i;
            depth++;
        }
        if (ch === '}')
            depth--;
        if (depth < 0)
            return null;
        if (!depth && (ch === '}' || ch === ';')) {
            chunks.push({ start: start, end: i + 1, header: css.slice(start, open >= start ? open : i).replace(/\/\*[\s\S]*?\*\//g, '').trim(), open: ch === '}' ? open : -1, close: ch === '}' ? i : -1 });
            start = i + 1;
            open = -1;
        }
    }
    return depth || brackets || quote || comment ? null : chunks;
}
function staleSelector(header, ids, scripts) {
    // Functional, escaped and attribute selectors may create dependencies not provable here.
    if (header.includes('\\') || /[()[\]"']/.test(header))
        return false;
    return header.split(',').every(function (selector) { return __spreadArray([], selector.matchAll(/#([\p{L}\p{N}_-]+)/gu), true).some(function (m) { return m[1].startsWith('lib-') && !ids.has(m[1]) && !scripts.includes(m[1]); }); });
}
function dedupePrototypeResources(html) {
    var doc = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true }), nodes = [], ids = new Set();
    var walk = function (node) { if ('tagName' in node) {
        nodes.push(node);
        var id = attr(node, 'id');
        if (id)
            ids.add(id);
    } if ('childNodes' in node)
        for (var _i = 0, _a = node.childNodes; _i < _a.length; _i++) {
            var child = _a[_i];
            walk(child);
        } };
    walk(doc);
    var text = function (node) { return node.childNodes.map(function (child) { return child.nodeName === '#text' ? child.value : ''; }).join(''); };
    var scripts = nodes.filter(function (n) { return n.tagName === 'script'; }).map(text).join('\n');
    var edits = [], seenRules = new Map();
    var removedRules = 0, removedRuntimeScripts = 0, orphanRules = 0;
    function compactCss(css, seen) {
        var blocks = cssBlocks(css);
        if (!blocks)
            return css;
        var changes = [];
        for (var i = blocks.length - 1; i >= 0; i--) {
            var block = blocks[i];
            if (block.open < 0 || block.header.startsWith('@'))
                continue;
            if (staleSelector(block.header, ids, scripts)) {
                changes.push(__assign(__assign({}, block), { value: '' }));
                orphanRules++;
                continue;
            }
            var key = css.slice(block.start, block.end).trim();
            if (seen.has(key)) {
                changes.push(__assign(__assign({}, block), { value: '' }));
                removedRules++;
            }
            else
                seen.add(key);
        }
        for (var _i = 0, changes_1 = changes; _i < changes_1.length; _i++) {
            var edit = changes_1[_i];
            css = css.slice(0, edit.start) + edit.value + css.slice(edit.end);
        }
        return css;
    }
    for (var _i = 0, _a = __spreadArray([], nodes, true).reverse(); _i < _a.length; _i++) {
        var node = _a[_i];
        if (node.tagName !== 'style' || node.namespaceURI !== 'http://www.w3.org/1999/xhtml' || node.attrs.some(function (a) { return ['scoped', 'disabled', 'title'].includes(a.name); }))
            continue;
        var location_1 = node.sourceCodeLocation;
        if (!(location_1 === null || location_1 === void 0 ? void 0 : location_1.startTag) || !location_1.endTag)
            continue;
        // Different owners have independent removal lifetimes and must not share rules.
        var key = JSON.stringify([attr(node, 'media'), attr(node, 'type'), attr(node, 'data-pm-library-owner')]);
        var seen = seenRules.get(key) || new Set();
        seenRules.set(key, seen);
        var css = html.slice(location_1.startTag.endOffset, location_1.endTag.startOffset);
        if (/@namespace\b/i.test(css))
            continue;
        var next = compactCss(css, seen);
        if (next !== css)
            edits.push({ start: location_1.startTag.endOffset, end: location_1.endTag.startOffset, value: next });
    }
    var runtimeSeen = false;
    var resetsRuntime = /delete\s+(?:window\.)?(?:switchScreen|openModal|closeModal)|(?:window\.)?(?:switchScreen|openModal|closeModal)\s*=\s*(?:undefined|null|void\b|false)/.test(scripts);
    if (!resetsRuntime)
        for (var _b = 0, nodes_1 = nodes; _b < nodes_1.length; _b++) {
            var node = nodes_1[_b];
            if (node.tagName !== 'script' || node.attrs.some(function (a) { return ['src', 'type', 'async', 'defer', 'onload', 'nomodule'].includes(a.name); }) || !node.attrs.some(function (a) { return a.name === 'data-pm-library-runtime'; }) || text(node).trim() !== exports.LIBRARY_RUNTIME_SOURCE.trim())
                continue;
            var loc = node.sourceCodeLocation;
            if (!loc)
                continue;
            if (runtimeSeen) {
                edits.push({ start: loc.startOffset, end: loc.endOffset, value: '' });
                removedRuntimeScripts++;
            }
            else {
                runtimeSeen = true;
                var owner = node.attrs.find(function (a) { return a.name === 'data-pm-library-owner'; });
                if (owner && loc.startTag) {
                    var tag = html.slice(loc.startTag.startOffset, loc.startTag.endOffset).replace(/\s+data-pm-library-owner\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, '');
                    edits.push({ start: loc.startTag.startOffset, end: loc.startTag.endOffset, value: tag });
                }
            }
        }
    for (var _c = 0, _d = edits.sort(function (a, b) { return b.start - a.start; }); _c < _d.length; _c++) {
        var edit = _d[_c];
        html = html.slice(0, edit.start) + edit.value + html.slice(edit.end);
    }
    return { html: html, removedRules: removedRules, orphanRules: orphanRules, removedRuntimeScripts: removedRuntimeScripts };
}
