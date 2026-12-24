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
exports.XiaopServiceError = void 0;
exports.xiaopFailure = xiaopFailure;
exports.xiaopFailureFromCode = xiaopFailureFromCode;
var xiaopContext_js_1 = require("../../shared/xiaopContext.js");
/** Stable public diagnostics; never forward raw upstream bodies, URLs or credentials. */
function xiaopFailure(error, aborted) {
    if (aborted === void 0) { aborted = false; }
    if (error instanceof XiaopServiceError) {
        var failure = xiaopFailureFromCode(error.code);
        if (failure)
            return failure;
    }
    var message = error instanceof Error ? error.message : '';
    if (aborted || /TimeoutError|AbortError/.test(error instanceof Error ? error.name : ''))
        return { code: 'TIMEOUT', message: '小P回复超时或已停止，请缩小本次生成范围后重试。' };
    if ((0, xiaopContext_js_1.isXiaopContextError)(message))
        return { code: 'CONTEXT_LIMIT', message: xiaopContext_js_1.XIAOP_CONTEXT_EXCEEDED };
    if (/登录|HTTP 401/.test(message))
        return { code: 'LOGIN', message: '云端登录已过期，请重新登录后重试。' };
    if (/鉴权/.test(message))
        return { code: 'UPSTREAM_AUTH', message: '小P云端服务鉴权失败，请联系管理员。' };
    if (/尚未配置|配置无效/.test(message))
        return { code: 'CONFIG', message: '小P服务配置不可用，请联系管理员。' };
    if (/429|繁忙|正在回复/.test(message))
        return { code: 'BUSY', message: '小P云端服务繁忙，请稍后重试。' };
    if (/长度|过长|超出上下文|HTTP 413/.test(message))
        return { code: 'LIMIT', message: '本次内容超过服务限制，请新建对话或分步生成。' };
    if (/不完整|提前中断|连接中断|格式|工具调用无效|未返回流式|响应无效/.test(message))
        return { code: 'PROTOCOL', message: '云端回复不完整或格式异常，请重试；已展示的草稿仍保留。' };
    if (/HTTP 5\d\d|fetch failed|网络|连接失败|ECONN|ENOTFOUND/.test(message))
        return { code: 'CONNECTION', message: '小P云端连接失败，请检查网络后重试。' };
    return { code: 'GENERATION', message: '云端生成未完成，请重试；如再次失败，请提供错误编号。' };
}
function xiaopFailureFromCode(code) {
    var messages = { VALIDATION: '原型修复后仍未通过校验，已停止重复生成，请查看执行记录中的具体问题。', CONTEXT_LIMIT: xiaopContext_js_1.XIAOP_CONTEXT_EXCEEDED, TIMEOUT: '小P回复超时或已停止，请缩小本次生成范围后重试。', LOGIN: '云端登录已过期，请重新登录后重试。', UPSTREAM_AUTH: '小P云端服务鉴权失败，请联系管理员。', CONFIG: '小P服务配置不可用，请联系管理员。', BUSY: '小P云端服务繁忙，请稍后重试。', LIMIT: '本次内容超过服务限制，请新建对话或分步生成。', PROTOCOL: '云端回复不完整或格式异常，请重试；已展示的草稿仍保留。', CONNECTION: '小P云端连接失败，请检查网络后重试。', GENERATION: '云端生成未完成，请重试；如再次失败，请提供错误编号。' };
    return typeof code === 'string' && messages[code] ? { code: code, message: messages[code] } : null;
}
var XiaopServiceError = /** @class */ (function (_super) {
    __extends(XiaopServiceError, _super);
    function XiaopServiceError(code, message) {
        var _this = _super.call(this, message) || this;
        _this.code = code;
        return _this;
    }
    return XiaopServiceError;
}(Error));
exports.XiaopServiceError = XiaopServiceError;
