import {useEffect,useRef} from 'react';
export type WorkspacePreviewTab={id:string;label:string;kind:'questions'|'document'|'prototype'|'link';url?:string};
export function WorkspacePreviewTabs({tabs,activeId,onSelect,onClose}:{tabs:WorkspacePreviewTab[];activeId:string;onSelect:(id:string)=>void;onClose:(id:string)=>void}){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});},[activeId]);
 return <div className="workspace-preview-tabs" ref={root} role="tablist" aria-label="右侧预览标签" onKeyDown={event=>{const tab=(event.target as HTMLElement).closest<HTMLElement>('[role="tab"]');if(!tab)return;const index=tabs.findIndex(item=>item.id===tab.dataset.tabId);let next=-1;if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;if(next>=0){event.preventDefault();onSelect(tabs[next].id);root.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();}if(event.key==='Delete'){event.preventDefault();onClose(tab.dataset.tabId!);}}}>
 {tabs.map(tab=><div className={'workspace-preview-tab'+(activeId===tab.id?' is-active':'')} key={tab.id}>
  <button type="button" role="tab" data-tab-id={tab.id} aria-selected={activeId===tab.id} tabIndex={activeId===tab.id?0:-1} title={tab.url||tab.label} onClick={()=>onSelect(tab.id)}>
   <svg className="workspace-preview-tab-icon" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
   {tab.kind==='link'?<><circle cx="10" cy="10" r="7"/><path d="M3 10h14M10 3c4 4 4 10 0 14-4-4-4-10 0-14Z"/></>:tab.kind==='prototype'?<><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M3 7h14M7 7v10"/></>:tab.kind==='questions'?<><rect x="4" y="3" width="12" height="14" rx="2"/><path d="M7 7h6M7 10h6M7 13h3"/></>:<><path d="M12 3H5v14h10V6l-3-3ZM12 3v4h3M7 10h6M7 13h4"/></>}
   </svg><span className="workspace-preview-tab-label">{tab.label}</span>
  </button>
  <button type="button" className="workspace-preview-tab-close" aria-label={'关闭 '+tab.label} title={'关闭 '+tab.label} onClick={()=>onClose(tab.id)}><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8"/></svg></button>
 </div>)}
 </div>;
}
