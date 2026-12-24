/**
 * electron-updater 在部分未签名 macOS 环境中会先触发 update-downloaded，
 * 但 downloadUpdate() 返回的 Promise 迟迟不结束。安装流程必须把真实事件
 * 也视为下载完成，否则界面会停在 100%，永远走不到安装脚本。
 */
async function awaitUpdateDownloadCompletion({
  updater,
  startDownload,
  timeoutMs,
}) {
  let timer = null;
  let eventPromiseCleanup = () => {};

  const eventPromise = new Promise((resolve, reject) => {
    const onDownloaded = () => resolve("event");
    const onError = (err) =>
      reject(err instanceof Error ? err : new Error(String(err || "更新下载失败")));

    updater.once("update-downloaded", onDownloaded);
    updater.once("error", onError);

    eventPromiseCleanup = () => {
      updater.removeListener("update-downloaded", onDownloaded);
      updater.removeListener("error", onError);
    };
  });

  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("下载超时。请检查更新源是否可用后重试。")),
      timeoutMs,
    );
  });

  try {
    // 必须先注册 update-downloaded，再启动下载。命中本地缓存时事件可能很快
    // 到达，若先调用 downloadUpdate()，会存在漏接完成事件的竞态。
    const downloadPromise = startDownload();
    const source = await Promise.race([
      Promise.resolve(downloadPromise).then(() => "promise"),
      eventPromise,
      timeoutPromise,
    ]);
    return source;
  } finally {
    if (timer) clearTimeout(timer);
    eventPromiseCleanup();
    // downloadPromise 即使稍后失败，Promise.race 已经为它注册了 rejection handler，
    // 不会形成未处理拒绝，也不需要尝试取消 updater 内部 Promise。
  }
}

module.exports = { awaitUpdateDownloadCompletion };
