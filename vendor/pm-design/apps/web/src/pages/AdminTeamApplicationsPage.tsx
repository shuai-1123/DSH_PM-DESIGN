import {useEffect,useState} from 'react';
import {teamApplicationApi} from '../api';
import {AdminShell} from '../components/AdminShell';
import './AdminReservationsPage.css';

type Status = 'new'|'contacted'|'completed'|'closed';
type Application = {id:string;organization:string;contactName:string;contact:string;teamSize:string;requirements:string;username:string;displayName:string;status:Status;adminNote:string;createdAt:string};
const labels: Record<Status,string> = {new:'待联系',contacted:'已联系',completed:'已完成',closed:'已关闭'};
export function AdminTeamApplicationsPage() {
  const [items,setItems]=useState<Application[]>([]);
  const [selected,setSelected]=useState<Application|null>(null);
  const [filter,setFilter]=useState('');
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState<Status>('new');
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);
    teamApplicationApi<{items:Application[]}>(true,'',{signal:controller.signal})
      .then(data=>setItems(data.items)).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'加载失败');})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[]);
  async function refresh(){setLoading(true);setError('');try{const data=await teamApplicationApi<{items:Application[]}>(true);setItems(data.items);setSelected(null);}catch(e){setError(e instanceof Error?e.message:'加载失败');}finally{setLoading(false);}}
  async function save(){if(!selected||busy)return;setBusy(true);setError('');try{
    await teamApplicationApi(true,`/${selected.id}`,{method:'PUT',body:JSON.stringify({status,adminNote:note})});
    const updated={...selected,status,adminNote:note.trim()};setItems(all=>all.map(item=>item.id===updated.id?updated:item));setSelected(updated);setNote(updated.adminNote);
  }catch(e){setError(e instanceof Error?e.message:'保存失败');}finally{setBusy(false);}}
  const visible=items.filter(item=>(!filter||item.status===filter)&&`${item.organization} ${item.contactName} ${item.contact} ${item.username}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <AdminShell><main className="reservation-admin"><header><div><p className="reservation-admin-eyebrow">TEAM APPLICATIONS</p><h1>团队申请</h1><p>查看团队版申请，记录联系进度和处理结果。标记完成不会自动开通团队账号。</p></div><button onClick={()=>void refresh()} disabled={loading||busy}>刷新列表</button></header>
    {error&&<p role="alert" className="reservation-admin-error">{error}</p>}
    <div className="admin-feedback-filters"><button className={!filter?'is-active':''} onClick={()=>setFilter('')}>全部（{items.length}）</button>{Object.entries(labels).map(([value,label])=><button key={value} className={filter===value?'is-active':''} onClick={()=>setFilter(value)}>{label}</button>)}<input aria-label="搜索团队申请" placeholder="搜索团队、联系人或联系方式" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    <div className="admin-feedback-layout"><section className="admin-feedback-list">{loading?<div className="feedback-empty">正在加载申请…</div>:visible.length?visible.map(item=><button disabled={busy} key={item.id} className={selected?.id===item.id?'is-active':''} onClick={()=>{setSelected(item);setStatus(item.status);setNote(item.adminNote);}}><div><strong>{item.organization}</strong><span className="feedback-status">{labels[item.status]}</span></div><p>{item.contactName} · {item.teamSize}</p><time>{new Date(item.createdAt).toLocaleString('zh-CN',{hour12:false})}</time></button>):<div className="feedback-empty">暂无符合条件的团队申请</div>}</section>
    <section className="admin-feedback-detail">{selected?<><header><div><h2>{selected.organization}</h2><span>{new Date(selected.createdAt).toLocaleString('zh-CN',{hour12:false})}</span></div></header><div className="admin-feedback-content"><p>申请账号：{selected.displayName||selected.username}（{selected.username}）</p><p>联系人：{selected.contactName}</p><p>联系方式：{selected.contact}</p><p>团队规模：{selected.teamSize}</p><h3>需求说明</h3><p>{selected.requirements||'未填写'}</p></div>
    <label className="field"><span>处理状态</span><select value={status} disabled={busy} onChange={e=>setStatus(e.target.value as Status)}>{Object.entries(labels).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
    <label className="field"><span>内部处理备注</span><textarea value={note} disabled={busy} onChange={e=>setNote(e.target.value)} maxLength={2000} rows={5} placeholder="记录沟通情况、后续安排或关闭原因"/></label><footer><span>备注仅管理员可见</span><button className="btn-primary" disabled={busy||(status===selected.status&&note===selected.adminNote)} onClick={()=>void save()}>{busy?'保存中…':'保存处理结果'}</button></footer></>:<div className="feedback-empty">选择左侧申请查看详情</div>}</section></div>
  </main></AdminShell>;
}
