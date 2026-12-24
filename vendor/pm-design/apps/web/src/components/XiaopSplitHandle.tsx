import {useRef} from 'react';

export function XiaopSplitHandle({value,onChange,onDragging}:{value:number;onChange:(value:number)=>void;onDragging:(dragging:boolean)=>void}){
 const active=useRef<number|null>(null);
 const limits=(width:number)=>{const min=Math.max(25,Math.min(45,320/width*100));return {min,max:100-min};};
 return <div className="xiaop-split-handle" role="separator" aria-label="调整对话与文件区域宽度" aria-orientation="vertical" aria-valuemin={25} aria-valuemax={75} aria-valuenow={Math.round(value)} tabIndex={0}
  onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);onDragging(true);}}
  onPointerMove={e=>{if(active.current!==e.pointerId)return;const rect=e.currentTarget.parentElement!.getBoundingClientRect();const {min,max}=limits(rect.width);onChange(Math.max(min,Math.min(max,(e.clientX-rect.left)/rect.width*100)));}}
  onPointerUp={e=>{if(active.current!==e.pointerId)return;active.current=null;e.currentTarget.releasePointerCapture(e.pointerId);onDragging(false);}}
  onPointerCancel={()=>{active.current=null;onDragging(false);}}
  onLostPointerCapture={()=>{active.current=null;onDragging(false);}}
  onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const {min,max}=limits(e.currentTarget.parentElement!.getBoundingClientRect().width);onChange(e.key==='Home'?min:e.key==='End'?max:Math.max(min,Math.min(max,value+(e.key==='ArrowLeft'?-2:2))));}}
 />;
}
