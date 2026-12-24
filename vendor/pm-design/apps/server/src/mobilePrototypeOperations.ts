import {parsePrototypeOperationEnvelope,prototypeSourceHash,type PrototypeOperationTarget} from './prototypeOperations.js';
import {prototypeNodeAttributes} from './prototypeSource.js';

export const MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE = '【移动端局部修改交付】只返回一份 <artifact type="prototype-operations">，内容为 {"operations":[实际操作]}。每项写 op、nodeId 和所需 text/attributes/style/html。版本、基线、目标 Hash 由服务器补齐，不需要 changePlan。';
export function buildMobilePrototypeOperationsPrompt(targets:PrototypeOperationTarget[]) {
 return [MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE,
  'op 仅使用 set_text、set_attributes、set_style、set_outer_html、remove_node、insert_before、insert_after。nodeId 逐字取自授权源码 data-pm-node-id。insert_before/insert_after 的 nodeId 是锚点，html 是实际新增片段；不要使用 parentId 或虚构节点。',
  '样式用 style 对象，属性用 attributes 对象。保留已有稳定身份、交互脚本和未要求改动的内容。新增列表字段时同时处理表头与所有数据行。由你理解业务改动，不需要编写内部验收计划。',
  '返回实际改动，不能只有说明；是否保存以服务端回执为准。',
  '授权目标：'+JSON.stringify(targets.map(t=>({targetRef:t.ref,id:t.id,scope:t.scope}))),
 ].join('\n');
}
const record=(v:unknown):v is Record<string,any>=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);
const escape=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function nodeHtml(node:unknown,depth=0):string {
 if(!record(node)||depth>40||typeof node.tag!=='string'||!/^[a-z][a-z0-9-]*$/i.test(node.tag))throw new Error('新增节点格式无效');
 if(Object.keys(node).some(k=>!['tag','attrs','text','children'].includes(k)))throw new Error('新增节点包含未知字段');
 const attrs=node.attrs??{};if(!record(attrs))throw new Error('新增节点属性无效');
 let attr='';for(const [k,v] of Object.entries(attrs)){
  if(!/^[a-z_:][a-z0-9_:.-]*$/i.test(k)||typeof v!=='string')throw new Error('新增节点属性无效');
  attr+=` ${k}="${escape(v)}"`;
 }
 if(node.text!==undefined&&typeof node.text!=='string')throw new Error('新增节点文字无效');
 if(node.children!==undefined&&!Array.isArray(node.children))throw new Error('新增节点内容无效');
 const content=escape(node.text??'')+(node.children??[]).map((c:unknown)=>nodeHtml(c,depth+1)).join('');
 if(/^(?:input|img|br|hr|col|area|base|embed|link|meta|param|source|track|wbr)$/i.test(node.tag)){
  if(content)throw new Error('空元素不能包含内容');return `<${node.tag}${attr}>`;
 }
 return `<${node.tag}${attr}>${content}</${node.tag}>`;
}
/** Only called for opted-in mobile edits. Metadata comes from this request's captured baseline. */
export function parseMobilePrototypeOperations(text:string,baseRevision:number,targets:PrototypeOperationTarget[]):ReturnType<typeof parsePrototypeOperationEnvelope>{
 const strict=parsePrototypeOperationEnvelope(text);
 if(strict?.ok||strict===null)return strict;
 const matches=[...text.matchAll(/<artifact\b[^>]*\btype\s*=\s*(["'])prototype-operations\1[^>]*>([\s\S]*?)<\/artifact\s*>/gi)];
 try{
  const bodies=[...new Set(matches.map(m=>m[2]!.trim()))];
  if(bodies.length!==1)throw new Error('移动端修改必须交付唯一操作结果');
  const raw=JSON.parse(bodies[0]!);
  if(!record(raw)||raw.version!==undefined)return strict;
  if(Object.keys(raw).some(k=>!['operations','baseRevision'].includes(k)))throw new Error('移动端修改包含未知事务字段');
  if(raw.baseRevision!==undefined&&raw.baseRevision!==baseRevision)throw new Error('修改基线已变化');
  if(!Array.isArray(raw.operations)||!raw.operations.length)throw new Error('没有可执行的修改');
  const operations=raw.operations.map((item:unknown)=>{
   if(!record(item))throw new Error('修改操作格式无效');
   const op={...item};
   // Compatibility for the recorded insert/parentId/node response: only explicit sibling positions.
   if(op.op==='insert'){
    if(!['before','after'].includes(op.position))throw new Error('插入位置不明确');
    if(op.nodeId!==undefined&&op.parentId!==undefined&&op.nodeId!==op.parentId)throw new Error('插入锚点冲突');
    op.nodeId=op.nodeId??op.parentId;op.op=op.position==='before'?'insert_before':'insert_after';
    if(op.html!==undefined&&op.node!==undefined)throw new Error('新增内容不唯一');
    op.html=op.html??nodeHtml(op.node);delete op.parentId;delete op.position;delete op.node;
   }
   if(!['set_text','set_attributes','set_style','set_outer_html','remove_node','insert_before','insert_after'].includes(op.op))throw new Error('不支持的移动端修改操作');
   if(typeof op.nodeId!=='string'||!op.nodeId)throw new Error('缺少目标节点');
   const candidates=targets.filter(t=>prototypeNodeAttributes(t.html,op.nodeId)!==null);
   const selected=op.targetRef===undefined?candidates:candidates.filter(t=>t.ref===op.targetRef);
   if(selected.length!==1)throw new Error('修改节点不在唯一授权范围内');
   const target=selected[0]!,hash=prototypeSourceHash(target.html);
   if(op.expectedTargetHash!==undefined&&op.expectedTargetHash!==hash)throw new Error('修改目标基线不一致');
   return {...op,targetRef:target.ref,expectedTargetHash:hash};
  });
  return parsePrototypeOperationEnvelope('<artifact type="prototype-operations">'+JSON.stringify({version:1,baseRevision,operations})+'</artifact>');
 }catch(error){return {ok:false,reason:error instanceof Error?error.message:'移动端修改格式无效'};}
}
