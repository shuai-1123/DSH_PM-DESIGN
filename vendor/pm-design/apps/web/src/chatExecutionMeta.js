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
exports.stripChatExecutionMeta = stripChatExecutionMeta;
exports.readChatExecutionMeta = readChatExecutionMeta;
exports.writeChatExecutionMeta = writeChatExecutionMeta;
exports.chatMessageSource = chatMessageSource;
var nativeOutput_1 = require("../../shared/nativeOutput");
var marker = /<!--pm-execution:([^\r\n]*?)-->/g;
function stripChatExecutionMeta(text) { return text.replace(marker, '').trim(); }
function readChatExecutionMeta(text) {
    var _a;
    var matches = __spreadArray([], text.matchAll(marker), true);
    try {
        var value = JSON.parse(decodeURIComponent(((_a = matches.at(-1)) === null || _a === void 0 ? void 0 : _a[1]) || ''));
        if (!Number.isFinite(value.elapsedMs) || value.elapsedMs < 0 || !Array.isArray(value.tools))
            return null;
        return __assign(__assign(__assign(__assign(__assign(__assign(__assign({}, (value.nativeOutput === true ? { nativeOutput: true, nativeEvents: (0, nativeOutput_1.readNativeOutput)(value.nativeEvents) } : {})), (typeof value.agent === 'string' && value.agent ? { agent: value.agent.slice(0, 100) } : {})), (typeof value.model === 'string' && value.model ? { model: value.model.slice(0, 200) } : {})), (Array.isArray(value.savedDocs) ? { savedDocs: __spreadArray([], new Set(value.savedDocs.filter(function (type) { return ['requirements', 'prd', 'prototype'].includes(String(type)); })), true) } : {})), (typeof value.reasoning === 'string' && value.reasoning ? { reasoning: value.reasoning.slice(-24000) } : {})), (typeof value.messages === 'string' && value.messages ? { messages: value.messages.slice(-24000) } : {})), { elapsedMs: value.elapsedMs, tools: value.tools.filter(function (t) { return t && typeof t.id === 'string' && typeof t.title === 'string' && ['pending', 'running', 'completed', 'failed'].includes(t.status); }).slice(-60) });
    }
    catch (_b) {
        return null;
    }
}
function writeChatExecutionMeta(text, meta) {
    return stripChatExecutionMeta(text) + '\n\n<!--pm-execution:' + encodeURIComponent(JSON.stringify(meta)) + '-->';
}
/** No current composer selection is accepted: history identity is immutable. */
function chatMessageSource(message) {
    var meta = readChatExecutionMeta(message.content);
    return { agent: (meta === null || meta === void 0 ? void 0 : meta.agent) || message.agent || '', model: (meta === null || meta === void 0 ? void 0 : meta.model) || message.model || '' };
}
