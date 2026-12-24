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
exports.ensureConversationHistory = ensureConversationHistory;
exports.archiveConversationMessages = archiveConversationMessages;
exports.storedConversationContext = storedConversationContext;
var ready = new WeakSet();
function ensureConversationHistory(db) { if (ready.has(db))
    return; db.exec("CREATE TABLE IF NOT EXISTS requirement_collection_messages(user_id TEXT NOT NULL,profile TEXT NOT NULL,conversation_id TEXT NOT NULL,message_id TEXT NOT NULL,sent_at TEXT NOT NULL,message TEXT NOT NULL,PRIMARY KEY(user_id,profile,conversation_id,message_id));CREATE INDEX IF NOT EXISTS collection_conversation_time ON requirement_collection_messages(user_id,profile,conversation_id,sent_at);"); var rows = db.prepare('SELECT user_id,profile,message,context FROM requirement_collection_items').all(); db.transaction(function () { for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
    var r = rows_1[_i];
    archiveConversationMessages(db, r.user_id, r.profile, __spreadArray(__spreadArray([], JSON.parse(r.context || '[]'), true), [JSON.parse(r.message)], false));
} })(); ready.add(db); }
function archiveConversationMessages(db, user, profile, messages) { var put = db.prepare('INSERT INTO requirement_collection_messages(user_id,profile,conversation_id,message_id,sent_at,message) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,profile,conversation_id,message_id) DO UPDATE SET sent_at=excluded.sent_at,message=excluded.message'); for (var _i = 0, messages_1 = messages; _i < messages_1.length; _i++) {
    var m = messages_1[_i];
    put.run(user, profile, m.conversationId, m.messageId, m.sentAt, JSON.stringify(m));
} }
function storedConversationContext(db, user, row) { ensureConversationHistory(db); var target = JSON.parse(row.message); var before = db.prepare('SELECT message FROM requirement_collection_messages WHERE user_id=? AND profile=? AND conversation_id=? AND sent_at<=? ORDER BY sent_at DESC LIMIT 250').all(user, row.profile, target.conversationId, target.sentAt); var after = db.prepare('SELECT message FROM requirement_collection_messages WHERE user_id=? AND profile=? AND conversation_id=? AND sent_at>? ORDER BY sent_at ASC LIMIT 250').all(user, row.profile, target.conversationId, target.sentAt); var all = __spreadArray(__spreadArray([], before, true), after, true).map(function (r) { return JSON.parse(r.message); }); var _loop_1 = function (r) {
    var m = JSON.parse(r.message);
    if (all.some(function (a) { return a.messageId === m.messageId; }) || m.messageId === target.messageId)
        all.push(m);
}; for (var _i = 0, _a = db.prepare("SELECT message FROM requirement_collection_items WHERE user_id=? AND profile=? AND json_extract(message,'$.conversationId')=?").all(user, row.profile, target.conversationId); _i < _a.length; _i++) {
    var r = _a[_i];
    _loop_1(r);
} all.push(target); return __spreadArray([], new Map(all.map(function (m) { return [m.messageId, m]; })).values(), true).sort(function (a, b) { return a.sentAt.localeCompare(b.sentAt); }); }
