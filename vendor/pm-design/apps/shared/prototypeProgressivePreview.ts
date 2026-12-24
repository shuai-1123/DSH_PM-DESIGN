import {retainCompleteHtmlRegions} from './prototypeHtmlStream.js';
import {parse,serialize} from 'parse5';

export const MAX_PROGRESSIVE_PREVIEW_BYTES=10*1024*1024;
export type PrototypeProgressivePreview={html:string;baseRevision:number;runId:string;scopeId:string;scopeTitle:string;surfaceId:string;sequence?:number};
type Node={tagName?:string;nodeName:string;value?:string;attrs?:Array<{name:string;value:string}>;childNodes?:Node[];parentNode?:Node;sourceCodeLocation?:{endTag?:unknown}};
const attr=(n:Node,key:string)=>n.attrs?.find(a=>a.name===key)?.value||'';
const pages=(n:Node)=>!!attr(n,'id')&&(n.tagName==='main'||/(^|\s)(screen|modal|drawer)(\s|$)/.test(attr(n,'class'))||n.tagName==='dialog'||attr(n,'role')==='dialog'||!!attr(n,'data-screen')||!!attr(n,'data-scope')||!!attr(n,'data-scope-id')||attr(n,'data-pm-surface-kind')==='screen');
/** Preview copies only. Partial scripts, handlers and navigation never execute. */
export function buildProgressivePrototypeDocument(source:string,options:{surfaceId?:string;scopeId?:string;scopeTitle?:string;selectFirst?:boolean;completeRegions?:boolean}={}):string|null{
 if(!source.trim()||source.length>MAX_PROGRESSIVE_PREVIEW_BYTES)return null;
 const doc=parse(source,{sourceCodeLocationInfo:true}) as unknown as Node;
 if(options.completeRegions)retainCompleteHtmlRegions(doc);
 const all:Node[]=[];const collect=(n:Node)=>{all.push(n);n.childNodes?.forEach(collect);};collect(doc);
 const body=all.find(n=>n.tagName==='body'),head=all.find(n=>n.tagName==='head');if(!body||!head)return null;
 const roots=all.filter(pages);
 const target=options.surfaceId?roots.find(n=>attr(n,'id')===options.surfaceId):undefined;
 const selected=target||(options.selectFirst?roots[0]:undefined)||roots.find(n=>!!options.scopeId&&attr(n,'data-scope-id')===options.scopeId)||roots.find(n=>!!options.scopeTitle&&attr(n,'data-scope')===options.scopeTitle);
 if(selected){
  // Keep foreign DOM available too. Draft scripts are inert under CSP; only
  // explicit peer page visibility is isolated, never current-page descendants.
  const peers=roots.filter(root=>root!==selected&&!['dialog'].includes(root.tagName||'')&&!/(^|\s)(modal|drawer)(\s|$)/.test(attr(root,'class'))).filter(root=>{let n:Node|undefined=selected;while(n){if(n===root)return false;n=n.parentNode;}n=root;while(n){if(n===selected)return false;n=n.parentNode;}return true;});
  if(peers.length){const escape=(id:string)=>id.replace(/[^a-zA-Z0-9_-]/g,c=>'\\'+c.codePointAt(0)!.toString(16)+' ');const rules=peers.map(n=>'#'+escape(attr(n,'id'))).join(',')+'{display:none!important}';const styles=parse('<html><head><style data-pm-progressive-isolation>'+rules+'</style></head></html>') as unknown as Node;const h=styles.childNodes?.find(n=>n.tagName==='html')?.childNodes?.find(n=>n.tagName==='head');head.childNodes=[...(head.childNodes||[]),...(h?.childNodes||[])];}
  selected.attrs=selected.attrs||[];
  selected.attrs.push({name:'data-pm-progressive-target',value:'1'});
 }
 // Complete authored scripts, templates, handlers and resource nodes remain
 // in the draft DOM. CSP makes business code inert until final delivery.
 const substance=(n:Node):boolean=>/(^|\s)pm-ui-card(\s|$)/.test(attr(n,'class'))||(n.nodeName==='#text'&&!!n.value?.trim())||['input','button','img','table','svg','canvas','select','textarea'].includes(n.tagName||'')||!!n.childNodes?.some(child=>child.tagName!=='style'&&substance(child));
 if(!substance(selected||body)&&!(options.completeRegions&&all.some(n=>n.tagName==='style'&&n.sourceCodeLocation?.endTag)))return null;
 const csp="default-src 'none'; style-src 'unsafe-inline' https: http:; img-src data: blob: https: http:; font-src data: https: http:; script-src 'none'; connect-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'none'";
 const guards=parse(`<html><head><meta data-pm-progressive-guard="1" http-equiv="Content-Security-Policy" content="${csp}"></head></html>`) as unknown as Node;
 const guardHead=guards.childNodes?.find(n=>n.tagName==='html')?.childNodes?.find(n=>n.tagName==='head');
 head.childNodes=[...(guardHead?.childNodes||[]),...(head.childNodes||[]).filter(node=>!(node.tagName==='meta'&&attr(node,'data-pm-progressive-guard')==='1'))];
 return serialize(doc as never);
}
export function visibleProgressivePreview(preview:PrototypeProgressivePreview|null|undefined,context:{scopeId:string;surfaceId:string;revision:number;viewingHistory?:boolean;hasExistingPrototype?:boolean}):boolean{
 return !!preview&&!context.hasExistingPrototype&&!context.viewingHistory&&preview.baseRevision===context.revision&&((!!preview.scopeId&&preview.scopeId===context.scopeId)||(!preview.scopeId&&!!preview.surfaceId&&preview.surfaceId===context.surfaceId)||(!preview.scopeId&&!preview.surfaceId&&!context.scopeId&&!context.surfaceId));
}
