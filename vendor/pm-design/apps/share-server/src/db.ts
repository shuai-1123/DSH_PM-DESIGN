import Database from "better-sqlite3";
import fs from "node:fs";
import { DATA_DIR, DB_PATH } from "./config.js";

let db: Database.Database;

export function getDb() {
  if (!db) throw new Error("数据库未初始化");
  return db;
}

export function nowIso() {
  return new Date().toISOString();
}

function hasColumn(database: Database.Database, table: string, col: string) {
  const cols = database
    .prepare(`PRAGMA table_info(${table})`)
    .all() as Array<{ name: string }>;
  return cols.some((c) => c.name === col);
}

export function initDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS share_snapshots (
      token TEXT PRIMARY KEY,
      project_name TEXT NOT NULL,
      project_description TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      owner_user_id TEXT NOT NULL DEFAULT '',
      source_project_id TEXT NOT NULL DEFAULT '',
      previous_payload_json TEXT NOT NULL DEFAULT '',
      previous_updated_at TEXT NOT NULL DEFAULT '',
      baseline_payload_json TEXT NOT NULL DEFAULT '',
      baseline_created_at TEXT NOT NULL DEFAULT ''
    );

    /* 官网公共指标：只保存聚合值，不收集访客身份信息。 */
    CREATE TABLE IF NOT EXISTS site_metrics (
      metric_key TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0 CHECK(value >= 0),
      updated_at TEXT NOT NULL
    );
  `);

  // 旧库补列：归属账号 + 来源项目，防止串改别人的链接
  if (!hasColumn(db, "share_snapshots", "owner_user_id")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN owner_user_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!hasColumn(db, "share_snapshots", "source_project_id")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN source_project_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!hasColumn(db, "share_snapshots", "previous_payload_json")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN previous_payload_json TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!hasColumn(db, "share_snapshots", "previous_updated_at")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN previous_updated_at TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!hasColumn(db, "share_snapshots", "baseline_payload_json")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN baseline_payload_json TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!hasColumn(db, "share_snapshots", "baseline_created_at")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN baseline_created_at TEXT NOT NULL DEFAULT ''`,
    );
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_share_snapshots_owner
      ON share_snapshots(owner_user_id);
    CREATE INDEX IF NOT EXISTS idx_share_snapshots_project
      ON share_snapshots(source_project_id);
  `);

  return db;
}
