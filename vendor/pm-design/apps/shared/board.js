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
Object.defineProperty(exports, "__esModule", { value: true });
exports.emptyBoard = void 0;
exports.parseBoard = parseBoard;
var emptyBoard = function () { return ({ v: 1, items: [], zoom: 1 }); };
exports.emptyBoard = emptyBoard;
function parseBoard(source) {
    var _a;
    var d = JSON.parse(source);
    if ((d === null || d === void 0 ? void 0 : d.v) !== 1 || !Array.isArray(d.items) || d.items.length > 200)
        throw new Error('画板内容无效');
    var ids = new Set();
    var _loop_1 = function (n) {
        if (!n || typeof n.id !== 'string' || !n.id || ids.has(n.id))
            throw new Error('画板元素 ID 无效');
        ids.add(n.id);
        if (![n.x, n.y, n.width, n.height].every(Number.isFinite) || n.x < 0 || n.y < 0 || n.x > 10000 || n.y > 10000 || n.width < 80 || n.width > 4000 || n.height < 40 || n.height > 4000)
            throw new Error('画板元素尺寸或位置无效');
        if (n.type === 'text') {
            if (typeof n.text !== 'string' || n.text.length > 20000 || !Number.isFinite(n.fontSize) || n.fontSize < 12 || n.fontSize > 72 || typeof n.bold !== 'boolean')
                throw new Error('画板文字无效');
            if (n.boldRanges !== undefined && (!Array.isArray(n.boldRanges) || n.boldRanges.length > 10000 || n.boldRanges.some(function (range) { return !range || !Number.isInteger(range.start) || !Number.isInteger(range.end) || range.start < 0 || range.end <= range.start || range.end > n.text.length; })))
                throw new Error('画板文字格式无效');
        }
        else if (n.type === 'table') {
            if (!Array.isArray(n.cells) || n.cells.length < 1 || n.cells.length > 50 || !Array.isArray(n.cells[0]) || n.cells[0].length < 1 || n.cells[0].length > 20 || n.cells.some(function (row) { return !Array.isArray(row) || row.length !== n.cells[0].length || row.some(function (c) { return typeof c !== 'string' || c.length > 2000; }); }))
                throw new Error('画板表格无效');
        }
        else if (n.type === 'image') {
            if (typeof n.src !== 'string' || n.src.length > 8 * 1024 * 1024 + 100 || !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(n.src) || typeof n.alt !== 'string' || n.alt.length > 500)
                throw new Error('画板图片无效');
        }
        else if (n.type !== 'divider')
            throw new Error('不支持的画板元素');
    };
    for (var _i = 0, _b = d.items; _i < _b.length; _i++) {
        var n = _b[_i];
        _loop_1(n);
    }
    var zoom = (_a = d.zoom) !== null && _a !== void 0 ? _a : 1;
    if (!Number.isFinite(zoom) || zoom < .25 || zoom > 2)
        throw new Error('画板缩放比例无效');
    return __assign(__assign({}, d), { zoom: zoom });
}
