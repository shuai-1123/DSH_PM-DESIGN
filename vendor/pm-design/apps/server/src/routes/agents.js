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
Object.defineProperty(exports, "__esModule", { value: true });
exports.agentsRouter = void 0;
var xiaopAgentContext_js_1 = require("../xiaopAgentContext.js");
var nativeSkills_js_1 = require("../nativeSkills.js");
var nativeSkillUses_js_1 = require("../nativeSkillUses.js");
var nativeSkillUses_js_2 = require("../nativeSkillUses.js");
var nativeSkills_js_2 = require("../nativeSkills.js");
var drawingChat_js_1 = require("./drawingChat.js");
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var apiProviders_js_2 = require("../agents/apiProviders.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var detect_js_1 = require("../agents/detect.js");
var models_js_1 = require("../agents/models.js");
var deepseek_js_1 = require("../agents/deepseek.js");
var secrets_js_1 = require("../agents/secrets.js");
var settings_js_1 = require("../agents/settings.js");
exports.agentsRouter = (0, express_1.Router)();
exports.agentsRouter.use(auth_js_1.authMiddleware);
exports.agentsRouter.use(xiaopAgentContext_js_1.xiaopAgentRequest);
exports.agentsRouter.get('/skills', function (req, res) { try {
    var uses_1 = (0, nativeSkillUses_js_2.nativeSkillUsesForUser)(req.user.id);
    res.json({ skills: (0, nativeSkills_js_2.listNativeSkills)().map(function (skill) { return (__assign(__assign({}, skill), { usages: uses_1.get(skill.id) || [] })); }) });
}
catch (_a) {
    res.status(500).json({ error: '无法读取本机 Skill，请重试' });
} });
exports.agentsRouter.get('/skills/:skillId/execution', function (req, res) { try {
    var kind = String(req.query.kind || '');
    (0, nativeSkillUses_js_1.assertNativeSkillUse)(req.user.id, req.params.skillId, kind);
    var skill = (0, nativeSkills_js_1.readNativeSkill)(req.params.skillId, String(req.query.agent || 'codex'));
    res.set('Cache-Control', 'no-store');
    res.json({ skill: { id: req.params.skillId, name: skill.name, kind: kind, content: skill.content } });
}
catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '本机 Skill 读取失败' });
} });
exports.agentsRouter.put('/skills/:skillId/usages', function (req, res) {
    var _a;
    try {
        var skill = (0, nativeSkills_js_2.listNativeSkills)().find(function (skill) { return skill.id === req.params.skillId; });
        if (!skill)
            return void res.status(404).json({ error: '本机 Skill 已移除，请刷新列表' });
        var usages = (0, nativeSkillUses_js_2.saveNativeSkillUses)(req.user.id, skill.id, (_a = req.body) === null || _a === void 0 ? void 0 : _a.usages);
        res.json({ skill: __assign(__assign({}, skill), { usages: usages }) });
    }
    catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : '用途保存失败' });
    }
});
exports.agentsRouter.post("/drawings/chat", (0, drawingChat_js_1.createDrawingChatHandler)());
exports.agentsRouter.get("/configuration", function (_req, res) {
    var settings = (0, settings_js_1.loadAgentSettings)();
    var runtime = (0, detect_js_1.getAgentRuntimeBanner)();
    var credentials = __assign({ deepseek: (0, deepseek_js_1.getDeepSeekCredentialSummary)() }, Object.fromEntries(Object.keys(apiProviders_js_1.ADDITIONAL_API_PROVIDERS).map(function (id) { return [id, (0, apiProviders_js_2.apiProviderSummary)(id)]; })));
    res.json({ settings: settings, runtime: runtime, credentials: credentials });
});
exports.agentsRouter.get("/status", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var selected, onlyAgent, agents, settings, runtime, credentials;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                selected = String(req.query.agent || "");
                onlyAgent = ["xiaop", "hermes", "deepseek", "kimi", "glm", "qwen", "codex", "cursor", "harness", "openclaw"].includes(selected) ? selected : undefined;
                return [4 /*yield*/, (0, detect_js_1.detectAgents)(req.query.force === "1", onlyAgent)];
            case 1:
                agents = _a.sent();
                settings = (0, settings_js_1.loadAgentSettings)();
                runtime = (0, detect_js_1.getAgentRuntimeBanner)();
                credentials = __assign({ deepseek: (0, deepseek_js_1.getDeepSeekCredentialSummary)() }, Object.fromEntries(Object.keys(apiProviders_js_1.ADDITIONAL_API_PROVIDERS).map(function (id) { return [id, (0, apiProviders_js_2.apiProviderSummary)(id)]; })));
                res.json({ agents: agents, settings: settings, runtime: runtime, credentials: credentials });
                return [2 /*return*/];
        }
    });
}); });
/** 统一保存 Agent 配置；密钥单独落盘且永不回传明文。 */
exports.agentsRouter.put("/configuration", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var body, input, next, credentialInput, _i, _a, id, value;
    var _b, _c;
    return __generator(this, function (_d) {
        body = req.body || {};
        input = body.settings || {};
        next = (0, settings_js_1.saveAgentSettings)({
            defaultAgent: input.defaultAgent,
            hermes: input.hermes,
            deepseek: input.deepseek,
            kimi: input.kimi, glm: input.glm, qwen: input.qwen,
            codex: input.codex,
            harness: input.harness,
            cursor: input.cursor,
            openclaw: input.openclaw,
        });
        credentialInput = ((_b = body.credentials) === null || _b === void 0 ? void 0 : _b.deepseek) || {};
        (0, secrets_js_1.updateStoredDeepSeekSecret)({
            apiKey: typeof credentialInput.apiKey === "string"
                ? credentialInput.apiKey
                : undefined,
            baseUrl: typeof credentialInput.baseUrl === "string"
                ? credentialInput.baseUrl
                : undefined,
            clearApiKey: credentialInput.clearApiKey === true,
        });
        for (_i = 0, _a = Object.keys(apiProviders_js_1.ADDITIONAL_API_PROVIDERS); _i < _a.length; _i++) {
            id = _a[_i];
            value = (_c = body.credentials) === null || _c === void 0 ? void 0 : _c[id];
            if (!value)
                continue;
            (0, secrets_js_1.updateStoredApiSecret)(id, { apiKey: typeof value.apiKey === 'string' ? value.apiKey : undefined, baseUrl: typeof value.baseUrl === 'string' ? value.baseUrl : undefined, clearApiKey: value.clearApiKey === true });
        }
        (0, detect_js_1.invalidateDetectCache)();
        // Persist first; slow CLI login/model probes are refreshed independently by the UI.
        res.json({
            settings: next,
            agents: [],
            detectionPending: true,
            credentials: __assign({ deepseek: (0, deepseek_js_1.getDeepSeekCredentialSummary)() }, Object.fromEntries(Object.keys(apiProviders_js_1.ADDITIONAL_API_PROVIDERS).map(function (id) { return [id, (0, apiProviders_js_2.apiProviderSummary)(id)]; }))),
            message: "Agent 配置已保存",
        });
        return [2 /*return*/];
    });
}); });
exports.agentsRouter.put("/settings", function (req, res) {
    var body = req.body || {};
    var next = (0, settings_js_1.saveAgentSettings)({
        defaultAgent: body.defaultAgent,
        hermes: body.hermes,
        deepseek: body.deepseek,
        kimi: body.kimi, glm: body.glm, qwen: body.qwen,
        codex: body.codex,
        harness: body.harness,
        cursor: body.cursor,
        openclaw: body.openclaw,
        lastError: body.lastError === "" ? "" : undefined,
    });
    (0, detect_js_1.invalidateDetectCache)();
    res.json({ settings: next });
});
/** 切换默认 Agent 和/或某个 CLI 的模型 */
exports.agentsRouter.put("/selection", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var body, patch, agent, model, applyToCli, settings, onlySwitchDefault, cliMessage, result, agents;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                body = req.body || {};
                patch = {};
                if (body.defaultAgent) {
                    patch.defaultAgent = String(body.defaultAgent);
                }
                agent = String(body.agent || "");
                model = body.model != null ? String(body.model).trim() : undefined;
                applyToCli = Boolean(body.applyToCli);
                if (agent === "hermes" ||
                    agent === "deepseek" || agent === "kimi" || agent === "glm" || agent === "qwen" ||
                    agent === "codex" ||
                    agent === "harness" || agent === "cursor" ||
                    agent === "openclaw") {
                    if (model !== undefined) {
                        patch[agent] = __assign(__assign({}, (0, settings_js_1.loadAgentSettings)()[agent]), { model: model });
                    }
                }
                settings = (0, settings_js_1.saveAgentSettings)(patch);
                onlySwitchDefault = Boolean(body.defaultAgent) &&
                    !agent &&
                    model === undefined &&
                    !applyToCli;
                if (onlySwitchDefault) {
                    return [2 /*return*/, res.json({ settings: settings, message: "已设为默认智能体" })];
                }
                (0, detect_js_1.invalidateDetectCache)();
                cliMessage = "";
                if (!(applyToCli &&
                    model &&
                    (agent === "hermes" ||
                        agent === "deepseek" || agent === "kimi" || agent === "glm" || agent === "qwen" ||
                        agent === "codex" ||
                        agent === "harness" || agent === "cursor" ||
                        agent === "openclaw"))) return [3 /*break*/, 2];
                return [4 /*yield*/, (0, models_js_1.applyCliModel)(agent, settings[agent].command, model)];
            case 1:
                result = _a.sent();
                cliMessage = result.message;
                if (!result.ok) {
                    return [2 /*return*/, res.status(400).json({ error: result.message, settings: settings })];
                }
                _a.label = 2;
            case 2: return [4 /*yield*/, (0, detect_js_1.detectAgents)(true)];
            case 3:
                agents = _a.sent();
                res.json({ settings: settings, agents: agents, message: cliMessage || "已保存" });
                return [2 /*return*/];
        }
    });
}); });
