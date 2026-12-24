import type {PoolWorkLog} from '../../../shared/requirementPool';

type Props={entries:PoolWorkLog[];onChange:(entries:PoolWorkLog[])=>void};
export function PoolWorkLogs({entries,onChange}:Props){
 const total=entries.reduce((sum,entry)=>sum+(Number.isFinite(entry.hours)?entry.hours:0),0);
 function update(index:number,patch:Partial<PoolWorkLog>){onChange(entries.map((entry,i)=>i===index?{...entry,...patch}:entry));}
 function add(){const now=new Date();const date=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);onChange([...entries,{date,hours:1,note:''}]);}
 return <div className="pool-work-logs pool-wide">
  <div className="pool-work-summary"><span>累计工时 <strong>{Number(total.toFixed(2))}</strong> 小时</span><button className="btn" type="button" disabled={entries.length>=200} onClick={add}>＋ 添加记录</button></div>
  {entries.length?<div className="pool-work-entries">{entries.map((entry,index)=><div className="pool-work-entry" key={index}>
   <label>日期<input aria-label={`第 ${index+1} 条工时日期`} required type="date" value={entry.date} onChange={e=>update(index,{date:e.target.value})}/></label>
   <label>投入工时（小时）<input aria-label={`第 ${index+1} 条投入工时`} required type="number" min="0.01" max="24" step="0.01" value={Number.isFinite(entry.hours)?entry.hours:''} onChange={e=>update(index,{hours:e.target.value===''?NaN:Number(e.target.value)})}/></label>
   <button type="button" className="pool-work-remove" aria-label={`删除第 ${index+1} 条工时记录`} onClick={()=>onChange(entries.filter((_,i)=>i!==index))}>删除</button>
   <label className="pool-wide">工作说明（选填）<input maxLength={2000} placeholder="例如：梳理业务流程、完成原型设计" value={entry.note} onChange={e=>update(index,{note:e.target.value})}/></label>
  </div>)}</div>:<p className="pool-work-empty">暂无工时记录，添加一条记录实际投入。</p>}
 </div>;
}
