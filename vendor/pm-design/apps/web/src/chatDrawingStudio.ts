import type {ChatNativeDrawing} from '../../shared/chatNativeDrawings';
import {validateDrawingSource} from '../../shared/drawings';
import type {ScopeBindingOverride} from './impactScope';
/** Add each chat output once. Existing studio edits always win on subsequent visits. */
export function chatDrawingStudioBindings(bindings:ScopeBindingOverride[],navOrder:string[],drawings:ChatNativeDrawing[],threadId:string,sourceFor:(drawing:ChatNativeDrawing)=>string){
 const next=[...bindings],nav=[...navOrder,...bindings.map(binding=>binding.scopeId).filter(id=>!navOrder.includes(id))];const pages=new Map<string,string>();
 for(const drawing of drawings){
  if(drawing.id.startsWith('streaming:'))continue;
  const assetKey='chat-drawing:'+threadId+':'+drawing.id;
  const existing=next.find(binding=>binding.assetKey===assetKey);
  if(existing){pages.set(drawing.id,existing.scopeId);continue;}
  let scopeId='page-chat-'+drawing.id.replace(/[^a-zA-Z0-9_-]/g,'-');
  for(let i=2;next.some(binding=>binding.scopeId===scopeId);i++)scopeId='page-chat-'+drawing.id.replace(/[^a-zA-Z0-9_-]/g,'-')+'-'+i;
  next.push({scopeId,title:drawing.title,manual:true,source:'manual',pageKind:drawing.kind,pageContent:validateDrawingSource(drawing.kind,sourceFor(drawing)),assetKey});
  nav.push(scopeId);pages.set(drawing.id,scopeId);
 }
 return {bindings:next,navOrder:nav,pages,changed:next.length!==bindings.length};
}
