import { forEachMarkdownLine, matchFenceOpen, isFenceClose } from './mdFences';
export type PrdFlow = { language: 'pm-flow' | 'mermaid'; source: string };
const canonical = (language:string, source:string) => {
 if(language==='pm-flow') { try{return JSON.stringify(JSON.parse(source));}catch{throw new Error('流程图数据无效，无法嵌入');} }
 return source.replace(/\r\n/g,'\n').trim();
};
/** Insert into the business flow section, preserving all existing diagrams and prose. */
export function embedPrdFlow(markdown:string, flow:PrdFlow): {content:string; unchanged:boolean} {
 if(!flow.source.trim())throw new Error('流程图为空');
 const key=canonical(flow.language,flow.source);
 let open:ReturnType<typeof matchFenceOpen>=null;let body:string[]=[];
 for(const line of markdown.split(/\r?\n/)){
  if(!open){open=matchFenceOpen(line);body=[];continue;}
  if(isFenceClose(line,open)){
   if(open.info===flow.language){try{if(canonical(flow.language,body.join('\n'))===key)return {content:markdown,unchanged:true};}catch{/* preserve malformed old diagram */}}
   open=null;
  }else body.push(line);
 }
 const lines=markdown.split('\n');let section=-1,level=0,end=lines.length;
 forEachMarkdownLine(markdown,(line,index,inFence)=>{
  if(inFence)return;
  const heading=line.match(/^(#{1,6})\s+(.+)$/);if(!heading)return;
  if(section<0 && /业务流程图/.test(heading[2])){section=index;level=heading[1].length;}
  else if(section>=0&&heading[1].length<=level){end=index;return true;}
 });
 const fence='```'+flow.language+'\n'+flow.source.trim()+'\n```';
 if(section<0)return {content:markdown.trimEnd()+'\n\n## 业务流程图\n\n'+fence+'\n',unchanged:false};
 return {content:lines.slice(0,end).join('\n').trimEnd()+'\n\n'+fence+'\n\n'+lines.slice(end).join('\n'),unchanged:false};
}
