"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canvasPagePreviewSource = canvasPagePreviewSource;
var parse5_1 = require("parse5");
/** Only canvas-owned pages are independent documents. Keep legacy author navigation exact. */
function canvasPagePreviewSource(source, surfaceId) {
    if (!surfaceId)
        return source;
    var doc = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    var root;
    var resources = [];
    var attr = function (node, key) { var _a, _b; return (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value; };
    var walk = function (node) {
        if (attr(node, 'id') === surfaceId)
            root = node;
        if (['script', 'style', 'link'].includes(node.tagName) && attr(node, 'data-pm-canvas-owner') === surfaceId)
            resources.push(node);
        if (!['script', 'style', 'template', 'textarea'].includes(node.tagName))
            for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
                var child = _a[_i];
                walk(child);
            }
    };
    walk(doc);
    if (!(root === null || root === void 0 ? void 0 : root.sourceCodeLocation) || (!resources.length && attr(root, 'data-pm-canvas-page') !== '1'))
        return source;
    var range = root.sourceCodeLocation, slice = function (node) { return source.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset); };
    var outside = resources.filter(function (node) { return node.sourceCodeLocation && (node.sourceCodeLocation.startOffset < range.startOffset || node.sourceCodeLocation.endOffset > range.endOffset); });
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style data-pm-canvas-shell>html,body{margin:0;min-height:100%}</style></head><body>' + slice(root) + outside.map(slice).join('\n') + '</body></html>';
}
