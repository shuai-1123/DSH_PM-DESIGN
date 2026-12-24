/** 保留 electron-updater 的架构选择、差分下载与哈希校验，完成后直接交给外部安装脚本。 */
function createMacDownloadUpdater(MacUpdater) {
  return new (class extends MacUpdater {
    async updateDownloaded(_zipFileInfo, event) {
      this.dispatchUpdateDownloaded(event);
      return [event.downloadedFile];
    }
  })();
}
module.exports = { createMacDownloadUpdater };
