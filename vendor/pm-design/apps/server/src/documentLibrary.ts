import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";

export type DocumentLibraryItem = {
  id: string;
  projectId: string;
  projectName: string;
  token: string;
  url: string;
  path: string;
  mode: "project" | "snapshot";
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  enabled: boolean;
};

export function upsertDocumentShare(opts: {
  projectId: string;
  projectName: string;
  token: string;
  url: string;
  path: string;
  mode: "project" | "snapshot";
  createdBy: string;
  /** 更新已有记录时是否刷新 created_at（默认否） */
  bumpCreatedAt?: boolean;
}) {
  const db = getDb();
  const t = nowIso();
  const byToken = db
    .prepare(
      `SELECT id, created_at as createdAt, token, url, path FROM document_library
       WHERE token = ?`,
    )
    .get(opts.token) as
    | {
        id: string;
        createdAt: string;
        token: string;
        url: string;
        path: string;
      }
    | undefined;

  if (byToken) {
    db.prepare(
      `UPDATE document_library
       SET project_id = ?, project_name = ?, token = ?, url = ?, path = ?,
           mode = ?, created_by = ?, updated_at = ?, enabled = 1,
           created_at = ?
       WHERE id = ?`,
    ).run(
      opts.projectId,
      opts.projectName,
      opts.token,
      opts.url,
      opts.path,
      opts.mode,
      opts.createdBy,
      t,
      opts.bumpCreatedAt ? t : byToken.createdAt,
      byToken.id,
    );
    return byToken.id;
  }

  // 同项目已有对外链接：保持原 token，不登记成新链接
  const byProject = db
    .prepare(
      `SELECT id, created_at as createdAt, token, url, path FROM document_library
       WHERE project_id = ? AND mode = ? AND enabled = 1
       ORDER BY created_at ASC
       LIMIT 1`,
    )
    .get(opts.projectId, opts.mode) as
    | {
        id: string;
        createdAt: string;
        token: string;
        url: string;
        path: string;
      }
    | undefined;

  if (byProject) {
    db.prepare(
      `UPDATE document_library
       SET project_name = ?, created_by = ?, updated_at = ?, enabled = 1
       WHERE id = ?`,
    ).run(opts.projectName, opts.createdBy, t, byProject.id);
    return byProject.id;
  }

  const id = nanoid();
  db.prepare(
    `INSERT INTO document_library
      (id, project_id, project_name, token, url, path, mode, created_by, created_at, updated_at, enabled)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
  ).run(
    id,
    opts.projectId,
    opts.projectName,
    opts.token,
    opts.url,
    opts.path,
    opts.mode,
    opts.createdBy,
    t,
    t,
  );
  return id;
}

export function disableDocumentShareByToken(token: string) {
  getDb()
    .prepare(
      `UPDATE document_library SET enabled = 0, updated_at = ? WHERE token = ? AND enabled = 1`,
    )
    .run(nowIso(), token);
}

/** 按项目取当前账号可见的对外分享链接（用于复用旧 token） */
export function getDocumentShareByProject(
  userId: string,
  projectId: string,
): DocumentLibraryItem | null {
  const pid = String(projectId || "").trim();
  if (!pid || !userId) return null;
  const row = getDb()
    .prepare(
      `SELECT d.id, d.project_id as projectId, d.project_name as projectName,
              d.token, d.url, d.path, d.mode, d.created_by as createdBy,
              COALESCE(u.display_name, '') as createdByName,
              d.created_at as createdAt, d.updated_at as updatedAt, d.enabled
       FROM document_library d
       LEFT JOIN users u ON u.id = d.created_by
       WHERE d.project_id = ? AND d.enabled = 1
         AND (
           d.created_by = ?
           OR EXISTS (
             SELECT 1 FROM project_members pm
             WHERE pm.project_id = d.project_id AND pm.user_id = ?
           )
         )
       ORDER BY d.updated_at DESC
       LIMIT 1`,
    )
    .get(pid, userId, userId) as
    | {
        id: string;
        projectId: string;
        projectName: string;
        token: string;
        url: string;
        path: string;
        mode: string;
        createdBy: string;
        createdByName: string;
        createdAt: string;
        updatedAt: string;
        enabled: number;
      }
    | undefined;
  if (!row?.token || isLocalShareUrl(row.url)) return null;
  return {
    id: row.id,
    projectId: row.projectId,
    projectName: row.projectName,
    token: row.token,
    url: row.url,
    path: row.path || `/share/${row.token}`,
    mode: row.mode === "project" ? "project" : "snapshot",
    createdBy: row.createdBy,
    createdByName: row.createdByName || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    enabled: Boolean(row.enabled),
  };
}

export function disableDocumentShareByProject(
  projectId: string,
  mode?: "project" | "snapshot",
) {
  if (mode) {
    getDb()
      .prepare(
        `UPDATE document_library SET enabled = 0, updated_at = ?
         WHERE project_id = ? AND mode = ? AND enabled = 1`,
      )
      .run(nowIso(), projectId, mode);
    return;
  }
  getDb()
    .prepare(
      `UPDATE document_library SET enabled = 0, updated_at = ?
       WHERE project_id = ? AND enabled = 1`,
    )
    .run(nowIso(), projectId);
}

/** 本机地址不算对外分享链接，文档库不展示 */
export function isLocalShareUrl(url: string): boolean {
  try {
    const u = new URL(String(url || "").trim());
    const host = u.hostname.toLowerCase();
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local")
    );
  } catch {
    return true;
  }
}

/** 关掉历史上误登记的本机链接 */
export function disableLocalDocumentShares() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, url FROM document_library WHERE enabled = 1`,
    )
    .all() as Array<{ id: string; url: string }>;
  const t = nowIso();
  for (const r of rows) {
    if (isLocalShareUrl(r.url)) {
      db.prepare(
        `UPDATE document_library SET enabled = 0, updated_at = ? WHERE id = ?`,
      ).run(t, r.id);
    }
  }
}

export function listDocumentLibrary(opts: {
  userId: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): { items: DocumentLibraryItem[]; total: number; page: number; pageSize: number } {
  const page = Math.max(1, Number(opts.page) || 1);
  const pageSize = Math.min(500, Math.max(1, Number(opts.pageSize) || 12));
  const offset = (page - 1) * pageSize;
  const q = String(opts.q || "").trim();
  const like = q ? `%${q.replace(/[%_]/g, "")}%` : "";

  const db = getDb();
  // 只列对外分享链接：远程快照，或带公网地址的条目（排除 localhost）
  const where = `
    d.enabled = 1
    AND d.url NOT LIKE '%://localhost%'
    AND d.url NOT LIKE '%://127.0.0.1%'
    AND d.url NOT LIKE '%://0.0.0.0%'
    AND d.url NOT LIKE '%://[::1]%'
    AND (
      d.created_by = ?
      OR d.project_id IN (
        SELECT project_id FROM project_members WHERE user_id = ?
      )
    )
    ${like ? "AND d.project_name LIKE ?" : ""}
  `;
  const params = like
    ? [opts.userId, opts.userId, like]
    : [opts.userId, opts.userId];

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) as c FROM document_library d WHERE ${where}`,
    )
    .get(...params) as { c: number };

  const rows = db
    .prepare(
      `SELECT d.id, d.project_id as projectId, d.project_name as projectName,
              d.token, d.url, d.path, d.mode, d.created_by as createdBy,
              d.created_at as createdAt, d.updated_at as updatedAt, d.enabled,
              COALESCE(u.display_name, u.username, '') as createdByName
       FROM document_library d
       LEFT JOIN users u ON u.id = d.created_by
       WHERE ${where}
       ORDER BY d.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset) as Array<{
    id: string;
    projectId: string;
    projectName: string;
    token: string;
    url: string;
    path: string;
    mode: "project" | "snapshot";
    createdBy: string;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
    enabled: number;
  }>;

  return {
    items: rows.map((r) => ({
      id: r.id,
      projectId: r.projectId,
      projectName: r.projectName,
      token: r.token,
      url: r.url,
      path: r.path,
      mode: r.mode,
      createdBy: r.createdBy,
      createdByName: r.createdByName || "未知",
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      enabled: Boolean(r.enabled),
    })),
    total: Number(totalRow?.c) || 0,
    page,
    pageSize,
  };
}
