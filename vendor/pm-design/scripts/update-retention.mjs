const SEMVER = /^\d+\.\d+\.\d+$/;

/**
 * 更新源按用户要求保留当前版本和一个历史版本。客户端的本地缓存可能被 macOS
 * 清理；旧 blockmap 必须仍可从服务器读取，差分失败时才能被准确诊断。
 */
export function retainedUpdateVersions(releaseIndex, limit = 2) {
  const values = [
    releaseIndex?.version,
    ...(Array.isArray(releaseIndex?.history)
      ? releaseIndex.history.map((item) => item?.version)
      : []),
  ];
  const result = [];
  for (const value of values) {
    const version = String(value || "").trim();
    if (!SEMVER.test(version) || result.includes(version)) continue;
    result.push(version);
    if (result.length >= limit) break;
  }
  return result;
}

export function updateArtifactIncludeArgs(versions) {
  return versions.flatMap((version) => ["--include", `PM-Design-${version}-*`]);
}
