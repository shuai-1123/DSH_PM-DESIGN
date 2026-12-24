import type {Message} from './xiaopHistory';
export function completeXiaopDocumentRevision(messages:Message[],target:{messageIndex:number;draftIndex:number},resultIndex:number,documentId:string):Message[]{
 const original=messages[target.messageIndex]?.drafts?.[target.draftIndex],result=messages[resultIndex];
 if(!original||target.messageIndex===resultIndex||result?.processState!=='done')return messages;
 const replacement=result.drafts?.find(d=>d.type===original.type&&d.documentId===documentId&&d.content.trim());
 if(!replacement)return messages;
 return messages.map((message,index)=>{
  if(index===resultIndex)return message;
  const removed=(message.drafts||[]).filter((d,j)=>d.type===original.type&&(original.documentId?d.documentId===original.documentId:index===target.messageIndex&&j===target.draftIndex));
  if(!removed.length)return message;
  const drafts=(message.drafts||[]).filter(d=>!removed.includes(d));
  let content=message.content;
  for(const d of removed)if(d.content)content=content.split(d.content).join('（历史版本已替换）');
  const modeType=({prototype:'prototype',document:'prd',analysis:'requirements',review:'prd_review',news:'news'} as Record<string,string>)[message.resultMode||''];
  const resultMode=modeType&&!drafts.some(d=>d.type===modeType)?undefined:message.resultMode;
  return {...message,drafts,content:drafts.length?content:'该文档已更新，请查看最新版本。',resultMode};
 });
}
