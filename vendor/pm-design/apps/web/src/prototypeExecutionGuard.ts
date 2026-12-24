import {PROTOTYPE_HISTORY_RUNTIME} from './prototypePreviewHistory';
import {parse} from 'acorn';
const CALL=';window.__pmExecutionCheck();';
export function instrumentPrototypeScript(source:string):string {
 if(source.includes('__pmExecutionCheck'))return source;
 let root:any;try{root=parse(source,{ecmaVersion:'latest',sourceType:'script',allowReturnOutsideFunction:true});}catch{try{root=parse(source,{ecmaVersion:'latest',sourceType:'module'});}catch{return source;}}
 const inserts:Array<{at:number;text:string}>=[];
 const walk=(node:any)=>{
  if(!node||typeof node!=='object')return;
  if(['ForStatement','ForInStatement','ForOfStatement','WhileStatement','DoWhileStatement'].includes(node.type)){
   const body=node.body;if(body.type==='BlockStatement')inserts.push({at:body.start+1,text:CALL});else inserts.push({at:body.start,text:'{'+CALL},{at:body.end,text:'}'});
  }
  if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(node.type)){
   if(node.body.type==='BlockStatement'){let at=node.body.start+1;for(const statement of node.body.body){if(!statement.directive)break;at=statement.end;}inserts.push({at,text:CALL});}
   else inserts.push({at:node.body.start,text:'(window.__pmExecutionCheck(),('},{at:node.body.end,text:'))'});
  }
  for(const [key,value] of Object.entries(node)){if(key==='start'||key==='end')continue;if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}
 };walk(root);let output=source;for(const edit of inserts.sort((a,b)=>b.at-a.at))output=output.slice(0,edit.at)+edit.text+output.slice(edit.at);return output;
}
export const PROTOTYPE_EXECUTION_TIMEOUT_MS=30*60*1000;
export const EXECUTION_RUNTIME=`(()=>{let count=0,start=0;const report=message=>parent.postMessage({type:'pm-runtime-hint',text:'预览脚本：'+String(message).slice(0,200)},'*');Object.defineProperty(window,'__pmExecutionCheck',{value:()=>{if(count===0){start=performance.now();setTimeout(()=>{count=0;},0);}if(++count%256===0&&performance.now()-start>${PROTOTYPE_EXECUTION_TIMEOUT_MS}){report('执行超过 30 分钟，已中断长循环，请缩小数据量或修复逻辑');throw Error('PM_PREVIEW_EXECUTION_TIMEOUT');}},writable:false,configurable:false});window.addEventListener('error',event=>report(event.message));window.addEventListener('unhandledrejection',event=>report(event.reason&&event.reason.message||'异步执行失败'));})();`;
/** Defense against accidental long loops; not a substitute for the iframe sandbox. */
export function guardPrototypeExecution(html:string,options:{preserveAuthorDom?:boolean}={}):string {
 if(/data-pm-execution-guard/.test(html)){
  if(/data-pm-preview-history/.test(html))return html;
  const bridge='<script data-pm-preview-history>'+PROTOTYPE_HISTORY_RUNTIME+'</script>';
  return /<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,'$&'+bridge):bridge+html;
 }
 let result=html.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,(all,open,body,close)=>/\bsrc\s*=|data-pm-scope-script-original\b|type=["'](?:application\/json|application\/ld\+json)/i.test(open)?all:open+instrumentPrototypeScript(body)+close);
 result=result.replace(/(\bon[a-z]+\s*=\s*)(["'])([\s\S]*?)\2/gi,(all,prefix,quote,body)=>{const decoded=body.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,'&');const guarded=instrumentPrototypeScript(decoded);if(guarded===decoded)return all;return prefix+quote+guarded.replace(/&/g,'&amp;').replace(quote==='"'?/"/g:/'/g,quote==='"'?'&quot;':'&#39;')+quote;});
 if(!options.preserveAuthorDom)result=result.replace(/<img\b[^>]*>/gi,tag=>/\bloading\s*=/.test(tag)?tag:tag.replace(/\s*\/?>$/,' loading="lazy" decoding="async">'));
 const prefix='<meta http-equiv="Content-Security-Policy" content="connect-src &#39;none&#39;; form-action &#39;none&#39;; object-src &#39;none&#39;; base-uri &#39;none&#39;"><script data-pm-execution-guard data-pm-preview-history>'+PROTOTYPE_HISTORY_RUNTIME+EXECUTION_RUNTIME+'</script>';
 if(/<head\b[^>]*>/i.test(result))return result.replace(/<head\b[^>]*>/i,'$&'+prefix);
 if(/<html\b[^>]*>/i.test(result))return result.replace(/<html\b[^>]*>/i,'$&<head>'+prefix+'</head>');return prefix+result;
}
