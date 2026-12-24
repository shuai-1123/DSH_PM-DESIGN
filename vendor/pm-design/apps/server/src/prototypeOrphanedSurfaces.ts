import { parsePrototypeReadOnly } from './prototypeReadCache.js';
import { parse as parseScript } from 'acorn';
type Node = any;
const attr = (n:Node,key:string):string => n.attrs?.find((a:Node)=>a.name===key)?.value || '';
const kind = (n:Node) => attr(n,'class').split(/\s+/).find(c=>['screen','modal','drawer'].includes(c));
const inside=(n:Node,parent:Node)=>{for(let p=n;p;p=p.parentNode)if(p===parent)return true;return false;};
const owner=(n:Node)=>{for(let p=n.parentNode;p;p=p.parentNode)if(kind(p)==='screen')return attr(p,'id');return '';};
const referenceAttrs=new Set(['data-pm-target','data-target','data-modal-target','data-drawer-target','data-open','aria-controls','href']);
const quoted=(text:string,id:string)=>[...text.matchAll(/(['"])(.*?)\1/g)].some(m=>m[2]===id||m[2]==='#'+id);
function inspect(html:string){
 const nodes:Node[]=[];const walk=(n:Node)=>{if(['script','style','template'].includes(n.tagName)){nodes.push(n);return;}nodes.push(n);for(const c of n.childNodes||[])walk(c);};
 walk(parsePrototypeReadOnly(html,{sourceCodeLocationInfo:true}));
 return nodes;
}
function opens(node:Node,id:string){
 return (node.attrs||[]).some((a:Node)=>referenceAttrs.has(a.name)
   ? a.value.split(/\s+/).some((v:string)=>v===id||v==='#'+id)
   : /^on/.test(a.name) && quoted(a.value,id));
}
/** A remaining script-bound entry is evidence against deletion. No business-label matching. */
function scriptEntryExists(nodes:Node[],id:string){
 const inline=nodes.flatMap(n=>(n.attrs||[]).filter((a:Node)=>/^on/.test(a.name)).map((a:Node)=>a.value));
 const walk=(node:Node,visit:(n:Node)=>void)=>{if(!node||typeof node!=='object')return;visit(node);for(const [key,value] of Object.entries(node)){if(key==='parent')continue;if(Array.isArray(value))value.forEach(n=>walk(n,visit));else if(value&&typeof value==='object')walk(value,visit);}};
 for(const script of nodes.filter(n=>n.tagName==='script')){
  const source=(script.childNodes||[]).map((n:Node)=>n.value||'').join('');
  // Unknown external runtime may still open the surface. Be conservative.
  if(attr(script,'src'))return true;
  try{
   const ast=parseScript(source,{ecmaVersion:'latest',sourceType:attr(script,'type')==='module'?'module':'script'}) as Node;
   let found=false;
   walk(ast,n=>{
    if(n.type==='CallExpression'&&n.callee?.property?.name==='addEventListener'&&quoted(source.slice(n.start,n.end),id))found=true;
    const functionName=n.type==='FunctionDeclaration'?n.id?.name:
      n.type==='VariableDeclarator'&&['ArrowFunctionExpression','FunctionExpression'].includes(n.init?.type)?n.id?.name:null;
    if(functionName&&quoted(source.slice(n.start,n.end),id)){
     // Arguments and whitespace do not make a surviving handler unreachable.
     if(inline.some(code=>code.includes(functionName)))found=true;
    }
   });
   if(found)return true;
  }catch {return true;}
 }
 return false;
}
/** Remove only newly orphaned, same-owner overlays after their last explicit
 * opening control was removed. Existing orphans, screens, shared surfaces and
 * uncertain script-only navigation are preserved. No semantic guessing. */
export function pruneNewlyOrphanedPrototypeSurfaces(before:string,after:string){
 if(!before||before===after)return {html:after,removedSurfaceIds:[] as string[]};
 const old=inspect(before),next=inspect(after);
 const edits:Array<{start:number;end:number}>=[],removedSurfaceIds:string[]=[];
 for(const panel of old.filter(n=>['modal','drawer'].includes(kind(n)||'')&&attr(n,'id'))){
  const id=attr(panel,'id'),parentId=attr(panel,'data-parent-screen')||owner(panel);
  if(!parentId||attr(panel,'data-pm-keep')==='true')continue;
  const candidates=next.filter(n=>attr(n,'id')===id);if(candidates.length!==1)continue;
  const current=candidates[0];
  if(!['modal','drawer'].includes(kind(current)||'')||attr(current,'data-pm-keep')==='true')continue;
  if((attr(current,'data-parent-screen')||owner(current))!==parentId)continue;
  const oldOpeners=old.filter(n=>!inside(n,panel)&&opens(n,id));
  if(!oldOpeners.length||oldOpeners.some(n=>owner(n)!==parentId))continue;
  // Dropping only a binding or disabling/hiding a button is not deleting an operation.
  if(oldOpeners.some(n=>{
   const stable=attr(n,'id')||attr(n,'data-pm-node-id');
   return !stable||next.some(candidate=>attr(candidate,'id')===stable||attr(candidate,'data-pm-node-id')===stable);
  }))continue;
  if(next.some(n=>!inside(n,current)&&opens(n,id))||scriptEntryExists(next,id))continue;
  const location=current.sourceCodeLocation;if(!location?.endOffset)continue;
  edits.push({start:location.startOffset,end:location.endOffset});removedSurfaceIds.push(id);
  for(const mask of next.filter(n=>attr(n,'data-close')===id&&/\b(?:[\w-]*overlay|[\w-]*mask|backdrop)\b/.test(attr(n,'class')))){
   const loc=mask.sourceCodeLocation;if(loc?.endOffset)edits.push({start:loc.startOffset,end:loc.endOffset});
  }
 }
 const outer=edits.filter((e,i)=>!edits.some((p,j)=>j!==i&&p.start<=e.start&&p.end>=e.end&&(p.start<e.start||p.end>e.end||j<i))).sort((a,b)=>b.start-a.start);
 let html=after;for(const e of outer)html=html.slice(0,e.start)+html.slice(e.end);
 return {html,removedSurfaceIds};
}

/** Re-prove cascade deletions from source rather than trusting an AI removal list.
 * Temporarily restore missing overlays so the same conservative cleanup can check
 * deleted controls, surviving scripts, shared entries and explicit keep markers. */
export function safelyRemovedPrototypeSurfaceIds(before:string,after:string,allowedOwnerIds:string[]):Set<string>{
 if(!allowedOwnerIds.length||before===after)return new Set();
 const old=inspect(before),next=inspect(after),owners=new Set(allowedOwnerIds);
 const restored:string[]=[];
 for(const panel of old.filter(n=>['modal','drawer'].includes(kind(n)||'')&&attr(n,'id'))){
  const id=attr(panel,'id'),parentId=attr(panel,'data-parent-screen')||owner(panel);
  if(!owners.has(parentId)||next.some(n=>attr(n,'id')===id))continue;
  // Losing the owner page is never a legitimate cascade.
  if(!next.some(n=>attr(n,'id')===parentId&&kind(n)==='screen'))continue;
  const loc=panel.sourceCodeLocation;if(!loc?.endOffset)continue;
  let html=before.slice(loc.startOffset,loc.endOffset);
  if(!attr(panel,'data-parent-screen')){
   const escaped=parentId.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
   html=html.replace(/^(<[^\s>]+)/,`$1 data-parent-screen="${escaped}"`);
  }
  restored.push(html);
 }
 if(!restored.length)return new Set();
 const restoredHtml=after.replace(/<\/body\s*>/i,()=>restored.join('')+'</body>');
 const candidate=restoredHtml===after?after+restored.join(''):restoredHtml;
 return new Set(pruneNewlyOrphanedPrototypeSurfaces(before,candidate).removedSurfaceIds);
}
