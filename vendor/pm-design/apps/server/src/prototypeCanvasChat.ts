import {reusableInterruptedUserMessage} from './chatUserMessageRetry.js';
import {contextPrototypePagePlan} from './prototypeContextPagePlan.js';
import {SCREENSHOT_RECONSTRUCTION_ID,isScreenshotReconstructionRequest} from '../../shared/prototypeScreenshotReconstruction.js';
import {getAttachmentsByIds,isImageAttachment} from './attachments.js';
import {chatMessageWithAttachments} from './chatAttachmentMessage.js';
import {resolveCanvasTargets} from './prototypeCanvasTargets.js';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import {parseConfirmedPrototypePagePlan} from '../../shared/prototypePagePlan.js';
import {prepareChatAttachments} from './chatAttachments.js';
import {getKnowledgeChunksByIds} from './knowledge.js';
import {canvasCompletionMessage} from './prototypeCanvasCompletion.js';
import {createChatRun,updateChatRun} from './chatRuns.js';
import {chatCancellationRegistry} from './chatCancellation.js';
import type {Request,Response,NextFunction} from 'express';import {nanoid} from 'nanoid';
import {getDb,nowIso} from './db.js';import {getDocument} from './documents.js';import {getChatThread} from './chatThreads.js';import {parseBindingsJson} from './scopeBindings.js';import {loadAgentSettings} from './agents/settings.js';import {parseRequestModel} from './agents/requestModel.js';import {appendChatRunEvent} from './chatRuns.js';import {startCanvasRun} from './prototypeCanvasService.js';import type {CanvasRun} from '../../shared/prototypeCanvas.js';
/** Ordinary page-generation chat uses the same real parallel task service as the canvas button. */
export async function canvasChatMiddleware(req:Request,res:Response,next:NextFunction){
 const message=String(req.body?.message||'').trim(),agent=String(req.body?.agent||loadAgentSettings().defaultAgent);
 let plan;try{plan=parseConfirmedPrototypePagePlan(message);}catch(error){return void res.status(400).json({error:(error as Error).message});}
 // Only explicit generation commands (including AI-routed Skill confirmations) enter this executor.
 // Natural language must first pass the shared AI task classifier in routes/chat.ts.
 const createsPage=Boolean(plan)||/^\s*\[next\s*[—–-]\s*generate_prototype\]/i.test(message);
 if(!createsPage)return next();
 // Resolve from authoritative bindings/content, never trust a client existence flag.
 const bindingRow=!req.cloudDataBase?getDb().prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(req.params.projectId) as {bindings_json:string}|undefined:undefined;
 const bindings=parseBindingsJson(bindingRow?.bindings_json||'[]').bindings;
 const focusScopeId=String(req.body?.focusScopeId||''),focusSurfaceId=String(req.body?.focusSurfaceId||'');
 const binding=focusScopeId?bindings.find(b=>b.scopeId===focusScopeId):undefined;
 const currentSurfaceId=binding?.surfaceId||focusSurfaceId;
 const hasCurrentPage=Boolean(!req.cloudDataBase&&currentSurfaceId&&listPrototypeSurfacesDeep(getDocument(req.params.projectId,'prototype')?.content||'').some(s=>s.id===currentSurfaceId));
 // Selecting an existing empty scope is already a scope choice. Only ask for Skill.
 if(!plan&&binding&&!hasCurrentPage&&createsPage){
  plan={version:1,screenshotRole:isScreenshotReconstructionRequest(message)?'strict':'reference',pages:[{id:'page_'+nanoid(12),scopeId:binding.scopeId,...(binding.surfaceId?{surfaceId:binding.surfaceId}:{}),title:binding.title||String(req.body?.focusScopeTitle||''),platform:binding.platform==='mobile'?'mobile':'web',kind:'other',interactions:message.slice(0,4000)}]};
 }
 const screenshotReconstruction=isScreenshotReconstructionRequest(message);
 if(screenshotReconstruction){
  req.body.templateId=SCREENSHOT_RECONSTRUCTION_ID;
  if(!req.cloudDataBase&&!getAttachmentsByIds(req.params.projectId,Array.isArray(req.body?.attachmentIds)?req.body.attachmentIds.map(String):[]).some(isImageAttachment))return void res.status(422).json({error:'请附上要还原的截图后再发送'});
 }
 if(req.cloudDataBase)return next();
 // Skill-selected creation derives its task inventory from context, without a scope confirmation round trip.
 if(!plan&&String(req.body?.templateId||'').trim()&&createsPage){
  const abort=new AbortController();const close=()=>{if(!res.writableEnded)abort.abort();};res.once('close',close);
  try{plan=await contextPrototypePagePlan({projectId:req.params.projectId,threadId:String(req.body?.threadId||''),userId:req.user!.id,message,agent:agent as Parameters<typeof contextPrototypePagePlan>[0]['agent'],model:parseRequestModel(req.body?.model),attachmentIds:Array.isArray(req.body?.attachmentIds)?req.body.attachmentIds.map(String):[],signal:abort.signal,context:{focusScopeId,focusSurfaceId,citedContext:req.body?.citedContext,citedQuery:req.body?.citedQuery,citations:getKnowledgeChunksByIds(req.params.projectId,Array.isArray(req.body?.citationIds)?req.body.citationIds.map(String):[],req.user!.id)}});}
  catch(error){if(!abort.signal.aborted)return void res.status(422).json({error:error instanceof Error?error.message:String(error)});return;}
  finally{res.off('close',close);}
 }
 if(!plan&&createsPage){
  const projectId=req.params.projectId,userId=req.user!.id,threadId=String(req.body?.threadId||'').trim();
  if(threadId&&!getChatThread(projectId,threadId))return void res.status(404).json({error:'对话不存在，请重新选择'});
  if(getDb().prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND status IN ('queued','running') LIMIT 1").get(projectId))return void res.status(409).json({error:'当前需求仍有任务运行，请等待结束'});
  const runId=String(req.body?.runId||'canvas-chat-'+nanoid(12));if(!/^[a-zA-Z0-9_.:-]{1,200}$/.test(runId))return void res.status(400).json({error:'任务编号无效'});
  if(chatCancellationRegistry.isCancelledBeforeStart(userId,projectId,runId,threadId))return void res.json({cancelled:true});
  createChatRun({id:runId,projectId,userId,threadId,agent});
  res.setHeader('Content-Type','text/event-stream; charset=utf-8');res.setHeader('Cache-Control','no-cache, no-transform');
  const emit=(payload:Record<string,unknown>)=>res.write('data: '+JSON.stringify(appendChatRunEvent(runId,payload))+'\n\n');
  emit({type:'run_started'});emit({type:'skill_selection_required',kind:'prototype',message,interactionMode:req.body?.interactionMode==='modify'?'modify':'chat',agent});
  updateChatRun(runId,{status:'succeeded'});emit({type:'end',mode:agent});res.end();return;
 }
 if(!plan)return next();
 const projectId=req.params.projectId,userId=req.user!.id,threadId=String(req.body?.threadId||'').trim();
 const thread=threadId?getChatThread(projectId,threadId):null;if(threadId&&!thread)return void res.status(404).json({error:'对话不存在，请重新选择'});
 const rows=plan.pages.map(page=>({title:page.title,scopeId:page.scopeId,surfaceId:page.surfaceId,requestedId:page.id,platform:page.platform||plan.platform||'web',renderMode:'html'}));
 // Resolve against formal content: an unbound/empty scope is creation, an existing page is an edit.
 try {
  const bindingRow=getDb().prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(projectId) as {bindings_json:string}|undefined;
  const bindings=parseBindingsJson(bindingRow?.bindings_json||'[]').bindings;
  const actualIds=new Set(listPrototypeSurfacesDeep(getDocument(projectId,'prototype')?.content||'').map(s=>s.id).filter((id):id is string=>Boolean(id)));
  const targets=resolveCanvasTargets(rows.map(p=>({...p,agent})),bindings,actualIds);
  if(targets.some(page=>page.existing))return next();
 }catch(error){return void res.status(422).json({error:error instanceof Error?error.message:String(error)});}



 let model:string|undefined;try{model=parseRequestModel(req.body?.model);}catch(error){return void res.status(400).json({error:(error as Error).message});}
 const runId=String(req.body?.runId||'canvas-chat-'+nanoid(12));if(!/^[a-zA-Z0-9_.:-]{1,200}$/.test(runId))return void res.status(400).json({error:'任务编号无效'});
 if(getDb().prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND status IN ('queued','running') LIMIT 1").get(projectId))return void res.status(409).json({error:'当前需求仍有任务运行，请等待结束'});
 if(chatCancellationRegistry.isCancelledBeforeStart(userId,projectId,runId,threadId))return void res.json({cancelled:true});
 const templateId=String(req.body?.templateId||'').trim();
 if(!templateId){
  createChatRun({id:runId,projectId,userId,threadId,agent});
  res.setHeader('Content-Type','text/event-stream; charset=utf-8');res.setHeader('Cache-Control','no-cache, no-transform');
  const emit=(payload:Record<string,unknown>)=>res.write('data: '+JSON.stringify(appendChatRunEvent(runId,payload))+'\n\n');
  emit({type:'run_started'});emit({type:'skill_selection_required',kind:'prototype',message,interactionMode:req.body?.interactionMode==='modify'?'modify':'chat',agent});
  updateChatRun(runId,{status:'succeeded'});emit({type:'end',mode:agent});res.end();return;
 }
 let prepared:Awaited<ReturnType<typeof prepareChatAttachments>>,context:string;
 try{
  prepared=await prepareChatAttachments({projectId,fullPrototypeHtml:true,ids:Array.isArray(req.body?.attachmentIds)?req.body.attachmentIds.map(String):[],message});
  const citationIds=Array.isArray(req.body?.citationIds)?req.body.citationIds.map(String):[];const citations=getKnowledgeChunksByIds(projectId,citationIds,userId);
  context=JSON.stringify({focusScopeId:req.body?.focusScopeId,focusSurfaceId:req.body?.focusSurfaceId,citedContext:req.body?.citedContext,citedQuery:req.body?.citedQuery,citations,attachments:prepared.rows.map(row=>({id:row.id,filename:row.filename,text:row.extractedText})),confirmedPlan:plan});
 }catch(error){return void res.status(422).json({error:error instanceof Error?error.message:String(error)});}
 const storedMessage=chatMessageWithAttachments(projectId,message,prepared.rows);
 const retryMessage=reusableInterruptedUserMessage(getDb(),projectId,threadId,storedMessage);
 const userMsgId=retryMessage?.id||nanoid(),time=retryMessage?.createdAt||nowIso();let disconnected=false,ready=false;const pending:CanvasRun[]=[];
 res.setHeader('Content-Type','text/event-stream; charset=utf-8');res.setHeader('Cache-Control','no-cache, no-transform');res.setHeader('Connection','keep-alive');res.setHeader('X-Accel-Buffering','no');
 const send=(payload:Record<string,unknown>)=>{const event=appendChatRunEvent(runId,payload);if(!disconnected&&!res.destroyed&&!res.writableEnded)res.write('data: '+JSON.stringify(event)+'\n\n');};
 const close=()=>{disconnected=true;};res.once('close',close);let heartbeat:ReturnType<typeof setInterval>|undefined;
 try{
  const handle=startCanvasRun({projectId,userId,id:runId,threadId,templateId,focusSurfaceId:currentSurfaceId,independentDocument:req.body?.independentDocument===true,brief:message.split('【已确认原型页面清单】')[0]+'\n本轮页面及交互：'+JSON.stringify(plan.pages),pages:rows.map(p=>({...p,agent,model})),context,imagePaths:prepared.imagePaths,concurrency:1,onUpdate:run=>{if(!ready){pending.push(structuredClone(run));return;}send({type:'prototype_canvas',canvas:run});}});
  if(!retryMessage)getDb().prepare('INSERT INTO chat_messages(id,project_id,thread_id,role,content,created_at) VALUES(?,?,?,?,?,?)').run(userMsgId,projectId,threadId,'user',storedMessage,time);
  send({type:'run_started'});send({type:'user_message',id:userMsgId,content:storedMessage,createdAt:time});send({type:'agent',agent,label:agent});send({type:'document_task',docType:'prototype',message:'正在根据上下文生成页面并实时预览…'});ready=true;for(const canvas of pending)send({type:'prototype_canvas',canvas});
  heartbeat=setInterval(()=>{if(!disconnected&&!res.destroyed&&!res.writableEnded)res.write(': heartbeat\n\n');},3000);heartbeat.unref();
  await handle.done;const run=handle.run;
  if(run.status==='saved'){
   const document=getDocument(projectId,'prototype')!;const directoryRow=getDb().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId) as any;const directory=parseBindingsJson(directoryRow.bindings_json);
   send({type:'document_saved',docType:'prototype',content:document.content,revision:document.revision});send({type:'scope_bindings_saved',revision:directoryRow.revision,bindings:directory.bindings,navOrder:directory.navOrder});
   const id=nanoid(),content=canvasCompletionMessage(run);getDb().prepare('INSERT INTO chat_messages(id,project_id,thread_id,role,content,created_at) VALUES(?,?,?,?,?,?)').run(id,projectId,threadId,'assistant',content,nowIso());send({type:'assistant_message',id,content});
  }else send({type:'error',message:run.status==='cancelled'?'任务已停止，已生成页面和未完成草稿已保留，可继续生成。':run.error||'任务已停止，草稿已保留'});
  send({type:'end',mode:agent,cancelled:run.status==='cancelled'});if(!res.writableEnded)res.end();
 }catch(error){if(!res.headersSent)res.status(409).json({error:error instanceof Error?error.message:String(error)});else{send({type:'error',message:error instanceof Error?error.message:String(error)});send({type:'end'});res.end();}}
 finally{prepared.cleanup();if(heartbeat)clearInterval(heartbeat);res.off('close',close);}
}
