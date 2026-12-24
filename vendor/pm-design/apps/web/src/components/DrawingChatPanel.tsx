import {useEffect,useRef,useState} from 'react';
import {api,generationDraftOwner} from '../api';
import {drawingLabels,validateDrawingSource} from '../../../shared/drawings';
import {drawingStreamSummary,streamDrawingChat,type DrawingChatEntry} from '../drawingChatClient';
import {AgentIcon} from './AgentIcon';
import './DrawingChatPanel.css';
const localAgents=new Set(['hermes','codex','cursor','codebuddy','harness','openclaw']);
type Agent={id:string;label:string;available:boolean;authOk?:boolean|null;currentModel?:string|null};
export function DrawingChatPanel({id,kind,source,onApply,disabled=false}:{disabled?:boolean;id:string;kind:'mindmap'|'flowchart';source:string;onApply:(source:string)=>void}){
 const owner=generationDraftOwner(),storageKey=owner?`pm-drawing-chat:${owner}:${id}`:'';
 const [messages,setMessages]=useState<DrawingChatEntry[]>(()=>{try{const data=JSON.parse(storageKey?localStorage.getItem(storageKey)||'[]':'[]');return Array.isArray(data)?data.filter(m=>(m?.role==='user'||m?.role==='assistant')&&typeof m.text==='string').slice(-40).map(m=>({...m,text:m.text||'上轮生成已中断，可重新发送需求。'})):[];}catch{return [];}});
 const [agents,setAgents]=useState<Agent[]>([]),[agent,setAgent]=useState(''),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[pending,setPending]=useState<{source:string;message:string}|null>(null),[collapsed,setCollapsed]=useState(false),[showAgents,setShowAgents]=useState(false);
 const agentMenu=useRef<HTMLDivElement>(null),agentTrigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(!showAgents)return;const close=(event:MouseEvent)=>{if(!agentMenu.current?.contains(event.target as Node))setShowAgents(false);};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setShowAgents(false);agentTrigger.current?.focus();}};document.addEventListener('mousedown',close);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape);};},[showAgents]);
 const disabledRef=useRef(disabled);disabledRef.current=disabled;
 const sourceRef=useRef(source),applyRef=useRef(onApply),controller=useRef<AbortController|null>(null),bottom=useRef<HTMLDivElement>(null);sourceRef.current=source;applyRef.current=onApply;
 useEffect(()=>{const abort=new AbortController();api<{agents:Agent[];settings:{defaultAgent:string}}>('/api/agents/status',{signal:abort.signal}).then(data=>{const options=data.agents.filter(a=>localAgents.has(a.id));setAgents(options);setAgent(options.find(a=>a.id===data.settings.defaultAgent&&a.available)?.id||options.find(a=>a.available)?.id||options[0]?.id||'');}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});return()=>{abort.abort();controller.current?.abort();};},[]);
 useEffect(()=>{if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify(messages.slice(-40)));}catch{/* Storage quota does not prevent generation. */}},[messages,storageKey]);
 useEffect(()=>{const log=bottom.current?.parentElement;if(log)log.scrollTop=log.scrollHeight;},[messages,status,pending]);
 async function submit(){
  if(controller.current||!input.trim()||!agent||pending||disabledRef.current)return;
  const request=new AbortController();controller.current=request;const base=sourceRef.current,message=input.trim(),history=messages.slice(-12);
  setShowAgents(false);setMessages(previous=>[...previous,{role:'user',text:message},{role:'assistant',text:''}]);setInput('');setBusy(true);setError('');setStatus('正在连接本机智能体…');let streamed='',received=false;
  const reply=(text:string)=>setMessages(previous=>previous.map((entry,i)=>i===previous.length-1?{role:'assistant',text}:entry));
  try{await streamDrawingChat({kind,source:base,message,agent,history},event=>{
   if(request.signal.aborted)return;
   if(event.type==='status')setStatus(event.message||'正在生成…');
   if(event.type==='delta'){streamed+=event.text||'';const summary=drawingStreamSummary(streamed);if(summary)reply(summary);setStatus('正在生成可编辑图稿…');}
   if(event.type==='result'&&event.source){const next=validateDrawingSource(kind,event.source);received=true;const text=event.message||`已生成${drawingLabels[kind]}`;reply(text);if(sourceRef.current===base&&!disabledRef.current){applyRef.current(next);reply(text+'\n已应用到画布，保存图稿后保留修改。');}else{setPending({source:next,message:text});reply(text+'\n画布状态有变化或正在保存，请确认是否应用。');}}
  },request.signal);}catch(e){if(received)return;const text=request.signal.aborted?'已停止生成，本轮未应用修改。':e instanceof Error?e.message:'生成失败';reply(text);if(!request.signal.aborted)setError(text);}
  finally{if(controller.current===request){controller.current=null;setBusy(false);setStatus('');}}
 }
 if(collapsed)return <aside className="drawing-chat-collapsed"><button className="btn" onClick={()=>setCollapsed(false)} aria-label="展开绘图助手">✦<span>绘图助手</span></button></aside>;
 return <aside className="drawing-chat-panel" aria-label={`${drawingLabels[kind]}对话助手`}>
  <header><div className="drawing-chat-heading"><span className="drawing-chat-heading-icon" aria-hidden>✦</span><strong>绘图助手</strong></div><button className="drawing-chat-collapse" onClick={()=>setCollapsed(true)} aria-label="收起绘图助手"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></button></header>
  <div className="drawing-chat-messages" aria-live="polite">
   {!messages.length?<div className="drawing-chat-empty"><span aria-hidden>✦</span><h3>描述想法，生成{drawingLabels[kind]}</h3><p>生成后可以继续对话修改，也可以直接编辑画布中的节点。</p>{(kind==='mindmap'?['梳理库存管理的功能结构','创建用户调研的分析导图']:['画一个订单审批流程，包含通过和驳回','创建库存预警处理流程']).map(text=><button className="btn" key={text} onClick={()=>setInput(text)}>{text}</button>)}</div>:messages.map((m,i)=><div className={`drawing-chat-message is-${m.role}`} key={i}><span className="drawing-chat-sr-only">{m.role==='user'?'你':'绘图助手'}</span><div>{(m.text||'正在准备图稿…').replace(/\n(?:已应用到画布，保存图稿后保留修改。|画布状态有变化或正在保存，请确认是否应用。)$/,'')}</div></div>)}
   {busy?<p className="drawing-chat-status" role="status">{status}</p>:null}
   {pending?<div className="drawing-chat-pending"><p>应用 AI 结果将替换当前画布，请确认是否保留手动修改。</p><button className="btn btn-primary" disabled={disabled} onClick={()=>{applyRef.current(pending.source);setPending(null);setMessages(previous=>[...previous,{role:'assistant',text:'已应用 AI 结果到画布，请保存图稿。'}]);}}>应用 AI 结果</button><button className="btn" onClick={()=>setPending(null)}>保留当前画布</button></div>:null}<div ref={bottom}/>
  </div>
  <form onSubmit={e=>{e.preventDefault();void submit();}}>
   {error?<p className="error" role="alert">{error}</p>:null}
   <textarea rows={3} aria-label="绘图需求" placeholder={`描述要生成或修改的${drawingLabels[kind]}…`} value={input} maxLength={12000} disabled={busy||!!pending||disabled} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void submit();}}}/>
   <div className="drawing-chat-controls"><div className="od-agent-wrap" ref={agentMenu}>
    <button ref={agentTrigger} type="button" className="od-agent-btn" aria-label="本机智能体" aria-haspopup="listbox" aria-expanded={showAgents} disabled={busy||disabled} onClick={()=>setShowAgents(value=>!value)}><span className="landing-agent-avatar"><AgentIcon agent={agent||'hermes'} size={16}/></span><span>{agents.find(item=>item.id===agent)?.label||'检测本机智能体…'}</span><span className="landing-agent-caret">▾</span></button>
    {showAgents?<div className="od-agent-pop" role="listbox" aria-label="选择本机智能体" onKeyDown={event=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;event.preventDefault();const options=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)'));if(!options.length)return;const current=options.indexOf(document.activeElement as HTMLButtonElement);const next=event.key==='Home'?0:event.key==='End'?options.length-1:(current+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options[next]?.focus();}}>{agents.map(item=><button type="button" role="option" aria-selected={agent===item.id} disabled={!item.available||item.authOk===false} className={`od-agent-option ${agent===item.id?'active':''}`} key={item.id} onClick={()=>{setAgent(item.id);setShowAgents(false);agentTrigger.current?.focus();}}><span className="od-agent-option-main"><AgentIcon agent={item.id} size={18}/>{item.label}</span><span className="meta">{!item.available?'未安装':item.authOk===false?'未登录':item.currentModel||'已连接'}</span></button>)}{!agents.length?<p className="meta">未检测到本机智能体，请在设置中安装并登录。</p>:null}</div>:null}
   </div>{busy?<button className="btn" type="button" onClick={()=>controller.current?.abort()}>停止</button>:<button className="btn btn-primary" disabled={disabled||!input.trim()||!agents.some(a=>a.id===agent&&a.available&&a.authOk!==false)||!!pending} type="submit">发送</button>}</div>
  </form>
 </aside>;
}
