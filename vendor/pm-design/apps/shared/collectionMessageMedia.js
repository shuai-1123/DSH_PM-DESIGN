"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectionMessageParts = collectionMessageParts;
function collectionMessageParts(text) {
    var pattern = /\[图片消息\]\(mediaId=([^\s)]+)\)|\(mediaId=([^\s)]+)\)|!\[[^\]]*\]\((img_[^\s)]+)\)/g;
    var parts = [];
    var start = 0;
    for (var _i = 0, _a = text.matchAll(pattern); _i < _a.length; _i++) {
        var match = _a[_i];
        if (match.index > start)
            parts.push({ text: text.slice(start, match.index) });
        parts.push({ imageKey: match[1] || match[2] || match[3] });
        start = match.index + match[0].length;
    }
    if (start < text.length)
        parts.push({ text: text.slice(start) });
    return parts;
}
