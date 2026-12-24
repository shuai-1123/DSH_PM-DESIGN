import './SettingsCompact.css';
import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../auth';
import { AppMenuIcon, type AppMenuIconName } from './AppMenuIcon';
const Skills = lazy(() => import('./SkillTemplatesPanel').then(m => ({default:m.SkillTemplatesPanel})));
const Knowledge = lazy(() => import('./KnowledgePanel').then(m => ({default:m.KnowledgePanel})));
const Agents = lazy(() => import('./AgentSettingsPanel').then(m => ({default:m.AgentSettingsPanel})));
const Settings = lazy(() => import('./SettingsPanel').then(m => ({default:m.SettingsPanel})));
const Integrations = lazy(() => import('../pages/IntegrationsPage').then(m => ({default:m.IntegrationsPanel})));
const MessageChannels = lazy(() => import("./MessageChannelsPanel").then(m => ({default:memo(m.MessageChannelsPanel)})));
const Usage = lazy(() => import("./UsagePanel").then(m => ({default:memo(m.UsagePanel)})));
const Teams = lazy(() => import('./TeamsDialog').then(m => ({default:m.TeamsDialog})));
const noop = () => undefined;
export type SettingsTab = 'skills'|'styles'|'knowledge'|'agents'|'storage'|'plugins'|'channels'|'teams'|'usage';
export const settingsTabs: {id:SettingsTab;label:string;icon:AppMenuIconName;description:string}[] = [
  {id:'skills',label:'Skill',icon:'skills',description:'统一管理需求分析、PRD、原型与外部智能体 Skill'},
  {id:'knowledge',label:'知识库',icon:'knowledge',description:'管理生成时参考的知识内容'},
  {id:'teams',label:'团队',icon:'teams',description:'配置团队存储服务器，管理我的团队与受邀团队'},
  {id:'storage',label:'文件存储',icon:'documents',description:'配置个人版本地数据存储文件夹'},
];
// Visited panels remain mounted to preserve edits; unrelated tab changes do not render them again.
const SettingsPane=memo(function SettingsPane({id,canEditSkills,initialTeamId,onAgentAvailabilityChange}:{id:SettingsTab;canEditSkills:boolean;initialTeamId?:string;onAgentAvailabilityChange?:(count:number|null)=>void}){
 return id==='teams'?<Teams initialTeamId={initialTeamId} embedded/>:id==='skills'?<Skills canEdit={canEditSkills} onView={noop}/>:id==='styles'?<Skills canEdit={canEditSkills} onView={noop}/>:id==='knowledge'?<Knowledge canEdit onView={noop}/>:id==='agents'?<Agents onView={noop} onAvailabilityChange={onAgentAvailabilityChange}/>:id==='storage'?<Settings section="storage" onView={noop}/>:<><Settings section="plugins" onView={noop}/><section className="settings-mcp-guide"><Integrations/></section></>;
});
type SettingsDialogProps={initialTab?:SettingsTab;initialTeamId?:string;onClose:()=>void};
export function SettingsDialog(props:SettingsDialogProps){
 const {user}=useAuth();return <SettingsDialogView {...props} canEditSkills={Boolean(user)}/>;
}
export function SettingsDialogView({initialTab='skills',initialTeamId,onClose,canEditSkills}:{initialTab?:SettingsTab;initialTeamId?:string;onClose:()=>void;canEditSkills:boolean}) {
  const canonicalTab:SettingsTab=['styles','agents','usage','channels','plugins'].includes(initialTab)?'skills':initialTab;
  const [tab,setTab]=useState<SettingsTab>(canonicalTab);
  const [agentAvailable,setAgentAvailable]=useState<number|null>(null);
  const [visited,setVisited]=useState<SettingsTab[]>([canonicalTab]);
  const root=useRef<HTMLDivElement>(null);
  const close=useRef<HTMLButtonElement>(null);
  useEffect(()=>{setTab(canonicalTab);setVisited(v=>v.includes(canonicalTab)?v:[...v,canonicalTab]);},[canonicalTab]);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';close.current?.focus();
    return()=>{document.body.style.overflow=overflow;previous?.focus();};
  },[]);
  const selected=settingsTabs.find(item=>item.id===tab)!;
  return createPortal(<div className="settings-modal-backdrop" onPointerDown={e=>{if(e.target===e.currentTarget)e.preventDefault();}}>
    <div className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title" ref={root} onKeyDown={e=>{
      if((e.target as HTMLElement).closest('[role="dialog"],dialog')!==root.current)return;
      if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();onClose();}
      if(e.key==='Tab'){
        const controls=Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')).filter(el=>el.getClientRects().length);
        const first=controls[0],last=controls.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    }}>
      <header className="settings-modal-head"><h2 id="settings-modal-title">设置</h2><button ref={close} className="btn btn-ghost" onClick={onClose} aria-label="关闭设置">关闭</button></header>
      <div className="settings-modal-layout">
        <nav className="settings-modal-nav" aria-label="设置分类">{settingsTabs.map(item=><button key={item.id} aria-pressed={tab===item.id} onClick={()=>{setTab(item.id);setVisited(v=>v.includes(item.id)?v:[...v,item.id]);}}><AppMenuIcon name={item.icon}/><span>{item.label}</span></button>)}</nav>
        <div className="settings-modal-content"><header className="settings-modal-section-head"><div><h3>{selected.label}</h3><p>{selected.description}</p></div>{tab==='agents'?<span className="settings-agent-availability" role="status"><strong>{agentAvailable??"—"}</strong> 个 Agent 可用</span>:null}</header>
          {visited.map(id=><section key={id} hidden={tab!==id} aria-label={settingsTabs.find(item=>item.id===id)!.label}>
            <Suspense fallback={<div className="feature-panel-loading">正在加载…</div>}>
              {id==='usage'?<Usage active={tab===id} onView={noop}/>:id==='channels'?<MessageChannels active={tab===id}/>:<SettingsPane id={id} canEditSkills={canEditSkills} initialTeamId={initialTeamId} onAgentAvailabilityChange={setAgentAvailable}/>}
            </Suspense>
          </section>)}
        </div>
      </div>
    </div>
  </div>,document.body);
}
