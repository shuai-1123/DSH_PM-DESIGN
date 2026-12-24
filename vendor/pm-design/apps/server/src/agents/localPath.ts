/**
 * 本机 PATH 增强：装在本机 → 服务扫 PATH。
 * GUI / IDE 启动的 Node 往往拿不到终端里的 PATH，这里补上常见 CLI 安装目录。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function uniqueKeepOrder(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const t = item.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

function homeBinCandidates(): string[] {
  const home = os.homedir();
  const npmGlobal = (() => {
    try {
      // 常见：~/.npm-global/bin 或 npm prefix -g
      return [
        path.join(home, ".npm-global", "bin"),
        path.join(home, ".npm", "bin"),
      ];
    } catch {
      return [];
    }
  })();

  // Windows：Cursor Agent 安装脚本常写入 LocalAppData
  const winLocal =
    process.env.LOCALAPPDATA ||
    (process.env.USERPROFILE
      ? path.join(process.env.USERPROFILE, "AppData", "Local")
      : "");
  const winRoaming =
    process.env.APPDATA ||
    (process.env.USERPROFILE
      ? path.join(process.env.USERPROFILE, "AppData", "Roaming")
      : "");
  const pnpmHome = process.env.PNPM_HOME || "";
  const programFiles = process.env.ProgramFiles || "";
  const programFilesX86 = process.env["ProgramFiles(x86)"] || "";
  const nvmHome = process.env.NVM_HOME || "";
  const nvmSymlink = process.env.NVM_SYMLINK || "";
  const voltaHome = process.env.VOLTA_HOME || "";

  return [
    path.join(home, ".local", "bin"),
    path.join(home, ".hermes", "bin"),
    path.join(home, "bin"),
    path.join(home, ".cargo", "bin"),
    path.join(home, ".volta", "bin"),
    path.join(home, ".asdf", "shims"),
    path.join(home, ".fnm", "current", "bin"),
    path.join(home, ".nvm", "current", "bin"),
    path.join(home, "Library", "pnpm"),
    path.join(home, ".pnpm"),
    ...npmGlobal,
    // Cursor App 自带 CLI（macOS）
    "/Applications/Cursor.app/Contents/Resources/app/bin",
    path.join(home, "Applications", "Cursor.app", "Contents", "Resources", "app", "bin"),
    // Windows 常见
    winLocal ? path.join(winLocal, "codebuddy", "bin") : "",
    winLocal ? path.join(winLocal, "cursor-agent") : "",
    winLocal ? path.join(winLocal, "Programs", "cursor", "resources", "app", "bin") : "",
    // Windows npm / pnpm 全局 shim（codex.cmd 通常位于 Roaming\\npm）
    winRoaming ? path.join(winRoaming, "npm") : "",
    winLocal ? path.join(winLocal, "pnpm") : "",
    pnpmHome,
    // codex.cmd 最终仍要启动 node.exe。Electron 从桌面启动时拿到的 PATH
    // 可能没有安装器后来写入的 Node/nvm/Volta 目录，导致 shim 可见但执行失败。
    programFiles ? path.join(programFiles, "nodejs") : "",
    programFilesX86 ? path.join(programFilesX86, "nodejs") : "",
    winLocal ? path.join(winLocal, "Programs", "nodejs") : "",
    nvmHome,
    nvmSymlink,
    voltaHome ? path.join(voltaHome, "bin") : "",
    // Homebrew
    "/opt/homebrew/bin",
    "/opt/homebrew/sbin",
    "/usr/local/bin",
    "/usr/local/sbin",
    // Linux 常见
    "/usr/bin",
    "/bin",
  ].filter((p) => {
    if (!p) return false;
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });
}

/**
 * 直接扫描 Cursor Agent 版本目录（换机器 / GUI 启动时 PATH 里常常没有 agent）。
 * 安装脚本：~/.local/share/cursor-agent/versions/<ver>/cursor-agent
 */
export function findCursorAgentBinaries(): string[] {
  const home = os.homedir();
  const roots = [
    path.join(home, ".local", "share", "cursor-agent", "versions"),
    process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, "cursor-agent", "versions")
      : "",
    process.env.USERPROFILE
      ? path.join(
          process.env.USERPROFILE,
          "AppData",
          "Local",
          "cursor-agent",
          "versions",
        )
      : "",
  ].filter(Boolean);

  const found: string[] = [];
  for (const root of roots) {
    try {
      if (!fs.existsSync(root)) continue;
      const versions = fs
        .readdirSync(root)
        .filter((name) => {
          try {
            return fs.statSync(path.join(root, name)).isDirectory();
          } catch {
            return false;
          }
        })
        // 版本目录名通常带日期，倒序优先新版
        .sort()
        .reverse();
      for (const ver of versions) {
        for (const binName of ["cursor-agent", "agent", "cursor-agent.cmd", "agent.cmd"]) {
          const bin = path.join(root, ver, binName);
          try {
            if (fs.existsSync(bin) && !found.includes(bin)) found.push(bin);
          } catch {
            /* ignore */
          }
        }
      }
    } catch {
      /* ignore */
    }
  }

  // 常见软链 / 安装脚本落点
  for (const link of [
    path.join(home, ".local", "bin", "agent"),
    path.join(home, ".local", "bin", "cursor-agent"),
  ]) {
    try {
      if (fs.existsSync(link) && !found.includes(link)) found.push(link);
    } catch {
      /* ignore */
    }
  }

  return found;
}

/** 合并 process.env.PATH 与本机常见 CLI 目录 */
export function getLocalAgentPath(): string {
  const sep = path.delimiter;
  const current = (process.env.PATH || "").split(sep);
  return uniqueKeepOrder([...current, ...homeBinCandidates()]).join(sep);
}

/** spawn / which 用的环境变量（含增强 PATH + HOME） */
export function getLocalAgentEnv(
  extra?: Record<string, string | undefined>,
): NodeJS.ProcessEnv {
  return {
    ...process.env,
    ...extra,
    HOME: process.env.HOME || process.env.USERPROFILE || os.homedir(),
    PATH: getLocalAgentPath(),
  };
}

export function getLocalRuntimeInfo() {
  return {
    mode: "local" as const,
    label: "本机模式",
    hint:
      "软件跑在你电脑上，支持 DeepSeek API，并自动扫描本机 AI 智能体 CLI（Hermes / Codex / CodeBuddy / Cursor / OpenClaw）",
    hostname: os.hostname(),
    platform: process.platform,
    pathPreview: getLocalAgentPath().split(path.delimiter).slice(0, 8),
  };
}
