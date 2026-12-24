import type Database from "better-sqlite3";
import { getDb, nowIso } from "./db.js";

export type ChatRunStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export type ChatDeliveryStatus =
  | "pending"
  | "delivered"
  | "no_result"
  | "delivery_failed";

export type ChatRunRow = {
  id: string;
  projectId: string;
  threadId: string;
  scopeId: string;
  userId: string;
  agent: string;
  status: ChatRunStatus;
  deliveryStatus: ChatDeliveryStatus;
  baseRevisions: Record<string, number>;
  failureCode: string;
  failureMessage: string;
  resumable: boolean;
  lastSequence: number;
  startedAt: string;
  updatedAt: string;
  endedAt: string | null;
};

/** 活跃任务正常每 2 秒写一次心跳；超过 90 秒无事件可确定执行进程已失联。 */
export const CHAT_RUN_STALE_TIMEOUT_MS = 90_000;
/** 终态任务的事件只用于短期断线恢复；正式消息和文档已存入各自主表。 */
export const CHAT_RUN_EVENT_RETAIN_MS = 24 * 60 * 60 * 1000;
/** 任务元数据保留更久用于排障，但不无限增长。 */
export const CHAT_RUN_RETAIN_MS = 30 * 24 * 60 * 60 * 1000;

export function ensureChatRunSchema(database: Database.Database = getDb()) {
  database.exec(`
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
    CREATE TABLE IF NOT EXISTS chat_run_events (
      run_id TEXT NOT NULL,
      sequence INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (run_id, sequence),
      FOREIGN KEY (run_id) REFERENCES chat_runs(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_updated
      ON chat_runs(project_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_chat_run_events_run_sequence
      ON chat_run_events(run_id, sequence);
  `);
  const columns = database.prepare(`PRAGMA table_info(chat_runs)`).all() as Array<{
    name: string;
  }>;
  if (!columns.some((column) => column.name === "thread_id")) {
    database.exec(`ALTER TABLE chat_runs ADD COLUMN thread_id TEXT NOT NULL DEFAULT ''`);
  }
  if (!columns.some((column) => column.name === "scope_id")) {
    database.exec(`ALTER TABLE chat_runs ADD COLUMN scope_id TEXT NOT NULL DEFAULT ''`);
  }
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_chat_runs_project_thread_updated
      ON chat_runs(project_id, thread_id, updated_at);
  `);
}

export function createChatRun(
  input: {
    id: string;
    projectId: string;
    userId: string;
    threadId?: string;
    scopeId?: string;
    agent?: string;
  },
  database: Database.Database = getDb(),
) {
  ensureChatRunSchema(database);
  const at = nowIso();
  database.prepare(
    `INSERT INTO chat_runs
      (id, project_id, thread_id, scope_id, user_id, agent, status,
       delivery_status, started_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'queued', 'pending', ?, ?)
     ON CONFLICT(id) DO NOTHING`,
  ).run(
    input.id,
    input.projectId,
    input.threadId || "",
    input.scopeId || "",
    input.userId,
    input.agent || "",
    at,
    at,
  );
}

export function updateChatRun(
  runId: string,
  patch: {
    status?: ChatRunStatus;
    deliveryStatus?: ChatDeliveryStatus;
    agent?: string;
    baseRevisions?: Record<string, number>;
    failureCode?: string;
    failureMessage?: string;
    resumable?: boolean;
  },
  database: Database.Database = getDb(),
) {
  const at = nowIso();
  const terminal =
    patch.status === "succeeded" ||
    patch.status === "failed" ||
    patch.status === "cancelled";
  database.prepare(
    `UPDATE chat_runs SET
      status = COALESCE(@status, status),
      delivery_status = COALESCE(@deliveryStatus, delivery_status),
      agent = COALESCE(@agent, agent),
      base_revisions_json = COALESCE(@baseRevisions, base_revisions_json),
      failure_code = COALESCE(@failureCode, failure_code),
      failure_message = COALESCE(@failureMessage, failure_message),
      resumable = COALESCE(@resumable, resumable),
      updated_at = @at,
      ended_at = CASE WHEN @terminal = 1 THEN @at ELSE ended_at END
     WHERE id = @runId`,
  ).run({
    runId,
    status: patch.status ?? null,
    deliveryStatus: patch.deliveryStatus ?? null,
    agent: patch.agent ?? null,
    baseRevisions: patch.baseRevisions
      ? JSON.stringify(patch.baseRevisions)
      : null,
    failureCode: patch.failureCode ?? null,
    failureMessage: patch.failureMessage ?? null,
    resumable:
      patch.resumable === undefined ? null : patch.resumable ? 1 : 0,
    at,
    terminal: terminal ? 1 : 0,
  });
}

export function pruneChatRunHistory(
  database: Database.Database = getDb(),
  nowMs = Date.now(),
): { events: number; runs: number } {
  const eventCutoff = new Date(nowMs - CHAT_RUN_EVENT_RETAIN_MS).toISOString();
  const runCutoff = new Date(nowMs - CHAT_RUN_RETAIN_MS).toISOString();
  const prune = database.transaction(() => {
    const events = database.prepare(
      `DELETE FROM chat_run_events
       WHERE run_id IN (
         SELECT id FROM chat_runs
         WHERE status IN ('succeeded', 'failed', 'cancelled')
           AND COALESCE(ended_at, updated_at) < ?
       )`,
    ).run(eventCutoff).changes;
    const runs = database.prepare(
      `DELETE FROM chat_runs
       WHERE status IN ('succeeded', 'failed', 'cancelled')
         AND COALESCE(ended_at, updated_at) < ?`,
    ).run(runCutoff).changes;
    return { events, runs };
  });
  return prune();
}

export function appendChatRunEvent(
  runId: string,
  payload: Record<string, unknown>,
  database: Database.Database = getDb(),
): Record<string, unknown> {
  const append = database.transaction(() => {
    const row = database
      .prepare(`SELECT last_sequence as lastSequence FROM chat_runs WHERE id = ?`)
      .get(runId) as { lastSequence: number } | undefined;
    if (!row) return payload;
    const sequence = row.lastSequence + 1;
    const createdAt = nowIso();
    const event = { ...payload, runId, sequence, createdAt };
    database.prepare(
      `INSERT INTO chat_run_events
        (run_id, sequence, event_type, payload_json, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(runId, sequence, String(payload.type || "unknown"), JSON.stringify(event), createdAt);
    database.prepare(
      `UPDATE chat_runs SET last_sequence = ?, updated_at = ? WHERE id = ?`,
    ).run(sequence, createdAt, runId);
    return event;
  });
  return append();
}

export function getChatRun(
  runId: string,
  database: Database.Database = getDb(),
): ChatRunRow | null {
  const row = database.prepare(
    `SELECT id, project_id as projectId, thread_id as threadId,
      scope_id as scopeId, user_id as userId, agent, status,
      delivery_status as deliveryStatus, base_revisions_json as baseRevisionsJson,
      failure_code as failureCode, failure_message as failureMessage,
      resumable, last_sequence as lastSequence, started_at as startedAt,
      updated_at as updatedAt, ended_at as endedAt
     FROM chat_runs WHERE id = ?`,
  ).get(runId) as (Omit<ChatRunRow, "baseRevisions" | "resumable"> & {
    baseRevisionsJson: string;
    resumable: number;
  }) | undefined;
  if (!row) return null;
  let baseRevisions: Record<string, number> = {};
  try {
    baseRevisions = JSON.parse(row.baseRevisionsJson || "{}");
  } catch {
    /* keep empty */
  }
  const { baseRevisionsJson: _ignored, ...rest } = row;
  return { ...rest, baseRevisions, resumable: Boolean(row.resumable) };
}

/** 仅 queued/running 的任务仍有资格提交文档；终态任务的迟到结果必须丢弃。 */
export function isChatRunPersistable(
  runId: string,
  database: Database.Database = getDb(),
): boolean {
  const row = database
    .prepare(`SELECT status FROM chat_runs WHERE id = ?`)
    .get(runId) as { status: ChatRunStatus } | undefined;
  return row?.status === "queued" || row?.status === "running";
}

export function getLatestActiveChatRun(
  projectId: string,
  userId: string,
  threadId = "",
  database: Database.Database = getDb(),
): ChatRunRow | null {
  failStaleChatRuns(projectId, userId, database);
  const row = database.prepare(
    `SELECT id FROM chat_runs
     WHERE project_id = ? AND user_id = ? AND thread_id = ?
       AND status IN ('queued', 'running')
     ORDER BY updated_at DESC LIMIT 1`,
  ).get(projectId, userId, threadId) as { id: string } | undefined;
  return row ? getChatRun(row.id, database) : null;
}

export function hasActiveRunForScope(
  projectId: string,
  scopeId: string,
  exceptThreadId = "",
  database: Database.Database = getDb(),
): boolean {
  const row = database
    .prepare(
      `SELECT 1 FROM chat_runs
       WHERE project_id = ? AND (? = '' OR scope_id = ? OR scope_id = '') AND thread_id <> ?
         AND status IN ('queued', 'running')
       LIMIT 1`,
    )
    .get(projectId, scopeId, scopeId, exceptThreadId);
  return Boolean(row);
}

export function failStaleChatRuns(
  projectId: string,
  userId: string,
  database: Database.Database = getDb(),
  nowMs = Date.now(),
  staleMs = CHAT_RUN_STALE_TIMEOUT_MS,
): number {
  const at = new Date(nowMs).toISOString();
  const cutoff = new Date(nowMs - staleMs).toISOString();
  const result = database.prepare(
    `UPDATE chat_runs SET
       status = 'failed',
       delivery_status = 'no_result',
       failure_code = 'AGENT_PROCESS_LOST',
       failure_message = 'AI 执行进程已失联，半成品未保存，正式文档保持不变',
       resumable = 1,
       updated_at = ?,
       ended_at = ?
     WHERE project_id = ? AND user_id = ?
       AND status IN ('queued', 'running') AND updated_at < ?`,
  ).run(at, at, projectId, userId, cutoff);
  return result.changes;
}

export function listChatRunEvents(
  runId: string,
  afterSequence = 0,
  database: Database.Database = getDb(),
): Array<Record<string, unknown>> {
  return (database.prepare(
    `SELECT payload_json as payloadJson FROM chat_run_events
     WHERE run_id = ? AND sequence > ? ORDER BY sequence ASC LIMIT 2000`,
  ).all(runId, Math.max(0, afterSequence)) as Array<{ payloadJson: string }>).flatMap(
    (row) => {
      try {
        return [JSON.parse(row.payloadJson) as Record<string, unknown>];
      } catch {
        return [];
      }
    },
  );
}
