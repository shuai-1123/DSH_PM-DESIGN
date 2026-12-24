import {FREE_REQUIREMENTS_GENERATION_ID,FREE_REQUIREMENTS_GENERATION_NAME,FREE_REQUIREMENTS_GENERATION_PROMPT} from '../../shared/requirementsFreeGeneration.js';
import {FREE_PRD_GENERATION_ID,FREE_PRD_GENERATION_NAME,FREE_PRD_GENERATION_PROMPT} from '../../shared/prdFreeGeneration.js';
import {FREE_PROTOTYPE_DESIGN_ID,FREE_PROTOTYPE_DESIGN_NAME,FREE_PROTOTYPE_DESIGN_PROMPT} from '../../shared/prototypeFreeDesign.js';
import {getCloudBridge,cloudFetchJson} from './cloudDataBridge.js';
import type {SkillTemplateRow} from './skillTemplates.js';
import {randomUUID,createHash} from 'node:crypto';
import type {Request,Response} from 'express';
import {loadSkill,composePrompt,type SkillKind} from './skills.js';
import {getSkillTemplate} from './skillTemplates.js';
import {xiaopTurn} from './xiaopTransport.js';
import {isolationOwner,isolationStore} from './xiaopIsolation.js';
import {readSse} from './hermesCloud.js';
import {PORT} from './config.js';
import {validateXiaopDraft} from './xiaopDraft.js';
export const executionKinds=['requirements','prd','prototype'] as const;
export type SkillExecutionInput={kind:typeof executionKinds[number];brief:string;mode:'draft'|'save';projectId?:string;templateId?:string};
export function validateSkillExecution(raw:any):SkillExecutionInput{
 if(!raw||!executionKinds.includes(raw.kind)||typeof raw.brief!=='string'||!raw.brief.trim()||raw.brief.length>100000||!['draft','save'].includes(raw.mode))throw new Error('请选择需求分析、原型或 PRD，提供任务内容和输出方式');
 if(raw.projectId!==undefined&&!/^[\w-]{1,100}$/.test(raw.projectId))throw new Error('设计编号无效');
 if(raw.mode==='save'&&!raw.projectId)throw new Error('保存前必须明确目标设计，不会自动创建项目');
 if(raw.templateId!==undefined&&(typeof raw.templateId!=='string'||!raw.templateId))throw new Error('模板编号无效');
 return {kind:raw.kind,brief:raw.brief,mode:raw.mode,projectId:raw.projectId,templateId:raw.templateId};
}
export function resolveExecutionSkill(kind:SkillKind,userId:string,templateId?:string,cloudTemplates?:SkillTemplateRow[]){
 if(!executionKinds.includes(kind as any))throw new Error('不支持的系统 Skill');
 if(templateId===FREE_REQUIREMENTS_GENERATION_ID){if(kind!=='requirements')throw new Error('需求分析自由生成仅适用于需求分析');return {content:FREE_REQUIREMENTS_GENERATION_PROMPT,receipt:{kind,name:FREE_REQUIREMENTS_GENERATION_NAME,templateId,version:createHash('sha256').update(FREE_REQUIREMENTS_GENERATION_PROMPT).digest('hex').slice(0,12)}};}
 if(templateId===FREE_PRD_GENERATION_ID){if(kind!=='prd')throw new Error('自由生成 PRD 仅适用于 PRD');return {content:FREE_PRD_GENERATION_PROMPT,receipt:{kind,name:FREE_PRD_GENERATION_NAME,templateId,version:createHash('sha256').update(FREE_PRD_GENERATION_PROMPT).digest('hex').slice(0,12)}};}
 if(templateId===FREE_PROTOTYPE_DESIGN_ID){if(kind!=='prototype')throw new Error('自由设计仅适用于原型');return {content:FREE_PROTOTYPE_DESIGN_PROMPT,receipt:{kind,name:FREE_PROTOTYPE_DESIGN_NAME,templateId,version:createHash('sha256').update(FREE_PROTOTYPE_DESIGN_PROMPT).digest('hex').slice(0,12)}};}
 const templates=cloudTemplates??getCloudBridge()?.skillTemplates;
 const template=templates?(templateId?templates.find(t=>t.id===templateId&&t.kind===kind):templates.find(t=>t.kind===kind&&t.isDefault===1)||templates.find(t=>t.kind===kind)):(templateId?getSkillTemplate(undefined,templateId,userId):null);
 if(templates&&!template)throw new Error("团队 Skill 不存在，请刷新列表并检查团队服务版本");
 if(templateId&&(!template||template.kind!==kind||!template.content?.trim()))throw new Error('指定模板不存在、无权访问或类型不匹配，未降级执行');
 const content=template?template.content:loadSkill(kind);
 if(!content.trim())throw new Error('系统 Skill 内容为空，未执行');
 return {content,receipt:{kind,name:template?.name||`系统${({requirements:'需求分析',prd:'PRD',prototype:'原型'} as Record<string,string>)[kind]} Skill`,templateId:template?.id||null,version:createHash('sha256').update(content).digest('hex').slice(0,12)}};
}
function ensureContext(req:Request){if(!req.xiaopContext){const owner=isolationOwner(req);req.xiaopContext={owner,conversationId:isolationStore().register(owner,randomUUID()),runId:randomUUID()};}}
export async function runSystemSkill(req:Request,raw:unknown,signal:AbortSignal,emit:(event:any)=>void=()=>{}){
 const input=validateSkillExecution(raw);
 let cloudTemplates=getCloudBridge()?.skillTemplates;
 if(req.cloudDataBase&&!cloudTemplates){const response=await cloudFetchJson<{templates?:SkillTemplateRow[];error?:string}>(req.cloudDataBase,req.cloudToken||"","/api/skill-templates");if(!response.ok||!Array.isArray(response.data.templates))throw new Error(response.data.error||"无法读取团队 Skill");cloudTemplates=response.data.templates;}
 const skill=resolveExecutionSkill(input.kind,req.user!.id,input.templateId,cloudTemplates);
 ensureContext(req);
 const headers:Record<string,string>={'Content-Type':'application/json'};for(const key of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(key);if(value)headers[key]=value;}
 let projectName='';
 if(input.projectId){const base=req.cloudDataBase?.replace(/\/$/,'')||`http://127.0.0.1:${PORT}`;const response=await fetch(`${base}/api/projects/${input.projectId}`,{headers:{Authorization:headers.authorization||''},signal,redirect:'error'});if(!response.ok)throw new Error('目标设计不存在或无权访问');const data=await response.json() as any;projectName=data.project?.name||input.projectId;if((raw as any).expectedProjectName&&(raw as any).expectedProjectName!==projectName)throw new Error('指定设计名称与当前设计不一致，请切换或明确目标设计');}
 emit({type:'skill',...skill.receipt,mode:input.mode,projectId:input.projectId||null});
 emit({type:'progress',message:`正在使用${skill.receipt.name}…`});
 if(input.mode==='save'){
  const response=await fetch(`http://127.0.0.1:${PORT}/api/projects/${input.projectId}/generate`,{method:'POST',headers,redirect:'error',signal,body:JSON.stringify({kind:input.kind,brief:input.brief,templateId:input.templateId,systemSkill:true,systemSkillVersion:skill.receipt.version,useExisting:true})});
  if(!response.ok||!response.body)throw new Error(`Skill 生成接口失败（${response.status}），未确认保存`);
  let saved=false,failure='',content='';
  for await(const data of readSse(response.body)){const event=JSON.parse(data);if(event.type==='tool')emit(event);if(event.type==='error')failure=event.message||'生成失败';if(event.type==='artifact')content=event.content||'';if(event.type==='saved')saved=true;}
  if(failure)throw new Error(failure);if(!saved)throw new Error('生成未完成保存，请检查设计内容');
  return {content,receipt:{...skill.receipt,saved:true,projectId:input.projectId,projectName}};
 }
 const {full}=composePrompt(input.kind,input.brief,undefined,undefined,skill.content,undefined,req.user!.id);
 const messages:any[]=[{role:'system',content:full+'\n本次只生成草稿，不保存、不创建项目。直接返回文档正文，不调用工具，不添加 artifact 标签。'}, {role:'user',content:input.brief}];
 let result=await xiaopTurn(req,messages,[],signal,text=>emit({type:'delta',text}));
 const unwrap=(text:string)=>text.trim().replace(/^<artifact\b[^>]*>\s*/i,'').replace(/\s*<\/artifact>$/i,'').replace(/^```(?:html|markdown|md)\s*\n/i,'').replace(/\n```$/,'');
 let content=unwrap(result.content),failure=result.tool_calls.length?'返回了不支持的工具':validateXiaopDraft(input.kind,content);
 if(failure){emit({type:'progress',message:'正在按系统 Skill 校验并修正文档…'});result=await xiaopTurn(req,[...messages,{role:'assistant',content:result.content},{role:'user',content:`校验失败：${failure}。请完整修正正文，不调用工具、不声称保存。`}],[],signal,()=>{});content=unwrap(result.content);failure=result.tool_calls.length?'返回了不支持的工具':validateXiaopDraft(input.kind,content);}
 if(failure)throw new Error('Skill 产物校验失败：'+failure);
 return {content,receipt:{...skill.receipt,saved:false,projectId:input.projectId||null,projectName}};
}
export function skillReceiptText(receipt:any){return `使用：${receipt.name}（${receipt.version}） · ${receipt.saved?'已保存到「'+receipt.projectName+'」':'草稿，未保存'}`;}
export function explicitlyRequestsSystemSkill(text:string){return /(?:系统\s*skill|系统技能|调用\s*skill|使用\s*skill)/i.test(text);}
export async function interpretSystemSkill(req:Request,text:string,signal:AbortSignal){
 ensureContext(req);
 const result=await xiaopTurn(req,[{role:'system',content:'识别明确的系统Skill任务，只返回JSON {"kind":"requirements|prd|prototype|unknown","save":false,"create":false,"targetName":"","question":""}。分析需求=requirements，写交互原型=prototype，写PRD=prd。只有明确要求保存、写入、修改已有设计或新建设计时save为true；明确新建设计/原型才create为true。targetName只能提取用户原文给出的设计名称，不能猜ID。单纯分析默认草稿。多种产物同时请求、类型不清则unknown并询问；新增需求池不是Skill生成任务。'},{role:'user',content:text}],[],signal,()=>{});
 const value=JSON.parse(result.content.trim().replace(/^```json\s*/,'').replace(/\s*```$/,''));
 if(!value||!['requirements','prd','prototype','unknown'].includes(value.kind)||typeof value.save!=='boolean'||typeof value.create!=='boolean'||typeof value.targetName!=='string'||typeof value.question!=='string')throw new Error('系统 Skill 意图不明确，请说明产物类型和是否保存');
 return value as {kind:'requirements'|'prd'|'prototype'|'unknown';save:boolean;create:boolean;targetName:string;question:string};
}
// Explicit requests use semantic task selection, not keyword-based document type routing.
export async function handleExplicitSystemSkill(req:Request,res:Response,text:string,entry:'xiaop'|'studio'){
 if(!explicitlyRequestsSystemSkill(text))return false;
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),1200000);res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 ensureContext(req);res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache','X-Accel-Buffering':'no'});res.flushHeaders();
 const send=(event:any)=>{if(!res.destroyed)res.write(`data: ${JSON.stringify(event)}\n\n`);};const heartbeat=setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},15000);
 try{
  const intent=await interpretSystemSkill(req,text,controller.signal);
  const projectId=req.params.projectId||req.body?.projectId;
  if(intent.kind==='unknown'||intent.create||(intent.save===true&&!projectId)){send({type:'delta',text:intent.question||'请明确产物类型及保存到哪个设计；也可以指定仅输出草稿。'});}
  else{
   const result=await runSystemSkill(req,{kind:intent.kind,brief:text,mode:intent.save===true?'save':'draft',projectId,templateId:req.body?.templateId,expectedProjectName:intent.targetName||undefined},controller.signal,event=>{if(event.type==='delta'&&entry==='studio')send(event);else if(event.type==='progress')send({type:'delta',text:event.message+'\n'});else if(event.type==='skill'||event.type==='tool')send(event);});
   if(entry==='xiaop')send({type:'draft',documentType:intent.kind,name:'系统 Skill 产物',content:result.content});
   else if(result.receipt.saved)send({type:'saved',documentType:intent.kind});
   send({type:'delta',text:'\n'+skillReceiptText(result.receipt)});
   if(entry==='studio'&&projectId){
    const base=req.cloudDataBase?.replace(/\/$/,'')||`http://127.0.0.1:${PORT}`;
    const saved=await fetch(`${base}/api/projects/${projectId}/chat/messages`,{method:'POST',signal:controller.signal,redirect:'error',headers:{Authorization:req.get('authorization')||'','Content-Type':'application/json'},body:JSON.stringify({threadId:req.body?.threadId||'',messages:[{role:'user',content:text},{role:'assistant',content:result.content+'\n\n'+skillReceiptText(result.receipt)}]})});
    if(!saved.ok)send({type:'delta',text:'\n文档执行结束，但聊天记录保存失败，请保留当前结果。'});
   }
  }
 }catch(error){send({type:'error',message:error instanceof Error?error.message:'系统 Skill 执行失败'});}
 finally{clearTimeout(timer);clearInterval(heartbeat);send(entry==='xiaop'?{type:'done'}:{type:'end',mode:'chat'});res.end();}
 return true;
}
