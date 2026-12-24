import type {Request,Response,NextFunction} from 'express';
/** Identity comes only from the operator-configured account server, never the payload. */
export async function requireShareOwner(req:Request,res:Response,next:NextFunction){
 const authorization=req.header('authorization')||'';
 if(!authorization.startsWith('Bearer '))return res.status(401).json({error:'请重新登录后管理分享链接',code:'SHARE_ACCOUNT_REQUIRED'});
 try{
  const base=(process.env.SHARE_AUTH_BASE_URL||'https://work.pmhub.fun').replace(/\/$/,'');
  const url=new URL(base);
  if(url.username||url.password||url.search||url.hash||!['https:','http:'].includes(url.protocol))throw new Error('Invalid auth server');
  const response=await fetch(`${base}/api/auth/me`,{headers:{Authorization:authorization},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(response.status===401)return res.status(401).json({error:'云端账号登录已过期，请重新登录',code:'SHARE_ACCOUNT_EXPIRED'});
  if(response.status===403)return res.status(403).json({error:'云端账号暂无分享管理权限，请检查账号状态',code:'SHARE_ACCOUNT_FORBIDDEN'});
  if(!response.ok)return res.status(503).json({error:'暂时无法验证分享身份，请稍后重试',code:'SHARE_AUTH_UNAVAILABLE'});
  const data=await response.json() as {user?:{id?:string}};
  if(typeof data.user?.id!=='string'||!data.user.id.trim())return res.status(503).json({error:'暂时无法验证分享身份，请稍后重试',code:'SHARE_AUTH_UNAVAILABLE'});
  if(req.body?.ownerUserId&&req.body.ownerUserId!==data.user.id)return res.status(403).json({error:'分享账号与登录身份不一致，请重新登录',code:'SHARE_OWNER_MISMATCH'});
  res.locals.shareOwner=data.user.id;
  next();
 }catch{return res.status(503).json({error:'暂时无法验证分享身份，请稍后重试',code:'SHARE_AUTH_UNAVAILABLE'});}
}
