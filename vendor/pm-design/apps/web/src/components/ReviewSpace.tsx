import {ReviewToolEvidenceView} from './ReviewToolEvidenceView';
import {reviewDisplayChecks,reviewSupplementaryQuestions,reviewSummaryChecks} from '../../../shared/reviewPresentation';
import {ScaledPrototypeFrame} from './ScaledPrototypeFrame';
import {parsePrototypeSurfaces} from '../impactScope';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {api} from '../api';
import {MarkdownView} from './MarkdownView';
import {preparePrototypePreviewHtml} from '../prototypePreviewPreparation';
import {REVIEW_ROLES,type ReviewSpace as Space,type ReviewMaterials,type ReviewIssue,type ReviewRole,type ReviewResult,type ReviewChatMessage} from '../../../shared/reviewSpace';
import './ReviewSpace.css';

type Props={projectId:string;projectName:string;materials:ReviewMaterials;onClose:()=>void;onComplete:(content:string)=>void};
const roleName=(id?:ReviewRole)=>REVIEW_ROLES.find(role=>role.id===id)?.name||'小 P';
export function ReviewSpace({projectId,projectName,materials,onClose,onComplete}:Props){
 const [space,setSpace]=useState<Space|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [materialBaseline,setMaterialBaseline]=useState<ReviewMaterials|null>(null);
 useEffect(()=>setMaterialBaseline(null),[materials.prd.content,materials.prd.revision,materials.prototype.content,materials.prototype.revision]);
 const [resultRole,setResultRole]=useState<ReviewRole>('product');
 const [tab,setTab]=useState<'prototype'|'prd'>(materials.prototype.content.trim()?'prototype':'prd');
 const [materialOpen,setMaterialOpen]=useState(false),[location,setLocation]=useState('');
 const [message,setMessage]=useState(''),[targetRole,setTargetRole]=useState<ReviewRole|'all'>('all'),[sending,setSending]=useState(false);
 const [dirtyIssues,setDirtyIssues]=useState<Set<string>>(()=>new Set());
 const markDirty=useCallback((id:string,dirty:boolean)=>setDirtyIssues(previous=>{if(previous.has(id)===dirty)return previous;const next=new Set(previous);if(dirty)next.add(id);else next.delete(id);return next;}),[]);
 const materialHost=useRef<HTMLDivElement>(null),log=useRef<HTMLDivElement>(null),resultsHost=useRef<HTMLElement>(null),stickToBottom=useRef(true);
 const base=`/api/projects/${encodeURIComponent(projectId)}/prd-review/spaces`;
 async function reload(){started.current=false;setLoading(true);try{const value=await api<{space:Space|null}>(base);setSpace(value.space);setError('');}catch(e){setError(e instanceof Error?e.message:'读取评审空间失败');}finally{setLoading(false);}}
 useEffect(()=>{let cancelled=false;void api<{space:Space|null}>(base).then(value=>{if(!cancelled)setSpace(value.space);}).catch(e=>{if(!cancelled)setError(e.message);}).finally(()=>{if(!cancelled)setLoading(false);});return()=>{cancelled=true;};},[base]);
 const running=space?.status==='running',polling=running||space?.chatBusy===true;
 useEffect(()=>{
  if(!polling||!space)return;
  let cancelled=false,timer:number|undefined,controller:AbortController|undefined;
  async function poll(){try{controller=new AbortController();const value=await api<{space:Omit<Space,'materials'>}>(`${base}/${space!.id}?state=1`,{signal:controller.signal});if(!cancelled){setSpace(previous=>previous?{...previous,...value.space,currentRole:value.space.currentRole,chatRole:value.space.chatRole}:previous);setError('');}}
   catch(e){if(!cancelled)setError(e instanceof Error?e.message:'读取讨论进度失败，正在重试');}
   finally{if(!cancelled)timer=window.setTimeout(poll,650);}}
  timer=window.setTimeout(poll,500);return()=>{cancelled=true;controller?.abort();window.clearTimeout(timer);};
 },[base,polling,space?.id]);
 const snapshot=space?.materials||materials;
 const comparison=materialBaseline||materials;
 const historical=space?.status==='superseded'||space?.status==='completed';
 const changed=!!space&&(snapshot.prd.content!==comparison.prd.content||snapshot.prototype.content!==comparison.prototype.content||snapshot.prd.revision!==comparison.prd.revision||snapshot.prototype.revision!==comparison.prototype.revision);
 const missing=!snapshot.prd.content.trim()||!snapshot.prototype.content.trim();
 const hasMaterials=!!(snapshot.prd.content.trim()||snapshot.prototype.content.trim());
 const html=useMemo(()=>preparePrototypePreviewHtml(snapshot.prototype.content,false),[snapshot.prototype.content]);
 const snapshotPages=useMemo(()=>parsePrototypeSurfaces(snapshot.prototype.content).filter(page=>page.kind==='screen'),[snapshot.prototype.content]);
 const [snapshotPageId,setSnapshotPageId]=useState('');
 const activeSnapshotPage=snapshotPages.some(page=>page.id===snapshotPageId)?snapshotPageId:snapshotPages[0]?.id;
 const activeSnapshotSurface=snapshotPages.find(page=>page.id===activeSnapshotPage);

 const allResults=useMemo(()=>[...(space?.results||[]),...(space?.chat||[]).flatMap(item=>item.result?[item.result]:[])],[space?.results,space?.chat]);
 const chatPending=!!space?.chatBusy||!!space?.chat?.some(item=>item.author==='user'&&item.state!=='answered');
 const writebackPending=space?.status==='reviewed'&&!!space.report;
 const issueCount=allResults.filter(result=>result.role===resultRole).reduce((count,result)=>count+result.issues.length,0);
 const timeline=useMemo(()=>[
  ...(space?.results||[]).map((result,index)=>({kind:'result' as const,result,id:`review-${result.role}`,at:result.createdAt||space!.createdAt,order:index})),
  ...(space?.chat||[]).map((item,index)=>({kind:'message' as const,message:item,id:item.id,at:item.createdAt,order:index+3})),
 ].sort((a,b)=>a.at.localeCompare(b.at)||a.order-b.order),[space?.results,space?.chat,space?.createdAt]);
 useEffect(()=>{if(stickToBottom.current&&log.current)log.current.scrollTop=log.current.scrollHeight;},[timeline.length,space?.currentRole,space?.chatRole,polling]);
 async function start(){
  setBusy(true);setError('');
  try{let current=space;if(!current){current=(await api<{space:Space}>(base,{method:'POST',body:JSON.stringify({materials})})).space;setSpace(current);}
   const value=await api<{space:Space}>(`${base}/${current.id}/run`,{method:'POST'});setSpace(value.space);
  }catch(e){setError(e instanceof Error?e.message:'启动评审失败');}finally{setBusy(false);}
 }
 const started=useRef(false);
 useEffect(()=>{if(!loading&&!error&&(!space||space.status==='ready')&&!started.current&&hasMaterials){started.current=true;void start();}},[loading,error,space,hasMaterials]);
 async function restart(){
  if(!space)return;setBusy(true);setError('');
  try{
   const path=`/api/projects/${encodeURIComponent(projectId)}/documents`;
   const [prd,prototype,requirements]=await Promise.all([
    api<{document:{content:string;revision:number}}>(`${path}/prd`),
    api<{document:{content:string;revision:number}}>(`${path}/prototype`),
    api<{document:{content:string;revision:number}}>(`${path}/requirements`),
   ]);
   const latest:ReviewMaterials={prd:materials.prd.draft?materials.prd:prd.document,prototype:prototype.document,requirements:requirements.document.content};
   const value=await api<{space:Space}>(`${base}/${space.id}/restart`,{method:'POST',body:JSON.stringify({materials:latest})});
   started.current=true;setMaterialBaseline(latest);setSpace(value.space);setResultRole('product');setMessage('');setDirtyIssues(new Set());setLocation('');setMaterialOpen(false);stickToBottom.current=true;
  }catch(e){setError(e instanceof Error?e.message:'重新评审失败，已保留本轮记录');}finally{setBusy(false);}
 }
 async function viewRound(id?:string){if(!id||dirtyIssues.size||busy)return;setBusy(true);try{const value=await api<{space:Space}>(`${base}/${id}`);setSpace(value.space);setResultRole('product');setMaterialOpen(false);setError('');stickToBottom.current=true;}catch(e){setError(e instanceof Error?e.message:'读取历史评审失败');}finally{setBusy(false);}}
 async function returnToCurrent(){setBusy(true);try{const current=await api<{space:Space|null}>(base);if(current.space){setSpace(current.space);setResultRole('product');}else if(space?.supersededBy){const next=await api<{space:Space}>(`${base}/${space.supersededBy}`);setSpace(next.space);setResultRole('product');}setError('');}catch(e){setError(e instanceof Error?e.message:'读取当前评审失败');}finally{setBusy(false);}}
 async function send(){
  const text=message.trim();if(!space||!text||sending)return;setSending(true);setError('');
  try{const value=await api<{space:Space}>(`${base}/${space.id}/messages`,{method:'POST',body:JSON.stringify({content:text,targetRole})});setSpace(value.space);setMessage('');stickToBottom.current=true;}
  catch(e){setError(e instanceof Error?e.message:'消息发送失败，请重试');}finally{setSending(false);}
 }
 async function retryChat(item:ReviewChatMessage){if(!space)return;try{const value=await api<{space:Space}>(`${base}/${space.id}/messages/${item.id}/retry`,{method:'POST'});setSpace(value.space);setError('');}catch(e){setError(e instanceof Error?e.message:'重试失败');}}
 async function complete(){if(!space)return;setBusy(true);setError('');try{const value=await api<{space:Space;document:{content:string}}>(`${base}/${space.id}/complete`,{method:'POST'});setSpace(value.space);onComplete(value.document.content);}catch(e){setError(e instanceof Error?e.message:'回填失败，请重试');try{const value=await api<{space:Space}>(`${base}/${space.id}`);if(value.space.status==='completed'){const confirmed=await api<{document:{content:string}}>(`${base}/${space.id}/complete`,{method:'POST'});onComplete(confirmed.document.content);}else setSpace(value.space);}catch{/* Keep the round visible for retry. */}}finally{setBusy(false);}}
 async function update(issue:ReviewIssue,status:ReviewIssue['status'],note:string){if(!space)return;const value=await api<{space:Space}>(`${base}/${space.id}/issues/${issue.id}`,{method:'PATCH',body:JSON.stringify({status,note})});setSpace(previous=>previous?.id===value.space.id?value.space:previous);}
 function locate(issue:ReviewIssue){setTab(issue.source==='prototype'?'prototype':'prd');setLocation(issue.location);setMaterialOpen(true);}
 function inspect(result:ReviewResult){const index=allResults.indexOf(result);setResultRole(result.role);window.requestAnimationFrame(()=>{const target=resultsHost.current?.querySelector(`[data-result-index="${index}"]`);target?.scrollIntoView({behavior:'smooth',block:'start'});target?.classList.remove('review-result-highlight');window.requestAnimationFrame(()=>target?.classList.add('review-result-highlight'));});}
 useEffect(()=>{if(!materialOpen||tab!=='prd'||!location)return;const timer=window.setTimeout(()=>{const heading=[...(materialHost.current?.querySelectorAll('h1,h2,h3,h4,h5,h6')||[])].find(node=>location.includes(node.textContent?.trim()||'__')||(node.textContent||'').includes(location));heading?.scrollIntoView({block:'start',behavior:'smooth'});},50);return()=>window.clearTimeout(timer);},[tab,location,materialOpen]);
 return <div className="review-space" role="dialog" aria-modal="true" aria-label="AI需求预评审">
  <header className="review-space-header"><div><h1>AI需求预评审</h1><p>{projectName||'当前需求'}</p></div><div className="review-space-actions"><button className="btn btn-ghost" onClick={onClose}>退出评审</button>{historical?<button className="btn btn-ghost" disabled={busy} onClick={()=>void returnToCurrent()}>返回当前评审</button>:<><button className="btn btn-ghost" disabled={!space||busy||running||space.chatBusy||writebackPending||dirtyIssues.size>0} title={running||space?.chatBusy?'请等待评审或回复结束':dirtyIssues.size?'请先保存处理意见':'读取最新原型和PRD，保留本轮记录并重新评审'} onClick={()=>void restart()}>重新评审</button></>}<button className="btn btn-primary" disabled={busy||space?.status!=='reviewed'||chatPending||dirtyIssues.size>0} onClick={()=>void complete()}>{busy&&space?.status==='reviewed'?'正在回填…':'完成评审'}</button></div></header>
  {error?<div className="review-space-notice is-error" role="alert">{error}<button className="btn btn-ghost" onClick={()=>void reload()}>重新读取</button></div>:null}
  {historical?<div className="review-space-notice">正在查看历史轮次，只读保留原材料、结论和讨论，不会改动当前评审。</div>:null}
  {changed?<div className="review-space-notice">当前文档已有变化，本轮继续评审进入聊天室时的材料快照。</div>:null}
  {missing&&hasMaterials?<div className="review-space-notice">本轮按现有的{snapshot.prototype.content.trim()?'原型':'PRD'}进行评审；未提供的{snapshot.prototype.content.trim()?'PRD':'原型'}不在检查范围内。</div>:null}
  {writebackPending?<div className="review-space-notice">本轮回填结果待确认。请重试「完成评审」，确认前材料与处理意见保持不变。</div>:null}
  <main className="review-space-body"><section className="review-chat-panel" aria-label="评审聊天室">
   <div className="review-chat-members"><span className="review-chat-members-caption">参会成员</span><span className="review-chat-member"><Avatar/>小 P <small>主持</small></span>{REVIEW_ROLES.map(role=><span key={role.id} className="review-chat-member"><Avatar role={role.id}/>{role.name}<small className={space?.currentRole===role.id&&running||space?.chatRole===role.id?'is-speaking':''}>{space?.chatRole===role.id?'回复中':space?.currentRole===role.id&&running?'评审中':space?.results.some(result=>result.role===role.id)?'已评审':'等待'}</small></span>)}</div>
   <div className="review-chat-log" role="log" aria-label="评审讨论记录" ref={log} onScroll={()=>{if(log.current)stickToBottom.current=log.current.scrollHeight-log.current.scrollTop-log.current.clientHeight<90;}}>
    <div className="review-chat-date">{space?new Date(space.createdAt).toLocaleString('zh-CN'):'正在准备评审空间'}</div>
    <div className="review-chat-message"><Avatar/><div className="review-chat-message-main"><div className="review-chat-author">小 P <small>评审主持</small></div><div className="review-chat-bubble"><p>已有材料已带入本次评审。产品总监先评审，随后是技术总监、测试总监。你可以在群里补充业务规则或向总监提问。</p><div className="review-chat-attachments">{(['prototype','prd'] as const).map(kind=><button key={kind} onClick={()=>{setTab(kind);setMaterialOpen(true);setLocation('');}}><span className={`review-chat-file-icon ${kind}`}>{kind==='prototype'?'◫':'P'}</span><span><strong>{kind==='prototype'?'交互原型':'PRD 文档'}</strong><small>{snapshot[kind].content.trim()?`本轮快照 · v${snapshot[kind].revision}`:'本轮未提供'}</small></span><span className="review-chat-file-arrow">↗</span></button>)}</div></div></div></div>
    {loading?<p className="review-chat-system">正在读取讨论记录…</p>:null}
    {timeline.map(item=>item.kind==='result'?<ResultBubble key={item.id} result={item.result} onInspect={()=>inspect(item.result)}/>:item.message.author==='user'?<div key={item.id} className="review-chat-message is-user"><div className="review-chat-message-main"><div className="review-chat-author">我 <small>@{item.message.targetRole==='all'?'三位总监':roleName(item.message.targetRole)}</small></div><div className="review-chat-bubble">{item.message.content}</div><div className="review-chat-message-state">{item.message.state==='queued'?'已发送 · 本轮评审结束后回复':item.message.state==='answering'?'总监正在回复':item.message.state==='failed'?<><span>{item.message.error||'回复失败'}</span><button className="btn btn-ghost" disabled={historical} onClick={()=>void retryChat(item.message)}>重试回复</button></>:'已回复'}</div></div><span className="review-chat-avatar is-user">我</span></div>:item.message.result?<ResultBubble key={item.id} result={item.message.result} followup onInspect={()=>inspect(item.message.result!)}/>:null)}
    {polling?<div className="review-chat-message"><Avatar role={space?.chatRole||space?.currentRole}/><div className="review-chat-message-main"><div className="review-chat-author">{roleName(space?.chatRole||space?.currentRole)} <small>{space?.chatBusy?'回复中':'评审中'}</small></div><div className="review-chat-bubble review-chat-typing" role="status"><i/><i/><i/><span>{space?.progress?.split('\n')[0]||'正在分析本轮材料'}</span></div></div></div>:null}
    {space?.status==='failed'?<div className="review-chat-system is-error"><p>{space.error}</p><button className="btn btn-primary" disabled={busy} onClick={()=>void start()}>重试</button></div>:null}
    {space?.status==='reviewed'&&!space.chatBusy?<div className="review-chat-system">{chatPending?'讨论中还有未完成的回复，请等待或重试。':'三位总监已完成本轮评审。可继续提问，或点击「完成评审」归档结论。'}</div>:null}
    {!space&&!loading&&error?<button className="btn btn-primary" disabled={busy||!hasMaterials} onClick={()=>void start()}>重新启动评审</button>:null}
   </div>
   <div className="review-chat-composer"><div className="review-chat-composer-head"><label>发送给 <select aria-label="讨论对象" value={targetRole} onChange={e=>setTargetRole(e.target.value as ReviewRole|'all')}><option value="all">三位总监</option>{REVIEW_ROLES.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select></label><span>{running?'评审进行中，消息会排队回复':'补充说明或追问，不直接改写材料'}</span></div><textarea aria-label="评审聊天室消息" placeholder="补充业务规则，或向总监提问…" maxLength={6000} value={message} disabled={!space||historical||writebackPending} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send();}}}/><div className="review-chat-composer-foot"><small>Enter 发送 · Shift Enter 换行</small><button className="btn btn-primary" disabled={!space||!message.trim()||sending||historical||writebackPending} onClick={()=>void send()}>{sending?'发送中…':'发送'}</button></div></div>
   {materialOpen?<div className="review-chat-material-preview"><div className="review-space-material-tabs"><button className="btn btn-ghost" onClick={()=>setMaterialOpen(false)}>‹ 返回</button><button className={`btn ${tab==='prototype'?'is-active':''}`} onClick={()=>setTab('prototype')}>原型快照</button><button className={`btn ${tab==='prd'?'is-active':''}`} onClick={()=>setTab('prd')}>PRD 快照</button>{tab==='prototype'&&snapshotPages.length?<label className="review-snapshot-page-picker">页面 <select aria-label="原型快照页面" value={activeSnapshotPage} onChange={event=>setSnapshotPageId(event.target.value)}>{snapshotPages.map(page=><option key={page.id} value={page.id}>{page.title}</option>)}</select><span>共 {snapshotPages.length} 页</span></label>:null}<small>本轮材料 · 只读</small></div>{location?<div className="review-space-location">问题位置：{location}{tab==='prototype'?'（查看对应页面或控件）':''}</div>:null}{tab==='prototype'?snapshot.prototype.content.trim()?<div className="review-snapshot-canvas"><ScaledPrototypeFrame html={html} respectAuthorStyles navigationPageIds={snapshotPages.map(page=>page.id)} activeScreenId={activeSnapshotPage} onScreenChange={id=>{if(snapshotPages.some(page=>page.id===id))setSnapshotPageId(id);}} designWidth={activeSnapshotSurface?.platform==='mobile'?390:1280} designHeight={activeSnapshotSurface?.platform==='mobile'?844:800} align="top"/></div>:<p className="review-space-empty">本轮未提供原型</p>:<div ref={materialHost} className="review-space-prd">{snapshot.prd.content.trim()?<MarkdownView>{snapshot.prd.content}</MarkdownView>:<p>本轮未提供 PRD</p>}</div>}</div>:null}
  </section><aside className="review-space-results" ref={resultsHost} aria-label="评审结论和建议"><div className="review-space-results-title"><h2>评审思考</h2></div>
   <div className="review-result-tabs" role="tablist" aria-label="总监评审结果">{REVIEW_ROLES.map((role,index)=><button key={role.id} type="button" role="tab" id={`review-result-tab-${role.id}`} aria-label={`${role.name}评审结果`} aria-selected={resultRole===role.id} aria-controls={`review-result-panel-${role.id}`} tabIndex={resultRole===role.id?0:-1} onClick={()=>setResultRole(role.id)} onKeyDown={event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%REVIEW_ROLES.length;else if(event.key==='ArrowLeft')next=(index+REVIEW_ROLES.length-1)%REVIEW_ROLES.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=REVIEW_ROLES.length-1;else return;event.preventDefault();setResultRole(REVIEW_ROLES[next].id);document.getElementById(`review-result-tab-${REVIEW_ROLES[next].id}`)?.focus();}}><span>{role.name}</span><small className="review-tab-status"><ReviewStatus active={polling&&(space?.chatRole||space?.currentRole)===role.id} result={space?.results.find(result=>result.role===role.id)}/></small></button>)}</div>
   <div className="review-results-scroll">{REVIEW_ROLES.map(role=><section key={role.id} className="review-result-panel" role="tabpanel" id={`review-result-panel-${role.id}`} aria-labelledby={`review-result-tab-${role.id}`} hidden={resultRole!==role.id}>
    {polling&&(space?.chatRole||space?.currentRole)===role.id?<ReviewLiveProgress progress={space?.progress||'正在准备评审'} startedAt={space?.progressStartedAt}/>:null}
    {!allResults.some(result=>result.role===role.id)&&!(polling&&(space?.chatRole||space?.currentRole)===role.id)?<div className="review-space-empty review-result-empty"><ReviewEmptyIllustration/><p>{running&&space?.currentRole===role.id?`${role.name}正在评审，完成后将在这里展示。`:space?.status==='failed'&&space.currentRole===role.id?`${role.name}评审暂未完成，请在聊天室重试。`:`等待${role.name}的评审结果。`}</p></div>:null}
   {allResults.map((result,index)=>result.role===role.id?<article key={`${result.role}-${result.createdAt||index}`} data-result-index={index} className="review-space-role"><div className="review-space-role-title"><h3>{roleName(result.role)}{index>=(space?.results.length||0)?<small>补充答复</small>:null}</h3><span className={`review-verdict ${result.verdict==='不通过'?'is-blocked':''}`}>{result.verdict}</span></div><p>{result.summary}</p>{reviewDisplayChecks(result).length?<div className="review-result-checks">{reviewDisplayChecks(result).map(check=><div className="review-result-check" key={check.id}><div><strong>{check.title}</strong><span className={check.status==='通过'?'is-pass':check.status==='有缺口'?'is-gap':''}>{check.status}</span></div><p className="review-check-detail">{formatReviewDetail(check.detail)}</p></div>)}</div>:null}{result.toolEvidence?.length&&space?<ReviewToolEvidenceView items={result.toolEvidence} base={base} spaceId={space.id}/>:null}{reviewSupplementaryQuestions(result).length?<ul className="review-space-followup">{reviewSupplementaryQuestions(result).map((question,i)=><li key={i}>{question}</li>)}</ul>:null}{!result.issues.length&&result.verdict==='通过'&&!result.questions.length&&!result.checks?.some(check=>check.status==='有缺口'||check.status==='待确认')?<p className="review-space-muted">未发现本角色需要记录的问题</p>:null}</article>:null)}
   </section>)}</div>

  </aside></main>
 </div>;
}
function ReviewLiveProgress({progress,startedAt}:{progress:string;startedAt?:string}){
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(timer);},[]);
 const seconds=startedAt?Math.max(0,Math.floor((now-Date.parse(startedAt))/1000)):0;
 return <div className="review-live-progress"><div className="review-live-heading"><strong><span className="review-space-pulse"/>实时评审进展</strong><small>已用时 {seconds<60?`${seconds} 秒`:`${Math.floor(seconds/60)} 分 ${seconds%60} 秒`}</small></div><p>{progress}</p><small>展示处理阶段、工具动态和结论摘要；最终以校验后的评审结果为准。</small></div>;
}
function formatReviewDetail(text:string){
 return text.replace(/[ \t]*([①-⑳])/g,'\n$1').replace(/[ \t]*(\d{1,2}[、）)])/g,'\n$1').replace(/(^|[\s；;：:。])([0-9]{1,2}\.)(?=\s|[^0-9])/g,'$1\n$2').trim();
}
function ReviewStatus({result,active}:{result?:ReviewResult;active?:boolean}){
 const status=result?.verdict;
 return <span className={`review-tab-verdict ${status==='通过'?'is-pass':status==='不通过'?'is-fail':status?'is-conditional':'is-pending'}`}><svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5"/>{status==='通过'?<path d="m6 10 2.5 2.5L14 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>:status==='不通过'?<path d="m7 7 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>:status?<path d="M10 5.5v5m0 3v.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>:<path d="M10 5.5V10l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>}</svg>{active?'评审中':status||'待评审'}</span>;
}
function ReviewEmptyIllustration(){return <svg className="review-empty-illustration" viewBox="0 0 240 180" fill="none" aria-hidden="true"><ellipse cx="120" cy="157" rx="79" ry="9" fill="#EAF0FB"/><circle cx="120" cy="85" r="66" fill="#F1F5FE"/><rect x="69" y="30" width="104" height="121" rx="12" fill="#DFE8FC" transform="rotate(8 69 30)"/><rect x="62" y="24" width="104" height="126" rx="12" fill="white" stroke="#B7CAF0" strokeWidth="2"/><rect x="89" y="18" width="50" height="17" rx="6" fill="#8DA9E5"/><rect x="80" y="53" width="47" height="6" rx="3" fill="#B7CAF0"/><path d="M81 78h66M81 98h52M81 118h38" stroke="#DFE8F9" strokeWidth="6" strokeLinecap="round"/><circle cx="161" cy="122" r="24" fill="#F6F9FF" stroke="#86A5E4" strokeWidth="4"/><path d="m179 140 17 17" stroke="#86A5E4" strokeWidth="8" strokeLinecap="round"/><path d="M152 122h18m-9-9v18" stroke="#B7CAF0" strokeWidth="3" strokeLinecap="round"/><circle cx="47" cy="68" r="4" fill="#CAD8F4"/><path d="M191 57v10m-5-5h10" stroke="#B7CAF0" strokeWidth="2" strokeLinecap="round"/></svg>;}
function Avatar({role}:{role?:ReviewRole}){return <span aria-hidden="true" className={`review-chat-avatar ${role||'host'}`}>{role==='product'?'产':role==='technical'?'技':role==='qa'?'测':'P'}</span>;}
function ResultBubble({result,followup,onInspect}:{result:ReviewResult;followup?:boolean;onInspect:()=>void}){
 const basis=reviewSummaryChecks(result);
 return <div className="review-chat-message"><Avatar role={result.role}/><div className="review-chat-message-main"><div className="review-chat-author">{roleName(result.role)}<small>{followup?'补充答复':'本轮评审'}</small></div><div className="review-chat-bubble review-chat-summary">
 <section><h4>评审概要</h4><p className="review-summary-text">{formatReviewDetail(result.summary)}</p></section>
 <section><h4>评审结论</h4><span className={`review-verdict ${result.verdict==='不通过'?'is-blocked':''}`}>{result.verdict}</span></section>
 <section><h4>判断依据</h4>{basis.length?<ul>{basis.map(check=><li key={check.id}><strong>{check.title}：</strong>{check.detail.split(/\n|[。！？]/).find(line=>line.trim())?.replace(/^\d+[、.)）]\s*/,'')||check.status}</li>)}</ul>:result.issues.length?<ul>{result.issues.slice(0,3).map(issue=><li key={issue.id}>{issue.title}：{issue.suggestion}</li>)}</ul>:<p>详见右侧本角色评审结果。</p>}</section>
 <button className="review-chat-inspect" onClick={onInspect}>查看评审思路 <span aria-hidden="true">→</span></button>
 </div></div></div>;
}

function IssueCard({issue,onLocate,onSave,onDirty,locked}:{locked?:boolean;issue:ReviewIssue;onLocate:()=>void;onDirty:(id:string,dirty:boolean)=>void;onSave:(issue:ReviewIssue,status:ReviewIssue['status'],note:string)=>Promise<void>}){
 const [note,setNote]=useState(issue.note),[status,setStatus]=useState(issue.status),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const dirty=note!==issue.note||status!==issue.status;
 useEffect(()=>{onDirty(issue.id,dirty);return()=>onDirty(issue.id,false);},[issue.id,dirty,onDirty]);
 async function save(){setSaving(true);setError('');try{await onSave(issue,status,note);}catch(e){setError(e instanceof Error?e.message:'保存失败');}finally{setSaving(false);}}
 return <section className="review-space-issue"><div><span className={`review-severity ${issue.severity==='阻塞项'?'is-blocked':''}`}>{issue.severity}</span><small>{issue.id}{issue.relatedIssueId?` · 补充 ${issue.relatedIssueId}`:''}</small></div><h4>{issue.title}</h4><button className="review-space-evidence-link" onClick={onLocate}>{issue.location}</button><p><b>依据：</b>{issue.evidence}</p><p><b>影响：</b>{issue.impact}</p><p><b>建议：</b>{issue.suggestion}</p><div className="review-space-disposition"><select aria-label={`${issue.id}处理状态`} value={status} disabled={saving||locked} onChange={e=>setStatus(e.target.value as ReviewIssue['status'])}>{['待处理','已采纳','暂不采纳'].map(item=><option key={item}>{item}</option>)}</select><textarea aria-label={`${issue.id}处理说明`} placeholder="补充处理说明（选填）" maxLength={4000} value={note} disabled={saving||locked} onChange={e=>setNote(e.target.value)}/><button className="btn btn-ghost" disabled={!dirty||saving||locked} onClick={()=>void save()}>{saving?'保存中…':'保存处理意见'}</button></div>{error?<p role="alert">{error}</p>:null}</section>;
}
