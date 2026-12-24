import {viewerFetch as teamFetch} from './viewerFetch';
import {useEffect,useRef,useState,type ReactNode} from 'react';
type Project={id:string;name:string};
export function TeamProjectSwitcher({projects,projectId,projectName,onSelect,onRefresh,middleAction}:{projects:Project[]|null;projectId:string;projectName:string;onSelect:(id:string)=>void;onRefresh:()=>void;middleAction?:ReactNode}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');
 const [remote,setRemote]=useState<Project[]|null>(null),[remotePage,setRemotePage]=useState({page:1,hasMore:false}),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState('');const generation=useRef(0);
 const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 const filtered=(remote??projects??[]).filter(project=>words.every(word=>project.name.toLocaleLowerCase().includes(word)));
 const current=projects?.find(project=>project.id===projectId)?.name||projectName||'选择需求';
 async function loadProjects(page:number,append=false){
  const id=++generation.current;setLoading(true);setLoadError('');
  try{const response=await teamFetch(`/api/viewer/projects?page=${page}&pageSize=50&q=${encodeURIComponent(query.trim())}`,{credentials:'omit',cache:'no-store'});const body=await response.json();if(!response.ok||!Array.isArray(body.projects))throw new Error(body.error||'读取需求失败');if(id!==generation.current)return;setRemote(previous=>append?[...(previous||[]),...body.projects.filter((item:Project)=>!previous?.some(old=>old.id===item.id))]:body.projects);setRemotePage(body.pagination||{page:1,hasMore:false});}catch(error){if(id===generation.current)setLoadError(error instanceof Error?error.message:'读取需求失败');}finally{if(id===generation.current)setLoading(false);}
 }
 useEffect(()=>{if(!open)return;setRemote(null);setRemotePage({page:1,hasMore:false});const timer=setTimeout(()=>void loadProjects(1),query.trim()?250:0);return()=>{clearTimeout(timer);generation.current++;};},[open,query]);
 useEffect(()=>{
  if(!open)return;
  input.current?.focus();
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[open]);
 return <div className={`team-viewer-actions${middleAction ? " has-scope-picker" : ""}`} ref={root}>
  <span className="team-viewer-switch-label">切换需求</span>
  <button className="team-viewer-project-trigger" ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls="team-project-options" title={current} onClick={()=>{setQuery('');setOpen(value=>!value);}}>
   <span>{current}</span><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>
  {middleAction}
  <button className="team-viewer-refresh" type="button" onClick={onRefresh}><span className="team-viewer-refresh-full">刷新最新内容</span><span className="team-viewer-refresh-short">刷新内容</span></button>
  {open&&<div className="team-viewer-project-menu">
   <div className="team-viewer-project-search"><input ref={input} aria-label="搜索需求" placeholder="搜索需求名称" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();root.current?.querySelector<HTMLButtonElement>('[role="option"]')?.focus();}}}/></div>
   <div id="team-project-options" role="listbox" aria-label="需求列表" className="team-viewer-project-options" onKeyDown={event=>{if(!['ArrowDown','ArrowUp'].includes(event.key))return;event.preventDefault();const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));const index=buttons.indexOf(document.activeElement as HTMLButtonElement);const next=index+(event.key==='ArrowDown'?1:-1);if(next<0)input.current?.focus();else buttons[Math.min(next,buttons.length-1)]?.focus();}}>
    {filtered.map(project=><button role="option" type="button" key={project.id} aria-selected={project.id===projectId} className={project.id===projectId?'is-selected':''} onClick={()=>{onSelect(project.id);setOpen(false);trigger.current?.focus();}}><span>{project.name}</span>{project.id===projectId&&<span aria-hidden="true">✓</span>}</button>)}
    {!filtered.length&&<p className="team-viewer-project-empty">{loading||projects===null?'正在加载需求…':query.trim()?'未找到匹配的需求':'暂无需求'}</p>}
    {remotePage.hasMore&&<button type="button" disabled={loading} onClick={()=>void loadProjects(remotePage.page+1,true)}>{loading?'加载中…':'加载更多需求'}</button>}
    {loadError&&<button type="button" onClick={()=>void loadProjects(1)}>网络暂时中断，点击重试</button>}
   </div>
  </div>}
 </div>;
}
