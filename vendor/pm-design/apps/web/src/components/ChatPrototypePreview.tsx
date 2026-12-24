import {ScopeDirectoryHandle} from './ScopeDirectoryHandle';
import {ScopeDeleteIcon} from './ScopeDeleteIcon';
import {useEffect,useId,useMemo,useState} from 'react';
import {chatPrototypeDirectory,type ChatPrototypeDirectory,type ChatPrototypeFocus} from '../chatPrototypeDirectory';
import {ScaledPrototypeFrame} from './ScaledPrototypeFrame';
export function ChatPrototypePreview({html,directory,canEdit=false,onDeleteScope,onScopeSelect}:{html:string;directory?:ChatPrototypeDirectory;canEdit?:boolean;onScopeSelect?:(focus:ChatPrototypeFocus|null)=>void;onDeleteScope?:(scopeId:string)=>Promise<void>}){
 const screens=useMemo(()=>chatPrototypeDirectory(html,directory),[html,directory]);
 const [selected,setSelected]=useState('');
 const [directoryCollapsed,setDirectoryCollapsed]=useState(false);const directoryId=useId();
 const [deleting,setDeleting]=useState(''),[error,setError]=useState('');
 const active=screens.find(s=>s.id===selected)||screens[0];
 // Keep a missing historical target explicit so the runtime can release the
 // previous boundary and show the full saved document with its fallback notice.
 const screenId=active?.screenId||'';
 useEffect(()=>{onScopeSelect?.(active?{scopeId:active.id,surfaceId:active.overlayId||screenId,title:active.title}:null);},[active?.id,active?.title,active?.overlayId,screenId,onScopeSelect]);
 return <div className={'chat-prototype-preview'+(directory?' has-scope-directory':'')}>
  <div className="chat-prototype-main">
  {!directory&&screens.length>1?<label className="chat-prototype-scope">影响范围<select aria-label="预览影响范围" value={active?.id||''} onChange={e=>setSelected(e.target.value)}>{screens.map(s=><option key={s.id} value={s.id}>{s.title||s.id}</option>)}</select></label>:null}
  {error&&<div className="error" role="alert">{error}</div>}
  {active&&!active.screenId?<div className="chat-prototype-empty"><strong>{active.title}</strong><p>该影响范围尚未生成原型</p></div>:<ScaledPrototypeFrame html={html} title="prototype" respectAuthorStyles navigationPageIds={screens.map(page=>page.screenId).filter(Boolean)} activeScreenId={screenId} activeOverlayId={active?.overlayId||''} onScreenChange={id=>{const page=screens.find(s=>s.screenId===id);if(page)setSelected(page.id);}} designWidth={active?.platform==='mobile'?390:1280} designHeight={active?.platform==='mobile'?844:800} emptyText="暂无原型，生成成功后将在这里展示"/>}
  </div>
  {directory&&<><ScopeDirectoryHandle collapsed={directoryCollapsed} onToggle={()=>setDirectoryCollapsed(value=>!value)} controls={directoryId}/><aside id={directoryId} hidden={directoryCollapsed} className="canvas-scope-progress chat-prototype-directory" aria-label="影响范围页面"><header><strong>影响范围</strong><span>{screens.length} 个页面</span></header><ol>{screens.map(page=><li key={page.id} data-scope-id={page.id}><button type="button" className="canvas-scope-select" aria-pressed={active?.id===page.id} disabled={Boolean(deleting)} onClick={()=>setSelected(page.id)}><span><strong>{page.title}</strong><small>{page.platform==='mobile'?'移动端 · ':page.platform==='web'?'Web · ':''}{page.screenId?'已绑定原型':'待生成原型'}</small></span></button>{canEdit&&onDeleteScope?<button type="button" className="canvas-scope-delete" title={deleting===page.id?'删除中…':'删除影响范围'} aria-busy={deleting===page.id} aria-label={'删除影响范围 '+page.title} disabled={Boolean(deleting)} onClick={async()=>{if(!window.confirm('确定删除影响范围「'+page.title+'」及对应 PRD 内容和原型页面？其他影响范围和文档将保留。'))return;setError('');setDeleting(page.id);try{await onDeleteScope(page.id);}catch(error){setError(error instanceof Error?error.message:String(error));}finally{setDeleting('');}}}><ScopeDeleteIcon busy={deleting===page.id}/></button>:null}</li>)}</ol>{!screens.length&&<p>确认后的影响范围将在这里显示</p>}</aside></>}
 </div>;
}
