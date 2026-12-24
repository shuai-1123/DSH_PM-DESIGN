import {installSnapshotWriteGuard} from './snapshotPayload.js';
import {migrateTeamDataServers} from "./teamDataServer.js";
import {migrateTeamObjectStorage} from "./teamObjectStorage.js";
import { migrateReservations } from './reservations.js';
import Database from "better-sqlite3";
import fs from "node:fs";
import { DATA_DIR, DB_PATH, PROJECTS_DIR } from "./config.js";
import { seedBuiltinSkillTemplates } from "./skillTemplates.js";
import { migrateTeamsSchema } from "./teams.js";

export type Role = "owner" | "editor" | "viewer";
export type DocType = "requirements" | "prd" | "prototype";

export const DOC_TYPES: DocType[] = ["requirements", "prd", "prototype"];

export function isDocType(v: string): v is DocType {
  return (DOC_TYPES as string[]).includes(v);
}

let db: Database.Database;

export function getDb() {
  if (!db) throw new Error("数据库尚未初始化");
  return db;
}

export function initDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`CREATE TABLE IF NOT EXISTS prototype_skill_style_migrations (
    team_id TEXT NOT NULL, legacy_style_key TEXT NOT NULL, skill_id TEXT NOT NULL,
    PRIMARY KEY(team_id,legacy_style_key)
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS native_skill_uses (
    user_id TEXT NOT NULL, skill_id TEXT NOT NULL, usages_json TEXT NOT NULL,
    updated_at TEXT NOT NULL, PRIMARY KEY (user_id,skill_id)
  )`);
  // iCloud/网络盘同步时偶发锁竞争；加等待，减少误报 SQLITE_BUSY / 损坏
  db.pragma("busy_timeout = 8000");
  // 本机文档属于不可轻易重建的数据。FULL 会在提交时确保 WAL 落盘，
  // 比 NORMAL 更能抵御强制退出、系统崩溃或突然断电造成的页损坏。
  db.pragma("synchronous = FULL");
  db.pragma("wal_autocheckpoint = 1000");
  db.pragma("journal_size_limit = 67108864");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    /* 登录邀请码：可用密码或邀请码登录（与团队邀请链接无关） */
    CREATE TABLE IF NOT EXISTS login_invite_codes (
      code TEXT PRIMARY KEY,
      note TEXT NOT NULL DEFAULT '',
      expires_at TEXT,
      revoked_at TEXT,
      max_uses INTEGER,
      use_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS project_members (
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (project_id, user_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS documents (
      project_id TEXT NOT NULL,
      type TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      updated_by TEXT,
      updated_at TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (project_id, type),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS prd_review_documents (
      project_id TEXT PRIMARY KEY,
      content TEXT NOT NULL DEFAULT '',
      updated_by TEXT,
      updated_at TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS team_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      organization TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      contact TEXT NOT NULL,
      team_size TEXT NOT NULL,
      requirements TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','completed','closed')),
      admin_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_team_applications_created ON team_applications(created_at DESC);

    CREATE TABLE IF NOT EXISTS user_feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      images_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','processing','resolved')),
      admin_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_user_feedback_created ON user_feedback(created_at DESC);

    CREATE TABLE IF NOT EXISTS knowledge_square_articles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      published_at TEXT,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_knowledge_square_status_published
      ON knowledge_square_articles(status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_knowledge_square_category
      ON knowledge_square_articles(category, status, published_at DESC);

    CREATE TABLE IF NOT EXISTS versions (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      label TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS presence (
      project_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      current_view TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (project_id, user_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS flow_forms (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      attach_node_id TEXT NOT NULL,
      position TEXT NOT NULL CHECK(position IN ('before', 'after')),
      enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      questions_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      thread_id TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_runs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      thread_id TEXT NOT NULL DEFAULT '',
      scope_id TEXT NOT NULL DEFAULT '',
      user_id TEXT NOT NULL,
      agent TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'queued',
      delivery_status TEXT NOT NULL DEFAULT 'pending',
      base_revisions_json TEXT NOT NULL DEFAULT '{}',
      failure_code TEXT NOT NULL DEFAULT '',
      failure_message TEXT NOT NULL DEFAULT '',
      resumable INTEGER NOT NULL DEFAULT 1,
      last_sequence INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      ended_at TEXT
    );

    CREATE TABLE IF NOT EXISTS chat_threads (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      scope_id TEXT NOT NULL DEFAULT '',
      scope_title TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      agent TEXT NOT NULL DEFAULT '',
      hermes_session_id TEXT,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_run_events (
      run_id TEXT NOT NULL,
      sequence INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (run_id, sequence),
      FOREIGN KEY (run_id) REFERENCES chat_runs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS flow_runs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      current_node_id TEXT NOT NULL DEFAULT 'brief',
      current_phase TEXT NOT NULL DEFAULT 'before',
      brief TEXT NOT NULL DEFAULT '',
      agent TEXT NOT NULL DEFAULT 'demo',
      answers_json TEXT NOT NULL DEFAULT '{}',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS skill_templates (
      id TEXT PRIMARY KEY,
      project_id TEXT,
      kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      is_builtin INTEGER NOT NULL DEFAULT 0,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS external_skills (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      source_type TEXT NOT NULL DEFAULT 'manual',
      source_url TEXT NOT NULL DEFAULT '',
      source_ref TEXT NOT NULL DEFAULT '',
      entry_file TEXT NOT NULL DEFAULT 'SKILL.md',
      entry_content TEXT NOT NULL DEFAULT '',
      files_json TEXT NOT NULL DEFAULT '{}',
      content_hash TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS advice_documents (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      source_type TEXT NOT NULL CHECK(source_type IN ('requirements', 'prd', 'prototype', 'prd_review')),
      source_revision INTEGER NOT NULL DEFAULT 0,
      source_title TEXT NOT NULL DEFAULT '',
      external_skill_id TEXT NOT NULL,
      external_skill_name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (external_skill_id) REFERENCES external_skills(id) ON DELETE RESTRICT,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS project_shares (
      token TEXT PRIMARY KEY,
      project_id TEXT NOT NULL UNIQUE,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS style_templates (
      id TEXT PRIMARY KEY,
      created_by TEXT NOT NULL,
      name TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      suited_for TEXT NOT NULL DEFAULT '',
      tokens_json TEXT NOT NULL DEFAULT '{}',
      extra_code TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS scope_bindings (
      project_id TEXT PRIMARY KEY,
      bindings_json TEXT NOT NULL DEFAULT '[]',
      revision INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_snapshots (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT 'interval',
      snapshot_json TEXT NOT NULL,
      content_hash TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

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

    CREATE TABLE IF NOT EXISTS document_library (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      project_name TEXT NOT NULL,
      token TEXT NOT NULL,
      url TEXT NOT NULL,
      path TEXT NOT NULL,
      mode TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS prototype_library (
      id TEXT PRIMARY KEY,
      created_by TEXT NOT NULL,
      title TEXT NOT NULL,
      aliases_json TEXT NOT NULL DEFAULT '[]',
      kind TEXT NOT NULL DEFAULT 'screen',
      html TEXT NOT NULL DEFAULT '',
      source_project_id TEXT NOT NULL DEFAULT '',
      source_surface_id TEXT NOT NULL DEFAULT '',
      content_hash TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  migrateSkillTemplatesKindConstraint(db);
  migrateSkillTemplatesPrdReviewKind(db);
  for(const table of ['skill_templates','external_skills']){const cols=db.prepare(`PRAGMA table_info(${table})`).all() as {name:string}[];if(!cols.some(c=>c.name==='package_files_json'))db.exec(`ALTER TABLE ${table} ADD COLUMN package_files_json TEXT NOT NULL DEFAULT '{}'`);}
  seedBuiltinSkillTemplates();

  db.exec(`CREATE TABLE IF NOT EXISTS document_origins(project_id TEXT NOT NULL,type TEXT NOT NULL,origin TEXT NOT NULL,PRIMARY KEY(project_id,type),FOREIGN KEY(project_id,type) REFERENCES documents(project_id,type) ON DELETE CASCADE)`);
  const projectCols = db
    .prepare(`PRAGMA table_info(projects)`)
    .all() as Array<{ name: string }>;
  if (!projectCols.some((c) => c.name === "hermes_session_id")) {
    db.exec(`ALTER TABLE projects ADD COLUMN hermes_session_id TEXT`);
  }
  if (!projectCols.some((c) => c.name === "project_kind")) {
    db.exec(
      `ALTER TABLE projects ADD COLUMN project_kind TEXT NOT NULL DEFAULT 'project'`,
    );
  }

  const chatMessageCols = db
    .prepare(`PRAGMA table_info(chat_messages)`)
    .all() as Array<{ name: string }>;
  if (!chatMessageCols.some((c) => c.name === "thread_id")) {
    db.exec(`ALTER TABLE chat_messages ADD COLUMN thread_id TEXT NOT NULL DEFAULT ''`);
  }
  const chatRunCols = db
    .prepare(`PRAGMA table_info(chat_runs)`)
    .all() as Array<{ name: string }>;
  if (!chatRunCols.some((c) => c.name === "thread_id")) {
    db.exec(`ALTER TABLE chat_runs ADD COLUMN thread_id TEXT NOT NULL DEFAULT ''`);
  }
  if (!chatRunCols.some((c) => c.name === "scope_id")) {
    db.exec(`ALTER TABLE chat_runs ADD COLUMN scope_id TEXT NOT NULL DEFAULT ''`);
  }

  const snapCols = db
    .prepare(`PRAGMA table_info(share_snapshots)`)
    .all() as Array<{ name: string }>;
  if (!snapCols.some((c) => c.name === "owner_user_id")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN owner_user_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!snapCols.some((c) => c.name === "source_project_id")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN source_project_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!snapCols.some((c) => c.name === "previous_payload_json")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN previous_payload_json TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!snapCols.some((c) => c.name === "previous_updated_at")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN previous_updated_at TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!snapCols.some((c) => c.name === "baseline_payload_json")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN baseline_payload_json TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!snapCols.some((c) => c.name === "baseline_created_at")) {
    db.exec(
      `ALTER TABLE share_snapshots ADD COLUMN baseline_created_at TEXT NOT NULL DEFAULT ''`,
    );
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_document_library_project
      ON document_library(project_id);
    CREATE INDEX IF NOT EXISTS idx_document_library_created
      ON document_library(created_at);
    CREATE INDEX IF NOT EXISTS idx_document_library_token
      ON document_library(token);
    CREATE INDEX IF NOT EXISTS idx_document_library_creator_enabled_created
      ON document_library(created_by, enabled, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_document_library_project_enabled
      ON document_library(project_id, enabled);
    CREATE INDEX IF NOT EXISTS idx_project_members_user_project
      ON project_members(user_id, project_id);
    CREATE INDEX IF NOT EXISTS idx_project_snapshots_project_created
      ON project_snapshots(project_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_updated
      ON chat_runs(project_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_thread_updated
      ON chat_runs(project_id, thread_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_chat_messages_project_thread_created
      ON chat_messages(project_id, thread_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_chat_threads_project_scope_updated
      ON chat_threads(project_id, scope_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_chat_run_events_run_sequence
      ON chat_run_events(run_id, sequence);
    CREATE INDEX IF NOT EXISTS idx_external_skills_team_updated
      ON external_skills(team_id, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_advice_documents_project_updated
      ON advice_documents(project_id, updated_at DESC);
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_flow_forms (
      id TEXT PRIMARY KEY,
      created_by TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      attach_node_id TEXT NOT NULL,
      position TEXT NOT NULL CHECK(position IN ('before', 'after')),
      enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      questions_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_user_flow_forms_user
      ON user_flow_forms(created_by);
  `);

  migrateTeamsSchema();
  migrateTeamObjectStorage();
  migrateTeamDataServers();
  migrateLegacyUsernamesToPhone(db);
  migrateUserAccountRole(db);
  migrateUserEdition(db);
  // Run once: later administrative revocations must survive server restarts.
  db.exec("CREATE TABLE IF NOT EXISTS team_access_migrations (name TEXT PRIMARY KEY)");
  db.transaction(()=>{
    if(!db.prepare("SELECT name FROM team_access_migrations WHERE name='invited-account-entitlement-v1'").get()){
      db.prepare("UPDATE users SET edition='team' WHERE id IN (SELECT m.user_id FROM team_members m JOIN teams t ON t.id=m.team_id WHERE t.kind='org' AND m.role<>'owner') AND edition<>'team'").run();
      db.prepare("INSERT INTO team_access_migrations(name) VALUES ('invited-account-entitlement-v1')").run();
    }
  })();
  // Grant existing accounts once; preserve subsequent explicit administrative changes.
  db.transaction(()=>{
    if(!db.prepare("SELECT name FROM team_access_migrations WHERE name='all-accounts-team-default-v1'").get()){
      db.prepare("UPDATE users SET edition='team' WHERE edition<>'team'").run();
      db.prepare("INSERT INTO team_access_migrations(name) VALUES ('all-accounts-team-default-v1')").run();
    }
  })();
  migrateReservations(db);
  ensureAppReleasesTable(db);
  installSnapshotWriteGuard(db);

  return db;
}

/**
 * 只有服务真正监听成功后才能终止上个进程遗留的任务。
 * 不能放在 initDb 中：端口被占用的重复进程也会完成数据库初始化，
 * 随后才抛 EADDRINUSE，进而错误中断仍由原服务执行的任务。
 */
export function markInterruptedChatRunsAfterServerStart(
  database: Database.Database = getDb(),
  at = new Date().toISOString(),
): number {
  const result = database.prepare(
    `UPDATE chat_runs SET status = 'failed', delivery_status = 'delivery_failed',
       failure_code = 'SERVER_RESTARTED',
       failure_message = '服务重启导致本轮生成中断，请重新提交。',
       resumable = 1, updated_at = ?, ended_at = ?
     WHERE status IN ('queued', 'running')`,
  ).run(at, at);
  return result.changes;
}

/** 账号类型：user=普通（默认）/ admin=管理员 */
function migrateUserAccountRole(database: Database.Database) {
  const cols = database.prepare(`PRAGMA table_info(users)`).all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === "account_role")) {
    database.exec(
      `ALTER TABLE users ADD COLUMN account_role TEXT NOT NULL DEFAULT 'user'`,
    );
  }
  database
    .prepare(
      `UPDATE users SET account_role = 'admin' WHERE username = ?`,
    )
    .run("13314293253");
}

/** 产品版本：personal=个人版（数据本地）/ team=团队版（可云端协作） */
function migrateUserEdition(database: Database.Database) {
  const cols = database.prepare(`PRAGMA table_info(users)`).all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === "edition")) {
    database.exec(
      `ALTER TABLE users ADD COLUMN edition TEXT NOT NULL DEFAULT 'personal'`,
    );
  }
}

/** 桌面应用发版记录（与项目 versions 快照表无关） */
function ensureAppReleasesTable(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS app_releases (
      id TEXT PRIMARY KEY,
      version TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      published_at TEXT,
      error_message TEXT NOT NULL DEFAULT '',
      progress_stage TEXT NOT NULL DEFAULT '',
      progress_message TEXT NOT NULL DEFAULT '',
      started_at TEXT,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_app_releases_created
      ON app_releases(created_at);
  `);
  const cols = database.prepare(`PRAGMA table_info(app_releases)`).all() as Array<{
    name: string;
  }>;
  if (!cols.some((col) => col.name === "items_json")) {
    database.exec(`ALTER TABLE app_releases ADD COLUMN items_json TEXT NOT NULL DEFAULT '[]'`);
  }
  if (!cols.some(col=>col.name==="progress_json")) database.exec("ALTER TABLE app_releases ADD COLUMN progress_json TEXT NOT NULL DEFAULT '{}'");
  if (!cols.some((col) => col.name === "progress_stage")) {
    database.exec(
      `ALTER TABLE app_releases ADD COLUMN progress_stage TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!cols.some((col) => col.name === "progress_message")) {
    database.exec(
      `ALTER TABLE app_releases ADD COLUMN progress_message TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!cols.some((col) => col.name === "started_at")) {
    database.exec(`ALTER TABLE app_releases ADD COLUMN started_at TEXT`);
  }
}

/** 历史账号用户名 → 手机号（登录账号字段） */
function migrateLegacyUsernamesToPhone(database: Database.Database) {
  const mappings: Array<{ from: string; to: string }> = [
    { from: "shuai", to: "13314293253" },
  ];
  const findByName = database.prepare(
    `SELECT id FROM users WHERE username = ?`,
  );
  const rename = database.prepare(
    `UPDATE users SET username = ? WHERE username = ?`,
  );
  for (const { from, to } of mappings) {
    const source = findByName.get(from) as { id: string } | undefined;
    if (!source) continue;
    const taken = findByName.get(to) as { id: string } | undefined;
    if (taken && taken.id !== source.id) {
      console.warn(
        `[migrate] 跳过 ${from} → ${to}：目标手机号已被其他账号占用`,
      );
      continue;
    }
    if (!taken) rename.run(to, from);
  }
}

/** 旧库 CHECK 不含 prototype 时重建表，保留已有数据 */
function migrateSkillTemplatesKindConstraint(database: Database.Database) {
  const row = database
    .prepare(
      `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'skill_templates'`,
    )
    .get() as { sql?: string } | undefined;
  const sql = row?.sql || "";
  if (!sql || sql.includes("'prototype'")) return;

  database.exec(`
    BEGIN;
    CREATE TABLE skill_templates_new (
      id TEXT PRIMARY KEY,
      project_id TEXT,
      kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      is_builtin INTEGER NOT NULL DEFAULT 0,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
    INSERT INTO skill_templates_new
      (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at)
    SELECT id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at
    FROM skill_templates;
    DROP TABLE skill_templates;
    ALTER TABLE skill_templates_new RENAME TO skill_templates;
    COMMIT;
  `);
}

/** 为 skill_templates.kind 增加 prd_review（需求评审） */
function migrateSkillTemplatesPrdReviewKind(database: Database.Database) {
  const row = database
    .prepare(
      `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'skill_templates'`,
    )
    .get() as { sql?: string } | undefined;
  const sql = row?.sql || "";
  if (!sql || sql.includes("'prd_review'")) return;

  const cols = (
    database.prepare(`PRAGMA table_info(skill_templates)`).all() as Array<{
      name: string;
    }>
  ).map((c) => c.name);
  const hasTeamId = cols.includes("team_id");

  database.exec("BEGIN");
  try {
    if (hasTeamId) {
      database.exec(`
        CREATE TABLE skill_templates_new (
          id TEXT PRIMARY KEY,
          project_id TEXT,
          kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          content TEXT NOT NULL,
          is_builtin INTEGER NOT NULL DEFAULT 0,
          is_default INTEGER NOT NULL DEFAULT 0,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          team_id TEXT NOT NULL DEFAULT '',
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          FOREIGN KEY (created_by) REFERENCES users(id)
        );
        INSERT INTO skill_templates_new
          (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id)
        SELECT id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id
        FROM skill_templates;
      `);
    } else {
      database.exec(`
        CREATE TABLE skill_templates_new (
          id TEXT PRIMARY KEY,
          project_id TEXT,
          kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          content TEXT NOT NULL,
          is_builtin INTEGER NOT NULL DEFAULT 0,
          is_default INTEGER NOT NULL DEFAULT 0,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          FOREIGN KEY (created_by) REFERENCES users(id)
        );
        INSERT INTO skill_templates_new
          (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at)
        SELECT id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at
        FROM skill_templates;
      `);
    }
    database.exec(`
      DROP TABLE skill_templates;
      ALTER TABLE skill_templates_new RENAME TO skill_templates;
    `);
    if (hasTeamId) {
      database.exec(
        `CREATE INDEX IF NOT EXISTS idx_skill_templates_team ON skill_templates(team_id)`,
      );
    }
    database.exec("COMMIT");
  } catch (err) {
    database.exec("ROLLBACK");
    throw err;
  }
}

export function nowIso() {
  return new Date().toISOString();
}
