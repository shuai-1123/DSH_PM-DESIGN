import {createReviewProgressWriter} from './reviewLiveProgress.js';
import type {ReviewToolEvidence} from '../../shared/reviewTools.js';
import {randomUUID} from 'node:crypto';
import {getDb,nowIso} from './db.js';
import {getPrdReview,savePrdReview} from './prdReviews.js';
import {REVIEW_ROLES,REVIEW_CRITERIA,type ReviewCheck,type ReviewRole,type ReviewSpace,type ReviewMaterials,type ReviewResult,type ReviewIssue,type ReviewChatMessage} from '../../shared/reviewSpace.js';

export class ReviewSpaceError extends Error{constructor(message:string,public status=400){super(message);}}
const active=new Set<string>();
const activeChat=new Set<string>();
function table(){getDb().exec(`CREATE TABLE IF NOT EXISTS review_spaces (id TEXT PRIMARY KEY,project_id TEXT NOT NULL,state TEXT NOT NULL,created_at TEXT NOT NULL); CREATE INDEX IF NOT EXISTS review_spaces_project ON review_spaces(project_id,created_at)`);}
function persist(space:ReviewSpace){space.updatedAt=nowIso();getDb().prepare('UPDATE review_spaces SET state=? WHERE id=? AND project_id=?').run(JSON.stringify(space),space.id,space.projectId);return space;}
export function getReviewSpace(projectId:string,id:string){
 table();const row=getDb().prepare('SELECT state FROM review_spaces WHERE id=? AND project_id=?').get(id,projectId) as {state:string}|undefined;
 if(!row)throw new ReviewSpaceError('评审空间不存在',404);
 const space=JSON.parse(row.state) as ReviewSpace;
 if(space.status==='running'&&!active.has(space.id)){space.status='failed';space.error='评审服务曾中断，已保留前序结果，请继续评审。';persist(space);}
 if(space.chatBusy&&!activeChat.has(space.id)){space.chatBusy=false;space.chatRole=undefined;space.chatError='讨论回复曾中断，请重试该条消息。';for(const message of space.chat||[])if(message.state==='answering'){message.state='failed';message.error=space.chatError;}persist(space);}
 return space;
}
export function currentReviewSpace(projectId:string){
 table();const row=getDb().prepare("SELECT id FROM review_spaces WHERE project_id=? AND json_extract(state,'$.status') NOT IN ('completed','superseded') ORDER BY created_at DESC LIMIT 1").get(projectId) as {id:string}|undefined;
 return row?getReviewSpace(projectId,row.id):null;
}
export function createReviewSpace(projectId:string,userId:string,materials:ReviewMaterials){
 table();return getDb().transaction(()=>{
 const existing=currentReviewSpace(projectId);if(existing)return existing;
 for(const key of ['prd','prototype'] as const){const item=materials?.[key];if(!item||typeof item.content!=='string'||item.content.length>10*1024*1024||!Number.isInteger(item.revision)||item.revision<0)throw new ReviewSpaceError('无效的评审材料或版本');}
 if(!materials.prd.content.trim()&&!materials.prototype.content.trim())throw new ReviewSpaceError('请先准备原型或PRD');
 if(materials.requirements!==undefined&&(typeof materials.requirements!=='string'||materials.requirements.length>300_000))throw new ReviewSpaceError('需求说明过长');
 // Keep the exact snapshot. Only embedded binary assets are excluded from model input.
 reviewMaterialsText(materials);
 const timestamp=nowIso();const space:ReviewSpace={id:randomUUID(),projectId,createdBy:userId,createdAt:timestamp,updatedAt:timestamp,status:'ready',materials,results:[],progress:'材料已就绪',error:''};
 getDb().prepare('INSERT INTO review_spaces(id,project_id,state,created_at) VALUES(?,?,?,?)').run(space.id,projectId,JSON.stringify(space),timestamp);
 return space;
 })();
}
export function restartReviewSpace(projectId:string,id:string,userId:string,materials:ReviewMaterials){
 return getDb().transaction(()=>{
  const previous=getReviewSpace(projectId,id),current=currentReviewSpace(projectId);
  if(previous.status==='superseded'||current&&current.id!==id)throw new ReviewSpaceError('本轮已有更新的评审，请返回当前评审',409);
  if(active.has(id)||activeChat.has(id)||previous.status==='running'||previous.chatBusy)throw new ReviewSpaceError('请等待本轮评审或回复结束后再重新评审',409);
  if(previous.report&&previous.status!=='completed')throw new ReviewSpaceError('请先确认本轮回填结果，再重新评审',409);
  if(previous.status!=='completed'){previous.status='superseded';persist(previous);}
  const next=createReviewSpace(projectId,userId,materials);next.previousSpaceId=previous.id;persist(next);
  previous.supersededBy=next.id;persist(previous);return next;
 })();
}
export function reviewMaterialsText(materials:ReviewMaterials){
 const prototype=materials.prototype.content.replace(/data:(?:image|font|application|audio|video)\/[^\s"'<>)]*/gi,'[内嵌二进制资源已省略，未检查该资源的视觉内容]');
 const text=JSON.stringify({...materials,prototype:{...materials.prototype,content:prototype}});
 return text;
}
function requiredText(value:unknown,key:string,max=4000){if(typeof value!=='string'||!value.trim()||value.length>max)throw new Error(`评审结果缺少有效的${key}`);return value.trim();}
function textList(value:unknown,key:string){if(!Array.isArray(value)||value.length>40)throw new Error(`评审结果的${key}格式无效`);return value.map(item=>requiredText(item,key));}
export class ReviewResultFormatError extends Error{}
export function parseReviewResult(raw:string,role:ReviewRole,previous:ReviewResult[]):ReviewResult{
 try{return parseReviewResultValue(raw,role,previous);}catch(error){throw new ReviewResultFormatError(error instanceof SyntaxError?'评审结果不是完整JSON':error instanceof Error?error.message:'评审结果格式无效');}
}
function parseReviewResultValue(raw:string,role:ReviewRole,previous:ReviewResult[]):ReviewResult{
 const text=raw.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'');
 const value=JSON.parse(text);
 if(!value||!['通过','有条件通过','不通过'].includes(value.verdict)||!Array.isArray(value.issues)||value.issues.length>40)throw new Error('评审结果格式无效，请重试当前总监');
 const previousIds=new Set(previous.flatMap(result=>result.issues.map(issue=>issue.id)));
 const issues:ReviewIssue[]=value.issues.map((item:any,index:number)=>{
  if(!item||!['阻塞项','重要问题','优化建议'].includes(item.severity)||!['prd','prototype','both'].includes(item.source))throw new Error('评审问题的级别或来源无效');
  const reference=typeof item.relatedIssueId==='string'?item.relatedIssueId.trim():'';
  const relatedIssueId=previousIds.has(reference)?reference:undefined;
  return {id:`${role}-${index+1}`,role,title:requiredText(item.title,'问题标题',300),severity:item.severity,source:item.source,location:requiredText(item.location,'位置',500),evidence:requiredText(item.evidence,'证据'),impact:requiredText(item.impact,'影响'),suggestion:requiredText(item.suggestion,'建议'),...(relatedIssueId?{relatedIssueId}:{}),status:'待处理',note:''};
 });
 const questions=textList(value.questions,'待确认事项');
 let checks:ReviewCheck[]|undefined;
 if(value.checks!==undefined){
  const criteria=REVIEW_CRITERIA[role];
  const byId=new Map<string,ReviewCheck>();
  if(!Array.isArray(value.checks)||value.checks.length>40)throw new Error('逐项评审结论格式无效');
  const statusAliases:Record<string,ReviewCheck['status']>={'通过':'通过','已通过':'通过','有缺口':'有缺口','不通过':'有缺口','未通过':'有缺口','待确认':'待确认','需确认':'待确认','待核实':'待确认','不适用':'不适用'};
  for(const item of value.checks){
   const rawId=typeof item?.id==='string'?item.id.trim():'';
   const id=rawId.toLowerCase().replace(/_/g,'-');
   const title=typeof item?.title==='string'?item.title.trim():'';
   const criterion=criteria.find(entry=>entry.id===id)||criteria.find(entry=>entry.title===rawId||entry.title===title);
   const statusText=typeof item?.status==='string'?item.status.trim():'';
   const status=Object.hasOwn(statusAliases,statusText)?statusAliases[statusText]:undefined;
   if(!criterion)throw new Error('逐项评审结论包含未知检查项，请使用本角色清单中的id');
   if(!status)throw new Error('逐项评审结论包含无效状态，只能使用通过、有缺口、待确认、不适用');
   const detail=requiredText(item.detail,'逐项评审依据',3000),existing=byId.get(criterion.id);
   if(existing){
    if(existing.status!==status)throw new Error('同一检查项存在相互冲突的状态，请依据事实统一判断，不得机械取较严重状态');
    if(existing.detail!==detail)existing.detail=requiredText(`${existing.detail}\n${detail}`,'逐项评审依据',3000);
   }else byId.set(criterion.id,{id:criterion.id,title:criterion.title,status,detail});
  }
  const parsedChecks=criteria.flatMap(criterion=>{const check=byId.get(criterion.id);return check?[check]:[];});
  checks=parsedChecks;
 }

 const hasBlocker=issues.some(issue=>issue.severity==='阻塞项');
 const hasRequiredGap=issues.some(issue=>issue.severity==='重要问题')||checks?.some(check=>check.status==='有缺口'||check.status==='待确认');
 if(value.verdict==='不通过'&&!hasBlocker)throw new Error('总体判为不通过但没有有证据的阻塞项，请统一总体结论与问题级别');
 if(checks?.length&&!hasBlocker&&!hasRequiredGap){
  if(questions.length)throw new Error('检查项全部通过但另有未归类待确认问题，请将必要待确认归入相关检查项，优化建议不能冒充必要缺口');
  if(value.verdict==='有条件通过')throw new Error('检查项全部通过且无重要问题，不应仅因优化建议判有条件通过，请依据事实统一结论');
 }
 const verdict=value.verdict==='不通过'||issues.some(issue=>issue.severity==='阻塞项')?'不通过':issues.some(issue=>issue.severity==='重要问题')||questions.length||checks?.some(check=>check.status==='有缺口'||check.status==='待确认')||value.verdict!=='通过'?'有条件通过':'通过';
 return {...(checks?{checks}:{}),createdAt:nowIso(),role,verdict,summary:requiredText(value.summary,'结论'),coverage:requiredText(value.coverage,'检查范围'),issues,questions,scenarios:textList(value.scenarios,'测试场景')};
}
export type ReviewExecution=string|{content:string;toolEvidence:ReviewToolEvidence[]};
function parseReviewExecution(raw:ReviewExecution,role:ReviewRole,previous:ReviewResult[]){const result=parseReviewResult(typeof raw==='string'?raw:raw.content,role,previous);if(typeof raw!=='string')result.toolEvidence=raw.toolEvidence;return result;}
export type ReviewExecutor=(role:ReviewRole,space:ReviewSpace,onProgress:(text:string)=>void)=>Promise<ReviewExecution>;
export async function runReviewSpace(projectId:string,id:string,execute:ReviewExecutor){
 const space=getReviewSpace(projectId,id);
 if(space.status==='superseded')throw new ReviewSpaceError('本轮为历史记录，请返回当前评审',409);
 if(active.has(id)||space.status==='running')throw new ReviewSpaceError('本轮正在评审，请等待',409);
 if(space.status==='completed'||space.status==='reviewed')return space;
 active.add(id);space.status='running';space.error='';persist(space);
 try{
  for(const role of REVIEW_ROLES.slice(space.results.length)){
   space.chat=getReviewSpace(projectId,id).chat;space.currentRole=role.id;space.progressStartedAt=nowIso();space.progress=`${role.name}正在分析`;persist(space);
   const writer=createReviewProgressWriter(text=>{const fresh=getReviewSpace(projectId,id);fresh.progress=text;persist(fresh);});
   let raw:ReviewExecution;
   try{raw=await execute(role.id,space,text=>writer.update(text));}finally{writer.close();}
   const result=parseReviewExecution(raw,role.id,space.results);
   // Merge user notes written while the current model was running.
   const latest=getReviewSpace(projectId,id);space.results=latest.results;space.chat=latest.chat;space.results.push(result);persist(space);
  }
  space.status='reviewed';space.currentRole=undefined;space.progress='三位总监已完成，请确认并完成评审';persist(space);
 }catch(error){const latest=getReviewSpace(projectId,id);space.results=latest.results;space.chat=latest.chat;space.status='failed';space.error=error instanceof Error?error.message:'评审失败，请重试';space.progress='评审已暂停';persist(space);}
 finally{active.delete(id);}
 return space;
}
export function addReviewChatMessage(projectId:string,id:string,content:unknown,targetRole:unknown='all'){
 return getDb().transaction(()=>{
  const space=getReviewSpace(projectId,id);
  if(space.status==='completed'||space.status==='superseded')throw new ReviewSpaceError('本轮已归档，请发起新一轮评审',409);
  if(space.report)throw new ReviewSpaceError('本轮已开始回填，请先重试完成评审以确认保存结果',409);
  if(typeof content!=='string'||!content.trim()||content.length>6000)throw new ReviewSpaceError('请输入6000字以内的补充或问题');
  if(targetRole!=='all'&&!REVIEW_ROLES.some(role=>role.id===targetRole))throw new ReviewSpaceError('请选择有效的讨论对象');
  if((space.chat||[]).length>=80)throw new ReviewSpaceError('本轮讨论已达到上限，请完成后发起新一轮评审');
  const message:ReviewChatMessage={id:randomUUID(),author:'user',content:content.trim(),createdAt:nowIso(),targetRole:targetRole as ReviewChatMessage['targetRole'],state:'queued'};
  space.chat=[...(space.chat||[]),message];space.report=undefined;space.completedAt=undefined;return persist(space);
 })();
}
export function retryReviewChatMessage(projectId:string,id:string,messageId:string){
 const space=getReviewSpace(projectId,id);
 if(space.status==='completed'||space.status==='superseded')throw new ReviewSpaceError('本轮已归档',409);
 if(space.report)throw new ReviewSpaceError('本轮已开始回填，请先确认保存结果',409);
 const message=space.chat?.find(item=>item.id===messageId&&item.author==='user');
 if(!message||message.state!=='failed')throw new ReviewSpaceError('这条消息无需重试',409);
 message.state='queued';message.error=undefined;space.chatError='';return persist(space);
}
export type ReviewChatExecutor=(role:ReviewRole,space:ReviewSpace,message:ReviewChatMessage,onProgress:(text:string)=>void)=>Promise<ReviewExecution>;
export async function runReviewChatQueue(projectId:string,id:string,execute:ReviewChatExecutor){
 let space=getReviewSpace(projectId,id);
 if(activeChat.has(id)||space.status!=='reviewed')return space;
 activeChat.add(id);
 try{
  while(true){
   space=getReviewSpace(projectId,id);
   const message=space.chat?.find(item=>item.author==='user'&&item.state==='queued');
   if(!message)break;
   message.state='answering';space.chatBusy=true;space.chatError='';persist(space);
   const roles=message.targetRole==='all'?REVIEW_ROLES:REVIEW_ROLES.filter(role=>role.id===message.targetRole);
   try{
    for(const role of roles){
     space=getReviewSpace(projectId,id);
     if(space.chat?.some(reply=>reply.replyTo===message.id&&reply.role===role.id))continue;
     space.chatRole=role.id;space.progressStartedAt=nowIso();space.progress=`${role.name}正在回复`;persist(space);
     const writer=createReviewProgressWriter(text=>{const fresh=getReviewSpace(projectId,id);fresh.progress=text;persist(fresh);});
     let raw:ReviewExecution;
     try{raw=await execute(role.id,space,message,text=>writer.update(text));}finally{writer.close();}
     const result=parseReviewExecution(raw,role.id,allReviewResults(space));
     result.issues=result.issues.map((issue,index)=>({...issue,id:`${role.id}-${message.id.slice(0,8)}-${index+1}`}));
     space=getReviewSpace(projectId,id);
     space.chat!.push({id:randomUUID(),author:'agent',content:result.summary,createdAt:nowIso(),role:role.id,replyTo:message.id,result});persist(space);
    }
    space=getReviewSpace(projectId,id);const current=space.chat!.find(item=>item.id===message.id)!;current.state='answered';current.error=undefined;persist(space);
   }catch(error){
    space=getReviewSpace(projectId,id);const current=space.chat!.find(item=>item.id===message.id)!;current.state='failed';current.error=error instanceof Error?error.message:'回复失败，请重试';space.chatError=current.error;persist(space);break;
   }
  }
 }finally{
  space=getReviewSpace(projectId,id);space.chatBusy=false;space.chatRole=undefined;persist(space);activeChat.delete(id);
 }
 return space;
}

export function updateReviewIssue(projectId:string,id:string,issueId:string,patch:{status:ReviewIssue['status'];note:string}){
 return getDb().transaction(()=>{
 const space=getReviewSpace(projectId,id);
 if(space.status==='completed'||space.status==='superseded')throw new ReviewSpaceError('本轮已归档，不能修改',409);
 if(space.report)throw new ReviewSpaceError('本轮已开始回填，请先确认保存结果',409);
 if(!['待处理','已采纳','暂不采纳'].includes(patch.status)||typeof patch.note!=='string'||patch.note.length>4000)throw new ReviewSpaceError('无效的处理状态或说明');
 const issue=allReviewResults(space).flatMap(result=>result.issues).find(item=>item.id===issueId);
 if(!issue)throw new ReviewSpaceError('问题不存在',404);
 issue.status=patch.status;issue.note=patch.note;space.report=undefined;space.completedAt=undefined;return persist(space);
 })();
}
export function allReviewResults(space:ReviewSpace){return [...space.results,...(space.chat||[]).flatMap(message=>message.result?[message.result]:[])];}
function verdict(space:ReviewSpace){const results=allReviewResults(space);return results.some(r=>r.verdict==='不通过')?'不通过':results.some(r=>r.verdict==='有条件通过')?'有条件通过':'通过';}
const roleName=(id:ReviewRole)=>REVIEW_ROLES.find(role=>role.id===id)!.name;
const reviewTime=(value:string)=>new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
export function renderReviewReport(space:ReviewSpace){
 const grouped=new Map<string,ReviewIssue[]>();
 for(const result of allReviewResults(space))for(const issue of result.issues){const key=issue.relatedIssueId||issue.id;const root=[...grouped.entries()].find(([,items])=>items.some(item=>item.id===key))?.[0]||key;grouped.set(root,[...(grouped.get(root)||[]),issue]);}
 const sections=allReviewResults(space).map(r=>`### ${roleName(r.role)}：${r.verdict}\n\n${r.summary}${r.toolEvidence?.length?'\n\n工具核验记录：\n'+r.toolEvidence.map(item=>`- ${item.label}：${item.summary}`).join('\n'):''}${r.checks?.length?'\n\n'+r.checks.map(check=>`#### ${check.title}\n\n**${check.status}**\n\n${check.detail}`).join('\n\n'):''}\n\n${r.questions.length?'待确认与分歧：\n'+r.questions.map(q=>'- '+q).join('\n'):''}\n\n${r.scenarios.length?'关键验收与测试场景：\n'+r.scenarios.map(q=>'- '+q).join('\n'):''}`);
 const issues=[...grouped.values()].map(items=>`### ${items[0].id} · ${items[0].title}\n\n`+items.map(i=>`**${roleName(i.role)} · ${i.severity} · ${i.status}**\n\n位置：${i.source==='prd'?'PRD':i.source==='prototype'?'原型':'原型与 PRD'} / ${i.location}\n\n依据：${i.evidence}\n\n影响：${i.impact}\n\n建议：${i.suggestion}\n\n${i.note?'用户说明：'+i.note+'\n\n':''}`).join(''));
 return `<!-- review-space:${space.id} -->\n## 评审轮次 · ${reviewTime(space.createdAt)}\n\n- 综合结论：${verdict(space)}\n- 原型版本：${space.materials.prototype.revision}；PRD版本：${space.materials.prd.revision}${space.materials.prd.draft?'（含未保存草稿）':''}\n- 材料：${space.materials.prototype.content.trim()?'已包含原型':'缺少原型'}；${space.materials.prd.content.trim()?'已包含PRD':'缺少PRD'}\n- 完成时间：${reviewTime(space.completedAt||nowIso())}\n\n## 评审思考\n\n${sections.join('\n\n')}${(space.chat||[]).some(message=>message.author==='user')?'\n\n## 用户补充与追问\n\n'+(space.chat||[]).filter(message=>message.author==='user').map(message=>`- ${message.content}${message.state==='answered'?'':'（未完成回复）'}`).join('\n'):''}\n\n## 统一问题与建议（${issues.length}项）\n\n${issues.join('\n\n')||'未发现需要记录的问题。'}`;
}
export function prepareReviewSpaceCompletion(projectId:string,id:string){
 const space=getReviewSpace(projectId,id);
 if(space.chatBusy||(space.chat||[]).some(message=>message.author==='user'&&message.state!=='answered'))throw new ReviewSpaceError('请等待讨论回复完成，失败的回复可单独重试',409);
 if(space.status!=='reviewed'&&space.status!=='completed')throw new ReviewSpaceError('请等待三位总监全部完成评审',409);
 if(!space.report){space.completedAt=nowIso();space.report=renderReviewReport(space);persist(space);}
 return space;
}
export function archiveReviewSpace(projectId:string,id:string){const space=getReviewSpace(projectId,id);if(space.status!=='completed'){space.status='completed';persist(space);}return space;}
export function completeReviewSpace(projectId:string,id:string,userId:string){
 return getDb().transaction(()=>{
  const space=getReviewSpace(projectId,id);
  if(space.status==='completed')return {space,document:getPrdReview(projectId)};
  if(space.chatBusy||(space.chat||[]).some(message=>message.author==='user'&&message.state!=='answered'))throw new ReviewSpaceError('请等待讨论回复完成，失败的回复可单独重试',409);
  if(space.status!=='reviewed'||space.results.length!==3)throw new ReviewSpaceError('请等待三位总监全部完成评审',409);
  space.completedAt=nowIso();space.report=renderReviewReport(space);
  // Read and append inside one transaction: concurrent edits are never overwritten.
  const current=getPrdReview(projectId);
  const document=savePrdReview(projectId,[current.content,space.report].filter(Boolean).join('\n\n---\n\n'),userId);
  space.status='completed';persist(space);return {space,document};
 })();
}
