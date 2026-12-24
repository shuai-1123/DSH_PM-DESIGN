"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.XIAOP_CONTEXT_EXCEEDED = exports.XIAOP_CONTEXT_LIMITS = void 0;
exports.measureXiaopContext = measureXiaopContext;
exports.isXiaopContextError = isXiaopContextError;
/** Request limits enforced by /xiaop/chat, not the upstream model's token window. */
exports.XIAOP_CONTEXT_LIMITS = { characters: 250000, messageCharacters: 100000, messages: 60 };
exports.XIAOP_CONTEXT_EXCEEDED = '上下文已超出上限，请缩短本次输入，或新建对话并补充必要背景后继续。';
function measureXiaopContext(messages) {
    var characters = messages.length ? JSON.stringify(messages).length : 0;
    var longest = messages.reduce(function (max, m) { return Math.max(max, m.content.length); }, 0);
    var ratio = Math.max(characters / exports.XIAOP_CONTEXT_LIMITS.characters, longest / exports.XIAOP_CONTEXT_LIMITS.messageCharacters, messages.length / exports.XIAOP_CONTEXT_LIMITS.messages);
    return { characters: characters, messageCount: messages.length, percent: Math.ceil(ratio * 100), exceeded: ratio > 1, nearLimit: ratio >= .8 };
}
function isXiaopContextError(value) {
    var message = typeof value === 'string' ? value : JSON.stringify(value !== null && value !== void 0 ? value : '');
    return /context_length_exceeded|context_window_exceeded|maximum context length|context (?:window|length).*(?:exceed|limit)|(?:超出|超过).*上下文|上下文.*(?:超出|超过|不足)|prompt is too long|input token.*exceed/i.test(message);
}
