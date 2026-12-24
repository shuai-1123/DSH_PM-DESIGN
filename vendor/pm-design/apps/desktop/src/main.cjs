/**
 * PM Design 桌面壳：启动本机服务端，再打开窗口；支持应用内更新。
 * 开发：先 pnpm build，再在 apps/desktop 执行 electron .
 * 打包：pnpm pack:desktop（仓库根目录）
 *
 * 打包后优先使用应用内自带的 Node（resources/node），不依赖系统 PATH。
 */
const { app, BrowserWindow, shell, dialog, ipcMain, screen } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { spawn, spawnSync } = require("node:child_process");
const http = require("node:http");
const { launchScreenUrl } = require("./launchScreen.cjs");

const { invitationPath } = require('./inviteLink.cjs');
let pendingInvitePath = process.argv.map(invitationPath).find(Boolean) || null;
let appContentReady = false;
async function openInvitation(value) {
  const route = invitationPath(value);
  if (!route) return;
  pendingInvitePath = route;
  if (!appContentReady) return;
  if (!mainWindow || mainWindow.isDestroyed()) createWindow(true);
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show(); mainWindow.focus();
  await mainWindow.loadURL(`http://${HOST}:${PORT}${pendingInvitePath}`);
  pendingInvitePath = null;
}
app.on('open-url', (event, url) => { event.preventDefault(); void openInvitation(url); });
const ownsInstance = app.requestSingleInstanceLock();
if (!ownsInstance) app.quit();
app.on('second-instance', (_event, argv) => {
  const url = argv.find(value => invitationPath(value));
  if (url) void openInvitation(url);
  else if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); }
});
const startupStartedAt = Date.now();
function recordStartupPhase(phase) {
  const elapsedMs = Date.now()-startupStartedAt;
  console.log('[startup] '+phase+' ms='+elapsedMs);
  try {
    const folder=app.getPath('logs');fs.mkdirSync(folder,{recursive:true});
    const file=path.join(folder,'startup-timing.log');
    if(fs.existsSync(file)&&fs.statSync(file).size>128*1024)fs.renameSync(file,file+'.previous');
    fs.appendFileSync(file,JSON.stringify({at:new Date().toISOString(),phase,elapsedMs})+'\n');
  } catch (_) { /* Startup diagnostics must not prevent the app opening. */ }
}
const {
  registerUpdateIpc,
  scheduleStartupCheck,
} = require("./updater.cjs");
const { registerPluginUpdater } = require("./plugin-updater.cjs");
const {
  registerUninstall,
  startTrashWatch,
  stopTrashWatch,
  buildAppMenu,
  isInTrash,
  getAppBundlePath,
  promptUninstall,
} = require("./uninstall.cjs");
const {
  copyDataDirectory,
  defaultDataDir,
  destinationFromSelection,
  directoryHasEntries,
  findExistingLegacyDataDir,
  isCloudSyncedPath,
  pathsAreNested,
  readConfiguredDataDir,
  resolveDataDir,
  restoreConfiguredDataDir,
  samePath,
  writeConfiguredDataDir,
} = require("./data-storage.cjs");

const PORT = Number(process.env.PORT || 7458);
const HOST = "127.0.0.1";

/** @type {import('node:child_process').ChildProcess | null} */
let serverProc = null;
/** @type {BrowserWindow | null} */
let mainWindow = null;

function isPackaged() {
  return app.isPackaged;
}

function resourcesRoot() {
  if (isPackaged()) return process.resourcesPath;
  return path.resolve(__dirname, "../../..");
}

function serverEntry() {
  if (isPackaged()) {
    return path.join(process.resourcesPath, "server", "dist", "index.js");
  }
  return path.resolve(__dirname, "../../server/dist/index.js");
}

function webDistDir() {
  if (isPackaged()) {
    return path.join(process.resourcesPath, "web", "dist");
  }
  return path.resolve(__dirname, "../../web/dist");
}

function dataDir() {
  return resolveDataDir(app.getPath("userData"), process.env);
}

function skillsDir() {
  if (isPackaged()) {
    return path.join(process.resourcesPath, "skills");
  }
  return path.resolve(__dirname, "../../../skills");
}

function waitForHealth(timeoutMs = require('./startupHealth.cjs').startupTimeout()) {
  let lastReported = -5000;
  return require('./startupHealth.cjs').waitForServerHealth({
    url: `http://${HOST}:${PORT}/api/health`,
    getServer: () => serverProc,
    lastLog: () => startServer.lastLog(),
    timeoutMs,
    onProgress: ({elapsedMs}) => {
      if (elapsedMs-lastReported >= 5000) { lastReported=elapsedMs; recordStartupPhase('waiting-server'); }
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('pm-startup:progress', {
        elapsedSec: Math.floor(elapsedMs/1000),
        message: elapsedMs >= 30000 ? '正在准备本地数据，首次启动或更新后可能需要更长时间' : '正在启动本地服务',
      });
    },
  });
}

function isExecutableFile(p) {
  try {
    if (!p || !fs.existsSync(p)) return false;
    const st = fs.statSync(p);
    if (!st.isFile()) return false;
    fs.accessSync(p, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/** 安装包内自带的 Node（打包脚本写入 Resources/node） */
function bundledNodeBinary() {
  if (!isPackaged()) return null;
  const base = path.join(process.resourcesPath, "node");
  if (process.platform === "win32") {
    const win = path.join(base, "node.exe");
    return isExecutableFile(win) ? win : null;
  }
  const unix = path.join(base, "bin", "node");
  return isExecutableFile(unix) ? unix : null;
}

/** 用登录 shell 查 which node（访达启动时 PATH 往往不含用户安装路径） */
function whichNodeViaLoginShell() {
  if (process.platform === "win32") return null;
  const shellName = process.env.SHELL || "/bin/zsh";
  try {
    const r = spawnSync(shellName, ["-l", "-c", "command -v node"], {
      encoding: "utf8",
      timeout: 8000,
      env: process.env,
    });
    const out = String(r.stdout || "")
      .trim()
      .split("\n")
      .filter(Boolean)
      .pop();
    if (out && isExecutableFile(out)) return out;
  } catch {
    /* ignore */
  }
  return null;
}

function findNodeBinary() {
  const home = os.homedir();
  const bundled = bundledNodeBinary();
  if (bundled) return bundled;

  const candidates = [
    process.env.PM_DESIGN_NODE,
    path.join(home, ".local", "bin", "node"),
    "/usr/local/bin/node",
    "/opt/homebrew/bin/node",
    path.join(home, ".nvm", "current", "bin", "node"),
    path.join(home, ".fnm", "current", "bin", "node"),
    path.join(home, ".volta", "bin", "node"),
    path.join(home, ".asdf", "shims", "node"),
  ].filter(Boolean);

  // nvm：取最新版本目录
  try {
    const nvmVersions = path.join(home, ".nvm", "versions", "node");
    if (fs.existsSync(nvmVersions)) {
      const vers = fs
        .readdirSync(nvmVersions)
        .filter((n) => n.startsWith("v"))
        .sort()
        .reverse();
      for (const v of vers) {
        candidates.push(path.join(nvmVersions, v, "bin", "node"));
      }
    }
  } catch {
    /* ignore */
  }

  for (const c of candidates) {
    if (isExecutableFile(c)) return c;
  }

  const viaShell = whichNodeViaLoginShell();
  if (viaShell) return viaShell;

  // 最后试 PATH 里的 node（仅开发/终端启动时可能有效）
  try {
    const r = spawnSync(
      process.platform === "win32" ? "where" : "which",
      ["node"],
      { encoding: "utf8", timeout: 3000 },
    );
    const first = String(r.stdout || "")
      .trim()
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find(Boolean);
    if (first && isExecutableFile(first)) return first;
  } catch {
    /* ignore */
  }

  return null;
}

function startServer() {
  const entry = serverEntry();
  if (!fs.existsSync(entry)) {
    throw new Error(
      isPackaged()
        ? `安装包运行资源不完整，缺少服务端入口：${entry}\n\n请退出 PM Design，重新运行最新版 Windows 安装包进行覆盖安装；若仍失败，请先卸载应用后再安装。个人需求数据保存在用户数据目录，不要手动删除该目录。`
        : `找不到服务端入口：${entry}\n请先在仓库根目录执行 pnpm build`,
    );
  }
  const webDist = webDistDir();
  if (!fs.existsSync(path.join(webDist, "index.html"))) {
    throw new Error(
      `找不到前端构建产物：${webDist}\n请先在仓库根目录执行 pnpm build`,
    );
  }

  const nodeBin = findNodeBinary();
  if (!nodeBin) {
    throw new Error(
      "找不到 Node.js。\n\n请安装 Node 20 或更高版本后重试，或重新下载最新安装包（已内置 Node）。\n也可设置环境变量 PM_DESIGN_NODE 指向 node 可执行文件。",
    );
  }

  fs.mkdirSync(dataDir(), { recursive: true });

  const env = {
    ...process.env,
    PORT: String(PORT),
    PM_DESIGN_DESKTOP_PREVIEW: "1",
    PM_DESIGN_ROOT: isPackaged() ? process.resourcesPath : resourcesRoot(),
    PM_DESIGN_DATA_DIR: dataDir(),
    PM_DESIGN_SKILLS_DIR: skillsDir(),
    PM_DESIGN_WEB_DIST: webDist,
    // 保证子进程也能找到同目录工具（若有）
    PATH: [
      path.dirname(nodeBin),
      process.env.PATH || "",
      "/usr/local/bin",
      "/opt/homebrew/bin",
      path.join(os.homedir(), ".local", "bin"),
    ]
      .filter(Boolean)
      .join(path.delimiter),
  };
  delete env.ELECTRON_RUN_AS_NODE;

  console.log(`[desktop] using node: ${nodeBin}`);

  /** @type {string[]} */
  const serverLog = [];
  const pushLog = (line) => {
    const text = String(line).trimEnd();
    if (!text) return;
    serverLog.push(text);
    if (serverLog.length > 40) serverLog.shift();
  };

  serverProc = spawn(nodeBin, [entry], {
    env,
    stdio: ["ignore", "pipe", "pipe", "ipc"],
    cwd: isPackaged()
      ? path.join(process.resourcesPath, "server")
      : path.resolve(__dirname, "../../server"),
  });

  serverProc.on('message', message => {
    if (message?.type === 'startup-phase' && typeof message.phase === 'string') recordStartupPhase('server:'+message.phase.slice(0,80));
  });
  require("./previewBrowser.cjs").attachPreviewBrowser(serverProc);

  serverProc.on("error", (err) => {
    console.error("[server] spawn error", err);
    const msg =
      err && err.code === "ENOENT"
        ? `无法启动 Node（${nodeBin}）。请重新安装最新桌面版。`
        : err instanceof Error
          ? err.message
          : String(err);
    dialog.showErrorBox("PM Design 启动失败", msg);
    app.quit();
  });

  serverProc.stdout?.on("data", (buf) => {
    const t = String(buf);
    console.log(`[server] ${t.trimEnd()}`);
    pushLog(t);
  });
  serverProc.stderr?.on("data", (buf) => {
    const t = String(buf);
    console.error(`[server] ${t.trimEnd()}`);
    pushLog(t);
  });
  serverProc.on("exit", (code) => {
    console.log(`[server] exited ${code}`);
    serverProc = null;
  });

  startServer.lastLog = () => serverLog.join("\n");
}

startServer.lastLog = () => "";

function createWindow(showLaunch = false) {
  mainWindow = new BrowserWindow({
    width: Math.min(1440, screen.getPrimaryDisplay().workAreaSize.width),
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: "PM Design",
    backgroundColor: "#f5f5f5",
    icon: path.join(__dirname, "../build/icon.png"),
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    trafficLightPosition:
      process.platform === "darwin" ? { x: 16, y: 13 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.launchScreenStartedAt = showLaunch ? Date.now() : 0;
  mainWindow.loadURL(showLaunch ? launchScreenUrl() : `http://${HOST}:${PORT}/`);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

async function loadMainApp() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!mainWindow || mainWindow.isDestroyed()) return;
  await mainWindow.loadURL(`http://${HOST}:${PORT}${pendingInvitePath || "/"}`);
  pendingInvitePath = null;
  appContentReady = true;
}

function stopServer() {
  if (!serverProc) return;
  try {
    serverProc.kill();
  } catch {
    /* ignore */
  }
  serverProc = null;
}

function stopServerAndWait(timeoutMs = 8000) {
  const proc = serverProc;
  if (!proc) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (serverProc === proc) serverProc = null;
      resolve();
    };
    proc.once("exit", finish);
    try {
      proc.kill();
    } catch {
      finish();
      return;
    }
    const forceTimer = setTimeout(() => {
      if (settled) return;
      try {
        proc.kill("SIGKILL");
      } catch {
        finish();
      }
    }, Math.max(1000, timeoutMs - 1500));
    const doneTimer = setTimeout(finish, timeoutMs);
    proc.once("exit", () => {
      clearTimeout(forceTimer);
      clearTimeout(doneTimer);
    });
  });
}

function dataStorageStatus() {
  const userDataDir = app.getPath("userData");
  const current = dataDir();
  const fallback = defaultDataDir(userDataDir);
  return {
    path: current,
    defaultPath: fallback,
    custom: !samePath(current, fallback),
    envLocked: Boolean(String(process.env.PM_DESIGN_DATA_DIR || "").trim()),
  };
}

async function adoptLegacyDataStorageIfNeeded() {
  const userDataDir = app.getPath("userData");
  const legacy = findExistingLegacyDataDir(userDataDir, process.env);
  if (!legacy) return;

  const fallback = defaultDataDir(userDataDir);
  const fallbackDatabase = path.join(fallback, "pm-design.sqlite");
  if (!fs.existsSync(fallbackDatabase)) {
    writeConfiguredDataDir(userDataDir, legacy);
    return;
  }

  const confirmation = await dialog.showMessageBox({
    type: "question",
    title: "发现已有需求数据",
    message: "检测到旧版本保存的 PM Design 数据，是否继续使用？",
    detail:
      `已有数据：${legacy}\n当前数据：${fallback}\n` +
      "两个数据库都会保留，不会覆盖或删除。",
    buttons: ["使用已有数据", "使用当前数据"],
    defaultId: 0,
    cancelId: 1,
  });

  writeConfiguredDataDir(
    userDataDir,
    confirmation.response === 0 ? legacy : fallback,
  );
}

let changingDataStorage = false;

function registerDataStorageIpc() {
  ipcMain.handle("pm-storage:get-status", () => dataStorageStatus());
  ipcMain.handle("pm-storage:open-folder", async () => {
    const target = dataDir();
    fs.mkdirSync(target, { recursive: true });
    const message = await shell.openPath(target);
    if (message) throw new Error(message);
    return { ok: true };
  });
  ipcMain.handle("pm-storage:choose-folder", async () => {
    if (changingDataStorage) {
      throw new Error("数据目录正在切换，请稍候");
    }
    if (String(process.env.PM_DESIGN_DATA_DIR || "").trim()) {
      throw new Error("当前数据目录由 PM_DESIGN_DATA_DIR 环境变量指定，不能在应用内修改");
    }

    const current = dataDir();
    const picked = await dialog.showOpenDialog(mainWindow || undefined, {
      title: "选择 PM Design 数据存储文件夹",
      defaultPath: path.dirname(current),
      properties: ["openDirectory", "createDirectory"],
      buttonLabel: "选择此文件夹",
    });
    if (picked.canceled || !picked.filePaths[0]) return { canceled: true };

    const target = destinationFromSelection(picked.filePaths[0]);
    if (samePath(current, target)) {
      return { ok: true, path: current, unchanged: true };
    }
    if (pathsAreNested(current, target)) {
      throw new Error("新的数据目录不能位于当前数据目录内部或包含当前数据目录");
    }
    if (isCloudSyncedPath(target)) {
      const warning = await dialog.showMessageBox(mainWindow || undefined, {
        type: "warning",
        title: "不建议使用云同步文件夹",
        message: "该位置可能由 iCloud、Dropbox、OneDrive 等工具同步。",
        detail:
          "SQLite 数据库在同步过程中可能产生冲突或损坏。建议选择仅存放在本机的文件夹。仍要继续吗？",
        buttons: ["返回重选", "仍然使用"],
        defaultId: 0,
        cancelId: 0,
      });
      if (warning.response !== 1) return { canceled: true };
    }

    const targetHasDatabase = fs.existsSync(path.join(target, "pm-design.sqlite"));
    if (!targetHasDatabase && directoryHasEntries(target)) {
      throw new Error(
        `目标目录“${target}”中已有其它文件。请选择空文件夹，避免覆盖现有内容。`,
      );
    }

    const confirmation = await dialog.showMessageBox(mainWindow || undefined, {
      type: "question",
      title: targetHasDatabase ? "切换到已有数据" : "迁移并切换数据目录",
      message: targetHasDatabase
        ? "所选文件夹中已有 PM Design 数据，是否切换并使用这些数据？"
        : "是否把当前需求数据迁移到所选文件夹？",
      detail: targetHasDatabase
        ? `将使用：${target}\n当前目录不会被覆盖或删除。切换时应用会短暂重启本机服务。`
        : `新目录：${target}\n当前数据会完整复制，原目录仍会保留作为备份。切换时应用会短暂重启本机服务。`,
      buttons: [targetHasDatabase ? "切换使用" : "迁移并切换", "取消"],
      defaultId: 0,
      cancelId: 1,
    });
    if (confirmation.response !== 0) return { canceled: true };

    changingDataStorage = true;
    const userDataDir = app.getPath("userData");
    const previousConfiguredDir = readConfiguredDataDir(userDataDir);
    try {
      await stopServerAndWait();
      if (!targetHasDatabase) await copyDataDirectory(current, target);
      writeConfiguredDataDir(userDataDir, target);
      startServer();
      await waitForHealth();
      setTimeout(() => mainWindow?.reload(), 250);
      return {
        ok: true,
        path: target,
        migrated: !targetHasDatabase,
        previousPath: current,
      };
    } catch (err) {
      restoreConfiguredDataDir(userDataDir, previousConfiguredDir);
      try {
        if (serverProc) await stopServerAndWait();
        startServer();
        await waitForHealth();
      } catch {
        /* 原错误更能说明切换失败原因 */
      }
      throw err;
    } finally {
      changingDataStorage = false;
    }
  });
}

require("./generation-notifications.cjs").registerGenerationNotifications({ipcMain,Notification:require("electron").Notification,getWindow:()=>mainWindow,origin:`http://${HOST}:${PORT}`});
const generationWindow=require('./generation-window.cjs').registerGenerationWindow({ipcMain,BrowserWindow,screen:require('electron').screen,getWindow:()=>mainWindow,origin:`http://${HOST}:${PORT}`});
app.on('before-quit',()=>generationWindow.dispose());
const reviewWindows=require('./review-window.cjs').registerReviewWindows({ipcMain,BrowserWindow,screen,getWindow:()=>mainWindow,origin:`http://${HOST}:${PORT}`});
app.on('before-quit',()=>reviewWindows.dispose());
registerUpdateIpc({ stopServer });
registerUninstall({ stopServer });
registerDataStorageIpc();
const autoUpdateInstalledPlugins = registerPluginUpdater({
  ipcMain,
  app,
  dialog,
  getWindow: () => mainWindow,
  repoRoot: path.resolve(__dirname, "../../.."),
});

app.whenReady().then(async () => {
  if (!ownsInstance) return;
  if (app.isPackaged) app.setAsDefaultProtocolClient("pm-design");
  try {
    buildAppMenu();

    // 从废纸篓打开时：先问卸载，不再继续正常启动
    if (
      isPackaged() &&
      isInTrash(getAppBundlePath() || process.execPath)
    ) {
      await promptUninstall({ reason: "trash" });
      return;
    }

    createWindow(true);
    await adoptLegacyDataStorageIfNeeded();
    recordStartupPhase('storage-ready');
    startServer();
    await waitForHealth();
    recordStartupPhase('server-ready');
    await loadMainApp();
    recordStartupPhase('page-loaded');
    void autoUpdateInstalledPlugins().catch((error) => {
      console.warn("[plugin-update] 自动更新失败", error);
    });
    startTrashWatch();
    scheduleStartupCheck(() => stopServer());
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    dialog.showErrorBox("PM Design 启动失败", msg);
    app.quit();
  }
});

app.on("window-all-closed", () => {
  stopTrashWatch();
  // macOS：关窗口不退出应用，本机服务保持运行，避免从程序坞再打开时「连不上本机服务」
  if (process.platform !== "darwin") {
    stopServer();
    app.quit();
  }
});

app.on("before-quit", () => {
  stopTrashWatch();
  stopServer();
});

app.on("activate", () => {
  void (async () => {
    if (BrowserWindow.getAllWindows().length > 0) return;
    try {
      createWindow(true);
      if (!serverProc) {
        startServer();
        await waitForHealth();
      }
      await loadMainApp();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      dialog.showErrorBox("PM Design 启动失败", msg);
    }
  })();
});
