import {parse} from 'parse5';
/** Storage metadata is outside the authored documents. Never execute the container. */
export type PrototypeHtmlDocument={id:string;html:string;surfaceId:string;scopeId?:string;title?:string;platform?:string;aliases?:string[]};
const documentCache=new Map<string,PrototypeHtmlDocument[]|null>();
const marker=/<script\b[^>]*data-pm-html-documents="1"[^>]*>([\s\S]*?)<\/script>/i;
/** Recover nested transport envelopes; deeper authored leaves win over stale outer copies. */
function flattenHtmlDocuments(documents:PrototypeHtmlDocument[],depth=0):PrototypeHtmlDocument[]{
 if(depth>16)throw Error('原型文档容器嵌套过深');
 const found=new Map<string,{doc:PrototypeHtmlDocument;depth:number}>();
 function add(doc:PrototypeHtmlDocument,level:number){
  if(level>16)throw Error('原型文档容器嵌套过深');
  const match=doc.html.match(marker);let nested:PrototypeHtmlDocument[]|undefined;
  if(match){try{const value=JSON.parse(match[1]);if(value.version===1&&Array.isArray(value.documents)&&value.documents.every((d:any)=>typeof d.id==='string'&&typeof d.html==='string'))nested=value.documents;}catch{/* Keep authored HTML if not a valid transport envelope. */}}
  if(nested){for(const child of nested)add(child,level+1);return;}
  const previous=found.get(doc.id);if(!previous||level>previous.depth)found.set(doc.id,{doc,depth:level});
 }
 for(const doc of documents)add(doc,depth);return [...found.values()].map(item=>item.doc);
}
export function readHtmlDocuments(source:string):PrototypeHtmlDocument[]|null{
 const match=source.match(marker);if(!match)return null;
 try{const value=JSON.parse(match[1]);return value.version===1&&Array.isArray(value.documents)&&value.documents.every((d:any)=>typeof d.id==='string'&&typeof d.html==='string')?flattenHtmlDocuments(value.documents):null;}catch{return null;}
}
export function writeHtmlDocuments(documents:PrototypeHtmlDocument[]):string{
 documents=flattenHtmlDocuments(documents);
 const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 const index=documents.flatMap(document=>{
  const ids=[...new Set([document.surfaceId,...(document.aliases||[])])];
  const wanted=new Set(ids);
  const matches=new Map<string,Record<string,string>[]>();
  const visit=(node:any)=>{
   if(['script','style','template'].includes(node.tagName))return;
   const attrs=Object.fromEntries((node.attrs||[]).map(({name,value}:any)=>[name,value])) as Record<string,string>;
   if(wanted.has(attrs.id))matches.set(attrs.id,[...(matches.get(attrs.id)||[]),attrs]);
   for(const child of node.childNodes||[])visit(child);
  };
  visit(parse(document.html));
  return ids.map(surfaceId=>{
   const roots=matches.get(surfaceId);
   const root=roots?.length===1?roots[0]:undefined;
   const authoredPlatform=root?.['data-pm-platform']||root?.['data-platform'];
   const platform=authoredPlatform==='web'||authoredPlatform==='mobile'?authoredPlatform:document.platform||'web';
   const scopeId=root?.['data-scope-id']||document.scopeId||'';
   const title=root?.['data-scope']||root?.['data-title']||document.title||surfaceId;
   return `<section id="${escape(surfaceId)}" data-scope-id="${escape(scopeId)}" data-scope="${escape(title)}" data-pm-platform="${escape(platform)}" data-pm-surface-kind="screen"></section>`;
  });
 }).join('');
 return '<!doctype html><html><head><meta charset="utf-8"></head><body>'+index+'<script type="application/json" data-pm-html-documents="1">'+JSON.stringify({version:1,documents}).replace(/</g,'\\u003c')+'</script></body></html>';
}
export function documentForSurface(documents:PrototypeHtmlDocument[],surfaceId?:string){return documents.find(d=>d.surfaceId===surfaceId||d.aliases?.includes(surfaceId||''))||documents[0];}
/** Decode only the explicit boundaries written by the former document composer.
 * This is a storage migration, never an analysis of authored scripts or CSS. */
export function legacyHtmlDocuments(source:string):PrototypeHtmlDocument[]|null{
 if(!source.includes('data-pm-canvas-context'))return null;
 const doc:any=parse(source,{sourceCodeLocationInfo:true}),nodes:any[]=[];
 const attr=(n:any,k:string)=>n?.attrs?.find((a:any)=>a.name===k)?.value;
 const walk=(n:any)=>{nodes.push(n);if(!['script','style','template'].includes(n.tagName))for(const c of n.childNodes||[])walk(c);};walk(doc);
 const screen=(n:any)=>{const classes=(attr(n,'class')||'').split(/\s+/);return Boolean(attr(n,'id'))&&n.tagName!=='dialog'&&!['dialog','alertdialog'].includes(attr(n,'role'))&&!['modal','drawer'].includes(attr(n,'data-pm-surface-kind'))&&!classes.some((c:string)=>['modal','drawer','modal-overlay','drawer-overlay'].includes(c))&&Boolean(attr(n,'data-scope')||attr(n,'data-pm-surface-kind')==='screen'||classes.includes('screen'));};
 const body=nodes.find(n=>n.tagName==='body');if(!body?.sourceCodeLocation?.startTag)return null;
 const contexts=nodes.filter(n=>attr(n,'data-pm-canvas-context')&&n.sourceCodeLocation).sort((a,b)=>a.sourceCodeLocation.startOffset-b.sourceCodeLocation.startOffset);
 const output:PrototypeHtmlDocument[]=[];let start=body.sourceCodeLocation.startTag.endOffset;
 for(const n of contexts){try{
  const id=attr(n,'data-pm-canvas-context'),context=JSON.parse(n.childNodes.map((c:any)=>c.value||'').join(''));
  const end=n.sourceCodeLocation.startOffset;
  const owned=nodes.filter(x=>x.sourceCodeLocation&&(attr(x,'data-pm-canvas-owner')===id||attr(x,'data-pm-owner')===id||attr(x,'id')===id)).map(x=>x.sourceCodeLocation.startOffset).filter(offset=>offset>=start&&offset<end);
  const fragmentStart=owned.length?Math.min(...owned):start;
  // Older projects appended their first independent document after an existing
  // whole HTML. Explicit owner markers delimit that append; the preceding HTML
  // remains its own complete document, with all original head dependencies.
  if(!output.length&&fragmentStart>start&&nodes.some(x=>x.sourceCodeLocation?.startOffset>=start&&x.sourceCodeLocation?.endOffset<=fragmentStart&&x.tagName&&!['script','style','meta','link'].includes(x.tagName))){
   const htmlNode=nodes.find(x=>x.tagName==='html'),headNode=nodes.find(x=>x.tagName==='head');
   const opening=(x:any,fallback:string)=>x?.sourceCodeLocation?.startTag?source.slice(x.sourceCodeLocation.startTag.startOffset,x.sourceCodeLocation.startTag.endOffset):fallback;
   const head=headNode?.sourceCodeLocation?source.slice(headNode.sourceCodeLocation.startOffset,headNode.sourceCodeLocation.endOffset):'<head></head>';
   const pageNodes=nodes.filter(x=>x.sourceCodeLocation?.startOffset>=start&&x.sourceCodeLocation?.endOffset<=fragmentStart&&screen(x));
   const primary=pageNodes[0],ids=pageNodes.map(x=>attr(x,'id'));
   output.push({id:'legacy-base',surfaceId:ids[0]||'legacy-base',aliases:ids.slice(1),title:attr(primary,'data-scope'),html:'<!doctype html>'+opening(htmlNode,'<html>')+head+opening(body,'<body>')+source.slice(start,fragmentStart)+'</body></html>'});
   start=fragmentStart;
  }
  let fragment=source.slice(start,end);
  const resources=nodes.filter(x=>attr(x,'data-pm-canvas-owner')===id&&attr(x,'data-pm-canvas-head-index')!==undefined&&x.sourceCodeLocation);
  const head=context.headParts?.map((part:any)=>typeof part.markup==='string'?part.markup:(()=>{const node=resources.find(x=>Number(attr(x,'data-pm-canvas-head-index'))===part.resource);return node?source.slice(node.sourceCodeLocation.startOffset,node.sourceCodeLocation.endOffset):'';})()).join('')||'';
  for(const resource of resources.slice().sort((a,b)=>b.sourceCodeLocation.startOffset-a.sourceCodeLocation.startOffset)){const loc=resource.sourceCodeLocation;if(loc.startOffset>=start&&loc.endOffset<=end)fragment=fragment.slice(0,loc.startOffset-start)+fragment.slice(loc.endOffset-start);}
  const root=nodes.find(x=>attr(x,'id')===id);
  const aliases=nodes.filter(x=>x.sourceCodeLocation?.startOffset>=start&&x.sourceCodeLocation?.endOffset<=end&&attr(x,'id')!==id&&screen(x)).map(x=>attr(x,'id')).filter(Boolean);
  output.push({id,surfaceId:id,aliases,scopeId:attr(root,'data-scope-id'),title:attr(root,'data-scope'),platform:attr(root,'data-pm-platform'),html:'<!doctype html>'+(context.html||'<html>')+(context.head||'<head>')+head+'</head>'+(context.body||'<body>')+fragment+'</body></html>'});
  start=n.sourceCodeLocation.endOffset;
 }catch{return null;}}
 return output.length?output:null;
}
export function prototypeHtmlDocuments(source:string):PrototypeHtmlDocument[]|null{if(documentCache.has(source))return documentCache.get(source)!;const value=readHtmlDocuments(source)||legacyHtmlDocuments(source);while(documentCache.size>=3)documentCache.delete(documentCache.keys().next().value!);documentCache.set(source,value);return value;}
export function resolveHtmlDocument(source:string,surfaceId?:string):string{const docs=prototypeHtmlDocuments(source);return docs?documentForSurface(docs,surfaceId)?.html||'':source;}
export function replaceHtmlDocument(source:string,documentId:string,html:string,allowRetarget=false):string{
 const docs=prototypeHtmlDocuments(source);if(!docs)return html;
 if(!docs.some(d=>d.id===documentId))throw Error('原型文档已不存在，请刷新后重试');
 const delivered=readHtmlDocuments(html);
 if(delivered){const replacements=new Map(delivered.map(d=>[d.id,d]));return writeHtmlDocuments([...docs.map(d=>replacements.get(d.id)||d),...delivered.filter(d=>!docs.some(base=>base.id===d.id))]);}
 if(allowRetarget){
  const collectIds=(source:string)=>{const ids=new Set<string>();const walk=(node:any)=>{if(['script','style','template'].includes(node.tagName))return;const id=node.attrs?.find((a:any)=>a.name==='id')?.value;if(id)ids.add(id);for(const child of node.childNodes||[])walk(child);};walk(parse(source));return ids;};
  const selected=docs.find(d=>d.id===documentId)!;
  const ids=collectIds(html),originalIds=collectIds(selected.html);
  // Storage identities need not exist in authored DOM. Reused IDs already in
  // this document are never evidence that its edit belongs to another file.
  const keepsSelectedIdentity=ids.has(selected.surfaceId)||selected.aliases?.some(id=>ids.has(id));
  if(!keepsSelectedIdentity){
   const introducedIds=new Set([...ids].filter(id=>!originalIds.has(id)));
   const matches=docs.filter(d=>introducedIds.has(d.surfaceId)||d.aliases?.some(id=>introducedIds.has(id)));
   if(matches.length===1)documentId=matches[0].id;
  }
 }
 return writeHtmlDocuments(docs.map(d=>d.id===documentId?{...d,html}:d));
}
