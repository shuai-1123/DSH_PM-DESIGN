import{useEffect,useState}from'react';
import{api}from'../api';
import{AdminShell}from'../components/AdminShell';
import'./AdminReservationsPage.css';
import'./AdminXiaopModelsPage.css';
type Plan='general'|'hy';type Roles={chat:string;intent:string;prototype:string};
type View={revision:number;activePlan:Plan;profiles:Record<Plan,Roles>;catalog:{models:{id:string;name:string}[];fetchedAt:string;source:string}};
const endpoint='/api/xiaop-gateway/admin/token-plan';
const labels={general:'通用 Token Plan',hy:'Hy Token Plan'},roles={chat:'默认对话模型',intent:'任务识别模型',prototype:'原型生成模型'};
export function AdminXiaopModelsPage(){
 const[view,setView]=useState<View|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{let alive=true;api<View>(endpoint).then(v=>{if(alive)setView(v)}).catch(e=>{if(alive)setError(e.message)});return()=>{alive=false}},[]);
 const options=(plan:Plan)=>view?.catalog.models.filter(m=>plan!=='hy'||/^hy\d(?:[-.][a-zA-Z0-9]+)*$/.test(m.id))||[];
 const update=(plan:Plan,role:keyof Roles,value:string)=>{setNotice('');setView(v=>v?{...v,profiles:{...v.profiles,[plan]:{...v.profiles[plan],[role]:value}}}:v)};
 async function run(action:'save'|'refresh'|'test'){
  if(!view||busy)return;setBusy(true);setError('');setNotice('');
  try{if(action==='save'){const value=await api<View>(endpoint,{method:'PUT',body:JSON.stringify({revision:view.revision,activePlan:view.activePlan,profiles:view.profiles})});setView(value);setNotice('已保存，新请求将使用所选套餐和模型。');}
   else if(action==='refresh'){const value=await api<View>(endpoint+'/refresh',{method:'POST'});setView(previous=>previous?{...previous,catalog:value.catalog}:value);setNotice('已重新获取套餐返回的模型列表。');}
   else{const value=await api<{ok:boolean;message:string}>(endpoint+'/test',{method:'POST',body:JSON.stringify({plan:view.activePlan,model:view.profiles[view.activePlan].chat})});if(!value.ok)throw Error('连接测试未通过');setNotice(value.message);}}
  catch(e){setError(e instanceof Error?e.message:'操作失败');}finally{setBusy(false);}
 }
 return <AdminShell><main className="reservation-admin xiaop-model-admin"><header><div><p className="reservation-admin-eyebrow">XIAOP / MODELS</p><h1>小 P 模型与套餐</h1><p>切换已购买的套餐，模型列表从服务端实际配置的套餐 Key 获取。对话与生成统一经过云端 Hermes。</p></div></header>
 {error&&<p role="alert" className="reservation-admin-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
 {view?<fieldset disabled={busy}><section className="xiaop-plan-card"><label>当前使用套餐<select aria-label="当前使用套餐" value={view.activePlan} onChange={e=>{setNotice('');setView({...view,activePlan:e.target.value as Plan})}}><option value="general">{labels.general}</option><option value="hy">{labels.hy}</option></select></label><p>两个套餐共用现有服务端 Key，这里不会购买套餐、重置密钥或新增消费方式。</p><small>模型目录更新时间：{new Date(view.catalog.fetchedAt).toLocaleString()}</small></section>
 <div className="xiaop-plan-grid">{(['general','hy'] as Plan[]).map(plan=><section className="xiaop-plan-card" key={plan}><h2>{labels[plan]}{view.activePlan===plan?<small>当前使用</small>:null}</h2>{(Object.keys(roles) as (keyof Roles)[]).map(role=>{const models=options(plan),selected=view.profiles[plan][role];return <label key={role}>{roles[role]}<select aria-label={labels[plan]+' '+roles[role]} value={selected} onChange={e=>update(plan,role,e.target.value)}>{!models.some(m=>m.id===selected)&&<option value={selected} disabled>{selected}（当前套餐未返回）</option>}{models.map(m=><option key={m.id} value={m.id}>{m.name} · {m.id}</option>)}</select></label>})}{!options(plan).length&&<p>当前 Key 没有返回该套餐可用模型，请核对套餐状态。</p>}</section>)}</div>
 <section className="xiaop-plan-card"><h2>当前套餐返回的模型</h2><div className="xiaop-model-list">{options(view.activePlan).map(model=><span key={model.id}>{model.name}<small>{model.id}</small></span>)}</div></section>
 <footer><button type="button" onClick={()=>void run('refresh')}>刷新模型列表</button><button type="button" onClick={()=>void run('test')}>测试云端连接</button><button type="button" className="btn btn-primary" onClick={()=>void run('save')}>保存配置</button></footer></fieldset>:!error?<p role="status">正在读取云端套餐配置…</p>:null}</main></AdminShell>;
}
