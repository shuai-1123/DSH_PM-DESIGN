import type {Message,Draft} from './xiaopHistory';
export {measureXiaopContext,XIAOP_CONTEXT_EXCEEDED,isXiaopContextError} from '../../shared/xiaopContext';
const labels={requirements:'需求分析',prd:'PRD',prototype:'原型',prd_review:'评审报告',news:'文章新闻'};
/** Keep the meter and request payload on exactly the same serialized history. */
export function xiaopContextMessages(messages:Pick<Message,'role'|'content'|'drafts'|'excludeFromContext'>[],targetDraft?:Draft,options:{formalPrototype?:boolean}={}){
 messages=messages.filter(m=>!m.excludeFromContext);
 if(options.formalPrototype){
  messages=messages.map(m=>({...m,drafts:m.drafts?.filter(d=>d.type!=='prototype')}));
  if(targetDraft?.type==='prototype')targetDraft=undefined;
 }
 const splitBaseline=Boolean(targetDraft&&targetDraft.content.length+(messages.at(-1)?.content.length||0)>90000);
 const lastDraft=new Map<string,number>();
 messages.forEach((m,i)=>(m.drafts||[]).forEach(d=>lastDraft.set(d.type+'\0'+d.content,i)));
 const result=messages.map((m,i)=>({role:m.role,content:m.content+(targetDraft&&!splitBaseline&&i===messages.length-1?'\n\n【本次修改基线：'+targetDraft.name+'】\n'+targetDraft.content:'')+(m.drafts||[]).map(d=>{
  if(targetDraft&&d.type===targetDraft.type&&d.content===targetDraft.content)return `\n\n已展示的${labels[d.type]}草稿：完整原文见本次修改基线。`;
  if(lastDraft.get(d.type+'\0'+d.content)!==i)return `\n\n已展示的${labels[d.type]}草稿：完整原文见后续相同草稿。`;
  return `\n\n已展示的${labels[d.type]}草稿（尚未代表已保存）：\n${d.content}`;
 }).join('')}));
 if(splitBaseline&&targetDraft){
  const chunks:typeof result=[];const count=Math.ceil(targetDraft.content.length/80000);
  for(let offset=0;offset<targetDraft.content.length;offset+=80000)chunks.push({role:'assistant',content:`【本次修改基线：${targetDraft.name} · 第 ${chunks.length+1}/${count} 段；按顺序拼接为完整原文，不省略任何段】\n`+targetDraft.content.slice(offset,offset+80000)});
  result.splice(Math.max(0,result.length-1),0,...chunks);
 }
 return result;
}

