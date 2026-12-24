import {validatePoolScreenshots} from '../../../shared/requirementPoolScreenshots.js';
import {Router} from 'express';
import {nanoid} from 'nanoid';
import fs from 'node:fs';
import path from 'node:path';
import {authMiddleware,getMemberRole} from '../auth.js';
import {getDb,nowIso} from '../db.js';
import {getActiveTeamId} from '../teams.js';
import {ensureProjectDocuments} from '../documents.js';
import {ensureProjectChatThread} from '../chatThreads.js';
import {seedProjectFormsFromUser} from '../userFlowForms.js';
import {seedMiniProjectScope} from '../initialProjectScope.js';
import {addActivity} from '../activity.js';
import {PROJECTS_DIR} from '../config.js';
import {poolStatuses,poolPriorities,validatePoolInput} from '../../../shared/requirementPool.js';
export const requirementPoolRouter=Router();
requirementPoolRouter.use(authMiddleware);
function table(){getDb().exec(`CREATE TABLE IF NOT EXISTS requirement_pool (
 id TEXT PRIMARY KEY,team_id TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,
 requester TEXT NOT NULL,requestedAt TEXT NOT NULL,priority TEXT NOT NULL,plannedAt TEXT NOT NULL,
 sourceUrl TEXT NOT NULL,status TEXT NOT NULL,projectId TEXT REFERENCES projects(id) ON DELETE SET NULL,
 revision INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS idx_requirement_pool_team ON requirement_pool(team_id);`);
 if(!(getDb().prepare('PRAGMA table_info(requirement_pool)').all() as {name:string}[]).some(c=>c.name==='screenshots'))getDb().exec("ALTER TABLE requirement_pool ADD COLUMN screenshots TEXT NOT NULL DEFAULT '[]'");
 if(!(getDb().prepare('PRAGMA table_info(requirement_pool)').all() as {name:string}[]).some(c=>c.name==='work_logs'))getDb().exec("ALTER TABLE requirement_pool ADD COLUMN work_logs TEXT NOT NULL DEFAULT '[]'");
}
function screenshotJson(value:unknown){
 const images=validatePoolScreenshots(value);
 for(const image of images){
  const [header,base64]=image.dataUrl.split(','),bytes=Buffer.from(base64,'base64');
  const valid=header.includes('image/png')?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):header.includes('image/jpeg')?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
  if(!valid)throw new Error('截图内容与图片格式不匹配');
 }
 return JSON.stringify(images);
}
requirementPoolRouter.use((_req,_res,next)=>{table();next();});
requirementPoolRouter.get('/',(req,res)=>{
 const items=getDb().prepare(`SELECT r.work_logs,r.id,r.name,r.description,r.requester,r.requestedAt,r.priority,r.plannedAt,r.sourceUrl,r.status,r.projectId,r.revision,json_array_length(r.screenshots) AS screenshotCount,r.created_at AS createdAt,(SELECT project_kind FROM projects p WHERE p.id=r.projectId) AS projectKind,EXISTS(SELECT 1 FROM documents d WHERE d.project_id=r.projectId AND d.type='prototype' AND length(trim(d.content))>0) AS hasPrototype,EXISTS(SELECT 1 FROM project_members m WHERE m.project_id=r.projectId AND m.user_id=?) AS canOpenProject FROM requirement_pool r WHERE team_id=? ORDER BY requestedAt DESC,id DESC`).all(req.user!.id,getActiveTeamId(req.user!.id));
 const sources=new Map<string,string>();if(getDb().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='requirement_collection_items'").get()){for(const source of getDb().prepare('SELECT pool_id,id FROM requirement_collection_items WHERE user_id=? AND pool_id IS NOT NULL ORDER BY created_at DESC').all(req.user!.id) as {pool_id:string;id:string}[])if(!sources.has(source.pool_id))sources.set(source.pool_id,source.id);}
 res.json({items:items.map(row=>{const {work_logs,...item}=row as Record<string,unknown>;return {...item,collectionSourceId:sources.get(String(item.id))||null,workLogs:JSON.parse(String(work_logs))};})});
});
requirementPoolRouter.get('/:id/screenshots',(req,res)=>{
 const item=getDb().prepare('SELECT screenshots,revision FROM requirement_pool WHERE id=? AND team_id=?').get(req.params.id,getActiveTeamId(req.user!.id)) as {screenshots:string;revision:number}|undefined;
 if(!item)return res.status(404).json({error:'需求池记录不存在'});
 res.set('Cache-Control','no-store').json({screenshots:JSON.parse(item.screenshots),revision:item.revision});
});
export function createRequirementPoolItem(userId:string,raw:unknown){
 table();const v=validatePoolInput(raw),screenshots=screenshotJson((raw as any)?.screenshots??[]),id=nanoid();getDb().prepare(`INSERT INTO requirement_pool(id,team_id,name,description,requester,requestedAt,priority,plannedAt,sourceUrl,status,created_by,created_at,screenshots,work_logs) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,getActiveTeamId(userId),v.name,v.description,v.requester,v.requestedAt,v.priority,v.plannedAt,v.sourceUrl,v.status,userId,nowIso(),screenshots,JSON.stringify(v.workLogs??[]));return id;
}
requirementPoolRouter.post('/', (req,res)=>{
 try{const v=validatePoolInput(req.body),screenshots=screenshotJson(req.body.screenshots??[]),id=nanoid();getDb().prepare(`INSERT INTO requirement_pool(id,team_id,name,description,requester,requestedAt,priority,plannedAt,sourceUrl,status,created_by,created_at,screenshots,work_logs) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,getActiveTeamId(req.user!.id),v.name,v.description,v.requester,v.requestedAt,v.priority,v.plannedAt,v.sourceUrl,v.status,req.user!.id,nowIso(),screenshots,JSON.stringify(v.workLogs??[]));res.status(201).json({id});}
 catch(e){res.status(400).json({error:(e as Error).message});}
});
requirementPoolRouter.put('/:id',(req,res)=>{
 try{const v=validatePoolInput(req.body);const screenshots=req.body.screenshots===undefined?null:screenshotJson(req.body.screenshots);const result=getDb().prepare(`UPDATE requirement_pool SET name=?,description=?,requester=?,requestedAt=?,priority=?,plannedAt=?,sourceUrl=?,status=?,screenshots=COALESCE(?,screenshots),work_logs=COALESCE(?,work_logs),revision=revision+1 WHERE id=? AND team_id=? AND revision=?`).run(v.name,v.description,v.requester,v.requestedAt,v.priority,v.plannedAt,v.sourceUrl,v.status,screenshots,v.workLogs===undefined?null:JSON.stringify(v.workLogs),req.params.id,getActiveTeamId(req.user!.id),Number(req.body.revision)||0);
 if(!result.changes)return res.status(409).json({error:'需求已更新或不存在，请刷新后重试'});res.json({ok:true});}catch(e){res.status(400).json({error:(e as Error).message});}
});
requirementPoolRouter.patch('/:id/priority',(req,res)=>{
 const {priority,revision}=req.body??{};
 if(!poolPriorities.includes(priority)||!Number.isInteger(revision)||revision<1)return res.status(400).json({error:'优先级或版本无效'});
 const result=getDb().prepare('UPDATE requirement_pool SET priority=?,revision=revision+1 WHERE id=? AND team_id=? AND revision=?').run(priority,req.params.id,getActiveTeamId(req.user!.id),revision);
 if(!result.changes)return res.status(409).json({error:'需求已更新或不存在，请刷新后重试'});
 res.json({priority,revision:revision+1});
});
requirementPoolRouter.patch('/:id/planned-at',(req,res)=>{
 const {plannedAt,revision}=req.body??{};
 if(typeof plannedAt!=='string'||(plannedAt!==''&&!Number.isFinite(Date.parse(plannedAt)))||!Number.isInteger(revision)||revision<1)return res.status(400).json({error:'计划时间或版本无效'});
 const normalized=plannedAt?new Date(plannedAt).toISOString():'';
 const result=getDb().prepare('UPDATE requirement_pool SET plannedAt=?,revision=revision+1 WHERE id=? AND team_id=? AND revision=?').run(normalized,req.params.id,getActiveTeamId(req.user!.id),revision);
 if(!result.changes)return res.status(409).json({error:'需求已更新或不存在，请刷新后重试'});
 res.json({plannedAt:normalized,revision:revision+1});
});
requirementPoolRouter.patch('/:id/status',(req,res)=>{
 const {status,revision}=req.body??{};
 if(!poolStatuses.includes(status)||!Number.isInteger(revision)||revision<1)return res.status(400).json({error:'需求状态或版本无效'});
 const result=getDb().prepare('UPDATE requirement_pool SET status=?,revision=revision+1 WHERE id=? AND team_id=? AND revision=?').run(status,req.params.id,getActiveTeamId(req.user!.id),revision);
 if(!result.changes)return res.status(409).json({error:'需求已更新或不存在，请刷新后重试'});
 res.json({status,revision:revision+1});
});
requirementPoolRouter.delete('/:id',(req,res)=>{
 const result=getDb().prepare('DELETE FROM requirement_pool WHERE id=? AND team_id=? AND revision=?').run(req.params.id,getActiveTeamId(req.user!.id),Number(req.body?.revision)||0);
 if(!result.changes)return res.status(409).json({error:'需求已更新或不存在，请刷新后重试'});res.json({ok:true});
});
requirementPoolRouter.post('/:id/create-project',(req,res)=>{
 const db=getDb(),userId=req.user!.id,teamId=getActiveTeamId(userId);
 try{
 const result=db.transaction(()=>{
 const item=db.prepare('SELECT * FROM requirement_pool WHERE id=? AND team_id=?').get(req.params.id,teamId) as any;
 if(!item)throw new Error('需求池记录不存在');
 if(item.projectId){const member=getMemberRole(item.projectId,userId);if(!member)throw new Error('需求已创建，请联系需求成员获取访问权限');const project=db.prepare("SELECT name,project_kind AS projectKind,EXISTS(SELECT 1 FROM documents d WHERE d.project_id=projects.id AND d.type='prototype' AND length(trim(d.content))>0) AS hasPrototype FROM projects WHERE id=?").get(item.projectId) as any;return {id:item.projectId,created:false,...project};}
 if(item.revision!==req.body?.revision)throw new Error('需求已更新，请刷新后创建');
 const projectKind=req.body?.projectKind??'project';
 if(!['project','mini'].includes(projectKind))throw new Error('需求类型无效');
 const name=req.body?.name??item.name,description=req.body?.description??item.description;
 if(typeof name!=='string'||!name.trim()||name.length>200)throw new Error('请填写有效需求名称');
 if(typeof description!=='string'||description.length>20000||(projectKind==='project'&&!description.trim()))throw new Error('请填写有效需求描述');
 const id=nanoid(),t=nowIso();
 db.prepare(`INSERT INTO projects(id,name,description,created_by,created_at,updated_at,project_kind,team_id) VALUES(?,?,?,?,?,?,?,?)`).run(id,name.trim(),description.trim(),userId,t,t,projectKind,teamId);
 db.prepare(`INSERT INTO project_members(project_id,user_id,role,created_at) VALUES(?,?,'owner',?)`).run(id,userId,t);
 if(projectKind==='project')ensureProjectChatThread({projectId:id,createdBy:userId},db);
 if(projectKind==='mini')seedMiniProjectScope(id,name,db);
 ensureProjectDocuments(id,userId,{projectKind});
 seedProjectFormsFromUser(id,userId);
 addActivity(id,userId,'创建项目',`从需求池创建：${item.name}`);
 db.prepare("UPDATE requirement_pool SET projectId=?,revision=revision+1 WHERE id=? AND team_id=?").run(id,item.id,teamId);
 return {id,created:true,name:name.trim(),projectKind};
 })();
 fs.mkdirSync(path.join(PROJECTS_DIR,result.id),{recursive:true});
 res.status(result.created?201:200).json(result);
 }catch(e){res.status(409).json({error:(e as Error).message});}
});
