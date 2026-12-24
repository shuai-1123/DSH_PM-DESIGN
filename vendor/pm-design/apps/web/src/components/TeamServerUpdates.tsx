import {useEffect,useState} from 'react';
import {api,getTeamDataSession,isPersonalEdition} from '../api';
type Policy={enabled:boolean;time:string;timeZone:string};
type Status={supported:boolean;reason?:string;current?:{version:string};policy?:Policy;phase?:string;latest?:{version:string};lastCheck?:string;error?:string;history?:Array<{at:string;result:string;version:string;error:string}>};
const phases:Record<string,string>={idle:'等待下次检查',checking:'正在检查',downloading:'正在下载', 'backing-up':'正在备份',installing:'正在安装', 'rolled-back':'已回滚',error:'更新未完成'};
export function TeamServerUpdates({teamId}:{teamId:string}){
 const [open,setOpen]=useState(false),[status,setStatus]=useState<Status|null>(null),[draft,setDraft]=useState<Policy|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const available=!isPersonalEdition()&&getTeamDataSession()?.teamId===teamId;
 useEffect(()=>{setDraft(null);setStatus(null);setError('');setMessage('');},[teamId]);
 useEffect(()=>{if(!open||!available)return;let cancelled=false,pending=false;const load=async()=>{if(pending)return;pending=true;try{const next=await api<Status>('/api/storage/updates');if(!cancelled){setStatus(next);setDraft(value=>value||next.policy||null);setError('');}}catch(e){if(!cancelled)setError(e instanceof Error?e.message:'读取更新状态失败');}finally{pending=false;}};void load();const timer=setInterval(()=>{if(!document.hidden)void load();},10000);return()=>{cancelled=true;clearInterval(timer);};},[open,available,teamId]);
 if(!available)return null;
 return <details open={open} onToggle={e=>setOpen(e.currentTarget.open)} style={{marginTop:20}}><summary>自动更新</summary>
  {error&&<p className="form-error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  {status&&!status.supported&&<p className="meta">{status.reason}</p>}
  {status?.supported&&draft&&<><p className="meta">当前版本 {status.current?.version} · {phases[status.phase||'idle']||status.phase}{status.latest?' · 最新版本 '+status.latest.version:''}</p>
   <p className="meta">最近检查：{status.lastCheck?new Date(status.lastCheck).toLocaleString():'尚未检查'}</p>{status.error&&<p className="form-error">{status.error}</p>}
   <form onSubmit={e=>{e.preventDefault();setBusy(true);setError('');void api<Status>('/api/storage/updates/policy',{method:'PATCH',body:JSON.stringify(draft)}).then(next=>{setStatus(next);setMessage('自动更新设置已保存');}).catch(e=>setError(e.message)).finally(()=>setBusy(false));}}>
    <label className="field"><span><input type="checkbox" checked={draft.enabled} onChange={e=>setDraft({...draft,enabled:e.target.checked})}/> 自动检查并安装更新</span></label>
    <div className="team-server-fields"><label className="field">每天更新时间<input type="time" required value={draft.time} onChange={e=>setDraft({...draft,time:e.target.value})}/></label>
    <label className="field">时区<select aria-label="时区" value={draft.timeZone} onChange={e=>setDraft({...draft,timeZone:e.target.value})}>{Array.from(new Set([draft.timeZone,'Asia/Shanghai','Asia/Tokyo','Asia/Singapore','Europe/London','America/New_York','America/Los_Angeles','UTC'])).map(zone=><option key={zone}>{zone}</option>)}</select></label></div>
    <p className="meta">每小时检查新版本，在设定时间起的一小时内安装（最晚至当天结束）。安装期间会短暂暂停访问；失败后自动恢复旧版本和升级前数据。</p>
    <div className="toolbar"><button className="btn btn-primary" disabled={busy}>保存更新设置</button><button className="btn" type="button" disabled={busy} onClick={()=>{setBusy(true);void api('/api/storage/updates/check',{method:'POST'}).then(()=>setMessage('已开始检查，安装仍按设定时间执行')).catch(e=>setError(e.message)).finally(()=>setBusy(false));}}>立即检查</button></div>
   </form>
   {!!status.history?.length&&<div style={{marginTop:16}}><strong>更新记录</strong>{status.history.map((item,index)=><p className="meta" key={item.at+index}>{new Date(item.at).toLocaleString()} · {item.version} · {({installed:'更新成功','rolled-back':'已恢复旧版本',failed:'更新失败'} as Record<string,string>)[item.result]||item.result}{item.error?' · '+item.error:''}</p>)}</div>}
  </>}
 </details>;
}
