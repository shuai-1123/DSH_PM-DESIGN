import {useEffect, type ReactNode} from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import './AdminShell.css';
export function AdminShell({children}:{children:ReactNode}) {
  useEffect(()=>{const previous=document.title;document.title='PM DESIGN 管理后台';return()=>{document.title=previous;};},[]);
  const {user,logout}=useAuth();const navigate=useNavigate();
  return <div className="pm-admin-shell"><aside className="pm-admin-sidebar">
    <a className="pm-admin-brand" href="/admin">PM DESIGN<span>管理后台</span></a>
    <div className="pm-admin-nav-label">运营管理</div><nav aria-label="后台导航">
    <NavLink to="/admin/reservations">预约管理<span>↗</span></NavLink>
    <NavLink to="/admin/accounts">账号管理<span>↗</span></NavLink>
    <NavLink to="/admin/team-applications">团队申请<span>↗</span></NavLink>
    <NavLink to="/admin/feedback">反馈管理<span>↗</span></NavLink>
    <NavLink to="/admin/knowledge-square">知识广场<span>↗</span></NavLink>
    <NavLink to="/admin/help">帮助中心<span>↗</span></NavLink>
    <NavLink to="/admin/xiaop-models">小 P 模型与套餐<span>↗</span></NavLink>
    <NavLink to="/admin/news-sources">文章与新闻源<span>↗</span></NavLink>
    <NavLink to="/admin/system-rules">系统保护规则<span>↗</span></NavLink>
    <NavLink to="/admin/releases">Mac + Windows 发布<span>↗</span></NavLink></nav>
    <footer><span>{user?.displayName || user?.username}</span><small>管理员 · {user?.username}</small><button onClick={()=>{logout();navigate('/admin/login');}}>退出后台</button></footer>
  </aside><div className="pm-admin-main"><header className="pm-admin-topbar"><span>PM DESIGN / ADMINISTRATION</span><span>管理员专属空间</span></header><div className="pm-admin-content">{children}</div></div></div>;
}
