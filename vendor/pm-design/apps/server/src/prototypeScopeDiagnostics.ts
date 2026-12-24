import fs from 'node:fs';import path from 'node:path';import{randomUUID}from'node:crypto';import{DATA_DIR}from'./config.js';
export function scopeRecognitionDiagnostic(error:unknown,context:{projectId:string;agent:string;model:string;elapsedMs:number},directory=path.join(DATA_DIR,'diagnostics')){
 const id='scope-'+randomUUID().slice(0,8);
 const detail=(error instanceof Error?error.message:String(error)).replace(/Bearer\s+[^\s"']+/gi,'Bearer [redacted]').replace(/\bsk-[a-zA-Z0-9_-]+/g,'[redacted]').slice(0,8000);
 const summary=/insufficient_balance|Insufficient Balance|余额不足|HTTP\s*402/i.test(detail)?'模型服务账户余额不足，请补充余额后重试，或选择已有可用额度的智能体':/超时|timeout|timed out/i.test(detail)?'模型响应超时，请重新识别':/429|频繁|余额/.test(detail)?'模型请求受限，请稍后重试':/401|403|鉴权|API Key/i.test(detail)?'模型鉴权失败，请检查 Agent 配置':detail.length>140||/<(?:html|body|!doctype)/i.test(detail)?'未能完成影响范围识别，请重试或展开错误详情':detail;
 const record={id,createdAt:new Date().toISOString(),...context,detail};
 try{fs.mkdirSync(directory,{recursive:true,mode:0o700});fs.appendFileSync(path.join(directory,'prototype-scope-recognition.jsonl'),JSON.stringify(record)+'\n',{mode:0o600});}catch{console.warn('[prototype-scope-recognition]',JSON.stringify(record));}
 return {error:'影响范围识别失败：'+summary.replace(/^影响范围识别失败[：:]?/,''),errorDetails:detail,errorId:id};
}
