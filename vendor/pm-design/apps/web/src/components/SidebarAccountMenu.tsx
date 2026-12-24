import {helpDocumentUrl} from '../helpCenter';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {TeamApplicationForm} from './TeamApplicationForm';
import './HomeQuickLinks.css';
import {Link,useLocation} from 'react-router-dom';
import {useAuth} from '../auth';
import {AppMenuIcon} from './AppMenuIcon';
import {WorkspaceModeSwitcher} from './WorkspaceModeSwitcher';

export function SidebarAccountMenu({onSettings,onFeedback,onTeams,showWorkspaceSwitcher=true}:{onSettings?:()=>void;onFeedback?:()=>void;onTeams?:(teamId?:string)=>void;showWorkspaceSwitcher?:boolean}){
 const {user,logout}=useAuth();
 const [open,setOpen]=useState(false);
 const [prompt,setPrompt]=useState<{kind:'apply'|'configure';teamId?:string}|null>(null),[applying,setApplying]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(prompt||applying){if(!dialog.current?.open)dialog.current?.showModal();}else dialog.current?.close();},[prompt,applying]);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const menuId=useId(),location=useLocation();
 const name=user?.displayName?.trim()||user?.username||'用户';
 useEffect(()=>setOpen(false),[location.pathname]);
 useEffect(()=>{
  if(!open)return;
  root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 return <><div ref={root} className="sidebar-account" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{
  if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();setOpen(false);trigger.current?.focus();}
 }}>
  {open?<div id={menuId} className="sidebar-account-menu" role="menu" aria-label="用户菜单" onKeyDown={event=>{
   if((event.target as HTMLElement).closest('[role="menu"]')!==event.currentTarget||!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
   event.preventDefault();
   const items=Array.from(event.currentTarget.querySelectorAll<HTMLElement>(':scope > [role="menuitem"], :scope > .workspace-mode-switcher > [role="menuitem"]'));
   const current=items.indexOf(document.activeElement as HTMLElement);
   const index=event.key==='Home'?0:event.key==='End'?items.length-1:(current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
   items[index]?.focus();
  }}>
   <Link to="/settings" role="menuitem" onClick={event=>{setOpen(false);if(onSettings){event.preventDefault();onSettings();}}}><AppMenuIcon name="settings"/><span>设置</span></Link>
   <a href={helpDocumentUrl()} role="menuitem" target="_blank" rel="noopener noreferrer" onClick={()=>setOpen(false)}><AppMenuIcon name="knowledge"/><span>帮助中心</span></a>
   <Link to="/feedback" role="menuitem" onClick={event=>{setOpen(false);if(onFeedback){event.preventDefault();onFeedback();}}}><AppMenuIcon name="feedback"/><span>反馈</span></Link>
   <div className="sidebar-account-divider" role="separator"/>
   <button type="button" role="menuitem" onClick={()=>{setOpen(false);logout();}}><AppMenuIcon name="logout"/><span>退出登录</span></button>
  </div>:null}
  {showWorkspaceSwitcher?<div className="sidebar-workspace-entry"><WorkspaceModeSwitcher onSwitched={()=>setOpen(false)} onBlocked={(kind,teamId)=>{setOpen(false);setPrompt({kind,teamId});}}/></div>:null}
  <button ref={trigger} className="sidebar-account-trigger" type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined} onClick={()=>setOpen(value=>!value)} onKeyDown={event=>{if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();setOpen(true);}}}>
   <span className="sidebar-account-avatar" aria-hidden="true">{Array.from(name)[0]}</span>
   <span className="sidebar-account-name" title={name}>{name}</span>
   <svg className="sidebar-account-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d={open?'m4 6 4 4 4-4':'m4 10 4-4 4 4'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>
 </div>{createPortal(<dialog ref={dialog} className="home-resource-dialog" aria-labelledby={`${menuId}-prompt-title`} onCancel={()=>{setPrompt(null);setApplying(false);}} onClose={()=>{setPrompt(null);setApplying(false);}}><header><h2 id={`${menuId}-prompt-title`}>{applying?'团队版申请':prompt?.kind==='apply'?'团队账号未授权':'云端尚未配置或连接不可用'}</h2><button type="button" aria-label="关闭" onClick={()=>{setPrompt(null);setApplying(false);}}>×</button></header>{applying?<TeamApplicationForm/>:<section><p>{prompt?.kind==='apply'?'您的账号不是团队账号，请前往申请。':'请前往团队存储配置，配置并检测云端连接。'}</p><button type="button" className="btn btn-primary" onClick={()=>{if(prompt?.kind==='apply'){setApplying(true);setPrompt(null);}else{const teamId=prompt?.teamId;setPrompt(null);onTeams?.(teamId);}}}>{prompt?.kind==='apply'?'前往申请':'前往配置'}</button></section>}</dialog>,document.body)}</>;
}
