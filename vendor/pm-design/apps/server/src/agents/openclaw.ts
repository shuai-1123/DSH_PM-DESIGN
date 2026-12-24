/** OpenClaw 适配：默认命令与参数见 settings.ts，可在设置页修改。 */
export const OPENCLAW_DEFAULT = {
  command: "openclaw",
  args: ["agent", "--agent", "main", "--message"],
  promptViaStdin: false,
};

const TARGET_FLAGS = ["--agent", "--session-key", "--session-id", "--to", "-t"];

/** OpenClaw 每次调用必须有目标；未显式配置时使用其内置默认 Agent `main`。 */
export function ensureOpenClawTargetArg(args: string[]): string[] {
  const next = [...args];
  if (TARGET_FLAGS.some((flag) => next.includes(flag))) return next;
  const messageIndex = next.findIndex(
    (arg) => arg === "--message" || arg === "-m",
  );
  if (messageIndex >= 0) next.splice(messageIndex, 0, "--agent", "main");
  else next.push("--agent", "main");
  return next;
}

/**
 * OpenClaw agent 默认只等待 600 秒，短于 PM Design 的长任务保护时长。
 * 显式同步两边的时限，避免 CLI 先退出后被误报为 15 分钟无输出。
 */
export function ensureOpenClawTimeoutArg(
  args: string[],
  timeoutMs?: number,
): string[] {
  const next = [...args];
  if (!timeoutMs || timeoutMs <= 0 || next.includes("--timeout")) return next;
  const seconds = Math.max(1, Math.ceil(timeoutMs / 1000));
  const messageIndex = next.findIndex(
    (arg) => arg === "--message" || arg === "-m",
  );
  if (messageIndex >= 0) next.splice(messageIndex, 0, "--timeout", String(seconds));
  else next.push("--timeout", String(seconds));
  return next;
}

/** Gateway `agent` ignores the process cwd; isolated `agent exec` honors it. */
export function openClawSourceWorkspaceArgs(cwd: string, timeoutMs?: number): string[] {
  const args = ["agent", "exec", "--cwd", cwd];
  if (timeoutMs && timeoutMs > 0) {
    args.push("--timeout", String(Math.max(1, Math.ceil(timeoutMs / 1000))));
  }
  return args;
}
