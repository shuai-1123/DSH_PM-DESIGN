export type ReviewDocument={content:string;revision:number;updatedAt?:string};
export type ReviewWriteback={read:()=>Promise<ReviewDocument>;write:(content:string,revision:number)=>Promise<{status:number;document?:ReviewDocument}>};
/** An ambiguous write is reconciled by the round marker; optimistic appends preserve other editors. */
export async function appendRemoteReviewReport(io:ReviewWriteback,id:string,report:string){
 const marker=`<!-- review-space:${id} -->`;
 for(let attempt=0;attempt<3;attempt++){
  const current=await io.read();if(current.content.includes(marker))return current;
  const content=[current.content,report].filter(Boolean).join('\n\n---\n\n');
  let result;
  try{result=await io.write(content,current.revision);}
  catch(error){try{const latest=await io.read();if(latest.content.includes(marker))return latest;}catch{/* Leave the round ready for explicit retry. */}throw error;}
  if(result.status===409)continue;
  if(result.status<200||result.status>=300||!result.document)throw new Error('团队评审文档尚未确认保存成功，请保留本轮结果后重试。');
  return result.document;
 }
 throw new Error('团队评审文档正在被修改，已保留本轮结果，请稍后再完成评审。');
}
