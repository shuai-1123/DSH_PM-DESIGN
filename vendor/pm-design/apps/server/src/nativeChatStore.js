"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureNativeChatStore = ensureNativeChatStore;
exports.nativeBindingKey = nativeBindingKey;
exports.readNativeBinding = readNativeBinding;
exports.nativeDisabledReason = nativeDisabledReason;
exports.disableNativeFingerprint = disableNativeFingerprint;
exports.claimNativeBinding = claimNativeBinding;
exports.finishNativeBinding = finishNativeBinding;
exports.invalidateNativeBinding = invalidateNativeBinding;
var node_crypto_1 = require("node:crypto");
var nativeSessionArgs_js_1 = require("./agents/nativeSessionArgs.js");
var hash = function (text) { return (0, node_crypto_1.createHash)('sha256').update(text).digest('hex'); };
function ensureNativeChatStore(db) { db.exec("CREATE TABLE IF NOT EXISTS native_chat_bindings(binding_key TEXT PRIMARY KEY,conversation_key TEXT NOT NULL,agent TEXT NOT NULL,fingerprint TEXT NOT NULL,session_id TEXT NOT NULL DEFAULT '',workspace_id TEXT NOT NULL,state TEXT NOT NULL,reference_digest TEXT NOT NULL DEFAULT '',handoff_json TEXT NOT NULL DEFAULT '',lease TEXT NOT NULL DEFAULT '',owner_pid INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS idx_native_chat_conversation ON native_chat_bindings(conversation_key,updated_at);CREATE UNIQUE INDEX IF NOT EXISTS idx_native_chat_session ON native_chat_bindings(agent,session_id) WHERE session_id!='' AND state='ready';CREATE TABLE IF NOT EXISTS native_chat_disabled(fingerprint TEXT PRIMARY KEY,reason TEXT NOT NULL,updated_at INTEGER NOT NULL);"); }
function nativeBindingKey(conversation, agent, fingerprint) { return hash(JSON.stringify([conversation, agent, fingerprint])); }
function readNativeBinding(db, key) { ensureNativeChatStore(db); return db.prepare('SELECT * FROM native_chat_bindings WHERE binding_key=?').get(key); }
function nativeDisabledReason(db, fingerprint) { ensureNativeChatStore(db); var row = db.prepare('SELECT reason,updated_at FROM native_chat_disabled WHERE fingerprint=?').get(fingerprint); return row && Date.now() - row.updated_at < 600000 ? row.reason : ''; }
function disableNativeFingerprint(db, fingerprint, reason) { ensureNativeChatStore(db); db.prepare('INSERT OR REPLACE INTO native_chat_disabled VALUES(?,?,?)').run(fingerprint, reason, Date.now()); }
function claimNativeBinding(db, conversation, agent, fingerprint, onlyExisting) {
    if (onlyExisting === void 0) { onlyExisting = false; }
    ensureNativeChatStore(db);
    var key = nativeBindingKey(conversation, agent, fingerprint);
    return db.transaction(function () {
        var old = readNativeBinding(db, key);
        var resumed = (old === null || old === void 0 ? void 0 : old.state) === 'ready' && (0, nativeSessionArgs_js_1.validNativeSessionId)(old.session_id);
        if (onlyExisting && !resumed)
            return null;
        if ((old === null || old === void 0 ? void 0 : old.state) === 'busy') {
            var alive = false;
            try {
                process.kill(old.owner_pid, 0);
                alive = true;
            }
            catch (_a) { }
            if (alive)
                throw new Error('当前原生会话仍在处理上一条消息，请稍后再试');
        }
        var lease = (0, node_crypto_1.randomUUID)(), workspace = resumed ? old.workspace_id : (0, node_crypto_1.randomUUID)();
        db.prepare('INSERT INTO native_chat_bindings VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(binding_key) DO UPDATE SET session_id=excluded.session_id,workspace_id=excluded.workspace_id,state=excluded.state,reference_digest=excluded.reference_digest,handoff_json=excluded.handoff_json,lease=excluded.lease,owner_pid=excluded.owner_pid,updated_at=excluded.updated_at')
            .run(key, hash(conversation), agent, fingerprint, resumed ? old.session_id : '', workspace, 'busy', resumed ? old.reference_digest : '', resumed ? old.handoff_json : '', lease, process.pid, Date.now());
        return { binding: readNativeBinding(db, key), resumed: Boolean(resumed) };
    })();
}
function finishNativeBinding(db, binding, sessionId, referenceDigest, handoff) {
    if (handoff === void 0) { handoff = ''; }
    if (!(0, nativeSessionArgs_js_1.validNativeSessionId)(sessionId))
        throw new Error('智能体未返回可恢复的会话标识');
    var other = db.prepare("SELECT binding_key FROM native_chat_bindings WHERE agent=? AND session_id=? AND binding_key!=? AND state='ready'").get(binding.agent, sessionId, binding.binding_key);
    if (other)
        throw new Error('智能体返回了其他对话的会话标识，未建立共享会话');
    var result = db.prepare("UPDATE native_chat_bindings SET session_id=?,state='ready',reference_digest=?,handoff_json=?,lease='',owner_pid=0,updated_at=? WHERE binding_key=? AND lease=? AND state='busy'")
        .run(sessionId, referenceDigest, handoff, Date.now(), binding.binding_key, binding.lease);
    if (result.changes !== 1)
        throw new Error('原生会话已切换，迟到结果不会提交');
}
function invalidateNativeBinding(db, binding) { db.prepare("UPDATE native_chat_bindings SET state='invalid',lease='',owner_pid=0,updated_at=? WHERE binding_key=? AND lease=?").run(Date.now(), binding.binding_key, binding.lease); }
