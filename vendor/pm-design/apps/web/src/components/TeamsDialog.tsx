import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {getAuthCloudBase,teamCloudApi} from '../api';
import {TeamDataServerPanel} from './TeamDataServerPanel';
import type {TeamInfo} from '../teamEvents';
import {TeamManagePanel} from './TeamManagePanel';
const tabs=[{id:'storage',label:'团队存储配置'},{id:'owned',label:'我的团队'},{id:'joined',label:'我加入的团队'}] as const;
type Tab=typeof tabs[number]['id'];
export function TeamsDialog({onClose,embedded=false,initialTeamId}:{onClose?:()=>void;embedded?:boolean;initialTeamId?:string}){
 const [tab,setTab]=useState<Tab>('storage');
 const [teams,setTeams]=useState<TeamInfo[]>([]),[canCreate,setCanCreate]=useState(false);
 const [selected,setSelected]=useState(initialTeamId||''),[name,setName]=useState('');
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{if(initialTeamId){setTab('storage');setSelected(initialTeamId);}},[initialTeamId]);
 const root=useRef<HTMLDivElement>(null),prefix=useId();
 async function load(){const r=await teamCloudApi<{teams:TeamInfo[];canCreateTeam?:boolean}>('/api/teams');setTeams(r.teams.filter(t=>t.kind==='org'));setCanCreate(r.canCreateTeam!==false&&!r.teams.some(t=>t.kind==='org'&&t.role==='owner'));}
 useEffect(()=>{let live=true;load().catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[]);
 useEffect(()=>{if(embedded)return;const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;document.body.style.overflow='hidden';root.current?.focus();return()=>{document.body.style.overflow=overflow;previous?.focus();};},[embedded]);
 async function run(action:()=>Promise<void>){setBusy(true);setError('');try{await action();}catch(e){setError(e instanceof Error?e.message:'操作失败');}finally{setBusy(false);}}
 const visible=teams.filter(t=>tab==='joined'?t.role!=='owner':t.role==='owner');
 const active=visible.find(t=>t.id===selected)||(tab==='storage'?visible.find(t=>t.role==='owner')||visible[0]:visible[0]);
 function selectTab(next:Tab){setTab(next);setSelected('');}
 const content=<>
  <div className="teams-dialog-tabs" role="tablist" aria-label="团队分类">{tabs.map((item,index)=><button key={item.id} id={`${prefix}-${item.id}`} role="tab" aria-selected={tab===item.id} aria-controls={`${prefix}-panel`} tabIndex={tab===item.id?0:-1} onClick={()=>selectTab(item.id)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=tabs[e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length];selectTab(next.id);document.getElementById(`${prefix}-${next.id}`)?.focus();}}>{item.label}</button>)}</div>
  <div className="teams-dialog-body">
   {error?<p className="form-error" role="alert">{error}</p>:null}
   <section id={`${prefix}-panel`} role="tabpanel" aria-labelledby={`${prefix}-${tab}`}>
    {loading?<p className="meta">正在加载团队…</p>:<>
     {visible.length?(tab==='owned'?null:tab==='storage'?null:<div className="teams-joined-header">{visible.length>1?<label className="field"><span>切换团队</span><select aria-label="切换加入的团队" value={active?.id||''} onChange={e=>setSelected(e.target.value)}>{visible.map(t=><option key={t.id} value={t.id}>{/团队$/.test(t.name)?t.name:`${t.name}的团队`}</option>)}</select></label>:null}{active?<h3>{/团队$/.test(active.name)?active.name:`${active.name}的团队`}</h3>:null}</div>):tab!=='joined'?<p className="meta">{tab==='storage'?'仅团长可配置团队服务器；加入的团队由其团长统一配置。':'你还没有创建团队。'}</p>:null}
     {tab==='joined'&&!visible.length&&!error?<div className="teams-joined-empty" role="status" aria-label="暂无加入的团队"><svg viewBox="0 0 240 160" width="240" height="160" fill="none" aria-hidden="true"><ellipse cx="120" cy="140" rx="86" ry="10" fill="#EDF2FA"/><circle cx="120" cy="77" r="65" fill="#F3F6FD"/><rect x="55" y="39" width="130" height="92" rx="14" fill="white" stroke="#DCE5F5" strokeWidth="2"/><path d="M55 62h130" stroke="#E8EEF8" strokeWidth="2"/><circle cx="68" cy="51" r="3" fill="#B9CDF6"/><circle cx="79" cy="51" r="3" fill="#DCE5F5"/><circle cx="90" cy="51" r="3" fill="#DCE5F5"/><circle cx="120" cy="84" r="12" fill="#87ABF2"/><path d="M99 119v-5a21 21 0 0 1 42 0v5" fill="#C6D7FA"/><circle cx="85" cy="92" r="9" fill="#C5D5F0"/><path d="M69 119v-3a16 16 0 0 1 26-12" fill="#E0E8F7"/><circle cx="155" cy="92" r="9" fill="#C5D5F0"/><path d="M145 104a16 16 0 0 1 26 12v3" fill="#E0E8F7"/><rect x="168" y="101" width="34" height="34" rx="11" fill="#EAF0FE" stroke="white" strokeWidth="3"/><path d="M185 111v14m-7-7h14" stroke="#5C88E5" strokeWidth="2.5" strokeLinecap="round"/><path d="m42 77 3-5 3 5-3 5-3-5ZM192 35l3-5 3 5-3 5-3-5Z" fill="#D5E1F8"/></svg><p>暂未加入其他团队</p></div>:null}
     {tab==='storage'&&!visible.length?<button className="btn" onClick={()=>selectTab('owned')}>前往我的团队</button>:null}
     {tab==='owned'&&canCreate?<form className="inline-form" onSubmit={e=>{e.preventDefault();void run(async()=>{const r=await teamCloudApi<{team:TeamInfo}>('/api/teams',{method:'POST',body:JSON.stringify({name:name.trim()})});setName('');await load();setSelected(r.team.id);});}}><input aria-label="新团队名称" placeholder="输入团队名称" value={name} disabled={busy} onChange={e=>setName(e.target.value)}/><button className="btn" disabled={busy||!name.trim()}>创建团队</button></form>:null}
     {active?(tab==='storage'?<TeamDataServerPanel key={active.id} teamId={active.id} isOwner={active.role==='owner'}/>:<TeamManagePanel key={active.id} teamId={active.id} request={teamCloudApi} inviteBase={getAuthCloudBase()}/>):null}
    </>}
   </section>
  </div>
 </>;
 if(embedded)return <div className="teams-dialog teams-settings-panel">{content}</div>;
 return createPortal(<div className="team-manage-overlay teams-dialog-overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)onClose?.();}}><div ref={root} tabIndex={-1} className="team-manage-sheet teams-dialog" role="dialog" aria-modal="true" aria-labelledby={`${prefix}-title`} onKeyDown={e=>{if(e.key==='Escape'&&!busy){e.stopPropagation();onClose?.();}if(e.key==='Tab'){const controls=Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')).filter(el=>el.getClientRects().length);const first=controls[0],last=controls.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===root.current)){e.preventDefault();last?.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===root.current)){e.preventDefault();first?.focus();}}}}><header className="team-manage-head"><div><h2 id={`${prefix}-title`}>团队</h2><p className="meta">管理团队、成员与专属数据空间</p></div><button className="btn btn-ghost" disabled={busy} onClick={onClose}>关闭</button></header>{content}</div></div>,document.body);
}
