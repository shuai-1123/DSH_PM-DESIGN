import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppMenuIcon } from './AppMenuIcon';
import { filterMenuCommands, type MenuCommand } from '../menuSearch';
export function MenuSearchDialog({commands,onSelect,onClose}:{commands:MenuCommand[];onSelect:(command:MenuCommand)=>Promise<void>;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const results=filterMenuCommands(commands,query);
  useEffect(()=>{const previous=document.activeElement as HTMLElement|null;dialog.current?.showModal();input.current?.focus();return()=>{previous?.focus();};},[]);
  useEffect(()=>{document.getElementById(`menu-result-${active}`)?.scrollIntoView({block:'nearest'});},[active]);
  async function choose(command:MenuCommand){if(busy)return;setBusy(true);setError('');try{await onSelect(command);}catch{setError('暂时无法打开，请重试');}finally{setBusy(false);}}
  return createPortal(<dialog ref={dialog} className="menu-search-dialog" aria-label="搜索功能" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="menu-search-surface">
      <div className="menu-search-input"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input ref={input} role="combobox" aria-label="搜索设置或知识广场" aria-expanded="true" aria-controls="menu-search-results" aria-activedescendant={results[active]?`menu-result-${active}`:undefined} placeholder="搜索设置或知识广场…" value={query} onChange={e=>{setQuery(e.target.value);setActive(0);}} onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(index=>results.length?(index+(e.key==='ArrowDown'?1:-1)+results.length)%results.length:0);}if(e.key==='Enter'&&results[active]){e.preventDefault();void choose(results[active]);}}}/><button type="button" onClick={onClose} aria-label="关闭搜索">Esc</button></div>
      <div className="menu-search-results" id="menu-search-results" role="listbox" aria-label="功能搜索结果" aria-busy={busy}>
        {results.map((item,index)=><div key={item.id} role="option" id={`menu-result-${index}`} aria-selected={index===active} className="menu-search-result" onPointerMove={()=>setActive(index)} onClick={()=>void choose(item)}><span className="menu-search-icon"><AppMenuIcon name={item.icon}/></span><span><strong>{item.label}</strong><small>{item.category}</small></span>{active===index?<span className="menu-search-enter" aria-hidden="true">↵</span>:null}</div>)}
        {!results.length?<p className="menu-search-empty">没有找到相关功能，试试其他关键词</p>:null}
      </div>
      <footer className="menu-search-footer"><span>{error||'↑ ↓ 选择 · Enter 打开'}</span><span>{busy?'正在打开…':`${results.length} 项功能`}</span></footer>
    </div>
  </dialog>,document.body);
}
