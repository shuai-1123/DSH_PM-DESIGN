/**
 * SQLite 数据库备份：启动与关键写入后落一份；只保留最近若干份，避免重复占盘。
 */
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, DB_PATH } from "./config.js";
import { getDb } from "./db.js";
import { coalescedTask } from "./coalescedTask.js";

export const BACKUP_DIR = path.join(DATA_DIR, "backups");

/** 最多保留最近 N 份备份快照（仍受总容量上限约束） */
const KEEP_SNAPSHOTS = 5;
/** 至少保留两份可恢复备份，同时避免“大原型 × 5份”把磁盘占满。 */
const MIN_RECOVERY_SNAPSHOTS = 2;
const MAX_RECOVERY_BYTES = 2 * 1024 * 1024 * 1024;
const KEEP_LEGACY_SNAPSHOTS = 2;
const STALE_TEMP_MS = 60 * 60 * 1000;

function dayStamp(d = new Date()): string {
  // 本地日期 YYYY-MM-DD，方便按「昨天/今天」查找
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 删除多余备份及其 -shm / -wal 旁路文件 */
function unlinkBackupFamily(fullSqlitePath: string) {
  for (const p of [
    fullSqlitePath,
    `${fullSqlitePath}-shm`,
    `${fullSqlitePath}-wal`,
  ]) {
    try {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } catch {
      /* ignore */
    }
  }
}

/**
 * 最多保留最近 KEEP_SNAPSHOTS 个 pm-design-*.sqlite，且尽量控制在容量上限内；其余删除。
 * 可在启动或手动清理时调用。
 */
export function pruneOldBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return;
  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter((name) => /^pm-design-.+\.sqlite$/.test(name))
    .map((name) => {
      const full = path.join(BACKUP_DIR, name);
      let mtimeMs = 0;
      try {
        mtimeMs = fs.statSync(full).mtimeMs;
      } catch {
        /* ignore */
      }
      return { name, full, mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  const keep = files.slice(0, KEEP_SNAPSHOTS);
  let keptBytes = keep.reduce((sum, file) => {
    try { return sum + fs.statSync(file.full).size; } catch { return sum; }
  }, 0);
  while (keep.length > MIN_RECOVERY_SNAPSHOTS && keptBytes > MAX_RECOVERY_BYTES) {
    const removed = keep.pop()!;
    try { keptBytes -= fs.statSync(removed.full).size; } catch { /* ignore */ }
  }
  const toRemove = files.filter((file) => !keep.some((kept) => kept.full === file.full));
  for (const f of toRemove) {
    unlinkBackupFamily(f.full);
  }

  // 旧版本曾使用 pm-before-* 命名；它们不参与自动恢复，仅保留最新两份。
  const legacy = fs.readdirSync(BACKUP_DIR)
    .filter((name) => /^pm-before-.+\.sqlite$/.test(name))
    .map((name) => ({ name, full: path.join(BACKUP_DIR, name) }))
    .sort((a, b) => {
      try { return fs.statSync(b.full).mtimeMs - fs.statSync(a.full).mtimeMs; } catch { return 0; }
    });
  for (const file of legacy.slice(KEEP_LEGACY_SNAPSHOTS)) unlinkBackupFamily(file.full);

  // 中断的在线备份临时文件永远不能用于恢复，超过一小时即可安全清理。
  const now = Date.now();
  for (const name of fs.readdirSync(BACKUP_DIR)) {
    if (!/\.sqlite\.tmp-/.test(name)) continue;
    const full = path.join(BACKUP_DIR, name);
    try {
      if (now - fs.statSync(full).mtimeMs > STALE_TEMP_MS) fs.unlinkSync(full);
    } catch { /* ignore */ }
  }
  if (toRemove.length) {
    console.log(
      `[pm-design] 已清理旧备份 ${toRemove.length} 份，当前保留 ${keep.length} 份自动恢复备份`,
    );
  }
}

/**
 * 备份当前数据库到 data/backups/pm-design-YYYY-MM-DD.sqlite
 * 同一天多次调用会覆盖当日文件；关键操作另存一份带时分的快照，便于同日恢复。
 * 最终最多保留最近 5 份，并受 2 GB 总量软上限约束（至少保留 2 份）。
 */


async function performDatabaseBackup(reason: string): Promise<string | null> {
  try {
    if (!fs.existsSync(DB_PATH)) return null;
    fs.mkdirSync(BACKUP_DIR, { recursive: true });

    const day = dayStamp();
    const daily = path.join(BACKUP_DIR, `pm-design-${day}.sqlite`);
    const temp = `${daily}.tmp-${process.pid}-${Date.now()}`;
    // better-sqlite3 backup 使用 SQLite 在线备份 API，会把 WAL 中已提交事务
    // 一并复制成一致快照；不能在 WAL 模式下直接 copy 主库文件。
    await getDb().backup(temp);
    fs.renameSync(temp, daily);

    // 同日关键操作再留一份带时间的，避免被覆盖丢中间态（超出 5 份会被 prune 掉）
    if (reason !== "startup") {
      const t = new Date();
      const hh = String(t.getHours()).padStart(2, "0");
      const mm = String(t.getMinutes()).padStart(2, "0");
      const timed = path.join(
        BACKUP_DIR,
        `pm-design-${day}-${hh}${mm}-${reason}.sqlite`,
      );
      // daily 已是在线备份 API 生成的一致快照，关键节点从它派生，不能重新
      // 直接复制仍在写入的 WAL 主库。
      await fs.promises.copyFile(daily, timed);
    }

    pruneOldBackups();
    console.log(
      `[pm-design] 数据库已备份 (${reason}) → ${path.relative(DATA_DIR, daily)}`,
    );
    return daily;
  } catch (err) {
    console.warn(
      "[pm-design] 数据库备份失败：",
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

const queueBackup = coalescedTask(performDatabaseBackup);
export function backupDatabase(reason = "manual"): Promise<string | null> {
  return queueBackup(reason);
}
