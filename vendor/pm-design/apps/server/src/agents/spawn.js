"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.spawnAgentProcess = spawnAgentProcess;
var node_module_1 = require("node:module");
var node_os_1 = require("node:os");
var require = (0, node_module_1.createRequire)(import.meta.url);
var crossSpawn = require("cross-spawn");
/**
 * 启动本机 Agent CLI。
 *
 * Windows 的 npm 全局命令通常是 codex.cmd / hermes.cmd；Node 原生 spawn
 * 不能直接执行这类 shim，可能抛 spawn EINVAL。cross-spawn 会只在需要时
 * 通过 cmd.exe 安全转义启动，macOS/Linux 与原生 .exe 仍保持直接执行。
 */
function spawnAgentProcess(command, args, options) {
    var _a;
    if (options === void 0) { options = {}; }
    var child = crossSpawn(command, args, __assign(__assign({ windowsHide: true }, options), { 
        // Updating a running desktop app can remove its inherited working directory.
        // Probes/chat without a workspace must not inherit that deleted release path.
        // Explicit generation workspaces still take precedence.
        cwd: (_a = options.cwd) !== null && _a !== void 0 ? _a : (0, node_os_1.homedir)() }));
    // 网络等待无需高调度优先级；本机工具密集运行时优先保证桌面响应。
    if (child.pid) {
        try {
            (0, node_os_1.setPriority)(child.pid, 10);
        }
        catch ( /* 平台不支持时不阻断生成 */_b) { /* 平台不支持时不阻断生成 */ }
    }
    return child;
}
