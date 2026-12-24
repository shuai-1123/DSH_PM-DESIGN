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
exports.CHAT_CLI_AGENT_IDS = exports.CLI_AGENT_IDS = void 0;
exports.loadAgentSettings = loadAgentSettings;
exports.saveAgentSettings = saveAgentSettings;
exports.setLastError = setLastError;
exports.isChatCliAgent = isChatCliAgent;
var node_fs_1 = require("node:fs");
var config_js_1 = require("../config.js");
var cursor_js_1 = require("./cursor.js");
var openclaw_js_1 = require("./openclaw.js");
var DEFAULTS = {
    xiaop: { command: "", args: [], promptViaStdin: false, model: "" },
    hermes: {
        // 非交互：hermes chat -q "<prompt>" -Q --yolo；max-turns 由 runner 再压低（避免本机 150 回合）
        command: "hermes",
        args: ["chat", "-Q", "--yolo", "--ignore-rules", "--max-turns", "8", "-q"],
        promptViaStdin: false,
        model: "",
    },
    deepseek: {
        // 原生 API 适配器；command/args 仅保留统一设置结构，执行时不会 spawn。
        command: "deepseek-api",
        args: [],
        promptViaStdin: true,
        model: "deepseek-v4-flash",
    },
    codex: {
        // 非交互：codex exec … <prompt>；模型由 runner 注入 -m
        command: "codex",
        args: [
            "exec",
            "--skip-git-repo-check",
            "-s",
            "read-only",
            "--dangerously-bypass-approvals-and-sandbox",
        ],
        promptViaStdin: false,
        model: "",
    },
    kimi: { command: 'kimi-api', args: [], promptViaStdin: true, model: 'kimi-k3.1-pro' },
    glm: { command: 'glm-api', args: [], promptViaStdin: true, model: 'glm-4.7' },
    qwen: { command: 'qwen-api', args: [], promptViaStdin: true, model: 'qwen-plus' },
    harness: { command: "dsh", args: ["--profile", "headless", "--permission-mode", "workspace-write", "--approval-policy", "never"], promptViaStdin: true, model: "" },
    cursor: __assign(__assign({}, cursor_js_1.CURSOR_DEFAULT), { model: "" }),
    openclaw: __assign(__assign({}, openclaw_js_1.OPENCLAW_DEFAULT), { model: "" }),
    defaultAgent: "hermes",
    lastError: "",
};
function mergeAgent(base, patch) {
    var _a, _b;
    var merged = __assign(__assign(__assign({}, base), (patch || {})), { model: (_b = (_a = patch === null || patch === void 0 ? void 0 : patch.model) !== null && _a !== void 0 ? _a : base.model) !== null && _b !== void 0 ? _b : "" });
    // Cursor CLI：旧配置若仍带 --mode ask，一律清掉，否则对话只会回「不能改」
    if (/^(agent|cursor-agent)(\.exe)?$/i.test(String(merged.command || ""))) {
        merged.args = (0, cursor_js_1.sanitizeCursorArgs)(Array.isArray(merged.args) ? merged.args.map(String) : __spreadArray([], cursor_js_1.CURSOR_DEFAULT.args, true));
    }
    if (/^openclaw(?:\.cmd|\.exe)?$/i.test(String(merged.command || ""))) {
        merged.args = (0, openclaw_js_1.ensureOpenClawTargetArg)(merged.args);
    }
    return merged;
}
function loadAgentSettings() {
    try {
        if (!node_fs_1.default.existsSync(config_js_1.AGENT_SETTINGS_PATH))
            return structuredClone(DEFAULTS);
        var raw = JSON.parse(node_fs_1.default.readFileSync(config_js_1.AGENT_SETTINGS_PATH, "utf8"));
        return __assign(__assign(__assign({}, structuredClone(DEFAULTS)), raw), { hermes: mergeAgent(DEFAULTS.hermes, raw.hermes), deepseek: mergeAgent(DEFAULTS.deepseek, raw.deepseek), kimi: mergeAgent(DEFAULTS.kimi, raw.kimi), glm: mergeAgent(DEFAULTS.glm, raw.glm), qwen: mergeAgent(DEFAULTS.qwen, raw.qwen), codex: mergeAgent(DEFAULTS.codex, raw.codex), harness: mergeAgent(DEFAULTS.harness, raw.harness), cursor: mergeAgent(DEFAULTS.cursor, raw.cursor), openclaw: mergeAgent(DEFAULTS.openclaw, raw.openclaw), xiaop: mergeAgent(DEFAULTS.xiaop, raw.xiaop), defaultAgent: raw.defaultAgent || DEFAULTS.defaultAgent });
    }
    catch (_a) {
        return structuredClone(DEFAULTS);
    }
}
function saveAgentSettings(patch) {
    node_fs_1.default.mkdirSync(config_js_1.DATA_DIR, { recursive: true });
    var current = loadAgentSettings();
    var next = __assign(__assign(__assign({}, current), patch), { xiaop: mergeAgent(current.xiaop, patch.xiaop), hermes: mergeAgent(current.hermes, patch.hermes), deepseek: mergeAgent(current.deepseek, patch.deepseek), kimi: mergeAgent(current.kimi, patch.kimi), glm: mergeAgent(current.glm, patch.glm), qwen: mergeAgent(current.qwen, patch.qwen), codex: mergeAgent(current.codex, patch.codex), harness: mergeAgent(current.harness, patch.harness), cursor: mergeAgent(current.cursor, patch.cursor), openclaw: mergeAgent(current.openclaw, patch.openclaw) });
    if (patch.lastError === undefined) {
        next.lastError = current.lastError;
    }
    node_fs_1.default.writeFileSync(config_js_1.AGENT_SETTINGS_PATH, JSON.stringify(next, null, 2));
    return next;
}
function setLastError(message) {
    saveAgentSettings({ lastError: message });
}
exports.CLI_AGENT_IDS = [
    "hermes",
    "deepseek",
    "kimi",
    "glm",
    "qwen",
    "codex",
    "harness",
    "cursor",
    "openclaw",
];
/** 首页 / 对话可选用的智能体。 */
exports.CHAT_CLI_AGENT_IDS = [
    "xiaop",
    "hermes",
    "deepseek",
    "kimi",
    "glm",
    "qwen",
    "codex",
    "harness",
    "cursor",
    "openclaw",
];
function isChatCliAgent(id) {
    return exports.CHAT_CLI_AGENT_IDS.includes(id);
}
