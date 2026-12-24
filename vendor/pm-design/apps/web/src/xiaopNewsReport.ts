import type {NewsReport} from '../../shared/newsReport';
/** Read older Markdown-only briefs without changing the stored conversation. */
export function legacyNewsReport(content:string):NewsReport|null{
 const retrievedAt=content.match(/(?:抓取|查询)时间：\s*(\d{4}-\d{2}-\d{2}T[\d:.]+Z)/)?.[1];
 if(!retrievedAt)return null;
 const unescape=(v:string)=>v.replace(/\\([\\`*_{}[\]<>#|])/g,'$1');
 const items:NewsReport['items']=[];const failures:NewsReport['failures']=[];
 for(const block of content.split(/\n## /).slice(1)){
  const heading=block.match(/^\[(.*)\]\(<(https:\/\/[^>]+)>\)\s*\n\n([^\n]+)\n\n([\s\S]*)/);
  if(heading){const [,title,url,meta,summary]=heading;const parts=meta.split(' · ');if(parts.length<3)continue;const date=parts.slice(2).join(' · ');items.push({title:unescape(title),url,summary:unescape(summary.trim()),source:unescape(parts[0]),category:unescape(parts[1]),publishedAt:Number.isFinite(Date.parse(date))?new Date(date).toISOString():null});}
  else if(block.startsWith('抓取异常'))for(const line of block.split('\n')){const m=line.match(/^- (.*?)：(.*)$/);if(m)failures.push({source:unescape(m[1]),error:m[2]});}
 }
 return {items,failures,retrievedAt,hours:Number(content.match(/近\s*(\d+)\s*小时/)?.[1]||0),timeZone:'Asia/Shanghai'};
}
export function newsSourceCounts(report:NewsReport){
 return [...new Set([...(report.sourceNames||[]),...report.items.map(i=>i.source),...report.failures.map(f=>f.source)])].map(name=>({name,count:report.items.filter(i=>i.source===name).length}));
}
