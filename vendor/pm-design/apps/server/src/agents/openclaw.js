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
exports.OPENCLAW_DEFAULT = void 0;
exports.ensureOpenClawTargetArg = ensureOpenClawTargetArg;
exports.ensureOpenClawTimeoutArg = ensureOpenClawTimeoutArg;
exports.openClawSourceWorkspaceArgs = openClawSourceWorkspaceArgs;
/** OpenClaw 适配：默认命令与参数见 settings.ts，可在设置页修改。 */
exports.OPENCLAW_DEFAULT = {
    command: "openclaw",
    args: ["agent", "--agent", "main", "--message"],
    promptViaStdin: false,
};
var TARGET_FLAGS = ["--agent", "--session-key", "--session-id", "--to", "-t"];
/** OpenClaw 每次调用必须有目标；未显式配置时使用其内置默认 Agent `main`。 */
function ensureOpenClawTargetArg(args) {
    var next = __spreadArray([], args, true);
    if (TARGET_FLAGS.some(function (flag) { return next.includes(flag); }))
        return next;
    var messageIndex = next.findIndex(function (arg) { return arg === "--message" || arg === "-m"; });
    if (messageIndex >= 0)
        next.splice(messageIndex, 0, "--agent", "main");
    else
        next.push("--agent", "main");
    return next;
}
/**
 * OpenClaw agent 默认只等待 600 秒，短于 PM Design 的长任务保护时长。
 * 显式同步两边的时限，避免 CLI 先退出后被误报为 15 分钟无输出。
 */
function ensureOpenClawTimeoutArg(args, timeoutMs) {
    var next = __spreadArray([], args, true);
    if (!timeoutMs || timeoutMs <= 0 || next.includes("--timeout"))
        return next;
    var seconds = Math.max(1, Math.ceil(timeoutMs / 1000));
    var messageIndex = next.findIndex(function (arg) { return arg === "--message" || arg === "-m"; });
    if (messageIndex >= 0)
        next.splice(messageIndex, 0, "--timeout", String(seconds));
    else
        next.push("--timeout", String(seconds));
    return next;
}
/** Gateway `agent` ignores the process cwd; isolated `agent exec` honors it. */
function openClawSourceWorkspaceArgs(cwd, timeoutMs) {
    var args = ["agent", "exec", "--cwd", cwd];
    if (timeoutMs && timeoutMs > 0) {
        args.push("--timeout", String(Math.max(1, Math.ceil(timeoutMs / 1000))));
    }
    return args;
}
