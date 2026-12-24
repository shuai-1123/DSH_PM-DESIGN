import fs from 'node:fs';import path from 'node:path';
import {validatePrototypeSourceWorkspace,type PrototypeSourceWorkspace} from './prototypeWorkspace.js';
import {listPrototypeSurfacesDeep,validateCanonicalPrototypeEdit,validatePrototypeSafeUpdate} from './prototypeSafety.js';
import {interactionDocument,interactionAttr} from './prototypeInteractionTargets.js';
import {parseInteractionDecision,type InteractionDecision} from './prototypeInteractionPlan.js';
export type ExecutionImpactPlan={version:1;decision:'execute'|'needs_planning'|'needs_clarification';summary:string;targets:string[];readOnlyReferences:string[];dependencies:Array<{target:string;reason:string}>;changesBusinessRules:boolean;unresolvedQuestions:string[];checks:string[];interactions?:InteractionDecision};
const strings=(v:any,max=128):v is string[]=>Array.isArray(v)&&v.length<=max&&v.every(x=>typeof x==='string'&&x.trim()&&x.length<=4000)&&new Set(v).size===v.length;
export class ExecutionClarificationError extends Error{constructor(public questions:string[]){super('需要确认业务口径');this.name='ExecutionClarificationError';}}
export function parseExecutionImpactPlan(raw:string,w:PrototypeSourceWorkspace):ExecutionImpactPlan{
 if(Buffer.byteLength(raw)>65536)throw Error('执行计划超过大小限制');const p=JSON.parse(raw);
 if(p?.version!==1||!['execute','needs_planning','needs_clarification'].includes(p.decision)||typeof p.summary!=='string'||!p.summary.trim()||p.summary.length>4000||typeof p.changesBusinessRules!=='boolean'||!strings(p.targets)||!strings(p.readOnlyReferences)||!strings(p.unresolvedQuestions,32)||!strings(p.checks,64)||!Array.isArray(p.dependencies)||p.dependencies.length>128)throw Error('执行计划结构不完整');
 const surfaces=listPrototypeSurfacesDeep(w.baseHtml),known=new Set([...surfaces.map(s=>s.id).filter(Boolean),'PRD.md','TASK.md','prototype.html']);
 const allowed=new Set(w.allowedSurfaceIds.length?w.allowedSurfaceIds:surfaces.filter(s=>w.allowedScopes.includes(s.scope||'')).map(s=>s.id));
 const candidate=fs.readFileSync(w.sourcePath,'utf8'),candidateSurfaces=listPrototypeSurfacesDeep(candidate);
 let added=true;while(added){added=false;for(const item of candidateSurfaces){if(item.id&&!allowed.has(item.id)&&item.kind!=='screen'&&item.parentScreenId&&allowed.has(item.parentScreenId)&&w.allowedScopes.includes(item.scope||'')){allowed.add(item.id);added=true;}}}
 const surfaceIds=new Set(candidateSurfaces.map(x=>x.id));const doc=interactionDocument(candidate);
 const controlAllowed=(id:string)=>{for(let node=doc.byId.get(id);node;node=node.parentNode){const identity=interactionAttr(node,'id');if(surfaceIds.has(identity))return allowed.has(identity);}return false;};
 if(p.targets.some((id:string)=>!allowed.has(id))||p.readOnlyReferences.some((id:string)=>!known.has(id)))throw Error('执行计划超出授权目标或引用不存在');
 const reachable=new Set([...p.targets,...p.readOnlyReferences]);
 if(p.dependencies.some((d:any)=>!d||typeof d.target!=='string'||!reachable.has(d.target)||typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>4000))throw Error('执行计划依赖不明确');
 const interactions=p.interactions===undefined?undefined:parseInteractionDecision(p.interactions);
 if(p.interactions!==undefined&&!interactions)throw Error('执行计划交互结构无效');
 if(interactions){for(const item of [...interactions.required,...interactions.removals]){if(!item.surfaceId||!allowed.has(item.surfaceId))throw Error('交互计划超出授权');if('targetId' in item&&item.targetId&&!controlAllowed(item.targetId))throw Error('交互目标未授权');for(const setup of 'setup' in item?item.setup||[]:[])if(setup.surfaceId&&!allowed.has(setup.surfaceId))throw Error('交互前置操作未授权');}}
 if(p.decision==='execute'&&(!p.targets.length||!p.checks.length||p.unresolvedQuestions.length||p.changesBusinessRules||!interactions))throw Error('执行条件不满足，必须升级规划或确认口径');
 if(p.decision==='needs_clarification'&&!p.unresolvedQuestions.length)throw Error('业务确认缺少具体问题');
 return {...p,interactions};
}
export function readExecutionImpactPlan(w:PrototypeSourceWorkspace):ExecutionImpactPlan{
 const file=path.join(w.root,'execution-plan.json');const info=fs.lstatSync(file);if(info.isSymbolicLink()||!info.isFile()||info.size>65536)throw Error('执行计划文件无效');return parseExecutionImpactPlan(fs.readFileSync(file,'utf8'),w);
}
function restore(w:PrototypeSourceWorkspace,baseline:{source:string;prd:string}){for(const [file,value] of [[w.sourcePath,baseline.source],[w.prdPath,baseline.prd]]){const tmp=file+'.restore';fs.writeFileSync(tmp,value);fs.renameSync(tmp,file);}if(fs.existsSync(w.previewPath))fs.unlinkSync(w.previewPath);}
function assertImpactBoundaries(w:PrototypeSourceWorkspace){
 const candidate=fs.readFileSync(w.sourcePath,'utf8');const before=listPrototypeSurfacesDeep(w.baseHtml),after=listPrototypeSurfacesDeep(candidate);
  const allowed=new Set(w.allowedSurfaceIds.length?w.allowedSurfaceIds:before.filter(p=>w.allowedScopes.includes(p.scope||'')).map(p=>p.id));
  const masked=(surface:typeof before[number],all:typeof before)=>{let result=surface.html;const children=all.filter(p=>p.id&&allowed.has(p.id)&&p.start>surface.start&&p.start+p.html.length<=surface.start+surface.html.length).filter((p,_,xs)=>!xs.some(parent=>parent!==p&&parent.start<p.start&&parent.start+parent.html.length>=p.start+p.html.length));for(const child of children.sort((a,b)=>b.start-a.start)){const start=child.start-surface.start;result=result.slice(0,start)+'<!--authorized-->'+result.slice(start+child.html.length);}return result;};
  for(const locked of before.filter(p=>!allowed.has(p.id))){const current=after.filter(p=>p.id===locked.id);if(current.length!==1||masked(locked,before)!==masked(current[0],after))throw Error('未授权表面被修改：'+locked.id);}
  for(const added of after.filter(p=>!before.some(old=>old.id===p.id)))if(!added.parentScreenId||!allowed.has(added.parentScreenId)||!w.allowedScopes.includes(added.scope||''))throw Error('新增表面超出授权');
 return {candidate,before,after,allowed};
}
const attempted=new WeakSet<PrototypeSourceWorkspace>();
export function hasAttemptedImpactExecution(w:PrototypeSourceWorkspace):boolean{return attempted.has(w);}
/** AI owns interpretation and verification; the host validates actual file boundaries. */
export async function runImpactExecution<T>(input:{workspace:PrototypeSourceWorkspace;execute:(profile:'inline'|'legacy',feedback?:string)=>Promise<T>;signal?:AbortSignal;notify?:(message:string)=>void}):Promise<T>{
 const w=input.workspace;
 const baseline={source:fs.readFileSync(w.sourcePath,'utf8'),prd:fs.readFileSync(w.prdPath,'utf8')};
 attempted.add(w);
 let feedback:string|undefined;
 try{
  for(let attempt=0;attempt<=2;attempt++){
   input.signal?.throwIfAborted();
   const result=await input.execute('inline',feedback);
   input.signal?.throwIfAborted();
   try{
    if(w.autonomousEdit){
     const validation=validatePrototypeSourceWorkspace(w);
     if(!validation.ok)throw Error(validation.reason);
     if(!w.requirePrdUpdate&&fs.readFileSync(w.prdPath,'utf8')!==baseline.prd)throw Error('只读 PRD 被修改');
     return result;
    }
    const {candidate,after,allowed}=assertImpactBoundaries(w);
    const incoming=/<(?:html|head|body)\b/i.test(candidate)?candidate:after.filter(p=>p.id&&allowed.has(p.id)).filter((p,_,xs)=>!xs.some(parent=>parent!==p&&parent.start<p.start&&parent.start+parent.html.length>=p.start+p.html.length)).map(p=>p.html).join('\n');
    const safety=validateCanonicalPrototypeEdit(w.baseHtml,incoming,w.allowedScopes,w.userIntent,{targetSurfaceIds:w.allowedSurfaceIds,allowAuthorizedTargetChanges:true,allowDynamicDocument:true,editPlan:w.editPlan});
    const update=validatePrototypeSafeUpdate(w.baseHtml,candidate,{allowedScopes:w.allowedScopes,aiManagedStyles:true});
    if(!update.ok)throw Error('执行候选完整性检查失败：'+update.reasons.join('；'));
    if(!safety.ok)throw Error('执行候选范围检查失败：'+safety.reasons.join('；'));
    if(!w.requirePrdUpdate&&fs.readFileSync(w.prdPath,'utf8')!==baseline.prd)throw Error('只读 PRD 被修改');
    return result;
   }catch(error){
    input.signal?.throwIfAborted();
    if(attempt===2)throw error;
    const reason=error instanceof Error?error.message:String(error);
    feedback='【候选自动修正 '+(attempt+1)+'/2】上一轮候选尚未保存，检查发现：'+reason.slice(0,4000)+'。\n当前 prototype.html 和 PRD.md 保留上一轮隔离修改。先读取当前文件，只修复失败项，保留已完成的正确修改；结合原始任务和授权范围判断样式及依赖影响，自检后重新交付。若误改范围外内容或只读 PRD，应从正式底稿恢复对应部分，不扩大授权、不绕过检查。';
    const lockedId=reason.match(/未授权表面被修改：([^；\s]+)/)?.[1];
    const reference=lockedId?listPrototypeSurfacesDeep(w.baseHtml).find(surface=>surface.id===lockedId)?.html:reason.includes('只读 PRD 被修改')?baseline.prd:undefined;
    if(reference)feedback+='\n【正式底稿校对资料：仅恢复误改部分，不作为新任务】\n'+reference;
    input.notify?.('候选检查发现问题，正在自动修正（'+(attempt+1)+'/2）…');
   }
  }
  throw Error('候选自动修正未完成');
 }catch(error){restore(w,baseline);throw error;}
}
