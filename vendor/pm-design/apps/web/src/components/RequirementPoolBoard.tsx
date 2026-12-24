import {useState} from 'react';
import {Link} from 'react-router-dom';
import {poolPriorities,poolStatuses,type PoolItem} from '../../../shared/requirementPool';
import {matchesPoolBoardPeriod,plannedAtForBoardPeriod,type PoolBoardPeriod} from '../requirementPoolFilters';

const columns:{period:PoolBoardPeriod;title:string}[]=[
 {period:'last-week',title:'上周'}, {period:'this-week',title:'本周'},
 {period:'next-week',title:'下周'}, {period:'backlog',title:'待办'},
];
type Props={onViewSource:(id:string)=>void;onPlannedAt:(item:PoolItem,plannedAt:string)=>Promise<void>;items:PoolItem[];busy:boolean;onEdit:(item:PoolItem)=>void;onCreate:(item:PoolItem)=>void;onPriority:(item:PoolItem,priority:string)=>Promise<void>;onStatus:(item:PoolItem,status:string)=>Promise<void>;onAdd:()=>void};
export function RequirementPoolBoard({items,busy,onPlannedAt,onEdit,onCreate,onPriority,onStatus,onAdd,onViewSource}:Props){
 const [dragged,setDragged]=useState<string|null>(null);
 const [over,setOver]=useState<PoolBoardPeriod|null>(null);
 const now=new Date();
 function move(item:PoolItem,period:PoolBoardPeriod){
  setDragged(null);setOver(null);
  if(busy||matchesPoolBoardPeriod(item,period,now))return;
  void onPlannedAt(item,plannedAtForBoardPeriod(item.plannedAt,period,now));
 }

 const groups=columns.map(column=>({...column,items:items.filter(item=>matchesPoolBoardPeriod(item,column.period,now)).sort((a,b)=>Date.parse(a.plannedAt)-Date.parse(b.plannedAt)||a.priority.localeCompare(b.priority))}));
 return <div className="pool-board-view">
  <div className="pool-board">{groups.map(group=><section className={`pool-board-column is-${group.period}${over===group.period?' is-drop-target':''}`} key={group.period} aria-label={`${group.title}需求`}
   onDragOver={event=>{if(!busy&&dragged){event.preventDefault();event.dataTransfer.dropEffect='move';setOver(group.period);}}}
   onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setOver(null);}}
   onDrop={event=>{event.preventDefault();const item=items.find(item=>item.id===dragged);if(item)move(item,group.period);}}>

   <header><h2>{group.title}</h2><span>{group.items.length}</span></header>
   <div className="pool-board-cards">{group.items.length?group.items.map(item=><article className={`pool-board-card${dragged===item.id?' is-dragging':''}`} key={item.id} draggable={!busy}
    onDragStart={event=>{if(busy||(event.target as Element).closest('button,select,input,textarea,a')){event.preventDefault();return;}setDragged(item.id);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',item.id);}}
    onDragEnd={()=>{setDragged(null);setOver(null);}} aria-busy={busy} onClick={event=>{
    if(busy||(event.target as Element).closest('button,a,select,input,textarea,label'))return;
    onEdit(item);
   }}>
    <div className="pool-board-card-top"><select className={`pool-priority pool-priority-select is-${item.priority}`} aria-label={`${group.title}：${item.name}的优先级`} title="修改后自动保存" value={item.priority} disabled={busy} onChange={e=>void onPriority(item,e.target.value)}>{poolPriorities.map(priority=><option key={priority}>{priority}</option>)}</select><select className={`pool-status pool-status-select is-status-${poolStatuses.indexOf(item.status as typeof poolStatuses[number])}`} aria-label={`${group.title}：${item.name}的需求状态`} title="修改后自动保存" value={item.status} disabled={busy} onChange={e=>void onStatus(item,e.target.value)}>{poolStatuses.map(value=><option key={value}>{value}</option>)}</select></div>
    <button className="pool-name" disabled={busy} onClick={()=>onEdit(item)}>{item.name}</button>
    <p className="pool-description" title={item.description}>{item.collectionSourceId?<button type="button" className="pool-source-description" title="查看来源聊天并定位原消息" onClick={()=>onViewSource(item.collectionSourceId!)}>{item.description}</button>:item.description}</p>
    <div className="pool-board-meta"><span title="需求提出人">{item.requester}</span>{item.plannedAt?<time dateTime={item.plannedAt}>计划 {new Date(item.plannedAt).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}</time>:<span>未排期</span>}</div>
    <footer><button className="pool-board-edit" disabled={busy} onClick={()=>onEdit(item)}>{item.screenshotCount?`编辑 · ${item.screenshotCount} 张截图`:'编辑'}</button>{item.projectId?item.canOpenProject?<Link className="pool-project-link" to={`/projects/${item.projectId}/${(item.projectKind==='mini'&&!item.hasPrototype)?'prototype-studio':'chat'}`}>打开需求 ↗</Link>:<span className="pool-created">已创建 · 无访问权限</span>:<button className="pool-board-create" disabled={busy} onClick={()=>onCreate(item)}>创建需求 →</button>}</footer>
   </article>):<div className="pool-board-column-empty">{group.period==='backlog'?'暂无待办需求':`暂无${group.title}计划需求`}</div>}</div>
  </section>)}</div>
 </div>;
}
