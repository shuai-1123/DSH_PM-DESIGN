import {newsTimeZone,newsDay,formatNewsTime,newsRange,type NewsArticle,type NewsReport} from '../../shared/newsReport.js';
export type {NewsArticle} from '../../shared/newsReport.js';
import {XMLParser,XMLValidator} from 'fast-xml-parser';
import {downloadPublic,publicUrl,plainHtml} from './xiaopWeb.js';
import {getDb} from './db.js';
import {defaultNewsConfig} from './newsHubDefaults.js';
export type NewsSource={name:string;url:string;category:string;enabled:boolean;keywords:string[];exclude_keywords:string[]};
export type NewsConfig={hours:number;limit:number;sources:NewsSource[]};
export type NewsFilter={hours?:number;keyword?:string;category?:string;period?:'today'|'yesterday';timeZone?:string};
export function validateNewsConfig(value:any):NewsConfig{
 if(!value||!Number.isInteger(value.hours)||value.hours<0||value.hours>720||!Number.isInteger(value.limit)||value.limit<1||value.limit>200||!Array.isArray(value.sources)||value.sources.length>30)throw new Error('时间范围须为 0–720 小时，条数须为 1–200，信息源最多 30 个');
 const words=(v:any)=>{if(!Array.isArray(v)||v.length>30||v.some(x=>typeof x!=='string'||x.length>100))throw new Error('过滤词须为最多 30 个短文本');return v.map(x=>x.trim()).filter(Boolean);};
 const sources=value.sources.map((s:any)=>{if(!s||typeof s.name!=='string'||!s.name.trim()||s.name.length>100||typeof s.category!=='string'||s.category.length>100||typeof s.enabled!=='boolean')throw new Error('请填写有效的源名称、分类和启用状态');publicUrl(s.url);return {name:s.name.trim(),url:s.url,category:s.category.trim()||'未分类',enabled:s.enabled,keywords:words(s.keywords),exclude_keywords:words(s.exclude_keywords)};});
 if(new Set(sources.map((s:NewsSource)=>s.name)).size!==sources.length)throw new Error('信息源名称不能重复');
 return {hours:value.hours,limit:value.limit,sources};
}
function table(){getDb().exec('CREATE TABLE IF NOT EXISTS news_hub_config(id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL)');}
export function newsConfig():NewsConfig{
 table();
 // Seed only an unconfigured database. Explicit empty lists and disabled feeds
 // are administrator choices and must survive upgrades and repeated reads.
 getDb().prepare('INSERT OR IGNORE INTO news_hub_config(id,content) VALUES(1,?)').run(JSON.stringify(validateNewsConfig(defaultNewsConfig())));
 const row=getDb().prepare('SELECT content FROM news_hub_config WHERE id=1').get() as {content:string};
 return validateNewsConfig(JSON.parse(row.content));
}
export function saveNewsConfig(value:unknown){const config=validateNewsConfig(value);table();getDb().prepare('INSERT INTO news_hub_config VALUES(1,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content').run(JSON.stringify(config));return config;}
const list=(v:any):any[]=>v==null?[]:Array.isArray(v)?v:[v];
const text=(v:any):string=>typeof v==='object'?String(v?.['#text']||''):String(v||'');
export function parseNewsFeed(xml:string,source:NewsSource):NewsArticle[]{
 if(/<!DOCTYPE|<!ENTITY/i.test(xml)||XMLValidator.validate(xml)!==true)throw new Error('订阅源 XML 无效');
 const root=new XMLParser({ignoreAttributes:false,removeNSPrefix:true,processEntities:false,parseTagValue:false}).parse(xml);
 if(!root.rss&&!root.feed&&!root.RDF)throw new Error('订阅源不是 RSS 或 Atom');
 const entries=root.feed?list(root.feed.entry):root.rss?list(root.rss.channel?.item):list(root.RDF?.item);
 return entries.flatMap(item=>{
  const link=root.feed?list(item.link).find(x=>!x['@_rel']||x['@_rel']==='alternate')?.['@_href']:text(item.link);
  if(typeof link!=='string'||!link.trim())return [];
  let url:string;try{url=publicUrl(new URL(link,source.url).href).href;}catch{return [];}
  const title=plainHtml(text(item.title)).slice(0,300);if(!title)return [];
  const date=Date.parse(text(item.pubDate||item.published||item.updated||item.date));
  return [{title,url,summary:plainHtml(plainHtml(text(item.description||item.summary||item.content||item.encoded))).slice(0,500),publishedAt:Number.isFinite(date)?new Date(date).toISOString():null,source:source.name,category:source.category}];
 });
}
export function filterNews(items:NewsArticle[],source:NewsSource,hours:number,keyword:string,now=Date.now()){
 return items.filter(item=>{const content=(item.title+' '+item.summary).toLowerCase();const hit=(w:string)=>content.includes(w.toLowerCase());const timestamp=item.publishedAt?Date.parse(item.publishedAt):0;return (!timestamp||timestamp<=now+300000&&(!hours||timestamp>=now-hours*3600000))&&(!source.keywords.length||source.keywords.some(hit))&&!source.exclude_keywords.some(hit)&&(!keyword||hit(keyword));});
}
export function newsRequestFilter(input:string,filter:NewsFilter={},timeZone?:string):NewsFilter{
 const period=/昨天|昨日/.test(input)?'yesterday':/今天|今日/.test(input)?'today':undefined;
 const range=input.match(/(?:近|最近|过去)\s*(\d+)\s*(小时|天)/);
 return {...filter,timeZone:newsTimeZone(timeZone),...(period?{period,hours:0}:range?{hours:Number(range[1])*(range[2]==='天'?24:1)}:{})};
}
function feedFailure(error:unknown):{retry:boolean;message:string}{
 const e=error as {name?:string;code?:string;status?:number;message?:string}|null;
 if(e?.code==='NON_PUBLIC_ADDRESS')return {retry:false,message:'订阅域名被解析到内网或保留地址，已安全拦截；请检查服务端 DNS 或代理的 Fake-IP 设置'};
 if(e?.name==='TimeoutError'||e?.name==='AbortError'||e?.code==='ETIMEDOUT')return {retry:true,message:'订阅源连接或读取超时，重试后仍未成功，请稍后重试'};
 if(['EAI_AGAIN','ENOTFOUND','ECONNRESET','ECONNREFUSED','EHOSTUNREACH','ENETUNREACH','EPIPE'].includes(e?.code||''))return {retry:true,message:'无法连接订阅源，重试后仍未成功，请检查服务端网络后重试'};
 if(e?.code==='HTTP_ERROR'&&Number.isInteger(e.status))return {retry:(e.status??0)>=500&&(e.status??0)<=599,message:`订阅源返回 HTTP ${e.status}，请稍后重试或检查来源网站的访问限制`};
 if(e?.message==='网页超过 1MB 限制')return {retry:false,message:'订阅源内容超过 1MB 抓取限制'};
 if(e?.message==='该链接不是可读取的文本网页')return {retry:false,message:'订阅地址未返回可读取的 RSS/Atom 文本，请检查地址'};
 return {retry:false,message:'无法读取订阅源，请检查地址及服务端网络后重试'};
}
async function downloadFeed(url:string,signal:AbortSignal,download:typeof downloadPublic){
 for(let attempt=0;attempt<2;attempt++){
  signal.throwIfAborted();
  try{return await download(url,AbortSignal.any([signal,AbortSignal.timeout(15000)]));}
  catch(error){signal.throwIfAborted();if(attempt===1||!feedFailure(error).retry)throw error;}
 }
 throw new Error('订阅源读取失败');
}
export async function newsBrief(config:NewsConfig,filter:NewsFilter,signal:AbortSignal,download=downloadPublic,now=Date.now()):Promise<NewsReport>{
 if(filter.period!==undefined&&!['today','yesterday'].includes(filter.period))throw new Error('新闻日期范围无效');
 const timeZone=newsTimeZone(filter.timeZone);
 const today=newsDay(now,timeZone);
 const targetDay=filter.period==='yesterday'?new Date(Date.parse(today+'T12:00:00Z')-86400000).toISOString().slice(0,10):today;
 const hours=filter.hours??config.hours;
 if(!Number.isInteger(hours)||hours<0||hours>720||filter.keyword!==undefined&&(typeof filter.keyword!=='string'||filter.keyword.length>100)||filter.category!==undefined&&(typeof filter.category!=='string'||filter.category.length>100))throw new Error('新闻筛选条件无效');
 const sources=config.sources.filter(s=>s.enabled&&(!filter.category||s.category===filter.category));
 if(!sources.length)throw new Error('暂无符合条件的启用信息源，请联系管理员配置文章源或调整分类');
 const articles:NewsArticle[]=[],failures:{source:string;error:string}[]=[];let cursor=0;
 await Promise.all(Array.from({length:Math.min(4,sources.length)},async()=>{while(cursor<sources.length){
  signal.throwIfAborted();const source=sources[cursor++];
  let result:Awaited<ReturnType<typeof downloadPublic>>;
  try{result=await downloadFeed(source.url,signal,download);}
  catch(error){signal.throwIfAborted();failures.push({source:source.name,error:feedFailure(error).message});continue;}
  try{articles.push(...filterNews(parseNewsFeed(result.body,source),source,filter.period?0:hours,filter.keyword||'',now).filter(item=>!filter.period||Boolean(item.publishedAt)&&newsDay(Date.parse(item.publishedAt!),timeZone)===targetDay));}
  catch{failures.push({source:source.name,error:'订阅源返回的内容不是有效的 RSS/Atom，请检查订阅地址'});}
 }}));
 const seen=new Set<string>();const items=articles.sort((a,b)=>(b.publishedAt||'').localeCompare(a.publishedAt||'')).filter(a=>{const u=new URL(a.url);u.hash='';for(const key of [...u.searchParams.keys()])if(key.startsWith('utm_'))u.searchParams.delete(key);const key=u.href;if(seen.has(key))return false;seen.add(key);return true;});
 return {items,failures,hours,briefLimit:config.limit,timeZone,period:filter.period,sourceNames:sources.map(s=>s.name),retrievedAt:new Date().toISOString()};
}
export function newsMarkdown(report:Awaited<ReturnType<typeof newsBrief>>){
 const esc=(s:string)=>s.replace(/[\\`*_{}[\]<>#|]/g,'\\$&');
 return `# 文章与新闻简报\n\n查询时间：${formatNewsTime(report.retrievedAt,report.timeZone)}（${report.timeZone||'Asia/Shanghai'}） · ${newsRange(report)} · ${report.items.length} 篇\n\n`+(report.items.length?report.items.slice(0,report.briefLimit??report.items.length).map(a=>`## [${esc(a.title)}](<${a.url.replace(/[<>]/g,encodeURIComponent)}>)\n\n${esc(a.source)} · ${esc(a.category)} · ${a.publishedAt?formatNewsTime(a.publishedAt,report.timeZone):'发布时间未知（不保证在时间范围内）'}\n\n${esc(a.summary)||'订阅源未提供摘要，请查看原文。'}`).join('\n\n'):'暂无匹配文章。')+(report.items.length>(report.briefLimit??report.items.length)?'\n\n文字简报仅列出前 '+report.briefLimit+' 篇，完整文章请在右侧列表翻页查看。':'')+(report.failures.length?'\n\n## 抓取异常\n\n'+report.failures.map(f=>`- ${esc(f.source)}：${f.error}`).join('\n'):'');
}
