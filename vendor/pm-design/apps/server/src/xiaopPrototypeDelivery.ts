import {sealPrototypeSource} from './prototypeAcceptedContent.js';
import {createHash} from 'node:crypto';
import {nanoid} from 'nanoid';
import {getDb,nowIso} from './db.js';
import {getMemberRole} from './auth.js';
import {getActiveTeamId} from './teams.js';
import {seedProjectFormsFromUser} from './userFlowForms.js';
import {ensureProjectChatThread} from './chatThreads.js';
import {ensureProjectDocuments,getDocument,writeProjectDocumentMirror} from './documents.js';
import {commitLocalDocumentMutation} from './documentMutation.js';
import {parseBindingsJson,serializeBindingsJson,type ScopeBinding} from './scopeBindings.js';
import {prototypeHtmlDocuments,writeHtmlDocuments,type PrototypeHtmlDocument} from '../../shared/prototypeHtmlDocuments.js';
import {parsePrototypePages} from '../../shared/prototypePages.js';
import {validateXiaopConversationDraft} from './xiaopDraft.js';
import type {PrototypeDelivery,PrototypeDeliveryResult} from '../../shared/xiaopDelivery.js';
export type {PrototypeDelivery,PrototypeDeliveryResult} from '../../shared/xiaopDelivery.js';
const fail=(message:string,status=400)=>Object.assign(new Error(message),{status});
const id=(v:unknown)=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
function tables(){const db=getDb();db.exec(`CREATE TABLE IF NOT EXISTS xiaop_delivery_receipts(user_id TEXT NOT NULL,request_id TEXT NOT NULL,digest TEXT NOT NULL,result_json TEXT NOT NULL,PRIMARY KEY(user_id,request_id));CREATE TABLE IF NOT EXISTS xiaop_new_project_targets(user_id TEXT NOT NULL,document_id TEXT NOT NULL,project_id TEXT NOT NULL,PRIMARY KEY(user_id,document_id));CREATE TABLE IF NOT EXISTS xiaop_conversation_projects(user_id TEXT NOT NULL,conversation_id TEXT NOT NULL,project_id TEXT NOT NULL,PRIMARY KEY(user_id,conversation_id));`);return db;}
function checkedProject(userId:string,projectId:string,write=true){
 const row=getDb().prepare('SELECT id,name FROM projects WHERE id=?').get(projectId) as {id:string;name:string}|undefined;
 if(!row)throw fail('当前项目已不存在，请明确新建项目或选择其他项目',410);
 const role=getMemberRole(projectId,userId);
 if(!role||write&&!['owner','editor'].includes(role))throw fail('没有当前项目的编辑权限',403);
 return row;
}
export function xiaopConversationProject(userId:string,conversationId:string){
 const row=tables().prepare('SELECT project_id AS id FROM xiaop_conversation_projects WHERE user_id=? AND conversation_id=?').get(userId,conversationId) as {id:string}|undefined;
 return row?checkedProject(userId,row.id,false):null;
}
function roots(html:string){return parsePrototypePages(html).pages.filter(p=>p.root&&p.kind==='screen'&&p.id&&!p.auto);}
function asDocument(html:string,documentId:string,title:string,layout='web-app'):PrototypeHtmlDocument{
 const pages=roots(html),surfaceId=pages[0]?.id||'xiaop-page-'+documentId;
 return {id:documentId,html,surfaceId,aliases:pages.slice(1).map(p=>p.id),title:pages[0]?.title||title,platform:pages[0]?.platform||(layout==='mobile'?'mobile':'web')};
}
/** Project, prototype, directory and replay receipt commit together. Authored HTML stays in independent files. */
export function deliverXiaopPrototype(userId:string,input:PrototypeDelivery):PrototypeDeliveryResult{
 if(!id(input.requestId)||!id(input.conversationId)||!id(input.documentId)||input.projectId!==undefined&&!id(input.projectId))throw fail('原型保存标识无效');
 if(input.createNew!==undefined&&typeof input.createNew!=='boolean')throw fail('新建项目参数无效');
 const invalid=validateXiaopConversationDraft('prototype',input.content);if(invalid)throw fail(invalid);
 if(input.layout!==undefined&&!['web-app','mobile','component'].includes(input.layout))throw fail('原型端类型无效');
 const name=typeof input.name==='string'?input.name.trim().slice(0,100):'';if(!name)throw fail('项目名称不能为空');
 const db=tables(),identity=[input.conversationId,input.documentId,input.content,input.createNew===true,input.operation||'create',name,input.projectName||''];
 const digest=hash(JSON.stringify(input.layout?[...identity,input.layout]:identity));
 let mirror:{id:string;content:string;revision:number}|undefined;
 const result=db.transaction(()=>{
  const receipt=db.prepare('SELECT digest,result_json FROM xiaop_delivery_receipts WHERE user_id=? AND request_id=?').get(userId,input.requestId) as {digest:string;result_json:string}|undefined;
  if(receipt){if(receipt.digest!==digest)throw fail('同一保存请求的内容发生变化，请重新生成保存标识',409);const saved=JSON.parse(receipt.result_json) as PrototypeDeliveryResult;checkedProject(userId,saved.project.id);if(input.projectId&&!input.createNew&&input.projectId!==saved.project.id)throw fail('保存目标已变化',409);return {...saved,alreadySaved:true};}
  const newTarget=input.createNew?db.prepare('SELECT project_id AS id FROM xiaop_new_project_targets WHERE user_id=? AND document_id=?').get(userId,input.documentId) as {id:string}|undefined:undefined;
  const linked=input.createNew?null:xiaopConversationProject(userId,input.conversationId);
  if(linked&&input.projectId&&linked.id!==input.projectId)throw fail('当前会话已切换项目，请刷新后再保存；未修改任何项目',409);
  let project=input.createNew?(newTarget?checkedProject(userId,newTarget.id):null):linked|| (input.projectId?checkedProject(userId,input.projectId):null);
  if(!project){
   const projectId=nanoid(),at=nowIso(),teamId=getActiveTeamId(userId),projectName=typeof input.projectName==='string'&&input.projectName.trim()?input.projectName.trim().slice(0,100):name;
   db.prepare("INSERT INTO projects(id,name,description,created_by,created_at,updated_at,project_kind,team_id) VALUES(?,?,?,?,?,?,'project',?)").run(projectId,projectName,String(input.description||name).slice(0,20000),userId,at,at,teamId);
   db.prepare("INSERT INTO project_members(project_id,user_id,role,created_at) VALUES(?,?,'owner',?)").run(projectId,userId,at);
   ensureProjectDocuments(projectId,userId,{projectKind:'project'});seedProjectFormsFromUser(projectId,userId);ensureProjectChatThread({projectId,createdBy:userId},db);project={id:projectId,name:projectName};
  }
  checkedProject(userId,project.id);
  const current=getDocument(project.id,'prototype');if(!current)throw fail('项目原型文档不存在',404);
  if(input.expectedRevision!==undefined&&current.revision!==input.expectedRevision)throw fail('生成期间项目原型已更新，已保留新版本，请重新读取后再修改',409);
  const bindingRow=db.prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(project.id) as {bindings_json:string;revision:number}|undefined;
  const previous=parseBindingsJson(bindingRow?.bindings_json||'[]');
  let documents=prototypeHtmlDocuments(current.content)||(/<html\b/i.test(current.content)?[asDocument(current.content,'legacy-'+project.id,project.name,previous.bindings.some(v=>v.platform==='mobile')&&!previous.bindings.some(v=>v.platform==='web')?'mobile':'web-app')]:[]);
  let target=documents.find(d=>d.id===input.documentId);
  if(!target&&input.operation==='modify'&&db.prepare("SELECT 1 FROM xiaop_delivery_receipts WHERE user_id=? AND json_extract(result_json,'$.documentId')=? AND json_extract(result_json,'$.project.id')<>? LIMIT 1").get(userId,input.documentId,project.id))throw fail('该原型属于其他项目，不能覆盖当前项目',409);
  if(!target&&input.operation==='modify'&&documents.length){
   const nextIds=new Set(roots(input.content).map(p=>p.id));
   const matches=documents.filter(d=>[d.surfaceId,...(d.aliases||[])].some(v=>nextIds.has(v)));
   target=matches.length===1?matches[0]:documents.length===1?documents[0]:undefined;
   if(!target)throw fail('无法确定要修改的原型文件，请指明当前项目中的页面');
  }
  const candidate=asDocument(input.content,target?.id||input.documentId,name,input.layout||(target?.platform==='mobile'?'mobile':'web-app'));
  const candidateIds=new Set([candidate.surfaceId,...(candidate.aliases||[])]);
  if(target){
   if(input.expectedRevision===undefined)throw fail('修改已有原型前必须读取当前版本，已保留项目原内容',409);
   for(const page of roots(target.html))if(!candidateIds.has(page.id))throw fail('修改结果缺少原页面“'+page.title+'”，已阻止覆盖当前项目');
   // A synthetic single-page storage identity remains stable across edits.
   if(!roots(target.html).length&&!roots(candidate.html).length)candidate.surfaceId=target.surfaceId;
  }
  const otherDocuments=documents.filter(d=>d!==target);
  for(const d of otherDocuments)for(const surfaceId of [d.surfaceId,...(d.aliases||[])])if(candidateIds.has(surfaceId))throw fail('新增原型与已有页面标识重复，当前项目未修改');
  documents=target?documents.map(d=>d===target?candidate:d):[...documents,candidate];
  const bindings:ScopeBinding[]=[...previous.bindings],scopes:{id:string;title:string}[]=[];
  for(const d of [candidate]){
   const pages=roots(d.html),ids=[d.surfaceId,...(d.aliases||[])];
   for(const [i,surfaceId] of ids.entries()){
    const page=pages.find(p=>p.id===surfaceId);let binding=bindings.find(b=>b.surfaceId===surfaceId);
    if(!binding&&target&&previous.bindings.length&&roots(target.html).some(p=>p.id===surfaceId))continue;
    if(!binding){binding={scopeId:'xiaop-'+hash(project.id+d.id+surfaceId).slice(0,24),surfaceId,title:page?.scope||page?.title||d.title||name,surfaceKind:'screen',manual:true,source:'manual',directoryConfirmed:true,platform:(page?.platform||d.platform)==='mobile'?'mobile':'web',prototypeMode:'ai',blocks:[]};bindings.push(binding);}
    if(d===candidate)scopes.push({id:binding.scopeId,title:binding.title});
   }
  }
  const navOrder=[...previous.navOrder,...bindings.map(b=>b.scopeId).filter(scopeId=>!previous.navOrder.includes(scopeId))];
  const content=sealPrototypeSource(writeHtmlDocuments(documents));
  const committed=commitLocalDocumentMutation({projectId:project.id,userId,writes:[{type:'prototype',content,expectedRevision:current.revision}],binding:{bindingsJson:serializeBindingsJson(bindings,navOrder),expectedRevision:bindingRow?.revision||0},writeMirrors:false});
  const revision=committed.documents[0].revision;
  const saved:PrototypeDeliveryResult={project,scopes,revision,documentId:input.documentId};
  if(input.createNew)db.prepare('INSERT OR IGNORE INTO xiaop_new_project_targets(user_id,document_id,project_id) VALUES(?,?,?)').run(userId,input.documentId,project.id);
  db.prepare('INSERT INTO xiaop_delivery_receipts(user_id,request_id,digest,result_json) VALUES(?,?,?,?)').run(userId,input.requestId,digest,JSON.stringify(saved));
  db.prepare('INSERT INTO xiaop_conversation_projects(user_id,conversation_id,project_id) VALUES(?,?,?) ON CONFLICT(user_id,conversation_id) DO UPDATE SET project_id=excluded.project_id').run(userId,input.conversationId,project.id);
  mirror={id:project.id,content:committed.documents[0].content,revision};return saved;
 }).immediate();
 if(mirror)try{writeProjectDocumentMirror(mirror.id,'prototype',mirror.content,{revision:mirror.revision,actorId:userId,reason:'xiaop-auto-delivery'});}catch(error){console.warn('[xiaop-auto-delivery] project mirror write failed');}
 return result;
}
