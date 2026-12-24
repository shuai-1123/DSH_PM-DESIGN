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
Object.defineProperty(exports, "__esModule", { value: true });
exports.hash = exports.channelMemberEvents = void 0;
exports.channelDb = channelDb;
exports.channelShared = channelShared;
exports.canUseChannel = canUseChannel;
exports.seal = seal;
exports.unseal = unseal;
exports.getChannel = getChannel;
exports.listChannels = listChannels;
exports.status = status;
exports.pairing = pairing;
exports.acceptPair = acceptPair;
exports.createJob = createJob;
exports.finishJob = finishJob;
exports.channelDiagnostic = channelDiagnostic;
exports.updateChannelWorkspace = updateChannelWorkspace;
exports.channelWorkspaceKey = channelWorkspaceKey;
var node_events_1 = require("node:events");
exports.channelMemberEvents = new node_events_1.EventEmitter();
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
var db_js_1 = require("../db.js");
var config_js_1 = require("../config.js");
function channelDb() {
    var db = (0, db_js_1.getDb)();
    db.exec("CREATE TABLE IF NOT EXISTS message_channels(id TEXT PRIMARY KEY,owner TEXT NOT NULL,platform TEXT NOT NULL,appId TEXT NOT NULL DEFAULT '',enabled INTEGER NOT NULL DEFAULT 0,sender TEXT NOT NULL DEFAULT '',cursor TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'disconnected',error TEXT NOT NULL DEFAULT '',secret TEXT NOT NULL,pairHash TEXT NOT NULL DEFAULT '',pairExpires INTEGER NOT NULL DEFAULT 0,UNIQUE(owner,platform)); CREATE UNIQUE INDEX IF NOT EXISTS message_channels_app ON message_channels(platform,appId) WHERE appId<>''; CREATE TABLE IF NOT EXISTS message_channel_documents(jobId TEXT PRIMARY KEY,content TEXT NOT NULL); CREATE TABLE IF NOT EXISTS message_channel_jobs(id TEXT PRIMARY KEY,channelId TEXT NOT NULL,messageId TEXT NOT NULL,sender TEXT NOT NULL,conversation TEXT NOT NULL,input TEXT NOT NULL,status TEXT NOT NULL,output TEXT NOT NULL DEFAULT '',createdAt TEXT NOT NULL,updatedAt TEXT NOT NULL,UNIQUE(channelId,messageId));");
    if (!db.prepare('PRAGMA table_info(message_channel_jobs)').all().some(function (column) { return column.name === 'workspaceKey'; }))
        db.exec("ALTER TABLE message_channel_jobs ADD COLUMN workspaceKey TEXT NOT NULL DEFAULT 'personal'");
    var _loop_1 = function (name_1, definition) {
        if (!db.prepare('PRAGMA table_info(message_channel_jobs)').all().some(function (c) { return c.name === name_1; }))
            db.exec("ALTER TABLE message_channel_jobs ADD COLUMN ".concat(name_1, " ").concat(definition));
    };
    for (var _i = 0, _a = [['owner', "TEXT NOT NULL DEFAULT ''"], ['bindingKey', "TEXT NOT NULL DEFAULT ''"]]; _i < _a.length; _i++) {
        var _b = _a[_i], name_1 = _b[0], definition = _b[1];
        _loop_1(name_1, definition);
    }
    db.exec("CREATE TABLE IF NOT EXISTS message_channel_shares(channel_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL DEFAULT 0);CREATE TABLE IF NOT EXISTS message_channel_members(channel_id TEXT NOT NULL,pm_user_id TEXT NOT NULL,secret TEXT NOT NULL,binding_key TEXT NOT NULL,PRIMARY KEY(channel_id,pm_user_id));CREATE TABLE IF NOT EXISTS message_channel_pairings(hash TEXT PRIMARY KEY,channel_id TEXT NOT NULL,pm_user_id TEXT NOT NULL,secret TEXT NOT NULL,expires INTEGER NOT NULL,UNIQUE(channel_id,pm_user_id));UPDATE message_channel_jobs SET owner=(SELECT owner FROM message_channels WHERE id=channelId) WHERE owner='' AND EXISTS(SELECT 1 FROM message_channels WHERE id=channelId);");
    return db;
}
function channelShared(id) { var _a; return !!((_a = channelDb().prepare('SELECT enabled FROM message_channel_shares WHERE channel_id=?').get(id)) === null || _a === void 0 ? void 0 : _a.enabled); }
function canUseChannel(channel, owner) { return channel.owner === owner || channel.platform === 'dingtalk' && channelShared(channel.id); }
function key() { var file = node_path_1.default.join(config_js_1.DATA_DIR, 'message-channels.key'); if (!node_fs_1.default.existsSync(file)) {
    node_fs_1.default.mkdirSync(config_js_1.DATA_DIR, { recursive: true });
    try {
        node_fs_1.default.writeFileSync(file, (0, node_crypto_1.randomBytes)(32), { mode: 384, flag: 'wx' });
    }
    catch (e) {
        if (!node_fs_1.default.existsSync(file))
            throw e;
    }
} var k = node_fs_1.default.readFileSync(file); if (k.length !== 32)
    throw new Error('消息渠道密钥无效'); return k; }
function seal(data) { var iv = (0, node_crypto_1.randomBytes)(12), cipher = (0, node_crypto_1.createCipheriv)('aes-256-gcm', key(), iv); return Buffer.concat([iv, cipher.update(JSON.stringify(data)), cipher.final(), cipher.getAuthTag()]).toString('base64'); }
function unseal(value) { var b = Buffer.from(value, 'base64'), cipher = (0, node_crypto_1.createDecipheriv)('aes-256-gcm', key(), b.subarray(0, 12)); cipher.setAuthTag(b.subarray(-16)); return JSON.parse(Buffer.concat([cipher.update(b.subarray(12, -16)), cipher.final()]).toString()); }
var hash = function (value) { return (0, node_crypto_1.createHash)('sha256').update(value).digest('hex'); };
exports.hash = hash;
function getChannel(id) { return channelDb().prepare('SELECT * FROM message_channels WHERE id=?').get(id); }
function listChannels(owner) { return (owner ? channelDb().prepare('SELECT * FROM message_channels WHERE owner=?').all(owner) : channelDb().prepare('SELECT * FROM message_channels').all()); }
function status(id, value, error) {
    if (error === void 0) { error = ''; }
    channelDb().prepare('UPDATE message_channels SET status=?,error=? WHERE id=?').run(value, error, id);
}
function pairing(id) { var code = (0, node_crypto_1.randomBytes)(12).toString('hex'); channelDb().prepare('UPDATE message_channels SET pairHash=?,pairExpires=? WHERE id=?').run((0, exports.hash)(code), Date.now() + 600000, id); return code; }
function acceptPair(channel, sender, text, privateChat) { if (!privateChat || !sender || Date.now() > channel.pairExpires || !channel.pairHash)
    return false; var match = text.trim().match(/^绑定\s+([a-f0-9]{24})$/i); if (!match)
    return false; var expected = Buffer.from(channel.pairHash, 'hex'), actual = Buffer.from((0, exports.hash)(match[1].toLowerCase()), 'hex'); if (expected.length !== actual.length || !(0, node_crypto_1.timingSafeEqual)(expected, actual))
    return false; return channelDb().prepare("UPDATE message_channels SET sender=?,pairHash='',pairExpires=0 WHERE id=? AND pairHash=?").run(sender, channel.id, channel.pairHash).changes === 1; }
function createJob(channel, messageId, sender, conversation, input, identity) { var id = (0, node_crypto_1.randomUUID)(), date = new Date().toISOString(); var result = channelDb().prepare("INSERT OR IGNORE INTO message_channel_jobs(id,channelId,messageId,sender,conversation,input,status,createdAt,updatedAt) VALUES(?,?,?,?,?,?,'queued',?,?)").run(id, channel.id, messageId, sender, conversation, input, date, date); if (result.changes)
    channelDb().prepare('UPDATE message_channel_jobs SET workspaceKey=?,owner=?,bindingKey=? WHERE id=?').run(channelWorkspaceKey((identity === null || identity === void 0 ? void 0 : identity.headers) || unseal(channel.secret).headers), (identity === null || identity === void 0 ? void 0 : identity.owner) || channel.owner, (identity === null || identity === void 0 ? void 0 : identity.key) || '', id); return result.changes ? id : null; }
function finishJob(id, state, output) { channelDb().prepare('UPDATE message_channel_jobs SET status=?,output=?,updatedAt=? WHERE id=?').run(state, output, new Date().toISOString(), id); }
function channelDiagnostic(id, message) {
    var db = channelDb();
    db.exec('CREATE TABLE IF NOT EXISTS message_channel_diagnostics(channelId TEXT PRIMARY KEY,message TEXT NOT NULL,updatedAt TEXT NOT NULL)');
    if (message !== undefined)
        db.prepare('INSERT INTO message_channel_diagnostics VALUES(?,?,?) ON CONFLICT(channelId) DO UPDATE SET message=excluded.message,updatedAt=excluded.updatedAt').run(id, message, new Date().toISOString());
    return db.prepare('SELECT message,updatedAt FROM message_channel_diagnostics WHERE channelId=?').get(id);
}
/** Refresh only this account's execution context; bot pairing is preserved. */
function updateChannelWorkspace(owner, headers) {
    var db = channelDb();
    db.transaction(function () {
        exports.channelMemberEvents.emit('changed', { owner: owner });
        for (var _i = 0, _a = db.prepare('SELECT channel_id FROM message_channel_members WHERE pm_user_id=?').all(owner); _i < _a.length; _i++) {
            var member = _a[_i];
            db.prepare('UPDATE message_channel_members SET secret=?,binding_key=? WHERE channel_id=? AND pm_user_id=?').run(seal({ headers: headers }), (0, node_crypto_1.randomUUID)(), member.channel_id, owner);
        }
        for (var _b = 0, _c = listChannels(owner); _b < _c.length; _b++) {
            var channel = _c[_b];
            var secrets = unseal(channel.secret);
            db.prepare('UPDATE message_channels SET secret=? WHERE id=?').run(seal(__assign(__assign({}, secrets), { headers: headers })), channel.id);
        }
    })();
}
function channelWorkspaceKey(headers) { return headers['x-pm-cloud-data-base'] || 'personal'; }
