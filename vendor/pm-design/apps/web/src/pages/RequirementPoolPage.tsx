import {EmptyState} from "../components/EmptyState";
import {CollectionSourceChatDialog} from '../components/CollectionSourceChatDialog';
import {PoolEditor} from '../components/PoolEditor';
import {RequirementPoolBoard} from '../components/RequirementPoolBoard';
import {matchesPoolDates,type PlannedPeriod} from '../requirementPoolFilters';
import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {CreateRequirementDialog,type CreateRequirementInput} from '../components/CreateRequirementDialog';
import {upsertOpenProjectTab} from '../openProjectTabs';
import {api} from '../api';
import {subscribeTeamChanged} from '../teamEvents';
import {WorkspaceShell} from '../components/WorkspaceShell';
import {WorkspacePageHeader} from '../components/WorkspacePageHeader';
import {appNavItems} from '../appNav';
import {poolPriorities,poolStatuses,validatePoolInput,type PoolInput,type PoolItem} from '../../../shared/requirementPool';
import './RequirementPoolPage.css';
const localTime=(value:string)=>{if(!value)return '';const d=new Date(value);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const displayTime=(value:string)=>value?new Date(value).toLocaleString('zh-CN',{hour12:false}):'—';
export function RequirementPoolPage(){
 const navigate=useNavigate();
 const [view,setView]=useState<'table'|'board'>('table');
 const [createItem,setCreateItem]=useState<PoolItem|null>(null),[createError,setCreateError]=useState('');
 const [items,setItems]=useState<PoolItem[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [sourceChatId,setSourceChatId]=useState<string|null>(null);
 const [editor,setEditor]=useState<PoolItem|null|undefined>(undefined);
 const [query,setQuery]=useState(''),[status,setStatus]=useState(''),[createdFrom,setCreatedFrom]=useState(''),[createdTo,setCreatedTo]=useState(''),[plannedPeriod,setPlannedPeriod]=useState<PlannedPeriod>(''),[page,setPage]=useState(1);
 const epoch=useRef(0),request=useRef(0);
 async function load(){const id=++request.current;setLoading(true);try{const data=await api<{items:PoolItem[]}>('/api/requirement-pool');if(id===request.current){setItems(data.items);setError('');}}catch(e){if(id===request.current)setError(e instanceof Error?e.message:'加载失败');}finally{if(id===request.current)setLoading(false);}}
 useEffect(()=>{void load();const off=subscribeTeamChanged(()=>{epoch.current++;setCreateItem(null);setCreateError('');setItems([]);setEditor(undefined);setPage(1);setBusy(false);void load();});return()=>{off();request.current++;epoch.current++;};},[]);
 const filtered=items.filter(i=>(!status||i.status===status)&&matchesPoolDates(i,createdFrom,createdTo,plannedPeriod)&&`${i.name} ${i.description} ${i.requester}`.toLowerCase().includes(query.toLowerCase()));
 const pages=Math.max(1,Math.ceil(filtered.length/15)),current=Math.min(page,pages);
 async function mutate(path:string,method:string,body:unknown){const scope=epoch.current;setBusy(true);setError('');try{await api(path,{method,body:JSON.stringify(body)});if(scope===epoch.current){setEditor(undefined);await load();}}catch(e){if(scope===epoch.current)setError(e instanceof Error?e.message:'操作失败');throw e;}finally{if(scope===epoch.current)setBusy(false);}}
 async function createRequirement(input:CreateRequirementInput){
  if(!createItem||busy)return;
  const scope=epoch.current;setBusy(true);setCreateError('');
  try{
   const project=await api<{id:string;created:boolean;name:string;projectKind:'project'|'mini';hasPrototype?:boolean|number}>(`/api/requirement-pool/${createItem.id}/create-project`,{method:'POST',body:JSON.stringify({...input,revision:createItem.revision})});
   if(scope!==epoch.current)return;
   setCreateItem(null);
   const path=`/projects/${project.id}/${(project.projectKind==='mini'&&!project.hasPrototype)?'prototype-studio':'chat'}`;
   upsertOpenProjectTab({id:project.id,name:project.name,path});
   navigate(path,project.created&&project.projectKind==='project'?{state:{autoMessage:input.description}}:undefined);
  }catch(e){if(scope===epoch.current)setCreateError(e instanceof Error?e.message:'创建失败');}
  finally{if(scope===epoch.current)setBusy(false);}
 }
 async function changePriority(item:PoolItem,priority:string){
  if(busy||priority===item.priority)return;
  const scope=epoch.current;setBusy(true);setError('');
  try{
   const saved=await api<{priority:string;revision:number}>(`/api/requirement-pool/${item.id}/priority`,{method:'PATCH',body:JSON.stringify({priority,revision:item.revision})});
   if(scope===epoch.current)setItems(rows=>rows.map(row=>row.id===item.id?{...row,...saved}:row));
  }catch(e){if(scope===epoch.current)setError(e instanceof Error?e.message:'优先级保存失败，请重试');}
  finally{if(scope===epoch.current)setBusy(false);}
 }
 async function changePlannedAt(item:PoolItem,plannedAt:string){
  if(busy||plannedAt===item.plannedAt)return;
  const scope=epoch.current;setBusy(true);setError('');
  try{
   const saved=await api<{plannedAt:string;revision:number}>(`/api/requirement-pool/${item.id}/planned-at`,{method:'PATCH',body:JSON.stringify({plannedAt,revision:item.revision})});
   if(scope===epoch.current)setItems(rows=>rows.map(row=>row.id===item.id?{...row,...saved}:row));
  }catch(e){if(scope===epoch.current)setError(e instanceof Error?e.message:'排期保存失败，请重试');}
  finally{if(scope===epoch.current)setBusy(false);}
 }
 async function changeStatus(item:PoolItem,status:string){
  if(busy||status===item.status)return;
  const scope=epoch.current;setBusy(true);setError('');
  try{
   const saved=await api<{status:string;revision:number}>(`/api/requirement-pool/${item.id}/status`,{method:'PATCH',body:JSON.stringify({status,revision:item.revision})});
   if(scope===epoch.current)setItems(rows=>rows.map(row=>row.id===item.id?{...row,...saved}:row));
  }catch(e){if(scope===epoch.current)setError(e instanceof Error?e.message:'状态保存失败，请重试');}
  finally{if(scope===epoch.current)setBusy(false);}
 }
 return <WorkspaceShell items={appNavItems()}><main className="requirement-pool-page">
 <WorkspacePageHeader title="需求池" eyebrow="REQUIREMENT POOL" meta={`${items.length} 条需求`}/>
 <div className="pool-view-actions"><div className="pool-view-switch" role="group" aria-label="需求池视图"><button aria-pressed={view==='table'} onClick={()=>setView('table')}>表格视图</button><button aria-pressed={view==='board'} onClick={()=>setView('board')}>看板视图</button></div></div>
 <div className="pool-toolbar"><input aria-label="搜索需求" placeholder="搜索需求名称、描述、提出人" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/><select aria-label="需求状态筛选" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">全部状态</option>{poolStatuses.map(v=><option key={v}>{v}</option>)}</select><div className="pool-date-filter"><label className={`pool-date-input${createdFrom?'':' is-empty'}`}><span className="pool-date-placeholder" aria-hidden="true">创建开始日期</span><input type="date" aria-label="需求创建开始日期" max={createdTo||undefined} value={createdFrom} onChange={e=>{setCreatedFrom(e.target.value);setPage(1);}}/></label><span>至</span><label className={`pool-date-input${createdTo?'':' is-empty'}`}><span className="pool-date-placeholder" aria-hidden="true">创建结束日期</span><input type="date" aria-label="需求创建结束日期" min={createdFrom||undefined} value={createdTo} onChange={e=>{setCreatedTo(e.target.value);setPage(1);}}/></label></div><label className="pool-plan-filter"><select aria-label="计划完成时间筛选" value={plannedPeriod} onChange={e=>{setPlannedPeriod(e.target.value as PlannedPeriod);setPage(1);}}><option value="">计划完成时间</option><option value="this-week">本周</option><option value="next-week">下周</option><option value="this-month">本月</option><option value="next-month">下月</option></select></label>{createdFrom||createdTo||plannedPeriod?<button className="btn" onClick={()=>{setCreatedFrom('');setCreatedTo('');setPlannedPeriod('');setPage(1);}}>清除时间</button>:null}<button className="btn" disabled={busy||loading} onClick={()=>void load()}>刷新</button><button type="button" className="btn btn-primary" disabled={busy||loading} onClick={()=>setEditor(null)}>新增需求</button></div>
 {error?<p role="alert" className="pool-error">{error}</p>:null}
 <section className={`pool-list${!loading&&!filtered.length&&!error?' is-empty':''}`} aria-label="需求列表">{!loading&&!filtered.length&&!error?<EmptyState title={query||status||createdFrom||createdTo||plannedPeriod?"未找到相关需求":"还没有需求"} description={query||status||createdFrom||createdTo||plannedPeriod?"调整关键词、状态或时间范围，查看其他需求。":"点击上方「新增需求」，记录第一个想法。"}/>:view==='board'?loading?<div className="pool-empty" role="status">正在加载需求池…</div>:<RequirementPoolBoard onViewSource={setSourceChatId} items={filtered} busy={busy} onEdit={setEditor} onPlannedAt={changePlannedAt} onPriority={changePriority} onStatus={changeStatus} onCreate={item=>{setCreateError('');setCreateItem(item);}} onAdd={()=>setEditor(null)}/>:<div className="pool-table-wrap"><table><thead><tr>{['需求名称','需求原始描述','需求提出人','需求提出时间','优先级','计划完成设计时间','是否创建需求','需求链接','需求状态','操作'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>
 {loading?<tr><td colSpan={10} className="pool-empty">正在加载需求池…</td></tr>:!filtered.length?<tr><td colSpan={10} className="pool-empty">{items.length?'暂无匹配需求，请调整筛选条件':'暂无需求，点击“新增需求”记录第一个想法'}</td></tr>:filtered.slice((current-1)*15,current*15).map(item=><tr key={item.id}>
 <td><button className="pool-name" disabled={busy} onClick={()=>setEditor(item)}>{item.name}</button></td><td><div className="pool-description" title={item.description}>{item.collectionSourceId?<button type="button" className="pool-source-description" title="查看来源聊天并定位原消息" onClick={()=>setSourceChatId(item.collectionSourceId!)}>{item.description}</button>:item.description}</div>{item.screenshotCount?<button className="pool-screenshot-count" disabled={busy} onClick={()=>setEditor(item)}>▧ {item.screenshotCount} 张截图</button>:null}</td><td>{item.requester}</td><td>{displayTime(item.requestedAt)}</td><td><select className={`pool-priority pool-priority-select is-${item.priority}`} aria-label={`${item.name}的优先级`} title="点击修改优先级，自动保存" value={item.priority} disabled={busy} onChange={e=>void changePriority(item,e.target.value)}>{poolPriorities.map(priority=><option key={priority} value={priority}>{priority}</option>)}</select></td><td>{displayTime(item.plannedAt)}</td><td><span className={`pool-created ${item.projectId?'is-created':''}`}>{item.projectId?'已创建':'未创建'}</span></td><td>{item.projectId?item.canOpenProject?<Link className="pool-project-link" to={`/projects/${item.projectId}/${(item.projectKind==='mini'&&!item.hasPrototype)?'prototype-studio':'chat'}`}>打开需求 ↗</Link>:<span title="请联系需求成员获取访问权限">已创建 · 无访问权限</span>:'—'}</td><td><select className={`pool-status pool-status-select is-status-${poolStatuses.indexOf(item.status as typeof poolStatuses[number])}`} aria-label={`${item.name}的需求状态`} title="修改后自动保存" value={item.status} disabled={busy} onChange={e=>void changeStatus(item,e.target.value)}>{poolStatuses.map(value=><option key={value}>{value}</option>)}</select></td><td><div className="pool-actions"><button disabled={busy} onClick={()=>setEditor(item)}>编辑</button>{!item.projectId?<button disabled={busy} onClick={()=>{setCreateError('');setCreateItem(item);}}>创建需求</button>:null}<button disabled={busy} onClick={()=>{if(window.confirm(`确定删除“${item.name}”的需求池记录？已创建的正式需求会保留。`))void mutate(`/api/requirement-pool/${item.id}`,'DELETE',{revision:item.revision}).catch(()=>{});}}>删除</button></div></td>
 </tr>)}
 </tbody></table></div>}</section>{view==='table' && !loading && filtered.length > 0 ? <footer className="pool-pagination"><span>共 {filtered.length} 条 · 第 {current} / {pages} 页</span><button className="btn" disabled={current<=1} onClick={()=>setPage(current-1)}>上一页</button><button className="btn" disabled={current>=pages} onClick={()=>setPage(current+1)}>下一页</button></footer> : null}
 {editor!==undefined?<PoolEditor item={editor} busy={busy} onClose={()=>setEditor(undefined)} onSave={value=>mutate(`/api/requirement-pool${editor?`/${editor.id}`:''}`,editor?'PUT':'POST',{...value,...(editor?{revision:editor.revision}:{})})}/>:null}
 {createItem?<CreateRequirementDialog open busy={busy} error={createError} initialName={createItem.name} initialDescription={createItem.description} onClose={()=>{if(!busy)setCreateItem(null);}} onConfirm={createRequirement}/>:null}
 {sourceChatId?<CollectionSourceChatDialog key={sourceChatId} itemId={sourceChatId} onClose={()=>setSourceChatId(null)}/>:null}
 </main></WorkspaceShell>;
}
