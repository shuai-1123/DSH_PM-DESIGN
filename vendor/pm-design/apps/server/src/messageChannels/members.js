"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.memberContext = memberContext;
exports.memberIdentity = memberIdentity;
exports.createMemberPair = createMemberPair;
exports.acceptMemberPair = acceptMemberPair;
exports.revokeMember = revokeMember;
exports.visibleChannels = visibleChannels;
exports.clearChannelMembers = clearChannelMembers;
exports.adoptLegacyBinding = adoptLegacyBinding;
var node_crypto_1 = require("node:crypto");
var store_js_1 = require("./store.js");
var identities_js_1 = require("./identities.js");
function memberContext(channelId, owner, headers) { store_js_1.channelMemberEvents.emit('changed', { channelId: channelId, owner: owner }); (0, store_js_1.channelDb)().prepare('INSERT INTO message_channel_members VALUES(?,?,?,?) ON CONFLICT(channel_id,pm_user_id) DO UPDATE SET secret=excluded.secret,binding_key=excluded.binding_key').run(channelId, owner, (0, store_js_1.seal)({ headers: headers }), (0, node_crypto_1.randomUUID)()); }
function memberIdentity(channel, sender) {
    var owner = (0, identities_js_1.actorOwner)(channel.id, sender);
    if (owner && (0, store_js_1.canUseChannel)(channel, owner)) {
        var row = (0, store_js_1.channelDb)().prepare('SELECT secret,binding_key FROM message_channel_members WHERE channel_id=? AND pm_user_id=?').get(channel.id, owner);
        if (row)
            return { owner: owner, key: row.binding_key, headers: (0, store_js_1.unseal)(row.secret).headers };
    }
    // Preserve old personal bindings until explicitly migrated; never use an administrator's credentials for a colleague.
    if (!owner && channel.sender === sender && !(0, store_js_1.channelDb)().prepare('SELECT 1 FROM message_channel_members WHERE channel_id=? AND pm_user_id=?').get(channel.id, channel.owner))
        return { owner: channel.owner, key: 'legacy', headers: (0, store_js_1.unseal)(channel.secret).headers };
    return undefined;
}
function createMemberPair(channel, owner, headers) { if (!(0, store_js_1.canUseChannel)(channel, owner))
    throw Error('企业机器人尚未开放绑定'); var code = (0, node_crypto_1.randomBytes)(12).toString('hex'), db = (0, store_js_1.channelDb)(); db.prepare('DELETE FROM message_channel_pairings WHERE expires<? OR (channel_id=? AND pm_user_id=?)').run(Date.now(), channel.id, owner); db.prepare('INSERT INTO message_channel_pairings VALUES(?,?,?,?,?)').run((0, store_js_1.hash)(code), channel.id, owner, (0, store_js_1.seal)({ headers: headers }), Date.now() + 600000); return code; }
function acceptMemberPair(channel, sender, text, privateChat) { var match = text.trim().match(/^绑定\s+([a-f0-9]{24})$/i); if (!privateChat || !sender || !match)
    return false; return (0, identities_js_1.identityDb)().transaction(function () { var row = (0, store_js_1.channelDb)().prepare('SELECT * FROM message_channel_pairings WHERE hash=? AND channel_id=? AND expires>?').get((0, store_js_1.hash)(match[1].toLowerCase()), channel.id, Date.now()); if (!row || !(0, store_js_1.canUseChannel)(channel, row.pm_user_id))
    return false; (0, identities_js_1.bindChannelIdentity)(channel.id, 'bot:' + sender, sender, row.pm_user_id, sender); memberContext(channel.id, row.pm_user_id, (0, store_js_1.unseal)(row.secret).headers); (0, store_js_1.channelDb)().prepare('DELETE FROM message_channel_pairings WHERE hash=?').run(row.hash); if (row.pm_user_id === channel.owner)
    (0, store_js_1.channelDb)().prepare("UPDATE message_channels SET sender=?,pairHash='',pairExpires=0 WHERE id=?").run(sender, channel.id); return true; })(); }
function revokeMember(channelId, owner) { store_js_1.channelMemberEvents.emit('changed', { channelId: channelId, owner: owner }); var db = (0, identities_js_1.identityDb)(); db.transaction(function () { db.prepare('DELETE FROM application_bindings WHERE channel_id=? AND pm_user_id=?').run(channelId, owner); db.prepare('DELETE FROM message_channel_members WHERE channel_id=? AND pm_user_id=?').run(channelId, owner); db.prepare('DELETE FROM message_channel_pairings WHERE channel_id=? AND pm_user_id=?').run(channelId, owner); db.prepare("UPDATE message_channels SET sender='',pairHash='',pairExpires=0 WHERE id=? AND owner=?").run(channelId, owner); db.prepare("UPDATE message_channel_jobs SET status='cancelled',output='账号已解绑，任务取消' WHERE channelId=? AND owner=? AND status='queued'").run(channelId, owner); })(); }
function visibleChannels(owner) { var db = (0, identities_js_1.identityDb)(); return db.prepare("SELECT c.* FROM message_channels c WHERE c.owner=? OR (c.platform='dingtalk' AND EXISTS(SELECT 1 FROM message_channel_shares s WHERE s.channel_id=c.id AND s.enabled=1))").all(owner).map(function (c) { var _a; var binding = db.prepare('SELECT bot_user_id FROM application_bindings WHERE channel_id=? AND pm_user_id=?').get(c.id, owner); var managed = c.owner === owner; return { id: c.id, platform: c.platform, appId: managed ? c.appId : '', enabled: c.enabled, status: c.status, error: managed ? c.error : '', sender: (binding === null || binding === void 0 ? void 0 : binding.bot_user_id) || (managed ? c.sender : ''), canManage: managed, shared: !!((_a = db.prepare('SELECT enabled FROM message_channel_shares WHERE channel_id=?').get(c.id)) === null || _a === void 0 ? void 0 : _a.enabled) }; }); }
function clearChannelMembers(channelId) { var db = (0, identities_js_1.identityDb)(); for (var _i = 0, _a = db.prepare('SELECT pm_user_id FROM application_bindings WHERE channel_id=?').all(channelId); _i < _a.length; _i++) {
    var row = _a[_i];
    revokeMember(channelId, row.pm_user_id);
} db.prepare('DELETE FROM message_channel_pairings WHERE channel_id=?').run(channelId); }
function adoptLegacyBinding(channel, owner, headers) { if (channel.owner === owner && channel.sender && !(0, identities_js_1.identityDb)().prepare('SELECT 1 FROM application_bindings WHERE channel_id=? AND pm_user_id=?').get(channel.id, owner)) {
    (0, identities_js_1.bindChannelIdentity)(channel.id, 'bot:' + channel.sender, channel.sender, owner, channel.sender);
    memberContext(channel.id, owner, headers);
} }
