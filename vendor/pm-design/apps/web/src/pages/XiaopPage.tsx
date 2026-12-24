import {XiaopSavedPrototype} from '../components/XiaopSavedPrototype';
import {recoverXiaopPrototypeReplies} from '../xiaopPrototypeRecovery';
import {prototypeChatText} from '../../../shared/xiaopPrototypeReply';
import {XiaopProjectCard} from '../components/XiaopProjectCard';
import {xiaopPublicModelName,xiaopPublicError,xiaopPublicStatus} from '../xiaopUiLabels';
import {currentXiaopRevisionSkill} from '../xiaopWorkflowActions';
import {applyXiaopDeliveryEvent,hasXiaopSaveFailure} from '../xiaopAutoDelivery';
import type {PrototypeDeliveryResult} from '../../../shared/xiaopDelivery';
import {visibleXiaopModels,selectedXiaopModel} from '../../../shared/xiaopModels';
import {xiaopResultFileKey,ensureXiaopResultIds} from '../xiaopResults';
import {recoverInterruptedMessages,retryInput,applyRecoveredXiaopEvent} from '../xiaopRecovery';
import {attachXiaopSavedProject} from '../xiaopProjectCard';
import {continueXiaopConversation,xiaopLinkedProjects,xiaopPriorTranscript,xiaopConversationTitle} from '../xiaopContinuation';
import {completeXiaopDocumentRevision} from '../xiaopDocumentRevision';
import {XiaopDocumentPending} from '../components/XiaopDocumentPending';
import {formatXiaopAnswer,formatXiaopSourceDate} from '../xiaopAnswerFormat';
import {parseXiaopProgress} from '../../../shared/xiaopProgress';
import type {NewsReport} from '../../../shared/newsReport';
import {XiaopNewsReport} from '../components/XiaopNewsReport';
import {XiaopSplitHandle} from '../components/XiaopSplitHandle';
import type {CSSProperties} from 'react';
import {XiaopSkillReference,XIAOP_QUICK_SKILLS} from '../components/XiaopSkillReference';
import {XiaopActionIcon} from '../components/XiaopActionIcon';
import {xiaopResultEntries,isXiaopDataResult,xiaopDisplayDrafts} from '../xiaopResults';
import {XiaopThinking} from '../components/XiaopThinking';
import {XiaopMessageQueue} from '../components/XiaopMessageQueue';
import {applyXiaopThinking,finishXiaopThinking,xiaopProgressLabel,xiaopInlineGeneration} from '../xiaopThinking';
import {xiaopContextMessages,measureXiaopContext,XIAOP_CONTEXT_EXCEEDED,isXiaopContextError} from '../xiaopContext';
import {XiaopLearningPanel} from '../components/XiaopLearningPanel';
import {XiaopAttachmentInput,type XiaopAttachment} from '../components/XiaopAttachmentInput';
import {createChatScrollFollower} from "../chatScrollFollower";
import {XiaopPrototypeDraft} from '../components/XiaopPrototypeDraft';
import {XiaopModeForm,MODE_LABELS,type Mode,type Selection} from '../components/XiaopModeForm';
import {memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {Link} from 'react-router-dom';
import {WorkspaceShell} from '../components/WorkspaceShell';
import {WorkspacePageHeader} from '../components/WorkspacePageHeader';
import {MarkdownView} from '../components/MarkdownView';
import {appNavItems} from '../appNav';
import {api} from '../api';
import {streamXiaop,resumeXiaop} from '../xiaopStream';
import {flowNodeSkillKind} from '../flowNodeSkills';
import {PrototypePagePlanDialog} from '../components/PrototypePagePlanDialog';
import {formatPrototypePagePlan,parseConfirmedPrototypePagePlan,type PrototypePagePlan} from '../../../shared/prototypePagePlan';
import {XIAOP_DOCUMENT_ACTIONS,xiaopWorkflowAction,xiaopWorkflowFormLabel,xiaopWorkflowDraft} from '../xiaopWorkflowActions';
import {createMessageQueues} from '../chatMessageQueue';
import './XiaopPage.css';
import {useAuth} from '../auth';
import {loadHistoryState,historyActiveId,storeHistory,newConversation,pruneHistory,anchorProjectCard,type Conversation,type Draft,type Message,type PendingSkillRequest} from '../xiaopHistory';
export function XiaopPage(){
 const {user}=useAuth();
 return <XiaopHistory key={user?.id || 'anonymous'} owner={user?.id || 'anonymous'}/>;
}
type QueueContext={attachments:XiaopAttachment[];selection?:Selection;form?:string};
const xiaopQueues=createMessageQueues<QueueContext>();
type XiaopResume={input:string;attachments:XiaopAttachment[];selection?:Selection;form?:string;autoSend:boolean;model:string;networkEnabled:boolean;retried?:boolean};
function XiaopHistory({owner}:{owner:string}){
 const [sessions,setSessions]=useState<Conversation[]>([]),[active,setActive]=useState(''),[ready,setReady]=useState(false),[storageError,setStorageError]=useState('');
 const [resume,setResume]=useState<{id:string;value:XiaopResume}|null>(null);
 const latest=useRef<Conversation[]>([]),activeRef=useRef(''),readable=useRef(false),pending=useRef<{items:Conversation[];activeId:string}|null>(null),writing=useRef(false);
 const persist=useCallback((items:Conversation[],selected=activeRef.current)=>{
  const retained=items.length?items:[newConversation()];
  const chosen=historyActiveId(retained,selected);activeRef.current=chosen;setActive(chosen);latest.current=retained;setSessions(retained);
  // A failed read must never turn into a successful write of an empty conversation.
  if(!readable.current)return;
  pending.current={items:retained,activeId:chosen};
  if(!writing.current){writing.current=true;void (async()=>{
   try{while(pending.current){const next=pending.current;pending.current=null;await storeHistory(owner,next.items,next.activeId);}setStorageError('');}
   catch{setStorageError('本机聊天记录保存失败，请检查磁盘空间或浏览器存储权限。');}
   finally{writing.current=false;}
  })();}
 },[owner]);
 useEffect(()=>{let alive=true;readable.current=false;
  void loadHistoryState(owner).then(state=>{if(!alive)return;readable.current=true;const list=state.conversations.length?state.conversations:[newConversation()];persist(list,state.activeId);setReady(true);}).catch(()=>{if(!alive)return;const c=newConversation();latest.current=[c];activeRef.current=c.id;setSessions([c]);setActive(c.id);setStorageError('无法读取本机聊天记录，已暂停保存以保护原记录。请刷新后重试。');setReady(true);});
  const timer=setInterval(()=>{if(alive&&readable.current)persist(pruneHistory(latest.current));},60_000);
  return()=>{alive=false;clearInterval(timer);};
 },[owner,persist]);
 const update=useCallback((value:Conversation)=>{persist(latest.current.map(c=>c.id===value.id?value:c));},[persist]);
 const select=useCallback((id:string)=>persist(latest.current,id),[persist]);
 const create=()=>{
  const items=pruneHistory(latest.current);
  if(items.find(c=>c.id===active)?.messages.length===0&&!items.find(c=>c.id===active)?.pendingSkillRequest)return;
  const empty=items.find(c=>c.messages.length===0&&!c.project&&!c.pendingSkillRequest);
  if(empty){persist(items,empty.id);return;}
  const c=newConversation();persist([c,...items],c.id);
 };
 const rollover=async(source:Conversation,value:XiaopResume)=>{
  const next=continueXiaopConversation(source,value.input);
  const notice=next.messages.at(-1);if(notice)notice.savedTargets=xiaopLinkedProjects(source,latest.current);
  if(value.attachments.length){const from=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',body:JSON.stringify({clientId:source.id})});const to=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',body:JSON.stringify({clientId:next.id})});const transferred=await api<{attachments:XiaopAttachment[]}>('/api/xiaop/attachments/continue',{method:'POST',body:JSON.stringify({sourceConversationId:from.id,conversationId:to.id,attachmentIds:value.attachments.map(a=>a.id)})});value={...value,attachments:transferred.attachments};}
  persist([next,...latest.current.map(c=>c.id===source.id?source:c)],next.id);setResume({id:next.id,value});
 };
 const current=sessions.find(c=>c.id===active);
 if(!ready||!current)return <WorkspaceShell items={appNavItems()}><p role="status">正在读取本机对话…</p></WorkspaceShell>;
 const remove=async()=>{if(!current)return;try{const registered=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',body:JSON.stringify({clientId:current.id})});await api('/api/xiaop/conversations/'+encodeURIComponent(registered.id),{method:'DELETE'});const next=sessions.filter(c=>c.id!==current.id);const remaining=next.length?next:[newConversation()];persist(remaining,historyActiveId(remaining));}catch(e){setStorageError(e instanceof Error?e.message:'删除会话失败');}};
 return <XiaopConversation key={active} initial={current} resume={resume?.id===current.id?resume.value:undefined} onResumeConsumed={()=>setResume(null)} onRollover={rollover} onUpdate={update} onNew={create} onDelete={remove} history={sessions} onSelect={select} storageError={storageError}/>;
}
const XiaopMessageText=memo(function XiaopMessageText({message:m}:{message:Message}){return <MarkdownView>{m.content.startsWith('已自动续接新会话。保留文档页签')?'已续接到新会话。前序消息可在上方查看，文档仍保留在右侧成果区。':m.role==='assistant'?formatXiaopAnswer(m.resultMode==='prototype'||m.drafts?.some(d=>d.type==='prototype')?prototypeChatText(m.content):m.content,m.sources):xiaopWorkflowFormLabel(m.content)}</MarkdownView>;});
const labels={requirements:'需求分析',prd:'PRD',prototype:'原型',prd_review:'评审报告',news:'文章新闻'};
function XiaopConversation({initial,resume:resumeRequest,onResumeConsumed,onRollover,onUpdate,onNew,onDelete,history,onSelect,storageError}:{initial:Conversation;resume?:XiaopResume;onResumeConsumed:()=>void;onRollover:(source:Conversation,value:XiaopResume)=>Promise<void>;onUpdate:(value:Conversation)=>void;onNew:()=>void;onDelete:()=>Promise<void>;history:Conversation[];onSelect:(id:string)=>void;storageError:string}){
 const resume=useRef(resumeRequest).current;
 useEffect(()=>{if(resume)onResumeConsumed();},[]);
 const newsController=useRef<AbortController|null>(null);
 const [newsLoad,setNewsLoad]=useState<{index:number;range:'today'|'3d'|'7d';loading:boolean;error:string}|null>(null);
 useEffect(()=>()=>newsController.current?.abort(),[]);
 const [closedFiles,setClosedFiles]=useState<string[]>(initial.closedResultKeys||[]);
 const [conversationWidth,setConversationWidth]=useState(40),[resizing,setResizing]=useState(false);
 const [resultsCollapsed,setResultsCollapsed]=useState(false);
 const [actionType,setActionType]=useState<Draft['type']|null>(null);
 const [resultFileType,setResultFileType]=useState<string|null>(null);
 const [resultIndex,setResultIndex]=useState<number|null>(null);
 const [skillReference,setSkillReference]=useState<Selection|null>(resume?.selection||null);
 const [attachments,setAttachments]=useState<XiaopAttachment[]>(resume?.attachments||initial.composerDraft?.attachments||[]),[uploading,setUploading]=useState(false),[networkEnabled,setNetworkEnabled]=useState(resume?.networkEnabled??true);
 const [messages,setMessages]=useState<Message[]>(()=>recoverInterruptedMessages(ensureXiaopResultIds(recoverXiaopPrototypeReplies(anchorProjectCard(initial))))),[input,setInputState]=useState(resume?.input??initial.composerDraft?.input??''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [stopping,setStopping]=useState(false);const stopRequested=useRef(false);
 const draftInput=useRef(input),inputTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const setInput=(value:string)=>{clearTimeout(inputTimer.current);draftInput.current=value;setInputState(value);if(inputRef.current)inputRef.current.value=value;};
 useEffect(()=>()=>clearTimeout(inputTimer.current),[]);
 const {user:queueUser}=useAuth();
 const queueKey='xiaop:'+(queueUser?.id||'anonymous')+':'+initial.id;
 const queue=useSyncExternalStore(xiaopQueues.subscribe,()=>xiaopQueues.get(queueKey));
 const sending=useRef(false);
 const liveMessages=useRef(messages);liveMessages.current=messages;
 const historyContext=useMemo(()=>xiaopContextMessages(messages),[messages]);
 const contextUsage=useMemo(()=>measureXiaopContext([...historyContext,...(input?[{role:'user' as const,content:input}]:[])]),[historyContext,input]);
 const contextExceeded=contextUsage.exceeded||isXiaopContextError(error);
 const [serviceMessage,setServiceMessage]=useState('');
 const [models,setModels]=useState<{id:string;name:string}[]>([]),[model,setModel]=useState(resume?.model||'');
 const [project,setProject]=useState<{id:string;name:string}|null>(initial.project),[status,setStatus]=useState(''),[configured,setConfigured]=useState<boolean|null>(null);
 const [saving,setSaving]=useState(false),[createAt,setCreateAt]=useState<number|null>(null),[name,setName]=useState(''),[savedTypes,setSavedTypes]=useState<string[]>(Object.keys(initial.savedContents));
 useEffect(()=>{
  if(busy)return;
  const recovered=recoverXiaopPrototypeReplies(messages);
  if(recovered===messages)return;
  const index=recovered.findLastIndex((m,i)=>m!==messages[i]);
  setMessages(recovered);setResultIndex(index);setResultFileType('prototype');setResultsCollapsed(false);
 },[messages,busy]);
 const [formMode,setFormMode]=useState<Exclude<Mode,'chat'>|null>(initial.pendingSkillRequest?.mode||null);
 const [pendingSkillRequest,setPendingSkillRequest]=useState<PendingSkillRequest|undefined>(initial.pendingSkillRequest);
 const [prototypePlan,setPrototypePlan]=useState<{selection:Selection;form:string}|null>(null);
 const prototypeSkill=useRef<string|undefined>(undefined);
 const pendingSkillOperation=useRef<{operation:string;targetDraft?:Draft;targetLocation?:{messageIndex:number;draftIndex:number}}|null>(initial.pendingSkillRequest||null);
 const [saveToAt,setSaveToAt]=useState<number|null>(null),[choices,setChoices]=useState<{id:string;name:string}[]>([]),[choice,setChoice]=useState(''),[query,setQuery]=useState(''),[loadingChoices,setLoadingChoices]=useState(false);
 const importIds=useRef<Record<string,string>>({});
 async function openSaveTo(index:number,type:Draft['type']){
  setActionType(type);
  setSaveToAt(index);setChoice('');setQuery('');setChoices([]);setLoadingChoices(true);setError('');
  try{const result=await api<{projects:{id:string;name:string;role?:string}[]}>('/api/projects');setChoices(result.projects.filter(p=>p.role==='owner'||p.role==='editor'));}
  catch(e){setError(e instanceof Error?e.message:'读取需求失败');}finally{setLoadingChoices(false);}
 }
 async function importTo(){
  if(saveToAt===null||!choice||saveLock.current)return;
  const index=saveToAt,draft=messages[index].drafts?.find(d=>d.type===actionType);
  if(!draft)return;
  const target=choices.find(c=>c.id===choice);if(!target)return;
  const key=index+':'+choice;const requestId=importIds.current[key] ||= crypto.randomUUID();
  saveLock.current=true;setSaving(true);setError('');
  try{
   let revision:number|undefined;
   if(draft.type==='prd'){const current=await api<{document:{revision:number}}>(`/api/projects/${target.id}/documents/prd`);revision=current.document.revision;}
   const result=await api<{scopes:{id:string;title:string}[]}>(`/api/projects/${target.id}/${draft.type==='prd'?'xiaop-prd':'xiaop-prototype'}`,{method:'POST',body:JSON.stringify({content:draft.content,name:draft.name,requestId,revision})});
   setMessages(current=>current.map((m,i)=>i===index?{...m,savedTargets:[...(m.savedTargets||[]).filter(t=>t.id!==target.id),{...target,scopes:result.scopes.map(s=>s.title)}]}:m));
   setSaveToAt(null);setStatus(draft.type==='prd'?'PRD 已保存，其他章节已保留':'已加入新的影响范围，原有内容已保留');
  }catch(e){setError(e instanceof Error?e.message:'保存失败');}
  finally{saveLock.current=false;setSaving(false);}
 }
 const revisions=useRef<Record<string,number>>(initial.revisions),savedContents=useRef<Record<string,string>>(initial.savedContents);
 useEffect(()=>{if(project)setMessages(current=>anchorProjectCard({...initial,project,messages:current,savedContents:{...savedContents.current}}));},[project,messages,savedTypes]);
 const liveRun=useRef<{conversationId:string;runId:string}|null>(null);
 const [recovering,setRecovering]=useState(true);
 const controller=useRef<AbortController|null>(null),viewport=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null),scrollFollower=useRef<ReturnType<typeof createChatScrollFollower>|null>(null),saveLock=useRef(false);
 const inputRef=useRef<HTMLTextAreaElement>(null),formRef=useRef<HTMLElement>(null);
 const inputModeRef=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const close=(event:Event)=>{const menu=inputModeRef.current;if(!menu?.open)return;if(event instanceof KeyboardEvent?event.key==="Escape":!menu.contains(event.target as Node))menu.open=false;};document.addEventListener("pointerdown",close);document.addEventListener("keydown",close);return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",close);};},[]);
 useLayoutEffect(()=>{const field=inputRef.current;if(!field)return;field.style.height="auto";field.style.height=Math.min(220,Math.max(82,field.scrollHeight))+"px";},[input]);
 useEffect(()=>{if(!formMode)return;const frame=requestAnimationFrame(()=>{const form=formRef.current,parent=viewport.current;if(form&&parent)parent.scrollTop+=form.getBoundingClientRect().top-parent.getBoundingClientRect().top-12;});return()=>cancelAnimationFrame(frame);},[formMode]);
 useEffect(()=>{inputRef.current?.focus();const timer=setInterval(()=>{
  setMessages(current=>{const pruned=pruneHistory([{...initial,messages:current,updatedAt:Date.now(),savedContents:savedContents.current}])[0];if(pruned.messages.length===current.length)return current;savedContents.current=pruned.savedContents;setSavedTypes(Object.keys(pruned.savedContents));return pruned.messages;});
 },60_000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{onUpdate({...initial,composerDraft:{input,attachments},pendingSkillRequest,messages,project,closedResultKeys:closedFiles,revisions:{...revisions.current},savedContents:{...savedContents.current},updatedAt:Math.max(messages.at(-1)?.createdAt||initial.createdAt,pendingSkillRequest?.createdAt||0)});},[messages,project,savedTypes,closedFiles,pendingSkillRequest,input,attachments,onUpdate]);
 useEffect(()=>{
  const c=new AbortController();let loading=false;
  const refresh=()=>{if(loading||document.visibilityState==='hidden')return;loading=true;void api<{configured:boolean;message?:string;provider?:string;models?:{id:string;name:string}[];defaultModel?:string}>('/api/xiaop/status',{signal:c.signal}).then(r=>{setConfigured(r.configured);const available=visibleXiaopModels(r.models||[]);setModels(available);setModel(previous=>selectedXiaopModel(available,previous,r.defaultModel));setServiceMessage(r.message||'小P云端服务尚未配置，请联系管理员。');}).catch(()=>{if(!c.signal.aborted){setConfigured(false);setServiceMessage('暂时无法连接小P服务，请检查网络后重试。');}}).finally(()=>{loading=false;});};
  refresh();window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
  return()=>{c.abort();controller.current?.abort();window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[]);
 useLayoutEffect(()=>{
  if(!viewport.current||!content.current)return;
  const follower=createChatScrollFollower(viewport.current,content.current);scrollFollower.current=follower;
  return()=>{follower.destroy();scrollFollower.current=null;};
 },[]);
 useLayoutEffect(()=>{scrollFollower.current?.setPaused(Boolean(formMode));scrollFollower.current?.schedule();},[messages,status,project,formMode]);
 useEffect(()=>{
  const c=new AbortController();let alive=true;controller.current=c;
  void (async()=>{try{
   const context=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',signal:c.signal,body:JSON.stringify({clientId:initial.id,withProject:true})});
   if(context.project)setProject(context.project);
   const {run}=await api<{run:null|{run:string;state:string;metadata:{user:{role:'user';content:string};selection?:Selection;operation?:string;revisionDocumentId?:string;revisionTarget?:{messageIndex:number;draftIndex:number}}}}>('/api/xiaop/conversations/'+encodeURIComponent(context.id)+'/latest-run',{signal:c.signal});
   if(!alive||!run)return;
   const restoredMessages=liveMessages.current;
   const last=restoredMessages.at(-1),lastUser=[...restoredMessages].reverse().find(m=>m.role==='user');
   if(last?.streamRunId===run.run&&last.processState==='done')return;
   if(last?.processState==='done'&&!last.streamRunId&&run.state!=='running')return;
   if(lastUser&&lastUser.content!==run.metadata.user.content&&!last?.streamRunId)return;
   if(last?.streamRunId&&last.streamRunId!==run.run)return;
   const base=restoredMessages.length&&last?.role==='assistant'?restoredMessages.slice(0,-1):[...restoredMessages];
   if(!base.length||base.at(-1)?.role!=='user')base.push({...run.metadata.user,createdAt:Date.now()});
   const index=base.length;
   const placeholder:Message={role:'assistant',content:'',createdAt:last?.createdAt||Date.now(),streamRunId:run.run,resultDocumentId:run.metadata.revisionDocumentId||last?.resultDocumentId,processState:'running',processLabel:'正在恢复回复…',processSteps:['正在恢复回复'],retryInput:last?.retryInput||run.metadata.user.content,retrySelection:run.metadata.selection,retryForm:last?.retryForm,resultMode:run.metadata.selection?.mode};
   liveRun.current={conversationId:context.id,runId:run.run};setBusy(true);setMessages([...base,placeholder]);setStatus('正在恢复刷新前的回复…');
   await resumeXiaop(liveRun.current,c.signal,event=>{
    if(!alive)return;
    setMessages(current=>{
     let next=current.map((m,i)=>i===index?applyRecoveredXiaopEvent(m,event,run.metadata.selection,run.metadata.revisionDocumentId):m);
     if(event.type==='done'&&run.metadata.operation==='modify'&&run.metadata.revisionTarget&&run.metadata.revisionDocumentId)next=completeXiaopDocumentRevision(next,run.metadata.revisionTarget,index,run.metadata.revisionDocumentId);
     return next;
    });
    if(event.type==='prototype_saved'&&event.savedProject){setProject(event.savedProject.project);revisions.current.prototype=event.savedProject.revision;}
    if(event.type==='error')setError(event.message||'任务已中断，请重新生成');
    if(event.type==='done'||event.type==='error')setStatus('');
   });
  }catch(e){if(alive&&!c.signal.aborted){setError(e instanceof Error?e.message:'恢复回复失败，请重试');setMessages(current=>recoverInterruptedMessages(current));}}
  finally{if(alive){setRecovering(false);setBusy(false);setStatus('');if(controller.current===c)controller.current=null;}}
  })();
  return()=>{alive=false;c.abort();};
 },[]);
 const resumed=useRef(false),rolled=useRef(false),retryGuard=useRef(resume?.retried||false);
 const rolloverContext=(autoSend:boolean,selection?:Selection,form?:string,submitted?:{input:string;attachments:XiaopAttachment[]})=>{
  const request=submitted||{input,attachments};
  if(request.input.length>100000){setError('本次输入本身超过单条消息上限，请缩短输入后再发送。');return;}
  if(rolled.current){if(autoSend&&!busy)rolled.current=false;else return;}
  if(retryGuard.current&&autoSend){setError('新会话仍无法容纳本次内容，请缩小单份文档或输入范围。');return;}
  rolled.current=true;setBusy(true);
  void onRollover({...initial,messages:liveMessages.current,closedResultKeys:closedFiles,project,revisions:{...revisions.current},savedContents:{...savedContents.current}}, {...request,selection:selection||skillReference||undefined,form,autoSend,model,networkEnabled,retried:autoSend}).catch(e=>{setBusy(false);setError(e instanceof Error?e.message:'自动续接失败，请重试');});
 };
 useEffect(()=>{if(resume?.autoSend&&!resumed.current&&configured===true&&!recovering&&!busy&&!saving&&!uploading&&input.trim()){resumed.current=true;void send(resume.selection,resume.form).finally(()=>{retryGuard.current=false;});}},[configured,recovering,busy,saving,uploading,input]);
 useEffect(()=>{
  if(recovering||busy||stopping||saving||uploading||sending.current||formMode||pendingSkillRequest||error||configured!==true||queue.paused||!queue.items.length)return;
  const item=xiaopQueues.take(queueKey);if(item)void send(item.context.selection,item.context.form,false,item);
 },[queue,recovering,busy,stopping,saving,uploading,formMode,pendingSkillRequest,error,configured]);
 async function stopReply(){
  if(stopping)return;
  stopRequested.current=true;setStopping(true);xiaopQueues.update(queueKey,s=>({...s,paused:true}));
  const run=liveRun.current;controller.current?.abort();
  try{if(run){const result=await api<{ok:boolean;settling?:boolean}>('/api/xiaop/chat/stop',{method:'POST',body:JSON.stringify(run)});if(!result.ok)throw new Error('任务仍在停止中，请稍后再继续队列。');}}
  catch(error){setError(error instanceof Error?error.message:'停止状态尚未确认，请稍后重试。');}
  finally{setMessages(current=>current.map((m,i)=>i===current.length-1&&m.processState==='running'?finishXiaopThinking(m,'stopped'):m));setStopping(false);}
 }
 async function send(selection?:Selection,form?:string,retry=false,queued?:{text:string;context:QueueContext}){
  if(!retry&&!queued&&!form&&(busy||stopping||sending.current||queue.items.length||formMode||prototypePlan)){
   if(recovering||saving||uploading||!draftInput.current.trim())return;
   xiaopQueues.enqueue(queueKey,{id:crypto.randomUUID(),text:draftInput.current.trim(),context:{attachments:[...attachments],selection:selection||skillReference||undefined,form}});
   setInput('');setAttachments([]);return;
  }
  if(sending.current)return;
  stopRequested.current=false;sending.current=true;
  try{await performSend(selection,form,retry,queued);}finally{sending.current=false;setBusy(false);}
 }
 async function performSend(selection?:Selection,form?:string,retry=false,queued?:{text:string;context:QueueContext}){
  const failed=retry?messages.at(-1):undefined;
  const previousUser=retry?messages.at(-2):undefined;
  if(retry&&(!failed?.interrupted||previousUser?.role!=='user'))return;
  const requestMessages=retry?messages.slice(0,-2):messages;
  const requestInput=retry?retryInput(failed!,previousUser!):queued?.text??(form&&pendingSkillRequest?pendingSkillRequest.input:draftInput.current);
  const requestAttachments=retry?previousUser!.attachments||[]:queued?.context.attachments??(form&&pendingSkillRequest?pendingSkillRequest.attachments:attachments);
  if(recovering||busy||saving||uploading||!requestInput.trim())return;
  if(!retry&&measureXiaopContext([...historyContext,{role:'user',content:requestInput}]).exceeded){rolloverContext(true,selection,form,{input:requestInput,attachments:requestAttachments});return;}
  selection ||= retry?failed?.retrySelection:skillReference||undefined;
  const submittedInput=requestInput.trim(),submittedAttachments=requestAttachments;
  liveRun.current=null;const submittedAt=Date.now();
  const pendingUser:Message={role:'user',content:submittedInput,createdAt:submittedAt,attachments:submittedAttachments};
  const pendingAssistant:Message={role:'assistant',content:'',createdAt:submittedAt,retryInput:submittedInput,retrySelection:selection,retryForm:form,processState:'running',processLabel:'准备中…',processSteps:['准备中…']};
  setBusy(true);setMessages([...requestMessages,pendingUser,pendingAssistant]);if(!queued&&!form){setInput('');setAttachments([]);}scrollFollower.current?.resume();
  const pendingChoice=form?pendingSkillOperation.current:null;pendingSkillOperation.current=null;
  let newProjectName=form?pendingSkillRequest?.newProjectName:retry?failed?.newProjectName:undefined;
  let createNewProject=Boolean(form&&pendingSkillRequest?.createNewProject)||Boolean(retry&&failed?.createNewProject&&!failed.savedTargets?.length);
  let automaticWrites=false;let requestedDocuments:string[]|undefined;
  let operation=pendingChoice?.operation||'create',targetDraft:Draft|undefined=pendingChoice?.targetDraft,targetLocation:{messageIndex:number;draftIndex:number}|undefined=pendingChoice?.targetLocation;
  if(!form&&!flowNodeSkillKind(submittedInput)&&selection?.mode!=='data'){
   setBusy(true);setError('');setStatus('准备中…');
   const intentController=new AbortController();controller.current=intentController;
   try{
    const context=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',signal:intentController.signal,body:JSON.stringify({clientId:initial.id,withProject:true})});
    const currentProject=context.project||project;
    const drafts=requestMessages.flatMap((m,i)=>(m.drafts||[]).flatMap((d,j)=>currentProject&&d.savedProject&&d.savedProject.project.id!==currentProject.id?[]:[{id:i+':'+j,type:d.type,name:d.name,summary:d.content.replace(/<[^>]*>/g,' ').slice(0,600)}]));
    const intentRunId=crypto.randomUUID();liveRun.current={conversationId:context.id,runId:intentRunId};
    const intent=await api<{action:'chat'|'create'|'modify';mode:Mode;targetId:string;projectAction?:'current'|'new';newProjectName?:string;currentProject?:{id:string;name:string};reply?:string;formalProject?:boolean;requestedDocuments?:string[]}>('/api/xiaop/intent',{method:'POST',signal:intentController.signal,body:JSON.stringify({model,conversationId:context.id,runId:intentRunId,input:submittedInput,projectId:currentProject?.id,autoSavePrototype:true,attachmentIds:submittedAttachments.map(a=>a.id),drafts:drafts.slice(-100),history:xiaopContextMessages(requestMessages)})});
    if(intent.reply){setMessages(current=>current.map((m,i)=>i===current.length-1?{...finishXiaopThinking(m,'done'),content:intent.reply!}:m));setStatus('');return;}
    createNewProject=intent.projectAction==='new';newProjectName=intent.newProjectName;if(intent.currentProject&&!createNewProject)setProject(intent.currentProject);
    automaticWrites=Boolean(intent.formalProject&&project?.id);requestedDocuments=intent.requestedDocuments;
    operation=intent.action;if(intent.action==='chat')selection=undefined;
    if(intent.action==='create'&&intent.mode!=='chat'&&!selection)selection={mode:intent.mode,skillId:'auto',styleId:''};
    if(intent.action==='modify'){const [i,j]=intent.targetId.split(':').map(Number);targetDraft=requestMessages[i]?.drafts?.[j];targetLocation={messageIndex:i,draftIndex:j};if(!targetDraft&&!automaticWrites)throw new Error('待修改的草稿不存在');if(automaticWrites&&!targetDraft){selection=currentXiaopRevisionSkill(selection,intent.mode==='chat'?undefined:{mode:intent.mode,skillId:'auto',styleId:''});targetLocation=undefined;}else selection=currentXiaopRevisionSkill(selection,targetDraft?.selection);if(selection?.skillId==='system')selection={...selection,skillId:'auto'};}
   }catch(e){setMessages(current=>current.map((m,i)=>i===current.length-1?finishXiaopThinking(m,intentController.signal.aborted?'stopped':'error'):m));if(!intentController.signal.aborted){if(isXiaopContextError(e instanceof Error?e.message:e))rolloverContext(true,selection,form,{input:submittedInput,attachments:submittedAttachments});else setError(e instanceof Error?e.message:'意图识别失败');}setStatus('');return;}
   finally{setBusy(false);controller.current=null;}
  }
  if(createNewProject){operation='create';targetDraft=undefined;targetLocation=undefined;automaticWrites=false;}
  if(!form&&selection&&['analysis','document','prototype','review','data'].includes(selection.mode)&&selection.skillId==='system'){
   setBusy(true);
   try{const options=await api<{skills:{id:string;mode:string;name:string}[]}>('/api/xiaop/modes');if(stopRequested.current)return;const choices=options.skills.filter(s=>s.mode===selection!.mode);if(!choices.length)throw new Error('当前模式没有可用 Skill');pendingSkillOperation.current={operation,targetDraft,targetLocation};setPendingSkillRequest({input:submittedInput,attachments:submittedAttachments,mode:selection.mode as PendingSkillRequest['mode'],createNewProject,newProjectName,operation,targetDraft,targetLocation,createdAt:submittedAt});setMessages(requestMessages);setFormMode(selection.mode as Exclude<Mode,'chat'>);setBusy(false);setStatus('请选择本次生成使用的 Skill');return;}
   catch(e){setMessages(requestMessages);setInput(submittedInput);setAttachments(submittedAttachments);setBusy(false);setError(e instanceof Error?e.message:'Skill 读取失败');return;}
  }
  const revisionDocumentId=retry&&failed?.resultDocumentId?failed.resultDocumentId:createNewProject?crypto.randomUUID():targetDraft?.documentId||crypto.randomUUID();
  const feedbackText=submittedInput;const history=[...requestMessages,{role:'user' as const,content:submittedInput+(selection?'\n\n【引用 Skill：'+MODE_LABELS[selection.mode]+'】':'')+(form?'\n\n【'+MODE_LABELS[selection!.mode]+' · 提示表单】\n'+form:''),createdAt:submittedAt,attachments:submittedAttachments}];
  const contextMessages=xiaopContextMessages(history,targetDraft,{formalPrototype:!createNewProject&&operation==='modify'&&(targetDraft?.type==='prototype'||selection?.mode==='prototype')&&Boolean(project?.id||targetDraft?.savedProject?.project.id||targetDraft?.delivery?.projectId)});
  if(measureXiaopContext(contextMessages).exceeded){setBusy(false);rolloverContext(true,selection,form,{input:submittedInput,attachments:submittedAttachments});return;}
  setFormMode(null);setPendingSkillRequest(undefined);const c=new AbortController();const runId=crypto.randomUUID();controller.current=c;setMessages([...history,{role:'assistant',content:'',createdAt:submittedAt,streamRunId:runId,resultDocumentId:revisionDocumentId,resultMode:targetDraft?.type==='prototype'?'prototype':targetDraft?.type==='prd'?'document':selection?.mode,documentOperation:operation==='modify'?'modify':'create',retryInput:submittedInput,retrySelection:selection,retryForm:form,createNewProject,newProjectName,processState:'running',processSteps:['正在建立会话']}]);setSkillReference(null);setBusy(true);setError('');setStatus('小P正在思考…');scrollFollower.current?.resume();
  try{const context=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',body:JSON.stringify({clientId:initial.id,withProject:true})});liveRun.current={conversationId:context.id,runId};await streamXiaop({recoveryUser:history.at(-1),revisionDocumentId,revisionTarget:targetLocation,model,feedbackText,networkEnabled,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,attachmentIds:history.flatMap(m=>(m.attachments||[]).map(a=>a.id)).slice(-10),conversationId:context.id,runId,messages:contextMessages,projectId:createNewProject?undefined:context.project?.id||project?.id,autoSavePrototype:true,createNewProject,newProjectName,selection,operation,allowWrites:automaticWrites,requestedDocuments},c.signal,event=>{
   if(['progress','reasoning','tool','search_progress','draft','done','error'].includes(event.type))setMessages(current=>current.map((m,i)=>i===current.length-1?applyXiaopThinking(m,event):m));
   if(event.type==='progress'){const progress=parseXiaopProgress(event);if(progress)setStatus(xiaopProgressLabel(progress));}
   if(event.type==='delta'){setStatus('');setMessages(current=>current.map((m,i)=>i===current.length-1?{...m,processLabel:'正在输出回复',content:m.content+(event.text||'')}:m));}
   if(event.type==='draft' && ['requirements','prd','prototype','prd_review','news'].includes(event.documentType||'') && event.content){const draft:Draft={documentId:event.documentId||(!targetDraft||event.documentType===targetDraft.type?revisionDocumentId:crypto.randomUUID()),type:event.documentType as Draft['type'],layout:event.layout,name:event.name||'新需求',content:event.content,selection,...(event.delivery?{delivery:event.delivery}:{}),...(event.documentType==='news'&&event.newsReport?{newsReport:event.newsReport}:{})};setMessages(current=>current.map((m,i)=>i===current.length-1?{...m,drafts:[...(m.drafts||[]).filter(d=>d.type!==draft.type),draft]}:m));setStatus(draft.type==='news'?'新闻简报已生成，可在右侧查看原文链接':draft.type==='prd_review'?'评审报告已生成，可继续补充评审意见':'结果已生成，可继续调整或创建设计保存');}
   if(event.type==='prototype_saved'&&event.savedProject){setProject(event.savedProject.project);revisions.current.prototype=event.savedProject.revision;setMessages(current=>current.map((m,i)=>i===current.length-1?applyXiaopDeliveryEvent(m,event):m));setStatus('原型与影响范围已保存到「'+event.savedProject.project.name+'」');}
   if(event.type==='prototype_save_failed'){setMessages(current=>current.map((m,i)=>i===current.length-1?applyXiaopDeliveryEvent(m,event):m));setError('原型已生成，但自动保存未完成：'+event.message);}
   if(event.type==='learning')setStatus(event.message||'已更新学习记录');
   if(event.type==='search_progress'){setStatus(event.message||'正在检索');setMessages(current=>current.map((m,i)=>i===current.length-1?{...m,searchTraces:[...(m.searchTraces||[]),{stage:event.stage||'',query:event.query,provider:event.provider,message:event.message||''}].slice(-80)}:m));}
   if(event.type==='sources'&&event.sources)setMessages(current=>current.map((m,i)=>i===current.length-1?{...m,sources:[...(m.sources||[]),...event.sources!].filter((v,j,all)=>all.findIndex(x=>x.url===v.url)===j)}:m));
   if(event.type==='done'){setStatus('');if(operation==='modify'&&targetLocation)setMessages(current=>completeXiaopDocumentRevision(current,targetLocation!,history.length,revisionDocumentId));}
   if(event.type==='error'){setStatus('');if(isXiaopContextError(event.message)){rolloverContext(true,selection,form,{input:submittedInput,attachments:submittedAttachments});}else setError(event.message||'回复失败');}
   if(event.type==='tool'){const text=event.name==='query_pm_data'?'查询 PM Design 数据':event.name==='present_document'?'整理文档':event.name==='web_search'?'检索公开资料':event.name==='read_web'?'阅读网页':'读取文档';setStatus(event.status==='running'?`${text}…`:event.status==='error'?['web_search','read_web'].includes(event.name||'')?`${text}失败：${event.message||'请查看检索过程'}`:`${text}未通过校验，正在修正`:'');}
  });}catch(e){if(!c.signal.aborted){setStatus('');if(isXiaopContextError(e instanceof Error?e.message:e))rolloverContext(true,selection,form,{input:submittedInput,attachments:submittedAttachments});else setError(e instanceof Error?e.message:'连接失败');}else setStatus('已停止回复，已生成的草稿仍保留');}finally{if(controller.current===c){setMessages(current=>current.map((m,i)=>i===current.length-1&&m.processState==='running'?finishXiaopThinking(m,c.signal.aborted?'stopped':'error'):m));controller.current=null;setBusy(false);}}
 }
 async function retryPrototypeSave(index:number,draft:Draft){
  if(!draft.delivery||saveLock.current)return;saveLock.current=true;setSaving(true);setError('');
  try{const result=await api<PrototypeDeliveryResult>('/api/projects/xiaop-prototype-delivery',{method:'POST',body:JSON.stringify({...draft.delivery,content:draft.content})});if(!project||project.id===result.project.id)setProject(result.project);revisions.current.prototype=result.revision;setMessages(current=>current.map((m,i)=>i===index?applyXiaopDeliveryEvent(m,{type:'prototype_saved',savedProject:result}):m));setStatus('原型与影响范围已保存');}
  catch(error){setMessages(current=>current.map((m,i)=>i===index?applyXiaopDeliveryEvent(m,{type:'prototype_save_failed',documentId:draft.documentId,message:(error as Error).message}):m));setError((error as Error).message);}
  finally{saveLock.current=false;setSaving(false);}
 }
 async function save(index:number,createNew=false,type:Draft['type']|null=actionType){
  if(saveLock.current||busy||!messages[index]?.drafts?.length)return;
  if((createNew||!project)&&!name.trim()){setError('请填写需求名称');return;}
  const latest=new Map<Draft['type'],Draft>();for(const m of [messages[index]])for(const d of m.drafts||[])if(!type||d.type===type)latest.set(d.type,d);
  saveLock.current=true;setSaving(true);setError('');
  try{
   let target=createNew?null:project;
   if(!target){const created=await api<{id:string;name:string}>('/api/projects',{method:'POST',body:JSON.stringify({name:name.trim(),description:messages.find(m=>m.role==='user')?.content||name.trim()})});target={id:created.id,name:created.name};revisions.current={};savedContents.current={};setSavedTypes([]);setProject(target);setMessages(current=>current.map((m,i)=>i===index?{...m,savedTargets:[...(m.savedTargets||[]),{...target!,scopes:[]}]}:m));setCreateAt(null);}
   for(const type of ['requirements','prd','prototype'] as const){const draft=latest.get(type);if(!draft||savedContents.current[type]===draft.content)continue;
    setStatus(`正在保存${labels[type]}…`);
    if(revisions.current[type]===undefined){const current=await api<{document:{revision:number}}>(`/api/projects/${target.id}/documents/${type}`);revisions.current[type]=current.document.revision;}
    const result=await api<{document:{revision:number}}>(`/api/projects/${target.id}/documents/${type}`,{method:'PUT',body:JSON.stringify({content:draft.content,revision:revisions.current[type],...(type==='requirements'?{origin:'xiaop'}:{})})});
    revisions.current[type]=result.document.revision;savedContents.current[type]=draft.content;setSavedTypes(Object.keys(savedContents.current));
   }
   const savedTarget=target;setMessages(current=>attachXiaopSavedProject(current,index,savedTarget));
   requestAnimationFrame(()=>content.current?.querySelector(`[data-message-index="${index}"] .xiaop-project-card`)?.scrollIntoView({block:'nearest'}));
   setStatus(latest.size?'已保存，点击需求卡片进入工作台':'需求已创建，点击需求卡片进入工作台');
  }catch(e){setError(e instanceof Error?e.message:'保存失败，请重试');setStatus('保存未完成；已创建的需求和已保存文档会保留，可重试保存');}
  finally{saveLock.current=false;setSaving(false);}
 }
 async function loadNews(index:number,range:'today'|'3d'|'7d'){
  newsController.current?.abort();const c=new AbortController();newsController.current=c;
  setNewsLoad({index,range,loading:true,error:''});
  try{
   const report=await api<NewsReport>('/api/news/brief',{method:'POST',signal:c.signal,body:JSON.stringify({timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,...(range==='today'?{period:'today',hours:0}:{hours:range==='3d'?72:168})})});
   if(c.signal.aborted)return;
   const summary=`文章新闻：${range==='today'?'今日':range==='3d'?'近三天':'近一周'}，共 ${report.items.length} 篇。`;
   setMessages(current=>current.map((m,i)=>i===index?{...m,content:summary,processState:'done',drafts:(m.drafts||[]).map(d=>d.type==='news'?{...d,newsReport:report,content:summary+'\n\n'+report.items.map(a=>`${a.title} · ${a.source} · ${a.url}`).join('\n')}:d)}:m));
   setNewsLoad({index,range,loading:false,error:''});
  }catch(e){if(!c.signal.aborted)setNewsLoad({index,range,loading:false,error:e instanceof Error?e.message:'新闻加载失败，请重试'});}
  finally{if(newsController.current===c)newsController.current=null;}
 }
 async function suggestPrototypePlan(signal:AbortSignal):Promise<PrototypePagePlan>{
  const context=await api<{id:string;project?:{id:string;name:string}|null}>('/api/xiaop/conversations',{method:'POST',signal,body:JSON.stringify({clientId:initial.id,withProject:true})});
  const result=await api<{plan:PrototypePagePlan}>('/api/xiaop/prototype-page-plan',{method:'POST',signal,body:JSON.stringify({conversationId:context.id,runId:crypto.randomUUID(),model,brief:historyContext.map(m=>m.role+'：'+m.content).join('\n\n'),answers:pendingSkillRequest?.input||'',attachmentIds:pendingSkillRequest?.attachments.map(a=>a.id)||[]})});
  return result.plan;
 }
 function startWorkflowAction(mode:typeof XIAOP_QUICK_SKILLS[number]){
  setPrototypePlan(null);prototypeSkill.current=undefined;
  if(mode==='news'){openNews();return;}
  const text=xiaopWorkflowAction(mode,draftInput.current);
  setSkillReference(null);
  void send({mode,skillId:'system',styleId:''},undefined,false,{text,context:{attachments:[...attachments],selection:{mode,skillId:'system',styleId:''}}});
  setInput('');setAttachments([]);
 }
 function openNews(){
  let index=-1;messages.forEach((m,i)=>{if(m.drafts?.some(d=>d.type==='news'))index=i;});
  if(index<0){index=messages.length;setMessages(current=>[...current,{role:'assistant',content:'文章新闻已在右侧打开。',createdAt:Date.now(),drafts:[{documentId:crypto.randomUUID(),type:'news',name:'文章新闻简报',content:''}]}]);}
  if(messages[index])setClosedFiles(keys=>keys.filter(key=>key!==xiaopResultFileKey(messages[index],index,'news')));setResultIndex(index);setResultFileType('news');setResultsCollapsed(false);void loadNews(index,'today');
 }
 const allResults=useMemo(()=>xiaopResultEntries(messages),[messages]);
 const rawResultFiles=allResults.flatMap(r=>[
  ...xiaopDisplayDrafts(messages[r.index]).map(d=>({index:r.index,type:d.type,title:labels[d.type],name:d.name,key:xiaopResultFileKey(messages[r.index],r.index,d.type)})),
  ...(isXiaopDataResult(messages,r.index)?[{index:r.index,type:'data',title:'数据分析',name:'数据分析报告',key:xiaopResultFileKey(messages[r.index],r.index,'data')}]:[])
 ]);
 const allResultFiles=[...new Map(rawResultFiles.map(file=>[file.key,file])).values()];
 const resultFiles=allResultFiles.filter(file=>!closedFiles.includes(file.key));
 const results=allResults.filter(r=>resultFiles.some(file=>file.index===r.index));
 const knownResultKeys=useRef(new Set<string>());
 useEffect(()=>{
  const fresh=allResultFiles.filter(file=>!knownResultKeys.current.has(file.key)&&!closedFiles.includes(file.key));
  allResultFiles.forEach(file=>knownResultKeys.current.add(file.key));
  const newest=fresh.at(-1);if(newest){setResultIndex(newest.index);setResultFileType(newest.type);setResultsCollapsed(false);}
 },[messages,closedFiles]);
 const selectedResult=results.find(r=>r.index===resultIndex)||results.at(-1);
 const selectedFile=resultFiles.find(f=>f.index===selectedResult?.index&&f.type===resultFileType)||resultFiles.find(f=>f.index===selectedResult?.index);
 const selectFile=(file:typeof resultFiles[number])=>{setResultIndex(file.index);setResultFileType(file.type);setCreateAt(null);};
 const showResult=(index:number)=>{
  const message=messages[index];const keys=new Set(xiaopDisplayDrafts(message).map(d=>xiaopResultFileKey(message,index,d.type)));
  if(isXiaopDataResult(messages,index))keys.add(xiaopResultFileKey(message,index,'data'));
  setClosedFiles(current=>current.filter(key=>!keys.has(key)));
  const file=allResultFiles.find(file=>keys.has(file.key));if(file)selectFile(file);
  setResultsCollapsed(false);
 };
 const linkedProjects=useMemo(()=>xiaopLinkedProjects({messages,project},history),[messages,project,history]);
 const priorTranscript=useMemo(()=>xiaopPriorTranscript(initial,history),[initial,history]);
 useEffect(()=>{if(error)xiaopQueues.update(queueKey,s=>({...s,paused:true}));},[error]);
 const composerLocked=recovering||saving||uploading;
 const locked=recovering||busy||stopping||saving||uploading;
 return <WorkspaceShell items={appNavItems()}><main className={`od-main xiaop-page${!messages.length&&!formMode?' is-welcome':''}`}>
  <div className={`xiaop-workspace${results.length?' has-results':''}${resultsCollapsed?' results-collapsed':''}${resizing?' is-resizing':''}`} style={{'--xiaop-conversation-width':`${conversationWidth}%`} as CSSProperties}><section className="xiaop-conversation" aria-label="对话">
  <div className="xiaop-topbar"><WorkspacePageHeader title="小P" eyebrow="YOUR PRODUCT ASSISTANT" contained actions={<><XiaopLearningPanel/><button className="btn xiaop-icon-button" aria-label="删除当前对话" title="删除当前对话" disabled={locked} onClick={()=>void onDelete()}><XiaopActionIcon name="delete"/></button><button className="btn xiaop-icon-button" aria-label="新建对话" disabled={locked||messages.length===0} title={messages.length===0?'当前已是空白对话':'新建对话'} onClick={onNew}><XiaopActionIcon name="new"/></button>{selectedResult?<button className="btn xiaop-icon-button xiaop-results-toggle" aria-label={resultsCollapsed?'展开文件区':'收起文件区'} title={resultsCollapsed?'展开文件区':'收起文件区'} aria-expanded={!resultsCollapsed} aria-controls="xiaop-results-content" onClick={()=>setResultsCollapsed(v=>!v)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M15 4v16" stroke="currentColor" strokeWidth="1.6"/><path d={resultsCollapsed?'m11 9-3 3 3 3':'m8 9 3 3-3 3'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></button>:null}</>}/>
  <div className={`xiaop-context-meter${contextExceeded?' is-exceeded':contextUsage.nearLimit?' is-warning':''}`} tabIndex={0} aria-label={`上下文容量 ${contextUsage.percent}%${contextExceeded?'，已超限':''}`}>
   <span>上下文</span><span className="xiaop-context-track" role="progressbar" aria-label="对话容量" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,contextUsage.percent)} aria-valuetext={`${contextUsage.percent}%${contextExceeded?'，已超限':''}`}><i style={{width:`${Math.min(100,contextUsage.percent)}%`}}/></span><span>{contextExceeded&&contextUsage.percent<=100?'已超限':`${contextUsage.percent}%`}</span>
   <span className="xiaop-context-tooltip">对话容量：{contextUsage.characters.toLocaleString()} / 250,000 字符，{contextUsage.messageCount} / 60 条消息。按总长度、单条长度（上限 100,000 字符）和消息数中最高占比显示。包含草稿和当前输入；不含附件正文、系统提示和工具结果，非模型精确 token 用量。</span>
  </div></div>
  {contextExceeded?<div className="xiaop-context-warning is-exceeded" role="status">{input.length>100000?'本次输入超过单条消息上限，请缩短输入。':'上下文已超出上限，发送时将自动续接新会话。'}</div>:contextUsage.nearLimit?<div className="xiaop-context-warning" role="status">上下文容量接近上限；需要时会在发送后自动续接新会话。</div>:null}
  <nav className="xiaop-history-rail" aria-label="本机对话历史">{history.map((c,i)=>{
   const title=xiaopWorkflowFormLabel(xiaopConversationTitle(c,history));
   return <button key={c.id} className={c.id===initial.id?'is-active':''} disabled={locked} aria-current={c.id===initial.id?'page':undefined} aria-label={title} title={title} onClick={()=>onSelect(c.id)}>
    <span className="xiaop-history-mark" aria-hidden="true"/>
    <span className="xiaop-history-tooltip"><strong>{title}</strong><small>{new Date(c.createdAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})} · 对话 {history.length-i}</small></span>
   </button>;
  })}</nav>
  {linkedProjects.length?<nav className="xiaop-linked-projects" aria-label="关联需求"><span>关联需求</span>{linkedProjects.map(target=><Link key={target.id} className="xiaop-linked-project" to={`/projects/${target.id}/prototype-studio`} title="进入原型 / PRD 工作台"><span aria-hidden="true">需</span><strong>{target.name}</strong><span aria-hidden="true">↗</span></Link>)}</nav>:null}
  {storageError?<p role="alert">{storageError}</p>:null}
  <div className={`xiaop-messages${!messages.length&&!formMode?' is-empty':''}`} ref={viewport}>
   <div className="xiaop-message-content" ref={content}>
   {priorTranscript.length>0&&<details className="xiaop-prior-transcript" open><summary>前序对话 · {priorTranscript.length} 条消息<span>仅供查看，不占当前上下文</span></summary>{priorTranscript.map((m,i)=><article className={`xiaop-message is-${m.role}`} key={i}><strong>{m.role==='user'?'你':'小P'}</strong>{m.content&&<MarkdownView>{m.role==='assistant'&&(m.resultMode==='prototype'||m.drafts?.some(d=>d.type==='prototype'))?prototypeChatText(m.content):m.content}</MarkdownView>}{m.attachments?.length?<p className="meta">附件：{m.attachments.map(a=>a.name).join('、')}</p>:null}</article>)}</details>}
   {!messages.length&&!formMode?<div className="xiaop-welcome"><div className="xiaop-avatar" aria-hidden="true">P<span className="xiaop-avatar-spark">✦</span></div><h2>你好，我是小P</h2><p>从一个想法，到清晰的产品方案。</p><p className="xiaop-welcome-hint">选择一个 Skill，开始你的产品工作。</p></div>:messages.map((m,i)=><article className={`xiaop-message is-${m.role}`} data-message-index={i} hidden={m.hiddenInChat||m.excludeFromContext} key={i}><strong>{m.role==='user'?'你':'小P'}</strong>{m.role==='assistant'?<XiaopThinking message={m} running={busy&&i===messages.length-1}/>:null}{isXiaopDataResult(messages,i)?<p>数据分析{m.processState==='running'?'正在生成，':'已整理至右侧成果区，'}可在右侧查看报告。</p>:m.content&&!xiaopInlineGeneration(m,busy&&i===messages.length-1)?<XiaopMessageText message={m}/>:!m.drafts?.length&&!m.processState?<span className="meta">{busy&&i===messages.length-1?'正在生成…':'本次回复没有生成正文，请查看提示后重试。'}</span>:null}
    {m.interrupted&&!hasXiaopSaveFailure(m)?<div className="xiaop-interrupted" role="status"><p>连接已中断，已收到的内容已保留。可重新生成本次回复。</p>{i===messages.length-1&&messages[i-1]?.role==='user'?<button type="button" className="btn" disabled={locked||configured!==true} onClick={()=>void send(m.retrySelection,m.retryForm,true)}>重新生成</button>:null}</div>:null}
    {m.attachments?.length?<div className="xiaop-attachments">{m.attachments.map(a=><span key={a.id}>{a.name}<small>{a.notice}</small></span>)}</div>:null}
    {m.searchTraces?.length?<details className="xiaop-search-traces"><summary>检索过程 · {m.searchTraces.filter(t=>t.stage==='search').length} 组查询</summary><ol>{m.searchTraces.map((trace,k)=><li key={k}>{trace.provider?<strong>{trace.provider} · </strong>:null}{trace.message}{trace.query?<code>{trace.query}</code>:null}</li>)}</ol></details>:null}
    {m.sources?.length?<details className="xiaop-sources"><summary>参考来源 · {m.sources.length} 篇</summary><ol className="xiaop-source-list" aria-label="联网来源">{m.sources.map((source,j)=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">[{source.sourceId||j+1}] {source.title}</a>{source.publishedAt?<small>{source.verification==='article-read'?'日期参考':'搜索时间参考'}：{formatXiaopSourceDate(source.publishedAt)}</small>:null}<small>{source.note||'搜索来源'}</small></li>)}</ol></details>:null}
    {m.drafts?.length||isXiaopDataResult(messages,i)?<button className="btn xiaop-result-link" onClick={()=>showResult(i)}>查看右侧成果 · {m.drafts?.map(d=>labels[d.type]).join('、')||'数据分析'}</button>:null}
   {m.savedTargets?.map(t=><XiaopProjectCard key={t.id} project={t} pages={t.scopes} disabled={saving}/>)}
   {project&&m.projectCard?<XiaopProjectCard project={project} disabled={saving} status={savedTypes.length?`已保存：${savedTypes.map(t=>labels[t as Draft['type']]).join('、')}`:(saving?'需求已创建，正在保存结果':'需求已创建，尚未保存文档')}/>:null}

   </article>)}
   {status&&!busy?<p className="meta" role="status">{xiaopPublicStatus(status)}</p>:null}

   {formMode?<article ref={formRef} className="xiaop-message is-assistant xiaop-form-message"><strong>小P</strong><p className="xiaop-form-request">{xiaopWorkflowFormLabel(pendingSkillRequest?.input||input)}</p><XiaopModeForm key={formMode} initialSkillId={formMode==='prototype'?prototypeSkill.current:undefined} mode={formMode} busy={locked} onClose={()=>{if(!draftInput.current.trim()&&pendingSkillRequest){setInput(xiaopWorkflowDraft(pendingSkillRequest.input));setAttachments(pendingSkillRequest.attachments);}pendingSkillOperation.current=null;setPendingSkillRequest(undefined);setFormMode(null);inputRef.current?.focus();}} onConfirm={(selection,form)=>void send(selection,form)}/></article>:null}
   {prototypePlan&&pendingSkillRequest?<article className="xiaop-message is-assistant xiaop-form-message"><strong>小P</strong><PrototypePagePlanDialog inline open projectId={project?.id||''} agent="xiaop" model={model} brief={historyContext.map(m=>m.content).join('\n\n')} answers={pendingSkillRequest.input} attachmentIds={pendingSkillRequest.attachments.map(a=>a.id)} initial={null} onSuggest={suggestPrototypePlan} onClose={()=>{setPrototypePlan(null);setFormMode('prototype');}} onConfirm={plan=>{const request=pendingSkillRequest,confirmed=prototypePlan;setPrototypePlan(null);void send(confirmed.selection,confirmed.form,false,{text:request.input+'\n'+formatPrototypePagePlan(plan),context:{attachments:request.attachments,selection:confirmed.selection,form:confirmed.form}});}}/></article>:null}
   </div>
  </div>
  <div className="xiaop-composer">

   <XiaopMessageQueue items={queue.items} paused={queue.paused} onToggle={()=>{setError('');xiaopQueues.update(queueKey,s=>({...s,paused:!s.paused}));}} onEdit={(id,text)=>xiaopQueues.edit(queueKey,id,text)} onMove={(id,offset)=>xiaopQueues.move(queueKey,id,offset)} onRemove={id=>xiaopQueues.remove(queueKey,id)}/>
   <div className="xiaop-skill-shortcuts" aria-label="选择 Skill">{XIAOP_QUICK_SKILLS.map(mode=><button type="button" key={mode} disabled={locked} aria-pressed={formMode===mode} onClick={()=>startWorkflowAction(mode)}><XiaopActionIcon name={mode}/>{mode in XIAOP_DOCUMENT_ACTIONS?XIAOP_DOCUMENT_ACTIONS[mode as keyof typeof XIAOP_DOCUMENT_ACTIONS].label:MODE_LABELS[mode]}</button>)}</div>{configured===false&&skillReference?.mode!=='news'?<p role="alert">{xiaopPublicError(serviceMessage)}</p>:null}{error?<p role="alert">{xiaopPublicError(error)}</p>:null}
   <div className="xiaop-composer-frame"><XiaopAttachmentInput conversation={initial.id} items={attachments} onChange={setAttachments} disabled={locked} onBusy={setUploading}
    toolbarStart={<details ref={inputModeRef} className="xiaop-input-mode">
     <summary aria-label={networkEnabled?'联网思考已开启，选择思考方式':'联网思考已关闭，选择思考方式'} title="思考方式" tabIndex={locked?-1:0} aria-disabled={locked} onClick={e=>{if(locked)e.preventDefault();}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 4 7v6c0 4 8 8 8 8s8-4 8-8V7l-8-4Z" stroke="currentColor" strokeWidth="1.5"/><path d="M8 10h8M8 14h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg><svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></summary>
     <div className="xiaop-input-mode-menu" role="group" aria-label="思考方式">{[{value:true,label:'联网思考',hint:'结合公开资料回答'},{value:false,label:'普通对话',hint:'使用当前对话与附件'}].map(option=><button type="button" key={option.label} disabled={locked} aria-pressed={networkEnabled===option.value} onClick={e=>{setNetworkEnabled(option.value);e.currentTarget.closest('details')?.removeAttribute('open');}}><span><strong>{option.label}</strong><small>{option.hint}</small></span><span aria-hidden="true">{networkEnabled===option.value?'✓':''}</span></button>)}</div>
    </details>}
    toolbarModel={<label className="xiaop-model-select"><select aria-label="小P模型" title="切换本次对话使用的模型" value={models.length?model:""} disabled={locked||!models.length} onChange={e=>setModel(e.target.value)}>{models.length?models.map(m=><option key={m.id} value={m.id}>{xiaopPublicModelName(m.name)}</option>):<option value="">{configured===null?"正在读取模型…":configured===false?"模型暂不可用":"小P"}</option>}</select><svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></label>}
    toolbarEnd={<>{busy?<button type="button" className="btn xiaop-stop" aria-label="停止回复" title="停止回复" disabled={stopping} onClick={()=>void stopReply()}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="4" fill="currentColor"/></svg></button>:null}<button className="btn btn-primary xiaop-send" aria-label={busy?"加入排队":"发送消息"} title={busy?"加入排队":"发送消息"} disabled={composerLocked||!input.trim()||(configured!==true&&skillReference?.mode!=='news')} onClick={()=>void send()}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></button></>}>
    {skillReference?<XiaopSkillReference key={skillReference.mode} value={skillReference} onChange={setSkillReference} disabled={locked}/>:null}
    <textarea ref={inputRef} aria-label="发送给小P" aria-describedby="xiaop-input-hint" placeholder="描述你的想法，或继续完善当前方案…" defaultValue={input} disabled={composerLocked} onChange={e=>{const field=e.currentTarget;draftInput.current=field.value;field.style.height='auto';field.style.height=Math.min(220,Math.max(82,field.scrollHeight))+'px';clearTimeout(inputTimer.current);inputTimer.current=setTimeout(()=>setInputState(draftInput.current),150);}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send();}}}/>
   </XiaopAttachmentInput></div>
   <p id="xiaop-input-hint" className="xiaop-input-hint">Enter 发送，回复中加入排队 · Shift + Enter 换行</p>

  </div>
 </section>
 {selectedResult&&!resultsCollapsed?<XiaopSplitHandle value={conversationWidth} onChange={setConversationWidth} onDragging={setResizing}/>:null}
 {selectedResult?<aside className={`xiaop-results${resultsCollapsed?' is-collapsed':''}`} aria-label="生成成果">
  <header className="xiaop-results-header xiaop-file-tabs" role="tablist" aria-label="生成的文件">{resultFiles.map((file,index)=><div className="xiaop-file-tab" role="presentation" key={file.key}><button type="button" role="tab" id={`xiaop-file-${file.key}`} key={file.key} aria-selected={selectedFile?.key===file.key} aria-controls="xiaop-results-content" tabIndex={selectedFile?.key===file.key?0:-1} title={`${file.name}-${file.title} · 第 ${file.index+1} 条消息`} onClick={()=>selectFile(file)} onKeyDown={e=>{const next=e.key==='ArrowRight'?(index+1)%resultFiles.length:e.key==='ArrowLeft'?(index-1+resultFiles.length)%resultFiles.length:e.key==='Home'?0:e.key==='End'?resultFiles.length-1:-1;if(next<0)return;e.preventDefault();selectFile(resultFiles[next]);document.getElementById(`xiaop-file-${resultFiles[next].key}`)?.focus();}}>{file.name}-{file.title}{resultFiles.filter(f=>f.type===file.type).length>1?<small>{resultFiles.filter(f=>f.type===file.type).findIndex(f=>f.key===file.key)+1}</small>:null}</button><button type="button" className="xiaop-file-close" aria-label={`关闭 ${file.name}-${file.title}`} title="关闭文件标签" onClick={()=>{if(selectedFile?.key===file.key){const next=resultFiles[index+1]||resultFiles[index-1];if(next)selectFile(next);}setClosedFiles(keys=>keys.includes(file.key)?keys:[...keys,file.key]);}}>×</button></div>)}</header>
  <div id="xiaop-results-content" role="tabpanel" aria-labelledby={selectedFile?`xiaop-file-${selectedFile.key}`:undefined} hidden={resultsCollapsed} className="xiaop-results-body" key={selectedFile?.key}>

  {(()=>{const i=selectedResult.index,m=messages[i];return <>
    {xiaopDisplayDrafts(m).filter(d=>d.type===selectedFile?.type).map(d=><section className={`xiaop-draft${d.pending?' is-pending':''}`} key={d.type}>{d.type!=='news'?<header><strong>{labels[d.type]}</strong><span>{d.name}</span>
     {d.type==='prototype'&&d.delivery?<div className="xiaop-draft-actions">{d.savedProject?<><span>已保存到「{d.savedProject.project.name}」</span><Link className="btn" to={`/projects/${d.savedProject.project.id}/prototype-studio`}>进入项目</Link></>:d.saveError?<><span role="alert">自动保存未完成</span><button className="btn btn-primary" disabled={locked} onClick={()=>void retryPrototypeSave(i,d)}>重试保存</button></>:<span role="status">正在自动保存项目与影响范围…</span>}</div>:d.type!=='prd_review'&&!d.pending?<div className="xiaop-draft-actions">
      {createAt===i&&actionType===d.type?<form onSubmit={e=>{e.preventDefault();void save(i,true,d.type);}}><label>需求名称<input aria-label="需求名称" maxLength={100} value={name} onChange={e=>setName(e.target.value)} disabled={locked}/></label><button className="btn btn-primary" disabled={locked||!name.trim()}>创建并保存</button><button type="button" className="btn" disabled={saving} onClick={()=>setCreateAt(null)}>取消</button></form>:<>
       <button className="btn btn-primary" disabled={locked} onClick={()=>{setName(d.name||'新需求');setActionType(d.type);setCreateAt(i);}}>创建设计</button>
       {d.type==='prototype'||d.type==='prd'?<button className="btn" disabled={locked} onClick={()=>void openSaveTo(i,d.type)}>保存至</button>:project?<button className="btn" disabled={locked} onClick={()=>void save(i,false,d.type)}>保存到「{project.name}」</button>:null}
      </>}
     </div>:null}
    </header>:null}{d.pending?<XiaopDocumentPending type={d.type} operation={m.documentOperation} state={m.processState} running={busy&&i===messages.length-1}/>:d.type==='prototype'?<XiaopSavedPrototype draft={d}/>:d.type==='news'?<XiaopNewsReport draft={d} loading={newsLoad?.index===i&&newsLoad.loading} error={newsLoad?.index===i?newsLoad.error:undefined} range={newsLoad?.index===i?newsLoad.range:undefined} onRangeChange={range=>void loadNews(i,range)}/>:<MarkdownView>{d.content}</MarkdownView>}</section>)}
   {selectedFile?.type==='data'&&isXiaopDataResult(messages,i)?<section className="xiaop-draft"><header><strong>数据分析</strong></header><MarkdownView>{m.content.startsWith('已自动续接新会话。保留文档页签')?'已续接到新会话。前序消息可在上方查看，文档仍保留在右侧成果区。':m.role==='assistant'?formatXiaopAnswer(m.content,m.sources):m.content}</MarkdownView>{m.sources?.length?<div className="xiaop-source-list">{m.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>)}</div>:null}</section>:null}
  </>;})()}
  {status&&!busy?<p className="meta" role="status">{xiaopPublicStatus(status)}</p>:null}{error?<p role="alert">{xiaopPublicError(error)}</p>:null}
  </div>
 </aside>:null}
 </div>
 {saveToAt!==null?<div className="xiaop-save-overlay" onClick={()=>{if(!saving)setSaveToAt(null);}}><section className="xiaop-save-dialog" role="dialog" aria-modal="true" aria-labelledby="xiaop-save-title" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape'&&!saving)setSaveToAt(null);}}><h2 id="xiaop-save-title">保存至已有需求</h2><p>{actionType==='prototype'?'将原型加入新的影响范围，保留原有内容。':'按对应章节保存 PRD，同名章节更新，其他章节保留。'}</p><label>查询需求<input autoFocus type="search" placeholder="输入需求名称查询" value={query} disabled={saving} onChange={e=>{setQuery(e.target.value);setChoice('');}}/></label>{loadingChoices?<p role="status">正在加载需求…</p>:<div className="xiaop-project-options" role="radiogroup" aria-label="选择需求">{choices.filter(c=>c.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).map(c=><label key={c.id} className={choice===c.id?'is-selected':''}><input type="radio" name="xiaop-project-choice" value={c.id} checked={choice===c.id} disabled={saving} onChange={()=>setChoice(c.id)}/><span>{c.name}</span></label>)}{!choices.some(c=>c.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))?<p>{choices.length?'没有匹配的需求，请换个关键词。':'暂无可选择的需求，可先创建设计。'}</p>:null}</div>}{error?<p role="alert">{xiaopPublicError(error)}</p>:null}<footer><button className="btn" disabled={saving} onClick={()=>setSaveToAt(null)}>取消</button><button className="btn btn-primary" disabled={saving||loadingChoices||!choice} onClick={()=>void importTo()}>{saving?'正在保存…':'保存'}</button></footer></section></div>:null}

 </main></WorkspaceShell>;
}
