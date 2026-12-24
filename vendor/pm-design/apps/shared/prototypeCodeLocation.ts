import {parse,parseFragment} from 'parse5';
import {discoverPrototypeAutoPages} from './prototypeAutoPageIndex';
export type PrototypeCodeLocation={status:'located';id:string;start:number;end:number;html:string;dynamic:boolean}|{status:'unresolved'|'ambiguous';id:string};
/** Exact code lookup for a confirmed identity. No class/tag/owner can veto the directory. */
export function locatePrototypePageCode(source:string,id:string):PrototypeCodeLocation{
 if(!id)return {status:'unresolved',id};
 const doc:any=/<html\b|<!doctype/i.test(source)?parse(source,{sourceCodeLocationInfo:true}):parseFragment(source,{sourceCodeLocationInfo:true});const hits:any[]=[];
 const visit=(n:any)=>{if(['script','style','template','textarea','title'].includes(n.tagName))return;if(n.attrs?.some((a:any)=>a.name==='id'&&a.value===id)&&n.sourceCodeLocation)hits.push(n.sourceCodeLocation);for(const c of n.childNodes||[])visit(c);};visit(doc);
 if(hits.length>1)return {status:'ambiguous',id};
 if(hits.length===1){const loc=hits[0];return {status:'located',id,start:loc.startOffset,end:loc.endOffset,html:source.slice(loc.startOffset,loc.endOffset),dynamic:false};}
 const dynamic=discoverPrototypeAutoPages(source).filter(p=>p.dynamic&&p.id===id);
 if(dynamic.length>1)return {status:'ambiguous',id};
 if(dynamic.length===1){const p=dynamic[0];return {status:'located',id,start:p.ref.start,end:p.ref.end,html:source,dynamic:true};}
 return {status:'unresolved',id};
}
/** A missing locator changes navigation precision, never availability of the saved document. */
export function prototypePreviewSelection(source:string,id:string){const location=locatePrototypePageCode(source,id);return {html:source,screenId:location.status==='located'?id:undefined,location};}
