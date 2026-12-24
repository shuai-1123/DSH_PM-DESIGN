"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.partialFinalReply = partialFinalReply;
// Only the reply of a final, action-free plan can be shown before parsing ends.
function partialFinalReply(source) {
    var prefix = source.match(/^\s*\{\s*"actions"\s*:\s*\[\s*\]\s*,\s*"reply"\s*:\s*"/);
    if (!prefix)
        return '';
    var result = '', i = prefix[0].length;
    while (i < source.length) {
        var c = source[i++];
        if (c === '"')
            break;
        if (c !== '\\') {
            result += c;
            continue;
        }
        if (i >= source.length)
            break;
        var escape_1 = source[i++];
        if (escape_1 === 'u') {
            if (i + 4 > source.length)
                break;
            var code = source.slice(i, i + 4);
            if (!/^[0-9a-f]{4}$/i.test(code))
                break;
            result += String.fromCharCode(parseInt(code, 16));
            i += 4;
        }
        else {
            var chars = { '"': '"', '\\': '\\', '/': '/', 'n': '\n', 'r': '\r', 't': '\t', 'b': '\b', 'f': '\f' };
            if (!(escape_1 in chars))
                break;
            result += chars[escape_1];
        }
    }
    // Never emit half of a surrogate pair when a chunk splits an emoji.
    return result.replace(/[\uD800-\uDBFF]$/, '');
}
