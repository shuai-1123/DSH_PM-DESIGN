const {guardUpdateTransport} = require('./updateTransport.cjs');
/**
 * 应用内更新（electron-updater + 通用静态源）
 * macOS 未签名时 quitAndInstall 常无效，改为：退出后用已下载 zip 替换 .app 并自动重新打开。
 */
const {
  ipcMain,
  BrowserWindow,
  dialog,
  app,
} = require("electron");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { readInstalledRelease, acknowledgeRelease } = require("./releaseHighlights.cjs");
const { spawn, spawnSync } = require("node:child_process");
const {
  awaitUpdateDownloadCompletion,
} = require("./updateDownloadCompletion.cjs");
const {
  shouldUseNativeAutoInstall,
} = require("./updatePlatformPolicy.cjs");
const {
  persistMacUpdateCache,
  restoreMacUpdateCache,
} = require("./updateCache.cjs");

/** @typedef {'idle'|'checking'|'available'|'not-available'|'downloading'|'downloaded'|'error'} UpdateStatus */

/** @type {UpdateStatus} */
let status = "idle";
/** @type {string} */
let lastMessage = "";
/** @type {number} */
let downloadPercent = 0;
/** @type {{ version: string; releaseDate?: string; releaseNotes?: string } | null} */
let availableInfo = null;

function pickReleaseNotes(info) {
  if (!info || typeof info !== "object") return "";
  const raw =
    info.releaseNotes ??
    info.releaseName ??
    info.releaseNotesFile ??
    "";
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          return String(item.note || item.notes || item.body || "");
        }
        return "";
      })
      .filter(Boolean)
      .join("\n")
      .trim();
  }
  return String(raw || "").trim();
}
let wired = false;
/** @type {import('electron-updater').AppUpdater | null} */
let autoUpdater = null;
/** @type {BrowserWindow | null} */
let progressWin = null;
/** @type {ReturnType<typeof setInterval> | null} */
let progressPulse = null;
let downloadStartedAt = 0;
let windowsFallback = false;
/** @type {null | (() => void)} */
let stopServerFn = null;
/** electron-updater 回调里给出的已下载文件路径 */
let downloadedFilePath = null;
/** 用户点击的是“一键更新”，下载完成事件到达后必须立即进入安装。 */
let installRequested = false;
/** 防止 update-downloaded、Promise 返回和 IPC 重复触发安装。 */
let installScheduled = false;
let installationStarted = false;
/** 避免首页、设置页和后台定时检查同时请求更新源 */
let updateCheckPromise = null;
/** 同一运行周期内每个版本只弹一次系统提醒 */
const promptedVersions = new Set();
/** @type {ReturnType<typeof setInterval> | null} */
let recurringCheckTimer = null;

function getAutoUpdater() {
  if (autoUpdater) return autoUpdater;
  try {
    const updaterModule = require("electron-updater");
    autoUpdater = process.platform === "darwin"
      ? require("./macDownloadUpdater.cjs").createMacDownloadUpdater(updaterModule.MacUpdater)
      : updaterModule.autoUpdater;
    guardUpdateTransport(autoUpdater);
    return autoUpdater;
  } catch {
    throw new Error(
      "缺少 electron-updater。请在 apps/desktop 执行：npm install",
    );
  }
}

function broadcast(payload) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (win === progressWin) continue;
    try {
      win.webContents.send("pm-update-event", payload);
    } catch {
      /* ignore */
    }
  }
}

function setState(next, message = "", extra = {}) {
  status = next;
  lastMessage = message;
  const payload = {
    status,
    message: lastMessage,
    percent: downloadPercent,
    available: availableInfo,
    currentVersion: app.getVersion(),
    ...extra,
  };
  broadcast(payload);
  refreshProgressWindow();
  return payload;
}

function progressHtml() {
  return `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  html,body{margin:0;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f6f7f9;color:#1a1a1a}
  .wrap{padding:20px 22px}
  h1{margin:0 0 8px;font-size:16px;font-weight:650}
  .msg{color:#555;margin:0 0 14px;min-height:2.6em}
  .bar{height:10px;background:#e5e7eb;border-radius:999px;overflow:hidden}
  .fill{height:100%;width:0%;background:#2563eb;border-radius:999px;transition:width .2s linear}
  .pct{margin-top:10px;font-variant-numeric:tabular-nums;color:#333}
</style></head>
<body>
  <div class="wrap">
    <h1 id="title">正在下载更新</h1>
    <p class="msg" id="msg">准备中…</p>
    <div class="bar"><div class="fill" id="fill"></div></div>
    <div class="pct" id="pct">0%</div>
  </div>
  <script>
    window.__set = function(p, m, t){
      document.getElementById('fill').style.width = Math.max(0, Math.min(100, p||0)) + '%';
      document.getElementById('pct').textContent = Math.round(p||0) + '%';
      document.getElementById('msg').textContent = m || '';
      if (t) document.getElementById('title').textContent = t;
    };
  </script>
</body></html>`;
}

function openProgressWindow(title) {
  if (progressWin && !progressWin.isDestroyed()) {
    progressWin.show();
    progressWin.focus();
    return;
  }
  progressWin = new BrowserWindow({
    width: 420,
    height: 180,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    title: title || "PM Design 更新",
    show: true,
    alwaysOnTop: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  progressWin.setMenuBarVisibility(false);
  progressWin.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(progressHtml())}`,
  );
  progressWin.on("closed", () => {
    progressWin = null;
  });
}

function refreshProgressWindow(title) {
  if (!progressWin || progressWin.isDestroyed()) return;
  const msg = lastMessage || "下载中…";
  const pct = downloadPercent || 0;
  const js = `window.__set && window.__set(${JSON.stringify(pct)}, ${JSON.stringify(msg)}, ${JSON.stringify(title || "")})`;
  progressWin.webContents.executeJavaScript(js).catch(() => undefined);
}

function closeProgressWindow() {
  if (progressPulse) {
    clearInterval(progressPulse);
    progressPulse = null;
  }
  if (progressWin && !progressWin.isDestroyed()) {
    progressWin.close();
  }
  progressWin = null;
}

function startProgressPulse() {
  if (progressPulse) clearInterval(progressPulse);
  downloadStartedAt = Date.now();
  progressPulse = setInterval(() => {
    if (status !== "downloading") return;
    const sec = Math.round((Date.now() - downloadStartedAt) / 1000);
    if (downloadPercent <= 0) {
      setState(
        "downloading",
        `正在准备差分更新，必要时会自动下载完整包，已等待 ${sec} 秒…`,
      );
    } else {
      refreshProgressWindow();
    }
  }, 1000);
}

function resolveFeedUrl() {
  const fromEnv = String(process.env.PM_DESIGN_UPDATE_FEED || "").trim();
  if (fromEnv && !/example\.com/i.test(fromEnv)) {
    return fromEnv.replace(/\/$/, "");
  }
  const candidates = [];
  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, "update-config.json"));
  }
  candidates.push(path.join(__dirname, "update-config.json"));
  for (const p of candidates) {
    try {
      if (!fs.existsSync(p)) continue;
      const j = JSON.parse(fs.readFileSync(p, "utf8"));
      const url = String(j.feedUrl || "").trim();
      if (!url || /example\.com/i.test(url)) continue;
      return url.replace(/\/$/, "");
    } catch {
      /* ignore */
    }
  }
  return "";
}

function configureUpdater() {
  const feedUrl = resolveFeedUrl();
  if (!feedUrl) {
    return { ok: false, reason: "未配置更新源（PM_DESIGN_UPDATE_FEED 或 update-config.json）" };
  }
  let updater;
  try {
    updater = getAutoUpdater();
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
  updater.setFeedURL({ provider: "generic", url: feedUrl });
  updater.autoDownload = false;
  // 未签名 macOS 不能进入 Squirrel.Mac 的签名安装阶段，否则下载完成后会报
  // “Could not get code signature for running application”，并在退出前中断。
  // macOS 由下方 quitAndInstallMac 的外部替换脚本负责退出、替换和重开；
  // Windows 仍使用 electron-updater 官方安装流程。
  updater.autoInstallOnAppQuit = shouldUseNativeAutoInstall();
  try {
    // Mac 与 Windows 均优先使用 electron-builder 生成的 blockmap 差分下载。
    // 本地没有旧包缓存、CDN 不支持 Range 或差分校验失败时，
    // electron-updater 会自动回退到完整安装包，不能牺牲更新可靠性。
    updater.disableDifferentialDownload = false;
  } catch {
    /* ignore */
  }
  try {
    updater.disableWebInstaller = true;
  } catch {
    /* ignore */
  }
  try {
    updater.forceDevUpdateConfig = true;
  } catch {
    /* ignore */
  }
  try {
    updater.logger = {
      info: (...a) => console.log("[updater]", ...a),
      warn: (...a) => console.warn("[updater]", ...a),
      error: (...a) => {
        console.error("[updater]", ...a);
        if (process.platform === 'win32' && /fallback to full download/i.test(a.join(' '))) {
          windowsFallback = true;
          downloadPercent = 0;
          try {
            const logs = app.getPath('logs');fs.mkdirSync(logs,{recursive:true});
            const file = path.join(logs,'windows-update.log');
            if(fs.existsSync(file)&&fs.statSync(file).size>1024*1024)fs.renameSync(file,file+'.previous');
            fs.appendFileSync(file,JSON.stringify({at:new Date().toISOString(),currentVersion:app.getVersion(),targetVersion:availableInfo?.version,message:a.join(' ').slice(0,8000)})+'\n');
          } catch (_) { /* A diagnostic write must never interrupt an update. */ }
          setState('downloading','差分更新未通过校验或无法继续，正在改用完整安装包…');
        }
      },
      debug: (...a) => console.log("[updater:debug]", ...a),
    };
  } catch {
    /* ignore */
  }
  return { ok: true, feedUrl };
}

function wireUpdaterEvents() {
  if (wired) return;
  const updater = getAutoUpdater();
  wired = true;

  updater.on("checking-for-update", () => {
    setState("checking", "正在检查更新…");
  });

  updater.on("update-available", (info) => {
    // 某些 updater 版本在 downloadUpdate() 内会再次发 available；此时不能
    // 清掉用户刚设置的一键安装意图。
    if (!(installRequested && status === "downloading")) {
      installRequested = false;
      installScheduled = false;
      installationStarted = false;
    }
    const notes = pickReleaseNotes(info);
    availableInfo = {
      version: String(info.version || ""),
      releaseDate: info.releaseDate ? String(info.releaseDate) : undefined,
      ...(notes ? { releaseNotes: notes } : {}),
    };
    downloadPercent = 0;
    setState(
      "available",
      `发现新版本 v${availableInfo.version}，可下载更新`,
    );
  });

  updater.on("update-not-available", () => {
    availableInfo = null;
    setState("not-available", "已是最新版本");
  });

  updater.on("download-progress", (p) => {
    const pct = Math.round(Number(p.percent) || 0);
    downloadPercent = Math.max(0, Math.min(99, pct));
    const transferred = Number(p.transferred) || 0;
    const total = Number(p.total) || 0;
    const mb =
      total > 0
        ? `${(transferred / 1048576).toFixed(1)}/${(total / 1048576).toFixed(1)} MB`
        : "";
    setState(
      "downloading",
      pct>=100?"下载完成，正在组装并校验更新包…":`${windowsFallback?"正在下载完整安装包":"正在下载更新"}… ${downloadPercent}%${mb ? `（${mb}）` : ""}`,
    );
  });

  updater.on("update-downloaded", (info) => {
    downloadPercent = 100;
    const notes = pickReleaseNotes(info) || availableInfo?.releaseNotes || "";
    availableInfo = {
      version: String(info.version || availableInfo?.version || ""),
      releaseDate: info.releaseDate ? String(info.releaseDate) : undefined,
      ...(notes ? { releaseNotes: notes } : {}),
    };
    const fileHint =
      info && (info.downloadedFile || info.path || info.file)
        ? String(info.downloadedFile || info.path || info.file)
        : "";
    if (fileHint && fs.existsSync(fileHint)) {
      downloadedFilePath = fileHint;
    }
    if (process.platform === "darwin" && downloadedFilePath) {
      try {
        const result = persistMacUpdateCache({
          downloadedZip: downloadedFilePath,
          cacheDir: primaryMacUpdaterCacheDir(),
          durableDir: durableMacUpdaterCacheDir(),
        });
        console.log("[updater] persistent differential cache", result);
      } catch (error) {
        console.warn("[updater] unable to persist differential cache", error);
      }
    }
    setState(
      "downloaded",
      `更新已下载（v${availableInfo.version}），正在准备安装…`,
    );
    // 关键路径：安装由真实的下载完成事件直接触发，不再等待
    // autoUpdater.downloadUpdate() Promise 返回。未签名 macOS 上该 Promise
    // 偶发长期 pending，旧逻辑因此会永远停在 100%。
    scheduleRequestedInstall();
  });

  updater.on("error", (err) => {
    installationStarted = false;
    installRequested = false;
    installScheduled = false;
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[updater] error", err);
    setState("error", `更新失败：${msg}`);
  });
}

function getSnapshot() {
  return {
    status,
    message: lastMessage,
    percent: downloadPercent,
    available: availableInfo,
    currentVersion: app.getVersion(),
    feedConfigured: Boolean(resolveFeedUrl()),
    isPackaged: app.isPackaged,
  };
}

async function checkForUpdates({ silent = false } = {}) {
  if (["downloading", "downloaded"].includes(status) || installationStarted) return getSnapshot();
  if (!app.isPackaged) {
    return setState(
      "error",
      "开发模式不检查更新（请使用打包后的桌面应用）",
    );
  }
  const cfg = configureUpdater();
  if (!cfg.ok) return setState("error", cfg.reason);
  wireUpdaterEvents();
  if (updateCheckPromise) return updateCheckPromise;
  updateCheckPromise = (async () => {
    try {
      const result = await getAutoUpdater().checkForUpdates();
      await new Promise((r) => setTimeout(r, 100));
      if (!result && !silent && status === "checking") {
        return setState("error", "无法连接更新服务器");
      }
      return getSnapshot();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return setState("error", msg);
    }
  })();
  try {
    return await updateCheckPromise;
  } finally {
    updateCheckPromise = null;
  }
}

async function downloadUpdate(opts = {}) {
  if (!app.isPackaged) {
    return setState("error", "开发模式无法下载更新");
  }
  const cfg = configureUpdater();
  if (!cfg.ok) return setState("error", cfg.reason);
  wireUpdaterEvents();

  // 点击时重新读取 latest 清单，跨版本直接下载最新包；不能复用上次检查的旧目标。
  if (status === "downloading" || installationStarted) return getSnapshot();
  const requestedInstall = installRequested;
  const latest = await checkForUpdates({ silent: true });
  installRequested = requestedInstall;
  if (latest.status !== "available") return latest;

  if (process.platform === "darwin") {
    try {
      const restored = restoreMacUpdateCache({
        cacheDir: primaryMacUpdaterCacheDir(),
        durableDir: durableMacUpdaterCacheDir(),
      });
      if (restored.restored) {
        console.log("[updater] restored persistent differential cache", restored);
      }
    } catch (error) {
      console.warn("[updater] unable to restore differential cache", error);
    }
  }

  const timeoutMs = Number(opts.timeoutMs || 10 * 60 * 1000);
  const showWindow = opts.showWindow !== false;

  try {
    downloadPercent = 0;
    windowsFallback = false;
    downloadedFilePath = null;
    setState(
      "downloading",
      "开始下载更新（优先差分下载，必要时自动下载完整包）…",
    );
    if (showWindow) {
      openProgressWindow("正在下载更新");
      await new Promise((r) => setTimeout(r, 200));
      refreshProgressWindow("正在下载更新");
      startProgressPulse();
    }
    for (const win of BrowserWindow.getAllWindows()) {
      if (win !== progressWin && !win.isDestroyed()) win.show();
    }

    const updater = getAutoUpdater();
    // macOS 上 downloadUpdate() 偶发不 resolve，但 update-downloaded 已真实触发。
    // 同时等待 Promise 与事件，防止进度窗停在 100% 而永远不启动安装脚本。
    await awaitUpdateDownloadCompletion({
      updater,
      startDownload: () => updater.downloadUpdate(),
      timeoutMs,
    });

    if (status !== "downloaded") await new Promise((r) => setTimeout(r, 400));
    if (status === "error") {
      closeProgressWindow();
      return getSnapshot();
    }
    if (status !== "downloaded") {
      setState(
        "downloaded",
        `更新已下载（v${availableInfo?.version || ""}），正在准备安装…`,
      );
    }
    closeProgressWindow();
    return getSnapshot();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    setState("error", `更新失败：${msg}`);
    closeProgressWindow();
    return getSnapshot();
  }
}

/** 当前正在运行的 .app 路径（用户可能不在 /Applications） */
function resolveInstalledAppPath() {
  if (process.platform !== "darwin") {
    return path.join("/Applications", "PM Design.app");
  }
  const exec = String(process.execPath || "");
  const marker = ".app/";
  const idx = exec.indexOf(marker);
  if (idx !== -1) {
    return exec.slice(0, idx + ".app".length);
  }
  const fallback = path.join("/Applications", "PM Design.app");
  if (fs.existsSync(fallback)) return fallback;
  return fallback;
}

function updaterCacheRoots() {
  const home = os.homedir();
  const roots = [
    path.join(home, "Library/Caches/@pm-designdesktop-updater"),
    path.join(home, "Library/Caches/pm-design-updater"),
    path.join(home, "Library/Caches/@pm-design/desktop-updater"),
  ];
  try {
    roots.unshift(path.join(app.getPath("userData"), "..", "Caches"));
  } catch {
    /* ignore */
  }
  try {
    const cache = app.getPath("cache");
    roots.unshift(path.join(cache, "@pm-designdesktop-updater"));
    roots.unshift(path.join(cache, "pm-design-updater"));
  } catch {
    /* ignore */
  }
  return [...new Set(roots.map((p) => path.normalize(p)))];
}

function primaryMacUpdaterCacheDir() {
  return path.join(os.homedir(), "Library/Caches/@pm-designdesktop-updater");
}

function durableMacUpdaterCacheDir() {
  return path.join(app.getPath("userData"), "update-cache");
}

function collectZipCandidates() {
  /** @type {Array<{ path: string; mtime: number; size: number }>} */
  const found = [];
  const pushIfZip = (p) => {
    try {
      if (!p || !fs.existsSync(p)) return;
      const st = fs.statSync(p);
      if (!st.isFile() || st.size < 1000) return;
      if (!String(p).toLowerCase().endsWith(".zip")) return;
      found.push({ path: p, mtime: st.mtimeMs, size: st.size });
    } catch {
      /* ignore */
    }
  };

  if (downloadedFilePath) pushIfZip(downloadedFilePath);

  const version = String(availableInfo?.version || "").trim();
  const arch = process.arch === "arm64" ? "arm64" : "x64";
  const nameHints = [];
  if (version) {
    nameHints.push(`PM-Design-${version}-mac-${arch}.zip`);
    nameHints.push(`PM-Design-${version}-mac-x64.zip`);
    nameHints.push(`PM-Design-${version}-mac-arm64.zip`);
  }

  for (const root of updaterCacheRoots()) {
    pushIfZip(path.join(root, "update.zip"));
    for (const hint of nameHints) {
      pushIfZip(path.join(root, "pending", hint));
      pushIfZip(path.join(root, hint));
    }
    for (const sub of ["pending", "pending-update", ""]) {
      const dir = sub ? path.join(root, sub) : root;
      try {
        if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
        for (const name of fs.readdirSync(dir)) {
          if (!name.toLowerCase().endsWith(".zip")) continue;
          if (version && !name.includes(version) && name !== "update.zip") {
            // 仍收集，最后按 mtime 选最新
          }
          pushIfZip(path.join(dir, name));
        }
      } catch {
        /* ignore */
      }
    }
  }

  // 版本优先，其次最新修改
  found.sort((a, b) => {
    const aHit = version && path.basename(a.path).includes(version) ? 1 : 0;
    const bHit = version && path.basename(b.path).includes(version) ? 1 : 0;
    if (aHit !== bHit) return bHit - aHit;
    const aArch = path.basename(a.path).includes(`mac-${arch}`) ? 1 : 0;
    const bArch = path.basename(b.path).includes(`mac-${arch}`) ? 1 : 0;
    if (aArch !== bArch) return bArch - aArch;
    return b.mtime - a.mtime;
  });
  return found;
}

function findDownloadedZip() {
  const list = collectZipCandidates();
  return list[0]?.path || null;
}

/**
 * macOS 未签名时 electron-updater.quitAndInstall 经常无反应。
 * 用外部脚本：等进程退出 → 解压 zip 替换当前 .app → 再打开。
 * 版本号以打包产物为准，不再改写 asar。
 */
function quitAndInstallMac() {
  const zip = findDownloadedZip();
  if (!zip) {
    dialog.showErrorBox(
      "安装更新失败",
      "找不到已下载的更新包。请重新检查更新并下载。",
    );
    return { ok: false, message: "找不到更新包" };
  }

  const version = String(availableInfo?.version || app.getVersion() || "");
  const destApp = resolveInstalledAppPath();
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), "pm-design-upd-"));
  const scriptPath = path.join(staging, "install-and-relaunch.sh");
  const logDir = path.join(app.getPath("userData"), "logs");
  fs.mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, `update-install-${Date.now()}.log`);
  fs.copyFileSync(path.join(__dirname, "installMacUpdate.sh"), scriptPath);

  const child = spawn("/bin/bash", [scriptPath, String(process.pid), zip, destApp, staging, logPath, version], {
    detached: true,
    stdio: "ignore",
  });
  child.once("error", (err) => {
    installationStarted = false;
    installRequested = false;
    closeProgressWindow();
    setState("error", `无法启动更新安装程序：${err.message}`);
    dialog.showErrorBox("安装更新失败", `无法启动更新安装程序：${err.message}`);
  });
  let preparationTimer = null;
  let readyToQuit = false;
  child.once("exit", (code) => {
    if (preparationTimer) clearInterval(preparationTimer);
    if (!readyToQuit) {
      installationStarted = false;
      installRequested = false;
      closeProgressWindow();
      setState("error", "更新准备失败，当前应用未退出，请重试或查看更新日志");
    }
  });
  child.once("spawn", () => {
    child.unref();
    setState("downloaded", "正在准备并校验更新，应用将在准备完成后重启…");
    const started = Date.now();
    preparationTimer = setInterval(() => {
      if (!fs.existsSync(path.join(staging, "ready"))) {
        if (Date.now() - started > 10 * 60 * 1000) {
          clearInterval(preparationTimer);
          child.kill();
          installationStarted = false;
          installRequested = false;
          closeProgressWindow();
          setState("error", "更新准备超时，当前应用未退出，请稍后重试");
        }
        return;
      }
      clearInterval(preparationTimer);
      readyToQuit = true;
      try {
        stopServerFn?.();
      } catch {
        /* ignore */
      }
      closeProgressWindow();
      setState("downloaded", "正在关闭并安装新版本，请稍候…");
      for (const win of BrowserWindow.getAllWindows()) {
        try {
          win.removeAllListeners("close");
          win.destroy();
        } catch {
          /* ignore */
        }
      }
      setTimeout(() => app.exit(0), 400);

    }, 100);
  });

  return { ok: true };
}

/** 下载完成后立即安装（设置页一键） */
async function downloadAndInstall() {
  if (!app.isPackaged) {
    return setState("error", "开发模式无法下载更新");
  }
  installRequested = true;
  installScheduled = false;
  installationStarted = false;
  const snap = await downloadUpdate({ showWindow: true });
  if (snap.status === "error") {
    installRequested = false;
    return snap;
  }
  if (snap.status !== "downloaded" && snap.status !== "downloading") {
    installRequested = false;
    return snap;
  }
  // update-downloaded 事件可能已经直接启动了安装。
  if (installationStarted || installScheduled) return getSnapshot();
  if (snap.status !== "downloaded" && !findDownloadedZip()) {
    installRequested = false;
    return setState("error", "下载未完成，请重试");
  }
  const result = quitAndInstall();
  if (!result.ok) {
    return setState("error", result.message || "安装失败");
  }
  return getSnapshot();
}

function scheduleRequestedInstall() {
  if (!installRequested || installScheduled || installationStarted) return;
  installScheduled = true;
  setImmediate(() => {
    installScheduled = false;
    if (!installRequested || installationStarted || status !== "downloaded") {
      return;
    }
    const result = quitAndInstall();
    if (!result.ok) {
      installRequested = false;
      setState("error", result.message || "安装失败");
    }
  });
}

function quitAndInstall() {
  if (installationStarted) return { ok: true, alreadyStarted: true };
  installationStarted = true;
  if (process.platform === "darwin") {
    const result = quitAndInstallMac();
    if (!result.ok) installationStarted = false;
    return result;
  }
  // electron-updater quits only after accepting the installer handoff. Keep the
  // app/server alive on synchronous failures; before-quit owns server shutdown.
  try {
    getAutoUpdater().quitAndInstall(false, true);
    return { ok: true };
  } catch (err) {
    installationStarted = false;
    installRequested = false;
    const message = err instanceof Error ? err.message : String(err);
    setState('error', '安装更新失败：'+message);
    dialog.showErrorBox('安装更新失败', message);
    return { ok:false, message };
  }
}

function registerUpdateIpc(opts = {}) {
  ipcMain.handle("pm-update:release-highlights", () => readInstalledRelease(process.resourcesPath, app.getPath("userData"), app.getVersion()));
  ipcMain.handle("pm-update:acknowledge-highlights", (_event, version) => {
    if (version !== app.getVersion()) throw new Error("只能确认当前已安装版本的更新内容");
    return acknowledgeRelease(app.getPath("userData"), version);
  });
  stopServerFn = typeof opts.stopServer === "function" ? opts.stopServer : null;
  ipcMain.handle("pm-update:get-status", () => getSnapshot());
  ipcMain.handle("pm-update:check", async () => checkForUpdates({ silent: false }));
  ipcMain.handle("pm-update:download", async () =>
    downloadUpdate({ showWindow: true }),
  );
  ipcMain.handle("pm-update:download-and-install", async () =>
    downloadAndInstall(),
  );
  ipcMain.handle("pm-update:install", () => {
    if (status !== "downloaded" && !findDownloadedZip()) {
      return { ok: false, message: "请先下载完成更新" };
    }
    installRequested = true;
    return quitAndInstall();
  });
}

/** 启动发现新版本时弹一次：是否立即下载并安装 */
async function promptStartupUpdate() {
  const version = String(availableInfo?.version || "").trim();
  if (!version || status !== "available" || promptedVersions.has(version)) return;
  promptedVersions.add(version);

  const win =
    BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  const notes = String(availableInfo?.releaseNotes || "").trim();
  const detailParts = [
    notes ? `更新内容：\n${notes}` : "",
    "是否现在下载并安装？将优先下载差分内容，必要时自动回退完整包；完成后会自动重启应用。",
    "也可稍后在首页或「设置 → 应用更新」一键更新。",
  ].filter(Boolean);

  const result = await dialog.showMessageBox(win || undefined, {
    type: "info",
    buttons: ["一键更新", "稍后"],
    defaultId: 0,
    cancelId: 1,
    title: "发现新版本",
    message: `发现 v${version}`,
    detail: detailParts.join("\n\n"),
    noLink: true,
  });

  if (result.response !== 0) {
    setState(
      "available",
      `发现新版本 v${version}，可到「设置 → 应用更新」安装`,
    );
    return;
  }

  try {
    await downloadAndInstall();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[updater] startup downloadAndInstall", err);
    dialog.showErrorBox("更新失败", msg);
  }
}

function scheduleStartupCheck(onBeforeQuit) {
  if (!app.isPackaged) return;
  if (typeof onBeforeQuit === "function") stopServerFn = onBeforeQuit;
  const cfg = configureUpdater();
  if (!cfg.ok) return;
  wireUpdaterEvents();

  try {
    getAutoUpdater().on("before-quit-for-update", () => {
      try {
        stopServerFn?.();
      } catch {
        /* ignore */
      }
    });
  } catch {
    return;
  }

  const runBackgroundCheck = async () => {
    try {
      await checkForUpdates({ silent: true });
      if (status === "available") await promptStartupUpdate();
    } catch (err) {
      console.error("[updater] background check", err);
    }
  };

  setTimeout(
    () => void runBackgroundCheck(),
    Number(process.env.PM_DESIGN_UPDATE_CHECK_DELAY_MS || 5000),
  );
  if (recurringCheckTimer) clearInterval(recurringCheckTimer);
  const intervalMs = Math.max(
    60_000,
    Number(process.env.PM_DESIGN_UPDATE_CHECK_INTERVAL_MS || 15 * 60 * 1000),
  );
  recurringCheckTimer = setInterval(() => void runBackgroundCheck(), intervalMs);
}

module.exports = {
  registerUpdateIpc,
  scheduleStartupCheck,
  checkForUpdates,
  downloadAndInstall,
  getSnapshot,
};
