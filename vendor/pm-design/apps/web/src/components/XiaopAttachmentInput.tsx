import {useId,useRef,useState,type ReactNode} from 'react';
import {api} from '../api';
export type XiaopAttachment={id:string;name:string;notice:string};
export function XiaopAttachmentInput({conversation,items,onChange,disabled,onBusy,children,toolbarStart,toolbarModel,toolbarEnd}:{children:ReactNode;toolbarStart:ReactNode;toolbarModel?:ReactNode;toolbarEnd:ReactNode;conversation:string;items:XiaopAttachment[];onChange:(items:XiaopAttachment[])=>void;disabled:boolean;onBusy:(value:boolean)=>void}){
 const fileInput=useRef<HTMLInputElement>(null),hintId=useId();
 const [error,setError]=useState(''),[working,setWorking]=useState(false);
 async function upload(files:File[]){if(!files.length||working)return;setWorking(true);onBusy(true);setError('');let next=[...items];
 try{if(next.length+files.length>3)throw new Error('每次最多上传 3 个附件');const context=await api<{id:string}>('/api/xiaop/conversations',{method:'POST',body:JSON.stringify({clientId:conversation})});
 for(const file of files){if(file.size>8*1024*1024)throw new Error(file.name+' 超过 8MB');const content=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('读取文件失败'));reader.readAsDataURL(file);});const item=await api<XiaopAttachment>('/api/xiaop/attachments',{method:'POST',body:JSON.stringify({conversationId:context.id,name:file.name,content})});next=[...next,item];onChange(next);}
 }catch(e){setError((e as Error).message);}finally{setWorking(false);onBusy(false);}}
 async function remove(id:string){setWorking(true);onBusy(true);try{const context=await api<{id:string}>('/api/xiaop/conversations',{method:'POST',body:JSON.stringify({clientId:conversation})});await api('/api/xiaop/attachments/'+id,{method:'DELETE',body:JSON.stringify({conversationId:context.id})});onChange(items.filter(item=>item.id!==id));}catch(e){setError((e as Error).message);}finally{setWorking(false);onBusy(false);}}
 return <>
  {items.length>0?<div className="xiaop-attachment-list" aria-label="已添加的附件">{items.map(item=><div className="xiaop-attachment-card" key={item.id}>
   <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
   <div className="xiaop-attachment-detail"><strong title={item.name}>{item.name}</strong><small title={item.notice}>{item.notice||'已添加到本次对话'}</small></div>
   <button className="xiaop-attachment-remove" type="button" disabled={disabled||working} aria-label={'移除 '+item.name} title="移除附件" onClick={()=>void remove(item.id)}>×</button>
  </div>)}</div>:null}
  {children}
  <footer className="xiaop-composer-toolbar"><div className="xiaop-composer-tools">
   <div className="xiaop-attachment-control">
    <input ref={fileInput} hidden aria-label="选择附件" type="file" multiple accept=".txt,.md,.markdown,.csv,.json,.html,.xml,.yaml,.yml,.pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.webp" disabled={disabled||working||items.length>=3} onChange={e=>{void upload(Array.from(e.target.files||[]));e.target.value='';}}/>
    <button className="xiaop-attachment-trigger" type="button" aria-label={working?'正在处理附件':'添加附件'} aria-describedby={hintId} disabled={disabled||working||items.length>=3} onClick={()=>fileInput.current?.click()}>
     {working?<span className="xiaop-attachment-spinner" aria-hidden="true"/>:<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}
    </button>
    <span className="xiaop-tool-tooltip" id={hintId} role="tooltip">{working?'正在处理附件…':items.length>=3?'已达 3 个附件，可移除后继续添加':'上传附件 · 最多 3 个，每个 ≤8MB；图片使用文字识别'}</span>
   </div>{toolbarStart}</div><div className="xiaop-composer-actions">{toolbarModel}{toolbarEnd}
  </div></footer>
  {working?<p className="xiaop-attachment-status" role="status">正在处理附件…</p>:null}
  {error?<p className="xiaop-attachment-error" role="alert">{error}</p>:null}
 </>;
}
