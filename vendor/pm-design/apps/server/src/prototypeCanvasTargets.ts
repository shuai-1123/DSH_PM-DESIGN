import type {ScopeBinding} from './scopeBindings.js';
export type CanvasTargetInput={title:string;agent:string;model?:string;scopeId?:string;surfaceId?:string;requestedId?:string;platform?:string;renderMode?:string};
/** Resolve only the current confirmed inventory; existing identities are never regenerated. */
export function resolveCanvasTargets(pages:CanvasTargetInput[],bindings:ScopeBinding[],actualIds:Set<string>){
 const used=new Set<string>(),titles=new Set<string>();
 return pages.map(page=>{
  if(!page||typeof page.title!=='string'||!page.title.trim()||page.title.length>100)throw Error('请填写有效的页面名称');
  const title=page.title.trim(),sameTitle=bindings.filter(b=>b.title===title);
  const bound=page.scopeId?bindings.find(b=>b.scopeId===page.scopeId):page.surfaceId?bindings.find(b=>b.surfaceId===page.surfaceId):sameTitle.length===1?sameTitle[0]:undefined;
  if(page.scopeId&&!bound||page.surfaceId&&(!actualIds.has(page.surfaceId)&&bound?.surfaceId!==page.surfaceId)||bound&&page.surfaceId&&bound.surfaceId!==page.surfaceId)throw Error('确认的页面绑定已失效，请重新确认影响范围');
  if(!bound&&sameTitle.length)throw Error('页面名称对应多个范围，请明确已有页面绑定');
  const surfaceId=bound?.surfaceId||page.surfaceId||page.requestedId,scopeId=bound?.scopeId;
  if(page.requestedId&&!bound&&(!/^page_[a-zA-Z0-9_-]{1,80}$/.test(page.requestedId)||actualIds.has(page.requestedId)))throw Error('新页面标识已占用，请重新确认范围');
  if(bound&&bound.surfaceKind&&bound.surfaceKind!=='screen')throw Error('弹窗和抽屉请保留在所属页面影响范围中');
  if(surfaceId&&used.has(surfaceId)||titles.has(title))throw Error('本次影响范围包含重复页面');
  if(surfaceId)used.add(surfaceId);titles.add(title);
  return {...page,title:bound?.title||title,surfaceId,scopeId,platform:bound?.platform||page.platform,existing:Boolean(surfaceId&&actualIds.has(surfaceId))};
 });
}
