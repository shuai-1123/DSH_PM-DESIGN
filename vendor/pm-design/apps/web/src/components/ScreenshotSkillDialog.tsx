import {useEffect,useId,useRef,useState} from 'react';
import './ScreenshotSkillDialog.css';
import {createPortal} from 'react-dom';
import {api} from '../api';
import type {SkillTemplate} from '../skillTypes';
import {normalizeStyleTokens,tokensToPrompt,STYLE_COMPONENTS,type StyleComponent,type StyleTokens} from '../styleTokenSchema';
import {buildScreenshotSkillPackage,screenshotRecognized,SCREENSHOT_PLATFORMS,type ScreenshotPlatform} from '../screenshotSkillPackage';
type Analysis={name:string;summary:string;tokens:StyleTokens;extraCode:string};
type WholePart=Analysis&{component:StyleComponent;evidence:string;checked:boolean;content:string};
type Draft={image:string;fileName:string;content:string;summary:string};
const EMPTY:Draft={image:'',fileName:'',content:'',summary:''};
export function ScreenshotSkillDialog({base,onClose,onSaved}:{base?:SkillTemplate;onClose:()=>void;onSaved:(skill:SkillTemplate)=>void}){
 const dialogRef=useRef<HTMLElement|null>(null),readVersion=useRef(0),controller=useRef<AbortController|null>(null);
 const uploadId=useId(),tabsId=useId();
 const [drafts,setDrafts]=useState<Record<string,Draft>>({});
 const [platform,setPlatform]=useState<ScreenshotPlatform>('web'),[component,setComponent]=useState<StyleComponent|'auto'>('auto');
 const [name,setName]=useState('截图原型 Skill'),[dragging,setDragging]=useState(false),[operation,setOperation]=useState<'analyze'|'save'|''>(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [visionAgents,setVisionAgents]=useState<Array<{id:string;label:string}>>([]),[visionAgent,setVisionAgent]=useState(''),[visionLoading,setVisionLoading]=useState(true),[visionError,setVisionError]=useState('');
 useEffect(()=>{let live=true;
  void api<{agents:Array<{id:string;label:string;available:boolean;authOk?:boolean;visionCapable?:boolean}>}>('/api/agents/status').then(result=>{
   if(!live)return;const available=result.agents.filter(item=>item.available&&item.authOk!==false&&item.visionCapable);
   setVisionAgents(available);setVisionAgent(available[0]?.id||'');
  }).catch(()=>{if(live)setVisionError('视觉智能体读取失败，请关闭后重试');}).finally(()=>{if(live)setVisionLoading(false);});
  return ()=>{live=false;};
 },[]);
 const [wholePreview,setWholePreview]=useState<WholePart[]>([]),[wholeWarnings,setWholeWarnings]=useState<string[]>([]);
 const key=platform+':'+component,{image,fileName,content,summary}=drafts[key]||EMPTY;
 const label=component==='auto'?'整图':STYLE_COMPONENTS.find(item=>item.id===component)!.label;
 const assembled=buildScreenshotSkillPackage(name,drafts,base);
 const mergedContent=assembled?.content||'';
 const totalRecognized=(assembled?.counts.web||0)+(assembled?.counts.mobile||0);
 function changeTab(value:StyleComponent|'auto'){setWholePreview([]);setWholeWarnings([]);readVersion.current++;setComponent(value);setError('');setDragging(false);}
 function changePlatform(value:ScreenshotPlatform){setWholePreview([]);setWholeWarnings([]);readVersion.current++;setPlatform(value);setError('');setDragging(false);}
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;dialogRef.current?.focus();return()=>{controller.current?.abort();readVersion.current++;if(previous?.isConnected)previous.focus();};},[]);
 useEffect(()=>{
  const paste=(event:ClipboardEvent)=>{
   if(busy||event.defaultPrevented)return;
   const dialogs=Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"],dialog')).filter(element=>element.getClientRects().length>0);
   if(dialogs.at(-1)!==dialogRef.current)return;
   const clipboard=event.clipboardData;
   const file=Array.from(clipboard?.items||[]).find(item=>item.kind==='file'&&item.type.startsWith('image/'))?.getAsFile()||Array.from(clipboard?.files||[]).find(item=>item.type.startsWith('image/'));
   if(file){event.preventDefault();void readFile(file);}
  };document.addEventListener('paste',paste);return()=>document.removeEventListener('paste',paste);
 },[busy,platform,component]);
 async function readFile(file?:File){
  if(!file||busy)return;setError('');setWholePreview([]);setWholeWarnings([]);
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){setError('请选择不超过 8MB 的 PNG、JPG 或 WebP 截图');return;}
  const version=++readVersion.current;
  try{const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('截图读取失败'));reader.readAsDataURL(file);});
   if(version!==readVersion.current)return;
   setDrafts(previous=>({...previous,[key]:{...EMPTY,image:data,fileName:file.name||'粘贴的截图.png'}}));
  }catch(e){if(version===readVersion.current)setError(e instanceof Error?e.message:'截图读取失败');}
 }
 async function analyze(){
  if(!image||busy||!visionAgent)return;setOperation('analyze');setBusy(true);setError('');const abort=new AbortController();controller.current=abort;
  try{const {analysis}=await api<{analysis:Analysis&{components?:Array<Analysis&{component:StyleComponent;evidence:string}>;warnings?:string[]}}>('/api/style-templates/analyze',{method:'POST',signal:abort.signal,body:JSON.stringify({imageDataUrl:image,platform,component,agent:visionAgent})});if(abort.signal.aborted)return;
   if(component==='auto'){
    if(!analysis.components?.length)throw new Error('整图识别没有返回有效组件，请重试');
    setWholePreview(analysis.components.map(item=>({...item,checked:true,content:tokensToPrompt(item.name,item.tokens,item.extraCode)})));
    setWholeWarnings(analysis.warnings||[]);setName(previous=>previous==='截图原型 Skill'?analysis.name:previous);return;
   }
   const normalized=normalizeStyleTokens(analysis.tokens),scoped:StyleTokens={base:{platform}};
   for(const [section,rawValues] of Object.entries(normalized)){
    const values=Object.fromEntries(Object.entries(rawValues).filter(([,value])=>value.trim()));if(!Object.keys(values).length)continue;
    if(component==='foundation'){if(!section.startsWith('component.'))scoped[section]={...(scoped[section]||{}),...values};}
    else if(section.startsWith('component.'+component+'.'))scoped[section]={...(scoped[section]||{}),...values};
    else if(!section.startsWith('component.'))scoped['component.'+component+'.'+section]=Object.fromEntries(Object.entries(values).filter(([field])=>field!=='platform'));
   }
   scoped.base={...(scoped.base||{}),platform};
   const rules=tokensToPrompt(analysis.name,scoped,analysis.extraCode||'');
   setName(previous=>previous==='截图原型 Skill'?analysis.name:previous);
   setDrafts(previous=>({...previous,[key]:{...previous[key],content:rules,summary:analysis.summary}}));
  }catch(e){if(!abort.signal.aborted)setError(e instanceof Error?e.message:'截图识别失败，请重试');}finally{controller.current=null;setBusy(false);setOperation('');}
 }
 async function save(){if(!mergedContent||busy)return;setOperation('save');setBusy(true);setError('');try{const {template}=await api<{template:SkillTemplate}>('/api/skill-templates/import',{method:'POST',body:JSON.stringify({kind:'prototype',content:mergedContent,packageFiles:assembled?.packageFiles,fileName:name.trim()+'.md'})});onSaved(template);}catch(e){setError(e instanceof Error?e.message:'保存失败，请重试');}finally{setBusy(false);setOperation('');}}
 return createPortal(<div className="share-dialog-backdrop skill-edit-modal screenshot-skill-backdrop"><section className="screenshot-skill-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="screenshot-skill-title" aria-busy={busy}>
  <header className="screenshot-skill-header"><div className="screenshot-skill-heading"><span className="screenshot-skill-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m3 16 5-4 4 4 4-6 5 6"/></svg></span><div><h2 id="screenshot-skill-title">截图识别原型 Skill</h2><p>从界面截图中提取视觉规范，生成可复用的原型 Skill。</p></div></div><button type="button" className="screenshot-skill-close" aria-label="关闭截图识别" disabled={busy} onClick={onClose}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
  <div className="screenshot-skill-body">
   <label className="field"><span>识图智能体</span><select className="screenshot-skill-agent-select" aria-label="识图智能体" value={visionAgent} disabled={busy||visionLoading||!visionAgents.length} onChange={event=>{setVisionAgent(event.target.value);setError('');}}>
    {!visionAgents.length?<option value="">{visionLoading?'正在检测…':'暂无可用的识图智能体'}</option>:visionAgents.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
   </select></label>
   {visionError?<p role="alert">{visionError}</p>:!visionLoading&&!visionAgents.length?<p role="status">请先在设置中连接支持识图的智能体。</p>:null}
   <div className="screenshot-skill-platform"><div className="screenshot-skill-platform-tabs" role="tablist" aria-label="规范编辑端">{SCREENSHOT_PLATFORMS.map((item,index)=><button key={item.id} type="button" role="tab" id={tabsId+'-platform-'+item.id} aria-controls={tabsId+'-platform-panel'} aria-selected={platform===item.id} tabIndex={platform===item.id?0:-1} disabled={busy} onClick={()=>changePlatform(item.id)} onKeyDown={event=>{const next=event.key==='ArrowRight'||event.key==='ArrowLeft'?1-index:event.key==='Home'?0:event.key==='End'?1:-1;if(next<0)return;event.preventDefault();changePlatform(SCREENSHOT_PLATFORMS[next].id);document.getElementById(tabsId+'-platform-'+SCREENSHOT_PLATFORMS[next].id)?.focus();}}>{item.label}<span>{screenshotRecognized(drafts,item.id).length} 个组件</span></button>)}</div><p>同一个 Skill 可包含两端规范。切换仅编辑对应端，保存时一并保留已识别内容。</p></div>
   <div role="tabpanel" id={tabsId+'-platform-panel'} aria-labelledby={tabsId+'-platform-'+platform}>
   <div className="screenshot-skill-tabs" role="tablist" aria-label="识别内容"><button type="button" role="tab" aria-selected={component==='auto'} disabled={busy} onClick={()=>changeTab('auto')}>整图智能识别</button>{STYLE_COMPONENTS.map(item=><button type="button" role="tab" key={item.id} id={tabsId+'-'+item.id} aria-selected={component===item.id} tabIndex={component===item.id?0:-1} onKeyDown={event=>{const index=STYLE_COMPONENTS.findIndex(entry=>entry.id===component);const next=event.key==='ArrowRight'?(index+1)%STYLE_COMPONENTS.length:event.key==='ArrowLeft'?(index+STYLE_COMPONENTS.length-1)%STYLE_COMPONENTS.length:event.key==='Home'?0:event.key==='End'?STYLE_COMPONENTS.length-1:-1;if(next<0)return;event.preventDefault();changeTab(STYLE_COMPONENTS[next].id);document.getElementById(tabsId+'-'+STYLE_COMPONENTS[next].id)?.focus();}} aria-controls={tabsId+'-panel'} disabled={busy} onClick={()=>changeTab(item.id)}>{item.label}{drafts[platform+':'+item.id]?.content?<i aria-label="已识别"/>:drafts[platform+':'+item.id]?.image?<i className="has-upload" aria-label="已上传"/>:null}</button>)}</div>
   <div role="tabpanel" id={tabsId+'-panel'} aria-labelledby={tabsId+'-'+component}>

   <div className="screenshot-skill-upload-heading"><span>{label}截图</span><span>PNG、JPG、WebP · 最大 8MB</span></div>
   <label htmlFor={uploadId} className={`screenshot-skill-upload${image?' has-image':''}${dragging?' is-dragging':''}${busy?' is-busy':''}`} onDragOver={e=>{e.preventDefault();if(!busy)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(!busy)void readFile(e.dataTransfer.files?.[0]);}}>
    <input id={uploadId} type="file" aria-label="上传界面截图" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{void readFile(e.target.files?.[0]);e.target.value='';}}/>
    {image?<><img src={image} alt="待识别的界面截图"/><span className="screenshot-skill-file"><span>{fileName}</span><strong>更换截图</strong></span></>:<><span className="screenshot-skill-upload-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 16V4m-4 4 4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg></span><strong>点击上传、拖拽，或按 ⌘V / Ctrl+V 粘贴</strong><span>支持直接粘贴剪贴板中的界面截图</span></>}
   </label>
   {error&&<p className="screenshot-skill-error" role="alert">{error}</p>}
   {busy&&<p className="screenshot-skill-status" role="status"><span/>{operation==='analyze'?'正在识别截图并整理视觉规范…':'正在保存原型 Skill…'}</p>}
   {wholePreview.length>0&&<section className="screenshot-skill-result"><h3>整图识别预览</h3><p>勾选需要应用的组件。未勾选的组件及另一端已有规则保持原样。</p>{wholePreview.map((item,index)=><div key={item.component}><label className="screenshot-skill-component-check"><input type="checkbox" checked={item.checked} disabled={busy} onChange={e=>setWholePreview(parts=>parts.map((p,i)=>i===index?{...p,checked:e.target.checked}:p))}/>{STYLE_COMPONENTS.find(s=>s.id===item.component)!.label}</label><p>{item.evidence}</p><textarea aria-label={STYLE_COMPONENTS.find(s=>s.id===item.component)!.label+'识别规则'} value={item.content} disabled={busy||!item.checked} onChange={e=>setWholePreview(parts=>parts.map((p,i)=>i===index?{...p,content:e.target.value}:p))}/></div>)}{wholeWarnings.map((warning,index)=><p role="status" key={index}>{warning}</p>)}<button type="button" className="btn btn-primary" disabled={busy||!wholePreview.some(p=>p.checked&&p.content.trim())} onClick={()=>{setDrafts(previous=>{const next={...previous};for(const item of wholePreview)if(item.checked&&item.content.trim())next[platform+':'+item.component]={...EMPTY,content:item.content,summary:item.summary};return next;});setWholePreview([]);setWholeWarnings([]);}}>应用选中组件</button></section>}
   {content&&<section className="screenshot-skill-result"><div className="screenshot-skill-result-heading"><div><h3>识别结果</h3><p>当前为{platform==='web'?'Web 端':'移动端'}{label}的样式规则，只更新当前端的此组件。</p></div></div><label><span>Skill 名称</span><input value={name} disabled={busy} onChange={e=>setName(e.target.value)}/></label><label><span>{label}样式规则</span><textarea aria-label={`${label}样式规则`} value={content} disabled={busy} onChange={e=>{const value=e.target.value;setDrafts(previous=>({...previous,[key]:{...previous[key],content:value}}))}} rows={12}/></label>{summary&&<p className="screenshot-skill-summary">{summary}</p>}</section>}
   </div>
   </div>
   {mergedContent&&<details className="screenshot-skill-merged"><summary>查看合并后的完整 Skill · {totalRecognized} 个组件</summary><textarea aria-label="合并后的完整 Skill" readOnly value={mergedContent} rows={10}/></details>}
  </div>
  <footer className="screenshot-skill-footer"><span>Web {assembled?.counts.web||0} 个 · 移动端 {assembled?.counts.mobile||0} 个组件，保存到同一个 Skill</span><div><button type="button" className="btn" disabled={busy} onClick={onClose}>取消</button><button type="button" className="btn" disabled={!image||busy||visionLoading||!visionAgent} onClick={()=>void analyze()}>{operation==='analyze'?'识别中…':content||wholePreview.length?'重新识别':'识别截图'}</button><button type="button" className="btn btn-primary" disabled={busy||!name.trim()||!mergedContent} onClick={()=>void save()}>{operation==='save'?'保存中…':'保存原型 Skill'}</button></div></footer>
 </section></div>,document.body);
}
