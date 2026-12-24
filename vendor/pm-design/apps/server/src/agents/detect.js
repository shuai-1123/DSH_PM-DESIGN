"use strict";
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
exports.invalidateDetectCache = invalidateDetectCache;
exports.getAgentRuntimeBanner = getAgentRuntimeBanner;
exports.detectAgents = detectAgents;
var xiaopModels_js_1 = require("../../../shared/xiaopModels.js");
var xiaopAgentContext_js_1 = require("../xiaopAgentContext.js");
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var node_fs_1 = require("node:fs");
var harness_js_1 = require("./harness.js");
var which_1 = require("which");
var models_js_1 = require("./models.js");
var localPath_js_1 = require("./localPath.js");
var settings_js_1 = require("./settings.js");
var LABELS = __spreadArray(__spreadArray([
    {
        id: "hermes",
        label: "Hermes",
        hint: "请在本机安装 hermes，并保证终端能执行（或在设置中改命令）",
    },
    {
        id: "deepseek",
        label: "DeepSeek",
        hint: "请到侧栏「Agent 配置」填写 DeepSeek API Key",
    }
], Object.entries(apiProviders_js_1.ADDITIONAL_API_PROVIDERS).map(function (_a) {
    var id = _a[0], config = _a[1];
    return ({ id: id, label: config.label, hint: "\u8BF7\u5230\u8BBE\u7F6E\u4E2D\u7684\u300CAgent\u300D\u586B\u5199 ".concat(config.label, " API Key") });
}), true), [
    {
        id: "codex",
        label: "Codex",
        hint: "请在本机安装 codex；首次请终端运行 codex login",
    },
    { id: "harness", label: "DeepSeek Harness", hint: "需要 Node.js >=24.9；安装 npm install -g @deepseek-ai/dsh@0.2.2-rc.1，或填写已有 dsh 的路径" },
    {
        id: "cursor",
        label: "Cursor",
        hint: "请安装 Cursor Agent CLI：curl https://cursor.com/install -fsS | bash，然后运行 agent login",
    },
    {
        id: "openclaw",
        label: "OpenClaw",
        hint: "请在本机安装 openclaw（或在设置中改命令）",
    },
], false);
/** Cursor：优先 settings 命令，其次 agent / cursor-agent，再扫版本目录绝对路径 */
function resolveCommandPath(preferred_1, envPath_1) {
    return __awaiter(this, arguments, void 0, function (preferred, envPath, fallbacks, absoluteFallbacks) {
        var tried, _i, _a, cmd, name_1, resolved, _b, _c, absoluteFallbacks_1, abs, p;
        if (fallbacks === void 0) { fallbacks = []; }
        if (absoluteFallbacks === void 0) { absoluteFallbacks = []; }
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    tried = new Set();
                    _i = 0, _a = __spreadArray([preferred], fallbacks, true);
                    _d.label = 1;
                case 1:
                    if (!(_i < _a.length)) return [3 /*break*/, 6];
                    cmd = _a[_i];
                    name_1 = String(cmd || "").trim();
                    if (!name_1 || tried.has(name_1))
                        return [3 /*break*/, 5];
                    tried.add(name_1);
                    // 用户在设置里填了绝对路径
                    if (name_1.includes("/") || name_1.includes("\\")) {
                        try {
                            if (node_fs_1.default.existsSync(name_1))
                                return [2 /*return*/, name_1];
                        }
                        catch (_e) {
                            /* continue */
                        }
                    }
                    _d.label = 2;
                case 2:
                    _d.trys.push([2, 4, , 5]);
                    return [4 /*yield*/, (0, which_1.default)(name_1, { path: envPath })];
                case 3:
                    resolved = _d.sent();
                    if (resolved)
                        return [2 /*return*/, resolved];
                    return [3 /*break*/, 5];
                case 4:
                    _b = _d.sent();
                    return [3 /*break*/, 5];
                case 5:
                    _i++;
                    return [3 /*break*/, 1];
                case 6:
                    for (_c = 0, absoluteFallbacks_1 = absoluteFallbacks; _c < absoluteFallbacks_1.length; _c++) {
                        abs = absoluteFallbacks_1[_c];
                        p = String(abs || "").trim();
                        if (!p || tried.has(p))
                            continue;
                        tried.add(p);
                        try {
                            if (node_fs_1.default.existsSync(p))
                                return [2 /*return*/, p];
                        }
                        catch (_f) {
                            /* continue */
                        }
                    }
                    return [2 /*return*/, null];
            }
        });
    });
}
/**
 * 探测结果缓存。上传图片、确认结构化表单、真正开始生成会连续查询状态；
 * 45 秒会导致用户填写表单后再次扫描全部 CLI。设置变更会主动失效缓存，
 * 因此这里保留 5 分钟既能及时响应配置变化，也能避开重复的模型/登录探测。
 */
var DETECT_TTL_MS = 5 * 60000;
var detectCache = null;
var detectInflight = null;
var selectedCache = new Map();
var selectedInflight = new Map();
function invalidateDetectCache() {
    detectCache = null;
    detectInflight = null;
    selectedCache.clear();
    selectedInflight.clear();
}
/**
 * 扫描本机 AI 智能体 CLI（软件跑在哪台电脑，就扫哪台的 PATH）。
 * @param force 强制重新探测（改设置 / 切模型后用）
 */
function detectInstalledAgents() {
    return __awaiter(this, arguments, void 0, function (force, onlyAgent) {
        var cached, inflight, run;
        var _this = this;
        if (force === void 0) { force = false; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!force && detectCache && Date.now() - detectCache.at < DETECT_TTL_MS) {
                        return [2 /*return*/, detectCache.value];
                    }
                    if (!force && onlyAgent) {
                        cached = selectedCache.get(onlyAgent);
                        if (cached && Date.now() - cached.at < DETECT_TTL_MS)
                            return [2 /*return*/, cached.value];
                        inflight = selectedInflight.get(onlyAgent);
                        if (inflight)
                            return [2 /*return*/, inflight];
                    }
                    if (!force && !onlyAgent && detectInflight)
                        return [2 /*return*/, detectInflight];
                    run = (function () { return __awaiter(_this, void 0, void 0, function () {
                        var settings, env, detected, results;
                        var _this = this;
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0:
                                    settings = (0, settings_js_1.loadAgentSettings)();
                                    env = (0, localPath_js_1.getLocalAgentEnv)();
                                    return [4 /*yield*/, Promise.all(LABELS.filter(function (item) { return !onlyAgent || item.id === onlyAgent; }).map(function (item) { return __awaiter(_this, void 0, void 0, function () {
                                            var cfg, resolved, preflightModelInfo, modelInfo, _a, preferred, currentModel;
                                            var _b;
                                            return __generator(this, function (_c) {
                                                switch (_c.label) {
                                                    case 0:
                                                        if (process.env.PM_MOBILE_AI_EXECUTOR === '1' && item.id === 'hermes')
                                                            return [2 /*return*/, { id: item.id, label: '小P', available: true, path: 'platform-xiaop', command: 'platform-xiaop', hint: '平台隔离小P', currentModel: null, provider: 'xiaop', models: [], authOk: true, authHint: '', visionCapable: false, visionHint: '请使用文字需求' }];
                                                        cfg = settings[item.id];
                                                        resolved = null;
                                                        preflightModelInfo = null;
                                                        if (!(0, apiProviders_js_1.isApiProvider)(item.id)) return [3 /*break*/, 2];
                                                        return [4 /*yield*/, (0, models_js_1.probeAgentModels)(item.id, item.id + "-api")];
                                                    case 1:
                                                        // 原生 API 智能体不依赖本机 CLI；一次探测同时用于可用性与模型信息，
                                                        // 避免上传图片时重复访问一次远端 API。
                                                        preflightModelInfo = _c.sent();
                                                        resolved = preflightModelInfo.authOk ? item.id + "-api" : null;
                                                        return [3 /*break*/, 6];
                                                    case 2:
                                                        if (!(item.id === "cursor")) return [3 /*break*/, 4];
                                                        return [4 /*yield*/, resolveCommandPath(cfg.command, env.PATH || "", ["agent", "cursor-agent"], (0, localPath_js_1.findCursorAgentBinaries)())];
                                                    case 3:
                                                        resolved = _c.sent();
                                                        return [3 /*break*/, 6];
                                                    case 4: return [4 /*yield*/, resolveCommandPath(cfg.command, env.PATH || "", item.id === "codex" ? ["codex", "codex.cmd", "codex.exe"] : [], item.id === "harness" && cfg.command === "dsh" ? (0, harness_js_1.findCachedHarness)() : [])];
                                                    case 5:
                                                        resolved = _c.sent();
                                                        _c.label = 6;
                                                    case 6:
                                                        modelInfo = {
                                                            currentModel: null,
                                                            provider: null,
                                                            models: [],
                                                            authOk: null,
                                                            authHint: item.hint,
                                                            visionCapable: false,
                                                            visionHint: "该 Agent 尚未接入图片输入",
                                                        };
                                                        if (!preflightModelInfo) return [3 /*break*/, 7];
                                                        modelInfo = preflightModelInfo;
                                                        return [3 /*break*/, 11];
                                                    case 7:
                                                        if (!resolved) return [3 /*break*/, 11];
                                                        _c.label = 8;
                                                    case 8:
                                                        _c.trys.push([8, 10, , 11]);
                                                        return [4 /*yield*/, (0, models_js_1.probeAgentModels)(item.id, resolved)];
                                                    case 9:
                                                        modelInfo = _c.sent();
                                                        return [3 /*break*/, 11];
                                                    case 10:
                                                        _a = _c.sent();
                                                        return [3 /*break*/, 11];
                                                    case 11:
                                                        preferred = (cfg.model || "").trim();
                                                        currentModel = preferred || modelInfo.currentModel || ((_b = modelInfo.models[0]) === null || _b === void 0 ? void 0 : _b.id) || null;
                                                        return [2 /*return*/, {
                                                                id: item.id,
                                                                label: item.label,
                                                                available: Boolean(resolved),
                                                                path: resolved,
                                                                command: cfg.command,
                                                                hint: item.hint,
                                                                currentModel: currentModel,
                                                                provider: modelInfo.provider,
                                                                models: modelInfo.models,
                                                                authOk: (0, apiProviders_js_1.isApiProvider)(item.id)
                                                                    ? modelInfo.authOk
                                                                    : resolved
                                                                        ? modelInfo.authOk
                                                                        : false,
                                                                authHint: (0, apiProviders_js_1.isApiProvider)(item.id)
                                                                    ? modelInfo.authHint
                                                                    : resolved
                                                                        ? modelInfo.authHint
                                                                        : item.hint,
                                                                visionCapable: Boolean(modelInfo.visionCapable),
                                                                visionHint: modelInfo.visionHint,
                                                            }];
                                                }
                                            });
                                        }); }))];
                                case 1:
                                    detected = _a.sent();
                                    results = __spreadArray(__spreadArray([], detected, true), [{
                                            id: "demo",
                                            label: "演示模式",
                                            available: true,
                                            path: null,
                                            command: "demo",
                                            hint: "不调用本机 Agent，用内置模板生成，方便无 CLI 时体验",
                                            currentModel: null,
                                            provider: null,
                                            models: [],
                                            authOk: true,
                                            authHint: "本地模板，无需登录",
                                            visionCapable: false,
                                            visionHint: "演示模式不能识别用户上传图片",
                                        }], false);
                                    if (onlyAgent) {
                                        selectedCache.set(onlyAgent, { at: Date.now(), value: results });
                                        // A subsequent cached full-status read must not restore an older catalog.
                                        if (detectCache)
                                            detectCache.value = detectCache.value.map(function (item) { return item.id === onlyAgent ? results.find(function (next) { return next.id === onlyAgent; }) || item : item; });
                                    }
                                    else
                                        detectCache = { at: Date.now(), value: results };
                                    return [2 /*return*/, results];
                            }
                        });
                    }); })();
                    if (onlyAgent)
                        selectedInflight.set(onlyAgent, run);
                    else
                        detectInflight = run;
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, , 3, 4]);
                    return [4 /*yield*/, run];
                case 2: return [2 /*return*/, _a.sent()];
                case 3:
                    if (onlyAgent) {
                        if (selectedInflight.get(onlyAgent) === run)
                            selectedInflight.delete(onlyAgent);
                    }
                    else if (detectInflight === run)
                        detectInflight = null;
                    return [7 /*endfinally*/];
                case 4: return [2 /*return*/];
            }
        });
    });
}
function getAgentRuntimeBanner() {
    return (0, localPath_js_1.getLocalRuntimeInfo)();
}
function detectAgents() {
    return __awaiter(this, arguments, void 0, function (force, onlyAgent) {
        var local, _a, req, status, _b, configured, catalog, currentModel;
        if (force === void 0) { force = false; }
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if (!(onlyAgent === 'xiaop')) return [3 /*break*/, 1];
                    _a = [];
                    return [3 /*break*/, 3];
                case 1: return [4 /*yield*/, detectInstalledAgents(force, onlyAgent)];
                case 2:
                    _a = _c.sent();
                    _c.label = 3;
                case 3:
                    local = _a;
                    if (onlyAgent && onlyAgent !== 'xiaop')
                        return [2 /*return*/, local];
                    req = (0, xiaopAgentContext_js_1.currentXiaopAgentRequest)();
                    if (!req) return [3 /*break*/, 6];
                    return [4 /*yield*/, Promise.resolve().then(function () { return require('../xiaopTransport.js'); })];
                case 4: return [4 /*yield*/, (_c.sent()).xiaopServiceStatus(req)];
                case 5:
                    _b = _c.sent();
                    return [3 /*break*/, 7];
                case 6:
                    _b = { configured: false, message: '请登录云端账号后使用小P' };
                    _c.label = 7;
                case 7:
                    status = _b;
                    configured = status.configured === true;
                    catalog = 'models' in status && Array.isArray(status.models) ? (0, xiaopModels_js_1.visibleXiaopModels)(status.models) : [];
                    currentModel = (0, xiaopModels_js_1.selectedXiaopModel)(catalog, '', 'defaultModel' in status ? String(status.defaultModel || '') : '') || null;
                    return [2 /*return*/, __spreadArray(__spreadArray([], local, true), [{ id: 'xiaop', label: 'PM Design官方', available: configured, path: null, command: '', hint: status.message || '使用当前账号的云端小P', currentModel: currentModel, provider: 'xiaop', models: catalog.map(function (model) { return ({ id: model.id, label: model.name }); }), authOk: configured, authHint: status.message || '', visionCapable: false, visionHint: '当前修改入口请使用文字说明' }], false)];
            }
        });
    });
}
