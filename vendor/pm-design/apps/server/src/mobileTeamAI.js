"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mobileChatPath = mobileChatPath;
exports.mobileTeamIdentity = mobileTeamIdentity;
var node_crypto_1 = require("node:crypto");
function mobileChatPath(path) {
    var match = path.match(/^\/projects\/([A-Za-z0-9_%_-]+)\/chat(\/(?:cancel|runs\/(?:active|[A-Za-z0-9_-]+(?:\/events)?)))?$/);
    if (!match)
        throw new Error('不支持的移动端 AI 接口');
    var project = decodeURIComponent(match[1]);
    if (!/^[A-Za-z0-9_-]+$/.test(project))
        throw new Error('设计标识无效');
    return '/api/projects/' + encodeURIComponent(project) + '/chat' + (match[2] || '');
}
function mobileTeamIdentity(value) {
    var _a, _b, _c;
    if (!((_a = value === null || value === void 0 ? void 0 : value.user) === null || _a === void 0 ? void 0 : _a.id) || !((_b = value === null || value === void 0 ? void 0 : value.team) === null || _b === void 0 ? void 0 : _b.id) || !((_c = value === null || value === void 0 ? void 0 : value.server) === null || _c === void 0 ? void 0 : _c.serverId) || !['owner', 'admin', 'editor', 'member', 'viewer'].includes(value.role) || !Number.isFinite(value.expiresAt) || value.expiresAt <= Date.now())
        throw new Error('团队 AI 会话无效');
    var base = new URL(value.server.baseUrl);
    if (base.protocol !== 'https:' || base.origin !== value.server.baseUrl || base.username || base.password)
        throw new Error('团队服务器地址无效');
    return { key: (0, node_crypto_1.createHash)('sha256').update(JSON.stringify([value.team.id, value.server.serverId, base.origin])).digest('hex'), teamId: String(value.team.id), serverId: String(value.server.serverId), base: base.origin, userId: String(value.user.id), expiresAt: value.expiresAt };
}
