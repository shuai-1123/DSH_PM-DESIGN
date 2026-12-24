import {requireSkillEditor} from '../skillPermissions.js';
import { Router } from "express";
import {
  authMiddleware,
  requireProjectRole,
} from "../auth.js";
import { addActivity } from "../activity.js";
import {
  createSkillTemplate,
  deleteSkillTemplate,
  duplicateSkillTemplate,
  getSkillTemplate,
  listSkillTemplates,
  updateSkillTemplate,
  type SkillTemplateKind,
} from "../skillTemplates.js";
import { backupDatabase } from "../dbBackup.js";

export const skillTemplatesRouter = Router({ mergeParams: true });
skillTemplatesRouter.use(authMiddleware, requireSkillEditor);

skillTemplatesRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const kind = req.query.kind
      ? (String(req.query.kind) as SkillTemplateKind)
      : undefined;
    if (kind && kind !== "requirements" && kind !== "prd" && kind !== "prototype" && kind !== "prd_review") {
      return res.status(400).json({ error: "kind 无效" });
    }
    const templates = listSkillTemplates(
      req.params.projectId,
      req.user!.id,
      kind,
    );
    res.json({ templates });
  },
);

skillTemplatesRouter.get(
  "/:templateId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const template = getSkillTemplate(
      req.params.projectId,
      req.params.templateId,
      req.user!.id,
    );
    if (!template) return res.status(404).json({ error: "模版不存在" });
    res.json({ template });
  },
);

skillTemplatesRouter.post(
  "/",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const kind = String(req.body?.kind || "") as SkillTemplateKind;
    const name = String(req.body?.name || "").trim();
    const content = String(req.body?.content || "");
    if (kind !== "requirements" && kind !== "prd" && kind !== "prototype" && kind !== "prd_review") {
      return res.status(400).json({ error: "kind 无效" });
    }
    if (!name) return res.status(400).json({ error: "请填写模版名称" });
    if (!content.trim()) return res.status(400).json({ error: "模版内容不能为空" });
    const template = createSkillTemplate(req.params.projectId, req.user!.id, {
      kind,
      name,
      description: String(req.body?.description || ""),
      content,
      packageFiles:req.body?.packageFiles,
      setDefault: Boolean(req.body?.setDefault),
    });
    addActivity(req.params.projectId, req.user!.id, "新建 Skill 模版", name);
    backupDatabase("skill-create");
    res.status(201).json({ template });
  },
);

skillTemplatesRouter.put(
  "/:templateId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const template = updateSkillTemplate(
        req.params.projectId,
        req.params.templateId,
        req.user!.id,
        {
          name: req.body?.name != null ? String(req.body.name) : undefined,
          description:
            req.body?.description != null
              ? String(req.body.description)
              : undefined,
          content:
            req.body?.content != null ? String(req.body.content) : undefined,
          packageFiles:req.body?.packageFiles,
        kind:
            req.body?.kind != null
              ? (String(req.body.kind) as SkillTemplateKind)
              : undefined,
          setDefault:
            req.body?.setDefault != null
              ? Boolean(req.body.setDefault)
              : undefined,
        },
      );
      addActivity(
        req.params.projectId,
        req.user!.id,
        "更新 Skill 模版",
        template.name,
      );
      backupDatabase("skill-update");
      res.json({ template });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "更新失败",
      });
    }
  },
);

skillTemplatesRouter.post(
  "/:templateId/duplicate",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      duplicateSkillTemplate(
        req.params.projectId,
        req.user!.id,
        req.params.templateId,
        req.body?.name ? String(req.body.name) : undefined,
      );
      addActivity(
        req.params.projectId,
        req.user!.id,
        "复制 Skill 模版",
        String(req.body?.name || req.params.templateId),
      );
      res.status(201).json({ ok: true });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "复制失败",
      });
    }
  },
);

skillTemplatesRouter.delete(
  "/:templateId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      const template = getSkillTemplate(
        req.params.projectId,
        req.params.templateId,
        req.user!.id,
      );
      deleteSkillTemplate(
        req.params.projectId,
        req.params.templateId,
        req.user!.id,
      );
      addActivity(
        req.params.projectId,
        req.user!.id,
        "删除 Skill 模版",
        template?.name || req.params.templateId,
      );
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "删除失败",
      });
    }
  },
);
