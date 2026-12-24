const fs = require("node:fs");
const path = require("node:path");

const STORAGE_CONFIG_FILE = "data-storage.json";
const DATA_FOLDER_NAME = "PM Design Data";

function defaultDataDir(userDataDir) {
  return path.join(userDataDir, "data");
}

function storageConfigPath(userDataDir) {
  return path.join(userDataDir, STORAGE_CONFIG_FILE);
}

function readConfiguredDataDir(userDataDir) {
  try {
    const raw = JSON.parse(fs.readFileSync(storageConfigPath(userDataDir), "utf8"));
    const value = String(raw?.dataDir || "").trim();
    return value ? path.resolve(value) : null;
  } catch {
    return null;
  }
}

function resolveDataDir(userDataDir, env = process.env) {
  const envPath = String(env.PM_DESIGN_DATA_DIR || "").trim();
  if (envPath) return path.resolve(envPath);
  return readConfiguredDataDir(userDataDir) || defaultDataDir(userDataDir);
}

function appSupportRoot(userDataDir) {
  const parent = path.dirname(path.resolve(userDataDir));
  return path.basename(parent).startsWith("@") ? path.dirname(parent) : parent;
}

function legacyDataDirCandidates(userDataDir) {
  const root = appSupportRoot(userDataDir);
  return [
    path.join(root, "PM-Design", "data"),
    path.join(root, "PM Design", "data"),
  ];
}

/**
 * Finds data created before the desktop package started using its scoped
 * package name as userData. Explicit environment/config choices always win.
 */
function findExistingLegacyDataDir(userDataDir, env = process.env) {
  if (String(env.PM_DESIGN_DATA_DIR || "").trim()) return null;
  if (readConfiguredDataDir(userDataDir)) return null;

  const fallback = defaultDataDir(userDataDir);
  return (
    legacyDataDirCandidates(userDataDir).find(
      (candidate) =>
        !samePath(candidate, fallback) &&
        fs.existsSync(path.join(candidate, "pm-design.sqlite")),
    ) || null
  );
}

function writeConfiguredDataDir(userDataDir, dataDir) {
  fs.mkdirSync(userDataDir, { recursive: true });
  const target = storageConfigPath(userDataDir);
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(
    temp,
    `${JSON.stringify({ dataDir: path.resolve(dataDir) }, null, 2)}\n`,
    "utf8",
  );
  fs.renameSync(temp, target);
}

function restoreConfiguredDataDir(userDataDir, previousConfiguredDir) {
  if (previousConfiguredDir) {
    writeConfiguredDataDir(userDataDir, previousConfiguredDir);
    return;
  }
  try {
    fs.unlinkSync(storageConfigPath(userDataDir));
  } catch (err) {
    if (err?.code !== "ENOENT") throw err;
  }
}

function destinationFromSelection(selectedDir) {
  const selected = path.resolve(selectedDir);
  if (path.basename(selected).toLowerCase() === DATA_FOLDER_NAME.toLowerCase()) {
    return selected;
  }
  if (fs.existsSync(path.join(selected, "pm-design.sqlite"))) return selected;
  return path.join(selected, DATA_FOLDER_NAME);
}

function isCloudSyncedPath(value) {
  const normalized = path.resolve(value).replace(/\\/g, "/").toLowerCase();
  return (
    normalized.includes("/mobile documents/") ||
    normalized.includes("/com~apple~clouddocs/") ||
    normalized.includes("/icloud") ||
    normalized.includes("/dropbox/") ||
    normalized.includes("/google drive/") ||
    normalized.includes("/onedrive/")
  );
}

function samePath(a, b) {
  const normalize = (value) => {
    const resolved = path.resolve(value);
    return process.platform === "win32" ? resolved.toLowerCase() : resolved;
  };
  return normalize(a) === normalize(b);
}

function pathsAreNested(a, b) {
  const left = path.resolve(a);
  const right = path.resolve(b);
  const leftToRight = path.relative(left, right);
  const rightToLeft = path.relative(right, left);
  return (
    (!leftToRight.startsWith("..") && !path.isAbsolute(leftToRight)) ||
    (!rightToLeft.startsWith("..") && !path.isAbsolute(rightToLeft))
  );
}

function directoryHasEntries(dir) {
  try {
    return fs.readdirSync(dir).length > 0;
  } catch (err) {
    if (err?.code === "ENOENT") return false;
    throw err;
  }
}

function assertWritableParent(targetDir) {
  const parent = path.dirname(targetDir);
  fs.mkdirSync(parent, { recursive: true });
  const probe = path.join(parent, `.pm-design-write-test-${process.pid}-${Date.now()}`);
  fs.writeFileSync(probe, "ok", "utf8");
  fs.unlinkSync(probe);
}

async function copyDataDirectory(sourceDir, targetDir) {
  const source = path.resolve(sourceDir);
  const target = path.resolve(targetDir);
  if (samePath(source, target)) return;
  if (pathsAreNested(source, target)) {
    throw new Error("新的数据目录不能位于当前数据目录内部或包含当前数据目录");
  }
  if (!fs.existsSync(path.join(source, "pm-design.sqlite"))) {
    throw new Error("当前数据目录缺少 pm-design.sqlite，无法迁移");
  }
  if (directoryHasEntries(target)) {
    throw new Error("目标数据目录不是空文件夹，无法迁移以避免覆盖文件");
  }

  assertWritableParent(target);
  const parent = path.dirname(target);
  const staging = path.join(
    parent,
    `.${path.basename(target)}.migrating-${process.pid}-${Date.now()}`,
  );
  try {
    await fs.promises.cp(source, staging, { recursive: true, errorOnExist: true });
    if (!fs.existsSync(path.join(staging, "pm-design.sqlite"))) {
      throw new Error("迁移后的数据校验失败：数据库文件不存在");
    }
    if (fs.existsSync(target)) await fs.promises.rmdir(target);
    await fs.promises.rename(staging, target);
  } catch (err) {
    try {
      await fs.promises.rm(staging, { recursive: true, force: true });
    } catch {
      /* ignore cleanup failure */
    }
    throw err;
  }
}

module.exports = {
  DATA_FOLDER_NAME,
  copyDataDirectory,
  defaultDataDir,
  destinationFromSelection,
  directoryHasEntries,
  isCloudSyncedPath,
  findExistingLegacyDataDir,
  legacyDataDirCandidates,
  pathsAreNested,
  readConfiguredDataDir,
  resolveDataDir,
  restoreConfiguredDataDir,
  samePath,
  storageConfigPath,
  writeConfiguredDataDir,
};
