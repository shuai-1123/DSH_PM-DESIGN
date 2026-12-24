/** Deployment-owned team AI executor. Each verified team gets its own process and database. */
import express from 'express';
import {fork,type ChildProcess} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import {mkdirSync,existsSync,symlinkSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mobileChatPath,mobileTeamIdentity} from './mobileTeamAI.js';
const authorize=async(token:string)=>{
 const response=await fetch('http://127.0.0.1:7458/api/team-server/authorize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,includeMembers:false}),redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok){await response.body?.cancel();throw new Error('团队成员会话已失效，请重新登录');}
 return response.json();
};
const app=express();app.use(express.json({limit:'4mb'}));
if(process.argv.includes('--team-worker')){
 const {initDb,markInterruptedChatRunsAfterServerStart}=await import('./db.js');initDb();markInterruptedChatRunsAfterServerStart();
 const {hermesCloudConfig}=await import('./hermesCloud.js');if(hermesCloudConfig().isolationPolicy!=='stateless-tools-off-v1')throw new Error('需要已验证的隔离小P运行环境');
 const {rememberTeamServerSession}=await import('./teamServerTrust.js');
 const {chatRouter}=await import('./routes/chat.js');
 const {pruneChatRunHistory}=await import('./chatRuns.js');setInterval(()=>pruneChatRunHistory(),600000).unref();
 app.use('/api/projects/:projectId/chat',async(req,res,next)=>{
  if(req.get('X-PM-Mobile-Worker')!==process.env.PM_MOBILE_WORKER_SECRET)return void res.sendStatus(403);
  const token=(req.headers.authorization || '').replace(/^Bearer /,'');
  try{
   const verified=await authorize(token),identity=mobileTeamIdentity(verified);
   if(identity.key!==process.env.PM_MOBILE_TEAM_KEY)throw new Error('团队空间不匹配');
   rememberTeamServerSession(identity.base,token,identity.expiresAt,{teamId:identity.teamId,serverId:identity.serverId,userId:identity.userId});
   req.headers['x-pm-cloud-data-base']=identity.base;
   if(req.method==='POST' && req.path==='/'){
    const {getDb}=await import('./db.js');
    const active=getDb().prepare("SELECT id FROM chat_runs WHERE user_id=? AND status IN ('queued','running') AND id<>? LIMIT 1").get(identity.userId,String(req.body?.runId || ''));
    if(active)return void res.status(409).json({error:'小P正在处理你的另一个任务，请等待完成或停止后再试'});
    req.body={...req.body,agent:'hermes'};
   }
   next();
  }catch{res.status(401).json({error:'团队 AI 会话无效，请重新登录或选择团队'});}
 });
 app.use('/api/projects/:projectId/chat',chatRouter);
 const server=app.listen(0,'127.0.0.1',()=>process.send?.({port:(server.address() as any).port}));
}else{
 const workers=new Map<string,Promise<{port:number;secret:string;child:ChildProcess}>>();
 const requests=new Map<string,number>();
 const dataRoot=process.env.PM_MOBILE_AI_DATA_DIR || '/var/lib/pm-design-mobile-ai';
 function worker(key:string){
  if(workers.has(key))return workers.get(key)!;
  if(workers.size>=8)throw new Error('团队 AI 服务繁忙，请稍后重试');
  const promise=new Promise<{port:number;secret:string;child:ChildProcess}>((resolve,reject)=>{
   const folder=path.join(dataRoot,key);mkdirSync(folder,{recursive:true,mode:0o700});
   const config=process.env.PM_MOBILE_HERMES_CONFIG;
   if(!config || !existsSync(config))return reject(new Error('平台小P执行配置尚未就绪'));
   const target=path.join(folder,'hermes-cloud.json');if(!existsSync(target))symlinkSync(config,target);
   const secret=randomBytes(32).toString('hex');
   const child=fork(fileURLToPath(import.meta.url),['--team-worker'],{env:{...process.env,PM_DESIGN_DATA_DIR:folder,PM_MOBILE_AI_EXECUTOR:'1',PM_MOBILE_WORKER_SECRET:secret,PM_MOBILE_TEAM_KEY:key},stdio:['ignore','inherit','inherit','ipc']});
   const timer=setTimeout(()=>{child.kill();reject(new Error('团队 AI 执行服务启动超时'));},30000);
   child.once('message',(value:any)=>{if(Number.isInteger(value?.port)){clearTimeout(timer);resolve({port:value.port,secret,child});}});
   child.once('error',error=>{clearTimeout(timer);reject(error);});
   child.once('exit',()=>{clearTimeout(timer);workers.delete(key);reject(new Error('团队 AI 执行服务已停止'));});
  });workers.set(key,promise);promise.catch(()=>workers.delete(key));return promise;
 }
 app.get('/api/mobile-ai/health',(_req,res)=>res.json({ok:true,capabilities:['team-chat','team-writeback','run-recovery','isolated-xiaop','mobile-collaboration-v1','continuous-grill-me','single-pass-scoped-edits']}));
 app.use('/api/mobile-ai',async(req,res)=>{
  let slot='';const controller=new AbortController();res.on('close',()=>controller.abort());
  try{
   const target=mobileChatPath(req.path);
   if(!['GET','POST'].includes(req.method))return void res.sendStatus(405);
   if(!req.headers.authorization?.startsWith('Bearer '))return void res.status(401).json({error:'请先登录'});
   const verified=await authorize(req.headers.authorization.slice(7)),identity=mobileTeamIdentity(verified);
   slot=identity.key+':'+createHash('sha256').update(identity.userId).digest('hex');
   if((requests.get(slot)||0)>=8)return void res.status(429).json({error:'请求过于频繁，请稍后重试'});
   requests.set(slot,(requests.get(slot)||0)+1);
   const active=await worker(identity.key);
   const query=req.originalUrl.includes('?') ? '?'+req.originalUrl.split('?').slice(1).join('?') : '';
   const response=await fetch('http://127.0.0.1:'+active.port+target+query,{method:req.method,headers:{Authorization:req.headers.authorization,'Content-Type':'application/json','X-PM-Mobile-Worker':active.secret},...(req.method==='POST'?{body:JSON.stringify(req.body)}:{}),redirect:'error',signal:controller.signal});
   res.status(response.status).setHeader('Content-Type',response.headers.get('content-type') || 'application/json');
   res.setHeader('Cache-Control','no-store');res.setHeader('X-Accel-Buffering','no');
   if(response.body){const reader=response.body.getReader();try{while(true){const chunk=await reader.read();if(chunk.done)break;if(!res.write(chunk.value))await new Promise<void>(resolve=>{res.once('drain',resolve);res.once('close',resolve);});}}finally{await reader.cancel().catch(()=>{});}}
   res.end();
  }catch(error){if(!res.headersSent&&!controller.signal.aborted)res.status(502).json({error:error instanceof Error?error.message:'团队 AI 暂不可用'});else res.end();}
  finally{if(slot)requests.set(slot,Math.max(0,(requests.get(slot)||1)-1));}
 });
 app.listen(Number(process.env.PM_MOBILE_AI_PORT || 7465),'127.0.0.1',()=>console.log('PM Design mobile team AI ready'));
 process.on('SIGTERM',()=>{for(const promise of workers.values())void promise.then(w=>w.child.kill());setTimeout(()=>process.exit(0),1000).unref();});
}
