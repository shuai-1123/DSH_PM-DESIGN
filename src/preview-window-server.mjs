import {randomBytes} from 'node:crypto';
// One-use local handoff: credentials never travel in a URL or to a remote server.
export function registerPreviewWindowRoutes(router,{authMiddleware,requireProjectRole,getMemberRole,isLoopbackRequest,currentSession,now=Date.now}){
 const tickets=new Map();
 const clean=()=>{for(const [key,value]of tickets)if(value.expires<=now())tickets.delete(key);while(tickets.size>=64)tickets.delete(tickets.keys().next().value);};
 router.post('/local-plugin-session/preview/:projectId',authMiddleware,requireProjectRole('owner','editor','viewer'),(req,res)=>{
  res.setHeader('Cache-Control','no-store');const session=currentSession();
  if(!isLoopbackRequest(req)||!session||session.expiresAt<=now()||session.userId!==req.user?.id)return res.status(409).json({error:'请在当前插件内重新连接工具'});
  clean();const ticket=randomBytes(32).toString('base64url');tickets.set(ticket,{projectId:req.params.projectId,userId:session.userId,expires:now()+90000});res.json({ticket});
 });
 router.post('/local-plugin-session/preview-redeem',(req,res)=>{
  res.setHeader('Cache-Control','no-store');if(!isLoopbackRequest(req))return res.status(403).json({error:'仅支持本机预览'});
  const ticket=String(req.body?.ticket||'');const entry=tickets.get(ticket);tickets.delete(ticket);const session=currentSession();
  if(!entry||entry.expires<=now()||!session||session.expiresAt<=now()||session.userId!==entry.userId||!getMemberRole(entry.projectId,entry.userId))return res.status(401).json({error:'预览入口已过期，请回到 DSH 重新点击放大预览'});
  res.json({token:session.token,projectId:entry.projectId});
 });
}
