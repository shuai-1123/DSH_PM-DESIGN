import {useEffect,useState} from 'react';
import {api} from '../api';
import type {Draft} from '../xiaopHistory';
import type {ChatPrototypeDirectory} from '../chatPrototypeDirectory';
import {XiaopPrototypeDraft} from './XiaopPrototypeDraft';
type Saved={projectId:string;content:string;revision:number;directory:ChatPrototypeDirectory};
/** Saved results always follow the formal project; cached drafts are not displayed as saved output. */
export function XiaopSavedPrototype({draft}:{draft:Draft}){
 const projectId=draft.savedProject?.project.id;
 const [saved,setSaved]=useState<Saved|null>(null),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  if(!projectId)return;
  const c=new AbortController();let reading=false;
  const load=async()=>{if(reading||document.visibilityState==='hidden')return;reading=true;try{
   const [documentResult,directory]=await Promise.all([api<{document:{content:string;revision:number}}>(`/api/projects/${encodeURIComponent(projectId)}/documents/prototype`,{signal:c.signal}),api<ChatPrototypeDirectory>(`/api/projects/${encodeURIComponent(projectId)}/scope-bindings`,{signal:c.signal})]);
   if(c.signal.aborted)return;
   setSaved({projectId,content:documentResult.document.content,revision:documentResult.document.revision,directory});setError('');
  }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'读取正式原型失败');}finally{reading=false;}};
  void load();window.addEventListener('focus',load);document.addEventListener('visibilitychange',load);
  return()=>{c.abort();window.removeEventListener('focus',load);document.removeEventListener('visibilitychange',load);};
 },[projectId,refresh,draft.savedProject?.revision]);
 if(!projectId)return <XiaopPrototypeDraft content={draft.content} layout={draft.layout} name={draft.name}/>;
 const current=saved?.projectId===projectId?saved:null;
 if(error)return <div role="alert">读取正式原型失败：{error}<button type="button" className="btn" onClick={()=>setRefresh(n=>n+1)}>重试</button></div>;
 if(!current)return <p role="status">正在读取正式原型…</p>;
 return <XiaopPrototypeDraft content={current.content} name={draft.name} directory={current.directory}/>;
}
