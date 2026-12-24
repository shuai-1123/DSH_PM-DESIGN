import{refreshTokenPlanCatalog,tokenPlanView,saveTokenPlanSettings,tokenPlanSettings,modelsForPlan,tokenPlanConfigured,currentTokenPlanModels}from'../xiaopTokenPlan.js';
import{liveProviderStatus}from'../xiaopProvider.js';
import{requireAccountAdmin}from'../auth.js';
import {reviewAgentCatalog,reviewAgentHistory,reviewAgent} from '../reviewAgents.js';
import {xiaopIntentModel,xiaopChatModel,xiaopPrototypeModel} from '../xiaopProvider.js';
import {providerStatus,inferenceConfig} from '../xiaopProvider.js';
import { AGENT_GENERATION_TIMEOUT_MS } from "../generationTimeout.js";
import {meteredXiaopTurn} from '../xiaopMeteredTurn.js';
import {identifier,isolationStore,isolationOwner,fingerprint} from '../xiaopIsolation.js';
import {xiaopFailure} from '../xiaopFailure.js';
import {randomUUID} from 'node:crypto';
import {Router,type RequestHandler} from 'express';
import {authMiddleware} from '../auth.js';
import {hermesCloudConfig,HermesProtocolError} from '../hermesCloud.js';
import {xiaopPrivacy,XIAOP_PRIVACY_RULE} from '../xiaopPrivacy.js';
import {localSearch,searchRequest,type SearchProvider} from '../xiaopSearchProvider.js';

export function createXiaopGatewayRouter(authenticate:RequestHandler=authMiddleware,search:SearchProvider=localSearch,authorizeAdmin:RequestHandler=requireAccountAdmin){
const xiaopGatewayRouter=Router();
xiaopGatewayRouter.use((req,res,next)=>{if(req.path==='/turn'){
 const traceId=randomUUID().slice(0,8),start=Date.now();res.locals.traceId=traceId;
 res.on('finish',()=>console.info('[xiaop-gateway-request]',JSON.stringify({traceId,status:res.statusCode,elapsedMs:Date.now()-start})));
 }next();});
// Cloud credentials must be verified here; do not allow the local-data auth bridge.
xiaopGatewayRouter.use((req,res,next)=>{if(req.get('x-pm-cloud-data-base'))return res.status(400).json({error:'无效的网关请求'});next();});
xiaopGatewayRouter.use(authenticate);
const running=new Set<string>();
const searching=new Set<string>();
xiaopGatewayRouter.post('/search',async(req,res)=>{
 let value;try{value=searchRequest(req.body);}catch{return res.status(400).json({error:'无效的搜索请求'});}
 const owner=req.user!.id;
 if(searching.has(owner)||searching.size>=3)return res.status(429).json({error:'搜索服务繁忙，请稍后重试'});
 searching.add(owner);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),26000);
 res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 try{
  // Only public keywords cross this boundary. No history, attachments or headers
  // are forwarded to search engines, and no searches enter shared memory.
  const privacy=xiaopPrivacy([req.headers.authorization||'',(req.headers.authorization||'').replace(/^Bearer /i,'')],{publicUrls:true});
  value.query=privacy.clean(value.query);
  res.json(await search(value,controller.signal));
 }catch{if(!res.destroyed)res.status(502).json({error:'搜索服务暂时不可用，请稍后重试'});}
 finally{clearTimeout(timer);searching.delete(owner);}
});
xiaopGatewayRouter.get('/review-agents',(_req,res)=>res.json({parent:'xiaop',agents:reviewAgentCatalog()}));
xiaopGatewayRouter.get('/status',async(_req,res)=>{try{res.set('Cache-Control','no-store');res.json({...await liveProviderStatus(),protocolVersion:2});}catch(error){const failure=xiaopFailure(error);res.status(503).json({error:failure.message});}});
const adminFailure=(res:any,error:any)=>{const failure=xiaopFailure(error);res.status(error?.status||503).json({error:error?.status===409?error.message:failure.message});};
xiaopGatewayRouter.get('/admin/token-plan',authorizeAdmin,async(_req,res)=>{try{res.set('Cache-Control','no-store');res.json(await tokenPlanView());}catch(error){adminFailure(res,error);}});
xiaopGatewayRouter.put('/admin/token-plan',authorizeAdmin,async(req,res)=>{try{res.json(await saveTokenPlanSettings(req.body));}catch(error){adminFailure(res,error);}});
xiaopGatewayRouter.post('/admin/token-plan/refresh',authorizeAdmin,async(_req,res)=>{try{res.json(await tokenPlanView(true));}catch(error){adminFailure(res,error);}});
xiaopGatewayRouter.post('/admin/token-plan/test',authorizeAdmin,async(req,res)=>{try{const view=await tokenPlanView(),plan=req.body?.plan,model=req.body?.model;if(!['general','hy'].includes(plan)||!modelsForPlan(view.catalog.models,plan).some(m=>m.id===model))return void res.status(400).json({error:'请选择套餐返回的模型'});const cfg=hermesCloudConfig();const response=await fetch(cfg.baseUrl+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+cfg.apiKey,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'user',content:'请只回复：连接正常'}],stream:false,max_tokens:256}),redirect:'error',signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('模型连接测试失败');const data:any=await response.json();if(data.error||!data.choices?.[0]?.message?.content)throw Error('模型未返回有效回复');res.json({ok:true,model,message:'云端 Hermes 已返回有效回复'});}catch(error){adminFailure(res,error);}});
xiaopGatewayRouter.post(['/turn','/review-turn'],async(req,res)=>{
 let {messages,tools}=req.body||{};
 const role=req.body?.reviewAgent;
 if(req.path==='/review-turn'&&role===undefined)return res.status(400).json({error:'请选择评审子Agent'});
 if(role!==undefined){
  try{reviewAgent(role);if(!Array.isArray(messages)||!messages.length||messages.some((m:any)=>m?.role!=='user')||!Array.isArray(tools)||tools.length)throw new Error('invalid');if(req.body.reviewTools!==undefined&&typeof req.body.reviewTools!=='boolean')throw new Error('invalid');messages=reviewAgentHistory(role,messages,req.body.reviewTools===true);}
  catch{return res.status(400).json({error:'无效的评审子Agent请求'});}
 }
 const allowed=['present_document','read_document','write_document','create_project','web_search','read_web','query_pm_data'];
 if(!Array.isArray(messages)||!messages.length||messages.length>150||messages.some(m=>!m||!['system','user','assistant','tool'].includes(m.role))||!Array.isArray(tools)||tools.length>7||tools.some(t=>!allowed.includes(t?.function?.name))||JSON.stringify(req.body).length>4_000_000)return res.status(400).json({error:'无效的生成请求'});
 let resolvedModel:unknown;
 try{
  await refreshTokenPlanCatalog();let selected=req.body?.model;
  // Earlier desktop proxies expanded Auto to this fixed model and sent no mode.
  // Keep that wire format working after a plan change; current explicit choices stay strict.
  if(req.body?.mode===undefined&&selected==='deepseek-v4.1-flash-1017'&&tokenPlanConfigured()&&!currentTokenPlanModels().some(model=>model.id===selected))selected=undefined;
  resolvedModel=req.body.purpose==='intent'?xiaopIntentModel(selected):req.body?.mode==='prototype'?xiaopPrototypeModel(selected):xiaopChatModel(selected);
  if(inferenceConfig(resolvedModel).isolationPolicy!=='stateless-tools-off-v1')throw new Error('isolation');
 }catch{return res.status(400).json({error:'小P配置或所选模型不可用，请刷新后重试。'});}
 // Older installed clients have no identifiers. They still use the same isolated,
 // stateless upstream; never synthesize a shared/default Hermes conversation.
 // Durable duplicate protection requires protocol v2. Partial metadata is invalid.
 const legacy=['conversationId','runId','turnId'].every(key=>req.body[key]===undefined);
 let owner='',conversationId='',turnId='';
 const userId=req.user!.id;
 if(running.has(userId))return res.status(429).json({error:'小P正在回复，请稍后重试'});
 try{owner=isolationOwner(req);if(!legacy){identifier(req.body?.runId);turnId=identifier(req.body?.turnId);conversationId=isolationStore().register(owner,identifier(req.body?.conversationId));isolationStore().begin(owner,conversationId,turnId,fingerprint(req.body));}}catch(e){return res.status(409).json({error:(e as Error).message});}
 running.add(userId);
 const controller=new AbortController(),timer=req.body.purpose==='intent'?undefined:setTimeout(()=>controller.abort(),AGENT_GENERATION_TIMEOUT_MS);
 res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 const privacy=xiaopPrivacy([req.headers.authorization||'',(req.headers.authorization||'').replace(/^Bearer /i,'')],{publicUrls:true});
 const send=(event:unknown)=>{if(!res.destroyed)res.write(`data: ${JSON.stringify(event)}\n\n`);};
 let thinking=privacy.stream(text=>send({type:'reasoning',text}));
 let visible=privacy.stream(text=>send({type:'delta',text}));
 res.set({'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});res.flushHeaders();
 const heartbeat=setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},15000);
 try{
  const invoke=async(history:unknown[])=>{const result=await meteredXiaopTurn({owner,userId,conversationId:conversationId||undefined,runId:legacy?undefined:req.body.runId,turnId:turnId||undefined,purpose:req.body.purpose==='intent'?'intent':req.body.purpose==='generation'?'generation':'gateway'},[history,tools,controller.signal,text=>visible.push(text),undefined,text=>thinking.push(text),progress=>send({type:'progress',...progress}),resolvedModel,req.body.purpose==='intent'?'none':req.body.reasoningEffort==='none'?'none':req.body.reasoningEffort==='low'?'low':undefined]);
   if(tools.length===1&&tools[0]?.function?.name==='present_document'&&!result.tool_calls.length)throw new HermesProtocolError('云端未返回所请求的文档，请重试','missing_document');
   return result;
  };
  const history=[{role:'system',content:XIAOP_PRIVACY_RULE},...messages];
  let result;
  try{result=await invoke(history);}catch(error){
   if(!(error instanceof HermesProtocolError)||controller.signal.aborted)throw error;
   console.info('[xiaop-gateway-repair]',JSON.stringify({traceId:res.locals.traceId,reason:error.reason}));
   send({type:'progress',stage:'retrying'});
   visible.discard();thinking.discard();
   visible=privacy.stream(text=>send({type:'delta',text}));thinking=privacy.stream(text=>send({type:'reasoning',text}));
   result=await invoke([...history,{role:'user',content:'上一次响应格式不完整，工具尚未执行。请完整重发本次结果。生成文档时严格使用文档专用传输格式：元数据放在 pm-document 中，原始 HTML 或 Markdown 放在 pm-document-content 中，正文不要转义为 JSON 字符串。其他工具使用完整 JSON 参数。不得省略结束标记。'}]);
  }
  visible.finish();thinking.finish();
  // Parse arguments before redaction to keep JSON escapes intact. No tools execute on the gateway.
  const clean={content:privacy.value(result.content),tool_calls:result.tool_calls.map(call=>({...call,function:{name:call.function.name,arguments:JSON.stringify(privacy.value(JSON.parse(call.function.arguments)))}}))};
  send({type:'result',result:clean});
 }catch(error){visible.discard();thinking.discard();const failure=xiaopFailure(error,controller.signal.aborted);const traceId=res.locals.traceId;console.warn('[xiaop-gateway]',JSON.stringify({traceId,code:failure.code,...(error instanceof HermesProtocolError?{reason:error.reason}:{})}));send({type:'error',code:failure.code,traceId,protocol:error instanceof HermesProtocolError});}
 finally{clearTimeout(timer);clearInterval(heartbeat);running.delete(userId);if(!legacy)isolationStore().finish(owner,turnId);res.end();}
});

return xiaopGatewayRouter;
}
export const xiaopGatewayRouter=createXiaopGatewayRouter();
