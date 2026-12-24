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
exports.updateStoredDeepSeekSecret = exports.getStoredDeepSeekSecret = void 0;
exports.getStoredApiSecret = getStoredApiSecret;
exports.updateStoredApiSecret = updateStoredApiSecret;
var node_fs_1 = require("node:fs");
var config_js_1 = require("../config.js");
function loadSecrets() {
    try {
        if (!node_fs_1.default.existsSync(config_js_1.AGENT_SECRETS_PATH))
            return {};
        return JSON.parse(node_fs_1.default.readFileSync(config_js_1.AGENT_SECRETS_PATH, "utf8"));
    }
    catch (_a) {
        return {};
    }
}
function saveSecrets(next) {
    node_fs_1.default.mkdirSync(config_js_1.DATA_DIR, { recursive: true });
    node_fs_1.default.writeFileSync(config_js_1.AGENT_SECRETS_PATH, JSON.stringify(next, null, 2), {
        mode: 384,
    });
    try {
        node_fs_1.default.chmodSync(config_js_1.AGENT_SECRETS_PATH, 384);
    }
    catch (_a) {
        /* Windows 等环境可能不支持 chmod */
    }
}
function getStoredApiSecret(provider) {
    var value = loadSecrets()[provider] || {};
    return {
        apiKey: String(value.apiKey || "").trim(),
        baseUrl: String(value.baseUrl || "").trim(),
    };
}
function updateStoredApiSecret(provider, patch) {
    var _a;
    var current = loadSecrets();
    var deepseek = __assign({}, (current[provider] || {}));
    if (patch.clearApiKey)
        delete deepseek.apiKey;
    else if (patch.apiKey !== undefined && patch.apiKey.trim()) {
        deepseek.apiKey = patch.apiKey.trim();
    }
    if (patch.baseUrl !== undefined) {
        var baseUrl = patch.baseUrl.trim().replace(/\/+$/, "");
        if (baseUrl)
            deepseek.baseUrl = baseUrl;
        else
            delete deepseek.baseUrl;
    }
    var next = __assign(__assign({}, current), (_a = {}, _a[provider] = deepseek, _a));
    saveSecrets(next);
    return getStoredApiSecret(provider);
}
var getStoredDeepSeekSecret = function () { return getStoredApiSecret('deepseek'); };
exports.getStoredDeepSeekSecret = getStoredDeepSeekSecret;
var updateStoredDeepSeekSecret = function (patch) { return updateStoredApiSecret('deepseek', patch); };
exports.updateStoredDeepSeekSecret = updateStoredDeepSeekSecret;
