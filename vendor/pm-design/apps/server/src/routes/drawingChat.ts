import type {Request,Response} from 'express';
import {runGeneration,AGENT_GENERATION_TIMEOUT_MS} from '../agents/runner.js';
import {detectAgents} from '../agents/detect.js';
import {drawingChatInput,drawingChatPrompt,parseDrawingChatResult} from '../drawingChat.js';
const running=new Map<string,AbortController>();
export function createDrawingChatHandler(generate=runGeneration,detect=detectAgents){return async(req:Request,res:Response)=>{
 let input:ReturnType<typeof drawingChatInput>;try{input=drawingChatInput(req.body);}catch(e){return res.status(400).json({error:(e as Error).message});}
 const key=req.user!.id;if(running.has(key))return res.status(409).json({error:'绘图助手正在生成，请等待完成或停止当前任务'});
 const controller=new AbortController();running.set(key,controller);const disconnect=()=>{controller.abort();if(running.get(key)===controller)running.delete(key);};res.once('close',disconnect);
 const send=(event:unknown)=>{if(!res.destroyed&&!res.writableEnded)res.write(`data: ${JSON.stringify(event)}\n\n`);};
 let heartbeat:ReturnType<typeof setInterval>|undefined;
 try{
  res.setHeader('Content-Type','text/event-stream; charset=utf-8');res.setHeader('Cache-Control','no-cache');res.setHeader('X-Accel-Buffering','no');res.flushHeaders();
  heartbeat=setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},15000);
  send({type:'status',message:'正在连接本机智能体…'});
  const agents=await detect(false,input.agent);if(controller.signal.aborted)return;
  const selected=agents.find(a=>a.id===input.agent);if(!selected?.available||selected.authOk===false)throw new Error(selected?.authHint||selected?.hint||'本机智能体不可用，请先在设置中安装并登录');
  let streamed='',artifact='';
  for await(const event of generate({agent:input.agent,kind:'requirements',prompt:drawingChatPrompt(input),brief:input.message,streamOnly:true,timeoutMs:AGENT_GENERATION_TIMEOUT_MS,signal:controller.signal})){
   if(controller.signal.aborted)return;
   if(event.type==='error')throw new Error(event.message);
   if(event.type==='delta'){streamed+=event.text;if(streamed.length>1_100_000)throw new Error('生成的图稿过大，请缩小范围');send(event);}
   else if(event.type==='artifact')artifact=event.content;
   else if(event.type==='agent_message')send({type:'status',message:event.text.slice(0,500)});
   else if(event.type==='tick')send({type:'status',message:event.message||'本机智能体正在整理图稿…'});
  }
  if(controller.signal.aborted)return;
  const result=parseDrawingChatResult(input.kind,artifact||streamed);send({type:'result',...result});send({type:'end'});
 }catch(e){if(!controller.signal.aborted)send({type:'error',message:(e as Error).message});}
 finally{if(heartbeat)clearInterval(heartbeat);if(running.get(key)===controller)running.delete(key);res.removeListener('close',disconnect);if(!res.writableEnded)res.end();}
};}
