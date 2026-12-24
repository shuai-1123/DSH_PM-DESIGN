import {TeamProjectSwitcher} from './TeamProjectSwitcher';
import {viewerFetch as teamFetch} from './viewerFetch';
import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ShareStudioView,type ShareStudioDocs,type ShareProjectFile} from '../components/ShareStudioView';
import {ShareLoadingScreen} from '../components/ShareLoadingScreen';
import type {ScopeBindingOverride} from '../impactScope';
import '../styles.css';
import './viewer.css';
type Payload={project:{id:string;name:string;description:string};documents:ShareStudioDocs;bindings:ScopeBindingOverride[];navOrder:string[];projectFiles:ShareProjectFile[]};
function projectFromLocation(){return new URLSearchParams(location.search).get('project')||location.pathname.match(/^\/view\/([A-Za-z0-9_-]+)\/?$/)?.[1]||'';}
function Viewer(){
 const [projectId,setProjectId]=useState(projectFromLocation),[projects,setProjects]=useState<{id:string;name:string}[]|null>(null),[data,setData]=useState<Payload|null>(null),[error,setError]=useState(''),[listError,setListError]=useState(''),[reload,setReload]=useState(0);
 function selectProject(value:string){setProjectId(value);setError('');const url=new URL(location.href);url.pathname='/';url.searchParams.set('project',value);history.replaceState(null,'',url);}
 useEffect(()=>{const controller=new AbortController();setListError('');teamFetch('/api/viewer/projects',{cache:'no-store',credentials:'omit',signal:controller.signal}).then(async response=>{const body=await response.json();if(!response.ok||!Array.isArray(body.projects))throw new Error(body.error||'无法读取需求列表');return body.projects as {id:string;name:string}[];}).then(items=>{setProjects(items);if(!projectFromLocation()&&items.length)selectProject(items[0].id);}).catch(e=>{if(!controller.signal.aborted)setListError(e.message);});return()=>controller.abort();},[reload]);
 useEffect(()=>{if(!projectId)return;const controller=new AbortController();setError('');setData(previous=>previous?.project.id===projectId?previous:null);teamFetch(`/api/viewer/projects/${encodeURIComponent(projectId)}`,{cache:'no-store',credentials:'omit',signal:controller.signal}).then(async response=>{const body=await response.json().catch(()=>null);if(!response.ok||!body?.documents)throw new Error(body?.error||'无法读取需求，请检查地址和服务器状态');return body as Payload;}).then(value=>{setData(value);document.title=value.project.name+' · 团队需求';}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[projectId,reload]);
 async function download(file:ShareProjectFile){const response=await teamFetch(`/api/viewer/projects/${encodeURIComponent(projectId)}/attachments/${encodeURIComponent(file.id)}/file?download=1`,{cache:'no-store',credentials:'omit'});if(!response.ok)throw new Error('附件下载失败');const url=URL.createObjectURL(await response.blob()),a=document.createElement('a');a.href=url;a.download=file.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 const switcher=<TeamProjectSwitcher projects={projects} projectId={projectId} projectName={data?.project.name||''} onSelect={selectProject} onRefresh={()=>setReload(value=>value+1)}/>;
 const floatingSwitcher=<div className="team-viewer-floating-actions">{switcher}</div>;
 if(!data&&(error||listError||projects?.length===0&&!projectId))return <>{floatingSwitcher}<main className="team-viewer-welcome"><section><div className="team-viewer-mark">PM</div><h1>{error||listError?'暂时无法查看':'暂无需求'}</h1><p>{error||listError||'服务器上还没有需求，创建后即可在这里查看。'}</p>{(error||listError)&&<button onClick={()=>setReload(v=>v+1)}>重新加载</button>}</section></main></>;
 if(!data)return <>{floatingSwitcher}<ShareLoadingScreen label="正在加载需求、原型和 PRD…"/></>;
 return <>{error&&<div role="status" className="team-viewer-connection-notice">连接暂时中断，当前显示已加载的内容，请点击「刷新最新内容」重试。</div>}<ShareStudioView mobileHeaderActions={scopePicker=><TeamProjectSwitcher projects={projects} projectId={projectId} projectName={data.project.name} onSelect={selectProject} onRefresh={()=>setReload(value=>value+1)} middleAction={scopePicker}/>} headerActions={switcher} key={projectId} projectName={data.project.name} documents={data.documents} bindings={data.bindings} navOrder={data.navOrder} projectFiles={data.projectFiles} onDownloadProjectFile={download}/></>;
}
createRoot(document.getElementById('root')!).render(<Viewer/>);
