export type GenerationState='running'|'success'|'answered'|'error'|'stopped';
export type GenerationKind='requirements'|'prd'|'prototype';
export type GenerationTask={kind?:GenerationKind;id:number;title:string;state:GenerationState;startedAt:number;detail:string};
let sequence=0;
let tasks:GenerationTask[]=[];
const expiry=new Map<number,ReturnType<typeof setTimeout>>();
const listeners=new Set<()=>void>();
function publish(){for(const listener of listeners)listener();}
export const generationSnapshot=()=>tasks;
export function subscribeGeneration(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};}
export function dismissGeneration(id:number){clearTimeout(expiry.get(id));expiry.delete(id);tasks=tasks.filter(t=>t.id!==id);publish();}
export function beginGeneration(title:string,kind?:GenerationKind){
 const id=++sequence;
 // Retain active work, keep a bounded list of recent outcomes.
 tasks=[...tasks.filter(t=>t.state==='running'),...tasks.filter(t=>t.state!=='running').slice(-2),{id,title,kind,state:'running',startedAt:Date.now(),detail:'正在生成，请稍候'}];
 for(const [key,timer] of expiry)if(!tasks.some(t=>t.id===key)){clearTimeout(timer);expiry.delete(key);}
 publish();
 let finished=false;
 return {
  activate(kind:GenerationKind,title?:string){if(finished)return;tasks=tasks.map(t=>t.id===id?{...t,kind,title:title||t.title}:t);publish();},
  update(detail:string){if(finished)return;tasks=tasks.map(t=>t.id===id?{...t,detail}:t);publish();},
  finish(state:Exclude<GenerationState,'running'>){if(finished)return;finished=true;
   // A clarification/form or plain reply is not a generated deliverable. Remove
   // its activity card instead of leaving a success-looking notification over
   // the next generation run. Only saved deliverables finish as success.
   if(state==='answered'){dismissGeneration(id);return;}
   if(!tasks.some(t=>t.id===id))return;tasks=tasks.map(t=>t.id===id?{...t,state,detail:state==='success'?'生成完毕':state==='stopped'?'已停止生成':'生成未完成，请返回原页面查看详情'}:t);publish();
   expiry.set(id,setTimeout(()=>dismissGeneration(id),60000));
   if(state==='success'&&typeof window!=='undefined')void window.pmDesignDesktop?.notifyGenerationComplete?.().catch(()=>{});
  },
 };
}
