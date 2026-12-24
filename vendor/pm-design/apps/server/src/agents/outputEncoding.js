"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeAgentOutput = decodeAgentOutput;
var node_buffer_1 = require("node:buffer");
/**
 * Agent CLI 通常输出 UTF-8；但 Windows cmd.exe 的系统错误会跟随本机代码页
 * （简体中文通常为 GBK/GB18030）。在完整字节流上判断，避免分块恰好
 * 切断多字节字符时误判并显示成一串 �。
 */
function decodeAgentOutput(chunks) {
    if (!chunks.length)
        return "";
    var bytes = Buffer.concat(chunks.map(function (chunk) { return Buffer.from(chunk); }));
    if (!bytes.length)
        return "";
    if ((0, node_buffer_1.isUtf8)(bytes))
        return bytes.toString("utf8");
    try {
        return new TextDecoder("gb18030").decode(bytes);
    }
    catch (_a) {
        return bytes.toString("utf8");
    }
}
