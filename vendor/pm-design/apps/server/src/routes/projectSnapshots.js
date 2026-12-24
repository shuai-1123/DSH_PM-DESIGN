"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.projectSnapshotsRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var projectSnapshots_js_1 = require("../projectSnapshots.js");
exports.projectSnapshotsRouter = (0, express_1.Router)({ mergeParams: true });
exports.projectSnapshotsRouter.use(auth_js_1.authMiddleware);
exports.projectSnapshotsRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    try {
        var limit = Number(req.query.limit) || 80;
        var snapshots = (0, projectSnapshots_js_1.listProjectSnapshots)(req.params.projectId, limit);
        res.json({
            snapshots: snapshots,
            currentContentHash: (0, projectSnapshots_js_1.currentProjectSnapshotHash)(req.params.projectId),
            intervalMinutes: 10,
            note: "约每 10 分钟自动保存；内容未变则跳过。与「分享版本」分开。列表与数据库一致。",
        });
    }
    catch (err) {
        console.warn("[snapshots] list failed", err instanceof Error ? err.message : err);
        res.status(500).json({
            error: err instanceof Error ? err.message : "读取自动快照失败",
        });
    }
});
exports.projectSnapshotsRouter.get("/:snapshotId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var hit = (0, projectSnapshots_js_1.getProjectSnapshot)(req.params.projectId, req.params.snapshotId);
    if (!hit)
        return res.status(404).json({ error: "快照不存在" });
    var preview = String(req.query.preview || "") === "1";
    if (preview) {
        res.json({
            id: hit.id,
            createdAt: hit.createdAt,
            reason: hit.reason,
            contentHash: hit.contentHash,
            summary: (0, projectSnapshots_js_1.summarizeProjectSnapshot)(hit.snapshot),
        });
        return;
    }
    res.json({ snapshot: hit });
});
exports.projectSnapshotsRouter.post("/:snapshotId/restore", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    try {
        var restored = (0, projectSnapshots_js_1.restoreProjectAutoSnapshot)(req.params.projectId, req.params.snapshotId, req.user.id);
        res.json({
            ok: true,
            id: restored.id,
            createdAt: restored.createdAt,
            bindingsRevision: restored.bindingsRevision,
            documents: restored.documents,
            bindings: restored.bindings,
            navOrder: restored.navOrder,
        });
    }
    catch (err) {
        var msg = err instanceof Error ? err.message : "恢复失败";
        var status_1 = msg.includes("不存在") ? 404 : 500;
        res.status(status_1).json({ error: msg });
    }
});
