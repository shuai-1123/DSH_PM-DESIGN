import {FREE_REQUIREMENTS_GENERATION_ID,FREE_REQUIREMENTS_GENERATION_NAME,FREE_REQUIREMENTS_GENERATION_PROMPT} from '../../shared/requirementsFreeGeneration.js';
import {FREE_PRD_GENERATION_ID,FREE_PRD_GENERATION_NAME,FREE_PRD_GENERATION_PROMPT} from '../../shared/prdFreeGeneration.js';
import {FREE_PROTOTYPE_DESIGN_ID,FREE_PROTOTYPE_DESIGN_NAME,FREE_PROTOTYPE_DESIGN_PROMPT} from '../../shared/prototypeFreeDesign.js';
import {listNativeSkills,isNativeSkillId,readNativeSkill} from './nativeSkills.js';
import {nativeSkillUsesForUser,assertNativeSkillUse} from './nativeSkillUses.js';
import {prototypeSkillContent} from './prototypePromptPolicy.js';
import {DATA_ANALYSIS_SKILL} from './xiaopData.js';
import {getDb,nowIso} from './db.js';
import {nanoid} from 'nanoid';
import {loadSkill} from './skills.js';
import {type SkillTemplateRow,listSkillTemplates,getSkillTemplate} from './skillTemplates.js';
import {type StyleTemplateRow,listStyleTemplates,getStyleTemplate} from './styleTemplates.js';
import {PROTOTYPE_STYLES} from '../../web/src/prototypeStyles.js';
export const MODE_KINDS={analysis:'requirements',prototype:'prototype',document:'prd',review:'prd_review'} as const;
export type XiaopMode=keyof typeof MODE_KINDS;
function table(){getDb().exec('CREATE TABLE IF NOT EXISTS xiaop_skills(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,kind TEXT NOT NULL,name TEXT NOT NULL,content TEXT NOT NULL,created_at TEXT NOT NULL)');}
export function modeOptions(userId:string,cloudStyles?:StyleTemplateRow[],cloudSkills?:SkillTemplateRow[]){
 table();
 const personal=getDb().prepare('SELECT id,kind,name FROM xiaop_skills WHERE user_id=? ORDER BY created_at DESC').all(userId) as {id:string;kind:string;name:string}[];
 const skills=Object.entries(MODE_KINDS).flatMap(([mode,kind])=>{const templates=(cloudSkills?cloudSkills.filter(s=>s.kind===kind):listSkillTemplates(undefined,userId,kind)).filter(t=>!t.isBuiltin);const own=(cloudSkills?[]:personal).filter(t=>t.kind===kind);return [...templates.map(t=>({id:'template:'+t.id,mode,kind,name:t.name,builtin:false})),...own.map(t=>({...t,id:'personal:'+t.id,mode,builtin:false})),...(!templates.length&&!own.length?[{id:'system',mode,kind,name:'系统内置 Skill',builtin:true}]:[])];});
 const uses=nativeSkillUsesForUser(userId);
 for(const native of listNativeSkills())for(const [mode,kind] of Object.entries(MODE_KINDS)){if(uses.get(native.id)?.some(use=>use===kind))skills.push({id:native.id,mode,kind,name:native.name,builtin:false,source:native.source} as typeof skills[number]);}
 skills.push({id:FREE_REQUIREMENTS_GENERATION_ID,mode:'analysis',kind:'requirements',name:FREE_REQUIREMENTS_GENERATION_NAME,builtin:true});
 skills.push({id:FREE_PRD_GENERATION_ID,mode:'document',kind:'prd',name:FREE_PRD_GENERATION_NAME,builtin:true});
 skills.push({id:FREE_PROTOTYPE_DESIGN_ID,mode:'prototype',kind:'prototype',name:FREE_PROTOTYPE_DESIGN_NAME,builtin:true});
 const styles=[...PROTOTYPE_STYLES.map(s=>({id:s.id,name:s.name,platform:s.tokens.base?.platform||'web',builtin:true})),...(cloudStyles??listStyleTemplates(userId)).map(s=>({id:'user:'+s.id,name:s.name,platform:s.tokens.base?.platform||'web',builtin:false}))];
 skills.push({id:'system',mode:'data',kind:'data_analysis',name:'PM Design 数据分析',builtin:true});
 skills.push({id:'system',mode:'news',kind:'news',name:'文章新闻简报',builtin:true});
 return {skills,styles};
}
export function createModeSkill(userId:string,mode:unknown,name:unknown,content:unknown){
 const kind=MODE_KINDS[mode as XiaopMode];
 if(!kind||kind==='prototype'||typeof name!=='string'||!name.trim()||name.length>100||typeof content!=='string'||!content.trim()||content.length>50000)throw new Error('请填写有效的模式、Skill 名称和规则（最多 50000 字）');
 table();const id=nanoid();getDb().prepare('INSERT INTO xiaop_skills VALUES(?,?,?,?,?,?)').run(id,userId,kind,name.trim(),content.trim(),nowIso());
 return {id:'personal:'+id,name:name.trim(),mode,kind,builtin:false};
}
export function resolveMode(userId:string,selection:any,cloudStyles?:StyleTemplateRow[],cloudSkills?:SkillTemplateRow[]){
 if(!selection||selection.mode==='chat')return null;
 if(selection.mode==='data'){if(selection.skillId&&selection.skillId!=='system')throw new Error('数据分析 Skill 无效');return {kind:'data_analysis' as const,content:DATA_ANALYSIS_SKILL};}
 const kind=MODE_KINDS[selection.mode as XiaopMode];if(!kind)throw new Error('请选择有效模式');if(selection.skillId==='auto'&&kind==='prototype')return {kind,content:FREE_PROTOTYPE_DESIGN_PROMPT};
 if(selection.skillId===FREE_REQUIREMENTS_GENERATION_ID){if(kind!=='requirements')throw new Error('需求分析自由生成仅适用于需求分析');return {kind,content:FREE_REQUIREMENTS_GENERATION_PROMPT};}
 if(selection.skillId===FREE_PRD_GENERATION_ID){if(kind!=='prd')throw new Error('自由生成 PRD 仅适用于 PRD');return {kind,content:FREE_PRD_GENERATION_PROMPT};}
 if(selection.skillId===FREE_PROTOTYPE_DESIGN_ID){if(kind!=='prototype')throw new Error('自由设计仅适用于原型');return {kind,content:FREE_PROTOTYPE_DESIGN_PROMPT};}
 const cloudDefault=cloudSkills?.find(t=>t.kind===kind&&t.isDefault===1)||cloudSkills?.find(t=>t.kind===kind);
 if(cloudSkills&&!cloudDefault&&!isNativeSkillId(String(selection.skillId||'')))throw new Error('团队 Skill 缺失，请更新团队部署包');
 const available=modeOptions(userId,cloudStyles,cloudSkills).skills.filter(s=>s.mode===selection.mode);
 let content=cloudDefault?.content||listSkillTemplates(undefined,userId,kind).find(t=>t.isDefault)?.content||loadSkill(kind);let id=String(selection.skillId||'system');if(id==='auto')id='system';
 if(id==='system'&&selection.skillId!=='auto'&&!selection.styleId){if(available.length>1)throw new Error('当前有多个 Skill，请选择本次生成使用的 Skill');if(available.length===1)id=available[0].id;}
 if(id!=='system'){
  if(isNativeSkillId(id)){assertNativeSkillUse(userId,id,kind);content=readNativeSkill(id).content;}
  else if(id.startsWith('template:')){const row=cloudSkills?cloudSkills.find(t=>t.id===id.slice(9)):getSkillTemplate(undefined,id.slice(9),userId);if(!row||row.kind!==kind)throw new Error('Skill 不存在或与模式不匹配');content=row.content;}
  else if(id.startsWith('personal:')){if(cloudSkills)throw new Error('团队版不能使用个人 Skill');table();const row=getDb().prepare('SELECT content FROM xiaop_skills WHERE id=? AND user_id=? AND kind=?').get(id.slice(9),userId,kind) as {content:string}|undefined;if(!row)throw new Error('Skill 不存在或与模式不匹配');content=row.content;}
  else throw new Error('Skill 无效');
 }
 if(kind==='prototype')content=prototypeSkillContent(content);
 let style='';
 if(kind==='prototype'&&selection.styleId){
  const styleId=String(selection.styleId||'');
  const chosen=styleId.startsWith('user:')?(cloudStyles?cloudStyles.find(s=>s.id===styleId.slice(5)):getStyleTemplate(userId,styleId.slice(5))):PROTOTYPE_STYLES.find(s=>s.id===styleId);
  if(!chosen)throw new Error('请先选择原型样式');
  style='\n【本次选择的样式规则】\n'+chosen.prompt+'\n【样式规则结束】只继承视觉与组件规则，示例菜单、字段、业务名称不是需求，不得据此增加业务范围。';
 }
 return {kind,content:content+style};
}
