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
exports.generationExecutionPlan = generationExecutionPlan;
var apiProviders_js_1 = require("../../shared/apiProviders.js");
function generationExecutionPlan(input) {
    var complexity = input.aiComplexity || 'standard';
    var model = input.configuredModel;
    if (input.automatic && input.aiComplexity) {
        var provider = input.agent;
        if (provider === 'deepseek')
            model = complexity === 'high' ? 'deepseek-v4-pro' : 'deepseek-v4-flash';
        if (provider === 'qwen')
            model = apiProviders_js_1.ADDITIONAL_API_PROVIDERS.qwen.models[complexity === 'light' ? 1 : complexity === 'high' ? 2 : 0].id;
        if (provider === 'glm')
            model = apiProviders_js_1.ADDITIONAL_API_PROVIDERS.glm.models[complexity === 'light' ? 1 : 0].id;
        // Preserve a configured Kimi model; speed variants need account-specific availability.
    }
    return { complexity: complexity, model: model, scopes: __spreadArray([], new Set(input.scopes), true), protocol: input.mode === 'free' ? 'html' : 'pages/blocks JSON', preserveOtherPages: input.hasBase, parallelism: input.mode === 'components' && !input.hasBase && input.scopes.length > 1 && ['deepseek', 'kimi', 'qwen', 'glm', 'demo'].includes(input.agent) ? 2 : 1 };
}
