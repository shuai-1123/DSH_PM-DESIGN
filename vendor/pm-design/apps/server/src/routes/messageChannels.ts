import {createMemberPair,memberIdentity,visibleChannels,revokeMember,clearChannelMembers,adoptLegacyBinding} from '../messageChannels/members.js';
import {Router} from 'express';
import {randomUUID} from 'node:crypto';
import {authMiddleware} from '../auth.js';
import {channelDb,getChannel,listChannels,seal,unseal,pairing,channelDiagnostic,updateChannelWorkspace,canUseChannel,type Platform} from '../messageChannels/store.js';
import {startChannel,stopChannel} from '../messageChannels/runtime.js';
import {weixinRequest,weixinBase} from '../messageChannels/adapters.js';
import {executeMessage} from '../messageChannels/executor.js';
export const messageChannelsRouter=Router();messageChannelsRouter.use(authMiddleware);
const qrSessions=new Map<string,{qrcode:string;base:string;expires:number}>();
const dingSessions=new Map<string,{device:string;expires:number;next:number;interval:number}>();
async function dingRegistration(path:string,body:unknown){
 const response=await fetch('https://oapi.dingtalk.com/app/registration/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('钉钉授权服务暂不可用，请重试');
 const data=await response.json() as any;if(data.errcode!==0)throw new Error('钉钉扫码授权失败，请重试');return data;
}
messageChannelsRouter.post('/dingtalk/qr',async(req,res)=>{try{
 const init=await dingRegistration('init',{source:'DING_DWS_CLAW'});if(!init.nonce)throw new Error('未获取到钉钉授权凭据');
 const data=await dingRegistration('begin',{nonce:init.nonce});
 const url=new URL(data.verification_uri_complete);if(url.protocol!=='https:'||!(url.hostname==='dingtalk.com'||url.hostname.endsWith('.dingtalk.com')))throw new Error('钉钉授权地址无效');
 if(!data.device_code)throw new Error('未获取到钉钉二维码');
 const interval=Math.max(3,Math.min(30,Number(data.interval)||3))*1000;
 dingSessions.set(req.user!.id,{device:data.device_code,expires:Date.now()+Math.min(7200,Math.max(60,Number(data.expires_in)||7200))*1000,next:Date.now()+interval,interval});
 res.json({qrContent:url.href,interval});
 }catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.post('/dingtalk/poll',async(req,res)=>{try{
 const owner=req.user!.id,session=dingSessions.get(owner);if(!session||Date.now()>session.expires){dingSessions.delete(owner);res.json({status:'expired'});return;}
 if(Date.now()<session.next){res.json({status:'waiting'});return;}session.next=Date.now()+session.interval;
 const data=await dingRegistration('poll',{device_code:session.device});
 if(dingSessions.get(owner)!==session){res.json({status:'expired'});return;}
 if(data.status==='SUCCESS'){
 if(!data.client_id||!data.client_secret)throw new Error('钉钉授权未返回完整凭据，请重新扫码');
 const current=listChannels(owner).find(c=>c.platform==='dingtalk'),id=current?.id||randomUUID();
 const headers:Record<string,string>={};for(const name of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(name);if(value)headers[name]=value;}
 const secret=seal({...current?unseal(current.secret):{},appSecret:data.client_secret,headers});
 channelDb().prepare("INSERT INTO message_channels(id,owner,platform,appId,secret,enabled) VALUES(?,?,'dingtalk',?,?,1) ON CONFLICT(owner,platform) DO UPDATE SET appId=excluded.appId,secret=excluded.secret,enabled=1,status='disconnected',error=''").run(id,owner,data.client_id,secret);
 stopChannel(id);if(current&&current.appId!==data.client_id)clearChannelMembers(id);if(current&&current.appId!==data.client_id)channelDb().prepare("UPDATE message_channels SET sender='',pairHash='',pairExpires=0 WHERE id=?").run(id);
 dingSessions.delete(owner);void startChannel(id);res.json({status:'confirmed',command:`绑定 ${createMemberPair(getChannel(id)!,owner,headers)}`});return;
 }
 if(['FAIL','EXPIRED'].includes(data.status)){dingSessions.delete(owner);res.json({status:'expired'});return;}
 res.json({status:'waiting'});
 }catch(e){res.status(400).json({error:String(e).includes('UNIQUE')?'该机器人已绑定其他 PM Design 账号':(e as Error).message});}});
const executing=new Set<string>();
function owned(id:string,owner:string){const channel=getChannel(id);if(!channel||channel.owner!==owner)throw new Error('未找到消息渠道');return channel;}
messageChannelsRouter.get('/',(req,res)=>res.json({channels:visibleChannels(req.user!.id).map(c=>({...c,...(c.canManage?{diagnostic:channelDiagnostic(c.id)}:{})}))}));
messageChannelsRouter.put('/:id/sharing',(req,res)=>{try{const channel=owned(req.params.id,req.user!.id);if(channel.platform!=='dingtalk'||typeof req.body?.enabled!=='boolean')throw Error('共享配置无效');channelDb().prepare('INSERT INTO message_channel_shares VALUES(?,?) ON CONFLICT(channel_id) DO UPDATE SET enabled=excluded.enabled').run(channel.id,req.body.enabled?1:0);if(req.body.enabled){const headers:Record<string,string>={};for(const name of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(name);if(value)headers[name]=value;}adoptLegacyBinding(channel,req.user!.id,headers);}if(!req.body.enabled){stopChannel(channel.id);if(channel.enabled)void startChannel(channel.id);}res.json({ok:true});}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.delete('/:id/binding',(req,res)=>{revokeMember(req.params.id,req.user!.id);res.json({ok:true});});
messageChannelsRouter.post('/workspace',(req,res)=>{try{
 const headers:Record<string,string>={};for(const name of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(name);if(value)headers[name]=value;}
 updateChannelWorkspace(req.user!.id,headers);res.json({ok:true});
}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.post('/',(req,res)=>{try{
 const platform=req.body?.platform as Platform;if(!['dingtalk','feishu','weixin'].includes(platform))throw new Error('不支持的消息平台');
 const current=listChannels(req.user!.id).find(item=>item.platform===platform),id=current?.id||randomUUID();
 const appId=String(req.body?.appId||current?.appId||'').trim();if(appId.length>200)throw new Error('应用 ID 过长');
 const previous=current?unseal(current.secret):{headers:{}};
 const appSecret=typeof req.body?.appSecret==='string'&&req.body.appSecret.trim()?req.body.appSecret.trim():previous.appSecret;
 if(platform!=='weixin'&&(!appId||!appSecret))throw new Error('请填写应用 ID 和 Secret');
 if(appSecret&&appSecret.length>2000)throw new Error('Secret 格式无效');
 const headers:Record<string,string>={};for(const name of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(name);if(value)headers[name]=value;}
 const changed=!!current&&current.appId!==appId;
 const secret=seal({...previous,appSecret,headers});
 channelDb().prepare("INSERT INTO message_channels(id,owner,platform,appId,secret) VALUES(?,?,?,?,?) ON CONFLICT(owner,platform) DO UPDATE SET appId=excluded.appId,secret=excluded.secret,enabled=0,status='disconnected',error=''").run(id,req.user!.id,platform,appId,secret);
 stopChannel(id);if(changed)clearChannelMembers(id);if(changed)channelDb().prepare("UPDATE message_channels SET sender='',cursor='',pairHash='',pairExpires=0 WHERE id=?").run(id);
 res.json({id});
 }catch(error){res.status(400).json({error:String(error).includes('UNIQUE')?'该应用已绑定其他 PM Design 账号':error instanceof Error?error.message:'保存失败'});}});
messageChannelsRouter.post('/:id/connect',async(req,res)=>{try{const channel=owned(req.params.id,req.user!.id);const secrets=unseal(channel.secret);if(channel.platform==='weixin'&&!secrets.botToken)throw new Error('请先扫码登录微信');const headers:Record<string,string>={};for(const name of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(name);if(value)headers[name]=value;}channelDb().prepare('UPDATE message_channels SET secret=? WHERE id=?').run(seal({...secrets,headers}),channel.id);channelDb().prepare('UPDATE message_channels SET enabled=1 WHERE id=?').run(channel.id);void startChannel(channel.id);res.json({ok:true});}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.post('/:id/disconnect',(req,res)=>{try{const channel=owned(req.params.id,req.user!.id);channelDb().prepare('UPDATE message_channels SET enabled=0 WHERE id=?').run(channel.id);stopChannel(channel.id);res.json({ok:true});}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.post('/:id/pair',(req,res)=>{try{const channel=getChannel(req.params.id);if(!channel||!canUseChannel(channel,req.user!.id))return res.sendStatus(404);const headers:Record<string,string>={};for(const name of ['authorization','x-pm-cloud-data-base','x-pm-xiaop-token']){const value=req.get(name);if(value)headers[name]=value;}res.json({command:`绑定 ${createMemberPair(channel,req.user!.id,headers)}`,expiresIn:600});}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.get('/:id/jobs',(req,res)=>{try{const channel=getChannel(req.params.id);if(!channel||!canUseChannel(channel,req.user!.id))return res.sendStatus(404);res.json({jobs:channelDb().prepare('SELECT id,input,status,output,createdAt FROM message_channel_jobs WHERE channelId=? AND owner=? ORDER BY createdAt DESC LIMIT 30').all(req.params.id,req.user!.id)});}catch(e){res.status(404).json({error:(e as Error).message});}});
messageChannelsRouter.post('/jobs/:id/execute',async(req,res)=>{const job=channelDb().prepare('SELECT * FROM message_channel_jobs WHERE id=?').get(req.params.id) as any;try{if(!job)throw new Error('任务不存在');const channel=getChannel(job.channelId);if(!channel||job.owner!==req.user!.id)throw new Error('任务不存在或无权执行');const identity=memberIdentity(channel,job.sender);if(!channel.enabled||!identity||identity.owner!==req.user!.id||identity.key!==job.bindingKey||job.status!=='running'||executing.has(job.id))throw new Error('任务不可执行');if(channelDb().prepare("UPDATE message_channel_jobs SET status='executing' WHERE id=? AND status='running'").run(job.id).changes!==1)throw new Error('任务已被执行');executing.add(job.id);(req as any).messageChannelJob=job;const controller=new AbortController();res.on('close',()=>{if(!res.writableEnded)controller.abort();});const timer=setTimeout(()=>controller.abort(),1200000);try{
 const stream=req.get('accept')==='text/event-stream';
 const send=(event:unknown)=>{if(stream&&!res.destroyed)res.write(`data: ${JSON.stringify(event)}\n\n`);};
 if(stream){res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache','X-Accel-Buffering':'no'});res.flushHeaders();}
 const heartbeat=stream?setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},15000):undefined;
 try{const output=await executeMessage(req,job,controller.signal,send);if(stream){send({type:'done',output});res.end();}else res.json({output});}
 catch(e){if(stream){send({type:'error',message:(e as Error).message});res.end();}else throw e;}
 finally{if(heartbeat)clearInterval(heartbeat);}
 }finally{clearTimeout(timer);executing.delete(job.id);}}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.post('/:id/weixin/qr',async(req,res)=>{try{const channel=owned(req.params.id,req.user!.id);if(channel.platform!=='weixin')throw new Error('不是微信渠道');const data=await weixinRequest('https://ilinkai.weixin.qq.com','/ilink/bot/get_bot_qrcode?bot_type=3','',{local_token_list:[]});if(!data.qrcode||!data.qrcode_img_content)throw new Error('未获取到二维码');qrSessions.set(channel.id,{qrcode:data.qrcode,base:'https://ilinkai.weixin.qq.com',expires:Date.now()+300000});res.json({qrContent:data.qrcode_img_content});}catch(e){res.status(400).json({error:(e as Error).message});}});
messageChannelsRouter.post('/:id/weixin/poll',async(req,res)=>{try{const channel=owned(req.params.id,req.user!.id),session=qrSessions.get(channel.id);if(!session||Date.now()>session.expires)throw new Error('二维码已过期，请重新获取');const verify=String(req.body?.verifyCode||'');const data=await weixinRequest(session.base,'/ilink/bot/get_qrcode_status?qrcode='+encodeURIComponent(session.qrcode)+(verify?'&verify_code='+encodeURIComponent(verify):''),'');if(data.status==='scaned_but_redirect'&&data.redirect_host)session.base=weixinBase(data.redirect_host.startsWith('https://')?data.redirect_host:'https://'+data.redirect_host);if(data.status==='confirmed'){if(!data.bot_token||!data.ilink_bot_id||!data.ilink_user_id)throw new Error('微信登录返回不完整');const secret=seal({...unseal(channel.secret),botToken:data.bot_token,baseUrl:weixinBase(data.baseurl)});channelDb().prepare("UPDATE message_channels SET appId=?,sender=?,secret=?,cursor='',enabled=1 WHERE id=?").run(data.ilink_bot_id,data.ilink_user_id,secret,channel.id);qrSessions.delete(channel.id);void startChannel(channel.id);}res.json({status:data.status});}catch(e){res.status(400).json({error:(e as Error).message});}});
