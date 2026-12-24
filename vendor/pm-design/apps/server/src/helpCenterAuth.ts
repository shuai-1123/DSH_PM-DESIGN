import type {RequestHandler} from 'express';
/** Delegate identity to the existing account server; never trust a local payload. */
export function helpAdminAuth(authBase:string,request:typeof fetch=fetch):RequestHandler{
 const base=new URL(authBase);
 if(base.username||base.password||base.search||base.hash||!['https:','http:'].includes(base.protocol))throw new Error('Invalid account server');
 return async(req,res,next)=>{
  const authorization=req.header('authorization')||'';
  if(!authorization.startsWith('Bearer '))return res.status(401).json({error:'请登录管理员账号'});
  try{
   const response=await request(base.origin+'/api/auth/me',{headers:{Authorization:authorization},redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!response.ok)return res.status(response.status===401?401:503).json({error:'管理员身份验证失败，请重新登录'});
   const data=await response.json() as {user?:{id?:string;accountRole?:string}};
   if(!data.user?.id)return res.status(401).json({error:'登录身份无效'});
   if(data.user.accountRole!=='admin')return res.status(403).json({error:'仅管理员可以维护帮助文档'});
   next();
  }catch{return res.status(503).json({error:'暂时无法验证管理员身份，请稍后重试'});}
 };
}
