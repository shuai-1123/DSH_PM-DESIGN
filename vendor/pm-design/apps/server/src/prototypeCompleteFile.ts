import {parse as parseHtml} from 'parse5';
import {parse as parseJs} from 'acorn';
import {mapCssRuleSelectors} from './cssScopeRules.js';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import {stripAcceptedSeal} from './prototypeAcceptedContent.js';

type Policy={allowedSurfaceIds:string[];allowedScopes:string[];allowMissingSurfaceCreation:boolean};
const attr=(n:any,key:string)=>n.attrs?.find((a:any)=>a.name===key)?.value||'';
const tidy=(s:string)=>s.replace(/\s+/g,' ').trim();
const astKey=(n:any):string=>JSON.stringify(n,(k,v)=>['start','end','loc','raw'].includes(k)?undefined:v);
/** Read-only diff guard. Never extracts, rewrites or re-merges the candidate. */
export function validateCompletePrototypeFile(base:string,candidate:string,policy:Policy):string|null{
 if(!policy.allowedSurfaceIds.length&&!policy.allowedScopes.length)return null;
 const before=listPrototypeSurfacesDeep(base),after=listPrototypeSurfacesDeep(candidate);
 const owned=new Set(policy.allowedSurfaceIds);
 if(!owned.size)for(const s of before)if(s.id&&policy.allowedScopes.includes(s.scope||''))owned.add(s.id);
 // Descendants already inside an authorised page belong to that page. New
 // sibling surfaces require an existing authorised parent, never self-authority.
 for(const s of after)if(s.id&&!before.some(old=>old.id===s.id)&&
  (s.parentScreenId&&owned.has(s.parentScreenId)||policy.allowMissingSurfaceCreation&&policy.allowedScopes.includes(s.scope||'')&&!before.some(old=>old.scope===s.scope)))owned.add(s.id);
 if(!base.trim()){
  if(after.length&&after.every(s=>!policy.allowedScopes.length||policy.allowedScopes.includes(s.scope||'')))return null;
  return '完整文件没有本轮授权的新页面';
 }
 for(const id of policy.allowedSurfaceIds)if(before.some(s=>s.id===id)&&!after.some(s=>s.id===id))return `完整文件丢失授权表面 ${id}，请保留稳定 ID`;
 for(const old of before.filter(s=>s.id&&owned.has(s.id))){
  const next=after.find(s=>s.id===old.id);if(!next)continue;
  for(const name of ['data-scope','data-scope-id','data-pm-platform','data-parent-screen']){
   const get=(html:string)=>{let value='';const walk=(n:any)=>{if(attr(n,'id')===old.id)value=attr(n,name);for(const c of n.childNodes||[])walk(c);};walk(parseHtml(html));return value;};
   if(get(old.html)!==get(next.html))return `完整文件改变了目标 ${old.id} 的稳定属性 ${name}`;
  }
 }
 const allIds=new Set<string>(),ownedIds=new Set<string>([...owned,...[...owned].flatMap(id=>[id+'Overlay',id+'Backdrop'])]),ownedClasses=new Set<string>(),lockedClasses=new Set<string>();
 const css=(source:string)=>[...source.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)];
 const scripts=(source:string)=>[...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
 const index=(source:string)=>{const walk=(n:any,inside=false)=>{
  inside=inside||owned.has(attr(n,'id'));const id=attr(n,'id');if(id){allIds.add(id);if(inside)ownedIds.add(id);}
  for(const c of attr(n,'class').split(/\s+/).filter(Boolean))(inside?ownedClasses:lockedClasses).add(c);
  for(const child of n.childNodes||[])walk(child,inside);
 };walk(parseHtml(source));};index(base);index(candidate);
 const comparable=(source:string)=>{
  const walk=(n:any):any=>{
   if(owned.has(attr(n,'id')))return null;
   if(n.tagName==='style'||n.tagName==='script')return null;
   // A backdrop can be removed when its exact owning modal becomes a page.
   if([...owned].some(id=>attr(n,'id')===id+'Overlay'||attr(n,'id')===id+'Backdrop'))return null;
   if(n.nodeName==='#comment')return null;
   if(n.nodeName==='#text')return tidy(n.value||'')||null;
   return [n.tagName||n.nodeName,(n.attrs||[]).map((a:any)=>[a.name,a.value]).sort(),(n.childNodes||[]).map(walk).filter((x:any)=>x!==null)];
  };return JSON.stringify(walk(parseHtml(stripAcceptedSeal(source))));
 };
 if(comparable(base)!==comparable(candidate))return '完整文件改动涉及未授权的页面、菜单或文档结构，请还原范围外改动；系统不会截取片段覆盖原文件';
 const isOwnedSelector=(selector:string)=>{
  // A positive scoped ancestor is required; :not(#target), sibling escapes and
  // broad tag selectors do not grant permission over the rest of the document.
  if(/[+~]/.test(selector))return false;
  const id=selector.match(/^(?:#([\w-]+)|:where\(#([\w-]+)\)|:is\(#([\w-]+)\))(?=[\s.#[:>]|$)/);
  if(id)return ownedIds.has(id[1]||id[2]||id[3]);
  const cls=selector.match(/^\.([\w-]+)(?=[\s.#[:>]|$)/)?.[1];
  return !!cls&&ownedClasses.has(cls)&&!lockedClasses.has(cls);
 };
 const lockedCss=(source:string)=>css(source).map(m=>{
  const residual=mapCssRuleSelectors(m[2],s=>isOwnedSelector(s)?'':s);
  // Empty media containers have no effect; keep all nonempty conditions and
  // unknown at-rules intact for comparison, including keyframes and imports.
  let cleaned=residual,last='';while(last!==cleaned){last=cleaned;cleaned=cleaned.replace(/@[^{}]+\{\s*\}/g,'');}
  return cleaned.trim()?tidy(m[1])+'\0'+tidy(cleaned):'';
 }).filter(Boolean).join('\n');
 if(lockedCss(base)!==lockedCss(candidate))return '完整文件修改了未授权的公共 CSS；请将新增样式限定到目标 ID，保留其他页面及响应式规则';
 const scriptError=validateScriptDiff(scripts(base).map(m=>({attrs:m[1],body:m[2]})),scripts(candidate).map(m=>({attrs:m[1],body:m[2]})),ownedIds,allIds,new Set(before.filter(s=>s.id&&owned.has(s.id)&&s.parentScreenId).map(s=>s.parentScreenId!)));
 return scriptError;
}

function validateScriptDiff(before:Array<{attrs:string;body:string}>,after:Array<{attrs:string;body:string}>,owned:Set<string>,allIds:Set<string>,parents:Set<string>):string|null{
 if(JSON.stringify(before)===JSON.stringify(after))return null;
 const statements=(source:string):Array<{key:string;source:string;node:any}>=>{
  const tree=parseJs(source,{ecmaVersion:'latest',sourceType:'script'}) as any;
  const result:Array<{key:string;source:string;node:any}>=[];
  const visit=(nodes:any[],prefix:string)=>{let index=0;for(const node of nodes){
   // Inspect a shared IIFE by individual statements rather than treating its
   // entire body as authorised because it happens to mention the target once.
   const call=node.type==='ExpressionStatement'&&node.expression?.type==='CallExpression'?node.expression:null;
   if(call&&['ArrowFunctionExpression','FunctionExpression'].includes(call.callee?.type)&&!call.arguments.length&&call.callee.body.type==='BlockStatement'){
    if(call.callee.params.length)throw new Error('带参数的公共脚本闭包需要保持不变');
    visit(call.callee.body.body,prefix+'iife'+index+++'/');continue;
   }
   if(node.type==='VariableDeclaration'){
    for(const d of node.declarations)result.push({key:prefix+'var:'+astKey(d.id),source:source.slice(d.start,d.end),node:{kind:node.kind,...d}});
   }else result.push({key:prefix+(node.type==='FunctionDeclaration'?'fn:'+node.id.name:'stmt:'+index++),source:source.slice(node.start,node.end),node});
  }};visit(tree.body,'');return result;
 };
 const locked=new Set([...allIds].filter(id=>!owned.has(id)));
 const withoutParentVisibility=(source:string)=>{
  for(const id of parents){const escaped=id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   source=source.replace(new RegExp('(?:document\\.getElementById|get)\\(\\s*["\']'+escaped+'["\']\\s*\\)\\.(?:style\\.display|hidden)','g'),'parentVisibility');
  }return source;
 };
 const references=(source:string,ids:Set<string>)=>[...ids].some(id=>source.includes(JSON.stringify(id))||source.includes("'"+id+"'")||source.includes('#'+id));
 const sharedBranchOnly=(previous:any,next:any):boolean=>{
  if(previous.type!=='FunctionDeclaration'||next.type!==previous.type)return false;
  if(astKey({...previous,body:null})!==astKey({...next,body:null}))return false;
  const oldBody=previous.body.body;let index=0;
  for(const statement of next.body.body){
   if(index<oldBody.length&&astKey(statement)===astKey(oldBody[index])){index++;continue;}
   const condition=statement.type==='IfStatement'&&!statement.alternate?statement.test:null;
   // Only a positive comparison to an owned ID may branch ahead of otherwise
   // unchanged generic logic. Do not authorise a rewritten generic function
   // just because it happens to contain the target ID somewhere in its body.
   if(!condition||condition.type!=='BinaryExpression'||condition.operator!=='===')return false;
   const sides=[condition.left,condition.right];
   if(!sides.some(n=>n.type==='Literal'&&owned.has(n.value))||!sides.some(n=>n.type==='Identifier'&&previous.params.some((p:any)=>p.type==='Identifier'&&p.name===n.name)))return false;
  }
  return index===oldBody.length;
 };

 try{
  // External scripts and script attributes cannot be swapped to bypass checks.
  if(JSON.stringify(before.filter(s=>s.attrs.trim()).map(s=>tidy(s.attrs)))!==JSON.stringify(after.filter(s=>s.attrs.trim()).map(s=>tidy(s.attrs))))return '完整文件修改了公共 script 属性或外部脚本';
  const old=before.flatMap(s=>statements(s.body)),next=after.flatMap(s=>statements(s.body));
  // Unchanged units (including scripts for other pages) must survive verbatim
  // semantically. A changed unit must name the target and no locked DOM ID.
  const remaining=[...next];
  for(const item of old){const same=remaining.findIndex(n=>astKey(n.node)===astKey(item.node));if(same>=0){remaining.splice(same,1);continue;}
   if(references(withoutParentVisibility(item.source),locked))return '完整文件修改了其他页面依赖的公共脚本，请保持该脚本分支不变';
   const replacement=remaining.find(n=>n.key===item.key);
   if(replacement&&!references(item.source,owned)&&!sharedBranchOnly(item.node,replacement.node))return '公共函数的范围外逻辑发生变化，请保留原逻辑并使用目标 ID 条件分支';
   if(!replacement||!references(replacement.source,owned))return '完整文件删除或改写了无法归属授权目标的脚本，请保留公共逻辑并添加目标专用分支';
  }
  for(const item of remaining)if(!references(item.source,owned)||references(withoutParentVisibility(item.source),locked))return '完整文件新增或修改的脚本未限定到授权目标，请使用目标稳定 ID 并保留其他页面行为';
 }catch(error){return '完整文件脚本差异校验失败：'+(error instanceof Error?error.message:String(error));}
 return null;
}
