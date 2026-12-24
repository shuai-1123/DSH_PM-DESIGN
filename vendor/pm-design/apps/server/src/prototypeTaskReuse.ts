import {createHash} from 'node:crypto';
import fs from 'node:fs';
export type PrototypeTaskReuseContext={owner:string;projectId:string;workspace:string;baseRevision:number;contextRevision?:string};
const entries=new Map<string,{expires:number;value:unknown}>();
const TTL=5*60_000,MAX=64;
const digest=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex');
/** Content and identity both participate. Missing attachments always disable reuse. */
export function prototypeTaskReuseKey(input:{reuse?:PrototypeTaskReuseContext;imagePaths?:string[];[key:string]:unknown}):string|undefined{
 const reuse=input.reuse;
 if(!reuse?.owner||!reuse.projectId||!reuse.workspace||!Number.isFinite(reuse.baseRevision))return;
 try{
  const images=(input.imagePaths||[]).map(file=>({file,digest:digest(fs.readFileSync(file))}));
  const {signal:_,classifyText:__,generate:___,onReuse:____,onTiming:_____,...context}=input;
  return digest(JSON.stringify({...context,imagePaths:images}));
 }catch{return;}
}
/** Reuse successful completed decisions only; no shared abort signal or failure cache. */
export async function reusePrototypeTask<T>(key:string|undefined,signal:AbortSignal|undefined,resolve:()=>Promise<T|null>,onReuse?:(hit:boolean)=>void):Promise<T|null>{
 signal?.throwIfAborted();
 const prior=key?entries.get(key):undefined;
 if(prior&&prior.expires>Date.now()){
  try{onReuse?.(true);}catch{}return structuredClone(prior.value) as T;
 }
 if(key)entries.delete(key);
 try{onReuse?.(false);}catch{}
 const value=await resolve();signal?.throwIfAborted();
 if(key&&value!==null){
  if(entries.size>=MAX)entries.delete(entries.keys().next().value!);
  entries.set(key,{expires:Date.now()+TTL,value:structuredClone(value)});
 }
 return value;
}
