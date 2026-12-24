import {parse,parseFragment} from 'parse5';
import {prototypeHtmlPayload} from '../../shared/prototypeHtmlPayload';
/** Import the delivered HTML verbatim. Ownership stays in explicit scope bindings;
 * no inferred wrappers, node IDs, script repair, style maps or filler controls. */
export function prepareImportedPrototype(source:string,_bindings:Array<{scopeId?:string|null;title?:string|null;surfaceId?:string|null}>=[]) {
 const content=prototypeHtmlPayload(source),doc=/<html\b|<!doctype/i.test(content)?parse(content):parseFragment(content);
 let surfaces=0;const visit=(n:any)=>{if(n.tagName&&(n.attrs?.some((a:any)=>a.name==='data-scope'||a.name==='data-pm-surface-kind')||['main','article','section'].includes(n.tagName)))surfaces++;if(!['script','style','template','textarea'].includes(n.tagName))for(const c of n.childNodes||[])visit(c);};visit(doc);
 return {content,report:{editable:true,surfaces,scopeRepairs:0,surfaceIdsAdded:0}};
}
