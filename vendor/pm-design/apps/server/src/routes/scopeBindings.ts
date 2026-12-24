import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { getDb, nowIso } from "../db.js";
import { getCloudBridge } from "../cloudDataBridge.js";
import { writeProjectDocumentMirror } from "../documents.js";
import {
  canonicalizeNavOrder,
  normalizeBindings,
  parseBindingsJson,
  serializeBindingsJson,
  type ScopeBinding,
} from "../scopeBindings.js";

export const scopeBindingsRouter = Router({ mergeParams: true });
scopeBindingsRouter.use(authMiddleware);

function readDoc(projectId: string): {
  revision: number;
  bindings: ScopeBinding[];
  navOrder: string[];
  updatedAt: string;
} {
  const row = getDb()
    .prepare(
      `SELECT bindings_json as bindingsJson, revision, updated_at as updatedAt
       FROM scope_bindings WHERE project_id = ?`,
    )
    .get(projectId) as
    | { bindingsJson: string; revision: number; updatedAt: string }
    | undefined;

  if (!row) {
    return { revision: 0, bindings: [], navOrder: [], updatedAt: "" };
  }
  const parsed = parseBindingsJson(row.bindingsJson || "[]");
  return {
    revision: row.revision,
    bindings: parsed.bindings,
    navOrder: parsed.navOrder,
    updatedAt: row.updatedAt,
  };
}

scopeBindingsRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const doc = readDoc(req.params.projectId);
    res.json({
      revision: doc.revision,
      bindings: doc.bindings,
      navOrder: doc.navOrder,
      updatedAt: doc.updatedAt || null,
    });
  },
);

scopeBindingsRouter.put(
  "/",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const projectId = req.params.projectId;
    const expectedRevision = Number(req.body?.revision);
    const bindings = normalizeBindings(req.body?.bindings);
    const navOrder = canonicalizeNavOrder(bindings, req.body?.navOrder);
    const now = nowIso();
    const current = readDoc(projectId);
    // Background metadata hydration must never race the atomic canvas commit.
    if(req.body?.automatic===true&&getDb().prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND agent='canvas' AND status IN ('running','queued') LIMIT 1").get(projectId))return res.status(409).json({error:'页面生成中，自动目录补齐将在保存后执行',generationInProgress:true,...current});


    if (
      Number.isFinite(expectedRevision) &&
      current.revision > 0 &&
      expectedRevision !== current.revision
    ) {
      return res.status(409).json({
        error: "绑定已被他人更新，请刷新后重试",
        revision: current.revision,
        bindings: current.bindings,
        navOrder: current.navOrder,
      });
    }

    // 自动回填只能补充/更新当前范围，不能把完整目录误缩成单条。
    // 曾有旧页面拿到被截断的单屏原型后，将 8 条绑定静默覆盖成 1 条。
    if (current.bindings.length >= 3 && bindings.length <= 1) {
      return res.status(400).json({
        error:
          "已阻止异常清空影响范围目录，请逐项删除或刷新页面后重试。现有绑定未被修改。",
        revision: current.revision,
        bindings: current.bindings,
        navOrder: current.navOrder,
      });
    }

    const nextRevision = current.revision + 1;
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
        serializeBindingsJson(bindings, navOrder),
        nextRevision,
        now,
      );

    res.json({
      revision: nextRevision,
      bindings,
      navOrder,
      updatedAt: now,
    });
  },
);

/**
 * 原子保存影响范围顺序：绑定、需求清单和 PRD 使用同一组版本校验，
 * 任一文档被其他标签页更新时整次回滚，避免只落了 navOrder 而 PRD 没变。
 */
scopeBindingsRouter.put(
  "/reorder",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const projectId = req.params.projectId;
    if (getCloudBridge()) {
      return res.status(409).json({
        error: "当前数据源正在云端同步，请刷新后再调整影响范围顺序",
      });
    }

    const db = getDb();
    const currentBinding = readDoc(projectId);
    const expectedBindingRevision = Number(req.body?.bindingsRevision);
    if (
      Number.isFinite(expectedBindingRevision) &&
      currentBinding.revision !== expectedBindingRevision
    ) {
      return res.status(409).json({
        error: "影响范围已被其他页面更新，请刷新后重试",
        revision: currentBinding.revision,
        bindings: currentBinding.bindings,
        navOrder: currentBinding.navOrder,
      });
    }

    const readDocumentRow = (type: "requirements" | "prd") =>
      db
        .prepare(
          `SELECT content, revision FROM documents WHERE project_id = ? AND type = ?`,
        )
        .get(projectId, type) as
        | { content: string; revision: number }
        | undefined;
    const currentRequirements = readDocumentRow("requirements");
    const currentPrd = readDocumentRow("prd");
    if (!currentRequirements || !currentPrd) {
      return res.status(404).json({ error: "项目文档不存在" });
    }

    const expectedRequirementsRevision = Number(
      req.body?.requirementsRevision,
    );
    const expectedPrdRevision = Number(req.body?.prdRevision);
    if (
      Number.isFinite(expectedRequirementsRevision) &&
      currentRequirements.revision !== expectedRequirementsRevision
    ) {
      return res.status(409).json({
        error: "需求清单已被其他页面更新，请刷新后重试",
        document: {
          type: "requirements",
          content: currentRequirements.content,
          revision: currentRequirements.revision,
        },
      });
    }
    if (
      Number.isFinite(expectedPrdRevision) &&
      currentPrd.revision !== expectedPrdRevision
    ) {
      return res.status(409).json({
        error: "PRD 已被其他页面更新，请刷新后重试",
        document: {
          type: "prd",
          content: currentPrd.content,
          revision: currentPrd.revision,
        },
      });
    }

    const bindings = normalizeBindings(req.body?.bindings);
    if (currentBinding.bindings.length >= 3 && bindings.length <= 1) {
      return res.status(400).json({
        error:
          "已阻止异常清空影响范围目录，请逐项删除或刷新页面后重试。现有绑定未被修改。",
      });
    }
    const navOrder = canonicalizeNavOrder(bindings, req.body?.navOrder);
    const requirementsContent = String(
      req.body?.requirementsContent ?? currentRequirements.content,
    );
    const prdContent = String(req.body?.prdContent ?? currentPrd.content);
    const now = nowIso();
    const nextBindingRevision = currentBinding.revision + 1;
    const requirementsChanged =
      requirementsContent !== currentRequirements.content;
    const prdChanged = prdContent !== currentPrd.content;
    const nextRequirementsRevision = currentRequirements.revision +
      (requirementsChanged ? 1 : 0);
    const nextPrdRevision = currentPrd.revision + (prdChanged ? 1 : 0);

    try {
      db.transaction(() => {
        if (requirementsChanged) {
          const updated = db
            .prepare(
              `UPDATE documents
               SET content = ?, updated_by = ?, updated_at = ?, revision = ?
               WHERE project_id = ? AND type = 'requirements' AND revision = ?`,
            )
            .run(
              requirementsContent,
              req.user!.id,
              now,
              nextRequirementsRevision,
              projectId,
              currentRequirements.revision,
            );
          if (updated.changes !== 1) throw new Error("需求清单版本已变化");
        }
        if (prdChanged) {
          const updated = db
            .prepare(
              `UPDATE documents
               SET content = ?, updated_by = ?, updated_at = ?, revision = ?
               WHERE project_id = ? AND type = 'prd' AND revision = ?`,
            )
            .run(
              prdContent,
              req.user!.id,
              now,
              nextPrdRevision,
              projectId,
              currentPrd.revision,
            );
          if (updated.changes !== 1) throw new Error("PRD 版本已变化");
        }
        db.prepare(
          `INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(project_id) DO UPDATE SET
             bindings_json = excluded.bindings_json,
             revision = excluded.revision,
             updated_at = excluded.updated_at`,
        ).run(
          projectId,
          serializeBindingsJson(bindings, navOrder),
          nextBindingRevision,
          now,
        );
        db.prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`).run(
          now,
          projectId,
        );
      })();

      if (requirementsChanged) {
        writeProjectDocumentMirror(projectId, "requirements", requirementsContent);
      }
      if (prdChanged) {
        writeProjectDocumentMirror(projectId, "prd", prdContent);
      }
      res.json({
        revision: nextBindingRevision,
        bindings,
        navOrder: canonicalizeNavOrder(bindings, navOrder),
        updatedAt: now,
        documents: {
          requirements: {
            content: requirementsContent,
            revision: nextRequirementsRevision,
          },
          prd: { content: prdContent, revision: nextPrdRevision },
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "保存失败";
      res.status(409).json({ error: message });
    }
  },
);
