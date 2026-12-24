import {parse} from 'acorn';

function walk(node:any, visit:(node:any)=>void){
 if(!node||typeof node!=='object')return; if(typeof node.type==='string')visit(node);
 for(const value of Object.values(node))if(Array.isArray(value))value.forEach(child=>walk(child,visit));else if(value&&typeof value==='object')walk(value,visit);
}
function dependencies(node:any):Set<string>{
 const references=new Set<string>(),bound=new Set<string>();
 walk(node,n=>{
  if(n.type==='Identifier')references.add(n.name);
  if((n.type==='FunctionDeclaration'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression')){
   if(n.id?.name)bound.add(n.id.name);for(const param of n.params||[])if(param.type==='Identifier')bound.add(param.name);
  }
  if(n.type==='VariableDeclarator'&&n.id.type==='Identifier')bound.add(n.id.name);
 });
 for(const name of bound)references.delete(name);return references;
}
/** Copy only referenced top-level declarations from shared authored scripts.
 * Their initialization blocks, old page data and unrelated handlers stay out. */
export function selectPrototypeScriptDependencies(shared:string[],markup:string,owned:string[]):string {
 const blocks=new Map<string,{source:string;node:any}>();
 for(const source of shared){
  let tree:any;try{tree=parse(source,{ecmaVersion:'latest',sourceType:'script'});}catch{continue;}
  for(const node of tree.body){
   if(node.type==='FunctionDeclaration'&&node.id)blocks.set(node.id.name,{source:source.slice(node.start,node.end),node});
   if(node.type==='VariableDeclaration')for(const declaration of node.declarations){
    if(declaration.id.type==='Identifier')blocks.set(declaration.id.name,{source:node.kind+' '+source.slice(declaration.start,declaration.end)+';',node:declaration});
   }
  }
 }
 const ownedBindings=new Set<string>(),pending=new Set<string>();
 for(const attribute of markup.matchAll(/\bon[a-z]+\s*=\s*(["'])([\s\S]*?)\1/gi))
  for(const call of attribute[2].matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g))pending.add(call[1]);
 for(const source of owned){
  let tree:any;try{tree=parse(source,{ecmaVersion:'latest',sourceType:'script'});}catch{continue;}
  walk(tree,node=>{
   if(node.type==='FunctionDeclaration'&&node.id)ownedBindings.add(node.id.name);
   if(node.type==='VariableDeclarator'&&node.id.type==='Identifier')ownedBindings.add(node.id.name);
   if(node.type==='AssignmentExpression'&&node.left?.type==='MemberExpression'&&node.left.object?.name==='window'&&!node.left.computed)ownedBindings.add(node.left.property.name);
   if(node.type==='CallExpression'&&node.callee.type==='Identifier')pending.add(node.callee.name);
   if(node.type==='CallExpression'&&node.callee.type==='MemberExpression'&&!node.callee.computed&&['window','globalThis'].includes(node.callee.object?.name))pending.add(node.callee.property.name);
  });
 }
 const selected=new Map<string,string>();
 const ids=new Set([...markup.matchAll(/\bid=["']([^"']+)["']/g)].map(match=>match[1]));
 const queue=[...pending];
 while(queue.length){
  const name=queue.shift()!;if(selected.has(name)||ownedBindings.has(name))continue;
  const block=blocks.get(name);if(!block)continue;
  // A helper tied to another scope's concrete node is not a shared dependency.
  const foreign=[...block.source.matchAll(/(getElementById|querySelector)\s*\(\s*["']([^"']+)["']/g)].some(match=>{
   const id=match[1]==='getElementById'?match[2]:/^#([\w-]+)$/.exec(match[2])?.[1];
   return !!id&&!ids.has(id);
  });
  if(foreign)continue;
  selected.set(name,block.source);
  for(const dependency of dependencies(block.node))if(blocks.has(dependency)&&!selected.has(dependency))queue.push(dependency);
 }
 // Initialize transitive constants before their consumers; functions remain hoisted.
 const ordered:string[]=[],visiting=new Set<string>(),done=new Set<string>();
 function emit(name:string){
  if(done.has(name)||visiting.has(name))return;visiting.add(name);
  for(const dependency of dependencies(blocks.get(name)!.node))if(selected.has(dependency))emit(dependency);
  visiting.delete(name);done.add(name);ordered.push(selected.get(name)!);
 }
 for(const name of selected.keys())emit(name);
 return ordered.join('\n');
}
