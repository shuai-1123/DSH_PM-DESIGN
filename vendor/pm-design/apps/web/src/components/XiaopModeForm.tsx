import './ConversationForm.css';
import {SkillSearchSelect} from './SkillSearchSelect';
import './XiaopModeForm.css';
import {useEffect,useState} from 'react';
import {api} from '../api';
export type Mode='chat'|'analysis'|'prototype'|'document'|'review'|'data'|'news';
export type Selection={news?:{hours?:number;keyword?:string;category?:string};mode:Mode;skillId:string;styleId:string};
export const MODE_LABELS:Record<Mode,string>={chat:'自由对话',analysis:'需求分析',prototype:'原型设计',document:'PRD 输出',review:'需求评审',data:'数据分析',news:'文章新闻'};
type Options={skills:{id:string;mode:Mode;name:string;builtin:boolean;source?:string}[];styles:{id:string;name:string;platform:string;builtin:boolean}[]};
export function XiaopModeForm({mode,busy,onClose,onConfirm,initialSkillId}:{initialSkillId?:string;mode:Exclude<Mode,'chat'>;busy:boolean;onClose:()=>void;onConfirm:(selection:Selection,form:string)=>void}){
 const [options,setOptions]=useState<Options>({skills:[],styles:[]}),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [skillId,setSkillId]=useState(initialSkillId||''),[generation,setGeneration]=useState(0);
 useEffect(()=>{const refresh=()=>setGeneration(n=>n+1);window.addEventListener('pm-native-skill-uses-changed',refresh);return()=>window.removeEventListener('pm-native-skill-uses-changed',refresh);},[]);
 useEffect(()=>{const c=new AbortController();setLoading(true);setError('');api<Options>('/api/xiaop/modes',{signal:c.signal}).then(value=>{setOptions(value);setSkillId(current=>value.skills.some(s=>s.mode===mode&&s.id===current)?current:value.skills.find(s=>s.mode===mode)?.id||'');}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[mode,generation]);
 const choices=options.skills.filter(s=>s.mode===mode),selectedSkill=choices.find(s=>s.id===skillId);
 return <section className="xiaop-mode-form conversation-form" aria-labelledby="xiaop-mode-title"><h2 id="xiaop-mode-title">选择{MODE_LABELS[mode]} Skill</h2>
 <div className="xiaop-skill-field"><SkillSearchSelect label="本次生成使用的 Skill" value={skillId} onChange={setSkillId} disabled={loading||busy||!choices.length} options={choices.map(s=>({id:s.id,name:s.name,group:s.source?`${s.source} · 本机 Skill`:s.id.startsWith('personal:')?'小P个人':'PM Design'}))}/></div>
 {error?<p role="alert">{error}</p>:null}<footer><button className="btn" disabled={busy} onClick={onClose}>取消</button><button className="btn btn-primary" disabled={busy||loading||!selectedSkill} onClick={()=>onConfirm({mode,skillId,styleId:''},'Skill：'+selectedSkill!.name)}>确认并生成</button></footer></section>;
}
