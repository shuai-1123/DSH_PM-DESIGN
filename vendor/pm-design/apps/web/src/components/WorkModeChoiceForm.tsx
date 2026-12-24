import {useId} from 'react';
import './WorkModeChoiceForm.css';
const modes=[
 {id:'chat',title:'自由对话模式',description:'直接交流想法、梳理问题，需要时再生成需求分析、PRD 或原型。'},
 {id:'flow',title:'结构化流程模式',description:'按步骤澄清需求、确认范围，逐步完成需求分析、PRD 和原型。'},
 {id:'workspace',title:'Agent 工作空间模式',description:'计划支持智能体围绕任务连续工作，集中管理上下文与交付物。'},
] as const;
export function WorkModeChoiceForm({value,onChange,onContinue,disabled,workspaceNotice}:{value:string;onChange:(value:string)=>void;onContinue:()=>void;disabled:boolean;workspaceNotice:boolean}){
 const id=useId();
 return <section className="work-mode-form" aria-labelledby={id+'-title'}>
  <header><span className="work-mode-form-symbol" aria-hidden="true">✦</span><div><h2 id={id+'-title'}>选择工作模式</h2><p>选择适合的方式，继续处理刚才的消息。</p></div></header>
  <fieldset><legend className="work-mode-visually-hidden">工作模式</legend>{modes.map((mode,index)=><label key={mode.id} className={'work-mode-option'+(value===mode.id?' is-selected':'')}>
   <input type="radio" name={id+'-mode'} value={mode.id} checked={value===mode.id} onChange={()=>onChange(mode.id)} aria-describedby={id+'-'+mode.id+'-description'}/>
   <span className="work-mode-option-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{index===0?<><path d="M20 14a3 3 0 0 1-3 3H9l-5 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3Z"/><path d="M8 8h8M8 12h5"/></>:index===1?<><rect x="3" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="16" width="7" height="5" rx="1.5"/><path d="M6 8v8a3 3 0 0 0 3 3h5M10 5h5a3 3 0 0 1 3 3v8"/></>:<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11m4-7 2 2-2 2m4 0h1"/></>}</svg></span>
   <span className="work-mode-option-copy"><span className="work-mode-option-title">{mode.title}{mode.id==='workspace'?<small>即将推出</small>:null}</span><span className="work-mode-option-description" id={id+'-'+mode.id+'-description'}>{mode.description}</span></span>
  </label>)}</fieldset>
  <footer>{workspaceNotice?<p role="status">工作空间模式暂未开放，请选择其他模式继续。</p>:<p>可在对话输入区切换模式</p>}<button type="button" className="btn work-mode-continue" disabled={disabled} onClick={onContinue}>继续<span aria-hidden="true">→</span></button></footer>
 </section>;
}
