import {MAX_DOCUMENT_REQUEST_BYTES} from '../../../desktop/src/contentLimits.cjs';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import fs from 'node:fs';
import path from 'node:path';
import {timingSafeEqual} from 'node:crypto';
import {createStorageApp} from './server.js';

type Options=Parameters<typeof createStorageApp>[0];
type Tenant=ReturnType<typeof createStorageApp>;
const validId=(id:unknown):id is string=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
const equal=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
/** One listener, separate complete data planes. Unverified JWT claims select a
 * plane only; that plane still verifies the signature and live team membership. */
export function createMultiTeamStorageApp(options:Options){
 if(options.pairingKey.length<32)throw new Error('部署配对密钥至少需要 32 位');
 const platform=new URL(options.platformBase);
 if(platform.protocol!=='https:'||platform.username||platform.password||platform.pathname!=='/'||platform.search||platform.hash)throw new Error('平台地址必须是 HTTPS 根地址');
 const root=path.resolve(options.dataDir),tenantRoot=path.join(root,'team-tenants');
 fs.mkdirSync(root,{recursive:true,mode:0o700});
 const tenants=new Map<string,Tenant>();let legacy:Tenant|undefined;
 const close=()=>{for(const tenant of new Set([legacy,...tenants.values()]))tenant?.close();};
 try{
  // Never move or re-key an existing deployment. Its tokens, files and OSS
  // prefixes remain valid while additional teams use their own directories.
  if(fs.existsSync(path.join(root,'pm-design.sqlite'))){legacy=createStorageApp({...options,sharedDeployment:true});const b=legacy.bindingInfo();if(b)tenants.set(b.teamId,legacy);}
  if(fs.existsSync(tenantRoot)){
   if(fs.lstatSync(tenantRoot).isSymbolicLink())throw new Error('团队数据根目录不能是符号链接');
   for(const name of fs.readdirSync(tenantRoot)){
    const dir=path.join(tenantRoot,name);if(!validId(name)||!fs.existsSync(path.join(dir,'pm-design.sqlite')))continue;
    if(fs.lstatSync(dir).isSymbolicLink()||!fs.statSync(dir).isDirectory())throw new Error('团队数据目录无效');
    const tenant=createStorageApp({...options,dataDir:dir,sharedDeployment:true}),b=tenant.bindingInfo();
    if(!b){tenant.close();continue;}
    if(b.teamId!==name||tenants.has(name)){tenant.close();throw new Error('团队存储配对目录冲突，请检查备份');}
    tenants.set(name,tenant);
   }
  }
 }catch(error){close();throw error;}
 const app=express();app.disable('x-powered-by');app.use(cors({exposedHeaders:['X-PM-Storage-Sync']}));app.use(express.json({limit:MAX_DOCUMENT_REQUEST_BYTES}));
 app.use((_req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next();});
 app.get('/api/health',(_req,res)=>res.json({ok:true,name:'PM Design Team Storage',version:process.env.PM_DESIGN_RELEASE_VERSION||'1.6.0',releaseSequence:Number(process.env.PM_DESIGN_RELEASE_SEQUENCE||0),updateTrial:process.env.PM_DESIGN_UPDATE_TRIAL==='1',multiTeam:true,capabilities:['multi-team','documents','attachments','revisions','team-auth','prototype-library','storage-config-management','aliyun-oss','tencent-cos']}));
 if(options.viewerDir){app.use('/viewer-assets',express.static(path.join(options.viewerDir,'viewer-assets'),{dotfiles:'deny',index:false}));app.get(['/','/index.html','/view/:projectId'],(_req,res)=>res.sendFile(path.join(options.viewerDir!,'index.html')));}
 app.use((req,res,next)=>{
  try{
   let tenant:Tenant|undefined;
   if(req.path==='/api/team-server/pair'&&req.method==='POST'){
    if(process.env.PM_DESIGN_UPDATE_TRIAL==='1')return res.status(503).json({error:'团队服务正在更新，请稍后重试'});
    const b=req.body;
    if(typeof b?.pairingKey!=='string'||!equal(options.pairingKey,b.pairingKey))return res.status(403).json({error:'部署配对密钥无效'});
    if(!validId(b.teamId)||!validId(b.ownerId)||typeof b.teamName!=='string'||!b.teamName.trim()||b.platformBase!==platform.origin)return res.status(400).json({error:'配对信息或平台地址无效'});
    tenant=tenants.get(b.teamId);
    if(!tenant){
     if(legacy&&!legacy.bindingInfo())tenant=legacy;
     else{
      fs.mkdirSync(tenantRoot,{recursive:true,mode:0o700});const dir=path.join(tenantRoot,b.teamId);
      if(fs.existsSync(dir)&&fs.lstatSync(dir).isSymbolicLink())throw new Error('团队数据目录无效');
      tenant=createStorageApp({...options,dataDir:dir,sharedDeployment:true});
     }
     const created=tenant;
     res.once('finish',()=>{if(created.bindingInfo()?.teamId===b.teamId)tenants.set(b.teamId,created);else {if(tenants.get(b.teamId)===created)tenants.delete(b.teamId);if(created!==legacy)created.close();}});
     // Register synchronously so another pair cannot open this database twice.
     tenants.set(b.teamId,created);
    }
   }else if(req.path==='/api/team-server/status'&&req.method==='POST'){
    const matches=[...new Set(tenants.values())].filter(item=>item.matchesStatus(req.body));
    if(matches.length===1)tenant=matches[0];
   }else if(req.path==='/api/team-server/storage-config'&&req.method==='POST'){
    if(validId(req.body?.teamId))tenant=tenants.get(req.body.teamId);
   }else{
    const token=/^Bearer (.+)$/i.exec(req.headers.authorization||'')?.[1]||(typeof req.query.token==='string'?req.query.token:'');
    if(token){let claims:ReturnType<typeof jwt.decode>=null;try{claims=jwt.decode(token);}catch{}if(claims&&typeof claims==='object'&&validId(claims.tid)){const selected=tenants.get(claims.tid);if(selected?.bindingInfo()?.serverId===claims.sid)tenant=selected;}}
    else if(req.path.startsWith('/api/viewer/')||req.path.startsWith('/view/')||req.path==='/'||req.path==='/index.html'||req.path.startsWith('/viewer-assets/')){
     const project=/^\/(?:api\/viewer\/projects|view)\/([A-Za-z0-9_-]+)(?:\/|$)/.exec(req.path)?.[1]||(validId(req.query.contextProject)?req.query.contextProject:undefined);
     if(validId(req.query.teamId))tenant=tenants.get(req.query.teamId);
     else if(project){const matches=[...new Set(tenants.values())].filter(item=>item.hasViewerProject(project));if(matches.length===1)tenant=matches[0];}
     else if(tenants.size===1)tenant=tenants.values().next().value;
     if(!tenant)return res.status(400).json({error:'请通过具体团队的项目链接访问；多个团队时需指定 teamId'});
    }
   }
   if(!tenant)return res.status(401).json({error:'团队授权无效或该团队尚未配对'});
   if(tenants.size>1&&req.path.startsWith('/api/storage/updates')&&req.method!=='GET')return res.status(409).json({error:'共享实例更新影响所有团队，请由服务器管理员统一操作'});
   tenant.app(req,res,next);
  }catch(error){next(error);}
 });
 app.use((error:any,_req:express.Request,res:express.Response,_next:express.NextFunction)=>res.status(error.type==='entity.too.large'?413:500).json({error:error.type==='entity.too.large'?'请求内容过大':'团队存储路由失败，请检查服务器日志'}));
 return {app,close};
}
