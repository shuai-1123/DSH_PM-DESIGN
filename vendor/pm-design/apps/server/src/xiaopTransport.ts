import {reviewAgentHistory} from './reviewAgents.js';
import type {ReviewRole} from '../../shared/reviewSpace.js';
import {providerStatus,liveProviderStatus,inferenceConfig,xiaopIntentModel,xiaopPrototypeModel,xiaopReasoningEffort,xiaopChatModel} from './xiaopProvider.js';
import {parseXiaopProgress} from '../../shared/xiaopProgress.js';
import {meteredXiaopTurn} from './xiaopMeteredTurn.js';
import {isolationOwner} from './xiaopIsolation.js';
import {xiaopFailureFromCode,XiaopServiceError} from './xiaopFailure.js';
import type {Request} from 'express';
import {localSearch,searchRequest,searchResponse,type SearchRequest} from './xiaopSearchProvider.js';
import {hermesCloudConfig,hermesTurn,HermesProtocolError,readSse} from './hermesCloud.js';

// A deployment-controlled destination only; never accept an upstream URL from a client.
const gatewayBase=()=> (process.env.PM_XIAOP_GATEWAY_BASE || 'https://work.pmhub.fun').replace(/\/+$/,'');
function localConfigured(){try{return hermesCloudConfig().isolationPolicy==='stateless-tools-off-v1';}catch{return false;}}
function cloudToken(req:Request){return req.get('X-PM-Xiaop-Token') || req.cloudToken || '';}
function headers(req:Request){const token=cloudToken(req);if(!token)throw new Error('请重新登录云端账号后使用小P。');return {Authorization:`Bearer ${token}`,'Content-Type':'application/json'};}
function remoteError(status:number){if(status===400)return '小P云端拒绝了请求格式，请更新客户端或联系管理员。';if(status===409)return '小P会话状态冲突，请稍后重新发送消息。';if(status===429)return '小P云端服务繁忙，请稍后重试。';return status===401||status===403?'云端登录已过期，请重新登录。':status===503?'小P云端服务尚未配置，请联系管理员。':'小P云端连接失败，请稍后重试。';}
export async function xiaopSearch(req:Request,value:SearchRequest,signal:AbortSignal){
 if(process.env.PM_XIAOP_SEARCH_LOCAL==='1')return localSearch(value,signal);
 return searchResponse(await fetch(`${gatewayBase()}/api/xiaop-gateway/search`,{method:'POST',headers:headers(req),redirect:'error',signal,body:JSON.stringify(searchRequest(value))}));
}
export async function xiaopServiceStatus(req:Request){
 if(localConfigured())return {...await liveProviderStatus(),message:''};
 if(!cloudToken(req))return {configured:false,message:'请重新登录云端账号后使用小P。'};
 try{
  const response=await fetch(`${gatewayBase()}/api/xiaop-gateway/status`,{headers:headers(req),redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok){await response.body?.cancel();return {configured:false,message:remoteError(response.status)};}
  const value=await response.json();return {provider:value.provider,models:value.models,defaultModel:value.defaultModel,configured:value.configured===true,message:value.configured===true?'':'小P云端服务尚未配置，请联系管理员。'};
 }catch{return {configured:false,message:'暂时无法连接小P云端，请检查网络后重试。'};}
}
export async function xiaopTurn(req:Request,...args:Parameters<typeof hermesTurn>):ReturnType<typeof hermesTurn>{
 args[8]=xiaopReasoningEffort(req.path,req.body||{});
 args[7]=req.path==='/intent'?xiaopIntentModel(req.body?.model):req.body?.selection?.mode==='prototype'?xiaopPrototypeModel(req.body?.model):xiaopChatModel(req.body?.model);
 if(localConfigured()){if(req.body?.reviewAgent)args[0]=reviewAgentHistory(req.body.reviewAgent as ReviewRole,args[0],req.body.reviewTools===true);return meteredXiaopTurn({owner:isolationOwner(req),userId:req.user!.id,conversationId:req.xiaopContext?.conversationId,runId:req.xiaopContext?.runId,purpose:req.path==='/intent'?'intent':'generation'},args);}
 // The cloud owns plan/model routing. Preserve Auto and explicit choices.
 args[7]=req.body?.model;
 const [messages,tools,signal,onText,,onReasoning,onProgress]=args;
 onProgress?.({stage:'connecting'});
 const response=await fetch(`${gatewayBase()}/api/xiaop-gateway/${req.body?.reviewAgent?'review-turn':'turn'}`,{method:'POST',headers:headers(req),redirect:'error',signal,body:JSON.stringify({messages,tools,...(req.body?.reviewAgent?{reviewAgent:req.body.reviewAgent,reviewTools:req.body.reviewTools===true}:{}),model:args[7],mode:req.body?.selection?.mode||'chat',reasoningEffort:args[8],purpose:req.path==='/intent'?'intent':'generation',conversationId:req.xiaopContext?.conversationId,runId:req.xiaopContext?.runId,turnId:crypto.randomUUID()})});
 if(!response.ok){let reason='http_rejected';try{const value=await response.json();if(/配置或所选模型不可用/.test(String(value?.error||'')))reason='model_or_configuration';else if(/无效的生成请求/.test(String(value?.error||'')))reason='invalid_payload';}catch{}console.warn('[xiaop-gateway-rejected]',JSON.stringify({status:response.status,reason,purpose:req.path==='/intent'?'intent':'generation'}));throw new Error(remoteError(response.status));}
 if(!response.body||!response.headers.get('content-type')?.includes('text/event-stream'))throw new HermesProtocolError('小P云端响应无效，请重试。','unexpected_content_type');
 onProgress?.({stage:'waiting'});
 let hasProgress=false;
 for await(const data of readSse(response.body)){
  let event:any;try{event=JSON.parse(data);}catch{throw new HermesProtocolError('小P云端响应格式异常','sse_invalid_json');}
  if(!event||typeof event!=='object')throw new HermesProtocolError('小P云端响应格式异常','sse_invalid_json');
  if(event.type==='progress'){const progress=parseXiaopProgress(event);if(progress){hasProgress=['receiving','reasoning','tool_input','validating'].includes(progress.stage);onProgress?.(progress);}}
  else if(event.type==='delta'&&typeof event.text==='string'){if(!hasProgress)onProgress?.({stage:'receiving'});onText(event.text);}
  else if(event.type==='reasoning'&&typeof event.text==='string'){if(!hasProgress)onProgress?.({stage:'reasoning'});onReasoning?.(event.text);}
  else if(event.type==='result'&&typeof event.result?.content==='string'&&Array.isArray(event.result.tool_calls))return event.result;
  else if(event.type==='error'){if(event.protocol||event.code==='PROTOCOL')throw new HermesProtocolError('云端文档返回不完整，请重试','remote_protocol',true);const failure=xiaopFailureFromCode(event.code);if(failure)throw new XiaopServiceError(failure.code,failure.message);throw new Error('小P云端生成失败，请重试。');}
 }
 throw new HermesProtocolError('小P云端连接中断，请重试。','stream_incomplete');
}
