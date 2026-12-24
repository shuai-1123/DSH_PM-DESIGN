import {readSnapshotBindings} from './snapshotPayload.js';
import {restoreSnapshotBindings} from './snapshotBindingRestore.js';
/**
 * 项目自动快照：约每 10 分钟落一份（需求清单 + PRD + 原型 + 影响范围绑定），
 * 与「版本 versions」（分享上传时记录）分开。
 */
import { nanoid } from "nanoid";
import { createHash } from "node:crypto";
import { addActivity } from "./activity.js";
import { getDb, nowIso } from "./db.js";
import { saveDocumentContent } from "./documents.js";
import { sanitizePrototypeContent } from "./prototypeSanitize.js";
import { pruneChatRunHistory } from "./chatRuns.js";
import {
  parseBindingsJson,
  type ScopeBinding,
} from "./scopeBindings.js";
import {
  buildDocSnapshot,
  isMeaningfulPrototype,
  type DocSnapshot,
} from "./versions.js";

/** 自动快照间隔（毫秒） */
export const PROJECT_SNAPSHOT_INTERVAL_MS = 10 * 60 * 1000;

/** 每个项目最多保留多久（毫秒）；超时删除 */
const RETAIN_MS = 7 * 24 * 60 * 60 * 1000;
/** 高频编辑时限制单项目副本数，正式文档和 versions 不受影响。 */
export const MAX_SNAPSHOTS_PER_PROJECT = 100;

export type ProjectAutoSnapshotPayload = DocSnapshot & {
  bindings: ScopeBinding[];
  navOrder: string[];
  bindingsRevision: number;
};

export type ProjectSnapshotRow = {
  id: string;
  projectId: string;
  createdAt: string;
  reason: string;
  contentHash: string;
};

function hashPayload(payload: ProjectAutoSnapshotPayload): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        requirements: payload.requirements,
        prd: payload.prd,
        prototype: payload.prototype,
        bindings: payload.bindings,
        navOrder: payload.navOrder,
      }),
    )
    .digest("hex")
    .slice(0, 32);
}

/** 当前正式数据的内容指纹，供前端把“回退一步”定位到真正的上一份快照。 */
export function currentProjectSnapshotHash(projectId: string): string {
  return hashPayload(buildProjectAutoSnapshot(projectId));
}

export function buildProjectAutoSnapshot(
  projectId: string,
): ProjectAutoSnapshotPayload {
  return getDb().transaction(() => {
    const docs = buildDocSnapshot(projectId);
    const row = getDb()
      .prepare(
        `SELECT bindings_json as bindingsJson, revision
         FROM scope_bindings WHERE project_id = ?`,
      )
      .get(projectId) as
      | { bindingsJson: string; revision: number }
      | undefined;
    const parsed = readSnapshotBindings(row?.bindingsJson || "[]");
    return {
      ...docs,
      bindings: parsed.bindings as ScopeBinding[],
      navOrder: parsed.navOrder,
      bindingsRevision: row?.revision ?? 0,
    };
  })();
}

function hasMeaningfulContent(payload: ProjectAutoSnapshotPayload): boolean {
  return (
    Boolean(payload.requirements.trim()) ||
    Boolean(payload.prd.trim()) ||
    isMeaningfulPrototype(payload.prototype) ||
    payload.bindings.length > 0
  );
}

function getLatestSnapshotHash(projectId: string): string | null {
  const row = getDb()
    .prepare(
      `SELECT content_hash as contentHash FROM project_snapshots
       WHERE project_id = ?
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(projectId) as { contentHash: string } | undefined;
  return row?.contentHash || null;
}

/** 为单个项目写快照；内容与上一份相同则跳过 */
export function recordProjectAutoSnapshot(
  projectId: string,
  reason = "interval",
): ProjectSnapshotRow | null {
  const payload = buildProjectAutoSnapshot(projectId);
  if (!hasMeaningfulContent(payload)) return null;
  const contentHash = hashPayload(payload);
  if (getLatestSnapshotHash(projectId) === contentHash) return null;

  const id = nanoid();
  const t = nowIso();
  getDb()
    .prepare(
      `INSERT INTO project_snapshots
         (id, project_id, created_at, reason, snapshot_json, content_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, projectId, t, reason, JSON.stringify(payload), contentHash);

  return {
    id,
    projectId,
    createdAt: t,
    reason,
    contentHash,
  };
}

function pruneOldSnapshots() {
  const cutoff = new Date(Date.now() - RETAIN_MS).toISOString();
  getDb()
    .prepare(`DELETE FROM project_snapshots WHERE created_at < ?`)
    .run(cutoff);
  const projects = getDb().prepare(`SELECT DISTINCT project_id as projectId FROM project_snapshots`).all() as Array<{ projectId: string }>;
  const pruneOverflow = getDb().prepare(
    `DELETE FROM project_snapshots
     WHERE project_id = ? AND id NOT IN (
       SELECT id FROM project_snapshots WHERE project_id = ?
       ORDER BY created_at DESC LIMIT ?
     )`,
  );
  const tx = getDb().transaction(() => {
    for (const { projectId } of projects) {
      pruneOverflow.run(projectId, projectId, MAX_SNAPSHOTS_PER_PROJECT);
    }
  });
  tx();
}

/**
 * 扫描所有项目：有变更则各落一份快照。
 * 由定时器每 10 分钟调用。
 */
export function tickProjectAutoSnapshots(): {
  scanned: number;
  recorded: number;
} {
  const projects = getDb()
    .prepare(`SELECT id FROM projects`)
    .all() as Array<{ id: string }>;
  let recorded = 0;
  for (const p of projects) {
    try {
      if (recordProjectAutoSnapshot(p.id, "interval")) recorded += 1;
    } catch (err) {
      console.warn(
        `[pm-design] 项目快照失败 ${p.id}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }
  try {
    pruneOldSnapshots();
  } catch {
    /* ignore */
  }
  try {
    const removed = pruneChatRunHistory();
    if (removed.events || removed.runs) {
      console.log(
        `[pm-design] 已清理过期任务：${removed.events} 条过程事件，${removed.runs} 个任务`,
      );
    }
  } catch {
    /* ignore */
  }
  return { scanned: projects.length, recorded };
}

let timer: ReturnType<typeof setInterval> | null = null;

/** 启动后延迟一会再开跑，避免拖慢冷启动 */
export function startProjectSnapshotScheduler() {
  if (timer) return;
  const delay = 30_000;
  setTimeout(() => {
    try {
      const r = tickProjectAutoSnapshots();
      if (r.recorded) {
        console.log(
          `[pm-design] 自动快照：扫描 ${r.scanned} 个项目，新建 ${r.recorded} 份`,
        );
      }
    } catch (err) {
      console.warn(
        "[pm-design] 首次自动快照失败：",
        err instanceof Error ? err.message : err,
      );
    }
    timer = setInterval(() => {
      try {
        const r = tickProjectAutoSnapshots();
        if (r.recorded) {
          console.log(
            `[pm-design] 自动快照：扫描 ${r.scanned} 个项目，新建 ${r.recorded} 份`,
          );
        }
      } catch (err) {
        console.warn(
          "[pm-design] 自动快照失败：",
          err instanceof Error ? err.message : err,
        );
      }
    }, PROJECT_SNAPSHOT_INTERVAL_MS);
    if (typeof timer.unref === "function") timer.unref();
  }, delay);
}

export function listProjectSnapshots(projectId: string, limit = 80) {
  const rows = getDb()
    .prepare(
      `SELECT id,
              created_at as createdAt,
              reason,
              content_hash as contentHash,
              snapshot_json as snapshotJson
       FROM project_snapshots
       WHERE project_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(projectId, Math.min(200, Math.max(1, limit))) as Array<{
    id: string;
    createdAt: string;
    reason: string;
    contentHash: string;
    snapshotJson: string;
  }>;

  const out: Array<{
    id: string;
    createdAt: string;
    reason: string;
    contentHash: string;
    requirementsLen: number;
    prdLen: number;
    prototypeLen: number;
  }> = [];

  for (const row of rows) {
    let requirementsLen = 0;
    let prdLen = 0;
    let prototypeLen = 0;
    try {
      const raw = String(row.snapshotJson || "");
      // 损坏的非 UTF-8 / 非 JSON 快照：跳过，避免整页 500
      if (!raw.trim() || !(raw.trimStart().startsWith("{") || raw.trimStart().startsWith("["))) {
        continue;
      }
      const snap = JSON.parse(raw) as ProjectAutoSnapshotPayload;
      requirementsLen = String(snap.requirements || "").length;
      prdLen = String(snap.prd || "").length;
      prototypeLen = String(snap.prototype || "").length;
    } catch {
      // 单条坏快照不拖垮列表
      continue;
    }
    out.push({
      id: row.id,
      createdAt: row.createdAt,
      reason: row.reason,
      contentHash: row.contentHash,
      requirementsLen,
      prdLen,
      prototypeLen,
    });
  }
  return out;
}

/** 快照预览摘要（不含整份原型 HTML，避免接口过大） */
export function summarizeProjectSnapshot(snap: ProjectAutoSnapshotPayload) {
  const prd = String(snap.prd || "");
  const requirements = String(snap.requirements || "");
  const prototype = String(snap.prototype || "");
  const prdHeadings: string[] = [];
  const seen = new Set<string>();
  for (const line of prd.split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (!m) continue;
    const t = m[1].replace(/[*_`]/g, "").trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    prdHeadings.push(t);
  }
  const scopeTitles = (snap.bindings || [])
    .map((b) => String(b?.title || "").trim())
    .filter(Boolean);
  return {
    requirementsLen: requirements.length,
    prdLen: prd.length,
    prototypeLen: prototype.length,
    prdHeadings,
    scopeTitles,
    requirementsPreview: requirements.slice(0, 4000),
    prdPreview: prd.slice(0, 8000),
    hasPrototype: prototype.length > 80,
  };
}

export function getProjectSnapshot(projectId: string, snapshotId: string) {
  const row = getDb()
    .prepare(
      `SELECT id, created_at as createdAt, reason, snapshot_json as snapshotJson,
              content_hash as contentHash
       FROM project_snapshots
       WHERE id = ? AND project_id = ?`,
    )
    .get(snapshotId, projectId) as
    | {
        id: string;
        createdAt: string;
        reason: string;
        snapshotJson: string;
        contentHash: string;
      }
    | undefined;
  if (!row) return null;
  try {
    const snapshot = JSON.parse(row.snapshotJson) as ProjectAutoSnapshotPayload;
    return {
      id: row.id,
      createdAt: row.createdAt,
      reason: row.reason,
      contentHash: row.contentHash,
      snapshot,
    };
  } catch {
    return null;
  }
}

/** 用自动快照恢复文档 + 影响范围绑定 */
export function restoreProjectAutoSnapshot(
  projectId: string,
  snapshotId: string,
  userId: string,
) {
  const hit = getProjectSnapshot(projectId, snapshotId);
  if (!hit) throw new Error("快照不存在");
  const snap = hit.snapshot;
  const existingBinding = getDb().prepare(
    'SELECT bindings_json as bindingsJson, revision FROM scope_bindings WHERE project_id = ?',
  ).get(projectId) as {bindingsJson: string; revision: number} | undefined;
  // Resolve legacy omissions before any writes. Do not erase drawings/background
  // because a prior desktop version did not know those payload fields.
  const bindings = restoreSnapshotBindings(
    Array.isArray(snap.bindings) ? snap.bindings : [],
    parseBindingsJson(existingBinding?.bindingsJson || '[]').bindings,
  );
  // Validate before any document is changed; a damaged snapshot must not
  // partially restore requirements/PRD and then fail on the prototype.
  sanitizePrototypeContent(snap.prototype || "");
  const documents: Record<string, ReturnType<typeof saveDocumentContent>> = {};

  for (const type of ["requirements", "prd", "prototype"] as const) {
    const content =
      type === "requirements"
        ? snap.requirements ?? ""
        : type === "prd"
          ? snap.prd
          : snap.prototype;
    documents[type] = saveDocumentContent(projectId, type, content, userId, {
      autoVersion: false,
      allowPrototypeRollback: true,
    });
  }

  const t = nowIso();
  const navOrder = Array.isArray(snap.navOrder) ? snap.navOrder : [];
  const currentBinding = getDb()
    .prepare(`SELECT revision FROM scope_bindings WHERE project_id = ?`)
    .get(projectId) as { revision?: number } | undefined;
  // 恢复是一次新的正式写入，revision 只能递增，不能退回快照当时的值。
  const nextRev =
    Math.max(
      Number(currentBinding?.revision || 0),
      Number(snap.bindingsRevision || 0),
    ) + 1;
  getDb()
    .prepare(
      `INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(project_id) DO UPDATE SET
         bindings_json = excluded.bindings_json,
         revision = excluded.revision,
         updated_at = excluded.updated_at`,
    )
    .run(
      projectId,
      JSON.stringify({bindings, navOrder}),
      nextRev,
      t,
    );

  addActivity(
    projectId,
    userId,
    "恢复自动快照",
    `恢复到 ${new Date(hit.createdAt).toLocaleString()} 的自动快照`,
  );

  return {
    id: hit.id,
    createdAt: hit.createdAt,
    bindingsRevision: nextRev,
    documents,
    bindings,
    navOrder,
  };
}
