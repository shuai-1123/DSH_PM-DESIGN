import {AGENT_GENERATION_TIMEOUT_MS} from './generationTimeout.js';
import {xiaopProgressLabel} from '../../shared/xiaopProgress.js';
import {randomUUID} from 'node:crypto';
import {currentXiaopAgentRequest} from './xiaopAgentContext.js';
import {xiaopTurn} from './xiaopTransport.js';
import {isolationOwner} from './xiaopIsolation.js';
import type {GenerateEvent} from './agents/runner.js';
export async function* xiaopAgentGeneration(options:{prompt:string;model?:string;kind?:string;signal?:AbortSignal;timeoutMs?:number;imagePaths?:string[]},invoke= xiaopTurn):AsyncGenerator<GenerateEvent>{
 const req=currentXiaopAgentRequest();
 if(!req?.user)throw new Error('小P需要当前账号的云端登录上下文，请重新发送');
 if(options.imagePaths?.length)throw new Error('当前修改入口的小P暂不支持直接识图，请使用文字说明或选择支持识图的智能体');
 const signal=options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(options.timeoutMs||AGENT_GENERATION_TIMEOUT_MS)]):AbortSignal.timeout(options.timeoutMs||AGENT_GENERATION_TIMEOUT_MS);
 signal.throwIfAborted();
 const controller=new AbortController();
 const runSignal=AbortSignal.any([signal,controller.signal]);
 const queue:GenerateEvent[]=[];let done=false,wake:(()=>void)|undefined,failure:unknown,result:Awaited<ReturnType<typeof xiaopTurn>>|undefined;
 const push=(event:GenerateEvent)=>{queue.push(event);wake?.();};
 const request=Object.assign(Object.create(req),{body:{model:options.model,selection:{mode:options.kind==='prototype'?'prototype':'chat'}},xiaopContext:{owner:isolationOwner(req),conversationId:randomUUID(),runId:randomUUID()}});
 const task=invoke(request,[{role:'user',content:options.prompt}],[],runSignal,text=>push({type:'delta',text}),undefined,text=>push({type:'thinking',text}),progress=>push({type:'tick',elapsedSec:0,message:'云端进度：'+xiaopProgressLabel(progress)+(progress.characters?` · 已接收 ${progress.characters} 字符`:'')}),options.model).then(value=>{result=value;},error=>{failure=error;}).finally(()=>{done=true;wake?.();});
 try{
  while(!done||queue.length){if(queue.length)yield queue.shift()!;else await new Promise<void>(resolve=>{wake=resolve;});}
  if(failure)throw failure;
  signal.throwIfAborted();
  if(!result?.content?.trim())throw new Error('小P未返回完整内容，请重试');
  if(result.tool_calls.length)throw new Error('小P返回了当前修改流程不支持的工具调用，请重试');
  yield {type:'artifact',content:result.content,authoritative:true};
  yield {type:'end',mode:'xiaop'};
 }finally{controller.abort();await task;}
}
