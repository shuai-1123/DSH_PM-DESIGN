import {useMemo,useState} from 'react';
import type {ChatToolCall} from '../chatToolProgress';
import {agentProgress} from '../agentProgress';
import './AgentProgressLine.css';
export function AgentProgressLine({thinking,status,tools,phase}:{thinking:string;status:string;tools:ChatToolCall[];phase:string}){
 const [expanded,setExpanded]=useState(false);
 const progress=useMemo(()=>agentProgress({thinking,status,tools,phase}),[thinking,status,tools,phase]);
 const expandable=Boolean(progress.detail);
 return <div className={`agent-progress${expanded&&expandable?' is-expanded':''}`}>
  <button type="button" className="agent-progress-line" disabled={!expandable} aria-expanded={expandable?expanded:undefined} aria-label={expandable?`${expanded?'收起':'展开'}思考摘要`:progress.label} onClick={()=>setExpanded(v=>!v)}>
   {progress.label!=="执行进展"?<span className="agent-progress-label">{progress.label}</span>:null}<span className="agent-progress-preview">{progress.line}</span>
   {expandable?<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg>:null}
  </button>
  {expanded&&expandable?<div className="agent-progress-detail" tabIndex={0} aria-label="思考摘要内容">{progress.detail}</div>:null}
 </div>;
}
