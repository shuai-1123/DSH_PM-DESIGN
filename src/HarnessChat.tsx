import {useEffect,useRef,useState} from 'react';
import {sendHarnessTask} from './bridge';
import './workspace.css';
export function ChatSession(props:any){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);const sent=useRef('');
 async function handoff(message:string){if(busy)return;setBusy(true);setStatus('');try{const {api,activateLocalPluginSession}=await import('../vendor/pm-design/apps/web/src/api');await activateLocalPluginSession();const result:any=await api(`/api/projects/${props.projectId}`);await sendHarnessTask({message,projectId:props.projectId,projectName:result.project?.name,focusScopeId:props.focusScopeId,focusScopeTitle:props.focusScopeTitle,attachments:props.initialAttachments});setStatus('已发送到 Harness 对话');props.onAutoSendConsumed?.();}catch(error){const text=error instanceof Error?error.message:'连接失败';setStatus(text);window.dispatchEvent(new CustomEvent('pm-harness-notice',{detail:{error:text}}));}finally{setBusy(false);}}
 useEffect(()=>{const message=props.autoSendMessage||props.autoMessage;if(message&&sent.current!==message){sent.current=message;void handoff(message);}},[props.autoSendMessage,props.autoMessage]);
 useEffect(()=>{if(!props.onDocsUpdated||!props.projectId)return;const reload=async()=>{const {api}=await import('../vendor/pm-design/apps/web/src/api');const docs:any={};for(const type of ['requirements','prd','prototype']){try{const result:any=await api(`/api/projects/${props.projectId}/documents/${type}`);const doc=result.document||result;if(typeof doc.content==='string')docs[type]=doc;}catch{}}if(Object.keys(docs).length)props.onDocsUpdated(docs);};window.addEventListener('pm-harness-refresh',reload);return()=>window.removeEventListener('pm-harness-refresh',reload);},[props.projectId,props.onDocsUpdated]);
 // Retain generation callbacks used by the editor, without a second chat surface.
 return null;
}
export function ChatPanel(props:any){return <ChatSession {...props}/>;}
export function DrawingChatPanel(props:any){return <section className="pm-harness-context"><h3>用 Harness 编辑图稿</h3><p>在 Harness 对话中描述修改，手动编辑功能可继续使用。</p><DrawingHandoff {...props}/></section>;}
function DrawingHandoff(props:any){const [status,setStatus]=useState('');return <><button className="btn" disabled={props.disabled} onClick={async()=>{try{await sendHarnessTask({message:'使用 pm_design_read_drawing 阅读已保存图稿并等待我的修改要求，暂不修改。上下文 source 是画布当前状态，可能包含未保存修改；如与正式图稿不同，先确认采用哪一份。获得修改授权后用 pm_design_update_drawing 保存，并保留读取时的 revision。',drawingId:props.id,kind:props.kind,source:props.source});setStatus('已发送至 Harness');}catch(error){setStatus(String(error));}}}>在 Harness 中讨论</button><p role="status">{status}</p></>;}
