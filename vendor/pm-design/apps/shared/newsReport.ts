export type NewsArticle={title:string;url:string;summary:string;publishedAt:string|null;source:string;category:string};
export type NewsReport={briefLimit?:number;items:NewsArticle[];failures:{source:string;error:string}[];hours:number;retrievedAt:string;timeZone?:string;period?:'today'|'yesterday';sourceNames?:string[]};
export function newsTimeZone(value?:string){try{new Intl.DateTimeFormat('zh-CN',{timeZone:value||'Asia/Shanghai'}).format();return value||'Asia/Shanghai';}catch{return 'Asia/Shanghai';}}
export function newsDay(value:number,timeZone:string){return new Intl.DateTimeFormat('en-CA',{timeZone:newsTimeZone(timeZone),year:'numeric',month:'2-digit',day:'2-digit'}).format(value);}
export function formatNewsTime(value:string|null|undefined,timeZone='Asia/Shanghai'){
 if(!value||!Number.isFinite(Date.parse(value)))return '发布时间未知';
 return new Intl.DateTimeFormat('zh-CN',{timeZone:newsTimeZone(timeZone),year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(value));
}
export function newsRange(report:NewsReport){return report.period==='today'?'今天（当地日期）':report.period==='yesterday'?'昨天（当地日期）':report.hours?report.hours%24===0?`近 ${report.hours/24} 天`:`近 ${report.hours} 小时`:'不限时间';}
