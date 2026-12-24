"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawingLabels = void 0;
exports.drawingName = drawingName;
exports.drawingKind = drawingKind;
exports.initialDrawing = initialDrawing;
exports.validateDrawingSource = validateDrawingSource;
var board_js_1 = require("./board.js");
var flowViewport_js_1 = require("./flowViewport.js");
exports.drawingLabels = { mindmap: '思维导图', flowchart: '流程图', board: '画板' };
function drawingName(value) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 100)
        throw new Error('请填写 1–100 字的图稿名称');
    return value.trim();
}
function drawingKind(value) {
    if (value !== 'mindmap' && value !== 'flowchart' && value !== 'board')
        throw new Error('请选择思维导图、流程图或画板');
    return value;
}
function initialDrawing(kind, name) {
    if (kind === 'board')
        return JSON.stringify((0, board_js_1.emptyBoard)());
    return JSON.stringify(kind === 'mindmap' ? { v: 1, rootId: '', theme: 'colorful', nodes: [] } : { v: 1, nodes: [], edges: [] });
}
function validateDrawingSource(kind, source) {
    var _a;
    if (typeof source !== 'string' || source.length > 1000000)
        throw new Error('图稿内容无效或过大');
    if (kind === 'board')
        return JSON.stringify((0, board_js_1.parseBoard)(source));
    var doc;
    try {
        doc = JSON.parse(source);
    }
    catch (_b) {
        throw new Error('图稿格式无效');
    }
    if ((doc === null || doc === void 0 ? void 0 : doc.v) !== 1 || !Array.isArray(doc.nodes) || doc.nodes.length > 2000)
        throw new Error('图稿节点无效');
    var ids = new Set();
    for (var _i = 0, _c = doc.nodes; _i < _c.length; _i++) {
        var n = _c[_i];
        if (!n || typeof n.id !== 'string' || !n.id || ids.has(n.id))
            throw new Error('图稿节点 ID 无效');
        ids.add(n.id);
    }
    if (kind === 'mindmap') {
        if (!doc.nodes.length) {
            if (doc.rootId !== '')
                throw new Error('空白导图格式无效');
            return JSON.stringify(doc);
        }
        var nodes = new Map(doc.nodes.map(function (n) { return [n.id, n]; }));
        if (!ids.has(doc.rootId) || ((_a = nodes.get(doc.rootId)) === null || _a === void 0 ? void 0 : _a.parentId))
            throw new Error('思维导图缺少中心主题');
        for (var _d = 0, _e = doc.nodes; _d < _e.length; _d++) {
            var n = _e[_d];
            if (typeof n.label !== 'string' || n.label.length > 10000)
                throw new Error('主题文字无效');
            var seen = new Set();
            var curr = n;
            while (curr.id !== doc.rootId) {
                if (seen.has(curr.id) || !nodes.has(curr.parentId))
                    throw new Error('思维导图层级无效');
                seen.add(curr.id);
                curr = nodes.get(curr.parentId);
            }
        }
    }
    else {
        if (doc.viewport !== undefined && !(0, flowViewport_js_1.normalizeFlowViewport)(doc.viewport))
            throw new Error("流程图视图位置或缩放比例无效");
        for (var _f = 0, _g = doc.nodes; _f < _g.length; _f++) {
            var n = _g[_f];
            if (!['start', 'process', 'decision', 'end', 'text', 'brace'].includes(n.t) || typeof n.l !== 'string' || ![n.x, n.y].every(Number.isFinite))
                throw new Error('流程图节点无效');
        }
        if (!Array.isArray(doc.edges) || doc.edges.length > 6000 || doc.edges.some(function (e) { return !e || typeof e.id !== 'string' || !ids.has(e.s) || !ids.has(e.t); }))
            throw new Error('流程图连线无效');
        if (doc.lanes !== undefined && (!Array.isArray(doc.lanes) || doc.lanes.some(function (l) { return !l || typeof l.id !== 'string' || typeof l.l !== 'string' || (![l.y, l.h].every(Number.isFinite) || (l.cross !== undefined && !Number.isFinite(l.cross))); })))
            throw new Error('泳道格式无效');
    }
    return JSON.stringify(doc);
}
