"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DOC_TYPES = void 0;
exports.isDocType = isDocType;
exports.getDb = getDb;
exports.initDb = initDb;
exports.markInterruptedChatRunsAfterServerStart = markInterruptedChatRunsAfterServerStart;
exports.nowIso = nowIso;
var snapshotPayload_js_1 = require("./snapshotPayload.js");
var teamDataServer_js_1 = require("./teamDataServer.js");
var teamObjectStorage_js_1 = require("./teamObjectStorage.js");
var reservations_js_1 = require("./reservations.js");
var better_sqlite3_1 = require("better-sqlite3");
var node_fs_1 = require("node:fs");
var config_js_1 = require("./config.js");
var skillTemplates_js_1 = require("./skillTemplates.js");
var teams_js_1 = require("./teams.js");
exports.DOC_TYPES = ["requirements", "prd", "prototype"];
function isDocType(v) {
    return exports.DOC_TYPES.includes(v);
}
var db;
function getDb() {
    if (!db)
        throw new Error("数据库尚未初始化");
    return db;
}
function initDb() {
    node_fs_1.default.mkdirSync(config_js_1.DATA_DIR, { recursive: true });
    node_fs_1.default.mkdirSync(config_js_1.PROJECTS_DIR, { recursive: true });
    db = new better_sqlite3_1.default(config_js_1.DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.exec("CREATE TABLE IF NOT EXISTS prototype_skill_style_migrations (\n    team_id TEXT NOT NULL, legacy_style_key TEXT NOT NULL, skill_id TEXT NOT NULL,\n    PRIMARY KEY(team_id,legacy_style_key)\n  )");
    db.exec("CREATE TABLE IF NOT EXISTS native_skill_uses (\n    user_id TEXT NOT NULL, skill_id TEXT NOT NULL, usages_json TEXT NOT NULL,\n    updated_at TEXT NOT NULL, PRIMARY KEY (user_id,skill_id)\n  )");
    // iCloud/网络盘同步时偶发锁竞争；加等待，减少误报 SQLITE_BUSY / 损坏
    db.pragma("busy_timeout = 8000");
    // 本机文档属于不可轻易重建的数据。FULL 会在提交时确保 WAL 落盘，
    // 比 NORMAL 更能抵御强制退出、系统崩溃或突然断电造成的页损坏。
    db.pragma("synchronous = FULL");
    db.pragma("wal_autocheckpoint = 1000");
    db.pragma("journal_size_limit = 67108864");
    db.exec("\n    CREATE TABLE IF NOT EXISTS users (\n      id TEXT PRIMARY KEY,\n      username TEXT NOT NULL UNIQUE,\n      password_hash TEXT NOT NULL,\n      display_name TEXT NOT NULL,\n      created_at TEXT NOT NULL\n    );\n\n    /* \u767B\u5F55\u9080\u8BF7\u7801\uFF1A\u53EF\u7528\u5BC6\u7801\u6216\u9080\u8BF7\u7801\u767B\u5F55\uFF08\u4E0E\u56E2\u961F\u9080\u8BF7\u94FE\u63A5\u65E0\u5173\uFF09 */\n    CREATE TABLE IF NOT EXISTS login_invite_codes (\n      code TEXT PRIMARY KEY,\n      note TEXT NOT NULL DEFAULT '',\n      expires_at TEXT,\n      revoked_at TEXT,\n      max_uses INTEGER,\n      use_count INTEGER NOT NULL DEFAULT 0,\n      created_at TEXT NOT NULL\n    );\n\n    CREATE TABLE IF NOT EXISTS projects (\n      id TEXT PRIMARY KEY,\n      name TEXT NOT NULL,\n      description TEXT NOT NULL DEFAULT '',\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS project_members (\n      project_id TEXT NOT NULL,\n      user_id TEXT NOT NULL,\n      role TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      PRIMARY KEY (project_id, user_id),\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS documents (\n      project_id TEXT NOT NULL,\n      type TEXT NOT NULL,\n      content TEXT NOT NULL DEFAULT '',\n      updated_by TEXT,\n      updated_at TEXT NOT NULL,\n      revision INTEGER NOT NULL DEFAULT 1,\n      PRIMARY KEY (project_id, type),\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS prd_review_documents (\n      project_id TEXT PRIMARY KEY,\n      content TEXT NOT NULL DEFAULT '',\n      updated_by TEXT,\n      updated_at TEXT NOT NULL,\n      revision INTEGER NOT NULL DEFAULT 1,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS team_applications (\n      id TEXT PRIMARY KEY,\n      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n      organization TEXT NOT NULL,\n      contact_name TEXT NOT NULL,\n      contact TEXT NOT NULL,\n      team_size TEXT NOT NULL,\n      requirements TEXT NOT NULL DEFAULT '',\n      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','completed','closed')),\n      admin_note TEXT NOT NULL DEFAULT '',\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL\n    );\n    CREATE INDEX IF NOT EXISTS idx_team_applications_created ON team_applications(created_at DESC);\n\n    CREATE TABLE IF NOT EXISTS user_feedback (\n      id TEXT PRIMARY KEY,\n      user_id TEXT NOT NULL,\n      content TEXT NOT NULL,\n      images_json TEXT NOT NULL DEFAULT '[]',\n      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','processing','resolved')),\n      admin_note TEXT NOT NULL DEFAULT '',\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE\n    );\n    CREATE INDEX IF NOT EXISTS idx_user_feedback_created ON user_feedback(created_at DESC);\n\n    CREATE TABLE IF NOT EXISTS knowledge_square_articles (\n      id TEXT PRIMARY KEY,\n      title TEXT NOT NULL,\n      category TEXT NOT NULL,\n      summary TEXT NOT NULL DEFAULT '',\n      cover_image TEXT NOT NULL DEFAULT '',\n      content TEXT NOT NULL DEFAULT '',\n      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),\n      is_featured INTEGER NOT NULL DEFAULT 0,\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      published_at TEXT,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n    CREATE INDEX IF NOT EXISTS idx_knowledge_square_status_published\n      ON knowledge_square_articles(status, published_at DESC);\n    CREATE INDEX IF NOT EXISTS idx_knowledge_square_category\n      ON knowledge_square_articles(category, status, published_at DESC);\n\n    CREATE TABLE IF NOT EXISTS versions (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      label TEXT NOT NULL,\n      note TEXT NOT NULL DEFAULT '',\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      snapshot_json TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS activities (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      user_id TEXT NOT NULL,\n      action TEXT NOT NULL,\n      detail TEXT NOT NULL DEFAULT '',\n      created_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (user_id) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS presence (\n      project_id TEXT NOT NULL,\n      user_id TEXT NOT NULL,\n      last_seen_at TEXT NOT NULL,\n      current_view TEXT NOT NULL DEFAULT '',\n      PRIMARY KEY (project_id, user_id),\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS flow_forms (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      title TEXT NOT NULL,\n      description TEXT NOT NULL DEFAULT '',\n      attach_node_id TEXT NOT NULL,\n      position TEXT NOT NULL CHECK(position IN ('before', 'after')),\n      enabled INTEGER NOT NULL DEFAULT 1,\n      sort_order INTEGER NOT NULL DEFAULT 0,\n      questions_json TEXT NOT NULL DEFAULT '[]',\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS chat_messages (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      thread_id TEXT NOT NULL DEFAULT '',\n      role TEXT NOT NULL,\n      content TEXT NOT NULL DEFAULT '',\n      created_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS chat_runs (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      thread_id TEXT NOT NULL DEFAULT '',\n      scope_id TEXT NOT NULL DEFAULT '',\n      user_id TEXT NOT NULL,\n      agent TEXT NOT NULL DEFAULT '',\n      status TEXT NOT NULL DEFAULT 'queued',\n      delivery_status TEXT NOT NULL DEFAULT 'pending',\n      base_revisions_json TEXT NOT NULL DEFAULT '{}',\n      failure_code TEXT NOT NULL DEFAULT '',\n      failure_message TEXT NOT NULL DEFAULT '',\n      resumable INTEGER NOT NULL DEFAULT 1,\n      last_sequence INTEGER NOT NULL DEFAULT 0,\n      started_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      ended_at TEXT\n    );\n\n    CREATE TABLE IF NOT EXISTS chat_threads (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      scope_id TEXT NOT NULL DEFAULT '',\n      scope_title TEXT NOT NULL DEFAULT '',\n      title TEXT NOT NULL DEFAULT '',\n      agent TEXT NOT NULL DEFAULT '',\n      hermes_session_id TEXT,\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS chat_run_events (\n      run_id TEXT NOT NULL,\n      sequence INTEGER NOT NULL,\n      event_type TEXT NOT NULL,\n      payload_json TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      PRIMARY KEY (run_id, sequence),\n      FOREIGN KEY (run_id) REFERENCES chat_runs(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS flow_runs (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      status TEXT NOT NULL DEFAULT 'active',\n      current_node_id TEXT NOT NULL DEFAULT 'brief',\n      current_phase TEXT NOT NULL DEFAULT 'before',\n      brief TEXT NOT NULL DEFAULT '',\n      agent TEXT NOT NULL DEFAULT 'demo',\n      answers_json TEXT NOT NULL DEFAULT '{}',\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS skill_templates (\n      id TEXT PRIMARY KEY,\n      project_id TEXT,\n      kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),\n      name TEXT NOT NULL,\n      description TEXT NOT NULL DEFAULT '',\n      content TEXT NOT NULL,\n      is_builtin INTEGER NOT NULL DEFAULT 0,\n      is_default INTEGER NOT NULL DEFAULT 0,\n      created_by TEXT,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS external_skills (\n      id TEXT PRIMARY KEY,\n      team_id TEXT NOT NULL,\n      name TEXT NOT NULL,\n      description TEXT NOT NULL DEFAULT '',\n      source_type TEXT NOT NULL DEFAULT 'manual',\n      source_url TEXT NOT NULL DEFAULT '',\n      source_ref TEXT NOT NULL DEFAULT '',\n      entry_file TEXT NOT NULL DEFAULT 'SKILL.md',\n      entry_content TEXT NOT NULL DEFAULT '',\n      files_json TEXT NOT NULL DEFAULT '{}',\n      content_hash TEXT NOT NULL DEFAULT '',\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS advice_documents (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      source_type TEXT NOT NULL CHECK(source_type IN ('requirements', 'prd', 'prototype', 'prd_review')),\n      source_revision INTEGER NOT NULL DEFAULT 0,\n      source_title TEXT NOT NULL DEFAULT '',\n      external_skill_id TEXT NOT NULL,\n      external_skill_name TEXT NOT NULL DEFAULT '',\n      title TEXT NOT NULL,\n      content TEXT NOT NULL DEFAULT '',\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (external_skill_id) REFERENCES external_skills(id) ON DELETE RESTRICT,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS project_shares (\n      token TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL UNIQUE,\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      enabled INTEGER NOT NULL DEFAULT 1,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS style_templates (\n      id TEXT PRIMARY KEY,\n      created_by TEXT NOT NULL,\n      name TEXT NOT NULL,\n      summary TEXT NOT NULL DEFAULT '',\n      suited_for TEXT NOT NULL DEFAULT '',\n      tokens_json TEXT NOT NULL DEFAULT '{}',\n      extra_code TEXT NOT NULL DEFAULT '',\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS scope_bindings (\n      project_id TEXT PRIMARY KEY,\n      bindings_json TEXT NOT NULL DEFAULT '[]',\n      revision INTEGER NOT NULL DEFAULT 0,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS project_snapshots (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      reason TEXT NOT NULL DEFAULT 'interval',\n      snapshot_json TEXT NOT NULL,\n      content_hash TEXT NOT NULL DEFAULT '',\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n\n    CREATE TABLE IF NOT EXISTS share_snapshots (\n      token TEXT PRIMARY KEY,\n      project_name TEXT NOT NULL,\n      project_description TEXT NOT NULL DEFAULT '',\n      payload_json TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      enabled INTEGER NOT NULL DEFAULT 1,\n      owner_user_id TEXT NOT NULL DEFAULT '',\n      source_project_id TEXT NOT NULL DEFAULT '',\n      previous_payload_json TEXT NOT NULL DEFAULT '',\n      previous_updated_at TEXT NOT NULL DEFAULT '',\n      baseline_payload_json TEXT NOT NULL DEFAULT '',\n      baseline_created_at TEXT NOT NULL DEFAULT ''\n    );\n\n    CREATE TABLE IF NOT EXISTS document_library (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      project_name TEXT NOT NULL,\n      token TEXT NOT NULL,\n      url TEXT NOT NULL,\n      path TEXT NOT NULL,\n      mode TEXT NOT NULL,\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      enabled INTEGER NOT NULL DEFAULT 1\n    );\n\n    CREATE TABLE IF NOT EXISTS prototype_library (\n      id TEXT PRIMARY KEY,\n      created_by TEXT NOT NULL,\n      title TEXT NOT NULL,\n      aliases_json TEXT NOT NULL DEFAULT '[]',\n      kind TEXT NOT NULL DEFAULT 'screen',\n      html TEXT NOT NULL DEFAULT '',\n      source_project_id TEXT NOT NULL DEFAULT '',\n      source_surface_id TEXT NOT NULL DEFAULT '',\n      content_hash TEXT NOT NULL DEFAULT '',\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n  ");
    migrateSkillTemplatesKindConstraint(db);
    migrateSkillTemplatesPrdReviewKind(db);
    for (var _i = 0, _a = ['skill_templates', 'external_skills']; _i < _a.length; _i++) {
        var table = _a[_i];
        var cols = db.prepare("PRAGMA table_info(".concat(table, ")")).all();
        if (!cols.some(function (c) { return c.name === 'package_files_json'; }))
            db.exec("ALTER TABLE ".concat(table, " ADD COLUMN package_files_json TEXT NOT NULL DEFAULT '{}'"));
    }
    (0, skillTemplates_js_1.seedBuiltinSkillTemplates)();
    db.exec("CREATE TABLE IF NOT EXISTS document_origins(project_id TEXT NOT NULL,type TEXT NOT NULL,origin TEXT NOT NULL,PRIMARY KEY(project_id,type),FOREIGN KEY(project_id,type) REFERENCES documents(project_id,type) ON DELETE CASCADE)");
    var projectCols = db
        .prepare("PRAGMA table_info(projects)")
        .all();
    if (!projectCols.some(function (c) { return c.name === "hermes_session_id"; })) {
        db.exec("ALTER TABLE projects ADD COLUMN hermes_session_id TEXT");
    }
    if (!projectCols.some(function (c) { return c.name === "project_kind"; })) {
        db.exec("ALTER TABLE projects ADD COLUMN project_kind TEXT NOT NULL DEFAULT 'project'");
    }
    var chatMessageCols = db
        .prepare("PRAGMA table_info(chat_messages)")
        .all();
    if (!chatMessageCols.some(function (c) { return c.name === "thread_id"; })) {
        db.exec("ALTER TABLE chat_messages ADD COLUMN thread_id TEXT NOT NULL DEFAULT ''");
    }
    var chatRunCols = db
        .prepare("PRAGMA table_info(chat_runs)")
        .all();
    if (!chatRunCols.some(function (c) { return c.name === "thread_id"; })) {
        db.exec("ALTER TABLE chat_runs ADD COLUMN thread_id TEXT NOT NULL DEFAULT ''");
    }
    if (!chatRunCols.some(function (c) { return c.name === "scope_id"; })) {
        db.exec("ALTER TABLE chat_runs ADD COLUMN scope_id TEXT NOT NULL DEFAULT ''");
    }
    var snapCols = db
        .prepare("PRAGMA table_info(share_snapshots)")
        .all();
    if (!snapCols.some(function (c) { return c.name === "owner_user_id"; })) {
        db.exec("ALTER TABLE share_snapshots ADD COLUMN owner_user_id TEXT NOT NULL DEFAULT ''");
    }
    if (!snapCols.some(function (c) { return c.name === "source_project_id"; })) {
        db.exec("ALTER TABLE share_snapshots ADD COLUMN source_project_id TEXT NOT NULL DEFAULT ''");
    }
    if (!snapCols.some(function (c) { return c.name === "previous_payload_json"; })) {
        db.exec("ALTER TABLE share_snapshots ADD COLUMN previous_payload_json TEXT NOT NULL DEFAULT ''");
    }
    if (!snapCols.some(function (c) { return c.name === "previous_updated_at"; })) {
        db.exec("ALTER TABLE share_snapshots ADD COLUMN previous_updated_at TEXT NOT NULL DEFAULT ''");
    }
    if (!snapCols.some(function (c) { return c.name === "baseline_payload_json"; })) {
        db.exec("ALTER TABLE share_snapshots ADD COLUMN baseline_payload_json TEXT NOT NULL DEFAULT ''");
    }
    if (!snapCols.some(function (c) { return c.name === "baseline_created_at"; })) {
        db.exec("ALTER TABLE share_snapshots ADD COLUMN baseline_created_at TEXT NOT NULL DEFAULT ''");
    }
    db.exec("\n    CREATE INDEX IF NOT EXISTS idx_document_library_project\n      ON document_library(project_id);\n    CREATE INDEX IF NOT EXISTS idx_document_library_created\n      ON document_library(created_at);\n    CREATE INDEX IF NOT EXISTS idx_document_library_token\n      ON document_library(token);\n    CREATE INDEX IF NOT EXISTS idx_document_library_creator_enabled_created\n      ON document_library(created_by, enabled, created_at DESC);\n    CREATE INDEX IF NOT EXISTS idx_document_library_project_enabled\n      ON document_library(project_id, enabled);\n    CREATE INDEX IF NOT EXISTS idx_project_members_user_project\n      ON project_members(user_id, project_id);\n    CREATE INDEX IF NOT EXISTS idx_project_snapshots_project_created\n      ON project_snapshots(project_id, created_at);\n    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_updated\n      ON chat_runs(project_id, updated_at);\n    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_thread_updated\n      ON chat_runs(project_id, thread_id, updated_at);\n    CREATE INDEX IF NOT EXISTS idx_chat_messages_project_thread_created\n      ON chat_messages(project_id, thread_id, created_at);\n    CREATE INDEX IF NOT EXISTS idx_chat_threads_project_scope_updated\n      ON chat_threads(project_id, scope_id, updated_at);\n    CREATE INDEX IF NOT EXISTS idx_chat_run_events_run_sequence\n      ON chat_run_events(run_id, sequence);\n    CREATE INDEX IF NOT EXISTS idx_external_skills_team_updated\n      ON external_skills(team_id, updated_at DESC);\n    CREATE INDEX IF NOT EXISTS idx_advice_documents_project_updated\n      ON advice_documents(project_id, updated_at DESC);\n  ");
    db.exec("\n    CREATE TABLE IF NOT EXISTS user_flow_forms (\n      id TEXT PRIMARY KEY,\n      created_by TEXT NOT NULL,\n      title TEXT NOT NULL,\n      description TEXT NOT NULL DEFAULT '',\n      attach_node_id TEXT NOT NULL,\n      position TEXT NOT NULL CHECK(position IN ('before', 'after')),\n      enabled INTEGER NOT NULL DEFAULT 1,\n      sort_order INTEGER NOT NULL DEFAULT 0,\n      questions_json TEXT NOT NULL DEFAULT '[]',\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n    CREATE INDEX IF NOT EXISTS idx_user_flow_forms_user\n      ON user_flow_forms(created_by);\n  ");
    (0, teams_js_1.migrateTeamsSchema)();
    (0, teamObjectStorage_js_1.migrateTeamObjectStorage)();
    (0, teamDataServer_js_1.migrateTeamDataServers)();
    migrateLegacyUsernamesToPhone(db);
    migrateUserAccountRole(db);
    migrateUserEdition(db);
    // Run once: later administrative revocations must survive server restarts.
    db.exec("CREATE TABLE IF NOT EXISTS team_access_migrations (name TEXT PRIMARY KEY)");
    db.transaction(function () {
        if (!db.prepare("SELECT name FROM team_access_migrations WHERE name='invited-account-entitlement-v1'").get()) {
            db.prepare("UPDATE users SET edition='team' WHERE id IN (SELECT m.user_id FROM team_members m JOIN teams t ON t.id=m.team_id WHERE t.kind='org' AND m.role<>'owner') AND edition<>'team'").run();
            db.prepare("INSERT INTO team_access_migrations(name) VALUES ('invited-account-entitlement-v1')").run();
        }
    })();
    // Grant existing accounts once; preserve subsequent explicit administrative changes.
    db.transaction(function () {
        if (!db.prepare("SELECT name FROM team_access_migrations WHERE name='all-accounts-team-default-v1'").get()) {
            db.prepare("UPDATE users SET edition='team' WHERE edition<>'team'").run();
            db.prepare("INSERT INTO team_access_migrations(name) VALUES ('all-accounts-team-default-v1')").run();
        }
    })();
    (0, reservations_js_1.migrateReservations)(db);
    ensureAppReleasesTable(db);
    (0, snapshotPayload_js_1.installSnapshotWriteGuard)(db);
    return db;
}
/**
 * 只有服务真正监听成功后才能终止上个进程遗留的任务。
 * 不能放在 initDb 中：端口被占用的重复进程也会完成数据库初始化，
 * 随后才抛 EADDRINUSE，进而错误中断仍由原服务执行的任务。
 */
function markInterruptedChatRunsAfterServerStart(database, at) {
    if (database === void 0) { database = getDb(); }
    if (at === void 0) { at = new Date().toISOString(); }
    var result = database.prepare("UPDATE chat_runs SET status = 'failed', delivery_status = 'delivery_failed',\n       failure_code = 'SERVER_RESTARTED',\n       failure_message = '\u670D\u52A1\u91CD\u542F\u5BFC\u81F4\u672C\u8F6E\u751F\u6210\u4E2D\u65AD\uFF0C\u8BF7\u91CD\u65B0\u63D0\u4EA4\u3002',\n       resumable = 1, updated_at = ?, ended_at = ?\n     WHERE status IN ('queued', 'running')").run(at, at);
    return result.changes;
}
/** 账号类型：user=普通（默认）/ admin=管理员 */
function migrateUserAccountRole(database) {
    var cols = database.prepare("PRAGMA table_info(users)").all();
    if (!cols.some(function (c) { return c.name === "account_role"; })) {
        database.exec("ALTER TABLE users ADD COLUMN account_role TEXT NOT NULL DEFAULT 'user'");
    }
    database
        .prepare("UPDATE users SET account_role = 'admin' WHERE username = ?")
        .run("13314293253");
}
/** 产品版本：personal=个人版（数据本地）/ team=团队版（可云端协作） */
function migrateUserEdition(database) {
    var cols = database.prepare("PRAGMA table_info(users)").all();
    if (!cols.some(function (c) { return c.name === "edition"; })) {
        database.exec("ALTER TABLE users ADD COLUMN edition TEXT NOT NULL DEFAULT 'personal'");
    }
}
/** 桌面应用发版记录（与项目 versions 快照表无关） */
function ensureAppReleasesTable(database) {
    database.exec("\n    CREATE TABLE IF NOT EXISTS app_releases (\n      id TEXT PRIMARY KEY,\n      version TEXT NOT NULL,\n      notes TEXT NOT NULL DEFAULT '',\n      status TEXT NOT NULL DEFAULT 'draft',\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      published_at TEXT,\n      error_message TEXT NOT NULL DEFAULT '',\n      progress_stage TEXT NOT NULL DEFAULT '',\n      progress_message TEXT NOT NULL DEFAULT '',\n      started_at TEXT,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n    CREATE INDEX IF NOT EXISTS idx_app_releases_created\n      ON app_releases(created_at);\n  ");
    var cols = database.prepare("PRAGMA table_info(app_releases)").all();
    if (!cols.some(function (col) { return col.name === "items_json"; })) {
        database.exec("ALTER TABLE app_releases ADD COLUMN items_json TEXT NOT NULL DEFAULT '[]'");
    }
    if (!cols.some(function (col) { return col.name === "progress_json"; }))
        database.exec("ALTER TABLE app_releases ADD COLUMN progress_json TEXT NOT NULL DEFAULT '{}'");
    if (!cols.some(function (col) { return col.name === "progress_stage"; })) {
        database.exec("ALTER TABLE app_releases ADD COLUMN progress_stage TEXT NOT NULL DEFAULT ''");
    }
    if (!cols.some(function (col) { return col.name === "progress_message"; })) {
        database.exec("ALTER TABLE app_releases ADD COLUMN progress_message TEXT NOT NULL DEFAULT ''");
    }
    if (!cols.some(function (col) { return col.name === "started_at"; })) {
        database.exec("ALTER TABLE app_releases ADD COLUMN started_at TEXT");
    }
}
/** 历史账号用户名 → 手机号（登录账号字段） */
function migrateLegacyUsernamesToPhone(database) {
    var mappings = [
        { from: "shuai", to: "13314293253" },
    ];
    var findByName = database.prepare("SELECT id FROM users WHERE username = ?");
    var rename = database.prepare("UPDATE users SET username = ? WHERE username = ?");
    for (var _i = 0, mappings_1 = mappings; _i < mappings_1.length; _i++) {
        var _a = mappings_1[_i], from = _a.from, to = _a.to;
        var source = findByName.get(from);
        if (!source)
            continue;
        var taken = findByName.get(to);
        if (taken && taken.id !== source.id) {
            console.warn("[migrate] \u8DF3\u8FC7 ".concat(from, " \u2192 ").concat(to, "\uFF1A\u76EE\u6807\u624B\u673A\u53F7\u5DF2\u88AB\u5176\u4ED6\u8D26\u53F7\u5360\u7528"));
            continue;
        }
        if (!taken)
            rename.run(to, from);
    }
}
/** 旧库 CHECK 不含 prototype 时重建表，保留已有数据 */
function migrateSkillTemplatesKindConstraint(database) {
    var row = database
        .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'skill_templates'")
        .get();
    var sql = (row === null || row === void 0 ? void 0 : row.sql) || "";
    if (!sql || sql.includes("'prototype'"))
        return;
    database.exec("\n    BEGIN;\n    CREATE TABLE skill_templates_new (\n      id TEXT PRIMARY KEY,\n      project_id TEXT,\n      kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),\n      name TEXT NOT NULL,\n      description TEXT NOT NULL DEFAULT '',\n      content TEXT NOT NULL,\n      is_builtin INTEGER NOT NULL DEFAULT 0,\n      is_default INTEGER NOT NULL DEFAULT 0,\n      created_by TEXT,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n    INSERT INTO skill_templates_new\n      (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at)\n    SELECT id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at\n    FROM skill_templates;\n    DROP TABLE skill_templates;\n    ALTER TABLE skill_templates_new RENAME TO skill_templates;\n    COMMIT;\n  ");
}
/** 为 skill_templates.kind 增加 prd_review（需求评审） */
function migrateSkillTemplatesPrdReviewKind(database) {
    var row = database
        .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'skill_templates'")
        .get();
    var sql = (row === null || row === void 0 ? void 0 : row.sql) || "";
    if (!sql || sql.includes("'prd_review'"))
        return;
    var cols = database.prepare("PRAGMA table_info(skill_templates)").all().map(function (c) { return c.name; });
    var hasTeamId = cols.includes("team_id");
    database.exec("BEGIN");
    try {
        if (hasTeamId) {
            database.exec("\n        CREATE TABLE skill_templates_new (\n          id TEXT PRIMARY KEY,\n          project_id TEXT,\n          kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),\n          name TEXT NOT NULL,\n          description TEXT NOT NULL DEFAULT '',\n          content TEXT NOT NULL,\n          is_builtin INTEGER NOT NULL DEFAULT 0,\n          is_default INTEGER NOT NULL DEFAULT 0,\n          created_by TEXT,\n          created_at TEXT NOT NULL,\n          updated_at TEXT NOT NULL,\n          team_id TEXT NOT NULL DEFAULT '',\n          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n          FOREIGN KEY (created_by) REFERENCES users(id)\n        );\n        INSERT INTO skill_templates_new\n          (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id)\n        SELECT id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id\n        FROM skill_templates;\n      ");
        }
        else {
            database.exec("\n        CREATE TABLE skill_templates_new (\n          id TEXT PRIMARY KEY,\n          project_id TEXT,\n          kind TEXT NOT NULL CHECK(kind IN ('requirements', 'prd', 'prototype', 'prd_review')),\n          name TEXT NOT NULL,\n          description TEXT NOT NULL DEFAULT '',\n          content TEXT NOT NULL,\n          is_builtin INTEGER NOT NULL DEFAULT 0,\n          is_default INTEGER NOT NULL DEFAULT 0,\n          created_by TEXT,\n          created_at TEXT NOT NULL,\n          updated_at TEXT NOT NULL,\n          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,\n          FOREIGN KEY (created_by) REFERENCES users(id)\n        );\n        INSERT INTO skill_templates_new\n          (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at)\n        SELECT id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at\n        FROM skill_templates;\n      ");
        }
        database.exec("\n      DROP TABLE skill_templates;\n      ALTER TABLE skill_templates_new RENAME TO skill_templates;\n    ");
        if (hasTeamId) {
            database.exec("CREATE INDEX IF NOT EXISTS idx_skill_templates_team ON skill_templates(team_id)");
        }
        database.exec("COMMIT");
    }
    catch (err) {
        database.exec("ROLLBACK");
        throw err;
    }
}
function nowIso() {
    return new Date().toISOString();
}
