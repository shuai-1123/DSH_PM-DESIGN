"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rememberTeamServerSession = rememberTeamServerSession;
exports.trustedTeamServerSession = trustedTeamServerSession;
exports.trustedTeamIdentity = trustedTeamIdentity;
exports.createTeamSessionTokenResolver = createTeamSessionTokenResolver;
var node_crypto_1 = require("node:crypto");
var sessions = new Map();
var identities = new Map();
var latest = new Map();
var scopeKey = function (base, identity) { return JSON.stringify([base, identity.teamId, identity.serverId, identity.userId]); };
var key = function (base, token) { return base + '|' + (0, node_crypto_1.createHash)('sha256').update(token).digest('hex'); };
function rememberTeamServerSession(base, token, expiresAt, identity) {
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now())
        throw new Error('团队会话已过期');
    for (var _i = 0, sessions_1 = sessions; _i < sessions_1.length; _i++) {
        var _a = sessions_1[_i], id = _a[0], expires = _a[1];
        if (expires <= Date.now()) {
            sessions.delete(id);
            identities.delete(id);
        }
    }
    if (sessions.size >= 256) {
        var oldest = sessions.keys().next().value;
        sessions.delete(oldest);
        identities.delete(oldest);
    }
    for (var _b = 0, latest_1 = latest; _b < latest_1.length; _b++) {
        var _c = latest_1[_b], id = _c[0], value = _c[1];
        if (value.expiresAt <= Date.now())
            latest.delete(id);
    }
    if (identity === null || identity === void 0 ? void 0 : identity.userId) {
        var id = scopeKey(base, identity);
        if (latest.size >= 256 && !latest.has(id))
            latest.delete(latest.keys().next().value);
        var cappedExpiry = Math.min(expiresAt, Date.now() + 15 * 60 * 1000);
        var current = latest.get(id);
        if (!current || cappedExpiry >= current.expiresAt)
            latest.set(id, { token: token, expiresAt: cappedExpiry });
    }
    if (identity)
        identities.set(key(base, token), identity);
    sessions.set(key(base, token), Math.min(expiresAt, Date.now() + 15 * 60 * 1000));
}
function trustedTeamServerSession(base, token) { return (sessions.get(key(base, token)) || 0) > Date.now(); }
function trustedTeamIdentity(base, token) { return trustedTeamServerSession(base, token) ? identities.get(key(base, token)) : undefined; }
/** Capture authority while valid; replacement tokens must be independently platform-verified for the exact same identity. */
function createTeamSessionTokenResolver(base, token, userId) {
    var identity = trustedTeamIdentity(base, token);
    if (!(identity === null || identity === void 0 ? void 0 : identity.userId) || identity.userId !== userId)
        return function () { return token; };
    var id = scopeKey(base, identity);
    return function () { var next = latest.get(id); if (next && next.expiresAt > Date.now() && trustedTeamServerSession(base, next.token))
        return next.token; if (trustedTeamServerSession(base, token))
        return token; throw new Error('团队会话已过期或续期未完成，生成结果尚未保存；请刷新团队会话后恢复保存，无需重新生成'); };
}
