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
exports.canvasCompletionText = canvasCompletionText;
exports.canvasCompletionMessage = canvasCompletionMessage;
exports.restoreCanvasCompletionCards = restoreCanvasCompletionCards;
var chatExecutionMeta_js_1 = require("../../web/src/chatExecutionMeta.js");
function canvasCompletionText(run) { return '已生成 ' + run.pages.map(function (page) { return page.title; }).join('、') + '，已保存。'; }
function canvasCompletionMessage(run) {
    var _a, _b;
    return (0, chatExecutionMeta_js_1.writeChatExecutionMeta)(canvasCompletionText(run), __assign(__assign({ agent: ((_a = run.pages[0]) === null || _a === void 0 ? void 0 : _a.agent) || 'canvas' }, (((_b = run.pages[0]) === null || _b === void 0 ? void 0 : _b.model) ? { model: run.pages[0].model } : {})), { savedDocs: ['prototype'], elapsedMs: Math.max(0, run.updatedAt - run.createdAt), tools: [] }));
}
/** Restore only verifiable successful legacy canvas receipts; never infer success from prose. */
function restoreCanvasCompletionCards(database, projectId, threadId, messages) {
    if (!database.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='prototype_canvas_runs'").get())
        return messages;
    var rows = database.prepare("SELECT c.state_json FROM prototype_canvas_runs c JOIN chat_runs r ON r.id=c.id AND r.project_id=c.project_id WHERE c.project_id=? AND COALESCE(r.thread_id,'')=? AND r.status='succeeded' AND r.delivery_status='delivered' ORDER BY c.updated_at DESC").all(projectId, threadId);
    var runs = rows.flatMap(function (row) { try {
        var run = JSON.parse(row.state_json);
        return run.status === 'saved' && run.projectId === projectId && Array.isArray(run.pages) ? [run] : [];
    }
    catch (_a) {
        return [];
    } });
    return messages.map(function (message) {
        var _a, _b;
        if (message.role !== 'assistant' || ((_b = (_a = (0, chatExecutionMeta_js_1.readChatExecutionMeta)(message.content)) === null || _a === void 0 ? void 0 : _a.savedDocs) === null || _b === void 0 ? void 0 : _b.includes('prototype')))
            return message;
        var time = Date.parse(message.createdAt);
        var matches = runs.filter(function (run) { return [canvasCompletionText(run), canvasCompletionText(run).replace('，已保存。', '，全部校验通过并保存。')].includes((0, chatExecutionMeta_js_1.stripChatExecutionMeta)(message.content)) && Number.isFinite(time) && time >= run.updatedAt - 2000 && time <= run.updatedAt + 60000; });
        return matches.length === 1 ? __assign(__assign({}, message), { content: canvasCompletionMessage(matches[0]) }) : message;
    });
}
