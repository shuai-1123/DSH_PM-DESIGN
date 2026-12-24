import type {ChatPrototypeDirectory} from '../chatPrototypeDirectory';
import {ChatPrototypePreview} from './ChatPrototypePreview';
import {xiaopPrototypeDirectory} from '../xiaopPrototypeDirectory';
import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {isXiaopMobileDraft,type XiaopPrototypeLayout} from '../xiaopPrototypeLayout';
import {ScaledPrototypeFrame} from './ScaledPrototypeFrame';
import {installXiaopStorage} from '../xiaopPreviewRuntime';

/** Drafts use the same authored-HTML renderer as the studio and share viewer.
 * A bounded viewport preserves vh units and drawer positioning; content scrolls
 * inside the prototype instead of rewriting authored dimensions and handlers. */
export function XiaopPrototypeDraft({content,layout,name,directory:providedDirectory}:{content:string;layout?:XiaopPrototypeLayout;name?:string;directory?:ChatPrototypeDirectory}){
 const mobile=isXiaopMobileDraft(content,layout,name);
 const host=useRef<HTMLDivElement>(null);
 const [height,setHeight]=useState(640);
 useLayoutEffect(()=>{
  const element=host.current;if(!element)return;
  const container=element.closest('.xiaop-results-body') as HTMLElement|null;
  const update=()=>{
   const top=element.getBoundingClientRect().top;
   const bottom=Math.min(window.innerHeight,container?.getBoundingClientRect().bottom??window.innerHeight);
   setHeight(Math.max(280,Math.floor(bottom-top-16)));
  };
  update();
  const observer=new ResizeObserver(update);
  observer.observe(element);
  if(container)observer.observe(container);
  window.addEventListener('resize',update);
  return ()=>{observer.disconnect();window.removeEventListener('resize',update);};
 },[]);
 const source=useMemo(()=>{
  const doc=new DOMParser().parseFromString(content,'text/html');
  doc.querySelectorAll('base,meta[http-equiv="refresh" i]').forEach(n=>n.remove());
  const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'; base-uri 'none'";doc.head.prepend(csp);
  const storage=doc.createElement('script');storage.textContent='('+installXiaopStorage.toString()+')();';csp.after(storage);
  return '<!doctype html>'+doc.documentElement.outerHTML;
 },[content]);
 const directory=useMemo(()=>providedDirectory||xiaopPrototypeDirectory(source,mobile?'mobile':'web'),[source,mobile,providedDirectory]);
 return <div ref={host} className="xiaop-prototype" style={{height,display:'flex',overflow:'hidden'}}>{directory?<ChatPrototypePreview html={source} directory={directory}/>:<ScaledPrototypeFrame html={source} respectAuthorStyles designWidth={mobile?390:1280} designHeight={mobile?844:800} align="top"/>}</div>;
}
