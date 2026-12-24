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
exports.getChatLive = getChatLive;
exports.isChatLiveBusy = isChatLiveBusy;
exports.isChatLiveCurrent = isChatLiveCurrent;
exports.isChatLiveUiAttached = isChatLiveUiAttached;
exports.subscribeChatLive = subscribeChatLive;
exports.beginChatLive = beginChatLive;
exports.patchChatLive = patchChatLive;
exports.publishChatAssistant = publishChatAssistant;
exports.clearChatLivePendingAssistant = clearChatLivePendingAssistant;
exports.abortChatLive = abortChatLive;
exports.endChatLive = endChatLive;
exports.getChatLiveAbort = getChatLiveAbort;
exports.isChatLiveCancelled = isChatLiveCancelled;
exports.markChatPrototypeCommitted = markChatPrototypeCommitted;
exports.syncCanvasChatLive = syncCanvasChatLive;
var coalescedUpdate_1 = require("./coalescedUpdate");
var sessions = new Map();
function toSnapshot(s) {
    return {
        prototypeCanvas: s.prototypeCanvas, prototypePreview: s.prototypePreview, prototypePreviewCommitted: s.prototypePreviewCommitted,
        nativeOutput: s.nativeOutput, nativeEvents: s.nativeEvents,
        contextUsage: s.contextUsage,
        agentMessages: s.agentMessages,
        agentPhase: s.agentPhase,
        toolCalls: s.toolCalls,
        elapsedMs: s.elapsedMs,
        busy: s.busy,
        streaming: s.streaming,
        thinking: s.thinking,
        statusText: s.statusText,
        logicSteps: s.logicSteps,
        logicTitle: s.logicTitle,
        pendingAction: s.pendingAction,
        generatingDoc: s.generatingDoc,
        pendingSkillSelection: s.pendingSkillSelection,
        deferPreviewDocs: __spreadArray([], s.deferPreviewDocs, true),
        imageOcrActive: s.imageOcrActive,
        ocrProgress: s.ocrProgress,
        error: s.error,
        thinkStartedAt: s.thinkStartedAt,
        agentId: s.agentId,
        runId: s.runId,
        localUserMsg: s.localUserMsg,
        pendingAssistant: s.pendingAssistant,
        genId: s.genId,
    };
}
function ensure(projectId) {
    var id = String(projectId || "").trim();
    var s = sessions.get(id);
    if (s)
        return s;
    s = {
        toolCalls: [],
        busy: false,
        streaming: "",
        thinking: "",
        statusText: "",
        logicSteps: [],
        logicTitle: "处理步骤",
        pendingAction: null,
        deferPreviewDocs: [],
        imageOcrActive: false,
        ocrProgress: 0,
        error: "",
        thinkStartedAt: null,
        agentId: null,
        runId: null,
        localUserMsg: null,
        pendingAssistant: null,
        genId: 0,
        abort: null,
        cancelled: false,
        listeners: new Set(),
    };
    sessions.set(id, s);
    return s;
}
function notify(s) {
    var _a;
    (_a = s.streamNotify) === null || _a === void 0 ? void 0 : _a.cancel();
    var snap = toSnapshot(s);
    for (var _i = 0, _b = __spreadArray([], s.listeners, true); _i < _b.length; _i++) {
        var cb = _b[_i];
        try {
            cb(snap);
        }
        catch (_c) {
            /* ignore */
        }
    }
}
function getChatLive(projectId) {
    var id = String(projectId || "").trim();
    if (!id)
        return null;
    var s = sessions.get(id);
    return s ? toSnapshot(s) : null;
}
function isChatLiveBusy(projectId) {
    var _a;
    return Boolean((_a = getChatLive(projectId)) === null || _a === void 0 ? void 0 : _a.busy);
}
function isChatLiveCurrent(projectId, genId) {
    var s = sessions.get(String(projectId || "").trim());
    return Boolean(s && s.genId === genId && !s.cancelled);
}
function isChatLiveUiAttached(projectId) {
    var s = sessions.get(String(projectId || "").trim());
    return Boolean(s && s.listeners.size > 0);
}
/** 订阅某一项目的实时态；切走时 unsubscribe 即可，不会停掉生成 */
function subscribeChatLive(projectId, cb) {
    var s = ensure(projectId);
    s.listeners.add(cb);
    cb(toSnapshot(s));
    return function () {
        s.listeners.delete(cb);
    };
}
/** 开始新一轮发送；会使同项目上一轮 gen 失效 */
function beginChatLive(projectId, ac) {
    var s = ensure(projectId);
    s.genId += 1;
    s.abort = ac;
    s.cancelled = false;
    s.nativeOutput = false;
    s.nativeEvents = [];
    s.pendingSkillSelection = null;
    s.runId = null;
    s.toolCalls = [];
    s.elapsedMs = 0;
    s.agentMessages = "";
    s.agentPhase = "preparing";
    s.busy = true;
    s.streaming = "";
    s.thinking = "";
    s.statusText = "";
    s.logicSteps = [];
    s.logicTitle = "处理步骤";
    s.pendingAction = null;
    s.deferPreviewDocs = [];
    s.generatingDoc = null;
    s.prototypeCanvas = null;
    s.prototypePreview = null;
    s.prototypePreviewCommitted = false;
    s.imageOcrActive = false;
    s.ocrProgress = 0;
    s.error = "";
    s.thinkStartedAt = Date.now();
    s.pendingAssistant = null;
    notify(s);
    return s.genId;
}
function patchChatLive(projectId, patch) {
    var id = String(projectId || "").trim();
    var s = sessions.get(id);
    if (!s)
        return;
    var quietCanvas = Boolean(patch.prototypeCanvas && s.prototypeCanvas && Object.keys(patch).every(function (key) { return ['prototypeCanvas', 'generatingDoc', 'deferPreviewDocs'].includes(key); }) && canvasChatProgressSignature(patch.prototypeCanvas) === canvasChatProgressSignature(s.prototypeCanvas) && (!patch.generatingDoc || patch.generatingDoc === s.generatingDoc));
    for (var _i = 0, _a = Object.entries(patch); _i < _a.length; _i++) {
        var _b = _a[_i], key = _b[0], value = _b[1];
        if (value !== undefined) {
            s[key] = value;
        }
    }
    if (quietCanvas)
        return;
    var onlyStream = ("streaming" in patch || "thinking" in patch) &&
        Object.keys(patch).every(function (key) { return ["streaming", "thinking", "statusText", "imageOcrActive", "ocrProgress"].includes(key); }) &&
        !patch.statusText;
    if (onlyStream) {
        s.streamNotify || (s.streamNotify = (0, coalescedUpdate_1.createCoalescedUpdate)(function () { return notify(s); }, 40));
        s.streamNotify.schedule();
    }
    else
        notify(s);
}
/** The sender may have unmounted while another instance subscribed to the same
 * thread. Always deliver through the session, never through the sender's setter. */
function publishChatAssistant(key, genId, message) {
    if (!isChatLiveCurrent(key, genId))
        return false;
    patchChatLive(key, {
        streaming: "", statusText: "", pendingAction: null,
        imageOcrActive: false, ocrProgress: 100, localUserMsg: null,
        pendingAssistant: message,
    });
    return true;
}
function clearChatLivePendingAssistant(projectId) {
    var s = sessions.get(String(projectId || "").trim());
    if (!s || !s.pendingAssistant)
        return;
    s.pendingAssistant = null;
    notify(s);
}
/** 用户点停止：中止 SSE 并标记取消 */
function abortChatLive(projectId) {
    var s = sessions.get(String(projectId || "").trim());
    if (!s)
        return null;
    s.cancelled = true;
    s.pendingSkillSelection = null;
    s.genId += 1;
    var ac = s.abort;
    s.abort = null;
    s.runId = null;
    try {
        ac === null || ac === void 0 ? void 0 : ac.abort();
    }
    catch (_a) {
        /* ignore */
    }
    s.busy = false;
    s.streaming = "";
    s.thinking = "";
    s.statusText = "";
    s.logicSteps = [];
    s.logicTitle = "处理步骤";
    s.pendingAction = null;
    s.deferPreviewDocs = [];
    s.generatingDoc = null;
    s.prototypeCanvas = null;
    s.prototypePreview = null;
    s.prototypePreviewCommitted = false;
    s.imageOcrActive = false;
    s.ocrProgress = 0;
    if (s.thinkStartedAt != null)
        s.elapsedMs = Math.max(0, Date.now() - s.thinkStartedAt);
    s.thinkStartedAt = null;
    s.localUserMsg = null;
    s.pendingAssistant = null;
    notify(s);
    return ac;
}
/** 本轮正常结束（仅当仍是当前 gen） */
function endChatLive(projectId, genId) {
    var s = sessions.get(String(projectId || "").trim());
    if (!s || s.genId !== genId)
        return;
    if (s.abort)
        s.abort = null;
    s.runId = null;
    s.busy = false;
    // 步骤卡是本轮瞬时进度，不是历史消息。正式结果/失败提示已经由消息或
    // error 状态承载；任务进入终态后必须清空，否则漏收最后一个 logic 事件
    // 时会在“原型已生成”下面永久显示某一步仍在进行中。
    s.streaming = "";
    s.logicSteps = [];
    s.logicTitle = "处理步骤";
    s.statusText = "";
    s.pendingAction = null;
    s.deferPreviewDocs = [];
    s.generatingDoc = null;
    s.prototypeCanvas = null;
    s.prototypePreview = null;
    s.prototypePreviewCommitted = false;
    s.imageOcrActive = false;
    s.ocrProgress = 0;
    if (s.thinkStartedAt != null)
        s.elapsedMs = Math.max(0, Date.now() - s.thinkStartedAt);
    s.thinkStartedAt = null;
    s.localUserMsg = null;
    s.thinking = "";
    notify(s);
}
function getChatLiveAbort(projectId) {
    var _a, _b;
    return (_b = (_a = sessions.get(String(projectId || "").trim())) === null || _a === void 0 ? void 0 : _a.abort) !== null && _b !== void 0 ? _b : null;
}
function isChatLiveCancelled(projectId) {
    var _a;
    return Boolean((_a = sessions.get(String(projectId || "").trim())) === null || _a === void 0 ? void 0 : _a.cancelled);
}
/** The committed prototype is ready even while PRD generation or chat bookkeeping continues. */
function markChatPrototypeCommitted(key) {
    var snap = getChatLive(key);
    if (!(snap === null || snap === void 0 ? void 0 : snap.deferPreviewDocs.includes("prototype")))
        return;
    patchChatLive(key, { deferPreviewDocs: snap.deferPreviewDocs.filter(function (type) { return type !== "prototype"; }) });
}
function canvasChatProgressSignature(run) { return JSON.stringify([run.id, run.resumeCount || 0, run.status, run.error, run.pages.map(function (page) { return [page.id, page.title, page.status, page.progressPhase, page.agent, page.error]; })]); }
var canvasAttempts = new Map();
/** Canvas resume uses its own endpoint/SSE, but shares the chat's busy/cancel UI. */
function syncCanvasChatLive(run) {
    var _a;
    if (!run.threadId || run.threadId === '__canvas__')
        return;
    var key = run.projectId + '::' + run.threadId, previous = canvasAttempts.get(key);
    var resume = run.resumeCount || 0;
    if (previous && previous.id !== run.id && run.createdAt < previous.createdAt)
        return;
    if (previous && previous.id === run.id && (resume < previous.resume || resume === previous.resume && run.updatedAt < previous.updatedAt))
        return;
    var signature = canvasChatProgressSignature(run);
    if ((previous === null || previous === void 0 ? void 0 : previous.signature) === signature) {
        previous.updatedAt = run.updatedAt;
        var session = sessions.get(key);
        if ((session === null || session === void 0 ? void 0 : session.busy) && session.runId === run.id && !session.cancelled && session.genId === previous.genId)
            session.prototypeCanvas = run;
        return;
    }
    var attempt = { id: run.id, resume: resume, createdAt: run.createdAt, updatedAt: run.updatedAt, signature: signature, genId: (previous === null || previous === void 0 ? void 0 : previous.id) === run.id && previous.resume === resume ? previous.genId : undefined };
    // Set the guard before notifying: chat rendering republishes the same snapshot.
    canvasAttempts.set(key, attempt);
    var live = getChatLive(key), running = run.status === 'running' || run.status === 'validating';
    if (running) {
        if ((live === null || live === void 0 ? void 0 : live.busy) && live.runId && live.runId !== run.id)
            return;
        if ((previous === null || previous === void 0 ? void 0 : previous.id) === run.id && previous.resume === resume && isChatLiveCancelled(key))
            return;
        var gen = (live === null || live === void 0 ? void 0 : live.busy) && live.runId === run.id ? live.genId : beginChatLive(key, new AbortController());
        attempt.genId = gen;
        var current = run.pages.find(function (page) { return page.status === 'generating' || page.status === 'validating'; });
        var done = run.pages.filter(function (page) { return page.status === 'ready' || page.status === 'saved'; }).length;
        var progress = (run.status === 'validating' ? '正在校验整批页面' : current ? '正在生成：' + current.title : '正在准备继续生成') + ' · 已完成 ' + done + ' / ' + run.pages.length;
        patchChatLive(key, { busy: true, runId: run.id, generatingDoc: 'prototype', prototypeCanvas: run, agentPhase: 'thinking', agentId: (current === null || current === void 0 ? void 0 : current.agent) || ((_a = run.pages[0]) === null || _a === void 0 ? void 0 : _a.agent) || null, pendingAction: progress, statusText: progress, error: '' });
    }
    else if (attempt.genId !== undefined && (live === null || live === void 0 ? void 0 : live.genId) === attempt.genId && live.runId === run.id) {
        endChatLive(key, attempt.genId);
        if (run.status === 'failed')
            patchChatLive(key, { error: run.error || '生成未完成，草稿已保留' });
    }
}
