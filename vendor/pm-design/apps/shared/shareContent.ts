/** Shared by the hosted viewer and the workbench share route. Keep the entry
 * gate aligned so document-only designs can reach the shared page renderer. */
export function hasShareDisplayContent(documents:{requirements?:{content?:string};prd?:{content?:string};prototype?:{content?:string}}|undefined,bindings:Array<{pageKind?:string|null;pageContent?:string|null;assetKey?:string|null}>|undefined):boolean{
 if([documents?.requirements?.content,documents?.prd?.content,documents?.prototype?.content].some(content=>String(content||'').trim()))return true;
 return (bindings||[]).some(binding=>{
  if(!['background','flowchart','mindmap','board'].includes(binding.pageKind||''))return false;
  return Boolean(String(binding.pageContent||'').trim())||binding.pageKind==='background'&&binding.assetKey==='requirements';
 });
}
