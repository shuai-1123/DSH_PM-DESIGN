import {AGENT_GENERATION_TIMEOUT_MS} from '../generationTimeout.js';
import {requireSkillEditor} from '../skillPermissions.js';
import {latestOfficialSkill,markOfficialSkill,rollbackOfficialSkill} from '../officialSkillUpdates.js';
import {getDb} from '../db.js';
import {readWorkflowSkillImport} from "../workflowSkillImport.js";
import express, { Router } from "express";
import { authMiddleware } from "../auth.js";
import { backupDatabase } from "../dbBackup.js";
import {
  createSkillTemplate,
  deleteSkillTemplate,
  getSkillTemplate,
  listSkillTemplates,
  updateSkillTemplate,
  type SkillTemplateKind,
} from "../skillTemplates.js";
import { getSystemSkillContract } from "../systemSkillContracts.js";
import { runGeneration } from "../agents/runner.js";
import { loadAgentSettings, type AgentId } from "../agents/settings.js";
import { composePrompt, type SkillKind } from "../skills.js";
import {
  createExternalSkill,
  deleteExternalSkill,
  getExternalSkill,
  importExternalSkillFromGithub,
  importExternalSkillFromZip,
  listExternalSkills,
  updateExternalSkill,
} from "../externalSkills.js";

/** 账号级 Skill（无需先有项目） */
export const accountSkillTemplatesRouter = Router();
accountSkillTemplatesRouter.use(authMiddleware);
accountSkillTemplatesRouter.get('/official',(req,res)=>{try{res.set('Cache-Control','no-store');res.json({skill:latestOfficialSkill(String(req.query.kind||''))});}catch{res.status(400).json({error:'Skill 类型无效'});}});
accountSkillTemplatesRouter.post('/official/:kind/copy',requireSkillEditor,(req,res)=>{try{const seed=latestOfficialSkill(req.params.kind);if(req.body?.version!==seed.version)return void res.status(409).json({error:'官方 Skill 已更新，请重新打开对比'});const template=getDb().transaction(()=>{const t=createSkillTemplate(undefined,req.user!.id,{kind:seed.kind as SkillTemplateKind,name:seed.name+'（官方新版）',description:'由用户另存的官方版本',content:seed.content,packageFiles:seed.packageFiles});markOfficialSkill(getDb(),t.id,'official');return getSkillTemplate(undefined,t.id,req.user!.id);})();backupDatabase('official-skill-copy');res.status(201).json({template});}catch(e){res.status(400).json({error:e instanceof Error?e.message:'另存失败'});}});
accountSkillTemplatesRouter.post('/:templateId/official-rollback',requireSkillEditor,(req,res)=>{try{const t=getSkillTemplate(undefined,req.params.templateId,req.user!.id);if(!t)return void res.status(404).json({error:'Skill 不存在'});getDb().transaction(()=>{const row=getDb().prepare('SELECT * FROM skill_templates WHERE id=?').get(t.id) as any;rollbackOfficialSkill(getDb(),row,String(req.body?.digest||''));})();backupDatabase('official-skill-rollback');res.json({template:getSkillTemplate(undefined,t.id,req.user!.id)});}catch(e){res.status((e as any)?.status||400).json({error:e instanceof Error?e.message:'恢复失败'});}});
// Generation needs only the selected default ID, never the Skill source.
accountSkillTemplatesRouter.get("/selection", (req, res) => {
  const kind = String(req.query.kind || "") as SkillTemplateKind;
  if (!["requirements", "prd", "prototype", "prd_review"].includes(kind)) {
    return res.status(400).json({ error: "kind 无效" });
  }
  const templates = listSkillTemplates(undefined, req.user!.id, kind);
  const selected = templates.find(t => t.isDefault === 1) || templates[0];
  res.set("Cache-Control", "no-store");
  res.json({ templateId: selected?.id || "" });
});
accountSkillTemplatesRouter.get("/options", (req, res) => {
  const kind = String(req.query.kind || "") as SkillTemplateKind;
  if (!["requirements", "prd", "prototype", "prd_review"].includes(kind)) return res.status(400).json({ error: "kind 无效" });
  const templates = listSkillTemplates(undefined, req.user!.id, kind);
  res.set("Cache-Control", "no-store");
  res.json({ templates: templates.map(({id,name,description,isDefault,isBuiltin})=>({id,name,description,isDefault,isBuiltin})) });
});
// Read-only execution source for authenticated generators; writes remain admin-only.
accountSkillTemplatesRouter.get('/execution',(req,res)=>{
 const kind=String(req.query.kind||'') as SkillTemplateKind,id=String(req.query.templateId||'');
 if(!['requirements','prd','prototype','prd_review'].includes(kind)||!id)return void res.status(400).json({error:'缺少有效 kind 或 templateId'});
 const template=getSkillTemplate(undefined,id,req.user!.id);
 if(!template||template.kind!==kind)return void res.status(404).json({error:'所选 Skill 不存在或用途不匹配，请重新选择'});
 res.set('Cache-Control','no-store');res.json({skill:{id:template.id,name:template.name,kind,content:template.content,packageFiles:template.packageFiles},systemContract:getSystemSkillContract(kind)});
});
const requireSkillTestEditor:typeof requireSkillEditor=(req,res,next)=>{if(req.cloudDataBase){next();return;}return requireSkillEditor(req,res,next);};
accountSkillTemplatesRouter.get("/system-rules", requireSkillTestEditor, (_req, res) => {
  res.json({ rules: (["requirements","prd","prototype","prd_review"] as const).map(kind=>({kind,content:getSystemSkillContract(kind)})) });
});

/**
 * 使用尚未保存的 Skill 草稿跑一次真实生成。该接口只返回流式结果，绝不写入
 * documents / snapshots，方便管理员先验证输出再决定是否保存 Skill。
 */
accountSkillTemplatesRouter.post("/test", requireSkillTestEditor, async (req, res) => {
  const kind = String(req.body?.kind || "") as SkillKind;
  const skillContent = String(req.body?.skillContent || "").trim();
  const input = String(req.body?.input || "").trim();
  const agent = String(
    req.body?.agent || loadAgentSettings().defaultAgent || "demo",
  ) as AgentId;
  const model = String(req.body?.model || "").trim();
  if (!["requirements", "prd", "prototype", "prd_review"].includes(kind)) {
    return res.status(400).json({ error: "kind 无效" });
  }
  if (!skillContent) return res.status(400).json({ error: "Skill 内容不能为空" });
  if (!input) return res.status(400).json({ error: "请填写测试输入" });
  if (!["hermes", "deepseek", "kimi", "glm", "qwen", "codex", "cursor", "harness", "codebuddy", "openclaw", "demo"].includes(agent)) {
    return res.status(400).json({ error: "不支持的 Agent" });
  }

  const related: { requirements?: string; prd?: string } = {};
  let brief = input;
  if (kind === "prd") {
    related.requirements = input;
    brief = "请根据测试需求生成 PRD";
  } else if (kind === "prototype") {
    related.prd = input;
    brief = "请根据测试 PRD 生成交互原型";
  } else if (kind === "prd_review") {
    related.prd = input;
    brief = "请评审这份测试 PRD";
  }
  const { full } = composePrompt(
    kind,
    brief,
    undefined,
    undefined,
    skillContent,
    related,
    req.user!.id,
  );

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  const send = (payload: unknown) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };
  try {
    for await (const event of runGeneration({
      agent,
      model: model || undefined,
      kind,
      prompt: full,
      brief,
      related,
      timeoutMs: AGENT_GENERATION_TIMEOUT_MS,
    })) {
      send(event);
    }
  } catch (err) {
    send({ type: "error", message: err instanceof Error ? err.message : "Skill 测试失败" });
  } finally {
    if (!res.writableEnded) res.end();
  }
});

accountSkillTemplatesRouter.get("/external", (req, res) => {
  res.json({ skills: listExternalSkills(req.user!.id) });
});
accountSkillTemplatesRouter.get("/external/:skillId", (req, res) => {
  const skill = getExternalSkill(req.user!.id, req.params.skillId);
  if (!skill) return res.status(404).json({ error: "外部 Skill 不存在" });
  res.json({ skill });
});
accountSkillTemplatesRouter.post("/external", requireSkillEditor, (req, res) => {
  try {
    const skill = createExternalSkill(req.user!.id, {
      name: String(req.body?.name || ""),
      description: String(req.body?.description || ""),
      entryContent: String(req.body?.entryContent || ""),
      packageFiles:req.body?.packageFiles,
    });
    backupDatabase("external-skill-create");
    res.status(201).json({ skill });
  } catch (err) { res.status(400).json({ error: err instanceof Error ? err.message : "新增失败" }); }
});
accountSkillTemplatesRouter.post("/external/import", requireSkillEditor, async (req, res) => {
  try {
    const skill = await importExternalSkillFromGithub(req.user!.id, String(req.body?.repository || ""));
    backupDatabase("external-skill-import");
    res.status(201).json({ skill });
  } catch (err) { res.status(400).json({ error: err instanceof Error ? err.message : "导入失败" }); }
});
accountSkillTemplatesRouter.post("/external/import-zip", requireSkillEditor, express.raw({type:"application/zip",limit:"12mb"}), async (req, res) => {
  try {
    const fileName=decodeURIComponent(String(req.header("x-skill-file-name")||"skill.zip"));
    const skill=await importExternalSkillFromZip(req.user!.id,Buffer.isBuffer(req.body)?req.body:Buffer.alloc(0),fileName);
    backupDatabase("external-skill-import-zip");
    res.status(201).json({skill});
  } catch(err) { res.status(400).json({error:err instanceof Error?err.message:"压缩包导入失败"}); }
});
accountSkillTemplatesRouter.put("/external/:skillId", requireSkillEditor, (req, res) => {
  try {
    const skill = updateExternalSkill(req.user!.id, req.params.skillId, {
      name: req.body?.name != null ? String(req.body.name) : undefined,
      description: req.body?.description != null ? String(req.body.description) : undefined,
      packageFiles:req.body?.packageFiles,
      entryContent: req.body?.entryContent != null ? String(req.body.entryContent) : undefined,
    });
    backupDatabase("external-skill-update");
    res.json({ skill });
  } catch (err) { res.status(400).json({ error: err instanceof Error ? err.message : "更新失败" }); }
});
accountSkillTemplatesRouter.delete("/external/:skillId", requireSkillEditor, (req, res) => {
  try { deleteExternalSkill(req.user!.id, req.params.skillId); backupDatabase("external-skill-delete"); res.json({ ok: true }); }
  catch (err) { res.status(400).json({ error: err instanceof Error ? err.message : "删除失败" }); }
});

// 已登录成员可查看团队的四类 Skill；只有管理员可以执行下方写操作。
accountSkillTemplatesRouter.get("/", (req, res) => {
  const kind = req.query.kind
    ? (String(req.query.kind) as SkillTemplateKind)
    : undefined;
  if (kind && kind !== "requirements" && kind !== "prd" && kind !== "prototype" && kind !== "prd_review") {
    return res.status(400).json({ error: "kind 无效" });
  }
  const templates = listSkillTemplates(undefined, req.user!.id, kind);
  res.json({ templates });
});

// 显式导入创建同类型的可选 Skill，不覆盖现有或默认 Skill。
accountSkillTemplatesRouter.post("/import", requireSkillEditor, async (req,res)=>{
 try {const input=await readWorkflowSkillImport(req.body?.kind,req.body||{});const template=createSkillTemplate(undefined,req.user!.id,input);backupDatabase("workflow-skill-import");res.status(201).json({template});}
 catch(err){res.status(400).json({error:err instanceof Error?err.message:"导入失败"});}
});
accountSkillTemplatesRouter.post("/import-zip", requireSkillEditor, express.raw({type:"application/zip",limit:"12mb"}), async(req,res)=>{
 try{const input=await readWorkflowSkillImport(req.query.kind,{fileName:decodeURIComponent(String(req.header("x-skill-file-name")||"skill.zip"))},Buffer.isBuffer(req.body)?req.body:Buffer.alloc(0));const template=createSkillTemplate(undefined,req.user!.id,input);backupDatabase("workflow-skill-import");res.status(201).json({template});}
 catch(err){res.status(400).json({error:err instanceof Error?err.message:"导入失败"});}
});

accountSkillTemplatesRouter.get("/:templateId", (req, res) => {
  const template = getSkillTemplate(
    undefined,
    req.params.templateId,
    req.user!.id,
  );
  if (!template) return res.status(404).json({ error: "模版不存在" });
  res.json({ template });
});

accountSkillTemplatesRouter.post("/", requireSkillEditor, (req, res) => {
  void req;
  res.status(403).json({ error: "四类系统 Skill 不允许新增，请在外部扩展 Skill 中新增或导入" });
});

accountSkillTemplatesRouter.put("/:templateId", requireSkillEditor, (req, res) => {
  try {
    const template = updateSkillTemplate(
      undefined,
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
    backupDatabase("skill-update");
    res.json({ template });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "更新失败",
    });
  }
});

accountSkillTemplatesRouter.post("/:templateId/duplicate", requireSkillEditor, (req, res) => {
  void req;
  res.status(403).json({ error: "四类系统 Skill 不允许复制新增" });
});

accountSkillTemplatesRouter.delete("/:templateId", requireSkillEditor, (req, res) => {
  try {
    deleteSkillTemplate(
      undefined,
      req.params.templateId,
      req.user!.id,
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "删除失败",
    });
  }
});
