import {useEffect,useState} from 'react';
import {api} from '../api';
import {MODE_LABELS,type Selection} from './XiaopModeForm';
import {XiaopActionIcon,type XiaopIconName} from './XiaopActionIcon';
export const XIAOP_QUICK_SKILLS=['analysis','prototype','document','review','data','news'] as const;
export function XiaopSkillReference({value,onChange,disabled}:{value:Selection;onChange:(value:Selection|null)=>void;disabled:boolean}){
 const [options,setOptions]=useState<{skills:{id:string;mode:string;name:string}[];styles:{id:string;name:string}[]}>({skills:[],styles:[]});
 const [error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();api<typeof options>('/api/xiaop/modes',{signal:c.signal}).then(setOptions).catch(()=>{if(!c.signal.aborted)setError('Skill 读取失败，请重试后选择，未切换到其他 Skill。');});return()=>c.abort();},[value.mode]);
 const skills=options.skills.filter(s=>s.mode===value.mode);
 return <div className="xiaop-skill-reference" aria-label="已引用的 Skill">
  <span className="xiaop-skill-chip"><XiaopActionIcon name={value.mode as XiaopIconName}/>{MODE_LABELS[value.mode]}<button type="button" disabled={disabled} aria-label={'取消引用'+MODE_LABELS[value.mode]} title="取消引用" onClick={()=>onChange(null)}>×</button></span>
  {skills.length>1?<select aria-label="引用的 Skill 版本" disabled={disabled} value={value.skillId} onChange={e=>onChange({...value,skillId:e.target.value,styleId:''})}><option value="system" disabled>请选择 Skill</option>{skills.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>:null}
  {value.mode==='news'?<small>使用后台配置的信息源和筛选规则生成简报。</small>:null}
  {value.mode==='data'?<small>查询 PM Design 需求、原型、PRD</small>:null}
  {error?<small role="status">{error}</small>:null}
 </div>;
}
