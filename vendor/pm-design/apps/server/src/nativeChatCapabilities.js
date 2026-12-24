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
exports.nativeConfigurationFingerprint = nativeConfigurationFingerprint;
exports.probeNativeChatCapability = probeNativeChatCapability;
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var spawn_js_1 = require("./agents/spawn.js");
var localPath_js_1 = require("./agents/localPath.js");
var harness_js_1 = require("./agents/harness.js");
var cache = new Map();
var stamp = function (file) { try {
    var s = node_fs_1.default.statSync(file);
    return [file, s.mtimeMs, s.size];
}
catch (_a) {
    return [file, 0, 0];
} };
function accountIdentity(file, agent) {
    var _a;
    try {
        var raw = node_fs_1.default.readFileSync(file, 'utf8');
        if (agent === 'codex') {
            try {
                var auth = JSON.parse(raw);
                var account = ((_a = auth.tokens) === null || _a === void 0 ? void 0 : _a.account_id) || auth.account_id;
                if (typeof account === 'string' && account)
                    return (0, node_crypto_1.createHash)('sha256').update(JSON.stringify([file, auth.auth_mode || '', account])).digest('hex');
            }
            catch (_b) { }
        }
        return (0, node_crypto_1.createHash)('sha256').update(file + '\n' + raw).digest('hex');
    }
    catch (_c) {
        return file + ':missing';
    }
}
function nativeConfigurationFingerprint(agent, command, cfg, model, home) {
    if (home === void 0) { home = node_os_1.default.homedir(); }
    var files = agent === 'codex' ? [node_path_1.default.join(process.env.CODEX_HOME || node_path_1.default.join(home, '.codex'), 'auth.json')] : agent === 'hermes' ? [node_path_1.default.join(process.env.HERMES_HOME || node_path_1.default.join(home, '.hermes'), '.env')] : agent === 'harness' ? [node_path_1.default.join(process.env.DSH_HOME || node_path_1.default.join(home, '.dsh'), '.env')] : [node_path_1.default.join(process.env.OPENCLAW_STATE_DIR || node_path_1.default.join(home, '.openclaw'), 'openclaw.json')];
    return (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(__spreadArray(__spreadArray([agent, command, cfg.args, cfg.promptViaStdin, model, stamp(command)], files.map(function (file) { return accountIdentity(file, agent); }), true), [agent === 'codex' ? stamp(node_path_1.default.join(process.env.CODEX_HOME || node_path_1.default.join(home, '.codex'), 'config.toml')) : agent === 'hermes' ? stamp(node_path_1.default.join(process.env.HERMES_HOME || node_path_1.default.join(home, '.hermes'), 'config.yaml')) : null, process.env.CODEX_HOME, process.env.HERMES_HOME, process.env.DSH_HOME, process.env.OPENCLAW_CONFIG_PATH], false))).digest('hex');
}
function probeNativeChatCapability(agent, command, fingerprint, signal) {
    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
        return Promise.reject(new DOMException('Aborted', 'AbortError'));
    var existing = cache.get(fingerprint);
    if (existing && Date.now() - existing.at < 300000)
        return existing.promise;
    var args = agent === 'codex' ? ['app-server', '--help'] : agent === 'hermes' ? ['chat', '--help'] : agent === 'harness' ? ['--profile', 'headless', '--help'] : ['agent', '--help'];
    var promise = new Promise(function (resolve) {
        var _a, _b;
        var text = '', done = false;
        var child = (0, spawn_js_1.spawnAgentProcess)(command, args, { env: agent === 'harness' ? (0, harness_js_1.harnessProcessEnv)() : (0, localPath_js_1.getLocalAgentEnv)(), stdio: ['ignore', 'pipe', 'pipe'] });
        var finish = function (ok) { if (done)
            return; done = true; clearTimeout(timer); resolve({ supported: ok, reason: ok ? '' : '当前 CLI 未确认支持独立会话恢复，使用 PM 托管上下文' }); };
        var timer = setTimeout(function () { child.kill(); finish(false); }, 10000);
        var append = function (part) { text = (text + part.toString()).slice(-100000); };
        (_a = child.stdout) === null || _a === void 0 ? void 0 : _a.on('data', append);
        (_b = child.stderr) === null || _b === void 0 ? void 0 : _b.on('data', append);
        child.on('error', function () { return finish(false); });
        child.on('close', function (code) { return finish(code === 0 && (agent === 'codex' ? /app.server|stdio/i.test(text) : agent === 'hermes' ? /--resume/.test(text) : agent === 'harness' ? /--session-id/.test(text) : /--session-key/.test(text))); });
    });
    cache.set(fingerprint, { at: Date.now(), promise: promise });
    return promise;
}
