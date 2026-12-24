import {xiaopPublicStatus} from './xiaopUiLabels';
import {parseXiaopProgress,xiaopProgressLabel as upstreamProgressLabel,type XiaopProgress} from '../../shared/xiaopProgress';

export function xiaopProgressLabel(progress:XiaopProgress):string {
 return ['connecting','waiting','receiving','reasoning'].includes(progress.stage)?'思考中':upstreamProgressLabel(progress);
}
import type {XiaopEvent} from './xiaopStream';
import type {Message} from './xiaopHistory';
import {describeXiaopTool, type XiaopToolTrace} from '../../shared/xiaopToolTrace';

export function xiaopTerminalLabel(label:string|undefined,state:Message['processState']):string|undefined {
 if(label)label=xiaopPublicStatus(label);
 if(label?.startsWith('意图识别中'))label=label.replace('意图识别中','准备中');
 if(label&&['正在接收回复','请求已发送，等待 Agent 返回','模型思考中，尚未返回正文'].includes(label))label='思考中';
 if(state&&state!=='running'&&label&&/^(正在|思考中|模型思考中|意图识别中|准备中|准备调用)/.test(label))return state==='done'?'回复已完成':state==='error'?'执行未完成':'已停止';
 return label;
}

export function finishXiaopThinking(message:Message,state:'done'|'error'|'stopped'):Message {
 return {...message,processState:state,processLabel:xiaopTerminalLabel(message.processLabel,state),progress:undefined,toolCalls:message.toolCalls?.map(call=>call.status==='running'
  ? {...call,status:state==='error'?'error':'stopped',message:state==='done'?'未收到工具完成状态':state==='error'?'执行中断':'已停止'} : call)};
}

export function applyXiaopThinking(message:Message,event:XiaopEvent):Message{
 if(event.type==='progress'){
  const progress=parseXiaopProgress(event);if(!progress)return message;
  const history=[...(message.progressHistory||[])];const last=history.at(-1);
  if(last?.stage===progress.stage&&last.name===progress.name)history[history.length-1]=progress;else history.push(progress);
  return {...message,processLabel:xiaopProgressLabel(progress),progress,progressHistory:history.slice(-80)};
 }
 // Raw reasoning is not a user-facing summary and must not inflate saved chat history.
 if(event.type==='reasoning'&&event.text)return {...message,processLabel:'正在处理请求'};
 if(event.type==='done'||event.type==='error')return finishXiaopThinking(message,event.type);
 if(event.type==='tool'){
  if(!['running','done','error'].includes(event.status||''))return message;
  const calls=[...(message.toolCalls||[])];
  const name=event.name||'unknown';
  // Older servers have no invocation IDs; match only their pending call.
  const index=event.callId?calls.findIndex(call=>call.id===event.callId):calls.findIndex(call=>call.name===name&&call.status==='running');
  const call:XiaopToolTrace={id:event.callId||calls[index]?.id||`legacy-${calls.length}`,name,
   description:event.description||calls[index]?.description||describeXiaopTool(name),
   status:event.status as XiaopToolTrace['status'],message:event.message};
  if(index<0)calls.push(call);else calls[index]=call;
  return {...message,processLabel:call.description+' · '+({running:'执行中',done:'已完成',error:'失败'}[call.status as 'running'|'done'|'error'])+(call.message?'：'+call.message:''),progress:undefined,toolCalls:calls};
 }
 const step=event.type==='search_progress'?event.message:event.type==='draft'?'草稿已生成':undefined;
 if(!step)return message;
 if(message.processSteps?.at(-1)===step)return {...message,processLabel:step};
 return {...message,processLabel:step,processSteps:[...(message.processSteps||[]),step].slice(-80)};
}

/** Condense public generation narration while it streams; never read private reasoning. */
export function xiaopInlineGeneration(message:Message,running:boolean):boolean {
 const mode=message.resultMode||message.retrySelection?.mode;
 return running&&['analysis','prototype','document','review'].includes(mode||'');
}
export function xiaopPublicProgressLine(message:Message):string {
 return message.content.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).at(-1)?.replace(/^(?:#{1,6}\s+|[-*+]\s+|\d+[.)]\s+)/,'').slice(-180)||'';
}
