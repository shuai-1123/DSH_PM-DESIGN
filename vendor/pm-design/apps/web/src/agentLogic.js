"use strict";
/** 前端：解析 SSE logic 事件，与弹窗进度条共用 */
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
exports.parseLogicEvent = parseLogicEvent;
exports.percentFromLogicSteps = percentFromLogicSteps;
exports.runningLogicLabel = runningLogicLabel;
var STATUSES = [
    "pending",
    "running",
    "done",
    "skipped",
    "error",
];
function parseLogicEvent(ev) {
    if (ev.type !== "logic" || !Array.isArray(ev.steps))
        return null;
    var steps = ev.steps
        .map(function (s) { return ({
        etaMs: typeof (s === null || s === void 0 ? void 0 : s.etaMs) === 'number' && Number.isFinite(s.etaMs) && s.etaMs >= 0 ? s.etaMs : undefined,
        elapsedMs: typeof (s === null || s === void 0 ? void 0 : s.elapsedMs) === "number" && Number.isFinite(s.elapsedMs) && s.elapsedMs >= 0 ? s.elapsedMs : undefined,
        id: String((s === null || s === void 0 ? void 0 : s.id) || ""),
        label: String((s === null || s === void 0 ? void 0 : s.label) || ""),
        detail: (s === null || s === void 0 ? void 0 : s.detail) ? String(s.detail) : undefined,
        status: (STATUSES.includes(s === null || s === void 0 ? void 0 : s.status)
            ? s.status
            : "pending"),
    }); })
        .filter(function (s) { return s.id && s.label; });
    if (!steps.length)
        return null;
    return {
        title: String(ev.title || "处理步骤"),
        steps: steps,
    };
}
/** 根据步骤状态估算进度百分比 */
function percentFromLogicSteps(steps) {
    if (!steps.length)
        return 0;
    var weight = {
        pending: 0,
        running: 0.45,
        done: 1,
        skipped: 1,
        error: 1,
    };
    var sum = steps.reduce(function (acc, s) { return acc + weight[s.status]; }, 0);
    return Math.max(1, Math.min(99, Math.round((sum / steps.length) * 100)));
}
/** 当前进行中步骤的文案（作进度条 label） */
function runningLogicLabel(steps, fallback) {
    if (fallback === void 0) { fallback = "处理中…"; }
    var running = steps.find(function (s) { return s.status === "running"; });
    if (running) {
        return running.detail
            ? "".concat(running.label, " \u00B7 ").concat(running.detail)
            : running.label;
    }
    var lastDone = __spreadArray([], steps, true).reverse().find(function (s) { return s.status === "done"; });
    if (lastDone)
        return lastDone.label;
    return fallback;
}
