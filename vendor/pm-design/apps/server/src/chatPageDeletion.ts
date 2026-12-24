import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import {removePrdImpactScopeModules,removePrdScopeSection} from './impactScopes.js';
import {isStudioDocumentPage} from '../../web/src/studioPages.ts';
import type {ScopeBinding} from './scopeBindings.js';

const clean=(text:string)=>text.replace(/[\s“”「」『』"'`，,。.!！?？]/g,'');
/** Whole-page commands only. A missing surface during ordinary editing remains an error. */
export function requestedDeletedPage(message:string,bindings:ScopeBinding[],scopeId?:string):ScopeBinding|undefined{
 const command=clean(message).replace(/^(?:请帮我|麻烦帮我|请你|帮我|麻烦|请)/,'');
 const match=command.match(/^(?:删除|移除|删掉|去掉)(.+)$/)||command.match(/^把(.+?)(?:删掉|删除|移除|去掉)$/);
 if(!match)return;
 const requested=match[1].replace(/(?:以及|并|及)?(?:对应|关联|它的|其)?影响范围(?:和|及)?(?:对应)?PRD(?:内容|章节)?$/i,'').replace(/(?:其他|其它)页面(?:保持不变|不动)$/,'');
 const candidates=bindings.filter(b=>!isStudioDocumentPage(b)&&b.title&&(
  [b.title,'页面'+b.title,'影响范围'+b.title,b.title+'页面'].map(clean).includes(requested)||
  b.scopeId===scopeId&&['当前页面','当前页','本页面','本页','这一页','此页','这个页面'].includes(requested)
 ));
 return candidates.length===1?candidates[0]:undefined;
}

/** Reconcile a validated full-file deletion with its persisted directory and PRD.
 * Identity comes from the saved binding; never rebind the removed page elsewhere. */
export function reconcileChatPageDeletion(input:{message:string;scopeId?:string;before:string;after:string;prd:string;directory:{bindings:ScopeBinding[];navOrder:string[]}}){
 const target=requestedDeletedPage(input.message,input.directory.bindings,input.scopeId);
 if(!target?.surfaceId)return null;
 const before=listPrototypeSurfacesDeep(input.before),after=listPrototypeSurfacesDeep(input.after);
 if(!before.some(s=>s.id===target.surfaceId)||after.some(s=>s.id===target.surfaceId))return null;
 if(input.directory.bindings.some(b=>b.scopeId!==target.scopeId&&b.surfaceId===target.surfaceId))throw Error('该原型页面由其他影响范围复用，不能删除整页');
 const owned=new Set([target.surfaceId]);
 for(let changed=true;changed;){changed=false;for(const s of before)if(s.id&&s.parentScreenId&&owned.has(s.parentScreenId)&&!owned.has(s.id)){owned.add(s.id);changed=true;}}
 const remaining=new Set(after.map(s=>s.id));
 // An explicit single-page command never authorizes collateral page loss.
 for(const s of before)if(s.id&&!owned.has(s.id)&&!remaining.has(s.id))throw Error('删除页面被阻止：其他页面或弹窗丢失（'+(s.scope||s.id)+'）');
 const removed=input.directory.bindings.filter(b=>b.scopeId===target.scopeId||Boolean(b.surfaceId&&owned.has(b.surfaceId)&&!remaining.has(b.surfaceId)));
 const ids=new Set(removed.map(b=>b.scopeId));
 let prd=input.prd;
 for(const b of removed){
  const duplicate=input.directory.bindings.some(other=>other.scopeId!==b.scopeId&&other.title===b.title);
  if(duplicate)throw Error('删除页面的 PRD 标题存在重名，请先确认对应章节');
  const titles=[b.prdTitle||'',b.title||''].filter(Boolean);
  prd=removePrdScopeSection(removePrdImpactScopeModules(prd,titles).content,b.scopeId,titles).content;
 }
 return {bindings:input.directory.bindings.filter(b=>!ids.has(b.scopeId)),navOrder:input.directory.navOrder.filter(id=>!ids.has(id)),prd,deletedScopeIds:[...ids],deletedSurfaceIds:[...owned].filter(id=>!remaining.has(id))};
}
