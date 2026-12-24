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
exports.isStudioPageKind = isStudioPageKind;
exports.isStudioDocumentPage = isStudioDocumentPage;
exports.mermaidFlowToSource = mermaidFlowToSource;
exports.extractRequirementDiagrams = extractRequirementDiagrams;
exports.ensureStudioDocumentPages = ensureStudioDocumentPages;
exports.writeDiagramBackToRequirements = writeDiagramBackToRequirements;
var docPlaceholder_1 = require("./docPlaceholder");
var mdFences_1 = require("./mdFences");
var model_1 = require("./flowchart/model");
var model_2 = require("./mindmap/model");
var KIND_SET = new Set(["background", "flowchart", "mindmap", "board"]);
function isStudioPageKind(value) {
    return KIND_SET.has(value);
}
function isStudioDocumentPage(binding) {
    return isStudioPageKind(binding === null || binding === void 0 ? void 0 : binding.pageKind);
}
function listFences(markdown) {
    var lines = String(markdown || "").split(/\r?\n/);
    var hits = [];
    var open = null;
    var body = [];
    var heading = "";
    for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
        var line = lines_1[_i];
        if (!open) {
            var next = (0, mdFences_1.matchFenceOpen)(line);
            if (next) {
                open = next;
                body = [];
                continue;
            }
            var headingMatch = line.match(/^#{1,4}\s+(.+?)\s*$/);
            if (headingMatch)
                heading = headingMatch[1].trim();
            continue;
        }
        if ((0, mdFences_1.isFenceClose)(line, open)) {
            hits.push({ info: open.info, body: body.join("\n").trim(), heading: heading });
            open = null;
            body = [];
            continue;
        }
        body.push(line);
    }
    return hits;
}
function cleanHeading(raw) {
    return String(raw || "")
        .replace(/\*\*/g, "")
        .replace(/^\d+[、.．]\s*/, "")
        .trim();
}
function uniqueTitle(base, used) {
    var name = base.trim() || "未命名页面";
    if (!used.has(name)) {
        used.add(name);
        return name;
    }
    var n = 2;
    while (used.has("".concat(name, " ").concat(n)))
        n += 1;
    var next = "".concat(name, " ").concat(n);
    used.add(next);
    return next;
}
function parseNodeToken(raw) {
    var text = raw.trim().replace(/;$/, "");
    var matched = text.match(/^([A-Za-z][\w-]*)\s*(?:\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\})?$/);
    if (!matched)
        return null;
    if (matched[2] != null && text.includes("[")) {
        return { id: matched[1], label: matched[2], shape: "box" };
    }
    if (matched[3] != null && text.includes("(")) {
        return { id: matched[1], label: matched[3], shape: "round" };
    }
    if (matched[4] != null && text.includes("{")) {
        return { id: matched[1], label: matched[4], shape: "diamond" };
    }
    return { id: matched[1] };
}
/** 拆开一行 mermaid 连线：支持 A --> B、A -->|是| B、A -- 文本 --> B */
function parseMermaidEdgeLine(line) {
    var pipe = line.match(/^(.+?)\s*(?:-->|---|-\.->|==>)\s*\|([^|]*)\|\s*(.+)$/);
    if (pipe) {
        return {
            left: pipe[1].trim(),
            right: pipe[3].trim(),
            label: pipe[2].trim() || undefined,
        };
    }
    var dashed = line.match(/^(.+?)\s*--\s+([^-].*?)\s*-->\s*(.+)$/);
    if (dashed) {
        return {
            left: dashed[1].trim(),
            right: dashed[3].trim(),
            label: dashed[2].trim() || undefined,
        };
    }
    var plain = line.match(/^(.+?)\s*(?:-->|---|-\.->|==>)\s*(.+)$/);
    if (!plain)
        return null;
    return { left: plain[1].trim(), right: plain[2].trim() };
}
/** 按连线分层摆放，避免只按出现顺序硬排成网格导致交叉、断线难读 */
function layoutMermaidFlowNodes(ids, edges, direction) {
    var outs = new Map();
    var indeg = new Map();
    for (var _i = 0, ids_1 = ids; _i < ids_1.length; _i++) {
        var id = ids_1[_i];
        outs.set(id, []);
        indeg.set(id, 0);
    }
    for (var _a = 0, edges_1 = edges; _a < edges_1.length; _a++) {
        var edge = edges_1[_a];
        if (!indeg.has(edge.s) || !indeg.has(edge.t))
            continue;
        outs.get(edge.s).push(edge.t);
        indeg.set(edge.t, (indeg.get(edge.t) || 0) + 1);
    }
    var layer = new Map();
    var queue = ids.filter(function (id) { return (indeg.get(id) || 0) === 0; });
    if (!queue.length && ids.length)
        queue.push(ids[0]);
    for (var _b = 0, queue_1 = queue; _b < queue_1.length; _b++) {
        var id = queue_1[_b];
        layer.set(id, 0);
    }
    for (var i = 0; i < queue.length; i += 1) {
        var cur = queue[i];
        var depth = layer.get(cur) || 0;
        for (var _c = 0, _d = outs.get(cur) || []; _c < _d.length; _c++) {
            var next = _d[_c];
            var prev = layer.get(next);
            if (prev == null || depth + 1 > prev)
                layer.set(next, depth + 1);
            if (!queue.includes(next))
                queue.push(next);
        }
    }
    for (var _e = 0, ids_2 = ids; _e < ids_2.length; _e++) {
        var id = ids_2[_e];
        if (!layer.has(id))
            layer.set(id, 0);
    }
    var byLayer = new Map();
    for (var _f = 0, ids_3 = ids; _f < ids_3.length; _f++) {
        var id = ids_3[_f];
        var depth = layer.get(id) || 0;
        var row = byLayer.get(depth) || [];
        row.push(id);
        byLayer.set(depth, row);
    }
    var positions = new Map();
    var colGap = 220;
    var rowGap = 120;
    var _loop_1 = function (depth, row) {
        row.forEach(function (id, index) {
            positions.set(id, {
                x: 80 + (direction === 'LR' || direction === 'RL' ? depth * colGap * (direction === 'RL' ? -1 : 1) : index * colGap),
                y: 48 + (direction === 'LR' || direction === 'RL' ? index * rowGap : depth * 160 * (direction === 'BT' ? -1 : 1)),
            });
        });
    };
    for (var _g = 0, _h = __spreadArray([], byLayer.entries(), true).sort(function (a, b) { return a[0] - b[0]; }); _g < _h.length; _g++) {
        var _j = _h[_g], depth = _j[0], row = _j[1];
        _loop_1(depth, row);
    }
    return positions;
}
/** 把需求分析里常见的 mermaid flowchart 转成可编辑的流程图 */
function mermaidFlowToSource(body) {
    var _a, _b;
    var nodes = new Map();
    var edges = [];
    var ensure = function (id, label, shape) {
        var prev = nodes.get(id);
        nodes.set(id, {
            label: String(label || (prev === null || prev === void 0 ? void 0 : prev.label) || id).trim() || id,
            shape: shape && shape !== "plain" ? shape : (prev === null || prev === void 0 ? void 0 : prev.shape) || shape || "plain",
        });
    };
    for (var _i = 0, _c = body.split(/\n/); _i < _c.length; _i++) {
        var rawLine = _c[_i];
        var line = rawLine.trim();
        if (!line || line.startsWith("%%") || /^(flowchart|graph)\b/i.test(line)) {
            continue;
        }
        var edge = parseMermaidEdgeLine(line);
        if (!edge) {
            var only = parseNodeToken(line);
            if (only)
                ensure(only.id, only.label, only.shape);
            continue;
        }
        var left = parseNodeToken(edge.left);
        var right = parseNodeToken(edge.right);
        if (!left || !right)
            continue;
        ensure(left.id, left.label, left.shape);
        ensure(right.id, right.label, right.shape);
        edges.push(__assign({ s: left.id, t: right.id }, (edge.label ? { l: edge.label } : {})));
    }
    if (!nodes.size)
        return null;
    var ids = __spreadArray([], nodes.keys(), true);
    var direction = ((_b = (_a = body.match(/(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.toUpperCase()) || "TD";
    var positions = layoutMermaidFlowNodes(ids, edges, direction);
    var flowNodes = ids.map(function (id, index) {
        var node = nodes.get(id);
        var label = node.label;
        var t = "process";
        if (node.shape === "diamond")
            t = "decision";
        else if (/开始|start/i.test(label))
            t = "start";
        else if (/结束|end/i.test(label))
            t = "end";
        else if (index === 0 && node.shape === "round")
            t = "start";
        var pos = positions.get(id) || {
            x: 80 + (index % 4) * 200,
            y: 48 + Math.floor(index / 4) * 120,
        };
        return {
            id: id,
            t: t,
            l: label,
            x: pos.x,
            y: pos.y,
        };
    });
    var doc = {
        v: 1,
        nodes: flowNodes,
        edges: edges.map(function (edge, index) { return (__assign({ id: "e".concat(index + 1), s: edge.s, t: edge.t, sh: direction === 'LR' ? 'right' : direction === 'RL' ? 'left' : direction === 'BT' ? 'top' : 'bottom', th: direction === 'LR' ? 'left' : direction === 'RL' ? 'right' : direction === 'BT' ? 'bottom' : 'top' }, (edge.l ? { l: edge.l } : {}))); }),
    };
    return (0, model_1.serializeFlowDoc)(doc);
}
function mermaidMindmapToSource(body) {
    var lines = body
        .split(/\n/)
        .filter(function (line) { return line.trim() && !/^mindmap\b/i.test(line.trim()); });
    if (!lines.length)
        return null;
    var nodes = [];
    var stack = [];
    lines.forEach(function (line, index) {
        var _a, _b;
        var indent = ((_a = line.match(/^\s*/)) === null || _a === void 0 ? void 0 : _a[0].length) || 0;
        var label = line.trim();
        label = label
            .replace(/^\(\((.*)\)\)$/, "$1")
            .replace(/^\[(.*)\]$/, "$1")
            .replace(/^\((.*)\)$/, "$1")
            .replace(/^[A-Za-z][\w-]*\[(.*)\]$/, "$1")
            .trim();
        var id = nodes.length === 0 ? "root" : "n".concat(index + 1);
        while (stack.length && stack[stack.length - 1].indent >= indent)
            stack.pop();
        var parentId = (_b = stack.at(-1)) === null || _b === void 0 ? void 0 : _b.id;
        nodes.push(__assign({ id: id, label: label || "主题" }, (parentId ? { parentId: parentId } : {})));
        stack.push({ indent: indent, id: id });
    });
    if (!nodes.length)
        return null;
    return (0, model_2.serializeMindmapDoc)({ v: 1, rootId: nodes[0].id, nodes: nodes });
}
function extractRequirementDiagrams(markdown) {
    var used = new Set();
    var diagrams = [];
    var flowCount = 0;
    var mermaidFlowCount = 0;
    var mindmapCount = 0;
    var mermaidMindmapCount = 0;
    for (var _i = 0, _a = listFences(markdown); _i < _a.length; _i++) {
        var fence = _a[_i];
        var info = fence.info.toLowerCase();
        if (info.startsWith("pm-flow")) {
            var doc = (0, model_1.parseFlowDoc)(fence.body);
            var heading = cleanHeading(fence.heading);
            var generic = /^(业务流程图|功能流程|流程说明|流程图|需求流程)$/.test(heading);
            diagrams.push({
                kind: "flowchart",
                title: uniqueTitle(!heading || generic ? "流程图" : heading, used),
                content: (0, model_1.serializeFlowDoc)(doc),
                assetKey: "flow:".concat(flowCount),
            });
            flowCount += 1;
            continue;
        }
        if (info.startsWith("pm-mindmap")) {
            var heading = cleanHeading(fence.heading);
            var generic = /^(需求思维导图|思维导图|脑图)$/.test(heading);
            diagrams.push({
                kind: "mindmap",
                title: uniqueTitle(!heading || generic ? "思维导图" : heading, used),
                content: (0, model_2.serializeMindmapDoc)((0, model_2.parseMindmapDoc)(fence.body)),
                assetKey: "pm-mindmap:".concat(mindmapCount),
            });
            mindmapCount += 1;
            continue;
        }
        if (/^mermaid\b/.test(info) && /^\s*(flowchart|graph)\b/im.test(fence.body)) {
            var source = mermaidFlowToSource(fence.body);
            if (!source)
                continue;
            var heading = cleanHeading(fence.heading);
            var generic = /^(业务流程图|功能流程|流程说明|流程图|需求流程)$/.test(heading);
            diagrams.push({
                kind: "flowchart",
                title: uniqueTitle(!heading || generic ? "流程图" : heading, used),
                content: source,
                assetKey: "mermaid-flow:".concat(mermaidFlowCount),
            });
            mermaidFlowCount += 1;
            continue;
        }
        if (/^mermaid\b/.test(info) && /^\s*mindmap\b/im.test(fence.body)) {
            var source = mermaidMindmapToSource(fence.body);
            if (!source)
                continue;
            diagrams.push({
                kind: "mindmap",
                title: uniqueTitle("思维导图", used),
                content: source,
                assetKey: "mermaid-mindmap:".concat(mermaidMindmapCount),
            });
            mermaidMindmapCount += 1;
        }
    }
    return diagrams;
}
function pageScopeId(assetKey) {
    return "page-".concat(assetKey.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, ""));
}
function makeDocumentBinding(assetKey, kind, title, content) {
    return {
        scopeId: pageScopeId(assetKey),
        title: title,
        manual: true,
        source: "manual",
        pageKind: kind,
        pageContent: content,
        assetKey: assetKey,
    };
}
var AUTO_DIAGRAM_KEY = /^(flow|mermaid-flow|pm-mindmap|mermaid-mindmap):\d+$/;
function isAutoDiagramAssetKey(assetKey) {
    return AUTO_DIAGRAM_KEY.test(String(assetKey || "").trim());
}
/**
 * 走过需求分析再生成原型时，补上需求背景页；
 * 需求分析里已有的流程图、思维导图各补一页。
 * 围栏从 mermaid 改写成 pm-flow 后，会删掉已失效的旧图页，避免左侧出现两个「流程图」。
 */
function ensureStudioDocumentPages(requirements, doc, options) {
    if (options === void 0) { options = {}; }
    if ((0, docPlaceholder_1.isPlaceholderDocContent)("requirements", requirements || "")) {
        return { bindings: doc.bindings, navOrder: doc.navOrder, changed: false };
    }
    var diagrams = extractRequirementDiagrams(requirements);
    var diagramKeys = new Set(diagrams.map(function (item) { return item.assetKey; }));
    var kept = doc.bindings.filter(function (binding) {
        var _a;
        if (options.requirementsInDocumentTab && binding.assetKey === 'requirements' && binding.pageKind === 'background' && !((_a = binding.pageContent) === null || _a === void 0 ? void 0 : _a.trim()))
            return false;
        var key = String(binding.assetKey || "").trim();
        if (!isAutoDiagramAssetKey(key))
            return true;
        return diagramKeys.has(key);
    });
    var existingKeys = new Set(kept.map(function (binding) { return String(binding.assetKey || "").trim(); }).filter(Boolean));
    var additions = [];
    if (!options.requirementsInDocumentTab && !existingKeys.has("requirements")) {
        additions.push(makeDocumentBinding("requirements", "background", "需求背景", null));
    }
    var _loop_2 = function (diagram) {
        if (existingKeys.has(diagram.assetKey))
            return "continue";
        // mermaid 写回成 pm-flow 后：沿用旧页 scopeId，避免正在打开的流程图被删掉又新建。
        var migrated = null;
        if (diagram.assetKey.startsWith("flow:")) {
            var oldKey_1 = "mermaid-flow:".concat(diagram.assetKey.slice("flow:".length));
            var old = doc.bindings.find(function (binding) { return String(binding.assetKey || "").trim() === oldKey_1; });
            if (old) {
                migrated = __assign(__assign({}, old), { assetKey: diagram.assetKey, title: diagram.title, pageKind: "flowchart", pageContent: old.pageContent || diagram.content });
            }
        }
        additions.push(migrated ||
            makeDocumentBinding(diagram.assetKey, diagram.kind, diagram.title, diagram.content));
        existingKeys.add(diagram.assetKey);
    };
    for (var _i = 0, diagrams_1 = diagrams; _i < diagrams_1.length; _i++) {
        var diagram = diagrams_1[_i];
        _loop_2(diagram);
    }
    var removed = kept.length !== doc.bindings.length;
    if (!additions.length && !removed) {
        return { bindings: doc.bindings, navOrder: doc.navOrder, changed: false };
    }
    var nextBindings = __spreadArray(__spreadArray([], additions, true), kept, true);
    var idSet = new Set(nextBindings.map(function (binding) { return binding.scopeId; }));
    var prev = doc.navOrder.filter(function (id) { return idSet.has(id); });
    var lastLeadingDoc = -1;
    var _loop_3 = function (index) {
        var binding = nextBindings.find(function (item) { return item.scopeId === prev[index]; });
        if (!isStudioDocumentPage(binding))
            return "break";
        lastLeadingDoc = index;
    };
    for (var index = 0; index < prev.length; index += 1) {
        var state_1 = _loop_3(index);
        if (state_1 === "break")
            break;
    }
    var addIds = additions.map(function (binding) { return binding.scopeId; });
    var nextNav = __spreadArray(__spreadArray(__spreadArray([], prev.slice(0, lastLeadingDoc + 1), true), addIds, true), prev.slice(lastLeadingDoc + 1), true);
    var seen = new Set(nextNav);
    for (var _a = 0, nextBindings_1 = nextBindings; _a < nextBindings_1.length; _a++) {
        var binding = nextBindings_1[_a];
        if (seen.has(binding.scopeId))
            continue;
        seen.add(binding.scopeId);
        nextNav.push(binding.scopeId);
    }
    return { bindings: nextBindings, navOrder: nextNav, changed: true };
}
function replaceNthFence(markdown, predicate, index, replacement) {
    var lines = String(markdown || "").split(/\r?\n/);
    var open = null;
    var start = -1;
    var seen = 0;
    for (var lineNo = 0; lineNo < lines.length; lineNo += 1) {
        var line = lines[lineNo];
        if (!open) {
            var next = (0, mdFences_1.matchFenceOpen)(line);
            if (!next)
                continue;
            open = next;
            start = lineNo;
            continue;
        }
        if (!(0, mdFences_1.isFenceClose)(line, open))
            continue;
        var body = lines.slice(start + 1, lineNo).join("\n").trim();
        if (predicate(open.info, body)) {
            if (seen === index) {
                var nextLines = __spreadArray(__spreadArray(__spreadArray([], lines.slice(0, start), true), replacement.replace(/\s+$/, "").split(/\r?\n/), true), lines.slice(lineNo + 1), true);
                return nextLines.join("\n");
            }
            seen += 1;
        }
        open = null;
        start = -1;
    }
    return markdown;
}
/** 把页面里改过的流程图 / 思维导图写回需求分析对应围栏 */
function writeDiagramBackToRequirements(markdown, assetKey, nextSource) {
    var key = String(assetKey || "");
    var index = Number(key.split(":")[1]);
    if (!Number.isInteger(index) || index < 0)
        return markdown;
    if (key.startsWith("flow:")) {
        return replaceNthFence(markdown, function (info) { return info.toLowerCase().startsWith("pm-flow"); }, index, (0, model_1.toPmFlowFence)((0, model_1.parseFlowDoc)(nextSource)));
    }
    if (key.startsWith("mermaid-flow:")) {
        return replaceNthFence(markdown, function (info, body) {
            return /^mermaid\b/i.test(info) && /^\s*(flowchart|graph)\b/im.test(body);
        }, index, (0, model_1.toPmFlowFence)((0, model_1.parseFlowDoc)(nextSource)));
    }
    if (key.startsWith("pm-mindmap:")) {
        return replaceNthFence(markdown, function (info) { return info.toLowerCase().startsWith("pm-mindmap"); }, index, (0, model_2.toReferencedMindmapFence)(nextSource));
    }
    if (key.startsWith("mermaid-mindmap:")) {
        return replaceNthFence(markdown, function (info, body) { return /^mermaid\b/i.test(info) && /^\s*mindmap\b/im.test(body); }, index, (0, model_2.toReferencedMindmapFence)(nextSource));
    }
    return markdown;
}
