/** Codex CLI 默认命令（非交互） */
export const CODEX_DEFAULT = {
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
