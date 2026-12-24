import type {NaturalDocumentTask} from './naturalDocumentTask.js';
import type {ChangeScopePlan} from './changeScopeForm.js';
export type FreeChatScopeCandidate={scopeId:string;title:string;surfaceId?:string|null};
/** AI selects identities; the host checks membership and constructs the internal plan. */
export function freeChatModificationPlan(task:NaturalDocumentTask,message:string,candidates:FreeChatScopeCandidate[],autonomous=false):ChangeScopePlan|null {
 if(autonomous&&['generate','modify'].includes(task.action)&&task.documents.length&&task.documents.every(kind=>kind==='prd'||kind==='prototype')){
  const selected=candidates.filter(candidate=>task.scopeIds?.includes(candidate.scopeId));
  return {scopes:[...new Set(selected.map(candidate=>candidate.title))],prototypeSurfaceIds:[],changeTarget:task.documents.includes('prd')&&task.documents.includes('prototype')?'both':task.documents.includes('prd')?'prd_only':'prototype_only',generationMode:'free',userIntent:message};
 }
 if(!['generate','modify'].includes(task.action)||task.documents.length!==1||!['prd','prototype'].includes(task.documents[0]))return null;
 if(!task.scopeIds?.length)return null;
 const selected=task.scopeIds.map(id=>candidates.find(c=>c.scopeId===id));
 if(selected.some(c=>!c)||new Set(task.scopeIds).size!==task.scopeIds.length)return null;
 const scopes=[...new Set(selected.map(c=>c!.title))];
 return {scopes,prototypeSurfaceIds:task.documents[0]==='prototype'?selected.map(c=>c!.surfaceId).filter((id):id is string=>Boolean(id)):[],changeTarget:task.documents[0]==='prd'?'prd_only':'prototype_only',generationMode:'free',userIntent:message+'\n【自由对话修改】根据完整对话和当前文档直接完成本轮修改，自行判断实现步骤。不要求填写修改表单，不输出 question-form；必要信息缺失时用普通对话询问，不编造业务口径。'};
}
