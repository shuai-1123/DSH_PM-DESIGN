import {parse,type DefaultTreeAdapterMap} from 'parse5';
import {parse as parseScript} from 'acorn';
import {createHash} from 'node:crypto';
type Node=DefaultTreeAdapterMap['node'];type Element=DefaultTreeAdapterMap['element'];
const cache=new Map<string,ReturnType<typeof collect>>();
const attr=(n:Element,k:string)=>n.attrs.find(a=>a.name===k)?.value||'';
function collect(source:string){
 const pages:{id:string;title:string;controls:{id:string;name:string;type:string}[];fields:string[]}[]=[],scripts:string[]=[],inlineHandlers:{target:string;event:string;code:string}[]=[];
 function text(n:Node):string{return n.nodeName==='#text'?(n as DefaultTreeAdapterMap['textNode']).value:'childNodes'in n?n.childNodes.map(text).join(''):'';}
 function walk(n:Node,page?:typeof pages[number]){
  if('tagName'in n){
   if(attr(n,'class').split(/\s+/).includes('screen')){page={id:attr(n,'id'),title:attr(n,'data-scope')||attr(n,'data-title')||attr(n,'id'),controls:[],fields:[]};pages.push(page);}
   if(page&&['th','label','dt','h1','h2','h3','h4'].includes(n.tagName)){const field=text(n).trim().slice(0,160);if(field&&!page.fields.includes(field))page.fields.push(field);}
   if(n.tagName==='script')scripts.push(text(n));
   if(page&&['button','input','textarea','select'].includes(n.tagName))page.controls.push({id:attr(n,'id'),name:(attr(n,'aria-label')||attr(n,'placeholder')||text(n)).trim().slice(0,100),type:n.tagName});
   for(const a of n.attrs)if(/^on[a-z]+$/.test(a.name))inlineHandlers.push({target:attr(n,'id')||n.tagName,event:a.name.slice(2),code:a.value.slice(0,400)});
  }
  if('childNodes'in n)for(const child of n.childNodes)walk(child,page);
 }
 walk(parse(source));
 let parsedScripts=0,unparsedScripts=0,eventBindingCount=0;const bindings=new Set<string>(),functions=new Set<string>();
 for(const code of scripts){if(!code.trim())continue;let ast:any;try{ast=parseScript(code,{ecmaVersion:'latest',sourceType:'script'});parsedScripts++;}catch{unparsedScripts++;continue;}
  const visit=(n:any)=>{if(!n||typeof n!=='object')return;
   if(n.type==='FunctionDeclaration'&&n.id?.name)functions.add(n.id.name);
   if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&n.callee.property?.name==='addEventListener'||n.type==='AssignmentExpression'&&n.left?.type==='MemberExpression'&&/^on[a-z]+$/.test(n.left.property?.name||'')){
    eventBindingCount++;bindings.add(code.slice(n.start,Math.min(n.end,n.start+500)));
   }
   for(const [key,value] of Object.entries(n)){if(['start','end','loc'].includes(key))continue;if(Array.isArray(value))for(const item of value)visit(item);else if(value&&typeof value==='object')visit(value);}
  };visit(ast);
 }
 return {kind:'静态交互结构摘要，不是浏览器执行结果',pages,scriptCount:scripts.length,scriptCharacters:scripts.reduce((a,s)=>a+s.length,0),parsedScripts,unparsedScripts,inlineHandlerCount:inlineHandlers.length,inlineHandlerExamples:inlineHandlers.slice(0,30),eventBindingCount,eventBindingExamples:[...bindings].slice(0,25),functionExamples:[...functions].slice(0,60),note:'完整源码仍在本轮材料中。摘要中的代码仅是代表片段，不可用片段长度判断完整实现缺失。未执行点击、页面渲染或后端请求。'};
}
export function reviewPrototypeEvidence(source:string){
 const key=createHash('sha256').update(source).digest('hex');const hit=cache.get(key);if(hit)return hit;
 const result=collect(source);cache.set(key,result);if(cache.size>3)cache.delete(cache.keys().next().value!);return result;
}
