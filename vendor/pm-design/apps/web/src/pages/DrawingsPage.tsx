import {MoreActionsIcon} from '../components/MoreActionsIcon';
import {EmptyState} from "../components/EmptyState";
import {DrawingChatPanel} from '../components/DrawingChatPanel';
import {generationDraftOwner} from '../api';
import {drawingComparisonBase,drawingHasChanges} from '../drawingDirty';
import {drawingThumbnailSource} from '../drawingThumbnail';
import {BoardEditor} from '../board/BoardEditor';
import {DrawingTitle} from '../components/DrawingTitle';
import {AddDrawingToDesignDialog} from '../components/AddDrawingToDesignDialog';
import {lanePosition,getLaneOrient} from "../flowchart/model";
import {useEffect,useMemo,useRef,useState} from 'react';
import {api} from '../api';
import {subscribeTeamChanged} from '../teamEvents';
import {WorkspaceShell} from '../components/WorkspaceShell';
import {WorkspacePageHeader} from '../components/WorkspacePageHeader';
import {appNavItems} from '../appNav';
import {FlowchartEditorDialog} from '../flowchart/FlowchartEditorDialog';
import {MindmapEditorDialog} from '../mindmap/MindmapEditorDialog';
import {drawingLabels,drawingKind,validateDrawingSource,type Drawing,type DrawingKind} from '../../../shared/drawings';
import {formatRelativeTime} from './RequirementsListPage';
import './DrawingsPage.css';

type List={items:Drawing[];total:number;stats:Array<{kind:DrawingKind;count:number}>};
export function DrawingThumbnail({kind,source}:{kind:DrawingKind;source:string}){
 const doc=drawingThumbnailSource(kind,source);if(!doc)return null;
 const nodes: Array<{id:string;label:string;x:number;y:number;w:number;h:number;decision?:boolean}> = [];
 if(kind==='board')return <svg className="drawing-thumbnail" viewBox="0 0 360 220" aria-hidden="true"><rect x="30" y="24" width="180" height="30" rx="5" fill="#eaf0fd"/><text x="42" y="44" fill="#405576" fontSize="13">{String(doc.items?.find((n:any)=>n.type==='text')?.text||'文字与表格').slice(0,16)}</text><rect x="60" y="80" width="260" height="108" rx="4" fill="white" stroke="#c9d8e8"/><path d="M60 116H320M60 152H320M146 80V188M233 80V188" stroke="#dbe4f1"/></svg>;
 if(kind==='mindmap'){
  const root=doc.nodes.find((n:any)=>n.id===doc.rootId);if(!root)return null;
  const children=doc.nodes.filter((n:any)=>n.parentId===root.id).slice(0,4);
  nodes.push({id:root.id,label:root.label,x:20,y:84,w:110,h:44});
  children.forEach((n:any,i:number)=>nodes.push({id:n.id,label:n.label,x:200,y:20+i*50,w:112,h:34}));
 }else for(const n of doc.nodes.slice(0,40)){const origin=lanePosition(doc.lanes?.find((l:any)=>l.id===n.lane),getLaneOrient(doc));nodes.push({id:n.id,label:n.l,x:n.x+origin.x,y:n.y+origin.y,w:n.w||140,h:n.h||60,decision:n.t==='decision'});}
 if(!nodes.length)return null;
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const minX=Math.min(...nodes.map(n=>n.x))-24,minY=Math.min(...nodes.map(n=>n.y))-30,maxX=Math.max(...nodes.map(n=>n.x+n.w))+24,maxY=Math.max(...nodes.map(n=>n.y+n.h))+30;
 const edges=kind==='mindmap'?nodes.slice(1).map(n=>({s:nodes[0].id,t:n.id})):doc.edges||[];
 return <svg className="drawing-thumbnail" viewBox={`${minX} ${minY} ${maxX-minX} ${maxY-minY}`} aria-hidden="true"><g fill="none" stroke="#b5c9ed" strokeWidth="2">{edges.map((e:any,i:number)=>{const a=byId.get(e.s),b=byId.get(e.t);return a&&b?<path key={i} d={`M ${a.x+a.w} ${a.y+a.h/2} H ${(a.x+a.w+b.x)/2} V ${b.y+b.h/2} H ${b.x}`}/>:null;})}</g>{nodes.map((n,i)=><g key={n.id}>{n.decision?<polygon points={`${n.x+n.w/2},${n.y} ${n.x+n.w},${n.y+n.h/2} ${n.x+n.w/2},${n.y+n.h} ${n.x},${n.y+n.h/2}`} fill="#fff3df" stroke="#e7cf9c"/>:<rect x={n.x} y={n.y} width={n.w} height={n.h} rx={kind==='mindmap'?10:7} fill={kind==='mindmap'?(i===0?'var(--accent)':'#eaf0fd'):(i===0?'#e1eaff':'#fff')} stroke={i===0?'#9cb9f2':'#c9d8e8'}/>}<text x={n.x+n.w/2} y={n.y+n.h/2} dy=".35em" textAnchor="middle" fill={kind==='mindmap'&&i===0?'#fff':'#405576'} fontSize="12">{String(n.label).slice(0,8)}{String(n.label).length>8?'…':''}</text></g>)}</svg>;
}
export function DrawingsPage(){
 const [list,setList]=useState<List>({items:[],total:0,stats:[]}),[query,setQuery]=useState(''),[kind,setKind]=useState<''|DrawingKind>(''),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [editor,setEditor]=useState<Drawing|null>(null),[form,setForm]=useState<{item?:Drawing;kind:DrawingKind;name:string}|null>(null),[menu,setMenu]=useState('');
 const [draft,setDraft]=useState(''),[canvasSource,setCanvasSource]=useState(''),[canvasRevision,setCanvasRevision]=useState(0);
 const [addToDesign,setAddToDesign]=useState(false);
 function openDrawing(item:Drawing){try{validateDrawingSource(drawingKind(item.kind),item.source);setDraft(item.source);setCanvasSource(item.source);setCanvasRevision(0);setEditor(item);}catch(e){setError('无法打开此图稿：'+(e instanceof Error?e.message:'图稿内容无效'));}}
 const epoch=useRef(0),busyRef=useRef(false);
 useEffect(()=>subscribeTeamChanged(()=>{epoch.current++;setAddToDesign(false);setEditor(null);setForm(null);setList({items:[],total:0,stats:[]});setPage(1);setRefresh(v=>v+1);}),[]);
 useEffect(()=>{const controller=new AbortController();setLoading(true);const timer=setTimeout(()=>{api<List>(`/api/drawings?q=${encodeURIComponent(query)}&kind=${kind}&page=${page}`,{signal:controller.signal}).then(data=>{if(controller.signal.aborted)return;setList(data);setError('');const last=Math.max(1,Math.ceil(data.total/12));if(page>last)setPage(last);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});},query?200:0);return()=>{clearTimeout(timer);controller.abort();};},[query,kind,page,refresh]);
 useEffect(()=>{if(!menu)return;const close=()=>setMenu('');document.addEventListener('click',close);return()=>document.removeEventListener('click',close);},[menu]);
 async function mutate(path:string,method:string,body:unknown,done:(data:any)=>void){
  if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');const current=epoch.current;
  try{const data=await api(path,{method,body:JSON.stringify(body)});if(current===epoch.current){done(data);setRefresh(v=>v+1);}}
  catch(e){if(current===epoch.current)setError(e instanceof Error?e.message:'保存失败，请重试');}
  finally{busyRef.current=false;setBusy(false);}
 }
 function create(k:DrawingKind){setError('');setForm({kind:k,name:`未命名${drawingLabels[k]}`});}
 const stats=(k:DrawingKind)=>list.stats.find(s=>s.kind===k)?.count||0,total=stats('mindmap')+stats('flowchart')+stats('board');
 const save=(source:string)=>{if(editor)void mutate(`/api/drawings/${editor.id}`,'PATCH',{source,revision:editor.revision},data=>{setEditor(data.item);setCanvasSource(data.item.source);});};
 const comparisonBase=useMemo(()=>editor?drawingComparisonBase(editor.kind,editor.source):null,[editor?.id,editor?.kind,editor?.source]);
 const dirty=useMemo(()=>comparisonBase?drawingHasChanges(comparisonBase,draft):false,[comparisonBase,draft]);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 if(editor)return <WorkspaceShell items={appNavItems()}><div className="od-main drawing-editor-page">
 <WorkspacePageHeader title={<DrawingTitle key={editor.id} value={editor.name} disabled={busy} onSave={name=>void mutate(`/api/drawings/${editor.id}`,'PATCH',{name,revision:editor.revision},data=>setEditor(current=>current?.id===editor.id?{...current,name:data.item.name,revision:data.item.revision,updatedAt:data.item.updatedAt}:current))}/>} eyebrow="DIAGRAMS" meta={drawingLabels[editor.kind]} actions={<><button className="btn" disabled={busy||addToDesign} onClick={()=>setAddToDesign(true)}>加入到设计</button><button className="btn" disabled={busy} onClick={()=>{if(!dirty||window.confirm('还有未保存的修改，确定返回图稿列表？')){setEditor(null);setError('');}}}>← 返回图稿列表</button><button className="btn btn-primary" disabled={busy} onClick={()=>save(draft)}>{busy?'正在保存…':'保存图稿'}</button></>}/>
 {error?<div className="error" role="alert">{error}</div>:null}
 <div className="drawing-editor-workspace"><main className={`drawing-editor-canvas${editor.kind==='flowchart'?' is-flowchart':''}`} inert={busy} aria-label="图稿画布">{editor.kind==='board'?<BoardEditor key={editor.id} source={canvasSource} onChange={setDraft}/>:editor.kind==='mindmap'?<MindmapEditorDialog key={editor.id} open embedded autoSave={false} source={canvasSource} title={editor.name} onChange={setDraft} onClose={()=>{}} onSave={save}/>:<FlowchartEditorDialog key={`${editor.id}:${canvasRevision}`} open embedded autoSave={false} canEdit source={canvasSource} title={editor.name} onChange={setDraft} onClose={()=>{}} onSave={save}/>}</main>{editor.kind!=='board'?<DrawingChatPanel key={generationDraftOwner()+editor.id} id={editor.id} kind={editor.kind} disabled={busy} source={draft} onApply={source=>{setCanvasSource(source);setDraft(source);setCanvasRevision(value=>value+1);}}/>:null}</div>
 {addToDesign?<AddDrawingToDesignDialog name={editor.name} kind={editor.kind} source={draft} onClose={()=>setAddToDesign(false)}/>:null}
 </div></WorkspaceShell>;
 return <WorkspaceShell items={appNavItems()}><div className="od-main od-proj-page drawing-page">
 <WorkspacePageHeader title="画图" eyebrow="DIAGRAMS" meta={`${total} 个图稿`} actions={<><label className="workspace-page-header-search"><span aria-hidden>⌕</span><input aria-label="搜索图稿" placeholder="搜索图稿名称…" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/></label><div className="drawing-create-actions"><button className="btn btn-primary" onClick={()=>create('mindmap')}>＋ 新建思维导图</button><button className="btn" onClick={()=>create('flowchart')}>＋ 新建流程图</button><button className="btn" onClick={()=>create('board')}>＋ 新建画板</button></div></>}/>
 <main className="od-proj-body">

 <div className="drawing-list-toolbar"><div className="drawing-filters" aria-label="图稿类型">{([['','全部图稿',total],['mindmap','思维导图',stats('mindmap')],['flowchart','流程图',stats('flowchart')],['board','画板',stats('board')]] as const).map(([value,label,count])=><button key={value} className={kind===value?'active':''} aria-pressed={kind===value} onClick={()=>{setKind(value);setPage(1);}}>{label}<span>{count}</span></button>)}</div><span className="muted">最近更新优先</span></div>
 {error&&!editor&&!form?<div className="error" role="alert">{error}<button className="btn" onClick={()=>setRefresh(v=>v+1)}>重试</button></div>:null}
 {loading?<div className="drawing-empty" role="status">正在加载图稿…</div>:!list.items.length?<EmptyState title={query?"未找到相关图稿":"开始绘制你的第一张图"} description={query?"换个名称试试，或清空搜索。":"点击右上角新建，选择思维导图、流程图或画板开始创作。"}/>:<div className="od-proj-grid">{list.items.map(item=><article className={`od-proj-card${menu===item.id?' is-menu-open':''}`} key={item.id}><button className={`od-proj-cover drawing-cover is-${item.kind}`} aria-label={`打开 ${item.name}`} onClick={()=>{setError('');openDrawing(item);}}><DrawingThumbnail kind={item.kind} source={item.source}/><span className="drawing-kind">{drawingLabels[item.kind]}</span></button><div className="od-proj-info"><div className="od-proj-info-row"><button className="od-proj-name" onClick={()=>{setError('');openDrawing(item);}} title={item.name}>{item.name}</button><div className="od-proj-more-wrap"><button className="od-proj-more" aria-label={`${item.name}的更多操作`} disabled={busy} onClick={e=>{e.stopPropagation();setMenu(menu===item.id?'':item.id);}}><MoreActionsIcon/></button>{menu===item.id?<div className="od-proj-menu" onClick={e=>e.stopPropagation()}><button className="od-proj-menu-item" onClick={()=>{setMenu('');setError('');setForm({item,kind:item.kind,name:item.name});}}>重命名</button><button className="od-proj-menu-item" disabled={busy} onClick={()=>void mutate('/api/drawings','POST',{name:item.name.slice(0,95)+' 副本',kind:item.kind,source:item.source},()=>{setMenu('');setPage(1);})}>复制</button><button className="od-proj-menu-item is-danger" disabled={busy} onClick={()=>{if(window.confirm(`确定删除「${item.name}」？删除后无法恢复。`))void mutate(`/api/drawings/${item.id}`,'DELETE',{revision:item.revision},()=>setMenu(''));}}>删除</button></div>:null}</div></div><div className="drawing-card-meta"><span>{drawingLabels[item.kind]}</span><time dateTime={item.updatedAt}>{formatRelativeTime(item.updatedAt)}</time></div></div></article>)}</div>}
 {list.total>12?<footer className="drawing-pagination"><span>共 {list.total} 个图稿 · 第 {page} / {Math.ceil(list.total/12)} 页</span><button className="btn" disabled={page===1||loading} onClick={()=>setPage(p=>p-1)}>上一页</button><button className="btn" disabled={page*12>=list.total||loading} onClick={()=>setPage(p=>p+1)}>下一页</button></footer>:null}
 </main></div>
 {form?<div className="drawing-form-backdrop"><form className="drawing-form" role="dialog" aria-modal="true" aria-labelledby="drawing-form-title" onSubmit={e=>{e.preventDefault();void mutate(form.item?`/api/drawings/${form.item.id}`:'/api/drawings',form.item?'PATCH':'POST',form.item?{name:form.name,revision:form.item.revision}:{name:form.name,kind:form.kind},data=>{setForm(null);if(!form.item){setPage(1);openDrawing(data.item);}});}}><h2 id="drawing-form-title">{form.item?'重命名图稿':`新建${drawingLabels[form.kind]}`}</h2><label>图稿名称<input autoFocus maxLength={100} required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>{error?<p className="error" role="alert">{error}</p>:null}<footer><button type="button" className="btn" disabled={busy} onClick={()=>{setForm(null);setError('');}}>取消</button><button className="btn btn-primary" disabled={busy||!form.name.trim()}>{busy?'正在保存…':form.item?'保存':'创建并绘制'}</button></footer></form></div>:null}
 </WorkspaceShell>;
}
