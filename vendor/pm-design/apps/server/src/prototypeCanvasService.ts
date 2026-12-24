import {claimCanvasExecution,ownsCanvasExecution,heartbeatCanvasExecution,releaseCanvasExecution} from './prototypeCanvasExecution.js';
import {attachNewPagesToExistingHtml,canvasPrototypeReference} from './prototypeCanvasDocumentPlan.js';
import {recoverLegacyLayoutDraft} from './prototypeCanvasAdvisoryRecovery.js';
import fs from 'node:fs';
import {prototypeCanvasContext} from './prototypeCanvasContext.js';
import {resolveCanvasTargets} from './prototypeCanvasTargets.js';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import {nanoid} from 'nanoid';import path from 'node:path';
import {getDb} from './db.js';import {getDocument,ensureProjectDocuments} from './documents.js';import {PROJECTS_DIR} from './config.js';import {loadAgentSettings} from './agents/settings.js';import {parseBindingsJson,serializeBindingsJson} from './scopeBindings.js';import {createChatRun,updateChatRun} from './chatRuns.js';import {executeCanvasGeneration} from './prototypeCanvasGeneration.js';import {commitCanvasMutation} from './prototypeCanvasCommit.js';import {sealPrototypeSource,prototypeContentDigest} from './prototypeAcceptedContent.js';import type {CanvasRun} from '../../shared/prototypeCanvas.js';
const active=new Map<string,{controller:AbortController;userId:string;projectId:string;listeners:Set<(run:CanvasRun)=>void>}>();
export function ensureCanvasSchema(){getDb().exec('CREATE TABLE IF NOT EXISTS prototype_canvas_runs(id TEXT PRIMARY KEY,project_id TEXT NOT NULL,user_id TEXT NOT NULL,state_json TEXT NOT NULL,updated_at INTEGER NOT NULL,FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE);CREATE INDEX IF NOT EXISTS prototype_canvas_runs_project ON prototype_canvas_runs(project_id,updated_at)');}
export function readCanvasRun(projectId:string,id?:string,threadId?:string){
 ensureCanvasSchema();const db=getDb();
 const row=(id?db.prepare('SELECT * FROM prototype_canvas_runs WHERE project_id=? AND id=?').get(projectId,id):threadId?db.prepare("SELECT c.* FROM prototype_canvas_runs c JOIN chat_runs r ON r.id=c.id AND r.project_id=c.project_id WHERE c.project_id=? AND COALESCE(r.thread_id,'')=? ORDER BY c.updated_at DESC LIMIT 1").get(projectId,threadId):db.prepare('SELECT * FROM prototype_canvas_runs WHERE project_id=? ORDER BY updated_at DESC LIMIT 1').get(projectId)) as any;
 if(!row)return null;const run=JSON.parse(row.state_json) as CanvasRun;
 run.threadId||=((db.prepare('SELECT thread_id FROM chat_runs WHERE id=?').get(run.id) as any)?.thread_id||'');
 // Earlier versions changed accepted pages to cancelled as well; recover their
 // validated HTML while still rechecking it before the eventual atomic commit.
 for(const page of run.pages){page.renderMode='html';delete (page as any).componentEvents;}
 for(const page of run.pages)if(['cancelled','failed'].includes(page.status)&&!page.error&&page.html.includes('data-pm-canvas-page=')&&/<\/html\s*>/i.test(page.html))page.status='ready';
 const heartbeat=db.prepare('SELECT status,updated_at FROM chat_runs WHERE id=?').get(run.id) as {status:string;updated_at:string}|undefined;
 const liveElsewhere=heartbeat&&['queued','running'].includes(heartbeat.status)&&Date.now()-Date.parse(heartbeat.updated_at)<90_000;
 if(['running','validating'].includes(run.status)&&!active.has(run.id)&&!liveElsewhere){
  run.status='failed';run.error='上次生成已中断，草稿和进度已恢复，可继续生成未完成页面。';run.updatedAt=Date.now();
  for(const page of run.pages)if(['generating','validating'].includes(page.status))page.status='cancelled';
  // Reading progress never mutates task state or steals execution ownership.
 }
 return {run,userId:row.user_id};
}
export function cancelCanvasRun(userId:string,projectId:string,id:string){const entry=active.get(id);if(!entry||entry.userId!==userId||entry.projectId!==projectId)return false;const record=getDb().prepare('SELECT status FROM chat_runs WHERE id=?').get(id) as any;if(record&&!['running','queued'].includes(record.status))return false;entry.controller.abort();return true;}
import {resolveSkillContent} from './skillTemplates.js';
export function startCanvasRun(input:{focusSurfaceId?:string;independentDocument?:boolean;templateId?:string;projectId:string;userId:string;id?:string;threadId?:string;brief:string;pages:Array<{title:string;agent:string;model?:string;scopeId?:string;surfaceId?:string;requestedId?:string;platform?:string;renderMode?:string}>;concurrency?:number;context?:string;imagePaths?:string[];onUpdate?:(run:CanvasRun)=>void}){
 const {projectId,userId}=input;
 if(!input.templateId?.trim())throw Error('请先选择本次原型 Skill');
 const selectedSkills=new Map(input.pages?.map(page=>[page.agent,resolveSkillContent(projectId,'prototype',input.templateId,userId,page.agent)]));
ensureCanvasSchema();readCanvasRun(projectId);
 if(getDb().prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND status IN ('queued','running') LIMIT 1").get(projectId))throw Error('当前需求仍有任务运行，请等待结束后启动并行生成');
 if(!input.brief.trim()||input.brief.length>30000||!Array.isArray(input.pages)||input.pages.length<1||input.pages.length>30)throw Error('请填写需求，并添加 1–30 个页面');
 ensureProjectDocuments(projectId,userId);const settings=loadAgentSettings() as any,existing=getDb().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId) as any;const directory=parseBindingsJson(existing?.bindings_json||'[]'),titles=new Set(directory.bindings.map(b=>b.title));
 const actualIds=new Set(listPrototypeSurfacesDeep(getDocument(projectId,'prototype')?.content||'').map(s=>s.id).filter((id):id is string=>Boolean(id)));
 const targets=resolveCanvasTargets(input.pages,directory.bindings,actualIds);
 for(const page of targets)if(!['codebuddy','codex','harness','cursor','openclaw','hermes','deepseek','kimi','glm','qwen'].includes(page.agent)||!settings[page.agent]||page.model&&typeof page.model!=='string')throw Error('请选择已配置的 Agent');
 const prototype=getDocument(projectId,'prototype')!,id=input.id||'canvas-'+nanoid(12);if(getDb().prepare('SELECT 1 FROM chat_runs WHERE id=?').get(id))throw Error('任务编号已存在，请恢复原任务');const time=Date.now();
 const contextThreads=getDb().prepare(`SELECT m.thread_id AS threadId,t.scope_id AS scopeId,t.scope_title AS scopeTitle,m.role,m.content,m.created_at AS createdAt FROM chat_messages m LEFT JOIN chat_threads t ON t.id=m.thread_id AND t.project_id=m.project_id WHERE m.project_id=? ORDER BY m.created_at,m.id`).all(projectId) as Array<{threadId:string;scopeId?:string;scopeTitle?:string;role:string;content:string;createdAt:string}>;
 const requestedScopes=new Set(input.pages.map(p=>p.scopeId).filter(Boolean)),normalizeTitle=(value:string)=>value.replace(/页面|界面|页|\s/g,'');
 const conversations=contextThreads.filter(item=>item.threadId===input.threadId||!item.scopeId||requestedScopes.has(item.scopeId)||input.pages.some(page=>normalizeTitle(page.title)===normalizeTitle(item.scopeTitle||'')));
 const reference=JSON.stringify({project:getDb().prepare('SELECT name,description FROM projects WHERE id=?').get(projectId),requirements:getDocument(projectId,'requirements'),prd:getDocument(projectId,'prd'),prototype:canvasPrototypeReference(prototype.content,prototype.revision,input.independentDocument===true),studio:{bindings:directory.bindings,navOrder:directory.navOrder},conversations,currentThreadContext:input.context||''});
 if(reference.length+[...selectedSkills.values()].reduce((n,v)=>Math.max(n,v.length),0)>500000)throw Error('完整上下文超过实时生成容量，请明确相关页面范围后重试；没有截断上下文或开始生成');
 const run:CanvasRun={executionMode:'single-session',id,projectId,threadId:input.threadId||'__canvas__',status:'running',brief:input.brief,pages:targets.map(p=>{const key='pc'+nanoid(10).replace(/[^a-zA-Z0-9]/g,'x'),bound=p.scopeId?directory.bindings.find(b=>b.scopeId===p.scopeId):undefined,surfaceId=bound?.surfaceId||p.surfaceId||key;return {id:surfaceId,scopeId:bound?.scopeId||'screen-'+surfaceId,surfaceId,title:bound?.title||p.title.trim(),agent:p.agent,model:p.model,platform:bound?.platform||(p.platform==='mobile'?'mobile':'web'),renderMode:'html',status:'queued',html:'',revision:0,...(p.existing?{operation:'modify' as const}:{operation:'create' as const})};}),concurrency:1,baseRevision:prototype.revision,bindingRevision:existing?.revision||0,createdAt:time,updatedAt:time,peakActive:0};
 run.pages=attachNewPagesToExistingHtml(run.pages,prototype.content,input.focusSurfaceId,input.independentDocument===true);
 const root=path.join(PROJECTS_DIR,projectId,'.canvas-workspaces',id);fs.mkdirSync(root,{recursive:true});
 const imagePaths=(input.imagePaths||[]).map((source,i)=>{const target=path.join(root,'reference-'+i+path.extname(source));fs.copyFileSync(source,target);return target;});
 const recovery:CanvasRecovery={baseHtml:prototype.content,reference,skills:Object.fromEntries(selectedSkills),directory,imagePaths};
 const recoveryFile=path.join(root,'recovery.json');fs.writeFileSync(recoveryFile+'.tmp',JSON.stringify(recovery),{mode:0o600});fs.renameSync(recoveryFile+'.tmp',recoveryFile);
 return launchCanvasRun(run,userId,recovery,input.onUpdate);
}
type CanvasRecovery={baseHtml:string;reference:string;skills:Record<string,string>;directory:ReturnType<typeof parseBindingsJson>;imagePaths:string[]};
function launchCanvasRun(run:CanvasRun,userId:string,recovery:CanvasRecovery,onUpdate?:(run:CanvasRun)=>void){
 const {id,projectId}=run;const {baseHtml,reference,skills,directory,imagePaths}=recovery;const controller=new AbortController();
 const leaseOwner=String(process.pid)+':'+nanoid();claimCanvasExecution(getDb(),id,leaseOwner);
 if(!getDb().prepare('SELECT 1 FROM chat_runs WHERE id=?').get(id))createChatRun({id,projectId,userId,threadId:run.threadId||'__canvas__',agent:'canvas'});
 updateChatRun(id,{status:'running',deliveryStatus:'pending',failureMessage:'',baseRevisions:{prototype:run.baseRevision}});active.set(id,{controller,userId,projectId,listeners:new Set()});
 const persist=()=>{if(!ownsCanvasExecution(getDb(),id,leaseOwner))throw Error('生成进程已失去任务所有权，已阻止旧进程写入');getDb().prepare('INSERT INTO prototype_canvas_runs(id,project_id,user_id,state_json,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET state_json=excluded.state_json,updated_at=excluded.updated_at').run(id,projectId,userId,JSON.stringify(run),run.updatedAt);try{onUpdate?.(run);for(const listener of active.get(id)?.listeners||[])listener(run);}catch{/* A closed client never stops the task. */}};persist();
 const heartbeat=setInterval(()=>{try{if(!heartbeatCanvasExecution(getDb(),id,leaseOwner)){controller.abort();return;}updateChatRun(id,{status:'running'});}catch{controller.abort();}},2000);heartbeat.unref();
 const done=executeCanvasGeneration(run,{root:path.join(PROJECTS_DIR,projectId,'.canvas-workspaces',id),baseHtml,imagePaths,skillForAgent:agent=>skills[agent]||'',reference,userId,signal:controller.signal,persist,commit:async html=>{if(!ownsCanvasExecution(getDb(),id,leaseOwner))throw Error('任务所有权已变化，已阻止旧进程提交');controller.signal.throwIfAborted();if(!getDb().prepare('SELECT id FROM projects WHERE id=?').get(projectId))throw Error('需求已删除');const content=sealPrototypeSource(html);const bindings=[...directory.bindings.map(b=>{const p=run.pages.find(p=>p.scopeId===b.scopeId);return p?{...b,surfaceId:p.surfaceId,platform:p.platform,prototypeMode:'ai' as const,directoryConfirmed:true}:b;}),...run.pages.filter(p=>!directory.bindings.some(b=>b.scopeId===p.scopeId)).map(p=>({scopeId:p.scopeId,surfaceId:p.surfaceId,title:p.title,surfaceKind:'screen' as const,manual:true,source:'manual' as const,platform:p.platform,prototypeMode:'ai' as const,directoryConfirmed:true}))];commitCanvasMutation({projectId,userId,writes:[{type:'prototype',content,expectedRevision:run.baseRevision,acceptedPrototypeDigest:prototypeContentDigest(content)}],binding:{expectedRevision:run.bindingRevision,bindingsJson:serializeBindingsJson(bindings,[...directory.navOrder,...run.pages.filter(p=>!directory.bindings.some(b=>b.scopeId===p.scopeId)).map(p=>p.scopeId)])}},run);}}).catch(error=>{run.status=controller.signal.aborted?'cancelled':'failed';run.error=error instanceof Error?error.message:String(error);persist();}).finally(()=>{clearInterval(heartbeat);active.delete(id);if(!ownsCanvasExecution(getDb(),id,leaseOwner))return;releaseCanvasExecution(getDb(),id,leaseOwner);updateChatRun(id,{status:run.status==='saved'?'succeeded':run.status==='cancelled'?'cancelled':'failed',deliveryStatus:run.status==='saved'?'delivered':'delivery_failed',failureMessage:run.error||''});});
 return {run,done};
}

export function subscribeCanvasRun(id:string,listener:(run:CanvasRun)=>void){const entry=active.get(id);entry?.listeners.add(listener);return()=>entry?.listeners.delete(listener);}

export function assertCanvasResumeRevisions(run:CanvasRun,prototypeRevision:number,bindingRevision:number){
 if(prototypeRevision!==run.baseRevision||bindingRevision!==run.bindingRevision)throw Error('正式原型或影响范围在停止后已有变化。草稿已保留，请先核对最新内容，避免覆盖其它修改。');
}
export function resumeCanvasRun(userId:string,projectId:string,id:string){
 const record=readCanvasRun(projectId,id);if(!record)throw Error('未找到待继续的草稿');
 if(record.userId!==userId)throw Error('只能继续自己的生成任务');
 const run=record.run;if(run.status==='saved'||run.pages.every(page=>page.status==='saved'))throw Error('这批页面已经全部保存，无需继续生成');if(!['failed','cancelled'].includes(run.status)||active.has(id))throw Error('当前任务不能重复继续');
 if(getDb().prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND status IN ('queued','running') LIMIT 1").get(projectId))throw Error('请等待当前任务结束再继续');
 const prototype=getDocument(projectId,'prototype')!;const binding=getDb().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId) as any;
 assertCanvasResumeRevisions(run,prototype.revision,binding?.revision||0);
 const root=path.join(PROJECTS_DIR,projectId,'.canvas-workspaces',id),file=path.join(root,'recovery.json');let recovery:CanvasRecovery;
 if(fs.existsSync(file))recovery=JSON.parse(fs.readFileSync(file,'utf8'));
 else{
  // Recover batches made before durable input snapshots were introduced.
  const taskForAgent=new Map<string,string>();
  for(const page of [...run.pages.filter(page=>page.status==='ready'),...run.pages]){if(taskForAgent.has(page.agent))continue;try{const task=fs.readFileSync(path.join(root,page.id,'TASK.md'),'utf8');if(task)taskForAgent.set(page.agent,task);}catch{}}
  const tasks=[...taskForAgent.values()];
  if(!tasks.some(Boolean))throw Error('上轮执行上下文不可读取，已有页面草稿仍保留，请重新选择 Skill 后继续');
  recovery={baseHtml:prototype.content,reference:recoverLegacyCanvasReference(tasks,prototypeCanvasContext(projectId,run.threadId||'')),skills:Object.fromEntries(run.pages.map((page,i)=>[page.agent,(taskForAgent.get(page.agent)||tasks[0])?.match(/本轮完整原型 Skill（[^）]*）：([\s\S]*?)\n本轮(?:新增页面。|修改已有页面：)/)?.[1]||'遵循上轮已确认的页面风格与业务上下文'])),directory:parseBindingsJson(binding?.bindings_json||'[]'),imagePaths:[]};
 }
 if(!fs.existsSync(file)){fs.mkdirSync(root,{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(recovery),{mode:0o600});fs.renameSync(file+'.tmp',file);}
 for(const image of recovery.imagePaths)if(!fs.existsSync(image))throw Error('上轮参考图片暂不可读取，草稿已保留，请恢复参考图片后继续');
 for(const page of run.pages)recoverLegacyLayoutDraft(page);
 run.resumeCount=(run.resumeCount||0)+1;run.concurrency=1;run.status='running';run.error=undefined;run.updatedAt=Math.max(Date.now(),run.updatedAt+1);
 for(const page of run.pages)if(!['ready','saved'].includes(page.status)){page.status='queued';page.renderMode='html';page.error=undefined;}
 return launchCanvasRun(run,userId,recovery);
}

/** Every page TASK repeats the same shared reference. Recover it once, never N times. */
export function recoverLegacyCanvasReference(tasks:string[],fallback:string){
 const task=tasks.find(Boolean)||'';
 const reference=task.match(/只读业务参考：([\s\S]*?)\n生成完整自包含的 HTML\/CSS\/JS/)?.[1];
 return reference||fallback;
}
