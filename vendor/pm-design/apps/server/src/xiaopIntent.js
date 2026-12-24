"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.XiaopIntentError = void 0;
exports.parseXiaopIntent = parseXiaopIntent;
exports.xiaopIntentFailure = xiaopIntentFailure;
var xiaopContext_js_1 = require("../../shared/xiaopContext.js");
var XiaopIntentError = /** @class */ (function (_super) {
    __extends(XiaopIntentError, _super);
    function XiaopIntentError() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    return XiaopIntentError;
}(Error));
exports.XiaopIntentError = XiaopIntentError;
var kinds = { requirements: 'analysis', prototype: 'prototype', prd: 'document', prd_review: 'review' };
/** Accept one JSON object, optionally fenced or surrounded by commentary; never infer an operation from prose. */
function parseXiaopIntent(content, drafts) {
    var candidates = [];
    for (var start = 0; start < content.length; start++) {
        if (content[start] !== '{')
            continue;
        var depth = 0, quoted = false, escaped = false, end = start;
        for (; end < content.length; end++) {
            var c = content[end];
            if (quoted) {
                if (escaped)
                    escaped = false;
                else if (c === '\\')
                    escaped = true;
                else if (c === '"')
                    quoted = false;
                continue;
            }
            if (c === '"')
                quoted = true;
            else if (c === '{')
                depth++;
            else if (c === '}' && --depth === 0)
                break;
        }
        if (depth !== 0)
            break;
        try {
            candidates.push(JSON.parse(content.slice(start, end + 1)));
        }
        catch ( /* invalid JSON is not executable intent */_a) { /* invalid JSON is not executable intent */ }
        start = end;
    }
    var matches = candidates.filter(function (v) { return v && ['chat', 'create', 'modify'].includes(v.action); });
    if (matches.length !== 1)
        throw new XiaopIntentError('AI 返回的意图格式异常，请重试；尚未开始生成或修改。');
    var value = matches[0];
    if (value.action === 'chat')
        return { action: 'chat', mode: 'chat', targetId: '' };
    if (value.action === 'modify') {
        var target = drafts.find(function (d) { return d.id === value.targetId; });
        // An unresolvable model target is not authority to edit another document.
        // Continue as conversation so ordinary reply edits work and real missing targets can be clarified.
        if (!target || !kinds[target.type])
            return { action: 'chat', mode: 'chat', targetId: '' };
        return { action: 'modify', mode: kinds[target.type], targetId: target.id };
    }
    if (!['analysis', 'prototype', 'document', 'review'].includes(value.mode))
        throw new XiaopIntentError('AI 未确认产物类型，请说明要生成原型、PRD、需求分析还是评审。');
    return { action: 'create', mode: value.mode, targetId: '' };
}
// Explicit public messages only. Never forward arbitrary upstream exceptions/configuration.
function xiaopIntentFailure(error, aborted) {
    if (aborted)
        return { status: 504, error: '意图识别超时，请稍后重试。' };
    if (error instanceof XiaopIntentError)
        return { status: 502, error: error.message };
    var message = error instanceof Error ? error.message : '';
    if ((0, xiaopContext_js_1.isXiaopContextError)(message))
        return { status: 400, error: xiaopContext_js_1.XIAOP_CONTEXT_EXCEEDED };
    if (/请重新登录|云端登录已过期/.test(message))
        return { status: 401, error: '云端登录已过期或尚未同步，请重新登录后使用小P。' };
    if (/尚未配置|配置无效/.test(message))
        return { status: 503, error: '小P服务尚未配置。旧版桌面端需要更新至支持云端网关的版本。' };
    if (/鉴权失败/.test(message))
        return { status: 503, error: '小P云端服务鉴权失败，请联系管理员。' };
    if (/HTTP 429|正在回复/.test(message))
        return { status: 429, error: '小P服务繁忙，请稍后重试。' };
    return { status: 502, error: '意图识别服务连接或响应异常，请检查网络后重试。' };
}
