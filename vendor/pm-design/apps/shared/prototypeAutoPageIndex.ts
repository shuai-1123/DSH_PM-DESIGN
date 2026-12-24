import {parse as parseHtml,parseFragment} from 'parse5';
import {parse as parseJs} from 'acorn';
import {prototypeIdentityDigest} from './prototypeIdentityDigest';
export type AutoPageRef={kind:'static'|'property'|'case'|'function'|'renderer';start:number;end:number;scriptStart?:number;owner?:string;key?:string;functionName?:string;argument?:string;containerId?:string;parameter?:string;bodyStart?:number;bodyEnd?:number;instrumentAt?:number;scriptEnd?:number;expressionBody?:boolean};
export type AutoPageEntry={kind?:'screen'|'modal'|'drawer';id:string;title:string;platform:'web'|'mobile'|null;parentId:string|null;ref:AutoPageRef;template:string;dynamic:boolean;selector?:string};
const attr=(n:any,k:string)=>n?.attrs?.find((a:any)=>a.name===k)?.value||'';
const text=(n:any):string=>n?.nodeName==='#text'?n.value:['script','style','template'].includes(n?.tagName)?'':(n?.childNodes||[]).map(text).join('');
const walk=(node:any,visit:(n:any,parent:any)=>void,parent:any=null)=>{if(!node||typeof node!=='object')return;visit(node,parent);for(const [key,value]of Object.entries(node)){if(['parent','parentNode','loc','sourceCodeLocation'].includes(key))continue;if(Array.isArray(value)){for(const child of value)if(child&&typeof child==='object')walk(child,visit,node);}else if(value&&typeof value==='object')walk(value,visit,node);}};
const literal=(n:any):string|null=>n?.type==='Literal'&&typeof n.value==='string'?n.value:n?.type==='TemplateLiteral'&&!n.expressions.length?n.quasis.map((q:any)=>q.value.cooked).join(''):null;
const identifier=(n:any):string=>n?.type==='Identifier'?n.name:n?.type==='MemberExpression'&&!n.computed?identifier(n.object)+'.'+n.property?.name:'';
const markup=(node:any)=>{let best='';walk(node,n=>{const value=n.type==='TemplateLiteral'?n.quasis.map((q:any)=>q.value.cooked||'').join(''):literal(n);if(value&&/<[a-z][\w:-]*\b/i.test(value)&&value.length>best.length)best=value;});return best;};
const heading=(html:string)=>{const doc:any=parseFragment(html);let result='';const visit=(n:any)=>{if(!result&&(/^h[1-3]$/.test(n.tagName||'')||attr(n,'role')==='heading'))result=text(n).replace(/\s+/g,' ').trim();if(!['script','style','template'].includes(n.tagName))for(const c of n.childNodes||[])visit(c);};visit(doc);return result;};
const pageId=(key:string)=>'pm-auto-'+prototypeIdentityDigest(key,16);
function htmlNodes(source:string){const doc:any=/<html\b|<!doctype/i.test(source)?parseHtml(source,{sourceCodeLocationInfo:true}):parseFragment(source,{sourceCodeLocationInfo:true});const nodes:any[]=[];const visit=(n:any)=>{if(n.tagName)nodes.push(n);if(!['script','style','template'].includes(n.tagName))for(const c of n.childNodes||[])visit(c);};visit(doc);return nodes;}
function isMarked(n:any){return /(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n,'class'))||!!attr(n,'data-pm-surface-kind')||!!attr(n,'data-scope')||!!attr(n,'data-scope-id')||n.tagName==='dialog'||['dialog','alertdialog'].includes(attr(n,'role'));}
function isInsideMarked(n:any){for(let p=n;p;p=p.parentNode)if(isMarked(p))return true;return false;}
function getDocumentTarget(n:any,variables:Map<string,any>,seen=new Set<string>()):string{
 if(n?.type==='Identifier'){if(seen.has(n.name))return '';seen.add(n.name);const value=variables.get(n.name);if(value?.type==='CallExpression'&&identifier(value.callee)==='document.createElement')return '@binding:'+n.name;return getDocumentTarget(value,variables,seen);}
 if(identifier(n)==='document.body')return '@body';
 if(n?.type==='CallExpression'&&identifier(n.callee)==='document.getElementById')return literal(n.arguments[0])||'';
 if(n?.type==='CallExpression'&&identifier(n.callee)==='document.querySelector'){const selector=literal(n.arguments[0]);if(selector==='body')return '@body';return selector?.match(/^#([\w-]+)$/)?.[1]||'';}
 return '';
}
export function discoverPrototypeAutoPages(source:string):AutoPageEntry[]{
 if(!source.trim())return [];
 const nodes=htmlNodes(source),byId=new Map(nodes.filter(n=>attr(n,'id')).map(n=>[attr(n,'id'),n]));
 const scripts=nodes.filter(n=>n.tagName==='script'&&!attr(n,'src')&&!n.attrs?.some((a:any)=>/^data-pm-/.test(a.name))&&(!attr(n,'type')||/^(module|(?:text|application)\/(?:java|ecma)script)$/i.test(attr(n,'type'))));
 const entries:AutoPageEntry[]=[],functions:any[]=[],variables=new Map<string,any>(),objects=new Map<string,any>();
 const calls:Array<{name:string;argument:string|null;label?:string;node?:any;offset?:number;scriptEnd?:number;inline?:any}>=[];
 const staticTargets=new Set<string>(),selectors=new Set<string>();
 for(const script of scripts){const loc=script.sourceCodeLocation;if(!loc?.startTag)continue;const offset=loc.startTag.endOffset,body=source.slice(offset,loc.endTag?.startOffset??loc.endOffset);let ast:any;try{ast=parseJs(body,{ecmaVersion:'latest',sourceType:attr(script,'type')==='module'?'module':'script'});}catch{continue;}
  walk(ast,(n,parent)=>{if(n.type==='VariableDeclarator'&&n.id?.type==='Identifier'){variables.set(n.id.name,n.init);if(n.init?.type==='ObjectExpression')objects.set(n.id.name,{node:n.init,offset,scriptEnd:loc.endTag?.startOffset??loc.endOffset});}
   if(n.type==='FunctionDeclaration'&&n.id?.name)functions.push({name:n.id.name,node:n,offset,scriptEnd:loc.endTag?.startOffset??loc.endOffset});
   if(n.type==='VariableDeclarator'&&n.id?.type==='Identifier'&&['ArrowFunctionExpression','FunctionExpression'].includes(n.init?.type))functions.push({name:n.id.name,node:n.init,offset,scriptEnd:loc.endTag?.startOffset??loc.endOffset});
   if(n.type==='AssignmentExpression'&&['ArrowFunctionExpression','FunctionExpression'].includes(n.right?.type)){const name=identifier(n.left);if(/^(?:window\.)?[A-Za-z_$][\w$]*$/.test(name))functions.push({name:name.replace(/^window\./,''),node:n.right,offset,scriptEnd:loc.endTag?.startOffset??loc.endOffset});}
   if(n.type==='CallExpression'){
    const name=identifier(n.callee);if(name&&n.arguments.length<=1)calls.push({name:name.replace(/^window\./,''),argument:literal(n.arguments[0]),node:n,offset,scriptEnd:loc.endTag?.startOffset??loc.endOffset});
    if(name==='document.querySelectorAll'){const selector=literal(n.arguments[0]);if(selector&&/^\.[\w-]+$/.test(selector)&&/\.(?:display|classList)|\bhidden\b/.test(body))selectors.add(selector.slice(1));}
   }
  });
 }
 for(const [owner,object] of objects)for(const property of object.node.properties){
  if(property.type!=='Property'||property.computed||!['FunctionExpression','ArrowFunctionExpression'].includes(property.value?.type))continue;
  const key=property.key.name??literal(property.key);if(typeof key!=='string'||!/^[$A-Z_a-z][$\w]*$/.test(key))continue;
  functions.push({name:owner+'.'+key,node:property.value,offset:object.offset,scriptEnd:object.scriptEnd});
 }
 // Inline navigation is evidence even when the function name is authored freely.
 for(const n of nodes){if(['script','style','template'].includes(n.tagName))continue;for(const a of n.attrs||[])if(/^on/.test(a.name)){let ast:any;try{ast=parseJs(a.value,{ecmaVersion:'latest',allowReturnOutsideFunction:true});}catch{continue;}walk(ast,x=>{if(x.type==='CallExpression'){const name=identifier(x.callee).replace(/^window\./,'');if(name&&x.arguments.length<=1){const argument=literal(x.arguments[0]);calls.push({name,argument,label:text(n).trim(),inline:n});if(argument&&byId.has(argument)&&(!name.startsWith('document.')||/\.hidden\s*=|\.style\.display\s*=|\.classList\.(?:add|toggle|remove)/.test(a.value)))staticTargets.add(argument);}}});}}
 const usedContainers=new Set<string>();
 for(const fn of functions){let containerId='';const maps=new Set<string>(),switches:any[]=[];
  walk(fn.node.body,n=>{
   if(n.type==='AssignmentExpression'&&n.left?.type==='MemberExpression'&&['innerHTML','outerHTML','textContent'].includes(n.left.property?.name)){const id=getDocumentTarget(n.left.object,variables);if(id)containerId=id;}
   if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&['replaceChildren','appendChild','append'].includes(n.callee.property?.name)){const id=getDocumentTarget(n.callee.object,variables);if(id)containerId=id;}
   if(n.type==='MemberExpression'&&n.object?.type==='Identifier'&&objects.has(n.object.name))maps.add(n.object.name);
   if(n.type==='SwitchStatement')switches.push(n);
  });
  const container=containerId==='@body'?nodes.find(n=>n.tagName==='body'):containerId.startsWith('@binding:')?{tagName:literal(variables.get(containerId.slice(9))?.arguments?.[0]),attrs:[],parentNode:nodes.find(n=>n.tagName==='body')}:byId.get(containerId);if(!container||!['body','main','div','section','article'].includes(container.tagName)||isInsideMarked(container))continue;
  // Transient notifications are feedback, not navigable pages. A function name alone is not a page.
  const transientHint=[fn.name,containerId,attr(container,'class')].join(' ');
  const businessMarkup=/<(?:h[1-3]|main|section|form|table|input|select|textarea)\b/i.test(markup(fn.node));
  if(['status','alert','log','tooltip'].includes(attr(container,'role'))||attr(container,'aria-live')||(/(?:toast|snackbar|notify|notification|tooltip)/i.test(transientHint)&&!businessMarkup))continue;
  const parameter=fn.node.params?.[0]?.name||fn.node.params?.[0]?.left?.name||'';
  const fnCalls=calls.filter(c=>c.name===fn.name);
  // Updating navigation chrome does not create a business page. Inspect DOM
  // ownership and rendered content, never blacklist particular function names.
  let chrome=false;for(let owner=container;owner;owner=owner.parentNode){if(['header','nav'].includes(owner.tagName)||['navigation','tablist','toolbar'].includes(attr(owner,'role'))){chrome=true;break;}}
  if(chrome)continue;
  let constructsPage=false;walk(fn.node.body,node=>{if(node.type==='CallExpression'&&identifier(node.callee)==='document.createElement'&&/^(?:h[1-3]|main|section|article|form|table|input|select|textarea|canvas)$/.test(literal(node.arguments?.[0])||''))constructsPage=true;});
  const mappedMarkup=[...maps].some(name=>Boolean(markup(objects.get(name)?.node)));
  if(!businessMarkup&&!mappedMarkup&&!constructsPage&&!fnCalls.some(call=>call.inline))continue;

  const add=(key:string,ref:AutoPageRef,template:string)=>{
   const call=fnCalls.find(c=>(c.argument||'')===key&&c.label);const title=heading(template)||call?.label||key||heading(markup(fn.node))||fn.name;
   if(!title)return;
   entries.push({id:pageId(fn.name+'\0'+key),title,platform:(()=>{for(let n=container;n;n=n.parentNode){const p=attr(n,'data-pm-platform');if(p==='mobile'||p==='web')return p;}return null;})(),parentId:null,ref:{...ref,functionName:fn.name,...(key?{argument:key}:{}),containerId,parameter,bodyStart:fn.offset+(fn.node.body?.start||0),bodyEnd:fn.offset+(fn.node.body?.end||0),instrumentAt:fn.offset+((fn.node.body?.body||[]).filter((n:any,i:number,all:any[])=>n.directive&&all.slice(0,i).every(x=>x.directive)).at(-1)?.end??(fn.node.body?.start||0)+1),scriptEnd:fn.scriptEnd,expressionBody:fn.node.body?.type!=='BlockStatement'},template,dynamic:true});usedContainers.add(containerId);
  };
  for(const mapName of maps){const object=objects.get(mapName);const props=object.node.properties.filter((p:any)=>p.type==='Property'&&!p.computed&&markup(p.value));if(props.length<1)continue;
   for(const property of props){const key=property.key.name??literal(property.key);if(typeof key!=='string')continue;add(key,{kind:'property',start:object.offset+property.start,end:object.offset+property.end,scriptStart:object.offset,owner:mapName,key},markup(property.value));}
  }
  if(entries.some(e=>e.ref.functionName===fn.name))continue;
  for(const branch of switches)for(const item of branch.cases){const key=literal(item.test),template=markup(item);if(key&&template)add(key,{kind:'case',start:fn.offset+item.start,end:fn.offset+item.end,scriptStart:fn.offset,key},template);}
  if(entries.some(e=>e.ref.functionName===fn.name))continue;
  const argumentsUsed=[...new Set(fnCalls.map(c=>c.argument).filter((x):x is string=>x!==null))];
  if(argumentsUsed.length)for(const key of argumentsUsed)add(key,{kind:'renderer',start:fn.offset+fn.node.start,end:fn.offset+fn.node.end,scriptStart:fn.offset},markup(fn.node));
  else if(fnCalls.length)add('',{kind:'function',start:fn.offset+fn.node.start,end:fn.offset+fn.node.end,scriptStart:fn.offset},markup(fn.node));
 }
 // Resolve child pages from template-local controls. Global menus declare roots.
 const rootIds=new Set(entries.filter(e=>calls.some(c=>c.name===e.ref.functionName&&(c.argument||'')===(e.ref.argument||'')&&c.inline)).map(e=>e.id));
 const incoming=new Map<string,Set<string>>();
 for(const entry of entries)for(const node of htmlNodes(entry.template)){
  let inNav=false;for(let parent=node;parent;parent=parent.parentNode)if(parent.tagName==='nav')inNav=true;if(inNav)continue;
  for(const attribute of node.attrs||[]){if(!/^on/.test(attribute.name))continue;let tree:any;try{tree=parseJs(attribute.value,{ecmaVersion:'latest',allowReturnOutsideFunction:true});}catch{continue;}
   walk(tree,call=>{if(call.type!=='CallExpression')return;const fn=identifier(call.callee).replace(/^window\./,'');const arg=literal(call.arguments[0])||'';
    for(const target of entries)if(target.id!==entry.id&&target.ref.functionName===fn&&(target.ref.argument||'')===arg){const set=incoming.get(target.id)||new Set<string>();set.add(entry.id);incoming.set(target.id,set);}
   });
  }
 }

 for(const entry of entries){const parents=incoming.get(entry.id);if(!rootIds.has(entry.id)&&parents?.size===1)entry.parentId=[...parents][0];}
 // Static unmarked siblings are identified by actual navigation/toggle evidence.
 const candidates=nodes.filter(n=>!isMarked(n)&&!isInsideMarked(n)&&!usedContainers.has(attr(n,'id'))&&['main','section','article','div'].includes(n.tagName)&&!!n.sourceCodeLocation&&((staticTargets.has(attr(n,'id')))||attr(n,'class').split(/\s+/).some((c:string)=>selectors.has(c)))&&(!!heading(source.slice(n.sourceCodeLocation.startOffset,n.sourceCodeLocation.endOffset))||calls.some(c=>c.inline&&c.argument===attr(n,'id')&&c.label&&!c.name.startsWith('document.'))));
 if(!candidates.length&&!entries.length&&!nodes.some(n=>isMarked(n)&&n.tagName!=='dialog'&&!['dialog','alertdialog'].includes(attr(n,'role'))&&!/(?:^|\s)(modal|drawer)(?:\s|$)/.test(attr(n,'class')))){
  const mains=nodes.filter(n=>n.tagName==='main'&&!!heading(source.slice(n.sourceCodeLocation?.startOffset||0,n.sourceCodeLocation?.endOffset||0)));
  if(mains.length===1)candidates.push(mains[0]);
  else {const roots=nodes.filter(n=>n.parentNode?.tagName==='body'&&['div','section','article'].includes(n.tagName)&&n.sourceCodeLocation&&heading(source.slice(n.sourceCodeLocation.startOffset,n.sourceCodeLocation.endOffset)));if(roots.length===1)candidates.push(roots[0]);else {const body=nodes.find(n=>n.tagName==='body'&&n.sourceCodeLocation?.startTag);if(body&&heading(source))candidates.push(body);}}
 }
 for(const n of candidates){const loc=n.sourceCodeLocation;const template=source.slice(loc.startOffset,loc.endOffset),title=attr(n,'aria-label')||calls.find(c=>c.inline&&c.argument===attr(n,'id')&&(()=>{for(let p=c.inline;p;p=p.parentNode)if(['nav','aside'].includes(p.tagName))return true;return false;})())?.label||heading(template)||attr(n,'id');if(!title)continue;const knownView=attr(n,'class').split(/\s+/).some((c:string)=>selectors.has(c));const popup=!knownView&&n.attrs?.some((a:any)=>a.name==='hidden')&&calls.some(c=>c.inline&&c.argument===attr(n,'id')&&c.name==='document.getElementById'&&/\.hidden\s*=\s*false/.test((c.inline.attrs||[]).map((a:any)=>a.value).join(' ')));
 entries.push({kind:popup?'modal':'screen',id:attr(n,'id')||pageId(n.tagName+'\0'+title),title,platform:attr(n,'data-pm-platform')==='mobile'?'mobile':null,parentId:null,ref:{kind:'static',start:loc.startOffset,end:loc.endOffset},template,dynamic:false});}
 // Infer static children from actual local navigation, with global menus as roots.
 const staticPages=entries.filter(e=>!e.dynamic),staticIncoming=new Map<string,Set<string>>(),globalStatic=new Set<string>();
 for(const c of calls.filter(c=>c.inline&&c.argument)){
  const target=staticPages.find(e=>e.id===c.argument);if(!target)continue;
  let inMenu=false;for(let p=c.inline;p;p=p.parentNode)if(['nav','aside'].includes(p.tagName))inMenu=true;
  if(inMenu){globalStatic.add(target.id);continue;}
  const at=c.inline.sourceCodeLocation?.startOffset;
  const owner=staticPages.filter(e=>e.id!==target.id&&at>=e.ref.start&&at<e.ref.end).sort((a,b)=>(a.ref.end-a.ref.start)-(b.ref.end-b.ref.start))[0];
  if(owner){const set=staticIncoming.get(target.id)||new Set<string>();set.add(owner.id);staticIncoming.set(target.id,set);}
 }
 for(const e of staticPages){const parents=staticIncoming.get(e.id);if(!globalStatic.has(e.id)&&parents?.size===1)e.parentId=[...parents][0];}
 for(const e of entries){const seen=new Set([e.id]);for(let p=e.parentId;p;){if(seen.has(p)){e.parentId=null;break;}seen.add(p);p=entries.find(x=>x.id===p)?.parentId||null;}}
 return entries;
}
/** Add only host identities to static markup. Business script and CSS bytes survive. */
export function indexUnmarkedPrototypeSource(source:string):string{
 const entries=discoverPrototypeAutoPages(source).filter(e=>!e.dynamic);let result=source;
 for(const e of entries.sort((a,b)=>b.ref.start-a.ref.start)){const open=source.slice(e.ref.start).match(/^<[A-Za-z][\w:-]*\b(?:[^>"']|"[^"]*"|'[^']*')*>/)?.[0];if(!open)continue;const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');let attrs=` data-pm-surface-kind="${e.kind||'screen'}" data-scope="${escape(e.title)}"`;if(e.parentId)attrs+=` data-parent-screen="${escape(e.parentId)}"`;if(!/\bid\s*=/i.test(open))attrs+=` id="${escape(e.id)}"`;result=result.slice(0,e.ref.start)+open.replace(/>$/,attrs+'>')+result.slice(e.ref.start+open.length);}
 return result;
}
export function autoPageSourceHtml(source:string,entry:AutoPageEntry):string{return entry.dynamic?entry.template:source.slice(entry.ref.start,entry.ref.end);}

/** Precise identity protection for automatically discovered pages outside the task. */
export function assertUnrelatedAutoPagesRetained(before:string,after:string,scopes:string[],surfaceIds:string[]=[]):void{
 const old=discoverPrototypeAutoPages(before),next=discoverPrototypeAutoPages(after);
 if(!old.length)return;
 const normalize=(v:string)=>v.replace(/\s+/g,'').toLowerCase();
 const allowed=new Set(surfaceIds);for(const e of old)if(scopes.some(s=>normalize(s)===normalize(e.title)))allowed.add(e.id);
 let changed=true;while(changed){changed=false;for(const e of old)if(e.parentId&&allowed.has(e.parentId)&&!allowed.has(e.id)){allowed.add(e.id);changed=true;}}
 const retainedIds=new Set(htmlNodes(after).map(n=>attr(n,'id')).filter(Boolean));
 const missing=old.filter(e=>!allowed.has(e.id)&&!retainedIds.has(e.id)&&!next.some(n=>n.id===e.id)&&next.filter(n=>n.title===e.title&&n.platform===e.platform).length!==1);
 if(missing.length)throw new Error('候选原型遗漏非本次需求页面：'+missing.map(e=>e.title).join('、')+'；正式原型保持不变');
}
