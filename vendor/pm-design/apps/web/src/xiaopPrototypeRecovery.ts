import {completePrototypeReply} from '../../shared/xiaopPrototypeReply';
import type {Message} from './xiaopHistory';
/** Recover an already-authored prototype into the local result area; never save or generate. */
export function recoverXiaopPrototypeReplies(messages:Message[]):Message[]{
 let changed=false;
 const next=messages.map((message,index)=>{
  if(message.role!=='assistant'||message.resultMode!=='prototype'||message.processState==='running'||message.hiddenInChat||message.excludeFromContext||message.drafts?.some(d=>d.type==='prototype'&&d.content.trim()))return message;
  const html=completePrototypeReply(message.content);if(!html)return message;
  const title=html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g,'').trim()||'已恢复的原型';
  const platforms=[...html.matchAll(/data-pm-platform\s*=\s*["'](web|mobile)["']/gi)].map(m=>m[1].toLowerCase());
  const layout=platforms.length&&platforms.every(p=>p==='mobile')?'mobile' as const:'web-app' as const;
  changed=true;
  return {...message,content:'已恢复此前生成的原型草稿，可在右侧预览；尚未保存到正式原型。',processState:'done' as const,drafts:[...(message.drafts||[]),{type:'prototype' as const,name:title,content:html,layout,documentId:message.resultDocumentId||'recovered-'+(message.streamRunId||message.createdAt+'-'+index)}]};
 });
 return changed?next:messages;
}
