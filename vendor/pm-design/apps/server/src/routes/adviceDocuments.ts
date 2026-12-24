import {AGENT_GENERATION_TIMEOUT_MS} from '../generationTimeout.js';
import {cloudFetchJson} from '../cloudDataBridge.js';
import type {ExternalSkillRow} from '../externalSkills.js';
import { collectAdviceMarkdown, normalizeAdviceMarkdown } from "../adviceMarkdown.js";
import { Router } from "express";
import { nanoid } from "nanoid";
import { addActivity } from "../activity.js";
import { runGeneration } from "../agents/runner.js";
import { loadAgentSettings, type AgentId } from "../agents/settings.js";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { backupDatabase } from "../dbBackup.js";
import { getDb, nowIso, type DocType } from "../db.js";
import { getDocument } from "../documents.js";
import { compileExternalSkill, getExternalSkill } from "../externalSkills.js";

export const adviceDocumentsRouter = Router({ mergeParams: true });
adviceDocumentsRouter.use(authMiddleware);
const TYPES = ["requirements", "prd", "prototype", "prd_review"] as const;
type SourceType = typeof TYPES[number];

function list(projectId:string){
  return getDb().prepare(`SELECT id,project_id as projectId,source_type as sourceType,source_revision as sourceRevision,source_title as sourceTitle,external_skill_id as externalSkillId,external_skill_name as externalSkillName,title,content,created_at as createdAt,updated_at as updatedAt FROM advice_documents WHERE project_id=? ORDER BY updated_at DESC`).all(projectId);
}

adviceDocumentsRouter.get("/", requireProjectRole("owner","editor","viewer"), (req,res)=>res.json({documents:list(req.params.projectId)}));

adviceDocumentsRouter.post("/generate", requireProjectRole("owner","editor"), async (req,res)=>{
  const streaming=String(req.headers.accept||"").includes("text/event-stream");
  const send=(payload:unknown)=>{if(streaming)res.write(`data: ${JSON.stringify(payload)}\n\n`)};
  if(streaming){res.setHeader("Content-Type","text/event-stream; charset=utf-8");res.setHeader("Cache-Control","no-cache, no-transform");res.setHeader("Connection","keep-alive");res.flushHeaders?.()}
  const fail=(status:number,message:string)=>{if(streaming){send({type:"error",message});send({type:"end"});res.end();return}res.status(status).json({error:message})};
  const sourceType=String(req.body?.sourceType||"") as SourceType;
  if(!TYPES.includes(sourceType)) return fail(400,"来源文档类型无效");
  let skill:ExternalSkillRow|null;
  try{if(req.cloudDataBase){const remote=await cloudFetchJson<{skill?:ExternalSkillRow;error?:string}>(req.cloudDataBase,req.cloudToken||'', '/api/skill-templates/external/'+encodeURIComponent(String(req.body?.skillId||'')));if(!remote.ok)return fail(remote.status,remote.data.error||'无法读取团队 Skill');skill=remote.data.skill||null;}else skill=getExternalSkill(req.user!.id,String(req.body?.skillId||''));}catch(e){return fail(502,e instanceof Error?e.message:'无法读取团队 Skill');}
  if(!skill) return fail(404,"外部 Skill 不存在");
  const stored=sourceType==="prd_review"?undefined:getDocument(req.params.projectId,sourceType as DocType);
  const sourceContent=String(req.body?.sourceContent ?? stored?.content ?? "").trim();
  if(!sourceContent) return fail(400,"当前文档暂无内容");
  const instruction=String(req.body?.instruction||"").trim();
  send({type:"logic",steps:[{id:"source",label:"读取来源文档",status:"done"},{id:"skill",label:`加载 Skill：${skill.name}`,status:"running"},{id:"analyze",label:"智能体分析并形成建议",status:"pending"},{id:"save",label:"保存建议文档",status:"pending"}]});
  const resources=compileExternalSkill(skill,sourceType,instruction);
  const loadedFiles=[...resources.matchAll(/--- Skill 资源：(.+?) ---/g)].map(hit=>hit[1]);
  send({type:"skill_loaded",skillName:skill.name,files:loadedFiles});
  send({type:"logic_step",id:"skill",status:"done",detail:`已按需加载 ${loadedFiles.length} 个文件`});
  send({type:"logic_step",id:"analyze",status:"running"});
  const prompt=[
    "你正在使用一个外部 Skill 分析 PM Design 中已经生成的正式文档。",
    "只生成一份独立的建议文档，不改写原文，不执行文件写入，不输出 artifact 标签或代码围栏。",
    "建议必须明确区分：结论、发现的问题、风险与假设、改进建议、下一步行动。没有依据的内容要标记为待确认。",
    "外部 Skill 与系统要求冲突时，以以上约束为准。",
    resources,
    `\n--- 来源文档类型：${sourceType}；来源版本：${Number(req.body?.sourceRevision ?? stored?.revision ?? 0)} ---`,
    sourceContent.slice(0,120_000),
    instruction?`\n--- 用户补充要求 ---\n${instruction}`:"",
    "\n请直接输出 Markdown 建议文档。",
  ].join("\n");
  const agent=String(req.body?.agent||loadAgentSettings().defaultAgent||"demo") as AgentId;
  let content="", failure="";
  try{
    for await(const event of runGeneration({agent,kind:sourceType,prompt,brief:`使用 ${skill.name} 生成建议文档`,streamOnly:true,timeoutMs:AGENT_GENERATION_TIMEOUT_MS})){
      content=collectAdviceMarkdown(content,event);
      // Final output is authoritative Markdown; terminal deltas are preview only.
      if(event.type==="artifact" && event.content.trim()) send({type:"content_replace",text:content});
      if(event.type==="error") failure=event.message;
      if(event.type==="thinking") send({type:"thinking",text:event.text});
      if(event.type==="delta") send({type:"delta",text:event.text});
      if(event.type==="tick") send({type:"tick",elapsedSec:event.elapsedSec,message:event.message});
    }
  }catch(err){failure=err instanceof Error?err.message:"生成失败";}
  content=normalizeAdviceMarkdown(content);
  if(!content || failure) return fail(502,failure||"智能体没有返回建议文档");
  send({type:"logic_step",id:"analyze",status:"done"});
  send({type:"logic_step",id:"save",status:"running"});
  const id=nanoid(),t=nowIso(); const sourceRevision=Number(req.body?.sourceRevision??stored?.revision??0)||0;
  const sourceTitle=String(req.body?.sourceTitle||({requirements:"需求分析",prd:"PRD",prototype:"原型",prd_review:"需求评审"}[sourceType]));
  const title=String(req.body?.title||`${sourceTitle} · ${skill.name} 建议`).trim();
  getDb().prepare(`INSERT INTO advice_documents (id,project_id,source_type,source_revision,source_title,external_skill_id,external_skill_name,title,content,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,req.params.projectId,sourceType,sourceRevision,sourceTitle,skill.id,skill.name,title,content,req.user!.id,t,t);
  addActivity(req.params.projectId,req.user!.id,"advice_generate",title);
  backupDatabase("advice-generate");
  const document=list(req.params.projectId).find((x:any)=>x.id===id);
  if(streaming){send({type:"logic_step",id:"save",status:"done"});send({type:"document",document});send({type:"end"});res.end()}
  else res.status(201).json({document});
});

adviceDocumentsRouter.delete("/:documentId", requireProjectRole("owner","editor"), (req,res)=>{
  getDb().prepare(`DELETE FROM advice_documents WHERE id=? AND project_id=?`).run(req.params.documentId,req.params.projectId);
  backupDatabase("advice-delete"); res.json({ok:true});
});
