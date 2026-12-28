import {useEffect,useRef} from 'react';
import {workspaceKey} from './bridge';
import {api} from '../vendor/pm-design/apps/web/src/api';
type Doc={content:string;revision:number};
type State={projectId:string;identity:string;ready:()=>boolean;blocked:boolean;bindingRevision:number;revisions:{prd:number;prototype:number};apply:(docs:Partial<Record<'prd'|'prototype',Doc>>,bindings:any)=>void;deferred:()=>void;refreshed:()=>void};
export function useHarnessDocumentRefresh(state:State){
 const latest=useRef(state);latest.current=state;const workspace=workspaceKey(),identity=state.identity+'|'+workspace;
 useEffect(()=>{
  let disposed=false,timer:ReturnType<typeof setTimeout>,busy=false,announced='';const abort=new AbortController();
  const sameContext=()=>!disposed&&latest.current.projectId===state.projectId&&latest.current.identity===state.identity&&workspaceKey()===workspace;
  const tick=async()=>{
   if(!sameContext()||!latest.current.ready()||busy||document.hidden)return;busy=true;
   try{
    const metadata=await api<{revisions:{prd:number;prototype:number};bindingRevision:number}>(`/api/projects/${encodeURIComponent(state.projectId)}/harness-document-versions`,{signal:abort.signal,cache:'no-store'});
    if(!sameContext()||!latest.current.ready())return;const current=latest.current;
    const types=(['prd','prototype'] as const).filter(type=>metadata.revisions[type]>current.revisions[type]);
    const bindingChanged=metadata.bindingRevision>current.bindingRevision;if(!types.length&&!bindingChanged)return;
    const cursor=JSON.stringify([metadata.revisions,metadata.bindingRevision]);
    if(current.blocked){if(announced!==cursor){announced=cursor;current.deferred();}return;}
    const [documents,bindings]=await Promise.all([Promise.all(types.map(async type=>[type,(await api<{document:Doc}>(`/api/projects/${encodeURIComponent(state.projectId)}/documents/${type}`,{signal:abort.signal,cache:'no-store'})).document] as const)),api<any>(`/api/projects/${encodeURIComponent(state.projectId)}/scope-bindings`,{signal:abort.signal,cache:'no-store'})]);
    if(!sameContext()||!latest.current.ready()||latest.current.blocked)return;
    const newer=Object.fromEntries(documents.filter(([type,doc])=>doc.revision>latest.current.revisions[type]));
    if(Object.keys(newer).length||Number(bindings.revision||0)>latest.current.bindingRevision){latest.current.apply(newer,bindings);latest.current.refreshed();announced='';}
   }catch{/* Keep the current view and draft intact; retry on the next tick or focus. */}finally{busy=false;}
  };
  const schedule=()=>{void tick().finally(()=>{if(!disposed)timer=setTimeout(schedule,1500);});};
  const wake=()=>{void tick();};schedule();window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);
  return()=>{disposed=true;abort.abort();clearTimeout(timer);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake);};
 },[state.projectId,identity]);
}
