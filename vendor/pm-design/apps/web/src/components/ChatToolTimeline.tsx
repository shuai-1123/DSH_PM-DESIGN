import {useEffect,useState} from 'react';
import {toolFailureProgress,toolFailureLabel,type ChatToolCall} from '../chatToolProgress';
export function ChatToolTimeline({tools,busy,elapsedMs=0}:{tools:ChatToolCall[];busy:boolean;elapsedMs?:number;hasResult?:boolean}){
 const [expanded,setExpanded]=useState(busy);
 useEffect(()=>setExpanded(busy),[busy]);
 const seconds=Math.floor(Math.max(0,elapsedMs)/1000);
 const elapsed=seconds>=60?Math.floor(seconds/60)+" 分 "+seconds%60+" 秒":seconds+" 秒";
 if(!tools.length)return null;
 const active=tools.filter(t=>t.status==='pending'||t.status==='running').length;
 const failed=tools.filter(t=>t.status==='failed').length;
 return <details className="chat-tool-timeline" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
  <summary><span className={busy?'chat-tool-spinner':''} aria-hidden>{busy?null:failed?'!':'✓'}</span><strong>执行过程{failed>0?` · ${failed} 项未成功记录`:""}</strong><span>{busy&&active?`${active} 项处理中`:`${busy?"已用时":"总用时"} ${elapsed}`}</span><svg className="chat-tool-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d={expanded?"M4 6l4 4 4-4":"M6 4l4 4-4 4"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></summary>
  <ol>{tools.map(tool=>{const running=tool.status==='pending'||tool.status==='running';const label=tool.status==='failed'?toolFailureLabel(tool):tool.status==='completed'?'完成':busy?(tool.status==='pending'?'等待执行':'执行中'):'未返回结果';return <li key={tool.id} data-status={tool.status}><span className={running&&busy?'chat-tool-spinner':''} aria-hidden>{running&&busy?null:tool.status==='completed'?'✓':tool.status==='failed'?'×':'–'}</span><span className="chat-tool-title" title={tool.title}><span className="chat-tool-name">{tool.title.split(' · ')[0]}</span>{tool.title.includes(' · ')&&<span className="chat-tool-detail">{tool.title.slice(tool.title.indexOf(' · ')+3)}</span>}</span><small>{label}</small>{tool.status==='failed'&&<span className="chat-tool-followup">{toolFailureProgress(tools,tool.id,busy)}</span>}</li>;})}</ol>
 </details>;
}
