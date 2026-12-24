import {parse,type DefaultTreeAdapterMap} from 'parse5';
import {reviewPrototypeEvidence} from './reviewPrototypeEvidence.js';
import type {ReviewMaterials} from '../../shared/reviewSpace.js';
type Node=DefaultTreeAdapterMap['node'];type Element=DefaultTreeAdapterMap['element'];
const attr=(n:Element,key:string)=>n.attrs.find(a=>a.name===key)?.value||'';
export function readWindow(content:string,args:Record<string,unknown>){
 const offset=args.offset===undefined?0:args.offset,limit=args.limit===undefined?10000:args.limit;
 if(!Number.isSafeInteger(offset)||Number(offset)<0||!Number.isSafeInteger(limit)||Number(limit)<1||Number(limit)>20000)throw Error('读取范围无效，offset须为非负整数，limit为1到20000');
 const start=Number(offset);if(start>content.length)throw Error('读取位置超出材料范围');const end=Math.min(content.length,start+Number(limit));
 return {content:content.slice(start,end),offset:start,totalCharacters:content.length,nextOffset:end<content.length?end:null,complete:end===content.length};
}
export function createReviewSnapshotReader(materials:ReviewMaterials){
 const html=materials.prototype.content,doc=parse(html,{sourceCodeLocationInfo:true}),nodes:Element[]=[];
 function walk(n:Node){if('tagName'in n)nodes.push(n);if('childNodes'in n)for(const c of n.childNodes)walk(c);}walk(doc);
 const elementText=(node:Element)=>node.childNodes.map(n=>n.nodeName==='#text'?(n as DefaultTreeAdapterMap['textNode']).value:'').join('');
 const pageNodes=nodes.filter(n=>attr(n,'id')&&(/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n,'class'))||attr(n,'role')==='dialog'));
 const overview=reviewPrototypeEvidence(html);
 const pages=pageNodes.map(n=>({id:attr(n,'id'),title:attr(n,'data-title')||attr(n,'data-scope')||attr(n,'id'),kind:/(?:^|\s)screen(?:\s|$)/.test(attr(n,'class'))?'screen':'overlay',parentPageId:attr(n,'data-parent-screen')||attr(n,'data-host-screen')||null,fields:overview.pages.find(p=>p.id===attr(n,'id'))?.fields||[],controls:overview.pages.find(p=>p.id===attr(n,'id'))?.controls||[]}));
 const raw=(node:Element)=>{const loc=node.sourceCodeLocation;if(!loc)throw Error('页面源码位置不可用');return html.slice(loc.startOffset,loc.endOffset);};
 const descendants=(node:Element)=>{const ids=new Set<string>();function visit(n:Node){if('tagName'in n&&attr(n,'id'))ids.add(attr(n,'id'));if('childNodes'in n)for(const child of n.childNodes)visit(child);}visit(node);return ids;};
 return {
  list(){return {prototypeRevision:materials.prototype.revision,prdRevision:materials.prd.revision,pages,scriptCount:overview.scriptCount,staticOnly:true};},
  document(args:Record<string,unknown>){if(args.kind!=='prd'&&args.kind!=='requirements')throw Error('只能读取本轮PRD或需求背景');return {kind:args.kind,revision:args.kind==='prd'?materials.prd.revision:undefined,...readWindow(args.kind==='prd'?materials.prd.content:materials.requirements||'',args)};},
  page(args:Record<string,unknown>){if(typeof args.pageId!=='string'||!['structure','scripts','styles'].includes(String(args.part)))throw Error('请提供本轮页面ID及structure/scripts/styles');const node=pageNodes.find(n=>attr(n,'id')===args.pageId);if(!node)throw Error('页面不在本轮快照中');
   const title=attr(node,'data-scope'),owned=pageNodes.filter(n=>n!==node&&(!(attr(n,'class').split(/\s+/).includes('screen')))&&(attr(n,'data-parent-screen')===args.pageId||title&&attr(n,'data-scope')===title));
   const ids=new Set([...descendants(node),...owned.flatMap(n=>[...descendants(n)])]);
   let content:string;
   if(args.part==='structure')content=[raw(node),...owned.filter(n=>{let parent=n.parentNode;while(parent){if(parent===node)return false;parent='parentNode'in parent?parent.parentNode:null;}return true;}).map(raw)].join('\n');
   else {
    const assets=nodes.filter(n=>n.tagName===(args.part==='scripts'?'script':'style'));
    const relevant=(asset:Element)=>[...ids].some(id=>elementText(asset).includes(id));
    // Related assets first; shared/delegated code remains readable through pagination.
    content=[...assets.filter(relevant),...assets.filter(n=>!relevant(n))].map((asset,index)=>`<!-- ${args.part} block ${index+1} -->\n${raw(asset)}`).join('\n');
   }
   return {pageId:args.pageId,title:pages.find(p=>p.id===args.pageId)?.title,part:args.part,prototypeRevision:materials.prototype.revision,includesRelatedOverlays:args.part==='structure',...readWindow(content,args)};
  }
 };
}
