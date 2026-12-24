import {getCloudBridge} from './cloudDataBridge.js';
import { nextChatThreadTitle } from "../../web/src/chatThreadTitle.js";
import type Database from "better-sqlite3";
import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";

export type ChatThreadRow = {
  id: string;
  projectId: string;
  scopeId: string;
  scopeTitle: string;
  title: string;
  agent: string;
  hermesSessionId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export const LEGACY_CHAT_THREAD_ID = "legacy";

export function ensureChatThreadSchema(database: Database.Database = getDb()) {
  database.exec(`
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
    CREATE INDEX IF NOT EXISTS idx_chat_threads_project_scope_updated
      ON chat_threads(project_id, scope_id, updated_at);
  `);
}

export function listChatThreads(
  projectId: string,
  scopeId: string,
  database: Database.Database = getDb(),
): ChatThreadRow[] {
  ensureChatThreadSchema(database);
  return database
    .prepare(
      `SELECT id, project_id as projectId, scope_id as scopeId,
              scope_title as scopeTitle, title, agent,
              hermes_session_id as hermesSessionId,
              created_by as createdBy, created_at as createdAt,
              updated_at as updatedAt
       FROM chat_threads
       WHERE project_id = ? AND scope_id = ?
       ORDER BY created_at ASC`,
    )
    .all(projectId, scopeId) as ChatThreadRow[];
}

/**
 * 工作台可见的对话：当前影响范围对话 + 首页创建的项目级对话。
 * 项目级对话承载首次需求分析/PRD/原型生成历史，进入任一影响范围后
 * 仍必须可见，不能因 scope_id 为空而被过滤掉。
 */
export function listVisibleChatThreads(
  projectId: string,
  scopeId: string,
  database: Database.Database = getDb(),
  scopeAliases: string[] = [],
): ChatThreadRow[] {
  const ids = [...new Set([scopeId, ...scopeAliases].map((id) => String(id || "").trim()).filter(Boolean))];
  const scoped = ids.flatMap((id) => listChatThreads(projectId, id, database));
  if (!scopeId && !ids.length) {
    ensureChatThreadSchema(database);
    return database.prepare(`SELECT id,project_id as projectId,scope_id as scopeId,scope_title as scopeTitle,title,agent,hermes_session_id as hermesSessionId,created_by as createdBy,created_at as createdAt,updated_at as updatedAt FROM chat_threads WHERE project_id=? ORDER BY created_at ASC`).all(projectId) as ChatThreadRow[];
  }
  const projectLevel = listChatThreads(projectId, "", database);
  const byId = new Map<string, ChatThreadRow>();
  for (const thread of [...projectLevel, ...scoped]) byId.set(thread.id, thread);
  return [...byId.values()].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}

export function getChatThread(
  projectId: string,
  threadId: string,
  database: Database.Database = getDb(),
): ChatThreadRow | null {
  if (!threadId || threadId === LEGACY_CHAT_THREAD_ID) return null;
  const bridge=getCloudBridge();if(bridge)return bridge.chatThreads?.find(thread=>thread.projectId===projectId&&thread.id===threadId)||null;
  ensureChatThreadSchema(database);
  return (
    (database
      .prepare(
        `SELECT id, project_id as projectId, scope_id as scopeId,
                scope_title as scopeTitle, title, agent,
                hermes_session_id as hermesSessionId,
                created_by as createdBy, created_at as createdAt,
                updated_at as updatedAt
         FROM chat_threads WHERE project_id = ? AND id = ?`,
      )
      .get(projectId, threadId) as ChatThreadRow | undefined) || null
  );
}

export function createChatThread(
  input: {
    projectId: string;
    scopeId: string;
    scopeTitle: string;
    createdBy: string;
    title?: string;
    sourceThreadId?: string;
    agent?: string;
  },
  database: Database.Database = getDb(),
): ChatThreadRow {
  ensureChatThreadSchema(database);
  const existing = database.prepare('SELECT title FROM chat_threads WHERE project_id = ?').all(input.projectId) as Array<{title:string}>;
  const source = input.sourceThreadId ? getChatThread(input.projectId, input.sourceThreadId, database) : null;
  const id = nanoid();
  const at = nowIso();
  const title = input.title?.trim() || nextChatThreadTitle(source?.title || '', input.scopeTitle, existing.map(thread=>thread.title));
  database
    .prepare(
      `INSERT INTO chat_threads
        (id, project_id, scope_id, scope_title, title, agent,
         created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.projectId,
      input.scopeId,
      input.scopeTitle,
      title,
      input.agent || "",
      input.createdBy,
      at,
      at,
    );
  return getChatThread(input.projectId, id, database)!;
}

/**
 * 项目尚未生成影响范围时使用的默认对话。
 * 多次调用返回同一条，避免首页创建与聊天页兜底并发产生重复对话。
 */
export function ensureProjectChatThread(
  input: {
    projectId: string;
    createdBy: string;
    title?: string;
    agent?: string;
  },
  database: Database.Database = getDb(),
): ChatThreadRow {
  ensureChatThreadSchema(database);
  const existing = listChatThreads(input.projectId, "", database)[0];
  if (existing) return existing;
  return createChatThread(
    {
      projectId: input.projectId,
      scopeId: "",
      scopeTitle: "",
      createdBy: input.createdBy,
      title: input.title,
      agent: input.agent,
    },
    database,
  );
}

export function touchChatThread(
  projectId: string,
  threadId: string,
  agent?: string,
  database: Database.Database = getDb(),
) {
  if (!threadId || threadId === LEGACY_CHAT_THREAD_ID) return;
  ensureChatThreadSchema(database);
  database
    .prepare(
      `UPDATE chat_threads SET updated_at = ?,
        agent = CASE WHEN ? <> '' THEN ? ELSE agent END
       WHERE project_id = ? AND id = ?`,
    )
    .run(nowIso(), agent || "", agent || "", projectId, threadId);
}

/** scope_id 是线程归属，scope_title 只是展示缓存；范围改名后只刷新缓存标题。 */
export function syncChatThreadScopeTitle(
  projectId: string,
  threadId: string,
  scopeTitle: string,
  database: Database.Database = getDb(),
) {
  const bridge=getCloudBridge();
  if(bridge){const thread=bridge.chatThreads?.find(t=>t.projectId===projectId&&t.id===threadId);if(thread){thread.scopeTitle=scopeTitle;return true;}return false;}
  if (!threadId || threadId === LEGACY_CHAT_THREAD_ID) return false;
  const title = String(scopeTitle || "").trim();
  if (!title) return false;
  ensureChatThreadSchema(database);
  const result = database
    .prepare(
      `UPDATE chat_threads SET scope_title = ?
       WHERE project_id = ? AND id = ? AND scope_title <> ?`,
    )
    .run(title, projectId, threadId, title);
  return result.changes > 0;
}

export function setThreadHermesSession(
  projectId: string,
  threadId: string,
  sessionId: string | null,
  database: Database.Database = getDb(),
) {
  if (!threadId || threadId === LEGACY_CHAT_THREAD_ID) return false;
  const result = database
    .prepare(
      `UPDATE chat_threads SET hermes_session_id = ?, updated_at = ?
       WHERE project_id = ? AND id = ?`,
    )
    .run(sessionId, nowIso(), projectId, threadId);
  return result.changes > 0;
}

export function hasLegacyChatMessages(
  projectId: string,
  database: Database.Database = getDb(),
): boolean {
  const row = database
    .prepare(
      `SELECT 1 FROM chat_messages
       WHERE project_id = ? AND COALESCE(thread_id, '') = '' LIMIT 1`,
    )
    .get(projectId);
  return Boolean(row);
}
