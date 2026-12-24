"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatCancellationRegistry = exports.ChatCancellationRegistry = void 0;
/**
 * 对话取消注册表。
 *
 * cancelledRuns 是短期“取消墓碑”：停止请求可能比创建对话的 POST 更早到达，
 * 因此不能只中止当前 controller，还要阻止同一 runId 随后启动。
 */
var ChatCancellationRegistry = /** @class */ (function () {
    function ChatCancellationRegistry(tombstoneTtlMs, now) {
        if (tombstoneTtlMs === void 0) { tombstoneTtlMs = 5 * 60000; }
        if (now === void 0) { now = Date.now; }
        this.tombstoneTtlMs = tombstoneTtlMs;
        this.now = now;
        this.active = new Map();
        this.cancelledRuns = new Map();
    }
    ChatCancellationRegistry.prototype.projectKey = function (userId, projectId, threadId) {
        if (threadId === void 0) { threadId = ""; }
        return "".concat(userId, "::").concat(projectId, "::").concat(threadId || "legacy");
    };
    ChatCancellationRegistry.prototype.runKey = function (userId, projectId, runId, threadId) {
        if (threadId === void 0) { threadId = ""; }
        return "".concat(this.projectKey(userId, projectId, threadId), "::").concat(runId);
    };
    ChatCancellationRegistry.prototype.pruneCancelled = function () {
        var now = this.now();
        for (var _i = 0, _a = this.cancelledRuns; _i < _a.length; _i++) {
            var _b = _a[_i], key = _b[0], expiresAt = _b[1];
            if (expiresAt <= now)
                this.cancelledRuns.delete(key);
        }
    };
    ChatCancellationRegistry.prototype.register = function (userId, projectId, controller, runId, threadId) {
        if (threadId === void 0) { threadId = ""; }
        var key = this.projectKey(userId, projectId, threadId);
        var previous = this.active.get(key);
        if (previous && previous.controller !== controller) {
            try {
                previous.controller.abort();
            }
            catch (_a) {
                /* ignore */
            }
        }
        this.active.set(key, { controller: controller, runId: runId });
    };
    /** 精确取消 runId；未传 runId 时仅兼容旧客户端，取消当前活动回合。 */
    ChatCancellationRegistry.prototype.cancel = function (userId, projectId, runId, threadId) {
        if (threadId === void 0) { threadId = ""; }
        this.pruneCancelled();
        var normalizedRunId = String(runId || "").trim();
        if (normalizedRunId) {
            this.cancelledRuns.set(this.runKey(userId, projectId, normalizedRunId, threadId), this.now() + this.tombstoneTtlMs);
        }
        var active = this.active.get(this.projectKey(userId, projectId, threadId));
        if (!active || (normalizedRunId && active.runId !== normalizedRunId)) {
            return false;
        }
        try {
            active.controller.abort();
        }
        catch (_a) {
            /* ignore */
        }
        return true;
    };
    ChatCancellationRegistry.prototype.isCancelledBeforeStart = function (userId, projectId, runId, threadId) {
        if (threadId === void 0) { threadId = ""; }
        this.pruneCancelled();
        return this.cancelledRuns.has(this.runKey(userId, projectId, runId, threadId));
    };
    ChatCancellationRegistry.prototype.isActive = function (userId, projectId, runId, threadId) {
        var _a;
        if (threadId === void 0) { threadId = ""; }
        return ((_a = this.active.get(this.projectKey(userId, projectId, threadId))) === null || _a === void 0 ? void 0 : _a.runId) === runId;
    };
    ChatCancellationRegistry.prototype.clear = function (userId, projectId, controller, runId, threadId) {
        if (threadId === void 0) { threadId = ""; }
        var key = this.projectKey(userId, projectId, threadId);
        var active = this.active.get(key);
        if ((active === null || active === void 0 ? void 0 : active.controller) === controller && active.runId === runId) {
            this.active.delete(key);
        }
    };
    return ChatCancellationRegistry;
}());
exports.ChatCancellationRegistry = ChatCancellationRegistry;
exports.chatCancellationRegistry = new ChatCancellationRegistry();
