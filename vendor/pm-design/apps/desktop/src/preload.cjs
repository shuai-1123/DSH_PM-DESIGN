/**
 * 预留给渲染进程的安全 API（含应用内更新）
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("pmDesignDesktop", {
  isDesktop: true,
  openReviewWindow: (context) => ipcRenderer.invoke('pm-review:open',context),
  onReviewCompleted: (callback) => {
    const handler=(_event,payload)=>callback(payload);
    ipcRenderer.on('pm-review:completed',handler);
    return ()=>ipcRenderer.removeListener('pm-review:completed',handler);
  },
  platform: process.platform,
  notifyGenerationComplete: () => ipcRenderer.invoke("pm-generation:complete"),
  showGenerationActivity: (tasks) => ipcRenderer.invoke("pm-generation:activity",tasks),
  getVersion: () => ipcRenderer.invoke("pm-update:get-status").then((s) => s.currentVersion),
  getReleaseHighlights: () => ipcRenderer.invoke("pm-update:release-highlights"),
  acknowledgeReleaseHighlights: (version) => ipcRenderer.invoke("pm-update:acknowledge-highlights", version),
  getUpdateStatus: () => ipcRenderer.invoke("pm-update:get-status"),
  checkForUpdates: () => ipcRenderer.invoke("pm-update:check"),
  downloadUpdate: () => ipcRenderer.invoke("pm-update:download"),
  downloadAndInstall: () => ipcRenderer.invoke("pm-update:download-and-install"),
  quitAndInstall: () => ipcRenderer.invoke("pm-update:install"),
  uninstall: () => ipcRenderer.invoke("pm-uninstall:prompt"),
  /** @deprecated 使用 uninstall */
  uninstallApp: () => ipcRenderer.invoke("pm-uninstall:prompt"),
  getDataStorageStatus: () => ipcRenderer.invoke("pm-storage:get-status"),
  chooseDataStorageFolder: () => ipcRenderer.invoke("pm-storage:choose-folder"),
  openDataStorageFolder: () => ipcRenderer.invoke("pm-storage:open-folder"),
  getPluginUpdateStatus: () => ipcRenderer.invoke("pm-plugin-update:get-status"),
  updateInstalledPlugins: () => ipcRenderer.invoke("pm-plugin-update:run"),
  onUpdateEvent: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("pm-update-event", handler);
    return () => ipcRenderer.removeListener("pm-update-event", handler);
  },
  /** @deprecated 使用 onUpdateEvent */
  onUpdateStatus: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_event, payload) => {
      const status = String(payload?.status || "idle");
      callback({
        phase: status,
        percent: payload?.percent,
        version: payload?.available?.version || "",
        message: payload?.message || "",
      });
    };
    ipcRenderer.on("pm-update-event", handler);
    return () => ipcRenderer.removeListener("pm-update-event", handler);
  },
});

ipcRenderer.on('pm-startup:progress', (_event, progress) => {
  const message=document.getElementById('startup-message'),elapsed=document.getElementById('startup-elapsed');
  if(message)message.textContent=String(progress?.message||'正在启动本地服务');
  if(elapsed)elapsed.textContent=progress?.elapsedSec>0?'已等待 '+Math.floor(progress.elapsedSec)+' 秒':'';
});
