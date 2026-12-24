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
exports.signStorageCommand = signStorageCommand;
exports.createStorageCommandVerifier = createStorageCommandVerifier;
var node_crypto_1 = require("node:crypto");
var signature = function (secret, value) { return (0, node_crypto_1.createHmac)('sha256', secret).update(JSON.stringify(value)).digest('hex'); };
function signStorageCommand(binding, action, body) {
    if (body === void 0) { body = {}; }
    var payload = { teamId: binding.teamId, serverId: binding.serverId, ownerId: binding.ownerId, action: action, body: body, issuedAt: Date.now(), nonce: (0, node_crypto_1.randomBytes)(24).toString('hex') };
    return __assign(__assign({}, payload), { proof: signature(binding.secret, payload) });
}
/** Commands authorize only storage configuration; they never grant project access. */
function createStorageCommandVerifier() {
    var seen = new Map();
    return function (binding, input) {
        var _a = input || {}, teamId = _a.teamId, serverId = _a.serverId, ownerId = _a.ownerId, action = _a.action, body = _a.body, issuedAt = _a.issuedAt, nonce = _a.nonce, proof = _a.proof;
        if (teamId !== binding.teamId || serverId !== binding.serverId || ownerId !== binding.ownerId || !['status', 'configure', 'test', 'sync'].includes(action) || !Number.isFinite(issuedAt) || Math.abs(Date.now() - issuedAt) > 60000 || typeof nonce !== 'string' || !/^[a-f0-9]{48}$/.test(nonce) || typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof))
            throw new Error('存储配置授权无效或已过期');
        var expected = signature(binding.secret, { teamId: teamId, serverId: serverId, ownerId: ownerId, action: action, body: body, issuedAt: issuedAt, nonce: nonce });
        if (!(0, node_crypto_1.timingSafeEqual)(Buffer.from(proof), Buffer.from(expected)))
            throw new Error('存储配置签名无效');
        for (var _i = 0, seen_1 = seen; _i < seen_1.length; _i++) {
            var _b = seen_1[_i], key = _b[0], time = _b[1];
            if (time < Date.now() - 60000)
                seen.delete(key);
        }
        if (seen.has(nonce))
            throw new Error('存储配置请求已处理，请重新提交');
        if (seen.size >= 10000)
            throw new Error('存储配置请求过多，请稍后重试');
        seen.set(nonce, Date.now());
        return { action: action, body: body };
    };
}
