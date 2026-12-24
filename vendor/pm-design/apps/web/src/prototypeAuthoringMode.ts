import {parseFragment} from 'parse5';
export type PrototypeAuthoringMode = 'ai'|'manual';
function roots(source:string):any[]{
 const fragment:any=parseFragment(source);return (fragment.childNodes||[]).filter((node:any)=>node.tagName&&!['style','script','template','meta','link','title'].includes(node.tagName));
}
export function hasPrototypeSurface(source:string):boolean{return roots(String(source||'')).length>0;}
/** Only an explicit marker on the surface root opts into system rendering.
 * A system table embedded in an AI page never changes its surrounding authoring mode. */
export function resolvePrototypeAuthoringMode(source:string,preferredMode?:PrototypeAuthoringMode|null,surfaceId?:string):PrototypeAuthoringMode{
 if(preferredMode!=='manual')return 'ai'; // Only an explicit manual binding may enable component hydration.
 const elements=roots(String(source||''));
 if(surfaceId){let match:any;const visit=(node:any)=>{if(node.attrs?.some((attr:any)=>attr.name==='id'&&attr.value===surfaceId))match=node;for(const child of node.childNodes||[])visit(child);};elements.forEach(visit);return match?.attrs?.some((attr:any)=>attr.name==='data-pm-builder'&&attr.value==='1')?'manual':'ai';}
 if(!elements.length)return preferredMode==='manual'?'manual':'ai';
 return elements.length===1&&elements[0].attrs?.some((attr:any)=>attr.name==='data-pm-builder'&&attr.value==='1')?'manual':'ai';
}
