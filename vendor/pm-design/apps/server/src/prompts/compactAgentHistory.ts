type HistoryMessage={role:string;content:string};
type CurrentDocs={requirements?:string;prd?:string;prototype?:string};
/** Keep conversation and decisions; omit old document payloads only when a current source exists. */
export function compactAgentHistory(history:HistoryMessage[],docs:CurrentDocs|undefined,request:string):HistoryMessage[]{
 const compareHistory=/旧版|上[一个]?版|历史|之前|对比|比较|回滚|恢复|撤销|previous|compare|rollback|restore/i.test(request);
 return history.map(message=>{
  let content=message.content.replace(/<!--pm-execution:[^\r\n]*?-->/g,'');
  if(!compareHistory&&message.role==='assistant'){
   content=content.replace(/<artifact\b([^>]*)>[\s\S]*?<\/artifact\s*>/gi,(block,attributes:string)=>{
    const type=attributes.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1];
    if(type&&['requirements','prd','prototype'].includes(type)&&docs?.[type as keyof CurrentDocs]?.trim())
     return '[历史 '+type+' 正文省略；以本轮正式文档或授权源码为准]';
    return block;
   });
  }
  return {...message,content:content.trim()};
 });
}

