import {lazy,Suspense,useCallback,useEffect,useState,useRef} from 'react';
import {Navigate,Route,Routes,useLocation,useNavigate} from 'react-router-dom';
import {useAuth} from '../vendor/pm-design/apps/web/src/auth';
import {api,activateLocalPluginSession} from '../vendor/pm-design/apps/web/src/api';
import {allowProjectNavigation} from '../vendor/pm-design/apps/web/src/projectNavigationGuard';
import {KnowledgeCiteLiveProvider} from '../vendor/pm-design/apps/web/src/components/KnowledgeCiteLiveContext';
import {LoginPage} from '../vendor/pm-design/apps/web/src/pages/LoginPage';
import {sendHarnessTask,notifyHarnessView} from './bridge';
import {designTask,type DesignBrief} from './designTask';
import {ProjectContextMenu} from './ProjectContextMenu';
import './workspace.css';
const Studio=lazy(()=>import('../vendor/pm-design/apps/web/src/components/PrototypeStudioPage').then(module=>({default:module.PrototypeStudioPage})));
const ShareDialog=lazy(()=>import('../vendor/pm-design/apps/web/src/components/ShareDialog').then(module=>({default:module.ShareDialog})));
const noop=()=>{};
function ToolbarIcon({name}:{name:'chat'|'more'|'share'|'plus'|'back'|'expand'|'close'}){const paths={close:'M6 6l12 12M18 6 6 18',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 3l6 6m12-6-6 6M3 21l6-6m12 6-6-6',back:'M19 12H5m6-6-6 6 6 6',chat:'M4 4h16v12H9l-5 4V4',more:'M5 12h.01M12 12h.01M19 12h.01',share:'M12 15V3m-4 4 4-4 4 4M5 11v9h14v-9',plus:'M12 5v14M5 12h14'};return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;}
function ProjectArtwork({name}:{name:string}){
 const mobile=/移动|手机|APP|小程序|骑手/i.test(name),chart=/数据|报表|统计|分析|计划/.test(name);const tone=mobile?'mint':chart?'indigo':'blue';
 return <span className={'pm-project-art tone-'+tone} aria-hidden="true"><svg viewBox="0 0 360 144" focusable="false"><ellipse cx="184" cy="129" rx="119" ry="6" fill="currentColor" opacity=".07"/><rect x="49" y="21" width="196" height="105" rx="7" fill="white" stroke="currentColor" strokeOpacity=".24"/><path d="M49 43h196" stroke="currentColor" strokeOpacity=".18"/><circle cx="61" cy="32" r="2" fill="currentColor" opacity=".5"/><circle cx="69" cy="32" r="2" fill="currentColor" opacity=".25"/><circle cx="77" cy="32" r="2" fill="currentColor" opacity=".16"/><rect x="58" y="52" width="35" height="64" rx="3" fill="currentColor" opacity=".08"/><path d="M65 62h20m-20 10h14m-14 10h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".38"/>{mobile?<g><rect x="115" y="53" width="49" height="83" rx="7" fill="white" stroke="currentColor" strokeWidth="2"/><path d="M131 60h17" stroke="currentColor" strokeLinecap="round"/><rect x="123" y="71" width="33" height="22" rx="3" fill="currentColor" opacity=".16"/><path d="M124 102h30m-30 8h22m-22 8h26" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".3"/></g>:chart?<g><path d="M108 105h112" stroke="currentColor" opacity=".2"/><rect x="116" y="83" width="16" height="22" rx="2" fill="currentColor" opacity=".24"/><rect x="143" y="71" width="16" height="34" rx="2" fill="currentColor" opacity=".44"/><rect x="170" y="60" width="16" height="45" rx="2" fill="currentColor" opacity=".7"/><path d="m111 77 28-13 25 1 33-16" fill="none" stroke="currentColor" strokeWidth="2"/></g>:<g><rect x="105" y="54" width="122" height="13" rx="3" fill="currentColor" opacity=".12"/><rect x="105" y="74" width="122" height="35" rx="3" fill="none" stroke="currentColor" strokeOpacity=".2"/><path d="M105 85h122m-122 12h122m-82-23v35m40-35v35" stroke="currentColor" strokeOpacity=".18"/><path d="M112 60h37m-37 20h25m16 0h24m15 0h25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".48"/></g>}<g transform="rotate(8 263 82)"><rect x="235" y="41" width="65" height="83" rx="5" fill="white" stroke="currentColor" strokeOpacity=".28"/><path d="M247 57h30m-30 12h40m-40 9h34m-34 9h38m-38 9h25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".28"/><rect x="247" y="105" width="21" height="5" rx="2.5" fill="currentColor" opacity=".65"/></g><path d="M307 35v10m-5-5h10M32 89v8m-4-4h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".3"/></svg></span>;
}
type Project=DesignBrief&{projectKind?:'project'|'mini';updatedAt?:string;role?:'owner'|'editor'|'viewer'};
const pendingKey=(id:string)=>'pm-design-pending-harness:'+id;

function PreviewWindowEntry(){
 const [error,setError]=useState('');
 useEffect(()=>{let active=true;const ticket=new URLSearchParams(window.location.hash.slice(1)).get('ticket');history.replaceState(null,'','/preview');if(!ticket){setError('预览入口已过期，请回到 DSH 重新点击放大预览');return;}
 void fetch('/api/auth/local-plugin-session/preview-redeem',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket})}).then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||'无法打开预览');if(!active)return;localStorage.setItem('pm-design-token',result.token);localStorage.setItem('pm-design-cloud-account-session','1');localStorage.setItem('pm-design-account-edition','personal');localStorage.setItem('pm-design-workspace-mode','personal');sessionStorage.removeItem('pm-design-creation-session');window.location.replace('/projects/'+encodeURIComponent(result.projectId)+'?preview=1');}).catch(error=>{if(active)setError(error.message);});return()=>{active=false;};},[]);
 return <p className="pm-design-loading" role={error?'alert':'status'}>{error||'正在打开原型和 PRD 预览…'}</p>;
}
export function App(){
 const {user,loading}=useAuth();
 useEffect(()=>{if(!user)notifyHarnessView(null);},[user?.id]);
 if(window.location.pathname==='/preview')return <PreviewWindowEntry/>;
 if(loading)return <p className="pm-design-loading" role="status">正在读取登录状态…</p>;
 return <Routes><Route path="/login" element={user?<Navigate to="/" replace/>:<LoginPage/>}/><Route path="*" element={user?<Workspace/>:<Navigate to="/login" replace/>}/></Routes>;
}
function Workspace(){
 const {user,logout}=useAuth();const location=useLocation(),navigate=useNavigate();
 const standalonePreview=new URLSearchParams(location.search).get('preview')==='1';
 const projectId=location.pathname.match(/^\/projects\/([^/]+)/)?.[1]||'';
 const [projects,setProjects]=useState<Project[]>([]),[project,setProject]=useState<Project|null>(null),[role,setRole]=useState('viewer');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[pending,setPending]=useState<Project|null>(null);
 const [shareOpen,setShareOpen]=useState(false);const [search,setSearch]=useState(''),[projectsLoading,setProjectsLoading]=useState(true);
 const [previewLink,setPreviewLink]=useState('');
 const [projectMenu,setProjectMenu]=useState<{project:Project;x:number;y:number}|null>(null);
 const moreRef=useRef<HTMLDetailsElement|null>(null);
 useEffect(()=>{const close=(event:Event)=>{if(event.type==='keydown'&&(event as KeyboardEvent).key!=='Escape')return;if(moreRef.current&&(event.type==='keydown'||!moreRef.current.contains(event.target as Node)))moreRef.current.open=false;};document.addEventListener('pointerdown',close);document.addEventListener('keydown',close);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close);};},[]);
 const [headerActions,setHeaderActions]=useState<HTMLElement|null>(null);
 const deletedProjectIds=useRef(new Set<string>());
 const projectListReady=useRef(false),projectListRequest=useRef<Promise<void>|null>(null);
 const loadProjects=useCallback(()=>{if(projectListRequest.current)return projectListRequest.current;if(!projectListReady.current)setProjectsLoading(true);const request=api<{projects:Project[]}>('/api/projects').then(result=>{const next=(result.projects||[]).filter(item=>!deletedProjectIds.current.has(item.id));setProjects(previous=>JSON.stringify(previous)===JSON.stringify(next)?previous:next);projectListReady.current=true;}).finally(()=>{setProjectsLoading(false);projectListRequest.current=null;});projectListRequest.current=request;return request;},[]);
 useEffect(()=>{void loadProjects().catch(error=>setError(error.message));},[loadProjects,projectId]);
 useEffect(()=>{const receive=(event:Event)=>{const detail=(event as CustomEvent).detail;if(typeof detail==='string')setNotice(detail);else if(detail?.error)setError(detail.error);};window.addEventListener('pm-harness-notice',receive);return()=>window.removeEventListener('pm-harness-notice',receive);},[]);
 useEffect(()=>notifyHarnessView(projectId||null),[projectId]);
 useEffect(()=>{let active=true;setProject(null);setError('');setNotice('');setPending(null);setShareOpen(false);if(!projectId)return;
  try{const saved=JSON.parse(sessionStorage.getItem(pendingKey(projectId))||'null');if(saved)setPending(saved);}catch{}
  api<{project:Project;role:string}>(`/api/projects/${projectId}`).then(result=>{if(active){setProject(result.project);setRole(result.role);}}).catch(error=>{if(active)setError(error.message);});return()=>{active=false;};
 },[projectId]);
 useEffect(()=>{if(standalonePreview||!user)return;const activate=()=>{void activateLocalPluginSession().catch(error=>setError('插件内工具会话尚未连接：'+error.message));};activate();const timer=setInterval(activate,5*60*1000);window.addEventListener('focus',activate);return()=>{clearInterval(timer);window.removeEventListener('focus',activate);};},[user?.id]);
 useEffect(()=>{if(!project||standalonePreview)return;let active=true;const prepare=async()=>{try{await activateLocalPluginSession();const result=await api<{ticket:string}>('/api/auth/local-plugin-session/preview/'+encodeURIComponent(project.id),{method:'POST',body:'{}'});if(active)setPreviewLink(window.location.origin+'/preview#ticket='+encodeURIComponent(result.ticket));}catch{if(active)setPreviewLink('');}};setPreviewLink('');void prepare();const timer=setInterval(()=>void prepare(),45000);return()=>{active=false;clearInterval(timer);};},[project?.id,standalonePreview]);
 function openPreview(){if(!previewLink)return;window.open(previewLink,'_blank','popup=yes,width=1680,height=1000,resizable=yes,scrollbars=yes,noopener,noreferrer');setPreviewLink('');void activateLocalPluginSession().then(()=>api<{ticket:string}>('/api/auth/local-plugin-session/preview/'+encodeURIComponent(projectId),{method:'POST',body:'{}'})).then(result=>setPreviewLink(window.location.origin+'/preview#ticket='+encodeURIComponent(result.ticket))).catch(()=>{});}
 async function handoff(design:Project,action:'send'|'open'){
  setBusy(true);setError('');try{
   // Activation is mandatory here; do not silently launch a task with no save-back identity.
   await activateLocalPluginSession();await sendHarnessTask(designTask(design,action));
   if(action==='send'){sessionStorage.removeItem(pendingKey(design.id));setPending(null);setNotice('需求已发送到 Harness，对话和执行过程在左侧显示。');}
  }catch(error){setError(error instanceof Error?error.message:'无法连接 Harness');}finally{setBusy(false);}
 }
 async function startInHarness(){
  if(busy)return;setBusy(true);setError('');try{await activateLocalPluginSession();const result=await sendHarnessTask({action:'new',message:''});sessionStorage.setItem('pm-design-creation-session',result.sessionId);}catch(error){setError(error instanceof Error?error.message:'无法打开 Harness 对话');}finally{setBusy(false);}
 }
 useEffect(()=>{let active=true;const tick=async()=>{const sessionId=sessionStorage.getItem('pm-design-creation-session');if(standalonePreview||!sessionId)return;try{const result=await api<{created:null|{projectId:string}}>(`/api/auth/local-plugin-session/created?sessionId=${encodeURIComponent(sessionId)}`);if(active&&result.created){sessionStorage.removeItem('pm-design-creation-session');await sendHarnessTask({action:'attach',message:'',projectId:result.created.projectId,sessionId});navigate('/projects/'+result.created.projectId);}}catch{}};const timer=setInterval(()=>void tick(),2000);return()=>{active=false;clearInterval(timer);};},[navigate]);
 useEffect(()=>{const refresh=()=>{if(!projectId)void loadProjects().catch(()=>{});};window.addEventListener('focus',refresh);const timer=setInterval(refresh,5000);return()=>{window.removeEventListener('focus',refresh);clearInterval(timer);};},[projectId,loadProjects]);
 async function selectProject(id:string){if(id===projectId)return;if(await allowProjectNavigation(id||null))navigate(id?'/projects/'+id:'/');}
 const detailActions=project?<div className="pm-design-detail-action-group"><details className="pm-design-more" ref={moreRef}><summary aria-label="更多操作" title="更多操作"><ToolbarIcon name="more"/></summary><div className="pm-design-more-panel"><button className="btn" disabled={busy} onClick={()=>{void handoff(project,'open');if(moreRef.current)moreRef.current.open=false;}}><ToolbarIcon name="chat"/>打开该设计对话</button><div className="pm-design-history-actions"><span>版本管理</span><span className="pm-design-header-actions" ref={setHeaderActions}/></div></div></details></div>:null;
 const filteredProjects=projects.filter(item=>(item.name+' '+item.description).toLowerCase().includes(search.trim().toLowerCase()));
 return <main className={'pm-design-focused-app '+(projectId?'is-design-detail':'is-project-browser')+(standalonePreview?' is-standalone-preview':'')}>
  {projectId?<header className="pm-design-detail-header">{!standalonePreview?<button className="btn" aria-label="返回项目列表" title="返回项目列表" disabled={busy} onClick={()=>void selectProject('')}><ToolbarIcon name="back"/></button>:null}<h1 title={project?.name}>{project?.name||'正在读取设计…'}</h1>{project&&!standalonePreview?<div className="pm-design-title-actions"><button className="btn" disabled={!previewLink} title="在新窗口预览已保存的原型和 PRD" onClick={openPreview}><ToolbarIcon name="expand"/>放大预览</button><button className="btn pm-design-title-share" onClick={()=>setShareOpen(true)}><ToolbarIcon name="share"/>分享</button></div>:null}{standalonePreview?<button className="btn pm-design-preview-close" aria-label="关闭预览窗口" title="关闭预览窗口" onClick={()=>window.close()}><ToolbarIcon name="close"/></button>:null}</header>:null}
  {error?<div className="pm-design-inline-error" role="alert">{error}<button className="btn" disabled={busy} onClick={async()=>{try{await activateLocalPluginSession();setError('');setNotice('插件内工具会话已重新连接。');}catch(error){setError(error instanceof Error?error.message:'重新连接失败');}}}>重新连接工具</button></div>:null}
  {pending?<div className="pm-design-inline-notice" role="status">需求尚未确认发送到 Harness。<button className="btn" disabled={busy} onClick={()=>void handoff(pending,'send')}>重试发送需求</button></div>:notice?<div className="pm-design-inline-notice" role="status">{notice}</div>:null}
  {projectId?<section className="pm-design-focused-editor">{project?<KnowledgeCiteLiveProvider projectId={project.id} queryHint={project.description}><Suspense fallback={<p className="pm-design-loading">正在加载原型和 PRD…</p>}><Studio key={project.id} projectId={project.id} projectName={project.name} projectKind={project.projectKind||'project'} canEdit={!standalonePreview&&(role==='owner'||role==='editor')} onView={noop} headerActionsTarget={headerActions} detailActions={standalonePreview?null:detailActions}/></Suspense></KnowledgeCiteLiveProvider>:<p className="pm-design-loading">正在读取设计…</p>}</section>:<section className="pm-design-project-browser" aria-label="设计项目列表">
   <div className="pm-design-list-heading"><div><h1>设计项目</h1><p>选择项目，查看原型与 PRD。</p></div></div>
   <input className="pm-design-project-search" type="search" aria-label="搜索设计项目" placeholder="搜索项目名称或需求" value={search} onChange={event=>setSearch(event.target.value)}/>
   {projectsLoading?<p role="status" className="pm-design-list-empty">正在读取设计项目…</p>:filteredProjects.length?<div className="pm-design-project-grid">{filteredProjects.map(item=><button className="pm-design-project-card" key={item.id} aria-label={'打开设计：'+item.name} disabled={busy} onContextMenu={event=>{if(item.role!=='owner'||busy)return;event.preventDefault();setProjectMenu({project:item,x:event.clientX,y:event.clientY});}} onClick={()=>void selectProject(item.id)}><ProjectArtwork name={item.name}/><div className="pm-project-card-content"><h2>{item.name}</h2><p>{item.description||'打开项目，继续完善原型与 PRD。'}</p><div className="pm-project-card-footer"><span>原型与 PRD</span><span className="pm-project-card-open">进入设计 <ToolbarIcon name="expand"/></span></div></div></button>)}</div>:<div className="pm-design-list-empty"><h2>{search?'没有找到相关项目':'还没有设计项目'}</h2><p>{search?'试试其他关键词。':'在 Harness 对话中描述需求，由 DeepSeek 创建项目。'}</p>{!search?<button className="btn" onClick={()=>void startInHarness()}>在 Harness 中新建</button>:null}</div>}
  </section>}
  <ProjectContextMenu target={projectId?null:projectMenu} onClose={()=>setProjectMenu(null)} onDeleted={id=>{deletedProjectIds.current.add(id);setProjects(previous=>previous.filter(item=>item.id!==id));setProjectMenu(null);}}/>
  {!projectId?<footer className="pm-design-list-footer"><span>{user?.displayName}</span><button className="btn btn-ghost" onClick={()=>logout()}>退出登录</button></footer>:null}

  {shareOpen&&project?<Suspense fallback={<p role="status">正在打开分享…</p>}><ShareDialog key={project.id} projectId={project.id} canManage={role==='owner'||role==='editor'} open onClose={()=>setShareOpen(false)}/></Suspense>:null}

 </main>;
}
