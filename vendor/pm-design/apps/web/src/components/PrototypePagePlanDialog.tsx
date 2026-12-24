import {canStartRecognizedScreenshotPage} from '../screenshotPageRecognition';
import './ConversationForm.css';
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {api} from "../api";
import {PAGE_KINDS,validatePrototypePagePlan,type PrototypePagePlan} from "../../../shared/prototypePagePlan.js";
import "./PrototypePagePlanDialog.css";
type Props={screenshotReconstruction?:boolean;onSuggest?:(signal:AbortSignal)=>Promise<PrototypePagePlan>;inline?:boolean;open:boolean;projectId:string;agent:string;model:string;brief:string;answers:string;
 threadId?:string|null;attachmentIds:string[];initial:PrototypePagePlan|null;onClose:()=>void;onConfirm:(plan:PrototypePagePlan)=>void};
export function scopeRecognitionFailure(error:unknown){
 const reason=error instanceof Error?error.message:'暂未取得识别结果';
 if(/请确认 1[–—-]30/.test(reason))return '影响范围识别失败：AI 未从当前上下文识别出页面，请补充页面目标后重新识别。';
 return reason.startsWith('影响范围识别失败')?reason:'影响范围识别失败：'+reason+'。请重新识别，或补充页面目标后重试。';
}
const kinds={list:"列表",form:"表单",detail:"独立详情",dashboard:"看板",other:"其它"};
export function PrototypePagePlanDialog(props:Props){
 const [plan,setPlan]=useState<PrototypePagePlan>({version:1,screenshotRole:"reference",pages:[]});
 const [errorDetails,setErrorDetails]=useState("");const [errorId,setErrorId]=useState("");
 const [loading,setLoading]=useState(props.open&&!props.initial),[error,setError]=useState("");
 const [screenshotPhase,setScreenshotPhase]=useState<"recognizing"|"confirming"|"starting">(props.screenshotReconstruction&&!props.initial?"recognizing":"confirming");
 const controller=useRef<AbortController|null>(null),propsRef=useRef(props);propsRef.current=props;
 async function suggest(){
  controller.current?.abort();const abort=new AbortController();controller.current=abort;
  const p=propsRef.current;setLoading(true);setError("");setErrorDetails("");setErrorId("");if(p.screenshotReconstruction)setScreenshotPhase("recognizing");
  try{
   const result=p.onSuggest?{plan:await p.onSuggest(abort.signal)}:await api<{plan:PrototypePagePlan}>("/api/projects/"+encodeURIComponent(p.projectId)+"/chat/prototype-page-plan",
    {method:"POST",signal:abort.signal,body:JSON.stringify({agent:p.agent,model:p.model||undefined,brief:p.brief,threadId:p.threadId,answers:p.answers,attachmentIds:p.attachmentIds})});
   if(!abort.signal.aborted){if(!result.plan?.pages?.length)throw new Error('AI 未从当前上下文识别出要生成或修改的页面');const plan=validatePrototypePagePlan({...result.plan,...(p.screenshotReconstruction?{screenshotRole:'strict'}:{})});setPlan(plan);if(p.screenshotReconstruction&&canStartRecognizedScreenshotPage(plan,p.attachmentIds.length)){setScreenshotPhase('starting');p.onConfirm(plan);}else setScreenshotPhase('confirming');}
  }catch(err){if(!abort.signal.aborted){const data=(err as {data?:{errorDetails?:string;errorId?:string}})?.data;const raw=scopeRecognitionFailure(err);setError(raw.length>180?'影响范围识别失败，请重试或展开错误详情。':raw);setErrorDetails(data?.errorDetails||raw);setErrorId(data?.errorId||'');}}
  finally{if(!abort.signal.aborted)setLoading(false);}
 }
 useEffect(()=>{
  if(!props.open)return;
  const initial=propsRef.current.initial;
  setError("");
  if(initial){setPlan(validatePrototypePagePlan(initial));setLoading(false);}else{setPlan({version:1,screenshotRole:"reference",pages:[]});void suggest();}
  return()=>{controller.current?.abort();};
 },[props.open]);
 useEffect(()=>{
  if(!props.open)return;
  if(props.inline)return;
  const old=document.body.style.overflow;document.body.style.overflow="hidden";
  const key=(event:KeyboardEvent)=>{if(event.key==="Escape")propsRef.current.onClose();};
  window.addEventListener("keydown",key);
  return()=>{document.body.style.overflow=old;window.removeEventListener("keydown",key);};
 },[props.open]);
 if(!props.open)return null;
 const details=errorDetails?<details className="scope-recognition-error-details"><summary>错误详情</summary>{errorId&&<small>错误编号：{errorId}</small>}<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:200,overflow:'auto'}}>{errorDetails}</pre><button type="button" className="btn btn-ghost" onClick={()=>void navigator.clipboard.writeText((errorId?errorId+'\n':'')+errorDetails)}>复制错误详情</button></details>:null;

 if(props.screenshotReconstruction&&screenshotPhase!=='confirming'){
  const status=<section className="screenshot-page-recognition" aria-label="截图页面识别" aria-busy={!error&&(loading||screenshotPhase==='starting')}>
   <div className="screenshot-page-recognition-copy" role={error?'alert':'status'}>{!error&&<i className="screenshot-page-recognition-spinner" aria-hidden="true"/>}<span>{error||(screenshotPhase==='starting'?'正在开始生成页面…':'正在识别截图页面…')}</span></div>
   {error&&details}<div className="screenshot-page-recognition-actions">{error&&<button type="button" className="btn" onClick={()=>void suggest()}>重新识别</button>}<button type="button" className="btn btn-ghost" onClick={props.onClose}>取消</button></div>
  </section>;
  return props.inline?status:createPortal(<div className="share-dialog-backdrop">{status}</div>,document.body);
 }

 const patch=(id:string,change:Partial<PrototypePagePlan["pages"][number]>)=>setPlan(p=>({...p,pages:p.pages.map(x=>x.id===id?{...x,...change}:x)}));
 function move(index:number,delta:number){setPlan(p=>{const pages=[...p.pages];[pages[index],pages[index+delta]]=[pages[index+delta],pages[index]];return {...p,pages};});}
 function confirm(){try{props.onConfirm(validatePrototypePagePlan(plan));}catch(err){setError((err as Error).message);}}
 const content=(<section className="share-dialog panel prototype-page-plan-dialog" role="dialog" aria-modal="true" aria-labelledby="page-plan-title" onClick={e=>e.stopPropagation()}>
   <header className="share-dialog-head"><h2 id="page-plan-title">{props.inline?"确认原型影响范围":"确认原型页面"}</h2><button className="btn btn-ghost" onClick={props.onClose} aria-label="关闭页面清单">关闭</button></header>
   <div className="page-plan-body">
    {!loading&&<div className="page-plan-options">
     {props.attachmentIds.length>0?<label>截图用途<select aria-label="截图用途" value={plan.screenshotRole} disabled={loading||props.screenshotReconstruction} onChange={e=>setPlan(p=>({...p,screenshotRole:e.target.value as PrototypePagePlan["screenshotRole"]}))}><option value="reference">参考布局、样式与流程</option><option value="strict">严格还原截图对应页面</option></select></label>:null}
    </div>}
    {loading?<div className="page-plan-loading">
     <div className="page-plan-loading-art" aria-hidden="true"><svg viewBox="0 0 240 144" fill="none"><rect x="29" y="30" width="140" height="96" rx="14" fill="var(--panel,#fff)" stroke="#dbe5ff"/><rect x="66" y="14" width="144" height="98" rx="14" fill="var(--panel,#fff)" stroke="#c7d8ff"/><path d="M66 42h144" stroke="#e3eaff"/><circle cx="81" cy="28" r="3" fill="#b5caff"/><circle cx="92" cy="28" r="3" fill="#d8e4ff"/><rect x="80" y="55" width="36" height="43" rx="6" fill="#edf3ff"/><path className="page-plan-loading-line" d="M128 61h62M128 75h50M128 89h57" stroke="#c7d8ff" strokeWidth="5" strokeLinecap="round"/><circle cx="199" cy="111" r="20" fill="var(--accent,#2f6fed)"/><path className="page-plan-loading-spinner" d="M199 100a11 11 0 1 1-11 11" stroke="white" strokeWidth="3" strokeLinecap="round"/></svg></div>
     <p role="status" aria-live="polite">{props.inline?"正在根据上下文整理影响范围…":"正在根据需求整理页面清单…"}</p><button className="btn btn-ghost" onClick={()=>{controller.current?.abort();setLoading(false);}}>改为手动填写</button></div>:null}
    {error?<div className="error" role="alert"><p>{error}</p>{details}</div>:null}
    {!loading&&<><div className="page-plan-list">
     {plan.pages.map((page,index)=><div className="page-plan-row" key={page.id}>
      <span className="page-plan-number">{index+1}</span>
      <div className="page-plan-fields"><div className="page-plan-name"><input aria-label={"页面名称 "+(index+1)} placeholder={props.inline?"影响范围名称":"页面名称"} value={page.title} disabled={loading} maxLength={100} onChange={e=>patch(page.id,{title:e.target.value})}/><select aria-label={"页面端口 "+(index+1)} value={page.platform||plan.platform||"web"} onChange={e=>patch(page.id,{platform:e.target.value as "web"|"mobile"})}><option value="web">Web 端</option><option value="mobile">移动端</option></select><select aria-label={"页面类型 "+(index+1)} value={page.kind} disabled={loading} onChange={e=>patch(page.id,{kind:e.target.value as typeof page.kind})}>{PAGE_KINDS.map(kind=><option value={kind} key={kind}>{kinds[kind]}</option>)}</select></div>
       <textarea aria-label={"关联交互 "+(index+1)} placeholder="关联交互：新增弹窗、编辑表单、详情抽屉、跳转…" value={page.interactions} maxLength={4000} disabled={loading} onChange={e=>patch(page.id,{interactions:e.target.value})}/></div>
      <div className="page-plan-actions"><button className="btn btn-ghost" aria-label={"上移页面 "+(index+1)} disabled={loading||index===0} onClick={()=>move(index,-1)}>↑</button><button className="btn btn-ghost" aria-label={"下移页面 "+(index+1)} disabled={loading||index===plan.pages.length-1} onClick={()=>move(index,1)}>↓</button><button className="btn btn-ghost" aria-label={"删除页面 "+(index+1)} disabled={loading} onClick={()=>setPlan(p=>({...p,pages:p.pages.filter(x=>x.id!==page.id)}))}>删除</button></div>
     </div>)}
    </div>
    <button className="btn" disabled={loading||plan.pages.length>=30} onClick={()=>setPlan(p=>({...p,pages:[...p.pages,{id:"page_"+crypto.randomUUID().replace(/-/g,""),title:"",platform:"web",kind:"list",interactions:""}]}))}>{props.inline?"＋ 添加影响范围":"＋ 添加主页面"}</button>
    {(!plan.pages.length||error)&&!loading?<button className="btn btn-ghost" onClick={()=>void suggest()}>重新识别</button>:null}</>}
   </div>
   <footer className="page-plan-footer"><button className="btn" onClick={props.onClose}>{props.inline?"取消":"返回表单"}</button><button className="btn btn-primary" disabled={loading||!plan.pages.length} onClick={confirm}>{props.inline?(plan.pages.length?`确认 ${plan.pages.length} 个影响范围并生成`:"等待识别影响范围"):`确认 ${plan.pages.length} 个页面，选择样式`}</button></footer>
  </section>);
 return props.inline?content:createPortal(<div className="share-dialog-backdrop" role="presentation" onClick={props.onClose}>{content}</div>,document.body);
}
