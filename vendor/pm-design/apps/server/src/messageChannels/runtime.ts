import {acceptMemberPair,memberIdentity} from './members.js';
import {markdownFile,singleMessageBody,attachmentError,type MarkdownFile} from './documents.js';
import {readSse} from '../hermesCloud.js';
import {PORT} from '../config.js';
import {startAdapter,type Incoming} from './adapters.js';
import {getChannel,listChannels,channelDb,unseal,status,acceptPair,createJob,finishJob,channelDiagnostic,channelWorkspaceKey,channelMemberEvents} from './store.js';
const running=new Map<string,{controller:AbortController;stop:()=>void;queue:Promise<void>;pending:number;activeJob?:AbortController;activeOwner?:string}>();
channelMemberEvents.on('changed',({channelId,owner}:{channelId?:string;owner:string})=>{for(const [id,w] of running)if((!channelId||channelId===id)&&w.activeOwner===owner)w.activeJob?.abort();});
export function stopChannel(id:string){const item=running.get(id);if(item){item.controller.abort();item.stop();running.delete(id);}status(id,'disconnected');}
async function receive(id:string,message:Incoming){const channel=getChannel(id),worker=running.get(id);if(!channel?.enabled||!worker||worker.controller.signal.aborted)return;
 if(acceptMemberPair(channel,message.sender,message.text,message.privateChat)||acceptPair(channel,message.sender,message.text,message.privateChat)){channelDiagnostic(id,'绑定成功');await message.reply('已绑定 PM Design，可以发送需求操作指令。');return;}
 if(/^绑定(?:\s|$)/.test(message.text.trim())){
  channelDiagnostic(id,message.privateChat?'绑定码无效或已过期':'绑定需要在机器人私聊中完成');
  await message.reply(message.privateChat?'绑定码无效或已过期，请在 PM Design 重新获取，并完整复制绑定指令。':'请在机器人私聊中发送绑定指令。');return;
 }
 const identity=memberIdentity(channel,message.sender);if(!identity)return;
 // A shared robot only handles private conversations: do not publish personal data into a group.
 if(channel.platform==='dingtalk'&&!message.privateChat){await message.reply('请在机器人私聊中操作 PM Design，保护个人数据。');return;}
 if(/^\/应用(?:联调)?$/.test(message.text.trim())){await message.reply('应用集成已移除，请通过消息渠道发送需求操作指令。');return;}
 if(message.text.trim()==='/停止'){const ownTask=worker.activeOwner===identity.owner?worker.activeJob:undefined;ownTask?.abort();await message.reply(ownTask?'已请求停止当前任务，请核对已完成的变更。':'当前没有正在执行的任务。');return;}
 if(/^\/(?:导出|重发文件)$/.test(message.text.trim())){
  const job=channelDb().prepare("SELECT COALESCE(d.content,j.output) AS output FROM message_channel_jobs j LEFT JOIN message_channel_documents d ON d.jobId=j.id WHERE j.channelId=? AND j.sender=? AND j.conversation=? AND j.owner=? AND j.status IN ('completed','delivery_failed') AND j.output<>'' ORDER BY j.createdAt DESC LIMIT 1").get(id,message.sender,message.conversation,identity.owner) as {output:string}|undefined;
  if(!job||!message.replyFile){await message.reply('暂无可导出的内容。请先生成需求分析或 PRD。');return;}
  try{await message.replyFile(markdownFile(job.output));await message.reply('Markdown 文件已发送。');}catch(error){const detail=attachmentError(error);channelDiagnostic(id,detail);await message.reply(detail);}return;
 }
 if(message.text.trim()==='/状态'){const job=channelDb().prepare('SELECT status,input FROM message_channel_jobs WHERE channelId=? AND sender=? AND conversation=? AND owner=? ORDER BY createdAt DESC LIMIT 1').get(id,message.sender,message.conversation,identity.owner) as any;await message.reply(job?`最近任务：${job.input}\n状态：${job.status}`:'暂无执行记录');return;}
 if(!message.id||!message.conversation||message.text.length>12000||worker.pending>=10)return;
 const queuedWorkspace=channelWorkspaceKey(identity.headers);
 const jobId=createJob(channel,message.id,message.sender,message.conversation,message.text,identity);if(!jobId)return;
 worker.pending++;
 worker.queue=worker.queue.then(async()=>{
  if(worker.controller.signal.aborted||(channelDb().prepare('SELECT status FROM message_channel_jobs WHERE id=?').get(jobId) as any)?.status==='cancelled'){finishJob(jobId,'cancelled','连接已断开，任务未执行');return;}
  finishJob(jobId,'running','');
  const taskController=new AbortController();worker.activeJob=taskController;worker.activeOwner=identity.owner;
  try{
   // Authentication is rechecked by the same server middleware as normal UI requests.
   const current=getChannel(id)!;const currentIdentity=memberIdentity(current,message.sender);if(!current.enabled||!currentIdentity||currentIdentity.owner!==identity.owner||currentIdentity.key!==identity.key)throw new Error('账号绑定或工作空间已变更');
   const secrets={headers:currentIdentity.headers};
   if(channelWorkspaceKey(secrets.headers)!==queuedWorkspace)throw new Error('工作空间已切换，请在当前工作空间重新发送指令');
   let deliveryFailed=false;
   const deliver=async(text:string,markdown=false)=>{if(!text||worker.controller.signal.aborted||taskController.signal.aborted)return;const latest=getChannel(id),bound=latest&&memberIdentity(latest,message.sender);if(!latest?.enabled||bound?.owner!==identity.owner||bound?.key!==identity.key)throw Error('账号绑定已变更，停止回传');try{if(markdown&&message.replyMarkdown){try{await message.replyMarkdown(text);}catch{await message.reply(text);}}else await message.reply(text);}catch{deliveryFailed=true;}};
   await deliver('收到，正在处理…');
   const response=await fetch(`http://127.0.0.1:${PORT}/api/message-channels/jobs/${jobId}/execute`,{method:'POST',headers:{...secrets.headers,'Content-Type':'application/json',Accept:'text/event-stream'},body:'{}',signal:AbortSignal.any([worker.controller.signal,taskController.signal,AbortSignal.timeout(1200000)])});
   if(!response.ok){const result=await response.json() as any;throw new Error(response.status===401?'PM Design 登录已过期，请在消息渠道中重新连接':result.error||'执行失败');}
   let document:MarkdownFile|undefined;
   let output='',done=false;
   if(response.headers.get('content-type')?.includes('text/event-stream')&&response.body){
    for await(const raw of readSse(response.body)){
     const event=JSON.parse(raw);
     if(event.type==='document'&&typeof event.content==='string'&&event.content.trim())document=markdownFile(event.content);
     if(event.type==='error')throw new Error(event.message||'执行失败，已显示的内容可能不完整');
     if(event.type==='done'){done=true;output=String(event.output||'任务执行结束');}
    }
    if(!done)throw new Error('回复连接中断，未收到完整正文，请在 PM Design 核对执行结果');
   }else{const result=await response.json() as any;output=String(result.output||'任务执行结束');}
   finishJob(jobId,'completed',output);
   // Deliver the validated final output once, rather than posting streamed fragments.
   const body=singleMessageBody(output,current.platform);
   await deliver(body.text,true);
   if(!document&&(body.shortened||/(?:\.md\b|markdown|md文件)/i.test(message.text)||/^#{1,6}\s+/m.test(output)))document=markdownFile(output);
   if(document)channelDb().prepare('INSERT OR REPLACE INTO message_channel_documents(jobId,content) VALUES(?,?)').run(jobId,document.content);
   if(document&&message.replyFile&&!taskController.signal.aborted&&!worker.controller.signal.aborted&&memberIdentity(getChannel(id)!,message.sender)?.key===identity.key){try{await message.replyFile(document);}catch(error){deliveryFailed=true;const detail=attachmentError(error);channelDiagnostic(id,detail);await deliver(detail);}}
   if(deliveryFailed){finishJob(jobId,'delivery_failed',output);status(id,'error','任务已执行，但部分消息回传失败，请在 PM Design 核对结果。');}
  }catch(error){const messageText=worker.controller.signal.aborted||taskController.signal.aborted?'任务已中断，请在 PM Design 核对执行结果':error instanceof Error?error.message:'执行失败';finishJob(jobId,'failed',messageText);if(!worker.controller.signal.aborted&&memberIdentity(getChannel(id)!,message.sender)?.key===identity.key)try{await message.reply(messageText);}catch{/* visible in execution history */}}
  finally{worker.activeJob=undefined;worker.activeOwner=undefined;}
 }).catch(()=>finishJob(jobId,'failed','任务执行异常')).finally(()=>{worker.pending--;});
}
export async function startChannel(id:string,adapter:typeof startAdapter=startAdapter){stopChannel(id);const channel=getChannel(id);if(!channel?.enabled)return;const worker={controller:new AbortController(),stop:()=>{},queue:Promise.resolve(),pending:0};running.set(id,worker);status(id,'connecting');try{const stop=await adapter(channel,unseal(channel.secret),worker.controller.signal,message=>{void receive(id,message).catch(()=>status(id,'error','消息接收失败'));},(state,error)=>{if(!worker.controller.signal.aborted)status(id,state,error);},cursor=>channelDb().prepare('UPDATE message_channels SET cursor=? WHERE id=?').run(cursor,id));worker.stop=stop;if(worker.controller.signal.aborted)stop();}catch{if(!worker.controller.signal.aborted){status(id,'error','连接失败，请检查凭证、平台配置和网络');running.delete(id);}}}
export function restoreChannels(){channelDb().prepare("UPDATE message_channel_jobs SET status='interrupted',output='服务重启中断，请检查实际结果后再操作' WHERE status IN ('queued','running','executing')").run();for(const channel of listChannels())if(channel.enabled)void startChannel(channel.id);}
