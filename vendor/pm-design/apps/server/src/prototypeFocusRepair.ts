import {parse,tokenizer} from 'acorn';
type Node=any;
type Scope={parent?:Scope;bindings:Map<string,Node|null>};
/** Guard only standalone, zero-argument focus on DOM lookups and immutable
 * aliases. No business reads, custom focus methods or exception swallowing. */
export function guardPrototypeDomFocus(source:string):string{
 let ast:Node;try{ast=parse(source,{ecmaVersion:'latest',sourceType:'module'});}catch{return source;}
 const root:Scope={bindings:new Map()},scopes=new WeakMap<object,Scope>();
 const writes=new Set<string>();
 const children=(n:Node)=>Object.entries(n).flatMap(([key,v])=>key==='parent'?[]:Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&typeof x.type==='string'):v&&typeof v==='object'&&typeof (v as Node).type==='string'?[v]:[]);
 const patternNames=(n:Node):string[]=>!n?[]:n.type==='Identifier'?[n.name]:n.type==='RestElement'?patternNames(n.argument):n.type==='AssignmentPattern'?patternNames(n.left):n.type==='ArrayPattern'?n.elements.flatMap(patternNames):n.type==='ObjectPattern'?n.properties.flatMap((p:Node)=>patternNames(p.type==='RestElement'?p.argument:p.value)):[];
 const collect=(n:Node,parent:Scope)=>{
  const scope=n===ast?root:/^(?:BlockStatement|FunctionExpression|FunctionDeclaration|ArrowFunctionExpression|CatchClause)$/.test(n.type)?{parent,bindings:new Map()}:parent;
  scopes.set(n,scope);
  for(const param of [...(n.params||[]),n.param])for(const name of patternNames(param))scope.bindings.set(name,null);
  if(['FunctionDeclaration','ClassDeclaration'].includes(n.type)&&n.id)parent.bindings.set(n.id.name,null);
  if(n.type==='FunctionExpression'&&n.id)scope.bindings.set(n.id.name,null);
  if(n.type==='VariableDeclarator'&&n.id.type!=='Identifier')for(const name of patternNames(n.id))scope.bindings.set(name,null);
  if(n.type==='VariableDeclarator'&&n.id.type==='Identifier')scope.bindings.set(n.id.name,n.init);
  if(n.type==='AssignmentExpression')for(const name of patternNames(n.left))writes.add(name);
  if(n.type==='UpdateExpression'&&n.argument.type==='Identifier')writes.add(n.argument.name);
  for(const child of children(n))collect(child,scope);
 };collect(ast,root);
 const domLookup=(n:Node)=>n?.type==='CallExpression'&&n.callee.type==='MemberExpression'&&!n.callee.computed&&['querySelector','getElementById','closest'].includes(n.callee.property.name);
 const domReceiver=(n:Node,scope:Scope)=>{
  if(domLookup(n))return true;
  if(n?.type!=='Identifier'||writes.has(n.name))return false;
  for(let current:Scope|undefined=scope;current;current=current.parent){if(current.bindings.has(n.name))return domLookup(current.bindings.get(n.name));}
  return false;
 };
 const edits:number[]=[];
 const visit=(n:Node)=>{
  if(n.type==='ExpressionStatement'){
   const call=n.expression,member=call?.callee;
   if(call?.type==='CallExpression'&&!call.optional&&call.arguments.length===0&&member?.type==='MemberExpression'&&!member.optional&&!member.computed&&member.property.name==='focus'&&domReceiver(member.object,scopes.get(n)!)){
    // Preserve whitespace/comments between the receiver and property.
    const between=source.slice(member.object.end,member.property.start);
    const dot=[...tokenizer(between,{ecmaVersion:'latest'})].find(t=>t.type.label==='.')?.start;
    if(dot!==undefined)edits.push(member.object.end+dot);
   }
  }
  for(const child of children(n))visit(child);
 };visit(ast);
 let result=source;for(const at of edits.sort((a,b)=>b-a))result=result.slice(0,at)+'?'+result.slice(at);
 return result;
}
