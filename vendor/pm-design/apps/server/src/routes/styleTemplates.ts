import {STYLE_MAPPING_VERSION,STYLE_MODULES} from '../../../shared/styleModules.js';
import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  createStyleTemplate,
  deleteStyleTemplate,
  getStyleTemplate,
  listStyleTemplates,
  updateStyleTemplate,
} from "../styleTemplates.js";
import { STYLE_SECTIONS, styleComponent } from "../styleTokenSchema.js";
import { analyzeStyleScreenshot, validateStyleScreenshot } from "../styleAnalysis.js";

import { StylePreviewJobs } from "../stylePreviewJobs.js";
import { generateStylePreview } from "../stylePreview.js";

export const styleTemplatesRouter = Router();
styleTemplatesRouter.use(authMiddleware);

const analyzingUsers = new Set<string>();
styleTemplatesRouter.post("/analyze", async (req, res) => {
  const userId = req.user!.id;
  try { if(req.body?.component!=='auto')styleComponent(req.body?.component); validateStyleScreenshot(req.body?.imageDataUrl, req.body?.platform); }
  catch (err) { return res.status(400).json({ error: err instanceof Error ? err.message : "截图无效" }); }
  if (analyzingUsers.has(userId)) return res.status(429).json({ error: "已有截图正在解析，请稍后再试" });
  analyzingUsers.add(userId);
  const controller = new AbortController();
  const abort = () => { if (!res.writableEnded) controller.abort(); };
  res.on("close", abort);
  try {
    const analysis = await analyzeStyleScreenshot(req.body.imageDataUrl, req.body.platform, controller.signal, req.body.component, typeof req.body.agent==='string'?req.body.agent:undefined);
    if (!controller.signal.aborted) res.json({ analysis });
  } catch (err) {
    if (!controller.signal.aborted) res.status(502).json({ error: err instanceof Error ? err.message : "截图解析失败，请重试" });
  } finally {
    res.off("close", abort);
    analyzingUsers.delete(userId);
  }
});

const previewJobs = new StylePreviewJobs();
styleTemplatesRouter.post("/preview", async (req, res) => {
  try { styleComponent(req.body?.component); }
  catch { return res.status(400).json({error:"请选择有效组件"}); }
  const userId=req.user!.id;
  if(req.body?.replaceExisting === true) previewJobs.cancel(userId);
  if(previewJobs.has(userId)) return res.status(429).json({error:"上一次预览任务仍在运行，可结束旧任务后重试。"});
  const controller=new AbortController();
  const abort=()=>{if(!res.writableEnded) controller.abort();};
  res.on("close",abort);
  try {
    const preview=await previewJobs.run(userId,signal=>generateStylePreview(req.body || {},signal),controller.signal);
    if(!controller.signal.aborted) res.json(preview);
  } catch(err) {
    if(!controller.signal.aborted) res.status(502).json({error:err instanceof Error?err.message:"生成预览失败，请重试"});
  } finally {res.off("close",abort);}
});

/** 字段枚举：前端表单可直接用 */
styleTemplatesRouter.get("/schema", (_req, res) => {
  res.json({ sections: STYLE_SECTIONS, mappingVersion:STYLE_MAPPING_VERSION, modules:STYLE_MODULES });
});

styleTemplatesRouter.get("/", (req, res) => {
  const templates = listStyleTemplates(req.user!.id);
  res.json({ templates });
});

styleTemplatesRouter.get("/:templateId", (req, res) => {
  const template = getStyleTemplate(req.user!.id, req.params.templateId);
  if (!template) return res.status(404).json({ error: "样式模版不存在" });
  res.json({ template });
});

styleTemplatesRouter.post("/", (req, res) => {
  try {
    const template = createStyleTemplate(req.user!.id, {
      name: String(req.body?.name || ""),
      summary: req.body?.summary != null ? String(req.body.summary) : "",
      suitedFor: req.body?.suitedFor != null ? String(req.body.suitedFor) : "",
      tokens: req.body?.tokens,
      extraCode: req.body?.extraCode != null ? String(req.body.extraCode) : "",
    });
    res.status(201).json({ template });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "创建失败",
    });
  }
});

styleTemplatesRouter.put("/:templateId", (req, res) => {
  try {
    const template = updateStyleTemplate(
      req.user!.id,
      req.params.templateId,
      {
        name: req.body?.name != null ? String(req.body.name) : undefined,
        summary:
          req.body?.summary != null ? String(req.body.summary) : undefined,
        suitedFor:
          req.body?.suitedFor != null ? String(req.body.suitedFor) : undefined,
        tokens: req.body?.tokens,
        extraCode:
          req.body?.extraCode != null ? String(req.body.extraCode) : undefined,
      },
    );
    res.json({ template });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "更新失败";
    const status = msg.includes("不存在") ? 404 : 400;
    res.status(status).json({ error: msg });
  }
});

styleTemplatesRouter.delete("/:templateId", (req, res) => {
  const ok = deleteStyleTemplate(req.user!.id, req.params.templateId);
  if (!ok) return res.status(404).json({ error: "样式模版不存在" });
  res.json({ ok: true });
});
