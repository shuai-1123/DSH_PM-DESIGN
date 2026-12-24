import {compileSkillPackage,validateSkillPackageFiles,type SkillPackageFiles} from '../../shared/skillPackageFiles.js';
import { readSkillFromGithub, readSkillFromZip } from "./skillPackage.js";

export const WORKFLOW_SKILL_KINDS = ["requirements", "prd", "prototype", "prd_review"] as const;
export function workflowSkillKind(value: unknown) {
 if (!WORKFLOW_SKILL_KINDS.includes(value as any)) throw new Error("请选择有效的 Skill 类型");
 return value as typeof WORKFLOW_SKILL_KINDS[number];
}
/** 将包内文本资源连同路径保存在可编辑 Skill 正文中；不会执行导入的代码。 */
export function workflowSkillTemplate(kind: unknown, skill: {name:string;description?:string;entryContent:string;files?:Record<string,string>;packageFiles?:SkillPackageFiles}) {
 const selectedKind=workflowSkillKind(kind);
 if(!skill.entryContent.trim()) throw new Error("SKILL.md 内容不能为空");
 const packageFiles=validateSkillPackageFiles(skill.packageFiles||Object.fromEntries(Object.entries({...skill.files,'SKILL.md':skill.entryContent}).map(([path,content])=>[path,{encoding:'utf8',content}])));
 const content=compileSkillPackage(packageFiles);
 return {kind:selectedKind,name:skill.name.slice(0,200),description:(skill.description||'').slice(0,20000),content,setDefault:false,packageFiles};
}
export async function readWorkflowSkillImport(kind: unknown, input: {repository?:unknown;content?:unknown;fileName?:unknown;packageFiles?:unknown}, archive?:Buffer) {
 workflowSkillKind(kind);
 if(archive) return workflowSkillTemplate(kind,await readSkillFromZip(archive,String(input.fileName||"skill.zip")));
 if(input.packageFiles!==undefined){
  const packageFiles=validateSkillPackageFiles(input.packageFiles),entry=packageFiles['SKILL.md'].content;
  const name=entry.match(/^#\s+(.+)$/m)?.[1]?.trim()||String(input.fileName||'导入的 Skill').replace(/\.md$/i,'');
  return workflowSkillTemplate(kind,{name,entryContent:entry,packageFiles});
 }
 if(typeof input.repository==="string"&&input.repository.trim())return workflowSkillTemplate(kind,await readSkillFromGithub(input.repository));
 if(typeof input.content!=="string"||!input.content.trim())throw new Error("请选择 SKILL.md 文件或填写 GitHub 仓库");
 const entry=input.content.replace(/^\uFEFF/,"");
 const name=entry.match(/^---[\s\S]*?\nname:\s*["']?([^\n"']+)/m)?.[1]?.trim()||String(input.fileName||"导入的 Skill").replace(/\.md$/i,"");
 const description=entry.match(/^---[\s\S]*?\ndescription:\s*["']?([^\n"']+)/m)?.[1]?.trim()||"";
 return workflowSkillTemplate(kind,{name,description,entryContent:entry});
}
