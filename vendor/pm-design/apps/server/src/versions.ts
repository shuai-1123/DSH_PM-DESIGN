import {documentBaseRevision} from './documentRevision.js';
import { nanoid } from "nanoid";
import { addActivity } from "./activity.js";
import { getDb, nowIso } from "./db.js";

export type DocSnapshot = {
  requirements: string;
  prd: string;
  prototype: string;
  revisions: {
    requirements: number;
    prd: number;
    prototype: number;
  };
};

export function buildDocSnapshot(projectId: string): DocSnapshot {
  const docs = getDb()
    .prepare(
      `SELECT type, content, revision FROM documents WHERE project_id = ?`,
    )
    .all(projectId) as Array<{ type: string; content: string; revision: number }>;

  return {
    requirements: docs.find((d) => d.type === "requirements")?.content || "",
    prd: docs.find((d) => d.type === "prd")?.content || "",
    prototype: docs.find((d) => d.type === "prototype")?.content || "",
    revisions: {
      requirements: documentBaseRevision(docs.find((d) => d.type === "requirements")),
      prd: documentBaseRevision(docs.find((d) => d.type === "prd")),
      prototype: documentBaseRevision(docs.find((d) => d.type === "prototype")),
    },
  };
}

function snapshotsEqual(a: DocSnapshot, b: DocSnapshot): boolean {
  return (
    a.requirements === b.requirements &&
    a.prd === b.prd &&
    a.prototype === b.prototype
  );
}

function getLatestVersionRow(projectId: string) {
  return getDb()
    .prepare(
      `SELECT id, label, created_at as createdAt, snapshot_json as snapshotJson
       FROM versions
       WHERE project_id = ?
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(projectId) as
    | { id: string; label: string; createdAt: string; snapshotJson: string }
    | undefined;
}

export function createVersion(
  projectId: string,
  userId: string,
  label: string,
  note: string,
  options?: { logActivity?: boolean; snapshot?: DocSnapshot },
) {
  const snapshot = options?.snapshot ?? buildDocSnapshot(projectId);
  const id = nanoid();
  const t = nowIso();
  getDb()
    .prepare(
      `INSERT INTO versions (id, project_id, label, note, created_by, created_at, snapshot_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, projectId, label, note, userId, t, JSON.stringify(snapshot));
  getDb().prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`).run(t, projectId);
  if (options?.logActivity !== false) {
    addActivity(projectId, userId, "打版本", label);
  }
  return { id, label, note, createdAt: t, snapshot };
}

/** 判断原型是否已真正生成（空壳 / 默认占位不算） */
export function isMeaningfulPrototype(content: string): boolean {
  const t = (content || "").trim();
  if (t.length < 80) return false;
  return (
    /<!DOCTYPE html|<html[\s>]|\.screen|\.modal|\.drawer/i.test(t) ||
    t.length >= 500
  );
}

/**
 * 在「分享上传 / 重新上传最新内容」成功后调用：冻结当前需求清单 + PRD + 原型。
 * - 生成原型或单独保存文档时不再自动打版本
 * - 日常防丢靠 project_snapshots（约每 10 分钟），不要往 versions 里灌定时数据
 * - 若最新版本已与当前内容相同，则跳过
 */
export function recordVersionAfterShareUpload(
  projectId: string,
  userId: string,
) {
  const current = buildDocSnapshot(projectId);
  const hasContent =
    Boolean(current.requirements.trim()) ||
    Boolean(current.prd.trim()) ||
    isMeaningfulPrototype(current.prototype);
  if (!hasContent) return null;

  const latest = getLatestVersionRow(projectId);
  if (latest) {
    const latestSnap = JSON.parse(latest.snapshotJson) as DocSnapshot;
    if (snapshotsEqual(latestSnap, current)) return null;
  }

  return createVersion(
    projectId,
    userId,
    "自动 · 分享上传",
    "分享上传当前内容后冻结的快照（需求清单 + PRD + 原型）",
    { logActivity: false, snapshot: current },
  );
}

/** @deprecated 保留旧名，避免外部引用报错；请改用 recordVersionAfterShareUpload */
export function recordVersionAfterPrototypeComplete(
  projectId: string,
  userId: string,
) {
  return recordVersionAfterShareUpload(projectId, userId);
}
