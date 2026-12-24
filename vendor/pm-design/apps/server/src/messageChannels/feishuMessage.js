"use strict";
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
exports.feishuMessageText = feishuMessageText;
// Feishu may send pasted/formatted text as a post instead of a text message.
function feishuMessageText(message) {
    var value;
    try {
        value = JSON.parse(message.content || '{}');
    }
    catch (_a) {
        return '';
    }
    if (message.message_type === 'text')
        return typeof value.text === 'string' ? value.text.trim() : '';
    if (message.message_type !== 'post')
        return '';
    var post = Array.isArray(value.content) ? value : Object.values(value).find(function (item) { return Array.isArray(item === null || item === void 0 ? void 0 : item.content); });
    if (!post)
        return '';
    return __spreadArray([post.title || ''], post.content.map(function (row) { return Array.isArray(row) ? row.map(function (item) { return ['text', 'a'].includes(item.tag) ? item.text || '' : ''; }).join('') : ''; }), true).filter(Boolean).join('\n').trim();
}
