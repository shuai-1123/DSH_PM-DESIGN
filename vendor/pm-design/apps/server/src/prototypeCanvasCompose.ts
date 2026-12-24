import {parsePrototypePages} from '../../shared/prototypePages.js';
import {prototypeHtmlDocuments,writeHtmlDocuments,type PrototypeHtmlDocument} from '../../shared/prototypeHtmlDocuments.js';
import {prepareDirectHtmlPage} from './prototypeDirectHtmlPage.js';
/** Compatibility entrypoint: no CSS scoping, namespace checks or HTML rewriting. */
export function prepareCanvasPage(source:string,page:{surfaceId:string;scopeId:string;title:string;platform:string;id:string;legacyIds?:Set<string>}){return prepareDirectHtmlPage(source,page);}
function documents(source:string):PrototypeHtmlDocument[]{
 const existing=prototypeHtmlDocuments(source);if(existing)return existing;
 if(!source.trim())return [];
 const pages=parsePrototypePages(source).pages.filter(p=>p.kind==='screen'),first=pages[0];
 return [{id:first?.id||'document',surfaceId:first?.id||'document',aliases:pages.slice(1).map(p=>p.id),scopeId:first?.scopeId,title:first?.title,platform:first?.platform||'web',html:source}];
}
/** Independent HTML is stored separately; never append executable body fragments. */
export function composeCanvasPages(base:string,htmlDocuments:string[]){return writeHtmlDocuments([...documents(base),...htmlDocuments.flatMap(documents)]);}
export function composeCanvasMutation(base:string,pages:Array<{surfaceId:string;previousSurfaceId?:string;operation?:'create'|'modify';fragment:string}>){
 const entries=documents(base);
 for(const page of pages){const id=page.previousSurfaceId||page.surfaceId,index=entries.findIndex(d=>d.surfaceId===id||d.aliases?.includes(id));
  if(page.operation==='modify'){if(index<0)throw Error('待修改的文档已不存在：'+id);entries[index]={...entries[index],html:page.fragment};}
  else entries.push({id:page.surfaceId,surfaceId:page.surfaceId,html:page.fragment});
 }
 return writeHtmlDocuments(entries);
}
export function canvasLegacyPageIds(source:string,_surfaceId:string){return new Set(parsePrototypePages(source).pages.map(p=>p.id));}
/** Resumption reuses the whole accepted document, including its head dependencies. */
export function restoredCanvasPage(page:{html:string;fragment?:string}){if(!page.html.trim())throw Error('已完成页面缺少可恢复的内容');return {html:page.html,fragment:page.html};}
