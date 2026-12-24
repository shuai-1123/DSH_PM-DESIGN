const fs = require("node:fs");
const path = require("node:path");

function validFile(filePath, minBytes = 1) {
  try {
    const stat = fs.statSync(filePath);
    return stat.isFile() && stat.size >= minBytes;
  } catch {
    return false;
  }
}

function newestValid(paths, minBytes = 1) {
  return paths
    .filter((filePath) => validFile(filePath, minBytes))
    .map((filePath) => ({ filePath, mtime: fs.statSync(filePath).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)[0]?.filePath || null;
}

function copyAtomic(source, destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  const temporary = `${destination}.tmp-${process.pid}`;
  fs.copyFileSync(source, temporary);
  fs.renameSync(temporary, destination);
}

/** 保存一份不受 macOS Caches 自动清理影响的上一版本更新基线。 */
function persistMacUpdateCache({ downloadedZip, cacheDir, durableDir }) {
  if (!validFile(downloadedZip, 1024)) return { ok: false, reason: "zip-missing" };
  const blockmap = newestValid([
    path.join(cacheDir, "pending", "current.blockmap"),
    path.join(cacheDir, "pending-update", "current.blockmap"),
    path.join(cacheDir, "current.blockmap"),
  ]);
  copyAtomic(downloadedZip, path.join(durableDir, "update.zip"));
  if (blockmap) copyAtomic(blockmap, path.join(durableDir, "current.blockmap"));
  return { ok: true, blockmap: Boolean(blockmap) };
}

/** Electron 缓存被系统清理时，在下载前恢复差分所需的 ZIP 与 blockmap。 */
function restoreMacUpdateCache({ cacheDir, durableDir }) {
  const durableZip = path.join(durableDir, "update.zip");
  const cachedZip = path.join(cacheDir, "update.zip");
  if (validFile(cachedZip, 1024)) return { restored: false, reason: "cache-present" };
  if (!validFile(durableZip, 1024)) return { restored: false, reason: "backup-missing" };
  copyAtomic(durableZip, cachedZip);
  const durableBlockmap = path.join(durableDir, "current.blockmap");
  if (validFile(durableBlockmap)) {
    copyAtomic(durableBlockmap, path.join(cacheDir, "current.blockmap"));
  }
  return { restored: true, blockmap: validFile(durableBlockmap) };
}

module.exports = {
  persistMacUpdateCache,
  restoreMacUpdateCache,
};
