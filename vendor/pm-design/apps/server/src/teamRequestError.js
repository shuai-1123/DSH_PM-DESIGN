"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.teamRequestError = teamRequestError;
/** Report observed transport failures, never infer a firewall/configuration problem. */
function teamRequestError(cause, context) {
    var _a, _b, _c;
    var value = cause;
    if ((_a = context.callerSignal) === null || _a === void 0 ? void 0 : _a.aborted) {
        var error = new Error("团队请求已取消", { cause: cause });
        error.name = "AbortError";
        return error;
    }
    var timedOut = ((_b = context.signal) === null || _b === void 0 ? void 0 : _b.aborted) && ((_c = context.signal.reason) === null || _c === void 0 ? void 0 : _c.name) === "TimeoutError" || (value === null || value === void 0 ? void 0 : value.name) === "TimeoutError" || (value === null || value === void 0 ? void 0 : value.code) === "ETIMEDOUT";
    var code = timedOut ? "ETIMEDOUT" : (value === null || value === void 0 ? void 0 : value.code) || "TEAM_CONNECTION_FAILED";
    var message = timedOut ? "团队服务器响应超时，请稍后重试" :
        code === "ENOTFOUND" ? "无法解析团队服务器域名，请稍后重试或检查 DNS" :
            code === "EAI_AGAIN" ? "团队域名解析暂时失败，请稍后重试" :
                /CERT|TLS|SSL|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code) ? "团队服务器 HTTPS 证书校验失败，请联系管理员检查证书" :
                    code === "ECONNREFUSED" ? "团队服务器暂时拒绝连接，请稍后重试" :
                        code === "TEAM_RESPONSE_TOO_LARGE" ? "团队服务器返回的数据超过本次请求大小限制" :
                            "团队连接暂时中断，请稍后重试";
    if (!context.requestNotSent && !['GET', 'HEAD'].includes(context.method.toUpperCase()))
        message += "；尚未确认本次操作是否成功，请先核对正式版本";
    return Object.assign(new Error(message, { cause: cause }), { code: code, requestNotSent: context.requestNotSent });
}
