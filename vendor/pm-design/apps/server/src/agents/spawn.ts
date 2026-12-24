import type { ChildProcess, SpawnOptions } from "node:child_process";
import { createRequire } from "node:module";
import { homedir, setPriority } from "node:os";

type CrossSpawn = (
  command: string,
  args: readonly string[],
  options?: SpawnOptions,
) => ChildProcess;

const require = createRequire(import.meta.url);
const crossSpawn = require("cross-spawn") as CrossSpawn;

/**
 * 启动本机 Agent CLI。
 *
 * Windows 的 npm 全局命令通常是 codex.cmd / hermes.cmd；Node 原生 spawn
 * 不能直接执行这类 shim，可能抛 spawn EINVAL。cross-spawn 会只在需要时
 * 通过 cmd.exe 安全转义启动，macOS/Linux 与原生 .exe 仍保持直接执行。
 */
export function spawnAgentProcess(
  command: string,
  args: readonly string[],
  options: SpawnOptions = {},
): ChildProcess {
  const child = crossSpawn(command, args, {
    windowsHide: true,
    ...options,
    // Updating a running desktop app can remove its inherited working directory.
    // Probes/chat without a workspace must not inherit that deleted release path.
    // Explicit generation workspaces still take precedence.
    cwd: options.cwd ?? homedir(),
  });
  // 网络等待无需高调度优先级；本机工具密集运行时优先保证桌面响应。
  if (child.pid) {
    try { setPriority(child.pid, 10); } catch { /* 平台不支持时不阻断生成 */ }
  }
  return child;
}
