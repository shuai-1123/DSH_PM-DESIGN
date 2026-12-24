import {parse} from 'acorn';
import {parsePrototypeReadOnly} from './prototypeReadCache.js';
/** Missing optional DOM targets must not abort all subsequent page initialization.
 * Only direct static ID/simple-class event bindings are changed; existing targets,
 * strings, dynamic selectors and unrelated business logic remain untouched. */
export function guardMissingScopeDeletionEventTargets(html:string){
 const ids=new Set<string>(),classes=new Set<string>();const scripts:any[]=[];
 function collect(n:any){for(const a of n.attrs||[]){if(a.name==='id')ids.add(a.value);if(a.name==='class')for(const c of a.value.split(/\s+/))classes.add(c);}if(n.tagName==='script')scripts.push(n);for(const c of n.childNodes||[])collect(c)}collect(parsePrototypeReadOnly(html));
 const edits:Array<{start:number;end:number}>=[];
 for(const n of scripts){const type=n.attrs?.find((a:any)=>a.name==='type')?.value;if(type&&!/^(module|(?:text|application)\/(?:java|ecma)script)$/i.test(type))continue;const loc=n.sourceCodeLocation;if(!loc?.startTag)continue;const offset=loc.startTag.endOffset,source=html.slice(offset,loc.endTag?.startOffset??loc.endOffset);let tree:any;try{tree=parse(source,{ecmaVersion:'latest',sourceType:type==='module'?'module':'script',allowReturnOutsideFunction:true});}catch{continue;}
  function visit(node:any){if(!node||typeof node!=='object')return;
   const m=node.type==='CallExpression'?node.callee:null,q=m?.type==='MemberExpression'&&!m.computed&&!m.optional&&m.property?.name==='addEventListener'?m.object:null;
   if(q?.type==='CallExpression'&&q.arguments?.length===1&&q.arguments[0]?.type==='Literal'&&typeof q.arguments[0].value==='string'){
    const callee=q.callee,method=callee?.type==='MemberExpression'&&!callee.computed&&callee.object?.name==='document'?callee.property?.name:null,selector=q.arguments[0].value;let missing=false;
    if(method==='getElementById')missing=!ids.has(selector);
    if(method==='querySelector'&&/^\.[A-Za-z_][\w-]*$/.test(selector))missing=!classes.has(selector.slice(1));
    if(method==='querySelector'&&/^#[A-Za-z_][\w-]*$/.test(selector))missing=!ids.has(selector.slice(1));
    if(missing){const dot=source.lastIndexOf('.',m.property.start);if(dot>=q.end&&source.slice(dot,m.property.start).trim()==='.')edits.push({start:offset+dot,end:offset+dot+1});}
   }
   for(const [key,value] of Object.entries(node)){if(key==='start'||key==='end')continue;if(Array.isArray(value))for(const child of value)visit(child);else if(value&&typeof value==='object')visit(value);}
  }visit(tree);
 }
 let result=html;for(const edit of edits.sort((a,b)=>b.start-a.start))result=result.slice(0,edit.start)+'?.'+result.slice(edit.end);return result;
}
