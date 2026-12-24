import {prepareChatAttachments} from './chatAttachments.js';
import {prototypeCanvasContext} from './prototypeCanvasContext.js';
import {buildPrototypePagePlanningPrompt,recognizePrototypePagePlan} from './prototypePagePlanner.js';
import {runMeteredAgent} from './runMeteredAgent.js';
import {resolveChatGenerationTimeoutMs} from './agents/runner.js';
/** Internal task inventory only: no user form, no prototype/content mutations. */
export async function contextPrototypePagePlan(input:{projectId:string;threadId:string;userId:string;message:string;agent:Parameters<typeof runMeteredAgent>[0]['agent'];model?:string;attachmentIds:string[];signal:AbortSignal;context?:unknown}){
 const prepared=await prepareChatAttachments({projectId:input.projectId,ids:input.attachmentIds,message:input.message,signal:input.signal});
 try{
  const context=prototypeCanvasContext(input.projectId,input.threadId,input.context);
  const prompt=buildPrototypePagePlanningPrompt(input.message,input.message,prepared.rows.map(row=>row.extractedText||'').join('\n\n'),context).replace('供用户编辑确认','供本轮内部绘制任务使用，不要求用户再次确认');
  return await recognizePrototypePagePlan({prompt,signal:input.signal,generate:async prompt=>{
   let output='',artifact='';
   for await(const event of runMeteredAgent({agent:input.agent,model:input.model,kind:'requirements',brief:'[pm-context-prototype-pages]',prompt,streamOnly:true,classifyOnly:true,fastEdit:true,hermesSessionId:null,imagePaths:prepared.imagePaths,signal:input.signal,timeoutMs:resolveChatGenerationTimeoutMs({agent:input.agent,directSourceWorkspace:false,hasImages:prepared.imagePaths.length>0})},input.userId)){
    if(event.type==='delta')output+=event.text;
    else if(event.type==='artifact')artifact=event.content;
    else if(event.type==='error')throw new Error(event.message);
   }
   return artifact.trim() ? [artifact] : [output].filter(Boolean);
  }});
 }finally{prepared.cleanup();}
}
