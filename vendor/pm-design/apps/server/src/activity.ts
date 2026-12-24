import { nanoid } from "nanoid";
import { getCloudBridge } from "./cloudDataBridge.js";
import { getDb, nowIso } from "./db.js";

export function addActivity(
  projectId: string,
  userId: string,
  action: string,
  detail = "",
) {
  // 混合模式：活动写在云端侧（本轮以文档同步为主），避免本机无项目行导致 FK 失败
  if (getCloudBridge()) return "";
  const id = nanoid();
  getDb()
    .prepare(
      `INSERT INTO activities (id, project_id, user_id, action, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, projectId, userId, action, detail, nowIso());
  return id;
}

export function listActivities(projectId: string, limit = 50) {
  if (getCloudBridge()) return [];
  return getDb()
    .prepare(
      `SELECT a.id, a.action, a.detail, a.created_at as createdAt,
              u.display_name as displayName, u.username
       FROM activities a
       JOIN users u ON u.id = a.user_id
       WHERE a.project_id = ?
       ORDER BY a.created_at DESC
       LIMIT ?`,
    )
    .all(projectId, limit);
}
