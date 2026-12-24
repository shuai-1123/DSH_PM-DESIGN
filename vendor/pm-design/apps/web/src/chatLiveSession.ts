import {canvasGenerationProgress} from './canvasGenerationProgress';
import type {CanvasRun} from '../../shared/prototypeCanvas';
import type {PrototypeProgressivePreview} from '../../shared/prototypeProgressivePreview';
import type {PendingSkillSelection} from '../../shared/pendingSkillSelection';
import type {NativeOutputEvent} from '../../shared/nativeOutput';
import type {ChatContextReport} from '../../shared/chatContextBudget';
import type {ChatToolCall} from './chatToolProgress';
/**
 * 按项目挂起的对话实时状态。
 * 切换项目 / 离开对话页时只摘掉 UI 订阅，不中断后端 SSE 与思考过程；
 * 回到同一项目时重新订阅即可继续看到步骤与流式输出。
 */
import type { LogicStep } from "./agentLogic";
import { createCoalescedUpdate } from "./coalescedUpdate";

export type ChatLiveMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type ChatLiveSnapshot = {
  prototypeCanvas?:CanvasRun|null;
  prototypePreview?:PrototypeProgressivePreview|null;
  prototypePreviewCommitted?:boolean;
  pendingSkillSelection?:PendingSkillSelection|null;
  generatingDoc?: "requirements"|"prd"|"prototype"|null;
  nativeOutput?:boolean;
  nativeEvents?:NativeOutputEvent[];
  contextUsage?: ChatContextReport;
  agentMessages?: string;
  agentPhase?: "preparing"|"thinking"|"reconnecting"|"recovered";
  toolCalls:ChatToolCall[];
  elapsedMs?: number;
  busy: boolean;
  streaming: string;
  /** Hermes 思考过程（不进落库正文） */
  thinking: string;
  statusText: string;
  logicSteps: LogicStep[];
  logicTitle: string;
  pendingAction: string | null;
  /**
   * 本轮由服务端外科合并的文档类型：流式 / applyParsed 勿用未合并 artifact 刷预览。
   */
  deferPreviewDocs: Array<"requirements" | "prd" | "prototype">;
  imageOcrActive: boolean;
  ocrProgress: number;
  error: string;
  thinkStartedAt: number | null;
  agentId: string | null;
  /** 当前服务端回合 ID；停止时用于精确取消，避免误杀后续回合。 */
  runId: string | null;
  localUserMsg: ChatLiveMsg | null;
  pendingAssistant: ChatLiveMsg | null;
  genId: number;
};

type LiveSession = ChatLiveSnapshot & {
  streamNotify?: ReturnType<typeof createCoalescedUpdate>;
  abort: AbortController | null;
  cancelled: boolean;
  listeners: Set<(snap: ChatLiveSnapshot) => void>;
};

const sessions = new Map<string, LiveSession>();

function toSnapshot(s: LiveSession): ChatLiveSnapshot {
  return {
    prototypeCanvas:s.prototypeCanvas,prototypePreview:s.prototypePreview,prototypePreviewCommitted:s.prototypePreviewCommitted,
    nativeOutput:s.nativeOutput,nativeEvents:s.nativeEvents,
    contextUsage:s.contextUsage,
    agentMessages:s.agentMessages,
    agentPhase:s.agentPhase,
    toolCalls:s.toolCalls,
    elapsedMs:s.elapsedMs,
    busy: s.busy,
    streaming: s.streaming,
    thinking: s.thinking,
    statusText: s.statusText,
    logicSteps: s.logicSteps,
    logicTitle: s.logicTitle,
    pendingAction: s.pendingAction,
    generatingDoc:s.generatingDoc,
    pendingSkillSelection:s.pendingSkillSelection,
    deferPreviewDocs: [...s.deferPreviewDocs],
    imageOcrActive: s.imageOcrActive,
    ocrProgress: s.ocrProgress,
    error: s.error,
    thinkStartedAt: s.thinkStartedAt,
    agentId: s.agentId,
    runId: s.runId,
    localUserMsg: s.localUserMsg,
    pendingAssistant: s.pendingAssistant,
    genId: s.genId,
  };
}

function ensure(projectId: string): LiveSession {
  const id = String(projectId || "").trim();
  let s = sessions.get(id);
  if (s) return s;
  s = {
    toolCalls:[],
    busy: false,
    streaming: "",
    thinking: "",
    statusText: "",
    logicSteps: [],
    logicTitle: "处理步骤",
    pendingAction: null,
    deferPreviewDocs: [],
    imageOcrActive: false,
    ocrProgress: 0,
    error: "",
    thinkStartedAt: null,
    agentId: null,
    runId: null,
    localUserMsg: null,
    pendingAssistant: null,
    genId: 0,
    abort: null,
    cancelled: false,
    listeners: new Set(),
  };
  sessions.set(id, s);
  return s;
}

function notify(s: LiveSession) {
  s.streamNotify?.cancel();
  const snap = toSnapshot(s);
  for (const cb of [...s.listeners]) {
    try {
      cb(snap);
    } catch {
      /* ignore */
    }
  }
}

export function getChatLive(projectId: string): ChatLiveSnapshot | null {
  const id = String(projectId || "").trim();
  if (!id) return null;
  const s = sessions.get(id);
  return s ? toSnapshot(s) : null;
}

export function isChatLiveBusy(projectId: string): boolean {
  return Boolean(getChatLive(projectId)?.busy);
}

export function isChatLiveCurrent(projectId: string, genId: number): boolean {
  const s = sessions.get(String(projectId || "").trim());
  return Boolean(s && s.genId === genId && !s.cancelled);
}

export function isChatLiveUiAttached(projectId: string): boolean {
  const s = sessions.get(String(projectId || "").trim());
  return Boolean(s && s.listeners.size > 0);
}

/** 订阅某一项目的实时态；切走时 unsubscribe 即可，不会停掉生成 */
export function subscribeChatLive(
  projectId: string,
  cb: (snap: ChatLiveSnapshot) => void,
): () => void {
  const s = ensure(projectId);
  s.listeners.add(cb);
  cb(toSnapshot(s));
  return () => {
    s.listeners.delete(cb);
  };
}

/** 开始新一轮发送；会使同项目上一轮 gen 失效 */
export function beginChatLive(
  projectId: string,
  ac: AbortController,
): number {
  const s = ensure(projectId);
  s.genId += 1;
  s.abort = ac;
  s.cancelled = false;
  s.nativeOutput=false;s.nativeEvents=[];
  s.pendingSkillSelection=null;
  s.runId = null;
  s.toolCalls=[];
  s.elapsedMs=0;
  s.agentMessages="";
  s.agentPhase="preparing";
  s.busy = true;
  s.streaming = "";
  s.thinking = "";
  s.statusText = "";
  s.logicSteps = [];
  s.logicTitle = "处理步骤";
  s.pendingAction = null;
  s.deferPreviewDocs = [];
  s.generatingDoc=null;
  s.prototypeCanvas=null;
  s.prototypePreview=null;
  s.prototypePreviewCommitted=false;
  s.imageOcrActive = false;
  s.ocrProgress = 0;
  s.error = "";
  s.thinkStartedAt = Date.now();
  s.pendingAssistant = null;
  notify(s);
  return s.genId;
}

export function patchChatLive(
  projectId: string,
  patch: Partial<
    Omit<ChatLiveSnapshot, "genId"> & {
      localUserMsg: ChatLiveMsg | null;
      pendingAssistant: ChatLiveMsg | null;
    }
  >,
): void {
  const id = String(projectId || "").trim();
  const s = sessions.get(id);
  if (!s) return;
  // Polling and two SSE connections can deliver different revisions out of order.
  // An older canvas must never roll chat progress back after the directory advanced.
  if(patch.prototypeCanvas&&s.prototypeCanvas){
    const incoming=patch.prototypeCanvas,current=s.prototypeCanvas;
    if(incoming.createdAt<current.createdAt||(incoming.id===current.id&&incoming.updatedAt<current.updatedAt)){
      const {prototypeCanvas,generatingDoc,deferPreviewDocs,...other}=patch;patch=other;
      if(!Object.keys(patch).length)return;
    }
  }
  const quietCanvas=Boolean(patch.prototypeCanvas&&s.prototypeCanvas&&Object.keys(patch).every(key=>['prototypeCanvas','generatingDoc','deferPreviewDocs'].includes(key))&&canvasChatProgressSignature(patch.prototypeCanvas)===canvasChatProgressSignature(s.prototypeCanvas)&&(!patch.generatingDoc||patch.generatingDoc===s.generatingDoc));
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      (s as Record<string, unknown>)[key] = value;
    }
  }
  if(quietCanvas)return;
  const onlyStream = ("streaming" in patch || "thinking" in patch) &&
    Object.keys(patch).every((key) => ["streaming", "thinking", "statusText", "imageOcrActive", "ocrProgress"].includes(key)) &&
    !patch.statusText;
  if (onlyStream) {
    s.streamNotify ||= createCoalescedUpdate(() => notify(s),40);
    s.streamNotify.schedule();
  } else notify(s);
}

/** The sender may have unmounted while another instance subscribed to the same
 * thread. Always deliver through the session, never through the sender's setter. */
export function publishChatAssistant(key: string, genId: number, message: ChatLiveMsg): boolean {
  if (!isChatLiveCurrent(key, genId)) return false;
  patchChatLive(key, {
    streaming: "", statusText: "", pendingAction: null,
    imageOcrActive: false, ocrProgress: 100, localUserMsg: null,
    pendingAssistant: message,
  });
  return true;
}

export function clearChatLivePendingAssistant(projectId: string): void {
  const s = sessions.get(String(projectId || "").trim());
  if (!s || !s.pendingAssistant) return;
  s.pendingAssistant = null;
  notify(s);
}

/** 用户点停止：中止 SSE 并标记取消 */
export function abortChatLive(projectId: string): AbortController | null {
  const s = sessions.get(String(projectId || "").trim());
  if (!s) return null;
  s.cancelled = true;
  s.pendingSkillSelection=null;
  s.genId += 1;
  const ac = s.abort;
  s.abort = null;
  s.runId = null;
  try {
    ac?.abort();
  } catch {
    /* ignore */
  }
  s.busy = false;
  s.streaming = "";
  s.thinking = "";
  s.statusText = "";
  s.logicSteps = [];
  s.logicTitle = "处理步骤";
  s.pendingAction = null;
  s.deferPreviewDocs = [];
  s.generatingDoc=null;
  s.prototypeCanvas=null;
  s.prototypePreview=null;
  s.prototypePreviewCommitted=false;
  s.imageOcrActive = false;
  s.ocrProgress = 0;
  if (s.thinkStartedAt != null) s.elapsedMs = Math.max(0, Date.now() - s.thinkStartedAt);
  s.thinkStartedAt = null;
  s.localUserMsg = null;
  s.pendingAssistant = null;
  notify(s);
  return ac;
}

/** 本轮正常结束（仅当仍是当前 gen） */
export function endChatLive(projectId: string, genId: number): void {
  const s = sessions.get(String(projectId || "").trim());
  if (!s || s.genId !== genId) return;
  if (s.abort) s.abort = null;
  s.runId = null;
  s.busy = false;
  // 步骤卡是本轮瞬时进度，不是历史消息。正式结果/失败提示已经由消息或
  // error 状态承载；任务进入终态后必须清空，否则漏收最后一个 logic 事件
  // 时会在“原型已生成”下面永久显示某一步仍在进行中。
  s.streaming = "";
  s.logicSteps = [];
  s.logicTitle = "处理步骤";
  s.statusText = "";
  s.pendingAction = null;
  s.deferPreviewDocs = [];
  s.generatingDoc=null;
  s.prototypeCanvas=null;
  s.prototypePreview=null;
  s.prototypePreviewCommitted=false;
  s.imageOcrActive = false;
  s.ocrProgress = 0;
  if (s.thinkStartedAt != null) s.elapsedMs = Math.max(0, Date.now() - s.thinkStartedAt);
  s.thinkStartedAt = null;
  s.localUserMsg = null;
  s.thinking = "";
  notify(s);
}

export function getChatLiveAbort(projectId: string): AbortController | null {
  return sessions.get(String(projectId || "").trim())?.abort ?? null;
}

export function isChatLiveCancelled(projectId: string): boolean {
  return Boolean(sessions.get(String(projectId || "").trim())?.cancelled);
}

/** The committed prototype is ready even while PRD generation or chat bookkeeping continues. */
export function markChatPrototypeCommitted(key: string) {
  const snap = getChatLive(key);
  if (!snap?.deferPreviewDocs.includes("prototype")) return;
  patchChatLive(key, {deferPreviewDocs: snap.deferPreviewDocs.filter(type => type !== "prototype")});
}

function canvasChatProgressSignature(run:CanvasRun){return JSON.stringify([run.id,run.resumeCount||0,run.status,run.error,run.pages.map(page=>[page.id,page.title,page.status,page.progressPhase,page.agent,page.error])]);}
const canvasAttempts=new Map<string,{id:string;resume:number;createdAt:number;updatedAt:number;signature:string;genId?:number}>();
/** Canvas resume uses its own endpoint/SSE, but shares the chat's busy/cancel UI. */
export function syncCanvasChatLive(run:CanvasRun){
 if(!run.threadId||run.threadId==='__canvas__')return;
 const key=run.projectId+'::'+run.threadId,previous=canvasAttempts.get(key);
 const resume=run.resumeCount||0;
 if(previous&&previous.id!==run.id&&run.createdAt<previous.createdAt)return;
 if(previous&&previous.id===run.id&&(resume<previous.resume||resume===previous.resume&&run.updatedAt<previous.updatedAt))return;
 const signature=canvasChatProgressSignature(run);
 if(previous?.signature===signature){previous.updatedAt=run.updatedAt;const session=sessions.get(key);if(session?.busy&&session.runId===run.id&&!session.cancelled&&session.genId===previous.genId)session.prototypeCanvas=run;return;}
 const attempt={id:run.id,resume,createdAt:run.createdAt,updatedAt:run.updatedAt,signature,genId:previous?.id===run.id&&previous.resume===resume?previous.genId:undefined};
 // Set the guard before notifying: chat rendering republishes the same snapshot.
 canvasAttempts.set(key,attempt);
 const live=getChatLive(key),running=run.status==='running'||run.status==='validating';
 if(running){
  if(live?.busy&&live.runId&&live.runId!==run.id)return;
  if(previous?.id===run.id&&previous.resume===resume&&isChatLiveCancelled(key))return;
  const gen=live?.busy&&live.runId===run.id?live.genId:beginChatLive(key,new AbortController());attempt.genId=gen;
  const current=run.pages.find(page=>page.status==='generating'||page.status==='validating');
  const progress=canvasGenerationProgress(run);
  patchChatLive(key,{busy:true,runId:run.id,generatingDoc:'prototype',prototypeCanvas:run,agentPhase:'thinking',agentId:current?.agent||run.pages[0]?.agent||null,pendingAction:progress,statusText:progress,error:''});
 }else if(attempt.genId!==undefined&&live?.genId===attempt.genId&&live.runId===run.id){
  endChatLive(key,attempt.genId);
  if(run.status==='failed')patchChatLive(key,{error:run.error||'生成未完成，草稿已保留'});
 }
}
