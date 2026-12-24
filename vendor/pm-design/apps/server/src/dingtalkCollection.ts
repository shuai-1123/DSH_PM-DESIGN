import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';import {createHash} from 'node:crypto';import fs from 'node:fs';import path from 'node:path';
import {DATA_DIR} from './config.js';import {getLocalAgentEnv} from './agents/localPath.js';
import type {CollectedMessage} from '../../shared/requirementCollection.js';
const exec=promisify(execFile);
function command(){if(process.env.PM_DESIGN_DWS_BIN)return process.env.PM_DESIGN_DWS_BIN;
 if(process.platform==='win32'){const dirs=(getLocalAgentEnv().PATH||'').split(path.delimiter),roots=[...dirs,...(process.env.APPDATA?[path.join(process.env.APPDATA,'npm')]:[])];for(const dir of roots){for(const p of [path.join(dir,'dws.exe'),path.join(dir,'node_modules','dingtalk-workspace-cli','vendor','dws.exe')])if(fs.existsSync(p)&&fs.statSync(p).isFile())return p;}return 'dws.exe';}return 'dws';}

export function collectionEnvironment(userId:string,root=path.join(DATA_DIR,'requirement-collection')){
 const dir=path.join(root,createHash('sha256').update(userId).digest('hex'));fs.mkdirSync(dir,{recursive:true,mode:0o700});
 return getLocalAgentEnv({DWS_CONFIG_DIR:path.join(dir,'config'),DWS_KEYCHAIN_DIR:path.join(dir,'credentials'),DWS_NO_UPDATE_CHECK:'1'});
}
async function run(user:string,args:string[],json=true){
 try{const {stdout}=await exec(command(),args,{env:collectionEnvironment(user),timeout:120000,maxBuffer:16*1024*1024,windowsHide:true});return json?JSON.parse(stdout):stdout.trim();}
 catch(e){if((e as any).code==='ENOENT')throw Error('未检测到钉钉 CLI，请先安装 dws 或配置 PM_DESIGN_DWS_BIN');throw Error('钉钉 CLI 执行失败，请检查组织 CLI 访问权限、账号授权及版本；未推进采集进度');}
}
export async function dwsAvailable(user:string){try{return {available:true,version:String(await run(user,['version'],false)).slice(0,120)};}catch(e){return {available:false,version:'',error:(e as Error).message};}}
export async function collectionProfiles(user:string){const data=await run(user,['profile','list','--format','json']);if(data.success===false||!Array.isArray(data.profiles))throw Error('当前 CLI 账号列表格式不兼容，请升级 dws');return data.profiles.map((p:any)=>({profile:String(p.profile||''),corpName:String(p.corpName||''),userName:String(p.userName||''),userId:String(p.userId||''),status:String(p.status||'')})).filter((p:any)=>/^[^:\s]+:[^:\s]+$/.test(p.profile));}
const logins=new Map<string,{busy:boolean;error:string}>();
export function loginState(user:string){return logins.get(user)||{busy:false,error:''};}
export async function startCollectionLogin(user:string,onSuccess:()=>void){
 if(loginState(user).busy)return;const available=await dwsAvailable(user);if(!available.available)throw Error(available.error);logins.set(user,{busy:true,error:''});
 const child=spawn(command(),['auth','login'],{env:collectionEnvironment(user),stdio:'ignore',windowsHide:true});
 const timer=setTimeout(()=>child.kill(),300000);timer.unref();let finished=false;
 const finish=(ok:boolean)=>{if(finished)return;finished=true;clearTimeout(timer);logins.set(user,{busy:false,error:ok?'':'授权未完成，请重新连接；企业未开通时需管理员批准'});if(ok)onSuccess();};child.once('error',()=>finish(false));child.once('exit',code=>finish(code===0));
}
function plain(value:any):string{if(typeof value==='string'){try{const parsed=JSON.parse(value);return plain(parsed);}catch{return value;}}if(value&&typeof value==='object')return String(value.text||value.content||'');return '';}
export function normalizeDwsMessages(raw:any,mentioned=false):CollectedMessage[]{
 if(raw?.success===false||raw?.status==='partial_failure'||raw?.complete===false||raw?.data?.complete===false)throw Error('消息采集未完整完成，未推进采集进度');
 const payload=raw?.data??raw,result=payload?.result??payload;
 if(result?.hasMore!==undefined&&result.hasMore!==false||result?.complete===false)throw Error('消息分页尚未完成，未推进采集进度');
 if(!Array.isArray(result?.conversationMessagesList))throw Error('消息返回结构不兼容，请升级 dws；未推进采集进度');
 const rows:CollectedMessage[]=[];
 for(const group of result.conversationMessagesList){if(!Array.isArray(group.messages))throw Error('会话消息格式无效');for(const m of group.messages){
  const messageId=String(m.messageId||m.openMessageId||m.id||''),conversationId=String(m.conversationId||group.openConversationId||group.conversationId||'');
  const text=plain(m.text??m.content);if(!text)continue;
  let time=m.sendTime??m.createTime??m.timestamp??m.sentAt;const numeric=Number(time);if(time!==''&&Number.isFinite(numeric)&&numeric>0)time=new Date(numeric<100000000000?numeric*1000:numeric).toISOString();else if(typeof time==='string'&&/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(time))time=time.replace(' ','T')+'+08:00';
  if(!messageId||!conversationId||!Number.isFinite(Date.parse(time)))throw Error('消息缺少稳定标识或时间，未推进采集进度');
  const single=m.singleChat??group.singleChat;const type=typeof single==='boolean'?(single?'private':'group'):String(m.conversationType??group.conversationType??'').toLowerCase();
  rows.push({messageId,conversationId,conversationName:String(group.title||group.name||conversationId),senderId:String(m.senderUserId||m.senderId||''),sender:String(m.senderName||m.sender||'未知发送人'),text:text.slice(0,20000),sentAt:new Date(time).toISOString(),kind:['1','single','private','singlechat','dm'].includes(type)?'private':['2','group','groupchat'].includes(type)||mentioned?'group':'unknown',mentioned,replyTo:String(m.replyToMessageId||m.replyTo||m.quotedMessage?.openMessageId||m.quotedMessage?.messageId||'')});
 }}return rows;
}
export function parseDwsIdentity(raw:any,userId:string):string{
 if(raw?.success===false)throw Error('无法核验钉钉本人身份，未推进采集进度');
 const ids=new Set<string>();
 const visit=(v:any)=>{if(Array.isArray(v)){v.forEach(visit);return;}if(!v||typeof v!=='object')return;if(String(v.userId??v.orgUserId??'')===userId&&typeof v.openDingTalkId==='string'&&v.openDingTalkId)ids.add(v.openDingTalkId);Object.values(v).forEach(visit);};visit(raw?.result??raw);
 if(ids.size!==1)throw Error('无法唯一核验钉钉本人消息标识，未推进采集进度');return [...ids][0];
}
const identities=new Map<string,{openId:string;expires:number}>();
async function ownMessageIdentity(user:string,profile:string){const key=user+'\0'+profile,cached=identities.get(key);if(cached&&cached.expires>Date.now())return cached.openId;const openId=parseDwsIdentity(await run(user,['--profile',profile,'contact','user','get-self','--format','json']),profile.split(':')[1]);identities.set(key,{openId,expires:Date.now()+300000});return openId;}
/** Consume explicit pages; never publish a partial range or advance its checkpoint. */
export async function collectDwsMessagePages(fetchPage:(cursor:string)=>Promise<any>,mentioned=false){
 const seen=new Set<string>(['0']),messages=new Map<string,CollectedMessage>();let cursor='0';
 for(let page=0;page<500;page++){
  const raw=await fetchPage(cursor),payload=raw?.data??raw,result=payload?.result??payload;
  const layers=[raw,payload,result];
  if(layers.some(v=>v?.success===false||v?.status==='partial_failure'||Number(v?.failedCount||0)>0||(Array.isArray(v?.failures)&&v.failures.length)||v?.paginationKnown===false||v?.truncated===true||v?.partial===true))throw Error('消息采集未完整完成，未推进采集进度');
  if(result?.hasMore!==true&&layers.some(v=>v?.complete===false))throw Error('消息采集未完整完成，未推进采集进度');
  if(typeof result?.hasMore!=='boolean')throw Error('消息分页状态不明确，未推进采集进度');
  // A single page can be incomplete only because the range has another page.
  if(!result.hasMore&&layers.some(v=>v?.complete===false))throw Error('消息采集未完整完成，未推进采集进度');
  for(const m of normalizeDwsMessages({result:{...result,hasMore:false,complete:true}},mentioned))messages.set(m.conversationId+'\0'+m.messageId,m);
  if(!result.hasMore)return [...messages.values()];
  const next=result.nextCursor;
  if((typeof next!=='string'&&typeof next!=='number')||!String(next).trim()||!Number.isFinite(typeof next==='number'?next:0)||seen.has(String(next)))throw Error('消息分页游标缺失或重复，未推进采集进度');
  cursor=String(next);seen.add(cursor);
 }
 throw Error('消息分页超过安全上限，请缩短首次采集时间范围；未推进采集进度');
}
export async function fetchCollectionMessages(user:string,profile:string,start:string,end:string,mentions:boolean){
 const args=['--profile',profile,'chat','message',mentions?'list-mentions':'list-all','--start',start,'--end',end,'--limit','100','--format','json'];
 const rows=await collectDwsMessagePages(cursor=>run(user,[...args,'--cursor',cursor]),mentions);const ownId=await ownMessageIdentity(user,profile);const normalized=rows.map(m=>m.senderId===ownId?{...m,senderId:profile.split(':')[1]}:m);try{return await enrichDwsReactions(user,profile,normalized);}catch{return normalized.map(m=>({...m,reactionError:'图标回应读取失败，不能据此确认未回复'}));}
}

export async function logoutCollection(user:string,profile:string){if(profile)await run(user,['auth','logout','--profile',profile],false);}

export function normalizeConversationContext(raw:any,message:CollectedMessage){
 if(raw?.success===false||raw?.status==='partial_failure'||Number(raw?.failedCount||0)>0||(Array.isArray(raw?.failures)&&raw.failures.length))throw Error('聊天上下文读取失败，保留已采集内容');const result=raw?.data?.result??raw?.result??raw?.data??raw;const messages=result?.messages;if(!Array.isArray(messages))throw Error('聊天上下文返回结构不兼容');
 const rows=normalizeDwsMessages({result:{conversationMessagesList:[{openConversationId:message.conversationId,title:message.conversationName,singleChat:message.kind==='private',messages}],hasMore:false}});
 if(rows.some(m=>m.conversationId!==message.conversationId))throw Error('上下文不属于原会话');return {messages:rows,hasMore:result.hasMore===true,cursor:result.nextCursor};
}
export async function fetchConversationContext(user:string,profile:string,message:CollectedMessage,direction:string,time:string){
 const target=message.kind==='private'?['--open-dingtalk-id',message.senderId]:['--conversation-id',message.conversationId];
 if(message.kind==='private'&&(!message.senderId||message.senderId===profile.split(':')[1]))throw Error('私聊对象标识缺失');
 const raw=await run(user,['--profile',profile,'--timeout','30','chat','message','list',...target,'--time',String(Date.parse(time)),'--direction',direction,'--limit','30','--format','json']);
 const result=normalizeConversationContext(raw,message),ownId=await ownMessageIdentity(user,profile);return {...result,messages:result.messages.map(m=>m.senderId===ownId?{...m,senderId:profile.split(':')[1]}:m)};
}

export function normalizeDwsReactions(raw:any){if(raw?.success===false||!Array.isArray(raw?.result?.messages))throw Error('图标回应读取失败');return new Map<string,NonNullable<CollectedMessage['reactions']>>(raw.result.messages.map((m:any)=>[String(m.openMessageId),Array.isArray(m.emotionReplyList)?m.emotionReplyList.flatMap((r:any)=>(Array.isArray(r.replyUsers)?r.replyUsers:[]).map((u:any)=>({emoji:String(r.emoji||r.text||'回应'),senderId:typeof u==='object'?String(u.openDingTalkId||u.userId||''):'',sender:typeof u==='string'?u:String(u.name||u.userName||''),identity:typeof u==='object'&&(u.openDingTalkId||u.userId)?'verified':'name_only'}))):[]]));}
export async function enrichDwsReactions(user:string,profile:string,messages:CollectedMessage[]){
 if(!messages.length)return messages;const profiles=await collectionProfiles(user),name=profiles.find((p:any)=>p.profile===profile)?.userName||'',ownId=await ownMessageIdentity(user,profile);const reactions=new Map<string,NonNullable<CollectedMessage['reactions']>>();
 for(let i=0;i<messages.length;i+=50){const ids=[...new Set(messages.slice(i,i+50).map(m=>m.messageId))];const values=normalizeDwsReactions(await run(user,['--profile',profile,'chat','message','list-emotion-replies','--msg-ids',ids.join(','),'--format','json']));if(ids.some(id=>!values.has(id)))throw Error('钉钉图标回应返回不完整');for(const [id,items]of values)reactions.set(id,items.map(r=>({...r,own:r.senderId?r.senderId===ownId||r.senderId===profile.split(':')[1]:!!name&&r.sender===name})));}
 return messages.map(m=>({...m,reactions:reactions.get(m.messageId)||[]}));
}
export async function downloadDwsCollectionImage(user:string,profile:string,message:CollectedMessage,key:string){const os=await import('node:os');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pm-collection-image-'));try{const output=path.join(dir,'image');await run(user,['--profile',profile,'chat','message','download-media','--type','mediaId','--resource-id',key,'--message-id',message.messageId,'--open-conversation-id',message.conversationId,'--output',output,'--format','json']);if(fs.statSync(output).size>8*1024*1024)throw Error('图片超过8MB');return fs.readFileSync(output);}finally{fs.rmSync(dir,{recursive:true,force:true});}}
