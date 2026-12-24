import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
export function PrototypeSourceEditor({html,onSave,onClose}:{html:string;onSave:(value:string)=>Promise<void>;onClose:()=>void}){
 const root=useRef<HTMLElement>(null);
 const editor=useRef<HTMLTextAreaElement>(null),search=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState(''),[matchIndex,setMatchIndex]=useState(0);

 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=overflow;previous?.focus();};},[]);
 const [value,setValue]=useState(html),[saving,setSaving]=useState(false),[error,setError]=useState('');const lock=useRef(false);
 const matches=useMemo(()=>{
  if(!query)return [];
  const positions:number[]=[];
  for(let at=value.indexOf(query);at!==-1;at=value.indexOf(query,at+query.length))positions.push(at);
  return positions;
 },[value,query]);
 const activeIndex=matches.length?Math.min(matchIndex,matches.length-1):0;
 const locate=(index:number,focus=true)=>{
  if(!matches.length)return;
  const next=(index+matches.length)%matches.length;
  setMatchIndex(next);
  const field=editor.current;
  if(!field)return;
  if(focus)field.focus();
  const start=matches[next];
  field.setSelectionRange(start,start+query.length);
  // Measure the prefix in a matching textarea so long lines also scroll into view.
  const mirror=document.createElement('textarea');
  mirror.style.cssText=getComputedStyle(field).cssText;
  const style=getComputedStyle(field);
  Object.assign(mirror.style,{position:'fixed',left:'-10000px',top:'0',width:`${field.clientWidth}px`,height:`${field.clientHeight}px`,font:style.font,lineHeight:style.lineHeight,padding:style.padding,boxSizing:'border-box',whiteSpace:'pre',visibility:'hidden'});
  mirror.wrap='off';
  mirror.value=value.slice(0,start);
  document.body.appendChild(mirror);
  const lineHeight=parseFloat(style.lineHeight)||22;
  field.scrollTop=Math.max(0,(value.slice(0,start).split('\n').length-1)*lineHeight-field.clientHeight/2);
  const line=value.slice(value.lastIndexOf('\n',start-1)+1,start);
  mirror.value=line;
  mirror.style.width='1px';
  field.scrollLeft=Math.max(0,mirror.scrollWidth-field.clientWidth/2);
  mirror.remove();
 };
 useEffect(()=>{setMatchIndex(0);},[query]);
 useEffect(()=>{if(query&&matches.length&&document.activeElement!==editor.current)locate(activeIndex,false);},[query,matches,activeIndex]);
 const download=()=>{
  const url=URL.createObjectURL(new Blob([value],{type:'text/html;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='prototype.html';document.body.appendChild(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const close=()=>{if(!saving&&(value===html||window.confirm('源码修改尚未保存，确定放弃吗？')))onClose();};
 return createPortal(<div className="prototype-source-backdrop"><section role="dialog" aria-modal="true" aria-label="编辑原型源码" className="prototype-source-editor" ref={root} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();search.current?.focus();search.current?.select();}if(e.key==='Tab'){const controls=Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled)'));const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}}}>
 <header><h2>编辑原型源码</h2><button className="btn" disabled={saving} onClick={close}>关闭</button></header>
 <p className="meta">编辑完整 HTML、CSS 和交互脚本，适用于动态内容、图标及复杂布局。保存后刷新预览。</p>
 <div className="prototype-source-search">
 <input ref={search} type="search" aria-label="搜索源码" placeholder="搜索代码内容（Ctrl / ⌘ + F）" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();locate(activeIndex+(e.shiftKey?-1:1));}}}/>
 <span role="status" aria-live="polite">{query?(matches.length?`${activeIndex+1} / ${matches.length}`:'无匹配'):'输入内容定位代码'}</span>
 <button className="btn" disabled={!matches.length} onClick={()=>locate(activeIndex-1)}>上一个</button>
 <button className="btn" disabled={!matches.length} onClick={()=>locate(activeIndex+1)}>下一个</button>
 <button className="btn" onClick={download}>下载 HTML</button>
 </div>
 <textarea ref={editor} wrap="off" autoFocus aria-label="完整原型源码" spellCheck={false} value={value} onChange={e=>setValue(e.target.value)} disabled={saving}/>
 {error?<p role="alert">{error}</p>:null}<footer><button className="btn" disabled={saving} onClick={close}>取消</button><button className="btn btn-primary" disabled={saving||value===html||!value.trim()} onClick={async()=>{if(lock.current)return;lock.current=true;setSaving(true);setError('');try{await onSave(value);onClose();}catch(e){setError(e instanceof Error?e.message:'保存失败，修改已保留');}finally{lock.current=false;setSaving(false);}}}>{saving?'保存中…':'保存并刷新预览'}</button></footer>
 </section></div>,document.body);
}
