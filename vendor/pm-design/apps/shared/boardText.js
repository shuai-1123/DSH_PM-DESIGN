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
exports.boardTextRuns = boardTextRuns;
exports.toggleBoardTextBold = toggleBoardTextBold;
function boardTextRuns(item) {
    var ranges = item.bold ? [{ start: 0, end: item.text.length }] : item.boldRanges || [];
    var points = __spreadArray([], new Set(__spreadArray([0, item.text.length], ranges.flatMap(function (r) { return [r.start, r.end]; }), true)), true).sort(function (a, b) { return a - b; });
    return points.slice(0, -1).map(function (start, index) { var end = points[index + 1]; return { text: item.text.slice(start, end), bold: ranges.some(function (r) { return r.start <= start && r.end >= end; }), start: start, end: end }; });
}
function toggleBoardTextBold(item, start, end) {
    start = Math.max(0, Math.min(item.text.length, start));
    end = Math.max(start, Math.min(item.text.length, end));
    if (start === end)
        return { bold: item.bold, boldRanges: item.boldRanges };
    var mask = new Uint8Array(item.text.length);
    for (var _i = 0, _a = boardTextRuns(item); _i < _a.length; _i++) {
        var run = _a[_i];
        if (run.bold)
            mask.fill(1, run.start, run.end);
    }
    var bold = !mask.subarray(start, end).every(function (value) { return value === 1; });
    mask.fill(bold ? 1 : 0, start, end);
    var ranges = [];
    for (var i = 0; i < mask.length;) {
        if (!mask[i]) {
            i++;
            continue;
        }
        var from = i;
        while (i < mask.length && mask[i])
            i++;
        ranges.push({ start: from, end: i });
    }
    return { bold: false, boldRanges: ranges };
}
