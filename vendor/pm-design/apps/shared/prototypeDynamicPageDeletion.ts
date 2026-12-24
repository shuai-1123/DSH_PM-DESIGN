import {parse as parseHtml} from 'parse5';
import {parse as parseJs} from 'acorn';
import {discoverPrototypeAutoPages,type AutoPageEntry} from './prototypeAutoPageIndex';
type Edit={start:number;end:number;text:string};
const lit=(n:any)=>n?.type==='Literal'?n.value:n?.type==='TemplateLiteral'&&!n.expressions.length?n.quasis.map((q:any)=>q.value.cooked).join(''):undefined;
function walk(n:any,fn:(node:any,parent:any)=>void,parent:any=null){if(!n||typeof n!=='object')return;fn(n,parent);for(const [k,v]of Object.entries(n)){if(['parentNode','sourceCodeLocation'].includes(k))continue;if(Array.isArray(v)){for(const c of v)walk(c,fn,n);}else if(v&&typeof v==='object')walk(v,fn,n);}}
const name=(n:any):string=>n?.type==='Identifier'?n.name:n?.type==='MemberExpression'&&!n.computed?name(n.object)+'.'+n.property.name:'';
/** Edits are recalculated from the current source; a DOM snapshot is never a deletion authority. */
export function removeDynamicPrototypePages(source:string,requested:AutoPageEntry[]):string{
 const fresh=discoverPrototypeAutoPages(source);const ids=new Set(requested.map(e=>e.id));const removed=fresh.filter(e=>e.dynamic&&ids.has(e.id));
 if(removed.length!==ids.size)throw new Error('动态页面源码已变化，请刷新后重试');
 const remaining=fresh.filter(e=>e.dynamic&&!ids.has(e.id));const removedCalls=new Set<string>();
 for(const e of removed)for(const m of (e.template+' '+source.slice(e.ref.start,e.ref.end)).matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g))removedCalls.add(m[1]);
 const edits:Edit[]=[],doc:any=parseHtml(source,{sourceCodeLocationInfo:true});
 const attr=(n:any,k:string)=>n.attrs?.find((a:any)=>a.name===k)?.value||'';
 const matches=(n:any,e:AutoPageEntry)=>n.type==='CallExpression'&&name(n.callee).replace(/^window\./,'')===e.ref.functionName&&(lit(n.arguments[0])??'')===(e.ref.argument??'');
 const add=(start:number,end:number,text='')=>{if(start>=0&&end>=start)edits.push({start,end,text});};
 for(const e of removed){const r=e.ref;
  if(r.kind==='property'){let end=r.end;while(/\s/.test(source[end]||'')&&end<source.length)end++;if(source[end]===',')end++;add(r.start,end);}
  else if(r.kind==='case')add(r.start,r.end);
  // A function declaration is safe to remove as a unit. Expressions keep their binding
  // and become a redirect/no-op so shared listeners never reference a missing symbol.
  else if(r.kind==='function'){
   const fallback=remaining.find(p=>p.ref.containerId===r.containerId);
   const invoke=fallback?`${fallback.ref.functionName}(${fallback.ref.argument?JSON.stringify(fallback.ref.argument):''});`:'';
   // Retain the AST-proven function shape, including object methods, async
   // functions and their bindings. Replace only its exclusive implementation.
   if(Number.isInteger(r.bodyStart)&&source[r.bodyStart!]==='{')add(r.bodyStart!+1,r.bodyEnd!-1,invoke);
   else add(r.start,r.end,`()=>{${invoke}}`);
  }
  else if(r.kind==='renderer'&&r.parameter&&Number.isInteger(r.bodyStart)&&source[r.bodyStart!]==='{'){
   const fallback=remaining.find(p=>p.ref.functionName===r.functionName);
   add(r.instrumentAt??r.bodyStart!+1,r.instrumentAt??r.bodyStart!+1,`\nif(${r.parameter}===${JSON.stringify(r.argument)}){${fallback?`return ${r.functionName}(${JSON.stringify(fallback.ref.argument)});`:'return;'}}\n`);
  }
 }
 const helperDefinitions:Array<{name:string;start:number;end:number}>=[];
 const visit=(n:any)=>{
  if(n.tagName==='script'&&!attr(n,'src')&&!n.attrs?.some((a:any)=>/^data-pm-/.test(a.name))){const loc=n.sourceCodeLocation;if(loc?.startTag){const offset=loc.startTag.endOffset;let ast:any;try{ast=parseJs(source.slice(offset,loc.endTag?.startOffset??loc.endOffset),{ecmaVersion:'latest',sourceType:attr(n,'type')==='module'?'module':'script'});}catch{return;}
   walk(ast,(node,parent)=>{
    if(node.type==='FunctionDeclaration'&&node.id?.name&&removedCalls.has(node.id.name))helperDefinitions.push({name:node.id.name,start:offset+node.start,end:offset+node.end});
    if(node.type!=='CallExpression')return;const target=removed.find(e=>matches(node,e));if(!target)return;const start=offset+node.start,end=offset+node.end;if(edits.some(e=>e.start<=start&&e.end>=end))return;
    const replacement=remaining.find(e=>e.ref.functionName===target.ref.functionName)||remaining.find(e=>e.ref.containerId===target.ref.containerId);
    add(start,end,replacement?`${replacement.ref.functionName}(${replacement.ref.argument?JSON.stringify(replacement.ref.argument):''})`:'void 0');
   });}}
  else if(n.tagName){for(const a of n.attrs||[])if(/^on/.test(a.name)){let ast:any;try{ast=parseJs(a.value,{ecmaVersion:'latest',allowReturnOutsideFunction:true});}catch{continue;}let target=false;walk(ast,node=>{if(removed.some(e=>matches(node,e)))target=true;});if(target){const loc=n.sourceCodeLocation;if(loc)add(loc.startOffset,loc.endOffset);break;}}}
  if(!['script','style','template'].includes(n.tagName))for(const c of n.childNodes||[])visit(c);
 };visit(doc);
 // An exclusive helper is removed only when every remaining reference is inside
 // that helper itself. Shared helpers and renderer functions retain their bytes.
 let pruning=true;while(pruning){pruning=false;for(const helper of helperDefinitions){if(edits.some(e=>e.start<=helper.start&&e.end>=helper.end))continue;
  if(remaining.some(e=>e.ref.functionName===helper.name))continue;
  const escaped=helper.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const refs=[...source.matchAll(new RegExp('\\b'+escaped+'\\b','g'))].map(m=>m.index!);
  if(refs.every(at=>at>=helper.start&&at<helper.end||edits.some(e=>e.start<=at&&e.end>at))){add(helper.start,helper.end);pruning=true;}
 }}
 // Resolve nested edits once; never apply the same offset twice.
 const unique=edits.filter((e,i)=>!edits.some((outer,j)=>j!==i&&outer.start<=e.start&&outer.end>=e.end&&(outer.start<e.start||outer.end>e.end||j<i))).sort((a,b)=>b.start-a.start);
 let result=source;for(const e of unique)result=result.slice(0,e.start)+e.text+result.slice(e.end);
 return result;
}
/** Remove exact navigation calls to deleted static pages, including the startup route. */
export function removeDeletedStaticPageNavigation(source:string,deletedIds:string[],fallbackId?:string):string{
 const ids=new Set(deletedIds),functions=new Set<string>(),doc:any=parseHtml(source,{sourceCodeLocationInfo:true}),nodes:any[]=[],edits:Edit[]=[];
 const visit=(n:any)=>{if(n.tagName)nodes.push(n);if(!['script','style','template'].includes(n.tagName))for(const c of n.childNodes||[])visit(c);};visit(doc);
 const attr=(n:any,k:string)=>n.attrs?.find((a:any)=>a.name===k)?.value||'';
 for(const n of nodes){if(n.tagName==='script')continue;let remove=false;
  for(const a of n.attrs||[]){if(a.name==='href'&&ids.has(a.value.replace(/^#/,''))){remove=true;continue;}if(!/^on/.test(a.name))continue;let ast:any;try{ast=parseJs(a.value,{ecmaVersion:'latest',allowReturnOutsideFunction:true});}catch{continue;}
   walk(ast,node=>{if(node.type!=='CallExpression'||!ids.has(lit(node.arguments[0])))return;const fn=name(node.callee);if(fn&&!fn.startsWith('document.')){functions.add(fn);remove=true;}});
  }
  const loc=n.sourceCodeLocation;if(remove&&loc&&['a','button'].includes(n.tagName))edits.push({start:loc.startOffset,end:loc.endOffset,text:''});
 }
 for(const n of nodes.filter(n=>n.tagName==='script'&&!attr(n,'src')&&!n.attrs?.some((a:any)=>/^data-pm-/.test(a.name)))){const loc=n.sourceCodeLocation;if(!loc?.startTag)continue;const offset=loc.startTag.endOffset;let ast:any;try{ast=parseJs(source.slice(offset,loc.endTag?.startOffset??loc.endOffset),{ecmaVersion:'latest',sourceType:attr(n,'type')==='module'?'module':'script'});}catch{continue;}
  walk(ast,node=>{if(node.type!=='CallExpression'||!functions.has(name(node.callee))||!ids.has(lit(node.arguments[0])))return;edits.push({start:offset+node.start,end:offset+node.end,text:fallbackId?`${name(node.callee)}(${JSON.stringify(fallbackId)})`:'void 0'});});
 }
 let result=source;for(const e of edits.sort((a,b)=>b.start-a.start))result=result.slice(0,e.start)+e.text+result.slice(e.end);return result;
}
