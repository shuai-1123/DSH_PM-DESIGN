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
exports.sharePublicationError = sharePublicationError;
var node_vm_1 = require("node:vm");
function sharePublicationError(payload, readAsset) {
    var text = JSON.stringify([payload.documents, payload.scopes]), attachments = payload.attachments || {};
    var references = __spreadArray([], text.matchAll(/\/api\/(?:projects|share)\/[^/"\s]+\/attachments\/([A-Za-z0-9_-]+)(?:\/file)?/g), true).map(function (m) { return m[1]; });
    var missing = __spreadArray([], new Set(references), true).filter(function (id) { var _a, _b; return !((_a = attachments[id]) === null || _a === void 0 ? void 0 : _a.contentBase64) && !((_b = attachments[id]) === null || _b === void 0 ? void 0 : _b.assetKey); });
    if (missing.length)
        return '发布已阻止：缺少引用附件 ' + missing.join('、');
    var html = payload.documents.prototype.content;
    if (/(?:src|href)\s*=\s*["']blob:|\]\(blob:/i.test(html + '\n' + payload.documents.prd.content + '\n' + payload.documents.requirements.content))
        return '发布已阻止：包含无法跨设备访问的临时 blob 图片地址';
    var index = 0;
    for (var _i = 0, _a = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi); _i < _a.length; _i++) {
        var match = _a[_i];
        index++;
        if (/\bsrc\s*=|type\s*=\s*["'](?:module|application\/(?:ld\+)?json)/i.test(match[1]) || !match[2].trim())
            continue;
        try {
            new node_vm_1.Script(match[2]);
        }
        catch (error) {
            return "\u53D1\u5E03\u5DF2\u963B\u6B62\uFF1A\u539F\u578B\u7B2C ".concat(index, " \u4E2A\u811A\u672C\u8BED\u6CD5\u9519\u8BEF\uFF1A").concat(error instanceof Error ? error.message : String(error));
        }
    }
    for (var _b = 0, _c = Object.entries(attachments); _b < _c.length; _b++) {
        var _d = _c[_b], id = _d[0], attachment = _d[1];
        if (!/svg/i.test(attachment.mime) && !/\.svg$/i.test(attachment.filename))
            continue;
        var bytes = attachment.assetKey ? readAsset === null || readAsset === void 0 ? void 0 : readAsset(attachment.assetKey) : Buffer.from(attachment.contentBase64, 'base64');
        var svg = (bytes === null || bytes === void 0 ? void 0 : bytes.toString('utf8')) || '';
        if (/<script\b|<foreignObject\b|\bon[a-z]+\s*=|javascript\s*:/i.test(svg))
            return "\u53D1\u5E03\u5DF2\u963B\u6B62\uFF1ASVG \u9644\u4EF6 ".concat(id, " \u542B\u53EF\u6267\u884C\u5185\u5BB9\uFF0C\u8BF7\u6539\u4E3A\u5B89\u5168 SVG \u6216\u56FE\u7247");
    }
    return null;
}
