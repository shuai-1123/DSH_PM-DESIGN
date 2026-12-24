import {recordChatContinuation,existingChatContinuation,readChatContinuationHistory} from '../../../shared/chatContinuationContext.js';
import {MAX_DOCUMENT_REQUEST_BYTES} from '../../../desktop/src/contentLimits.cjs';
import {readSnapshotBindings,installSnapshotWriteGuard} from '../snapshotPayload.js';
import {updateControl} from './updateControl.js';
import {seedStorageInitialScope,repairBlankMiniScopes} from "./initialScope.js";
import {createStorageCommandVerifier} from './managementAuth.js';
import {OssStorage} from "./ossStorage.js";
import type {OssTransport} from "./ossTransport.js";
import {registerStorageSkills} from './skillTemplates.js';
import {registerStorageStyles} from './styleTemplates.js';
import {StorageOperations} from './operations.js';
import {pagination,pageInfo,likeValue} from './pagination.js';
import {coalesceAuthorization} from './authorization.js';
import {registerStorageLibrary} from './prototypeLibrary.js';
/** Independent data plane. No imports from the PM Design application or skills. */
import express, {type Request, type Response, type NextFunction} from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes, randomUUID, createHash, createHmac, timingSafeEqual, createCipheriv, createDecipheriv} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

type Identity = {user:{id:string;username:string;displayName:string;edition:string};role:string;team:{id:string;name:string;ownerId:string};server:{serverId:string};members?:Array<{id:string;username:string;displayName:string;role:string}>};
type Binding = {teamId:string;teamName:string;ownerId:string;platformBase:string;serverId:string;secret:string};
type DataRequest = Request & {identity:Identity;projectRole?:string};
type Options = {dataDir:string;pairingKey:string;platformBase:string;platformFetch?:typeof fetch;viewerDir?:string;ossTransport?:OssTransport;sharedDeployment?:boolean};
const now=()=>new Date().toISOString();
const id=()=>randomUUID().replaceAll('-','');
const validId=(value:unknown)=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value);
const equal=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
const hmac=(secret:string,value:string)=>createHmac('sha256',secret).update(value).digest('hex');
const fail=(status:number,message:string):never=>{throw Object.assign(new Error(message),{status});};
const docTypes=['requirements','prd','prototype'];

export function createStorageApp(options:Options){
 if(options.pairingKey.length<32)throw new Error('部署配对密钥至少需要 32 位');
 const platform=new URL(options.platformBase);
 if(platform.protocol!=='https:'||platform.username||platform.password||platform.pathname!=='/'||platform.search||platform.hash)throw new Error('平台地址必须是 HTTPS 根地址');
 const platformBase=platform.origin;
 fs.mkdirSync(options.dataDir,{recursive:true,mode:0o700});
 const db=new DatabaseSync(path.join(options.dataDir,'pm-design.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL; PRAGMA busy_timeout=8000;');
 if(db.prepare("SELECT name FROM sqlite_master WHERE name='projects'").get()&&!db.prepare("SELECT name FROM sqlite_master WHERE name='storage_meta'").get()){
  db.close();throw new Error('检测到旧版完整服务数据库，请先备份并迁移到独立存储服务，不能直接覆盖旧目录');
 }
 db.exec(`
 CREATE TABLE IF NOT EXISTS storage_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,username TEXT NOT NULL,display_name TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,project_kind TEXT NOT NULL DEFAULT 'project');
 CREATE TABLE IF NOT EXISTS project_members(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,user_id TEXT NOT NULL,role TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(project_id,user_id));
 CREATE TABLE IF NOT EXISTS documents(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,type TEXT NOT NULL,content TEXT NOT NULL DEFAULT '',revision INTEGER NOT NULL DEFAULT 0,updated_by TEXT,updated_at TEXT NOT NULL,PRIMARY KEY(project_id,type));
 CREATE TABLE IF NOT EXISTS document_origins(project_id TEXT NOT NULL,type TEXT NOT NULL,origin TEXT NOT NULL,PRIMARY KEY(project_id,type),FOREIGN KEY(project_id,type) REFERENCES documents(project_id,type) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS scope_bindings(project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,bindings_json TEXT NOT NULL DEFAULT '{}',revision INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS attachments(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,filename TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,storage_path TEXT NOT NULL,extracted_text TEXT NOT NULL DEFAULT '',kind TEXT NOT NULL DEFAULT 'file',created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS activities(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,user_id TEXT NOT NULL,action TEXT NOT NULL,detail TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS chat_threads(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,scope_id TEXT NOT NULL DEFAULT '',scope_title TEXT NOT NULL DEFAULT '',title TEXT NOT NULL,agent TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS chat_messages(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,thread_id TEXT NOT NULL DEFAULT '',role TEXT NOT NULL,content TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS versions(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,label TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_at TEXT NOT NULL,snapshot_json TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS project_snapshots(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,created_at TEXT NOT NULL,reason TEXT NOT NULL,snapshot_json TEXT NOT NULL,content_hash TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS presence(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,user_id TEXT NOT NULL,last_seen_at TEXT NOT NULL,current_view TEXT NOT NULL,PRIMARY KEY(project_id,user_id));
 CREATE TABLE IF NOT EXISTS requirement_pool(id TEXT PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS project_state(project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,has_prototype INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS snapshot_state(project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,revision_key TEXT NOT NULL);
 INSERT OR IGNORE INTO project_state(project_id,has_prototype) SELECT p.id,EXISTS(SELECT 1 FROM documents d WHERE d.project_id=p.id AND d.type='prototype' AND length(trim(d.content))>0) FROM projects p WHERE NOT EXISTS(SELECT 1 FROM project_state s WHERE s.project_id=p.id);
 CREATE INDEX IF NOT EXISTS projects_updated_idx ON projects(updated_at DESC,id);
 CREATE INDEX IF NOT EXISTS versions_project_time_idx ON versions(project_id,created_at DESC);
 CREATE INDEX IF NOT EXISTS snapshots_project_idx ON project_snapshots(project_id);
 CREATE INDEX IF NOT EXISTS attachments_project_idx ON attachments(project_id,kind,created_at DESC);
 CREATE INDEX IF NOT EXISTS messages_project_thread_idx ON chat_messages(project_id,thread_id,created_at);
 CREATE INDEX IF NOT EXISTS threads_project_scope_idx ON chat_threads(project_id,scope_id,created_at);
 CREATE INDEX IF NOT EXISTS activities_project_time_idx ON activities(project_id,created_at DESC);

 `);
 installSnapshotWriteGuard(db);
 const operations=new StorageOperations(options.dataDir,db,{includeRuntimeConfig:!options.sharedDeployment});
 const query=(sql:string,...params:any[])=>db.prepare(sql).get(...params) as any;
 const rows=(sql:string,...params:any[])=>db.prepare(sql).all(...params) as any[];
 const run=(sql:string,...params:any[])=>db.prepare(sql).run(...params);
 const tx=<T>(fn:()=>T)=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 const keyFile=path.join(options.dataDir,'storage-signing.key');
 if(!fs.existsSync(keyFile))fs.writeFileSync(keyFile,randomBytes(32),{mode:0o600,flag:'wx'});
 const key=fs.readFileSync(keyFile);if(key.length!==32)throw new Error('存储签名密钥文件无效');
 function seal(value:Binding){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);return Buffer.concat([iv,c.update(JSON.stringify(value)),c.final(),c.getAuthTag()]).toString('base64');}
 function binding():Binding|null{const row=query("SELECT value FROM storage_meta WHERE key='binding'");if(!row)return null;const b=Buffer.from(row.value,'base64'),d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString());}
 if(process.env.PM_DESIGN_UPDATE_TRIAL==='1'){
  if((query('PRAGMA quick_check(1)') as any)?.quick_check!=='ok')throw new Error('升级后的数据库完整性检查失败');
  const probe=path.join(options.dataDir,'.update-probe');try{fs.writeFileSync(probe,'ready',{mode:0o600});if(fs.readFileSync(probe,'utf8')!=='ready')throw new Error('升级后数据目录不可读写');}finally{fs.rmSync(probe,{force:true});}
 }
 const oss=new OssStorage(db,options.dataDir,key,binding,options.ossTransport);
 const app=express();app.use((_req,res,next)=>{const started=performance.now();res.once('finish',()=>operations.record(performance.now()-started));next();});app.disable('x-powered-by');app.use(cors({exposedHeaders:['X-PM-Storage-Sync']}));app.use(express.json({limit:MAX_DOCUMENT_REQUEST_BYTES}));
 app.use((_req,res,next)=>{if(oss.enabled)res.set('X-PM-Storage-Sync',oss.hasPending?'pending':'synced');next();});
 app.use((_req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next();});
 app.get('/api/health',(_req,res)=>res.json({ok:true,name:'PM Design Team Storage',version:process.env.PM_DESIGN_RELEASE_VERSION||'1.6.0',releaseSequence:Number(process.env.PM_DESIGN_RELEASE_SEQUENCE||0),updateTrial:process.env.PM_DESIGN_UPDATE_TRIAL==='1',deploymentMode:oss.enabled?oss.status().provider:'local',capabilities:['documents','attachments','revisions','team-auth','prototype-library','pagination','storage-policy','automatic-backup','style-templates','skill-templates','aliyun-oss','tencent-cos','storage-config-management']}));
 app.use((_req,res,next)=>{if(process.env.PM_DESIGN_UPDATE_TRIAL==='1'){res.set('Retry-After','15');res.status(503).json({error:'团队服务正在更新，请稍后重试'});return;}next();});
 app.post('/api/team-server/pair',(req,res)=>{
  if(typeof req.body?.pairingKey!=='string'||!equal(options.pairingKey,req.body.pairingKey))fail(403,'部署配对密钥无效');
  const b=req.body;if(b.platformBase!==platformBase||!validId(b.teamId)||!validId(b.ownerId)||typeof b.teamName!=='string'||!b.teamName.trim())fail(400,'配对信息或平台地址无效');
  const value=tx(()=>{const old=binding();if(old){if(old.teamId!==b.teamId||old.ownerId!==b.ownerId||old.platformBase!==b.platformBase)fail(409,'该服务器已绑定其他团队');return old;}
   if(query('SELECT id FROM projects LIMIT 1'))fail(409,'首次配对需要空白数据库');
   const result:Binding={teamId:b.teamId,teamName:b.teamName.slice(0,200),ownerId:b.ownerId,platformBase,serverId:randomBytes(24).toString('hex'),secret:randomBytes(48).toString('hex')};
   run("INSERT INTO storage_meta(key,value) VALUES('binding',?)",seal(result));return result;
  });res.json(value);
 });
 app.post('/api/team-server/status',(req,res,next)=>{const b=binding(),challenge=req.body?.challenge;
  if(!b||typeof challenge!=='string'||challenge.length>128||!equal(hmac(b.secret,'status:'+challenge),String(req.body?.proof||'')))fail(403,'团队服务器验证失败');
  // Verify both SQLite and the mounted filesystem, rather than reporting only process liveness.
  tx(()=>{run("INSERT OR REPLACE INTO storage_meta(key,value) VALUES('probe',?)",challenge);if(query("SELECT value FROM storage_meta WHERE key='probe'").value!==challenge)throw new Error('数据库读写检测失败');run("DELETE FROM storage_meta WHERE key='probe'");});
  const probe=path.join(options.dataDir,'.probe-'+id());try{fs.writeFileSync(probe,challenge,{mode:0o600});if(fs.readFileSync(probe,'utf8')!==challenge)throw new Error('文件读写检测失败');}finally{fs.rmSync(probe,{force:true});}
  const ready=()=>res.json({teamId:b!.teamId,serverId:b!.serverId,ready:true,signature:hmac(b!.secret,'ready:'+challenge)});
  if(oss.enabled){void oss.checkConnection().then(ready).catch(()=>next(Object.assign(new Error('OSS 读写检测失败，请团长检查存储配置与服务器网络'),{status:503})));return;}ready();
 });

 const verifyStorageCommand=createStorageCommandVerifier();
 app.post('/api/team-server/storage-config',async(req,res,next)=>{
  let command:ReturnType<ReturnType<typeof createStorageCommandVerifier>>;
  try{const b=binding();if(!b)throw new Error('服务器尚未配对');command=verifyStorageCommand(b,req.body);}
  catch{res.status(403).json({error:'存储配置授权无效或已过期'});return;}
  try{
   if(command.action==='status')res.json(oss.status());
   else if(command.action==='test'){await oss.probe(command.body);res.json({ok:true});}
   else if(command.action==='configure')res.status(202).json(await oss.configure(command.body));
   else {if(!oss.enabled)throw Object.assign(new Error('请先配置 OSS'),{status:400});void oss.flush().catch(()=>{});res.status(202).json(oss.status());}
  }catch(error){
   const e=error as any;
   console.error('[team-storage] storage management failure',JSON.stringify({action:command.action,name:e?.name,code:e?.code,status:e?.status,location:String(e?.stack||'').split('\n').slice(1,3).join(' ')}));
   next(error);
  }
 });

 // Direct domain viewer: holder of a project URL may read its latest data; no publish/copy step.
 const viewerProject=(projectId:string)=>{if(!validId(projectId))fail(404,'需求不存在');const project=query('SELECT id,name,description FROM projects WHERE id=?',projectId);if(!project)fail(404,'需求不存在或已删除');return project;};
 app.get('/api/viewer/projects',(req,res)=>{const p=pagination(req.query),filter=p.q?" WHERE name LIKE ? ESCAPE '\\'":'',params=p.q?[likeValue(p.q)]:[];const total=query('SELECT COUNT(*) AS n FROM projects'+filter,...params).n;res.json({projects:rows('SELECT id,name FROM projects'+filter+' ORDER BY created_at ASC,id ASC LIMIT ? OFFSET ?',...params,p.pageSize,p.offset),pagination:pageInfo(p.page,p.pageSize,total)});});
 app.get('/api/viewer/projects/:projectId',(req,res)=>{
  const project=viewerProject(req.params.projectId);
  const rewrite=(content:string)=>content.replace(/(?:https?:\/\/[^/\s)"']+)?\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file(?:\?[^\s)"'<>]*)?/gi,(_whole,attachmentId)=>`/api/viewer/projects/${project.id}/attachments/${attachmentId}/file?teamId=${encodeURIComponent(binding()!.teamId)}`);
  const documents=Object.fromEntries(rows('SELECT type,content,revision,updated_at AS updatedAt FROM documents WHERE project_id=?',project.id).filter(d=>docTypes.includes(d.type)).map(d=>[d.type,{content:rewrite(d.content),revision:d.revision,updatedAt:d.updatedAt}]));
  for(const type of docTypes)if(!documents[type])documents[type]={content:'',revision:0};
  const row=query('SELECT bindings_json FROM scope_bindings WHERE project_id=?',project.id),scope=row?JSON.parse(row.bindings_json):{};
  res.json({project,documents,bindings:Array.isArray(scope)?scope:scope.bindings||[],navOrder:scope.navOrder||[],projectFiles:rows("SELECT id,filename,mime,size,kind,created_at AS createdAt FROM attachments WHERE project_id=? AND kind='file' ORDER BY created_at DESC",project.id)});
 });
 app.get('/api/viewer/projects/:projectId/attachments/:attachmentId/file',(req,res,next)=>{
  const project=viewerProject(req.params.projectId);
  const row=query('SELECT filename,mime,storage_path FROM attachments WHERE project_id=? AND id=?',project.id,req.params.attachmentId);if(!row)fail(404,'附件不存在');
  const file=path.join(options.dataDir,'projects',project.id,'attachments',path.basename(row.storage_path));
  const send=(cached:string)=>{const inline=req.query.download!=='1'&&/^image\/(png|jpeg|gif|webp|avif)$/.test(row.mime);res.set('Content-Type',inline?row.mime:'application/octet-stream');res.set('Content-Disposition',`${inline?'inline':'attachment'}; filename*=UTF-8''${encodeURIComponent(row.filename)}`);res.sendFile(cached);};
  if(!fs.existsSync(file)){void oss.cachedAttachment(project.id,path.basename(row.storage_path)).then(send).catch(next);return;}send(file);
 });
 if(options.viewerDir){
  app.use('/viewer-assets',express.static(path.join(options.viewerDir,'viewer-assets'),{dotfiles:'deny',index:false}));
  app.get(['/','/index.html','/view/:projectId'],(_req,res)=>res.sendFile(path.join(options.viewerDir!,'index.html')));
 }
 // No account registration, skill execution, code generation or application administration exists here.
 app.use(['/api/auth/register','/api/auth/login','/api/admin','/api/teams','/api/team-invites','/api/system-skills','/api/agents'],(_req,_res)=>fail(403,'此服务仅存储团队数据，账号和 AI 操作请通过 PM Design'));
 const validateMembership=coalesceAuthorization(async(token:string,includeMembers:boolean)=>{
  const response=await(options.platformFetch||fetch)(platformBase+'/api/team-server/authorize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,includeMembers}),redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)fail(401,'团队成员资格已失效');return await response.json() as Identity;
 });
 app.use(async(req,res,next)=>{try{
  const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):typeof req.query.token==='string'?req.query.token:'';
  const b=binding();if(!b||!token)fail(401,'请先登录团队账号');
  const claims=jwt.verify(token,b!.secret,{algorithms:['HS256'],issuer:b!.platformBase,audience:b!.serverId}) as jwt.JwtPayload;
  if(claims.purpose!=='team-data'||claims.sid!==b!.serverId||claims.tid!==b!.teamId||!validId(claims.sub))fail(401,'无效的团队会话');
  const identity=await validateMembership(token,req.path.includes('/members'));
  if(identity.team?.id!==b!.teamId||identity.team.ownerId!==b!.ownerId||identity.user?.id!==claims.sub||identity.user.edition!=='team'||identity.server?.serverId!==b!.serverId||!['owner','admin','member'].includes(identity.role))fail(401,'团队成员资格已失效');
  const changed=[...(identity.members||[]),identity.user].filter(u=>{if(!validId(u.id))return false;const previous=query('SELECT username,display_name FROM users WHERE id=?',u.id);return !previous||previous.username!==u.username||previous.display_name!==u.displayName;});
  if(changed.length)tx(()=>{for(const u of changed)run('INSERT INTO users(id,username,display_name) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name',u.id,u.username,u.displayName);});
  (req as DataRequest).identity=identity;next();
 }catch{res.status(401).json({error:'团队会话已过期、成员资格被移除或账号服务不可用'});}});
 app.get('/api/auth/me',(req,res)=>res.json({user:{...(req as DataRequest).identity.user,accountRole:'user'}}));
 const identity=(req:Request)=>(req as DataRequest).identity;
 const projectRole=(req:Request,projectId:string)=>{
  if(!validId(projectId)||!query('SELECT id FROM projects WHERE id=?',projectId))fail(404,'项目不存在');
  return query('SELECT role FROM project_members WHERE project_id=? AND user_id=?',projectId,identity(req).user.id)?.role||'editor';
 };
 const requireProject=(...allowed:string[])=>(req:Request,_res:Response,next:NextFunction)=>{const role=projectRole(req,req.params.projectId);if(!allowed.includes(role))fail(403,'没有操作此项目的权限');(req as DataRequest).projectRole=role;next();};
 const read=requireProject('owner','editor','viewer'),write=requireProject('owner','editor');
 app.use(oss.middleware);
 app.use((req,res,next)=>{
  if(!['POST','PUT','PATCH'].includes(req.method)||req.path.startsWith('/api/storage/')){if(req.method==='DELETE')res.once('finish',()=>operations.invalidate());next();return;}
  void operations.checkWrite(Number(req.headers['content-length'])||0).then(()=>{res.once('finish',()=>{if(res.statusCode>=400)operations.invalidate();});next();}).catch(next);
 });
 const requireOwner=(req:Request,_res:Response,next:NextFunction)=>{if(identity(req).role!=='owner')return next(Object.assign(new Error('仅团长可管理存储和备份'),{status:403}));next();};
 oss.register(app,requireOwner);
 app.get('/api/storage/updates',requireOwner,(_req,res,next)=>{void updateControl('status').then(value=>res.json(value)).catch(next);});
 app.patch('/api/storage/updates/policy',requireOwner,(req,res,next)=>{void updateControl('policy',req.body).then(value=>res.json(value)).catch(next);});
 app.post('/api/storage/updates/check',requireOwner,(_req,res,next)=>{void updateControl('check').then(value=>res.status(202).json(value)).catch(next);});
 app.get('/api/storage/status',requireOwner,(_req,res,next)=>{void operations.status().then(value=>res.json(value)).catch(next);});
 app.patch('/api/storage/policy',requireOwner,(req,res)=>res.json({policy:operations.updatePolicy(req.body)}));
 app.post('/api/storage/backup',requireOwner,(_req,res)=>{void operations.backup().catch(()=>{});res.status(202).json({backup:{running:true}});});

 const directory=(projectId:string)=>path.join(options.dataDir,'projects',projectId);
 const document=(projectId:string,type:string)=>{const doc=query('SELECT project_id AS projectId,type,content,revision,updated_by AS updatedBy,updated_at AS updatedAt FROM documents WHERE project_id=? AND type=?',projectId,type);if(doc&&type==='requirements'&&query("SELECT 1 FROM document_origins WHERE project_id=? AND type=? AND origin='xiaop'",projectId,type))doc.origin='xiaop';return doc;};
 const bindings=(projectId:string)=>{const row=query('SELECT * FROM scope_bindings WHERE project_id=?',projectId),value=row?JSON.parse(row.bindings_json):{};return {revision:row?.revision||0,bindings:Array.isArray(value)?value:value.bindings||[],navOrder:value.navOrder||[],updatedAt:row?.updated_at||null};};
 function bindingInput(raw:any){if(!raw||!Array.isArray(raw.bindings)||!Array.isArray(raw.navOrder??[]))fail(400,'影响范围格式无效');return {bindings:raw.bindings,navOrder:raw.navOrder||[]};}
 const activity=(projectId:string,userId:string,action:string,detail='')=>run('INSERT INTO activities VALUES(?,?,?,?,?,?)',id(),projectId,userId,action,detail,now());
 function thread(projectId:string,userId:string,input:any={}){const t=now(),threadId=id();run('INSERT INTO chat_threads VALUES(?,?,?,?,?,?,?,?,?)',threadId,projectId,String(input.scopeId||''),String(input.scopeTitle||''),String(input.title||'需求对话'),String(input.agent||''),userId,t,t);return query('SELECT id,project_id AS projectId,scope_id AS scopeId,scope_title AS scopeTitle,title,agent,created_by AS createdBy,created_at AS createdAt,updated_at AS updatedAt FROM chat_threads WHERE id=?',threadId);}
 function createProject(req:Request,input:any){const name=String(input.name||'').trim(),description=String(input.description||'').trim(),kind=(input.projectKind||input.kind)==='mini'?'mini':'project';if(!name||name.length>200||(kind==='project'&&!description))fail(400,'请填写有效项目名称和需求描述');
  const projectId=id(),t=now(),userId=identity(req).user.id;run('INSERT INTO projects VALUES(?,?,?,?,?,?,?)',projectId,name,description,userId,t,t,kind);run('INSERT INTO project_members VALUES(?,?,?,?)',projectId,userId,'owner',t);
  for(const type of [...docTypes,'prd_review'])run('INSERT INTO documents VALUES(?,?,?,?,?,?)',projectId,type,'',0,userId,t);
  if(kind==='mini'){
   if(input.seedInitialScope!==false)seedStorageInitialScope(db,projectId,name,t);
   else run('INSERT INTO scope_bindings VALUES(?,?,0,?)',projectId,JSON.stringify({bindings:[],navOrder:[]}),t);
  }
  run('INSERT INTO project_state VALUES(?,0)',projectId);const initialThread=kind==='project'?thread(projectId,userId):null;activity(projectId,userId,'创建项目',name);return {id:projectId,name,description,projectKind:kind,initialThread};
 }
 function commit(req:Request,writes:any[],binding:any,dryRun=false){const projectId=req.params.projectId;
  if(!Array.isArray(writes)||(!writes.length&&!binding)||writes.length>3||new Set(writes.map(w=>w.type)).size!==writes.length)fail(400,'待保存文档无效');
  return tx(()=>{
   for(const w of writes){if(!docTypes.includes(w.type)||typeof w.content!=='string'||!Number.isInteger(w.revision))fail(400,'文档类型、内容或 revision 无效');const current=document(projectId,w.type);if(!current||current.revision!==w.revision)fail(409,'文档已被其他成员更新，请刷新后重试');}
   let bindingValue:any;if(binding){bindingValue=bindingInput(binding);if(!Number.isInteger(binding.revision)||binding.revision!==bindings(projectId).revision)fail(409,'影响范围已更新，请刷新后重试');}
   if(dryRun)return {ok:true,dryRun:true,documents:writes,bindingRevision:binding?bindings(projectId).revision:null};
   saveSnapshot(projectId,'before-save');
   const t=now(),userId=identity(req).user.id;
   const documents=writes.map(w=>{const current=document(projectId,w.type);if(current.content!==w.content)run('UPDATE documents SET content=?,revision=revision+1,updated_by=?,updated_at=? WHERE project_id=? AND type=?',w.content,userId,t,projectId,w.type);if(w.type==='requirements'&&w.origin==='xiaop')run("INSERT OR REPLACE INTO document_origins VALUES(?,?,'xiaop')",projectId,w.type);return {...document(projectId,w.type),unchanged:current.content===w.content};});
   const prototypeWrite=writes.find(w=>w.type==='prototype');if(prototypeWrite)run('INSERT INTO project_state VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET has_prototype=excluded.has_prototype',projectId,prototypeWrite.content.trim()?1:0);
   if(binding)run('INSERT INTO scope_bindings VALUES(?,?,?,?) ON CONFLICT(project_id) DO UPDATE SET bindings_json=excluded.bindings_json,revision=excluded.revision,updated_at=excluded.updated_at',projectId,JSON.stringify(bindingValue),binding.revision+1,t);
   run('UPDATE projects SET updated_at=? WHERE id=?',t,projectId);saveSnapshot(projectId,'save');activity(projectId,userId,'保存文档');return {ok:true,documents,bindingRevision:binding?binding.revision+1:null};
  });
 }
 registerStorageSkills(app,db,identity,projectRole);
 registerStorageStyles(app,db);
 registerStorageLibrary(app,db,{projectRole,document,bindings,commit,identity});
 app.get('/api/projects',(req,res)=>{
  const p=pagination(req.query),filter=p.q?" WHERE (p.name LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\')":'',params=p.q?[likeValue(p.q),likeValue(p.q),likeValue(p.q)]:[];
  const total=query('SELECT COUNT(*) AS n FROM projects p LEFT JOIN users u ON u.id=p.created_by'+filter,...params).n;
  const projects=rows("SELECT p.id,p.name,p.description,p.project_kind AS projectKind,p.created_at AS createdAt,p.updated_at AS updatedAt,p.created_by AS createdById,u.display_name AS createdByName,(SELECT COUNT(*) FROM versions WHERE project_id=p.id) AS versionCount,(SELECT COUNT(*) FROM project_members WHERE project_id=p.id) AS memberCount,COALESCE((SELECT role FROM project_members WHERE project_id=p.id AND user_id=?),'editor') AS role,COALESCE((SELECT has_prototype FROM project_state s WHERE s.project_id=p.id),0) AS hasPrototype FROM projects p LEFT JOIN users u ON u.id=p.created_by"+filter+" ORDER BY p.updated_at DESC,p.id LIMIT ? OFFSET ?",identity(req).user.id,...params,p.pageSize,p.offset).map(value=>({...value,hasPrototype:Boolean(value.hasPrototype),members:rows('SELECT u.id,u.display_name AS displayName FROM project_members m JOIN users u ON u.id=m.user_id WHERE m.project_id=? LIMIT 6',value.id)}));
  const stats=query("SELECT COUNT(*) AS total,SUM(updated_at>=?) AS active,SUM(project_kind='mini') AS mini,SUM(COALESCE((SELECT has_prototype FROM project_state s WHERE s.project_id=projects.id),0)) AS prototypes FROM projects",new Date(Date.now()-7*86400000).toISOString());
  res.json({projects,pagination:pageInfo(p.page,p.pageSize,total),stats});
 });
 app.post('/api/projects',(req,res)=>res.status(201).json(tx(()=>createProject(req,req.body||{}))));
 app.get('/api/projects/:projectId',read,(req,res)=>{const project=query('SELECT id,name,description,project_kind AS projectKind,created_at AS createdAt,updated_at AS updatedAt FROM projects WHERE id=?',req.params.projectId);res.json({project,projectKind:project.projectKind,role:(req as DataRequest).projectRole,hasPrototype:Boolean(document(project.id,'prototype')?.content.trim())});});
 app.patch('/api/projects/:projectId',write,(req,res)=>{const name=String(req.body?.name||'').trim();if(!name||name.length>200)fail(400,'项目名称无效');run('UPDATE projects SET name=?,updated_at=? WHERE id=?',name,now(),req.params.projectId);res.json({project:{id:req.params.projectId,name}});});
 app.delete('/api/projects/:projectId',requireProject('owner'),(req,res)=>{run('DELETE FROM projects WHERE id=?',req.params.projectId);fs.rmSync(directory(req.params.projectId),{recursive:true,force:true});res.json({ok:true});});
 app.get('/api/projects/:projectId/documents/:type',read,(req,res)=>{if(!docTypes.includes(req.params.type))fail(400,'文档类型无效');res.json({document:document(req.params.projectId,req.params.type)});});
 app.put('/api/projects/:projectId/documents/:type',write,(req,res)=>res.json({document:commit(req,[{...req.body,type:req.params.type}],null).documents[0]}));
 app.post('/api/projects/:projectId/documents/mutation',write,(req,res)=>res.json(commit(req,req.body?.writes,req.body?.binding,req.body?.dryRun===true)));
 app.get('/api/projects/:projectId/prd-review',read,(req,res)=>res.json({document:document(req.params.projectId,'prd_review')}));
 app.put('/api/projects/:projectId/prd-review',write,(req,res)=>{if(typeof req.body?.content!=='string')fail(400,'评审内容无效');const current=document(req.params.projectId,'prd_review');if(req.body.revision!==undefined&&req.body.revision!==current.revision)fail(409,'评审已更新，请刷新后重试');run("UPDATE documents SET content=?,revision=revision+1,updated_by=?,updated_at=? WHERE project_id=? AND type='prd_review'",req.body.content,identity(req).user.id,now(),req.params.projectId);res.json({document:document(req.params.projectId,'prd_review')});});
 app.get('/api/projects/:projectId/scope-bindings',read,(req,res)=>res.json(bindings(req.params.projectId)));
 app.put('/api/projects/:projectId/scope-bindings',write,(req,res)=>{commit(req,[],req.body);res.json(bindings(req.params.projectId));});
 app.put('/api/projects/:projectId/scope-bindings/reorder',write,(req,res)=>{const b=req.body||{};const result=commit(req,[{type:'requirements',content:b.requirementsContent,revision:b.requirementsRevision},{type:'prd',content:b.prdContent,revision:b.prdRevision}],{bindings:b.bindings,navOrder:b.navOrder,revision:b.bindingsRevision});res.json({...bindings(req.params.projectId),documents:Object.fromEntries(result.documents.map(d=>[d.type,d]))});});
 app.get('/api/projects/:projectId/activities',read,(req,res)=>res.json({activities:rows('SELECT a.id,a.action,a.detail,a.created_at AS createdAt,u.display_name AS userName FROM activities a LEFT JOIN users u ON u.id=a.user_id WHERE project_id=? ORDER BY created_at DESC LIMIT 200',req.params.projectId)}));
 app.get('/api/projects/:projectId/members',read,(req,res)=>res.json({members:rows('SELECT u.id,u.username,u.display_name AS displayName,m.role,m.created_at AS joinedAt FROM project_members m JOIN users u ON u.id=m.user_id WHERE project_id=?',req.params.projectId)}));
 function assignMember(req:Request,userId:string){if(!(identity(req).members||[]).some(u=>u.id===userId))fail(400,'请先邀请该用户加入团队');const role=String(req.body?.role||'viewer');if(!['editor','viewer'].includes(role))fail(400,'角色无效');if(query("SELECT role FROM project_members WHERE project_id=? AND user_id=?",req.params.projectId,userId)?.role==='owner')fail(403,'不能更改项目所有者');run('INSERT INTO project_members VALUES(?,?,?,?) ON CONFLICT(project_id,user_id) DO UPDATE SET role=excluded.role',req.params.projectId,userId,role,now());}
 app.post('/api/projects/:projectId/members',requireProject('owner'),(req,res)=>{const u=(identity(req).members||[]).find(u=>u.username===req.body?.username||u.id===req.body?.userId);if(!u)fail(400,'该用户尚未加入团队');assignMember(req,u!.id);res.status(201).json({ok:true});});
 app.patch('/api/projects/:projectId/members/:userId',requireProject('owner'),(req,res)=>{assignMember(req,req.params.userId);res.json({ok:true});});
 app.delete('/api/projects/:projectId/members/:userId',requireProject('owner'),(req,res)=>{if(query('SELECT role FROM project_members WHERE project_id=? AND user_id=?',req.params.projectId,req.params.userId)?.role==='owner')fail(403,'不能移除项目所有者');run('DELETE FROM project_members WHERE project_id=? AND user_id=?',req.params.projectId,req.params.userId);res.json({ok:true});});
 app.get('/api/projects/:projectId/attachments',read,(req,res)=>res.json({attachments:rows("SELECT id,filename,mime,size,kind,created_at AS createdAt,length(extracted_text)>0 AS hasText FROM attachments WHERE project_id=? AND kind='file' ORDER BY created_at DESC",req.params.projectId)}));
 app.post('/api/projects/:projectId/attachments',write,(req,res)=>{const body=req.body||{};if(typeof body.filename!=='string'||typeof body.content!=='string')fail(400,'文件内容无效');const filename=path.basename(body.filename).replace(/[^\w.\u4e00-\u9fff()-]+/g,'_').slice(0,200)||'file';
  const bytes=body.binaryBase64?Buffer.from(body.content.replace(/^data:[^;]+;base64,/,''),'base64'):Buffer.from(body.content);if(bytes.length>8*1024*1024)fail(400,'附件请控制在 8MB 以内');
  const attachmentId=id(),storagePath=attachmentId+'_'+filename,dir=path.join(directory(req.params.projectId),'attachments'),mime=String(body.mime||'application/octet-stream').slice(0,120),kind=body.kind==='file'?'file':'media';fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,storagePath),bytes,{mode:0o600});try{run('INSERT INTO attachments VALUES(?,?,?,?,?,?,?,?,?)',attachmentId,req.params.projectId,filename,mime,bytes.length,storagePath,/^text\/|application\/json/.test(mime)?bytes.toString('utf8').slice(0,100000):'',kind,now());}catch(e){fs.rmSync(path.join(dir,storagePath),{force:true});throw e;}
  res.status(201).json({attachment:{id:attachmentId,filename,mime,size:bytes.length,kind,createdAt:now()}});
 });
 app.get('/api/projects/:projectId/attachments/:attachmentId/file',read,(req,res,next)=>{const row=query('SELECT * FROM attachments WHERE project_id=? AND id=?',req.params.projectId,req.params.attachmentId);if(!row)fail(404,'附件不存在');const file=path.join(directory(req.params.projectId),'attachments',path.basename(row.storage_path));if(!fs.existsSync(file)){void oss.cachedAttachment(req.params.projectId,path.basename(row.storage_path)).then(cached=>{res.set('Content-Type',row.mime);res.set('Content-Disposition',`attachment; filename*=UTF-8''${encodeURIComponent(row.filename)}`);res.sendFile(cached);}).catch(next);return;}res.set('Content-Type',row.mime);res.set('Content-Disposition',`attachment; filename*=UTF-8''${encodeURIComponent(row.filename)}`);res.sendFile(file);});
 app.delete('/api/projects/:projectId/attachments/:attachmentId',write,(req,res)=>{const row=query('SELECT storage_path FROM attachments WHERE project_id=? AND id=?',req.params.projectId,req.params.attachmentId);if(!row)fail(404,'附件不存在');run('DELETE FROM attachments WHERE id=?',req.params.attachmentId);fs.rmSync(path.join(directory(req.params.projectId),'attachments',path.basename(row.storage_path)),{force:true});res.json({ok:true});});
 app.get('/api/projects/:projectId/chat/threads',read,(req,res)=>res.json({threads:rows("SELECT id,project_id AS projectId,scope_id AS scopeId,scope_title AS scopeTitle,title,agent,created_by AS createdBy,created_at AS createdAt,updated_at AS updatedAt FROM chat_threads WHERE project_id=? AND (scope_id='' OR scope_id=?) ORDER BY created_at",req.params.projectId,String(req.query.scopeId||'')),hasLegacy:Boolean(query("SELECT id FROM chat_messages WHERE project_id=? AND thread_id='' LIMIT 1",req.params.projectId))}));
 app.post('/api/projects/:projectId/chat/threads',write,(req,res)=>{if(req.body?.freeChatContinuation===true){
  const projectId=req.params.projectId,sourceId=String(req.body?.sourceThreadId||''),key=String(req.body?.continuationKey||'').slice(0,200);
  if(!key)fail(400,'缺少续接请求标识');
  const source=sourceId==='legacy'?null:query('SELECT * FROM chat_threads WHERE project_id=? AND id=?',projectId,sourceId);
  if(!source&&sourceId!=='legacy')fail(404,'续接来源对话不存在');
  const existing=existingChatContinuation(db,projectId,sourceId,key);
  if(existing)return void res.json({thread:query('SELECT id,project_id AS projectId,scope_id AS scopeId,scope_title AS scopeTitle,title,agent FROM chat_threads WHERE id=?',existing)});
  const result=tx(()=>{const result=thread(projectId,identity(req).user.id,{scopeId:source?.scope_id||'',scopeTitle:source?.scope_title||'',agent:req.body?.agent||source?.agent||'',title:'续接对话'});recordChatContinuation(db,projectId,result.id,sourceId,key,String(req.body?.pendingMessage||''));return result;});
  return void res.json({thread:result});
 }if(!req.body?.projectLevel&&!bindings(req.params.projectId).bindings.some((b:any)=>b.scopeId===req.body?.scopeId))fail(400,'请先选择有效影响范围');res.json({thread:thread(req.params.projectId,identity(req).user.id,req.body)});});
 function threadId(req:Request,raw:unknown){const value=raw==='legacy'?'':String(raw||'');if(value&&!query('SELECT id FROM chat_threads WHERE project_id=? AND id=?',req.params.projectId,value))fail(404,'对话不存在');return value;}
 app.get('/api/projects/:projectId/chat/messages',read,(req,res)=>res.json({...(req.query.includeContinuation==='1'?{contextHistory:readChatContinuationHistory(db,req.params.projectId,threadId(req,req.query.threadId))}:{}),messages:rows('SELECT id,role,content,created_at AS createdAt FROM chat_messages WHERE project_id=? AND thread_id=? ORDER BY created_at,rowid',req.params.projectId,threadId(req,req.query.threadId)),documents:Object.fromEntries(docTypes.map(type=>[type,document(req.params.projectId,type)])),agent:''}));
 app.post('/api/projects/:projectId/chat/messages',write,(req,res)=>{const tid=threadId(req,req.body?.threadId),items=Array.isArray(req.body?.messages)?req.body.messages:[req.body];if(items.length>100)fail(400,'单次消息过多');const inserted=tx(()=>items.map((m:any)=>{if(!['user','assistant'].includes(m?.role)||typeof m.content!=='string')fail(400,'消息格式无效');const message={id:id(),role:m.role,createdAt:now()};run('INSERT INTO chat_messages VALUES(?,?,?,?,?,?)',message.id,req.params.projectId,tid,m.role,m.content,message.createdAt);return message;}));res.json({ok:true,inserted});});
 app.get('/api/projects/:projectId/chat/runs/active',read,(_req,res)=>res.json({run:null}));
 const snapshot=(projectId:string)=>{
  // A savepoint works both inside commit() and for standalone version recording.
  db.exec('SAVEPOINT snapshot_read');
  try {
   const docs=rows('SELECT type,content,revision FROM documents WHERE project_id=?',projectId);
   const row=query('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?',projectId);
   const captured=readSnapshotBindings(row?.bindings_json||'[]');
   const result={...Object.fromEntries(docTypes.map(type=>[type,docs.find(d=>d.type===type)?.content||''])),revisions:Object.fromEntries(docTypes.map(type=>[type,docs.find(d=>d.type===type)?.revision||0])),...captured,bindingsRevision:row?.revision||0};
   db.exec('RELEASE snapshot_read');return result;
  } catch(error) {db.exec('ROLLBACK TO snapshot_read');db.exec('RELEASE snapshot_read');throw error;}
 };
 const hashSnapshot=(value:any)=>createHash('sha256').update(JSON.stringify([value.requirements,value.prd,value.prototype,value.bindings,value.navOrder])).digest('hex').slice(0,32);
 function saveSnapshot(projectId:string,reason:string){
  const revisionKey=JSON.stringify(rows('SELECT type,revision FROM documents WHERE project_id=? ORDER BY type',projectId))+':'+(query('SELECT revision FROM scope_bindings WHERE project_id=?',projectId)?.revision||0);
  if(query('SELECT revision_key FROM snapshot_state WHERE project_id=?',projectId)?.revision_key===revisionKey)return;
  const value=snapshot(projectId),hash=hashSnapshot(value),last=query('SELECT content_hash FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT 1',projectId);
  if(last?.content_hash!==hash){run('INSERT INTO project_snapshots VALUES(?,?,?,?,?,?)',id(),projectId,now(),reason,JSON.stringify(value),hash);run('DELETE FROM project_snapshots WHERE project_id=? AND id NOT IN (SELECT id FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT ?)',projectId,projectId,operations.policy.snapshotRetention);}
  run('INSERT INTO snapshot_state VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET revision_key=excluded.revision_key',projectId,revisionKey);
 }

 app.get('/api/projects/:projectId/versions',read,(req,res)=>res.json({versions:rows('SELECT v.id,v.label,v.note,v.created_at AS createdAt,u.display_name AS createdByName FROM versions v LEFT JOIN users u ON u.id=v.created_by WHERE project_id=? ORDER BY created_at DESC',req.params.projectId)}));
 function pruneVersions(projectId:string){const limit=operations.policy.versionRetention;if(limit)run('DELETE FROM versions WHERE project_id=? AND id NOT IN (SELECT id FROM versions WHERE project_id=? ORDER BY created_at DESC,rowid DESC LIMIT ?)',projectId,projectId,limit);}
 app.get('/api/projects/:projectId/versions/compare/latest',read,(req,res)=>{const row=query('SELECT snapshot_json FROM versions WHERE project_id=? ORDER BY created_at DESC LIMIT 1',req.params.projectId);res.json({previous:row?{snapshot:JSON.parse(row.snapshot_json)}:null});});
 app.post('/api/projects/:projectId/versions/from-share',write,(req,res)=>{const versionId=id();run('INSERT INTO versions VALUES(?,?,?,?,?,?,?)',versionId,req.params.projectId,'版本 '+now(),' ',identity(req).user.id,now(),JSON.stringify(snapshot(req.params.projectId)));pruneVersions(req.params.projectId);res.status(201).json({ok:true,recorded:true,id:versionId});});
 app.get('/api/projects/:projectId/versions/source/history',read,(req,res)=>res.json({versions:rows('SELECT id,created_at AS createdAt FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT 100',req.params.projectId)}));
 app.get('/api/projects/:projectId/versions/:versionId',read,(req,res)=>{const row=query('SELECT id,label,note,created_at AS createdAt,snapshot_json FROM versions WHERE project_id=? AND id=?',req.params.projectId,req.params.versionId);if(!row)fail(404,'版本不存在');const {snapshot_json,...version}=row;res.json({version:{...version,snapshot:JSON.parse(snapshot_json),previous:null}});});
 app.get('/api/projects/:projectId/snapshots',read,(req,res)=>res.json({snapshots:rows('SELECT id,created_at AS createdAt,reason,content_hash AS contentHash FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT 80',req.params.projectId),currentContentHash:hashSnapshot(snapshot(req.params.projectId)),intervalMinutes:10}));
 app.post('/api/projects/:projectId/versions',write,(req,res)=>{const label=String(req.body?.label||'').trim();if(!label)fail(400,'请填写版本名称');const version={id:id(),label,note:String(req.body?.note||''),createdAt:now()};run('INSERT INTO versions VALUES(?,?,?,?,?,?,?)',version.id,req.params.projectId,label,version.note,identity(req).user.id,version.createdAt,JSON.stringify(snapshot(req.params.projectId)));pruneVersions(req.params.projectId);res.status(201).json(version);});
 app.get('/api/projects/:projectId/snapshots/:snapshotId',read,(req,res)=>{const row=query('SELECT id,created_at AS createdAt,reason,content_hash AS contentHash,snapshot_json FROM project_snapshots WHERE project_id=? AND id=?',req.params.projectId,req.params.snapshotId);if(!row)fail(404,'快照不存在');const {snapshot_json,...metadata}=row,value=JSON.parse(snapshot_json);if(req.query.preview==='1'){res.json({...metadata,summary:{requirements:value.requirements?.length||0,prd:value.prd?.length||0,prototype:value.prototype?.length||0}});return;}res.json({snapshot:{...metadata,snapshot:value}});});
 app.post('/api/projects/:projectId/snapshots/:snapshotId/restore',write,(req,res)=>{const row=query('SELECT snapshot_json FROM project_snapshots WHERE project_id=? AND id=?',req.params.projectId,req.params.snapshotId);if(!row)fail(404,'快照不存在');const value=JSON.parse(row.snapshot_json),result=commit(req,docTypes.map(type=>({type,content:String(value[type]||''),revision:document(req.params.projectId,type).revision})),{...value,revision:bindings(req.params.projectId).revision});res.json({...result,bindingsRevision:result.bindingRevision,bindings:value.bindings||[],navOrder:value.navOrder||[]});});
 const presence=(projectId:string)=>rows('SELECT u.id,u.username,u.display_name AS displayName,p.current_view AS currentView,p.last_seen_at AS lastSeenAt FROM presence p JOIN users u ON u.id=p.user_id WHERE project_id=? AND last_seen_at>=?',projectId,new Date(Date.now()-120000).toISOString());
 app.post('/api/projects/:projectId/presence/heartbeat',read,(req,res)=>{run('INSERT INTO presence VALUES(?,?,?,?) ON CONFLICT(project_id,user_id) DO UPDATE SET last_seen_at=excluded.last_seen_at,current_view=excluded.current_view',req.params.projectId,identity(req).user.id,now(),String(req.body?.currentView||''));res.json({ok:true});});
 app.get('/api/projects/:projectId/presence',read,(req,res)=>res.json({presence:presence(req.params.projectId)}));
 app.get('/api/projects/:projectId/presence/stream',read,(req,res)=>{res.set('Content-Type','text/event-stream');res.set('Connection','keep-alive');res.flushHeaders();res.write(`data: ${JSON.stringify({presence:presence(req.params.projectId)})}\n\n`);res.end();});
 // Persist the requirement queue as user data; never run generation or proprietary transformations.
 const poolItem=(row:any)=>({...JSON.parse(row.payload),id:row.id,revision:row.revision,createdAt:row.created_at});
 function poolInput(raw:any){if(typeof raw?.name!=='string'||!raw.name.trim()||raw.name.length>200||typeof raw.description!=='string')fail(400,'需求名称或描述无效');const result={...raw};delete result.id;delete result.revision;delete result.createdAt;delete result.projectId;return result;}
 app.get('/api/requirement-pool',(_req,res)=>res.json({items:rows('SELECT * FROM requirement_pool ORDER BY created_at DESC').map(row=>{const {screenshots,...item}=poolItem(row);return {...item,screenshotCount:Array.isArray(screenshots)?screenshots.length:0,canOpenProject:Boolean(item.projectId)};})}));
 app.get('/api/requirement-pool/:id/screenshots',(req,res)=>{const row=query('SELECT * FROM requirement_pool WHERE id=?',req.params.id);if(!row)fail(404,'需求不存在');res.json({screenshots:poolItem(row).screenshots||[],revision:row.revision});});
 app.post('/api/requirement-pool',(req,res)=>{const itemId=id();run('INSERT INTO requirement_pool VALUES(?,?,1,?,?)',itemId,JSON.stringify(poolInput(req.body)),identity(req).user.id,now());res.status(201).json({id:itemId});});
 app.put('/api/requirement-pool/:id',(req,res)=>{const row=query('SELECT * FROM requirement_pool WHERE id=?',req.params.id);if(!row||row.revision!==req.body?.revision)fail(409,'需求已更新或不存在');const previous=JSON.parse(row.payload),value={...previous,...poolInput(req.body)};run('UPDATE requirement_pool SET payload=?,revision=revision+1 WHERE id=?',JSON.stringify(value),row.id);res.json({ok:true});});
 app.patch('/api/requirement-pool/:id/:field',(req,res)=>{const fields:Record<string,string>={'priority':'priority','status':'status','planned-at':'plannedAt'},field=fields[req.params.field];if(!field||typeof req.body?.[field]!=='string')fail(400,'字段无效');const row=query('SELECT * FROM requirement_pool WHERE id=?',req.params.id);if(!row||row.revision!==req.body?.revision)fail(409,'需求已更新或不存在');run('UPDATE requirement_pool SET payload=?,revision=revision+1 WHERE id=?',JSON.stringify({...JSON.parse(row.payload),[field]:req.body[field]}),row.id);res.json({[field]:req.body[field],revision:row.revision+1});});
 app.delete('/api/requirement-pool/:id',(req,res)=>{if(!run('DELETE FROM requirement_pool WHERE id=? AND revision=?',req.params.id,req.body?.revision||0).changes)fail(409,'需求已更新或不存在');res.json({ok:true});});
 app.post('/api/requirement-pool/:id/create-project',(req,res)=>{const result=tx(()=>{const row=query('SELECT * FROM requirement_pool WHERE id=?',req.params.id);if(!row)fail(404,'需求不存在');const value=JSON.parse(row.payload);if(value.projectId){projectRole(req,value.projectId);return {id:value.projectId,created:false};}if(row.revision!==req.body?.revision)fail(409,'需求已更新');const project=createProject(req,{...value,...req.body});run('UPDATE requirement_pool SET payload=?,revision=revision+1 WHERE id=?',JSON.stringify({...value,projectId:project.id}),row.id);return {...project,created:true};});res.status(result.created?201:200).json(result);});
 repairBlankMiniScopes(db);
 oss.installTriggers();
 app.use((_req,res)=>res.status(404).json({error:'此独立服务仅提供数据读写接口；生成和高级编辑需由成员本机处理'}));
 app.use((error:any,_req:Request,res:Response,_next:NextFunction)=>res.status(error.status||(error.type==='entity.too.large'?413:500)).json({error:error.status||error.type==='entity.too.large'?error.message:'存储操作失败，请检查服务器日志'}));
 let closed=false,snapshotScan=false;
 const snapshotTimer=setInterval(()=>{if(snapshotScan||closed||process.env.PM_DESIGN_UPDATE_TRIAL==='1')return;snapshotScan=true;void(async()=>{let after='';while(!closed){const batch=rows('SELECT id FROM projects WHERE id>? ORDER BY id LIMIT 25',after);if(!batch.length)break;for(const row of batch){if(closed)return;saveSnapshot(row.id,'interval');await new Promise<void>(resolve=>setImmediate(resolve));}after=batch.at(-1).id;}})().catch(()=>console.error('[team-storage] snapshot failed')).finally(()=>{snapshotScan=false;});},10*60*1000);snapshotTimer.unref();
 return {app,
  bindingInfo:()=>{const b=binding();return b?{teamId:b.teamId,serverId:b.serverId}:null;},
  matchesStatus:(input:any)=>{const b=binding();return Boolean(b&&typeof input?.challenge==='string'&&input.challenge.length<=128&&equal(hmac(b.secret,'status:'+input.challenge),String(input.proof||'')));},
  hasViewerProject:(projectId:string)=>validId(projectId)&&Boolean(query('SELECT id FROM projects WHERE id=?',projectId)),
  close:()=>{closed=true;clearInterval(snapshotTimer);operations.close();oss.close();db.close();}};
}
