import {hermesTurn} from './hermesCloud.js';
import {isolationStore} from './xiaopIsolation.js';
import {XiaopUsageStore,parseTokenUsage,tokenWeight,type UsageIdentity} from './xiaopUsage.js';

/** Meter only where upstream is called. The desktop proxy must not create a second ledger. */
export async function meteredXiaopTurn(identity:UsageIdentity,args:Parameters<typeof hermesTurn>,store=new XiaopUsageStore(isolationStore().db)){
 const id=store.start(identity);let outputWeight=0,status:'success'|'error'|'aborted'='error';
 const [messages,tools,signal,onText,,onReasoning,onProgress]=args;
 const startedAt=Date.now(),seen=new Set<string>();
 // Timing only: never log prompts, content, credentials, or account identifiers.
 const trace=(stage:string)=>{if(seen.has(stage))return;seen.add(stage);console.info('[xiaop-stream-timing]',JSON.stringify({traceId:id.slice(0,8),purpose:identity.purpose,stage,elapsedMs:Date.now()-startedAt}));};
 trace('started');
 try{
  const result=await hermesTurn(messages,tools,signal,text=>{if(text)trace('first_visible_text');onText(text);},{
   request:(model,wire)=>store.request(identity.owner,id,model,Math.ceil(3+wire.reduce<number>((sum,m)=>sum+4+tokenWeight(JSON.stringify(m)),0))),
   output:text=>{if(text)trace('first_model_token');outputWeight+=tokenWeight(text);},
   usage:raw=>{const usage=parseTokenUsage(raw);if(usage)store.report(identity.owner,id,usage);},
  },text=>{if(text)trace('first_reasoning');onReasoning?.(text);},progress=>{trace(progress.stage);onProgress?.(progress);},args[7],args[8]);status='success';return result;
 }finally{trace(signal.aborted?'aborted':status);if(signal.aborted)status='aborted';store.finish(identity.owner,id,status,Math.ceil(outputWeight));}
}
