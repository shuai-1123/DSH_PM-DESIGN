import {parseComponentsPrototypeSpec,compileComponentsPrototype,type ComponentsPrototypePage} from '../../web/src/compileComponentsPrototype.ts';
import {runValidatedPrototypeGeneration} from './prototypeGenerationRetry.js';
import type {GenerateEvent} from './agents/runner.js';
/** Independent JSON pages share one local compiler; arbitrary HTML scripts are never merged in parallel. */
export async function parallelComponentGeneration(input:{scopes:string[];promptFor:(scope:string)=>string;generate:(prompt:string,timeout:number)=>AsyncIterable<GenerateEvent>;timeoutMs:number;signal?:AbortSignal;cacheFor?:(scope:string)=>Parameters<typeof runValidatedPrototypeGeneration>[0]['cache'];onProgress:(scope:string,message:string)=>void}):Promise<string>{
 if(input.scopes.length>16)throw Error('每批最多生成 16 个页面，请分批生成');
 const scopes=[...new Set(input.scopes)],pages=new Map<string,ComponentsPrototypePage[]>(),failures:string[]=[];
 const deadline=Date.now()+input.timeoutMs;let cursor=0;
 async function worker(){while(cursor<scopes.length){input.signal?.throwIfAborted();const scope=scopes[cursor++];if(Date.now()>=deadline){failures.push(scope+'：达到本批生成时限，尚未启动');continue;}try{
  input.onProgress(scope,'正在生成');let last=0;
  const accepted=await runValidatedPrototypeGeneration({prompt:input.promptFor(scope),timeoutMs:Math.max(1,deadline-Date.now()),signal:input.signal,generate:input.generate,cache:input.cacheFor?.(scope),
   onEvent:event=>{if(Date.now()-last>1500){last=Date.now();input.onProgress(scope,event.type==='tick'&&event.message?event.message:'正在接收模型输出');}},
   onRetry:reason=>input.onProgress(scope,'修复一次：'+reason),
   validate:content=>{const spec=parseComponentsPrototypeSpec(content);if(!spec?.pages.length)throw Error('缺少 pages/blocks 页面结构');
    if(!spec.pages.some(p=>p.title===scope&&!p.embedded))throw Error('缺少目标页面：'+scope);
    if(spec.pages.some(p=>p.title!==scope&&p.parentTitle!==scope))throw Error('返回了未授权的其它页面');
    compileComponentsPrototype(spec);return JSON.stringify(spec);
   }});
  pages.set(scope,parseComponentsPrototypeSpec(accepted)!.pages);input.onProgress(scope,'已完成并缓存，等待统一验收');
 }catch(error){if(input.signal?.aborted)throw error;failures.push(`${scope}：${error instanceof Error?error.message:String(error)}`);input.onProgress(scope,'失败，可只重试未完成页面');}}}
 await Promise.all(Array.from({length:Math.min(2,scopes.length)},worker));
 if(failures.length)throw Error('部分页面生成失败；已完成页面保留在同版本缓存中，再次生成将仅补齐未完成页面。'+failures.join('；'));
 return JSON.stringify({pages:scopes.flatMap(scope=>pages.get(scope)||[])});
}
