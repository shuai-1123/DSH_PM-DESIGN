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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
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
exports.FLOW_ALIGN_SNAP = exports.LANE_DEFAULT_H = exports.LANE_WIDTH = exports.PM_FLOW_LANG = void 0;
exports.normalizeHandleId = normalizeHandleId;
exports.getLaneLength = getLaneLength;
exports.resizeLaneLength = resizeLaneLength;
exports.resizeLaneBreadth = resizeLaneBreadth;
exports.approxNodeSize = approxNodeSize;
exports.getLaneOrient = getLaneOrient;
exports.createDefaultFlowDoc = createDefaultFlowDoc;
exports.createDefaultSwimlaneDoc = createDefaultSwimlaneDoc;
exports.createExampleSwimlaneDoc = createExampleSwimlaneDoc;
exports.parseFlowDoc = parseFlowDoc;
exports.serializeFlowDoc = serializeFlowDoc;
exports.toPmFlowFence = toPmFlowFence;
exports.replacePmFlowBlock = replacePmFlowBlock;
exports.replacePmFlowBlockMatching = replacePmFlowBlockMatching;
exports.countPmFlowBlocks = countPmFlowBlocks;
exports.typeLabel = typeLabel;
exports.newNodeId = newNodeId;
exports.lanePosition = lanePosition;
exports.syncLaneWaypoints = syncLaneWaypoints;
exports.hasLanes = hasLanes;
exports.assignNodeToLaneAt = assignNodeToLaneAt;
exports.reflowLanes = reflowLanes;
exports.appendLane = appendLane;
exports.setLaneOrient = setLaneOrient;
exports.toggleLaneOrient = toggleLaneOrient;
exports.renameLane = renameLane;
exports.removeLane = removeLane;
exports.enableSwimlanes = enableSwimlanes;
exports.disableSwimlanes = disableSwimlanes;
exports.resolveFlowEdgeHandles = resolveFlowEdgeHandles;
exports.moveLaneGroup = moveLaneGroup;
var flowViewport_1 = require("../../../shared/flowViewport");
/** 规范化锚点 id（兼容旧版 s-bottom / t-top） */
function normalizeHandleId(id, _role) {
    var raw = String(id || "").trim();
    if (!raw)
        return undefined;
    var map = {
        "s-bottom": "bottom",
        "s-right": "right",
        "s-top": "top",
        "s-left": "left",
        "t-top": "top",
        "t-bottom": "bottom",
        "t-left": "left",
        "t-right": "right",
        top: "top",
        bottom: "bottom",
        left: "left",
        right: "right",
    };
    return map[raw];
}
exports.PM_FLOW_LANG = "pm-flow";
/** 泳道交叉轴尺寸：横向时的宽度 / 竖向时的高度 */
exports.LANE_WIDTH = 920;
exports.LANE_DEFAULT_H = 168;
function getLaneLength(doc) {
    return Number.isFinite(doc.laneLength) ? Math.max(320, Math.round(doc.laneLength)) : exports.LANE_WIDTH;
}
/** 改整组长度，不移动节点；缩短时至少容纳已有内容。 */
function resizeLaneLength(doc, length) {
    var _a;
    if (!((_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.length) || !Number.isFinite(length))
        return doc;
    var orient = getLaneOrient(doc), ids = new Set(doc.lanes.map(function (l) { return l.id; }));
    var minimum = doc.nodes.reduce(function (end, node) {
        if (!node.lane || !ids.has(node.lane))
            return end;
        var size = approxNodeSize(node.t, node.w, node.h, node.l);
        return Math.max(end, (orient === "h" ? node.x + size.w : node.y + size.h) + 24);
    }, 320);
    return __assign(__assign({}, doc), { laneLength: Math.max(minimum, Math.round(length)) });
}
/** Resize one lane's breadth, retaining its content and shifting subsequent lanes. */
function resizeLaneBreadth(doc, id, breadth) {
    var _a;
    var lane = (_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.find(function (item) { return item.id === id; });
    if (!lane || !Number.isFinite(breadth))
        return doc;
    var orient = getLaneOrient(doc);
    var minimum = doc.nodes.filter(function (node) { return node.lane === id; }).reduce(function (end, node) {
        var size = approxNodeSize(node.t, node.w, node.h, node.l);
        return Math.max(end, (orient === 'h' ? node.y + size.h : node.x + size.w) + 24);
    }, 120);
    var h = Math.max(minimum, Math.round(breadth)), delta = h - lane.h;
    if (!delta)
        return doc;
    var next = __assign(__assign({}, doc), { lanes: doc.lanes.map(function (item) { return item.id === id ? __assign(__assign({}, item), { h: h }) : item.y >= lane.y + lane.h ? __assign(__assign({}, item), { y: item.y + delta }) : item; }) });
    return syncLaneWaypoints(doc, next);
}
var textMeasureContext;
/** Match the editor's actual 12px font; fixed ASCII widths overcount ID, -> and digits. */
function nodeTextMeasurer() {
    if (typeof document !== "undefined" && document.body) {
        if (textMeasureContext === undefined)
            textMeasureContext = document.createElement("canvas").getContext("2d");
        if (textMeasureContext) {
            textMeasureContext.font = "12px ".concat(getComputedStyle(document.body).fontFamily);
            var context_1 = textMeasureContext;
            return function (text) { return context_1.measureText(text).width; };
        }
    }
    // Non-browser consumers still need deterministic, conservative geometry.
    return function (text) { return Array.from(text).reduce(function (sum, char) { return sum + (/[\u0000-\u00ff]/.test(char) ? 7.2 : 12); }, 0); };
}
/**
 * 节点大致宽高（与 CSS 一致），用于按「中心」对齐横竖线。
 * 开始/处理/结束随文字略有变化，取常用默认值即可。
 */
function approxNodeSize(t, width, height, label) {
    if (label === void 0) { label = ""; }
    if (t === "brace")
        return { w: Number.isFinite(width) ? Math.max(24, Number(width)) : 48, h: Number.isFinite(height) ? Math.max(48, Number(height)) : 160 };
    var fallback = t === "decision"
        ? { w: 100, h: 100 }
        : t === "start" || t === "end"
            ? { w: 96, h: 36 }
            : { w: 112, h: 40 };
    var w = Number.isFinite(width) ? Math.max(72, Number(width)) : fallback.w;
    // Match 12px text / 1.35 line height; include CJK, explicit newlines and long words.
    var textWidth = Math.max(12, t === 'decision' ? w * .5 : w - 28);
    var measureText = nodeTextMeasurer();
    var lines = 0;
    for (var _i = 0, _a = label.split('\n'); _i < _a.length; _i++) {
        var line = _a[_i];
        var run = "";
        lines++;
        for (var _b = 0, line_1 = line; _b < line_1.length; _b++) {
            var char = line_1[_b];
            if (run && measureText(run + char) > textWidth) {
                lines++;
                run = "";
            }
            run += char;
        }
    }
    var textHeight = Math.ceil(lines * 16.2 + 2);
    var baseHeight = t === 'process' ? 40 : t === 'start' || t === 'end' ? 36 : 32;
    var minimumHeight = Math.max(baseHeight, label ? (t === 'decision' ? textHeight * 2 : textHeight + 17) : 32);
    return { w: w, h: Math.max(minimumHeight, Number.isFinite(height) ? Math.max(32, Number(height)) : fallback.h) };
}
/** 横/竖连线吸附：节点中心相差不超过该值时对齐成一条直线 */
exports.FLOW_ALIGN_SNAP = 56;
function getLaneOrient(doc) {
    return doc.laneOrient === "v" ? "v" : "h";
}
var FENCE_RE = /```\s*pm-flow[^\n]*\r?\n([\s\S]*?)```/g;
/** 新建流程图：空白画布，由用户自行添加节点 */
function createDefaultFlowDoc() {
    return {
        v: 1,
        nodes: [],
        edges: [],
        lanes: [],
    };
}
/** 启用泳道时的空模板：3 条水平泳道，无示例节点 */
function createDefaultSwimlaneDoc() {
    var lanes = [
        { id: "lane1", l: "用户", y: 0, h: exports.LANE_DEFAULT_H },
        { id: "lane2", l: "产品 / 运营", y: exports.LANE_DEFAULT_H, h: exports.LANE_DEFAULT_H },
        {
            id: "lane3",
            l: "研发",
            y: exports.LANE_DEFAULT_H * 2,
            h: exports.LANE_DEFAULT_H,
        },
    ];
    return {
        v: 1,
        laneOrient: "h",
        lanes: lanes,
        nodes: [],
        edges: [],
    };
}
/** 「泳道示例」按钮用：带角色协作示例节点 */
function createExampleSwimlaneDoc() {
    var base = createDefaultSwimlaneDoc();
    return __assign(__assign({}, base), { nodes: [
            {
                id: "n1",
                t: "start",
                l: "提出需求",
                x: 120,
                y: 50,
                lane: "lane1",
            },
            {
                id: "n2",
                t: "process",
                l: "梳理方案",
                x: 320,
                y: 50,
                lane: "lane2",
            },
            {
                id: "n3",
                t: "process",
                l: "开发实现",
                x: 520,
                y: 50,
                lane: "lane3",
            },
            {
                id: "n4",
                t: "end",
                l: "验收上线",
                x: 720,
                y: 50,
                lane: "lane1",
            },
        ], edges: [
            { id: "e1", s: "n1", t: "n2" },
            { id: "e2", s: "n2", t: "n3" },
            { id: "e3", s: "n3", t: "n4" },
        ] });
}
function parseFlowDoc(raw) {
    var trimmed = raw.trim();
    if (!trimmed)
        return createDefaultFlowDoc();
    try {
        var data = JSON.parse(trimmed);
        if (!data || data.v !== 1 || !Array.isArray(data.nodes)) {
            return createDefaultFlowDoc();
        }
        var lanes = (Array.isArray(data.lanes) ? data.lanes : [])
            .filter(function (lane) { return lane && typeof lane.id === "string"; })
            .map(function (lane, i) {
            var _a;
            return (__assign({ id: String(lane.id), l: String((_a = lane.l) !== null && _a !== void 0 ? _a : "").trim() || "\u6CF3\u9053 ".concat(i + 1), y: Number.isFinite(Number(lane.y))
                    ? Number(lane.y)
                    : i * exports.LANE_DEFAULT_H, h: Math.max(120, Number(lane.h) || exports.LANE_DEFAULT_H) }, (typeof lane.cross === "number" && Number.isFinite(lane.cross) ? { cross: lane.cross } : {})));
        });
        var laneIds_1 = new Set(lanes.map(function (lane) { return lane.id; }));
        var nodes = data.nodes
            .filter(function (n) { return n && typeof n.id === "string"; })
            .map(function (n) {
            var _a;
            var t = normalizeType(n.t);
            var lane = typeof n.lane === "string" && laneIds_1.has(n.lane) ? n.lane : undefined;
            return __assign(__assign(__assign({ id: String(n.id), t: t, l: String((_a = n.l) !== null && _a !== void 0 ? _a : "").trim() || typeLabel(t), x: Number(n.x) || 0, y: Number(n.y) || 0 }, (Number.isFinite(Number(n.w)) ? { w: Math.max(t === "brace" ? 24 : 72, Number(n.w)) } : {})), (Number.isFinite(Number(n.h)) ? { h: Math.max(t === "brace" ? 48 : 32, Number(n.h)) } : {})), (lane ? { lane: lane } : {}));
        });
        var nodeIds_1 = new Set(nodes.map(function (n) { return n.id; }));
        var edges = (Array.isArray(data.edges) ? data.edges : [])
            .filter(function (e) {
            return e &&
                typeof e.id === "string" &&
                typeof e.s === "string" &&
                typeof e.t === "string" &&
                nodeIds_1.has(e.s) &&
                nodeIds_1.has(e.t);
        })
            .map(function (e) {
            var _a, _b;
            var sh = normalizeHandleId((_a = e.sh) !== null && _a !== void 0 ? _a : e.sourceHandle, "source");
            var th = normalizeHandleId((_b = e.th) !== null && _b !== void 0 ? _b : e.targetHandle, "target");
            return __assign(__assign(__assign(__assign({ id: String(e.id), s: String(e.s), t: String(e.t) }, (e.l ? { l: String(e.l) } : {})), (sh ? { sh: sh } : {})), (th ? { th: th } : {})), (function () {
                var wp = Array.isArray(e.wp)
                    ? e.wp
                        .map(function (p) { return ({
                        x: Math.round(Number(p === null || p === void 0 ? void 0 : p.x)),
                        y: Math.round(Number(p === null || p === void 0 ? void 0 : p.y)),
                    }); })
                        .filter(function (p) { return Number.isFinite(p.x) && Number.isFinite(p.y); })
                    : [];
                return wp.length ? { wp: wp } : {};
            })());
        });
        var laneOrient = lanes.length
            ? data.laneOrient === "v"
                ? "v"
                : "h"
            : undefined;
        return __assign(__assign(__assign({ v: 1, nodes: nodes, edges: edges, lanes: lanes }, (laneOrient ? { laneOrient: laneOrient } : {})), (lanes.length && Number.isFinite(data.laneLength) ? { laneLength: getLaneLength(data) } : {})), ((0, flowViewport_1.normalizeFlowViewport)(data.viewport) ? { viewport: (0, flowViewport_1.normalizeFlowViewport)(data.viewport) } : {}));
    }
    catch (_a) {
        return createDefaultFlowDoc();
    }
}
function serializeFlowDoc(doc) {
    var _a;
    var payload = {
        v: 1,
        nodes: doc.nodes,
        edges: doc.edges,
    };
    var viewport = (0, flowViewport_1.normalizeFlowViewport)(doc.viewport);
    if (viewport)
        payload.viewport = viewport;
    if ((_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.length) {
        payload.lanes = doc.lanes;
        payload.laneOrient = getLaneOrient(doc);
        if (doc.laneLength !== undefined)
            payload.laneLength = getLaneLength(doc);
    }
    return JSON.stringify(payload);
}
function toPmFlowFence(doc) {
    return "```".concat(exports.PM_FLOW_LANG, "\n").concat(serializeFlowDoc(doc), "\n```");
}
/** 替换 Markdown 中第 index 个 pm-flow 代码块（从 0 起） */
function replacePmFlowBlock(markdown, index, doc) {
    var i = 0;
    var fence = toPmFlowFence(doc);
    var re = new RegExp(FENCE_RE.source, "g");
    var next = markdown.replace(re, function (match) {
        if (i === index) {
            i += 1;
            return fence;
        }
        i += 1;
        return match;
    });
    return i > index ? next : markdown;
}
/** 按旧代码块内容匹配替换（预览切片时 blockIndex 不可靠，应用全文 + 内容匹配） */
function replacePmFlowBlockMatching(markdown, previousSource, doc, fallbackIndex) {
    var fence = toPmFlowFence(doc);
    var want = normalizeFlowSource(previousSource);
    var replaced = false;
    var re = new RegExp(FENCE_RE.source, "g");
    var next = markdown.replace(re, function (match, body) {
        if (replaced)
            return match;
        if (normalizeFlowSource(body) === want) {
            replaced = true;
            return fence;
        }
        return match;
    });
    if (replaced)
        return next;
    if (typeof fallbackIndex === "number" && fallbackIndex >= 0) {
        return replacePmFlowBlock(markdown, fallbackIndex, doc);
    }
    return markdown;
}
function normalizeFlowSource(raw) {
    var trimmed = String(raw || "").trim();
    if (!trimmed)
        return "";
    try {
        return serializeFlowDoc(parseFlowDoc(trimmed));
    }
    catch (_a) {
        return trimmed;
    }
}
function countPmFlowBlocks(markdown) {
    var n = 0;
    var re = new RegExp(FENCE_RE.source, "g");
    while (re.exec(markdown))
        n += 1;
    return n;
}
function normalizeType(t) {
    if (t === "start" || t === "process" || t === "decision" || t === "end" || t === "text" || t === "brace") {
        return t;
    }
    return "process";
}
function typeLabel(t) {
    switch (t) {
        case "start":
            return "开始";
        case "end":
            return "结束";
        case "decision":
            return "判断";
        case "text":
            return "文字";
        case "brace":
            return "大括号";
        default:
            return "处理";
    }
}
function newNodeId(prefix) {
    if (prefix === void 0) { prefix = "n"; }
    return "".concat(prefix).concat(Date.now().toString(36)).concat(Math.random().toString(36).slice(2, 6));
}
function lanePosition(lane, orient) {
    if (!lane)
        return { x: 0, y: 0 };
    return orient === "v" ? { x: lane.y, y: lane.cross || 0 } : { x: lane.cross || 0, y: lane.y };
}
/** Move internal bend points with their lane; reroute edges crossing a moving boundary. */
function syncLaneWaypoints(previous, next) {
    var delta = function (id) {
        var _a, _b, _c;
        var laneId = (_a = next.nodes.find(function (n) { return n.id === id; })) === null || _a === void 0 ? void 0 : _a.lane;
        var before = lanePosition((_b = previous.lanes) === null || _b === void 0 ? void 0 : _b.find(function (l) { return l.id === laneId; }), getLaneOrient(previous));
        var after = lanePosition((_c = next.lanes) === null || _c === void 0 ? void 0 : _c.find(function (l) { return l.id === laneId; }), getLaneOrient(next));
        return { x: after.x - before.x, y: after.y - before.y };
    };
    return __assign(__assign({}, next), { edges: next.edges.map(function (e) {
            var _a;
            if (!((_a = e.wp) === null || _a === void 0 ? void 0 : _a.length))
                return e;
            var a = delta(e.s), b = delta(e.t);
            if (!a.x && !a.y && !b.x && !b.y)
                return e;
            if (a.x === b.x && a.y === b.y)
                return __assign(__assign({}, e), { wp: e.wp.map(function (p) { return ({ x: p.x + a.x, y: p.y + a.y }); }) });
            var wp = e.wp, rest = __rest(e, ["wp"]);
            return rest;
        }) });
}
function hasLanes(doc) {
    return Boolean(doc.lanes && doc.lanes.length > 0);
}
/**
 * 节点跨泳道拖动后，按绝对画布坐标重新归属泳道，并换算为新父级内坐标。
 * 普通流程节点落到最近泳道；大括号是自由标注，始终使用绝对坐标。
 */
function assignNodeToLaneAt(doc, nodeId, absoluteX, absoluteY) {
    var lanes = doc.lanes || [];
    var node = doc.nodes.find(function (item) { return item.id === nodeId; });
    if (!node)
        return doc;
    if (node.t === "brace") {
        return __assign(__assign({}, doc), { nodes: doc.nodes.map(function (item) {
                if (item.id !== nodeId)
                    return item;
                var _lane = item.lane, freeNode = __rest(item, ["lane"]);
                return __assign(__assign({}, freeNode), { x: Math.round(absoluteX), y: Math.round(absoluteY) });
            }) });
    }
    if (!lanes.length)
        return doc;
    var orient = getLaneOrient(doc);
    var length = getLaneLength(doc);
    var size = approxNodeSize(node.t, node.w, node.h, node.l);
    var center = { x: absoluteX + size.w / 2, y: absoluteY + size.h / 2 };
    var laneDistance = function (lane) {
        var pos = lanePosition(lane, orient), w = orient === "v" ? lane.h : length, h = orient === "h" ? lane.h : length;
        var dx = Math.max(pos.x - center.x, 0, center.x - pos.x - w), dy = Math.max(pos.y - center.y, 0, center.y - pos.y - h);
        return dx * dx + dy * dy;
    };
    var target = __spreadArray([], lanes, true).sort(function (left, right) { return laneDistance(left) - laneDistance(right); })[0];
    var inset = 8;
    var origin = lanePosition(target, orient);
    var x = orient === "v"
        ? Math.max(inset, Math.min(target.h - size.w - inset, absoluteX - origin.x))
        : Math.max(inset, Math.min(length - size.w - inset, absoluteX - origin.x));
    var y = orient === "h"
        ? Math.max(inset, Math.min(target.h - size.h - inset, absoluteY - origin.y))
        : Math.max(inset, Math.min(length - size.h - inset, absoluteY - origin.y));
    return __assign(__assign({}, doc), { nodes: doc.nodes.map(function (item) {
            return item.id === nodeId
                ? __assign(__assign({}, item), { lane: target.id, x: Math.round(x), y: Math.round(y) }) : item;
        }) });
}
/** 重新按主轴顺序排布泳道，避免重叠 */
function reflowLanes(lanes) {
    var offset = 0;
    return lanes.map(function (lane) {
        var next = __assign(__assign({}, lane), { y: offset, h: Math.max(120, lane.h || exports.LANE_DEFAULT_H) });
        offset += next.h;
        return next;
    });
}
function appendLane(doc, label) {
    var _a;
    var lanes = __spreadArray([], (doc.lanes || []), true);
    var id = newNodeId("lane");
    lanes.push({
        id: id,
        l: label || "\u6CF3\u9053 ".concat(lanes.length + 1),
        y: lanes.length ? Math.max.apply(Math, lanes.map(function (l) { return l.y + l.h; })) : 0,
        cross: ((_a = lanes[lanes.length - 1]) === null || _a === void 0 ? void 0 : _a.cross) || 0,
        h: exports.LANE_DEFAULT_H,
    });
    return __assign(__assign({}, doc), { laneOrient: getLaneOrient(doc), lanes: lanes });
}
/** 切换泳道横/竖；节点相对坐标对调以尽量保住位置感 */
function setLaneOrient(doc, orient) {
    if (!hasLanes(doc))
        return doc;
    var prev = getLaneOrient(doc);
    if (prev === orient)
        return __assign(__assign({}, doc), { laneOrient: orient });
    var nodes = doc.nodes.map(function (n) {
        if (!n.lane)
            return n;
        return __assign(__assign({}, n), { x: n.y, y: n.x });
    });
    return __assign(__assign({}, doc), { laneOrient: orient, lanes: reflowLanes(doc.lanes || []), nodes: nodes });
}
function toggleLaneOrient(doc) {
    return setLaneOrient(doc, getLaneOrient(doc) === "h" ? "v" : "h");
}
function renameLane(doc, laneId, label) {
    var _a;
    if (!((_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.length))
        return doc;
    return __assign(__assign({}, doc), { lanes: doc.lanes.map(function (lane) {
            return lane.id === laneId
                ? __assign(__assign({}, lane), { l: label.trim() || lane.l }) : lane;
        }) });
}
function removeLane(doc, laneId) {
    var _a;
    if (!((_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.length))
        return doc;
    var orient = getLaneOrient(doc);
    var lanes = doc.lanes.filter(function (lane) { return lane.id !== laneId; });
    var nodes = doc.nodes.map(function (n) {
        if (n.lane !== laneId)
            return n;
        var _drop = n.lane, rest = __rest(n, ["lane"]);
        var old = doc.lanes.find(function (l) { return l.id === laneId; });
        var origin = lanePosition(old, orient);
        return __assign(__assign({}, rest), { x: n.x + origin.x, y: n.y + origin.y });
    });
    return __assign(__assign(__assign({}, doc), { lanes: lanes, nodes: nodes }), (lanes.length ? { laneOrient: orient } : { laneOrient: undefined }));
}
/** 启用泳道：若还没有，套用默认泳道模板结构（保留现有节点到第一泳道） */
function enableSwimlanes(doc) {
    if (hasLanes(doc))
        return doc;
    var base = createDefaultSwimlaneDoc();
    if (!doc.nodes.length)
        return base;
    var firstLane = base.lanes[0].id;
    return __assign(__assign({}, doc), { laneOrient: "h", lanes: base.lanes, nodes: doc.nodes.map(function (n, i) { return (__assign(__assign({}, n), { lane: firstLane, x: 80 + (i % 4) * 180, y: 40 + Math.floor(i / 4) * 56 })); }) });
}
function disableSwimlanes(doc) {
    if (!hasLanes(doc))
        return doc;
    var orient = getLaneOrient(doc);
    var laneMap = new Map(doc.lanes.map(function (l) { return [l.id, l]; }));
    return __assign(__assign({}, doc), { lanes: [], laneOrient: undefined, nodes: doc.nodes.map(function (n) {
            var lane = n.lane ? laneMap.get(n.lane) : undefined;
            var _drop = n.lane, rest = __rest(n, ["lane"]);
            var origin = lanePosition(lane, orient);
            return __assign(__assign({}, rest), { x: n.x + origin.x, y: n.y + origin.y });
        }) });
}
/** Fill missing ports using absolute node centres; explicit user ports win. */
function resolveFlowEdgeHandles(doc, edge) {
    var center = function (id) {
        var _a;
        var n = doc.nodes.find(function (n) { return n.id === id; });
        if (!n)
            return { x: 0, y: 0 };
        var size = approxNodeSize(n.t, n.w, n.h, n.l), lane = (_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.find(function (l) { return l.id === n.lane; });
        var origin = lanePosition(lane, getLaneOrient(doc));
        return { x: n.x + size.w / 2 + origin.x, y: n.y + size.h / 2 + origin.y };
    };
    var a = center(edge.s), b = center(edge.t), dx = b.x - a.x, dy = b.y - a.y;
    var horizontal = Math.abs(dx) >= Math.abs(dy);
    return { sh: normalizeHandleId(edge.sh) || (horizontal ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'bottom' : 'top')),
        th: normalizeHandleId(edge.th) || (horizontal ? (dx >= 0 ? 'left' : 'right') : (dy >= 0 ? 'top' : 'bottom')) };
}
/** Move the lane pool as one unit; child positions remain relative to their lanes. */
function moveLaneGroup(doc, laneId, position) {
    var _a;
    var orient = getLaneOrient(doc), anchor = (_a = doc.lanes) === null || _a === void 0 ? void 0 : _a.find(function (l) { return l.id === laneId; });
    if (!anchor || !Number.isFinite(position.x) || !Number.isFinite(position.y))
        return doc;
    var origin = lanePosition(anchor, orient), dx = Math.round(position.x - origin.x), dy = Math.round(position.y - origin.y);
    if (!dx && !dy)
        return doc;
    return syncLaneWaypoints(doc, __assign(__assign({}, doc), { 
        // Free braces annotate the lane pool without becoming clamped lane children.
        nodes: doc.nodes.map(function (node) { return node.t === 'brace' && !doc.lanes.some(function (lane) { return lane.id === node.lane; })
            ? __assign(__assign({}, node), { x: node.x + dx, y: node.y + dy }) : node; }), lanes: doc.lanes.map(function (l) { return (__assign(__assign({}, l), { y: l.y + (orient === 'v' ? dx : dy), cross: (l.cross || 0) + (orient === 'v' ? dy : dx) })); }) }));
}
