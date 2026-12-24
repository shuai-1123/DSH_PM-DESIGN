import {isXiaopContextError,XIAOP_CONTEXT_EXCEEDED} from '../../shared/xiaopContext.js';
/** Stable public diagnostics; never forward raw upstream bodies, URLs or credentials. */
export function xiaopFailure(error:unknown,aborted=false){
 if(error instanceof XiaopPrototypeSaveError)return xiaopFailureFromCode(/database(?: table)? is locked|SQLITE_BUSY|SQLITE_LOCKED/i.test(error.message)?'SAVE_BUSY':'SAVE')!;
 if(error instanceof XiaopServiceError){const failure=xiaopFailureFromCode(error.code);if(failure)return failure;}
 const message=error instanceof Error?error.message:'';
 if(aborted||/TimeoutError|AbortError/.test(error instanceof Error?error.name:''))return {code:'TIMEOUT',message:'小P回复超时或已停止，请缩小本次生成范围后重试。'};
 if(isXiaopContextError(message))return {code:'CONTEXT_LIMIT',message:XIAOP_CONTEXT_EXCEEDED};
 if(/HTTP 403|403001|套餐.*禁用|无调用权限|permission_denied/.test(message))return {code:'MODEL_PERMISSION',message:'小P云端模型套餐被禁用或无调用权限，请联系管理员检查模型服务。'};
 if(/登录|HTTP 401/.test(message))return {code:'LOGIN',message:'云端登录已过期，请重新登录后重试。'};
 if(/鉴权/.test(message))return {code:'UPSTREAM_AUTH',message:'小P云端服务鉴权失败，请联系管理员。'};
 if(/尚未配置|配置无效/.test(message))return {code:'CONFIG',message:'小P服务配置不可用，请联系管理员。'};
 if(/429|繁忙|正在回复/.test(message))return {code:'BUSY',message:'小P云端服务繁忙，请稍后重试。'};
 if(/长度|过长|超出上下文|HTTP 413/.test(message))return {code:'LIMIT',message:'本次内容超过服务限制，请新建对话或分步生成。'};
 if(/不完整|提前中断|连接中断|格式|工具调用无效|未返回流式|响应无效/.test(message))return {code:'PROTOCOL',message:'云端回复不完整或格式异常，请重试；已展示的草稿仍保留。'};
 if(/HTTP 5\d\d|fetch failed|网络|连接失败|ECONN|ENOTFOUND/.test(message))return {code:'CONNECTION',message:'小P云端连接失败，请检查网络后重试。'};
 return {code:'GENERATION',message:'云端生成未完成，请重试；如再次失败，请提供错误编号。'};
}
export function xiaopFailureFromCode(code:unknown){
 const messages:Record<string,string>={PROTOTYPE_CONFLICT:'正式原型已更新，本次修改未覆盖新版本。请基于最新正式原型重新修改。',PROTOTYPE_DELIVERY:'模型未提交完整原型，尚未更新预览。请重试；已有原型已保留。',SAVE_BUSY:'原型已生成，但数据库正忙，暂未保存。草稿已保留，请重试保存，无需重新生成。',SAVE:'原型已生成，但自动保存失败。草稿已保留，请重试保存，无需重新生成。',MODEL_PERMISSION:'小P云端模型套餐被禁用或无调用权限，请联系管理员检查模型服务。',VALIDATION:'原型修复后仍未通过校验，已停止重复生成，请查看执行记录中的具体问题。',CONTEXT_LIMIT:XIAOP_CONTEXT_EXCEEDED,TIMEOUT:'小P回复超时或已停止，请缩小本次生成范围后重试。',LOGIN:'云端登录已过期，请重新登录后重试。',UPSTREAM_AUTH:'小P云端服务鉴权失败，请联系管理员。',CONFIG:'小P服务配置不可用，请联系管理员。',BUSY:'小P云端服务繁忙，请稍后重试。',LIMIT:'本次内容超过服务限制，请新建对话或分步生成。',PROTOCOL:'云端回复不完整或格式异常，请重试；已展示的草稿仍保留。',CONNECTION:'小P云端连接失败，请检查网络后重试。',GENERATION:'云端生成未完成，请重试；如再次失败，请提供错误编号。'};
 return typeof code==='string'&&messages[code]?{code,message:messages[code]}:null;
}
export class XiaopServiceError extends Error{constructor(public code:string,message:string){super(message);}}

export class XiaopPrototypeSaveError extends Error {}
