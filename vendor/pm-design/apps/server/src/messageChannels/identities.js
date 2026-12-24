"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.identityDb = identityDb;
exports.bindChannelIdentity = bindChannelIdentity;
exports.actorOwner = actorOwner;
var store_js_1 = require("./store.js");
/** Historical table name retained for a lossless channel-binding migration. */
function identityDb() { var db = (0, store_js_1.channelDb)(); db.exec("CREATE TABLE IF NOT EXISTS application_bindings(channel_id TEXT NOT NULL,subject TEXT NOT NULL,bot_user_id TEXT NOT NULL,pm_user_id TEXT NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(channel_id,subject),UNIQUE(channel_id,pm_user_id),UNIQUE(channel_id,bot_user_id));"); return db; }
function bindChannelIdentity(channelId, subject, botUserId, pmUserId, name) { var channel = (0, store_js_1.getChannel)(channelId); if (!channel || !(0, store_js_1.canUseChannel)(channel, pmUserId))
    throw Error('企业机器人尚未开放绑定'); if (!subject || !botUserId)
    throw Error('平台未返回稳定用户标识'); var db = identityDb(); var existing = db.prepare('SELECT * FROM application_bindings WHERE channel_id=? AND (subject=? OR bot_user_id=?)').all(channelId, subject, botUserId); if (existing.some(function (r) { return r.pm_user_id !== pmUserId; }))
    throw Error('该平台账号已绑定其他PM Design账号'); db.prepare('INSERT INTO application_bindings VALUES(?,?,?,?,?,?) ON CONFLICT(channel_id,pm_user_id) DO UPDATE SET subject=excluded.subject,bot_user_id=excluded.bot_user_id,name=excluded.name,created_at=excluded.created_at').run(channelId, subject, botUserId, pmUserId, name.slice(0, 100), new Date().toISOString()); }
function actorOwner(channelId, actor) { var row = identityDb().prepare('SELECT pm_user_id FROM application_bindings WHERE channel_id=? AND bot_user_id=?').get(channelId, actor); var channel = (0, store_js_1.getChannel)(channelId); return row && channel && (0, store_js_1.canUseChannel)(channel, row.pm_user_id) ? row.pm_user_id : undefined; }
