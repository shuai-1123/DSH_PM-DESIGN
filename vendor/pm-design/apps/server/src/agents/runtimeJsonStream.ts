import { CodeBuddyStream } from './codebuddyStream.js';
import {describeToolCall} from './toolDisplay.js';
import type {HermesStreamPiece} from './hermesStream.js';
const contentText=(value:unknown):string=>typeof value==='string'?value:Array.isArray(value)?value.map(v=>v?.type==='text'?String(v.text||''):'').join(''):'';
const toolName=(value:unknown)=>String(value||'Tool').replace(/[^a-zA-Z0-9_.:-]/g,' ').trim().slice(0,80)||'Tool';
/** Cursor NDJSON and OpenClaw event/envelope output. Never renders prompts, raw arguments or tool output. */
export class RuntimeJsonStreamClassifier{
 private buffer='';private pretty='';private answer='';private canonical:string|undefined;private partialSeen=false;private snapshot='';private summarySeen=false;private sawToolEvent=false;
 sessionId:string|undefined;
 error='';
 private harnessProgress='';
 /** Protocol lifecycle only; never exposes private reasoning or tool payloads. */
 get progressMessage(){return this.harnessProgress;}
 private buddy = new CodeBuddyStream();
 constructor(private runtime:'cursor'|'openclaw'|'harness'|'codebuddy'){}
 get finalText(){return this.runtime==='codebuddy'?this.buddy.finalText:this.canonical??this.answer;}
 feed(chunk:string):HermesStreamPiece[]{this.buffer+=chunk;const lines=this.buffer.split(/\r?\n/);this.buffer=lines.pop()||'';const pieces=lines.flatMap(line=>this.line(line));if(this.buffer.length+this.pretty.length>32*1024*1024){this.buffer='';this.pretty='';this.error='Agent structured output exceeded 32 MiB';}return pieces;}
 flush():HermesStreamPiece[]{const tail=this.buffer;this.buffer='';const pieces=tail?this.line(tail):[];if(this.runtime==='codebuddy'){this.error ||= this.buddy.finish();this.sessionId=this.buddy.sessionId;}if(this.pretty.trim())this.error='Agent returned incomplete structured output';if(this.runtime==='harness'&&!this.error&&this.canonical===undefined)this.error='DeepSeek Harness 未返回完整结束事件';if(this.runtime==='openclaw'&&!this.error&&this.canonical===undefined&&!this.answer)this.error='OpenClaw 未返回可识别的执行结果，请检查命令配置与 CLI 输出';return pieces;}
 private line(line:string):HermesStreamPiece[]{
  const raw=(this.pretty?this.pretty+'\n':'')+line;if(!raw.trim())return [];
  let value:any;try{value=JSON.parse(raw);this.pretty='';}catch{if(this.runtime==='openclaw'&&/Agent couldn't generate a response|reasoning-only|incomplete_turn/i.test(line))this.error='OpenClaw 模型未返回完整可见答复（incomplete_turn）。请重试或切换模型。';if(this.pretty||/^\s*[{[]/.test(line))this.pretty=raw;return [];}
  if(!value||typeof value!=='object')return [];
  if(this.runtime==='codebuddy'){const pieces=this.buddy.read(value);this.sessionId=this.buddy.sessionId;this.error ||= this.buddy.error;return pieces;}
  return this.runtime==='harness'?this.harness(value):this.runtime==='cursor'?this.cursor(value):this.openclaw(value);
 }
 private delta(text:string):HermesStreamPiece[]{if(!text)return [];this.answer+=text;return [{kind:'delta',text}];}
 private final(text:string):HermesStreamPiece[]{this.canonical=text;if(!this.answer)return this.delta(text);if(text.startsWith(this.answer))return this.delta(text.slice(this.answer.length));return [];}
 private harnessTools = new Map<string,string>();
 private cursorTools = new Map<string,string>();
 private harnessStarted = false;
 private harness(value:any):HermesStreamPiece[]{
  if(value.type==='status'){
   if(value.phase==='step_start'&&Number.isSafeInteger(value.step)&&value.step>0){
    this.harnessProgress=`等待第 ${value.step} 步模型返回`;return [];
   }
   if(value.phase==='step_end'){this.harnessProgress='本步模型输出已完成，正在继续处理';return [];}
   if(value.phase==='turn_end'){this.harnessProgress='本轮执行已结束，正在整理结果';return [];}
  }

  if(value.type==='session'&&typeof value.sessionId==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(value.sessionId))this.sessionId=value.sessionId;
  if(value.type==='session' && typeof value.sessionId==='string' && !this.harnessStarted){
   this.harnessStarted=true;
   return [{kind:'thinking',text:'Harness 已就绪，正在处理任务。\n'}];
  }
  if(value.type==='tool_call' && typeof value.callId==='string'){
   this.harnessProgress='';
   const title=describeToolCall(value.tool,value.input);this.harnessTools.set(value.callId,title);
   return [{kind:'tool',tool:{id:value.callId.slice(0,128),title,status:'running'}}];
  }
  if(value.type==='tool_result' && typeof value.callId==='string'){
   const title=this.harnessTools.get(value.callId)||'Tool';this.harnessTools.delete(value.callId);
   return [{kind:'tool',tool:{id:value.callId.slice(0,128),title,status:value.status==='error'?'failed':'completed'}}];
  }
  // Intermediate text is capped by Harness; only final carries the lossless answer.
  // Raw reasoning, tool arguments and tool output are never rendered to the chat.
  if(value.type==='final'){
   this.harnessProgress='';
   const reason=typeof value.reason==='string'?value.reason:value.reason?.kind;
   if(['error','failed','cancelled'].includes(reason))this.error='DeepSeek Harness 任务未正常完成';
   return typeof value.text==='string'?this.final(value.text):[];
  }
  return [];
 }
 private cursor(value:any):HermesStreamPiece[]{
  if(value.type==='tool_call'&&typeof value.call_id==='string'){
   const call=value.tool_call||{};const key=Object.keys(call)[0]||'tool';const detail=call[key]||{};
   const name=key==='function'?call.function?.name:key;
   const described=describeToolCall(name,detail.args??detail.arguments);
   const title=described.includes(' · ')?described:this.cursorTools.get(value.call_id)||described;
   if(value.subtype==='completed'||value.subtype==='failed')this.cursorTools.delete(value.call_id);else this.cursorTools.set(value.call_id,title);
   const failed=value.is_error===true||detail.result?.error!=null||detail.result?.isError===true||detail.result?.success===false||typeof detail.result?.success?.exitCode==='number'&&detail.result.success.exitCode!==0||value.subtype==='failed';
   return [{kind:'tool',tool:{id:value.call_id.slice(0,128),title,status:failed?'failed':value.subtype==='completed'?'completed':'running'}}];
  }
  if(value.type==='thinking'){const text=String(value.text||value.delta||'');return text?[{kind:'thinking',text}]:[];}
  if(value.type==='assistant'){
   const text=contentText(value.message?.content);if(value.model_call_id!==undefined)return [];
   if(value.timestamp_ms!==undefined){this.partialSeen=true;return this.delta(text);}
   return this.partialSeen?[]:this.delta(text);
  }
  if(value.type==='result'){
   if(value.is_error===true||value.subtype==='error'){this.error='Cursor returned a failed run';return [];}
   return typeof value.result==='string'?this.final(value.result):[];
  }
  return [];
 }
 private openclaw(value:any):HermesStreamPiece[]{
  const event=value.event==='agent'?value.payload:value;const data=event?.data||{};
  if(event?.stream==='tool'&&typeof data.toolCallId==='string'){
   this.sawToolEvent=true;
   const failed=data.isError===true||data.phase==='error';const terminal=['result','end','completed','error'].includes(data.phase);
   if(data.phase==='start'||data.phase==='call')this.snapshot='';
   return [{kind:'tool',tool:{id:data.toolCallId.slice(0,128),title:toolName(data.name),status:failed?'failed':terminal?'completed':'running'}}];
  }
  if(event?.stream==='reasoning'){const text=typeof data.delta==='string'?data.delta:typeof data.text==='string'?data.text:'';return text?[{kind:'thinking',text}]:[];}
  if(event?.stream==='assistant'){
   if(typeof data.delta==='string'){this.snapshot+=data.delta;return this.delta(data.delta);}
   if(typeof data.text==='string'){const next=data.text,text=next.startsWith(this.snapshot)?next.slice(this.snapshot.length):next;this.snapshot=next;return this.delta(text);}
   return [];
  }
  if(event?.stream==='lifecycle'){if(data.phase==='error')this.error=typeof data.error==='string'?data.error:typeof data.error?.message==='string'?data.error.message:'OpenClaw returned a failed run';return [];}
  const root=value.result&&typeof value.result==='object'?value.result:value;
  const id=root.meta?.agentMeta?.sessionId;if(typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(id))this.sessionId=id;
  if(value.ok===false||root.ok===false||['error','timeout','cancelled'].includes(root.status)){const error=root.error||value.error;this.error=typeof error?.message==='string'?error.message:'OpenClaw run did not complete successfully';return [];}
  const failure=root.meta?.error;
  const errorPayload=Array.isArray(root.payloads)?root.payloads.find((p:any)=>p.isError===true):undefined;
  if(failure||errorPayload){this.error=typeof failure?.message==='string'?failure.message:typeof errorPayload?.text==='string'?errorPayload.text:'OpenClaw 模型未返回有效答复';if(failure?.kind==='incomplete_turn')this.error='OpenClaw 模型未返回完整可见答复（incomplete_turn）。请重试或切换模型。';return [];}
  const text=typeof root.final==='string'?root.final:Array.isArray(root.payloads)?root.payloads.map((p:any)=>typeof p.text==='string'?p.text:'').filter(Boolean).join('\n\n'):undefined;
  if(text===undefined)return [];
  const pieces=this.final(text);const summary=root.toolSummary||root.meta?.toolSummary;
  if(!this.sawToolEvent&&!this.summarySeen&&summary&&Number.isSafeInteger(summary.calls)&&summary.calls>0){
   this.summarySeen=true;
   const names=Array.isArray(summary.tools)?summary.tools.slice(0,20).map(toolName).join(', '):'';
   // An aggregate is labelled explicitly; it is never expanded into invented per-call events.
   pieces.push({kind:'tool',tool:{id:'tool-summary',title:`OpenClaw tool summary (${summary.calls} calls)${names?': '+names:''}`,status:Number(summary.failures)>0?'failed':'completed',...(Number.isFinite(summary.totalToolTimeMs)&&summary.totalToolTimeMs>=0?{durationMs:summary.totalToolTimeMs}:{})}});
  }
  return pieces;
 }
}
export function cursorStructuredArgs(args:string[]){
 const result:string[]=[];for(let i=0;i<args.length;i++){if(args[i]==='--output-format'){i++;continue;}if(args[i].startsWith('--output-format=')||args[i]==='--stream-partial-output')continue;result.push(args[i]);}
 result.push('--output-format','stream-json');if(!result.includes('--stream-partial-output'))result.push('--stream-partial-output');return result;
}
export function openClawStructuredArgs(args:string[]){
 if(args.includes('--json'))return [...args];const result=[...args];const index=result.findIndex(arg=>arg==='--message'||arg==='-m'||arg==='--message-file');result.splice(index<0?result.length:index,0,'--json');return result;
}
