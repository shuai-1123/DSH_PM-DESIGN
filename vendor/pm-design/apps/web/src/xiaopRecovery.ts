import {applyXiaopDeliveryEvent,hasXiaopSaveFailure} from './xiaopAutoDelivery';
import {applyXiaopThinking} from './xiaopThinking';
import type {XiaopEvent} from './xiaopStream';
import type {Message} from './xiaopHistory';
// A persisted running message has no live stream after this component is remounted.
export function recoverInterruptedMessages(messages:Message[]):Message[]{
 return messages.map(message=>message.role==='assistant'&&message.processState==='running'?{
  ...message,interrupted:!hasXiaopSaveFailure(message),processState:'stopped',processLabel:'连接已中断',
  toolCalls:message.toolCalls?.map(call=>call.status==='running'?{...call,status:'stopped'}:call),
 }:message);
}
export function retryInput(message:Message,user:Message):string{
 return message.retryInput??user.content.split('\n\n【引用 Skill：')[0].split('\n\n【需求分析 · 提示表单】')[0];
}

export function applyRecoveredXiaopEvent(message:Message,event:XiaopEvent,selection?:Message['retrySelection'],documentId?:string):Message{
 let next=applyXiaopThinking(message,event);
 if(event.type==='delta')next={...next,content:next.content+(event.text||'')};
 if(event.type==='draft'&&event.content&&['requirements','prd','prototype','prd_review','news'].includes(event.documentType||'')){
  const type=event.documentType as NonNullable<Message['drafts']>[number]['type'];
  const draft={documentId:event.documentId||documentId||next.drafts?.find(d=>d.type===type)?.documentId||crypto.randomUUID(),type,layout:event.layout,name:event.name||'新需求',content:event.content,selection,...(event.delivery?{delivery:event.delivery}:{}),...(event.newsReport?{newsReport:event.newsReport}:{})};
  next={...next,drafts:[...(next.drafts||[]).filter(d=>d.type!==type),draft]};
 }
 if(event.type==='sources'&&event.sources)next={...next,sources:[...(next.sources||[]),...event.sources].filter((s,i,all)=>all.findIndex(v=>v.url===s.url)===i)};
 if(event.type==='search_progress')next={...next,searchTraces:[...(next.searchTraces||[]),{stage:event.stage||'',query:event.query,provider:event.provider,message:event.message||''}].slice(-80)};
 if(event.type==='error')next={...next,interrupted:!hasXiaopSaveFailure(next)};
 return applyXiaopDeliveryEvent(next,event);
}
