import {ReviewExecutionError} from './reviewFailure.js';
import {REVIEW_CRITERIA,type ReviewRole,type ReviewResult} from '../../shared/reviewSpace.js';
import {parseReviewResult,ReviewResultFormatError} from './reviewSpaces.js';
export type ReviewFormatRepair={raw:string;instruction:string};
/** One bounded format correction, preserving original evidence and verdict. Network failures are not retried. */
export async function generateValidReviewResult(role:ReviewRole,previous:ReviewResult[],generate:(repair?:ReviewFormatRepair)=>Promise<string>,fullReview=true){
 const validate=(raw:string)=>{
  const result=parseReviewResult(raw,role,previous);
  if(fullReview&&REVIEW_CRITERIA[role].some(item=>!result.checks?.some(check=>check.id===item.id)))throw new ReviewResultFormatError('首轮评审缺少本角色必需的检查项，请按清单完整输出checks');
  return raw;
 };
 const raw=await generate();
 try{return validate(raw);}catch(error){
  if(!(error instanceof ReviewResultFormatError))throw error;
  const instruction=`上一次输出存在结构格式问题：${error.message}。请只修正JSON结构、检查项id和状态表达，保留原有事实、证据、缺口和不确定性，不得为了通过校验把有缺口改成通过，不得编造事实。检查项清单：${JSON.stringify(REVIEW_CRITERIA[role])}。checks使用清单id，状态只能为通过/有缺口/待确认/不适用；同一检查项只出现一次，合并其依据；${fullReview?'本次是首轮，完整覆盖本角色全部检查项。':'本次是追问，只保留涉及的检查项。'}verdict只能为通过/有条件通过/不通过。保留summary、coverage、issues、questions、scenarios字段及原有有用内容，输出一个完整JSON对象。`;
  console.warn('[review-result-format]',JSON.stringify({role,phase:'repair',reason:error.message}));
  const repaired=await generate({raw,instruction});
  try{return validate(repaired);}catch(second){
   if(!(second instanceof ReviewResultFormatError))throw second;
   console.warn('[review-result-format]',JSON.stringify({role,phase:'repair-failed',reason:second.message}));
   throw new ReviewExecutionError('REVIEW_RESULT_FORMAT','AI评审内容暂未整理完整，已保留前序结果，请重试当前总监');
  }
 }
}
