"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findHermesFinalReply = findHermesFinalReply;
exports.recoverHermesFinalReply = recoverHermesFinalReply;
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var better_sqlite3_1 = require("better-sqlite3");
/**
 * Hermes 非静默 TUI 偶尔把很长的 JSON 在 stdout 中折叠成 `{...json...}`。
 * state.db 保存的却是模型完整最终消息。用本轮完整 prompt 精确匹配 session，
 * 可以安全取回权威正文；不允许只按“最新 session”猜，避免并行对话串线。
 */
function findHermesFinalReply(db, prompt, startedAtMs) {
    var row = db
        .prepare("select s.id as session_id, a.content as content\n         from sessions s\n         join messages u on u.session_id = s.id\n           and u.role = 'user' and u.active = 1\n         join messages a on a.session_id = s.id\n           and a.role = 'assistant' and a.active = 1\n        where u.timestamp >= ?\n          and a.timestamp >= u.timestamp\n          and not exists (select 1 from messages newer\n            where newer.session_id = s.id and newer.role = 'user'\n              and newer.active = 1 and newer.timestamp > u.timestamp\n              and newer.timestamp <= a.timestamp)\n          and u.content = ?\n          and coalesce(a.content, '') <> ''\n        order by a.timestamp desc\n        limit 1")
        .get(startedAtMs / 1000 - 30, prompt);
    var sessionId = String((row === null || row === void 0 ? void 0 : row.session_id) || "").trim();
    var content = String((row === null || row === void 0 ? void 0 : row.content) || "").trim();
    return sessionId && content ? { sessionId: sessionId, content: content } : null;
}
function recoverHermesFinalReply(prompt, startedAtMs, home) {
    if (home === void 0) { home = process.env.HERMES_HOME || node_path_1.default.join(node_os_1.default.homedir(), ".hermes"); }
    var dbPath = node_path_1.default.join(home, "state.db");
    var db = null;
    try {
        db = new better_sqlite3_1.default(dbPath, { readonly: true, fileMustExist: true });
        return findHermesFinalReply(db, prompt, startedAtMs);
    }
    catch (_a) {
        return null;
    }
    finally {
        try {
            db === null || db === void 0 ? void 0 : db.close();
        }
        catch (_b) {
            /* state.db 恢复只是兜底，关闭失败不影响主流程 */
        }
    }
}
