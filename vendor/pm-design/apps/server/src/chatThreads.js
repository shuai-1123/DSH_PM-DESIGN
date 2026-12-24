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
exports.LEGACY_CHAT_THREAD_ID = void 0;
exports.ensureChatThreadSchema = ensureChatThreadSchema;
exports.listChatThreads = listChatThreads;
exports.listVisibleChatThreads = listVisibleChatThreads;
exports.getChatThread = getChatThread;
exports.createChatThread = createChatThread;
exports.ensureProjectChatThread = ensureProjectChatThread;
exports.touchChatThread = touchChatThread;
exports.syncChatThreadScopeTitle = syncChatThreadScopeTitle;
exports.setThreadHermesSession = setThreadHermesSession;
exports.hasLegacyChatMessages = hasLegacyChatMessages;
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var chatThreadTitle_js_1 = require("../../web/src/chatThreadTitle.js");
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
exports.LEGACY_CHAT_THREAD_ID = "legacy";
function ensureChatThreadSchema(database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    database.exec("\n    CREATE TABLE IF NOT EXISTS chat_threads (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      scope_id TEXT NOT NULL DEFAULT '',\n      scope_title TEXT NOT NULL DEFAULT '',\n      title TEXT NOT NULL DEFAULT '',\n      agent TEXT NOT NULL DEFAULT '',\n      hermes_session_id TEXT,\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n    CREATE INDEX IF NOT EXISTS idx_chat_threads_project_scope_updated\n      ON chat_threads(project_id, scope_id, updated_at);\n  ");
}
function listChatThreads(projectId, scopeId, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    ensureChatThreadSchema(database);
    return database
        .prepare("SELECT id, project_id as projectId, scope_id as scopeId,\n              scope_title as scopeTitle, title, agent,\n              hermes_session_id as hermesSessionId,\n              created_by as createdBy, created_at as createdAt,\n              updated_at as updatedAt\n       FROM chat_threads\n       WHERE project_id = ? AND scope_id = ?\n       ORDER BY created_at ASC")
        .all(projectId, scopeId);
}
/**
 * 工作台可见的对话：当前影响范围对话 + 首页创建的项目级对话。
 * 项目级对话承载首次需求分析/PRD/原型生成历史，进入任一影响范围后
 * 仍必须可见，不能因 scope_id 为空而被过滤掉。
 */
function listVisibleChatThreads(projectId, scopeId, database, scopeAliases) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    if (scopeAliases === void 0) { scopeAliases = []; }
    var ids = __spreadArray([], new Set(__spreadArray([scopeId], scopeAliases, true).map(function (id) { return String(id || "").trim(); }).filter(Boolean)), true);
    var scoped = ids.flatMap(function (id) { return listChatThreads(projectId, id, database); });
    if (!scopeId && !ids.length)
        return scoped;
    var projectLevel = listChatThreads(projectId, "", database);
    var byId = new Map();
    for (var _i = 0, _a = __spreadArray(__spreadArray([], projectLevel, true), scoped, true); _i < _a.length; _i++) {
        var thread = _a[_i];
        byId.set(thread.id, thread);
    }
    return __spreadArray([], byId.values(), true).sort(function (a, b) {
        return a.createdAt.localeCompare(b.createdAt);
    });
}
function getChatThread(projectId, threadId, database) {
    var _a;
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    if (!threadId || threadId === exports.LEGACY_CHAT_THREAD_ID)
        return null;
    var bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
    if (bridge)
        return ((_a = bridge.chatThreads) === null || _a === void 0 ? void 0 : _a.find(function (thread) { return thread.projectId === projectId && thread.id === threadId; })) || null;
    ensureChatThreadSchema(database);
    return (database
        .prepare("SELECT id, project_id as projectId, scope_id as scopeId,\n                scope_title as scopeTitle, title, agent,\n                hermes_session_id as hermesSessionId,\n                created_by as createdBy, created_at as createdAt,\n                updated_at as updatedAt\n         FROM chat_threads WHERE project_id = ? AND id = ?")
        .get(projectId, threadId) || null);
}
function createChatThread(input, database) {
    var _a;
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    ensureChatThreadSchema(database);
    var existing = database.prepare('SELECT title FROM chat_threads WHERE project_id = ?').all(input.projectId);
    var source = input.sourceThreadId ? getChatThread(input.projectId, input.sourceThreadId, database) : null;
    var id = (0, nanoid_1.nanoid)();
    var at = (0, db_js_1.nowIso)();
    var title = ((_a = input.title) === null || _a === void 0 ? void 0 : _a.trim()) || (0, chatThreadTitle_js_1.nextChatThreadTitle)((source === null || source === void 0 ? void 0 : source.title) || '', input.scopeTitle, existing.map(function (thread) { return thread.title; }));
    database
        .prepare("INSERT INTO chat_threads\n        (id, project_id, scope_id, scope_title, title, agent,\n         created_by, created_at, updated_at)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, input.projectId, input.scopeId, input.scopeTitle, title, input.agent || "", input.createdBy, at, at);
    return getChatThread(input.projectId, id, database);
}
/**
 * 项目尚未生成影响范围时使用的默认对话。
 * 多次调用返回同一条，避免首页创建与聊天页兜底并发产生重复对话。
 */
function ensureProjectChatThread(input, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    ensureChatThreadSchema(database);
    var existing = listChatThreads(input.projectId, "", database)[0];
    if (existing)
        return existing;
    return createChatThread({
        projectId: input.projectId,
        scopeId: "",
        scopeTitle: "",
        createdBy: input.createdBy,
        title: input.title,
        agent: input.agent,
    }, database);
}
function touchChatThread(projectId, threadId, agent, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    if (!threadId || threadId === exports.LEGACY_CHAT_THREAD_ID)
        return;
    ensureChatThreadSchema(database);
    database
        .prepare("UPDATE chat_threads SET updated_at = ?,\n        agent = CASE WHEN ? <> '' THEN ? ELSE agent END\n       WHERE project_id = ? AND id = ?")
        .run((0, db_js_1.nowIso)(), agent || "", agent || "", projectId, threadId);
}
/** scope_id 是线程归属，scope_title 只是展示缓存；范围改名后只刷新缓存标题。 */
function syncChatThreadScopeTitle(projectId, threadId, scopeTitle, database) {
    var _a;
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
    if (bridge) {
        var thread = (_a = bridge.chatThreads) === null || _a === void 0 ? void 0 : _a.find(function (t) { return t.projectId === projectId && t.id === threadId; });
        if (thread) {
            thread.scopeTitle = scopeTitle;
            return true;
        }
        return false;
    }
    if (!threadId || threadId === exports.LEGACY_CHAT_THREAD_ID)
        return false;
    var title = String(scopeTitle || "").trim();
    if (!title)
        return false;
    ensureChatThreadSchema(database);
    var result = database
        .prepare("UPDATE chat_threads SET scope_title = ?\n       WHERE project_id = ? AND id = ? AND scope_title <> ?")
        .run(title, projectId, threadId, title);
    return result.changes > 0;
}
function setThreadHermesSession(projectId, threadId, sessionId, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    if (!threadId || threadId === exports.LEGACY_CHAT_THREAD_ID)
        return false;
    var result = database
        .prepare("UPDATE chat_threads SET hermes_session_id = ?, updated_at = ?\n       WHERE project_id = ? AND id = ?")
        .run(sessionId, (0, db_js_1.nowIso)(), projectId, threadId);
    return result.changes > 0;
}
function hasLegacyChatMessages(projectId, database) {
    if (database === void 0) { database = (0, db_js_1.getDb)(); }
    var row = database
        .prepare("SELECT 1 FROM chat_messages\n       WHERE project_id = ? AND COALESCE(thread_id, '') = '' LIMIT 1")
        .get(projectId);
    return Boolean(row);
}
