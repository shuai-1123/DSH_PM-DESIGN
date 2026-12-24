"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSessionSecret = loadSessionSecret;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
/** Never ship a universal signing key. Keep one private key per data directory. */
function loadSessionSecret(dataDir, configured) {
    if ((configured === null || configured === void 0 ? void 0 : configured.trim()) && configured !== 'pm-design-dev-secret-change-me')
        return configured;
    node_fs_1.default.mkdirSync(dataDir, { recursive: true });
    var file = node_path_1.default.join(dataDir, 'session-signing.key');
    try {
        node_fs_1.default.writeFileSync(file, (0, node_crypto_1.randomBytes)(48).toString('hex'), { flag: 'wx', mode: 384 });
    }
    catch (error) {
        if (error.code !== 'EEXIST')
            throw error;
    }
    var key = node_fs_1.default.readFileSync(file, 'utf8').trim();
    if (!/^[a-f0-9]{96}$/.test(key))
        throw new Error('登录签名密钥无效，请恢复 session-signing.key，禁止使用默认密钥启动');
    return key;
}
