import {useLayoutEffect,useRef,useState,type RefObject,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {homeAgentMenuPosition} from '../homeAgentMenuPosition';

export function HomeAgentMenu({anchor,onClose,children}:{anchor:RefObject<HTMLButtonElement|null>;onClose:()=>void;children:ReactNode}){
 const menu=useRef<HTMLDivElement>(null);
 const [position,setPosition]=useState<ReturnType<typeof homeAgentMenuPosition>|null>(null);
 useLayoutEffect(()=>{
  const place=()=>{if(anchor.current)setPosition(homeAgentMenuPosition(anchor.current.getBoundingClientRect(),{width:window.innerWidth,height:window.innerHeight}));};
  const outside=(event:Event)=>{const target=event.target as Node;if(!menu.current?.contains(target)&&!anchor.current?.contains(target))onClose();};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();onClose();anchor.current?.focus();}};
  place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);document.addEventListener('pointerdown',outside);document.addEventListener('click',outside);document.addEventListener('keydown',key);
  return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);document.removeEventListener('pointerdown',outside);document.removeEventListener('click',outside);document.removeEventListener('keydown',key);};
 },[anchor,onClose]);
 return createPortal(<div id="home-agent-menu" ref={menu} className="od-agent-pop home-agent-pop" aria-label="选择智能体" style={position||{position:'fixed',visibility:'hidden'}}>{children}</div>,document.body);
}
