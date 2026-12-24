"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.browserChatScope = browserChatScope;
exports.isConnectedBrowserTask = isConnectedBrowserTask;
function browserChatScope(projectId, threadId) { return JSON.stringify([String(projectId || ''), String(threadId || '')]); }
/** Explicit browser instructions can run directly even while the composer shows the document workflow. */
function isConnectedBrowserTask(message, connected) {
    return connected && /(网页|浏览器|标签页|\bEdge\b|\bChrome\b)/i.test(message) && !/(生成|保存|新建|创建|修改|更新)[\s\S]{0,30}(PRD|需求分析|原型|正式文档)/i.test(message);
}
