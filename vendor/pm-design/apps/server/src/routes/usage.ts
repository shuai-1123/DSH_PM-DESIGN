import {Router} from 'express';
import {authMiddleware} from '../auth.js';
import {getDb} from '../db.js';
import {isolationOwner,isolationStore} from '../xiaopIsolation.js';
import {usageFilter,usageReport} from '../usageReport.js';
export const usageRouter=Router();
usageRouter.use(authMiddleware);
usageRouter.get('/',(req,res,next)=>{
 let filter;try{filter=usageFilter(req.query);}catch(error){return res.status(400).json({error:(error as Error).message});}
 try{
  const userId=req.user!.id;
  res.setHeader('Cache-Control','no-store');
  res.json({...usageReport([{db:getDb(),owner:userId,userId},{db:isolationStore().db,owner:isolationOwner(req),userId}],filter),coverage:'覆盖文档生成、项目对话及本机小 P 已记录用量；远程小 P 网关及其他工具调用尚未合并。估算值不代表模型账单。'});
 }catch(error){next(error);}
});
