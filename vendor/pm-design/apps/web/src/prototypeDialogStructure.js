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
exports.repairDetachedPrototypeDialogs = repairDetachedPrototypeDialogs;
exports.repairDetachedPrototypePages = repairDetachedPrototypePages;
exports.releaseForeignShellLayout = releaseForeignShellLayout;
exports.selectIndependentPrototypePage = selectIndependentPrototypePage;
var prototypeOverlayOwnership_1 = require("./prototypeOverlayOwnership");
var prototypeScriptDependencies_1 = require("./prototypeScriptDependencies");
var parse5_1 = require("parse5");
/** Restore an authored flex/grid mask-panel relationship, not a global dialog
 * style. Only an empty conventional sibling mask with proven centering CSS is
 * eligible; independently positioned panels and ambiguous pairs stay untouched. */
function repairDetachedPrototypeDialogs(html) {
    var _a, _b;
    if (!/modal-overlay|drawer-overlay/.test(html))
        return html;
    var doc = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    var nodes = [];
    var walk = function (node) { if (node.tagName)
        nodes.push(node); for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
        var child = _a[_i];
        walk(child);
    } };
    walk(doc);
    var attr = function (node, name) { var _a, _b; return ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var tokens = function (node) { return attr(node, 'class').split(/\s+/); };
    var css = __spreadArray([], html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true).map(function (m) { return m[1]; }).join('\n');
    var rules = __spreadArray([], css.matchAll(/([^{}]+)\{([^{}]*)\}/g), true);
    var escape = function (text) { return text.replace(/[&"<>]/g, function (c) { return ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }[c]); }); };
    var edits = [];
    var _loop_1 = function (panel) {
        if (!tokens(panel).some(function (t) { return t === 'modal' || t === 'drawer'; }) && attr(panel, 'role') !== 'dialog')
            return "continue";
        var id = attr(panel, 'id'), p = panel.sourceCodeLocation;
        if (!id || !(p === null || p === void 0 ? void 0 : p.endTag))
            return "continue";
        var possible = new Set([id + 'Overlay', id.replace(/(?:Modal|Drawer)$/, '') + 'Overlay']);
        var masks = nodes.filter(function (n) { return n.parentNode === panel.parentNode && possible.has(attr(n, 'id')) && tokens(n).some(function (t) { return t === 'modal-overlay' || t === 'drawer-overlay'; }); });
        if (masks.length !== 1)
            return "continue";
        var mask = masks[0], m = mask.sourceCodeLocation;
        if (!(m === null || m === void 0 ? void 0 : m.endTag) || ((_a = mask.childNodes) === null || _a === void 0 ? void 0 : _a.some(function (n) { return n.tagName || (n.nodeName === '#text' && n.value.trim()); })))
            return "continue";
        var panelSelectors = __spreadArray(__spreadArray([], tokens(panel).filter(Boolean).map(function (t) { return '.' + t; }), true), ['#' + id], false);
        var maskSelectors = tokens(mask).filter(Boolean).map(function (t) { return '.' + t; });
        var matching = function (selectors) { return rules.filter(function (rule) { return selectors.some(function (selector) { return rule[1].trim().split(',').some(function (part) { return part.trim() === selector; }); }); }).map(function (rule) { return rule[2]; }).join(';'); };
        var panelCss = matching(panelSelectors) + ';' + attr(panel, 'style');
        var maskCss = matching(maskSelectors) + ';' + attr(mask, 'style');
        if (/position\s*:\s*(?:fixed|absolute)\b/i.test(panelCss))
            return "continue";
        if (!/position\s*:\s*(?:fixed|absolute)\b/i.test(maskCss) || !/(?:align-items|justify-content|place-items)\s*:\s*center\b/i.test(maskCss))
            return "continue";
        var count = nodes.filter(function (n) { return attr(n, 'id') === id; }).length;
        if (count !== 1 || nodes.filter(function (n) { return attr(n, 'id') === attr(mask, 'id'); }).length !== 1)
            return "continue";
        var open_1 = html.slice(m.startOffset, m.startTag.endOffset);
        var handler = attr(mask, 'onclick');
        if (handler && !/\bevent\.target\b/.test(handler)) {
            var loc = (_b = m.attrs) === null || _b === void 0 ? void 0 : _b.onclick;
            if (loc) {
                var relativeStart = loc.startOffset - m.startOffset, relativeEnd = loc.endOffset - m.startOffset;
                open_1 = open_1.slice(0, relativeStart) + 'onclick="' + escape('if(event.target===this){' + handler + '}') + '"' + open_1.slice(relativeEnd);
            }
        }
        var panelHtml = html.slice(p.startOffset, p.endOffset);
        edits.push({ start: m.startOffset, end: m.endOffset, text: open_1 + html.slice(m.startTag.endOffset, m.endTag.startOffset) + panelHtml + html.slice(m.endTag.startOffset, m.endOffset) });
        edits.push({ start: p.startOffset, end: p.endOffset, text: '' });
    };
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var panel = nodes_1[_i];
        _loop_1(panel);
    }
    // Never apply overlapping repairs to malformed/ambiguous markup.
    var sorted = edits.sort(function (a, b) { return a.start - b.start; });
    if (sorted.some(function (edit, i) { return i > 0 && edit.start < sorted[i - 1].end; }))
        return html;
    var out = html;
    for (var _c = 0, _d = sorted.reverse(); _c < _d.length; _c++) {
        var edit = _d[_c];
        out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    }
    return out;
}
/** Repair historical saves where a newly added screen followed a body-level
 * dialog instead of its peer pages. Only one unambiguous nested page host is
 * eligible; independent top-level authored apps are never rearranged. */
function repairDetachedPrototypePages(html) {
    var _a, _b;
    if (!/class=["'][^"']*\bscreen\b/i.test(html))
        return html;
    var doc = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    var nodes = [];
    var walk = function (node) { if (node.tagName)
        nodes.push(node); for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
        var child = _a[_i];
        walk(child);
    } };
    walk(doc);
    var attr = function (node, name) { var _a, _b; return ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var screens = nodes.filter(function (node) { return attr(node, 'class').split(/\s+/).includes('screen'); });
    var detached = screens.filter(function (node) { var _a, _b; return ((_a = node.parentNode) === null || _a === void 0 ? void 0 : _a.tagName) === 'body' && ((_b = node.sourceCodeLocation) === null || _b === void 0 ? void 0 : _b.endTag); });
    if (!detached.length)
        return html;
    var groups = new Map();
    for (var _i = 0, screens_1 = screens; _i < screens_1.length; _i++) {
        var node = screens_1[_i];
        var parent_1 = node.parentNode;
        if (!parent_1 || parent_1.tagName === 'body' || !((_a = parent_1.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.endTag))
            continue;
        // A nested screen within another screen is not a common page host.
        var ancestor = parent_1, nested = false;
        while (ancestor) {
            if (screens.includes(ancestor)) {
                nested = true;
                break;
            }
            ancestor = ancestor.parentNode;
        }
        if (nested)
            continue;
        groups.set(parent_1, __spreadArray(__spreadArray([], (groups.get(parent_1) || []), true), [node], false));
    }
    if (groups.size !== 1)
        return html;
    var _c = __spreadArray([], groups, true)[0], host = _c[0], peers = _c[1];
    if (!['main', 'div', 'article'].includes(host.tagName))
        return html;
    var body = detached[0].parentNode;
    if (!((_b = body.childNodes) === null || _b === void 0 ? void 0 : _b.some(function (node) { return attr(node, 'class').split(/\s+/).some(function (c) { return c === 'modal' || c === 'drawer'; }); })))
        return html;
    var insertAt = peers[peers.length - 1].sourceCodeLocation.endOffset;
    var moves = detached.filter(function (node) { return node.sourceCodeLocation.startOffset > host.sourceCodeLocation.endOffset; });
    if (!moves.length)
        return html;
    var edits = moves.map(function (node) { return ({ start: node.sourceCodeLocation.startOffset, end: node.sourceCodeLocation.endOffset, text: '' }); });
    edits.push({ start: insertAt, end: insertAt, text: '\n' + moves.map(function (node) { return html.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset); }).join('\n') });
    var out = html;
    for (var _d = 0, _e = edits.sort(function (a, b) { return b.start - a.start; }); _d < _e.length; _d++) {
        var edit = _e[_d];
        out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    }
    return out;
}
var SHELL_CLASS = new Set(['sidebar', 'sider', 'side-menu', 'app', 'main-wrap', 'workspace', 'page-shell', 'app-shell', 'main', 'topbar']);
var SHELL_TAG = new Set(['html', 'body', 'aside', 'header', 'nav', 'main', 'footer']);
/** The last compound of a selector is the element that rule actually styles. */
function lastCompound(selector) {
    var parts = selector.trim().split(/\s*[>+~]\s*|\s+/).filter(Boolean);
    return parts[parts.length - 1] || '';
}
function compoundIsShell(compound) {
    var classes = __spreadArray([], compound.matchAll(/\.([_a-zA-Z][\w-]*)/g), true).map(function (match) { return match[1]; });
    if (classes.some(function (name) { return SHELL_CLASS.has(name) || /(?:^|[-_])(?:shell|sidebar|sider|main|topbar)$/.test(name); }))
        return true;
    var tag = compound.replace(/#[\w-]+/g, '').replace(/\.[_a-zA-Z][\w-]*/g, '').replace(/::?[\w-]+(?:\([^)]*\))?/g, '').trim().toLowerCase();
    return Boolean(tag) && classes.length === 0 && SHELL_TAG.has(tag);
}
/** A page that draws its own flex/grid shell owns that shell. Buttons and cards do not. */
function pageOwnsFlexShell(css, pageId) {
    var id = pageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var rules = new RegExp("(#".concat(id, "(?![\\w-])[^{}]*)\\{([^{}]*)\\}"), 'gi');
    for (var _i = 0, _a = css.matchAll(rules); _i < _a.length; _i++) {
        var match = _a[_i];
        if (!/display\s*:\s*(?:inline-flex|flex|grid)\b/i.test(match[2]))
            continue;
        if (match[1].split(',').some(function (selector) { return compoundIsShell(lastCompound(selector)) || new RegExp('^#' + id + '(?:\\.(?:active|show|open|visible))*$').test(selector.trim()); }))
            return true;
    }
    return false;
}
function splitSelectors(header) {
    var selectors = [];
    var quote = '', depth = 0, start = 0;
    for (var i = 0; i <= header.length; i++) {
        var ch = header[i];
        if (ch === '\\') {
            i++;
            continue;
        }
        if (quote) {
            if (ch === quote)
                quote = '';
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            continue;
        }
        if (ch === '(' || ch === '[')
            depth++;
        else if (ch === ')' || ch === ']')
            depth--;
        else if (!depth && (ch === ',' || i === header.length)) {
            var selector = header.slice(start, i).replace(/\/\*[\s\S]*?\*\//g, '').trim();
            if (selector)
                selectors.push(selector);
            start = i + 1;
        }
    }
    return selectors;
}
/** Another page's bare `aside { position:fixed; overflow:hidden }` must not cover this shell. */
function foreignShellSelectors(header, pageId) {
    var selectors = splitSelectors(header);
    if (!selectors.length)
        return false;
    return selectors.every(function (selector) {
        if (selector.includes('#' + pageId) || /#[\w-]/.test(selector))
            return false;
        return compoundIsShell(lastCompound(selector)) && !/[\s>+~]/.test(selector);
    });
}
function dropShellDeclaration(selector, declaration) {
    var text = declaration.trim().replace(/;$/, '').trim();
    var colon = text.indexOf(':');
    if (colon < 0)
        return false;
    var prop = text.slice(0, colon).trim().toLowerCase();
    var value = text.slice(colon + 1).trim();
    var important = /!important/i.test(value);
    var shell = lastCompound(selector).replace(/[#.][\w-]+|::?[\w-]+(?:\([^)]*\))?/g, '').trim().toLowerCase();
    if (['position', 'inset', 'top', 'right', 'bottom', 'left', 'z-index', 'float'].includes(prop))
        return true;
    if (prop === 'display' && important)
        return true;
    if (/^overflow(?:-[xy])?$/.test(prop) && /\b(?:hidden|clip)\b/i.test(value))
        return true;
    if ((shell === 'html' || shell === 'body' || shell === '') && /^(?:html|body)$/i.test(selector.trim()) && /^(?:height|min-height|max-height|overflow(?:-[xy])?)$/.test(prop))
        return true;
    return false;
}
function stripShellDeclarations(body, selectors) {
    var kept = [];
    var changed = false, quote = '', depth = 0, start = 0;
    var source = body;
    var _loop_2 = function (i) {
        var ch = source[i];
        if (ch === '\\') {
            i++;
            return out_i_1 = i, "continue";
        }
        if (quote) {
            if (ch === quote)
                quote = '';
            return out_i_1 = i, "continue";
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            return out_i_1 = i, "continue";
        }
        if (ch === '(')
            depth++;
        else if (ch === ')')
            depth--;
        else if (!depth && (ch === ';' || i === source.length)) {
            var declaration_1 = source.slice(start, ch === ';' ? i + 1 : i);
            if (declaration_1.trim() && selectors.some(function (selector) { return dropShellDeclaration(selector, declaration_1); }))
                changed = true;
            else
                kept.push(declaration_1);
            start = i + 1;
        }
        out_i_1 = i;
    };
    var out_i_1;
    for (var i = 0; i <= source.length; i++) {
        _loop_2(i);
        i = out_i_1;
    }
    return { text: kept.join(''), changed: changed };
}
/**
 * Independent pages keep shared colors and controls, but not another page's
 * fixed sidebar or overflow lock. Only a page that defines its own flex/grid
 * shell is protected; a page that still uses the shared fixed menu is unchanged.
 * Unchanged text is returned byte for byte so a second preview stays stable.
 */
function releaseForeignShellLayout(css, pageId, ownsShell) {
    if (ownsShell === void 0) { ownsShell = pageOwnsFlexShell(css, pageId); }
    if (!ownsShell || !pageId)
        return css;
    var edits = [];
    var walk = function (start, end) {
        var boundary = function (from, stops) {
            var quote = '', nested = 0;
            for (var i = from; i < end; i++) {
                var ch = css[i];
                if (ch === '\\') {
                    i++;
                    continue;
                }
                if (quote) {
                    if (ch === quote)
                        quote = '';
                    continue;
                }
                if (ch === '"' || ch === "'") {
                    quote = ch;
                    continue;
                }
                if (ch === '/' && css[i + 1] === '*') {
                    var close_1 = css.indexOf('*/', i + 2);
                    i = close_1 < 0 ? end : close_1 + 1;
                    continue;
                }
                if (ch === '(' || ch === '[')
                    nested++;
                else if (ch === ')' || ch === ']')
                    nested--;
                else if (!nested && stops.includes(ch))
                    return i;
            }
            return end;
        };
        var pos = start;
        while (pos < end) {
            var open_2 = boundary(pos, '{;');
            if (open_2 >= end)
                break;
            var header = css.slice(pos, open_2);
            if (css[open_2] === ';') {
                pos = open_2 + 1;
                continue;
            }
            var close_2 = open_2 + 1, level = 1;
            while (level && close_2 < end) {
                close_2 = boundary(close_2, '{}');
                if (close_2 >= end)
                    return;
                level += css[close_2] === '{' ? 1 : -1;
                if (level)
                    close_2++;
            }
            if (level)
                return;
            var name_1 = header.replace(/\/\*[\s\S]*?\*\//g, '').trim();
            if (/^@(?:media|supports|container|layer|document|scope|starting-style)\b/i.test(name_1))
                walk(open_2 + 1, close_2);
            else if (!name_1.startsWith('@') && foreignShellSelectors(name_1, pageId)) {
                var selectors = splitSelectors(name_1);
                var next = stripShellDeclarations(css.slice(open_2 + 1, close_2), selectors);
                if (next.changed)
                    edits.push({ start: pos, end: close_2 + 1, text: next.text.trim() ? "".concat(name_1, "{").concat(next.text.trim(), "}") : '' });
            }
            pos = close_2 + 1;
        }
    };
    walk(0, css.length);
    if (!edits.length)
        return css;
    var out = css;
    for (var _i = 0, _a = edits.sort(function (a, b) { return b.start - a.start; }); _i < _a.length; _i++) {
        var edit = _a[_i];
        out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    }
    return out;
}
function rulesForRootHeight(css, pageId, inline, classes) {
    var escaped = pageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var root = new RegExp('^#' + escaped + '(?:\\.[\\w-]+|:[\\w-]+)*$');
    var height = '';
    for (var _i = 0, _a = css.matchAll(/([^{}]+)\{([^{}]*)\}/g); _i < _a.length; _i++) {
        var rule = _a[_i];
        if (!splitSelectors(rule[1]).some(function (selector) { return root.test(selector) && __spreadArray([], selector.matchAll(/\.([\w-]+)/g), true).every(function (match) { return classes.split(/\s+/).includes(match[1]); }); }))
            continue;
        for (var _b = 0, _c = rule[2].matchAll(/(?:^|;)\s*height\s*:\s*([^;]+)/g); _b < _c.length; _b++) {
            var decl = _c[_b];
            height = decl[1].trim();
        }
    }
    for (var _d = 0, _e = inline.matchAll(/(?:^|;)\s*height\s*:\s*([^;]+)/g); _d < _e.length; _d++) {
        var decl = _e[_d];
        height = decl[1].trim();
    }
    return /^100%\s*(?:!important)?$/.test(height);
}
var SHELL_SCROLL_STYLE = '<style data-pm-shell-scroll="1">:where([data-pm-independent-page] .app>*,[data-pm-independent-page] .app>*>*){min-width:0;min-height:0}</style>';
/** Extract a newly created independent scope for its iframe. Other scopes stay
 * in storage but their shells, data and business scripts never enter this view.
 * Shared visual rules stay; another page's fixed shell cannot cover or lock this one. */
function selectIndependentPrototypePage(html, screenId) {
    var _a, _b, _c;
    if (!screenId)
        return html;
    var doc = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    var nodes = [];
    var walk = function (node) { if (node.tagName)
        nodes.push(node); for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
        var child = _a[_i];
        walk(child);
    } };
    walk(doc);
    var attr = function (node, name) { var _a, _b; return ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var requestedScreenId = screenId;
    var isScreen = function (node) { return attr(node, 'class').split(/\s+/).includes('screen'); };
    var targets = nodes.filter(function (node) { return attr(node, 'id') === screenId; });
    if (targets.length !== 1)
        return html;
    var target = targets[0];
    // A detail screen is part of its explicit parent navigation family. Keep the
    // parent for returning to the list even when preview opens on the detail.
    var ancestors = new Set([target]);
    while (isScreen(target) && attr(target, 'data-parent-screen')) {
        var parents = nodes.filter(function (node) { return isScreen(node) && attr(node, 'id') === attr(target, 'data-parent-screen') && attr(node, 'data-scope') === attr(target, 'data-scope'); });
        if (parents.length !== 1 || ancestors.has(parents[0]))
            break;
        target = parents[0];
        ancestors.add(target);
    }
    screenId = String(attr(target, 'id'));
    var loc = target.sourceCodeLocation;
    if (!(loc === null || loc === void 0 ? void 0 : loc.endTag))
        return html;
    var fragment = html.slice(loc.startOffset, loc.endOffset);
    var prefixes = __spreadArray([], new Set(fragment.match(/__pm_[a-f0-9]{12}_/g) || []), true);
    // A self-owned foundation with its own page layout is also independent.
    // Historical library shells can otherwise occupy a viewport before this page.
    var pageCss = nodes.filter(function (node) { var _a; return node.tagName === 'style' && ((_a = node.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.endTag); }).map(function (node) { return html.slice(node.sourceCodeLocation.startTag.endOffset, node.sourceCodeLocation.endTag.startOffset); }).join('\n');
    var ownedFoundation = ((_a = target.parentNode) === null || _a === void 0 ? void 0 : _a.tagName) === 'body' && isScreen(target) && attr(target, 'data-pm-component') === 'foundation' && attr(target, 'data-pm-owner') === screenId && pageOwnsFlexShell(pageCss, screenId);
    if (attr(target, 'data-pm-independent-page') !== '1' && !prefixes.length) {
        var libraryHost_1 = target;
        while (libraryHost_1 && !(((_b = libraryHost_1.parentNode) === null || _b === void 0 ? void 0 : _b.tagName) === 'body' && /^lib-/.test(attr(libraryHost_1, 'id')) && attr(libraryHost_1, 'class').split(/\s+/).includes('app')))
            libraryHost_1 = libraryHost_1.parentNode;
        if ((!ownedFoundation && !libraryHost_1) || html.includes('data-pm-foundation-shell-isolation'))
            return html;
        // Preserve business scripts and overlays; only proven legacy library shells
        // beside a replacement foundation stop consuming viewport height.
        var shells = nodes.filter(function (node) { var _a; return ((_a = node.parentNode) === null || _a === void 0 ? void 0 : _a.tagName) === 'body' && node !== libraryHost_1 && node !== target && /^lib-/.test(attr(node, 'id')) && attr(node, 'class').split(/\s+/).includes('app'); });
        if (!shells.length)
            return html;
        var css_1 = shells.map(function (node) { return '[id="' + attr(node, 'id').replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"]{display:none!important}'; }).join('');
        var style = '<style data-pm-foundation-shell-isolation="1">' + css_1 + '</style>';
        return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, style + '</head>') : style + html;
    }
    var scope = attr(target, 'data-scope');
    var family = new Set([target]);
    // Only explicit same-scope parent relationships qualify, never all screens in
    // the project or a guessed replacement detail page.
    var added = true;
    while (added) {
        added = false;
        var _loop_3 = function (node) {
            if (family.has(node) || !isScreen(node) || !scope || attr(node, 'data-scope') !== scope || !((_c = node.sourceCodeLocation) === null || _c === void 0 ? void 0 : _c.endTag))
                return "continue";
            if (__spreadArray([], family, true).some(function (parent) { return attr(parent, 'id') === attr(node, 'data-parent-screen'); })) {
                family.add(node);
                added = true;
            }
        };
        for (var _i = 0, nodes_2 = nodes; _i < nodes_2.length; _i++) {
            var node = nodes_2[_i];
            _loop_3(node);
        }
    }
    var familyIds = new Set(__spreadArray([], family, true).map(function (node) { return attr(node, 'id'); }));
    for (var _d = 0, family_1 = family; _d < family_1.length; _d++) {
        var node = family_1[_d];
        var at = node.sourceCodeLocation;
        for (var _e = 0, _f = html.slice(at.startOffset, at.endOffset).match(/__pm_[a-f0-9]{12}_/g) || []; _e < _f.length; _e++) {
            var prefix = _f[_e];
            if (!prefixes.includes(prefix))
                prefixes.push(prefix);
        }
    }
    var detailSiblings = __spreadArray([], family, true).filter(function (node) { return node !== target && !(__spreadArray([], family, true).some(function (parent) { return parent !== node && parent.sourceCodeLocation.startOffset < node.sourceCodeLocation.startOffset && parent.sourceCodeLocation.endOffset > node.sourceCodeLocation.endOffset; })); });
    var activate = function (source, root) {
        var _a;
        var changes = [];
        for (var _i = 0, family_2 = family; _i < family_2.length; _i++) {
            var node = family_2[_i];
            var at = node.sourceCodeLocation;
            if (at.startOffset < root.sourceCodeLocation.startOffset || at.endOffset > root.sourceCodeLocation.endOffset || !((_a = at.attrs) === null || _a === void 0 ? void 0 : _a.class))
                continue;
            var names = attr(node, 'class').split(/\s+/).filter(function (name) { return name && name !== 'active' && name !== 'show'; });
            if (attr(node, 'id') === requestedScreenId)
                names.push('active', 'show');
            var classes = __spreadArray([], new Set(names), true).join(' ').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
            changes.push({ start: at.attrs.class.startOffset - root.sourceCodeLocation.startOffset, end: at.attrs.class.endOffset - root.sourceCodeLocation.startOffset, text: 'class="' + classes + '"' });
        }
        for (var _b = 0, _c = changes.sort(function (a, b) { return b.start - a.start; }); _b < _c.length; _b++) {
            var change = _c[_b];
            source = source.slice(0, change.start) + change.text + source.slice(change.end);
        }
        return source;
    };
    var owned = nodes.filter(function (node) {
        var _a;
        return node !== target && scope && attr(node, 'data-scope') === scope &&
            attr(node, 'class').split(/\s+/).some(function (c) { return c === 'modal' || c === 'drawer'; }) && ((_a = node.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.endTag);
    });
    var siblings = owned.filter(function (node) { return !__spreadArray([], family, true).some(function (root) { return node.sourceCodeLocation.startOffset >= root.sourceCodeLocation.startOffset && node.sourceCodeLocation.endOffset <= root.sourceCodeLocation.endOffset; }) &&
        !owned.some(function (parent) { return parent !== node && parent.sourceCodeLocation.startOffset < node.sourceCodeLocation.startOffset && parent.sourceCodeLocation.endOffset > node.sourceCodeLocation.endOffset; }); });
    var resources = nodes.filter(function (node) { return node.tagName === 'style' || node.tagName === 'link' ||
        (node.tagName === 'script' && (attr(node, 'src') || familyIds.has(attr(node, 'data-pm-surface-id')) || prefixes.some(function (prefix) { return attr(node, 'data-pm-surface-script') === prefix; }))); });
    var slice = function (node) { var location = node.sourceCodeLocation; return location ? html.slice(location.startOffset, location.endOffset) : ''; };
    var selected = activate(fragment, target);
    // Scripts already inside the selected root must not be included twice.
    var external = resources.filter(function (node) { return !__spreadArray([], family, true).some(function (root) { return node.sourceCodeLocation.startOffset >= root.sourceCodeLocation.startOffset && node.sourceCodeLocation.endOffset <= root.sourceCodeLocation.endOffset; }); });
    // Owned overlays must remain descendants of the independent page because
    // their authored CSS was scoped to that root during save.
    selected = selected.slice(0, selected.lastIndexOf('</')) + siblings.map(slice).join('\n') + selected.slice(selected.lastIndexOf('</'));
    // Screens remain siblings: hiding the list must not also hide its detail.
    if (detailSiblings.length)
        selected += '\n' + detailSiblings.map(function (node) { return activate(slice(node), node); }).join('\n');
    selected = (0, prototypeOverlayOwnership_1.carryPrototypeBackdrops)(html, selected);
    var css = external.filter(function (n) { return n.tagName === 'style'; }).map(function (node) { return html.slice(node.sourceCodeLocation.startTag.endOffset, node.sourceCodeLocation.endTag.startOffset); }).join('\n');
    var ownsShell = pageOwnsFlexShell(css + '\n' + fragment, screenId);
    var renderStyle = function (node) {
        var raw = slice(node);
        if (node.tagName !== 'style' || attr(node, 'data-pm-shell-scroll') || attr(node, 'data-pm-page-viewport'))
            return raw;
        return raw.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/i, function (_all, open, body, close) { return open + releaseForeignShellLayout(body, screenId, ownsShell) + close; });
    };
    var shellScroll = ownsShell && !html.includes('data-pm-shell-scroll') ? '\n' + SHELL_SCROLL_STYLE : '';
    // Extracting a percent-height page removes its original ancestors. Supply a
    // definite viewport only when that page authored a 100% root height and shell.
    // Content-height pages, standalone dialogs and shared fixed shells stay intact.
    var rootHeight = rulesForRootHeight(css, screenId, attr(target, 'style'), attr(target, 'class') + ' active show');
    var viewport = ownsShell && rootHeight && !html.includes('data-pm-page-viewport')
        ? '\n<style data-pm-page-viewport="1">html,body{height:100%;min-height:100%}</style>' : '';
    var escape = screenId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var recovered = [];
    // Older saves removed an unchanged global .modal.show rule from the local
    // cascade while adding a more specific hidden rule. Restore only authored
    // state rules; do not invent a display mode or override authored positions.
    if (!resources.some(function (node) { var _a; return (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return a.name === 'data-pm-recovered-states'; }); }))
        for (var _g = 0, _h = css.matchAll(/([^{}]+)\{([^{}]*)\}/g); _g < _h.length; _g++) {
            var match = _h[_g];
            for (var _j = 0, _k = match[1].trim().split(','); _j < _k.length; _j++) {
                var selector = _k[_j];
                var value = selector.trim();
                var state = value.match(/^\.(modal|drawer)\.(show|active|open)$/);
                if (!state)
                    continue;
                if (!new RegExp('#' + escape + '\\s+\\.' + state[1] + '\\s*\\{').test(css))
                    continue;
                if (new RegExp('#' + escape + '\\s+\\.' + state[1] + '\\.' + state[2] + '\\s*\\{').test(css))
                    continue;
                recovered.push('#' + screenId + ' ' + value + '{' + match[2] + '}');
            }
        }
    var ownedScripts = external.filter(function (node) { return node.tagName === 'script'; }).map(function (node) { return html.slice(node.sourceCodeLocation.startTag.endOffset, node.sourceCodeLocation.endTag.startOffset); });
    var sharedScripts = nodes.filter(function (node) { var _a; return node.tagName === 'script' && !resources.includes(node) && !attr(node, 'data-pm-surface-script') && ((_a = node.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.endTag); }).map(function (node) { return html.slice(node.sourceCodeLocation.startTag.endOffset, node.sourceCodeLocation.endTag.startOffset); });
    var dependencies = (0, prototypeScriptDependencies_1.selectPrototypeScriptDependencies)(sharedScripts, selected, ownedScripts);
    var dependencyTag = dependencies ? '<script data-pm-shared-dependencies="1">' + dependencies + '</script>' : '';
    var restore = recovered.length ? '\n<style data-pm-recovered-states="1">' + recovered.join('\n') + '</style>' : '';
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + external.filter(function (n) { return n.tagName !== 'script'; }).map(function (node) { return node.tagName === 'style' ? renderStyle(node) : slice(node); }).join('\n') + shellScroll + viewport + restore + '</head><body>' + selected + dependencyTag + external.filter(function (n) { return n.tagName === 'script'; }).map(slice).join('\n') + '</body></html>';
}
