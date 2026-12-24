import {memo,useEffect,useRef,useState} from 'react';
import {api} from '../api';
import './UsagePanel.css';
type Row={label:string;requests:number;inputTokens:number;outputTokens:number;totalTokens:number;estimatedTokens:number;estimatedRequests:number;partialRequests:number;pendingRequests:number;failedRequests:number};
type Report={summary:Row;byModel:Row[];byDay:Row[];models:string[];coverage:string};
const localDate=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const numberFormat=new Intl.NumberFormat();
const format=(n:number)=>numberFormat.format(n);
const PAGE_SIZE=40;
const UsageTable=memo(function UsageTable({rows,label}:{rows:Row[];label:string}){
 const [page,setPage]=useState(0);useEffect(()=>setPage(0),[rows]);
 const current=Math.min(page,Math.max(0,Math.ceil(rows.length/PAGE_SIZE)-1)),start=current*PAGE_SIZE;
 return <><div className="usage-table-scroll" role="region" aria-label={`${label}用量明细`} tabIndex={0}><table className="usage-table"><thead><tr>{[label,'请求数','输入 token','输出 token','上游报告总量','估算 token'].map(x=><th scope="col" key={x}>{x}</th>)}</tr></thead><tbody>{rows.slice(start,start+PAGE_SIZE).map(r=><tr key={r.label}><th scope="row">{r.label}</th><td>{format(r.requests)}</td><td>{format(r.inputTokens)}</td><td>{format(r.outputTokens)}</td><td>{format(r.totalTokens)}</td><td className="usage-estimate-value">{format(r.estimatedTokens)}</td></tr>)}</tbody></table></div>{rows.length>PAGE_SIZE&&<nav className="usage-pagination" aria-label={`${label}明细分页`}><span>{start+1}–{Math.min(start+PAGE_SIZE,rows.length)} / {rows.length}</span><button className="btn" disabled={current===0} onClick={()=>setPage(current-1)}>上一页</button><button className="btn" disabled={start+PAGE_SIZE>=rows.length} onClick={()=>setPage(current+1)}>下一页</button></nav>}</>;
});
export function UsagePanel({onView,active=true}:{onView:()=>void;active?:boolean}){
 const [from,setFrom]=useState(()=>localDate(new Date(Date.now()-29*86400000))),[to,setTo]=useState(()=>localDate(new Date()));
 const [model,setModel]=useState(''),[data,setData]=useState<Report|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(false),[refresh,setRefresh]=useState(0);
 const cached=useRef<{key:string;value:Report}|null>(null);
 useEffect(()=>{onView();},[onView]);
 useEffect(()=>{
  if(!active)return;
  const controller=new AbortController();setError('');
  const start=new Date(from+'T00:00:00'),end=new Date(to+'T00:00:00');end.setDate(end.getDate()+1);
  if(!Number.isFinite(+start)||!Number.isFinite(+end)||+end<=+start){setError('请选择有效日期范围');setData(null);setLoading(false);return ()=>controller.abort();}
  const query=new URLSearchParams({from:String(+start),to:String(+end),offset:String(-start.getTimezoneOffset()),model});
  const key=query.toString()+'#'+refresh;
  if(cached.current?.key===key){setData(cached.current.value);setLoading(false);return ()=>controller.abort();}
  setLoading(true);
  // Keep the last layout while updating; coalesce quick filter changes and cancel hidden requests.
  const timer=setTimeout(()=>{void api<Report>('/api/usage?'+query,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted){cached.current={key,value};setData(value);}}).catch(e=>{if(!controller.signal.aborted){setData(null);setError(e instanceof Error?e.message:'加载失败');}}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});},cached.current?180:0);
  return ()=>{clearTimeout(timer);controller.abort();};
 },[from,to,model,refresh,active]);
 const metrics=data?[
  {label:'请求数',value:data.summary.requests,hint:'所选范围内的请求'},
  {label:'上游报告总量',value:data.summary.totalTokens,hint:'模型返回的 token 用量'},
  {label:'输入 token',value:data.summary.inputTokens,hint:'上游报告的输入用量'},
  {label:'输出 token',value:data.summary.outputTokens,hint:'上游报告的输出用量'},
  {label:'估算 token',value:data.summary.estimatedTokens,hint:'按字符估算 · 非账单值',estimate:true},
 ]:[];
 return <div className="settings-page usage-page"><section className="panel settings-card usage-panel" aria-busy={loading}>
  <div className="usage-filters">
   <label className="field">开始日期<input aria-label="开始日期" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
   <label className="field">结束日期<input aria-label="结束日期" type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
   <label className="field usage-model-filter">模型<select aria-label="模型" value={model} onChange={e=>setModel(e.target.value)}><option value="">全部模型</option>{[...new Set([...(data?.models||[]),...(model?[model]:[])])].map(m=><option key={m}>{m}</option>)}</select></label>
   <button className="btn usage-refresh" disabled={loading} onClick={()=>setRefresh(v=>v+1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1"/></svg>{loading?'加载中':'刷新'}</button>
  </div>
  {loading?<div className="usage-state" role="status">{data?'正在更新用量…':'正在加载用量…'}</div>:null}
  {error?<div className="usage-error" role="alert">{error}</div>:null}
  {data?<>
   <dl className="usage-metrics">{metrics.map(m=><div key={m.label} className={`usage-metric${m.estimate?' is-estimate':''}`}><dt>{m.label}</dt><dd>{format(m.value)}</dd><small>{m.hint}</small></div>)}</dl>
   <div className="usage-statuses" aria-label="请求状态"><span>估算请求 <b>{format(data.summary.estimatedRequests)}</b></span><span>部分报告 <b>{format(data.summary.partialRequests)}</b></span><span className={data.summary.pendingRequests?'is-pending':''}>进行中 <b>{format(data.summary.pendingRequests)}</b></span><span className={data.summary.failedRequests?'is-failed':''}>失败或取消 <b>{format(data.summary.failedRequests)}</b></span></div>
   {data.summary.requests===0?<div className="usage-state usage-empty"><strong>暂无用量记录</strong><span>试试调整日期范围或模型筛选。</span></div>:<>
    <section className="usage-detail"><div className="usage-section-head"><h3>按模型</h3><span>{data.byModel.length} 项</span></div><UsageTable rows={data.byModel} label="模型"/></section>
    <section className="usage-detail"><div className="usage-section-head"><h3>按日期</h3><span>{data.byDay.length} 天</span></div><UsageTable rows={data.byDay} label="日期"/></section>
   </>}
  </>:null}
  <details className="usage-notes"><summary>统计口径与覆盖范围</summary><p>最多查询 366 天。上游报告和字符估算分别展示，缓存与推理 token 不重复累加。</p>{data?<p>{data.coverage}</p>:null}</details>
 </section></div>;
}
