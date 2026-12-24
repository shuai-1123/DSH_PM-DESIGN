import {parse} from 'parse5';
import {parse as parseScript} from 'acorn';

/** Undo a specific legacy sanitizer mutation, never an authored multi-step flow.
 * The auto modal marker, a different real data-pm-target and a prepended openModal
 * followed by authored code must all agree. Preserve every business script byte. */
export function repairDuplicateAutoActionBindings(source:string):string {
  if (!source.includes('data-pm-auto-action')) return source;
  const doc:any=parse(source,{sourceCodeLocationInfo:true});
  const nodes:any[]=[];
  const walk=(node:any)=>{if(node.tagName)nodes.push(node);for(const child of node.childNodes||[])walk(child);};walk(doc);
  const attr=(node:any,name:string)=>node.attrs?.find((a:any)=>a.name===name)?.value||'';
  const byId=new Map<string,any[]>();
  for(const node of nodes){const id=attr(node,'id');if(id)byId.set(id,[...(byId.get(id)||[]),node]);}
  const automatic=new Map<string,any>();
  for(const node of nodes)if(attr(node,'data-pm-auto-action')&&byId.get(attr(node,'id'))?.length===1)automatic.set(attr(node,'id'),node);
  const edits:Array<{start:number;end:number;text:string}>=[];
  const detached=new Set<string>();
  const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  for(const node of nodes){
    const target=attr(node,'data-pm-target');
    if(!target||byId.get(target)?.length!==1||automatic.has(target))continue;
    const handler=attr(node,'onclick'),loc=node.sourceCodeLocation?.attrs?.onclick;
    if(!handler||!loc)continue;
    try{
      const tree:any=parseScript(handler,{ecmaVersion:'latest',allowReturnOutsideFunction:true});
      let consumed=0;const removed:string[]=[];
      for(const statement of tree.body){
        const call=statement.type==='ExpressionStatement'&&statement.expression;
        const id=call?.type==='CallExpression'&&call.callee?.type==='Identifier'&&call.callee.name==='openModal'&&call.arguments.length===1&&call.arguments[0].type==='Literal'?call.arguments[0].value:null;
        if(typeof id!=='string'||!automatic.has(id))break;
        consumed=statement.end;removed.push(id);
      }
      const remainder=handler.slice(consumed).trim();
      if(!removed.length||!remainder||!tree.body.some((statement:any)=>statement.start>=consumed&&statement.type!=='EmptyStatement'))continue;
      edits.push({start:loc.startOffset,end:loc.endOffset,text:`onclick="${escape(remainder)}"`});removed.forEach(id=>detached.add(id));
    }catch{/* Unknown authored syntax is not a safe migration target. */}
  }
  let html=source;
  for(const edit of edits.sort((a,b)=>b.start-a.start))html=html.slice(0,edit.start)+edit.text+html.slice(edit.end);
  if(!detached.size)return html;
  // Remove only untouched system placeholders made unreachable by this repair.
  // A shared or subsequently edited dialog remains in the document.
  const cleaned:any=parse(html,{sourceCodeLocationInfo:true});const removals:Array<{start:number;end:number}>=[];
  const text=(n:any):string=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(text).join('');
  const scan=(node:any)=>{
    const id=attr(node,'id'),loc=node.sourceCodeLocation;
    if(detached.has(id)&&attr(node,'data-pm-auto-action')&&loc?.endTag){
      const content=text(node).replace(/\s+/g,'');
      const placeholder=/^(?:详情|编辑|新增)×?示例字段示例值关闭$/.test(content)||/^删除确认×?确认删除该条记录吗？此操作仅用于原型演示。取消删除$/.test(content)||/^导出×?确认导出当前列表数据？关闭$/.test(content)||/^导入×?按模板整理后上传。支持\.xlsx\/.xls。点击选择文件，或将文件拖到此处关闭$/.test(content);
      const outside=(html.slice(0,loc.startOffset)+html.slice(loc.endOffset)).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'');
      if(placeholder&&!outside.includes(id))removals.push({start:loc.startOffset,end:loc.endOffset});
    }
    for(const child of node.childNodes||[])scan(child);
  };scan(cleaned);
  for(const edit of removals.sort((a,b)=>b.start-a.start))html=html.slice(0,edit.start)+html.slice(edit.end);
  return html;
}
