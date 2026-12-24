import {abortSignalAny,abortSignalTimeout,throwIfSignalAborted} from './abortSignals';
/** Bounded retries for reads and revision-protected document saves. */
export async function teamFetch(url:string,init:RequestInit={},transport:typeof fetch=fetch):Promise<Response>{
 const method=(init.method||'GET').toUpperCase();
 const read=method==='GET'||method==='HEAD';
 let documentBody:{content:string;revision:number}|undefined;
 if(method==='PUT'&&/\/documents\/(requirements|prd|prototype)$/.test(new URL(url,'https://local.invalid').pathname)&&typeof init.body==='string'){
  try{const value=JSON.parse(init.body);if(typeof value.content==='string'&&Number.isInteger(value.revision))documentBody=value;}catch{}
 }
 // Reads tolerate short proxy/network interruptions. Writes retain their stricter budget.
 const attempts=read?4:documentBody?3:1;
 for(let attempt=0;;attempt++){
  throwIfSignalAborted(init.signal);
  try{
   const timeout=abortSignalTimeout(read?25000:15000);
   const signal=init.signal?abortSignalAny([init.signal,timeout]):timeout;
   const response=await transport(url,{...init,signal});
   if(!read||![502,503,504].includes(response.status)||attempt+1>=attempts)return response;
   await response.body?.cancel().catch(()=>{});
  }catch(error){
   if(init.signal?.aborted)throw error;
   if(!(error instanceof TypeError)&&!(error instanceof DOMException&&['TimeoutError','AbortError'].includes(error.name)))throw error;
   if(documentBody){
    // The write might have committed: read back before any repeated PUT.
    const current=await teamFetch(url,{method:'GET',headers:init.headers,credentials:init.credentials,signal:init.signal},transport);
    if(!current.ok)return current;
    const data=await current.clone().json();
    if(current.headers.get('X-PM-Storage-Sync')==='pending')return new Response(JSON.stringify({error:'内容已暂存到团队服务器，OSS 尚未确认同步完成，请保留编辑内容，等待团长重试同步后刷新',code:'OSS_SYNC_PENDING',savedLocally:true}),{status:503,headers:{'Content-Type':'application/json'}});
    if(data.document?.content===documentBody.content&&data.document?.revision>documentBody.revision)return current;
    if(data.document?.revision!==documentBody.revision)return new Response(JSON.stringify({...data,error:'文档已被更新，草稿已保留，请核对后再保存'}),{status:409,headers:{'Content-Type':'application/json'}});
   }
   if(attempt+1>=attempts)throw error;
  }
  await new Promise<void>((resolve,reject)=>{
   const done=()=>{init.signal?.removeEventListener('abort',abort);resolve();};
   const timer=setTimeout(done,([600,1500,3000][attempt]||3000)+Math.floor(Math.random()*300));
   const abort=()=>{clearTimeout(timer);init.signal?.removeEventListener('abort',abort);reject(init.signal?.reason);};
   init.signal?.addEventListener('abort',abort,{once:true});
   if(init.signal?.aborted)abort();
  });
 }
}
