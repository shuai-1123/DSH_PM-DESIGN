import {parse,type DefaultTreeAdapterMap} from 'parse5';
type Node=DefaultTreeAdapterMap['node'];type Element=DefaultTreeAdapterMap['element'];
const attr=(node:Element,name:string)=>node.attrs.find(a=>a.name===name)?.value||'';
export const LIBRARY_RUNTIME_SOURCE=`
if(typeof window.switchScreen!=="function")window.switchScreen=function switchScreen(id){var el=document.getElementById(id);if(!el)return;document.querySelectorAll('.screen').forEach(function(s){s.classList.toggle('active',s===el)});document.body.classList.toggle('pm-builder-mode',el.getAttribute('data-pm-builder')==='1');};
if(typeof window.openModal!=="function")window.openModal=function openModal(id){var el=document.getElementById(id);if(el)el.classList.add('show');var mask=document.getElementById(id+'Overlay');if(mask)mask.classList.add('show');};
if(typeof window.closeModal!=="function")window.closeModal=function closeModal(id){var el=document.getElementById(id);if(el)el.classList.remove('show','active');var mask=document.getElementById(id+'Overlay');if(mask)mask.classList.remove('show','active');};
`;
type Chunk={start:number;end:number;header:string;open:number;close:number};
function cssBlocks(css:string):Chunk[]|null{
 const chunks:Chunk[]=[];let start=0,open=-1,depth=0,brackets=0,quote='',comment=false;
 for(let i=0;i<css.length;i++){
  const ch=css[i];if(comment){if(ch==='*'&&css[i+1]==='/'){comment=false;i++;}continue;}
  if(ch==='\\'){i++;continue;}if(quote){if(ch===quote)quote='';continue;}
  if(ch==='/'&&css[i+1]==='*'){comment=true;i++;continue;}if(ch==='"'||ch==="'"){quote=ch;continue;}
  if(ch==='('||ch==='[')brackets++;if(ch===')'||ch===']')brackets--;if(brackets<0)return null;if(brackets)continue;
  if(ch==='{'){if(!depth)open=i;depth++;}if(ch==='}')depth--;if(depth<0)return null;
  if(!depth&&(ch==='}'||ch===';')){chunks.push({start,end:i+1,header:css.slice(start,open>=start?open:i).replace(/\/\*[\s\S]*?\*\//g,'').trim(),open:ch==='}'?open:-1,close:ch==='}'?i:-1});start=i+1;open=-1;}
 }
 return depth||brackets||quote||comment?null:chunks;
}
function staleSelector(header:string,ids:Set<string>,scripts:string){
 // Functional, escaped and attribute selectors may create dependencies not provable here.
 if(header.includes('\\')||/[()[\]"']/.test(header))return false;
 return header.split(',').every(selector=>[...selector.matchAll(/#([\p{L}\p{N}_-]+)/gu)].some(m=>m[1].startsWith('lib-')&&!ids.has(m[1])&&!scripts.includes(m[1])));
}
export function dedupePrototypeResources(html:string){
 const doc=parse(html,{sourceCodeLocationInfo:true}),nodes:Element[]=[],ids=new Set<string>();
 const walk=(node:Node)=>{if('tagName'in node){nodes.push(node);const id=attr(node,'id');if(id)ids.add(id);}if('childNodes'in node)for(const child of node.childNodes)walk(child);};walk(doc);
 const text=(node:Element)=>node.childNodes.map(child=>child.nodeName==='#text'?(child as DefaultTreeAdapterMap['textNode']).value:'').join('');
 const scripts=nodes.filter(n=>n.tagName==='script').map(text).join('\n');
 const edits:{start:number;end:number;value:string}[]=[],seenRules=new Map<string,Set<string>>();let removedRules=0,removedRuntimeScripts=0,orphanRules=0;
 function compactCss(css:string,seen:Set<string>):string{
  const blocks=cssBlocks(css);if(!blocks)return css;const changes:{start:number;end:number;value:string}[]=[];
  for(let i=blocks.length-1;i>=0;i--){const block=blocks[i];if(block.open<0||block.header.startsWith('@'))continue;
   if(staleSelector(block.header,ids,scripts)){changes.push({...block,value:''});orphanRules++;continue;}
   const key=css.slice(block.start,block.end).trim();
   if(seen.has(key)){changes.push({...block,value:''});removedRules++;}else seen.add(key);
  }
  for(const edit of changes)css=css.slice(0,edit.start)+edit.value+css.slice(edit.end);return css;
 }
 for(const node of [...nodes].reverse()){
  if(node.tagName!=='style'||node.namespaceURI!=='http://www.w3.org/1999/xhtml'||node.attrs.some(a=>['scoped','disabled','title'].includes(a.name)))continue;
  const location=node.sourceCodeLocation;if(!location?.startTag||!location.endTag)continue;
  // Different owners have independent removal lifetimes and must not share rules.
  const key=JSON.stringify([attr(node,'media'),attr(node,'type'),attr(node,'data-pm-library-owner')]);const seen=seenRules.get(key)||new Set<string>();seenRules.set(key,seen);
  const css=html.slice(location.startTag.endOffset,location.endTag.startOffset);if(/@namespace\b/i.test(css))continue;const next=compactCss(css,seen);
  if(next!==css)edits.push({start:location.startTag.endOffset,end:location.endTag.startOffset,value:next});
 }
 let runtimeSeen=false;
 const resetsRuntime=/delete\s+(?:window\.)?(?:switchScreen|openModal|closeModal)|(?:window\.)?(?:switchScreen|openModal|closeModal)\s*=\s*(?:undefined|null|void\b|false)/.test(scripts);
 if(!resetsRuntime)for(const node of nodes){
  if(node.tagName!=='script'||node.attrs.some(a=>['src','type','async','defer','onload','nomodule'].includes(a.name))||!node.attrs.some(a=>a.name==='data-pm-library-runtime')||text(node).trim()!==LIBRARY_RUNTIME_SOURCE.trim())continue;
  const loc=node.sourceCodeLocation;if(!loc)continue;
  if(runtimeSeen){edits.push({start:loc.startOffset,end:loc.endOffset,value:''});removedRuntimeScripts++;}
  else{runtimeSeen=true;const owner=node.attrs.find(a=>a.name==='data-pm-library-owner');if(owner&&loc.startTag){const tag=html.slice(loc.startTag.startOffset,loc.startTag.endOffset).replace(/\s+data-pm-library-owner\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,'');edits.push({start:loc.startTag.startOffset,end:loc.startTag.endOffset,value:tag});}}
 }
 for(const edit of edits.sort((a,b)=>b.start-a.start))html=html.slice(0,edit.start)+edit.value+html.slice(edit.end);
 return {html,removedRules,orphanRules,removedRuntimeScripts};
}
