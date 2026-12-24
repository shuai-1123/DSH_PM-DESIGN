import {useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';

export function ScopeDeletionProgress({title}:{title:string}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';ref.current?.focus();
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();event.stopPropagation();ref.current?.focus();}};
    window.addEventListener('keydown',key,true);
    return ()=>{window.removeEventListener('keydown',key,true);document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};
  },[]);
  return createPortal(<div className="share-dialog-backdrop scope-deletion-backdrop" onMouseDown={event=>{event.preventDefault();ref.current?.focus();}}>
    <div ref={ref} className="scope-deletion-card" role="dialog" aria-modal="true" aria-labelledby="scope-deletion-title" tabIndex={-1}>
      <svg className="scope-deletion-art" viewBox="0 0 180 110" fill="none" aria-hidden="true">
        <rect x="8" y="8" width="164" height="94" rx="20" fill="currentColor" opacity=".06"/>
        <g className="scope-deletion-paper"><rect x="34" y="24" width="48" height="62" rx="8" fill="var(--panel,#fff)" stroke="currentColor" strokeWidth="1.6"/><path d="M46 40H69M46 51H64M46 62H68" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".65"/></g>
        <path className="scope-deletion-trail" d="M91 53H111M105 47L111 53L105 59" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M124 42L127 80H149L152 42M121 36H155M132 35V29H144V35M134 48V70M142 48V70" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <div role="status" aria-live="polite" aria-busy="true"><strong id="scope-deletion-title">删除中，请稍等</strong><p>正在处理「{title}」</p></div>
      <div className="scope-deletion-dots" aria-hidden="true"><i/><i/><i/></div>
    </div>
  </div>,document.body);
}
