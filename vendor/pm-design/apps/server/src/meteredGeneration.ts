import type {GenerateEvent} from './agents/runner.js';
import {XiaopUsageStore,tokenWeight} from './xiaopUsage.js';
/** Each invocation (including repair) is a separate upstream attempt. */
export async function* meteredGeneration(input:{store:XiaopUsageStore;userId:string;runId:string;model:string;prompt:string;signal?:AbortSignal;generate:()=>AsyncIterable<GenerateEvent>}):AsyncGenerator<GenerateEvent>{
 const owner=input.userId;let id:string|undefined;let output=0;let status:'success'|'error'|'aborted'='error';let hadError=false;
 const record=(fn:()=>void)=>{try{fn();}catch{console.warn('[usage] generation telemetry could not be persisted');}};
 record(()=>{id=input.store.start({owner,userId:input.userId,runId:input.runId,purpose:'generation'});input.store.request(owner,id,input.model,Math.ceil(tokenWeight(input.prompt)));});
 try{for await(const event of input.generate()){
  if(event.type==='delta'||event.type==='thinking')output+=tokenWeight(event.text);
  if(event.type==='error')hadError=true;
  if(event.type==='usage'&&id)record(()=>{input.store.request(owner,id!,event.model,Math.ceil(tokenWeight(input.prompt)));input.store.report(owner,id!,event.usage);});
  yield event;
 }status=hadError?'error':'success';}
 finally{if(input.signal?.aborted)status='aborted';if(id)record(()=>input.store.finish(owner,id!,status,Math.ceil(output)));}
}
