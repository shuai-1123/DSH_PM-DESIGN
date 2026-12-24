import {useEffect,useState} from 'react';
import {cloudAdminApi} from '../api';
import {AdminShell} from '../components/AdminShell';
import './AdminReservationsPage.css';
type Account={id:string;phone:string;displayName:string;accountRole:string;edition:string;createdAt:string;source:string};
type Result={items:Account[];total:number;pageSize:number;syncedAt:string};
export function AdminAccountsPage(){
 const [draft,setDraft]=useState(''),[search,setSearch]=useState('');const [page,setPage]=useState(1),[refresh,setRefresh]=useState(0);const [data,setData]=useState<Result|null>(null);const [loading,setLoading]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  const controller=new AbortController();let inflight=false;
  async function load(){if(inflight||document.hidden)return;inflight=true;setLoading(true);try{const result=await cloudAdminApi<Result>(`accounts?page=${page}&search=${encodeURIComponent(search)}`,controller.signal);if(!controller.signal.aborted){setData(result);setError('');}}catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'同步失败');}finally{inflight=false;if(!controller.signal.aborted)setLoading(false);}}
  void load();const timer=window.setInterval(()=>void load(),60000);const visible=()=>{if(!document.hidden)void load();};document.addEventListener('visibilitychange',visible);
  return()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[page,search,refresh]);
 return <AdminShell><main className="reservation-admin"><header><div><p className="reservation-admin-eyebrow">CLOUD ACCOUNTS</p><h1>账号管理</h1><p>每 60 秒从云端拉取注册账号；页面隐藏时暂停，返回时立即同步。</p></div><button disabled={loading} onClick={()=>setRefresh(x=>x+1)}>{loading?'同步中…':'立即同步'}</button></header>
 <form className="reservation-admin-search" onSubmit={e=>{e.preventDefault();setData(null);setSearch(draft.trim());setPage(1);setRefresh(x=>x+1);}}><input aria-label="搜索账号" placeholder="搜索手机号或称呼" value={draft} maxLength={80} onChange={e=>setDraft(e.target.value)}/><button>搜索</button><span>共 {data?.total??'—'} 个账号</span></form>
 <p className="meta" role="status">{data?`最近同步：${new Date(data.syncedAt).toLocaleString('zh-CN',{hour12:false})}`:'等待首次同步'}</p>{error&&<p role="alert" className="reservation-admin-error">{error}。{data?'当前显示上次同步的数据。':''}</p>}
 <div className="reservation-admin-table" aria-busy={loading}><table><thead><tr>{['手机号 / 登录账号','称呼','账号权限','版本','来源','注册时间'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data?.items.length?data.items.map(row=><tr key={row.id}><td>{row.phone}</td><td>{row.displayName}</td><td>{row.accountRole==='admin'?'管理员':'普通账号'}</td><td>{row.edition==='team'?'团队版':'个人版'}</td><td>{row.source}</td><td>{new Date(row.createdAt).toLocaleString('zh-CN',{hour12:false})}</td></tr>):<tr><td colSpan={6}>{loading?'正在同步云端账号…':error?'暂时无法读取账号':'暂无匹配账号'}</td></tr>}</tbody></table></div>
 <footer><button disabled={loading||page===1} onClick={()=>{setData(null);setPage(x=>x-1);}}>上一页</button><span>第 {page} 页</span><button disabled={loading||!data||page*30>=data.total} onClick={()=>{setData(null);setPage(x=>x+1);}}>下一页</button></footer>
 </main></AdminShell>;
}
