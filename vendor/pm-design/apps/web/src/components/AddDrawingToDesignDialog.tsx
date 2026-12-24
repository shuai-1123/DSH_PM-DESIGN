import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../api';
import {addDrawingToDesign} from '../drawingDesign';
import {drawingLabels,type DrawingKind} from '../../../shared/drawings';
import {subscribeTeamChanged} from '../teamEvents';
import './AddDrawingToDesignDialog.css';

type Design={id:string;name:string;role:string;projectKind?:string};
type Props={name:string;kind:DrawingKind;source:string;onClose:()=>void};
export function AddDrawingToDesignDialog({name,kind,source,onClose}:Props){
 const [projects,setProjects]=useState<Design[]>([]),[query,setQuery]=useState(''),[selected,setSelected]=useState('');
 const [page,setPage]=useState(1),[hasMore,setHasMore]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false),[reload,setReload]=useState(0);
 const [result,setResult]=useState<{id:string;name:string;pageId:string}|null>(null);
 const scopeId=useRef(`page-manual-${kind}-${crypto.randomUUID()}`),lock=useRef(false),controller=useRef<AbortController|null>(null),dialog=useRef<HTMLDivElement>(null);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{const original=document.activeElement as HTMLElement|null;dialog.current?.querySelector<HTMLInputElement>('input')?.focus();return()=>original?.focus();},[]);
 useEffect(()=>{const abort=new AbortController();controller.current=abort;const unsubscribe=subscribeTeamChanged(()=>{abort.abort();closeRef.current();});return()=>{abort.abort();unsubscribe();};},[]);
 useEffect(()=>{const abort=new AbortController();setLoading(true);setError('');if(page===1)setProjects([]);
  const timer=setTimeout(()=>{api<{projects:Design[];pagination?:{hasMore:boolean}}>(`/api/projects?page=${page}&pageSize=50&q=${encodeURIComponent(query.trim())}`,{signal:abort.signal}).then(r=>{if(abort.signal.aborted)return;const rows=r.projects.filter(p=>p.role==='owner'||p.role==='editor');setProjects(prev=>[...new Map([...(page===1?[]:prev),...rows].map(p=>[p.id,p])).values()]);setHasMore(Boolean(r.pagination?.hasMore));}).catch(e=>{if(!abort.signal.aborted)setError(e.message);}).finally(()=>{if(!abort.signal.aborted)setLoading(false);});},query?200:0);
  return()=>{clearTimeout(timer);abort.abort();};},[reload,page,query]);
 const filtered=projects.filter(p=>p.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 async function confirm(){
  const project=projects.find(p=>p.id===selected);if(!project||lock.current||result)return;
  lock.current=true;setBusy(true);setError('');
  try{const pageId=await addDrawingToDesign({projectId:project.id,scopeId:scopeId.current,name,kind,source},api,controller.current?.signal);if(!controller.current?.signal.aborted)setResult({id:project.id,name:project.name,pageId});}
  catch(e){if(!controller.current?.signal.aborted)setError(e instanceof Error?e.message:'加入失败，请重试');}
  finally{lock.current=false;if(!controller.current?.signal.aborted)setBusy(false);}
 }
 return <div className="drawing-design-backdrop" onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}><div ref={dialog} className="drawing-design-dialog" role="dialog" aria-modal="true" aria-labelledby="drawing-design-title" onKeyDown={e=>{
  if(e.key==='Escape'){e.stopPropagation();if(!busy)onClose();}
  if(e.key==='Tab'){const els=[...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),a[href]')];const first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
 }}>
 <header><div><h2 id="drawing-design-title">{result?'已加入设计':'加入到设计'}</h2><p>{result?`「${name}」已新增到「${result.name}」的页面列表。`:`将当前${drawingLabels[kind]}复制为独立页面，后续编辑互不影响。`}</p></div><button className="drawing-design-close" aria-label="关闭" disabled={busy} onClick={onClose}>×</button></header>
 {result?<div className="drawing-design-success" role="status"><span aria-hidden="true">✓</span><strong>{name}</strong><p>可在设计的左图右 PRD 页面中查看和继续编辑。</p></div>:<>
 <input className="drawing-design-search" aria-label="搜索设计" placeholder="搜索设计名称…" value={query} disabled={busy} onChange={e=>{setQuery(e.target.value);setPage(1);setSelected('');}}/>
 <div className="drawing-design-list" aria-label="设计列表" aria-busy={loading}>
 {loading&&!projects.length?<p className="drawing-design-empty" role="status">正在加载设计…</p>:filtered.length?filtered.map(p=><label key={p.id} className={`drawing-design-option${selected===p.id?' is-selected':''}`}><input type="radio" name="drawing-design" value={p.id} checked={selected===p.id} disabled={busy} onChange={()=>setSelected(p.id)}/><span><strong>{p.name}</strong><small>{p.projectKind==='mini'?'快速设计':'项目设计'}</small></span></label>):<p className="drawing-design-empty">{query?'未找到匹配的设计':error?'设计列表加载失败':'暂无可编辑的设计，请先在设计菜单中创建。'}</p>}
 {hasMore?<button className="btn" disabled={busy||loading} onClick={()=>setPage(p=>p+1)}>{loading?'正在加载…':'加载更多设计'}</button>:null}
 </div></>}
 {error?<div className="drawing-design-error" role="alert">{error}{!projects.length?<button className="btn" onClick={()=>setReload(n=>n+1)}>重新加载</button>:null}</div>:null}
 <footer><button className="btn" disabled={busy} onClick={onClose}>{result?'完成':'取消'}</button>{result?<Link className="btn btn-primary" target="_blank" rel="noopener noreferrer" to={`/projects/${encodeURIComponent(result.id)}/prototype-studio?pageId=${encodeURIComponent(result.pageId)}`}>查看设计</Link>:<button className="btn btn-primary" disabled={loading||busy||!selected} onClick={()=>void confirm()}>{busy?'正在加入…':'确认加入'}</button>}</footer>
 </div></div>;
}
