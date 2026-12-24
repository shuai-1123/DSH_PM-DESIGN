import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './PrototypeInlineEditor.css';
export type InlineEditRequest={value:string;onChange:(value:string)=>void;onSubmit:()=>void;onClose:()=>void;busy?:boolean};
export type InlineEditRect={left:number;top:number;bottom:number;width:number};
export function PrototypeInlineEditor({frame,rect,designWidth,zoomScale,request}:{frame:HTMLIFrameElement;rect:InlineEditRect;designWidth:number;zoomScale:number;request:InlineEditRequest}){
 const [open,setOpen]=useState(false),[position,setPosition]=useState({left:0,top:0,visible:false});
 const input=useRef<HTMLInputElement>(null);
 useLayoutEffect(()=>{const update=()=>{const box=frame.getBoundingClientRect(),scale=box.width/designWidth;const width=Math.min(320,innerWidth-16);const y=box.top+rect.top*scale;const bottom=box.top+rect.bottom*scale;const h=open?90:36;setPosition({left:Math.max(8,Math.min(box.left+rect.left*scale,innerWidth-width-8)),top:Math.max(8,Math.min(y>=h+12?y-h-8:bottom+8,innerHeight-h-8)),visible:bottom>Math.max(0,box.top)&&y<Math.min(innerHeight,box.bottom)});};update();window.addEventListener('scroll',update,true);window.addEventListener('resize',update);const observer=new ResizeObserver(update);observer.observe(frame);return()=>{window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update);observer.disconnect();};},[frame,rect,designWidth,zoomScale,open]);
 useEffect(()=>{if(open)input.current?.focus();},[open]);
 useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();request.onClose();}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[request.onClose]);
 return createPortal(<div className="prototype-inline-editor" style={{position:'fixed',left:position.left,top:position.top,visibility:position.visible?'visible':'hidden'}} role="group" aria-label="选中元素的 AI 编辑">
 <div className="prototype-inline-toolbar"><button type="button" aria-label="AI 编辑" onClick={()=>setOpen(true)} aria-expanded={open}>✎ <span>AI 编辑</span></button><button type="button" aria-label="关闭 AI 编辑" onClick={request.onClose}>×</button></div>
 {open?<form onSubmit={event=>{event.preventDefault();if(request.value.trim()&&!request.busy)request.onSubmit();}}><input ref={input} aria-label="修改要求" placeholder="描述你想如何修改…" value={request.value} disabled={request.busy} onChange={event=>request.onChange(event.target.value)} onKeyDown={event=>{if(event.nativeEvent.isComposing&&event.key==='Enter')event.preventDefault();}}/><button type="submit" aria-label="应用 AI 修改" disabled={!request.value.trim()||request.busy}>{request.busy?'…':'✓'}</button></form>:null}
 </div>,document.body);
}
