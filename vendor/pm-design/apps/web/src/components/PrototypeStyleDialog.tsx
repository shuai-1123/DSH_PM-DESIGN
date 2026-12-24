import './ConversationForm.css';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {SkillTemplatePicker} from './SkillTemplatePicker';
import {DEFAULT_PROTOTYPE_GENERATION_MODE,PROTOTYPE_GENERATION_MODE_OPTIONS,type PrototypeGenerationMode} from '../prototypeGenerationMode';
export type PrototypeStyleConfirm={generationMode:PrototypeGenerationMode;skillTemplateId:string};
type Props={open:boolean;busy?:boolean;projectId:string;selectedAgent?:string;onClose:()=>void;onConfirm:(result:PrototypeStyleConfirm)=>void};
export function PrototypeStyleDialog({open,busy,projectId,selectedAgent,onClose,onConfirm}:Props){
 const [generationMode,setGenerationMode]=useState<PrototypeGenerationMode>(DEFAULT_PROTOTYPE_GENERATION_MODE);const [skillTemplateId,setSkillTemplateId]=useState('');
 useEffect(()=>{if(open){setGenerationMode(DEFAULT_PROTOTYPE_GENERATION_MODE);setSkillTemplateId('');}},[open]);
 useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)onClose();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[open,busy,onClose]);
 if(!open)return null;
 return createPortal(<div className="share-dialog-backdrop psd-style-backdrop"><div className="share-dialog panel psd-dialog conversation-form" style={{width:"min(560px, calc(100vw - 32px))"}} role="dialog" aria-modal="true" aria-labelledby="proto-style-title"><div className="share-dialog-head"><h2 id="proto-style-title">生成原型</h2><button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>关闭</button></div><p className="meta">选择原型 Skill，或选择 AI 自由设计，让 AI 根据需求设计视觉样式。</p><label className="field"><span>生成方式</span><select className="prototype-generation-select" value={generationMode} disabled={busy} onChange={e=>setGenerationMode(e.target.value as PrototypeGenerationMode)}>{PROTOTYPE_GENERATION_MODE_OPTIONS.map(mode=><option key={mode.value} value={mode.value}>{mode.label}</option>)}</select></label><SkillTemplatePicker agent={selectedAgent} projectId={projectId} kind="prototype" value={skillTemplateId} onChange={setSkillTemplateId} disabled={busy} label="原型 Skill"/><div className="toolbar" style={{justifyContent:"flex-end",marginTop:20}}><button type="button" className="btn" onClick={onClose} disabled={busy}>取消</button><button type="button" className="btn btn-primary" disabled={busy||!skillTemplateId} onClick={()=>onConfirm({generationMode,skillTemplateId})}>开始生成</button></div></div></div>,document.body);
}
