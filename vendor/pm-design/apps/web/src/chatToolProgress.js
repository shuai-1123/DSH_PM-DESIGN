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
exports.mergeChatToolCall = mergeChatToolCall;
exports.toolFailureProgress = toolFailureProgress;
exports.toolFailureLabel = toolFailureLabel;
function mergeChatToolCall(previous, raw, time) {
    var _a;
    if (time === void 0) { time = Date.now(); }
    if (!raw || typeof raw !== 'object')
        return previous;
    var value = raw;
    if (typeof value.id !== 'string' || !value.id || !['pending', 'running', 'completed', 'failed'].includes(String(value.status)))
        return previous;
    var id = value.id.slice(0, 128), old = previous.find(function (t) { return t.id === id; });
    if (old && ['completed', 'failed'].includes(old.status) && ['pending', 'running'].includes(String(value.status)))
        return previous;
    var title = typeof value.title === 'string' && value.title !== 'Tool' ? value.title.slice(0, 180) : (old === null || old === void 0 ? void 0 : old.title) || 'Tool';
    var duration = Number(value.durationMs);
    var item = __assign(__assign(__assign(__assign({ id: id, title: title, status: value.status, startedAt: (_a = old === null || old === void 0 ? void 0 : old.startedAt) !== null && _a !== void 0 ? _a : time, updatedAt: time }, ((old === null || old === void 0 ? void 0 : old.durationMs) !== undefined ? { durationMs: old.durationMs } : {})), (Number.isFinite(duration) && duration >= 0 ? { durationMs: duration } : {})), ((old === null || old === void 0 ? void 0 : old.exitCode) !== undefined ? { exitCode: old.exitCode } : {})), (typeof value.exitCode === 'number' && Number.isSafeInteger(value.exitCode) ? { exitCode: value.exitCode } : {}));
    return __spreadArray(__spreadArray([], previous.filter(function (t) { return t.id !== id; }), true), [item], false).sort(function (a, b) { return a.startedAt - b.startedAt; }).slice(-60);
}
/** Describe observable continuation, without inferring semantic recovery. */
function toolFailureProgress(tools, id, busy) {
    var index = tools.findIndex(function (t) { return t.id === id; });
    if (index < 0 || tools[index].status !== 'failed')
        return '';
    var later = tools.slice(index + 1);
    if (later.some(function (t) { return t.status === 'completed'; }))
        return '后续已有操作完成，处理结果见回复';
    if (busy)
        return '任务仍在继续，正在处理后续步骤';
    return '处理结果见回复';
}
function toolFailureLabel(tool) {
    return tool.exitCode !== undefined && Number.isSafeInteger(tool.exitCode) ? '未成功 · 退出码 ' + tool.exitCode : '未成功';
}
