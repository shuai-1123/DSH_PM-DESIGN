import {useEffect,useRef,useState} from 'react';
export function AgentActivityStatus({phase='preparing',elapsedSeconds,startedAt,label:customLabel}:{thinkingOnly?:boolean;light?:boolean;writing?:boolean;phase?:'preparing'|'thinking'|'reconnecting'|'recovered';elapsedSeconds?:number;startedAt?:number;label?:string}){
 const [now,setNow]=useState(Date.now());
 const mountedStart=useRef(Date.now()-(elapsedSeconds||0)*1000);
 const start=startedAt??mountedStart.current;
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  const tick=()=>{const time=Date.now();setNow(time);timer=setTimeout(tick,phase==='preparing'&&time-start<10000?33:1000);};
  tick();return()=>clearTimeout(timer);
 },[start,phase]);
 const milliseconds=Math.max(0,now-start);
 const seconds=phase==='preparing'?Math.floor(milliseconds/1000):elapsedSeconds??Math.floor(milliseconds/1000);
 const timerText=phase==='preparing'&&milliseconds<10000?`${(milliseconds/1000).toFixed(1)}s`:`${seconds}s`;
 const label=customLabel??(phase==='preparing'?'准备中…':phase==='reconnecting'?'Codex 超时重连中…':'正在思考');
 return <span className={`agent-activity-status is-${phase}`} role="status"><span className="agent-activity-dot" aria-hidden="true"/><span>{label}</span>{(phase==='thinking'||phase==='recovered')?<span className="agent-activity-loading" aria-hidden="true"/>:null}<span className="agent-activity-time">{timerText}</span></span>;
}
