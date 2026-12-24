import type {Message} from './xiaopHistory';
/** Format only prose references; preserve fenced code, inline code, and existing links. */
export function formatXiaopAnswer(content:string,sources:Message['sources']):string {
 const urls=new Map((sources||[]).map((s,i)=>[s.sourceId||i+1,s.url]));
 return content.replace(/(`{3,}[^\n]*\n[\s\S]*?(?:`{3,}|$)|~{3,}[^\n]*\n[\s\S]*?(?:~{3,}|$)|`+[^`]*`+|\[[^\]\n]*\]\([^\n]*?\))|\[来源\s*(\d+)\]/g,(match,protectedText,id)=>{
  if(protectedText)return match;
  const url=urls.get(Number(id));
  if(!url||!/^https?:\/\//i.test(url))return match;
  return `[${id}](<${url.replace(/>/g,'%3E').replace(/</g,'%3C').replace(/\s/g,c=>encodeURIComponent(c))}>)`;
 });
}
export function formatXiaopSourceDate(value:string):string {
 const date=new Date(value);
 return Number.isNaN(date.getTime())?value:date.toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})+'（北京时间）';
}
