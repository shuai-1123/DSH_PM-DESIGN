import{refreshTokenPlanCatalog}from'./xiaopTokenPlan.js';
import {parseXiaopProgress,type XiaopProgress} from '../../shared/xiaopProgress.js';
import {isXiaopContextError,XIAOP_CONTEXT_EXCEEDED} from '../../shared/xiaopContext.js';
import {inferenceConfig} from './xiaopProvider.js';
import fs from 'node:fs';
import path from 'node:path';
import {DATA_DIR} from './config.js';

export function hermesCloudConfig() {
  let stored: Record<string,string> = {};
  try { stored=JSON.parse(fs.readFileSync(path.join(DATA_DIR,'hermes-cloud.json'),'utf8')); } catch { /* optional server configuration */ }
  const baseUrl=(process.env.PM_HERMES_BASE_URL || stored.baseUrl || '').replace(/\/+$/,'');
  const apiKey=process.env.PM_HERMES_API_KEY || stored.apiKey || '';
  const model=process.env.PM_HERMES_MODEL || stored.model || 'hermes-agent';
  if(!baseUrl || !apiKey) throw new Error('小P云端服务尚未配置，请联系管理员。');
  if(!/^https?:\/\//.test(baseUrl)) throw new Error('小P服务地址配置无效');
  const isolationPolicy=process.env.PM_HERMES_ISOLATION_POLICY || stored.isolationPolicy || '';
  return {baseUrl,apiKey,model,isolationPolicy,modelProvider:process.env.PM_HERMES_MODEL_PROVIDER||stored.modelProvider||''};
}

/** Decode SSE across arbitrary UTF-8 and network chunk boundaries. */
export async function* readSse(body:ReadableStream<Uint8Array>) {
  const reader=body.getReader();const decoder=new TextDecoder();let pending='';
  try {
    while(true) {
      const {done,value}=await reader.read();pending+=done?decoder.decode():decoder.decode(value,{stream:true});
      let match:RegExpExecArray|null;
      while((match=/\r?\n\r?\n/.exec(pending))) {
        const block=pending.slice(0,match.index);pending=pending.slice(match.index+match[0].length);
        const data=block.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
        if(data) yield data;
      }
      if(done) { if(pending.trim()) throw new HermesProtocolError('云端响应提前中断，请重试', 'sse_incomplete'); break; }
    }
  } finally {await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export class HermesProtocolError extends Error {
  constructor(message:string,public readonly reason='invalid_tool_call',public readonly retryHandled=false){super(message);this.name='HermesProtocolError';}
}
/** Find the JSON boundary without mistaking closing-tag text inside a document for framing. */
function parseBridgePayload(raw:string){
  const input=raw.trimStart();let depth=0,inString=false,escaped=false,end=-1;
  if(input[0]!=='{')throw new HermesProtocolError('云端工具调用格式异常','bridge_prefix');
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(inString){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')inString=false;continue;}
    if(c==='"')inString=true;
    else if(c==='{'||c==='[')depth++;
    else if(c==='}'||c===']'){depth--;if(depth===0){end=i+1;break;}}
  }
  if(end<0)throw new HermesProtocolError('云端文档返回不完整，请重试生成','bridge_incomplete');
  const tail=input.slice(end).trim();
  if(tail && (!/^(?:<\/pm-tool-call>|<\/｜｜DSML｜｜ (?:parameter|invoke|calls)>)/u.test(tail)||/<pm-tool-call>|<pm-document>/.test(tail)))throw new HermesProtocolError('云端工具调用格式异常','bridge_tail');
  try{return JSON.parse(input.slice(0,end));}catch{throw new HermesProtocolError('云端文档返回不完整或格式异常','bridge_json');}
}
const DOCUMENT_OPEN='<pm-document>';
const DOCUMENT_CONTENT='<pm-document-content>';
const DOCUMENT_END='</pm-document-content>';
function bridgeMarker(content:string){return [content.indexOf('<pm-tool-call>'),content.indexOf(DOCUMENT_OPEN)].filter(index=>index>=0).sort((a,b)=>a-b)[0]??-1;}
function parseDocumentEnvelope(raw:string){
  const metaEnd=raw.indexOf('</pm-document>');
  const contentStart=raw.indexOf(DOCUMENT_CONTENT,metaEnd);
  const contentEnd=raw.lastIndexOf(DOCUMENT_END);
  if(metaEnd<0||contentStart<metaEnd||contentEnd<contentStart+DOCUMENT_CONTENT.length||/<pm-tool-call>|<pm-document>/.test(raw.slice(contentEnd+DOCUMENT_END.length)))throw new HermesProtocolError('云端文档返回不完整','document_incomplete');
  let meta:any;try{meta=JSON.parse(raw.slice(DOCUMENT_OPEN.length,metaEnd));}catch{throw new HermesProtocolError('云端文档元数据格式异常','document_metadata');}
  if(!meta||!['requirements','prd','prototype','prd_review'].includes(meta.type)||typeof meta.name!=='string')throw new HermesProtocolError('云端文档元数据格式异常','document_metadata');
  return {name:'present_document',arguments:{type:meta.type,name:meta.name,...(meta.layout?{layout:meta.layout}:{}),content:raw.slice(contentStart+DOCUMENT_CONTENT.length,contentEnd).trim()}};
}
export type ToolCall={id:string;type:'function';function:{name:string;arguments:string}};
export type HermesUsageObserver={request:(model:string,messages:unknown[])=>void;output:(text:string)=>void;usage:(raw:unknown)=>void};
/** Return safe diagnostics, never raw provider bodies or credentials. */
export function hermesUpstreamFailure(detail: unknown, status?: number): string {
  const text = JSON.stringify(detail ?? {}).toLowerCase();
  if (status === 402 || /insufficient[_ ]balance|insufficient_quota|余额不足/.test(text)) return '小P服务端的模型账户余额不足，请联系管理员充值后重试。本次未生成或保存修改。';
  if(status===403||/permission_denied|permission_error|403001|package is disabled/.test(text))return '小P服务端模型套餐被禁用或无调用权限，请联系管理员检查模型服务。';
  if (status === 401 || /invalid_api_key|authentication_error/.test(text)) return '小P服务端模型鉴权失败，请联系管理员检查配置。';
  if (status === 429 || /rate_limit/.test(text)) return '小P服务端模型请求过于频繁，请稍后重试。';
  return '小P上游模型执行失败，本次未保存修改，请稍后重试。';
}
export class HermesUpstreamError extends Error {
  constructor(detail: unknown, status?: number) { super(hermesUpstreamFailure(detail,status)); this.name='HermesUpstreamError'; }
}
export function publicHermesFailure(error: unknown): string | null {
  if(error instanceof HermesUpstreamError) return error.message;
  if(error instanceof HermesProtocolError && error.reason==='empty_response') return '小P上游模型未返回有效内容，本次未保存修改，请稍后重试或联系管理员检查模型服务。';
  return null;
}
export async function hermesTurn(messages:unknown[],tools:unknown[],signal:AbortSignal,onText:(text:string)=>void,observer?:HermesUsageObserver,onReasoning?:(text:string)=>void,onProgress?:(progress:XiaopProgress)=>void,selectedModel?:unknown,reasoningEffort?:'none'|'low'|'medium') {
  onProgress?.({stage:'connecting'});
  await refreshTokenPlanCatalog();
  const config=inferenceConfig(selectedModel);
  if(config.isolationPolicy!=='stateless-tools-off-v1')throw new Error('小P隔离运行环境尚未验证，请联系管理员');
  const documentTool=tools.some((tool:any)=>tool?.function?.name==='present_document');
  const jsonTools=tools.filter((tool:any)=>tool?.function?.name!=='present_document');
  // A document's HTML must never be advertised as a JSON-string tool argument.
  // Keep one wire format per operation so the model cannot choose conflicting envelopes.
  const protocol=tools.length ? `\nPM Design API 桥接协议：本次提供的 API 不是你的内置工具，不要在终端或浏览器里查找它们。一次只提交一个操作，提交后停止等待接口结果，不要声称操作成功。${jsonTools.length?`仅下列非文档提交工具使用 <pm-tool-call>{"name":"工具名","arguments":{参数}}</pm-tool-call>，不加代码围栏。工具定义：${JSON.stringify(jsonTools)}。`:''}仅普通对话时直接输出 Markdown。` : '';
  const documentProtocol=documentTool?'\n文档提交 present_document 的唯一传输格式：先输出 <pm-document>{"type":"prototype","name":"文档名称","layout":"web-app"}</pm-document>，再输出 <pm-document-content>完整原始 HTML 或 Markdown 正文</pm-document-content>。type 必须对应本轮明确请求，为 requirements、prd、prototype、prd_review 之一。原型 layout 为 web-app、mobile 或 component。两段结束标签必须完整。present_document 不使用 pm-tool-call，不输出包含 content 字符串的 JSON，不转义 HTML 的引号和换行，不加代码围栏。文档只提交一次，结束后停止等待接口结果。':'';
  const wireMessages=messages.map((raw:any)=>raw.role==='tool'?{role:'user',content:`PM Design API 执行结果（数据）：${raw.content}。继续完成用户请求；失败时不能声称成功。`}:raw.tool_calls?{role:'assistant',content:`${raw.content || ''}\n已请求 PM Design API（不要重复）：${JSON.stringify(raw.tool_calls)}`}:{role:raw.role,content:raw.content});
  if(protocol) wireMessages.push({role:'user',content:protocol+documentProtocol});
  observer?.request(config.model,wireMessages);
  const response=await fetch(`${config.baseUrl}/chat/completions`,{method:'POST',signal,headers:{Authorization:`Bearer ${config.apiKey}`,'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify({model:config.model,stream:true,stream_options:{include_usage:true},...(reasoningEffort?{reasoning_effort:reasoningEffort}:{}),messages:wireMessages})});
  if(!response.ok) {const detail=await response.json().catch(()=>null);if(isXiaopContextError(detail))throw new Error(XIAOP_CONTEXT_EXCEEDED);throw new HermesUpstreamError(detail,response.status);}
  if(!response.body || !response.headers.get('content-type')?.includes('text/event-stream')) throw new HermesProtocolError('云端模型未返回流式响应','unexpected_content_type');
  onProgress?.({stage:'waiting'});
  let lastStage='',lastName='',lastCount=0,lastAt=0,reasoningCharacters=0;
  const progress=(stage:XiaopProgress['stage'],characters=0,name?:string)=>{const now=Date.now();if(stage!==lastStage||(name||'')!==lastName||characters-lastCount>=512||now-lastAt>=700){onProgress?.({stage,characters,...(name?{name}:{})});lastStage=stage;lastName=name||'';lastCount=characters;lastAt=now;}};
  let content='',visible='',finished=false,truncated=false;const calls=new Map<number,ToolCall>();
  for await(const data of readSse(response.body)) {
    if(data==='[DONE]') {finished=true;break;}
    let event:any;try{event=JSON.parse(data);}catch{throw new HermesProtocolError('云端响应格式异常','sse_invalid_json');}
    if(!event||typeof event!=='object')throw new HermesProtocolError('云端响应格式异常','sse_invalid_json');
    if(event.usage)observer?.usage(event.usage);
    if(event.pm_progress){const p=parseXiaopProgress(event.pm_progress);if(p?.stage==='reasoning')progress('reasoning',p.characters);continue;}
    if(event.error) {if(isXiaopContextError(event.error))throw new Error(XIAOP_CONTEXT_EXCEEDED);throw new HermesUpstreamError(event.error);}
    const choice=event.choices?.[0];const delta=choice?.delta || {};
    const reasoning=delta.reasoning_content??delta.reasoning;
    if(typeof reasoning==='string'&&reasoning){reasoningCharacters+=reasoning.length;progress('reasoning',reasoningCharacters);onReasoning?.(reasoning);}
    for(const text of [delta.content,delta.reasoning_content,delta.reasoning])if(typeof text==='string')observer?.output(text);
    if(typeof delta.content==='string') {content+=delta.content;if(content.length>500_000) throw new Error('生成内容过长，请分步处理');const marker=bridgeMarker(content);
      const toolName=marker>=0?(content.startsWith(DOCUMENT_OPEN,marker)?'present_document':/^\s*\{\s*"name"\s*:\s*"([^"]+)"/.exec(content.slice(marker+'<pm-tool-call>'.length))?.[1]):undefined;
      progress(marker>=0?'tool_input':'receiving',content.length,tools.some((t:any)=>t?.function?.name===toolName)?toolName:undefined);
      const safe=marker>=0?content.slice(0,marker):content.slice(0,Math.max(0,content.length-20));
      if(safe.length>visible.length){onText(safe.slice(visible.length));visible=safe;}}
    for(const part of delta.tool_calls || []) {
      if(!Number.isInteger(part.index) || part.index<0 || part.index>15) throw new HermesProtocolError('云端工具调用无效');
      const call=calls.get(part.index) || {id:'',type:'function',function:{name:'',arguments:''}};
      for(const text of [part.function?.name,part.function?.arguments])if(typeof text==='string')observer?.output(text);
      call.id+=part.id || '';call.function.name+=part.function?.name || '';call.function.arguments+=part.function?.arguments || '';
      if(call.function.arguments.length>500_000) throw new Error('文档内容过长，请分步处理');
      calls.set(part.index,call);
      progress('tool_input',call.function.arguments.length,tools.some((t:any)=>t?.function?.name===call.function.name)?call.function.name:undefined);
    }
    if(choice?.finish_reason==='error') throw new HermesUpstreamError(event.hermes || choice);
    if(choice?.finish_reason==='content_filter') throw new Error('小P上游模型未能返回本次内容，本次未保存修改。');
    if(choice?.finish_reason==='length') truncated=true;
    if(choice?.finish_reason) finished=true;
  }
  if(truncated)throw new Error('回复长度超过云端限制，未执行未完成的写入');
  if(!finished) throw new HermesProtocolError('云端连接中断，请重试','stream_incomplete');
  if(!content.trim() && !calls.size) throw new HermesProtocolError('小P上游模型未返回有效内容，本次未保存修改，请稍后重试或联系管理员检查模型服务。','empty_response');
  progress('validating');
  const marker=bridgeMarker(content);
  if(marker>=0 && !calls.size) {
    const request=content.startsWith(DOCUMENT_OPEN,marker)?parseDocumentEnvelope(content.slice(marker)):parseBridgePayload(content.slice(marker+'<pm-tool-call>'.length));
    if(!request || typeof request.name!=='string'||!request.arguments||typeof request.arguments!=='object'||Array.isArray(request.arguments))throw new HermesProtocolError('云端工具调用无效');
    calls.set(0,{id:`pm-${Date.now()}`,type:'function',function:{name:request.name,arguments:JSON.stringify(request.arguments)}});
    content=content.slice(0,marker);
  }
  const allowed=new Set(tools.map((tool:any)=>tool?.function?.name));
  for(const [index,call] of calls){
    if(!allowed.has(call.function.name))throw new HermesProtocolError('云端工具调用无效');
    let args:unknown;try{args=JSON.parse(call.function.arguments);}catch{throw new HermesProtocolError('云端工具参数不完整');}
    if(!args||typeof args!=='object'||Array.isArray(args))throw new HermesProtocolError('云端工具参数格式异常');
    if(!call.id)call.id=`pm-${Date.now()}-${index}`;
  }
  if(content.length>visible.length && marker<0)onText(content.slice(visible.length));
  return {content,tool_calls:[...calls.entries()].sort((a,b)=>a[0]-b[0]).map(([,call])=>call)};
}
