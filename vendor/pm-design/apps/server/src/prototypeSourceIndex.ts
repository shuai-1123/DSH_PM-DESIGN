import {parsePrototypePages} from '../../shared/prototypePages.js';
import {createHash} from 'node:crypto';
import {parse} from 'parse5';
import {interactionDocument,interactionAttr as attr,interactionText} from './prototypeInteractionTargets.js';
type Entry={id:string;nodeId:string;tag:string;label:string;start:number;end:number;handlers:string[]};
const cached=new Map<string,string>();
/** An index, never a replacement for the complete editable file or its dependencies. */
export function buildPrototypeSourceIndex(html:string,ids:string[],scopes:string[],revision:number):string{
 const sourceDigest=createHash('sha256').update(html).digest('hex');
 const key=sourceDigest+JSON.stringify([ids,scopes,revision]);const prior=cached.get(key);if(prior)return prior;
 const starts=[0];for(let i=0;i<html.length;i++)if(html[i]==='\n')starts.push(i+1);
 const line=(offset:number)=>{let lo=0,hi=starts.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(starts[mid]<=offset)lo=mid;else hi=mid;}return lo+1;};
 const document=interactionDocument(html);
 const initial=ids.length?ids:document.nodes.filter(n=>attr(n,'id')&&scopes.includes(attr(n,'data-scope'))).map(n=>attr(n,'id'));
 const allowed=new Set(initial.flatMap(id=>[...document.ownedIds(id)]));
 const selectors=new Set<string>(),dependencyText:string[]=[];
 const entries:Entry[]=[],dependencies:Array<{kind:string;start:number;end:number;symbols:string[];priority:string}>=[];
 const root:any=parse(html,{sourceCodeLocationInfo:true});
 function visit(n:any,owner=''){
  const isSurface=/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n,'class'))||attr(n,'role')==='dialog'||!!attr(n,'data-parent-screen');
  if(isSurface&&attr(n,'id'))owner=attr(n,'id');
  if(allowed.has(owner)){if(attr(n,'id'))selectors.add('#'+attr(n,'id'));for(const c of attr(n,'class').split(/\s+/).filter(Boolean))selectors.add('.'+c);}
  const loc=n.sourceCodeLocation;
  const handlers=(n.attrs||[]).filter((a:any)=>/^on/.test(a.name)).map((a:any)=>a.value);
  if(loc&&allowed.has(owner)&&(!['script','style'].includes(n.tagName))&&
   (attr(n,'id')||attr(n,'data-pm-node-id')||['th','tbody','label','button','input','select','textarea'].includes(n.tagName))){
   entries.push({id:attr(n,'id'),nodeId:attr(n,'data-pm-node-id'),tag:n.tagName,
    label:(attr(n,'aria-label')||attr(n,'placeholder')||(['th','label','button'].includes(n.tagName)?interactionText(n):'')).replace(/\s+/g,' ').trim().slice(0,100),
    start:line(loc.startOffset),end:line(loc.endOffset),handlers});
  }
  if(loc&&['script','style'].includes(n.tagName)){
   const value=(n.childNodes||[]).map((c:any)=>c.value||'').join('');
   const symbols=n.tagName==='script'?[...value.matchAll(/\b(?:function\s+|(?:const|let|var)\s+)([\w$]+)\s*(?:\(|=)/g)].map(m=>m[1]):[];
   dependencyText.push(value);
   dependencies.push({kind:n.tagName,start:line(loc.startOffset),end:line(loc.endOffset),symbols:[...new Set(symbols)],priority:'shared; read if needed'});
  }
  if(!['script','style','template'].includes(n.tagName))for(const c of n.childNodes||[])visit(c,owner);
 }
 visit(root);
 const used=entries.flatMap(e=>e.handlers).join('\n');
 for(const [index,dependency] of dependencies.entries()){if(dependency.symbols.some(name=>used.includes(name)))dependency.priority='direct handler dependency; read with target';else if(dependency.kind==='style'&&[...selectors].some(selector=>dependencyText[index].includes(selector)))dependency.priority='target selector dependency; read with target';}
 const important=entries.filter(e=>e.id||e.handlers.length||['th','tbody','label','input','select','textarea','button'].includes(e.tag));
 const result=JSON.stringify({baseRevision:revision,sourceDigest,totalLines:starts.length,
  dynamicPages:parsePrototypePages(html).pages.filter(page=>page.auto?.dynamic&&(!ids.length||ids.includes(page.id))).map(page=>({id:page.id,title:page.title,functionName:page.auto!.ref.functionName,start:page.auto!.ref.start,end:page.auto!.ref.end,parentId:page.parentId})),
  targets:important.slice(0,64).map(e=>({...e,label:e.label.slice(0,60),handlers:[...new Set(e.handlers.flatMap(h=>[...h.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)].map(m=>m[1])))].slice(0,16)})),indexedTargets:Math.min(64,important.length),totalTargets:important.length,dependencies:dependencies.map(d=>({...d,symbols:[...d.symbols.filter(name=>used.includes(name)),...d.symbols.filter(name=>!used.includes(name))].slice(0,24)})),
  guidance:'Start with target ranges and direct handler dependencies. Full prototype.html remains available; read more whenever dependencies require it. Index refers to the base version; re-locate after edits. This index is partial; the file and task remain complete. For one-line source, locate by IDs instead of dumping the entire line.'});
 cached.set(key,result);if(cached.size>8)cached.delete(cached.keys().next().value!);return result;
}
