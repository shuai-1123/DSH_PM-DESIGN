import {parsePrototypeSurfaces,type ScopeBindingOverride} from './impactScope';
import {isStudioDocumentPage} from './studioPages';
export type ChatPrototypeDirectory={revision?:number;bindings:ScopeBindingOverride[];navOrder?:string[]};
/** A saved directory defines the choices; HTML only provides their preview content. */
export function chatPrototypeDirectory(html:string,directory?:ChatPrototypeDirectory){
 if(directory){
  const rank=new Map((directory.navOrder||[]).map((id,index)=>[id,index]));
  return directory.bindings.filter(binding=>binding.scopeId&&binding.title&&!isStudioDocumentPage(binding)).slice().sort((a,b)=>(rank.get(a.scopeId)??Number.MAX_SAFE_INTEGER)-(rank.get(b.scopeId)??Number.MAX_SAFE_INTEGER)).map(binding=>{
   const overlay=binding.surfaceKind==='modal'||binding.surfaceKind==='drawer';
   return {id:binding.scopeId,title:binding.title!,screenId:(overlay?binding.parentScreenId:binding.surfaceId)||'',overlayId:overlay?binding.surfaceId||'':'',platform:binding.platform||null};
  });
 }
 return parsePrototypeSurfaces(html).filter(page=>page.kind==='screen'&&page.id&&!page.parentScreenId).map(page=>({id:page.id!,title:page.title,screenId:page.id!,overlayId:'',platform:page.platform||null}));
}

export type ChatPrototypeFocus={scopeId:string;surfaceId:string;title:string};

/** Old snapshots predate directory snapshots. Never apply a newer page binding
 * to a historical HTML that did not contain that page yet. Read-only filtering. */
export function historicalPrototypeBindings(html:string,bindings:ScopeBindingOverride[]):ScopeBindingOverride[]{
 const ids=new Set(parsePrototypeSurfaces(html).map(surface=>surface.id).filter(Boolean));
 return bindings.filter(binding=>isStudioDocumentPage(binding)||Boolean(binding.surfaceId&&ids.has(binding.surfaceId)));
}
