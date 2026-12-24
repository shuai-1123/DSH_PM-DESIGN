import {useLayoutEffect,useRef,useState,type DragEvent} from 'react';
import {createPortal} from 'react-dom';
import './DrawingToolstrip.css';
export type DrawingTool={id:string;label:string;icon:'select'|'hand'|'text'|'table'|'line'|'child'|'sibling';shortcut?:string;disabled?:boolean;draggable?:boolean;onDragStart?:(event:DragEvent<HTMLButtonElement>)=>void;onClick:()=>void};
const paths={select:<path d="m5 3 14 9-7 1-3 7z"/>,hand:<><path d="M8 13V6a2 2 0 0 1 4 0v6M12 6V4a2 2 0 0 1 4 0v8M16 7a2 2 0 0 1 4 0v8c0 4-3 7-7 7-3 0-5-2-7-5l-3-5a2 2 0 0 1 3-2l2 3"/></>,text:<path d="M4 6V4h16v2M12 4v16M8 20h8"/>,table:<><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/></>,line:<path d="M3 12h18"/>,child:<><rect x="2" y="3" width="8" height="6" rx="2"/><rect x="14" y="15" width="8" height="6" rx="2"/><path d="M6 9v9h8M18 2v8M14 6h8"/></>,sibling:<><rect x="2" y="3" width="8" height="6" rx="2"/><rect x="2" y="15" width="8" height="6" rx="2"/><path d="M18 8v8M14 12h8"/></>};
export function DrawingToolstrip({label,active,tools,hint,placement='floating'}:{label:string;active:string;tools:DrawingTool[];hint?:string;placement?:'floating'|'inline'}){
 const [blocked,setBlocked]=useState(false);
 const marker=useRef<HTMLSpanElement>(null),host=useRef<HTMLDivElement>(null);
 const [position,setPosition]=useState({top:8,left:typeof window==='undefined'?0:window.innerWidth/2,zIndex:850});
 useLayoutEffect(()=>{
  if(placement==='inline')return;
  let frame=0;const measure=()=>{
   const owner=marker.current?.closest<HTMLElement>('.board-editor,.pm-mindmap-dialog');if(!owner)return;setBlocked(Boolean(owner.closest('[inert]')));
   let header:HTMLElement|null=null;
   for(let parent=owner.parentElement;parent&&!header;parent=parent.parentElement)header=parent.querySelector<HTMLElement>(':scope > .workspace-page-header,:scope > .od-topbar');
   header ||= document.querySelector<HTMLElement>('[data-drawing-toolbar-anchor]');
   const rect=(header||owner).getBoundingClientRect(),height=host.current?.getBoundingClientRect().height||68;
   const top=header?Math.max(8,rect.top+(rect.height-height)/2):Math.max(8,rect.top-height-12);
   let zIndex=850;for(let parent=owner.parentElement;parent;parent=parent.parentElement){const z=Number(getComputedStyle(parent).zIndex);if(Number.isFinite(z))zIndex=Math.max(zIndex,z+1);}
   const next={top,left:Math.max(12,Math.min(window.innerWidth-12,rect.left+rect.width/2)),zIndex};
   setPosition(current=>current.top===next.top&&current.left===next.left&&current.zIndex===next.zIndex?current:next);
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};measure();
  const observer=new ResizeObserver(schedule),inertObserver=new MutationObserver(schedule);for(let el=marker.current?.parentElement;el;el=el.parentElement){observer.observe(el);inertObserver.observe(el,{attributes:true,attributeFilter:['inert']});}
  window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();inertObserver.disconnect();window.removeEventListener('resize',schedule);window.removeEventListener('scroll',schedule,true);};
 },[placement]);
 const strip=<div ref={host} className={`drawing-toolstrip-host${placement==='inline'?' is-inline':''}`} style={placement==='floating'?position:undefined}><div className="drawing-toolstrip" role="toolbar" aria-label={label}>{tools.map(tool=><button type="button" key={tool.id} aria-label={tool.label} title={tool.label+(tool.shortcut?'（'+tool.shortcut+'）':'')} aria-pressed={active===tool.id} disabled={blocked||tool.disabled} draggable={!blocked&&tool.draggable} onDragStart={event=>{if(marker.current?.closest('[inert]'))event.preventDefault();else tool.onDragStart?.(event);}} onClick={()=>{if(!marker.current?.closest('[inert]'))tool.onClick();}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[tool.icon]}</svg>{tool.shortcut?<small aria-hidden="true">{tool.shortcut}</small>:null}<span className="drawing-toolstrip-tooltip">{tool.label}</span></button>)}</div>{hint?<span className="drawing-toolstrip-hint" role="status">{hint}</span>:null}</div>;
 return <><span hidden ref={marker}/>{placement==='inline'?strip:typeof document==='undefined'?null:createPortal(strip,document.body)}</>;
}
