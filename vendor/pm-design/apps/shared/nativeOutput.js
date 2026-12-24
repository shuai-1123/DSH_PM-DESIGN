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
exports.appendNativeOutput = appendNativeOutput;
exports.readNativeOutput = readNativeOutput;
function appendNativeOutput(previous, raw) {
    var _a;
    if (!raw || typeof raw !== 'object')
        return previous;
    var value = raw, ordinal = Number(value.ordinal);
    if (!Number.isSafeInteger(ordinal) || ordinal < 1 || ordinal <= (((_a = previous.at(-1)) === null || _a === void 0 ? void 0 : _a.ordinal) || 0))
        return previous;
    var kind = value.kind;
    if (kind === 'final' && typeof value.text === 'string') {
        var text_1 = value.text, existing = previous.filter(function (e) { return e.kind === 'text'; }).map(function (e) { return e.text || ''; }).join('');
        if (text_1 === existing)
            return previous;
        if (text_1.startsWith(existing))
            return appendNativeOutput(previous, { ordinal: ordinal, kind: 'text', text: text_1.slice(existing.length) });
        var last_1 = previous.map(function (e) { return e.kind; }).lastIndexOf('text');
        if (last_1 < 0)
            return __spreadArray(__spreadArray([], previous, true), [{ ordinal: ordinal, kind: 'text', text: text_1 }], false);
        // Correct the authoritative answer where it was originally emitted; do not move later progress ahead of it.
        return previous.flatMap(function (event, index) { return event.kind === 'text' ? (index === last_1 ? [__assign(__assign({}, event), { text: text_1 })] : []) : [event]; });
    }
    if (['text', 'progress', 'connection'].includes(String(kind)) && typeof value.text === 'string' && value.text) {
        var last = previous.at(-1);
        if (last && last.kind === kind && kind !== 'connection')
            return __spreadArray(__spreadArray([], previous.slice(0, -1), true), [__assign(__assign({}, last), { ordinal: ordinal, text: (last.text || '') + value.text })], false);
        return __spreadArray(__spreadArray([], previous, true), [{ ordinal: ordinal, kind: kind, text: value.text }], false);
    }
    if (kind === 'tool' && value.tool && typeof value.tool === 'object') {
        var tool = value.tool;
        if (typeof tool.id === 'string' && typeof tool.title === 'string' && ['pending', 'running', 'completed', 'failed'].includes(String(tool.status)))
            return __spreadArray(__spreadArray([], previous, true), [{ ordinal: ordinal, kind: 'tool', tool: { id: tool.id.slice(0, 128), title: tool.title.slice(0, 180), status: String(tool.status) } }], false);
    }
    return previous;
}
function readNativeOutput(raw) {
    if (!Array.isArray(raw) || raw.length > 2048)
        return [];
    var result = [];
    for (var _i = 0, raw_1 = raw; _i < raw_1.length; _i++) {
        var event_1 = raw_1[_i];
        if ((event_1 === null || event_1 === void 0 ? void 0 : event_1.text) && typeof event_1.text === 'string' && event_1.text.length > 1000000)
            return [];
        result = appendNativeOutput(result, event_1);
    }
    return result;
}
