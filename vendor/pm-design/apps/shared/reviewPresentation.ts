import type {ReviewResult,ReviewCheck} from './reviewSpace';
/** Presentation must not invent a criterion, discard evidence, or reinterpret its verdict. */
export function reviewDisplayChecks(result:ReviewResult):ReviewCheck[]{return (result.checks||[]).map(check=>({...check}));}
export function reviewSupplementaryQuestions(result:ReviewResult){
 const normalize=(text:string)=>text.replace(/[\s，。；、：:,.!?！？]/g,'');
 const details=(result.checks||[]).map(check=>normalize(check.detail));
 return [...new Set(result.questions.map(text=>text.trim()).filter(Boolean))].filter(question=>!details.some(detail=>detail.includes(normalize(question))));
}
export function reviewSummaryChecks(result:ReviewResult){
 const rank={'有缺口':0,'待确认':1,'通过':2,'不适用':3};
 return reviewDisplayChecks(result).sort((a,b)=>rank[a.status]-rank[b.status]).slice(0,3);
}
