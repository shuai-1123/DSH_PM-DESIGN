"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repairInlineSurfaceVisibility = repairInlineSurfaceVisibility;
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
/** Normalize literal inline toggles only for known overlay surfaces; preserve all other bytes. */
function repairInlineSurfaceVisibility(html) {
    var _a, _b, _c, _d;
    var doc = (0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html, { sourceCodeLocationInfo: true });
    var ids = new Set();
    var elements = [];
    function walk(node) {
        if (node.tagName) {
            elements.push(node);
            var attrs = Object.fromEntries((node.attrs || []).map(function (a) { return [a.name, a.value]; }));
            if (attrs.id && (/(?:^|\s)(?:modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attrs.class || '') || attrs.role === 'dialog'))
                ids.add(attrs.id);
        }
        for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            walk(child);
        }
    }
    walk(doc);
    var edits = [];
    var _loop_1 = function (el) {
        var handler = (_b = (_a = el.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'onclick'; })) === null || _b === void 0 ? void 0 : _b.value;
        var loc = (_d = (_c = el.sourceCodeLocation) === null || _c === void 0 ? void 0 : _c.attrs) === null || _d === void 0 ? void 0 : _d.onclick;
        if (!handler || !loc)
            return "continue";
        var aliases = new Set();
        for (var _g = 0, _h = handler.matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*document\.getElementById\(\s*(['"])([^'"]+)\2\s*\)/g); _g < _h.length; _g++) {
            var m = _h[_g];
            if (ids.has(m[3]))
                aliases.add(m[1]);
        }
        var next = handler.replace(/(document\.getElementById\(\s*(['"])([^'"]+)\2\s*\)|\b[A-Za-z_$][\w$]*)\.style\.display\s*=\s*(['"])(none|block|flex|grid|inline-block|inline-flex)\4\s*;?/g, function (whole, node, _q, id, _q2, display) {
            if (id ? !ids.has(id) : !aliases.has(node))
                return whole;
            // Keep repeated sanitation byte-stable.
            var toggle = "".concat(node, ".classList.").concat(display === 'none' ? 'remove' : 'add', "('show')");
            if (handler.includes(toggle))
                return whole;
            return "(".concat(toggle, ",").concat(whole.trimEnd().replace(/;$/, ''), ")").concat(whole.trimEnd().endsWith(';') ? ';' : '');
        });
        if (next !== handler)
            edits.push({ start: loc.startOffset, end: loc.endOffset, text: "onclick=\"".concat(next.replace(/&/g, '&amp;').replace(/"/g, '&quot;'), "\"") });
    };
    for (var _i = 0, elements_1 = elements; _i < elements_1.length; _i++) {
        var el = elements_1[_i];
        _loop_1(el);
    }
    var out = html;
    for (var _e = 0, _f = edits.sort(function (a, b) { return b.start - a.start; }); _e < _f.length; _e++) {
        var edit = _f[_e];
        out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    }
    return out;
}
