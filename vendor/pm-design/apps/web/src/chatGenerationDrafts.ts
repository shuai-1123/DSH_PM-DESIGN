import {writeGenerationDraft,setGenerationDraftActive,type GenerationDraft} from './generationDrafts';
/** One ordered writer per run prevents a slow draft put from racing its save acknowledgement. */
export function createChatDraftRecorder(persist=writeGenerationDraft){
 const queues=new Map<string,Promise<void>>();
 const pending=new Map<string,GenerationDraft>();
 return (event:Record<string,unknown>,scope:{owner:string;projectId:string;runId:string})=>{
  if(!scope.owner||!scope.runId)return Promise.resolve();
  const kind=String(event.docType||'');
  const terminal=['end','error','delivery_failed'].includes(String(event.type));
  if(!terminal&&!['generation_draft','document_saved'].includes(String(event.type)))return Promise.resolve();
  const key=`${scope.owner}:${scope.projectId}:${scope.runId}`;
  const next=(queues.get(key)||Promise.resolve()).catch(()=>{}).then(async()=>{
   if(terminal){let failure:unknown;for(const type of ['prototype','requirements','prd']){
    const id=`${key}:${type}`,draft=pending.get(id);
    try{if(draft)await persist({...draft,status:'failed',error:String(event.message||'尚未收到保存确认，请核对正式版本')},id);}
    catch(error){failure=error;}finally{pending.delete(id);setGenerationDraftActive(id,false);}
   }if(failure)throw failure;return;}
   if(!['prototype','requirements','prd'].includes(kind))return;
   const id=`${key}:${kind}`;
   if(event.type==='document_saved'){pending.delete(id);try{await persist(null,id);}finally{setGenerationDraftActive(id,false);}return;}
   if(typeof event.content!=='string'||!event.content.trim())return;
   const draft:GenerationDraft={id,owner:scope.owner,projectId:scope.projectId,kind:kind as GenerationDraft['kind'],content:event.content,baseRevision:Number.isInteger(event.baseRevision)?Number(event.baseRevision):null,updatedAt:Date.now(),status:'saving',...(event.binding?{binding:event.binding as GenerationDraft['binding']}:{})};
   pending.set(id,draft);setGenerationDraftActive(id,true);try{await persist(draft,id);}catch(error){setGenerationDraftActive(id,false);throw error;}
  });
  queues.set(key,next);void next.finally(()=>{if(queues.get(key)===next)queues.delete(key);}).catch(()=>{});return next;
 };
}
export const recordChatGenerationDraft=createChatDraftRecorder();
