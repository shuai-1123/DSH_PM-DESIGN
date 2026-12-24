"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repairClassSwitchedScreenDisplay = repairClassSwitchedScreenDisplay;
var parse5_1 = require("parse5");
/** Repair only an explicit class-switched display contract contradicted by inline display. */
function repairClassSwitchedScreenDisplay(html) {
    if (!/\.screen\s*\{[^}]*display\s*:\s*none/i.test(html) || !/\.screen\.active\s*\{[^}]*display\s*:\s*(?:flex|grid|block)/i.test(html) || !/classList\.(?:remove|toggle)\(\s*['"]active['"]/.test(html))
        return html;
    var root = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true }), edits = [];
    var walk = function (n) {
        var _a, _b;
        var attr = function (key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
        if (attr('class').split(/\s+/).includes('screen')) {
            var style = attr('style'), location_1 = (_b = (_a = n.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.attrs) === null || _b === void 0 ? void 0 : _b.style;
            if (location_1 && /(?:^|;)\s*display\s*:\s*(?:flex|grid|block)(?:\s*!important)?\s*(?:;|$)/i.test(style)) {
                var next = style.replace(/(^|;)\s*display\s*:\s*(?:flex|grid|block)(?:\s*!important)?\s*(?=;|$)/gi, '$1');
                edits.push({ start: location_1.startOffset, end: location_1.endOffset, text: 'style="' + next.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"' });
            }
        }
        for (var _i = 0, _c = n.childNodes || []; _i < _c.length; _i++) {
            var c = _c[_i];
            walk(c);
        }
    };
    walk(root);
    for (var _i = 0, _a = edits.sort(function (a, b) { return b.start - a.start; }); _i < _a.length; _i++) {
        var e = _a[_i];
        html = html.slice(0, e.start) + e.text + html.slice(e.end);
    }
    return html;
}
