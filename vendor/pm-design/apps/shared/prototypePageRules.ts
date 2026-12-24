import {resolvePrototypePlatform} from './prototypePlatform';
import {parse as parseJs} from 'acorn';
import type {AutoPageEntry} from './prototypeAutoPageIndex';
/** Canonical page semantics. Source and live-DOM adapters use these same rules. */
export type PageKind = 'screen' | 'modal' | 'drawer';
export type PageNode = {tag:string; attrs:Record<string,string>; parent:number; start:number; end:number; text?:string; inNav?:boolean};
export type PrototypePage = {auto?:AutoPageEntry;manual?:boolean;id:string; kind:PageKind; scope:string; scopeId:string; title:string; label:string; platform:'web'|'mobile'|null; parentId:string|null; embedded:boolean; root:boolean; shared:boolean; nodeIndex:number; start:number; end:number};
export type PrototypePageModel = {pages:PrototypePage[]; auxiliaries:Array<{id:string;parentId:string|null;start:number;end:number;nodeIndex:number}>; issues:Array<{code:string;id:string}>};
const tokens=(value:string)=>String(value||'').toLowerCase().split(/\s+/).filter(Boolean);
const excluded=new Set(['script','style','template','textarea','title']);
const structural=new Set(['modal-header','modal-body','modal-footer','modal-close','drawer-header','drawer-body','drawer-footer','drawer-close']);
export function classifyPrototypePage(tag:string,attrs:Record<string,string>,mobileOwner=false):PageKind|null {
 if(excluded.has(tag))return null;
 const c=tokens(attrs.class);
 if(c.some(t=>structural.has(t))||c.some(t=>/^(?:modal|drawer)-overlay$/.test(t)))return null;
 if(c.includes('screen'))return 'screen';
 if(c.includes('drawer'))return 'drawer';
 if(c.includes('modal')||tag==='dialog'||attrs.role==='dialog'||attrs.role==='alertdialog')return 'modal';
 const declared=attrs['data-pm-surface-kind'];
 if(['screen','modal','drawer'].includes(declared))return declared as PageKind;
 if(mobileOwner&&attrs.id&&['detail','page','screen'].includes(attrs['data-pm-component'])&&c.some(t=>/(?:^|[-_])page$/.test(t)))return 'screen';
 // Legacy data-scope roots remain supported, never promote controls or fields.
 if((attrs['data-scope']||attrs['data-title']||attrs['data-scope-id']&&attrs.id)&&!['a','button','input','select','option','label','span','p','td','th','li','img','svg'].includes(tag)){
  if(/drawer|抽屉|侧滑/i.test(attrs.id+' '+(attrs['data-title']||attrs['data-scope'])))return 'drawer';
  if(attrs['data-parent-screen']||attrs['data-host-screen'])return 'modal';
  if(/modal|dialog|弹窗|对话框|浮层|弹层/i.test(attrs.id+' '+(attrs['data-title']||attrs['data-scope'])))return 'modal';
  return 'screen';
 }
 return null;
}
/** Read literal references from event ASTs; authored function names carry no meaning. */
export function prototypeHandlerReferences(source:string):string[]{
 const result=new Set<string>();let tree:any;
 try{tree=parseJs(source,{ecmaVersion:'latest',allowReturnOutsideFunction:true});}catch{return [];}
 const walk=(node:any)=>{if(!node||typeof node!=='object')return;
  if(node.type==='CallExpression')for(const arg of node.arguments||[])if(arg.type==='Literal'&&typeof arg.value==='string')result.add(arg.value);
  for(const [key,value] of Object.entries(node)){if(key==='start'||key==='end')continue;if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}
 };walk(tree);return [...result];
}
export function buildPrototypePageModel(nodes:PageNode[]):PrototypePageModel {
 const pages:PrototypePage[]=[],issues:PrototypePageModel['issues']=[];
 const byNode=new Map<number,PrototypePage>();
 const ancestors=(index:number)=>{const out:number[]=[];for(let i=nodes[index]?.parent;i>=0;i=nodes[i]?.parent)out.push(i);return out;};
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i],a=n.attrs;
  const host=ancestors(i).map(j=>byNode.get(j)).find(p=>p?.kind==='screen');
  const owner=a['data-parent-screen']||a['data-host-screen']||a['data-pm-owner']||a['data-pm-library-owner'];
  const mobileOwner=Boolean(host?.platform==='mobile'&&owner===host.id);
  const kind=classifyPrototypePage(n.tag,a,mobileOwner);if(!kind)continue;
  const explicitParent=a['data-parent-screen']||a['data-host-screen']||(mobileOwner?owner:'');
  const heading=nodes.find((child,index)=>index>i&&ancestors(index).includes(i)&&(/^h[1-4]$/.test(child.tag)||tokens(child.attrs.class).some(c=>c==='modal-title'||c==='drawer-title')))?.text||'';
  const label=a['data-title']||a['aria-label']||(kind!=='screen'?heading:'');
  const p:PrototypePage={manual:a['data-pm-builder']==='1',id:a.id||'',kind,scope:a['data-scope']||(mobileOwner?host?.scope:'')||'',scopeId:a['data-scope-id']||'',title:label||a['data-scope']||a.id||'',label,platform:resolvePrototypePlatform(a),parentId:explicitParent||null,embedded:a['data-pm-embedded']==='1',root:false,shared:false,nodeIndex:i,start:n.start,end:n.end};
  byNode.set(i,p);pages.push(p);
 }
 // A legacy scoped wrapper is not a second page when it contains a declared screen.
 for(let i=pages.length-1;i>=0;i--){const p=pages[i],a=nodes[p.nodeIndex].attrs;
  const declared=tokens(a.class).some(c=>['screen','modal','drawer'].includes(c))||a['data-pm-surface-kind']||a['data-scope-id']||a.role==='dialog'||nodes[p.nodeIndex].tag==='dialog';
  if(!declared&&pages.some(child=>child!==p&&child.kind==='screen'&&ancestors(child.nodeIndex).includes(p.nodeIndex))){pages.splice(i,1);byNode.delete(p.nodeIndex);}
 }
 const byId=new Map<string,PrototypePage>();const duplicates=new Set<string>();
 for(const p of pages)if(p.id){if(byId.has(p.id)){duplicates.add(p.id);issues.push({code:'duplicate-page-id',id:p.id});}else byId.set(p.id,p);}
 const incoming=new Map<string,Set<string>>();
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i];if(n.inNav)continue;
  const owner=byNode.get(i)||ancestors(i).map(j=>byNode.get(j)).find(Boolean);if(!owner?.id)continue;
  const handlers=Object.entries(n.attrs).filter(([k])=>/^on/.test(k)).map(([,v])=>v).join(' ');
  const target=n.attrs['data-pm-target']||'';
  const targets=[target,n.attrs['aria-controls'],n.attrs.href?.startsWith('#')?n.attrs.href.slice(1):'',...prototypeHandlerReferences(handlers)].filter(Boolean);
  for(const id of targets)if(id!==owner.id&&byId.has(id)){const set=incoming.get(id)||new Set<string>();set.add(owner.id);incoming.set(id,set);}
 }
 for(const p of pages){
  const n=nodes[p.nodeIndex],a=n.attrs;
  const enclosing=ancestors(p.nodeIndex).map(j=>byNode.get(j)).find(Boolean);
  const explicitOwner=a['data-pm-owner']||a['data-pm-library-owner'];
  if(!p.parentId&&explicitOwner&&explicitOwner!==p.id&&byId.has(explicitOwner))p.parentId=explicitOwner;
  if(!p.parentId&&enclosing?.id&&(!p.scopeId||!enclosing.scopeId||p.scopeId===enclosing.scopeId)&&(p.kind!=='screen'||!p.scope||!enclosing.scope||p.scope===enclosing.scope))p.parentId=enclosing.id;
  const triggers=incoming.get(p.id);
  if(!p.parentId&&triggers?.size===1&&(p.kind!=='screen'||!p.scope))p.parentId=[...triggers][0];
  if(!p.parentId&&triggers&&triggers.size>1)p.shared=true;
  const parent=p.parentId?byId.get(p.parentId):undefined;
  if(p.parentId&&(!parent||duplicates.has(p.parentId)||p.scopeId&&parent.scopeId&&p.scopeId!==parent.scopeId)){
   issues.push({code:parent&&p.scopeId&&parent.scopeId&&p.scopeId!==parent.scopeId?'foreign-page-owner':'unresolved-page-owner',id:p.id});
  }
  const scopeKey=(value:string)=>value.replace(/\s+/g,'').toLowerCase();
  const otherScopeRoot=parent&&pages.some(other=>other!==p&&other.kind==='screen'&&other.id!==parent.id&&!other.parentId&&other.scope&&scopeKey(other.scope)===scopeKey(p.scope)&&!ancestors(other.nodeIndex).includes(parent.nodeIndex));
  if(parent&&p.scope&&parent.scope&&scopeKey(p.scope)!==scopeKey(parent.scope)&&!(p.scopeId&&p.scopeId===parent.scopeId)&&otherScopeRoot){
   // A known independent scope contradicts the legacy parent hint. A detail's
   // display name alone is not such evidence; explicit ownership still wins.
   issues.push({code:'foreign-page-owner',id:p.id});
  }
  if(duplicates.has(p.id))p.embedded=true;
 }
 for(const p of pages){
  const seen=new Set([p.id]);let parent=p.parentId;
  while(parent){if(seen.has(parent)){issues.push({code:'cyclic-page-owner',id:p.id});p.parentId=null;p.embedded=true;break;}seen.add(parent);parent=byId.get(parent)?.parentId||null;}
  p.root=!p.parentId&&!p.embedded&&!p.shared&&!nodes[p.nodeIndex].attrs['data-pm-auto-action'];
 }
 // Inherit platform only from a proven owning page, never from a neighbour.
 for(let pass=0;pass<pages.length;pass++){let changed=false;for(const p of pages)if(!p.platform&&p.parentId){const v=byId.get(p.parentId)?.platform;if(v){p.platform=v;changed=true;}}if(!changed)break;}
 const auxiliaries=nodes.flatMap((n,nodeIndex)=>tokens(n.attrs.class).some(c=>c==='modal-overlay'||c==='drawer-overlay')?[{id:n.attrs.id||'',parentId:n.attrs['data-parent-screen']||n.attrs['data-host-screen']||ancestors(nodeIndex).map(j=>byNode.get(j)?.id).find(Boolean)||null,start:n.start,end:n.end,nodeIndex}]:[]);
 return {pages,issues,auxiliaries};
}
export function ownedPrototypePageIds(model:PrototypePageModel,rootId:string,scopeId?:string,includeScopeSiblings=false):string[]{
 const root=model.pages.filter(p=>p.id===rootId);if(root.length!==1||model.issues.some(i=>i.id===rootId&&i.code==='duplicate-page-id'))return [];
 scopeId=scopeId||root[0].scopeId;
 if(model.issues.some(i=>i.id===rootId&&i.code==='cyclic-page-owner'))return [rootId];
 const owned=new Set([rootId]);
 if(includeScopeSiblings&&scopeId)for(const page of model.pages)if(page.id&&page.scopeId===scopeId&&!page.shared&&!model.issues.some(i=>i.id===page.id&&['cyclic-page-owner','duplicate-page-id'].includes(i.code)))owned.add(page.id);
 for(let pass=0;pass<model.pages.length;pass++){let changed=false;for(const p of model.pages){if(!p.id||owned.has(p.id)||p.shared||model.issues.some(i=>i.id===p.id&&['foreign-page-owner','cyclic-page-owner','duplicate-page-id'].includes(i.code))||!p.parentId||!owned.has(p.parentId))continue;if(scopeId&&p.scopeId&&p.scopeId!==scopeId)continue;owned.add(p.id);changed=true;}if(!changed)break;}
 return [...owned];
}
type DomModel={model:PrototypePageModel;elements:Element[]};
const domCache=new WeakMap<Document,{value?:DomModel;dirty:boolean;observer:MutationObserver}>();
const semanticClass=(value:string)=>tokens(value).filter(t=>['screen','modal','drawer','modal-overlay','drawer-overlay',...structural].includes(t)||/(?:^|[-_])page$/.test(t)).sort().join(' ');
const semanticMutation=(records:MutationRecord[])=>records.some(r=>r.type==='childList'?[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1):r.attributeName!=='class'||semanticClass(r.oldValue||'')!==semanticClass((r.target as Element).getAttribute('class')||''));
/** DOM adapter: the browser's parsed tree uses the same classifier and ownership model. */
export function prototypeDomPageModel(doc:Document):DomModel {
 let cached=domCache.get(doc);
 if(!cached&&typeof doc.defaultView?.MutationObserver==='function'){
  const observer=new doc.defaultView.MutationObserver(records=>{const entry=domCache.get(doc);if(entry&&semanticMutation(records))entry.dirty=true;});
  observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['class','id','role','data-scope','data-title','aria-label','data-scope-id','data-pm-platform','data-parent-screen','data-host-screen','data-pm-owner','data-pm-library-owner','data-pm-component','data-pm-embedded','data-pm-auto-action','data-pm-surface-kind','data-pm-target','onclick','onchange','onsubmit']});
  cached={dirty:true,observer};domCache.set(doc,cached);
 }
 if(cached&&semanticMutation(cached.observer.takeRecords()))cached.dirty=true;
 if(cached?.value&&!cached.dirty)return cached.value;
 const nodes:PageNode[]=[],elements:Element[]=[];
 const visit=(el:Element,parent:number,inNav:boolean)=>{const tag=el.tagName.toLowerCase();if(excluded.has(tag))return;const index=nodes.length;elements.push(el);nodes.push({tag,attrs:Object.fromEntries(Array.from(el.attributes,a=>[a.name,a.value])),parent,start:-1,end:-1,text:/^h[1-4]$/.test(tag)||tokens(el.getAttribute('class')||'').some(c=>c==='modal-title'||c==='drawer-title')?(el.textContent||'').replace(/\s+/g,' ').trim():undefined,inNav:inNav||tag==='nav'});for(const child of Array.from(el.children))visit(child,index,inNav||tag==='nav');};
 if(doc.documentElement)visit(doc.documentElement,-1,false);const value={model:buildPrototypePageModel(nodes),elements};if(cached){cached.value=value;cached.dirty=false;}return value;
}
export function prototypeDomScreens(doc:Document):Element[]{const {model,elements}=prototypeDomPageModel(doc);return model.pages.filter(p=>p.kind==='screen').map(p=>elements[p.nodeIndex]);}
