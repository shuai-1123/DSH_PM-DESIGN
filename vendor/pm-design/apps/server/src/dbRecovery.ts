import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, DB_PATH } from "./config.js";

function isCorruption(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: string }).code || "")
      : "";
  return code === "SQLITE_CORRUPT" || code === "SQLITE_NOTADB" || /malformed|not a database/i.test(message);
}

function probeBusinessReads(database: Database.Database) {
  const tables = database.prepare(
    `SELECT name FROM sqlite_master WHERE type='table'`,
  ).all() as Array<{ name: string }>;
  const names = new Set(tables.map((row) => row.name));
  if (!names.has("projects")) return;
  // 覆盖首页项目列表及最常写的大表。比每次启动跑完整 quick_check 快，
  // 同时能捕获“能打开数据库但业务查询命中坏页”的情况。
  database.prepare(`
    SELECT p.id,
      (SELECT COUNT(*) FROM project_members m WHERE m.project_id=p.id),
      (SELECT COUNT(*) FROM versions v WHERE v.project_id=p.id),
      (SELECT length(content) FROM documents d WHERE d.project_id=p.id AND d.type='prototype')
    FROM projects p ORDER BY p.updated_at DESC
  `).all();
  for (const table of ["project_snapshots", "chat_runs", "chat_run_events"]) {
    if (names.has(table)) database.prepare(`SELECT COUNT(*) FROM ${table}`).get();
  }
}

function validateBackup(file: string) {
  const candidate = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const result = String(candidate.pragma("quick_check", { simple: true }) || "");
    if (result.toLowerCase() !== "ok") return false;
    probeBusinessReads(candidate);
    return true;
  } finally {
    candidate.close();
  }
}

function restoreNewestValidBackup(): string | null {
  const backupDir = path.join(DATA_DIR, "backups");
  if (!fs.existsSync(backupDir)) return null;
  const candidates = fs.readdirSync(backupDir)
    .filter((name) => /^pm-design-.+\.sqlite$/.test(name) && !/corrupt/i.test(name))
    .map((name) => path.join(backupDir, name))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  for (const candidate of candidates) {
    try {
      if (!validateBackup(candidate)) continue;
      const stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
      const damaged = `${DB_PATH}.corrupt-${stamp}`;
      for (const suffix of ["", "-wal", "-shm"]) {
        const source = `${DB_PATH}${suffix}`;
        if (fs.existsSync(source)) fs.renameSync(source, `${damaged}${suffix}`);
      }
      const temp = `${DB_PATH}.restore-${process.pid}`;
      fs.copyFileSync(candidate, temp);
      fs.renameSync(temp, DB_PATH);
      console.warn(`[pm-design] 检测到数据库损坏，已自动恢复：${path.basename(candidate)}`);
      return candidate;
    } catch (error) {
      console.warn(
        `[pm-design] 备份不可用 ${path.basename(candidate)}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }
  return null;
}

/** 启动前验证常用业务读取；损坏时自动选取最近一份完整备份。 */
export function ensureUsableDatabaseBeforeOpen() {
  if (!fs.existsSync(DB_PATH) || fs.statSync(DB_PATH).size === 0) return;
  let database: Database.Database | null = null;
  try {
    database = new Database(DB_PATH, { readonly: true, fileMustExist: true });
    probeBusinessReads(database);
  } catch (error) {
    if (!isCorruption(error)) throw error;
    database?.close();
    database = null;
    if (!restoreNewestValidBackup()) {
      throw new Error("数据库已损坏，且未找到完整可用的自动备份");
    }
  } finally {
    database?.close();
  }
}
