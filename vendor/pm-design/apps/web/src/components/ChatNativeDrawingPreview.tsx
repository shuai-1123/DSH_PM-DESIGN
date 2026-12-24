import {useEffect,useRef,useState,type ReactNode} from 'react';
import {api,generationDraftOwner} from '../api';
import {validateDrawingSource,type Drawing} from '../../../shared/drawings';
import type {ChatNativeDrawing} from '../../../shared/chatNativeDrawings';
import {FlowchartEditorDialog} from '../flowchart/FlowchartEditorDialog';
import {MindmapEditorDialog} from '../mindmap/MindmapEditorDialog';
import './ChatNativeDrawingPreview.css';
export function ChatNativeDrawingPreview({drawing,identity,tabBar,canEdit,onClose,onSourceChange}:{drawing:ChatNativeDrawing;identity:string;tabBar:ReactNode;canEdit:boolean;onClose:()=>void;onSourceChange:(source:string)=>void}){
 const key=`pm-chat-drawing:${generationDraftOwner()}:${identity}:${drawing.id}`;
 const [source,setSource]=useState(()=>{try{const draft=JSON.parse(localStorage.getItem(key)||'null');return draft?.base===drawing.source?validateDrawingSource(drawing.kind,draft.source):drawing.source;}catch{return drawing.source;}});
 const [saved,setSaved]=useState<Drawing|null>(()=>{try{const data=JSON.parse(localStorage.getItem(key)||'null');return data?.base===drawing.source&&typeof data.saved?.id==='string'&&Number.isInteger(data.saved?.revision)?data.saved:null;}catch{return null;}}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const sourceRef=useRef(source);sourceRef.current=source;
 useEffect(()=>{onSourceChange(source);},[source,onSourceChange]);
 function update(next:string){if(!canEdit)return;try{const valid=validateDrawingSource(drawing.kind,next);setSource(valid);setError('');setNotice('');try{localStorage.setItem(key,JSON.stringify({base:drawing.source,source:valid,saved}));}catch{setNotice('浏览器无法保存草稿，请保存到画图。');}}catch(e){setError((e as Error).message);}}
 async function save(){if(busy||!canEdit)return;setBusy(true);setError('');const snapshot=sourceRef.current;try{
  const result=await api<{item:Drawing}>(saved?'/api/drawings/'+saved.id:'/api/drawings',{method:saved?'PATCH':'POST',body:JSON.stringify(saved?{source:snapshot,revision:saved.revision}:{kind:drawing.kind,name:drawing.title,source:snapshot})});
  setSaved(result.item);try{localStorage.setItem(key,JSON.stringify({base:drawing.source,source:sourceRef.current,saved:result.item}));}catch{/* Saved library copy remains durable. */}setNotice(snapshot===sourceRef.current?'已保存到画图，可在画图列表中继续编辑。':'上一版已保存，当前还有新的修改。');
 }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <section className="chat-native-drawing-preview" aria-label={drawing.kind==='mindmap'?'思维导图预览':'流程图预览'}>{tabBar}<header><div><strong>{drawing.title}</strong></div><button type="button" disabled={!canEdit||busy} onClick={()=>void save()}>{busy?'正在保存…':saved?'保存修改':'保存到画图'}</button><button type="button" aria-label="关闭图稿预览" onClick={onClose}>×</button></header>{error&&<p className="chat-native-drawing-error" role="alert">{error}</p>}{notice&&<p className="chat-native-drawing-notice" role="status">{notice}</p>}<div className="chat-native-drawing-editor">{drawing.kind==='mindmap'?<MindmapEditorDialog embedded open autoSave source={source} title={drawing.title} canEdit={canEdit&&!busy} onClose={onClose} onSave={update} onChange={update}/>:<FlowchartEditorDialog embedded open autoSave source={source} title={drawing.title} canEdit={canEdit&&!busy} onClose={onClose} onSave={update} onChange={update}/>}</div></section>;
}
