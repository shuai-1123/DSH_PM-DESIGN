function shouldUseNativeAutoInstall(platform = process.platform) {
  // 未签名 macOS 由 PM Design 的外部替换脚本安装，不能进入 Squirrel.Mac
  // 的代码签名校验。Windows 继续使用 electron-updater 官方安装器。
  return platform !== "darwin";
}

module.exports = { shouldUseNativeAutoInstall };
