/** UI metadata only: never rewrite user messages or authored document content. */
export function xiaopPublicStatus(label:string):string{return /hermes/i.test(label)?'正在处理请求':label;}
export function xiaopPublicModelName(name:string):string{return /hermes/i.test(name)?'小P模型':name;}
export function xiaopPublicError(message:string):string{
 if(!/hermes/i.test(message))return message;
 const code=message.match(/（错误编号：[^）]+）/)?.[0]||'';
 return '小P暂时无法完成请求，请重试。'+code;
}
