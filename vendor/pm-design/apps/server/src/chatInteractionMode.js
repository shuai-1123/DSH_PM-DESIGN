"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseChatInteractionMode = parseChatInteractionMode;
exports.shouldForceModifyForm = shouldForceModifyForm;
exports.shouldForceDiscoveryForm = shouldForceDiscoveryForm;
exports.shouldInferChatIntent = shouldInferChatIntent;
exports.isReadOnlyChatMode = isReadOnlyChatMode;
/**
 * 新版工作室由用户显式选择对话模式。返回 null 时表示旧客户端，继续走
 * 既有意图识别兼容路径。
 * flow：对话页固定走结构化流程（discovery），不进修改/闲聊分流。
 */
function parseChatInteractionMode(value) {
    return value === "modify" || value === "chat" || value === "question" || value === "flow"
        ? value
        : null;
}
function shouldForceModifyForm(input) {
    return input.mode === "modify" && !input.commandMessage;
}
/** 对话页发普通消息：一律弹出「生成模式」结构化表单。 */
function shouldForceDiscoveryForm(input) {
    return input.mode === "flow" && !input.commandMessage;
}
function shouldInferChatIntent(mode) {
    return mode === null;
}
function isReadOnlyChatMode(mode) {
    return mode === "chat" || mode === "question";
}
