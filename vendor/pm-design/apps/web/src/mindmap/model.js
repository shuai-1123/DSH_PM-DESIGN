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
exports.DEFAULT_MINDMAP_DOC = exports.MAX_MINDMAP_TABLE_COLUMNS = exports.MAX_MINDMAP_TABLE_ROWS = void 0;
exports.parseMindmapDoc = parseMindmapDoc;
exports.serializeMindmapDoc = serializeMindmapDoc;
exports.toReferencedMindmapFence = toReferencedMindmapFence;
exports.mindmapNodeCount = mindmapNodeCount;
exports.replacePmMindmapBlockMatching = replacePmMindmapBlockMatching;
exports.mindmapNodeWidth = mindmapNodeWidth;
exports.resizeMindmapNode = resizeMindmapNode;
exports.createMindmapTable = createMindmapTable;
exports.addMindmapTable = addMindmapTable;
exports.updateMindmapTable = updateMindmapTable;
exports.removeMindmapTable = removeMindmapTable;
exports.setMindmapTableCell = setMindmapTableCell;
exports.changeMindmapTableAxis = changeMindmapTableAxis;
exports.MAX_MINDMAP_TABLE_ROWS = 100;
exports.MAX_MINDMAP_TABLE_COLUMNS = 20;
exports.DEFAULT_MINDMAP_DOC = { v: 1, rootId: "root", theme: "colorful", nodes: [
        { id: "root", label: "需求主题" }, { id: "users", label: "用户与场景", parentId: "root" },
        { id: "goal", label: "业务目标", parentId: "root" }, { id: "scope", label: "功能范围", parentId: "root" },
        { id: "user", label: "目标用户", parentId: "users" }, { id: "scene", label: "核心场景", parentId: "users" },
        { id: "problem", label: "解决的问题", parentId: "goal" }, { id: "metric", label: "成功指标", parentId: "goal" },
        { id: "feature", label: "核心功能", parentId: "scope" }, { id: "limit", label: "边界与约束", parentId: "scope" },
    ] };
function parseMindmapDoc(source) { try {
    var value_1 = JSON.parse(source);
    if (value_1.v === 1 && value_1.rootId === "" && Array.isArray(value_1.nodes) && value_1.nodes.length === 0)
        return value_1;
    if (value_1.v === 1 && value_1.rootId && Array.isArray(value_1.nodes) && value_1.nodes.some(function (n) { return n.id === value_1.rootId; }))
        return __assign(__assign({}, value_1), { nodes: value_1.nodes.map(function (node) { return node.tables === undefined ? node : __assign(__assign({}, node), { tables: normalizeMindmapTables(node.tables) }); }) });
}
catch ( /* safe default */_a) { /* safe default */ } return structuredClone(exports.DEFAULT_MINDMAP_DOC); }
function serializeMindmapDoc(doc) { return JSON.stringify(doc); }
function toReferencedMindmapFence(source) { return "```pm-mindmap\n".concat(serializeMindmapDoc(parseMindmapDoc(source)), "\n```"); }
function mindmapNodeCount(source) { return parseMindmapDoc(source).nodes.length; }
function replacePmMindmapBlockMatching(markdown, oldSource, next) {
    var replacement = toReferencedMindmapFence(serializeMindmapDoc(next));
    var exact = toReferencedMindmapFence(oldSource);
    if (markdown.includes(exact))
        return markdown.replace(exact, replacement);
    var hit = __spreadArray([], markdown.matchAll(/```pm-mindmap[^\n]*\n([\s\S]*?)```/g), true).find(function (m) { return parseMindmapDoc(m[1]).rootId === parseMindmapDoc(oldSource).rootId; });
    return (hit === null || hit === void 0 ? void 0 : hit[0]) ? markdown.replace(hit[0], replacement) : markdown;
}
/** Explicit node width is shared by the editor and readonly embeds. */
function mindmapNodeWidth(width) {
    return typeof width === "number" && Number.isFinite(width) ? Math.max(96, Math.min(1200, Math.round(width))) : undefined;
}
function resizeMindmapNode(doc, id, width) {
    var w = mindmapNodeWidth(width);
    if (w === undefined)
        return doc;
    return __assign(__assign({}, doc), { nodes: doc.nodes.map(function (node) { return node.id === id ? __assign(__assign({}, node), { w: w }) : node; }) });
}
/** Table cells remain plain text in the same versioned document as their node. */
function normalizeMindmapTables(value) {
    if (!Array.isArray(value))
        return [];
    var ids = new Set();
    return value.flatMap(function (table) {
        if (!table || typeof table !== 'object')
            return [];
        var data = table;
        if (typeof data.id !== 'string' || !data.id || ids.has(data.id) || !Array.isArray(data.rows) || !data.rows.length || !data.rows.every(Array.isArray))
            return [];
        var width = Math.min(exports.MAX_MINDMAP_TABLE_COLUMNS, data.rows.reduce(function (width, row) { return Math.max(width, row.length); }, 1));
        var rows = data.rows.slice(0, exports.MAX_MINDMAP_TABLE_ROWS).map(function (row) { return Array.from({ length: width }, function (_, index) { return typeof row[index] === 'string' ? row[index] : typeof row[index] === 'number' || typeof row[index] === 'boolean' ? String(row[index]) : ''; }); });
        ids.add(data.id);
        return [{ id: data.id, rows: rows }];
    });
}
function createMindmapTable(id) {
    return { id: id, rows: Array.from({ length: 3 }, function () { return Array(3).fill(''); }) };
}
function addMindmapTable(doc, nodeId, table) {
    return __assign(__assign({}, doc), { nodes: doc.nodes.map(function (node) { return node.id === nodeId ? __assign(__assign({}, node), { tables: __spreadArray(__spreadArray([], (node.tables || []), true), [table], false) }) : node; }) });
}
function updateMindmapTable(doc, nodeId, tableId, change) {
    return __assign(__assign({}, doc), { nodes: doc.nodes.map(function (node) { var _a; return node.id === nodeId ? __assign(__assign({}, node), { tables: (_a = node.tables) === null || _a === void 0 ? void 0 : _a.map(function (table) { return table.id === tableId ? change(table) : table; }) }) : node; }) });
}
function removeMindmapTable(doc, nodeId, tableId) {
    return __assign(__assign({}, doc), { nodes: doc.nodes.map(function (node) { var _a; return node.id === nodeId ? __assign(__assign({}, node), { tables: (_a = node.tables) === null || _a === void 0 ? void 0 : _a.filter(function (table) { return table.id !== tableId; }) }) : node; }) });
}
function setMindmapTableCell(table, row, column, value) {
    if (!table.rows[row] || column < 0 || column >= table.rows[row].length)
        return table;
    return __assign(__assign({}, table), { rows: table.rows.map(function (cells, index) { return index === row ? cells.map(function (cell, col) { return col === column ? value : cell; }) : cells; }) });
}
function changeMindmapTableAxis(table, axis, action, at) {
    var _a;
    var count = axis === 'row' ? table.rows.length : ((_a = table.rows[0]) === null || _a === void 0 ? void 0 : _a.length) || 0;
    var limit = axis === 'row' ? exports.MAX_MINDMAP_TABLE_ROWS : exports.MAX_MINDMAP_TABLE_COLUMNS;
    if (!count || !Number.isInteger(at) || at < 0 || at >= count || (action === 'delete' ? count <= 1 : count >= limit))
        return table;
    if (axis === 'row') {
        var rows = table.rows.map(function (row) { return __spreadArray([], row, true); });
        if (action === 'add')
            rows.splice(at + 1, 0, Array(table.rows[0].length).fill(''));
        else
            rows.splice(at, 1);
        return __assign(__assign({}, table), { rows: rows });
    }
    return __assign(__assign({}, table), { rows: table.rows.map(function (row) { var cells = __spreadArray([], row, true); if (action === 'add')
            cells.splice(at + 1, 0, '');
        else
            cells.splice(at, 1); return cells; }) });
}
