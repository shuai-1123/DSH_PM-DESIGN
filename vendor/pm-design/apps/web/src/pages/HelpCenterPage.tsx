import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {HelpMarkdown} from '../components/HelpMarkdown';
import type {HelpDocument} from '../../../shared/helpCenter';
import './HelpCenter.css';
type Item=Pick<HelpDocument,'id'|'slug'|'title'|'section'>;
export function HelpCenterPage(){
 const {slug}=useParams(),navigate=useNavigate();
 const [items,setItems]=useState<Item[]>([]),[document,setDocument]=useState<HelpDocument|null>(null),[query,setQuery]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true),[reload,setReload]=useState(0);
 useEffect(()=>{const controller=new AbortController();setError('');
  fetch('/api/help',{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error('目录加载失败');return r.json();}).then(data=>{if(controller.signal.aborted)return;setItems(data.documents);if(!slug&&data.documents[0])navigate('/help/'+data.documents[0].slug,{replace:true});else if(!data.documents.length)setLoading(false);}).catch(e=>{if(!controller.signal.aborted){setError(e.message);setLoading(false);}});
  return()=>controller.abort();
 },[reload]);
 useEffect(()=>{if(!slug)return;const controller=new AbortController();setLoading(true);setError('');setDocument(null);
  fetch('/api/help/'+encodeURIComponent(slug),{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error(r.status===404?'文档不存在或尚未发布':'文档加载失败');return r.json();}).then(data=>{if(controller.signal.aborted)return;setDocument(data.document);window.document.title=data.document.title+' · PM Design 帮助中心';}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[slug,reload]);
 const body=document?.content.replace(/^#\s+([^\n]+)\r?\n(?:\r?\n)?/,(heading,title)=>title.trim()===document.title.trim()?'':heading)||'';
 const filtered=items.filter(item=>(item.title+' '+item.section).toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="help-center"><header className="help-header"><a href="https://pmhub.fun" className="help-brand"><svg className="help-brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect x=".5" y=".5" width="39" height="39" rx="11" fill="currentColor"/><rect x="1" y="1" width="38" height="38" rx="10.5" stroke="white" strokeOpacity=".22"/><path d="M12 28V12h8a6 6 0 0 1 0 12h-3" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d="m24 28 5-5" stroke="#CFE0FF" strokeWidth="2.5" strokeLinecap="round"/></svg><span className="help-brand-wordmark">PM<span>Design</span></span><span className="help-brand-divider" aria-hidden="true"/><span className="help-brand-context"><span className="help-brand-eyebrow">HELP CENTER</span><span className="help-brand-title">帮助中心</span></span></a><a href="https://pmhub.fun/download.html">下载客户端 ↗</a></header><div className="help-layout"><aside className="help-sidebar"><label>搜索目录<input aria-label="搜索帮助文档" placeholder="搜索文档标题…" value={query} onChange={e=>setQuery(e.target.value)}/></label><nav aria-label="帮助目录">{[...new Set(filtered.map(item=>item.section))].map(section=><section key={section}><h2>{section}</h2>{filtered.filter(item=>item.section===section).map(item=><Link key={item.id} to={'/help/'+item.slug} aria-current={item.slug===slug?'page':undefined}>{item.title}</Link>)}</section>)}</nav>{query&&!filtered.length?<p>没有找到匹配的文档</p>:null}</aside><main className="help-body" key={slug}><div className="help-reading">{error?<div role="alert"><h1>暂时无法显示文档</h1><p>{error}</p><button className="btn" onClick={()=>setReload(v=>v+1)}>重新加载</button></div>:loading?<p role="status">正在加载文档…</p>:document?<><div className="help-breadcrumb">{document.section}</div><h1>{document.title}</h1><article><HelpMarkdown>{body}</HelpMarkdown></article><footer>最后更新：{new Date(document.updatedAt).toLocaleDateString('zh-CN')}</footer></>:<p>帮助文档正在整理中。</p>}</div></main></div></div>;
}
