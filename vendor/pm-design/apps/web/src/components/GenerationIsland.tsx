import {useEffect,useState} from 'react';
import type {GenerationTask} from '../generationTasks';
import './GenerationIsland.css';

export function GenerationIsland({tasks}:{tasks:GenerationTask[]}){
 const [expanded,setExpanded]=useState(false),[hiddenIds,setHiddenIds]=useState<number[]>([]),[now,setNow]=useState(Date.now());
 const formal=tasks.filter(t=>t.kind),signature=formal.map(t=>`${t.id}:${t.state}`).join(',');
 const running=formal.filter(t=>t.state==='running').length;
 const success=formal.length>0&&formal.every(t=>t.state==='success');
 const failed=formal.some(t=>t.state==='error');
 useEffect(()=>{
  if(!signature||running)return;
  const timer=setTimeout(()=>{setHiddenIds(formal.map(t=>t.id));setExpanded(false);},4000);
  return()=>clearTimeout(timer);
 },[signature,running]);
 useEffect(()=>{if(!running)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[running]);
 if(!formal.length||formal.every(t=>t.state!=='running'&&hiddenIds.includes(t.id)))return null;
 const caption=running?(running>1?`${running} 个任务正在生成`:'AI 正在生成'):failed?'生成未完成':success?'生成完成':'生成已停止';
 return <aside className={`pmgi-island${expanded?' pmgi-expanded':''}${!running?' pmgi-settled':''}${success?' pmgi-success':''}${failed?' pmgi-error':''}`}
  aria-label="AI 生成状态" tabIndex={0} onMouseEnter={()=>setExpanded(true)} onMouseLeave={()=>setExpanded(false)} onFocus={()=>setExpanded(true)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setExpanded(false);}}>
  <header className="pmgi-summary"><span className="pmgi-robot" aria-hidden="true"><span className="pmgi-eyes"/></span><span className="pmgi-caption">{caption}</span><span className="pmgi-wave" aria-hidden="true"><i/><i/><i/></span><span className="pmgi-count">{formal.length>1?running||formal.length:''}</span></header>
  <div className="pmgi-tasks" aria-live="polite">{formal.map(task=><section className="pmgi-task" key={task.id}>
   <strong title={task.title}>{task.title.replace(/\s*·\s*AI 生成$/,'')}{task.state==='running'?'正在生成中':task.state==='success'?'已生成':task.state==='error'?'生成未完成':'已停止'}</strong>
   <p>{task.detail}{task.state==='running'?<small>{Math.max(0,Math.floor((now-task.startedAt)/1000))} 秒</small>:null}</p>
  </section>)}</div>
 </aside>;
}
