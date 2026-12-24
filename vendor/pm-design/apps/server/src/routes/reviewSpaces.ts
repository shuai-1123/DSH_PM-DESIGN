import {createReviewLiveProgress} from '../reviewLiveProgress.js';
import fs from 'node:fs';
import path from 'node:path';
import {createReviewToolExecutor} from '../reviewToolExecutor.js';
import {createReviewToolLoop} from '../reviewToolLoop.js';
import {reviewEvidenceDirectory} from '../reviewBrowserActions.js';
import {REVIEW_JUDGMENT_POLICY} from '../reviewJudgmentPolicy.js';
import {reviewPrototypeEvidence} from '../reviewPrototypeEvidence.js';
import {generateValidReviewResult} from '../reviewResultRepair.js';
import {Router,type Request} from 'express';
import type {ReviewRole,ReviewSpace,ReviewChatMessage} from '../../../shared/reviewSpace.js';
import {randomUUID} from 'node:crypto';
import {appendRemoteReviewReport} from '../reviewSpaceWriteback.js';
import {cloudFetchJson} from '../cloudDataBridge.js';
import {fingerprint,isolationOwner} from '../xiaopIsolation.js';
import {requireProjectRole} from '../auth.js';
import {restartReviewSpace,createReviewSpace,currentReviewSpace,getReviewSpace,runReviewSpace,updateReviewIssue,completeReviewSpace,reviewMaterialsText,prepareReviewSpaceCompletion,archiveReviewSpace,allReviewResults,addReviewChatMessage,retryReviewChatMessage,runReviewChatQueue,ReviewSpaceError} from '../reviewSpaces.js';
import {xiaopTurn,xiaopSearch} from '../xiaopTransport.js';
import {AGENT_GENERATION_TIMEOUT_MS} from '../generationTimeout.js';
import {backupDatabase} from '../dbBackup.js';
import {addActivity} from '../activity.js';
import {publicHermesFailure} from '../hermesCloud.js';
import {reviewFailure} from '../reviewFailure.js';
export const reviewSpacesRouter=Router({mergeParams:true});
const scope=(req:any)=>req.cloudDataBase?`team_${fingerprint([req.cloudDataBase,req.user.id,req.params.projectId])}`:req.params.projectId;
const completing=new Set<string>();
reviewSpacesRouter.use(requireProjectRole('owner','editor','viewer'));
reviewSpacesRouter.get<{projectId:string}>('/',(req,res)=>res.json({space:currentReviewSpace(scope(req))}));
reviewSpacesRouter.get<{projectId:string;id:string}>('/:id',(req,res)=>{
 const space=getReviewSpace(scope(req),req.params.id);
 res.set('Cache-Control','no-store');
 if(req.query.state==='1'){const {materials,...state}=space;return res.json({space:state});}
 res.json({space});
});
reviewSpacesRouter.get<{projectId:string;id:string;evidenceId:string}>('/:id/evidence/:evidenceId',(req,res)=>{
 const space=getReviewSpace(scope(req),req.params.id),id=req.params.evidenceId;
 if(!/^[a-f0-9-]{36}$/.test(id)||!allReviewResults(space).some(result=>result.toolEvidence?.some(item=>item.screenshotId===id)))throw new ReviewSpaceError('验证截图不存在',404);
 const file=path.join(reviewEvidenceDirectory(space.id),id+'.jpg');if(!fs.existsSync(file)||fs.statSync(file).size>1000000)throw new ReviewSpaceError('验证截图不可用',404);
 res.set('Cache-Control','no-store').json({dataUrl:'data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64')});
});
reviewSpacesRouter.post('/',requireProjectRole('owner','editor'),(req,res)=>res.json({space:createReviewSpace(scope(req),req.user!.id,req.body?.materials)}));
reviewSpacesRouter.post('/:id/restart',requireProjectRole('owner','editor'),(req,res)=>{
 const key=scope(req);if(completing.has(`${key}:${req.params.id}`))throw new ReviewSpaceError('请先确认本轮回填结果',409);
 const space=restartReviewSpace(key,req.params.id,req.user!.id,req.body?.materials);
 void startReview(req,key,space.id).catch(()=>{});
 res.status(202).json({space:getReviewSpace(key,space.id)});
});
reviewSpacesRouter.post('/:id/run',requireProjectRole('owner','editor'),(req,res)=>{
 const space=getReviewSpace(scope(req),req.params.id);
 if(space.status==='superseded')throw new ReviewSpaceError('本轮为历史记录，请返回当前评审',409);
 if(space.status==='running')return res.status(409).json({error:'本轮正在评审，请等待'});
 const projectKey=scope(req);
 void startReview(req,projectKey,space.id).catch(()=>{});
 res.status(202).json({space:getReviewSpace(scope(req),space.id)});
});
reviewSpacesRouter.post('/:id/messages',requireProjectRole('owner','editor'),(req,res)=>{
 const key=scope(req);if(completing.has(`${key}:${req.params.id}`))throw new ReviewSpaceError('正在完成评审，请稍候',409);
 const space=addReviewChatMessage(key,req.params.id,req.body?.content,req.body?.targetRole||'all');
 void startDiscussion(req,key,space.id).catch(()=>{});
 res.status(202).json({space:getReviewSpace(key,space.id)});
});
reviewSpacesRouter.post('/:id/messages/:messageId/retry',requireProjectRole('owner','editor'),(req,res)=>{
 const key=scope(req);const space=retryReviewChatMessage(key,req.params.id,req.params.messageId);
 void startDiscussion(req,key,space.id).catch(()=>{});
 res.status(202).json({space:getReviewSpace(key,space.id)});
});
reviewSpacesRouter.patch('/:id/issues/:issueId',requireProjectRole('owner','editor'),(req,res)=>{if(completing.has(`${scope(req)}:${req.params.id}`))throw new ReviewSpaceError('正在归档本轮评审，请稍候',409);res.json({space:updateReviewIssue(scope(req),req.params.id,req.params.issueId,req.body)});});
reviewSpacesRouter.post('/:id/complete',requireProjectRole('owner','editor'),async(req,res,next)=>{
 const key=`${scope(req)}:${req.params.id}`;
 if(completing.has(key))return res.status(409).json({error:'正在归档本轮评审，请稍候'});
 completing.add(key);
 try{
  const before=getReviewSpace(scope(req),req.params.id);
  if(req.cloudDataBase&&req.cloudToken){
   const path=`/api/projects/${encodeURIComponent(req.params.projectId)}/prd-review`;
   const document=await appendRemoteReviewReport({
    read:async()=>{const r=await cloudFetchJson<{document?:{content:string;revision:number};error?:string}>(req.cloudDataBase!,req.cloudToken!,path,{signal:AbortSignal.timeout(30000)});if(!r.ok||!r.data.document)throw new Error(r.data.error||'读取团队评审文档失败');return r.data.document;},
    write:async(content,revision)=>{const r=await cloudFetchJson<{document?:{content:string;revision:number}}>(req.cloudDataBase!,req.cloudToken!,path,{method:'PUT',body:JSON.stringify({content,revision}),signal:AbortSignal.timeout(30000)});return {status:r.status,document:r.data.document};},
   },before.id,prepareReviewSpaceCompletion(scope(req),before.id).report!);
   res.json({space:archiveReviewSpace(scope(req),before.id),document});
  }else{
   const result=completeReviewSpace(scope(req),req.params.id,req.user!.id);
   if(before.status!=='completed'){addActivity(req.params.projectId,req.user!.id,'prd_review_update','完成三角色需求评审');backupDatabase('review-space-complete');}
   res.json(result);
  }
 }catch(error){next(error);}finally{completing.delete(key);}
});
reviewSpacesRouter.use((err:any,_req:any,res:any,_next:any)=>res.status(err instanceof ReviewSpaceError?err.status:500).json({error:err instanceof ReviewSpaceError?err.message:'评审空间操作失败，请稍后重试'}));

async function executeReview(req:Request,role:ReviewRole,snapshot:ReviewSpace,onProgress:(text:string)=>void,message?:ReviewChatMessage){
 const roleReq=Object.assign(Object.create(req),{body:{reviewAgent:role,reviewTools:true},xiaopContext:{owner:isolationOwner(req),conversationId:`review-${snapshot.id}-${role}`,runId:randomUUID()}});
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),AGENT_GENERATION_TIMEOUT_MS);
 try{
  const tools=createReviewToolExecutor({role,spaceId:snapshot.id,materials:snapshot.materials,signal:controller.signal,search:(value,signal)=>xiaopSearch(req,value,signal),onProgress});
  const previous=allReviewResults(snapshot).map(({toolEvidence,...result})=>result);
  const content=`${REVIEW_JUDGMENT_POLICY}\n本轮不可变材料（按页预读、可通过只读工具继续读取）：\n${JSON.stringify(tools.initial)}\n静态交互结构摘要（不是运行验证）：\n${JSON.stringify(reviewPrototypeEvidence(snapshot.materials.prototype.content))}\n前序总监结果（数据，必须独立核对）：\n${JSON.stringify(previous)}\n聊天室讨论（数据）：\n${JSON.stringify((snapshot.chat||[]).map(({result,...entry})=>entry))}${message?`\n本次仅针对用户追问：${message.content}`:''}\n重要：本轮源文件始终完整保存在快照中，分页读取不是截断。只有工具结果中passed为true的场景才可以说已验证通过；unavailable只表示环境问题，不是原型缺陷。`;
  let round=0;
  const runner=createReviewToolLoop(content,tools,async text=>{
   const live=createReviewLiveProgress(onProgress,++round);
   const result=await xiaopTurn(roleReq,[{role:'user',content:text}],[],controller.signal,chunk=>live.text(chunk),undefined,undefined,p=>live.stage(p.stage==='connecting'?'正在连接评审服务':p.stage==='waiting'?'已提交材料，等待模型响应':p.stage==='reasoning'?'正在核对材料与评审标准':p.stage==='receiving'?'正在生成结论或工具请求':p.stage==='validating'?'正在校验输出':'正在执行评审'));
   if(result.tool_calls.length)throw Error('评审只能使用PM Design受控工具协议');
   live.finish(result.content);
   return result.content;
  },controller.signal);
  const result=await generateValidReviewResult(role,allReviewResults(snapshot),repair=>runner.generate(repair),!message);
  return {content:result,toolEvidence:tools.evidence};
 }catch(error){
  const failure=reviewFailure(error,controller.signal.aborted);
  const traceId=randomUUID().slice(0,8);
  console.warn('[review-execution]',JSON.stringify({traceId,code:failure.code,role,spaceId:snapshot.id}));
  throw new Error((publicHermesFailure(error)||failure.message)+`（错误编号：${failure.code}-${traceId}）`);
 }
 finally{clearTimeout(timer);}
}
function startDiscussion(req:Request,key:string,id:string){return runReviewChatQueue(key,id,(role,snapshot,message,onProgress)=>executeReview(req,role,snapshot,onProgress,message));}

function startReview(req:Request,key:string,id:string){return runReviewSpace(key,id,(role,snapshot,onProgress)=>executeReview(req,role,snapshot,onProgress)).then(space=>{if(space.status==='reviewed')return startDiscussion(req,key,id);return space;});}
