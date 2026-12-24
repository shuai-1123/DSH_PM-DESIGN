"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureChatContinuationSchema = ensureChatContinuationSchema;
exports.recordChatContinuation = recordChatContinuation;
exports.existingChatContinuation = existingChatContinuation;
exports.readChatContinuationHistory = readChatContinuationHistory;
function ensureChatContinuationSchema(db) {
    db.exec("CREATE TABLE IF NOT EXISTS chat_context_continuations (\n    project_id TEXT NOT NULL, thread_id TEXT PRIMARY KEY, source_thread_id TEXT NOT NULL,\n    source_message_count INTEGER NOT NULL, request_key TEXT NOT NULL,\n    UNIQUE(project_id,source_thread_id,request_key))");
}
function recordChatContinuation(db, projectId, threadId, source, key, pendingText) {
    ensureChatContinuationSchema(db);
    if (source === 'legacy')
        source = '';
    if (source && !db.prepare('SELECT id FROM chat_threads WHERE project_id=? AND id=?').get(projectId, source))
        throw new Error('续接来源不属于当前项目');
    if (!db.prepare('SELECT id FROM chat_threads WHERE project_id=? AND id=?').get(projectId, threadId))
        throw new Error('续接目标不属于当前项目');
    var count = db.prepare("SELECT count(*) AS count FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=?").get(projectId, source).count;
    if (pendingText === null || pendingText === void 0 ? void 0 : pendingText.trim()) {
        var rows = db.prepare("SELECT role,content FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=? ORDER BY created_at,rowid").all(projectId, source);
        for (var i = rows.length - 1; i >= 0; i--)
            if (rows[i].role === 'user') {
                var content = rows[i].content.trim(), pending = pendingText.trim();
                if (content === pending || content.startsWith(pending + '\n\n'))
                    count = i;
                break;
            }
    }
    db.prepare('INSERT INTO chat_context_continuations VALUES(?,?,?,?,?)').run(projectId, threadId, source, count, key);
}
function existingChatContinuation(db, projectId, source, key) {
    var _a;
    ensureChatContinuationSchema(db);
    return (_a = db.prepare('SELECT thread_id FROM chat_context_continuations WHERE project_id=? AND source_thread_id=? AND request_key=?').get(projectId, source === 'legacy' ? '' : source, key)) === null || _a === void 0 ? void 0 : _a.thread_id;
}
/** Ancestors only; callers append the current thread once. A source is snapshotted at continuation time. */
function readChatContinuationHistory(db, projectId, threadId) {
    ensureChatContinuationSchema(db);
    var seen = new Set([threadId]), batches = [];
    for (var depth = 0; depth < 50; depth++) {
        var link = db.prepare('SELECT source_thread_id,source_message_count FROM chat_context_continuations WHERE project_id=? AND thread_id=?').get(projectId, threadId);
        if (!link || seen.has(link.source_thread_id))
            break;
        seen.add(link.source_thread_id);
        batches.unshift(db.prepare("SELECT role,content FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=? ORDER BY created_at,rowid LIMIT ?").all(projectId, link.source_thread_id, link.source_message_count));
        threadId = link.source_thread_id;
    }
    return batches.flat();
}
