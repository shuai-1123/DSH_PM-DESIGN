/**
 * 卸载：移到废纸篓时提示；设置/菜单可手动卸载。
 * 彻底卸载会删除 userData（项目、账号、设置），然后退出。
 */
const { app, dialog, Menu, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

/** @type {null | (() => void)} */
let stopServerFn = null;
let promptOpen = false;
let watchTimer = null;
/** @type {fs.FSWatcher[]} */
let watchers = [];

function getAppBundlePath() {
  if (!app.isPackaged) return null;
  // .../PM Design.app/Contents/MacOS/PM Design → .../PM Design.app
  if (process.platform === "darwin") {
    return path.resolve(process.execPath, "..", "..", "..");
  }
  // Windows: .../PM Design.exe 所在目录即安装目录
  return path.dirname(process.execPath);
}

function isInTrash(p) {
  if (!p) return false;
  const normalized = p.replace(/\\/g, "/");
  const lower = normalized.toLowerCase();
  if (lower.includes("/.trash/") || lower.includes("/trash/")) return true;
  // 废纸篓目录本身
  try {
    const trash = path.join(os.homedir(), ".Trash");
    const real = fs.existsSync(p) ? fs.realpathSync(p) : p;
    if (real === trash || real.startsWith(trash + path.sep)) return true;
  } catch {
    /* ignore */
  }
  return false;
}

function rmDirSafe(dir) {
  if (!dir || !fs.existsSync(dir)) return;
  fs.rmSync(dir, { recursive: true, force: true });
}

function performUninstall() {
  try {
    if (typeof stopServerFn === "function") stopServerFn();
  } catch {
    /* ignore */
  }

  const userData = app.getPath("userData");
  try {
    // 先清数据子目录，再尽量清整个 userData
    rmDirSafe(path.join(userData, "data"));
    rmDirSafe(userData);
  } catch (err) {
    console.error("[uninstall] 删除 userData 失败", err);
  }

  // 标记下次不要自动恢复
  app.exit(0);
}

/**
 * @param {{ reason: 'trash' | 'missing' | 'menu' | 'settings' }} opts
 */
async function promptUninstall(opts) {
  if (promptOpen) return;
  promptOpen = true;

  const fromTrash = opts.reason === "trash" || opts.reason === "missing";
  const message = fromTrash
    ? "检测到 PM Design 已被移到废纸篓（或已从安装位置移除）。"
    : "确定要卸载 PM Design 吗？";
  const detail = fromTrash
    ? "可以选择彻底卸载：删除本机保存的项目、账号与设置数据（无法恢复）。若只想关掉程序，选「仅退出」。"
    : "彻底卸载将删除本机保存的项目、账号与设置数据，且无法恢复。应用文件请自行移到废纸篓。";

  const buttons = fromTrash
    ? ["彻底卸载", "仅退出"]
    : ["彻底卸载", "取消"];

  const win = BrowserWindow.getFocusedWindow();
  const result = await dialog.showMessageBox(win || undefined, {
    type: "warning",
    title: "卸载 PM Design",
    message,
    detail,
    buttons,
    defaultId: 0,
    cancelId: fromTrash ? 1 : 1,
    noLink: true,
  });

  if (result.response === 0) {
    performUninstall();
    return;
  }

  if (fromTrash) {
    // 仅退出
    try {
      if (typeof stopServerFn === "function") stopServerFn();
    } catch {
      /* ignore */
    }
    app.quit();
    return;
  }

  promptOpen = false;
}

function checkBundleLocation() {
  if (!app.isPackaged) return;
  const bundle = getAppBundlePath();
  if (!bundle) return;

  if (isInTrash(bundle)) {
    void promptUninstall({ reason: "trash" });
    return;
  }

  // 安装位置已不存在（拖走过程中偶发）
  if (!fs.existsSync(bundle)) {
    // 再找废纸篓里是否有同名
    const trashCopy = path.join(os.homedir(), ".Trash", path.basename(bundle));
    if (fs.existsSync(trashCopy) || process.platform === "darwin") {
      void promptUninstall({ reason: "trash" });
    } else {
      void promptUninstall({ reason: "missing" });
    }
  }
}

function startTrashWatch() {
  if (!app.isPackaged) return;
  stopTrashWatch();

  // 启动时若已在废纸篓
  checkBundleLocation();

  watchTimer = setInterval(() => {
    checkBundleLocation();
  }, 1500);

  const bundle = getAppBundlePath();
  if (bundle) {
    const parent = path.dirname(bundle);
    try {
      if (fs.existsSync(parent)) {
        const w = fs.watch(parent, () => {
          checkBundleLocation();
        });
        watchers.push(w);
      }
    } catch {
      /* ignore */
    }
  }

  // 监视废纸篓目录：应用被扔进来时触发
  if (process.platform === "darwin") {
    const trash = path.join(os.homedir(), ".Trash");
    try {
      if (fs.existsSync(trash)) {
        const w = fs.watch(trash, (_event, filename) => {
          if (!filename) {
            checkBundleLocation();
            return;
          }
          if (String(filename).includes("PM Design")) {
            void promptUninstall({ reason: "trash" });
          } else {
            checkBundleLocation();
          }
        });
        watchers.push(w);
      }
    } catch {
      /* ignore */
    }
  }
}

function stopTrashWatch() {
  if (watchTimer) {
    clearInterval(watchTimer);
    watchTimer = null;
  }
  for (const w of watchers) {
    try {
      w.close();
    } catch {
      /* ignore */
    }
  }
  watchers = [];
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";
  /** @type {Electron.MenuItemConstructorOptions[]} */
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" },
              { type: "separator" },
              {
                label: "卸载 PM Design…",
                click: () => {
                  void promptUninstall({ reason: "menu" });
                },
              },
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          },
        ]
      : []),
    {
      label: "编辑",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "窗口",
      submenu: [{ role: "minimize" }, { role: "close" }],
    },
    ...(!isMac
      ? [
          {
            label: "帮助",
            submenu: [
              {
                label: "卸载 PM Design…",
                click: () => {
                  void promptUninstall({ reason: "menu" });
                },
              },
            ],
          },
        ]
      : []),
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/**
 * @param {{ stopServer: () => void }} opts
 */
function registerUninstall(opts) {
  stopServerFn = opts.stopServer;
  const { ipcMain } = require("electron");
  ipcMain.handle("pm-uninstall:prompt", async () => {
    await promptUninstall({ reason: "settings" });
    return { ok: true };
  });
}

module.exports = {
  registerUninstall,
  startTrashWatch,
  stopTrashWatch,
  promptUninstall,
  buildAppMenu,
  getAppBundlePath,
  isInTrash,
};
