import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FeedbackPanel } from '../pages/FeedbackPage';

export function FeedbackDialog({onClose}:{onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    dialog.current?.showModal();
    return()=>{document.body.style.overflow=overflow;previous?.focus();};
  },[]);
  return createPortal(<dialog ref={dialog} className="feedback-dialog" aria-labelledby="feedback-dialog-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <header className="feedback-dialog-head"><h2 id="feedback-dialog-title">反馈</h2><button type="button" className="btn btn-ghost" onClick={onClose} aria-label="关闭反馈" autoFocus>关闭</button></header>
    <div className="feedback-dialog-body"><FeedbackPanel/></div>
  </dialog>,document.body);
}
