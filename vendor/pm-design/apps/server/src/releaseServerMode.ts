import {execFileSync} from 'node:child_process';

function parentCommand(): string {
  try { return execFileSync('ps', ['-p', String(process.ppid), '-o', 'command='], {encoding:'utf8',timeout:2000}).trim(); }
  catch { return ''; }
}

/** Source watchers terminate the process that owns the publishing state machine. */
export function assertStableReleaseServer(command = parentCommand()): void {
  if (/\b(?:tsx|cli\.mjs)\s+watch\b/.test(command)) {
    throw new Error('当前后端运行在 tsx watch 自动重启模式，源码变化会中断发布。请先停止旧后端，再在仓库根目录运行 pnpm dev:server:release 后重试；本次未启动打包。');
  }
}
