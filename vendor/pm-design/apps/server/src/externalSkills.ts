import {validateSkillPackageFiles,instructionSkillFiles,storedSkillPackage,type SkillPackageFiles} from '../../shared/skillPackageFiles.js';
import crypto from "node:crypto";
import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";
import { getActiveTeamId } from "./teams.js";
import {readSkillFromGithub,readSkillFromZip} from "./skillPackage.js";

export type ExternalSkillFileMap = Record<string, string>;
export type ExternalSkillRow = {
  id: string; name: string; description: string; sourceType: string;
  sourceUrl: string; sourceRef: string; entryFile: string; entryContent: string;
  packageFiles?:SkillPackageFiles;files: ExternalSkillFileMap; contentHash: string; createdAt: string; updatedAt: string;
};

function hashFiles(files: Record<string,unknown>) {
  return crypto.createHash("sha256").update(JSON.stringify(Object.entries(files).sort())).digest("hex");
}
function mapRow(row: Record<string, unknown>): ExternalSkillRow {
  let files: ExternalSkillFileMap = {};
  try { files = JSON.parse(String(row.files_json || "{}")); } catch { files = {}; }
  return { id:String(row.id), name:String(row.name), description:String(row.description||""), sourceType:String(row.source_type||"manual"), sourceUrl:String(row.source_url||""), sourceRef:String(row.source_ref||""), entryFile:String(row.entry_file||"SKILL.md"), entryContent:String(row.entry_content||""), files, packageFiles:storedSkillPackage(row.package_files_json,String(row.entry_content||""))||validateSkillPackageFiles(Object.fromEntries(Object.entries({...files,'SKILL.md':String(row.entry_content||'')}).map(([p,content])=>[p,{encoding:'utf8',content}]))), contentHash:String(row.content_hash||""), createdAt:String(row.created_at), updatedAt:String(row.updated_at) };
}
export function listExternalSkills(userId: string) {
  const teamId = getActiveTeamId(userId);
  return (getDb().prepare(`SELECT * FROM external_skills WHERE team_id = ? ORDER BY updated_at DESC`).all(teamId) as Record<string,unknown>[]).map(mapRow);
}
export function getExternalSkill(userId: string, id: string) {
  const row = getDb().prepare(`SELECT * FROM external_skills WHERE id = ? AND team_id = ?`).get(id,getActiveTeamId(userId)) as Record<string,unknown>|undefined;
  return row ? mapRow(row) : null;
}
export function createExternalSkill(userId:string,input:{name:string;description?:string;entryContent:string;files?:ExternalSkillFileMap;packageFiles?:SkillPackageFiles;sourceType?:string;sourceUrl?:string;sourceRef?:string}) {
  const name=input.name.trim(), entry=input.entryContent.trim();
  if(!name || !entry) throw new Error("请填写 Skill 名称和 SKILL.md 内容");
  const packageFiles=validateSkillPackageFiles(input.packageFiles||Object.fromEntries(Object.entries({...input.files,'SKILL.md':entry}).map(([p,content])=>[p,{encoding:'utf8',content}])));
  const files=instructionSkillFiles(packageFiles);const actualEntry=packageFiles['SKILL.md'].content; const id=nanoid(), t=nowIso();
  getDb().prepare(`INSERT INTO external_skills (id,team_id,name,description,source_type,source_url,source_ref,entry_file,entry_content,files_json,content_hash,created_by,created_at,updated_at,package_files_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,getActiveTeamId(userId),name,String(input.description||"").trim(),input.sourceType||"manual",input.sourceUrl||"",input.sourceRef||"","SKILL.md",actualEntry,JSON.stringify(files),hashFiles(packageFiles),userId,t,t,JSON.stringify(packageFiles));
  return getExternalSkill(userId,id)!;
}
export function updateExternalSkill(userId:string,id:string,input:{name?:string;description?:string;entryContent?:string;packageFiles?:SkillPackageFiles}) {
  const old=getExternalSkill(userId,id); if(!old) throw new Error("外部 Skill 不存在");
  const entry=input.entryContent?.trim() ?? old.entryContent; if(!entry) throw new Error("SKILL.md 不能为空");
  const packageFiles=validateSkillPackageFiles(input.packageFiles||{...old.packageFiles,'SKILL.md':{encoding:'utf8',content:entry}});const files=instructionSkillFiles(packageFiles);
  getDb().prepare(`UPDATE external_skills SET name=?,description=?,entry_content=?,files_json=?,package_files_json=?,content_hash=?,source_type='manual',updated_at=? WHERE id=? AND team_id=?`).run(input.name?.trim()||old.name,input.description?.trim()??old.description,packageFiles['SKILL.md'].content,JSON.stringify(files),JSON.stringify(packageFiles),hashFiles(packageFiles),nowIso(),id,getActiveTeamId(userId));
  return getExternalSkill(userId,id)!;
}
export function deleteExternalSkill(userId:string,id:string){
  const used=getDb().prepare(`SELECT 1 FROM advice_documents WHERE external_skill_id=? LIMIT 1`).get(id);
  if(used) throw new Error("该 Skill 已生成建议文档，暂不能删除");
  getDb().prepare(`DELETE FROM external_skills WHERE id=? AND team_id=?`).run(id,getActiveTeamId(userId));
}

export async function importExternalSkillFromGithub(userId:string,input:string){return createExternalSkill(userId,await readSkillFromGithub(input));}
export async function importExternalSkillFromZip(userId:string,archive:Buffer,fileName="skill.zip"){return createExternalSkill(userId,await readSkillFromZip(archive,fileName));}

/** 只组装与当前建议任务相关的资源，避免把整个 Skill 包塞入上下文。 */
export function compileExternalSkill(skill:ExternalSkillRow, sourceType:string, instruction=""){
  const wanted=new Set<string>([skill.entryFile]); const all=Object.keys(skill.files);
  const text=`${sourceType} ${instruction}`.toLowerCase();
  const add=(needle:string)=>all.filter(p=>p.toLowerCase().includes(needle)).forEach(p=>wanted.add(p));
  add("output-template"); add("review-loop");
  if(/需求|prd|prototype|原型|review|评审|工程|接口|系统/.test(text)) add("engineering");
  if(/adr/.test(text)) { add("adr-docs"); add("adr-template"); }
  if(/context|上下文/.test(text)) { add("context-docs"); add("context-template"); }
  const parts=[...wanted].filter(p=>skill.files[p]).map(p=>`\n--- Skill 资源：${p} ---\n${skill.files[p]}`);
  return parts.join("\n").slice(0,48_000);
}
