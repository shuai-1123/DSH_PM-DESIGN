import {parsePrototypePages,ownedPrototypePageIds} from '../../shared/prototypePages.js';
import {parse} from 'parse5';
export type InteractionControlRef={surfaceId?:string;triggerId?:string;label:string;event?:string};
export const interactionAttr=(node:any,key:string):string=>node?.attrs?.find((a:any)=>a.name===key)?.value||'';
export const interactionText=(node:any):string=>node.nodeName==='#text'?node.value:['script','style','template'].includes(node.tagName)?'':(node.childNodes||[]).map(interactionText).join('');
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const isSurface=(n:any)=>!!interactionAttr(n,'id')&&(/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(interactionAttr(n,'class'))||interactionAttr(n,'role')==='dialog'||!!interactionAttr(n,'data-parent-screen'));
/** Shared by source checks and browser checks. Ownership never crosses an unrelated scope. */
export function interactionDocument(html:string){
 const nodes:any[]=[];const visit=(n:any)=>{if(['script','style','template'].includes(n.tagName))return;nodes.push(n);for(const c of n.childNodes||[])visit(c);};visit(parse(html));
 const byId=new Map(nodes.filter(n=>interactionAttr(n,'id')).map(n=>[interactionAttr(n,'id'),n]));
 const owner=(n:any):any=>{for(let p=n;p;p=p.parentNode)if(isSurface(p))return p;};
 const scope=(n:any):string=>{for(let p=n;p;p=p.parentNode){const value=interactionAttr(p,'data-scope');if(value)return value;}return '';};
 const surfaces=nodes.filter(isSurface);
 const pageModel=parsePrototypePages(html);
 const ownedIds=(id?:string):Set<string>=>new Set(id?ownedPrototypePageIds(pageModel,id):pageModel.pages.map(page=>page.id));
 const names=(n:any)=>{const labelled=interactionAttr(n,'aria-labelledby').split(/\s+/).map(id=>interactionText(byId.get(id)||{})).join(' ');const associated=nodes.filter(l=>l.tagName==='label'&&interactionAttr(l,'for')===interactionAttr(n,'id')&&interactionAttr(n,'id')).map(interactionText).join(' ');let wrapping='';for(let p=n.parentNode;p;p=p.parentNode)if(p.tagName==='label'){wrapping=interactionText(p);break;}return [...new Set([interactionAttr(n,'aria-label'),labelled,associated,wrapping,interactionText(n),interactionAttr(n,'placeholder'),interactionAttr(n,'name'),interactionAttr(n,'title')].map(clean).filter(Boolean))];};
 const path=(n:any):string=>{const parts:string[]=[];for(let p=n;p?.tagName;p=p.parentNode){const siblings=p.parentNode?.childNodes?.filter((s:any)=>s.tagName===p.tagName)||[p];parts.unshift(p.tagName+':nth-of-type('+(siblings.indexOf(p)+1)+')');}return parts.join(' > ');};
 const controls=(ref:InteractionControlRef)=>{const allowed=ownedIds(ref.surfaceId),root=ref.surfaceId?byId.get(ref.surfaceId):undefined;
  if(ref.surfaceId&&!root)return [];
  return nodes.filter(n=>{if(!n.tagName)return false;const owning=owner(n);const inRoot=root&&(n===root||(()=>{for(let p=n.parentNode;p;p=p.parentNode)if(p===root)return true;return false;})());if(ref.surfaceId&&!(owning?allowed.has(interactionAttr(owning,'id')):inRoot))return false;
   if(ref.triggerId)return interactionAttr(n,'id')===ref.triggerId;
   if(!['button','a','input','select','textarea',...(ref.event==='submit'?['form']:[])].includes(n.tagName)&&interactionAttr(n,'role')!=='button'&&!interactionAttr(n,'onclick'))return false;
   return names(n).includes(clean(ref.label));
  }).map(n=>({id:interactionAttr(n,'id'),path:path(n),names:names(n),binding:interactionAttr(n,'on'+(ref.event||'click'))||interactionAttr(n,'href'),targetId:interactionAttr(n,'data-pm-target')||interactionAttr(n,'aria-controls')}));
 };
 return {nodes,byId,ownedIds,controls};
}
export type InteractionIssue={code:string;outcome:'failed'|'unverifiable';phase:'source'|'browser';surfaceId?:string;label:string;reason:string;expected?:string;actual?:string};
export function interactionIssueMessage(issue:InteractionIssue){return `[${issue.code}] ${issue.outcome==='unverifiable'?'交互定位未确认':'本轮交互验收失败'}：${issue.reason}（页面=${issue.surfaceId||'完整原型'}；操作=${issue.label}）`;}
