import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './SkillSearchSelect.css';
export type SkillSearchOption={id:string;name:string;group:string;description?:string};
type Props={value:string;onChange:(id:string)=>void;options:SkillSearchOption[];disabled?:boolean;label:string;id?:string};
export function SkillSearchSelect({value,onChange,options,disabled,label,id}:Props){
 const uid=useId();const listId=`skill-results-${uid}`;
 const button=useRef<HTMLButtonElement>(null);const panel=useRef<HTMLDivElement>(null);const input=useRef<HTMLInputElement>(null);
 const [open,setOpen]=useState(false);const [query,setQuery]=useState('');const [active,setActive]=useState(0);
 const [position,setPosition]=useState({top:0,left:0,width:0,maxHeight:300});
 const results=useMemo(()=>{const words=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);return options.filter(o=>words.every(w=>`${o.name} ${o.description||''} ${o.group}`.toLocaleLowerCase().includes(w)));},[options,query]);
 const selected=options.find(o=>o.id===value);
 useEffect(()=>{setActive(0);},[query,options]);
 useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
 useEffect(()=>{
  if(!open)return;
  setQuery('');
  const place=()=>{const rect=button.current?.getBoundingClientRect();if(!rect)return;
   const below=window.innerHeight-rect.bottom-12;const above=rect.top-12;const upward=below<240&&above>below;
   const height=Math.min(360,Math.max(100,(upward?above:below)-12));
   const width=Math.min(Math.max(rect.width,280),window.innerWidth-24);
   setPosition({top:upward?Math.max(12,rect.top-height-8):rect.bottom+6,left:Math.max(12,Math.min(rect.left,window.innerWidth-width-12)),width,maxHeight:height});
  };place();input.current?.focus();
  const outside=(e:PointerEvent)=>{if(!button.current?.contains(e.target as Node)&&!panel.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
 },[open]);
 useEffect(()=>{if(open)panel.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({block:'nearest'});},[active,open]);
 const choose=(id:string)=>{onChange(id);setOpen(false);button.current?.focus();};
 return <div className="skill-search-select">
  <button ref={button} id={id} type="button" className="skill-search-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?listId:undefined} disabled={disabled} onClick={()=>setOpen(v=>!v)} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);}}}>
   <span>{selected?.name||'请选择 Skill'}</span><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
  </button>
  {open&&createPortal(<div ref={panel} className="skill-search-popup" style={position} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();setOpen(false);button.current?.focus();}if(e.key==='Tab')setOpen(false);}}>
   <input ref={input} role="combobox" aria-label={`搜索${label}`} aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-activedescendant={results[active]?`${listId}-${active}`:undefined} placeholder="搜索名称、描述或来源…" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(i=>results.length?(i+(e.key==='ArrowDown'?1:-1)+results.length)%results.length:0);}if(e.key==='Enter'){e.preventDefault();if(results[active])choose(results[active].id);}}}/>
   <div id={listId} role="listbox" aria-label={label} className="skill-search-results">
    {results.map((option,index)=><div key={option.id}>{(index===0||results[index-1].group!==option.group)&&<div className="skill-search-group">{option.group}</div>}<div id={`${listId}-${index}`} data-index={index} role="option" aria-selected={value===option.id} className={`skill-search-option${active===index?' is-active':''}${value===option.id?' is-selected':''}`} onMouseEnter={()=>setActive(index)} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(option.id)} title={option.description}><span>{option.name}</span>{value===option.id&&<span aria-hidden="true">✓</span>}</div></div>)}
    {!results.length&&<div className="skill-search-empty" role="status">没有匹配的 Skill</div>}
   </div>
  </div>,document.body)}
 </div>;
}
