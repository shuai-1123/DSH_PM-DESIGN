import {generationDraftOwner} from './api';
import {useEffect,useMemo,useState} from 'react';
import {createDocumentAutosave,type AutosaveStatus} from './documentAutosave';
export function useDocumentAutosave(input:{identity:string;content:string;enabled:boolean;save:(content:string)=>Promise<boolean>;restore:(content:string)=>void;read?:()=>string|undefined;flushKey?:string;isolateStatus?:boolean}){
 const [receipt,setReceipt]=useState<{identity:string;status:AutosaveStatus}>({identity:input.identity,status:'idle'});
 const status=receipt.identity===input.identity?receipt.status:'idle';
 const state=useMemo(()=>{const callbacks={...input};let mounted=true,currentStatus:AutosaveStatus='idle';const listeners=new Set<()=>void>();const key='pm-document-autosave:'+generationDraftOwner()+':'+input.identity;
  const queue=createDocumentAutosave({content:input.content,read:()=>mounted&&callbacks.enabled?callbacks.read?.():undefined,save:value=>callbacks.save(value),status:value=>{if(!mounted||value===currentStatus)return;currentStatus=value;listeners.forEach(listener=>listener());if(!callbacks.isolateStatus)setReceipt(previous=>previous.identity===input.identity&&previous.status===value?previous:{identity:input.identity,status:value});},draft:value=>{try{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);}catch{/* Memory draft remains available. */}}});
  return {callbacks,queue,key,subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};},getStatusSnapshot:()=>currentStatus,setMounted:(value:boolean)=>{mounted=value;},restored:false};
 },[input.identity]);
 Object.assign(state.callbacks,input);
 useEffect(()=>{state.queue.sync(input.content);if(input.enabled&&!state.restored){state.restored=true;try{const draft=JSON.parse(localStorage.getItem(state.key)||'null');if(draft&&typeof draft.content==='string'&&draft.base===input.content&&draft.content!==input.content){state.queue.edit(draft.content);state.callbacks.restore(draft.content);}}catch{/* Ignore malformed local cache. */}}},[state,input.content,input.enabled]);
 const flush=()=>state.queue.flush();
 useEffect(()=>{state.setMounted(true);const save=()=>{if(state.callbacks.enabled||state.queue.dirty)void state.queue.flush();};const visibility=()=>{if(document.visibilityState==='hidden')save();};window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',visibility);document.addEventListener('focusout',save);return()=>{void state.queue.flush();state.setMounted(false);window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('focusout',save);};},[state]);
 useEffect(()=>{if(!input.enabled||input.flushKey!==undefined)void state.queue.flush();},[state,input.enabled,input.flushKey]);
 const visibleStatus=input.isolateStatus?state.getStatusSnapshot():status;
 return {subscribe:state.subscribe,getStatusSnapshot:state.getStatusSnapshot,save:(value:string)=>{state.queue.edit(value);return state.queue.flush();},touch:()=>{if(input.enabled)state.queue.touch();},status:visibleStatus,label:({idle:'',pending:'待保存',saving:'保存中…',saved:'已保存',failed:'保存失败，草稿已保留'} as const)[visibleStatus],change:(value:string)=>{if(input.enabled)state.queue.edit(value);},flush,dirty:()=>state.queue.dirty};
}
