import {useEffect,useId,useMemo,useState} from 'react';
import type {Draft} from '../xiaopHistory';
import {legacyNewsReport,newsSourceCounts} from '../xiaopNewsReport';
import {formatNewsTime,newsTimeZone} from '../../../shared/newsReport';
import {MarkdownView} from './MarkdownView';
import './XiaopNewsReport.css';
export function XiaopNewsReport({draft,loading=false,error,range,onRangeChange}:{draft:Draft;loading?:boolean;error?:string;range?:'today'|'3d'|'7d';onRangeChange?:(range:'today'|'3d'|'7d')=>void}){
 const report=useMemo(()=>draft.newsReport||legacyNewsReport(draft.content),[draft.newsReport,draft.content]);
 const [source,setSource]=useState<string|null>(null);const id=useId();
 const [page,setPage]=useState(1),[pageSize,setPageSize]=useState(20);
 useEffect(()=>{setPage(1);},[report,source,pageSize]);
 const currentRange=range||(report?.period==='today'?'today':report?.hours===72?'3d':'7d');
 const toolbar=<header className="xiaop-news-toolbar"><strong>文章新闻</strong>{onRangeChange?<select aria-label="文章新闻时间范围" value={currentRange} onChange={e=>{setSource(null);onRangeChange(e.target.value as 'today'|'3d'|'7d');}}><option value="today">今日</option><option value="3d">近三天</option><option value="7d">近一周</option></select>:null}</header>;
 if(loading)return <div className="xiaop-news-report" aria-busy="true">{toolbar}<div className="xiaop-news-loading" role="status"><svg width="160" height="120" viewBox="0 0 160 120" fill="none" aria-hidden="true"><ellipse cx="80" cy="105" rx="55" ry="7" fill="currentColor" opacity=".08"/><rect x="32" y="15" width="83" height="85" rx="10" fill="currentColor" opacity=".08"/><rect x="44" y="7" width="83" height="85" rx="10" fill="var(--bg1)" stroke="currentColor" strokeWidth="2"/><rect x="56" y="23" width="26" height="24" rx="4" fill="currentColor" opacity=".16"/><path d="M92 26h23M92 36h18M56 59h59M56 70h41" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".35"/><circle cx="116" cy="85" r="20" fill="var(--bg1)" stroke="currentColor" strokeWidth="2"/><path className="xiaop-news-loading-orbit" d="M116 72a13 13 0 0 1 13 13" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg><strong>正在整理{currentRange==='today'?'今日':currentRange==='3d'?'近三天':'近一周'}文章与新闻</strong><span>获取订阅源，筛选并整理文章…</span></div></div>;
 if(error)return <div className="xiaop-news-report">{toolbar}<p role="alert">{error}</p><button className="btn" onClick={()=>onRangeChange?.(currentRange)}>重新加载</button></div>;
 if(!report)return <div className="xiaop-news-report">{toolbar}{draft.content?<MarkdownView>{draft.content}</MarkdownView>:<button className="btn" onClick={()=>onRangeChange?.('today')}>加载今日文章</button>}</div>;
 const sources=newsSourceCounts(report),selected=source&&sources.some(s=>s.name===source)?source:null;
 const tabs=[{name:null as string|null,label:'全部',count:report.items.length},...sources.map(s=>({name:s.name,label:s.name,count:s.count}))];
 const selectedIndex=tabs.findIndex(t=>t.name===selected);
 const items=report.items.filter(i=>selected===null||i.source===selected);
 const pageCount=Math.max(1,Math.ceil(items.length/pageSize)),currentPage=Math.min(page,pageCount);
 const visibleItems=items.slice((currentPage-1)*pageSize,currentPage*pageSize);
 const pagination=items.length?<nav className="xiaop-news-pagination" aria-label="文章分页"><span>共 {items.length} 篇 · 第 {currentPage} / {pageCount} 页</span><select aria-label="每页文章数" value={pageSize} onChange={e=>setPageSize(Number(e.target.value))}>{[20,50,100].map(size=><option key={size} value={size}>{size} 篇/页</option>)}</select><button type="button" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}>上一页</button><button type="button" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}>下一页</button></nav>:null;
 const timeZone=newsTimeZone(report.timeZone);
 const failures=report.failures.filter(f=>selected===null||f.source===selected);
 return <div className="xiaop-news-report">{toolbar}
  <p className="xiaop-news-meta">查询时间：<time dateTime={report.retrievedAt}>{formatNewsTime(report.retrievedAt,timeZone)}</time> · {timeZone==='Asia/Shanghai'?'北京时间（UTC+8）':timeZone} · 共 {report.items.length} 篇</p>
  <nav className="xiaop-news-tabs" role="tablist" aria-label="按信息源查看文章">{tabs.map((tab,index)=><button type="button" role="tab" key={tab.name??'all'} id={`${id}-tab-${index}`} aria-controls={`${id}-panel`} aria-selected={selected===tab.name} tabIndex={selected===tab.name?0:-1} onClick={()=>setSource(tab.name)} onKeyDown={e=>{const next=e.key==='ArrowRight'?(index+1)%tabs.length:e.key==='ArrowLeft'?(index-1+tabs.length)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;if(next<0)return;e.preventDefault();setSource(tabs[next].name);document.getElementById(`${id}-tab-${next}`)?.focus();}}>{tab.label}<span>{tab.count}</span></button>)}</nav>
  <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${selectedIndex}`}>
   {failures.map(f=><p className="xiaop-news-failure" role="status" key={f.source}>{f.source}：{f.error}</p>)}
   {!items.length?<p className="meta">{failures.length?'该来源抓取失败，请稍后重试。':'当前时间范围内暂无文章。'}</p>:<div className="xiaop-news-grid">{visibleItems.map((article,index)=><article className="xiaop-news-card" key={article.url+index}>
    <div className="xiaop-news-card-source"><span>{article.source}</span><span>{article.category}</span></div>
    <h3><a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}</a></h3>
    <footer><span className="xiaop-news-card-time">{article.publishedAt?<time dateTime={article.publishedAt} title={`发布时间 · ${timeZone}`}>{formatNewsTime(article.publishedAt,timeZone)}</time>:'发布时间未知'}</span><a href={article.url} target="_blank" rel="noopener noreferrer" aria-label={`阅读原文：${article.title}`}>阅读原文 <span aria-hidden="true">↗</span></a></footer>
   </article>)}</div>}
   {pagination}
  </div>
 </div>;
}
