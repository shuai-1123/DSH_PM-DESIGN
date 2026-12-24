import {StringDecoder} from 'node:string_decoder';
import {spawnAgentProcess} from './spawn.js';
import {getLocalAgentEnv} from './localPath.js';
import {describeToolCall,safeToolName} from './toolDisplay.js';
import type {NativeConversation} from './nativeSessionArgs.js';
import type {GenerateEvent} from './runner.js';
export function codexRpcOptions(args:string[]){
 const forwarded:string[]=[];let sandbox:'read-only'|'workspace-write'|'danger-full-access'|undefined;let approval:string|undefined;
 for(let i=0;i<args.length;i++){
  const arg=args[i];
  if(['-c','--config','--enable','--disable','--profile','-p'].includes(arg)){if(args[i+1]){const value=args[++i];forwarded.push(arg,value);if(arg==='-c'||arg==='--config'){const match=value.match(/^(sandbox_mode|approval_policy)\s*=\s*["']?([^"']+)/);if(match?.[1]==='sandbox_mode'&&['read-only','workspace-write','danger-full-access'].includes(match[2]))sandbox=match[2] as typeof sandbox;if(match?.[1]==='approval_policy')approval=match[2];}}continue;}
  if(arg.startsWith('--config='))forwarded.push(arg);
  if(arg==='-s'||arg==='--sandbox'){const value=args[++i];if(['read-only','workspace-write','danger-full-access'].includes(value))sandbox=value as typeof sandbox;}
  if(arg.startsWith('--sandbox=')){const value=arg.slice(10);if(['read-only','workspace-write','danger-full-access'].includes(value))sandbox=value as typeof sandbox;}
  if(arg==='--full-auto'){sandbox='workspace-write';approval='on-request';}
  if(['-a','--ask-for-approval'].includes(arg)&&args[i+1])approval=args[++i];
 }
 if(args.some(arg=>['--dangerously-bypass-approvals-and-sandbox','--yolo'].includes(arg))){sandbox='danger-full-access';approval='never';}
 if(!forwarded.some(arg=>arg.includes('model_reasoning_summary')))forwarded.push('-c','model_reasoning_summary="auto"');
 return {args:['app-server',...forwarded],sandbox,approval};
}
/** Native JSON-RPC provides token/progress notifications that exec --json may omit until item completion. */
export async function* runCodexNativeRpc(input:{command:string;args:string[];conversation:NativeConversation;model?:string;prompt:string;imagePaths?:string[];signal?:AbortSignal;timeoutMs?:number;idleTimeoutMs?:number;reasoningMode?:'light'|'full';readOnly?:boolean}):AsyncGenerator<GenerateEvent>{
 const config=codexRpcOptions(input.args),queue:GenerateEvent[]=[];let waiters:Array<()=>void>=[],done=false,threadId='',turnId='',buffer='',nextId=0;
 const pending=new Map<number,{resolve:(value:any)=>void;reject:(error:Error)=>void}>();
 const items=new Map<string,{phase:string;text:string;emitted:boolean}>();let emittedAnswers=0;
 const decoder=new StringDecoder('utf8');
 const child=spawnAgentProcess(input.command,config.args,{cwd:input.conversation.workspace,env:getLocalAgentEnv(),stdio:['pipe','pipe','pipe']});
 const wake=()=>{for(const resolve of waiters)resolve();waiters=[];};
 const emit=(event:GenerateEvent)=>{queue.push(event);wake();};
 const write=(value:unknown)=>{if(!child.stdin?.destroyed)child.stdin?.write(JSON.stringify(value)+'\n');};
 const request=(method:string,params:unknown)=>new Promise<any>((resolve,reject)=>{const id=++nextId;pending.set(id,{resolve,reject});write({id,method,params});});
 const fail=(message:string)=>{if(done)return;done=true;for(const p of pending.values())p.reject(new Error(message));pending.clear();emit({type:'error',message});};
 let idleTimer:ReturnType<typeof setTimeout>|undefined;
 const touchActivity=()=>{if(!input.idleTimeoutMs||done)return;if(idleTimer)clearTimeout(idleTimer);idleTimer=setTimeout(()=>{fail('Codex 实时通道长时间没有有效输出，草稿已保留');child.kill('SIGTERM');},input.idleTimeoutMs);};
 const textPiece=(id:string,text:string,replace=false)=>{
  const item=items.get(id)||{phase:'final',text:'',emitted:false};items.set(id,item);
  const delta=replace?(text.startsWith(item.text)?text.slice(item.text.length):''):text;
  item.text=replace?text:item.text+text;
  if(!delta)return;touchActivity();
  if(item.phase==='commentary')emit({type:'agent_message',text:delta});
  else {const prefix=!item.emitted&&emittedAnswers>0?'\n\n':'';if(!item.emitted)emittedAnswers++;emit({type:'delta',text:prefix+delta});}
  item.emitted=true;
 };
 const tool=(item:any,completed:boolean)=>{
  const names:Record<string,string>={commandExecution:'执行命令',fileChange:'更新文件',mcpToolCall:'MCP 工具',webSearch:'搜索网页',dynamicToolCall:'工具调用',imageView:'查看图片',imageGeneration:'生成图片'};
  if(!names[item.type]||typeof item.id!=='string')return;
  const title=item.type==='commandExecution'?describeToolCall('command_execution',{command:item.command}):item.type==='mcpToolCall'?safeToolName([item.server,item.tool].filter(Boolean).join('.')):names[item.type];
  emit({type:'tool',tool:{id:'codex-rpc-'+item.id.slice(0,110),title,status:['failed','declined'].includes(item.status)||typeof item.exitCode==='number'&&item.exitCode!==0?'failed':completed?'completed':'running',...(Number.isSafeInteger(item.exitCode)?{exitCode:item.exitCode}:{})}});
 };
 const notification=(method:string,p:any)=>{
  if(p?.threadId&&threadId&&p.threadId!==threadId)return;
  if(p?.turnId&&turnId&&p.turnId!==turnId)return;
  if(method==='turn/started'){touchActivity();turnId=p.turn?.id||turnId;if(input.readOnly)emit({type:'tick',elapsedSec:0,message:'pm-ui-turn-started'});return;}
  if(method==='item/started'||method==='item/completed'){
   const item=p.item;if(!item||typeof item.id!=='string')return;
   if(item.type==='agentMessage'){
    const known=items.get(item.id);items.set(item.id,known?{...known,phase:item.phase||known.phase}:{phase:item.phase||'final',text:'',emitted:false});
    if(method==='item/completed'&&typeof item.text==='string')textPiece(item.id,item.text,true);
   }else tool(item,method==='item/completed');
   return;
  }
  if(method==='item/agentMessage/delta'&&typeof p.delta==='string'){textPiece(p.itemId,p.delta);return;}
  if(method==='item/reasoning/summaryTextDelta'&&typeof p.delta==='string'){if(p.delta.trim())touchActivity();emit({type:'thinking',text:p.delta});return;}
  if(method==='item/reasoning/summaryPartAdded'){emit({type:'thinking',text:'\n'});return;}
  // Raw reasoning and command/MCP outputs never enter the user-visible event stream.
  if(method==='item/plan/delta'&&typeof p.delta==='string'){emit({type:'agent_message',text:p.delta});return;}
  if(method==='thread/compacted'){emit({type:'agent_message',text:'Codex 已整理较早上下文。\n'});return;}
  if(method==='thread/tokenUsage/updated'){
   const u=p.tokenUsage?.last;if(!u)return;const n=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
   emit({type:'usage',usage:{input:n(u.inputTokens),output:n(u.outputTokens),total:n(u.totalTokens),cached:n(u.cachedInputTokens),reasoning:n(u.reasoningOutputTokens)},model:input.model||'Codex'});return;
  }
  if(method==='turn/completed'){
   if(turnId&&p.turn?.id&&p.turn.id!==turnId)return;
   if(p.turn?.status!=='completed'){fail(p.turn?.error?.message||'Codex 本轮未正常完成');return;}
   const answer=[...items.values()].filter(item=>item.phase!=='commentary').map(item=>item.text).filter(Boolean).join('\n\n');
   if(answer.trim())emit({type:'artifact',content:answer,authoritative:true});
   done=true;emit({type:'end',mode:'codex'});return;
  }
  if(method==='error'&&p.willRetry!==true)fail(p.error?.message||p.message||'Codex 实时通道返回错误');
 };
 child.stdout?.on('data',(chunk:Buffer)=>{
  buffer+=decoder.write(chunk);
  if(buffer.length>32*1024*1024){fail('Codex 实时事件超过大小限制');return;}
  let index:number;
  while((index=buffer.indexOf('\n'))>=0){
   const line=buffer.slice(0,index);buffer=buffer.slice(index+1);let value:any;try{value=JSON.parse(line);}catch{continue;}
   if(value.id!==undefined&&!value.method){const call=pending.get(value.id);if(call){pending.delete(value.id);if(value.error)call.reject(new Error(value.error.message||'Codex RPC 调用失败'));else call.resolve(value.result);}continue;}
   if(value.method&&value.id!==undefined){
    if(/requestApproval$/.test(value.method))write({id:value.id,result:value.method==='item/permissions/requestApproval'?{permissions:{},scope:'turn'}:{decision:'decline'}});
    else write({id:value.id,error:{code:-32601,message:'当前宿主不支持此交互，请直接向用户提问；不能自动授予权限。'}});
    emit({type:'agent_message',text:'智能体请求了额外交互或授权，本次未自动执行。\n'});continue;
   }
   if(value.method)notification(value.method,value.params||{});
  }
 });
 child.stderr?.on('data',()=>{}); // Drain the pipe without exposing raw logs or credentials.
 child.on('error',()=>fail('Codex 实时通道启动失败，请检查 CLI 配置'));
 child.on('close',()=>{if(!done)fail('Codex 实时通道提前断开，未收到结束事件');});
 const onAbort=()=>{if(threadId&&turnId)write({id:++nextId,method:'turn/interrupt',params:{threadId,turnId}});fail('已取消生成');child.kill('SIGTERM');};
 input.signal?.addEventListener('abort',onAbort,{once:true});
 const timer=setTimeout(()=>{fail('Codex 本页生成已达到总时限，草稿已保留');child.kill('SIGTERM');},input.timeoutMs||15*60*1000);
 try{
  if(input.signal?.aborted){onAbort();return;}
  await request('initialize',{clientInfo:{name:'pm_design',title:'PM Design',version:'1.7.8'}});write({method:'initialized',params:{}});emit({type:'connection',state:'connected'});
  if(input.readOnly){config.sandbox="read-only";config.approval="never";}
  const params={cwd:input.conversation.workspace,...(input.model?{model:input.model}:{}),...(config.approval?{approvalPolicy:config.approval}:{}),...(config.sandbox?{sandbox:config.sandbox}:{}),...(input.conversation.sessionId?{threadId:input.conversation.sessionId,excludeTurns:true}:{ephemeral:input.readOnly===true})};
  const thread=await request(input.conversation.sessionId?'thread/resume':'thread/start',params);threadId=thread.thread?.id;
  if(!threadId)throw new Error('Codex 未返回原生会话标识');emit({type:'session',sessionId:threadId});
  const turn=await request('turn/start',{threadId,input:[{type:'text',text:input.prompt},...(input.imagePaths||[]).map(file=>({type:'localImage',path:file}))],...(input.model?{model:input.model}:{}),summary:'concise',...(input.reasoningMode?{effort:input.reasoningMode==='full'?'high':'low'}:{})});turnId=turn.turn?.id||turnId;touchActivity();
  while(!done||queue.length){if(queue.length){yield queue.shift()!;continue;}await new Promise<void>(resolve=>waiters.push(resolve));}
 }catch(error){if(!done)fail(error instanceof Error?error.message:String(error));while(queue.length)yield queue.shift()!;}
 finally{
  clearTimeout(timer);if(idleTimer)clearTimeout(idleTimer);input.signal?.removeEventListener('abort',onAbort);child.stdin?.end();
  // Do not hold UI completion behind CLI shutdown; allow persistence to finish in the background.
  if(child.exitCode===null){const cleanup=setTimeout(()=>child.kill('SIGTERM'),2000);cleanup.unref();child.once('close',()=>clearTimeout(cleanup));}
 }
}
