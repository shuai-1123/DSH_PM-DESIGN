import {MAX_PROTOTYPE_FILE_BYTES} from '../../../desktop/src/contentLimits.cjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const digest=(text:string)=>createHash('sha256').update(text).digest('hex');
export const prototypeFileTools=['read_file','search_file','batch_edit_file','replace_in_file','write_file'].map(name=>({type:'function',function:{name,description:({read_file:'读取隔离文件，返回内容、行号和当前 sha256；可分段读取。',search_file:'在隔离文件中按文字搜索，返回匹配行和当前 sha256。',batch_edit_file:'优先使用：一次提交同一文件的多处代码替换，按顺序处理全部 edits，最后一次写入；失败项单独返回，不撤销成功项。多个表头、数据行和脚本修改应放在同一批次。',replace_in_file:'按唯一代码片段修改隔离文件；先读取并提供当前 sha256，成功后可继续读取。',write_file:'写入完整隔离文件；先读取并提供当前 sha256，禁止省略未修改内容。'} as Record<string,string>)[name],parameters:{type:'object',properties:{file:{type:'string',enum:['prototype.html','PRD.md','TASK.md']},sha256:{type:'string'},start_line:{type:'integer'},line_count:{type:'integer'},query:{type:'string'},edits:{type:'array',items:{type:'object',properties:{old_text:{type:'string'},new_text:{type:'string'}},required:['old_text','new_text']}},old_text:{type:'string'},new_text:{type:'string'},content:{type:'string'}},required:['file']}}}));
export function prototypeFileToolsForExecutionPlan(enabled=false){
 if(!enabled)return prototypeFileTools;
 return prototypeFileTools.map(tool=>({...tool,function:{...tool.function,parameters:{...tool.function.parameters,properties:{...tool.function.parameters.properties,file:{type:'string',enum:['prototype.html','PRD.md','TASK.md','execution-plan.json']}}}}}));
}
export function createPrototypeFileExecutor(root:string,allowPrd=false,allowExecutionPlan=false){
 const realRoot=fs.realpathSync(root);const readHashes=new Map<string,string>();
 return (name:string,args:Record<string,unknown>)=>{
  if(!prototypeFileTools.some(tool=>tool.function.name===name))throw new Error('未知文件工具');
  const file=String(args.file||'');if(!['prototype.html','PRD.md','TASK.md',...(allowExecutionPlan?['execution-plan.json']:[])].includes(file))throw new Error('仅允许操作本次隔离文件');
  const target=path.join(realRoot,file);
  if(fs.lstatSync(target).isSymbolicLink()||fs.realpathSync(target)!==target)throw new Error('隔离文件路径无效');
  const original=fs.readFileSync(target,'utf8'),hash=digest(original);
  if(name==='read_file'||name==='search_file'){
   readHashes.set(file,hash);const lines=original.split('\n');
   if(name==='search_file'){
    const query=String(args.query||'');if(!query)throw new Error('请提供搜索文字');
    return {file,sha256:hash,total_lines:lines.length,matches:lines.flatMap((text,index)=>text.includes(query)?[{line:index+1,text}]:[]).slice(0,100)};
   }
   const start=Math.max(1,Math.floor(Number(args.start_line)||1)),count=Math.min(500,Math.max(1,Math.floor(Number(args.line_count)||200)));
   return {file,sha256:hash,total_lines:lines.length,start_line:start,content:lines.slice(start-1,start-1+count).join('\n')};
  }
  if(file==='TASK.md'||(file==='PRD.md'&&!allowPrd))throw new Error('该文件本轮只读');
  if(args.sha256!==hash||readHashes.get(file)!==hash)throw new Error('文件已变化或尚未读取，请重新读取后继续修改');
  if(file==='execution-plan.json'&&typeof args.content==='string'&&Buffer.byteLength(args.content)>65536)throw new Error('执行计划超过大小限制');
  let next:string;
  let batchResults:Array<{index:number;status:string;matches?:number}>|undefined;
  if(name==='batch_edit_file'){
   if(!Array.isArray(args.edits)||!args.edits.length)throw new Error('必须提供非空 edits 数组');
   next=original;batchResults=[];
   for(const [index,edit] of args.edits.entries()){
    if(!edit||typeof edit.old_text!=='string'||!edit.old_text||typeof edit.new_text!=='string'){
     batchResults.push({index,status:'invalid'});continue;
    }
    const matches=next.split(edit.old_text).length-1;
    if(matches!==1){batchResults.push({index,status:matches?'ambiguous':'not_found',matches});continue;}
    const start=next.indexOf(edit.old_text);next=next.slice(0,start)+edit.new_text+next.slice(start+edit.old_text.length);
    batchResults.push({index,status:'applied',matches:1});
   }
  }else if(name==='write_file'){
   if(typeof args.content!=='string'||!args.content.trim())throw new Error('必须提供完整文件内容');next=args.content;
  }else{
   if(typeof args.old_text!=='string'||!args.old_text||typeof args.new_text!=='string')throw new Error('必须提供 old_text 和 new_text');
   const first=original.indexOf(args.old_text);if(first<0||original.indexOf(args.old_text,first+args.old_text.length)>=0)throw new Error('代码片段未唯一命中，请搜索并重新读取准确片段');
   next=original.slice(0,first)+args.new_text+original.slice(first+args.old_text.length);
  }
  if(Buffer.byteLength(next)>MAX_PROTOTYPE_FILE_BYTES)throw new Error('原型文件超过 10MiB，请缩小本次写入');
  if(next!==original){const temporary=target+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temporary,next,{flag:'wx'});fs.renameSync(temporary,target);}finally{if(fs.existsSync(temporary))fs.unlinkSync(temporary);}}
  const after=digest(next);readHashes.set(file,after);return {file,sha256:after,changed:next!==original,bytes:Buffer.byteLength(next),...(batchResults?{edits:batchResults,applied:batchResults.filter(item=>item.status==='applied').length,failed:batchResults.filter(item=>item.status!=='applied').length}:{})};
 };
}
