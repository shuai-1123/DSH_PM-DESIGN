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
exports.initialThreadMessages = initialThreadMessages;
exports.replayChatProgress = replayChatProgress;
var prototypeProgressivePreview_1 = require("../../shared/prototypeProgressivePreview");
var pendingSkillSelection_1 = require("../../shared/pendingSkillSelection");
var nativeOutput_1 = require("../../shared/nativeOutput");
var chatToolProgress_1 = require("./chatToolProgress");
var agentActivityPhase_1 = require("./agentActivityPhase");
var agentLogic_1 = require("./agentLogic");
/** Keep the optimistic first message during initial thread discovery and effect
 * replay. Actual thread changes still clear the previous thread's content. */
function initialThreadMessages(previousKey, nextKey, messages) {
    return previousKey === null || previousKey === nextKey ? messages : [];
}
/** Persisted events must restore the same progress fields as live SSE. */
function replayChatProgress(previous, event) {
    var _a, _b, _c;
    var patch = {};
    if (event.type === 'prototype_canvas' && event.runId === (previous === null || previous === void 0 ? void 0 : previous.runId) && (previous === null || previous === void 0 ? void 0 : previous.busy) && event.canvas) {
        patch.prototypeCanvas = event.canvas;
        patch.generatingDoc = 'prototype';
        patch.deferPreviewDocs = __spreadArray([], new Set(__spreadArray(__spreadArray([], (previous.deferPreviewDocs || []), true), ['prototype'], false)), true);
    }
    if (event.type === 'prototype_preview' && (previous === null || previous === void 0 ? void 0 : previous.busy) && !previous.prototypePreviewCommitted && typeof event.html === 'string' && event.html.length <= prototypeProgressivePreview_1.MAX_PROGRESSIVE_PREVIEW_BYTES && event.runId === previous.runId && Number(event.sequence || 0) > Number(((_a = previous.prototypePreview) === null || _a === void 0 ? void 0 : _a.sequence) || 0)) {
        patch.prototypePreview = { html: event.html, runId: String(event.runId), baseRevision: Number(event.baseRevision || 0), scopeId: String(event.scopeId || ''), scopeTitle: String(event.scopeTitle || ''), surfaceId: String(event.surfaceId || ''), sequence: Number(event.sequence) };
        patch.generatingDoc = 'prototype';
        patch.deferPreviewDocs = __spreadArray([], new Set(__spreadArray(__spreadArray([], (previous.deferPreviewDocs || []), true), ['prototype'], false)), true);
    }
    if (event.type === 'document_saved' && event.docType === 'prototype')
        patch.prototypePreviewCommitted = true;
    if (event.type === 'stream_reset' || ['end', 'error', 'cancelled', 'delivery_failed'].includes(String(event.type)) || (event.type === 'document_saved' && event.docType === 'prototype'))
        patch.prototypePreview = null;
    // Older servers omit the form anchor. Bind only the current run's reply;
    // later discussion must never move a previous task's form.
    if (event.type === 'assistant_message' && event.id && ((_b = previous === null || previous === void 0 ? void 0 : previous.pendingSkillSelection) === null || _b === void 0 ? void 0 : _b.id) && previous.pendingSkillSelection.id === previous.runId)
        patch.pendingSkillSelection = __assign(__assign({}, previous.pendingSkillSelection), { anchorMessageId: String(event.id) });
    if (event.type === 'skill_selection_required')
        patch.pendingSkillSelection = (0, pendingSkillSelection_1.pendingSkillSelection)(__assign(__assign({}, event), { runId: event.runId || (previous === null || previous === void 0 ? void 0 : previous.runId), anchorMessageId: event.anchorMessageId || ((_c = previous === null || previous === void 0 ? void 0 : previous.localUserMsg) === null || _c === void 0 ? void 0 : _c.id), agent: event.agent || (previous === null || previous === void 0 ? void 0 : previous.agentId) || '' }));
    if (event.type === 'document_task') {
        patch.nativeOutput = false;
        patch.nativeEvents = [];
        patch.agentPhase = 'thinking';
        patch.pendingAction = String(event.message || '文档正在生成中…');
        patch.statusText = patch.pendingAction;
        if (['requirements', 'prd', 'prototype'].includes(String(event.docType))) {
            patch.generatingDoc = event.docType;
            patch.deferPreviewDocs = __spreadArray([], new Set(__spreadArray(__spreadArray([], ((previous === null || previous === void 0 ? void 0 : previous.deferPreviewDocs) || []), true), [patch.generatingDoc], false)), true);
        }
    }
    if (event.type === 'document_saved' && event.docType === (previous === null || previous === void 0 ? void 0 : previous.generatingDoc))
        patch.generatingDoc = null;
    if (['end', 'error', 'cancelled'].includes(String(event.type)))
        patch.generatingDoc = null;
    if (event.type === 'native_stream_started') {
        patch.nativeOutput = true;
        patch.nativeEvents = [];
    }
    if (event.type === 'native_event') {
        patch.nativeOutput = true;
        patch.nativeEvents = (0, nativeOutput_1.appendNativeOutput)((previous === null || previous === void 0 ? void 0 : previous.nativeEvents) || [], event.event);
    }
    var phase = (0, agentActivityPhase_1.nextAgentActivityPhase)(previous === null || previous === void 0 ? void 0 : previous.agentPhase, event);
    if (phase)
        patch.agentPhase = phase;
    if (event.type === 'context_usage' && event.usage && typeof event.usage === 'object')
        patch.contextUsage = event.usage;
    var timestamp = Date.parse(String(event.createdAt || ''));
    if (event.type === 'run_started' && Number.isFinite(timestamp))
        patch.thinkStartedAt = timestamp;
    if (event.type === 'agent' && typeof event.agent === 'string')
        patch.agentId = event.agent;
    if (event.type === 'tool') {
        patch.toolCalls = (0, chatToolProgress_1.mergeChatToolCall)((previous === null || previous === void 0 ? void 0 : previous.toolCalls) || [], event.tool, Number.isFinite(timestamp) ? timestamp : Date.now());
        patch.statusText = '';
    }
    if (event.type === 'status' && event.phase !== 'cancelled')
        patch.statusText = String(event.message || '处理中…');
    if (event.type === 'thinking')
        patch.thinking = (((previous === null || previous === void 0 ? void 0 : previous.thinking) || '') + String(event.text || '')).slice(-24000);
    if (event.type === 'agent_message')
        patch.agentMessages = (((previous === null || previous === void 0 ? void 0 : previous.agentMessages) || '') + String(event.text || '')).slice(-24000);
    if (event.type === 'logic') {
        var parsed = (0, agentLogic_1.parseLogicEvent)(event);
        if (parsed) {
            patch.logicTitle = parsed.title;
            patch.logicSteps = parsed.steps;
        }
    }
    return patch;
}
