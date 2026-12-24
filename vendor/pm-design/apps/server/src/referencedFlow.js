"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.embedReferencedFlows = embedReferencedFlows;
/** Keep user-authored diagrams as editable embeds in generated documents. */
function flowBlocks(markdown) {
    var result = [];
    var fences = /^[ \t]*(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm;
    for (var _i = 0, _a = markdown.matchAll(fences); _i < _a.length; _i++) {
        var match = _a[_i];
        if (match[2].trim() !== "pm-flow")
            continue;
        try {
            var doc = JSON.parse(match[3]);
            if (doc.v !== 1 || !Array.isArray(doc.nodes) || !doc.nodes.length || !Array.isArray(doc.edges))
                continue;
            result.push({ block: match[0], ids: JSON.stringify(doc.nodes.map(function (n) { return n.id; }).sort()) });
        }
        catch ( /* Ignore incomplete model output. */_b) { /* Ignore incomplete model output. */ }
    }
    return result;
}
function embedReferencedFlows(content, kind, sources) {
    var _a, _b, _c, _d;
    if (!content.trim())
        return content;
    var seen = new Set(flowBlocks(content).map(function (flow) { return flow.ids; }));
    var missing = [];
    for (var _i = 0, sources_1 = sources; _i < sources_1.length; _i++) {
        var source = sources_1[_i];
        for (var _e = 0, _f = flowBlocks(source); _e < _f.length; _e++) {
            var flow = _f[_e];
            if (seen.has(flow.ids))
                continue;
            seen.add(flow.ids);
            missing.push(flow.block);
        }
    }
    if (!missing.length)
        return content;
    var embed = missing.join("\n\n");
    // Ignore headings inside fenced code, including embedded diagram labels.
    var headings = [];
    var fence = "";
    var offset = 0;
    for (var _g = 0, _h = content.split("\n"); _g < _h.length; _g++) {
        var line = _h[_g];
        var mark = line.match(/^\s*(`{3,}|~{3,})/);
        if (mark) {
            if (!fence)
                fence = mark[1];
            else if (mark[1][0] === fence[0] && mark[1].length >= fence.length)
                fence = "";
        }
        else if (!fence) {
            var h = line.match(/^(#{1,6})\s+(.+)/);
            if (h)
                headings.push({ start: offset, end: offset + line.length, level: h[1].length, title: h[2] });
        }
        offset += line.length + 1;
    }
    var flowHeading = headings.find(function (h) { return /功能流程|业务流程|流程说明/.test(h.title); });
    if (flowHeading) {
        var next = headings.find(function (h) { return h.start > flowHeading.start && h.level <= flowHeading.level; });
        var end = (_a = next === null || next === void 0 ? void 0 : next.start) !== null && _a !== void 0 ? _a : content.length;
        // Replace a generated approximation within the flow section, retaining its prose.
        var section = content.slice(flowHeading.end, end).replace(/^[ \t]*```mermaid[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, "").trim();
        return "".concat(content.slice(0, flowHeading.end), "\n\n").concat(embed, "\n\n").concat(section ? section + "\n\n" : "").concat(content.slice(end)).trimEnd();
    }
    if (kind === "requirements") {
        var overview_1 = headings.find(function (h) { return /需求全貌/.test(h.title); });
        var next = overview_1 && headings.find(function (h) { return h.start > overview_1.start && h.level <= overview_1.level; });
        var at_1 = (_b = next === null || next === void 0 ? void 0 : next.start) !== null && _b !== void 0 ? _b : content.length;
        return "".concat(content.slice(0, at_1).trimEnd(), "\n\n### \u529F\u80FD\u6D41\u7A0B\n\n").concat(embed, "\n\n").concat(content.slice(at_1)).trimEnd();
    }
    // A cross-page source diagram belongs before the per-page PRD chapters.
    var at = (_d = (_c = headings.find(function (h) { return h.level === 2; })) === null || _c === void 0 ? void 0 : _c.start) !== null && _d !== void 0 ? _d : content.length;
    return "".concat(content.slice(0, at).trimEnd(), "\n\n## \u4E1A\u52A1\u6D41\u7A0B\u56FE\n\n").concat(embed, "\n\n").concat(content.slice(at)).trim();
}
