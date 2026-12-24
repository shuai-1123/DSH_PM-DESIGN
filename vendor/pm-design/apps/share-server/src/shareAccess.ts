import type {Router,Request,Response} from 'express';
import type Database from 'better-sqlite3';
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {requireShareOwner} from './publishAuth.js';
const derive=promisify(scrypt);
const initialized=new WeakSet<object>();
type Policy={expires_at:string|null;password_hash:string|null;password_version:number;allow_download:number};
function policy(db:Database.Database,token:string):Policy {
 if(!initialized.has(db)){
  db.exec('CREATE TABLE IF NOT EXISTS share_access (token TEXT PRIMARY KEY, expires_at TEXT)');
  const columns=new Set((db.prepare('PRAGMA table_info(share_access)').all() as Array<{name:string}>).map(c=>c.name));
  if(!columns.has('allow_download'))db.exec('ALTER TABLE share_access ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 1');
  if(!columns.has('password_hash'))db.exec('ALTER TABLE share_access ADD COLUMN password_hash TEXT');
  if(!columns.has('password_version'))db.exec('ALTER TABLE share_access ADD COLUMN password_version INTEGER NOT NULL DEFAULT 0');
  db.exec('CREATE TABLE IF NOT EXISTS share_access_sessions (session_hash TEXT PRIMARY KEY,token TEXT NOT NULL,version INTEGER NOT NULL,expires_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS share_sessions_token ON share_access_sessions(token)');
  initialized.add(db);
 }
 return db.prepare('SELECT expires_at,password_hash,password_version,allow_download FROM share_access WHERE token=?').get(token) as Policy || {expires_at:null,password_hash:null,password_version:0,allow_download:1};
}
export function shareExpiry(db:Database.Database,token:string){return policy(db,token).expires_at;}
export function shareHasPassword(db:Database.Database,token:string){return Boolean(policy(db,token).password_hash);}
export function shareDownloadAllowed(db:Database.Database,token:string){return policy(db,token).allow_download!==0;}
export function shareFileDenied(db:Database.Database,token:string,file:{mime:string;filename:string},download:boolean){return !shareDownloadAllowed(db,token)&&(download||!(/^image\//i.test(file.mime)||/\.(png|jpe?g|gif|webp|svg|avif)$/i.test(file.filename)));}
const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const cookieName=(token:string)=>`pm_share_${digest(token).slice(0,16)}`;
const expired=(p:Policy)=>Boolean(p.expires_at&&Date.parse(p.expires_at)<=Date.now());
async function hashPassword(password:string){const salt=randomBytes(16).toString('hex');const key=await derive(password,salt,32) as Buffer;return `${salt}:${key.toString('hex')}`;}
async function verify(password:string,stored:string){const [salt,key]=stored.split(':');if(!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{64}$/.test(key||''))return false;return timingSafeEqual(await derive(password,salt,32) as Buffer,Buffer.from(key,'hex'));}
function hasSession(db:Database.Database,req:Request,token:string,p:Policy){
 const name=cookieName(token)+'=';const value=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(name))?.slice(name.length)||'';
 if(!/^[a-f0-9]{64}$/.test(value))return false;
 return Boolean(db.prepare('SELECT 1 FROM share_access_sessions WHERE session_hash=? AND token=? AND version=? AND expires_at>?').get(digest(value),token,p.password_version,Date.now()));
}
export function registerShareAccess(router:Router,getDb:()=>Database.Database,checkKey:(req:Request)=>string|null){
 const owner=(token:string,user:string)=>getDb().prepare('SELECT 1 FROM share_snapshots WHERE token=? AND owner_user_id=? AND enabled=1').get(token,user);
 const active=(token:string)=>getDb().prepare('SELECT 1 FROM share_snapshots WHERE token=? AND enabled=1').get(token);
 const publicPolicy=(p:Policy)=>({expiresAt:p.expires_at,passwordProtected:Boolean(p.password_hash),allowDownloads:p.allow_download!==0});
 const gone=(res:Response)=>res.status(410).json({error:'分享链接已过期，请联系分享者更新有效期',code:'SHARE_EXPIRED'});
 router.get('/:token/access',requireShareOwner,(req,res)=>{
  res.setHeader('Cache-Control','no-store');const error=checkKey(req);if(error)return res.status(401).json({error});
  if(!owner(req.params.token,res.locals.shareOwner))return res.status(404).json({error:'分享不存在或无权管理'});
  return res.json(publicPolicy(policy(getDb(),req.params.token)));
 });
 router.patch('/:token/access',requireShareOwner,async(req,res,next)=>{
  try{
   res.setHeader('Cache-Control','no-store');const error=checkKey(req);if(error)return res.status(401).json({error});
   const token=req.params.token;if(!owner(token,res.locals.shareOwner))return res.status(404).json({error:'分享不存在或无权管理'});
   const value=req.body?.expiresAt,password=req.body?.password,downloads=req.body?.allowDownloads;
   if(downloads!==undefined&&typeof downloads!=='boolean')return res.status(400).json({error:"下载权限无效"});
   if(value!==undefined&&value!==null&&(typeof value!=='string'||!Number.isFinite(Date.parse(value))||Date.parse(value)<=Date.now()||Date.parse(value)>Date.now()+366*86400000))return res.status(400).json({error:'请选择未来 366 天内的过期时间，或设为永久有效'});
   if(password!==undefined&&password!==null&&(typeof password!=='string'||password.length<6||password.length>128))return res.status(400).json({error:'访问密码需为 6～128 个字符'});
   if(value===undefined&&password===undefined&&downloads===undefined)return res.status(400).json({error:'未提供访问设置'});
   const hashed=typeof password==='string'?await hashPassword(password):null;
   if(!owner(token,res.locals.shareOwner))return res.status(404).json({error:'分享不存在或无权管理'});
   const db=getDb();policy(db,token);
   db.transaction(()=>{
    db.prepare('INSERT OR IGNORE INTO share_access(token) VALUES(?)').run(token);
    if(value!==undefined)db.prepare('UPDATE share_access SET expires_at=? WHERE token=?').run(value===null?null:new Date(value).toISOString(),token);
    if(downloads!==undefined)db.prepare('UPDATE share_access SET allow_download=? WHERE token=?').run(downloads?1:0,token);
    if(password!==undefined){db.prepare('UPDATE share_access SET password_hash=?,password_version=password_version+1 WHERE token=?').run(hashed,token);db.prepare('DELETE FROM share_access_sessions WHERE token=?').run(token);}
   })();
   return res.json(publicPolicy(policy(db,token)));
  }catch(error){next(error);}
 });
 // Bounded, expiring attempt buckets; never trust arbitrary forwarded IP headers.
 const attempts=new Map<string,{count:number;until:number}>();let hashing=0;
 function allow(key:string,limit:number){const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);let entry=attempts.get(key);if(!entry){if(attempts.size>=10000)return false;entry={count:0,until:now+10*60_000};attempts.set(key,entry);}return ++entry.count<=limit;}
 router.post('/:token/unlock',async(req,res,next)=>{
  res.setHeader('Cache-Control','no-store');const token=req.params.token;
  if(!active(token))return res.status(404).json({error:'分享不存在或已关闭'});
  const db=getDb(),p=policy(db,token);if(expired(p))return gone(res);
  if(!p.password_hash)return res.json({ok:true});
  if(!allow(`link:${token}`,200)||!allow(`peer:${token}:${req.ip}`,20)||hashing>=4){res.setHeader('Retry-After','600');return res.status(429).json({error:'尝试次数过多，请 10 分钟后再试',code:'SHARE_RATE_LIMITED'});}
  const password=req.body?.password;
  if(typeof password!=='string'||password.length>128)return res.status(400).json({error:'请输入访问密码'});
  hashing++;
  try{
   if(!await verify(password,p.password_hash))return res.status(401).json({error:'访问密码不正确',code:'SHARE_PASSWORD_REQUIRED'});
   const latest=policy(db,token);if(!active(token))return res.status(404).json({error:'分享不存在或已关闭'});if(expired(latest))return gone(res);
   if(latest.password_version!==p.password_version)return res.status(409).json({error:'分享密码已更新，请重新输入'});
   const session=randomBytes(32).toString('hex'),until=Math.min(Date.now()+8*3600000,latest.expires_at?Date.parse(latest.expires_at):Infinity);
   db.prepare('DELETE FROM share_access_sessions WHERE expires_at<=?').run(Date.now());
   db.prepare('INSERT INTO share_access_sessions(session_hash,token,version,expires_at) VALUES(?,?,?,?)').run(digest(session),token,p.password_version,until);
   res.cookie(cookieName(token),session,{httpOnly:true,sameSite:'lax',secure:req.secure||/^https:\/\//i.test(process.env.PUBLIC_SHARE_BASE_URL||''),path:`/api/share/${encodeURIComponent(token)}`,maxAge:until-Date.now()});
   return res.json({ok:true});
  }catch(error){next(error);}finally{hashing--;}
 });
 router.use('/:token',(req,res,next)=>{
  if(req.method!=='GET'&&req.method!=='HEAD')return next();
  const token=req.params.token,p=policy(getDb(),token);
  if(expired(p)){res.setHeader('Cache-Control','no-store');return gone(res);}
  if(p.password_hash&&!active(token)){res.setHeader('Cache-Control','no-store');return res.status(404).json({error:'分享不存在或已关闭'});}
  if(p.password_hash&&!hasSession(getDb(),req,token,p)){res.setHeader('Cache-Control','no-store');return res.status(401).json({error:'请输入访问密码',code:'SHARE_PASSWORD_REQUIRED'});}
  next();
 });
}
