"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.estimateChatTokens = estimateChatTokens;
exports.chatContextBudget = chatContextBudget;
exports.fitChatText = fitChatText;
/** Conservative portable estimate, not a provider tokenizer or billed usage. */
function estimateChatTokens(text) {
    var units = 0;
    for (var _i = 0, text_1 = text; _i < text_1.length; _i++) {
        var char = text_1[_i];
        units += /[\u3400-\u9fff\uf900-\ufaff]/u.test(char) ? 1.5 : char.codePointAt(0) > 127 ? 1 : /\s/.test(char) ? .2 : /[a-zA-Z0-9]/.test(char) ? .34 : .6;
    }
    return Math.ceil(units);
}
function chatContextBudget(model, windows) {
    if (windows === void 0) { windows = {}; }
    var configured = windows[model];
    var valid = Number.isFinite(configured) && configured >= 8192 && configured <= 4000000;
    var contextWindowTokens = valid ? Math.floor(configured) : 32768;
    var reservedOutputTokens = Math.min(16384, Math.max(2048, Math.floor(contextWindowTokens * .25)));
    return { contextWindowTokens: contextWindowTokens, reservedOutputTokens: reservedOutputTokens, 
        // Space for provider envelopes, images and estimation error remains outside this text budget.
        inputBudgetTokens: Math.floor((contextWindowTokens - reservedOutputTokens) * .8), model: model, windowSource: valid ? 'configured' : 'conservative' };
}
/** Preserve both the introduction and the latest correction, with an explicit omission marker. */
function fitChatText(text, tokens) {
    if (estimateChatTokens(text) <= tokens)
        return text;
    var marker = '\n[中间内容已节选，不能视为完整原文]\n';
    if (tokens < estimateChatTokens(marker) + 4)
        return '';
    var low = 0, high = text.length;
    while (low < high) {
        var count = Math.ceil((low + high) / 2), head_1 = Math.ceil(count * .4);
        var candidate = text.slice(0, head_1) + marker + text.slice(-(count - head_1) || text.length);
        if (estimateChatTokens(candidate) <= tokens)
            low = count;
        else
            high = count - 1;
    }
    var head = Math.ceil(low * .4), tail = low - head;
    return text.slice(0, head) + marker + (tail ? text.slice(-tail) : '');
}
