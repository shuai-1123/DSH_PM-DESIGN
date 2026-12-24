"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertStableReleaseServer = assertStableReleaseServer;
var node_child_process_1 = require("node:child_process");
function parentCommand() {
    try {
        return (0, node_child_process_1.execFileSync)('ps', ['-p', String(process.ppid), '-o', 'command='], { encoding: 'utf8', timeout: 2000 }).trim();
    }
    catch (_a) {
        return '';
    }
}
/** Source watchers terminate the process that owns the publishing state machine. */
function assertStableReleaseServer(command) {
    if (command === void 0) { command = parentCommand(); }
    if (/\b(?:tsx|cli\.mjs)\s+watch\b/.test(command)) {
        throw new Error('当前后端运行在 tsx watch 自动重启模式，源码变化会中断发布。请先停止旧后端，再在仓库根目录运行 pnpm dev:server:release 后重试；本次未启动打包。');
    }
}
