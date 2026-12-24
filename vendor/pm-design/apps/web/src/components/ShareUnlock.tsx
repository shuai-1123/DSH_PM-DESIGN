import {useEffect,useState} from 'react';
export function useSharePayload<T>(url:string){
 const [data,setData]=useState<T|null>(null),[error,setError]=useState(''),[locked,setLocked]=useState(false),[version,setVersion]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setData(null);setError('');setLocked(false);
  void fetch(url,{cache:'no-store',credentials:'same-origin',signal:controller.signal}).then(async response=>{
   const body=await response.json().catch(()=>({}));if(controller.signal.aborted)return;
   if(response.status===401&&body.code==='SHARE_PASSWORD_REQUIRED'){document.title='受保护的分享 · PM Design';setLocked(true);return;}
   if(!response.ok)throw Error(body.error||`加载失败（${response.status}）`);setData(body as T);
  }).catch(error=>{if(!controller.signal.aborted)setError(error instanceof Error?error.message:'加载失败');});
  return ()=>controller.abort();
 },[url,version]);
 return {data,error,locked,reload:()=>setVersion(v=>v+1)};
}
export function ShareUnlock({url,onUnlocked}:{url:string;onUnlocked:()=>void}){
 const [password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function unlock(){setBusy(true);setError('');try{
  const response=await fetch(url+'/unlock',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});const body=await response.json().catch(()=>({}));if(!response.ok)throw Error(body.error||'解锁失败');setPassword('');onUnlocked();
 }catch(error){setError(error instanceof Error?error.message:'解锁失败');}finally{setBusy(false);}}
 return <div className="center-screen share-page-empty"><form className="panel" style={{maxWidth:420}} onSubmit={event=>{event.preventDefault();void unlock();}}><h1>请输入分享访问密码</h1><label className="field">访问密码<input type="password" autoComplete="current-password" aria-label="访问密码" value={password} maxLength={128} disabled={busy} onChange={event=>setPassword(event.target.value)}/></label>{error?<p role="alert" className="error">{error}</p>:null}<button className="btn btn-primary" disabled={busy||!password}>{busy?'验证中…':'打开分享'}</button></form></div>;
}
