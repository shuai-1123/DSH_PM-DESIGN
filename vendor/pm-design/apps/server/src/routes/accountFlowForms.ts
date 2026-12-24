import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  createUserFlowForm,
  deleteUserFlowForm,
  listFlowNodes,
  listUserFlowForms,
  updateUserFlowForm,
} from "../userFlowForms.js";
import type { FormQuestion } from "../workflow/formTypes.js";

/** 账号级流程表单（无需先有项目） */
export const accountFlowFormsRouter = Router();
accountFlowFormsRouter.use(authMiddleware);

accountFlowFormsRouter.get("/nodes", (_req, res) => {
  res.json({ nodes: listFlowNodes() });
});

accountFlowFormsRouter.get("/forms", (req, res) => {
  res.json({ forms: listUserFlowForms(req.user!.id) });
});

accountFlowFormsRouter.post("/forms", (req, res) => {
  try {
    const form = createUserFlowForm(req.user!.id, {
      title: String(req.body?.title || "").trim(),
      description: String(req.body?.description || "").trim(),
      attachNodeId: String(req.body?.attachNodeId || ""),
      position: String(req.body?.position || "before") as "before" | "after",
      enabled: req.body?.enabled !== false,
      sortOrder: Number(req.body?.sortOrder ?? 0),
      questions: (req.body?.questions || []) as FormQuestion[],
    });
    res.status(201).json({ form });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "创建失败",
    });
  }
});

accountFlowFormsRouter.put("/forms/:formId", (req, res) => {
  try {
    const form = updateUserFlowForm(req.user!.id, req.params.formId, {
      title: req.body?.title != null ? String(req.body.title) : undefined,
      description:
        req.body?.description != null
          ? String(req.body.description)
          : undefined,
      attachNodeId:
        req.body?.attachNodeId != null
          ? String(req.body.attachNodeId)
          : undefined,
      position:
        req.body?.position != null
          ? (String(req.body.position) as "before" | "after")
          : undefined,
      enabled: req.body?.enabled != null ? Boolean(req.body.enabled) : undefined,
      sortOrder:
        req.body?.sortOrder != null ? Number(req.body.sortOrder) : undefined,
      questions: req.body?.questions as FormQuestion[] | undefined,
    });
    res.json({ form });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "更新失败",
    });
  }
});

accountFlowFormsRouter.delete("/forms/:formId", (req, res) => {
  try {
    deleteUserFlowForm(req.user!.id, req.params.formId);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "删除失败",
    });
  }
});
