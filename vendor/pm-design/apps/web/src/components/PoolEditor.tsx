import {useEffect,useRef,useState} from 'react';
import {api} from '../api';
import {PoolWorkLogs} from './PoolWorkLogs';
import {PoolScreenshots} from './PoolScreenshots';
import type {PoolScreenshot} from '../../../shared/requirementPoolScreenshots';
import {poolPriorities,poolStatuses,validatePoolInput,type PoolInput,type PoolItem} from '../../../shared/requirementPool';
import '../pages/RequirementPoolPage.css';
const localTime=(value:string)=>{if(!value)return '';const d=new Date(value);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
export function PoolEditor({item,initialValue,busy,onClose,onSave}:{item:PoolItem|null;initialValue?:Partial<PoolInput>;busy:boolean;onClose:()=>void;onSave:(value:PoolInput)=>Promise<void>}){
 const ref=useRef<HTMLDialogElement>(null);
 const [screenshots,setScreenshots]=useState<PoolScreenshot[]>(initialValue?.screenshots||[]),[imageLoading,setImageLoading]=useState(Boolean(item)),[imageReading,setImageReading]=useState(false),[imageError,setImageError]=useState('');
 useEffect(()=>{if(!item)return;let active=true;api<{screenshots:PoolScreenshot[];revision:number}>(`/api/requirement-pool/${item.id}/screenshots`).then(data=>{if(active){if(data.revision!==item.revision){setImageError('需求已更新，请关闭并刷新后编辑');return;}setScreenshots(data.screenshots);}}).catch(e=>{if(active)setImageError(e instanceof Error?e.message:'截图加载失败，请关闭后重试');}).finally(()=>{if(active)setImageLoading(false);});return()=>{active=false;};},[item]);
 const [error,setError]=useState('');
 const [draft,setDraft]=useState<PoolInput>(item?{...item,requestedAt:localTime(item.requestedAt),plannedAt:localTime(item.plannedAt)}:{name:'',description:'',requester:'',priority:'P2',sourceUrl:'',status:'待评估',...initialValue,requestedAt:localTime(initialValue?.requestedAt||new Date().toISOString()),plannedAt:localTime(initialValue?.plannedAt||'')});
 useEffect(()=>{ref.current?.showModal();ref.current?.querySelector<HTMLInputElement>('input')?.focus();},[]);
 const field=(key:keyof PoolInput,value:string)=>setDraft(d=>({...d,[key]:value}));
 return <dialog ref={ref} className="pool-dialog" aria-labelledby="pool-editor-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}><form onSubmit={async e=>{e.preventDefault();if(imageLoading||imageReading||imageError)return;setError('');try{const value=validatePoolInput({...draft,requestedAt:new Date(draft.requestedAt).toISOString(),plannedAt:draft.plannedAt?new Date(draft.plannedAt).toISOString():''});await onSave({...value,screenshots});}catch(e){setError(e instanceof Error?e.message:'保存失败');}}}>
 <header><div><span className="pool-dialog-eyebrow">REQUIREMENT POOL</span><h2 id="pool-editor-title">{item?'编辑需求':'新增需求'}</h2><p>记录需求背景，为下一步设计做好准备。</p></div><button type="button" className="btn" disabled={busy} aria-label="关闭" onClick={onClose}>×</button></header>
 {error?<p role="alert" className="pool-error">{error}</p>:null}
 <div className="pool-dialog-scroll"><fieldset disabled={busy} className="pool-info-section"><legend>基础信息</legend>
 <label className="pool-wide">需求名称<input required placeholder="为需求取一个清晰的名称" maxLength={200} autoFocus value={draft.name} onChange={e=>field('name',e.target.value)}/></label>
 <label className="pool-wide">需求原始描述<textarea required placeholder="描述业务背景、遇到的问题，以及期望达成的目标…" rows={5} maxLength={20000} value={draft.description} onChange={e=>field('description',e.target.value)}/></label>
 {imageLoading?<p className="pool-wide meta">正在加载截图…</p>:imageError?<p className="pool-wide pool-error" role="alert">{imageError}</p>:<PoolScreenshots images={screenshots} onChange={setScreenshots} disabled={busy} onReading={setImageReading}/>}
 <label>需求提出人<input required maxLength={100} value={draft.requester} onChange={e=>field('requester',e.target.value)}/></label>
 <label>需求提出时间<input required type="datetime-local" value={draft.requestedAt} onChange={e=>field('requestedAt',e.target.value)}/></label>
 </fieldset><fieldset disabled={busy} className="pool-info-section"><legend>设计安排</legend><label>优先级<select value={draft.priority} onChange={e=>field('priority',e.target.value)}>{poolPriorities.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>计划完成设计时间（选填）<input type="datetime-local" value={draft.plannedAt} onChange={e=>field('plannedAt',e.target.value)}/></label>
 <label>需求状态<select value={draft.status} onChange={e=>field('status',e.target.value)}>{poolStatuses.map(v=><option key={v}>{v}</option>)}</select></label>
 {item?.projectId?<p className="pool-wide meta">已创建正式需求；此处编辑仅更新需求池记录。</p>:null}
 </fieldset><fieldset disabled={busy} className="pool-info-section"><legend>工时记录</legend><PoolWorkLogs entries={draft.workLogs??[]} onChange={workLogs=>setDraft(d=>({...d,workLogs}))}/></fieldset></div><footer><button type="button" className="btn" disabled={busy} onClick={onClose}>取消</button><button className="btn btn-primary" disabled={busy||imageLoading||imageReading||Boolean(imageError)}>{busy?'保存中…':'保存'}</button></footer>
 </form></dialog>;
}
