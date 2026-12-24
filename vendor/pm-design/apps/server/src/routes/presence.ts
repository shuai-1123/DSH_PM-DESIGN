import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { getDb, nowIso } from "../db.js";

export const presenceRouter = Router({ mergeParams: true });
presenceRouter.use(authMiddleware);

presenceRouter.post(
  "/heartbeat",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const currentView = String(req.body?.currentView || "");
    const t = nowIso();
    getDb()
      .prepare(
        `INSERT INTO presence (project_id, user_id, last_seen_at, current_view)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(project_id, user_id)
         DO UPDATE SET last_seen_at = excluded.last_seen_at, current_view = excluded.current_view`,
      )
      .run(req.params.projectId, req.user!.id, t, currentView);
    res.json({ ok: true });
  },
);

presenceRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const rows = getDb()
      .prepare(
        `SELECT u.id, u.username, u.display_name as displayName,
                p.current_view as currentView, p.last_seen_at as lastSeenAt
         FROM presence p
         JOIN users u ON u.id = p.user_id
         WHERE p.project_id = ?
           AND p.last_seen_at >= ?
         ORDER BY p.last_seen_at DESC`,
      )
      .all(req.params.projectId, since);
    res.json({ presence: rows });
  },
);

/** SSE：定期推送在线成员 */
presenceRouter.get(
  "/stream",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const projectId = req.params.projectId;
    const push = () => {
      const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
      const rows = getDb()
        .prepare(
          `SELECT u.id, u.username, u.display_name as displayName,
                  p.current_view as currentView, p.last_seen_at as lastSeenAt
           FROM presence p
           JOIN users u ON u.id = p.user_id
           WHERE p.project_id = ?
             AND p.last_seen_at >= ?
           ORDER BY p.last_seen_at DESC`,
        )
        .all(projectId, since);
      res.write(`data: ${JSON.stringify({ presence: rows })}\n\n`);
    };

    push();
    const timer = setInterval(push, 5000);
    req.on("close", () => clearInterval(timer));
  },
);
