import {xiaopFailure} from './xiaopFailure.js';
export class ReviewExecutionError extends Error{
 constructor(public code:'REVIEW_TOOL_LIMIT'|'REVIEW_RESULT_FORMAT',message:string){super(message);}
}
export function reviewFailure(error:unknown,aborted=false){
 if(error instanceof ReviewExecutionError)return {code:error.code,message:error.message};
 return xiaopFailure(error,aborted);
}
