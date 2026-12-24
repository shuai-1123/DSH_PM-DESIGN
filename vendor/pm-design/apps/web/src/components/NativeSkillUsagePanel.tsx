import {useEffect,useMemo,useState} from 'react';
import {useNativeSkills,updateNativeSkillUses} from '../nativeSkills';
import {NATIVE_SKILL_USES,NATIVE_SKILL_USE_LABELS,type NativeSkillUse} from '../../../shared/nativeSkillUses';
import './NativeSkillUsagePanel.css';
export function NativeSkillUsagePanel({canEdit=true}:{canEdit?:boolean}){
 const {skills,error,loading,reload}=useNativeSkills('all');const [query,setQuery]=useState('');const [agent,setAgent]=useState('all');const [usage,setUsage]=useState('all');
 const [choices,setChoices]=useState<Record<string,NativeSkillUse[]>>({});const [pending,setPending]=useState<Record<string,boolean>>({});const [messages,setMessages]=useState<Record<string,string>>({});
 useEffect(()=>{setChoices({});},[skills]);
 const configured=skills.filter(skill=>(choices[skill.id]||skill.usages||[]).length>0).length;
 const agents=useMemo(()=>[...new Map(skills.map(s=>[s.agent,s.source])).entries()],[skills]);
 const visible=skills.filter(s=>{const selected=choices[s.id]||s.usages||[];return (agent==='all'||s.agent===agent)&&(usage==='all'||usage==='unassigned'&&!selected.length||selected.includes(usage as NativeSkillUse))&&query.toLocaleLowerCase().trim().split(/\s+/).every(word=>`${s.name} ${s.description} ${s.source}`.toLocaleLowerCase().includes(word));});
 async function toggle(id:string,use:NativeSkillUse,checked:boolean){
  const skill=skills.find(s=>s.id===id);if(!skill||pending[id])return;
  const previous=choices[id]||skill.usages||[];const next=NATIVE_SKILL_USES.filter(item=>item===use?checked:previous.includes(item));
  setChoices(all=>({...all,[id]:next}));setPending(all=>({...all,[id]:true}));setMessages(all=>({...all,[id]:''}));
  try{const saved=await updateNativeSkillUses(id,next);setChoices(all=>({...all,[id]:saved.usages}));setMessages(all=>({...all,[id]:'已保存'}));}
  catch(err){setChoices(all=>({...all,[id]:previous}));setMessages(all=>({...all,[id]:err instanceof Error?err.message:'保存失败，请重试'}));}
  finally{setPending(all=>({...all,[id]:false}));}
 }
 const refreshButton=<button className="native-skill-refresh" type="button" onClick={reload} disabled={loading}><svg className={loading?'is-spinning':''} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 17.9 17"/></svg>{loading?'读取中…':'刷新列表'}</button>;
 return <section className="native-skill-panel">
  <div className="native-skill-filters"><label className="native-skill-search"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" aria-label="搜索外部 Skill" placeholder="搜索名称、描述或来源…" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="智能体来源" value={agent} onChange={e=>setAgent(e.target.value)}><option value="all">全部智能体</option>{agents.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><select aria-label="筛选 Skill 用途" value={usage} onChange={e=>setUsage(e.target.value)}><option value="all">全部用途</option><option value="unassigned">未标记</option>{NATIVE_SKILL_USES.map(use=><option key={use} value={use}>{NATIVE_SKILL_USE_LABELS[use]}</option>)}</select>{refreshButton}</div>
  {error&&<p className="native-skill-error" role="alert">{error}</p>}
  <div className="native-skill-summary"><span>{loading?"正在读取本机 Skill…":`当前显示 ${visible.length} 个`}</span><span className="native-skill-summary-totals"><strong>{skills.length}</strong> 个 Skill<span className="native-skill-summary-divider"/>已配置 <strong>{configured}</strong> 个</span></div>
  <div className="native-skill-grid">{visible.map(skill=><article key={skill.id} className="native-skill-card"><div className="native-skill-title"><h4>{skill.name}</h4><span>{skill.source}</span></div><p className="native-skill-description">{skill.description||'暂无描述'}</p>{skill.description?<details className="native-skill-details"><summary>完整说明</summary><p>{skill.description}</p></details>:null}<fieldset disabled={!canEdit||Boolean(pending[skill.id])}><legend>适用任务</legend>{NATIVE_SKILL_USES.map(use=><label key={use}><input type="checkbox" aria-label={`${skill.source} · ${skill.name} · ${NATIVE_SKILL_USE_LABELS[use]}`} checked={(choices[skill.id]||skill.usages||[]).includes(use)} onChange={e=>void toggle(skill.id,use,e.target.checked)}/>{NATIVE_SKILL_USE_LABELS[use]}</label>)}</fieldset><div className={`native-skill-save${pending[skill.id]?' is-pending':messages[skill.id]&&messages[skill.id]!=='已保存'?' is-error':(choices[skill.id]||skill.usages||[]).length?' is-configured':''}`} role="status">{pending[skill.id]?'保存中…':messages[skill.id]||((choices[skill.id]||skill.usages||[]).length?'已配置，自动保存':'尚未配置用途')}</div></article>)}</div>
  {!loading&&!error&&!visible.length&&<div className="native-skill-empty">{skills.length?'没有匹配的 Skill':'尚未发现本机智能体安装的 Skill'}</div>}
 </section>;
}
