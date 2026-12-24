"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.migrateTeamsSchema = migrateTeamsSchema;
exports.ensurePersonalTeamId = ensurePersonalTeamId;
exports.getTeamRole = getTeamRole;
exports.requireTeamRole = requireTeamRole;
exports.teamRoleAtLeast = teamRoleAtLeast;
exports.getActiveTeamId = getActiveTeamId;
exports.setActiveTeamId = setActiveTeamId;
exports.listTeamsForUser = listTeamsForUser;
exports.getTeam = getTeam;
exports.createOrgTeam = createOrgTeam;
exports.renameTeam = renameTeam;
exports.listTeamMembers = listTeamMembers;
exports.addTeamMemberByUsername = addTeamMemberByUsername;
exports.listTeamInvites = listTeamInvites;
exports.createOrGetTeamInvite = createOrGetTeamInvite;
exports.revokeTeamInvite = revokeTeamInvite;
exports.getTeamInvitePublic = getTeamInvitePublic;
exports.acceptTeamInvite = acceptTeamInvite;
exports.updateTeamMemberRole = updateTeamMemberRole;
exports.removeTeamMember = removeTeamMember;
exports.resolveRequestTeamId = resolveRequestTeamId;
exports.assertSameTeamUser = assertSameTeamUser;
exports.getProjectTeamId = getProjectTeamId;
/**
 * 团队隔离：个人空间 + 组织团队。
 * 需求 / 表单 / Skill / 样式 / 原型库 / 知识库均挂 team_id。
 */
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var phone_js_1 = require("./phone.js");
var TEAM_ROLE_RANK = {
    member: 1,
    admin: 2,
    owner: 3,
};
function tableHasColumn(table, column) {
    var cols = (0, db_js_1.getDb)()
        .prepare("PRAGMA table_info(".concat(table, ")"))
        .all();
    return cols.some(function (c) { return c.name === column; });
}
function mapTeam(r, role) {
    return __assign({ id: String(r.id), name: String(r.name), kind: (r.kind === "org" ? "org" : "personal"), createdBy: String(r.created_by || ""), createdAt: String(r.created_at || ""), updatedAt: String(r.updated_at || "") }, (role ? { role: role } : {}));
}
/** 启动时建表、加列、回填 personal 团队与 team_id */
function migrateTeamsSchema() {
    var db = (0, db_js_1.getDb)();
    db.exec("\n    CREATE TABLE IF NOT EXISTS teams (\n      id TEXT PRIMARY KEY,\n      name TEXT NOT NULL,\n      kind TEXT NOT NULL CHECK(kind IN ('personal', 'org')),\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n\n    CREATE TABLE IF NOT EXISTS team_members (\n      team_id TEXT NOT NULL,\n      user_id TEXT NOT NULL,\n      role TEXT NOT NULL CHECK(role IN ('owner', 'admin', 'member')),\n      created_at TEXT NOT NULL,\n      PRIMARY KEY (team_id, user_id),\n      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,\n      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE\n    );\n\n    CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);\n    CREATE INDEX IF NOT EXISTS idx_teams_kind ON teams(kind);\n  ");
    // Keep historical teams intact, but reject every new duplicate, including direct SQL writes.
    db.exec("\n    CREATE TRIGGER IF NOT EXISTS teams_one_created_org_insert BEFORE INSERT ON teams\n    WHEN NEW.kind='org' AND EXISTS(SELECT 1 FROM teams WHERE kind='org' AND created_by=NEW.created_by)\n    BEGIN SELECT RAISE(ABORT, '\u6BCF\u4E2A\u8D26\u53F7\u53EA\u80FD\u521B\u5EFA\u4E00\u4E2A\u56E2\u961F'); END;\n    CREATE TRIGGER IF NOT EXISTS teams_one_created_org_update BEFORE UPDATE OF kind,created_by ON teams\n    WHEN NEW.kind='org' AND EXISTS(SELECT 1 FROM teams WHERE kind='org' AND created_by=NEW.created_by AND id<>OLD.id)\n    BEGIN SELECT RAISE(ABORT, '\u6BCF\u4E2A\u8D26\u53F7\u53EA\u80FD\u521B\u5EFA\u4E00\u4E2A\u56E2\u961F'); END;\n  ");
    var duplicateOwner = db.prepare("SELECT created_by FROM teams WHERE kind='org' GROUP BY created_by HAVING COUNT(*)>1 LIMIT 1").get();
    if (!duplicateOwner)
        db.exec("CREATE UNIQUE INDEX IF NOT EXISTS teams_one_created_org ON teams(created_by) WHERE kind='org'");
    if (!tableHasColumn("users", "active_team_id")) {
        db.exec("ALTER TABLE users ADD COLUMN active_team_id TEXT");
    }
    if (!tableHasColumn("projects", "team_id")) {
        db.exec("ALTER TABLE projects ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
    }
    if (!tableHasColumn("user_flow_forms", "team_id")) {
        db.exec("ALTER TABLE user_flow_forms ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
    }
    if (!tableHasColumn("skill_templates", "team_id")) {
        db.exec("ALTER TABLE skill_templates ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
    }
    if (!tableHasColumn("style_templates", "team_id")) {
        db.exec("ALTER TABLE style_templates ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
    }
    if (!tableHasColumn("prototype_library", "team_id")) {
        db.exec("ALTER TABLE prototype_library ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
    }
    for (var _i = 0, _a = ["source_scope_id", "surface_ids_json", "scope_metadata_json"]; _i < _a.length; _i++) {
        var column = _a[_i];
        if (!tableHasColumn("prototype_library", column))
            db.exec("ALTER TABLE prototype_library ADD COLUMN ".concat(column, " TEXT"));
    }
    if (!tableHasColumn("prototype_library", "prototype_mode")) {
        db.exec("ALTER TABLE prototype_library ADD COLUMN prototype_mode TEXT");
    }
    if (!tableHasColumn("prototype_library", "folder_id")) {
        db.exec("ALTER TABLE prototype_library ADD COLUMN folder_id TEXT");
    }
    db.exec("\n    CREATE TABLE IF NOT EXISTS prototype_library_folders (\n      id TEXT PRIMARY KEY,\n      team_id TEXT NOT NULL,\n      parent_id TEXT,\n      name TEXT NOT NULL,\n      sort_order INTEGER NOT NULL DEFAULT 0,\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      FOREIGN KEY (parent_id) REFERENCES prototype_library_folders(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n    CREATE INDEX IF NOT EXISTS idx_pl_folders_team_parent\n      ON prototype_library_folders(team_id, parent_id);\n    CREATE INDEX IF NOT EXISTS idx_prototype_library_folder\n      ON prototype_library(team_id, folder_id);\n  ");
    // knowledge 表可能尚未创建
    try {
        db.exec("\n      CREATE TABLE IF NOT EXISTS knowledge_docs (\n        id TEXT PRIMARY KEY,\n        project_id TEXT NOT NULL,\n        title TEXT NOT NULL,\n        source_path TEXT NOT NULL DEFAULT '',\n        content TEXT NOT NULL DEFAULT '',\n        created_by TEXT,\n        created_at TEXT NOT NULL,\n        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n      );\n    ");
        if (!tableHasColumn("knowledge_docs", "team_id")) {
            db.exec("ALTER TABLE knowledge_docs ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
        }
    }
    catch (_b) {
        /* ignore */
    }
    try {
        db.exec("\n      CREATE TABLE IF NOT EXISTS knowledge_chunks (\n        id TEXT PRIMARY KEY,\n        doc_id TEXT NOT NULL,\n        project_id TEXT NOT NULL,\n        heading TEXT NOT NULL DEFAULT '',\n        content TEXT NOT NULL,\n        sort_order INTEGER NOT NULL DEFAULT 0,\n        FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,\n        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n      );\n    ");
        if (!tableHasColumn("knowledge_chunks", "team_id")) {
            db.exec("ALTER TABLE knowledge_chunks ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
        }
    }
    catch (_c) {
        /* ignore */
    }
    try {
        db.exec("\n      CREATE TABLE IF NOT EXISTS knowledge_roots (\n        project_id TEXT NOT NULL DEFAULT '',\n        user_id TEXT NOT NULL,\n        root_path TEXT NOT NULL,\n        updated_at TEXT NOT NULL,\n        team_id TEXT NOT NULL DEFAULT '',\n        PRIMARY KEY (project_id, user_id)\n      );\n    ");
        if (!tableHasColumn("knowledge_roots", "team_id")) {
            db.exec("ALTER TABLE knowledge_roots ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
        }
    }
    catch (_d) {
        /* ignore */
    }
    backfillPersonalTeamsAndTeamIds();
    db.exec("\n    CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);\n    CREATE INDEX IF NOT EXISTS idx_user_flow_forms_team ON user_flow_forms(team_id);\n    CREATE INDEX IF NOT EXISTS idx_skill_templates_team ON skill_templates(team_id);\n    CREATE INDEX IF NOT EXISTS idx_style_templates_team ON style_templates(team_id);\n    CREATE INDEX IF NOT EXISTS idx_prototype_library_team ON prototype_library(team_id);\n\n    CREATE TABLE IF NOT EXISTS team_invites (\n      token TEXT PRIMARY KEY,\n      team_id TEXT NOT NULL,\n      role TEXT NOT NULL CHECK(role IN ('admin', 'member')),\n      created_by TEXT NOT NULL,\n      created_at TEXT NOT NULL,\n      expires_at TEXT,\n      revoked_at TEXT,\n      use_count INTEGER NOT NULL DEFAULT 0,\n      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,\n      FOREIGN KEY (created_by) REFERENCES users(id)\n    );\n    CREATE INDEX IF NOT EXISTS idx_team_invites_team ON team_invites(team_id);\n  ");
    if (!tableHasColumn('team_invites', 'target_username'))
        db.exec("ALTER TABLE team_invites ADD COLUMN target_username TEXT");
}
/** 为每个用户建 personal 团队，并把旧数据挂到对应团队 */
function backfillPersonalTeamsAndTeamIds() {
    var db = (0, db_js_1.getDb)();
    var users = db
        .prepare("SELECT id, username, display_name as displayName, active_team_id as activeTeamId\n       FROM users")
        .all();
    var t = (0, db_js_1.nowIso)();
    for (var _i = 0, users_1 = users; _i < users_1.length; _i++) {
        var u = users_1[_i];
        var personal = db
            .prepare("SELECT id FROM teams WHERE kind = 'personal' AND created_by = ? LIMIT 1")
            .get(u.id);
        if (!personal) {
            var teamId = (0, nanoid_1.nanoid)();
            var name_1 = "".concat(u.displayName || u.username || "我", "\u7684\u7A7A\u95F4");
            db.prepare("INSERT INTO teams (id, name, kind, created_by, created_at, updated_at)\n         VALUES (?, ?, 'personal', ?, ?, ?)").run(teamId, name_1, u.id, t, t);
            db.prepare("INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at)\n         VALUES (?, ?, 'owner', ?)").run(teamId, u.id, t);
            personal = { id: teamId };
        }
        else {
            db.prepare("INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at)\n         VALUES (?, ?, 'owner', ?)").run(personal.id, u.id, t);
        }
        if (!u.activeTeamId) {
            db.prepare("UPDATE users SET active_team_id = ? WHERE id = ?").run(personal.id, u.id);
        }
        // 自己创建的项目挂到 personal（尚未有 team_id）
        db.prepare("UPDATE projects SET team_id = ?\n       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')").run(personal.id, u.id);
        db.prepare("UPDATE user_flow_forms SET team_id = ?\n       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')").run(personal.id, u.id);
        db.prepare("UPDATE skill_templates SET team_id = ?\n       WHERE created_by = ? AND is_builtin = 0\n         AND (team_id IS NULL OR team_id = '')").run(personal.id, u.id);
        db.prepare("UPDATE style_templates SET team_id = ?\n       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')").run(personal.id, u.id);
        db.prepare("UPDATE prototype_library SET team_id = ?\n       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')").run(personal.id, u.id);
    }
    // 仍无 team_id 的项目：挂到创建者 personal
    var orphanProjects = db
        .prepare("SELECT id, created_by as createdBy FROM projects\n       WHERE team_id IS NULL OR team_id = ''")
        .all();
    for (var _a = 0, orphanProjects_1 = orphanProjects; _a < orphanProjects_1.length; _a++) {
        var p = orphanProjects_1[_a];
        var tid = ensurePersonalTeamId(p.createdBy);
        db.prepare("UPDATE projects SET team_id = ? WHERE id = ?").run(tid, p.id);
    }
    // 知识库：按所属项目的 team_id 回填
    try {
        db.prepare("UPDATE knowledge_docs\n       SET team_id = (\n         SELECT p.team_id FROM projects p WHERE p.id = knowledge_docs.project_id\n       )\n       WHERE team_id IS NULL OR team_id = ''").run();
        db.prepare("UPDATE knowledge_chunks\n       SET team_id = (\n         SELECT d.team_id FROM knowledge_docs d WHERE d.id = knowledge_chunks.doc_id\n       )\n       WHERE team_id IS NULL OR team_id = ''").run();
        db.prepare("UPDATE knowledge_roots\n       SET team_id = (\n         SELECT p.team_id FROM projects p WHERE p.id = knowledge_roots.project_id\n       )\n       WHERE (team_id IS NULL OR team_id = '')\n         AND project_id IS NOT NULL AND project_id != ''").run();
    }
    catch (_b) {
        /* knowledge tables may be empty / missing FKs */
    }
}
/** 确保用户有 personal 团队，返回其 id */
function ensurePersonalTeamId(userId) {
    if (!userId)
        throw new Error("缺少用户");
    var db = (0, db_js_1.getDb)();
    var existing = db
        .prepare("SELECT id FROM teams WHERE kind = 'personal' AND created_by = ? LIMIT 1")
        .get(userId);
    if (existing) {
        db.prepare("INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at)\n       VALUES (?, ?, 'owner', ?)").run(existing.id, userId, (0, db_js_1.nowIso)());
        var u = db
            .prepare("SELECT active_team_id as a FROM users WHERE id = ?")
            .get(userId);
        if (!(u === null || u === void 0 ? void 0 : u.a)) {
            db.prepare("UPDATE users SET active_team_id = ? WHERE id = ?").run(existing.id, userId);
        }
        return existing.id;
    }
    var user = db
        .prepare("SELECT username, display_name as displayName FROM users WHERE id = ?")
        .get(userId);
    var t = (0, db_js_1.nowIso)();
    var teamId = (0, nanoid_1.nanoid)();
    var name = "".concat((user === null || user === void 0 ? void 0 : user.displayName) || (user === null || user === void 0 ? void 0 : user.username) || "我", "\u7684\u7A7A\u95F4");
    db.prepare("INSERT INTO teams (id, name, kind, created_by, created_at, updated_at)\n     VALUES (?, ?, 'personal', ?, ?, ?)").run(teamId, name, userId, t, t);
    db.prepare("INSERT INTO team_members (team_id, user_id, role, created_at)\n     VALUES (?, ?, 'owner', ?)").run(teamId, userId, t);
    db.prepare("UPDATE users SET active_team_id = ? WHERE id = ?").run(teamId, userId);
    return teamId;
}
function getTeamRole(teamId, userId) {
    var _a;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT role FROM team_members WHERE team_id = ? AND user_id = ?")
        .get(teamId, userId);
    return (_a = row === null || row === void 0 ? void 0 : row.role) !== null && _a !== void 0 ? _a : null;
}
function requireTeamRole() {
    var allowed = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        allowed[_i] = arguments[_i];
    }
    return function (req, res, next) {
        var _a;
        var teamId = String(req.params.teamId || req.params.id || ((_a = req.body) === null || _a === void 0 ? void 0 : _a.teamId) || "").trim();
        if (!req.user || !teamId) {
            return res.status(401).json({ error: "未授权" });
        }
        var role = getTeamRole(teamId, req.user.id);
        if (!role || !allowed.includes(role)) {
            return res.status(403).json({ error: "没有团队权限执行此操作" });
        }
        req.teamRole = role;
        next();
    };
}
function teamRoleAtLeast(role, min) {
    return TEAM_ROLE_RANK[role] >= TEAM_ROLE_RANK[min];
}
/** 当前活跃团队；无则回退 personal */
function getActiveTeamId(userId) {
    var db = (0, db_js_1.getDb)();
    var row = db
        .prepare("SELECT active_team_id as a FROM users WHERE id = ?")
        .get(userId);
    if (row === null || row === void 0 ? void 0 : row.a) {
        var ok = getTeamRole(row.a, userId);
        if (ok)
            return row.a;
    }
    return ensurePersonalTeamId(userId);
}
function setActiveTeamId(userId, teamId) {
    var role = getTeamRole(teamId, userId);
    if (!role)
        throw new Error("你不在该团队中");
    (0, db_js_1.getDb)()
        .prepare("UPDATE users SET active_team_id = ? WHERE id = ?")
        .run(teamId, userId);
    var team = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM teams WHERE id = ?")
        .get(teamId);
    return mapTeam(team, role);
}
function listTeamsForUser(userId) {
    ensurePersonalTeamId(userId);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT t.*, m.role as member_role\n       FROM teams t\n       JOIN team_members m ON m.team_id = t.id\n       WHERE m.user_id = ?\n       ORDER BY\n         CASE WHEN t.kind = 'personal' THEN 0 ELSE 1 END,\n         t.updated_at DESC")
        .all(userId);
    return rows.map(function (r) { return mapTeam(r, String(r.member_role)); });
}
function getTeam(teamId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM teams WHERE id = ?")
        .get(teamId);
    return row ? mapTeam(row) : null;
}
function createOrgTeam(userId, name) {
    var n = String(name || "").trim();
    if (n.length < 2)
        throw new Error("团队名称至少 2 个字符");
    var t = (0, db_js_1.nowIso)();
    var id = (0, nanoid_1.nanoid)();
    var db = (0, db_js_1.getDb)();
    return db.transaction(function () {
        if (db.prepare("SELECT id FROM teams WHERE kind='org' AND created_by=? LIMIT 1").get(userId)) {
            throw new Error("每个账号只能创建一个团队");
        }
        db.prepare("INSERT INTO teams (id,name,kind,created_by,created_at,updated_at) VALUES (?,?,'org',?,?,?)").run(id, n, userId, t, t);
        db.prepare("INSERT INTO team_members (team_id,user_id,role,created_at) VALUES (?,?,'owner',?)").run(id, userId, t);
        return mapTeam(db.prepare('SELECT * FROM teams WHERE id=?').get(id), 'owner');
    })();
}
function renameTeam(teamId, name) {
    var n = String(name || "").trim();
    if (n.length < 2)
        throw new Error("团队名称至少 2 个字符");
    var team = getTeam(teamId);
    if (!team)
        throw new Error("团队不存在");
    if (team.kind === "personal")
        throw new Error("个人空间不能改名");
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("UPDATE teams SET name = ?, updated_at = ? WHERE id = ?")
        .run(n, t, teamId);
    return getTeam(teamId);
}
function listTeamMembers(teamId) {
    return (0, db_js_1.getDb)()
        .prepare("SELECT m.user_id as userId, m.role, m.created_at as createdAt,\n              u.username, u.display_name as displayName\n       FROM team_members m\n       JOIN users u ON u.id = m.user_id\n       WHERE m.team_id = ?\n       ORDER BY\n         CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,\n         m.created_at ASC")
        .all(teamId);
}
function addTeamMemberByUserId(teamId, userId, role) {
    if (role === void 0) { role = "member"; }
    var team = getTeam(teamId);
    if (!team)
        throw new Error("团队不存在");
    if (team.kind === "personal") {
        throw new Error("个人空间不能添加成员");
    }
    if (role === "owner")
        throw new Error("不能直接指定为 owner");
    if (role !== "admin" && role !== "member") {
        throw new Error("角色只能是 admin 或 member");
    }
    var user = (0, db_js_1.getDb)()
        .prepare("SELECT id, username, display_name as displayName FROM users WHERE id = ?")
        .get(userId);
    if (!user)
        throw new Error("用户不存在");
    var exists = getTeamRole(teamId, user.id);
    if (exists)
        throw new Error("该用户已在团队中");
    (0, db_js_1.getDb)().transaction(function () {
        (0, db_js_1.getDb)().prepare("INSERT INTO team_members (team_id,user_id,role,created_at) VALUES (?,?,?,?)").run(teamId, user.id, role, (0, db_js_1.nowIso)());
        // An invitation grants a persisted team entitlement; it does not switch the workspace.
        (0, db_js_1.getDb)().prepare("UPDATE users SET edition='team' WHERE id=?").run(user.id);
    })();
    return {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        role: role,
    };
}
function addTeamMemberByUsername(teamId, username, role) {
    if (role === void 0) { role = "member"; }
    // username 字段现为手机号
    var phone = (0, phone_js_1.assertChinaMobile)(username);
    var user = (0, db_js_1.getDb)()
        .prepare("SELECT id FROM users WHERE username = ?")
        .get(phone);
    if (!user)
        throw new Error("用户不存在，请先让对方注册");
    return addTeamMemberByUserId(teamId, user.id, role);
}
var INVITE_TTL_DAYS = 30;
function mapInviteRow(row) {
    var _a, _b;
    return {
        token: String(row.token),
        teamId: String(row.team_id || row.teamId),
        role: row.role === "admin" ? "admin" : "member",
        createdBy: String(row.created_by || row.createdBy),
        createdAt: String(row.created_at || row.createdAt),
        expiresAt: (row.expires_at || row.expiresAt || null),
        revokedAt: (row.revoked_at || row.revokedAt || null),
        useCount: Number((_b = (_a = row.use_count) !== null && _a !== void 0 ? _a : row.useCount) !== null && _b !== void 0 ? _b : 0),
        targetUsername: row.target_username ? String(row.target_username) : null,
    };
}
function isInviteActive(invite) {
    if (invite.revokedAt)
        return false;
    if (invite.expiresAt) {
        var t = Date.parse(invite.expiresAt);
        if (Number.isFinite(t) && t < Date.now())
            return false;
    }
    return true;
}
/** 列出团队未撤销的邀请链接（含已过期，便于管理） */
function listTeamInvites(teamId) {
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT token, team_id, role, created_by, created_at, expires_at, revoked_at, use_count, target_username\n       FROM team_invites\n       WHERE team_id = ? AND revoked_at IS NULL\n       ORDER BY created_at DESC")
        .all(teamId);
    return rows.map(mapInviteRow);
}
/**
 * 创建或复用邀请链接。默认角色 member；同角色若已有未过期链接则直接返回。
 * regenerate=true 时作废旧链接并新建。
 */
function createOrGetTeamInvite(teamId, createdBy, opts) {
    var team = getTeam(teamId);
    if (!team)
        throw new Error("团队不存在");
    if (team.kind === "personal")
        throw new Error("个人空间不能生成邀请链接");
    var role = (opts === null || opts === void 0 ? void 0 : opts.role) === "admin" ? "admin" : "member";
    var targetUsername = (opts === null || opts === void 0 ? void 0 : opts.username) === undefined ? null : (0, phone_js_1.assertChinaMobile)(opts.username);
    var db = (0, db_js_1.getDb)();
    if (!(opts === null || opts === void 0 ? void 0 : opts.regenerate)) {
        var existing = listTeamInvites(teamId).find(function (i) { return i.role === role && i.targetUsername === targetUsername && isInviteActive(i); });
        if (existing)
            return existing;
    }
    else {
        var t = (0, db_js_1.nowIso)();
        db.prepare("UPDATE team_invites SET revoked_at = ?\n       WHERE team_id = ? AND role = ? AND target_username IS ? AND revoked_at IS NULL").run(t, teamId, role, targetUsername);
    }
    var token = (0, nanoid_1.nanoid)(22);
    var createdAt = (0, db_js_1.nowIso)();
    var expires = new Date();
    expires.setDate(expires.getDate() + INVITE_TTL_DAYS);
    var expiresAt = expires.toISOString();
    db.prepare("INSERT INTO team_invites\n       (token, team_id, role, created_by, created_at, expires_at, revoked_at, use_count, target_username)\n     VALUES (?, ?, ?, ?, ?, ?, NULL, 0, ?)").run(token, teamId, role, createdBy, createdAt, expiresAt, targetUsername);
    return {
        token: token,
        teamId: teamId,
        role: role,
        createdBy: createdBy,
        createdAt: createdAt,
        expiresAt: expiresAt,
        revokedAt: null,
        useCount: 0,
        targetUsername: targetUsername,
    };
}
function revokeTeamInvite(teamId, token) {
    var t = (0, db_js_1.nowIso)();
    var r = (0, db_js_1.getDb)()
        .prepare("UPDATE team_invites SET revoked_at = ?\n       WHERE token = ? AND team_id = ? AND revoked_at IS NULL")
        .run(t, token, teamId);
    if (r.changes === 0)
        throw new Error("邀请链接不存在或已失效");
}
/** 公开预览：不含敏感信息 */
function getTeamInvitePublic(token) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT i.token, i.team_id, i.role, i.created_by, i.created_at,\n              i.expires_at, i.revoked_at, i.use_count, t.name as team_name, t.kind\n       FROM team_invites i\n       JOIN teams t ON t.id = i.team_id\n       WHERE i.token = ?")
        .get(String(token || "").trim());
    if (!row)
        return { ok: false, error: "邀请链接无效或不存在" };
    if (row.kind === "personal") {
        return { ok: false, error: "个人空间不支持邀请链接" };
    }
    var invite = mapInviteRow(row);
    if (!isInviteActive(invite)) {
        return { ok: false, error: "邀请链接已失效或过期，请联系邀请人重新生成" };
    }
    return {
        ok: true,
        teamId: invite.teamId,
        teamName: String(row.team_name || "团队"),
        role: invite.role,
        expiresAt: invite.expiresAt,
    };
}
/** 接受邀请仅加入并授予团队资格；进入工作区必须另行验证云端连接。 */
function acceptTeamInvite(token, userId) {
    var preview = getTeamInvitePublic(token);
    if (!preview.ok || !preview.teamId) {
        throw new Error(preview.error || "邀请链接无效");
    }
    var target = (0, db_js_1.getDb)().prepare('SELECT target_username FROM team_invites WHERE token=?').get(String(token || '').trim());
    if (target === null || target === void 0 ? void 0 : target.target_username) {
        var recipient = (0, db_js_1.getDb)().prepare('SELECT username FROM users WHERE id=?').get(userId);
        if ((recipient === null || recipient === void 0 ? void 0 : recipient.username) !== target.target_username)
            throw new Error('请使用受邀手机号对应的账号登录后加入团队');
    }
    var teamId = preview.teamId;
    var role = preview.role || "member";
    var existing = getTeamRole(teamId, userId);
    if (existing) {
        if (existing !== "owner")
            (0, db_js_1.getDb)().prepare("UPDATE users SET edition='team' WHERE id=?").run(userId);
        return {
            alreadyMember: true,
            team: getTeam(teamId),
            role: existing,
        };
    }
    var member = addTeamMemberByUserId(teamId, userId, role);
    (0, db_js_1.getDb)()
        .prepare("UPDATE team_invites SET use_count = use_count + 1 WHERE token = ?")
        .run(String(token || "").trim());
    return {
        alreadyMember: false,
        team: getTeam(teamId),
        role: member.role,
    };
}
function updateTeamMemberRole(teamId, userId, role) {
    var team = getTeam(teamId);
    if (!team)
        throw new Error("团队不存在");
    if (team.kind === "personal")
        throw new Error("个人空间不能改成员角色");
    if (role === "owner")
        throw new Error("请通过转让所有权变更 owner");
    var current = getTeamRole(teamId, userId);
    if (!current)
        throw new Error("成员不存在");
    if (current === "owner")
        throw new Error("不能降级团队所有者");
    (0, db_js_1.getDb)()
        .prepare("UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?")
        .run(role, teamId, userId);
}
function removeTeamMember(teamId, userId, actorId) {
    var team = getTeam(teamId);
    if (!team)
        throw new Error("团队不存在");
    if (team.kind === "personal")
        throw new Error("个人空间不能移除成员");
    if (userId === actorId)
        throw new Error("不能移除自己，请先转让或退出");
    var target = getTeamRole(teamId, userId);
    if (!target)
        throw new Error("成员不存在");
    if (target === "owner")
        throw new Error("不能移除团队所有者");
    (0, db_js_1.getDb)()
        .prepare("DELETE FROM team_members WHERE team_id = ? AND user_id = ?")
        .run(teamId, userId);
    // 若被踢者当前团队是此团队，切回 personal
    var u = (0, db_js_1.getDb)()
        .prepare("SELECT active_team_id as a FROM users WHERE id = ?")
        .get(userId);
    if ((u === null || u === void 0 ? void 0 : u.a) === teamId) {
        var personal = ensurePersonalTeamId(userId);
        (0, db_js_1.getDb)()
            .prepare("UPDATE users SET active_team_id = ? WHERE id = ?")
            .run(personal, userId);
    }
}
/** 请求里解析当前团队：显式 teamId > active_team_id */
function resolveRequestTeamId(req) {
    var _a;
    if (!req.user)
        throw new Error("未登录");
    var explicit = String(req.query.teamId || ((_a = req.body) === null || _a === void 0 ? void 0 : _a.teamId) || req.headers["x-team-id"] || "").trim();
    if (explicit) {
        var role = getTeamRole(explicit, req.user.id);
        if (!role)
            throw new Error("你不在该团队中");
        return explicit;
    }
    return getActiveTeamId(req.user.id);
}
function assertSameTeamUser(teamId, userId) {
    if (!getTeamRole(teamId, userId)) {
        throw new Error("对方不在当前团队，请先邀请加入团队");
    }
}
function getProjectTeamId(projectId) {
    var _a;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT team_id as teamId FROM projects WHERE id = ?")
        .get(projectId);
    return ((_a = row === null || row === void 0 ? void 0 : row.teamId) === null || _a === void 0 ? void 0 : _a.trim()) || null;
}
