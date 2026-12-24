import type Database from 'better-sqlite3';
export type UsageFilter={from:number;to:number;model?:string;offset:number};
export function usageFilter(query:Record<string,unknown>,now=Date.now()):UsageFilter {
 const value=(key:string,fallback:number)=>query[key]===undefined?fallback:Number(query[key]);
 const from=value('from',now-30*86400000),to=value('to',now),offset=value('offset',480);
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<=from||to-from>366*86400000)throw Error('请选择有效时间范围，最多 366 天');
 if(!Number.isInteger(offset)||offset< -720||offset>840)throw Error('时区无效');
 if(query.model!==undefined&&(typeof query.model!=='string'||query.model.length>200))throw Error('模型筛选无效');
 return {from,to,offset,model:typeof query.model==='string'?query.model:undefined};
}
export type UsageGroup={label:string;requests:number;inputTokens:number;outputTokens:number;totalTokens:number;estimatedTokens:number;estimatedRequests:number;partialRequests:number;pendingRequests:number;failedRequests:number};
const blank=(label:string):UsageGroup=>({label,requests:0,inputTokens:0,outputTokens:0,totalTokens:0,estimatedTokens:0,estimatedRequests:0,partialRequests:0,pendingRequests:0,failedRequests:0});
export function usageReport(sources:Array<{db:Database.Database;owner:string;userId:string}>,filter:UsageFilter){
 const summary=blank('合计'),models=new Map<string,UsageGroup>(),days=new Map<string,UsageGroup>(),availableModels=new Set<string>();
 for(const source of sources){
  if(!source.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='xiaop_token_usage'").get())continue;
  const rows=source.db.prepare(`SELECT COALESCE(NULLIF(model,''),'未报告模型') AS label,
   date(created_at/1000,'unixepoch',?) AS day,usage_source AS kind,status,COUNT(*) AS requests,
   SUM(input_tokens) AS inputTokens,SUM(output_tokens) AS outputTokens,SUM(total_tokens) AS totalTokens,
   SUM(COALESCE(estimated_input_tokens,0)+COALESCE(estimated_output_tokens,0)) AS estimatedTokens
   FROM xiaop_token_usage WHERE owner=? AND user_id=? AND created_at>=? AND created_at<?
   GROUP BY label,day,usage_source,status`).all(`${filter.offset} minutes`,source.owner,source.userId,filter.from,filter.to) as Array<UsageGroup&{day:string;kind:string;status:string}>;
  for(const row of rows){availableModels.add(row.label);if(filter.model&&row.label!==filter.model)continue;
   if(!models.has(row.label))models.set(row.label,blank(row.label));if(!days.has(row.day))days.set(row.day,blank(row.day));
   for(const target of [summary,models.get(row.label)!,days.get(row.day)!]){
    target.requests+=row.requests;
    if(row.kind==='reported'||row.kind==='partial'){target.inputTokens+=row.inputTokens||0;target.outputTokens+=row.outputTokens||0;target.totalTokens+=row.totalTokens||0;}
    if(row.kind==='estimated'){target.estimatedTokens+=row.estimatedTokens||0;target.estimatedRequests+=row.requests;}
    if(row.kind==='partial')target.partialRequests+=row.requests;
    if(row.status==='pending')target.pendingRequests+=row.requests;
    if(row.status==='error'||row.status==='aborted')target.failedRequests+=row.requests;
   }
  }
 }
 return {summary,byModel:[...models.values()].sort((a,b)=>b.totalTokens-a.totalTokens),byDay:[...days.values()].sort((a,b)=>a.label.localeCompare(b.label)),models:[...availableModels].sort(),...filter};
}
