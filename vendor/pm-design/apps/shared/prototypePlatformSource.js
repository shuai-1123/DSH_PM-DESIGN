"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stampBoundPrototypePlatforms = stampBoundPrototypePlatforms;
var parse5_1 = require("parse5");
var prototypePlatform_1 = require("./prototypePlatform");
/** Stamp only exact, unique bound roots. Offset edits preserve all business bytes. */
function stampBoundPrototypePlatforms(source, bindings) {
    var _a;
    var wanted = new Map();
    for (var _i = 0, bindings_1 = bindings; _i < bindings_1.length; _i++) {
        var binding = bindings_1[_i];
        var p = (0, prototypePlatform_1.validPrototypePlatform)(binding.platform), id = binding.surfaceId;
        if (!p || !id)
            continue;
        if (wanted.has(id) && wanted.get(id) !== p)
            throw Error('同一原型页面存在冲突的平台绑定');
        wanted.set(id, p);
    }
    if (!wanted.size || !source.trim())
        return source;
    var doc = /<html\b|<!doctype/i.test(source) ? (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true }) : (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true });
    var matches = new Map();
    var visit = function (node) { var _a, _b; var id = (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'id'; })) === null || _b === void 0 ? void 0 : _b.value; if (wanted.has(id)) {
        var list = matches.get(id) || [];
        list.push(node);
        matches.set(id, list);
    } if (!['script', 'style', 'template', 'textarea'].includes(node.tagName))
        for (var _i = 0, _c = node.childNodes || []; _i < _c.length; _i++) {
            var child = _c[_i];
            visit(child);
        } };
    visit(doc);
    var edits = [];
    var _loop_1 = function (id, platform) {
        var nodes = matches.get(id) || [];
        if (nodes.length > 1)
            throw Error('原型页面 ID 重复，不能补齐平台身份');
        if (!nodes.length)
            return "continue";
        var node = nodes[0];
        if (node.attrs.some(function (a) { return a.name === 'data-pm-platform' && a.value === platform; }))
            return "continue";
        var location_1 = node.sourceCodeLocation;
        if (!(location_1 === null || location_1 === void 0 ? void 0 : location_1.startTag))
            return "continue";
        var attribute = (_a = location_1.attrs) === null || _a === void 0 ? void 0 : _a['data-pm-platform'];
        if (attribute)
            edits.push({ start: attribute.startOffset, end: attribute.endOffset, text: 'data-pm-platform="' + platform + '"' });
        else {
            var at = location_1.startTag.endOffset - (source[location_1.startTag.endOffset - 2] === '/' ? 2 : 1);
            edits.push({ start: at, end: at, text: ' data-pm-platform="' + platform + '"' });
        }
    };
    for (var _b = 0, wanted_1 = wanted; _b < wanted_1.length; _b++) {
        var _c = wanted_1[_b], id = _c[0], platform = _c[1];
        _loop_1(id, platform);
    }
    for (var _d = 0, _e = edits.sort(function (a, b) { return b.start - a.start; }); _d < _e.length; _d++) {
        var edit = _e[_d];
        source = source.slice(0, edit.start) + edit.text + source.slice(edit.end);
    }
    return source;
}
