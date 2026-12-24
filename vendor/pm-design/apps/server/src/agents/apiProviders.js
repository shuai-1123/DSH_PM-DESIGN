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
exports.apiProviderConfig = apiProviderConfig;
exports.apiProviderSummary = apiProviderSummary;
exports.apiProviderParameters = apiProviderParameters;
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var secrets_js_1 = require("./secrets.js");
function apiProviderConfig(id) {
    var definition = apiProviders_js_1.ADDITIONAL_API_PROVIDERS[id], stored = (0, secrets_js_1.getStoredApiSecret)(id);
    var environment = definition.envKeys.map(function (key) { return String(process.env[key] || '').trim(); }).find(Boolean) || '';
    return { label: definition.label, apiKey: stored.apiKey || environment, baseUrl: (stored.baseUrl || String(process.env[definition.envBase] || '').trim() || definition.baseUrl).replace(/\/+$/, ''), model: String(process.env[definition.envModel] || '').trim() || definition.models[0].id, models: definition.models };
}
function apiProviderSummary(id) {
    var config = apiProviderConfig(id), stored = (0, secrets_js_1.getStoredApiSecret)(id);
    return { hasApiKey: Boolean(config.apiKey), hasStoredApiKey: Boolean(stored.apiKey), source: stored.apiKey ? 'agent-menu' : config.apiKey ? 'environment' : 'none', baseUrl: config.baseUrl };
}
function apiProviderParameters(id, model, fast, reasoningMode) {
    // A user choice takes precedence over automatic fast-edit heuristics.
    fast = reasoningMode ? reasoningMode === "light" : fast;
    if (id === 'qwen')
        return __assign({ max_tokens: 16384 }, (/^(qwen-plus|qwen-flash|qwen3(?:\.\d+)?-(?:max|plus|flash|\d+b)(?:-|$))/.test(model) ? { enable_thinking: !fast } : {}));
    // GLM 默认/轻量关闭思考：开启时常见把整份 HTML 写进 reasoning_content，正文为空、界面一直“思考中”。
    if (id === 'glm')
        return __assign({ max_tokens: 16384 }, (/^glm-(4\.[567]|5)/.test(model) ? { thinking: { type: fast || reasoningMode !== 'full' ? 'disabled' : 'enabled' } } : {}));
    // K3.1 always reasons; it rejects the K2 thinking switch.
    if (/^kimi-k3(?:[.-]|$)/.test(model))
        return { max_completion_tokens: 32768, reasoning_effort: reasoningMode === 'full' ? 'high' : 'low' };
    if (/^kimi-k2\.6/.test(model))
        return { max_tokens: 32768, thinking: { type: reasoningMode === 'full' ? 'enabled' : 'disabled' } };
    return { max_tokens: 16384 };
}
