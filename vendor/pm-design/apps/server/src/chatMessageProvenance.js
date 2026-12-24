"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatMessageProvenance = chatMessageProvenance;
/** Exact persisted reply IDs, never timestamp guesses or the current thread preference. */
function chatMessageProvenance(db, projectId, userId, threadId) {
    var rows = db.prepare("SELECT json_extract(CASE WHEN json_valid(e.payload_json) THEN e.payload_json ELSE '{}' END,'$.id') AS id,r.agent\n FROM chat_run_events e JOIN chat_runs r ON r.id=e.run_id\n WHERE r.project_id=? AND r.user_id=? AND COALESCE(r.thread_id,'')=?\n AND e.event_type='assistant_message' AND json_valid(e.payload_json)\n AND json_extract(CASE WHEN json_valid(e.payload_json) THEN e.payload_json ELSE '{}' END,'$.id') IS NOT NULL\n ORDER BY r.started_at ASC").all(projectId, userId, threadId);
    return Object.fromEntries(rows.filter(function (row) { return typeof row.id === 'string' && row.agent; }).map(function (row) { return [row.id, { agent: row.agent }]; }));
}
