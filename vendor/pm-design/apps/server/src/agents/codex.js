"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CODEX_DEFAULT = void 0;
/** Codex CLI 默认命令（非交互） */
exports.CODEX_DEFAULT = {
    command: "codex",
    args: [
        "exec",
        "--skip-git-repo-check",
        "-s",
        "read-only",
        "--dangerously-bypass-approvals-and-sandbox",
    ],
    promptViaStdin: false,
};
