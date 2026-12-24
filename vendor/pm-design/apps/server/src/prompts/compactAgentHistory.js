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
exports.compactAgentHistory = compactAgentHistory;
/** Keep conversation and decisions; omit old document payloads only when a current source exists. */
function compactAgentHistory(history, docs, request) {
    var compareHistory = /旧版|上[一个]?版|历史|之前|对比|比较|回滚|恢复|撤销|previous|compare|rollback|restore/i.test(request);
    return history.map(function (message) {
        var content = message.content.replace(/<!--pm-execution:[^\r\n]*?-->/g, '');
        if (!compareHistory && message.role === 'assistant') {
            content = content.replace(/<artifact\b([^>]*)>[\s\S]*?<\/artifact\s*>/gi, function (block, attributes) {
                var _a, _b;
                var type = (_a = attributes.match(/\btype\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
                if (type && ['requirements', 'prd', 'prototype'].includes(type) && ((_b = docs === null || docs === void 0 ? void 0 : docs[type]) === null || _b === void 0 ? void 0 : _b.trim()))
                    return '[历史 ' + type + ' 正文省略；以本轮正式文档或授权源码为准]';
                return block;
            });
        }
        return __assign(__assign({}, message), { content: content.trim() });
    });
}
