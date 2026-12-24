export type GenerationDraft={id:string;owner:string;projectId:string;kind:'requirements'|'prd'|'prototype';content:string;baseRevision:number|null;updatedAt:number;status:'saving'|'failed';error?:string;binding?:{revision:number;bindings:unknown[];navOrder:string[]}};
const active=new Set<string>();
export const isGenerationDraftActive=(id:string)=>active.has(id);
export function setGenerationDraftActive(id:string,running:boolean){if(running)active.add(id);else active.delete(id);for(const fn of listeners)fn();}
const listeners=new Set<()=>void>();
export const subscribeGenerationDrafts=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn);};};
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open('pm-design-generation-drafts',1);request.onupgradeneeded=()=>request.result.createObjectStore('drafts',{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
export async function writeGenerationDraft(draft:GenerationDraft|null,id:string){const db=await open();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');if(draft)tx.objectStore('drafts').put(draft);else tx.objectStore('drafts').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});for(const fn of listeners)fn();}finally{db.close();}}
export async function readGenerationDrafts(owner:string):Promise<GenerationDraft[]>{const db=await open();try{return await new Promise((resolve,reject)=>{const request=db.transaction('drafts').objectStore('drafts').getAll();request.onsuccess=()=>resolve((request.result as GenerationDraft[]).filter(d=>d.owner===owner).sort((a,b)=>b.updatedAt-a.updatedAt));request.onerror=()=>reject(request.error);});}finally{db.close();}}
/** An artifact is a draft until an explicit save acknowledgement arrives. */
export function committedGenerationEvents(event:Record<string,unknown>,pending:{artifact:Record<string,unknown>|null}):Record<string,unknown>[] {
 if(event.type==='artifact'){pending.artifact=event;return [{...event,type:'draft',status:'saving'}];}
 if(event.type==='saved'){const artifact=pending.artifact;pending.artifact=null;return [...(artifact?[artifact]:[]),event];}
 return [event];
}

/** Saving is normal activity; only unresolved, inactive results need a recovery entry. */
export function recoverableGenerationDrafts(drafts:GenerationDraft[],now=Date.now(),running=isGenerationDraftActive):GenerationDraft[]{
 return drafts.filter(draft=>!running(draft.id)&&(draft.status==='failed'||now-draft.updatedAt>=10000));
}
