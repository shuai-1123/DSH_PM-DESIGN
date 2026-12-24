import {useEffect,useState,useRef} from 'react';
import {api,getTeamDataSession,isPersonalEdition} from '../api';
type Policy={quotaBytes:number;minFreeBytes:number;snapshotRetention:number;versionRetention:number;backupIntervalHours:number;backupRetention:number};
type Status={policy:Policy;usage:{dataBytes:number;freeBytes:number};alerts:string[];backup:{running:boolean;lastSuccess:{at:string;name:string}|null;lastError:string};metrics:{p95Ms:number;rssBytes:number}};
const gib=(bytes:number)=>(bytes/1024**3).toFixed(2)+' GB';
export function TeamStorageOperations({teamId,refreshKey=0}:{teamId:string;refreshKey?:number}){
 const generation=useRef(0);
 const available=!isPersonalEdition()&&getTeamDataSession()?.teamId===teamId;
 const [open,setOpen]=useState(false),[status,setStatus]=useState<Status|null>(null),[draft,setDraft]=useState<Policy|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function load(){const id=++generation.current;try{const next=await api<Status>('/api/storage/status');if(id!==generation.current)return;setStatus(next);setDraft(previous=>previous||next.policy);setError('');}catch(error){if(id===generation.current)setError(error instanceof Error?error.message:'读取失败');}}
 useEffect(()=>{generation.current++;setStatus(null);setDraft(null);setError('');setMessage('');if(available&&open)void load();return()=>{generation.current++;};},[available,open,teamId]);
 useEffect(()=>{if(open&&available)void load();},[refreshKey]);
 useEffect(()=>{if(!open||!available||!status?.backup.running)return;let pending=false;const timer=setInterval(()=>{if(pending||document.hidden)return;pending=true;void load().finally(()=>{pending=false;});},3000);return()=>clearInterval(timer);},[open,available,status?.backup.running]);
 if(!available)return null;
 const field=(key:keyof Policy,value:string,multiplier=1)=>setDraft(previous=>previous?{...previous,[key]:Math.round(Number(value)*multiplier)}:previous);
 return <details className="team-storage-operations" open={open} onToggle={event=>setOpen(event.currentTarget.open)} style={{marginTop:20}}><summary>容量与备份</summary>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {message&&<p role="status">{message}</p>}
  {status&&<><p className="meta">数据占用 {gib(status.usage.dataBytes)} · 配额 {status.policy.quotaBytes?gib(status.policy.quotaBytes):'不限'} · 磁盘剩余 {gib(status.usage.freeBytes)}</p>
   {status.alerts.map(alert=><p className="form-error" role="alert" key={alert}>{alert}</p>)}
   <p className="meta">最近备份：{status.backup.running?'正在备份':status.backup.lastSuccess?new Date(status.backup.lastSuccess.at).toLocaleString():'尚无备份'}{status.backup.lastError?' · '+status.backup.lastError:''}</p>
   <div className="toolbar"><button className="btn" type="button" disabled={busy||status.backup.running} onClick={()=>{setBusy(true);setMessage('');void api('/api/storage/backup',{method:'POST'}).then(()=>{setMessage('备份已在后台开始，可继续使用');return load();}).catch(error=>setError(error.message)).finally(()=>setBusy(false));}}>立即备份</button><button className="btn" type="button" disabled={busy} onClick={()=>void load()}>刷新容量状态</button></div>
  </>}
  {draft&&status&&<form onSubmit={event=>{event.preventDefault();const previous=status.policy;const removes=draft.snapshotRetention<previous.snapshotRetention||draft.backupRetention<previous.backupRetention||draft.versionRetention>0&&(previous.versionRetention===0||draft.versionRetention<previous.versionRetention);if(removes&&!window.confirm('减少保留数量后，后续保存或备份会清理超出数量的历史记录。确认修改？'))return;setBusy(true);setError('');void api<{policy:Policy}>('/api/storage/policy',{method:'PATCH',body:JSON.stringify(draft)}).then(result=>{setDraft(result.policy);setMessage('容量与备份策略已保存');return load();}).catch(error=>setError(error.message)).finally(()=>setBusy(false));}}>
   <div className="team-server-fields" style={{marginTop:16}}>
    <label className="field">数据配额（GB，0 为不限）<input type="number" min="0" step="1" value={draft.quotaBytes/1024**3} onChange={event=>field('quotaBytes',event.target.value,1024**3)} required/></label>
    <label className="field">最低磁盘余量（MB）<input type="number" min="0" value={draft.minFreeBytes/1024**2} onChange={event=>field('minFreeBytes',event.target.value,1024**2)} required/></label>
    <label className="field">每个需求的自动快照保留数<input type="number" min="1" max="5000" value={draft.snapshotRetention} onChange={event=>field('snapshotRetention',event.target.value)} required/></label>
    <label className="field">手动版本保留数（0 为不自动删除）<input type="number" min="0" max="5000" value={draft.versionRetention} onChange={event=>field('versionRetention',event.target.value)} required/></label>
    <label className="field">自动备份间隔（小时，0 为关闭）<input type="number" min="0" max="8760" value={draft.backupIntervalHours} onChange={event=>field('backupIntervalHours',event.target.value)} required/></label>
    <label className="field">完整备份保留份数<input type="number" min="1" max="365" value={draft.backupRetention} onChange={event=>field('backupRetention',event.target.value)} required/></label>
   </div><button type="submit" className="btn btn-primary" disabled={busy}>保存容量与备份策略</button>
  </form>}
 </details>;
}
