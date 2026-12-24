import {lookup} from 'node:dns/promises';
import {request as httpsRequest} from 'node:https';
import {isIP} from 'node:net';
import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes} from 'node:crypto';
import {getDb,nowIso} from './db.js';
import {JWT_SECRET} from './config.js';

export type StorageConfig={provider:'oss'|'cos'|'s3';endpoint:string;bucket:string;region:string;prefix:string;accessKeyId:string;accessKeySecret:string;pathStyle:boolean};
const key=createHash('sha256').update(`team-storage:${JWT_SECRET}`).digest();
function encrypt(value:StorageConfig){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);return Buffer.concat([iv,cipher.update(JSON.stringify(value)),cipher.final(),cipher.getAuthTag()]).toString('base64');}
function decrypt(value:string):StorageConfig{const b=Buffer.from(value,'base64'),d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString());}
export function migrateTeamObjectStorage(){const db=getDb();db.exec(`CREATE TABLE IF NOT EXISTS team_object_storage(team_id TEXT PRIMARY KEY,config TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,synced_revision INTEGER NOT NULL DEFAULT 0,last_synced_at TEXT,last_error TEXT,updated_at TEXT NOT NULL,FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE);`);
 // SQLite triggers keep the upload queue durable across crashes and catch AI/background writes too.
 const tables=db.prepare("SELECT name FROM pragma_table_list WHERE schema='main' AND type='table' AND name NOT LIKE 'sqlite_%'").all() as {name:string}[];
 for(const {name} of tables){if(!/^[a-z_]+$/.test(name)||['team_object_storage','team_data_servers','team_server_deployment'].includes(name))continue;const cols=db.prepare(`PRAGMA table_info("${name}")`).all() as {name:string}[];
  const scope=cols.some(c=>c.name==='team_id')?'team_id':cols.some(c=>c.name==='project_id')?'project_id':name==='teams'?'id':null;
  if(!scope)continue;
  for(const event of ['INSERT','UPDATE','DELETE']){const aliases=event==='INSERT'?['NEW']:event==='DELETE'?['OLD']:['OLD','NEW'];const ids=aliases.map(a=>scope==='project_id'?`(SELECT team_id FROM projects WHERE id=${a}.project_id)`:`${a}.${scope}`).join(',');db.exec(`CREATE TRIGGER IF NOT EXISTS "object_storage_${name}_${event.toLowerCase()}" AFTER ${event} ON "${name}" BEGIN UPDATE team_object_storage SET revision=revision+1 WHERE team_id IN (${ids}); END;`);}
 }
}
export function storageConfig(teamId:string){const r=getDb().prepare('SELECT config FROM team_object_storage WHERE team_id=?').get(teamId) as {config:string}|undefined;return r?decrypt(r.config):null;}
export function storageStatus(teamId:string,owner=false){const r=getDb().prepare('SELECT revision,synced_revision AS syncedRevision,last_synced_at AS lastSyncedAt,last_error AS lastError,updated_at AS updatedAt FROM team_object_storage WHERE team_id=?').get(teamId);const c=storageConfig(teamId);if(!c)return {configured:false};const {accessKeyId,accessKeySecret,...publicConfig}=c;return {configured:true,...publicConfig,...(owner?{accessKeyId,hasSecret:Boolean(accessKeySecret)}:{}),...(r as object)};}
export function validateStorage(input:Partial<StorageConfig>,previous:StorageConfig|null=null):StorageConfig{
 if(!['oss','cos','s3'].includes(input.provider||''))throw new Error('请选择 OSS、COS 或 S3');
 const endpoint=new URL(String(input.endpoint||'').trim());if(endpoint.protocol!=='https:'||(endpoint.port&&endpoint.port!=='443')||endpoint.hostname==='localhost'||endpoint.hostname.endsWith('.local')||endpoint.hostname.endsWith('.internal')||isIP(endpoint.hostname)!==0||endpoint.username||endpoint.password||endpoint.search||endpoint.hash||endpoint.pathname!=='/')throw new Error('Endpoint 必须是 HTTPS 根地址');
 if(!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(input.bucket||''))throw new Error('请填写有效的 Bucket 名称');
 const prefix=String(input.prefix||'pm-design').replace(/^\/+|\/+$/g,'');if(!/^[a-zA-Z0-9/_-]+$/.test(prefix)||prefix.split('/').includes('..'))throw new Error('存储前缀只允许字母、数字、斜杠、下划线和短横线');
 const identity=previous&&previous.provider===input.provider&&previous.endpoint===endpoint.origin&&previous.bucket===input.bucket&&previous.accessKeyId===input.accessKeyId;
 const secret=String(input.accessKeySecret||'').trim()||(identity?previous.accessKeySecret:'');
 if(!input.accessKeyId?.trim()||!secret)throw new Error('请填写访问密钥 ID 和 Secret');
 const region=input.region?.trim()||'';
 if(!/^[a-z0-9-]+$/.test(region))throw new Error('请填写有效的 Region');
 return {provider:input.provider!,endpoint:endpoint.origin,bucket:input.bucket!,region,prefix,accessKeyId:input.accessKeyId.trim(),accessKeySecret:secret,pathStyle:input.provider==='s3'&&Boolean(input.pathStyle)};
}
const hash=(alg:string,value:string)=>createHash(alg).update(value).digest('hex');
const hmac=(alg:string,key:string|Buffer,value:string)=>createHmac(alg,key).update(value).digest();
const encode=(s:string)=>encodeURIComponent(s).replace(/[!'()*]/g,c=>`%${c.charCodeAt(0).toString(16).toUpperCase()}`);
export function signedObjectRequest(config:StorageConfig,teamId:string,name:string,method:'PUT'|'GET',body='',date=new Date()){
 const objectKey=`${config.prefix}/teams/${teamId}/${name}`;
 const base=new URL(config.endpoint);if(!config.pathStyle&&!base.hostname.startsWith(`${config.bucket}.`))base.hostname=`${config.bucket}.${base.hostname}`;
 base.pathname='/'+(config.pathStyle?`${config.bucket}/`:'')+objectKey.split('/').map(encode).join('/');
 const headers:Record<string,string>={'content-type':'application/json'};
 if(config.provider==='oss'){
  headers.Date=date.toUTCString();const canonical=`${method}\n\napplication/json\n${headers.Date}\n/${config.bucket}/${objectKey}`;
  headers.Authorization=`OSS ${config.accessKeyId}:${hmac('sha1',config.accessKeySecret,canonical).toString('base64')}`;
 }else if(config.provider==='cos'){
  const now=Math.floor(date.getTime()/1000),time=`${now-60};${now+600}`;
  const canonical=`${method.toLowerCase()}\n${base.pathname}\n\nhost=${encode(base.host)}\n`;
  const signingKey=hmac('sha1',config.accessKeySecret,time).toString('hex');
  const signature=hmac('sha1',signingKey,`sha1\n${time}\n${hash('sha1',canonical)}\n`).toString('hex');
  headers.Authorization=`q-sign-algorithm=sha1&q-ak=${config.accessKeyId}&q-sign-time=${time}&q-key-time=${time}&q-header-list=host&q-url-param-list=&q-signature=${signature}`;
 }else{
  const stamp=date.toISOString().replace(/[:-]|\.\d{3}/g,''),day=stamp.slice(0,8),scope=`${day}/${config.region}/s3/aws4_request`;
  headers['x-amz-date']=stamp;headers['x-amz-content-sha256']=hash('sha256',body);
  const signed='host;x-amz-content-sha256;x-amz-date';
  const canonical=`${method}\n${base.pathname}\n\nhost:${base.host}\nx-amz-content-sha256:${headers['x-amz-content-sha256']}\nx-amz-date:${stamp}\n\n${signed}\n${headers['x-amz-content-sha256']}`;
  const derived=hmac('sha256',hmac('sha256',hmac('sha256',hmac('sha256',`AWS4${config.accessKeySecret}`,day),config.region),'s3'),'aws4_request');
  const signature=hmac('sha256',derived,`AWS4-HMAC-SHA256\n${stamp}\n${scope}\n${hash('sha256',canonical)}`).toString('hex');
  headers.Authorization=`AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signed}, Signature=${signature}`;
 }
 return {url:base.href,headers};
}
export function isPublicStorageAddress(address:string){
 if(isIP(address)!==4)return false;
 const [a,b,c]=address.split('.').map(Number);
 return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===2)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);
}
async function objectRequest(c:StorageConfig,teamId:string,name:string,method:'GET'|'PUT',body=''){
 const {url,headers}=signedObjectRequest(c,teamId,name,method,body),target=new URL(url);
 const addresses=await lookup(target.hostname,{all:true,family:4});
 if(!addresses.length||addresses.some(a=>!isPublicStorageAddress(a.address)))throw new Error('对象存储 Endpoint 必须解析到公网地址');
 const pinned=addresses[0].address;
 return await new Promise<{text:()=>Promise<string>}>((resolve,reject)=>{
  const req=httpsRequest(target,{method,headers,signal:AbortSignal.timeout(30000),lookup:((_host:unknown,options:any,callback:any)=>options?.all?callback(null,[{address:pinned,family:4}]):callback(null,pinned,4)) as any},res=>{
   if(!res.statusCode||res.statusCode<200||res.statusCode>=300){res.resume();reject(new Error(`对象存储请求失败（HTTP ${res.statusCode}），请检查 Endpoint、Region、Bucket 和读写权限`));return;}
   const chunks:Buffer[]=[];let size=0;res.on('data',chunk=>{size+=chunk.length;if(size>1024*1024){req.destroy(new Error('对象存储响应过大'));return;}chunks.push(chunk);});
   res.on('error',reject);res.on('end',()=>resolve({text:async()=>Buffer.concat(chunks).toString('utf8')}));
  });req.on('error',reject);req.end(method==='PUT'?body:undefined);
 });
}
export async function testStorage(c:StorageConfig,teamId:string,transport=objectRequest){const name=`connection-test/${randomBytes(8).toString('hex')}.json`,body=JSON.stringify({test:true,teamId,at:nowIso()});await transport(c,teamId,name,'PUT',body);if(await (await transport(c,teamId,name,'GET')).text()!==body)throw new Error('对象存储读回校验失败');}
export function saveStorage(teamId:string,c:StorageConfig){getDb().prepare(`INSERT INTO team_object_storage(team_id,config,updated_at) VALUES(?,?,?) ON CONFLICT(team_id) DO UPDATE SET config=excluded.config,revision=revision+1,synced_revision=0,last_error=NULL,updated_at=excluded.updated_at`).run(teamId,encrypt(c),nowIso());}
export function teamStorageSnapshot(teamId:string){const db=getDb(),tables:Record<string,unknown[]>={};
 const names=db.prepare("SELECT name FROM pragma_table_list WHERE schema='main' AND type='table' AND name NOT LIKE 'sqlite_%'").all() as {name:string}[];
 for(const {name} of names){if(!/^[a-z_]+$/.test(name)||['team_object_storage','team_data_servers','team_server_deployment'].includes(name))continue;const cols=db.prepare(`PRAGMA table_info("${name}")`).all() as {name:string}[];
  if(cols.some(c=>c.name==='team_id'))tables[name]=db.prepare(`SELECT * FROM "${name}" WHERE team_id=?`).all(teamId);
  else if(cols.some(c=>c.name==='project_id'))tables[name]=db.prepare(`SELECT * FROM "${name}" WHERE project_id IN (SELECT id FROM projects WHERE team_id=?)`).all(teamId);
 }
 tables.team=db.prepare('SELECT id,name,kind,created_by,created_at,updated_at FROM teams WHERE id=?').all(teamId);
 return {format:'pm-design-team-v1',teamId,exportedAt:nowIso(),tables};
}
const running=new Map<string,Promise<void>>();
export function syncTeamStorage(teamId:string,transport=objectRequest):Promise<void>{const current=running.get(teamId);if(current)return current;const work=(async()=>{
 const db=getDb(),row=db.prepare('SELECT revision FROM team_object_storage WHERE team_id=?').get(teamId) as {revision:number}|undefined,c=storageConfig(teamId);if(!row||!c)return;
 // A transaction gives the object a consistent view of documents, project metadata and revisions.
 const snapshot=db.transaction(()=>teamStorageSnapshot(teamId))();
 try{await transport(c,teamId,'workspace.json','PUT',JSON.stringify(snapshot));db.prepare('UPDATE team_object_storage SET synced_revision=?,last_synced_at=?,last_error=NULL WHERE team_id=?').run(row.revision,nowIso(),teamId);}catch(e){db.prepare('UPDATE team_object_storage SET last_error=? WHERE team_id=?').run(e instanceof Error?e.message:'云端同步失败',teamId);throw e;}
 })();running.set(teamId,work);void work.finally(()=>running.delete(teamId)).catch(()=>{});return work;}
export function startTeamStorageSync(){const timer=setInterval(()=>{const rows=getDb().prepare('SELECT team_id FROM team_object_storage WHERE revision>synced_revision').all() as {team_id:string}[];for(const r of rows)void syncTeamStorage(r.team_id).catch(()=>{});},5000);timer.unref();}

/** A saved address is insufficient: verify the current credentials can still write and read. */
export async function checkTeamStorageConnection(teamId:string,probe=testStorage) {
 const config=storageConfig(teamId);
 if(!config) throw new Error('该团队尚未配置云端，请联系团长完成对象存储配置');
 try {await probe(config,teamId);} catch {throw new Error('团队云端未联通，无法进入团队版，请联系团长检查存储配置或网络');}
}
