/**
 * 团队隔离：个人空间 + 组织团队。
 * 需求 / 表单 / Skill / 样式 / 原型库 / 知识库均挂 team_id。
 */
import { nanoid } from "nanoid";
import type { Request, Response, NextFunction } from "express";
import { getDb, nowIso } from "./db.js";
import { assertChinaMobile } from "./phone.js";

export type TeamKind = "personal" | "org";
export type TeamRole = "owner" | "admin" | "member";

export type TeamRow = {
  id: string;
  name: string;
  kind: TeamKind;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  role?: TeamRole;
};

const TEAM_ROLE_RANK: Record<TeamRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

function tableHasColumn(table: string, column: string): boolean {
  const cols = getDb()
    .prepare(`PRAGMA table_info(${table})`)
    .all() as Array<{ name: string }>;
  return cols.some((c) => c.name === column);
}

function mapTeam(r: Record<string, unknown>, role?: TeamRole): TeamRow {
  return {
    id: String(r.id),
    name: String(r.name),
    kind: (r.kind === "org" ? "org" : "personal") as TeamKind,
    createdBy: String(r.created_by || ""),
    createdAt: String(r.created_at || ""),
    updatedAt: String(r.updated_at || ""),
    ...(role ? { role } : {}),
  };
}

/** 启动时建表、加列、回填 personal 团队与 team_id */
export function migrateTeamsSchema() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('personal', 'org')),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS team_members (
      team_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('owner', 'admin', 'member')),
      created_at TEXT NOT NULL,
      PRIMARY KEY (team_id, user_id),
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_teams_kind ON teams(kind);
  `);

  // Keep historical teams intact, but reject every new duplicate, including direct SQL writes.
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS teams_one_created_org_insert BEFORE INSERT ON teams
    WHEN NEW.kind='org' AND EXISTS(SELECT 1 FROM teams WHERE kind='org' AND created_by=NEW.created_by)
    BEGIN SELECT RAISE(ABORT, '每个账号只能创建一个团队'); END;
    CREATE TRIGGER IF NOT EXISTS teams_one_created_org_update BEFORE UPDATE OF kind,created_by ON teams
    WHEN NEW.kind='org' AND EXISTS(SELECT 1 FROM teams WHERE kind='org' AND created_by=NEW.created_by AND id<>OLD.id)
    BEGIN SELECT RAISE(ABORT, '每个账号只能创建一个团队'); END;
  `);
  const duplicateOwner = db.prepare("SELECT created_by FROM teams WHERE kind='org' GROUP BY created_by HAVING COUNT(*)>1 LIMIT 1").get();
  if (!duplicateOwner) db.exec("CREATE UNIQUE INDEX IF NOT EXISTS teams_one_created_org ON teams(created_by) WHERE kind='org'");

  if (!tableHasColumn("users", "active_team_id")) {
    db.exec(`ALTER TABLE users ADD COLUMN active_team_id TEXT`);
  }
  if (!tableHasColumn("projects", "team_id")) {
    db.exec(`ALTER TABLE projects ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`);
  }
  if (!tableHasColumn("user_flow_forms", "team_id")) {
    db.exec(
      `ALTER TABLE user_flow_forms ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!tableHasColumn("skill_templates", "team_id")) {
    db.exec(
      `ALTER TABLE skill_templates ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!tableHasColumn("style_templates", "team_id")) {
    db.exec(
      `ALTER TABLE style_templates ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  if (!tableHasColumn("prototype_library", "team_id")) {
    db.exec(
      `ALTER TABLE prototype_library ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
    );
  }
  for (const column of ["source_scope_id", "surface_ids_json", "scope_metadata_json"]) {
    if (!tableHasColumn("prototype_library", column)) db.exec(`ALTER TABLE prototype_library ADD COLUMN ${column} TEXT`);
  }
  if (!tableHasColumn("prototype_library", "prototype_mode")) {
    db.exec(`ALTER TABLE prototype_library ADD COLUMN prototype_mode TEXT`);
  }
  if (!tableHasColumn("prototype_library", "folder_id")) {
    db.exec(`ALTER TABLE prototype_library ADD COLUMN folder_id TEXT`);
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS prototype_library_folders (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      parent_id TEXT,
      name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (parent_id) REFERENCES prototype_library_folders(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_pl_folders_team_parent
      ON prototype_library_folders(team_id, parent_id);
    CREATE INDEX IF NOT EXISTS idx_prototype_library_folder
      ON prototype_library(team_id, folder_id);
  `);

  // knowledge 表可能尚未创建
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS knowledge_docs (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        title TEXT NOT NULL,
        source_path TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL DEFAULT '',
        created_by TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );
    `);
    if (!tableHasColumn("knowledge_docs", "team_id")) {
      db.exec(
        `ALTER TABLE knowledge_docs ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
      );
    }
  } catch {
    /* ignore */
  }
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS knowledge_chunks (
        id TEXT PRIMARY KEY,
        doc_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        heading TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );
    `);
    if (!tableHasColumn("knowledge_chunks", "team_id")) {
      db.exec(
        `ALTER TABLE knowledge_chunks ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
      );
    }
  } catch {
    /* ignore */
  }
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS knowledge_roots (
        project_id TEXT NOT NULL DEFAULT '',
        user_id TEXT NOT NULL,
        root_path TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        team_id TEXT NOT NULL DEFAULT '',
        PRIMARY KEY (project_id, user_id)
      );
    `);
    if (!tableHasColumn("knowledge_roots", "team_id")) {
      db.exec(
        `ALTER TABLE knowledge_roots ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
      );
    }
  } catch {
    /* ignore */
  }

  backfillPersonalTeamsAndTeamIds();

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_projects_team ON projects(team_id);
    CREATE INDEX IF NOT EXISTS idx_user_flow_forms_team ON user_flow_forms(team_id);
    CREATE INDEX IF NOT EXISTS idx_skill_templates_team ON skill_templates(team_id);
    CREATE INDEX IF NOT EXISTS idx_style_templates_team ON style_templates(team_id);
    CREATE INDEX IF NOT EXISTS idx_prototype_library_team ON prototype_library(team_id);

    CREATE TABLE IF NOT EXISTS team_invites (
      token TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'member')),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT,
      revoked_at TEXT,
      use_count INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_team_invites_team ON team_invites(team_id);
  `);
  if (!tableHasColumn('team_invites','target_username')) db.exec("ALTER TABLE team_invites ADD COLUMN target_username TEXT");
}

/** 为每个用户建 personal 团队，并把旧数据挂到对应团队 */
function backfillPersonalTeamsAndTeamIds() {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT id, username, display_name as displayName, active_team_id as activeTeamId
       FROM users`,
    )
    .all() as Array<{
    id: string;
    username: string;
    displayName: string;
    activeTeamId: string | null;
  }>;

  const t = nowIso();
  for (const u of users) {
    let personal = db
      .prepare(
        `SELECT id FROM teams WHERE kind = 'personal' AND created_by = ? LIMIT 1`,
      )
      .get(u.id) as { id: string } | undefined;

    if (!personal) {
      const teamId = nanoid();
      const name = `${u.displayName || u.username || "我"}的空间`;
      db.prepare(
        `INSERT INTO teams (id, name, kind, created_by, created_at, updated_at)
         VALUES (?, ?, 'personal', ?, ?, ?)`,
      ).run(teamId, name, u.id, t, t);
      db.prepare(
        `INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at)
         VALUES (?, ?, 'owner', ?)`,
      ).run(teamId, u.id, t);
      personal = { id: teamId };
    } else {
      db.prepare(
        `INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at)
         VALUES (?, ?, 'owner', ?)`,
      ).run(personal.id, u.id, t);
    }

    if (!u.activeTeamId) {
      db.prepare(`UPDATE users SET active_team_id = ? WHERE id = ?`).run(
        personal.id,
        u.id,
      );
    }

    // 自己创建的项目挂到 personal（尚未有 team_id）
    db.prepare(
      `UPDATE projects SET team_id = ?
       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')`,
    ).run(personal.id, u.id);

    db.prepare(
      `UPDATE user_flow_forms SET team_id = ?
       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')`,
    ).run(personal.id, u.id);

    db.prepare(
      `UPDATE skill_templates SET team_id = ?
       WHERE created_by = ? AND is_builtin = 0
         AND (team_id IS NULL OR team_id = '')`,
    ).run(personal.id, u.id);

    db.prepare(
      `UPDATE style_templates SET team_id = ?
       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')`,
    ).run(personal.id, u.id);

    db.prepare(
      `UPDATE prototype_library SET team_id = ?
       WHERE created_by = ? AND (team_id IS NULL OR team_id = '')`,
    ).run(personal.id, u.id);
  }

  // 仍无 team_id 的项目：挂到创建者 personal
  const orphanProjects = db
    .prepare(
      `SELECT id, created_by as createdBy FROM projects
       WHERE team_id IS NULL OR team_id = ''`,
    )
    .all() as Array<{ id: string; createdBy: string }>;
  for (const p of orphanProjects) {
    const tid = ensurePersonalTeamId(p.createdBy);
    db.prepare(`UPDATE projects SET team_id = ? WHERE id = ?`).run(tid, p.id);
  }

  // 知识库：按所属项目的 team_id 回填
  try {
    db.prepare(
      `UPDATE knowledge_docs
       SET team_id = (
         SELECT p.team_id FROM projects p WHERE p.id = knowledge_docs.project_id
       )
       WHERE team_id IS NULL OR team_id = ''`,
    ).run();
    db.prepare(
      `UPDATE knowledge_chunks
       SET team_id = (
         SELECT d.team_id FROM knowledge_docs d WHERE d.id = knowledge_chunks.doc_id
       )
       WHERE team_id IS NULL OR team_id = ''`,
    ).run();
    db.prepare(
      `UPDATE knowledge_roots
       SET team_id = (
         SELECT p.team_id FROM projects p WHERE p.id = knowledge_roots.project_id
       )
       WHERE (team_id IS NULL OR team_id = '')
         AND project_id IS NOT NULL AND project_id != ''`,
    ).run();
  } catch {
    /* knowledge tables may be empty / missing FKs */
  }
}

/** 确保用户有 personal 团队，返回其 id */
export function ensurePersonalTeamId(userId: string): string {
  if (!userId) throw new Error("缺少用户");
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT id FROM teams WHERE kind = 'personal' AND created_by = ? LIMIT 1`,
    )
    .get(userId) as { id: string } | undefined;
  if (existing) {
    db.prepare(
      `INSERT OR IGNORE INTO team_members (team_id, user_id, role, created_at)
       VALUES (?, ?, 'owner', ?)`,
    ).run(existing.id, userId, nowIso());
    const u = db
      .prepare(`SELECT active_team_id as a FROM users WHERE id = ?`)
      .get(userId) as { a: string | null } | undefined;
    if (!u?.a) {
      db.prepare(`UPDATE users SET active_team_id = ? WHERE id = ?`).run(
        existing.id,
        userId,
      );
    }
    return existing.id;
  }

  const user = db
    .prepare(
      `SELECT username, display_name as displayName FROM users WHERE id = ?`,
    )
    .get(userId) as { username: string; displayName: string } | undefined;
  const t = nowIso();
  const teamId = nanoid();
  const name = `${user?.displayName || user?.username || "我"}的空间`;
  db.prepare(
    `INSERT INTO teams (id, name, kind, created_by, created_at, updated_at)
     VALUES (?, ?, 'personal', ?, ?, ?)`,
  ).run(teamId, name, userId, t, t);
  db.prepare(
    `INSERT INTO team_members (team_id, user_id, role, created_at)
     VALUES (?, ?, 'owner', ?)`,
  ).run(teamId, userId, t);
  db.prepare(`UPDATE users SET active_team_id = ? WHERE id = ?`).run(
    teamId,
    userId,
  );
  return teamId;
}

export function getTeamRole(teamId: string, userId: string): TeamRole | null {
  const row = getDb()
    .prepare(
      `SELECT role FROM team_members WHERE team_id = ? AND user_id = ?`,
    )
    .get(teamId, userId) as { role: TeamRole } | undefined;
  return row?.role ?? null;
}

export function requireTeamRole(...allowed: TeamRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const teamId = String(
      req.params.teamId || req.params.id || req.body?.teamId || "",
    ).trim();
    if (!req.user || !teamId) {
      return res.status(401).json({ error: "未授权" });
    }
    const role = getTeamRole(teamId, req.user.id);
    if (!role || !allowed.includes(role)) {
      return res.status(403).json({ error: "没有团队权限执行此操作" });
    }
    (req as Request & { teamRole?: TeamRole }).teamRole = role;
    next();
  };
}

export function teamRoleAtLeast(role: TeamRole, min: TeamRole) {
  return TEAM_ROLE_RANK[role] >= TEAM_ROLE_RANK[min];
}

/** 当前活跃团队；无则回退 personal */
export function getActiveTeamId(userId: string): string {
  const db = getDb();
  const row = db
    .prepare(`SELECT active_team_id as a FROM users WHERE id = ?`)
    .get(userId) as { a: string | null } | undefined;
  if (row?.a) {
    const ok = getTeamRole(row.a, userId);
    if (ok) return row.a;
  }
  return ensurePersonalTeamId(userId);
}

export function setActiveTeamId(userId: string, teamId: string): TeamRow {
  const role = getTeamRole(teamId, userId);
  if (!role) throw new Error("你不在该团队中");
  getDb()
    .prepare(`UPDATE users SET active_team_id = ? WHERE id = ?`)
    .run(teamId, userId);
  const team = getDb()
    .prepare(`SELECT * FROM teams WHERE id = ?`)
    .get(teamId) as Record<string, unknown>;
  return mapTeam(team, role);
}

export function listTeamsForUser(userId: string): TeamRow[] {
  ensurePersonalTeamId(userId);
  const rows = getDb()
    .prepare(
      `SELECT t.*, m.role as member_role
       FROM teams t
       JOIN team_members m ON m.team_id = t.id
       WHERE m.user_id = ?
       ORDER BY
         CASE WHEN t.kind = 'personal' THEN 0 ELSE 1 END,
         t.updated_at DESC`,
    )
    .all(userId) as Array<Record<string, unknown>>;
  return rows.map((r) => mapTeam(r, String(r.member_role) as TeamRole));
}

export function getTeam(teamId: string): TeamRow | null {
  const row = getDb()
    .prepare(`SELECT * FROM teams WHERE id = ?`)
    .get(teamId) as Record<string, unknown> | undefined;
  return row ? mapTeam(row) : null;
}

export function createOrgTeam(
  userId: string,
  name: string,
): TeamRow {
  const n = String(name || "").trim();
  if (n.length < 2) throw new Error("团队名称至少 2 个字符");
  const t = nowIso();
  const id = nanoid();
  const db = getDb();
  return db.transaction(() => {
    if (db.prepare("SELECT id FROM teams WHERE kind='org' AND created_by=? LIMIT 1").get(userId)) {
      throw new Error("每个账号只能创建一个团队");
    }
    db.prepare(`INSERT INTO teams (id,name,kind,created_by,created_at,updated_at) VALUES (?,?,'org',?,?,?)`).run(id,n,userId,t,t);
    db.prepare(`INSERT INTO team_members (team_id,user_id,role,created_at) VALUES (?,?,'owner',?)`).run(id,userId,t);
    return mapTeam(db.prepare('SELECT * FROM teams WHERE id=?').get(id) as Record<string,unknown>, 'owner');
  })();
}

export function renameTeam(teamId: string, name: string): TeamRow {
  const n = String(name || "").trim();
  if (n.length < 2) throw new Error("团队名称至少 2 个字符");
  const team = getTeam(teamId);
  if (!team) throw new Error("团队不存在");
  if (team.kind === "personal") throw new Error("个人空间不能改名");
  const t = nowIso();
  getDb()
    .prepare(`UPDATE teams SET name = ?, updated_at = ? WHERE id = ?`)
    .run(n, t, teamId);
  return getTeam(teamId)!;
}

export function listTeamMembers(teamId: string) {
  return getDb()
    .prepare(
      `SELECT m.user_id as userId, m.role, m.created_at as createdAt,
              u.username, u.display_name as displayName
       FROM team_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.team_id = ?
       ORDER BY
         CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,
         m.created_at ASC`,
    )
    .all(teamId) as Array<{
    userId: string;
    role: TeamRole;
    createdAt: string;
    username: string;
    displayName: string;
  }>;
}

function addTeamMemberByUserId(
  teamId: string,
  userId: string,
  role: TeamRole = "member",
) {
  const team = getTeam(teamId);
  if (!team) throw new Error("团队不存在");
  if (team.kind === "personal") {
    throw new Error("个人空间不能添加成员");
  }
  if (role === "owner") throw new Error("不能直接指定为 owner");
  if (role !== "admin" && role !== "member") {
    throw new Error("角色只能是 admin 或 member");
  }
  const user = getDb()
    .prepare(
      `SELECT id, username, display_name as displayName FROM users WHERE id = ?`,
    )
    .get(userId) as
    | { id: string; username: string; displayName: string }
    | undefined;
  if (!user) throw new Error("用户不存在");
  const exists = getTeamRole(teamId, user.id);
  if (exists) throw new Error("该用户已在团队中");
  getDb().transaction(() => {
    getDb().prepare(`INSERT INTO team_members (team_id,user_id,role,created_at) VALUES (?,?,?,?)`).run(teamId,user.id,role,nowIso());
    // An invitation grants a persisted team entitlement; it does not switch the workspace.
    getDb().prepare("UPDATE users SET edition='team' WHERE id=?").run(user.id);
  })();
  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    role,
  };
}

export function addTeamMemberByUsername(
  teamId: string,
  username: string,
  role: TeamRole = "member",
) {
  // username 字段现为手机号
  const phone = assertChinaMobile(username);
  const user = getDb()
    .prepare(
      `SELECT id FROM users WHERE username = ?`,
    )
    .get(phone) as { id: string } | undefined;
  if (!user) throw new Error("用户不存在，请先让对方注册");
  return addTeamMemberByUserId(teamId, user.id, role);
}

export type TeamInviteRow = {
  token: string;
  teamId: string;
  role: "admin" | "member";
  createdBy: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  useCount: number;
  targetUsername: string | null;
};

const INVITE_TTL_DAYS = 30;

function mapInviteRow(row: Record<string, unknown>): TeamInviteRow {
  return {
    token: String(row.token),
    teamId: String(row.team_id || row.teamId),
    role: row.role === "admin" ? "admin" : "member",
    createdBy: String(row.created_by || row.createdBy),
    createdAt: String(row.created_at || row.createdAt),
    expiresAt: (row.expires_at || row.expiresAt || null) as string | null,
    revokedAt: (row.revoked_at || row.revokedAt || null) as string | null,
    useCount: Number(row.use_count ?? row.useCount ?? 0),
    targetUsername: row.target_username ? String(row.target_username) : null,
  };
}

function isInviteActive(invite: TeamInviteRow): boolean {
  if (invite.revokedAt) return false;
  if (invite.expiresAt) {
    const t = Date.parse(invite.expiresAt);
    if (Number.isFinite(t) && t < Date.now()) return false;
  }
  return true;
}

/** 列出团队未撤销的邀请链接（含已过期，便于管理） */
export function listTeamInvites(teamId: string): TeamInviteRow[] {
  const rows = getDb()
    .prepare(
      `SELECT token, team_id, role, created_by, created_at, expires_at, revoked_at, use_count, target_username
       FROM team_invites
       WHERE team_id = ? AND revoked_at IS NULL
       ORDER BY created_at DESC`,
    )
    .all(teamId) as Array<Record<string, unknown>>;
  return rows.map(mapInviteRow);
}

/**
 * 创建或复用邀请链接。默认角色 member；同角色若已有未过期链接则直接返回。
 * regenerate=true 时作废旧链接并新建。
 */
export function createOrGetTeamInvite(
  teamId: string,
  createdBy: string,
  opts?: { role?: "admin" | "member"; regenerate?: boolean; username?: string },
): TeamInviteRow {
  const team = getTeam(teamId);
  if (!team) throw new Error("团队不存在");
  if (team.kind === "personal") throw new Error("个人空间不能生成邀请链接");
  const role = opts?.role === "admin" ? "admin" : "member";
  const targetUsername = opts?.username === undefined ? null : assertChinaMobile(opts.username);
  const db = getDb();

  if (!opts?.regenerate) {
    const existing = listTeamInvites(teamId).find(
      (i) => i.role === role && i.targetUsername === targetUsername && isInviteActive(i),
    );
    if (existing) return existing;
  } else {
    const t = nowIso();
    db.prepare(
      `UPDATE team_invites SET revoked_at = ?
       WHERE team_id = ? AND role = ? AND target_username IS ? AND revoked_at IS NULL`,
    ).run(t, teamId, role, targetUsername);
  }

  const token = nanoid(22);
  const createdAt = nowIso();
  const expires = new Date();
  expires.setDate(expires.getDate() + INVITE_TTL_DAYS);
  const expiresAt = expires.toISOString();
  db.prepare(
    `INSERT INTO team_invites
       (token, team_id, role, created_by, created_at, expires_at, revoked_at, use_count, target_username)
     VALUES (?, ?, ?, ?, ?, ?, NULL, 0, ?)`,
  ).run(token, teamId, role, createdBy, createdAt, expiresAt, targetUsername);

  return {
    token,
    teamId,
    role,
    createdBy,
    createdAt,
    expiresAt,
    revokedAt: null,
    useCount: 0,
    targetUsername,
  };
}

export function revokeTeamInvite(teamId: string, token: string) {
  const t = nowIso();
  const r = getDb()
    .prepare(
      `UPDATE team_invites SET revoked_at = ?
       WHERE token = ? AND team_id = ? AND revoked_at IS NULL`,
    )
    .run(t, token, teamId);
  if (r.changes === 0) throw new Error("邀请链接不存在或已失效");
}

/** 公开预览：不含敏感信息 */
export function getTeamInvitePublic(token: string): {
  ok: boolean;
  teamId?: string;
  teamName?: string;
  role?: "admin" | "member";
  expiresAt?: string | null;
  error?: string;
} {
  const row = getDb()
    .prepare(
      `SELECT i.token, i.team_id, i.role, i.created_by, i.created_at,
              i.expires_at, i.revoked_at, i.use_count, t.name as team_name, t.kind
       FROM team_invites i
       JOIN teams t ON t.id = i.team_id
       WHERE i.token = ?`,
    )
    .get(String(token || "").trim()) as
    | (Record<string, unknown> & { team_name?: string; kind?: string })
    | undefined;
  if (!row) return { ok: false, error: "邀请链接无效或不存在" };
  if (row.kind === "personal") {
    return { ok: false, error: "个人空间不支持邀请链接" };
  }
  const invite = mapInviteRow(row);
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
export function acceptTeamInvite(token: string, userId: string) {
  const preview = getTeamInvitePublic(token);
  if (!preview.ok || !preview.teamId) {
    throw new Error(preview.error || "邀请链接无效");
  }
  const target = getDb().prepare('SELECT target_username FROM team_invites WHERE token=?').get(String(token || '').trim()) as {target_username:string|null};
  if(target?.target_username){
    const recipient=getDb().prepare('SELECT username FROM users WHERE id=?').get(userId) as {username:string}|undefined;
    if(recipient?.username!==target.target_username)throw new Error('请使用受邀手机号对应的账号登录后加入团队');
  }
  const teamId = preview.teamId;
  const role = preview.role || "member";
  const existing = getTeamRole(teamId, userId);
  if (existing) {
    if (existing !== "owner") getDb().prepare("UPDATE users SET edition='team' WHERE id=?").run(userId);
    return {
      alreadyMember: true as const,
      team: getTeam(teamId)!,
      role: existing,
    };
  }
  const member = addTeamMemberByUserId(teamId, userId, role);
  getDb()
    .prepare(
      `UPDATE team_invites SET use_count = use_count + 1 WHERE token = ?`,
    )
    .run(String(token || "").trim());
  return {
    alreadyMember: false as const,
    team: getTeam(teamId)!,
    role: member.role,
  };
}

export function updateTeamMemberRole(
  teamId: string,
  userId: string,
  role: TeamRole,
) {
  const team = getTeam(teamId);
  if (!team) throw new Error("团队不存在");
  if (team.kind === "personal") throw new Error("个人空间不能改成员角色");
  if (role === "owner") throw new Error("请通过转让所有权变更 owner");
  const current = getTeamRole(teamId, userId);
  if (!current) throw new Error("成员不存在");
  if (current === "owner") throw new Error("不能降级团队所有者");
  getDb()
    .prepare(
      `UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?`,
    )
    .run(role, teamId, userId);
}

export function removeTeamMember(
  teamId: string,
  userId: string,
  actorId: string,
) {
  const team = getTeam(teamId);
  if (!team) throw new Error("团队不存在");
  if (team.kind === "personal") throw new Error("个人空间不能移除成员");
  if (userId === actorId) throw new Error("不能移除自己，请先转让或退出");
  const target = getTeamRole(teamId, userId);
  if (!target) throw new Error("成员不存在");
  if (target === "owner") throw new Error("不能移除团队所有者");
  getDb()
    .prepare(`DELETE FROM team_members WHERE team_id = ? AND user_id = ?`)
    .run(teamId, userId);
  // 若被踢者当前团队是此团队，切回 personal
  const u = getDb()
    .prepare(`SELECT active_team_id as a FROM users WHERE id = ?`)
    .get(userId) as { a: string | null } | undefined;
  if (u?.a === teamId) {
    const personal = ensurePersonalTeamId(userId);
    getDb()
      .prepare(`UPDATE users SET active_team_id = ? WHERE id = ?`)
      .run(personal, userId);
  }
}

/** 请求里解析当前团队：显式 teamId > active_team_id */
export function resolveRequestTeamId(req: Request): string {
  if (!req.user) throw new Error("未登录");
  const explicit = String(
    req.query.teamId || req.body?.teamId || req.headers["x-team-id"] || "",
  ).trim();
  if (explicit) {
    const role = getTeamRole(explicit, req.user.id);
    if (!role) throw new Error("你不在该团队中");
    return explicit;
  }
  return getActiveTeamId(req.user.id);
}

export function assertSameTeamUser(teamId: string, userId: string) {
  if (!getTeamRole(teamId, userId)) {
    throw new Error("对方不在当前团队，请先邀请加入团队");
  }
}

export function getProjectTeamId(projectId: string): string | null {
  const row = getDb()
    .prepare(`SELECT team_id as teamId FROM projects WHERE id = ?`)
    .get(projectId) as { teamId?: string } | undefined;
  return row?.teamId?.trim() || null;
}
