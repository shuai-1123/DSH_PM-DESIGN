import { useEffect, useState } from 'react';
import { reservationAdminApi } from '../api';
import { AdminShell } from '../components/AdminShell';

import './AdminReservationsPage.css';
type Reservation = {id:string;displayName:string;phone:string;scenario:string;createdAt:string;accountCreated:number};
type Result = {items:Reservation[];total:number;page:number;pageSize:number};
export function AdminReservationsPage() {
  const [draft,setDraft] = useState('');
  const [search,setSearch] = useState('');
  const [page,setPage] = useState(1);
  const [refresh,setRefresh] = useState(0);
  const [data,setData] = useState<Result|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  useEffect(()=>{
    const controller = new AbortController();
    setLoading(true);setError('');
    reservationAdminApi<Result>(`?page=${page}&search=${encodeURIComponent(search)}`,controller.signal)
      .then(setData).catch(e=>{if (!controller.signal.aborted) {setData(null);setError(e instanceof Error?e.message:'加载失败');}})
      .finally(()=>{if (!controller.signal.aborted) setLoading(false);});
    return ()=>controller.abort();
  },[page,search,refresh]);
  return <AdminShell><main className="reservation-admin">
    <header><div><p className="reservation-admin-eyebrow">WEBSITE · EARLY ACCESS</p><h1>预约管理</h1><p>官网预约信息与体验账号同步记录于云端。</p></div><button onClick={()=>setRefresh(x=>x+1)} disabled={loading}>刷新列表</button></header>
    <form onSubmit={e=>{e.preventDefault();setPage(1);setSearch(draft.trim());}} className="reservation-admin-search"><input aria-label="搜索称呼或手机号" placeholder="搜索称呼或手机号" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={80}/><button type="submit">搜索</button><span>共 {data?.total ?? '—'} 条预约</span></form>
    {error && <p role="alert" className="reservation-admin-error">{error}</p>}
    <div className="reservation-admin-table" aria-busy={loading}>
      <table><thead><tr>{['称呼','手机号 / 登录账号','身份 / 使用场景','邀请码','账号状态','预约时间'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {loading ? <tr><td colSpan={6}>正在加载预约信息…</td></tr> : data?.items.length ? data.items.map(row=><tr key={row.id}><td>{row.displayName}</td><td>{row.phone}</td><td>{row.scenario}</td><td>{row.accountCreated ? row.phone.slice(-6) : '沿用原有凭据'}</td><td><span className="reservation-admin-badge">{row.accountCreated?'已自动开通':'已有账号'}</span></td><td>{new Date(row.createdAt).toLocaleString('zh-CN',{hour12:false})}</td></tr>) : <tr><td colSpan={6}>{error?'无法加载预约记录':'暂无预约记录'}</td></tr>}
      </tbody></table>
    </div>
    <footer><button disabled={loading||page===1} onClick={()=>setPage(x=>x-1)}>上一页</button><span>第 {page} / {Math.max(1,Math.ceil((data?.total||0)/30))} 页</span><button disabled={loading||!data||page*30>=data.total} onClick={()=>setPage(x=>x+1)}>下一页</button></footer>
  </main></AdminShell>;
}
