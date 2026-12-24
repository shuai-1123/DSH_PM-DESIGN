const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const PLUGIN_NAME = "pm-design-codex";

function baseVersion(value) {
  return String(value || "0.0.0").split("+")[0].trim() || "0.0.0";
}

function compareVersions(a, b) {
  const pa = baseVersion(a).split(/[.-]/).map((part) => Number(part) || 0);
  const pb = baseVersion(b).split(/[.-]/).map((part) => Number(part) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function readPluginVersion(dir) {
  const codex = readJson(path.join(dir, ".codex-plugin", "plugin.json"));
  const cursor = readJson(path.join(dir, ".cursor-plugin", "plugin.json"));
  return String(codex?.version || cursor?.version || "");
}

function bundledPluginDir({ packaged, resourcesPath, repoRoot }) {
  return packaged
    ? path.join(resourcesPath, "pm-design-agent-plugin")
    : path.join(repoRoot, "plugins", "pm-design-codex");
}

function resolveCodexTarget(homeDir = os.homedir()) {
  const marketplaceFile = path.join(homeDir, ".agents", "plugins", "marketplace.json");
  const marketplace = readJson(marketplaceFile);
  const entry = marketplace?.plugins?.find((item) =>
    [PLUGIN_NAME, "pm-design"].includes(String(item?.name || "")),
  );
  const sourcePath = entry?.source?.source === "local" ? entry.source.path : "";
  if (!sourcePath) return null;
  const marketplaceRoot = path.resolve(path.dirname(marketplaceFile), "..", "..");
  return {
    host: "codex",
    name: String(entry.name),
    marketplace: String(marketplace.name || "personal"),
    dir: path.resolve(marketplaceRoot, sourcePath),
  };
}

function resolveCursorTarget(homeDir = os.homedir()) {
  const dir = path.join(homeDir, ".cursor", "plugins", "local", "pm-design");
  return fs.existsSync(dir) ? { host: "cursor", dir } : null;
}

function replaceDirectory(source, target) {
  const parent = path.dirname(target);
  fs.mkdirSync(parent, { recursive: true });
  const token = `${process.pid}-${Date.now()}`;
  const stage = path.join(parent, `.${path.basename(target)}.update-${token}`);
  const backup = path.join(parent, `.${path.basename(target)}.backup-${token}`);
  fs.cpSync(source, stage, { recursive: true, verbatimSymlinks: true });
  let backedUp = false;
  try {
    if (fs.existsSync(target)) {
      fs.renameSync(target, backup);
      backedUp = true;
    }
    fs.renameSync(stage, target);
    if (backedUp) fs.rmSync(backup, { recursive: true, force: true });
  } catch (error) {
    fs.rmSync(stage, { recursive: true, force: true });
    if (backedUp && !fs.existsSync(target) && fs.existsSync(backup)) {
      fs.renameSync(backup, target);
    }
    throw error;
  }
}

function commandFromLoginShell(command) {
  if (process.platform === "win32") {
    const result = spawnSync("where.exe", [command], { encoding: "utf8", timeout: 6000 });
    return result.status === 0 ? String(result.stdout || "").trim().split(/\r?\n/)[0] : "";
  }
  const shell = process.env.SHELL || "/bin/zsh";
  const result = spawnSync(shell, ["-l", "-c", `command -v ${command}`], {
    encoding: "utf8",
    timeout: 8000,
    env: process.env,
  });
  return result.status === 0 ? String(result.stdout || "").trim().split(/\r?\n/).pop() || "" : "";
}

function refreshCodexPlugin(target) {
  const codex = commandFromLoginShell("codex");
  if (!codex || !fs.existsSync(codex)) {
    return { ok: false, message: "未找到 Codex CLI；插件源码已更新，重启 Codex 后请在插件目录点更新" };
  }
  const result = spawnSync(codex, ["plugin", "add", `${target.name}@${target.marketplace}`], {
    encoding: "utf8",
    timeout: 45000,
    env: process.env,
  });
  if (result.status !== 0) {
    return {
      ok: false,
      message: String(result.stderr || result.stdout || "Codex 插件缓存刷新失败").trim(),
    };
  }
  return { ok: true, message: "Codex 插件缓存已刷新" };
}

function inspectPluginUpdates(options) {
  const sourceDir = bundledPluginDir(options);
  const latestVersion = readPluginVersion(sourceDir);
  if (!latestVersion || !fs.existsSync(path.join(sourceDir, "mcp", "server.mjs"))) {
    return { latestVersion: "", sourceDir, targets: [], error: "安装包内缺少 PM Design 插件" };
  }
  const candidates = [resolveCodexTarget(options.homeDir), resolveCursorTarget(options.homeDir)].filter(Boolean);
  const targets = candidates
    .filter((target) => fs.existsSync(target.dir))
    .map((target) => {
      const currentVersion = readPluginVersion(target.dir);
      return {
        ...target,
        currentVersion,
        latestVersion,
        updateAvailable: Boolean(currentVersion) && compareVersions(latestVersion, currentVersion) > 0,
      };
    });
  return { latestVersion, sourceDir, targets, error: "" };
}

function applyPluginUpdates(options) {
  const inspection = inspectPluginUpdates(options);
  if (inspection.error) return { ...inspection, updated: [], errors: [inspection.error] };
  const updated = [];
  const errors = [];
  for (const target of inspection.targets) {
    if (!target.updateAvailable) continue;
    try {
      replaceDirectory(inspection.sourceDir, target.dir);
      let refresh = null;
      if (target.host === "codex" && options.refreshCodex !== false) {
        refresh = refreshCodexPlugin(target);
        if (!refresh.ok) errors.push(refresh.message);
      }
      updated.push({ ...target, refresh });
    } catch (error) {
      errors.push(`${target.host === "codex" ? "Codex" : "Cursor"}：${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { ...inspection, updated, errors };
}

function registerPluginUpdater({ ipcMain, app, dialog, getWindow, repoRoot }) {
  const options = () => ({
    packaged: app.isPackaged,
    resourcesPath: process.resourcesPath,
    repoRoot,
    homeDir: os.homedir(),
  });
  ipcMain.handle("pm-plugin-update:get-status", () => inspectPluginUpdates(options()));
  ipcMain.handle("pm-plugin-update:run", () => applyPluginUpdates(options()));

  return async function autoUpdateInstalledPlugins() {
    const result = applyPluginUpdates(options());
    if (!result.updated.length) return result;
    const hosts = [...new Set(result.updated.map((item) => item.host === "codex" ? "Codex" : "Cursor"))];
    await dialog.showMessageBox(getWindow() || undefined, {
      type: result.errors.length ? "warning" : "info",
      title: "PM Design 插件已自动更新",
      message: `已更新到 v${result.latestVersion}`,
      detail: `${hosts.join("、")} 插件文件已更新。请重启对应应用并新建会话后使用。${result.errors.length ? `\n\n${result.errors.join("\n")}` : ""}`,
      buttons: ["知道了"],
    });
    return result;
  };
}

module.exports = {
  applyPluginUpdates,
  baseVersion,
  bundledPluginDir,
  compareVersions,
  inspectPluginUpdates,
  readPluginVersion,
  registerPluginUpdater,
  replaceDirectory,
  resolveCodexTarget,
  resolveCursorTarget,
};
