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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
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
exports.modelNameSupportsVision = modelNameSupportsVision;
exports.parseCodexModels = parseCodexModels;
exports.discoverCodexModels = discoverCodexModels;
exports.parseOpenClawModelInfo = parseOpenClawModelInfo;
exports.probeAgentModels = probeAgentModels;
exports.applyCliModel = applyCliModel;
var harness_js_1 = require("./harness.js");
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var apiProviders_js_2 = require("./apiProviders.js");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var localPath_js_1 = require("./localPath.js");
var spawn_js_1 = require("./spawn.js");
var outputEncoding_js_1 = require("./outputEncoding.js");
var deepseek_js_1 = require("./deepseek.js");
function runCapture(command, args, timeoutMs, env) {
    if (timeoutMs === void 0) { timeoutMs = 12000; }
    if (env === void 0) { env = (0, localPath_js_1.getLocalAgentEnv)(); }
    return new Promise(function (resolve) {
        var _a, _b;
        var child = (0, spawn_js_1.spawnAgentProcess)(command, args, {
            env: env,
            stdio: ["ignore", "pipe", "pipe"],
        });
        var stdoutChunks = [];
        var stderrChunks = [];
        var settled = false;
        var timer;
        var finish = function (code, fallbackError) {
            if (fallbackError === void 0) { fallbackError = ""; }
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve({
                code: code,
                stdout: (0, outputEncoding_js_1.decodeAgentOutput)(stdoutChunks),
                stderr: (0, outputEncoding_js_1.decodeAgentOutput)(stderrChunks) || fallbackError,
            });
        };
        timer = setTimeout(function () {
            child.kill("SIGKILL");
            finish(null, "timeout");
        }, timeoutMs);
        (_a = child.stdout) === null || _a === void 0 ? void 0 : _a.on("data", function (b) {
            stdoutChunks.push(Buffer.from(b));
        });
        (_b = child.stderr) === null || _b === void 0 ? void 0 : _b.on("data", function (b) {
            stderrChunks.push(Buffer.from(b));
        });
        child.on("error", function (err) {
            finish(1, err.message);
        });
        child.on("close", function (code) {
            finish(code);
        });
    });
}
function uniqModels(list) {
    var seen = new Set();
    var out = [];
    for (var _i = 0, list_1 = list; _i < list_1.length; _i++) {
        var m = list_1[_i];
        var id = m.id.trim();
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        out.push(__assign(__assign({}, m), { id: id }));
    }
    return out;
}
function readHermesConfigYaml() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    try {
        var p = node_path_1.default.join(node_os_1.default.homedir(), ".hermes", "config.yaml");
        if (!node_fs_1.default.existsSync(p)) {
            return {
                model: null,
                provider: null,
                visionModel: null,
                visionProvider: null,
            };
        }
        var text = node_fs_1.default.readFileSync(p, "utf8");
        var model = ((_a = text.match(/^\s*default:\s*["']?([^\s"']+)["']?/m)) === null || _a === void 0 ? void 0 : _a[1]) ||
            ((_b = text.match(/^\s*model:\s*["']?([^\s"']+)["']?/m)) === null || _b === void 0 ? void 0 : _b[1]) ||
            null;
        // prefer nested model.default under model:
        var block = ((_c = text.match(/^model:\s*\n([\s\S]*?)(?=\n\S|\n*$)/m)) === null || _c === void 0 ? void 0 : _c[1]) || "";
        var nestedDefault = ((_d = block.match(/^\s*default:\s*["']?([^\s"']+)["']?/m)) === null || _d === void 0 ? void 0 : _d[1]) || null;
        var nestedProvider = ((_e = block.match(/^\s*provider:\s*["']?([^\s"']+)["']?/m)) === null || _e === void 0 ? void 0 : _e[1]) || null;
        var auxiliaryBlock = ((_f = text.match(/^auxiliary:\s*\n([\s\S]*?)(?=\n\S|\n*$)/m)) === null || _f === void 0 ? void 0 : _f[1]) || "";
        var visionBlock = ((_g = auxiliaryBlock.match(/^\s{2}vision:\s*\n([\s\S]*?)(?=^\s{2}\S|\s*$)/m)) === null || _g === void 0 ? void 0 : _g[1]) ||
            "";
        var visionModel = ((_h = visionBlock.match(/^\s*model:\s*["']?([^\s"']+)["']?/m)) === null || _h === void 0 ? void 0 : _h[1]) || null;
        var visionProvider = ((_j = visionBlock.match(/^\s*provider:\s*["']?([^\s"']+)["']?/m)) === null || _j === void 0 ? void 0 : _j[1]) || null;
        return {
            model: nestedDefault || model,
            provider: nestedProvider,
            visionModel: visionModel,
            visionProvider: visionProvider,
        };
    }
    catch (_k) {
        return {
            model: null,
            provider: null,
            visionModel: null,
            visionProvider: null,
        };
    }
}
/** 只把模型名明确声明为多模态的 Hermes 主模型视为可识图。 */
function modelNameSupportsVision(model) {
    var id = String(model || "").trim().toLowerCase();
    if (!id)
        return false;
    return /(?:^|[\/_-])(vision|vl|multimodal)(?:$|[\/_-])|gpt-(?:4o|4\.1|5)|claude-(?:3|4|5)|gemini|pixtral|llava|qwen[^/]*(?:vl|omni)|grok[^/]*vision/.test(id);
}
function readHermesCatalog() {
    try {
        var p = node_path_1.default.join(node_os_1.default.homedir(), ".hermes", "cache", "model_catalog.json");
        if (!node_fs_1.default.existsSync(p))
            return [];
        var data = JSON.parse(node_fs_1.default.readFileSync(p, "utf8"));
        var out = [];
        for (var _i = 0, _a = Object.entries(data.providers || {}); _i < _a.length; _i++) {
            var _b = _a[_i], provider = _b[0], body = _b[1];
            for (var _c = 0, _d = body.models || []; _c < _d.length; _c++) {
                var item = _d[_c];
                var id = typeof item === "string" ? item : item.id;
                if (!id)
                    continue;
                out.push({
                    id: id,
                    label: id,
                    provider: provider,
                });
            }
        }
        return out;
    }
    catch (_e) {
        return [];
    }
}
var DEEPSEEK_FALLBACKS = [
    "deepseek-v4-flash",
    "deepseek-chat",
    "deepseek-reasoner",
];
function probeHermes(command) {
    return __awaiter(this, void 0, void 0, function () {
        var cfg, status, text, statusModel, statusProvider, models, provider, current, authOk, authHint, explicitVisionModel, visionCapable, visionHint;
        var _a, _b, _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    cfg = readHermesConfigYaml();
                    return [4 /*yield*/, runCapture(command, ["status"], 15000)];
                case 1:
                    status = _e.sent();
                    text = "".concat(status.stdout, "\n").concat(status.stderr);
                    statusModel = ((_b = (_a = text.match(/Model:\s*(\S+)/)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim()) || null;
                    statusProvider = ((_d = (_c = text.match(/Provider:\s*(.+)$/m)) === null || _c === void 0 ? void 0 : _c[1]) === null || _d === void 0 ? void 0 : _d.trim()) || null;
                    models = readHermesCatalog();
                    provider = cfg.provider || statusProvider;
                    if (provider && /deepseek/i.test(provider)) {
                        models = __spreadArray(__spreadArray([], DEEPSEEK_FALLBACKS.map(function (id) { return ({
                            id: id,
                            label: id,
                            provider: "deepseek",
                        }); }), true), models, true);
                    }
                    current = cfg.model || statusModel;
                    if (current) {
                        models = __spreadArray([{ id: current, label: current, provider: provider || undefined }], models, true);
                    }
                    authOk = /API Keys[\s\S]*?✓/.test(text) ||
                        /DeepSeek\s+✓|OpenAI\s+✓|OpenRouter\s+✓|Anthropic\s+✓/.test(text);
                    authHint = authOk
                        ? "已检测到密钥或登录"
                        : "请运行 hermes status / hermes model 配置模型与密钥";
                    explicitVisionModel = String(cfg.visionModel || "").trim();
                    visionCapable = Boolean(explicitVisionModel) || modelNameSupportsVision(current);
                    visionHint = visionCapable
                        ? explicitVisionModel
                            ? "\u5DF2\u914D\u7F6E Hermes \u89C6\u89C9\u6A21\u578B\uFF1A".concat(explicitVisionModel)
                            : "\u5F53\u524D\u6A21\u578B ".concat(current, " \u652F\u6301\u56FE\u7247\u8F93\u5165")
                        : "Hermes 未绑定视觉模型；请配置 auxiliary.vision.model，或改用 Codex/Cursor";
                    return [2 /*return*/, {
                            currentModel: current,
                            provider: provider || null,
                            models: uniqModels(models).slice(0, 80),
                            authOk: authOk,
                            authHint: authHint,
                            visionCapable: visionCapable,
                            visionHint: visionHint,
                        }];
            }
        });
    });
}
/** Preserve catalog ordering and exact IDs; hidden models are not picker choices. */
function parseCodexModels(text) {
    try {
        var data = JSON.parse(text);
        if (!Array.isArray(data === null || data === void 0 ? void 0 : data.models))
            return [];
        return uniqModels(data.models.flatMap(function (m) {
            return m && typeof m.slug === "string" && m.visibility !== "hide"
                ? [{ id: m.slug, label: typeof m.display_name === "string" ? m.display_name : m.slug, provider: "openai-codex" }]
                : [];
        }));
    }
    catch (_a) {
        return [];
    }
}
/** Ask the CLI to refresh before falling back to its bundled offline catalog. */
function discoverCodexModels(command_1) {
    return __awaiter(this, arguments, void 0, function (command, capture) {
        var refreshed, models, bundled;
        if (capture === void 0) { capture = runCapture; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, capture(command, ["debug", "models"], 15000)];
                case 1:
                    refreshed = _a.sent();
                    models = refreshed.code === 0 ? parseCodexModels(refreshed.stdout) : [];
                    if (models.length)
                        return [2 /*return*/, models];
                    return [4 /*yield*/, capture(command, ["debug", "models", "--bundled"], 8000)];
                case 2:
                    bundled = _a.sent();
                    return [2 /*return*/, bundled.code === 0 ? parseCodexModels(bundled.stdout) : []];
            }
        });
    });
}
function probeCodex(command) {
    return __awaiter(this, void 0, void 0, function () {
        var login, loginText, authOk, launchError, authHint, models, configuredModel, config, current;
        var _a, _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0: return [4 /*yield*/, runCapture(command, ["login", "status"], 8000)];
                case 1:
                    login = _c.sent();
                    loginText = "".concat(login.stdout, "\n").concat(login.stderr);
                    authOk = login.code === 0 && !/not logged in/i.test(loginText);
                    launchError = String(login.stderr || login.stdout || "")
                        .replace(/\s+/g, " ")
                        .trim()
                        .slice(0, 240);
                    authHint = authOk
                        ? "已登录 Codex"
                        : login.code !== 0 && launchError
                            ? "Codex \u542F\u52A8\u6216\u767B\u5F55\u68C0\u6D4B\u5931\u8D25\uFF1A".concat(launchError)
                            : "未登录：请在终端运行 codex login 后再用 Codex 对话";
                    return [4 /*yield*/, discoverCodexModels(command)];
                case 2:
                    models = _c.sent();
                    configuredModel = null;
                    try {
                        config = node_fs_1.default.readFileSync(node_path_1.default.join(process.env.CODEX_HOME || node_path_1.default.join(node_os_1.default.homedir(), ".codex"), "config.toml"), "utf8");
                        configuredModel = ((_a = config.split(/^\s*\[/m)[0].match(/^\s*model\s*=\s*["']([^"']+)["']/m)) === null || _a === void 0 ? void 0 : _a[1]) || null;
                    }
                    catch ( /* CLI default falls back to its advertised model ordering. */_d) { /* CLI default falls back to its advertised model ordering. */ }
                    current = configuredModel || ((_b = models[0]) === null || _b === void 0 ? void 0 : _b.id) || null;
                    return [2 /*return*/, {
                            currentModel: current,
                            provider: "openai-codex",
                            models: uniqModels(models),
                            authOk: authOk,
                            authHint: authHint,
                            visionCapable: true,
                            visionHint: "Codex 支持通过 --image 读取图片",
                        }];
            }
        });
    });
}
function probeCursor(command) {
    return __awaiter(this, void 0, void 0, function () {
        var status, blob, authOk, data, authHint, models, listed, text, parsed, _i, _a, line, t, m, id;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0: return [4 /*yield*/, runCapture(command, ["status", "--format", "json"], 10000)];
                case 1:
                    status = _c.sent();
                    blob = "".concat(status.stdout, "\n").concat(status.stderr);
                    authOk = false;
                    try {
                        data = JSON.parse(status.stdout || "{}");
                        authOk = Boolean(data.isAuthenticated ||
                            String(data.status || "").toLowerCase() === "authenticated");
                    }
                    catch (_d) {
                        authOk =
                            /"isAuthenticated"\s*:\s*true/i.test(blob) ||
                                (/logged in|authenticated/i.test(blob) &&
                                    !/not logged in|unauthenticated/i.test(blob));
                    }
                    authHint = authOk
                        ? "已登录 Cursor Agent"
                        : "未登录：请在终端运行 agent login，或设置环境变量 CURSOR_API_KEY";
                    models = [
                        { id: "composer-2.5", label: "Composer 2.5", provider: "cursor" },
                        { id: "composer-2", label: "Composer 2", provider: "cursor" },
                        { id: "gpt-5.4", label: "GPT-5.4", provider: "cursor" },
                        { id: "sonnet-4", label: "Claude Sonnet 4", provider: "cursor" },
                    ];
                    if (!authOk) return [3 /*break*/, 3];
                    return [4 /*yield*/, runCapture(command, ["--list-models"], 20000)];
                case 2:
                    listed = _c.sent();
                    text = "".concat(listed.stdout, "\n").concat(listed.stderr);
                    parsed = [];
                    for (_i = 0, _a = text.split(/\r?\n/); _i < _a.length; _i++) {
                        line = _a[_i];
                        t = line.trim();
                        if (!t || /^(available|models|id|name|-)/i.test(t))
                            continue;
                        m = t.match(/^([a-z0-9][\w.+\-\[\]=,]+)(?:\s+[—\-:]?\s*(.+))?$/i) ||
                            t.match(/^[-*]\s*([a-z0-9][\w.+\-\[\]=,]+)/i);
                        if (!m)
                            continue;
                        id = m[1].trim();
                        if (!id || /^(true|false|null)$/i.test(id))
                            continue;
                        parsed.push({
                            id: id,
                            label: (m[2] || id).trim(),
                            provider: "cursor",
                        });
                    }
                    if (parsed.length)
                        models = parsed;
                    _c.label = 3;
                case 3: return [2 /*return*/, {
                        currentModel: ((_b = models[0]) === null || _b === void 0 ? void 0 : _b.id) || null,
                        provider: "cursor",
                        models: uniqModels(models).slice(0, 80),
                        authOk: authOk,
                        authHint: authHint,
                        visionCapable: true,
                        visionHint: "Cursor Agent 可读取已绑定的本地图片",
                    }];
            }
        });
    });
}
function parseJsonObject(text) {
    try {
        return JSON.parse(text);
    }
    catch (_a) {
        return null;
    }
}
/** Parse OpenClaw's configured model catalog and active model status. */
function parseOpenClawModelInfo(listText, statusText) {
    var _a, _b, _c, _d, _e;
    var catalog = parseJsonObject(listText) || {};
    var status = parseJsonObject(statusText) || {};
    var current = status.resolvedDefault || status.defaultModel || null;
    var models = (catalog.models || [])
        .filter(function (item) { return item.key && item.available !== false && !item.missing; })
        .map(function (item) { return ({
        id: String(item.key),
        label: String(item.name || item.key),
        provider: String(item.key).split("/")[0] || "openclaw",
    }); });
    if (current) {
        models = __spreadArray([
            {
                id: current,
                label: ((_a = models.find(function (item) { return item.id === current; })) === null || _a === void 0 ? void 0 : _a.label) || current,
                provider: current.split("/")[0] || "openclaw",
            }
        ], models, true);
    }
    var missing = ((_b = status.auth) === null || _b === void 0 ? void 0 : _b.missingProvidersInUse) || [];
    var unusable = ((_c = status.auth) === null || _c === void 0 ? void 0 : _c.unusableProfiles) || [];
    var hasAuth = Boolean((_e = (_d = status.auth) === null || _d === void 0 ? void 0 : _d.providers) === null || _e === void 0 ? void 0 : _e.length);
    var authOk = missing.length || unusable.length ? false : hasAuth ? true : null;
    var supportsVision = Boolean(status.imageModel ||
        (catalog.models || []).some(function (item) {
            var input = Array.isArray(item.input) ? item.input.join(",") : item.input;
            return item.key === current && /image|vision/i.test(String(input || ""));
        }));
    return {
        currentModel: current,
        provider: (current === null || current === void 0 ? void 0 : current.split("/")[0]) || "openclaw",
        models: uniqModels(models).slice(0, 80),
        authOk: authOk,
        authHint: authOk === false
            ? "OpenClaw \u7F3A\u5C11\u53EF\u7528\u9274\u6743\uFF1A".concat(__spreadArray(__spreadArray([], missing, true), unusable.map(String), true).join("、"))
            : authOk
                ? "已检测到 OpenClaw 模型与鉴权配置"
                : "已检测到 OpenClaw；模型连接会在调用时校验",
        visionCapable: supportsVision,
        visionHint: supportsVision
            ? "OpenClaw \u5DF2\u914D\u7F6E\u89C6\u89C9\u6A21\u578B".concat(status.imageModel ? "\uFF1A".concat(status.imageModel) : "")
            : "当前 OpenClaw 模型仅支持文本输入",
    };
}
function probeOpenClaw(command) {
    return __awaiter(this, void 0, void 0, function () {
        var _a, listed, status;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0: return [4 /*yield*/, Promise.all([
                        runCapture(command, ["models", "list", "--all", "--json"], 20000),
                        runCapture(command, ["models", "status", "--json"], 15000),
                    ])];
                case 1:
                    _a = _b.sent(), listed = _a[0], status = _a[1];
                    return [2 /*return*/, parseOpenClawModelInfo(listed.stdout, status.stdout)];
            }
        });
    });
}
function probeAgentModels(agentId, command) {
    return __awaiter(this, void 0, void 0, function () {
        var config, authOk, authOk, node, _a, major, minor, engineOk, result, _b, ok;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if ((0, apiProviders_js_1.isApiProvider)(agentId) && agentId !== 'deepseek') {
                        config = (0, apiProviders_js_2.apiProviderConfig)(agentId), authOk = Boolean(config.apiKey);
                        return [2 /*return*/, { currentModel: config.model, provider: agentId, models: config.models.map(function (m) { return (__assign(__assign({}, m), { provider: agentId })); }), authOk: authOk, authHint: authOk ? '已配置 API Key' : "\u8BF7\u5230\u8BBE\u7F6E\u4E2D\u7684\u300CAgent\u300D\u586B\u5199 ".concat(config.label, " API Key"), visionCapable: false, visionHint: '当前接入与 DeepSeek 一致，仅支持文本输入' }];
                    }
                    if (agentId === "deepseek") {
                        authOk = Boolean((0, deepseek_js_1.getDeepSeekApiKey)());
                        return [2 /*return*/, {
                                currentModel: (0, deepseek_js_1.getDeepSeekDefaultModel)(),
                                provider: "deepseek",
                                models: deepseek_js_1.DEEPSEEK_MODELS.map(function (m) { return (__assign(__assign({}, m), { provider: "deepseek" })); }),
                                authOk: authOk,
                                authHint: authOk
                                    ? "已检测到 DEEPSEEK_API_KEY"
                                    : "请到侧栏「Agent 配置」填写 DeepSeek API Key",
                                visionCapable: false,
                                visionHint: "当前 DeepSeek API 适配器仅支持文本输入",
                            }];
                    }
                    if (!(agentId === "harness")) return [3 /*break*/, 5];
                    return [4 /*yield*/, runCapture("node", ["--version"], 12000, (0, harness_js_1.harnessProcessEnv)())];
                case 1:
                    node = _c.sent();
                    _a = node.stdout.trim().replace(/^v/, "").split(".").map(Number), major = _a[0], minor = _a[1];
                    engineOk = major > 24 || (major === 24 && minor >= 9);
                    if (!engineOk) return [3 /*break*/, 3];
                    return [4 /*yield*/, runCapture(command, ["--profile", "headless", "--help"], 12000, (0, harness_js_1.harnessProcessEnv)())];
                case 2:
                    _b = _c.sent();
                    return [3 /*break*/, 4];
                case 3:
                    _b = { code: 1, stdout: "", stderr: "Node.js >=24.9 required" };
                    _c.label = 4;
                case 4:
                    result = _b;
                    ok = result.code === 0 && result.stdout.includes("--permission-mode") && result.stdout.includes("stdin");
                    return [2 /*return*/, { currentModel: harness_js_1.HARNESS_MODELS[0].id, provider: "harness", models: harness_js_1.HARNESS_MODELS, authOk: ok ? null : false,
                            authHint: ok ? "CLI 可用；沿用 ~/.dsh 的模型与凭据，实际鉴权在运行时验证"
                                : !engineOk ? "Harness \u68C0\u6D4B\u5230 Node.js ".concat(/^v\d+\.\d+\.\d+$/.test(node.stdout.trim()) ? node.stdout.trim() : "不可用", "\uFF0C\u9700\u8981 >=24.9\uFF1B\u8BF7\u4F7F\u7528\u5305\u542B harness-node \u7684\u65B0\u7248\u684C\u9762\u5305\uFF0C\u6216\u914D\u7F6E PM_DESIGN_HARNESS_NODE")
                                    : result.code === null ? "Harness 启动检测超时（12 秒），尚不能判定版本过旧；请稍后重新检测"
                                        : result.code !== 0 ? "Harness 命令启动失败；Node.js 版本已满足要求，请检查 dsh 命令路径及 ~/.dsh 的访问权限"
                                            : "Harness 命令不支持所需的 headless 参数；请检查是否指向 dsh 0.2.2-rc.1",
                            visionCapable: false, visionHint: "当前 Harness 接入支持文本与工作区文件" }];
                case 5:
                    if (agentId === "hermes")
                        return [2 /*return*/, probeHermes(command)];
                    if (agentId === "codex")
                        return [2 /*return*/, probeCodex(command)];
                    if (agentId === "cursor")
                        return [2 /*return*/, probeCursor(command)];
                    if (agentId === "openclaw")
                        return [2 /*return*/, probeOpenClaw(command)];
                    return [2 /*return*/, {
                            currentModel: null,
                            provider: null,
                            models: [],
                            authOk: null,
                            authHint: "该 Agent 暂不支持在本页列举模型",
                            visionCapable: false,
                            visionHint: "该 Agent 尚未接入图片输入",
                        }];
            }
        });
    });
}
/** 切换 Hermes 本机默认模型；Codex / Cursor 仅依赖本应用 settings + CLI 参数注入 */
function applyCliModel(agentId, command, model) {
    return __awaiter(this, void 0, void 0, function () {
        var m, provider, steps, last, _i, steps_1, _a, key, val;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (agentId === "harness")
                        return [2 /*return*/, { ok: harness_js_1.HARNESS_MODELS.some(function (item) { return item.id === model; }), message: "所选模型将在下一次任务中使用" }];
                    m = model.trim();
                    if (!m)
                        return [2 /*return*/, { ok: false, message: "模型名不能为空" }];
                    if (!(agentId === "hermes")) return [3 /*break*/, 8];
                    provider = m.includes("/") ? "openrouter" : /deepseek/i.test(m) ? "deepseek" : "";
                    steps = [
                        ["model.default", m],
                        ["model", m],
                    ];
                    if (provider)
                        steps.unshift(["model.provider", provider]);
                    last = { code: 1, stdout: "", stderr: "" };
                    _i = 0, steps_1 = steps;
                    _b.label = 1;
                case 1:
                    if (!(_i < steps_1.length)) return [3 /*break*/, 4];
                    _a = steps_1[_i], key = _a[0], val = _a[1];
                    return [4 /*yield*/, runCapture(command, ["config", "set", key, val], 12000)];
                case 2:
                    last = _b.sent();
                    _b.label = 3;
                case 3:
                    _i++;
                    return [3 /*break*/, 1];
                case 4:
                    if (!provider) return [3 /*break*/, 7];
                    return [4 /*yield*/, runCapture(command, ["config", "set", "model.provider", provider], 8000)];
                case 5:
                    _b.sent();
                    return [4 /*yield*/, runCapture(command, ["config", "set", "model.default", m], 8000)];
                case 6:
                    _b.sent();
                    _b.label = 7;
                case 7:
                    if (last.code === 0) {
                        return [2 /*return*/, {
                                ok: true,
                                message: provider
                                    ? "\u5DF2\u5199\u5165 Hermes \u6A21\u578B\uFF1A".concat(m, "\uFF08provider=").concat(provider, "\uFF09")
                                    : "\u5DF2\u5199\u5165 Hermes \u9ED8\u8BA4\u6A21\u578B\uFF1A".concat(m),
                            }];
                    }
                    return [2 /*return*/, {
                            ok: false,
                            message: last.stderr || last.stdout || "hermes config set 失败",
                        }];
                case 8:
                    if (agentId === "codex") {
                        return [2 /*return*/, {
                                ok: true,
                                message: "\u5DF2\u4FDD\u5B58 Codex \u6A21\u578B\u504F\u597D\uFF1A".concat(m, "\uFF08\u8C03\u7528\u65F6\u901A\u8FC7 -m \u4F20\u5165\uFF09"),
                            }];
                    }
                    if (agentId === "cursor") {
                        return [2 /*return*/, {
                                ok: true,
                                message: "\u5DF2\u4FDD\u5B58 Cursor \u6A21\u578B\u504F\u597D\uFF1A".concat(m, "\uFF08\u8C03\u7528\u65F6\u901A\u8FC7 --model \u4F20\u5165\uFF09"),
                            }];
                    }
                    if ((0, apiProviders_js_1.isApiProvider)(agentId)) {
                        return [2 /*return*/, {
                                ok: true,
                                message: "\u5DF2\u4FDD\u5B58 ".concat(agentId, " \u6A21\u578B\u504F\u597D\uFF1A").concat(m),
                            }];
                    }
                    if (agentId === "openclaw") {
                        return [2 /*return*/, {
                                ok: true,
                                message: "\u5DF2\u4FDD\u5B58 OpenClaw \u6A21\u578B\u504F\u597D\uFF1A".concat(m, "\uFF08\u8C03\u7528\u65F6\u901A\u8FC7 --model \u4F20\u5165\uFF09"),
                            }];
                    }
                    return [2 /*return*/, { ok: true, message: "已保存" }];
            }
        });
    });
}
