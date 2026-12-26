import {randomUUID} from 'node:crypto';
export function configureUpdateRelay(runtime,updater){
 return new Promise((resolve,reject)=>{const child=runtime.child,id=randomUUID();if(!child?.connected)return reject(Error('本地更新连接尚未建立'));
  const finish=error=>{clearTimeout(timer);child.removeListener('message',receive);error?reject(error):resolve();};
  const receive=value=>{if(value?.type==='pm-design:updater-ready'&&value.id===id)finish();};
  const timer=setTimeout(()=>finish(Error('本地更新连接初始化超时')),3000);child.on('message',receive);
  child.send({type:'pm-design:updater-config',id,url:updater.url,token:updater.token},error=>{if(error)finish(error);});
 });
}
export function registerUpdateRelay(app,{channel=process,fetchImpl=fetch}={}){
 let target=null;
 const receive=value=>{if(value?.type!=='pm-design:updater-config')return;let url;try{url=new URL(value.url);}catch{return;}
  if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||!url.port||url.pathname!=='/'||url.username||url.password||url.search||url.hash||!/^[a-f0-9]{64}$/.test(value.token||''))return;
  target={url:url.origin,token:value.token};channel.send?.({type:'pm-design:updater-ready',id:value.id});
 };channel.on('message',receive);
 app.post('/api/harness-updates/:action',async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress))return res.status(403).json({error:'仅支持本机更新'});
  if(!target)return res.status(503).json({error:'本机更新服务尚未就绪，请完全退出 DSH 后重新打开'});
  if(req.headers.authorization!=='Bearer '+target.token)return res.status(401).json({error:'更新授权已失效，请完全退出 DSH 后重新打开'});
  if(!['check','stage','status'].includes(req.params.action))return res.status(404).json({error:'未知更新操作'});
  try{const r=await fetchImpl(target.url+'/'+req.params.action,{method:'POST',headers:{Authorization:'Bearer '+target.token},redirect:'error',signal:AbortSignal.timeout(req.params.action==='stage'?1230000:30000)});const value=await r.json();res.status(r.status).json(value);}
  catch{return res.status(502).json({error:'无法连接本机更新服务，请完全退出 DSH 后重新打开，再检查更新'});}
 });
 return()=>channel.removeListener('message',receive);
}
