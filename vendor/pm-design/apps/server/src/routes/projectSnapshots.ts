import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import {
  getProjectSnapshot,
  currentProjectSnapshotHash,
  listProjectSnapshots,
  restoreProjectAutoSnapshot,
  summarizeProjectSnapshot,
} from "../projectSnapshots.js";

export const projectSnapshotsRouter = Router({ mergeParams: true });
projectSnapshotsRouter.use(authMiddleware);

projectSnapshotsRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    try {
      const limit = Number(req.query.limit) || 80;
      const snapshots = listProjectSnapshots(req.params.projectId, limit);
      res.json({
        snapshots,
        currentContentHash: currentProjectSnapshotHash(req.params.projectId),
        intervalMinutes: 10,
        note: "约每 10 分钟自动保存；内容未变则跳过。与「分享版本」分开。列表与数据库一致。",
      });
    } catch (err) {
      console.warn(
        "[snapshots] list failed",
        err instanceof Error ? err.message : err,
      );
      res.status(500).json({
        error: err instanceof Error ? err.message : "读取自动快照失败",
      });
    }
  },
);

projectSnapshotsRouter.get(
  "/:snapshotId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const hit = getProjectSnapshot(req.params.projectId, req.params.snapshotId);
    if (!hit) return res.status(404).json({ error: "快照不存在" });
    const preview = String(req.query.preview || "") === "1";
    if (preview) {
      res.json({
        id: hit.id,
        createdAt: hit.createdAt,
        reason: hit.reason,
        contentHash: hit.contentHash,
        summary: summarizeProjectSnapshot(hit.snapshot),
      });
      return;
    }
    res.json({ snapshot: hit });
  },
);

projectSnapshotsRouter.post(
  "/:snapshotId/restore",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const restored = restoreProjectAutoSnapshot(
        req.params.projectId,
        req.params.snapshotId,
        req.user!.id,
      );
      res.json({
        ok: true,
        id: restored.id,
        createdAt: restored.createdAt,
        bindingsRevision: restored.bindingsRevision,
        documents: restored.documents,
        bindings: restored.bindings,
        navOrder: restored.navOrder,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "恢复失败";
      const status = msg.includes("不存在") ? 404 : 500;
      res.status(status).json({ error: msg });
    }
  },
);
