import { TeamApplicationForm } from './TeamApplicationForm';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppMenuIcon } from './AppMenuIcon';
import './HomeQuickLinks.css';
import {useAuth} from '../auth';

type Entry = 'team' | 'integration' | 'help';
const entries = [
  { id: 'team', label: '团队版申请', icon: 'teams' },
  { id: 'integration', label: 'PM Design 集成', icon: 'agents' },
  { id: 'help', label: '帮助中心', icon: 'documents' },
] as const;

export function HomeQuickLinks() {
  const {user} = useAuth();
  const hasTeamAccess = (user?.accountEdition || user?.edition) === 'team';
  const navigate = useNavigate();
  const titleId = useId();
  const [active, setActive] = useState<Entry | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal();
    if (!active && dialog.current?.open) dialog.current.close();
  }, [active]);
  function close() { setActive(null); opener.current?.focus(); }
  return <>
    <nav className="home-quick-links home-header-actions" aria-label="首页操作">
      {entries.filter(entry => entry.id === 'team' && !!user && !hasTeamAccess).map(entry => <button key={entry.id} type="button"
        className={entry.id === 'team' ? 'is-team' : ''}
        title={entry.label} aria-label={entry.label} aria-haspopup={entry.id === 'integration' ? undefined : 'dialog'}
        onClick={event => { if (entry.id === 'integration') { navigate('/integrations'); return; } opener.current = event.currentTarget; setActive(entry.id); }}>
        <AppMenuIcon name={entry.icon}/><span>{entry.label}</span>
      </button>)}
    </nav>
    <dialog ref={dialog} className="home-resource-dialog" aria-labelledby={titleId}
      onCancel={close} onClose={close}
      onClick={event => { if (event.target === dialog.current) { const r=dialog.current.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) close(); } }}>
      <header><div><small>PM DESIGN</small><h2 id={titleId}>{entries.find(entry=>entry.id===active)?.label}</h2></div><button type="button" aria-label="关闭" onClick={close}>×</button></header>
      {active === 'team' && <TeamApplicationForm/>}

      {active === 'help' && <section><p className="home-resource-lead">从需求到原型，快速开始。</p><div className="home-help-list"><Link to="/requirements" onClick={close}><strong>创建与管理需求 →</strong><span>输入需求，逐步生成需求分析、PRD 和原型。</span></Link><Link to="/agents" onClick={close}><strong>连接 AI 智能体 →</strong><span>查看可用智能体及连接配置。</span></Link><Link to="/feedback" onClick={close}><strong>遇到问题 →</strong><span>提交操作场景、问题说明和截图。</span></Link></div><p className="home-resource-note">原型预览中的蓝色虚线表示交互入口；可使用“交互标记”开关显示或隐藏。</p></section>}
    </dialog>
  </>;
}
