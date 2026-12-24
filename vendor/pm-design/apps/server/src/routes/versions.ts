import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { addActivity } from "../activity.js";
import { getDb } from "../db.js";
import { getDocument, saveDocumentContent } from "../documents.js";
import {
  listPrototypeSourceVersions,
  readPrototypeSourceVersion,
} from "../prototypeSource.js";
import {
  createVersion,
  recordVersionAfterShareUpload,
  type DocSnapshot,
} from "../versions.js";

export const versionsRouter = Router({ mergeParams: true });
versionsRouter.use(authMiddleware);

/** 分享上传成功后冻结当前文档快照（替代「原型生成完成」自动记版本） */
versionsRouter.post(
  "/from-share",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const created = recordVersionAfterShareUpload(
        req.params.projectId,
        req.user!.id,
      );
      if (!created) {
        return res.json({ ok: true, recorded: false });
      }
      return res.status(201).json({
        ok: true,
        recorded: true,
        id: created.id,
        label: created.label,
        createdAt: created.createdAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "记录版本失败";
      return res.status(500).json({ error: msg });
    }
  },
);

versionsRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    try {
      const versions = getDb()
        .prepare(
          `SELECT v.id, v.label, v.note, v.created_at as createdAt,
                  u.display_name as createdByName
           FROM versions v
           JOIN users u ON u.id = v.created_by
           WHERE v.project_id = ?
           ORDER BY v.created_at DESC`,
        )
        .all(req.params.projectId);
      res.json({ versions });
    } catch (err) {
      console.error("[versions] list failed", err);
      // 库偶发损坏时不拖垮整页：返回空列表
      res.json({
        versions: [],
        warning:
          err instanceof Error ? err.message : "版本列表暂时不可用",
      });
    }
  },
);

/** 用于 PRD 标红变更的上一版 PRD。不要把几十 MB 的原型快照带回前端。 */
versionsRouter.get(
  "/compare/latest",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    try {
      const currentPrd = getDocument(req.params.projectId, "prd")?.content || "";
      const rows = getDb()
        .prepare(
          `SELECT id, label, created_at as createdAt,
                  COALESCE(json_extract(snapshot_json, '$.prd'), '') as prd
           FROM versions
           WHERE project_id = ?
           ORDER BY created_at DESC
           LIMIT 5`,
        )
        .all(req.params.projectId) as Array<{
        id: string;
        label: string;
        createdAt: string;
        prd: string;
      }>;

      let previous: {
        id: string;
        label: string;
        createdAt: string;
        snapshot: Pick<DocSnapshot, "prd">;
      } | null = null;

      for (const row of rows) {
        // 标红只比较 PRD；SQL 只抽取 PRD，避免解析和返回完整 prototype。
        if (row.prd !== currentPrd) {
          previous = {
            id: row.id,
            label: row.label,
            createdAt: row.createdAt,
            snapshot: { prd: row.prd || "" },
          };
          break;
        }
      }

      res.json({ previous });
    } catch (err) {
      console.error("[versions] compare/latest failed", err);
      try {
        res.json({
          previous: null,
          warning:
            err instanceof Error ? err.message : "版本对比暂时不可用",
        });
      } catch (inner) {
        res.status(500).json({
          error: inner instanceof Error ? inner.message : "读取文档失败",
        });
      }
    }
  },
);

versionsRouter.post("/", requireProjectRole("owner", "editor"), (req, res) => {
  const label = String(req.body?.label || "").trim();
  const note = String(req.body?.note || "").trim();
  if (!label) return res.status(400).json({ error: "请填写版本名称" });

  const created = createVersion(req.params.projectId, req.user!.id, label, note);
  res.status(201).json({
    id: created.id,
    label: created.label,
    note: created.note,
    createdAt: created.createdAt,
  });
});

/** 每次原型源码写入形成的细粒度文件版本，独立于对外发布版本。 */
versionsRouter.get(
  "/source/history",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    res.json({ versions: listPrototypeSourceVersions(req.params.projectId) });
  },
);

versionsRouter.get(
  "/source/history/:sourceVersionId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const html = readPrototypeSourceVersion(
      req.params.projectId,
      req.params.sourceVersionId,
    );
    if (html == null) return res.status(404).json({ error: "原型源码版本不存在" });
    res.json({ id: req.params.sourceVersionId, html });
  },
);

versionsRouter.post(
  "/source/history/:sourceVersionId/restore",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const html = readPrototypeSourceVersion(
      req.params.projectId,
      req.params.sourceVersionId,
    );
    if (html == null) return res.status(404).json({ error: "原型源码版本不存在" });
    const restored = saveDocumentContent(
      req.params.projectId,
      "prototype",
      html,
      req.user!.id,
      { allowPrototypeRollback: true },
    );
    addActivity(
      req.params.projectId,
      req.user!.id,
      "恢复原型源码",
      req.params.sourceVersionId,
    );
    res.json({ ok: true, document: restored });
  },
);

versionsRouter.get(
  "/:versionId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const row = getDb()
      .prepare(
        `SELECT id, label, note, created_at as createdAt, snapshot_json as snapshotJson
         FROM versions WHERE id = ? AND project_id = ?`,
      )
      .get(req.params.versionId, req.params.projectId) as
      | { id: string; label: string; note: string; createdAt: string; snapshotJson: string }
      | undefined;
    if (!row) return res.status(404).json({ error: "版本不存在" });

    const snapshot = JSON.parse(row.snapshotJson) as DocSnapshot;
    const olderRows = getDb()
      .prepare(
        `SELECT id, label, created_at as createdAt, snapshot_json as snapshotJson
         FROM versions
         WHERE project_id = ? AND created_at < ?
         ORDER BY created_at DESC
         LIMIT 30`,
      )
      .all(req.params.projectId, row.createdAt) as Array<{
      id: string;
      label: string;
      createdAt: string;
      snapshotJson: string;
    }>;

    let previous: {
      id: string;
      label: string;
      createdAt: string;
      snapshot: DocSnapshot;
    } | null = null;

    // 跳过「仅原型变更、PRD 相同」的中间快照，否则历史 PRD 对比会看不到标红
    for (const older of olderRows) {
      const olderSnap = JSON.parse(older.snapshotJson) as DocSnapshot;
      if (olderSnap.prd !== snapshot.prd) {
        previous = {
          id: older.id,
          label: older.label,
          createdAt: older.createdAt,
          snapshot: olderSnap,
        };
        break;
      }
    }

    res.json({
      version: {
        id: row.id,
        label: row.label,
        note: row.note,
        createdAt: row.createdAt,
        snapshot,
        previous,
      },
    });
  },
);

versionsRouter.post(
  "/:versionId/restore",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const row = getDb()
      .prepare(`SELECT label, snapshot_json FROM versions WHERE id = ? AND project_id = ?`)
      .get(req.params.versionId, req.params.projectId) as
      | { label: string; snapshot_json: string }
      | undefined;
    if (!row) return res.status(404).json({ error: "版本不存在" });

    const snapshot = JSON.parse(row.snapshot_json) as DocSnapshot;
    for (const type of ["requirements", "prd", "prototype"] as const) {
      const content =
        type === "requirements"
          ? (snapshot.requirements ?? "")
          : type === "prd"
            ? snapshot.prd
            : snapshot.prototype;
      saveDocumentContent(req.params.projectId, type, content ?? "", req.user!.id, {
        autoVersion: false,
        allowPrototypeRollback: true,
      });
    }
    createVersion(
      req.params.projectId,
      req.user!.id,
      `回滚后 · ${row.label}`,
      `从版本「${row.label}」恢复`,
      { logActivity: false },
    );
    addActivity(req.params.projectId, req.user!.id, "回滚版本", row.label);

    const documents = getDb()
      .prepare(
        `SELECT type, content, revision, updated_at as updatedAt FROM documents WHERE project_id = ?`,
      )
      .all(req.params.projectId);
    res.json({ ok: true, documents });
  },
);
