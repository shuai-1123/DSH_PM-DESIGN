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
exports.embedReferencedMindmaps = embedReferencedMindmaps;
function mindmapBlocks(markdown) {
    var result = [];
    var fences = /^[ \t]*(`{3,}|~{3,})pm-mindmap[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gim;
    var _loop_1 = function (match) {
        try {
            var doc_1 = JSON.parse(match[2]);
            if (doc_1.v !== 1 || !doc_1.rootId || !Array.isArray(doc_1.nodes) || !doc_1.nodes.some(function (n) { return n.id === doc_1.rootId; }))
                return "continue";
            var identity = String(doc_1.rootId) + ":" + doc_1.nodes.map(function (n) { return n.id; }).sort().join(",");
            result.push({ block: match[0], identity: identity });
        }
        catch ( /* Ignore invalid or incomplete blocks. */_b) { /* Ignore invalid or incomplete blocks. */ }
    };
    for (var _i = 0, _a = markdown.matchAll(fences); _i < _a.length; _i++) {
        var match = _a[_i];
        _loop_1(match);
    }
    return result;
}
function embedReferencedMindmaps(content, kind, sources) {
    var _a, _b, _c, _d, _e;
    if (!content.trim())
        return content;
    var seen = new Set(mindmapBlocks(content).map(function (item) { return item.identity; }));
    var missing = [];
    for (var _i = 0, sources_1 = sources; _i < sources_1.length; _i++) {
        var source = sources_1[_i];
        for (var _f = 0, _g = mindmapBlocks(source); _f < _g.length; _f++) {
            var item = _g[_f];
            if (seen.has(item.identity))
                continue;
            seen.add(item.identity);
            missing.push(item.block);
        }
    }
    if (!missing.length)
        return content;
    var section = "".concat(kind === "requirements" ? "###" : "##", " \u9700\u6C42\u601D\u7EF4\u5BFC\u56FE\n\n").concat(missing.join("\n\n"));
    var headings = __spreadArray([], content.matchAll(/^##\s+.+$/gm), true);
    if (kind === "requirements") {
        var overview_1 = headings.find(function (h) { return /需求全貌/.test(h[0]); });
        var next = overview_1 && headings.find(function (h) { return (h.index || 0) > (overview_1.index || 0); });
        var overviewEnd = (_a = next === null || next === void 0 ? void 0 : next.index) !== null && _a !== void 0 ? _a : content.length;
        var overviewBody = content.slice((_b = overview_1 === null || overview_1 === void 0 ? void 0 : overview_1.index) !== null && _b !== void 0 ? _b : 0, overviewEnd);
        var flowHeading = overviewBody.match(/^###\s+.*(?:功能流程|业务流程|流程说明).*$/m);
        var at_1 = (flowHeading === null || flowHeading === void 0 ? void 0 : flowHeading.index) != null ? ((_c = overview_1 === null || overview_1 === void 0 ? void 0 : overview_1.index) !== null && _c !== void 0 ? _c : 0) + flowHeading.index : overviewEnd;
        return "".concat(content.slice(0, at_1).trimEnd(), "\n\n").concat(section, "\n\n").concat(content.slice(at_1)).trimEnd();
    }
    var at = (_e = (_d = headings[0]) === null || _d === void 0 ? void 0 : _d.index) !== null && _e !== void 0 ? _e : content.length;
    return "".concat(content.slice(0, at).trimEnd(), "\n\n").concat(section, "\n\n").concat(content.slice(at)).trim();
}
