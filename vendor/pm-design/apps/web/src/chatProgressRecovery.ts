import type {CanvasRun} from '../../shared/prototypeCanvas';
import {MAX_PROGRESSIVE_PREVIEW_BYTES,type PrototypeProgressivePreview} from '../../shared/prototypeProgressivePreview';
import {pendingSkillSelection} from '../../shared/pendingSkillSelection';
import {appendNativeOutput} from '../../shared/nativeOutput';
import type {ChatContextReport} from '../../shared/chatContextBudget';
import type {ChatLiveSnapshot} from './chatLiveSession';
import {mergeChatToolCall} from './chatToolProgress';
import {nextAgentActivityPhase} from './agentActivityPhase';
import {parseLogicEvent} from './agentLogic';
/** Keep the optimistic first message during initial thread discovery and effect
 * replay. Actual thread changes still clear the previous thread's content. */
export function initialThreadMessages<T>(previousKey:string|null,nextKey:string,messages:T[]):T[]{
 return previousKey===null||previousKey===nextKey?messages:[];
}
/** Persisted events must restore the same progress fields as live SSE. */
export function replayChatProgress(previous:ChatLiveSnapshot|null|undefined,event:Record<string,unknown>):Partial<ChatLiveSnapshot>{
 const patch:Partial<ChatLiveSnapshot>={};
 if(event.type==='prototype_canvas'&&event.runId===previous?.runId&&previous?.busy&&event.canvas){patch.prototypeCanvas=event.canvas as CanvasRun;patch.generatingDoc='prototype';patch.deferPreviewDocs=[...new Set([...(previous.deferPreviewDocs||[]),'prototype' as const])];}

 if(event.type==='prototype_preview'&&previous?.busy&&!previous.prototypePreviewCommitted&&typeof event.html==='string'&&event.html.length<=MAX_PROGRESSIVE_PREVIEW_BYTES&&event.runId===previous.runId&&Number(event.sequence||0)>Number(previous.prototypePreview?.sequence||0)){
  patch.prototypePreview={html:event.html,runId:String(event.runId),baseRevision:Number(event.baseRevision||0),scopeId:String(event.scopeId||''),scopeTitle:String(event.scopeTitle||''),surfaceId:String(event.surfaceId||''),sequence:Number(event.sequence)} satisfies PrototypeProgressivePreview;
  patch.generatingDoc='prototype';patch.deferPreviewDocs=[...new Set([...(previous.deferPreviewDocs||[]),'prototype' as const])];
 }
 if(event.type==='document_saved'&&event.docType==='prototype')patch.prototypePreviewCommitted=true;
 if(event.type==='stream_reset'||['end','error','cancelled','delivery_failed'].includes(String(event.type))||(event.type==='document_saved'&&event.docType==='prototype'))patch.prototypePreview=null;

 // Older servers omit the form anchor. Bind only the current run's reply;
 // later discussion must never move a previous task's form.
 if(event.type==='assistant_message'&&event.id&&previous?.pendingSkillSelection?.id&&previous.pendingSkillSelection.id===previous.runId)patch.pendingSkillSelection={...previous.pendingSkillSelection,anchorMessageId:String(event.id)};
 if(event.type==='skill_selection_required')patch.pendingSkillSelection=pendingSkillSelection({...event,runId:event.runId||previous?.runId,anchorMessageId:event.anchorMessageId||previous?.localUserMsg?.id,agent:event.agent||previous?.agentId||''});
 if(event.type==='document_task'){
  patch.nativeOutput=false;patch.nativeEvents=[];patch.agentPhase='thinking';patch.pendingAction=String(event.message||'文档正在生成中…');patch.statusText=patch.pendingAction;
  if(['requirements','prd','prototype'].includes(String(event.docType))){patch.generatingDoc=event.docType as 'requirements'|'prd'|'prototype';patch.deferPreviewDocs=[...new Set([...(previous?.deferPreviewDocs||[]),patch.generatingDoc])];}
 }
 if(event.type==='document_saved'&&event.docType===previous?.generatingDoc)patch.generatingDoc=null;
 if(['end','error','cancelled'].includes(String(event.type)))patch.generatingDoc=null;

 if(event.type==='native_stream_started'){patch.nativeOutput=true;patch.nativeEvents=[];}
 if(event.type==='native_event'){patch.nativeOutput=true;patch.nativeEvents=appendNativeOutput(previous?.nativeEvents||[],event.event);}
 const phase=nextAgentActivityPhase(previous?.agentPhase,event);if(phase)patch.agentPhase=phase;
 if(event.type==='context_usage'&&event.usage&&typeof event.usage==='object')patch.contextUsage=event.usage as ChatContextReport;
 const timestamp=Date.parse(String(event.createdAt||''));
 if(event.type==='run_started'&&Number.isFinite(timestamp))patch.thinkStartedAt=timestamp;
 if(event.type==='agent'&&typeof event.agent==='string')patch.agentId=event.agent;
 if(event.type==='tool'){patch.toolCalls=mergeChatToolCall(previous?.toolCalls||[],event.tool,Number.isFinite(timestamp)?timestamp:Date.now());patch.statusText='';}
 if(event.type==='status'&&event.phase!=='cancelled')patch.statusText=String(event.message||'处理中…');
 if(event.type==='thinking')patch.thinking=((previous?.thinking||'')+String(event.text||'')).slice(-24000);
 if(event.type==='agent_message')patch.agentMessages=((previous?.agentMessages||'')+String(event.text||'')).slice(-24000);
 if(event.type==='logic'){const parsed=parseLogicEvent(event);if(parsed){patch.logicTitle=parsed.title;patch.logicSteps=parsed.steps;}}
 return patch;
}
