import {meteredXiaopTurn} from './xiaopMeteredTurn.js';
import {getCloudBridge} from './cloudDataBridge.js';
import {fingerprint} from './xiaopIsolation.js';
import type {GenerateEvent} from './agents/runner.js';
export async function* mobileXiaopGeneration(prompt:string,signal?:AbortSignal,timeoutMs?:number):AsyncGenerator<GenerateEvent>{
 const controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 const timer=setTimeout(abort,timeoutMs || 600000),queue:GenerateEvent[]=[];
 let wake:(()=>void)|undefined,done=false,content='',failure:unknown;
 const push=(event:GenerateEvent)=>{queue.push(event);wake?.();};
 const bridge=getCloudBridge();
 if(!bridge){clearTimeout(timer);signal?.removeEventListener('abort',abort);throw new Error('移动端 AI 需要有效团队上下文');}
 const task=meteredXiaopTurn({owner:fingerprint([bridge.base,bridge.user.id]),userId:bridge.user.id,conversationId:bridge.threadId,purpose:'generation'},[[{role:'user',content:prompt}],[],controller.signal,text=>push({type:'delta',text}),undefined,text=>push({type:'thinking',text})]).then(result=>{content=result.content;},error=>{failure=error;}).finally(()=>{done=true;wake?.();});
 try{
  while(!done || queue.length){if(queue.length)yield queue.shift()!;else await new Promise<void>(resolve=>{wake=resolve;});}
  if(failure)throw failure;
  yield {type:'artifact',content};yield {type:'end',mode:'hermes'};
 }finally{controller.abort();await task;clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
