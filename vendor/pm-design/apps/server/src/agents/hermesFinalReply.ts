import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";

export type HermesFinalReply = {
  sessionId: string;
  content: string;
};

/**
 * Hermes 非静默 TUI 偶尔把很长的 JSON 在 stdout 中折叠成 `{...json...}`。
 * state.db 保存的却是模型完整最终消息。用本轮完整 prompt 精确匹配 session，
 * 可以安全取回权威正文；不允许只按“最新 session”猜，避免并行对话串线。
 */
export function findHermesFinalReply(
  db: Database.Database,
  prompt: string,
  startedAtMs: number,
): HermesFinalReply | null {
  const row = db
    .prepare(
      `select s.id as session_id, a.content as content
         from sessions s
         join messages u on u.session_id = s.id
           and u.role = 'user' and u.active = 1
         join messages a on a.session_id = s.id
           and a.role = 'assistant' and a.active = 1
        where u.timestamp >= ?
          and a.timestamp >= u.timestamp
          and not exists (select 1 from messages newer
            where newer.session_id = s.id and newer.role = 'user'
              and newer.active = 1 and newer.timestamp > u.timestamp
              and newer.timestamp <= a.timestamp)
          -- A progress sentence followed by tools is not a final answer.
          and not exists (select 1 from messages later
            where later.session_id = s.id and later.active = 1
              and later.id > a.id and later.role in ('assistant', 'tool')
              and not exists (select 1 from messages next_user
                where next_user.session_id = s.id and next_user.active = 1
                  and next_user.role = 'user' and next_user.id > a.id
                  and next_user.id <= later.id))
          and u.content = ?
          and coalesce(a.content, '') <> ''
        order by a.timestamp desc
        limit 1`,
    )
    .get(startedAtMs / 1000 - 30, prompt) as
    | { session_id?: unknown; content?: unknown }
    | undefined;
  const sessionId = String(row?.session_id || "").trim();
  const content = String(row?.content || "").trim();
  return sessionId && content ? { sessionId, content } : null;
}

export function recoverHermesFinalReply(
  prompt: string,
  startedAtMs: number,
  home = process.env.HERMES_HOME || path.join(os.homedir(), ".hermes"),
): HermesFinalReply | null {
  const dbPath = path.join(home, "state.db");
  let db: Database.Database | null = null;
  try {
    db = new Database(dbPath, { readonly: true, fileMustExist: true });
    return findHermesFinalReply(db, prompt, startedAtMs);
  } catch {
    return null;
  } finally {
    try {
      db?.close();
    } catch {
      /* state.db 恢复只是兜底，关闭失败不影响主流程 */
    }
  }
}
