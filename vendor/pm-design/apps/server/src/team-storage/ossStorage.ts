import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import type {DatabaseSync} from 'node:sqlite';
import type {Express,Request,Response,NextFunction} from 'express';
import {ossRequest,validateOssConfig,type OssConfig,type OssTransport} from './ossTransport.js';
type Binding={teamId:string;serverId:string};
type Pending={table_name:string;row_key:string;payload:string;deleted:number;sequence:number};
const businessTables=new Set(['users','projects','project_members','documents','scope_bindings','attachments','activities','chat_threads','chat_messages','versions','project_snapshots','requirement_pool','library_folders','library_items','style_templates','skill_templates','external_skills']);
const fail=(status:number,message:string):never=>{throw Object.assign(new Error(message),{status});};
/** SQLite remains the query index/cache. A durable outbox records every business mutation
 * in the same transaction, and a successful HTTP write waits for OSS persistence.
 * Credentials and server signing/binding secrets never enter the object export. */
export class OssStorage{
 private config:OssConfig|null=null;private file:string;private tables:string[]=[];
 private running:Promise<void>|null=null;private configuring=false;private closed=false;
 private timer:ReturnType<typeof setInterval>;
 constructor(private db:DatabaseSync,private dataDir:string,private key:Buffer,private binding:()=>Binding|null,private transport:OssTransport=ossRequest){
  this.file=path.join(dataDir,'oss-config.enc');
  if(fs.existsSync(this.file)){
   const bytes=fs.readFileSync(this.file),cipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));cipher.setAuthTag(bytes.subarray(-16));
   this.config=validateOssConfig(JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString()));
  }
  db.exec(`CREATE TABLE IF NOT EXISTS oss_state(key TEXT PRIMARY KEY,value TEXT NOT NULL);
   INSERT OR IGNORE INTO oss_state VALUES('sequence','0');
   CREATE TABLE IF NOT EXISTS oss_outbox(table_name TEXT NOT NULL,row_key TEXT NOT NULL,payload TEXT NOT NULL,deleted INTEGER NOT NULL,sequence INTEGER NOT NULL,PRIMARY KEY(table_name,row_key));
   CREATE INDEX IF NOT EXISTS oss_outbox_sequence ON oss_outbox(sequence);`);
  this.timer=setInterval(()=>{if(this.enabled&&!this.configuring)void this.flush().catch(()=>{});},15000);this.timer.unref();
 }
 private get(name:string){return (this.db.prepare('SELECT value FROM oss_state WHERE key=?').get(name) as any)?.value||'';}
 private set(name:string,value:string){this.db.prepare('INSERT INTO oss_state VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(name,value);}
 private root(config=this.config!){const b=this.binding();if(!b)fail(409,'请先配对团队服务器');return `${config.prefix}/teams/${b!.teamId}/servers/${b!.serverId}`;}
 private encrypt(config:OssConfig){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.key,iv);return Buffer.concat([iv,cipher.update(JSON.stringify(config)),cipher.final(),cipher.getAuthTag()]);}
 private persist(config:OssConfig){const temp=this.file+'.tmp';fs.writeFileSync(temp,this.encrypt(config),{mode:0o600});fs.renameSync(temp,this.file);}
 get enabled(){return Boolean(this.config&&this.get("enabled")==="1");}
 get hasPending(){return Boolean(this.db.prepare("SELECT 1 FROM oss_outbox LIMIT 1").get()||this.get("lastError")||this.get("initial")=="1");}
 status(){const c=this.config;if(!c)return {provider:'local',configured:false,pending:0,supportedProviders:['local','oss','cos']};const {accessKeySecret,...safe}=c;
  return {...safe,provider:this.enabled?(c.provider||'oss'):'local',storedProvider:c.provider||'oss',supportedProviders:['local','oss','cos'],configured:this.enabled,hasSecret:Boolean(accessKeySecret),pending:this.enabled?(this.db.prepare('SELECT COUNT(*) AS n FROM oss_outbox').get() as any).n:0,syncing:Boolean(this.running),initialSync:this.get('initial')==='1',lastSyncedAt:this.get('lastSyncedAt')||null,lastError:this.get('lastError')||'',objectPrefix:this.root()};
 }
 /** Attach after all business schemas are registered, including library/styles/skills. */
 installTriggers(){
  this.tables=(this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as any[]).map(row=>row.name).filter(name=>businessTables.has(name));
  for(const table of this.tables){
   const columns=this.db.prepare(`PRAGMA table_info("${table}")`).all() as any[],primary=columns.filter(c=>c.pk).sort((a,b)=>a.pk-b.pk);
   if(!primary.length)throw new Error('OSS export needs a primary key: '+table);
   for(const operation of ['INSERT','UPDATE','DELETE']){
    const alias=operation==='DELETE'?'OLD':'NEW',rowKey=`json_array(${primary.map(c=>`${alias}."${c.name}"`).join(',')})`,payload=`json_object(${columns.map(c=>`'${c.name}',${alias}."${c.name}"`).join(',')})`;
    this.db.exec(`DROP TRIGGER IF EXISTS "oss_${table}_${operation.toLowerCase()}"; CREATE TRIGGER "oss_${table}_${operation.toLowerCase()}" AFTER ${operation} ON "${table}" WHEN EXISTS(SELECT 1 FROM oss_state WHERE key='tracking' AND value='1') BEGIN
     UPDATE oss_state SET value=CAST(value AS INTEGER)+1 WHERE key='sequence';
     INSERT INTO oss_outbox VALUES('${table}',${rowKey},${payload},${operation==='DELETE'?1:0},(SELECT CAST(value AS INTEGER) FROM oss_state WHERE key='sequence'))
     ON CONFLICT(table_name,row_key) DO UPDATE SET payload=excluded.payload,deleted=excluded.deleted,sequence=excluded.sequence;
    END;`);
   }
  }
  if(this.config)this.set('tracking','1');
  if(this.enabled)void this.flush().catch(()=>{});
 }
 private seed(){
  this.db.exec('BEGIN IMMEDIATE');
  try{
   this.set('enabled','1');this.set('tracking','1');this.set('initial','1');
   for(const table of this.tables){
    const columns=this.db.prepare(`PRAGMA table_info("${table}")`).all() as any[],primary=columns.filter(c=>c.pk).sort((a,b)=>a.pk-b.pk);
    this.db.exec("UPDATE oss_state SET value=CAST(value AS INTEGER)+1 WHERE key='sequence'");
    this.db.exec(`INSERT INTO oss_outbox SELECT '${table}',json_array(${primary.map(c=>`"${c.name}"`).join(',')}),json_object(${columns.map(c=>`'${c.name}',"${c.name}"`).join(',')}),0,(SELECT CAST(value AS INTEGER) FROM oss_state WHERE key='sequence') FROM "${table}" WHERE 1
     ON CONFLICT(table_name,row_key) DO UPDATE SET payload=excluded.payload,deleted=0,sequence=excluded.sequence;`);
   }
   this.db.exec('COMMIT');
  }catch(error){this.db.exec('ROLLBACK');throw error;}
 }
 async probe(input:any){const candidate=validateOssConfig(input,this.config);const root=this.root(candidate),object=root+'/connection-tests/'+randomBytes(16).toString('hex')+'.json',body=Buffer.from(JSON.stringify({test:true,nonce:randomBytes(16).toString('hex')}));
  await this.transport(candidate,object,'PUT',body);
  try{if(!(await this.transport(candidate,object,'GET')).equals(body))throw Object.assign(new Error('对象存储读回校验失败'),{status:502});}
  catch(error){await this.transport(candidate,object,'DELETE').catch(()=>{});throw error;}
  await this.transport(candidate,object,'DELETE');return candidate;
 }
 async checkConnection(){if(this.enabled)await this.probe(this.config);}
 async disable(){
  if(this.configuring||this.running||this.enabled&&this.hasPending)fail(409,'对象存储尚有同步任务，请先完成同步再切换部署模式');
  this.set('enabled','0');this.set('initial','0');this.set('lastError','');return this.status();
 }
 async configure(input:any){
  if(input?.provider==='local')return this.disable();
  if(input?.provider!==undefined&&!['oss','cos'].includes(input.provider))fail(400,'请选择服务器本地存储、阿里云 OSS 或腾讯云 COS');
  if(this.configuring||this.running)fail(409,'对象存储正在检测或同步，请稍后再保存配置');
  this.configuring=true;
  try{
   const candidate=await this.probe(input);
   // Preserve missing caches from the old bucket before selecting a new target.
   if(this.config)for(const row of this.db.prepare("SELECT project_id,storage_path FROM attachments").all() as any[]){if(!fs.existsSync(path.join(this.dataDir,"projects",row.project_id,"attachments",path.basename(row.storage_path))))await this.cachedAttachment(row.project_id,path.basename(row.storage_path));}
   const old=this.config,previous=fs.existsSync(this.file)?fs.readFileSync(this.file):null;
   try{this.persist(candidate);this.config=candidate;this.seed();this.set('lastError','');}
   catch(error){this.config=old;if(previous)fs.writeFileSync(this.file,previous,{mode:0o600});else fs.rmSync(this.file,{force:true});throw error;}
   // Initial migration can be large. Return progress immediately, then block new writes
   // until the initial snapshot has reached OSS; reads continue from the index.
   void this.flush().catch(()=>{});return this.status();
  }finally{this.configuring=false;}
 }
 private fileKey(row:any){if(!/^[A-Za-z0-9_-]{1,128}$/.test(row.project_id)||typeof row.storage_path!=='string'||path.basename(row.storage_path)!==row.storage_path)throw new Error('OSS 附件路径无效');return `files/${row.project_id}/${row.storage_path}`;}
 private async upload(row:Pending,config:OssConfig){
  const root=this.root(config),record=JSON.parse(row.payload);
  if(row.table_name==='attachments'){
   const object=root+'/'+this.fileKey(record);
   if(row.deleted)await this.transport(config,object,'DELETE');
   else await this.transport(config,object,'PUT',await fsp.readFile(path.join(this.dataDir,'projects',record.project_id,'attachments',record.storage_path)));
  }
  const object=`${root}/tables/${row.table_name}/${createHash('sha256').update(row.row_key).digest('hex')}.json`;
  await this.transport(config,object,'PUT',Buffer.from(JSON.stringify({format:'pm-team-oss-row-v1',table:row.table_name,primaryKey:JSON.parse(row.row_key),deleted:Boolean(row.deleted),record:row.deleted?null:record,updatedAt:new Date().toISOString()})));
 }
 flush():Promise<void>{
  if(this.closed||!this.enabled||process.env.PM_DESIGN_UPDATE_TRIAL==='1')return Promise.resolve();
  if(this.running)return this.running.then(()=>this.flush());
  if(!this.db.prepare("SELECT 1 FROM oss_outbox LIMIT 1").get()&&this.get("initial")!=="1"&&!this.get("lastError"))return Promise.resolve();
  const config=this.config!,barrier=Number(this.get('sequence'));
  this.running=(async()=>{
   try{
    for(;;){
     if(this.closed)return;
     const batch=this.db.prepare('SELECT * FROM oss_outbox WHERE sequence<=? ORDER BY sequence LIMIT 2').all(barrier) as Pending[];
     if(!batch.length)break;
     // Two bounded workers; wait for both even on failure so a later flush cannot
     // race an older in-flight PUT to the same object.
     const results=await Promise.allSettled(batch.map(async row=>{
      try{await this.upload(row,config);}catch(error){
       if(this.closed)return;
       const latest=this.db.prepare('SELECT sequence FROM oss_outbox WHERE table_name=? AND row_key=?').get(row.table_name,row.row_key) as any;
       if(latest&&latest.sequence!==row.sequence)return;
       throw error;
      }
      if(this.closed)return;
      this.db.prepare('DELETE FROM oss_outbox WHERE table_name=? AND row_key=? AND sequence=?').run(row.table_name,row.row_key,row.sequence);
     }));
     const failed=results.find(result=>result.status==='rejected');
     if(failed?.status==='rejected')throw failed.reason;
    }
    if(this.closed)return;
    await this.transport(config,this.root(config)+'/workspace.json','PUT',Buffer.from(JSON.stringify({format:'pm-team-oss-v1',teamId:this.binding()!.teamId,serverId:this.binding()!.serverId,tables:this.tables,updatedAt:new Date().toISOString()})));
    if(this.closed)return;
    this.set('lastSyncedAt',new Date().toISOString());this.set('lastError','');
    if(!(this.db.prepare('SELECT 1 FROM oss_outbox LIMIT 1').get()))this.set('initial','0');
   }catch(error){if(!this.closed)this.set('lastError',error instanceof Error?error.message:'对象存储同步失败');throw error;}
  })().finally(()=>{this.running=null;});return this.running;
 }
 /** Restore a missing cached attachment without exposing a public or presigned OSS URL. */
 async cachedAttachment(projectId:string,storagePath:string){
  const file=path.join(this.dataDir,'projects',projectId,'attachments',storagePath);
  if(fs.existsSync(file))return file;
  if(!this.enabled)fail(404,'附件文件不存在');
  const object=this.root()+'/'+this.fileKey({project_id:projectId,storage_path:storagePath});
  const body=await this.transport(this.config!,object,'GET');await fsp.mkdir(path.dirname(file),{recursive:true});
  const temporary=file+'.'+randomBytes(6).toString('hex')+'.tmp';await fsp.writeFile(temporary,body,{mode:0o600});await fsp.rename(temporary,file);return file;
 }
 middleware=(req:Request,res:Response,next:NextFunction)=>{
  if(!this.enabled||!['POST','PUT','PATCH','DELETE'].includes(req.method)||req.path.startsWith('/api/storage/')||req.path.includes('/presence'))return next();
  if(this.configuring||this.get('initial')==='1')return next(Object.assign(new Error('对象存储首次同步或配置检测尚未完成，请稍后再保存'),{status:503}));
  const original=res.json.bind(res);let pending=false;
  res.json=((body:any)=>{
   if(pending||res.statusCode>=400)return original(body);
   pending=true;void this.flush().then(()=>{if(!res.destroyed){res.set("X-PM-Storage-Sync","synced");original(body);}}).catch(()=>{
    if(!res.destroyed){res.status(503);original({error:'已暂存到团队服务器，但对象存储同步尚未完成；请保留编辑内容，联系团长重试对象存储同步后刷新，勿重复提交',code:'OSS_SYNC_PENDING',savedLocally:true});}
   });return res;
  }) as typeof res.json;next();
 };
 register(app:Express,owner:(req:Request,res:Response,next:NextFunction)=>void){
  const route='/api/storage/oss';
  app.get(route,owner,(_req,res)=>res.json(this.status()));
  app.post(route+'/test',owner,(req,res,next)=>{void this.probe(req.body).then(()=>res.json({ok:true})).catch(error=>next(Object.assign(error,{status:error.status||502})));});
  app.put(route,owner,(req,res,next)=>{void this.configure(req.body).then(value=>res.status(202).json(value)).catch(error=>next(Object.assign(error,{status:error.status||502})));});
  app.post(route+'/sync',owner,(_req,res,next)=>{if(!this.enabled)return next(Object.assign(new Error('请先配置对象存储'),{status:400}));void this.flush().catch(()=>{});res.status(202).json(this.status());});
 }
 close(){this.closed=true;clearInterval(this.timer);}
}
