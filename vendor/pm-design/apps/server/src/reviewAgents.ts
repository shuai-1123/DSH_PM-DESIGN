import {reviewToolProtocol} from '../../shared/reviewTools.js';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {REVIEW_ROLES,REVIEW_CRITERIA,REVIEW_COMMON_RULES,type ReviewRole} from '../../shared/reviewSpace.js';
export function reviewAgent(id:unknown){
  const role=REVIEW_ROLES.find(item=>item.id===id);
  if(!role)throw new Error('未知的评审子Agent');
  const skillRoot=process.env.PM_REVIEW_SKILLS_DIR||process.env.PM_DESIGN_SKILLS_DIR||(process.env.PM_DESIGN_ROOT?path.join(process.env.PM_DESIGN_ROOT,'skills'):fileURLToPath(new URL('../../../skills/',import.meta.url)));
  const skillPath=path.join(skillRoot,role.skill,'SKILL.md');
  if(process.env.PM_REVIEW_SKILLS_DIR&&!fs.existsSync(skillPath))throw new Error('评审子Agent技能尚未安装');
  const skill=fs.existsSync(skillPath)?fs.readFileSync(skillPath,'utf8'):'';
  return {...role,parent:'xiaop',version:3,system:`${REVIEW_COMMON_RULES}\n你本次的角色是${role.name}。专责：${role.focus}\n本角色检查清单：${JSON.stringify(REVIEW_CRITERIA[role.id])}。首轮评审逐项输出checks，id必须对应清单，每项写通过/有缺口/待确认/不适用及具体依据；只有单份材料时，不能检查的维度写待确认或不适用，不编造事实。聊天室追问只需输出本次涉及的检查项。${skill?`\n本角色已安装的评审技能：\n${skill}`:''}`};
}
export function reviewAgentCatalog(){return REVIEW_ROLES.map(({id})=>{const {system,...agent}=reviewAgent(id);return agent;});}
/** Server-owned role and skill are prepended at the cloud boundary. */
export function reviewAgentHistory(id:ReviewRole,messages:unknown[],toolMode=false){return [{role:'system',content:reviewAgent(id).system+(toolMode?'\n'+reviewToolProtocol(id):'')},...messages];}
