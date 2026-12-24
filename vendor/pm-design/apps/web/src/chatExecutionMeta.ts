import {readNativeOutput,type NativeOutputEvent} from '../../shared/nativeOutput';
import type {ChatToolCall} from './chatToolProgress';
export type ChatExecutionMeta={nativeOutput?:boolean;nativeEvents?:NativeOutputEvent[];agent?:string;model?:string;savedDocs?:Array<"requirements"|"prd"|"prototype">;elapsedMs:number;tools:ChatToolCall[];reasoning?:string;messages?:string};
const marker=/<!--pm-execution:([^\r\n]*?)-->/g;
export function stripChatExecutionMeta(text:string):string{return text.replace(marker,'').trim();}
export function readChatExecutionMeta(text:string):ChatExecutionMeta|null{
 const matches=[...text.matchAll(marker)];
 try{
  const value=JSON.parse(decodeURIComponent(matches.at(-1)?.[1]||''));
  if(!Number.isFinite(value.elapsedMs)||value.elapsedMs<0||!Array.isArray(value.tools))return null;
  return {...(value.nativeOutput===true?{nativeOutput:true,nativeEvents:readNativeOutput(value.nativeEvents)}:{}),...(typeof value.agent==='string'&&value.agent?{agent:value.agent.slice(0,100)}:{}),...(typeof value.model==='string'&&value.model?{model:value.model.slice(0,200)}:{}),...(Array.isArray(value.savedDocs)?{savedDocs:[...new Set(value.savedDocs.filter((type:unknown)=>['requirements','prd','prototype'].includes(String(type))))] as ChatExecutionMeta['savedDocs']}:{}),...(typeof value.reasoning==='string'&&value.reasoning?{reasoning:value.reasoning.slice(-24000)}:{}),...(typeof value.messages==='string'&&value.messages?{messages:value.messages.slice(-24000)}:{}),elapsedMs:value.elapsedMs,tools:value.tools.filter((t:any)=>t&&typeof t.id==='string'&&typeof t.title==='string'&&['pending','running','completed','failed'].includes(t.status)).slice(-60)};
 }catch{return null;}
}
export function writeChatExecutionMeta(text:string,meta:ChatExecutionMeta):string{
 return stripChatExecutionMeta(text)+'\n\n<!--pm-execution:'+encodeURIComponent(JSON.stringify(meta))+'-->';
}


/** No current composer selection is accepted: history identity is immutable. */
export function chatMessageSource(message:{content:string;agent?:string;model?:string}){
 const meta=readChatExecutionMeta(message.content);
 return {agent:meta?.agent||message.agent||'',model:meta?.model||message.model||''};
}
