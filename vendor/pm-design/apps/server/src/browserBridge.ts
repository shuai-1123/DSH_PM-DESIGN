import {PlaywrightBrowser} from './playwrightBrowser.js';
import {Router} from 'express';
import {randomBytes} from 'node:crypto';
import {authMiddleware} from './auth.js';
export type BrowserSession={scope?:string;provider?:'playwright';driver?:PlaywrightBrowser;connecting?:boolean;connectionError?:string;chatBusy?:boolean;elements?:any[];page?:{title:string;url:string};approval?:{id:string;action:string;element:string;label:string;value?:string;decision?:boolean};owner:string;expires:number;connected:boolean;queue:any[];result:any;pending:string|null;pendingAt?:number};
export class BrowserSessions {
 sessions=new Map<string,BrowserSession>();
 create(owner:string,scope=''){for(const [k,v] of this.sessions)if(v.expires<Date.now()||(v.owner===owner&&(v.scope||'')===scope)){v.driver?.close();this.sessions.delete(k);}const token=randomBytes(24).toString('hex');this.sessions.set(token,{owner,scope,expires:Date.now()+3600000,connected:false,queue:[],result:null,pending:null});return token;}
 get(token:string){const s=this.sessions.get(token);if(!s||s.expires<Date.now()){s?.driver?.close();this.sessions.delete(token);return null;}return s;}
 connected(owner:string,scope=''){for(const [token,s] of this.sessions)if(this.get(token)===s&&s.owner===owner&&(s.scope||'')===scope&&s.connected)return s;return null;}
 alive(s:BrowserSession){for(const token of this.sessions.keys())if(this.get(token)===s)return true;return false;}
 async approve(s:BrowserSession,args:any,signal?:AbortSignal,notify?:(message:string)=>void){
  const item=s.elements?.find(e=>e.id===args.element);const approval={id:randomBytes(12).toString('hex'),action:String(args.action),element:String(args.element),label:String(item?.label||args.element),...(args.value!==undefined?{value:String(args.value)}:{})};
  s.approval=approval;notify?.('等待确认网页操作，请在右下角网页助手中允许或拒绝');
  try{const until=Date.now()+120000;while(Date.now()<until){signal?.throwIfAborted();if(!this.alive(s)||!s.connected)throw Error('网页已断开');if(s.approval?.decision!==undefined){if(!s.approval.decision)throw Error('用户已拒绝本次网页操作');return;}await new Promise(r=>setTimeout(r,150));}throw Error('网页操作确认超时，未执行');}finally{if(s.approval?.id===approval.id)s.approval=undefined;}
 }
 async execute(s:BrowserSession,args:any,signal?:AbortSignal){
  if(s.driver){
   try{if(!this.alive(s)||!s.connected)throw Error('网页已断开');s.pending='playwright';s.pendingAt=Date.now();const result=await s.driver.execute(args,signal);s.result=result;if(args.action==='read')s.elements=result.elements||[];if(result.url)s.page={url:result.url,title:result.title||s.page?.title||''};return result;}
   catch(error){if(signal?.aborted||/断开|超时/.test((error as Error).message)){s.connected=false;s.connectionError=(error as Error).message;s.driver.close();}throw error;}finally{s.pending=null;}
  }
  const id=this.command(s,args.action,args.element,args.value);const until=Date.now()+45000;
  try{while(Date.now()<until){signal?.throwIfAborted();if(!this.alive(s)||!s.connected)throw Error('网页已断开');if(s.pending!==id){if(s.result?.error)throw Error(s.result.error);const result=s.result;return result;}await new Promise(r=>setTimeout(r,100));}throw Error('网页操作超时，执行结果未知；请重新读取核对，禁止自动重试修改操作');}
  finally{if(s.pending===id){s.pending=null;s.queue=s.queue.filter(c=>c.id!==id);s.elements=[];}}
 }

 command(s:BrowserSession,action:string,element?:string,value?:string){if(!s.connected)throw Error('请先在浏览器扩展中连接标签页');if(s.pending)throw Error('上一个操作尚未完成，请等待或断开重连');if(!['read','styles','capture','click','input','select','scroll'].includes(action))throw Error('不支持的操作');const id=randomBytes(12).toString('hex');s.queue.push({id,action,element:String(element||'').slice(0,80),value:String(value||'').slice(0,10000)});s.pending=id;s.pendingAt=Date.now();s.result=null;return id;}
}
export const browserSessions=new BrowserSessions();
export const browserBridgeRouter=Router();
browserBridgeRouter.use((req,res,next)=>{const ip=req.socket.remoteAddress||'';if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip))return res.status(403).json({error:'浏览器连接仅限本机'});next();});
browserBridgeRouter.post('/playwright',authMiddleware,(req,res)=>{
 const scope=String(req.body?.scope||'');if(!scope||scope.length>350)return res.status(400).json({error:'请先打开需求对话，再连接网页'});
 const token=browserSessions.create(req.user!.id,scope),session=browserSessions.get(token)!;
 session.provider='playwright';session.connecting=true;session.driver=new PlaywrightBrowser('PM Design · '+scope.slice(0,60));
 session.driver.connect().then(result=>{if(!browserSessions.alive(session))return;session.connected=true;session.result=result;session.elements=result.elements||[];session.page={url:result.url,title:result.title};}).catch(error=>{if(browserSessions.alive(session))session.connectionError=(error as Error).message;session.driver?.close();}).finally(()=>{session.connecting=false;});
 res.json({token,provider:'playwright',connecting:true});
});
browserBridgeRouter.post('/pair',authMiddleware,(req,res)=>res.json({token:browserSessions.create(req.user!.id,String(req.body?.scope||'')),expiresIn:3600}));
// A one-hour capability only permits the explicitly connected tab; no account token is shared.
browserBridgeRouter.use((req,res,next)=>{const token=String(req.headers['x-pm-browser-token']||req.body?.token||'');const s=browserSessions.get(token);if(!s)return res.status(401).json({error:'连接已过期，请重新配对'});res.locals.session=s;res.locals.token=token;next();});
browserBridgeRouter.post('/approval',authMiddleware,(req,res)=>{const s=res.locals.session as BrowserSession;if(req.user!.id!==s.owner)return res.status(403).json({error:'无权确认此连接'});if(!s.approval||s.approval.id!==req.body?.id||typeof req.body?.allow!=='boolean')return res.status(409).json({error:'确认请求已失效'});s.approval.decision=req.body.allow;res.json({ok:true});});
browserBridgeRouter.post('/connect',(req,res)=>{res.locals.session.connected=true;res.json({ok:true});});
browserBridgeRouter.get('/poll',(req,res)=>{res.json({command:res.locals.session.queue.shift()||null});});
browserBridgeRouter.post('/result',(req,res)=>{const s=res.locals.session as BrowserSession;if(req.body?.id!==s.pending)return res.status(409).json({error:'操作已失效'});const value=req.body?.result;if(JSON.stringify(value).length>12000000)return res.status(413).json({error:'页面结果过大'});s.result=value;if(value?.elements&&value?.capabilities)s.elements=value.elements;if(value?.url)s.page={url:String(value.url),title:String(value.title||s.page?.title||'')};s.pending=null;res.json({ok:true});});
browserBridgeRouter.get('/state',(req,res)=>{const s=res.locals.session;if(s.pending&&Date.now()-(s.pendingAt||0)>45000){s.pending=null;s.queue=[];s.result={error:'操作超时，执行结果未知，请重新读取页面核对后再操作'};}res.json({connected:s.connected,provider:s.provider,connecting:s.connecting,connectionError:s.connectionError,scope:s.scope,pending:s.pending,result:s.result?.image?{...s.result,image:undefined}:s.result,approval:s.approval,page:s.page,chatBusy:!!s.chatBusy});});
browserBridgeRouter.post('/command',(req,res)=>{try{if(res.locals.session.chatBusy)throw Error('AI 正在操作网页');res.json({id:browserSessions.command(res.locals.session,req.body.action,req.body.element,req.body.value)});}catch(e){res.status(400).json({error:(e as Error).message});}});
browserBridgeRouter.post('/disconnect',(req,res)=>{res.locals.session.driver?.close();browserSessions.sessions.delete(res.locals.token);res.json({ok:true});});
