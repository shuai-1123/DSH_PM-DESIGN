"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeKnowledgeImage = decodeKnowledgeImage;
function decodeKnowledgeImage(data) {
    var match = typeof data === 'string' && data.match(/^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match)
        throw new Error('图片仅支持 PNG、JPG、GIF 或 WebP');
    if (match[2].length > Math.ceil(8 * 1024 * 1024 / 3) * 4)
        throw new Error('图片不能超过 8MB');
    var bytes = Buffer.from(match[2], 'base64');
    if (bytes.length > 8 * 1024 * 1024)
        throw new Error('图片不能超过 8MB');
    var signatures = {
        png: bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
        jpeg: bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
        gif: /^GIF8[79]a$/.test(bytes.subarray(0, 6).toString()),
        webp: bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP',
    };
    if (!signatures[match[1]])
        throw new Error('图片格式与内容不匹配');
    return { bytes: bytes, extension: match[1] === 'jpeg' ? 'jpg' : match[1] };
}
