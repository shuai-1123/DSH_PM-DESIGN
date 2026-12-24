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
exports.chatMessageWithAttachments = chatMessageWithAttachments;
var prototypeScreenshotReconstruction_js_1 = require("../../shared/prototypeScreenshotReconstruction.js");
function chatMessageWithAttachments(projectId, message, attachments) {
    if (!attachments.length)
        return message;
    return __spreadArray([message, '', '【附件】'], attachments.map(function (a) { return (0, prototypeScreenshotReconstruction_js_1.isImageInput)(a) ? "![".concat(a.filename.replace(/([\\\]])/g, '\\$1'), "](/api/projects/").concat(encodeURIComponent(projectId), "/attachments/").concat(encodeURIComponent(a.id), "/file \"\u70B9\u51FB\u653E\u5927\u67E5\u770B\")") : "- ".concat(a.filename); }), true).join('\n');
}
