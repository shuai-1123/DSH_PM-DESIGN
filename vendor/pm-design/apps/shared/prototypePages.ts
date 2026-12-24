import {prototypeHtmlDocuments,writeHtmlDocuments} from './prototypeHtmlDocuments';
import {discoverPrototypeAutoPages,indexUnmarkedPrototypeSource} from './prototypeAutoPageIndex';
import {removeDynamicPrototypePages,removeDeletedStaticPageNavigation} from './prototypeDynamicPageDeletion';
import {parse,parseFragment} from 'parse5';
import {buildPrototypePageModel,ownedPrototypePageIds,type PageNode,type PrototypePageModel} from './prototypePageRules';
export {ownedPrototypePageIds} from './prototypePageRules';
export type {PrototypePage,PrototypePageModel} from './prototypePageRules';
const cache=new Map<string,PrototypePageModel>();
/** Read only: source offsets refer to exact original bytes, never serialize business HTML. */
export function parsePrototypePages(source:string):PrototypePageModel {
 source=String(source||'');const previous=cache.get(source);if(previous)return structuredClone(previous);
 const root:any=/(?:<!doctype\s+html|<html\b)/i.test(source)?parse(source,{sourceCodeLocationInfo:true}):parseFragment(source,{sourceCodeLocationInfo:true});
 const nodes:PageNode[]=[];
 const text=(node:any):string=>node.nodeName==='#text'?node.value||'':(node.childNodes||[]).map(text).join('');
 const visit=(n:any,parent:number,inNav:boolean)=>{const tag=String(n.tagName||'').toLowerCase();if(['script','style','template','textarea','title'].includes(tag))return;let index=parent;if(tag){index=nodes.length;const loc=n.sourceCodeLocation;nodes.push({tag,attrs:Object.fromEntries((n.attrs||[]).map((a:any)=>[a.name,a.value])),parent,start:loc?.startOffset??-1,end:loc?.endOffset??-1,text:/^h[1-4]$/.test(tag)||(n.attrs||[]).some((a:any)=>a.name==='class'&&/(?:^|\s)(?:modal|drawer)-title(?:\s|$)/.test(a.value))?text(n).replace(/\s+/g,' ').trim():undefined,inNav:inNav||tag==='nav'});}for(const child of n.childNodes||[])visit(child,index,inNav||tag==='nav');};visit(root,-1,false);
 const result=buildPrototypePageModel(nodes);
 const discovered=discoverPrototypeAutoPages(source);
 for(const entry of discovered){if(result.pages.some(page=>page.id===entry.id)){if(!entry.dynamic)continue;result.issues.push({code:'duplicate-page-id',id:entry.id});}const parent=discovered.find(p=>p.id===entry.parentId);result.pages.push({id:entry.id,kind:entry.kind||'screen',scope:parent?.title||entry.title,scopeId:'',title:entry.title,label:entry.title,platform:entry.platform,parentId:entry.parentId,embedded:false,root:!entry.parentId,shared:false,nodeIndex:-1,start:entry.ref.start,end:entry.ref.end,auto:entry});}
 result.pages.sort((a,b)=>a.start-b.start);
 if(source.length<=4_000_000){while(cache.size>=3)cache.delete(cache.keys().next().value!);cache.set(source,structuredClone(result));}
 return result;
}

export function removeOwnedPrototypePageCode(source:string,rootId:string,scopeId=''):{content:string;ownedIds:string[]} {
 const documents=prototypeHtmlDocuments(source);if(documents){const target=documents.find(d=>d.surfaceId===rootId||d.aliases?.includes(rootId));if(!target)throw Error('未找到待删除文档');const remaining=[target.surfaceId,...(target.aliases||[])].filter((id,i,ids)=>id!==rootId&&ids.indexOf(id)===i);return {content:writeHtmlDocuments(documents.flatMap(d=>d!==target?[d]:remaining.length?[{...d,surfaceId:remaining[0],aliases:remaining.slice(1)}]:[])),ownedIds:[rootId]};}
 const model=parsePrototypePages(source);const matches=model.pages.filter(p=>p.id===rootId);
 if(matches.length!==1)throw new Error(matches.length?'页面 ID 重复，不能确定删除目标':'未找到待删除页面');
 const rootPage=matches[0];if(rootPage.auto&&!rootPage.auto.dynamic){const stamped=indexUnmarkedPrototypeSource(source);if(stamped!==source)return removeOwnedPrototypePageCode(stamped,rootId,scopeId);}
 scopeId=scopeId||rootPage.scopeId;
 const ids=new Set(ownedPrototypePageIds(model,rootId,scopeId,true));
 if(rootPage.auto?.dynamic)return {content:removeDynamicPrototypePages(source,model.pages.filter(p=>ids.has(p.id)&&p.auto?.dynamic).map(p=>p.auto!)),ownedIds:[...ids]};
 const doc:any=parse(source,{sourceCodeLocationInfo:true});const nodes:any[]=[];
 const attr=(n:any,key:string)=>n.attrs?.find((a:any)=>a.name===key)?.value||'';
 const visit=(n:any)=>{if(n.tagName)nodes.push(n);if(!['script','style','template'].includes(n.tagName))for(const child of n.childNodes||[])visit(child);};visit(doc);
 const owned=new Set<any>();let changed=true;
 while(changed){changed=false;for(const n of nodes){if(owned.has(n))continue;const id=attr(n,'id'),explicit=attr(n,'data-scope-id');if(explicit&&scopeId&&explicit!==scopeId)continue;
  const owners=['data-pm-owner','data-pm-library-owner','data-pm-canvas-owner','data-parent-screen','data-host-screen'].map(k=>attr(n,k)).filter(Boolean);
  const shared=model.pages.some(p=>p.id===id&&p.shared);const nonOwnedPage=model.pages.some(p=>p.id===id)&&!ids.has(id);if(shared||nonOwnedPage)continue;
  if(ids.has(id)||scopeId&&explicit===scopeId||owned.has(n.parentNode)||owners.some(owner=>ids.has(owner))||id&&[...ids].some(owner=>[owner+'Overlay',owner+'Backdrop',owner+'-overlay',owner+'_overlay'].includes(id))){owned.add(n);if(id)ids.add(id);changed=true;}
 }}
 const edits=nodes.filter(n=>owned.has(n)&&!owned.has(n.parentNode)).map(n=>n.sourceCodeLocation).filter(Boolean).sort((a:any,b:any)=>b.startOffset-a.startOffset);
 let content=source;for(const loc of edits){
  // Independently scoped pages can be physically nested in legacy markup.
  // Preserve their exact source by lifting them out of the removed owner.
  const protectedPages=model.pages.filter(p=>p.id&&!ids.has(p.id)&&p.start>loc.startOffset&&p.end<=loc.endOffset);
  const preserved=protectedPages.filter(p=>!protectedPages.some(parent=>parent.start<p.start&&parent.end>=p.end)).map(p=>source.slice(p.start,p.end)).join('');
  content=content.slice(0,loc.startOffset)+preserved+content.slice(loc.endOffset);
 }
 content=removeDeletedStaticPageNavigation(content,[...ids],model.pages.find(p=>p.root&&p.kind==='screen'&&!ids.has(p.id))?.id);
 return {content,ownedIds:[...ids]};
}
