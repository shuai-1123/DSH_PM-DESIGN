import {useEffect,useRef,useState} from 'react';
type Model={id:string;label:string};
export function ComposerModelPicker({models,defaultModel,value,onChange,disabled,onRefresh}:{models:Model[];defaultModel?:string|null;value:string;onChange:(value:string)=>void;disabled?:boolean;onRefresh?:(force?:boolean)=>Promise<unknown>}){
 const [open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),request=useRef(0);
 const label=models.find(m=>m.id===(value||defaultModel))?.label||value||defaultModel||(loading?'加载模型…':'选择模型');
 useEffect(()=>{const close=(e:MouseEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&open){e.stopPropagation();setOpen(false);trigger.current?.focus();}};document.addEventListener('mousedown',close);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape);};},[open]);
 useEffect(()=>()=>{request.current++;},[]);
 async function refresh(force=false){if(!onRefresh)return;const id=++request.current;setLoading(true);setError('');try{await onRefresh(force);}catch(e){if(id===request.current)setError(e instanceof Error?e.message:'模型加载失败');}finally{if(id===request.current)setLoading(false);}}
 const items=[...(defaultModel?[{id:defaultModel,label:models.find(m=>m.id===defaultModel)?.label||defaultModel}]:[]),...(value&&!models.some(m=>m.id===value)&&value!==defaultModel?[{id:value,label:value}]:[]),...models.filter(m=>m.id!==defaultModel)];
 function choose(id:string){onChange(id);setOpen(false);trigger.current?.focus();}
 return <div className="composer-model-picker" ref={root}>
  <button ref={trigger} className="composer-model-trigger" type="button" disabled={disabled} aria-label={`当前对话模型：${label}`} aria-haspopup="listbox" aria-expanded={open} title="切换当前对话模型，不修改全局默认配置" onClick={()=>{const next=!open;setOpen(next);if(next)void refresh();}}><span>{label}</span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
  {open?<div className="composer-model-menu"><header><span>选择模型</span><button type="button" disabled={loading} onClick={()=>void refresh(true)}>{loading?'加载中…':'刷新'}</button></header>
   <div role="listbox" aria-label="可用模型" aria-busy={loading} onKeyDown={e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));const current=buttons.indexOf(document.activeElement as HTMLButtonElement);const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(current+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next]?.focus();}}>
    {items.map(m=><button key={m.id} type="button" role="option" aria-selected={value===m.id||!value&&m.id===defaultModel} onClick={()=>choose(m.id)}><span>{m.label}</span>{m.id===defaultModel?<small>默认</small>:null}{value===m.id?<span className="composer-model-check" aria-hidden="true">✓</span>:null}</button>)}
   </div>
   {error?<p className="composer-model-error" role="alert">{error}</p>:!items.length?<p className="composer-model-empty" role="status">{loading?'正在获取当前智能体的模型…':'暂未获取到可切换模型，请点击刷新'}</p>:null}
  </div>:null}
 </div>;
}
