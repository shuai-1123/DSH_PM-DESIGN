"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.explainCodexFailure = explainCodexFailure;
/** stderr contains prompts and progress too. Only expose terminal failure lines. */
function explainCodexFailure(raw) {
    var lines = raw.replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
    var errors = lines.flatMap(function (line) {
        var _a, _b;
        try {
            var event_1 = JSON.parse(line);
            if (event_1.type === 'turn.failed' || event_1.type === 'error') {
                var message_1 = ((_a = event_1.error) === null || _a === void 0 ? void 0 : _a.message) || event_1.message;
                return typeof message_1 === 'string' && !/^Reconnecting\.\.\./i.test(message_1) ? [message_1] : [];
            }
        }
        catch ( /* Not a JSONL event. */_c) { /* Not a JSONL event. */ }
        var match = line.match(/^ERROR:\s*(.+)$/);
        if (!match || /^Reconnecting\.\.\./i.test(match[1]))
            return [];
        var message = match[1];
        try {
            var parsed = JSON.parse(message);
            message = parsed.detail || ((_b = parsed.error) === null || _b === void 0 ? void 0 : _b.message) || parsed.message || message;
        }
        catch ( /* Plain CLI error. */_d) { /* Plain CLI error. */ }
        return typeof message === 'string' ? [message] : [];
    });
    var failure = errors.at(-1);
    if (!failure)
        return 'Codex 任务执行失败，未取得明确的终止原因。请查看执行日志或重试。';
    var unsupported = failure.match(/['"]([^'"]+)['"] model is not supported when using Codex with a ChatGPT account/i);
    if (unsupported) {
        return "\u5F53\u524D ChatGPT \u767B\u5F55\u4E0D\u652F\u6301 Codex \u6A21\u578B\u300C".concat(unsupported[1], "\u300D\u3002\u8BF7\u5728 Agent \u8BBE\u7F6E\u4E2D\u9009\u62E9\u201C\u8DDF\u968F\u9ED8\u8BA4\u914D\u7F6E\u201D\u6216\u5F53\u524D\u8D26\u53F7\u53EF\u7528\u7684\u6A21\u578B\u540E\u91CD\u8BD5\u3002");
    }
    return "Codex \u6267\u884C\u5931\u8D25\uFF1A".concat(failure.slice(0, 1000));
}
