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
exports.TENCENT_MODELS = exports.TENCENT_BASE = void 0;
exports.inferenceConfig = inferenceConfig;
exports.providerStatus = providerStatus;
exports.xiaopIntentModel = xiaopIntentModel;
exports.xiaopPrototypeModel = xiaopPrototypeModel;
exports.xiaopReasoningEffort = xiaopReasoningEffort;
exports.xiaopChatModel = xiaopChatModel;
var xiaopModels_js_1 = require("../../shared/xiaopModels.js");
var hermesCloud_js_1 = require("./hermesCloud.js");
exports.TENCENT_BASE = 'https://tokenhub.tencentmaas.com/plan/v3';
// Tencent general Token Plan catalog, verified 2026-11-14. Routing aliases remain accepted for existing configurations.
exports.TENCENT_MODELS = [
    ['tc-code-latest', 'Auto'], ['deepseek-v4.1-flash-1017', 'DeepSeek V4.1 Flash 1017'], ['deepseek-v4-pro-0813', 'DeepSeek V4 Pro 0813'], ['deepseek/deepseek-flash', 'DeepSeek V4.1 Flash · 原厂'], ['hy4', 'Hy4'], ['hy4-preview', 'Hy4 Preview'], ['minimax-m3', 'MiniMax M3'], ['minimax-m-3-0', 'MiniMax M3 · 别名'], ['glm-5.3', 'GLM 5.3'], ['glm-5-3', 'GLM 5.3 · 别名'], ['glm-5.3-flash', 'GLM 5.3 Flash'], ['kimi-k2.7-code', 'Kimi K2.7 Code'], ['kimi-k3', 'Kimi K3'], ['mimo-v2.6-flash', 'MiMo V2.6 Flash'], ['glm-5.2', 'GLM 5.2'], ['glm-5-2', 'GLM 5.2 · 别名'], ['minimax-m2.7', 'MiniMax M2.7 · 11月17日下线'], ['minimax-m-2-7', 'MiniMax M2.7 · 别名 · 11月17日下线'], ['deepseek-v4-flash-202605', 'DeepSeek V4 Flash'], ['deepseek/deepseek-v4-flash-0731', 'DeepSeek V4 Flash 0731 · 原厂'], ['deepseek/deepseek-v4-flash', 'DeepSeek V4 Flash · 原厂'], ['deepseek-v4-pro-202606', 'DeepSeek V4 Pro'], ['deepseek/deepseek-v4-pro-0813', 'DeepSeek V4 Pro 0813 · 原厂'], ['deepseek/deepseek-v4-pro', 'DeepSeek V4 Pro · 原厂'],
].map(function (_a) {
    var id = _a[0], name = _a[1];
    return ({ id: id, name: name });
});
/** Hermes owns the upstream credentials. Only public model metadata is exposed here. */
function inferenceConfig(selected) {
    var config = (0, hermesCloud_js_1.hermesCloudConfig)();
    if (config.modelProvider !== 'tencent')
        return config;
    var model = selected === undefined || selected === '' ? config.model : selected;
    if (typeof model !== 'string' || !exports.TENCENT_MODELS.some(function (m) { return m.id === model; }))
        throw new Error('所选模型已不可用，请刷新模型列表');
    return __assign(__assign({}, config), { model: model });
}
function providerStatus() { try {
    var config = inferenceConfig();
    return { configured: config.isolationPolicy === 'stateless-tools-off-v1', provider: 'hermes', modelProvider: config.modelProvider, defaultModel: config.model, models: config.modelProvider === 'tencent' ? (0, xiaopModels_js_1.visibleXiaopModels)(exports.TENCENT_MODELS) : [] };
}
catch (_a) {
    return { configured: false, provider: 'hermes', defaultModel: '', models: [] };
} }
/** Intent routing is bounded separately and can use a deployment-selected lightweight model. */
function xiaopIntentModel(selected) {
    if (process.env.PM_XIAOP_INTENT_MODEL)
        return process.env.PM_XIAOP_INTENT_MODEL;
    try {
        if (inferenceConfig().modelProvider === 'tencent')
            return 'deepseek-v4.1-flash-1017';
    }
    catch ( /* Desktop proxy delegates model choice to the gateway. */_a) { /* Desktop proxy delegates model choice to the gateway. */ }
    return selected;
}
/** Auto prioritizes first output for prototypes; explicit model choices remain intact. */
function xiaopPrototypeModel(selected) {
    return selected === 'tc-code-latest' ? process.env.PM_XIAOP_FAST_PROTOTYPE_MODEL || 'deepseek-v4.1-flash-1017' : selected;
}
/** Ordinary chat starts the answer directly; document analysis and reviews retain bounded reasoning. */
function xiaopReasoningEffort(path, body) {
    var _a;
    if (path === '/intent' || body.reviewAgent)
        return 'low';
    return ((_a = body.selection) === null || _a === void 0 ? void 0 : _a.mode) && body.selection.mode !== 'chat' && body.selection.mode !== 'prototype' ? 'low' : 'none';
}
/** Auto is a latency-oriented choice across Xiaop chat, not an opaque upstream reasoning alias. */
function xiaopChatModel(selected) {
    return selected === 'tc-code-latest' ? process.env.PM_XIAOP_FAST_CHAT_MODEL || 'deepseek-v4.1-flash-1017' : selected;
}
