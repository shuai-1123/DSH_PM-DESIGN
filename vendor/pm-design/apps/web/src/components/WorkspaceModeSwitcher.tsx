import {useEffect,useId,useRef,useState} from 'react';
import {teamCloudApi} from '../api';
import {useAuth} from '../auth';
import type {TeamInfo} from '../teamEvents';
import {AppMenuIcon} from './AppMenuIcon';

export function WorkspaceModeSwitcher({onBlocked,onSwitched,menuItem=false}:{onBlocked:(kind:'apply'|'configure',teamId?:string)=>void;onSwitched?:()=>void;menuItem?:boolean}){
 const {user,switchWorkspace,workspaceError}=useAuth();
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false);
 const [teams,setTeams]=useState<TeamInfo[]>([]),[activeId,setActiveId]=useState(''),[error,setError]=useState('');
 const busyRef=useRef(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),menuId=useId();
 const teamMode=user?.edition==='team';
 useEffect(()=>{
  if(!open)return;
  let live=true;setLoading(true);setError('');
  teamCloudApi<{teams:TeamInfo[];activeTeamId:string}>('/api/teams').then(result=>{if(live){setTeams(result.teams.filter(t=>t.kind==='org'));setActiveId(result.activeTeamId);}}).catch(e=>{if(live){setTeams([]);setError(e instanceof Error?e.message:'加载团队失败');}}).finally(()=>{if(live)setLoading(false);});
  root.current?.querySelector<HTMLElement>('[role="menuitemradio"]')?.focus();
  const outside=(event:PointerEvent)=>{if(!busyRef.current&&!root.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  return()=>{live=false;document.removeEventListener('pointerdown',outside);};
 },[open]);
 async function choose(teamId?:string){
  if(busyRef.current||(!teamId&&!teamMode))return;
  busyRef.current=true;setBusy(true);setError('');
  try{await switchWorkspace(teamId);setOpen(false);onSwitched?.();}catch(e){const message=e instanceof Error?e.message:'切换失败，请稍后重试';if(teamId&&/不是团队账号|团队资格/.test(message)){setOpen(false);onBlocked('apply',teamId);}else if(teamId&&/尚未绑定|未配置|未联通|未连接|读写|连接失败|公网|HTTPS|DNS|虚拟 IP|fetch failed|Failed to fetch|超时/.test(message)){setOpen(false);onBlocked('configure',teamId);}else window.alert(message);}finally{busyRef.current=false;setBusy(false);}
 }
 return <div className="workspace-mode-switcher" ref={root} onBlur={event=>{if(!busyRef.current&&!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{
  if(event.key==='Escape'&&open&&!busy){event.preventDefault();event.stopPropagation();setOpen(false);trigger.current?.focus();}
 }}>
  <button ref={trigger} className="workspace-mode-trigger" role={menuItem?"menuitem":undefined} type="button" disabled={busy} title={busy?'正在校验云端连接':teamMode?'团队版 · 切换工作空间':'个人版 · 数据存储在本机'} aria-label={busy?'正在校验云端连接':teamMode?'团队版，切换工作空间':'个人版，切换工作空间'} aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined} onClick={()=>setOpen(v=>!v)}>
   <AppMenuIcon name={teamMode?'teams':'home'}/><span className="workspace-mode-label">{busy?'正在连接':teamMode?'团队版':'个人版'}</span><span className="workspace-mode-short-label" aria-hidden="true">{busy?'连接中':teamMode?'团队':'个人'}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 6 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
  </button>
  {!open&&workspaceError?<p className="workspace-mode-error" role="status">团队版不可用，已返回个人版。{workspaceError}</p>:null}
  {open?<div id={menuId} className="workspace-mode-menu" role="menu" aria-label="切换工作空间" onKeyDown={event=>{
   if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
   event.preventDefault();event.stopPropagation();const items=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)'));
   const current=items.indexOf(document.activeElement as HTMLElement),index=event.key==='Home'?0:event.key==='End'?items.length-1:(current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;items[index]?.focus();
  }}>
   <button role="menuitemradio" aria-checked={!teamMode} disabled={busy} onClick={()=>{if(!teamMode)setOpen(false);else void choose();}}><AppMenuIcon name="home"/><span>个人版<small>数据存储在本机</small></span>{!teamMode?<span aria-hidden="true">✓</span>:null}</button>
   <p className="workspace-mode-heading">团队版</p>
   {loading?<p className="meta" role="status">正在加载团队…</p>:teams.length?teams.map(team=><button key={team.id} role="menuitemradio" aria-checked={teamMode&&activeId===team.id} disabled={busy} onClick={()=>void choose(team.id)}><AppMenuIcon name="teams"/><span>{team.name}<small>{team.role==='owner'?'我的团队':'我加入的团队'}</small></span>{teamMode&&activeId===team.id?<span aria-hidden="true">✓</span>:null}</button>):<button type="button" role="menuitem" disabled={busy||!!error} onClick={()=>{setOpen(false);onBlocked((user?.accountEdition||user?.edition)==='team'?'configure':'apply');}}><AppMenuIcon name="teams"/><span>团队版</span></button>}
   {busy?<p role="status" className="meta">正在校验账号与云端连接…</p>:null}
   {error?<p className="workspace-mode-error" role="alert">{error}</p>:null}
  </div>:null}
 </div>;
}
