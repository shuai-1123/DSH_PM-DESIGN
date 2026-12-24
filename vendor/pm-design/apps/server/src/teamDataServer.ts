import {teamRequestError} from "./teamRequestError.js";
import {retryTeamRead} from './teamReadRetry.js';
import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {resolvePublicTeamAddress} from './teamServerDns.js';
import {request as httpsRequest} from 'node:https';
import {isIP} from 'node:net';
import {accessSync,constants} from 'node:fs';
import jwt from 'jsonwebtoken';
import {getDb,nowIso} from './db.js';
import {DATA_DIR,PROJECTS_DIR,JWT_SECRET} from './config.js';
import {getTeam,getTeamRole,type TeamRole} from './teams.js';

export const isTeamDataServer=()=>process.env.PM_DESIGN_TEAM_SERVER==='1';
export const platformBase=()=>normalizeTeamServerBase(process.env.PM_DESIGN_PLATFORM_PUBLIC_BASE||'https://work.pmhub.fun');
export type DataServerBinding={teamId:string;baseUrl:string;serverId:string;secret:string;platformBase:string};
export type DataServerSession={teamId:string;baseUrl:string;serverId:string;token:string;expiresAt:number};
type DeploymentBinding={teamId:string;teamName:string;ownerId:string;serverId:string;secret:string;platformBase:string};
export type TeamDataClaims={sub:string;tid:string;sid:string;iss:string;aud:string;purpose:string;exp:number};
export function migrateTeamDataServers(){getDb().exec(`
 CREATE TABLE IF NOT EXISTS team_data_servers(team_id TEXT PRIMARY KEY,base_url TEXT NOT NULL,server_id TEXT NOT NULL,secret_ciphertext TEXT NOT NULL,platform_base TEXT NOT NULL,updated_at TEXT NOT NULL,FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS team_server_deployment(id INTEGER PRIMARY KEY CHECK(id=1),binding_ciphertext TEXT NOT NULL);
`);}
const encryptionKey=()=>createHash('sha256').update('team-data-server:'+JWT_SECRET).digest();
function seal(value:unknown){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',encryptionKey(),iv);return Buffer.concat([iv,c.update(JSON.stringify(value)),c.final(),c.getAuthTag()]).toString('base64');}
function unseal<T>(value:string):T{const b=Buffer.from(value,'base64'),d=createDecipheriv('aes-256-gcm',encryptionKey(),b.subarray(0,12));d.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString());}
function equal(a:string,b:string){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);}
const proof=(secret:string,value:string)=>createHmac('sha256',secret).update(value).digest('hex');
export function normalizeTeamServerBase(raw:unknown){
 const url=new URL(String(raw||'').trim());
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||(url.port&&url.port!=='443')||isIP(url.hostname)||url.hostname.includes(':')||url.hostname==='localhost'||url.hostname.endsWith('.local')||url.hostname.endsWith('.internal'))throw new Error('请填写公开可访问的 HTTPS 服务根地址，例如 https://team.example.com');
 return url.origin;
}

export type TeamServerTransport=(base:string,path:string,body:unknown)=>Promise<any>;
/** Pin the resolved public address, verify TLS and never follow a redirect with a pairing key. */
async function publicTeamResponse(base:string,path:string,options:{method?:string;body?:string;headers?:Record<string,string>;maxBytes?:number;signal?:AbortSignal;binary?:boolean}={}){
 const requestSignal=options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(30000)]):AbortSignal.timeout(30000);
 const origin=normalizeTeamServerBase(base),url=new URL(path,origin);
 if(url.origin!==origin||!url.pathname.startsWith('/api/'))throw new Error('无效的团队服务器请求');
 const method=options.method||'POST',payload=options.body;
 try { return await retryTeamRead(async()=>{
 let pinned:string;
 try { pinned=await resolvePublicTeamAddress(url.hostname,requestSignal); }
 catch(cause){if(requestSignal.aborted||(cause as {code?:string})?.code)throw teamRequestError(cause,{signal:requestSignal,callerSignal:options.signal,requestNotSent:true,method});throw cause;}
 return new Promise<{ok:boolean;status:number;data:any;headers:Record<string,string>}>((resolve,reject)=>{
  let tlsConnected=false;
  const req=httpsRequest(url,{method:options.method||'POST',headers:{'Content-Type':'application/json',...(payload?{'Content-Length':Buffer.byteLength(payload)}:{}),...options.headers},signal:requestSignal,lookup:((_host:unknown,opts:any,cb:any)=>opts?.all?cb(null,[{address:pinned,family:4}]):cb(null,pinned,4)) as any},res=>{
   let size=0;const chunks:Buffer[]=[];res.on('data',chunk=>{size+=chunk.length;if(size>(options.maxBytes||65536)){req.destroy(Object.assign(new Error('团队服务器响应过大'),{code:'TEAM_RESPONSE_TOO_LARGE'}));return;}chunks.push(chunk);});res.on('error',cause=>reject(teamRequestError(cause,{signal:requestSignal,callerSignal:options.signal,requestNotSent:false,method})));
   res.on('end',()=>{let data:any;try{const bytes=Buffer.concat(chunks);const text=options.binary?'':bytes.toString();data=options.binary?bytes:(text?JSON.parse(text):{});}catch{reject(new Error('团队服务器未返回有效数据，请确认已部署团队数据服务'));return;}
    const status=res.statusCode||500;resolve({ok:status>=200&&status<300,status,data,headers:Object.fromEntries(Object.entries(res.headers).map(([key,value])=>[key,Array.isArray(value)?value.join(", "):String(value||"")]))});});
  });req.on('socket',socket=>{if(req.reusedSocket)tlsConnected=true;socket.once('secureConnect',()=>{tlsConnected=true;});});
  req.on('error',cause=>reject(teamRequestError(cause,{signal:requestSignal,callerSignal:options.signal,requestNotSent:!tlsConnected,method})));req.end(payload);
 });},method,requestSignal);
 } catch(error) {
  const value=(requestSignal.aborted?teamRequestError(error,{signal:requestSignal,callerSignal:options.signal,requestNotSent:(error as {requestNotSent?:boolean})?.requestNotSent===true,method}):error) as Error & {code?:string;requestNotSent?:boolean};
  if(value.name!=="AbortError")console.warn('[team-transport]',JSON.stringify({host:url.hostname,method,code:value.code||value.name,requestNotSent:value.requestNotSent}));
  throw value;
 }
}
export async function publicTeamJson(base:string,path:string,options:{method?:string;body?:string;headers?:Record<string,string>;maxBytes?:number;signal?:AbortSignal}={}){
 return publicTeamResponse(base,path,options);
}
export async function publicTeamBytes(base:string,path:string,options:{headers?:Record<string,string>;maxBytes?:number;signal?:AbortSignal}={}){
 const result=await publicTeamResponse(base,path,{...options,method:'GET',binary:true});
 return {...result,data:result.data as Buffer};
}
export const teamServerJson:TeamServerTransport=async(base,path,body)=>{
 if(!path.startsWith('/api/team-server/'))throw new Error('无效的配对接口');
 const result=await publicTeamJson(base,path,{body:JSON.stringify(body)});
 if(!result.ok)throw new Error(path==='/api/team-server/storage-config'&&result.status===404?'当前团队服务器不支持个人版配置，请更新团队服务器部署包并重启':result.data?.error||`团队服务器请求失败（${result.status}）`);
 return result.data;
};
export function getDataServerBinding(teamId:string):DataServerBinding|null{
 const row=getDb().prepare('SELECT * FROM team_data_servers WHERE team_id=?').get(teamId) as any;
 return row?{teamId,baseUrl:row.base_url,serverId:row.server_id,secret:unseal<string>(row.secret_ciphertext),platformBase:row.platform_base}:null;
}
export function dataServerStatus(teamId:string){const b=getDataServerBinding(teamId);return b?{configured:true,baseUrl:b.baseUrl,serverId:b.serverId}:{configured:false};}
export function deploymentBinding():DeploymentBinding|null{const row=getDb().prepare('SELECT binding_ciphertext FROM team_server_deployment WHERE id=1').get() as any;return row?unseal<DeploymentBinding>(row.binding_ciphertext):null;}
export function pairDeployment(input:any):DeploymentBinding{
 if(!isTeamDataServer())throw new Error('该服务尚未启用团队数据服务器模式');
 const configured=process.env.PM_DESIGN_TEAM_PAIRING_KEY||'';
 if(configured.length<32||typeof input?.pairingKey!=='string'||!equal(configured,input.pairingKey))throw new Error('部署配对密钥无效');
 if(input.platformBase!==platformBase())throw new Error('部署的平台账号服务地址与配对请求不一致');
 if(!/^[A-Za-z0-9_-]{6,128}$/.test(input.teamId||'')||!input.ownerId||!input.teamName)throw new Error('配对信息不完整');
 const existing=deploymentBinding();
 if(existing){if(existing.teamId!==input.teamId||existing.platformBase!==input.platformBase||existing.ownerId!==input.ownerId)throw new Error('该服务器已绑定其他团队，请为新团队使用独立的数据目录');return existing;}
 return getDb().transaction(()=>{
  if(getDb().prepare('SELECT id FROM projects LIMIT 1').get()||getDb().prepare("SELECT id FROM teams WHERE kind='org' LIMIT 1").get())throw new Error('请使用空白数据目录首次部署，以免混入其他团队数据');
  const binding:DeploymentBinding={teamId:input.teamId,teamName:String(input.teamName).slice(0,200),ownerId:String(input.ownerId),platformBase:input.platformBase,serverId:randomBytes(24).toString('hex'),secret:randomBytes(48).toString('hex')};
  getDb().prepare('INSERT INTO team_server_deployment(id,binding_ciphertext) VALUES(1,?)').run(seal(binding));return binding;
 })();
}
export function deploymentStatus(input:any){const b=deploymentBinding();if(!isTeamDataServer()||!b||typeof input?.challenge!=='string'||input.challenge.length>128||!equal(proof(b.secret,'status:'+input.challenge),String(input.proof||'')))throw new Error('团队服务器验证失败');
 getDb().prepare('SELECT 1').get();accessSync(DATA_DIR,constants.R_OK|constants.W_OK);accessSync(PROJECTS_DIR,constants.R_OK|constants.W_OK);
 return {teamId:b.teamId,serverId:b.serverId,ready:true,signature:proof(b.secret,'ready:'+input.challenge)};
}
export async function checkTeamDataServerConnection(teamId:string,transport=teamServerJson){
 const binding=getDataServerBinding(teamId);if(!binding)throw new Error('该团队尚未绑定数据服务器，请联系团长部署并完成配对');
 const challenge=randomBytes(24).toString('hex'),data=await transport(binding.baseUrl,'/api/team-server/status',{challenge,proof:proof(binding.secret,'status:'+challenge)});
 if(!data?.ready||data.teamId!==teamId||data.serverId!==binding.serverId||!equal(proof(binding.secret,'ready:'+challenge),String(data.signature||'')))throw new Error('团队服务器身份或读写状态校验失败');
 return binding;
}
export async function pairTeamDataServer(teamId:string,ownerId:string,rawBase:unknown,pairingKey:unknown,transport=teamServerJson){
 const team=getTeam(teamId);if(!team||team.kind!=='org'||team.createdBy!==ownerId||getTeamRole(teamId,ownerId)!=='owner')throw new Error('只有团长可以配置团队服务器');
 const baseUrl=normalizeTeamServerBase(rawBase),previous=getDataServerBinding(teamId);
 if(previous?.baseUrl===baseUrl&&!pairingKey){await checkTeamDataServerConnection(teamId,transport);return dataServerStatus(teamId);}
 if(previous&&previous.baseUrl!==baseUrl&&pairingKey==='')throw new Error('更换服务器需要填写新部署的配对密钥');
 const result=await transport(baseUrl,'/api/team-server/pair',{teamId,teamName:team.name,ownerId,platformBase:platformBase(),pairingKey});
 if(result?.teamId!==teamId||result.platformBase!==platformBase()||typeof result.serverId!=='string'||typeof result.secret!=='string'||result.secret.length<64)throw new Error('团队服务器配对响应无效');
 // Only a successfully proven deployment becomes visible to members.
 const challenge=randomBytes(24).toString('hex'),verified=await transport(baseUrl,'/api/team-server/status',{challenge,proof:proof(result.secret,'status:'+challenge)});
 if(!verified?.ready||verified.serverId!==result.serverId||verified.teamId!==teamId||!equal(proof(result.secret,'ready:'+challenge),String(verified.signature||'')))throw new Error('团队服务器读写检测失败，未保存配置');
 if(getTeamRole(teamId,ownerId)!=='owner')throw new Error('团长权限已变化，请重试');
 getDb().prepare(`INSERT INTO team_data_servers(team_id,base_url,server_id,secret_ciphertext,platform_base,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(team_id) DO UPDATE SET base_url=excluded.base_url,server_id=excluded.server_id,secret_ciphertext=excluded.secret_ciphertext,platform_base=excluded.platform_base,updated_at=excluded.updated_at`).run(teamId,baseUrl,result.serverId,seal(result.secret),platformBase(),nowIso());
 return dataServerStatus(teamId);
}
export function issueTeamDataSession(userId:string,teamId:string):DataServerSession{
 const binding=getDataServerBinding(teamId),role=getTeamRole(teamId,userId),user=getDb().prepare('SELECT edition FROM users WHERE id=?').get(userId) as any;
 if(!binding||!role||user?.edition!=='team')throw new Error('当前账号无权访问该团队服务器');
 const expiresAt=Date.now()+15*60*1000;
 const token=jwt.sign({id:userId,tid:teamId,sid:binding.serverId,purpose:'team-data'},binding.secret,{algorithm:'HS256',subject:userId,issuer:binding.platformBase,audience:binding.serverId,expiresIn:'15m'});
 return {teamId,baseUrl:binding.baseUrl,serverId:binding.serverId,token,expiresAt};
}
export function authorizeTeamDataToken(token:string,includeMembers=true){
 const hint=jwt.decode(token) as any,binding=hint?.tid?getDataServerBinding(String(hint.tid)):null;
 if(!binding)throw new Error('团队服务器授权无效');
 const claims=jwt.verify(token,binding.secret,{algorithms:['HS256'],issuer:binding.platformBase,audience:binding.serverId}) as unknown as TeamDataClaims;
 if(claims.purpose!=='team-data'||claims.sid!==binding.serverId||claims.tid!==binding.teamId||!claims.sub)throw new Error('团队服务器授权无效');
 const role=getTeamRole(binding.teamId,claims.sub),u=getDb().prepare('SELECT id,username,display_name,edition FROM users WHERE id=?').get(claims.sub) as any;
 if(!role||u?.edition!=='team')throw new Error('团队成员资格已失效');
 return {members:includeMembers?getDb().prepare('SELECT u.id,u.username,u.display_name AS displayName,m.role FROM team_members m JOIN users u ON u.id=m.user_id WHERE m.team_id=?').all(binding.teamId):[],server:{baseUrl:binding.baseUrl,serverId:binding.serverId},expiresAt:claims.exp*1000,team:{id:binding.teamId,name:getTeam(binding.teamId)!.name,ownerId:getTeam(binding.teamId)!.createdBy},role,user:{id:u.id,username:u.username,displayName:u.display_name,accountRole:'user' as const,edition:'team' as const}};
}
export async function authenticateDeploymentToken(token:string){
 const b=deploymentBinding();if(!isTeamDataServer()||!b)throw new Error('团队服务器尚未配对');
 const claims=jwt.verify(token,b.secret,{algorithms:['HS256'],issuer:b.platformBase,audience:b.serverId}) as unknown as TeamDataClaims;
 if(claims.purpose!=='team-data'||claims.tid!==b.teamId||claims.sid!==b.serverId||!claims.sub)throw new Error('团队服务器授权无效');
 // Recheck membership at the account service on every request, so removal is effective immediately.
 const response=await fetch(`${b.platformBase}/api/team-server/authorize`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),redirect:'error',signal:AbortSignal.timeout(10000)});
 const identity=await response.json() as ReturnType<typeof authorizeTeamDataToken>;
 if(!response.ok||identity?.team?.id!==b.teamId||identity?.user?.id!==claims.sub||identity.user.edition!=='team'||!['owner','admin','member'].includes(identity.role))throw new Error('团队成员资格已失效或平台暂不可用');
 const t=nowIso(),db=getDb();
 db.transaction(()=>{
  db.prepare(`INSERT OR IGNORE INTO users(id,username,password_hash,display_name,created_at,account_role,edition) VALUES(?,?,?,'团长',?,'user','team')`).run(identity.team.ownerId,`team-owner-${identity.team.ownerId}`,'team-data-only',t);
  db.prepare(`INSERT INTO users(id,username,password_hash,display_name,created_at,account_role,edition) VALUES(?,?,?,?,?,'user','team') ON CONFLICT(id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name,edition='team'`).run(identity.user.id,identity.user.username,'team-data-only',identity.user.displayName,t);
  if(db.prepare('SELECT id FROM teams WHERE id=?').get(b.teamId)) db.prepare('UPDATE teams SET name=?,updated_at=? WHERE id=?').run(identity.team.name,t,b.teamId);
  else db.prepare(`INSERT INTO teams(id,name,kind,created_by,created_at,updated_at) VALUES(?,?,'org',?,?,?)`).run(b.teamId,identity.team.name,identity.team.ownerId,t,t);
  db.prepare(`INSERT INTO team_members(team_id,user_id,role,created_at) VALUES(?,?,?,?) ON CONFLICT(team_id,user_id) DO UPDATE SET role=excluded.role`).run(b.teamId,identity.user.id,identity.role,t);
  db.prepare('UPDATE users SET active_team_id=? WHERE id=?').run(b.teamId,identity.user.id);
 })();
 return identity.user;
}
