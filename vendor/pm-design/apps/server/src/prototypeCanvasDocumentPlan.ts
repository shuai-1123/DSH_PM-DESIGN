import {prototypeHtmlDocuments,documentForSurface,type PrototypeHtmlDocument} from '../../shared/prototypeHtmlDocuments.js';
import {parsePrototypePages} from '../../shared/prototypePages.js';
import type {CanvasPage} from '../../shared/prototypeCanvas.js';
export function canvasSourceDocuments(source:string):PrototypeHtmlDocument[]{
 const documents=prototypeHtmlDocuments(source);if(documents)return documents;
 if(!source.trim())return [];
 const roots=parsePrototypePages(source).pages.filter(p=>p.kind==='screen');
 return [{id:'existing-html',surfaceId:roots[0]?.id||'existing-html',aliases:roots.slice(1).map(p=>p.id).filter(Boolean),title:roots[0]?.title,html:source}];
}
export function attachNewPagesToExistingHtml(pages:CanvasPage[],source:string,focusSurfaceId?:string,independentDocument=false){
 if(independentDocument)return pages;
 const documents=canvasSourceDocuments(source),current=documentForSurface(documents,focusSurfaceId);if(!current)return pages;
 const supports=(document:PrototypeHtmlDocument,platform:string)=>{
  const roots=parsePrototypePages(document.html).pages.filter(page=>page.kind==='screen');
  return roots.length?roots.some(page=>(page.platform||document.platform||'web')===platform):(document.platform||'web')===platform;
 };
 return pages.map(page=>{
  if(page.operation==='modify')return page;
  const target=supports(current,page.platform)?current:documents.find(document=>supports(document,page.platform));
  // A different platform starts a complete document instead of inheriting a Web shell.
  if(!target){const {sourceDocumentId:_,...independent}=page;return independent;}
  return {...page,sourceDocumentId:target.id};
 });
}
export function commitCanvasHtmlDocuments(source:string,pages:CanvasPage[],results:Map<string,{html:string}>){
 const documents=canvasSourceDocuments(source).map(d=>({...d,aliases:[...(d.aliases||[])]}));
 const documentTimes=new Map<string,number>();
 for(const page of pages){
  const index=page.sourceDocumentId?documents.findIndex(d=>d.id===page.sourceDocumentId):page.operation==='modify'?documents.findIndex(d=>d.surfaceId===(page.previousSurfaceId||page.surfaceId)||d.aliases?.includes(page.previousSurfaceId||page.surfaceId)):-1;
  const html=results.get(page.id)?.html;if(html===undefined)throw Error('页面交付缺失');
  if(index>=0){const doc=documents[index],time=page.endedAt||0,latest=!page.sourceDocumentId||time>=(documentTimes.get(doc.id)??-1);if(latest)documentTimes.set(doc.id,time);documents[index]={...doc,html:latest?html:doc.html,...(page.sourceDocumentId?{aliases:[...new Set([...(doc.aliases||[]),page.surfaceId])].filter(id=>id!==doc.surfaceId)}:{})};}
  else if(page.sourceDocumentId)throw Error('已有原型文档已不存在，请刷新后重试');
  else documents.push({id:page.id,surfaceId:page.surfaceId,aliases:[],scopeId:page.scopeId,title:page.title,platform:page.platform,html});
 }
 return documents;
}

/** Current complete HTML is delivered once through prototype.html, not repeated
 * inside shared context as well as every page task. Other documents stay intact. */
export function canvasPrototypeReference(source:string,revision:number,independentDocument=false){
 return source.trim()&&!independentDocument?{revision,source:'当前工作目录 prototype.html 包含本次修改的完整 HTML',documents:canvasSourceDocuments(source).map(({id,surfaceId,aliases,title})=>({id,surfaceId,aliases,title}))}:{revision,content:source};
}
