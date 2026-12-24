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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHAT_RUN_RETAIN_MS = exports.CHAT_RUN_EVENT_RETAIN_MS = exports.CHAT_RUN_STALE_TIMEOUT_MS = void 0;
exports.ensureChatRunSchema = ensureChatRunSchema;
exports.createChatRun = createChatRun;
exports.updateChatRun = updateChatRun;
exports.pruneChatRunHistory = pruneChatRunHistory;
exports.appendChatRunEvent = appendChatRunEvent;
exports.getChatRun = getChatRun;
exports.isChatRunPersistable = isChatRunPersistable;
exports.getLatestActiveChatRun = getLatestActiveChatRun;
exports.hasActiveRunForScope = hasActiveRunForScope;
exports.failStaleChatRuns = failStaleChatRuns;
exports.listChatRunEvents = listChatRunEvents;
var db_js_1 = require("./db.js");
/** 活跃任务正常每 2 秒写一次心跳；超过 90 秒无事件可确定执行进程已失联。 */
exports.CHAT_RUN_STALE_TIMEOUT_MS = 90000;
/** 终态任务的事件只用于短期断线恢复；正式消息和文档已存入各自主表。 */
exports.CHAT_RUN_EVENT_RETAIN_MS = 24 * 60 * 60 * 1000;
/** 任务元数据保留更久用于排障，但不无限增长。 */
exports.CHAT_RUN_RETAIN_MS = 30 * 24 * 60 * 60 * 1000;
function ensureChatRunSchema(database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    database.exec("\n    CREATE TABLE IF NOT EXISTS chat_runs (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      thread_id TEXT NOT NULL DEFAULT '',\n      scope_id TEXT NOT NULL DEFAULT '',\n      user_id TEXT NOT NULL,\n      agent TEXT NOT NULL DEFAULT '',\n      status TEXT NOT NULL DEFAULT 'queued',\n      delivery_status TEXT NOT NULL DEFAULT 'pending',\n      base_revisions_json TEXT NOT NULL DEFAULT '{}',\n      failure_code TEXT NOT NULL DEFAULT '',\n      failure_message TEXT NOT NULL DEFAULT '',\n      resumable INTEGER NOT NULL DEFAULT 1,\n      last_sequence INTEGER NOT NULL DEFAULT 0,\n      started_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      ended_at TEXT\n    );\n    CREATE TABLE IF NOT EXISTS chat_run_events (\n      run_id TEXT NOT NULL,\n      sequence INTEGER NOT NULL,\n      event_type TEXT NOT NULL,\n      payload_json TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      PRIMARY KEY (run_id, sequence),\n      FOREIGN KEY (run_id) REFERENCES chat_runs(id) ON DELETE CASCADE\n    );\n    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_updated\n      ON chat_runs(project_id, updated_at);\n    CREATE INDEX IF NOT EXISTS idx_chat_run_events_run_sequence\n      ON chat_run_events(run_id, sequence);\n  ");
    var columns = database.prepare("PRAGMA table_info(chat_runs)").all();
    if (!columns.some(function (column) { return column.name === "thread_id"; })) {
        database.exec("ALTER TABLE chat_runs ADD COLUMN thread_id TEXT NOT NULL DEFAULT ''");
    }
    if (!columns.some(function (column) { return column.name === "scope_id"; })) {
        database.exec("ALTER TABLE chat_runs ADD COLUMN scope_id TEXT NOT NULL DEFAULT ''");
    }
    database.exec("\n    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_thread_updated\n      ON chat_runs(project_id, thread_id, updated_at);\n  ");
}
function createChatRun(input, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    ensureChatRunSchema(database);
    var at = (0, db_js_1.nowIso)();
    database.prepare("INSERT INTO chat_runs\n      (id, project_id, thread_id, scope_id, user_id, agent, status,\n       delivery_status, started_at, updated_at)\n     VALUES (?, ?, ?, ?, ?, ?, 'queued', 'pending', ?, ?)\n     ON CONFLICT(id) DO NOTHING").run(input.id, input.projectId, input.threadId || "", input.scopeId || "", input.userId, input.agent || "", at, at);
}
function updateChatRun(runId, patch, database) {
    var _a, _b, _c, _d, _e;
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var at = (0, db_js_1.nowIso)();
    var terminal = patch.status === "succeeded" ||
        patch.status === "failed" ||
        patch.status === "cancelled";
    database.prepare("UPDATE chat_runs SET\n      status = COALESCE(@status, status),\n      delivery_status = COALESCE(@deliveryStatus, delivery_status),\n      agent = COALESCE(@agent, agent),\n      base_revisions_json = COALESCE(@baseRevisions, base_revisions_json),\n      failure_code = COALESCE(@failureCode, failure_code),\n      failure_message = COALESCE(@failureMessage, failure_message),\n      resumable = COALESCE(@resumable, resumable),\n      updated_at = @at,\n      ended_at = CASE WHEN @terminal = 1 THEN @at ELSE ended_at END\n     WHERE id = @runId").run({
        runId: runId,
        status: (_a = patch.status) !== null && _a !== void 0 ? _a : null,
        deliveryStatus: (_b = patch.deliveryStatus) !== null && _b !== void 0 ? _b : null,
        agent: (_c = patch.agent) !== null && _c !== void 0 ? _c : null,
        baseRevisions: patch.baseRevisions
            ? JSON.stringify(patch.baseRevisions)
            : null,
        failureCode: (_d = patch.failureCode) !== null && _d !== void 0 ? _d : null,
        failureMessage: (_e = patch.failureMessage) !== null && _e !== void 0 ? _e : null,
        resumable: patch.resumable === undefined ? null : patch.resumable ? 1 : 0,
        at: at,
        terminal: terminal ? 1 : 0,
    });
}
function pruneChatRunHistory(database, nowMs) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    if (nowMs === void 0) { nowMs = Date.now(); }
    var eventCutoff = new Date(nowMs - exports.CHAT_RUN_EVENT_RETAIN_MS).toISOString();
    var runCutoff = new Date(nowMs - exports.CHAT_RUN_RETAIN_MS).toISOString();
    var prune = database.transaction(function () {
        var events = database.prepare("DELETE FROM chat_run_events\n       WHERE run_id IN (\n         SELECT id FROM chat_runs\n         WHERE status IN ('succeeded', 'failed', 'cancelled')\n           AND COALESCE(ended_at, updated_at) < ?\n       )").run(eventCutoff).changes;
        var runs = database.prepare("DELETE FROM chat_runs\n       WHERE status IN ('succeeded', 'failed', 'cancelled')\n         AND COALESCE(ended_at, updated_at) < ?").run(runCutoff).changes;
        return { events: events, runs: runs };
    });
    return prune();
}
function appendChatRunEvent(runId, payload, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var append = database.transaction(function () {
        var row = database
            .prepare("SELECT last_sequence as lastSequence FROM chat_runs WHERE id = ?")
            .get(runId);
        if (!row)
            return payload;
        var sequence = row.lastSequence + 1;
        var createdAt = (0, db_js_1.nowIso)();
        var event = __assign(__assign({}, payload), { runId: runId, sequence: sequence, createdAt: createdAt });
        database.prepare("INSERT INTO chat_run_events\n        (run_id, sequence, event_type, payload_json, created_at)\n       VALUES (?, ?, ?, ?, ?)").run(runId, sequence, String(payload.type || "unknown"), JSON.stringify(event), createdAt);
        database.prepare("UPDATE chat_runs SET last_sequence = ?, updated_at = ? WHERE id = ?").run(sequence, createdAt, runId);
        return event;
    });
    return append();
}
function getChatRun(runId, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var row = database.prepare("SELECT id, project_id as projectId, thread_id as threadId,\n      scope_id as scopeId, user_id as userId, agent, status,\n      delivery_status as deliveryStatus, base_revisions_json as baseRevisionsJson,\n      failure_code as failureCode, failure_message as failureMessage,\n      resumable, last_sequence as lastSequence, started_at as startedAt,\n      updated_at as updatedAt, ended_at as endedAt\n     FROM chat_runs WHERE id = ?").get(runId);
    if (!row)
        return null;
    var baseRevisions = {};
    try {
        baseRevisions = JSON.parse(row.baseRevisionsJson || "{}");
    }
    catch (_a) {
        /* keep empty */
    }
    var _ignored = row.baseRevisionsJson, rest = __rest(row, ["baseRevisionsJson"]);
    return __assign(__assign({}, rest), { baseRevisions: baseRevisions, resumable: Boolean(row.resumable) });
}
/** 仅 queued/running 的任务仍有资格提交文档；终态任务的迟到结果必须丢弃。 */
function isChatRunPersistable(runId, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var row = database
        .prepare("SELECT status FROM chat_runs WHERE id = ?")
        .get(runId);
    return (row === null || row === void 0 ? void 0 : row.status) === "queued" || (row === null || row === void 0 ? void 0 : row.status) === "running";
}
function getLatestActiveChatRun(projectId, userId, threadId, database) {
    if (threadId === void 0) { threadId = ""; }
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    failStaleChatRuns(projectId, userId, database);
    var row = database.prepare("SELECT id FROM chat_runs\n     WHERE project_id = ? AND user_id = ? AND thread_id = ?\n       AND status IN ('queued', 'running')\n     ORDER BY updated_at DESC LIMIT 1").get(projectId, userId, threadId);
    return row ? getChatRun(row.id, database) : null;
}
function hasActiveRunForScope(projectId, scopeId, exceptThreadId, database) {
    if (exceptThreadId === void 0) { exceptThreadId = ""; }
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var row = database
        .prepare("SELECT 1 FROM chat_runs\n       WHERE project_id = ? AND (? = '' OR scope_id = ? OR scope_id = '') AND thread_id <> ?\n         AND status IN ('queued', 'running')\n       LIMIT 1")
        .get(projectId, scopeId, scopeId, exceptThreadId);
    return Boolean(row);
}
function failStaleChatRuns(projectId, userId, database, nowMs, staleMs) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    if (nowMs === void 0) { nowMs = Date.now(); }
    if (staleMs === void 0) { staleMs = exports.CHAT_RUN_STALE_TIMEOUT_MS; }
    var at = new Date(nowMs).toISOString();
    var cutoff = new Date(nowMs - staleMs).toISOString();
    var result = database.prepare("UPDATE chat_runs SET\n       status = 'failed',\n       delivery_status = 'no_result',\n       failure_code = 'AGENT_PROCESS_LOST',\n       failure_message = 'AI \u6267\u884C\u8FDB\u7A0B\u5DF2\u5931\u8054\uFF0C\u534A\u6210\u54C1\u672A\u4FDD\u5B58\uFF0C\u6B63\u5F0F\u6587\u6863\u4FDD\u6301\u4E0D\u53D8',\n       resumable = 1,\n       updated_at = ?,\n       ended_at = ?\n     WHERE project_id = ? AND user_id = ?\n       AND status IN ('queued', 'running') AND updated_at < ?").run(at, at, projectId, userId, cutoff);
    return result.changes;
}
function listChatRunEvents(runId, afterSequence, database) {
    if (afterSequence === void 0) { afterSequence = 0; }
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    return database.prepare("SELECT payload_json as payloadJson FROM chat_run_events\n     WHERE run_id = ? AND sequence > ? ORDER BY sequence ASC LIMIT 2000").all(runId, Math.max(0, afterSequence)).flatMap(function (row) {
        try {
            return [JSON.parse(row.payloadJson)];
        }
        catch (_a) {
            return [];
        }
    });
}
