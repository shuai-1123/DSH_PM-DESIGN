import {useCallback,useEffect,useLayoutEffect,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react';

const clampZoom=(value:number)=>Math.max(.25,Math.min(2,Math.round(value*10000)/10000));
/** Viewing scale is local UI state, never part of the saved mindmap document. */
export function MindmapViewport({children}:{children:ReactNode}){
 const frame=useRef<HTMLDivElement>(null);
 const viewport=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null),box=useRef<HTMLDivElement>(null);
 const [size,setSize]=useState({width:0,height:0}),[zoom,setZoom]=useState(1);
 const [pan,setPan]=useState({x:0,y:0}),[panning,setPanning]=useState(false),[hand,setHand]=useState(false);
 const panRef=useRef(pan);panRef.current=pan;
 const space=useRef(false),drag=useRef<{pointerId:number;x:number;y:number;panX:number;panY:number}|null>(null);
 useEffect(()=>{
  const typing=(target:EventTarget|null)=>target instanceof Element&&Boolean(target.closest('input,textarea,select,[contenteditable="true"]'));
  const down=(event:KeyboardEvent)=>{if(event.code!=='Space'||typing(event.target)||event.metaKey||event.ctrlKey||event.altKey)return;if(!frame.current?.contains(event.target as Node)&&!frame.current?.matches(':hover'))return;event.preventDefault();space.current=true;setHand(true);};
  const up=(event:KeyboardEvent)=>{if(event.code==='Space'){space.current=false;setHand(false);}};
  const reset=()=>{space.current=false;setHand(false);drag.current=null;setPanning(false);};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset);};
 },[]);
 const endPan=(event:ReactPointerEvent<HTMLDivElement>)=>{if(drag.current?.pointerId!==event.pointerId)return;drag.current=null;setPanning(false);if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);};
 const applied=useRef(1),requested=useRef(1);
 const anchor=useRef<{x:number;y:number;clientX:number;clientY:number}|null>(null);
 useLayoutEffect(()=>{
  const element=content.current;if(!element)return;
  const measure=()=>{const next={width:element.offsetWidth,height:element.offsetHeight};setSize(previous=>previous.width===next.width&&previous.height===next.height?previous:next);};
  measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
 },[]);
 const zoomTo=useCallback((value:number,point?:{x:number;y:number})=>{
  const next=clampZoom(value),view=viewport.current,element=box.current;if(!view||!element||next===requested.current)return;
  const rect=view.getBoundingClientRect(),bounds=element.getBoundingClientRect();
  const x=point?.x??rect.left+view.clientWidth/2,y=point?.y??rect.top+view.clientHeight/2;
  anchor.current={x:(x-bounds.left)/applied.current,y:(y-bounds.top)/applied.current,clientX:x,clientY:y};
  requested.current=next;setZoom(next);
 },[]);
 useLayoutEffect(()=>{
  applied.current=zoom;const view=viewport.current,element=box.current,point=anchor.current;
  if(view&&element&&point){const rect=element.getBoundingClientRect();view.scrollLeft+=rect.left+point.x*zoom-point.clientX;view.scrollTop+=rect.top+point.y*zoom-point.clientY;anchor.current=null;}
 },[zoom,size]);
 useEffect(()=>{
  const element=frame.current;if(!element)return;
  const wheel=(event:WheelEvent)=>{if(!(event.ctrlKey||event.metaKey)||!event.deltaY)return;event.preventDefault();event.stopPropagation();zoomTo(requested.current*Math.exp(-Math.max(-200,Math.min(200,event.deltaY))*.002),{x:event.clientX,y:event.clientY});};
  element.addEventListener('wheel',wheel,{passive:false});return()=>element.removeEventListener('wheel',wheel);
 },[zoomTo]);
 return <div ref={frame} className="pm-mindmap-preview pm-mindmap-viewport-frame">
  <div ref={viewport} className={'pm-mindmap-viewport-scroll'+(panning?' is-panning':hand?' is-hand':'')} aria-label="思维导图画布" data-mindmap-zoom={zoom} data-pan-x={pan.x} data-pan-y={pan.y}
    onPointerDownCapture={event=>{
     if((event.button!==0&&event.button!==1)||event.ctrlKey||event.metaKey||event.altKey)return;
     const target=event.target as Element;
     if(target.closest('button,input,textarea,select,[contenteditable="true"],[role="separator"],.pm-mindmap-table'))return;
     if(event.button===0&&!space.current&&target.closest('.pm-mindmap-node'))return;
     event.preventDefault();event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);
     drag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,panX:panRef.current.x,panY:panRef.current.y};setPanning(true);
    }}
    onPointerMove={event=>{const start=drag.current;if(!start||start.pointerId!==event.pointerId)return;event.preventDefault();setPan({x:start.panX+event.clientX-start.x,y:start.panY+event.clientY-start.y});}}
    onPointerUp={endPan} onPointerCancel={endPan} onLostPointerCapture={()=>{drag.current=null;setPanning(false);}}>

   <div className="pm-mindmap-viewport-stage"><div ref={box} className="pm-mindmap-scale-box" style={{width:size.width*zoom,height:size.height*zoom,transform:`translate(${pan.x}px,${pan.y}px)`}}>
    <div ref={content} className="pm-mindmap-scale-content" style={{transform:`scale(${zoom})`}}>{children}</div>
   </div></div>
  </div>
  <div className="pm-mindmap-zoom-controls" role="toolbar" aria-label="思维导图缩放">
   <button type="button" aria-label="缩小思维导图" title="缩小" disabled={zoom<=.25} onClick={()=>zoomTo(requested.current-.1)}>−</button>
   <button type="button" className="pm-mindmap-zoom-value" aria-label="恢复思维导图100%" title="恢复 100% 并居中" onClick={()=>{anchor.current=null;requested.current=1;setPan({x:0,y:0});setZoom(1);requestAnimationFrame(()=>{const view=viewport.current;if(view){view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;view.scrollTop=(view.scrollHeight-view.clientHeight)/2;}});}}>{Math.round(zoom*100)}%</button>
   <button type="button" aria-label="放大思维导图" title="放大" disabled={zoom>=2} onClick={()=>zoomTo(requested.current+.1)}>＋</button>
  </div>
 </div>;
}
