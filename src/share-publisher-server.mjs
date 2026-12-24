import fs from'node:fs';import path from'node:path';
export function registerSharePublisherRoutes(router,authMiddleware,{dataDir=process.env.PM_DESIGN_DATA_DIR,transport=fetch,gatewayBase=process.env.PM_DESIGN_DSH_SHARE_GATEWAY||'https://pmhub.fun/api/dsh-share'}={}){
 router.post('/local-plugin-session/share-request',authMiddleware,async(req,res)=>{
  res.setHeader('Cache-Control','no-store');const remote=String(req.socket?.remoteAddress||'');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote))return res.status(403).json({error:'仅允许本机分享请求'});
  const {pathname,method,payload,authorization}=req.body||{};if(!((method==='POST'&&['/api/share/assets','/api/share/publish'].includes(pathname))||(method==='DELETE'&&/^\/api\/share\/[A-Za-z0-9_-]{8,120}$/.test(pathname||''))))return res.status(400).json({error:'分享请求无效'});
  if(typeof authorization!=='string'||!/^Bearer [^\s]+$/.test(authorization))return res.status(401).json({error:'请重新登录云端账号'});
  let config;try{config=JSON.parse(fs.readFileSync(path.join(dataDir,'share-publisher.json'),'utf8'));}catch{}
  const legacy=Boolean(config?.publishKey);
  let base;try{base=new URL(legacy?(config.serverBaseUrl||'https://pmhub.fun'):gatewayBase);if(base.username||base.password||base.search||base.hash||(base.protocol!=='https:'&&!(base.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(base.hostname))))throw Error();}catch{return res.status(503).json({error:'本机分享服务器配置无效'});}
  try{const answer=await transport(legacy?base.origin+pathname:base.href.replace(/\/$/,'')+pathname.slice('/api/share'.length),{method,headers:{'Content-Type':'application/json',...(legacy?{'X-Share-Publish-Key':config.publishKey}:{}),Authorization:authorization},...(payload===undefined?{}:{body:JSON.stringify(payload)}),redirect:'error',signal:AbortSignal.timeout(120000)});const body=await answer.json().catch(()=>({error:'分享服务未返回有效结果'}));res.status(answer.status).json(body);}catch{res.status(502).json({error:'分享服务暂不可用，请稍后重试'});}
 });
}
