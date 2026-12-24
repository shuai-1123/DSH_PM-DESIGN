import type {Message,Draft} from './xiaopHistory';

export function xiaopDisplayDrafts(message:Message):Array<Draft & {pending?:boolean}>{
 const drafts=message.drafts||[];
 const type=message.resultMode==='prototype'?'prototype':message.resultMode==='document'?'prd':null;
 if(message.role!=='assistant'||!type||!message.processState||drafts.some(d=>d.type===type))return drafts;
 return [...drafts,{type,name:type==='prototype'?'原型设计':'PRD 文档',content:'',pending:true}];
}

export function isXiaopDataResult(messages:Message[],index:number){
 const message=messages[index];
 return message?.role==='assistant'&&Boolean(message.content.trim())&&(message.resultMode==='data'||(!message.resultMode&&messages[index-1]?.role==='user'&&messages[index-1].content.includes('【引用 Skill：数据分析】')));
}
export function xiaopResultEntries(messages:Message[]){
 const labels={requirements:'需求分析',prototype:'原型',prd:'PRD',prd_review:'评审报告',news:'文章新闻'};
 return messages.flatMap((message,index)=>{
  const types=xiaopDisplayDrafts(message).map(d=>labels[d.type]);
  if(isXiaopDataResult(messages,index))types.push('数据分析');
  return types.length?[{index,title:types.join(' / ')}]:[];
 });
}

/** A document keeps its tab identity across streaming, revision replacement and history pruning. */
export function xiaopResultFileKey(message:Message,index:number,type:string):string{
 const id=message.drafts?.find(d=>d.type===type)?.documentId||message.resultDocumentId||message.streamRunId||`${message.createdAt}-${index}`;
 return `${type}-${id}`;
}
export function ensureXiaopResultIds(messages:Message[]):Message[]{
 return messages.map(message=>message.role!=='assistant'?message:{...message,resultDocumentId:message.resultDocumentId||crypto.randomUUID(),drafts:message.drafts?.map(draft=>({...draft,documentId:draft.documentId||crypto.randomUUID()}))});
}
