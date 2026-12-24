import {withToolRecoveryPrompt} from './toolRecoveryPrompt.js';
import type {ApiProviderId} from '../../../shared/apiProviders.js';
import type {DeepSeekEvent} from './deepseek.js';
import {createPrototypeFileExecutor,prototypeFileToolsForExecutionPlan} from './prototypeFileTools.js';
import {parseTokenUsage,type TokenUsage} from '../xiaopUsage.js';
export async function* runApiPrototypeFileSession(input:{root:string;allowPrd?:boolean;allowExecutionPlan?:boolean;prompt:string;provider:ApiProviderId;model:string;apiKey:string;baseUrl:string;parameters:Record<string,unknown>;signal?:AbortSignal;timeoutMs:number;fetchImpl:typeof fetch}):AsyncGenerator<DeepSeekEvent>{
 const signal=input.signal?AbortSignal.any([input.signal,AbortSignal.timeout(input.timeoutMs)]):AbortSignal.timeout(input.timeoutMs);
 const execute=createPrototypeFileExecutor(input.root,input.allowPrd,input.allowExecutionPlan);
 const prototypeFileTools=prototypeFileToolsForExecutionPlan(input.allowExecutionPlan);
 const messages:any[]=[{role:'user',content:withToolRecoveryPrompt(input.prompt)+(input.allowExecutionPlan?'\n先 read_file 读取 execution-plan.json，write_file 写入判断。只有 execute 才修改正式候选；升级或确认只写计划并结束。':'')+'\n\n【隔离文件工具执行】正式底稿已复制到本次隔离目录。先 read_file/search_file 读取 prototype.html 和 TASK.md，再优先用 batch_edit_file 一次提交同一文件的全部相关修改。表头、列宽、多条示例数据、渲染及新增编辑脚本应汇总到一个 edits 数组，不逐行请求模型往返；只有单点修改才用 replace_in_file，整份重写才用 write_file。工具返回 sha256，后续写入必须带当前 sha256。批量工具会返回每项 edits 的状态及新 sha256；先检查 failed，若有失败仅修正失败项，成功项不要重复提交；不要因为一项未命中就停止其余改动。唯一交付物是最终 prototype.html'+(input.allowPrd?' 和 PRD.md':'')+'，禁止在聊天中返回 HTML/artifact/operations，不能只描述计划。完成后将必要搜索/读取合并到一次工具调用回合核对，避免重复全文读取和逐字段自查，再用一句话总结；服务端负责验收和原样提交。'}];
 const started=Date.now();let total:TokenUsage|undefined;
 try{
  for(let round=0;round<32;round++){
   signal.throwIfAborted();
   const response=await input.fetchImpl(input.baseUrl+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+input.apiKey,'Content-Type':'application/json'},body:JSON.stringify({model:input.model,messages,tools:prototypeFileTools,tool_choice:'auto',stream:true,stream_options:{include_usage:true},...input.parameters}),signal});
   if(!response.ok)throw new Error('文件工具请求失败（HTTP '+response.status+'）');
   let text='',reasoning='',finish='',usage:TokenUsage|undefined;const calls=new Map<number,{id:string;type:'function';function:{name:string;arguments:string}}>();
   const consume=(data:any)=>{
    if(data.error)throw new Error(String(data.error.message||'模型接口执行失败'));
    if(data.usage)usage=parseTokenUsage(data.usage)||undefined;
    const choice=data.choices?.[0],delta=choice?.delta||choice?.message||{};finish=choice?.finish_reason||finish;
    text+=delta.content||'';reasoning+=delta.reasoning_content||'';
    for(const [position,fragment] of (delta.tool_calls||[]).entries()){
     const index=Number.isInteger(fragment.index)?fragment.index:position;
     const call=calls.get(index)||{id:'',type:'function' as const,function:{name:'',arguments:''}};
     if(fragment.id)call.id=fragment.id;if(fragment.function?.name)call.function.name+=fragment.function.name;if(fragment.function?.arguments)call.function.arguments+=fragment.function.arguments;calls.set(index,call);
    }
   };
   if(/text\/event-stream/i.test(response.headers.get('content-type')||'')){
    if(!response.body)throw new Error('模型返回空流');const reader=response.body.getReader(),decoder=new TextDecoder();let pending='';
    try{for(;;){signal.throwIfAborted();const {done,value}=await reader.read();pending+=decoder.decode(value||new Uint8Array(),{stream:!done});const lines=pending.split(/\r?\n/);pending=done?'':lines.pop()||'';for(const line of lines){if(!line.startsWith('data:'))continue;const raw=line.slice(5).trim();if(raw&&raw!=='[DONE]'){const start=reasoning.length;consume(JSON.parse(raw));if(reasoning.length>start)yield {type:'thinking',text:reasoning.slice(start)};}}if(done)break;}}
    finally{reader.releaseLock();}
   }else consume(await response.json());
   if(usage){const accumulated:any={};for(const key of ['input','output','total','cached','reasoning'] as const)accumulated[key]=total?.[key]==null&&usage[key]==null?null:(total?.[key]||0)+(usage[key]||0);total=accumulated;}
   if(!['stop','tool_calls','function_call'].includes(finish))throw new Error('模型文件工具响应未完整结束，请检查隔离候选');
   const toolCalls=[...calls.values()];
   if(!toolCalls.length){if(text.trim())yield {type:'delta',text};if(total)yield {type:'usage',usage:total,model:input.model};yield {type:'end',mode:input.provider};return;}
   if(toolCalls.some(call=>!call.id)||new Set(toolCalls.map(call=>call.id)).size!==toolCalls.length)throw new Error('模型工具调用标识无效');
   messages.push({role:'assistant',content:text||null,...(reasoning?{reasoning_content:reasoning}:{}),tool_calls:toolCalls});
   for(const call of toolCalls){
    signal.throwIfAborted();const at=Date.now(),title=call.function.name;
    yield {type:'tool',tool:{id:call.id,title,status:'running'}};
    let result:unknown,status:'completed'|'failed'='completed';try{result=execute(title,JSON.parse(call.function.arguments));}catch(error){status='failed';result={ok:false,error:error instanceof Error?error.message:String(error)};}
    messages.push({role:'tool',tool_call_id:call.id,content:JSON.stringify(result)});
    yield {type:'tool',tool:{id:call.id,title,status,durationMs:Date.now()-at}};
   }
   yield {type:'tick',elapsedSec:Math.round((Date.now()-started)/1000),message:'正在隔离源码中完成修改…'};
  }
  throw new Error('文件工具执行达到本轮上限，候选已保留，正式版本未修改');
 }catch(error){if(total)yield {type:'usage',usage:total,model:input.model};yield {type:'error',message:signal.aborted?'文件编辑已取消或达到时限':error instanceof Error?error.message:String(error)};yield {type:'end',mode:input.provider};}
}
