import{XiaopServiceError,xiaopFailureFromCode}from'./xiaopFailure.js';
import {isXiaopContextError,XIAOP_CONTEXT_EXCEEDED} from '../../shared/xiaopContext.js';
export class XiaopIntentError extends Error {}
const kinds:Record<string,string>={requirements:'analysis',prototype:'prototype',prd:'document',prd_review:'review'};
/** Accept one JSON object, optionally fenced or surrounded by commentary; never infer an operation from prose. */
export function parseXiaopIntent(content:string,drafts:Array<{id:string;type:string}>){
 const candidates:unknown[]=[];
 for(let start=0;start<content.length;start++){
  if(content[start]!=='{')continue;
  let depth=0,quoted=false,escaped=false,end=start;
  for(;end<content.length;end++){
   const c=content[end];if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue;}
   if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0)break;
  }
  if(depth!==0)break;
  try{candidates.push(JSON.parse(content.slice(start,end+1)));}catch{/* invalid JSON is not executable intent */}
  start=end;
 }
 const matches=candidates.filter((v:any)=>v&&['chat','create','modify'].includes(v.action)) as any[];
 if(matches.length!==1)throw new XiaopIntentError('AI 返回的意图格式异常，请重试；尚未开始生成或修改。');
 const value=matches[0];
 if(value.action==='chat')return {action:'chat',mode:'chat',targetId:''};
 if(value.action==='modify'){
  const target=drafts.find(d=>d.id===value.targetId);
  // An unresolvable model target is not authority to edit another document.
  // Continue as conversation so ordinary reply edits work and real missing targets can be clarified.
  if(!target||!kinds[target.type])return {action:'chat',mode:'chat',targetId:''};
  return {action:'modify',mode:kinds[target.type],targetId:target.id};
 }
 if(!['analysis','prototype','document','review'].includes(value.mode))throw new XiaopIntentError('AI 未确认产物类型，请说明要生成原型、PRD、需求分析还是评审。');
 return {action:'create',mode:value.mode,targetId:''};
}
// Explicit public messages only. Never forward arbitrary upstream exceptions/configuration.
export function xiaopIntentFailure(error:unknown,aborted:boolean){
 if(aborted)return {status:504,error:'意图识别超时，请稍后重试。'};
 if(error instanceof XiaopIntentError)return {status:502,error:error.message};
 if(error instanceof XiaopServiceError){const detail=xiaopFailureFromCode(error.code);if(detail){const statuses:Record<string,number>={LOGIN:401,MODEL_PERMISSION:503,CONFIG:503,UPSTREAM_AUTH:503,BUSY:429,CONTEXT_LIMIT:400,LIMIT:413,TIMEOUT:504};return {status:statuses[detail.code]||502,error:detail.message};}}
 const message=error instanceof Error?error.message:'';
 if(isXiaopContextError(message))return {status:400,error:XIAOP_CONTEXT_EXCEEDED};
 if(/请重新登录|云端登录已过期/.test(message))return {status:401,error:'云端登录已过期或尚未同步，请重新登录后使用小P。'};
 if(/尚未配置|配置无效/.test(message))return {status:503,error:'小P服务尚未配置。旧版桌面端需要更新至支持云端网关的版本。'};
 if(/鉴权失败/.test(message))return {status:503,error:'小P云端服务鉴权失败，请联系管理员。'};
 if(/HTTP 429|正在回复/.test(message))return {status:429,error:'小P服务繁忙，请稍后重试。'};
 return {status:502,error:'意图识别服务连接或响应异常，请检查网络后重试。'};
}
