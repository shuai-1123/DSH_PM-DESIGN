import {chatHistoryWindow} from '../chatHistoryWindow';
import {agentFailureMessage} from "../../../shared/agentFailureMessage";
import {chatPrototypeSelection} from '../../../shared/chatPrototypeFocus';
import {createPortal} from 'react-dom';
import {chatDrawingStudioBindings} from '../chatDrawingStudio';
import type {ScopeBindingOverride} from '../impactScope';
import {validateDrawingSource} from '../../../shared/drawings';
import {chatDrawingDisplay} from '../chatDrawingDisplay';
import {ChatDrawingReadyCard} from './ChatDrawingReadyCard';
import {parseChatNativeDrawings,chatNativeDrawingContext} from '../../../shared/chatNativeDrawings';
import {ChatNativeDrawingPreview} from './ChatNativeDrawingPreview';
import {resolveChatFormAnchor} from '../chatFormAnchor';
import {useChatPreviewTabs} from '../useChatPreviewTabs';
import {WorkspacePreviewTabs} from './WorkspacePreviewTabs';
import {useChatWorkMode} from '../useChatWorkMode';
import type {ChatPrototypeFocus,ChatPrototypeDirectory} from '../chatPrototypeDirectory';
import {ChatWebPreview} from './ChatWebPreview';
import {chatWebLink,firstChatWebLink} from '../chatWebLink';
import {SCREENSHOT_RECONSTRUCTION_ID,isScreenshotReconstructionRequest,isImageInput} from '../../../shared/prototypeScreenshotReconstruction';
import {snapshotComposerSubmission,remainingComposerItems,shouldClearSubmittedText,composerRequestAlreadySubmitted,writePendingComposerSubmission,readPendingComposerSubmission,clearPendingComposerSubmission} from '../chatComposerSubmission';
import {prototypeRequestDisplayText} from '../prototypeRequestDisplay';
import type {CanvasRun} from '../../../shared/prototypeCanvas';
import {publishCanvasRun,useCanvasGenerationProgress} from '../prototypeCanvasLive';
import type {PrototypeProgressivePreview} from '../../../shared/prototypeProgressivePreview';
import {prototypeScopeContext} from '../prototypeScopeContext';
import {needsPrototypeScopePlan} from '../chatPrototypeTask';
import {Fragment} from 'react';
import {parsePrototypeSurfaces} from '../impactScope';
import {pendingSkillSelection,type PendingSkillSelection} from '../../../shared/pendingSkillSelection';
import {appendNativeOutput,type NativeOutputEvent} from '../../../shared/nativeOutput';
import {NativeAgentStream} from './NativeAgentStream';
import {WorkModeChoiceForm} from './WorkModeChoiceForm';
import type {ChatContextReport} from '../../../shared/chatContextBudget';
import {freeChatDocumentCommand} from '../chatWorkMode';
import {xiaopCloudHeaders} from '../api';
import type {CSSProperties} from 'react';
import {FlowNodeSkillForm} from './FlowNodeSkillForm';
import {flowNodeSkillKind,type FlowNodeSkillKind} from '../flowNodeSkills';
import {savedProjectPreview} from '../savedProjectPreview';
import {PrototypePagePlanDialog} from "./PrototypePagePlanDialog";
import {formatPrototypePagePlan,prototypePlanningBrief,type PrototypePagePlan} from "../../../shared/prototypePagePlan.js";
import {formAttachmentsFromHistory} from "../formAttachments";
import {supportsReasoningMode} from '../../../shared/reasoningModes';
import {replayChatProgress,initialThreadMessages} from '../chatProgressRecovery';
import {AgentProgressLine} from './AgentProgressLine';
import {recordChatGenerationDraft} from '../chatGenerationDrafts';
import {mergeChatHistory,upsertLocalUserMessage} from '../chatHistoryMerge';
import {isApiProvider} from '../../../shared/apiProviders';
import {nextAgentActivityPhase} from '../agentActivityPhase';
import {measureChatContext,rolloverScope,shouldRolloverChatContext,shouldAutoContinueFreeChat} from "../chatContextUsage";
import {isXiaopContextError} from "../xiaopContext";
import {createChatScrollFollower} from "../chatScrollFollower";
import {ComposerModelPicker} from "./ComposerModelPicker";
import {chatMessageSource,readChatExecutionMeta,stripChatExecutionMeta} from "../chatExecutionMeta";
import {AgentActivityStatus} from "./AgentActivityStatus";
import {ChatToolTimeline} from './ChatToolTimeline';
import {mergeChatToolCall,type ChatToolCall} from '../chatToolProgress';
import {shouldProbeChatRun,shouldStopChatRecovery} from '../chatRequestRecovery';
import { createMessageQueues, shouldQueueComposerSubmission, type QueuedMessage } from "../chatMessageQueue";
import {beginGeneration} from '../generationTasks';
import { nextChatThreadTitle } from "../chatThreadTitle";
import { embedPrdFlow, type PrdFlow } from "../embedPrdFlow";
import { CopyMessageButton } from "./CopyMessageButton";
import { createCoalescedUpdate } from "../coalescedUpdate";
import {
  FormEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  api,
  apiUrl,
  prepareTeamDataRequest,
  maintainTeamGenerationSession,
  isPersonalEdition,
  getToken,
  generationDraftOwner,
  hybridCloudDataHeaders,
  type AgentId,
} from "../api";
import { collectClipboardImageFiles } from "../clipboardImages";
import { AgentIcon } from "./AgentIcon";
import type { FlowForm, FormAnswersMap } from "../flowTypes";
import { withCurrentPageDefaults, restrictChangeFormToBoundScope, reconcilePrototypeSurfaceOptions, withPendingPrototypeSurfaceChoice } from "../questionFormAnswers";
import {
  deferPreviewDocsForUserMessage,
  formatUserMessageForDisplay,
  extractOcrDetail,
  getOcrCardState,
  isImageAttachmentFilename,
  isOcrFailedMessage,
  cleanAssistantProseForDisplay,
  isSystemUserMessage,
  isWholePagePrototypeStream,
  looksLikeInstructionEcho,
  looksLikeOcrNoise,
} from "../chatDisplay";
import { looksLikePrototypePayload } from "../artifactTypeInfer";
import {
  formatDocContentForPreview,
  sanitizeDocContentForPreview,
  shouldSkipLivePreviewContent,
} from "../docPreviewFormat";
import { buildLivePrototypePreview } from "../prototypeMergePreview";
import {
  dedupeArtifactsByType,
  extractArtifacts,
  extractPrdGenerateFailureNote,
  extractPrdReviewArtifact,
  extractPrototypeSaveFailureNote,
  extractAiQuestionChecklist,
  extractQuestionForm,
  expectedDocTypeFromUserMessage,
  extractStreamingArtifacts,
  formatAnswersMessage,
  formatNextPrdMessage,
  formatNextPrototypeMessage,
  formatProtoOnlyFormMessage,
  parsePrototypeFocusScopes,
  isPrototypeSaveFailedMessage,
  stripFormAndArtifact,
  type DocType,
} from "../questionFormParse";
import { QuestionFormView } from "./QuestionFormView";
import { DocReadyCard } from "./DocReadyCard";
import { AiQuestionChecklistCard } from "./AiQuestionChecklistCard";
import { SideDocPreview, type PreviewDocType } from "./SideDocPreview";
import { MarkdownView } from "./MarkdownView";
import { StreamingStatus, UserActionCard } from "./UserActionCard";
import { PrototypeStyleDialog, type PrototypeStyleConfirm } from "./PrototypeStyleDialog";
import { DEFAULT_PROTOTYPE_GENERATION_MODE } from "../prototypeGenerationMode";
import { useRotatingPlaceholder } from "../useRotatingPlaceholder";
import {
  type LogicStep,
} from "./AgentLogicSteps";
import { parseLogicEvent } from "../agentLogic";
import {
  abortChatLive,
  beginChatLive,
  clearChatLivePendingAssistant,
  endChatLive,
  getChatLive,
  isChatLiveCancelled,
  isChatLiveCurrent,
  isChatLiveUiAttached,
  patchChatLive,
  markChatPrototypeCommitted,
  publishChatAssistant,
  subscribeChatLive,
  type ChatLiveSnapshot,
} from "../chatLiveSession";
import { OcrResultCard } from "./OcrResultCard";
import {
  attachmentMarkdown,
  ChatContextBar,
  uploadAttachmentFiles,
  type AttachmentPick,
  type CitationPick,
} from "./ChatContextBar";
import type { KnowledgeCiteResult } from "./KnowledgeCiteModal";
import { chooseChatThreadForScope } from "../chatThreadSelection";

type QueueContext = { skillContinuationRunId?:string; nativeDrawingContext?:string; contextPressure?: boolean; model?: string; citations: CitationPick[]; attachments: AttachmentPick[]; cited: KnowledgeCiteResult | null; agent: string; focusScopeId?:string|null; focusSurfaceId?:string|null; focusScopeTitle?: string | null; interactionMode: ChatInteractionMode; templateId?: string; completeClarification?: boolean };
const messageQueues = createMessageQueues<QueueContext>();
const activeQueuedRequests = new Map<string, QueuedMessage<QueueContext>>();
function queueAccountKey() {
  try { return String(JSON.parse(atob((getToken() || '').split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).id || 'anonymous'); } catch { return 'anonymous'; }
}

type Msg = {
  createdAt?: string;
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Historical assistant that produced this message. */
  agent?: string;
  model?: string;
  locallyDelivered?: boolean;
};

type ChatAgentStatus = {
  id: AgentId;
  label: string;
  available: boolean;
  currentModel: string | null;
  models: Array<{ id: string; label: string }>;
  authOk: boolean | null;
  visionCapable?: boolean;
  visionHint?: string;
};

type ChatAgentSettings = {
  defaultAgent: AgentId;
};

type ChatInteractionMode = "modify" | "chat" | "question" | "flow";

type ChatThread = {
  id: string;
  scopeId: string;
  scopeTitle: string;
  title: string;
  agent?: string;
  updatedAt?: string;
  legacy?: boolean;
};

const LEGACY_CHAT_THREAD_ID = "legacy";

const AGENT_LABELS: Record<string, string> = {
  xiaop:"PM Design官方",
  hermes: "Hermes",
  deepseek: "DeepSeek",
  kimi:"Kimi",glm:"GLM",qwen:"千问",
  codex: "Codex",
  codebuddy: "CodeBuddy",
  harness: "DeepSeek Harness",
  cursor: "Cursor",
  openclaw: "OpenClaw",
  demo: "演示模式",
};

const CHAT_SWITCHABLE_AGENTS = [
  "xiaop",
  "hermes",
  "deepseek",
  "kimi", "glm", "qwen",
  "codex",
  "codebuddy",
  "harness",
  "cursor",
  "openclaw",
] as const;

/** 对话页输入框空态：发送后进入结构化流程。 */
const CHAT_FLOW_PLACEHOLDER_PHRASES = [
  "输入需求、想法或需要讨论的问题",
  "发送后选择需要的生成模式",
] as const;

function labelForAgent(id: string | null | undefined) {
  if (!id) return "助手";
  return AGENT_LABELS[id] || id;
}

/** 思考 / 输出已用时（秒 → 文案） */
function formatThinkElapsed(sec: number): string {
  if (sec < 1) return "不到 1 秒";
  if (sec < 60) return `${sec} 秒`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s > 0 ? `${m} 分 ${s} 秒` : `${m} 分钟`;
}

function withElapsed(label: string, sec: number): string {
  let base = (label || "正在思考…").replace(/…$/, "").trim() || "正在思考";
  // 服务端 tick 已带「已 N 秒」时，去掉避免「已 112 秒… · 已用时」重复
  base = base
    .replace(/已\s*\d+\s*秒/g, "")
    .replace(/[·•]\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!base) base = "正在思考";
  return `${base}… · 已用时 ${formatThinkElapsed(sec)}`;
}

/**
 * CLI 不一定提供可展示的 reasoning。把服务端安全状态归一成过程摘要，
 * 去掉不断变化的秒数，避免每个心跳都重复追加一行。
 */
/** 首页首发：立刻在聊天里展示的用户气泡文案 */
function buildHomeSeedContent(opts: {
  message: string;
  cited?: KnowledgeCiteResult | null;
  attachments?: AttachmentPick[];
}) {
  const content = opts.message.trim();
  if (!content) return "";
  const cited = opts.cited;
  const attachments = opts.attachments || [];
  if (!cited && !attachments.length) return content;
  const bits = [content, ""];
  if (cited) {
    bits.push(
      `【一键引用知识库${cited.query ? ` · 检索：${cited.query}` : ""}】`,
    );
  }
  if (attachments.length) {
    bits.push("【附件】");
    for (const a of attachments) bits.push(`- ${a.filename}`);
  }
  return bits.join("\n");
}


export type DocState = { content: string; revision: number; origin?: "xiaop" };

export type DocsUpdateMeta = {
  /** 来自服务端 document_saved；已完成验收并原子写入，可无条件视为权威正式稿。 */
  committed?: boolean;
  /** A save event from the active run, rather than an initial history read. */
  prototypeReady?: boolean;
};

export type ChatSessionProps = {
  headerActionsTarget?:HTMLElement|null;
  projectId: string;
  canEdit: boolean;
  variant?: "page" | "drawer";
  defaultInteractionMode?: ChatInteractionMode;
  className?: string;
  autoMessage?: string;
  initialModel?: string;
  /** 首页一键引用：随 autoMessage 一并带入首轮对话 */
  autoCitedContext?: string | null;
  autoCitedQuery?: string | null;
  /** 首页拖拽/选择的图片附件（已上传到本项目） */
  initialAttachments?: AttachmentPick[];
  /** 一次性自动发送（发完后调用 onAutoSendConsumed） */
  autoSendMessage?: string | null;
  /** 与 autoSendMessage 配套的 Skill 模版 id */
  autoSendTemplateId?: string | null;
  /** 停止自动发送任务时恢复到输入框的原始用户输入 */
  autoSendRestoreText?: string | null;
  onAutoSendConsumed?: () => void;
  showSidePreview?: boolean;
  onDocsUpdated?: (
    docs: Partial<Record<DocType, DocState>>,
    meta?: DocsUpdateMeta,
  ) => void;
  /** Open Design 式临时原型：只进预览，不进入正式文档状态；null 表示清除。 */
  onPrototypeLivePreview?: (html: string | null) => void;
  onProgressivePrototypePreview?: (preview:PrototypeProgressivePreview|null)=>void;
  /** 工作室抽屉：点「在右侧打开」时切到对应文档页签 */
  onOpenDoc?: (type: DocType) => void;
  /** 系统组件 JSON 编译后落库的影响范围绑定（工作室打开时可立刻刷新左侧目录） */
  onScopeBindingsSaved?: (payload: {
    revision: number;
    bindings: unknown[];
    navOrder?: string[];
  }) => void;
  /** 助手产出需求评审报告时回调（不落库，仅给宿主页签展示） */
  onPrdReview?: (markdown: string) => void;
  /** 本轮需求评审结束（成功、失败或取消），用于恢复宿主按钮状态。 */
  onPrdReviewFinished?: () => void;
  /** 点击对话里的需求评审结果卡片时，打开宿主的需求评审预览。 */
  onOpenPrdReview?: () => void;
  /** 工作室用于在最终 HTML 保存前覆盖展示原型生成状态 */
  onPrototypeGeneratingChange?: (generating: boolean) => void;
  /** Large split workbenches retain the current document until final output arrives. */
  liveDocumentPreview?: boolean;
  /** 工作室当前选中的影响范围名：自由生成时只覆盖这一页并刷新左侧预览 */
  focusScopeTitle?: string | null;
  /** 当前影响范围稳定 ID：新对话永久绑定该 ID，标题改名后仍保持归属。 */
  focusScopeId?: string | null;
  focusSurfaceId?: string | null;
  /** 从其它页面带入的当前对话；进入工作台后优先恢复这条历史。 */
  preferredThreadId?: string | null;
  /** 工作台切换对话后同步到 URL，保证再次进入仍能恢复。 */
  onActiveThreadChange?: (threadId: string) => void;
};

export function ChatSession({
  headerActionsTarget,
  projectId,
  canEdit,
  variant = "page",
  defaultInteractionMode,
  className,
  autoMessage,
  initialModel,
  autoCitedContext = null,
  autoCitedQuery = null,
  initialAttachments = [],
  autoSendMessage = null,
  autoSendTemplateId = null,
  autoSendRestoreText = null,
  onAutoSendConsumed,
  showSidePreview = true,
  onDocsUpdated,
  onPrototypeLivePreview,
  onProgressivePrototypePreview,
  onOpenDoc,
  onScopeBindingsSaved,
  onPrdReview,
  onPrdReviewFinished,
  onOpenPrdReview,
  onPrototypeGeneratingChange,
  liveDocumentPreview = true,
  focusScopeTitle = null,
  focusScopeId = null,
  focusSurfaceId = null,
  preferredThreadId = null,
  onActiveThreadChange,
}: ChatSessionProps) {
  const navigate = useNavigate();
  const draftOwner = generationDraftOwner();
  const seedCited = autoCitedContext?.trim()
    ? {
        query: (autoCitedQuery || "").trim(),
        answer: autoCitedContext.trim(),
      }
    : null;
  const [messages, setMessages] = useState<Msg[]>(() => {
    const seed = buildHomeSeedContent({
      message: autoMessage || "",
      cited: seedCited,
      attachments: initialAttachments,
    });
    if (!seed) return [];
    // 进页立刻显示首页发出的内容，避免等接口时列表空白
    return [{ id: "local-seed", role: "user", content: seed }];
  });
  /**
   * 输入草稿不放进 React state：历史消息、Markdown 和文档预览都在本组件内，
   * 受控 textarea 会让每次按键重渲染整棵对话树，大项目下会直接阻塞文字回显。
   * 正文由 textarea/ref 持有，发送按钮的 disabled 也随 DOM 输入直接更新，
   * 因而普通按键不会触发 ChatSession 的 React state 更新。
  */
  const draftRef = useRef("");
  const [historyVisibleCount,setHistoryVisibleCount]=useState(40);

  const splitRootRef=useRef<HTMLDivElement>(null);
  const [chatWidth,setChatWidth]=useState(50);
  const [splitDragging,setSplitDragging]=useState(false);
  const clampChatWidth=(value:number)=>Math.max(30,Math.min(70,value));
  const [nativeOutput,setNativeOutput]=useState(false);
  const [progressivePreview,setProgressivePreview]=useState<PrototypeProgressivePreview|null>(null);
  const [generatingDoc,setGeneratingDoc]=useState<DocType|null>(null);
  const [nativeEvents,setNativeEvents]=useState<NativeOutputEvent[]>([]);
  const [contextReport,setContextReport]=useState<ChatContextReport|null>(null);
  const [streaming, setStreaming] = useState("");
  const [agentPhase,setAgentPhase]=useState<"preparing"|"thinking"|"reconnecting"|"recovered">("preparing");
  const [agentMessages,setAgentMessages]=useState("");
  const [thinking, setThinking] = useState("");
  const [toolCalls,setToolCalls]=useState<ChatToolCall[]>([]);
  const [toolElapsedMs,setToolElapsedMs]=useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const historySessionKeyRef=useRef<string|null>(null);
  const agentPreferenceResolvedRef=useRef(false);
  const [activeForm, setActiveForm] = useState<FlowForm | null>(null);
  const [liveFormSurfaces,setLiveFormSurfaces] = useState<Array<{id:string;kind:string}> | null>(null);
  useEffect(() => {
    setLiveFormSurfaces(null);
    if (activeForm?.id !== 'change_scope' || busy) return;
    let cancelled=false;
    api<{document?:{content?:string}}>(`/api/projects/${projectId}/documents/prototype`).then(result => {
      if (cancelled || typeof result.document?.content !== 'string') return;
      const doc = new DOMParser().parseFromString(result.document.content,'text/html');
      setLiveFormSurfaces(Array.from(doc.querySelectorAll('.screen[id],.modal[id],.drawer[id]')).map(node => ({id:node.id,kind:node.classList.contains('screen')?'screen':node.classList.contains('drawer')?'drawer':'modal'})));
    }).catch(() => { /* Retain the saved form if its source cannot be fetched. */ });
    return () => { cancelled=true; };
  },[activeForm,projectId,busy]);
  const [activeFormMsgId, setActiveFormMsgId] = useState<string | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  useEffect(()=>setHistoryVisibleCount(40),[projectId,activeThreadId]);
  const canvasGenerationStatus=useCanvasGenerationProgress(projectId,activeThreadId||" ");
  const nativeDrawingResults=useMemo(()=>new Map(messages.filter(m=>m.role==='assistant').map(m=>[m.id,parseChatNativeDrawings(m.content,m.id)])),[messages]);
  const nativeDrawings=useMemo(()=>!historyLoaded?[]:[
    ...Array.from(nativeDrawingResults.values()).flatMap(result=>result.drawings),
    ...(busy?parseChatNativeDrawings(streaming,'streaming').drawings:[]),
  ],[nativeDrawingResults,busy,streaming,historyLoaded]);
  const {activeDrawing,setActiveDrawing,activeDoc,setActiveDoc,webPreviewUrl,setWebPreviewUrl,previewLinks,tabs:previewTabs,activeTabId,selectTab,closeTab}=useChatPreviewTabs(projectId+'::'+activeThreadId,nativeDrawings);
  const nativeDrawingSources=useRef(new Map<string,string>());
  const nativeDrawingIdentity=projectId+'::'+activeThreadId;

  const [prototypeDirectory,setPrototypeDirectory]=useState<(ChatPrototypeDirectory&{projectId:string})|null>(null);
  const [previewFocus,setPreviewFocus]=useState<(ChatPrototypeFocus&{projectId:string})|null>(null);

  const openedReplyLinksRef=useRef(new Set<string>());
  useEffect(()=>{if(activeDoc==='prototype'||activeDrawing)setChatWidth(33);},[activeDoc,activeDrawing?.id]);
  const [aiQuestionChecklist, setAiQuestionChecklist] = useState("");
  const [docs, setDocs] = useState<Record<DocType, DocState>>({
    requirements: { content: "", revision: 1 },
    prd: { content: "", revision: 1 },
    prototype: { content: "", revision: 1 },
  });
  const [statusText, setStatusText] = useState("");
  /** AI 编排逻辑步骤（非字流） */
  const [logicSteps, setLogicSteps] = useState<LogicStep[]>([]);
  const [logicTitle, setLogicTitle] = useState("处理步骤");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const pendingActionRef = useRef<string | null>(null);
  /** 与 chatLiveSession.deferPreviewDocs 同步：外科合并回合勿用未合并 artifact 刷预览 */
  const deferPreviewDocsRef = useRef<Set<DocType>>(new Set());
  /** 本轮用户消息期望写入的文档类型（抽屉里不把 PRD/清单正文刷进对话框） */
  const expectedStreamDocRef = useRef<DocType | null>(null);
  /** 服务端已进入正式识图阶段；仅上传图片时不能提前显示识图。 */
  const [imageOcrActive, setImageOcrActive] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  /** 消息 id → 识别详情（流式过程中缓存，避免最终正文被表单盖住后丢失） */
  const [ocrDetailsByMsgId, setOcrDetailsByMsgId] = useState<
    Record<string, { detail: string; status: "success" | "failed" }>
  >({});
  const lastOcrSnippetRef = useRef("");
  /** 图片识别失败后点「重试」用：保留原文与附件 */
  const ocrRetryPayloadRef = useRef<{
    message: string;
    attachments: AttachmentPick[];
  } | null>(null);
  const docsBeforeSendRef = useRef<Record<DocType, DocState> | null>(null);
  /** 本回合是否已收到原型 document_saved（有真稿时勿因「假 artifact 失败提示」回滚预览） */
  const prototypeSavedThisTurnRef = useRef(false);
  /** AI 思考/输出已用秒数 */
  const [thinkElapsedSec, setThinkElapsedSec] = useState(0);
  const thinkStartedAtRef = useRef<number | null>(null);
  const [stylePickerOpen, setStylePickerOpen] = useState(false);
  const [nodeSkillRequest,setNodeSkillRequest]=useState<{id:string;createdAt?:number;anchorMessageId?:string;kind:FlowNodeSkillKind;agent:string;projectId:string;threadId:string|null;text:string;attachOverride?:AttachmentPick[];restoreText?:string;completeClarification:boolean;context:QueueContext}|null>(null);
  const confirmedNodeSkill=useRef<{key:string;kind:FlowNodeSkillKind;id:string}|null>(null);
  const [pagePlanOpen,setPagePlanOpen]=useState(false);
  const [prototypeScopeRequest,setPrototypeScopeRequest]=useState<{id:string;createdAt?:number;projectId:string;threadId:string|null;anchorMessageId?:string;text:string;templateId:string;attachOverride?:AttachmentPick[];restoreText?:string;completeClarification:boolean;context:QueueContext;brief:string}|null>(null);

  const [pendingPagePlan,setPendingPagePlan]=useState<PrototypePagePlan|null>(null);
  const [pagePlanBrief,setPagePlanBrief]=useState("");
  /** 只需画原型：先选样式，再发送已拼好的 discovery 表单答案 */
  const [pendingProtoOnlyFormMsg, setPendingProtoOnlyFormMsg] = useState<
    string | null
  >(null);
  /** 首轮截图必须跨过 discovery 表单和样式弹窗，带到真正的原型生成回合。 */
  const pendingProtoOnlyAttachmentsRef = useRef<AttachmentPick[]>([]);
  /** 结构化表单跨回合提交时继续携带首轮截图，避免真正生成回合丢图。 */
  const pendingFormAttachmentsRef = useRef<AttachmentPick[]>([]);
  const [agentId, setAgentId] = useState<AgentId | string>("hermes");
  const [agentAvailable, setAgentAvailable] = useState<boolean | null>(null);
  const [agents, setAgents] = useState<ChatAgentStatus[]>([]);
  const [conversationModel,setConversationModel]=useState(initialModel||"");
  const [agentSwitchBusy, setAgentSwitchBusy] = useState(false);
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const agentMenuRef = useRef<HTMLDivElement>(null);
  const workModeKey = `pm-design:work-mode:${draftOwner}:${projectId}`;
  const {interactionMode,setInteractionMode,workModeReady,confirmWorkMode}=useChatWorkMode({
    storageKey:workModeKey,isPage:variant==='page',autoMessage,defaultMode:defaultInteractionMode,
  });
  const [workModeChoice, setWorkModeChoice] = useState("chat");
  const [workspaceNotice, setWorkspaceNotice] = useState(false);
  useEffect(()=>{setWorkModeChoice('chat');setWorkspaceNotice(false);},[workModeKey]);
  function chooseWorkMode(mode: string) {
    if (mode === "workspace") { setWorkspaceNotice(true); return; }
    if (mode !== "chat" && mode !== "flow") return;
    setWorkspaceNotice(false);
    confirmWorkMode(mode);
    setActiveForm(null); setActiveFormMsgId(null);
  }
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [threadsReady, setThreadsReady] = useState(false);
  const pendingComposerKey=`pm-design:pending-composer:${draftOwner}:${projectId}:${activeThreadId||''}`;
  const consumedComposerRequestsRef=useRef(new Set<string>());
  useEffect(()=>{
    if(!historyLoaded||!activeThreadId)return;
    const saved=readPendingComposerSubmission<{kind:'scope';request:NonNullable<typeof prototypeScopeRequest>}|{kind:'skill';request:NonNullable<typeof nodeSkillRequest>}>(pendingComposerKey);
    const request=saved?.request;
    if(!request||request.projectId!==projectId||request.threadId!==activeThreadId||!Array.isArray(request.context?.attachments))return;
    if(consumedComposerRequestsRef.current.has(request.id)||composerRequestAlreadySubmitted(request,messages)){clearPendingComposerSubmission(pendingComposerKey);return;}
    if(saved.kind==='scope'){clearPendingComposerSubmission(pendingComposerKey);restorePendingSubmission(saved.request);}else if(saved.kind==='skill')setNodeSkillRequest(saved.request);
  },[pendingComposerKey,historyLoaded,activeThreadId,projectId]);
  useEffect(()=>{setWebPreviewUrl(null);},[projectId,activeThreadId]);
  const boundFormThread=threads.find(thread=>thread.id===activeThreadId);
  const boundFormScope=boundFormThread?.scopeId
    ? {scopeId:boundFormThread.scopeId,title:boundFormThread.scopeTitle||focusScopeTitle||""}:null;
  const currentFormScope=boundFormScope||(focusScopeId&&focusScopeTitle?{scopeId:focusScopeId,title:focusScopeTitle}:null);
  const displayActiveForm=interactionMode==='chat'?null:withCurrentPageDefaults(restrictChangeFormToBoundScope(withPendingPrototypeSurfaceChoice(
    reconcilePrototypeSurfaceOptions(activeForm,liveFormSurfaces),currentFormScope),boundFormScope),currentFormScope,boundFormScope&&boundFormScope.scopeId!==focusScopeId?null:focusSurfaceId);

  const [threadMenuOpen, setThreadMenuOpen] = useState(false);
  const [threadBusy, setThreadBusy] = useState(false);
  const threadMenuRef = useRef<HTMLDivElement>(null);
  const [citations, setCitations] = useState<CitationPick[]>([]);
  const [attachments, setAttachments] = useState<AttachmentPick[]>(
    () => initialAttachments || [],
  );
  const [citedContext, setCitedContext] = useState<KnowledgeCiteResult | null>(
    () => seedCited,
  );
  const [attachDragOver, setAttachDragOver] = useState(false);
  const [attachHint, setAttachHint] = useState("");
  const [visionSwitchHint, setVisionSwitchHint] = useState<{ text: string; imageIds: string[] } | null>(null);
  // Bind this notice to the images that caused the switch. An async agent
  // selection finishing after removal must not bring an obsolete notice back.
  const visibleAttachHint = visionSwitchHint && attachments.some((item) =>
    visionSwitchHint.imageIds.includes(item.id) && isImageAttachmentFilename(item.filename)
  ) ? visionSwitchHint.text : attachHint;
  const attachDragDepth = useRef(0);
  const started = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  /** 「正在思考」固定高度区内滚动 */
  const chatLogRef=useRef<HTMLDivElement>(null);
  const chatLogContentRef=useRef<HTMLDivElement>(null);
  const chatFollowerRef=useRef<ReturnType<typeof createChatScrollFollower>|null>(null);
  /** 底部输入框：宽度固定，超宽换行后按内容增高 */
  const draftInputRef = useRef<HTMLTextAreaElement>(null);
  const sendButtonRef = useRef<HTMLButtonElement>(null);
  const attachFileRef = useRef<HTMLInputElement>(null);
  const lastSentDraftRef = useRef("");
  const lastSentContextRef = useRef<{
    citations: CitationPick[];
    attachments: AttachmentPick[];
    cited: KnowledgeCiteResult | null;
  } | null>(null);
  const localUserMsgIdRef = useRef<string | null>(null);
  const gotAssistantRef = useRef(false);
  const INPUT_MIN_H = 32;
  const INPUT_MAX_H = 160;
  const [draftEmpty, setDraftEmpty] = useState(true);
  const draftEmptyRef=useRef(true);
  function syncDraftEmpty(value:string){const empty=!value.trim();if(draftEmptyRef.current!==empty){draftEmptyRef.current=empty;setDraftEmpty(empty);}}
  const flowPlaceholder = useRotatingPlaceholder(
    CHAT_FLOW_PLACEHOLDER_PHRASES,
    variant !== "drawer" && !busy && !activeForm && draftEmpty && canEdit,
    // 工作台抽屉使用自己的修改/聊天提示。不要让整页对话的打字机
    // placeholder 直接写入同一个 DOM，否则首次进入左图右 PRD 时会覆盖它。
    variant === "drawer" ? undefined : draftInputRef,
  );
  const [kbOpen, setKbOpen] = useState(false);
  const docsRef = useRef(docs);
  docsRef.current = docs;
  const agentIdRef = useRef(agentId);
  agentIdRef.current = agentId;
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;
  const activeThreadIdRef = useRef(activeThreadId);
  activeThreadIdRef.current = activeThreadId;
  const preferredThreadIdRef = useRef(preferredThreadId);
  const onActiveThreadChangeRef = useRef(onActiveThreadChange);
  onActiveThreadChangeRef.current = onActiveThreadChange;

  // 对话选择只有一个写入口。用户操作同步更新内部 ref 与 URL；URL 回放只更新
  // 内部状态，避免“旧 URL → 旧对话 → 新 URL”在两个 effect 之间来回抢占。
  function selectActiveThread(
    threadId: string | null,
    options: { syncUrl?: boolean } = {},
  ) {
    activeThreadIdRef.current = threadId;
    setActiveThreadId(threadId);
    if (
      options.syncUrl !== false &&
      threadId &&
      preferredThreadIdRef.current !== threadId
    ) {
      preferredThreadIdRef.current = threadId;
      onActiveThreadChangeRef.current?.(threadId);
    }
  }

  useEffect(() => {
    preferredThreadIdRef.current = preferredThreadId;
  }, [preferredThreadId]);
  useEffect(()=>{if(!activeThreadId)return;sessionStorage.setItem('pm-browser-active-thread:'+projectId,activeThreadId);window.dispatchEvent(new CustomEvent('pm-browser-thread',{detail:{projectId,threadId:activeThreadId}}));},[projectId,activeThreadId]);
  useEffect(()=>{
    if(!historyLoaded||!activeThreadId||variant!=='page'||!showSidePreview)return;
    let cancelled=false;
    void api<{run:CanvasRun|null}>(`/api/projects/${projectId}/prototype-canvas?threadId=${encodeURIComponent(activeThreadId)}`).then(({run})=>{
      if(cancelled||!run||run.threadId!==activeThreadId||run.status==='saved')return;
      publishCanvasRun(run);setActiveDoc('prototype');
    }).catch(()=>{/* Opening a chat remains available if recovery temporarily fails. */});
    return()=>{cancelled=true;};
  },[projectId,activeThreadId,historyLoaded,variant,showSidePreview]);
  const liveSessionKey = `${projectId}::${activeThreadId || "none"}`;
  const queueKey = `${queueAccountKey()}::${liveSessionKey}`;
  const queue = useSyncExternalStore(messageQueues.subscribe, () => messageQueues.get(queueKey));
  const rolloverLockRef = useRef(false);
  const [rolloverPending,setRolloverPending]=useState<{projectId:string;threadId:string;request:QueuedMessage<QueueContext>|null}|null>(null);
  const [rollingContext,setRollingContext]=useState(false);
  const sendingRef = useRef(false);
  const [settling, setSettling] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [immediateRequest, setImmediateRequest] = useState<{key:string; id:string} | null>(null);
  const immediateLockRef = useRef(false);
  const activeRequestRef = useRef<QueuedMessage<QueueContext> | null>(null);
  const cancelledComposerRef = useRef<{ text: string; context: QueueContext } | null>(null);
  function composerContext(): QueueContext { const preview=variant==='page'&&previewFocus?.projectId===projectId?previewFocus:null;const selection=chatPrototypeSelection(preview,{scopeId:focusScopeId,surfaceId:focusSurfaceId,title:focusScopeTitle});return { nativeDrawingContext:chatNativeDrawingContext(activeDrawing,activeDrawing?nativeDrawingSources.current.get(nativeDrawingIdentity+'::'+activeDrawing.id):undefined), model:conversationModel||agents.find(a=>a.id===agentIdRef.current)?.currentModel||undefined, citations: [...citations], attachments: [...attachments], cited: citedContext, agent: agentIdRef.current, focusScopeId:selection.scopeId, focusSurfaceId:selection.surfaceId, focusScopeTitle:selection.title, interactionMode }; }
  useEffect(() => {
    if (!immediateRequest) return;
    if (immediateRequest.key !== queueKey) { setImmediateRequest(null); return; }
    // 等待旧请求 finally 清理完毕，避免旧请求清除新 run 或重新暂停队列。
    if (busy || settling || cancelling || !historyLoaded || sendingRef.current || getChatLive(liveSessionKey)?.busy || !threadsReady || !activeThreadId || !canEdit) return;
    const item = messageQueues.takeImmediate(queueKey, immediateRequest.id);
    setImmediateRequest(null);
    if (item) {
      setActiveForm(null);
      setError('');
      void sendMessage(item.text, item.context.templateId, item.context.attachments, undefined, item.context.completeClarification, item.context);
    }
  }, [immediateRequest, queueKey, busy, settling, cancelling, queue, threadsReady, activeThreadId, canEdit, historyLoaded]);
  useEffect(() => {
    if (immediateRequest || immediateLockRef.current || rolloverLockRef.current || rolloverPending) return;
    if (!historyLoaded || !threadsReady || !activeThreadId || busy || settling || cancelling || getChatLive(liveSessionKey)?.busy || sendingRef.current || queue.paused || queue.resume || queue.awaitingConfirmation || activeForm || !canEdit || error) return;
    const item = messageQueues.take(queueKey);
    if (item) void sendMessage(item.text, item.context.templateId, item.context.attachments, undefined, item.context.completeClarification, item.context);
  }, [queue, queueKey, busy, settling, cancelling, threadsReady, activeThreadId, activeForm, canEdit, error, immediateRequest, rolloverPending, historyLoaded]);
  const liveSessionKeyRef = useRef(liveSessionKey);
  liveSessionKeyRef.current = liveSessionKey;
  const onDocsUpdatedRef = useRef(onDocsUpdated);
  onDocsUpdatedRef.current = onDocsUpdated;
  const onScopeBindingsSavedRef = useRef(onScopeBindingsSaved);
  onScopeBindingsSavedRef.current = value=>{
    setPrototypeDirectory(previous=>previous?.projectId===projectId&&Number(previous.revision||0)>value.revision?previous:{projectId,revision:value.revision,bindings:value.bindings as ChatPrototypeDirectory['bindings'],navOrder:value.navOrder});
    onScopeBindingsSaved?.(value);
  };
  const onPrdReviewRef = useRef(onPrdReview);
  onPrdReviewRef.current = onPrdReview;
  const prdReviewTurnRef = useRef(false);
  // 流式预览必须服从“本回合生成指令”的范围，而不是用户此刻在左侧
  // 选中的目录项。全量生成时该数组为空，才能把多个新表面逐一合并预览。
  const prototypeGenerationFocusScopesRef = useRef<string[]>([]);
  const agentLabel = labelForAgent(agentId);

  function prototypeMergeBaseHtml(): string {
    return (
      docsBeforeSendRef.current?.prototype?.content ||
      docsRef.current.prototype.content ||
      ""
    );
  }

  function resolvePrototypePreviewContent(
    raw: string,
    partial?: boolean,
  ): string {
    const focusScopes = prototypeGenerationFocusScopesRef.current;
    return buildLivePrototypePreview(prototypeMergeBaseHtml(), raw, {
      focusScopes: focusScopes.length ? focusScopes : undefined,
      partial,
    });
  }

  function applyLiveChrome(snap: ChatLiveSnapshot) {
    if(snap.prototypeCanvas){
      publishCanvasRun(snap.prototypeCanvas);
      // Publishing can synchronously advance chat progress through the canvas
      // subscriber. Read it back before applying the outer, older snapshot.
      snap=getChatLive(liveSessionKey)||snap;
    }
    setNativeOutput(Boolean(snap.nativeOutput));setNativeEvents(snap.nativeEvents||[]);
    setContextReport(snap.contextUsage||null);
    setBusy(snap.busy);
    setProgressivePreview(snap.busy&&!docsRef.current.prototype?.content.trim()?snap.prototypePreview||null:null);
    if(snap.pendingSkillSelection){
      const choice=snap.pendingSkillSelection,context=(snap.busy?activeRequestRef.current?.context:null)||composerContext();
      setNodeSkillRequest(previous=>previous?.id===(choice.id||'recovered-skill')&&(!choice.anchorMessageId||previous.anchorMessageId===choice.anchorMessageId)?previous:{id:choice.id||'recovered-skill',anchorMessageId:choice.anchorMessageId||messages.at(-1)?.id,kind:choice.kind,agent:choice.agent||context.agent,projectId,threadId:activeThreadIdRef.current,text:choice.message,attachOverride:context.attachments,completeClarification:false,context:{...context,skillContinuationRunId:choice.id,interactionMode:choice.interactionMode,agent:choice.agent||context.agent}});
    }

    setGeneratingDoc(snap.busy?snap.generatingDoc||null:null);
    if(snap.busy&&snap.generatingDoc){expectedStreamDocRef.current=snap.generatingDoc;if(variant==='page'&&showSidePreview)setActiveDoc(snap.generatingDoc);}

    setStreaming(snap.streaming);
    setAgentMessages(snap.agentMessages||"");
    setAgentPhase(snap.agentPhase||"preparing");
    setThinking(snap.thinking || "");
    setToolCalls(snap.toolCalls||[]);
    setToolElapsedMs(snap.elapsedMs || 0);
    setStatusText(snap.statusText);
    setLogicSteps(snap.logicSteps);
    setLogicTitle(snap.logicTitle);
    pendingActionRef.current = snap.pendingAction;
    setPendingAction(snap.pendingAction);
    deferPreviewDocsRef.current = new Set(snap.deferPreviewDocs || []);
    onPrototypeGeneratingChange?.(
      Boolean(snap.busy && (snap.generatingDoc==="prototype"||(snap.deferPreviewDocs || []).includes("prototype")||snap.prototypePreview||(snap.prototypeCanvas&&["running","validating"].includes(snap.prototypeCanvas.status)))),
    );
    onProgressivePrototypePreview?.(snap.busy?snap.prototypePreview||null:null);
    setImageOcrActive(snap.imageOcrActive);
    setOcrProgress((prev) => {
      const incoming = Number(snap.ocrProgress) || 0;
      // 识图条是前端缓升假进度；live 快照常仍停在起始值，不能把已升高的进度打回去
      if (snap.busy && snap.imageOcrActive && incoming < 100) {
        return Math.max(prev, incoming);
      }
      return incoming;
    });
    setError(snap.error || "");
    if (snap.thinkStartedAt != null) {
      thinkStartedAtRef.current = snap.thinkStartedAt;
      setThinkElapsedSec(
        Math.max(0, Math.floor((Date.now() - snap.thinkStartedAt) / 1000)),
      );
    } else if (!snap.busy) {
      thinkStartedAtRef.current = null;
      setThinkElapsedSec(0);
    }
    if (snap.agentId) {agentPreferenceResolvedRef.current=true;setAgentId(snap.agentId);}
    if (snap.busy && snap.streaming) {
      const form = extractQuestionForm(snap.streaming);
      if (form) {
        setActiveForm(form);
        setActiveFormMsgId("streaming");
      }
    }
    if (snap.pendingAssistant) {
      const msg = snap.pendingAssistant;
      setMessages((m) =>
        m.some((x) => x.id === msg.id) ? m : [...m, {...msg,locallyDelivered:true}],
      );
      clearChatLivePendingAssistant(liveSessionKeyRef.current);
      applyParsed(msg.content, msg.id);
      // 挂起回合已消费：清掉 defer，避免后续误跳过正常产物
      deferPreviewDocsRef.current = new Set();
      patchChatLive(liveSessionKeyRef.current, { deferPreviewDocs: [] });
      const review = extractPrdReviewArtifact(msg.content);
      if (review) onPrdReviewRef.current?.(review);
    }
    if (snap.localUserMsg) {
      const u = snap.localUserMsg;
      setMessages((m) => upsertLocalUserMessage(m, u));
    }
  }

  /** 用户点停止：掐断 SSE 并通知后端杀 CLI */
  function abortChatStream(cancelProjectId?: string) {
    const pid = cancelProjectId || projectIdRef.current;
    const key = liveSessionKeyRef.current;
    const runId = pid ? getChatLive(key)?.runId : null;
    if (pid) abortChatLive(key);
    if (!pid) return;
    return api(`/api/projects/${pid}/chat/cancel`,{
      method:'POST',body:JSON.stringify({runId,threadId:activeThreadIdRef.current}),
    });
  }

  /** 清掉思考/步骤 UI，不恢复草稿（无挂起实时态时用） */
  function resetThinkingUi() {
    setStreaming("");
    setThinking("");
    setStatusText("");
    setLogicSteps([]);
    setLogicTitle("处理步骤");
    pendingActionRef.current = null;
    setPendingAction(null);
    setImageOcrActive(false);
    setOcrProgress(0);
    setBusy(false);
  }

  const flowSaveLock = useRef(false);
  async function embedFlowInPrd(flow: PrdFlow): Promise<string> {
    if (!canEdit || busy) throw new Error('当前无法修改 PRD，请稍后重试');
    if (flowSaveLock.current) throw new Error('另一张流程图正在保存，请稍后重试');
    flowSaveLock.current = true;
    try {
      const path = `/api/projects/${projectId}/documents/prd`;
      const latest = await api<{document:DocState}>(path);
      const merged = embedPrdFlow(latest.document.content, flow);
      if (merged.unchanged) return '该流程图已在 PRD 中，无需重复嵌入';
      const saved = await api<{document:DocState}>(path, {method:'PUT', body:JSON.stringify({content:merged.content,revision:latest.document.revision})});
      if (projectIdRef.current === projectId) {
        docsRef.current = {...docsRef.current, prd:saved.document};
        setDocs(d=>({...d,prd:saved.document}));
        onDocsUpdatedRef.current?.({prd:saved.document},{committed:true});
      }
      return '已嵌入 PRD 的业务流程图章节';
    } finally { flowSaveLock.current = false; }
  }

  async function rolloverContext(request: QueuedMessage<QueueContext>|null) {
    if (rolloverLockRef.current) return;
    const freeChatMode=(request?.context.interactionMode??interactionMode)==='chat';
    const sourceThreadId=activeThreadIdRef.current;
    const scope=rolloverScope(threads.find(t=>t.id===sourceThreadId),focusScopeId,focusScopeTitle);
    if (!scope && !freeChatMode) {setError("上下文容量已满，请先选择对应影响范围后新建对话");return;}
    const originProject=projectId;
    const originQueue=queueKey;
    rolloverLockRef.current=true;
    setRollingContext(true);
    setError('');
    try {
      const result=await api<{thread:ChatThread}>(`/api/projects/${originProject}/chat/threads`,{method:'POST',body:JSON.stringify({...scope,sourceThreadId,agent:request?.context.agent||agentIdRef.current,...(freeChatMode?{freeChatContinuation:true,pendingMessage:request?.text,continuationKey:request?.id||crypto.randomUUID()}:{} )})});
      if(projectIdRef.current!==originProject || activeThreadIdRef.current!==sourceThreadId)return;
      const waiting=messageQueues.get(originQueue).items;
      const nextKey=`${queueAccountKey()}::${originProject}::${result.thread.id}`;
      messageQueues.update(nextKey,state=>({...state,items:waiting,paused:false}));
      messageQueues.update(originQueue,state=>({...state,items:[]}));
      if(request && draftRef.current.trim()===request.text.trim()) {
        setDraftValue('');setCitations([]);setAttachments([]);setCitedContext(null);
      }
      setThreads(current=>[...current,result.thread]);
      setHistoryLoaded(false);
      setRolloverPending({projectId:originProject,threadId:result.thread.id,request:request?{...request,context:{...request.context,focusScopeTitle:scope?.scopeTitle,contextPressure:freeChatMode}}:null});
      selectActiveThread(result.thread.id);
      setThreadMenuOpen(false);
    } catch(err) {
      if(request)messageQueues.update(originQueue,state=>({...state,paused:true,resume:request}));
      setError(err instanceof Error?err.message:'自动新建对话失败，请重试');
    } finally {rolloverLockRef.current=false;setRollingContext(false);}
  }

  useEffect(()=>{
    if(!rolloverPending || !historyLoaded || busy || settling || sendingRef.current)return;
    if(rolloverPending.projectId!==projectId || rolloverPending.threadId!==activeThreadId){
      setRolloverPending(null);return;
    }
    const request=rolloverPending.request;
    setRolloverPending(null);
    if(request)void sendMessage(request.text,request.context.templateId,request.context.attachments,undefined,request.context.completeClarification,request.context);
  },[rolloverPending,historyLoaded,busy,settling,activeThreadId,projectId]);

  async function createNewThread() {
    if (!canEdit || threadBusy) return;
    if (!threadsReady || rollingContext || rolloverPending) return;
    const targetProject=projectId;
    setThreadBusy(true);
    setError("");
    try {
      const result = await api<{ thread: ChatThread }>(
        `/api/projects/${projectId}/chat/threads`,
        {
          method: "POST",
          body: JSON.stringify({
            ...(focusScopeId&&focusScopeTitle?{scopeId:focusScopeId,scopeTitle:focusScopeTitle}:{projectLevel:true,createNew:true}),
            sourceThreadId: activeThreadIdRef.current,
            agent: agentIdRef.current,
          }),
        },
      );
      if(projectIdRef.current!==targetProject)return;
      setThreads((current) => current.some(thread=>thread.id===result.thread.id)?current:[...current, result.thread]);
      selectActiveThread(result.thread.id);
      setThreadMenuOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "新增对话失败");
    } finally {
      setThreadBusy(false);
    }
  }

  useEffect(() => {
    let alive = true;
    setThreadsReady(false);
    setThreads([]);
    selectActiveThread(null, { syncUrl: false });
    setThreadMenuOpen(false);
    const scopeId = String(focusScopeId || "").trim();
    api<{ threads: ChatThread[]; hasLegacy?: boolean }>(
      `/api/projects/${projectId}/chat/threads?scopeId=${encodeURIComponent(scopeId)}&scopeTitle=${encodeURIComponent(String(focusScopeTitle || "").trim())}`,
    )
      .then(async (result) => {
        if (!alive) return;
        const scoped = result.threads || [];
        const list: ChatThread[] = result.hasLegacy
          ? [
              {
                id: LEGACY_CHAT_THREAD_ID,
                scopeId: "",
                scopeTitle: "",
                title: "历史对话",
                legacy: true,
              },
              ...scoped,
            ]
          : scoped;
        if (!list.length && canEdit && scopeId && focusScopeTitle) {
          const created = await api<{ thread: ChatThread }>(
            `/api/projects/${projectId}/chat/threads`,
            {
              method: "POST",
              body: JSON.stringify({
                scopeId,
                scopeTitle: focusScopeTitle,
                agent: agentIdRef.current,
              }),
            },
          );
          if (!alive) return;
          setThreads([created.thread]);
          selectActiveThread(created.thread.id);
        } else if (!list.length && canEdit && !scopeId) {
          // 首页创建的需求在影响范围产生前也必须有真实 threadId，
          // 否则首条需求只能显示乐观气泡，无法真正发给 AI。
          const created = await api<{ thread: ChatThread }>(
            `/api/projects/${projectId}/chat/threads`,
            {
              method: "POST",
              body: JSON.stringify({
                projectLevel: true,
                agent: agentIdRef.current,
              }),
            },
          );
          if (!alive) return;
          setThreads([created.thread]);
          selectActiveThread(created.thread.id);
        } else {
          setThreads(list);
          const preferred = chooseChatThreadForScope(
            list,
            scopeId,
            preferredThreadIdRef.current,
            activeThreadIdRef.current,
          );
          selectActiveThread(preferred?.id || null);
        }
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : "读取对话失败");
      })
      .finally(() => {
        if (alive) setThreadsReady(true);
      });
    return () => {
      alive = false;
    };
  }, [
    projectId,
    focusScopeId,
    focusScopeTitle,
    canEdit,
  ]);

  // URL 中的 threadId 只是右侧对话选择，不应触发线程列表重取，更不能
  // 间接重置中间影响范围。仅在当前可见列表中切换活动线程即可。
  useEffect(() => {
    if (!threadsReady) return;
    const requested = String(preferredThreadId || "").trim();
    if (!requested || requested === activeThreadIdRef.current) return;
    if (threads.some((thread) => thread.id === requested)) {
      selectActiveThread(requested, { syncUrl: false });
    }
  }, [preferredThreadId, threads, threadsReady]);

  useEffect(() => {
    if (!threadMenuOpen) return;
    const close = (event: MouseEvent) => {
      if (!threadMenuRef.current?.contains(event.target as Node)) {
        setThreadMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [threadMenuOpen]);

  useEffect(() => {
    if (!threadsReady || !activeThreadId) return;
    setError("");
    setActiveForm(null);
    setActiveFormMsgId(null);
    setAiQuestionChecklist("");
    const previousHistoryKey=historySessionKeyRef.current;
    historySessionKeyRef.current=liveSessionKey;
    setMessages(previous=>initialThreadMessages(previousHistoryKey,liveSessionKey,previous));
    setHistoryLoaded(false);

    // 对话线程是右侧独立状态。切换线程时先撤掉上一线程留下的临时
    // 流式 HTML，宿主会继续按原 activeScopeId 展示正式原型；禁止把
    // 上一线程的半成品误当成当前影响范围并带动中间预览切屏。
    onPrototypeLivePreview?.(null);

    const live = getChatLive(liveSessionKey);
    if (live?.busy) {
      // 切回正在生成的项目：恢复思考过程，不要掐断
      applyLiveChrome(live);
    } else {
      resetThinkingUi();
      onPrototypeGeneratingChange?.(false);
    }

    let alive = true;
    let recoveryAbort: AbortController | null = null;
    const unsubLive = subscribeChatLive(liveSessionKey, (snap) => {
      if (!alive) return;
      applyLiveChrome(snap);
    });

    api<{
      messages: Msg[];
      agent?: string;
      pendingSkillSelection?:PendingSkillSelection|null;
      documents?: Partial<Record<DocType, DocState>>;
    }>(`/api/projects/${projectId}/chat/messages?threadId=${encodeURIComponent(activeThreadId)}`)
      .then((r) => {
        if (!alive) return;
        if(r.pendingSkillSelection&&!getChatLive(liveSessionKey)?.busy)patchChatLive(liveSessionKey,{pendingSkillSelection:pendingSkillSelection(r.pendingSkillSelection)});
        const msgs = (r.messages || []) as Msg[];
        if(msgs.some(m=>m.role==='assistant'&&!chatMessageSource(m).agent)){
          // Enrich legacy history independently; unavailable provenance must not delay history or recovery.
          void api<{sources:Record<string,{agent:string}>}>(`/api/projects/${projectId}/chat/runs/provenance?threadId=${encodeURIComponent(activeThreadId)}`)
            .then(({sources})=>{
              if(!alive)return;
              setMessages(previous=>previous.map(message=>!chatMessageSource(message).agent&&sources?.[message.id]
                ? {...message,agent:sources[message.id].agent}:message));
            }).catch(()=>{/* Unknown legacy messages use a neutral label. */});
        }
        // 保留首页首发的乐观气泡，避免空历史回写把「你刚发的内容」冲掉
        setMessages((prev) => {
          const merged = mergeChatHistory(msgs, prev);
          const liveNow = getChatLive(liveSessionKey);
          if (liveNow?.localUserMsg) {
            return mergeChatHistory(merged, [liveNow.localUserMsg]);
          }
          return merged;
        });
        if (r.agent) {agentPreferenceResolvedRef.current=true;setAgentId(r.agent);}
        if (r.documents) {
          // 只回写接口真正返回的文档；禁止用空壳 {content:"", revision:1}
          // 覆盖宿主页已加载的 PRD（左图右 PRD 页曾因此进页变空白）
          const next: Partial<Record<DocType, DocState>> = {};
          if (r.documents.requirements) {
            next.requirements = r.documents.requirements;
          }
          if (r.documents.prd) next.prd = r.documents.prd;
          if (r.documents.prototype) {
            next.prototype = r.documents.prototype;
          }
          setDocs((prev) => ({
            requirements: next.requirements || prev.requirements,
            prd: next.prd || prev.prd,
            prototype: next.prototype || prev.prototype,
          }));
          if (Object.keys(next).length) {
            onDocsUpdatedRef.current?.(next, { committed: true });
          }
        }
        for (let i = msgs.length - 1; i >= 0; i--) {
          if (msgs[i].role !== "assistant") continue;
          const review = extractPrdReviewArtifact(msgs[i].content);
          if (review) {
            onPrdReviewRef.current?.(review);
            break;
          }
        }
        if (variant === "page" && showSidePreview) {
          const checklist = [...msgs]
            .reverse()
            .filter((m) => m.role === "assistant")
            .map((m) => extractAiQuestionChecklist(m.content))
            .find((content): content is string => Boolean(content));
          if (checklist) setAiQuestionChecklist(checklist);
          const savedPreview=savedProjectPreview(r.documents);
          if(savedPreview)setActiveDoc(current=>current||savedPreview);
          for (let i = msgs.length - 1; savedPreview !== "prototype" && i >= 0; i -= 1) {
            if (msgs[i].role !== "assistant") continue;
            if (extractAiQuestionChecklist(msgs[i].content)) {
              setActiveDoc("ai_questions");
              break;
            }
            const arts = extractArtifacts(msgs[i].content);
            const last = arts[arts.length - 1];
            if (last) {
              setActiveDoc(last.type);
              break;
            }
          }
        }
        // 历史回来后若仍在生成，再刷一次实时态，避免被历史逻辑盖掉
        const liveAfter = getChatLive(liveSessionKey);
        if (liveAfter?.busy) applyLiveChrome(liveAfter);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setHistoryLoaded(true);
      });

    // 页面刷新会清空前端内存态；从服务端找回仍在运行的 run，避免显示“已结束”。
    const resumePersistedRun = async () => {
      if (getChatLive(liveSessionKey)?.busy) return;
      try {
        const active = await api<{
          run: { id: string; status: string; agent?:string; failureMessage?: string } | null;
        }>(`/api/projects/${projectId}/chat/runs/active?threadId=${encodeURIComponent(activeThreadId)}`);
        if (!alive || !active.run) return;
        if(getChatLive(liveSessionKey)?.busy)return;
        if(active.run.agent==='canvas'){
          const {run}=await api<{run:CanvasRun|null}>(`/api/projects/${projectId}/prototype-canvas?threadId=${encodeURIComponent(activeThreadId)}`);
          if(alive&&run)publishCanvasRun(run);
          return; // Canvas snapshots own recovery; old chat events belong to earlier attempts.
        }

        recoveryAbort = new AbortController();
        const recoveryGen = beginChatLive(liveSessionKey, recoveryAbort);
        patchChatLive(liveSessionKey, {
          runId: active.run.id,
          statusText: "正在恢复未完成的对话…",
          error: "",
        });
        let sequence = 0;
        let recoveredPrototypeTurn = false;
        while (alive && !recoveryAbort.signal.aborted) {
          const result = await api<{
            run: { status: string; failureMessage?: string };
            events: Array<Record<string, unknown>>;
          }>(
            `/api/projects/${projectId}/chat/runs/${encodeURIComponent(active.run.id)}/events?after=${sequence}`,
          );
          for (const event of result.events || []) {
            void recordChatGenerationDraft(event,{owner:draftOwner,projectId,runId:active.run.id}).catch(()=>{});
            patchChatLive(liveSessionKey,replayChatProgress(getChatLive(liveSessionKey),event));
            sequence = Math.max(sequence, Number(event.sequence || 0));
            if (event.type === "user_message") {
              const recoveredDefer = deferPreviewDocsForUserMessage(
                String(event.content || ""),
              );
              deferPreviewDocsRef.current = new Set(recoveredDefer);
              recoveredPrototypeTurn = recoveredDefer.includes("prototype");
              patchChatLive(liveSessionKey, { deferPreviewDocs: recoveredDefer });
              if (recoveredPrototypeTurn) {
                onPrototypeLivePreview?.(null);
                onPrototypeGeneratingChange?.(true);
              }
              continue;
            }
            if (event.type === "scope_bindings_saved") {
              if (projectIdRef.current === projectId) {
                onScopeBindingsSavedRef.current?.({
                  revision: Number(event.revision || 0),
                  bindings: Array.isArray(event.bindings) ? event.bindings : [],
                  navOrder: Array.isArray(event.navOrder)
                    ? (event.navOrder as string[])
                    : undefined,
                });
              }
              continue;
            }
            if(event.type==='assistant_message'&&event.id&&typeof event.content==='string'){
              const reply:Msg={id:String(event.id),role:'assistant',content:event.content,...(typeof event.agent==='string'?{agent:event.agent}:{}),...(typeof event.model==='string'?{model:event.model}:{}),locallyDelivered:true};
              if(alive) publishChatAssistant(liveSessionKey,recoveryGen,reply);
              continue;
            }
            if (event.type !== "document_saved") continue;
            const docType = String(event.docType || "") as DocType;
            if (!(["requirements", "prd", "prototype"] as string[]).includes(docType)) continue;
            const next = {
              content: String(event.content || ""),
              revision: Number(event.revision || 1),
            };
            docsRef.current = { ...docsRef.current, [docType]: next };
            onDocsUpdatedRef.current?.(
              { [docType]: next },
              { committed: true, prototypeReady: docType === "prototype" },
            );
            if (docType === "prototype") markChatPrototypeCommitted(liveSessionKey);
            if (alive) setDocs((d) => ({ ...d, [docType]: next }));
          }
          if (result.run.status === "running" || result.run.status === "queued") {
            patchChatLive(liveSessionKey, { statusText: "后台仍在处理…" });
            await new Promise((resolve) => window.setTimeout(resolve, 1000));
            continue;
          }
          const fresh = await api<{
            messages: Msg[];
            documents?: Partial<Record<DocType, DocState>>;
          }>(`/api/projects/${projectId}/chat/messages?threadId=${encodeURIComponent(activeThreadId)}`);
          if (alive) setMessages((prev) => mergeChatHistory(fresh.messages || [], prev));
          if (fresh.documents) {
            docsRef.current = { ...docsRef.current, ...fresh.documents } as Record<DocType, DocState>;
            onDocsUpdatedRef.current?.(fresh.documents, { committed: true });
            if (alive) setDocs((d) => ({ ...d, ...fresh.documents }));
          }
          const freshBindings = await api<{
            revision: number;
            bindings: unknown[];
            navOrder?: string[];
          }>(`/api/projects/${projectId}/scope-bindings`).catch(() => null);
          if (freshBindings && projectIdRef.current === projectId) {
            onScopeBindingsSavedRef.current?.(freshBindings);
          }
          if (result.run.status !== "succeeded") {
            if (recoveredPrototypeTurn) onPrototypeLivePreview?.(null);
            patchChatLive(liveSessionKey, {
              error: result.run.failureMessage || "本轮未完成回填，请重试",
            });
          }
          if (recoveredPrototypeTurn) onPrototypeGeneratingChange?.(false);
          deferPreviewDocsRef.current = new Set();
          patchChatLive(liveSessionKey, { deferPreviewDocs: [] });
          break;
        }
        endChatLive(liveSessionKey, recoveryGen);
      } catch {
        // 没有活动任务或瞬时网络失败不影响正常历史加载。
      }
    };
    void resumePersistedRun();

    void refreshAgentsStatus();
    return () => {
      alive = false;
      recoveryAbort?.abort();
      // 离开对话页 / 切换项目：只摘掉本页订阅，生成继续在后台跑
      unsubLive();
    };
  }, [projectId, activeThreadId, threadsReady, liveSessionKey]);

  async function refreshSelectedAgent(force=false){
    const selectedId=agentIdRef.current;
    const result=await api<{agents:ChatAgentStatus[]}>(`/api/agents/status?agent=${encodeURIComponent(selectedId)}${force?'&force=1':''}`);
    setAgents(previous=>[...previous.filter(item=>!result.agents.some(next=>next.id===item.id)),...result.agents]);
  }
  useEffect(()=>{void refreshSelectedAgent().catch(()=>undefined);},[agentId]);
  useEffect(()=>{let live=true;void api<{settings:ChatAgentSettings}>("/api/agents/configuration").then(result=>{if(live&&result.settings.defaultAgent&&!agentPreferenceResolvedRef.current)setAgentId(result.settings.defaultAgent);}).catch(()=>undefined);return()=>{live=false;};},[]);

  async function refreshAgentsStatus(): Promise<ChatAgentStatus[]> {
    try {
      const r = await api<{
        agents?: ChatAgentStatus[];
        settings?: ChatAgentSettings;
      }>("/api/agents/status");
      const list = r.agents || [];
      setAgents(list);
      const preferred = r.settings?.defaultAgent || "";
      if (preferred&&!agentPreferenceResolvedRef.current) setAgentId(preferred);
      const id = agentPreferenceResolvedRef.current?agentIdRef.current:(preferred || agentIdRef.current);
      const info = list.find((a) => a.id === id);
      if (info) {
        setAgentAvailable(info.available);
      } else {
        setAgentAvailable(null);
      }
      return list;
    } catch {
      return [];
    }
  }

  function usableVisionAgent(
    list: ChatAgentStatus[],
    id: string,
  ): ChatAgentStatus | undefined {
    const info = list.find((item) => item.id === id);
    if (!info?.available || info.authOk === false) return undefined;
    return info.visionCapable ? info : undefined;
  }

  /** 图片刚上传即校验；服务端发送前还会再次做同样的权威校验。 */
  async function ensureVisionAgentForAttachments(
    next: AttachmentPick[],
  ): Promise<boolean> {
    if (!next.some((item) => isImageAttachmentFilename(item.filename))) {
      return true;
    }
    const list = agents.length ? agents : await refreshAgentsStatus();
    const current = usableVisionAgent(list, agentIdRef.current);
    if (current) return true;
    const fallback = ["codex", "cursor", "hermes"]
      .map((id) => usableVisionAgent(list, id))
      .find(Boolean);
    if (!fallback) {
      setError(
        "当前没有可用的识图 Agent。请在侧栏「Agent」中绑定并登录 Codex、Cursor，或为 Hermes 配置视觉模型。",
      );
      return false;
    }
    const previous = labelForAgent(agentIdRef.current);
    await selectChatAgent(
      fallback.id as "hermes" | "deepseek" | "kimi" | "glm" | "qwen" | "codex" | "codebuddy" | "harness" | "cursor",
    );
    agentIdRef.current = fallback.id;
    setAttachHint("");
    setVisionSwitchHint({
      text: `${previous} 不支持识图，已自动切换至 ${fallback.label}`,
      imageIds: next.filter((item) => isImageAttachmentFilename(item.filename)).map((item) => item.id),
    });
    return true;
  }

  async function selectChatAgent(
    id: "xiaop" | "hermes" | "deepseek" | "kimi" | "glm" | "qwen" | "codex" | "codebuddy" | "harness" | "cursor" | "openclaw",
  ) {
    if (busy || agentSwitchBusy) return;
    setAgentMenuOpen(false);
    if (agentId === id) return;
    setConversationModel("");
    setAgentSwitchBusy(true);
    setError("");
    agentPreferenceResolvedRef.current=true;
    setAgentId(id);
    try {
      const r = await api<{
        settings: ChatAgentSettings;
        agents: ChatAgentStatus[];
      }>("/api/agents/selection", {
        method: "PUT",
        body: JSON.stringify({ defaultAgent: id }),
      });
      if (r.agents?.length) setAgents(r.agents);
      const info = (r.agents || []).find((a) => a.id === id);
      setAgentAvailable(info?.available ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换智能体失败");
      await refreshAgentsStatus();
    } finally {
      setAgentSwitchBusy(false);
    }
  }

  function agentStatusHint(id: (typeof CHAT_SWITCHABLE_AGENTS)[number]): string {
    const info = agents.find((a) => a.id === id);
    if (!info) return "";
    if (isApiProvider(id) && info.authOk === false) return "未配置密钥";
    if (!info.available) return "未检测到";
    if (
      (isApiProvider(id) || id === "codebuddy" || id === "harness" || id === "codex" || id === "cursor" || id === "openclaw") &&
      info.authOk === false
    ) {
      return isApiProvider(id) ? "未配置密钥" : "未登录";
    }
    return info.currentModel || "已安装";
  }

  useEffect(() => {
    if (!agentMenuOpen) return;
    const onDoc = (e: MouseEvent) => {
      const el = agentMenuRef.current;
      if (el && !el.contains(e.target as Node)) setAgentMenuOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setAgentMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [agentMenuOpen]);

  useEffect(() => {
    if (busy) setAgentMenuOpen(false);
  }, [busy]);

  useEffect(()=>{
    if(!chatLogRef.current||!chatLogContentRef.current)return;
    const follower=createChatScrollFollower(chatLogRef.current,chatLogContentRef.current);chatFollowerRef.current=follower;
    return()=>{follower.destroy();chatFollowerRef.current=null;};
  },[projectId]);
  useEffect(()=>{
    chatFollowerRef.current?.schedule();
  },[messages,streaming,thinking,nativeEvents,agentMessages,toolCalls,statusText,activeForm,nodeSkillRequest,prototypeScopeRequest,busy]);
  useEffect(()=>{if(busy)chatFollowerRef.current?.resume();},[busy]);

  const draftResizeFrame=useRef<number|null>(null);
  useEffect(()=>()=>{if(draftResizeFrame.current!==null)cancelAnimationFrame(draftResizeFrame.current);},[]);
  function scheduleDraftResize(){
    if(typeof CSS!=='undefined'&&CSS.supports('field-sizing','content'))return;
    if(draftResizeFrame.current!==null)return;
    draftResizeFrame.current=requestAnimationFrame(()=>{draftResizeFrame.current=null;resizeDraftInput(draftInputRef.current);});
  }
  function resizeDraftInput(el: HTMLTextAreaElement | null) {
    if (!el) return;
    if(typeof CSS!=='undefined'&&CSS.supports('field-sizing','content')){el.style.removeProperty('height');return;}
    el.style.height = `${INPUT_MIN_H}px`;
    const next = Math.min(Math.max(el.scrollHeight, INPUT_MIN_H), INPUT_MAX_H);
    el.style.height = `${next}px`;
  }

  function setDraftValue(value: string) {
    draftRef.current = value;
    syncDraftEmpty(value);
    const el = draftInputRef.current;
    if (el && el.value !== value) el.value = value;
    resizeDraftInput(el);
    if (sendButtonRef.current) {
      sendButtonRef.current.disabled = !canEdit || !value.trim();
    }
  }

  // busy / 表单切换可能改变输入区布局，重新校准一次高度；普通按键在 onChange
  // 中直接更新 DOM，不触发整棵 ChatSession 重渲染。
  useEffect(() => {
    const el = draftInputRef.current;
    resizeDraftInput(el);
  }, [busy, activeForm]);

  // 思考 / 输出计时：busy 期间每秒刷新「已用时」
  useEffect(() => {
    if (!busy) {
      thinkStartedAtRef.current = null;
      setThinkElapsedSec(0);
      return;
    }
    if (thinkStartedAtRef.current == null) {
      thinkStartedAtRef.current = Date.now();
    }
    const tick = () => {
      const start = thinkStartedAtRef.current;
      if (start == null) return;
      setThinkElapsedSec(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  // 图片任务没有真实百分比：只做阶段动画，不能爬到 96% 冒充即将完成。
  useEffect(() => {
    const ocrNoise = looksLikeOcrNoise(streaming);
    const hasProduct =
      Boolean(extractQuestionForm(streaming)) ||
      Boolean(extractArtifacts(streaming).length);
    if (!busy || hasProduct) {
      if (!busy) {
        setImageOcrActive(false);
        setOcrProgress(0);
      }
      return;
    }
    if (!imageOcrActive && !ocrNoise) return;
    if (!imageOcrActive && ocrNoise) setImageOcrActive(true);

    setOcrProgress((p) => Math.max(p, 8));
    const key = liveSessionKeyRef.current;
    const timer = window.setInterval(() => {
      setOcrProgress((p) => {
        if (p >= 85) return p;
        const next = Math.min(85, p + (p < 40 ? 1.6 : p < 70 ? 0.7 : 0.2));
        // 同步进 live，避免其它 patch 通知时快照仍是起始 6%
        if (key) patchChatLive(key, { ocrProgress: next });
        return next;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [busy, streaming, imageOcrActive]);

  // 需求评审不等最终消息落库才回填：流式正文一出现就同步到右侧预览。
  // extractPrdReviewArtifact 同时兼容闭合与尚未闭合的 artifact。
  useEffect(() => {
    const review = extractPrdReviewArtifact(streaming);
    if (review) onPrdReviewRef.current?.(review);
  }, [streaming]);

  useEffect(() => {
    // 等历史加载完再自动发送，避免空列表回写冲掉首条展示
    if (!historyLoaded) return;
    if (!autoMessage || started.current || !canEdit || !workModeReady || !threadsReady || !activeThreadId || busy) return;
    started.current = true;
    void sendMessage(autoMessage);
  }, [historyLoaded, autoMessage, canEdit, projectId, workModeReady, interactionMode, threadsReady, activeThreadId, busy]);

  const autoSendConsumed = useRef<string | null>(null);
  useEffect(() => {
    if (!autoSendMessage) {
      // 一次自动发送已经被父级消费。允许后续再次发送完全相同的指令，
      // 例如 PRD 未改动时点击「重新评审」。这里只防同一轮重复 effect，
      // 不能把消息文本当成跨轮次的永久幂等键。
      autoSendConsumed.current = null;
      return;
    }
    const msg = autoSendMessage.trim();
    if (!msg || !canEdit) return;
    // 首次打开对话时需要先创建/选中真实线程并加载历史。
    // 未就绪前不能提前消费自动任务，否则 sendMessage 会因缺少 threadId 返回，
    // 表现为第一次点击没有反应、第二次才正常。
    if (!threadsReady || !historyLoaded || !activeThreadId) return;
    // busy 时等空闲再发，不要清空父级，否则会丢单
    if (busy) return;
    if (autoSendConsumed.current === msg) {
      onAutoSendConsumed?.();
      return;
    }
    autoSendConsumed.current = msg;
    onAutoSendConsumed?.();
    void sendMessage(
      msg,
      autoSendTemplateId || undefined,
      undefined,
      autoSendRestoreText || undefined,
    );
  }, [autoSendMessage, autoSendTemplateId, autoSendRestoreText, canEdit, busy, projectId, threadsReady, historyLoaded, activeThreadId]);

  useEffect(()=>{
    if(busy)return;
    if(interactionMode==='chat'){setActiveForm(null);setActiveFormMsgId(null);return;}
    const latest=[...messages].reverse().find(message=>message.role==='assistant');
    if(!latest){setActiveForm(null);setActiveFormMsgId(null);return;}
    const index=messages.indexOf(latest);
    const answered=messages.slice(index+1).some(message=>message.role==='user'&&message.content.startsWith('[form answers'));
    if(answered||readChatExecutionMeta(latest.content)?.savedDocs?.length){setActiveForm(null);setActiveFormMsgId(null);return;}
    const form=extractQuestionForm(latest.content);
    if(form)pendingFormAttachmentsRef.current=formAttachmentsFromHistory(messages,latest.id,projectId);
    setActiveForm(form);setActiveFormMsgId(form?latest.id:null);
  },[messages,busy,projectId,interactionMode]);

  function applyParsed(text: string, msgId?: string) {
    const checklist = extractAiQuestionChecklist(text);
    if (checklist) {
      setAiQuestionChecklist(checklist);
      if (variant === "page" && showSidePreview) {
        setActiveDoc("ai_questions");
      }
    }
    const form = interactionMode==='chat'||readChatExecutionMeta(text)?.savedDocs?.length ? null : extractQuestionForm(text);
    if (form) {
      pendingFormAttachmentsRef.current = [
        ...(lastSentContextRef.current?.attachments || []),
      ];
    }
    setActiveForm(form);
    setActiveFormMsgId(form && msgId ? msgId : form ? "streaming" : null);
    const expected = expectedStreamDocRef.current;
    const arts = dedupeArtifactsByType(extractArtifacts(text, expected));
    const defer = deferPreviewDocsRef.current;
    // Reply artifacts are a transport draft. The committed document is loaded
    // from document_saved/API and must not be replaced by an older/plain reply.
    const visibleArts = arts.filter((a) => !defer.has(a.type));
    if(msgId&&variant==='page'&&showSidePreview&&!openedReplyLinksRef.current.has(msgId)){
      openedReplyLinksRef.current.add(msgId);
      if(!arts.length&&!readChatExecutionMeta(text)?.savedDocs?.length){const url=firstChatWebLink(stripFormAndArtifact(stripChatExecutionMeta(text)));if(url){setWebPreviewUrl(url);setChatWidth(33);}}
    }

    if (visibleArts.length && variant === "page" && showSidePreview) {
      const last = visibleArts[visibleArts.length - 1];
      setActiveDoc(last.type);
    }
  }

  function updateDoc(type: DocType, next: DocState) {
    setDocs((d) => ({ ...d, [type]: next }));
    onDocsUpdated?.({ [type]: next });
  }

  const openingStudioRef=useRef(false);
  async function openPrototypeStudio(scopeId?:string) {
    if(openingStudioRef.current)return;
    const targetProject=projectId,threadId=activeThreadIdRef.current;
    openingStudioRef.current=true;
    try{
      let drawingPage:string|undefined;
      if(canEdit&&nativeDrawings.some(d=>!d.id.startsWith('streaming:'))){
        const sourceFor=(drawing:typeof nativeDrawings[number])=>{
          const live=nativeDrawingSources.current.get(nativeDrawingIdentity+'::'+drawing.id);if(live)return live;
          try{const draft=JSON.parse(localStorage.getItem(`pm-chat-drawing:${generationDraftOwner()}:${nativeDrawingIdentity}:${drawing.id}`)||'null');
            if(draft?.base===drawing.source)return validateDrawingSource(drawing.kind,draft.source);
          }catch{/* Fall back to the validated message source. */}
          return drawing.source;
        };
        let carried=false;
        for(let attempt=0;attempt<2;attempt++){
          const latest=await api<{revision:number;bindings:ScopeBindingOverride[];navOrder?:string[]}>(`/api/projects/${targetProject}/scope-bindings`);
          const next=chatDrawingStudioBindings(latest.bindings,latest.navOrder||[],nativeDrawings,threadId||'',sourceFor);
          drawingPage=activeDrawing?next.pages.get(activeDrawing.id):undefined;
          if(!next.changed){carried=true;break;}
          try{await api(`/api/projects/${targetProject}/scope-bindings`,{method:'PUT',body:JSON.stringify({revision:latest.revision,bindings:next.bindings,navOrder:next.navOrder})});carried=true;break;}
          catch(error){if(attempt||!(error instanceof Error)||!/409|版本|冲突/.test(error.message))throw error;}
        }
        if(!carried)throw new Error('图稿带入失败，请重试');
      }
      if(projectIdRef.current!==targetProject||activeThreadIdRef.current!==threadId)return;
      const params=new URLSearchParams();if(threadId)params.set('threadId',threadId);
      const pageId=scopeId||drawingPage;if(pageId){params.set('pageId',pageId);params.set('view','page');}
      navigate(`/projects/${targetProject}/prototype-studio${params.size?'?'+params.toString():''}`);
    }catch(error){setError(error instanceof Error?error.message:'图稿带入失败，请重试');}
    finally{openingStudioRef.current=false;}
  }

  function openDoc(type: DocType) {
    setWebPreviewUrl(null);
    if (type === "prototype" && !(showSidePreview && variant === "page")) {
      openPrototypeStudio();
      return;
    }
    if (showSidePreview) setActiveDoc(type);
    // 原型工作室抽屉没有对话内嵌预览，要通知宿主切右侧页签
    onOpenDoc?.(type);
  }

  /** 立刻恢复输入区（不等待后端关掉流） */
  function applyCancelUi() {
    onPrototypeLivePreview?.(null);
    setStreaming("");
    setThinking("");
    setStatusText("");
    setLogicSteps([]);
    setLogicTitle("处理步骤");
    pendingActionRef.current = null;
    setPendingAction(null);
    expectedStreamDocRef.current = null;
    setImageOcrActive(false);
    setOcrProgress(0);
    setError("");
    setBusy(false);
    setAttachHint("已停止生成");
    window.setTimeout(() => {
      setAttachHint((h) => (h === "已停止生成" ? "" : h));
    }, 2000);
    const held = cancelledComposerRef.current;
    if (held) {
      setDraftValue(held.text); setCitations(held.context.citations); setAttachments(held.context.attachments); setCitedContext(held.context.cited);
      return;
    }
    const restoreText = lastSentDraftRef.current;
    if (restoreText) setDraftValue(restoreText);
    if (!gotAssistantRef.current) {
      const restoreId = localUserMsgIdRef.current;
      const ctx = lastSentContextRef.current;
      if (restoreId) {
        setMessages((m) => m.filter((x) => x.id !== restoreId));
      }
      if (ctx) {
        setCitations(ctx.citations);
        setAttachments(ctx.attachments);
        setCitedContext(ctx.cited);
      }
    }
  }

  async function sendQueuedImmediately(id: string) {
    if (!canEdit || cancelling || immediateLockRef.current || immediateRequest) return;
    if (!messageQueues.get(queueKey).items.find(m => m.id === id)?.text.trim()) return;
    const targetKey = queueKey;
    const targetLiveKey = liveSessionKey;
    immediateLockRef.current = true;
    messageQueues.update(targetKey, s => ({...s, paused:true}));
    setCancelling(true);
    setError('');
    try {
      if (busy || sendingRef.current || getChatLive(targetLiveKey)?.busy) {
        cancelledComposerRef.current = {text:draftRef.current, context:composerContext()};
        await abortChatStream(projectId);
        if (liveSessionKeyRef.current !== targetLiveKey) return;
        applyCancelUi();
      }
      if (liveSessionKeyRef.current === targetLiveKey) setImmediateRequest({key:targetKey,id});
    } catch (err) {
      if (liveSessionKeyRef.current === targetLiveKey) setError(err instanceof Error ? err.message : '停止生成失败，请重试');
    } finally {
      immediateLockRef.current = false;
      setCancelling(false);
    }
  }

  function pauseGeneration() {
    const request = activeQueuedRequests.get(queueKey) || messageQueues.get(queueKey).active;
    if (!request) return;
    const partial = getChatLive(liveSessionKey)?.streaming || streaming || '';
    const text = partial.trim() ? `${request.text}\n\n【继续被中断的任务】请基于当前正式文档和以下未完成草稿继续完成原指令，重新校验后再提交。草稿仅供参考，不代表已保存。\n<unfinished-draft>\n${partial.slice(-30000)}\n</unfinished-draft>` : request.text;
    cancelledComposerRef.current = { text: draftRef.current, context: composerContext() };
    messageQueues.update(queueKey, s => ({ ...s, paused: true, resume: { ...request, text } }));
    setCancelling(true);
    void abortChatStream(projectId)?.catch(err=>setError(err.message)).finally(()=>setCancelling(false));
    applyCancelUi();
  }
  function resumeGeneration() {
    if (busy || cancelling || sendingRef.current) return;
    const held = messageQueues.get(queueKey).resume;
    messageQueues.update(queueKey,s=>({...s, paused:false,resume:null}));
    setError('');
    if (held) void sendMessage(held.text, held.context.templateId, held.context.attachments, undefined, held.context.completeClarification, held.context);
  }

  function submitComposer(text: string) {
    if (!canEdit || !workModeReady || !text.trim() || !activeThreadId) return;
    if(variant==='page'&&showSidePreview){const url=firstChatWebLink(text);if(url){setWebPreviewUrl(url);setChatWidth(33);}}
    if (shouldQueueComposerSubmission(messageQueues.get(queueKey), {
      busy,
      cancelling,
      sending: sendingRef.current || !historyLoaded || rolloverLockRef.current || Boolean(rolloverPending),
    })) {
      messageQueues.enqueue(queueKey, { id: crypto.randomUUID(), text: text.trim(), context: composerContext() });
      setDraftValue(''); setCitations([]); setAttachments([]); setCitedContext(null);
    } else void sendMessage(text);
  }

  function restorePendingSubmission(request:{id?:string;text:string;restoreText?:string;createdAt?:number;anchorMessageId?:string;context:QueueContext}){
    if(request.id&&consumedComposerRequestsRef.current.has(request.id)||composerRequestAlreadySubmitted(request,messages)){clearPendingComposerSubmission(pendingComposerKey);return;}
    if(!draftRef.current.trim()&&!attachments.length){setDraftValue(request.restoreText||request.text);setAttachments([...request.context.attachments]);setCitations([...request.context.citations]);setCitedContext(request.context.cited);}
  }
  function consumeComposerSubmission(text:string,context:QueueContext,restoreText?:string){
    if(shouldClearSubmittedText(draftRef.current,text,restoreText))setDraftValue('');
    setAttachments(current=>remainingComposerItems(current,context.attachments));
    setCitations(current=>remainingComposerItems(current,context.citations));
    setCitedContext(current=>current===context.cited?null:current);
  }

  async function sendMessage(
    text: string,
    templateId?: string,
    attachOverride?: AttachmentPick[],
    restoreText?: string,
    completeClarification = false,
    queuedContext?: QueueContext,
  ) {
    const content = text.trim();
    if (!content || busy || sendingRef.current) return;
    if (!historyLoaded || rolloverLockRef.current) return;
    if(!queuedContext&&variant==='page'&&showSidePreview){const url=firstChatWebLink(content);if(url){setWebPreviewUrl(url);setChatWidth(33);}}
    const submissionContext=snapshotComposerSubmission(queuedContext||composerContext(),attachOverride);
    const screenshotReconstruction=isScreenshotReconstructionRequest(content);
    if(screenshotReconstruction&&!submissionContext.attachments.some(isImageInput)){setError('请附上要还原的截图后再发送');return;}
    if(screenshotReconstruction)templateId=SCREENSHOT_RECONSTRUCTION_ID;
    // Natural-language tasks are classified by AI on the server before execution.
    // Only explicit UI commands and already-confirmed Skill submissions bypass that step.
    const nodeKind=flowNodeSkillKind(content)||(templateId&&confirmedNodeSkill.current?.id===templateId?confirmedNodeSkill.current.kind:null);
    const skillContextKey=`${projectId}::${activeThreadIdRef.current}::${agentIdRef.current}`;
    if(!templateId&&nodeKind){
      const previous=confirmedNodeSkill.current;
      if(content.startsWith('[form answers — req_clarify]')&&previous?.key===skillContextKey&&previous.kind===nodeKind)templateId=previous.id;
      else {const context=submissionContext;consumeComposerSubmission(content,context,restoreText);const request={id:crypto.randomUUID(),createdAt:Date.now(),anchorMessageId:messages.at(-1)?.id,kind:nodeKind,agent:context.agent,projectId,threadId:activeThreadIdRef.current,text:content,attachOverride,restoreText,completeClarification,context};writePendingComposerSubmission(pendingComposerKey,{kind:'skill',request});setNodeSkillRequest(request);return;}
    }
    // A confirmed scope plan is a per-turn authorization, not a global chat/memory setting.
    let needsScopePlan=false;
    try{needsScopePlan=needsPrototypeScopePlan({kind:nodeKind,templateId,mode:queuedContext?.interactionMode??interactionMode,message:content,hasCurrentPage:Boolean(docsRef.current.prototype.content.trim()),hasCurrentScope:Boolean(submissionContext.focusScopeId&&submissionContext.focusScopeTitle)});}catch(err){setError(err instanceof Error?err.message:'影响范围清单无效，请重新确认');return;}
    if(needsScopePlan&&templateId){
      const context=submissionContext;
      consumeComposerSubmission(content,context,restoreText);
      const history=messages.map(m=>(m.role==='user'?'用户：':'助手：')+stripFormAndArtifact(stripChatExecutionMeta(m.content))).join('\n\n');
      const brief=[history,'本轮要求：'+content,'当前需求分析：'+docsRef.current.requirements.content,'当前 PRD：'+docsRef.current.prd.content,'当前页面：'+JSON.stringify({scopeId:context.focusScopeId,surfaceId:context.focusSurfaceId,title:context.focusScopeTitle}),'本轮引用：'+JSON.stringify({citations:context.citations,cited:context.cited})].filter(Boolean).join('\n\n');
      const request={id:crypto.randomUUID(),createdAt:Date.now(),projectId,threadId:activeThreadIdRef.current,anchorMessageId:messages.at(-1)?.id,text:content,templateId,attachOverride,restoreText,completeClarification,context,brief};writePendingComposerSubmission(pendingComposerKey,{kind:'scope',request});setPrototypeScopeRequest(request);
      return;
    }
    const nextUsage=measureChatContext(messages,content);
    if(shouldRolloverChatContext(queuedContext?.interactionMode??interactionMode,nextUsage.exceeded,error,messages.length>0)) {
      if((queuedContext?.interactionMode??interactionMode)!=='chat'&&measureChatContext([],content).exceeded) {setError('本条消息已超过会话容量，请缩短内容或使用附件提交');return;}
      await rolloverContext({id:crypto.randomUUID(),text:content,context:{...(queuedContext||composerContext()),templateId,completeClarification,attachments:attachOverride||queuedContext?.attachments||attachments}});
      return;
    }
    const isPrdReviewTurn = content.startsWith("[next — review_prd]");
    prdReviewTurnRef.current = isPrdReviewTurn;
    const sendProjectId = projectId;
    const sendThreadId = activeThreadIdRef.current;
    const sendInteractionMode = queuedContext?.interactionMode ?? interactionMode;
    if (!sendThreadId) {
      setError("请先新增或选择一个对话");
      return;
    }
    const sendLiveKey = `${sendProjectId}::${sendThreadId}`;
    clearPendingComposerSubmission(pendingComposerKey);
    if(nodeSkillRequest)consumedComposerRequestsRef.current.add(nodeSkillRequest.id);
    if(prototypeScopeRequest)consumedComposerRequestsRef.current.add(prototypeScopeRequest.id);
    sendingRef.current = true; setSettling(true);
    cancelledComposerRef.current = null;
    const requestContext = submissionContext;
    activeRequestRef.current = { id: crypto.randomUUID(), text: content, context: { ...requestContext, templateId, completeClarification } };
    activeQueuedRequests.set(queueKey, activeRequestRef.current);
    messageQueues.update(queueKey,s=>({...s, active:activeRequestRef.current, awaitingConfirmation:false}));
    const sendAgent = requestContext.agent;
    const citationIds = requestContext.citations.map((c) => c.id);
    const attachmentMeta = attachOverride
      ? [...attachOverride]
      : [...requestContext.attachments];
    const attachmentIds = attachmentMeta.map((a) => a.id);
    const citationMeta = [...requestContext.citations];
    const citedMeta = requestContext.cited;
    const hasImageAttach = attachmentMeta.some((a) =>
      isImageAttachmentFilename(a.filename),
    );
    const docsBeforeThisSend = { ...docsRef.current };
    docsBeforeSendRef.current = docsBeforeThisSend;
    onPrototypeLivePreview?.(null);
    prototypeSavedThisTurnRef.current = false;
    let prototypeSavedThisRun = false;
    if (hasImageAttach) {
      ocrRetryPayloadRef.current = {
        message: content,
        attachments: attachmentMeta,
      };
    }
    const ac = new AbortController();
    setPrototypeScopeRequest(null);
    const genId = beginChatLive(sendLiveKey, ac);
    const runId = `${sendProjectId}-${Date.now()}-${genId}`;
    patchChatLive(sendLiveKey, { runId });
    lastSentDraftRef.current = (restoreText?.trim() || content).replace(/^\s*-\s*样式Skill\s*[:：].*$/gm, "").trim();
    lastSentContextRef.current = {
      citations: citationMeta,
      attachments: attachmentMeta,
      cited: citedMeta,
    };
    gotAssistantRef.current = false;
    const localId = `local-${Date.now()}`;
    localUserMsgIdRef.current = localId;

    thinkStartedAtRef.current = Date.now();
    setThinkElapsedSec(0);
    setError("");
    if(nodeKind==='prd'&&showSidePreview)setActiveDoc('prd');
    setActiveForm(null);
    setActiveFormMsgId(null);
    if(content.startsWith('[form answers —'))pendingFormAttachmentsRef.current=[];
    if (hasImageAttach) lastOcrSnippetRef.current = "";
    const currentLabel = labelForAgent(sendAgent);
    const pendingNext = isSystemUserMessage(content)
      ? (() => {
          const display = formatUserMessageForDisplay(content);
          return display.kind === "action" || display.kind === "form"
            ? display.title
            : "处理中";
        })()
      : null;
    const deferDocs = deferPreviewDocsForUserMessage(content);
    deferPreviewDocsRef.current = new Set(deferDocs);
    const expectedStreamDoc = expectedDocTypeFromUserMessage(content);
    expectedStreamDocRef.current = expectedStreamDoc;
    const isPrototypeTurn =
      expectedStreamDoc === "prototype" || deferDocs.includes("prototype");
    if (isPrototypeTurn) {
      prototypeGenerationFocusScopesRef.current =
        parsePrototypeFocusScopes(content);
      onPrototypeGeneratingChange?.(true);
    }
    pendingActionRef.current = pendingNext;
    let localContent = content;
    if (citationMeta.length || attachmentMeta.length || citedMeta) {
      const bits = [content, ""];
      if (citedMeta) {
        bits.push(
          `【一键引用知识库${citedMeta.query ? ` · 检索：${citedMeta.query}` : ""}】`,
        );
      }
      if (citationMeta.length) {
        bits.push("【已引用知识库】");
        for (const c of citationMeta) {
          bits.push(`- ${c.title}${c.heading ? ` > ${c.heading}` : ""}`);
        }
      }
      if (attachmentMeta.length) {
        bits.push("【附件】");
        for (const attachment of attachmentMeta) {
          bits.push(
            isImageAttachmentFilename(attachment.filename)
              ? attachmentMarkdown(sendProjectId, attachment)
              : `- ${attachment.filename}`,
          );
        }
      }
      localContent = bits.join("\n");
    }
    const localUserMsg = {
      id: localId,
      role: "user" as const,
      content: localContent,
    };
    patchChatLive(sendLiveKey, {
      // 首轮先识别操作类型并可能弹结构化表单；收到服务端 ocr phase 后才开始识图。
      imageOcrActive: false,
      ocrProgress: 0,
      statusText: hasImageAttach
        ? "正在识别操作类型…"
        : `已发送，正在连接 ${currentLabel}…`,
      pendingAction: pendingNext,
      deferPreviewDocs: deferDocs,
      localUserMsg:requestContext.skillContinuationRunId?null:localUserMsg,
      error: "",
    });
    if(!requestContext.skillContinuationRunId)setMessages((m) => upsertLocalUserMessage(m, localUserMsg));
    consumeComposerSubmission(content,requestContext,restoreText);

    const uiAttached = () => isChatLiveUiAttached(sendLiveKey);
    const stillCurrent = () => isChatLiveCurrent(sendLiveKey, genId);
    let deliveredArtifact=false,receivedFinalReply=false;
    let responseStatus:number|undefined;
    let lastSequence = 0;
    let cancelLiveTextUpdate = () => {};

    /** 网络断开不重跑 AI：按 runId 等后台结束，再回读唯一正式消息和文档。 */
    const recoverInterruptedRun = async (): Promise<boolean> => {
      let failures=0;
      while (stillCurrent() && !isChatLiveCancelled(sendLiveKey)) {
        if (!stillCurrent() || isChatLiveCancelled(sendLiveKey)) return false;
        try {
          const recovered = await api<{
            run: {
              status: string;
              failureMessage?: string;
              deliveryStatus?: string;
              lastSequence?: number;
            };
            events: Array<Record<string, unknown>>;
          }>(
            `/api/projects/${sendProjectId}/chat/runs/${encodeURIComponent(runId)}/events?after=${lastSequence}`,
          );
          failures=0;
          for (const event of recovered.events || []) {
            void recordChatGenerationDraft(event,{owner:draftOwner,projectId:sendProjectId,runId}).catch(()=>{});
            patchChatLive(sendLiveKey,replayChatProgress(getChatLive(sendLiveKey),event));
            lastSequence = Math.max(lastSequence, Number(event.sequence || 0));
            if(event.type==='assistant_message'&&event.id&&typeof event.content==='string'){
              const reply:Msg={id:String(event.id),role:'assistant',content:event.content,...(typeof event.agent==='string'?{agent:event.agent}:{}),...(typeof event.model==='string'?{model:event.model}:{}),locallyDelivered:true};
              publishChatAssistant(sendLiveKey,genId,reply);
              gotAssistantRef.current=true;receivedFinalReply=true;
            }
            if (event.type === "document_saved") {
              if(String(event.content||'').trim())deliveredArtifact=true;
              const docType = String(event.docType || "") as DocType;
              if (
                docType === "requirements" ||
                docType === "prd" ||
                docType === "prototype"
              ) {
                const next = {
                  content: String(event.content || ""),
                  revision: Number(event.revision || 1),
                };
                docsRef.current = { ...docsRef.current, [docType]: next };
                onDocsUpdatedRef.current?.(
                  { [docType]: next },
                  { committed: true, prototypeReady: docType === "prototype" },
                );
                if (docType === "prototype") markChatPrototypeCommitted(sendLiveKey);
                if (uiAttached()) setDocs((d) => ({ ...d, [docType]: next }));
              }
            }
            if (
              event.type === "scope_bindings_saved" &&
              projectIdRef.current === sendProjectId
            ) {
              onScopeBindingsSavedRef.current?.({
                revision: Number(event.revision || 0),
                bindings: Array.isArray(event.bindings) ? event.bindings : [],
                navOrder: Array.isArray(event.navOrder)
                  ? (event.navOrder as string[])
                  : undefined,
              });
            }
          }
          if (recovered.run.status === "running" || recovered.run.status === "queued") {
            patchChatLive(sendLiveKey, {
              statusText: "连接已恢复，后台仍在处理…",
              error: "",
            });
            await new Promise((resolve) => window.setTimeout(resolve, 1000));
            continue;
          }

          const fresh = await api<{
            messages: Msg[];
            documents?: Partial<Record<DocType, DocState>>;
          }>(`/api/projects/${sendProjectId}/chat/messages?threadId=${encodeURIComponent(sendThreadId)}`);
          if (fresh.documents) {
            const next = fresh.documents;
            docsRef.current = { ...docsRef.current, ...next } as Record<DocType, DocState>;
            onDocsUpdatedRef.current?.(next, { committed: true });
            if (uiAttached()) setDocs((d) => ({ ...d, ...next }));
          }
          const freshBindings = await api<{
            revision: number;
            bindings: unknown[];
            navOrder?: string[];
          }>(`/api/projects/${sendProjectId}/scope-bindings`).catch(() => null);
          if (freshBindings && projectIdRef.current === sendProjectId) {
            onScopeBindingsSavedRef.current?.(freshBindings);
          }
          if (uiAttached()) setMessages((prev) => mergeChatHistory(fresh.messages || [], prev));
          const failed = recovered.run.status !== "succeeded";
          patchChatLive(sendLiveKey, {
            streaming: "",
            statusText: "",
            localUserMsg: null,
            pendingAction: null,
            error: failed
              ? recovered.run.failureMessage || "本轮未完成回填，请重试"
              : "",
          });
          gotAssistantRef.current = true;receivedFinalReply=!failed;
          return true;
        } catch (error) {
          if(shouldStopChatRecovery(error,++failures))return false;
          await new Promise((resolve) => window.setTimeout(resolve, 1000));
        }
      }
      return false;
    };

    const generationTask=beginGeneration('工作台 · AI 生成');
    const stopTeamRenewal=maintainTeamGenerationSession();
    try {
      if(!isPersonalEdition())patchChatLive(sendLiveKey,{statusText:"正在验证团队服务器连接…"});
      await prepareTeamDataRequest(ac.signal,15*60*1000);
      patchChatLive(sendLiveKey,{statusText:`正在连接 ${currentLabel}…`});
      const token = getToken();
      const res = await fetch(apiUrl(`/api/projects/${sendProjectId}/chat`), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...hybridCloudDataHeaders(),
          ...xiaopCloudHeaders(),
        },
        signal: ac.signal,
        body: JSON.stringify({
          message: content,
          ...(requestContext.skillContinuationRunId?{skillContinuationRunId:requestContext.skillContinuationRunId}:{}),
          ...(requestContext.contextPressure?{contextPressure:true}:{}),
          ...(completeClarification ? { completeClarification: true } : {}),
          runId,
          threadId: sendThreadId,
          threadScopeId:threads.find(thread=>thread.id===sendThreadId)?.scopeId||"",
          ...(requestContext.focusScopeId ? {focusScopeId:requestContext.focusScopeId} : {}),
          ...(requestContext.focusSurfaceId ? {focusSurfaceId:requestContext.focusSurfaceId} : {}),
          ...(requestContext.focusScopeTitle ? { focusScopeTitle: requestContext.focusScopeTitle } : {}),
          agent: sendAgent,
          ...(requestContext.model?{model:requestContext.model}:{}),
          ...(sendInteractionMode
            ? { interactionMode: sendInteractionMode }
            : {}),
          ...(templateId ? { templateId } : {}),
          ...(citationIds.length ? { citationIds } : {}),
          ...(attachmentIds.length ? { attachmentIds } : {}),
          ...((citedMeta||requestContext.nativeDrawingContext)
            ? {citedContext:[citedMeta?.answer,requestContext.nativeDrawingContext].filter(Boolean).join('\n\n'),citedQuery:citedMeta?.query||'当前原生图稿'}
            : {}),
        }),
      });
      responseStatus=res.status;
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          (data as { error?: string }).error ||
            `对话失败（HTTP ${res.status}）`,
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      const fastTextUpdate=createCoalescedUpdate(()=>{if(stillCurrent()&&!expectedStreamDocRef.current&&acc.length<=24000)patchChatLive(sendLiveKey,{streaming:acc,statusText:""});},80);
      const liveTextUpdate = createCoalescedUpdate(() => {
        if (!stillCurrent()) return;
              const form = extractQuestionForm(acc);
              // 流式未闭合 artifact 也要刷进右侧需求分析 / PRD
              const arts = extractStreamingArtifacts(acc, expectedStreamDoc);
              const ocrNoise = !arts.length && looksLikeOcrNoise(acc);
              if(expectedStreamDocRef.current||acc.length>24000)patchChatLive(sendLiveKey,{streaming:acc});
              patchChatLive(sendLiveKey, {
                statusText: "",
                imageOcrActive: form || arts.length ? false : ocrNoise,
                ocrProgress: form || arts.length ? 100 : undefined,
              });
              if (requestContext.interactionMode!=='chat' && form && uiAttached()) {
                pendingFormAttachmentsRef.current = [...attachmentMeta];
                setActiveForm(form);
                setActiveFormMsgId("streaming");
                const snippet = extractOcrDetail(acc);
                if (snippet) lastOcrSnippetRef.current = snippet;
              }
              if (arts.length) {
                const snippet = extractOcrDetail(acc);
                if (snippet) lastOcrSnippetRef.current = snippet;
                const defer = new Set(deferDocs);
                const patch: Partial<Record<DocType, DocState>> = {};
                for (const a of arts) {
                  // Do not repeatedly parse a partial PRD into the scope directory or
                  // load partial HTML into an iframe while the model is still writing.
                  // Final applyParsed/document_saved processing is deliberately unaffected.
                  if (!liveDocumentPreview) continue;
                  if (a.type === "prototype") {
                    // Open Design 式编辑以正式原型为唯一事实来源。按范围修改时，
                    // 模型流中的 surface 尚未经过服务端结构校验/合并，不能直接盖预览。
                    if (
                      defer.has("prototype") ||
                      isWholePagePrototypeStream(a.content)
                    ) {
                      continue;
                    }
                    const live = resolvePrototypePreviewContent(
                      a.content,
                      a.partial,
                    );
                    if (live.trim()&&!docsRef.current.prototype?.content.trim()) onPrototypeLivePreview?.(live);
                    continue;
                  }
                  // Requirements/PRD drafts in the chat stream can differ from the
                  // normalized saved Markdown. Wait for document_saved; a delayed
                  // stream callback must never overwrite the committed document.
                  continue;
                }
                // 右侧文档区：不依赖对话 UI 是否订阅（关掉抽屉也能边生成边刷格式化预览）
                if (Object.keys(patch).length) {
                  onDocsUpdatedRef.current?.(patch);
                }
                if (uiAttached()) {
                  for (const [docType, next] of Object.entries(patch) as Array<
                    [DocType, DocState]
                  >) {
                    setDocs((d) => ({
                      ...d,
                      [docType]: next,
                    }));
                  }
                  if (variant === "page" && showSidePreview) {
                    const visibleTypes = Object.keys(patch) as DocType[];
                    const pick = visibleTypes[visibleTypes.length - 1];
                    if (pick) {
                      setActiveDoc(pick);
                    }
                  }
                }
              } else if (ocrNoise) {
                const snippet = extractOcrDetail(acc);
                if (snippet) lastOcrSnippetRef.current = snippet;
              }
      });
      let thinkingChunks: string[] = [];
      const liveThinkingUpdate = createCoalescedUpdate(() => {
        if (!stillCurrent()) { thinkingChunks = []; return; }
        const previous = getChatLive(sendLiveKey)?.thinking || "";
        const thinking = (previous + thinkingChunks.join("")).slice(-16000);
        thinkingChunks = [];
        patchChatLive(sendLiveKey, { thinking, statusText: "" });
      }, 200);
      cancelLiveTextUpdate = () => {
        fastTextUpdate.cancel();
        liveTextUpdate.cancel();
        liveThinkingUpdate.cancel();
        thinkingChunks = [];
      };

      // abort 时立刻 cancel reader，避免一直卡在 read()
      const abortRead = new Promise<never>((_, reject) => {
        const fail = () => {
          void reader.cancel().catch(() => undefined);
          reject(new DOMException("Aborted", "AbortError"));
        };
        if (ac.signal.aborted) {
          fail();
          return;
        }
        ac.signal.addEventListener("abort", fail, { once: true });
      });
      // 正常生成每 2 秒至少有一次服务端心跳。连接半开时 reader.read() 可能既不
      // resolve 也不 reject；必须定期查询持久化 run，避免页面无限显示“正在思考”。
      let pendingRead: Promise<ReadableStreamReadResult<Uint8Array>> | null =
        null;

      while (true) {
        if (isChatLiveCancelled(sendLiveKey) || ac.signal.aborted) {
          await reader.cancel().catch(() => undefined);
          throw new DOMException("Aborted", "AbortError");
        }
        if (!stillCurrent()) {
          // 同项目又发了新一轮：读干旧 SSE，不 cancel，避免误杀保存
          try {
            while (true) {
              const drained = await reader.read();
              if (drained.done) break;
            }
          } catch {
            /* ignore */
          }
          break;
        }
        if (!pendingRead) pendingRead = reader.read();
        let probeTimer: number | null = null;
        const outcome = await Promise.race<
          | { kind: "read"; result: ReadableStreamReadResult<Uint8Array> }
          | { kind: "probe" }
        >([
          pendingRead.then((result) => ({ kind: "read" as const, result })),
          abortRead,
          new Promise<{ kind: "probe" }>((resolve) => {
            probeTimer = window.setTimeout(
              () => resolve({ kind: "probe" }),
              6_000,
            );
          }),
        ]).finally(() => {
          if (probeTimer !== null) window.clearTimeout(probeTimer);
        });
        if (outcome.kind === "probe") {
          let terminalFailure = "";
          try {
            const state = await api<{
              run: { status: string; failureMessage?: string };
            }>(
              `/api/projects/${sendProjectId}/chat/runs/${encodeURIComponent(runId)}`,
            );
            if (
              state.run.status !== "running" &&
              state.run.status !== "queued"
            ) {
              terminalFailure =
                state.run.failureMessage ||
                (state.run.status === "succeeded"
                  ? "后台任务已结束，正在同步结果"
                  : "本轮未完成回填，请重试");
            } else {
              patchChatLive(sendLiveKey, {
                statusText: "连接暂时无新事件，后台仍在处理…",
              });
            }
          } catch {
            // 服务重启窗口内查询也可能暂时失败；保留同一个 pending read，稍后再探测。
          }
          if (terminalFailure) {
            await reader.cancel().catch(() => undefined);
            throw new Error(terminalFailure);
          }
          continue;
        }
        pendingRead = null;
        const { done, value } = outcome.result;
        if (done) break;
        if (isChatLiveCancelled(sendLiveKey) || ac.signal.aborted) {
          await reader.cancel().catch(() => undefined);
          throw new DOMException("Aborted", "AbortError");
        }
        if (!stillCurrent()) {
          try {
            while (true) {
              const drained = await reader.read();
              if (drained.done) break;
            }
          } catch {
            /* ignore */
          }
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";
        for (const part of parts) {
          if (!stillCurrent() || isChatLiveCancelled(sendLiveKey)) break;
          const line = part.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          try {
            const ev = JSON.parse(line.slice(6)) as Record<string, unknown>;
            void recordChatGenerationDraft(ev,{owner:draftOwner,projectId:sendProjectId,runId}).catch(()=>{});
            lastSequence = Math.max(lastSequence, Number(ev.sequence || 0));
            if(ev.type==='prototype_preview'||ev.type==='prototype_canvas'){const progressPatch=replayChatProgress(getChatLive(sendLiveKey),ev);if(ev.type==='prototype_canvas'&&progressPatch.prototypeCanvas)publishCanvasRun(progressPatch.prototypeCanvas);patchChatLive(sendLiveKey,progressPatch);continue;}
            if(['available_commands_update','usage_update','model','config_option_update'].includes(String(ev.type)))continue;
            if(ev.type==='context_usage'&&ev.usage&&typeof ev.usage==='object'){patchChatLive(sendLiveKey,{contextUsage:ev.usage as ChatContextReport});continue;}
            if(ev.type==='user_message'&&typeof ev.id==='string'&&typeof ev.content==='string'){
              const confirmed={id:ev.id,role:'user' as const,content:ev.content};
              patchChatLive(sendLiveKey,{localUserMsg:confirmed});
              if(uiAttached())setMessages(previous=>upsertLocalUserMessage(previous.filter(item=>item.id!==localId),confirmed));
              continue;
            }
            if(ev.type==='assistant_message')patchChatLive(sendLiveKey,replayChatProgress(getChatLive(sendLiveKey),ev));
            if(ev.type==='skill_selection_required'){patchChatLive(sendLiveKey,replayChatProgress(getChatLive(sendLiveKey),ev));continue;}
            if(ev.type==='document_task'){
              if(ev.docType==='requirements'||ev.docType==='prd'||ev.docType==='prototype')generationTask.activate(ev.docType,(requestContext.focusScopeTitle?requestContext.focusScopeTitle+' · ':'')+({requirements:'需求分析',prd:'PRD',prototype:'原型'}[ev.docType]));
              patchChatLive(sendLiveKey,replayChatProgress(getChatLive(sendLiveKey),ev));continue;
            }
            if(ev.type==='native_stream_started'){patchChatLive(sendLiveKey,{nativeOutput:true,nativeEvents:[]});continue;}
            if(ev.type==='native_event'){patchChatLive(sendLiveKey,{nativeOutput:true,nativeEvents:appendNativeOutput(getChatLive(sendLiveKey)?.nativeEvents||[],ev.event)});continue;}
            if(getChatLive(sendLiveKey)?.nativeOutput&&['thinking','agent_message','tick'].includes(String(ev.type)))continue;
            const nextPhase=nextAgentActivityPhase(getChatLive(sendLiveKey)?.agentPhase,ev);
            if(nextPhase)patchChatLive(sendLiveKey,{agentPhase:nextPhase});
            if(ev.type==='agent_message'){
              patchChatLive(sendLiveKey,{agentMessages:((getChatLive(sendLiveKey)?.agentMessages||'')+String(ev.text||'')).slice(-24000)});continue;
            }
            if(ev.type==='connection')continue;
            if(ev.type==='tool'){
              const previous=getChatLive(sendLiveKey)?.toolCalls||[];
              patchChatLive(sendLiveKey,{toolCalls:mergeChatToolCall(previous,ev.tool),statusText:''});
              continue;
            }
            if (ev.type !== "thinking") {
              if (ev.type === "stream_reset") {
                liveThinkingUpdate.cancel();
                thinkingChunks = [];
              } else liveThinkingUpdate.flush();
            }
            if (ev.type !== "delta") {
              if (ev.type === "stream_reset") {fastTextUpdate.cancel();liveTextUpdate.cancel();}
              else {fastTextUpdate.flush();liveTextUpdate.flush();}
            }
            if (!stillCurrent() || isChatLiveCancelled(sendLiveKey)) break;
            if (ev.type === "agent") {
              const id = String(ev.agent || "");
              if (id) {
                patchChatLive(sendLiveKey, { agentId: id });
                if (uiAttached()) setAgentId(id);
              }
              if (ev.autoSwitched && ev.message) {
                patchChatLive(sendLiveKey, {
                  statusText: String(ev.message),
                });
              }
            }
            if (ev.type === "status") {
              if (ev.phase === "cancelled") continue;
              const startsImageRecognition = ev.phase === "ocr";
              const message = String(ev.message || "处理中…");
              patchChatLive(sendLiveKey, {
                statusText: message,
                ...(startsImageRecognition
                  ? { imageOcrActive: true, ocrProgress: 6 }
                  : {}),
              });
            }
            if (ev.type === "logic" && Array.isArray(ev.steps)) {
              const parsed = parseLogicEvent(ev);
              if (parsed) {
                generationTask.update(parsed.steps.find(step=>step.status==='running')?.label||'正在生成');
                patchChatLive(sendLiveKey, {
                  logicTitle: parsed.title,
                  logicSteps: parsed.steps,
                });
              }
            }
            if (ev.type === "stream_reset") {
              acc = "";
              patchChatLive(sendLiveKey, {prototypePreview:null,
                streaming: "",
                thinking: "",
                statusText: String(ev.message || "正在重试…"),
              });
              continue;
            }
            if (ev.type === "thinking") {
              const piece = String(ev.text || "");
              if (!piece) continue;
              thinkingChunks.push(piece);
              liveThinkingUpdate.schedule();
              continue;
            }
            if (ev.type === "delta") {
              acc += String(ev.text || "");
              fastTextUpdate.schedule();
              liveTextUpdate.schedule();
            }
            if (ev.type === "document_saved") {
              patchChatLive(sendLiveKey,replayChatProgress(getChatLive(sendLiveKey),ev));
              if (ev.runId && String(ev.runId) !== runId) continue;
              if(String(ev.content||'').trim())deliveredArtifact=true;
              const docType = String(ev.docType || "") as DocType;
              if (
                docType === "requirements" ||
                docType === "prd" ||
                docType === "prototype"
              ) {
                if (docType === "prototype") {
                  prototypeSavedThisRun = true;
                  prototypeSavedThisTurnRef.current = true;
                  // document_saved 已是服务端验收并原子写入的正式版本。无论
                  // 当前对话抽屉是否仍附着，都必须清掉旧流式稿；否则重新附着
                  // 后旧 live HTML 会遮住数据库里的新 revision，造成“说已完成、
                  // 画布却没变化”。
                  onPrototypeLivePreview?.(null);
                }
                const next = {
                  content: String(ev.content || ""),
                  revision: Number(ev.revision || 1),
                };
                // document_saved 是服务端已完成合并并落库的正式版本。
                // 先同步 ref，避免同一事件循环内后续 assistant_message 仍拿旧稿做基底。
                docsRef.current = {
                  ...docsRef.current,
                  [docType]: next,
                };
                // 预览区：不依赖对话 UI 是否订阅（关掉抽屉也要回填左侧原型）
                if (projectIdRef.current === sendProjectId) {
                  onDocsUpdatedRef.current?.(
                    { [docType]: next },
                    { committed: true, prototypeReady: docType === "prototype" },
                  );
                }
                if (docType === "prototype") markChatPrototypeCommitted(sendLiveKey);
                if (
                  uiAttached() &&
                  projectIdRef.current === sendProjectId
                ) {
                  setDocs((d) => ({ ...d, [docType]: next }));
                  if (
                    variant === "page" &&
                    showSidePreview
                  ) {
                    setActiveDoc(docType);
                  }
                }
              }
            }
            if (ev.type === "prototype_mutation_committed") {
              patchChatLive(sendLiveKey, {
                statusText: ev.changed
                  ? "正式原型已按授权范围更新"
                  : "当前正式原型已满足要求",
              });
            }
            if (ev.type === "scope_bindings_saved") {
              if (
                projectIdRef.current === sendProjectId
              ) {
                onScopeBindingsSavedRef.current?.({
                  revision: Number(ev.revision || 0),
                  bindings: Array.isArray(ev.bindings) ? ev.bindings : [],
                  navOrder: Array.isArray(ev.navOrder)
                    ? (ev.navOrder as string[])
                    : undefined,
                });
              }
            }
            if (ev.type === "error") {
              patchChatLive(sendLiveKey, {
                error: String(ev.message || "出错了"),
                statusText: "",
                imageOcrActive: false,
              });
              // 生成原型被完整性保护拦截时，流式内存稿可能已经是残缺壳。
              // 立即回读服务器稳定稿，避免数据库没坏但工作室仍停在灰屏。
              if (
                expectedStreamDoc === "prototype" &&
                projectIdRef.current === sendProjectId
              ) {
                try {
                  const fresh = await api<{ document: DocState }>(
                    `/api/projects/${sendProjectId}/documents/prototype`,
                  );
                  onDocsUpdatedRef.current?.(
                    { prototype: fresh.document },
                    { committed: true },
                  );
                  if (uiAttached()) {
                    setDocs((d) => ({
                      ...d,
                      prototype: fresh.document,
                    }));
                  }
                } catch {
                  /* 保留原错误；用户刷新后仍会读取服务器稳定稿 */
                }
              }
            }
            if (ev.type === "assistant_message") {
              if (ev.runId && String(ev.runId) !== runId) break;
              if (!stillCurrent() || isChatLiveCancelled(sendLiveKey)) {
                break;
              }
              gotAssistantRef.current = true;receivedFinalReply=true;
              const finalContent = String(ev.content || acc);
              messageQueues.update(queueKey,s=>({...s,awaitingConfirmation:!readChatExecutionMeta(finalContent)?.savedDocs?.length&&Boolean(extractQuestionForm(finalContent) || extractAiQuestionChecklist(finalContent))}));
              const id = String(ev.id || `a-${Date.now()}`);
              const card = getOcrCardState(finalContent);
              const ocrDetail =
                card.detail ||
                extractOcrDetail(finalContent) ||
                lastOcrSnippetRef.current.trim() ||
                "";
              const ocrFailed = isOcrFailedMessage(finalContent);
              const assistantMsg = {
                id,
                role: "assistant" as const,
                content: finalContent,
                agent:typeof ev.agent==='string'?ev.agent:sendAgent,
                model:typeof ev.model==='string'?ev.model:requestContext.model,
                locallyDelivered:true,
              };
              lastOcrSnippetRef.current = "";
              publishChatAssistant(sendLiveKey, genId, assistantMsg);
              if (uiAttached()) {
                if (ocrFailed || ocrDetail) {
                  setOcrDetailsByMsgId((prev) => ({
                    ...prev,
                    [id]: {
                      detail: ocrDetail || "未识别出可用内容",
                      status: ocrFailed ? "failed" : card.status || "success",
                    },
                  }));
                }
                // The currently subscribed view receives the message via publishChatAssistant.
                if (ocrFailed) {
                  // 流式过程中可能已乐观写入需求清单，失败时回滚
                  const before = docsBeforeThisSend;
                  if (before) {
                    setDocs((d) => ({
                      ...d,
                      requirements: before.requirements,
                    }));
                    onDocsUpdatedRef.current?.({
                      requirements: before.requirements,
                    });
                    if (activeDoc === "requirements") setActiveDoc(null);
                  }
                  setActiveForm(null);
                  setActiveFormMsgId(null);
                } else {
                  // applyLiveChrome consumes the receipt in the active view.
                  // 原型未落库：不要把对话里的未保存稿留在预览态
                  // 若本回合已 document_saved，说明真稿已写入，勿因「假 artifact 失败提示」回滚
                  if (
                    isPrototypeSaveFailedMessage(finalContent) &&
                    !prototypeSavedThisRun
                  ) {
                    // 正式数据库可能已由上一轮/其它对话写入更新版。失败时不能
                    // 盲目回滚到发送前内存副本，否则会出现“数据库有、预览没有”。
                    // 优先重新读取服务端正式稿；只有网络失败才退回旧内存稿。
                    let restored = false;
                    try {
                      const fresh = await api<{ document: DocState }>(
                        `/api/projects/${sendProjectId}/documents/prototype`,
                      );
                      docsRef.current = {
                        ...docsRef.current,
                        prototype: fresh.document,
                      };
                      setDocs((d) => ({
                        ...d,
                        prototype: fresh.document,
                      }));
                      onDocsUpdatedRef.current?.(
                        { prototype: fresh.document },
                        { committed: true },
                      );
                      restored = true;
                    } catch {
                      /* 网络异常时再使用发送前副本兜底 */
                    }
                    const before = docsBeforeThisSend;
                    if (!restored && before?.prototype) {
                      setDocs((d) => ({
                        ...d,
                        prototype: before.prototype,
                      }));
                      onDocsUpdatedRef.current?.({
                        prototype: before.prototype,
                      });
                    }
                  }
                  const review = extractPrdReviewArtifact(finalContent);
                  if (review) onPrdReviewRef.current?.(review);
                }
                // 本回合预览已按 document_saved / 跳过规则处理完，清掉 defer
                deferPreviewDocsRef.current = new Set();
                patchChatLive(sendLiveKey, { deferPreviewDocs: [] });
                if (!prototypeSavedThisRun) {
                  onPrototypeLivePreview?.(null);
                }
              }
            }
          } catch {
            /* ignore */
          }
        }
      }
      if (!receivedFinalReply && stillCurrent() && !isChatLiveCancelled(sendLiveKey)) {
        // A clean EOF is not proof of receipt. Recover the persisted message
        // without rerunning AI when the final SSE event was lost.
        await recoverInterruptedRun();
      }
    } catch (err) {
      const userCancelled = isChatLiveCancelled(sendLiveKey);
      const aborted =
        userCancelled ||
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error && err.name === "AbortError") ||
        (err instanceof Error &&
          /已取消生成|The user aborted|aborted|BodyStreamBuffer/i.test(
            err.message,
          ));
      if (aborted) {
        // 仅用户点停止时恢复输入区；切项目不算取消
        if (userCancelled && projectIdRef.current === sendProjectId && activeThreadIdRef.current === sendThreadId) {
          applyCancelUi();
        }
      } else if (stillCurrent()) {
        if(shouldProbeChatRun(responseStatus))patchChatLive(sendLiveKey,{statusText:"正在检查生成任务状态…"});
        const recovered = shouldProbeChatRun(responseStatus)&&await recoverInterruptedRun();
        if (recovered) return;
        onPrototypeLivePreview?.(null);
        const raw = err instanceof Error ? err.message : String(err);
        const nicer =
          /Failed to fetch|NetworkError|ECONNREFUSED|fetch failed/i.test(raw)
            ? "连不上后端服务（7458）。请确认已运行 pnpm dev，或刷新后重试。"
            : raw || "对话失败";
        patchChatLive(sendLiveKey, {
          error: nicer,
          statusText: "",
          pendingAction: null,
        });
      }
    } finally {
      void recordChatGenerationDraft({type:"end"},{owner:draftOwner,projectId:sendProjectId,runId}).catch(()=>{});
      stopTeamRenewal();
      cancelLiveTextUpdate();
      if (isPrototypeTurn && uiAttached()) {
        onPrototypeGeneratingChange?.(false);
      }
      if (uiAttached()) expectedStreamDocRef.current = null;
      if (isPrdReviewTurn) {
        prdReviewTurnRef.current = false;
        onPrdReviewFinished?.();
      }
      const finalState=getChatLive(sendLiveKey);
      generationTask.finish(!stillCurrent()||ac.signal.aborted?'stopped':finalState?.error||!receivedFinalReply?'error':deliveredArtifact?'success':'answered');
      if (ac.signal.aborted || finalState?.error || !receivedFinalReply) {
        messageQueues.update(queueKey,s=>({...s,paused:true}));
      }
      const autoContinue=uiAttached()&&stillCurrent()&&shouldAutoContinueFreeChat(requestContext.interactionMode,finalState?.error||'',{alreadyRetried:Boolean(requestContext.contextPressure),cancelled:ac.signal.aborted||isChatLiveCancelled(sendLiveKey),hasSavedArtifact:deliveredArtifact});
      endChatLive(sendLiveKey, genId);
      activeQueuedRequests.delete(queueKey);
      messageQueues.update(queueKey,s=>({...s,active:null}));
      sendingRef.current = false; setSettling(false);
      if(autoContinue)void rolloverContext({id:runId,text:content,context:{...requestContext,templateId,completeClarification,attachments:attachmentMeta}});
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submitComposer(draftRef.current);
  }

  function onDraftKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const value = e.currentTarget.value;
      if (canEdit && value.trim()) submitComposer(value);
    }
  }

  function handleAttachmentsChange(next: AttachmentPick[]) {
    setAttachments(next);
    setVisionSwitchHint((hint) => hint && next.some((item) =>
      hint.imageIds.includes(item.id) && isImageAttachmentFilename(item.filename)
    ) ? hint : null);
    // 删除附件后清掉「已添加 N 个附件」提示
    if (next.length === 0 || next.length < attachments.length) {
      setAttachHint((h) => (/已添加\s*\d+\s*个附件/.test(h) ? "" : h));
    }
  }

  async function onPickAttachFiles(files: FileList | null) {
    if (!files?.length || !canEdit || busy) return;
    try {
      const before = attachments.length;
      const next = await uploadAttachmentFiles(projectId, files, attachments);
      setAttachments(next);
      const added = next.length - before;
      if (added > 0) setAttachHint(`已添加 ${added} 个附件`);
      await ensureVisionAgentForAttachments(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传附件失败");
    } finally {
      if (attachFileRef.current) attachFileRef.current.value = "";
    }
  }

  function hasDragFiles(e: DragEvent) {
    return Array.from(e.dataTransfer?.types || []).includes("Files");
  }

  function onAttachDragEnter(e: DragEvent) {
    if (!canEdit || busy || !hasDragFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    attachDragDepth.current += 1;
    setAttachDragOver(true);
  }

  function onAttachDragLeave(e: DragEvent) {
    if (!hasDragFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    attachDragDepth.current = Math.max(0, attachDragDepth.current - 1);
    if (attachDragDepth.current === 0) setAttachDragOver(false);
  }

  function onAttachDragOver(e: DragEvent) {
    if (!canEdit || busy || !hasDragFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  }

  async function onAttachDrop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    attachDragDepth.current = 0;
    setAttachDragOver(false);
    if (!canEdit || busy) return;
    const files = e.dataTransfer?.files;
    if (!files?.length) return;
    try {
      const next = await uploadAttachmentFiles(projectId, files, attachments);
      setAttachments(next);
      const added = next.length - attachments.length;
      if (added > 0) {
        const uploadHint = `已添加 ${added} 个附件`;
        setAttachHint(uploadHint);
        window.setTimeout(
          () => setAttachHint((current) => (current === uploadHint ? "" : current)),
          2500,
        );
      }
      setError("");
      await ensureVisionAgentForAttachments(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传附件失败");
    }
  }

  async function onComposerPaste(e: ClipboardEvent) {
    if (!canEdit || busy) return;
    const files = collectClipboardImageFiles(e);
    if (!files.length) return;
    e.preventDefault();
    const pastedText = e.clipboardData.getData("text/plain");
    const input = draftInputRef.current;
    if (pastedText && input) {
      input.setRangeText(pastedText, input.selectionStart, input.selectionEnd, "end");
      setDraftValue(input.value);
    }
    try {
      const before = attachments.length;
      const next = await uploadAttachmentFiles(projectId, files, attachments);
      setAttachments(next);
      const added = next.length - before;
      if (added > 0) {
        const uploadHint = `已添加 ${added} 个附件（粘贴）`;
        setAttachHint(uploadHint);
        window.setTimeout(
          () => setAttachHint((current) => (current === uploadHint ? "" : current)),
          2500,
        );
      }
      setError("");
      await ensureVisionAgentForAttachments(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "粘贴图片失败");
    }
  }

  function retryOcrRecognition() {
    const payload = ocrRetryPayloadRef.current;
    if (busy) return;
    if (!payload?.attachments?.length) {
      setError("请重新添加图片附件后再发送");
      return;
    }
    setAttachments(payload.attachments);
    void sendMessage(payload.message, undefined, payload.attachments);
  }

  function onFormSubmit(answers: FormAnswersMap, completeClarification = false) {
    if (!displayActiveForm) return;
    const modeLine = displayActiveForm.id === "change_scope" && supportsReasoningMode(agentId)
      ? "\n- 推理模式: " + (answers.reasoningMode === "full" ? "全量 [value: full]" : "轻量 [value: light]") : "";
    const formattedAnswers = formatAnswersMessage(displayActiveForm, answers).split("\n").filter(line=>!/^\s*-\s*(?:推理模式|reasoningMode)[:：]/.test(line)).join("\n");
    const msg = formattedAnswers + modeLine +
      (displayActiveForm.id === "change_scope" && answers.changeTarget !== "prd_only" && typeof answers.prototypeVisualStyle === "string"
        ? `\n- 样式Skill: ${answers.prototypeVisualStyle}` : "");
    const carriedAttachments = [...pendingFormAttachmentsRef.current];
    const pipeline = String(answers.pipeline ?? "");
    const wantsProtoOnly =
      displayActiveForm.id === "discovery" &&
      (pipeline === "proto_only" || /proto_only/.test(msg));
    if (wantsProtoOnly) {
      // Select Skill, then draw directly from the complete conversation context.
      setPendingPagePlan(null);
      setPagePlanBrief(prototypePlanningBrief(messages,activeFormMsgId));
      setPendingProtoOnlyFormMsg(msg);
      pendingProtoOnlyAttachmentsRef.current = [
        ...carriedAttachments,
      ];
      setStylePickerOpen(true);
      return;
    }
    void sendMessage(msg, typeof answers.prototypeSkillTemplateId==='string'?answers.prototypeSkillTemplateId:(displayActiveForm.id==='change_scope'&&answers.changeTarget==='prd_only'&&confirmedNodeSkill.current?.key===`${projectId}::${activeThreadIdRef.current}::${agentIdRef.current}`&&confirmedNodeSkill.current.kind==='prd'?confirmedNodeSkill.current.id:undefined), carriedAttachments, displayActiveForm.id === "change_scope" ? String(answers.userIntent || "") : undefined, completeClarification, displayActiveForm.id === "change_scope" ? {...composerContext(),interactionMode:"modify"} : undefined);
  }

  function nextStepsFor(type: DocType) {
    if (type === "requirements") {
      return [
        {
          label: "根据需求分析生成 PRD",
          onClick: () => {
            const text = docsRef.current.requirements.content;
            void sendMessage(formatNextPrdMessage(text));
          },
        },
      ];
    }
    if (type === "prd") {
      return [
        {
          label: "根据当前 PRD 生成原型",
          onClick: () => {
            setStylePickerOpen(true);
          },
        },
      ];
    }
    return [];
  }

  function generateRequirementsFromContext() {
    void sendMessage(
      "[next — generate_requirements]\n请结合当前对话与全部需求澄清问答，调用需求分析 Skill 生成或更新需求分析。",
    );
  }

  function confirmPrototypeStyle(style: PrototypeStyleConfirm) {
    const templateId = style.skillTemplateId;
    const formMsg = pendingProtoOnlyFormMsg;
    const protoOnlyAttachments = [...pendingProtoOnlyAttachmentsRef.current];
    const generationMode =
      style.generationMode || DEFAULT_PROTOTYPE_GENERATION_MODE;
    setStylePickerOpen(false);
    setPendingProtoOnlyFormMsg(null);
    pendingProtoOnlyAttachmentsRef.current = [];
    pendingFormAttachmentsRef.current = [];
    if (formMsg) {
      setActiveForm(null);
      setActiveFormMsgId(null);
      void sendMessage(
        formatProtoOnlyFormMessage(
          formMsg,
          undefined,
          generationMode,
          { pagePlan: pendingPagePlan || undefined, hasReferenceImages: protoOnlyAttachments.some((attachment) =>
              isImageAttachmentFilename(attachment.filename),
            ) },
        ),
        templateId,
        protoOnlyAttachments,
      );
      return;
    }
    // “根据当前 PRD 生成原型”是全量动作：必须生成 PRD 中的全部影响点。
    // 当前左侧选中项只控制预览，不得偷偷把全量生成降成单范围生成。
    void sendMessage(
      formatNextPrototypeMessage(
        undefined,
        generationMode,
      ),
      templateId,
    );
  }

  const showSide = Boolean((activeDrawing||activeDoc||webPreviewUrl) && showSidePreview && variant === "page");
  // Natural-language document tasks may switch from chat to the artifact path.
  // Only a native_stream_started event (or restored live snapshot) selects native rendering.
  const showNativeOutput=nativeOutput;
  const streamingForm =
    interactionMode!=="chat" && activeForm && activeFormMsgId === "streaming" ? activeForm : null;
  const sideDoc =
    activeDoc === "ai_questions"
      ? { content: aiQuestionChecklist, revision: 1 }
      : activeDoc
        ? docs[activeDoc]
        : null;
    const streamEcho = looksLikeInstructionEcho(streaming);
  const streamVisible = streamEcho || prdReviewTurnRef.current
    ? ""
    : cleanAssistantProseForDisplay(stripFormAndArtifact(streaming));
  const activeThread = threads.find((thread) => thread.id === activeThreadId) || null;

  const rootClass = [
    "chat-studio",
    showSide ? "with-side" : "solo",
    variant === "drawer" ? "chat-studio-drawer" : "",
    className || "",
  ]
    .filter(Boolean)
    .join(" ");

  const nodeSkillForm = nodeSkillRequest ? <div className="chat-bubble assistant">
      {nodeSkillRequest&&<FlowNodeSkillForm key={nodeSkillRequest.id} disabled={busy || !canEdit} request={nodeSkillRequest} onCancel={()=>{clearPendingComposerSubmission(pendingComposerKey);restorePendingSubmission(nodeSkillRequest);patchChatLive(liveSessionKey,{pendingSkillSelection:null});setNodeSkillRequest(null);}} onConfirm={id=>{const request=nodeSkillRequest;if(request.anchorMessageId?.startsWith('local-'))setMessages(previous=>previous.filter(message=>message.id!==request.anchorMessageId));consumedComposerRequestsRef.current.add(request.id);clearPendingComposerSubmission(pendingComposerKey);patchChatLive(liveSessionKey,{pendingSkillSelection:null});setNodeSkillRequest(null);if(request.projectId!==projectId||request.threadId!==activeThreadIdRef.current||request.agent!==agentIdRef.current){setError('会话或智能体已切换，请重新发起生成');return;}confirmedNodeSkill.current={key:`${projectId}::${activeThreadIdRef.current}::${agentIdRef.current}`,kind:request.kind,id};void sendMessage(request.text,id,request.attachOverride,request.restoreText,request.completeClarification,request.context);}}/>}
          </div> : null;
  const scopePlanForm=prototypeScopeRequest&&prototypeScopeRequest.projectId===projectId&&prototypeScopeRequest.threadId===activeThreadId?<PrototypePagePlanDialog key={prototypeScopeRequest.id} screenshotReconstruction={prototypeScopeRequest.templateId===SCREENSHOT_RECONSTRUCTION_ID} inline open projectId={projectId} threadId={activeThreadId} agent={agentId} model={conversationModel||agents.find(a=>a.id===agentId)?.currentModel||""} brief={prototypeScopeRequest.brief} answers={prototypeScopeRequest.text} attachmentIds={(prototypeScopeRequest.attachOverride||prototypeScopeRequest.context.attachments).map(a=>a.id)} initial={null} onClose={()=>{clearPendingComposerSubmission(pendingComposerKey);restorePendingSubmission(prototypeScopeRequest);setPrototypeScopeRequest(null);}} onConfirm={plan=>{const request=prototypeScopeRequest;consumedComposerRequestsRef.current.add(request.id);clearPendingComposerSubmission(pendingComposerKey);setPrototypeScopeRequest(null);if(request.projectId!==projectId||request.threadId!==activeThreadIdRef.current){setError("会话已切换，请重新确认影响范围");return;}const currentContext=composerContext();const context=prototypeScopeContext(request.context,currentContext);void sendMessage(request.text+"\n"+formatPrototypePagePlan(plan),request.templateId,request.attachOverride,request.restoreText,request.completeClarification,context);}}/>:null;
  const nodeSkillAnchor=resolveChatFormAnchor(messages,prototypeScopeRequest?.anchorMessageId||nodeSkillRequest?.anchorMessageId,prototypeScopeRequest?.createdAt||nodeSkillRequest?.createdAt);
  const hasNodeSkillAnchor=Boolean(nodeSkillAnchor&&messages.some(message=>message.id===nodeSkillAnchor));
  const historyWindow=chatHistoryWindow(messages,historyVisibleCount,nodeSkillAnchor);
  return (
    <div ref={splitRootRef} className={`${rootClass}${splitDragging ? " is-split-dragging" : ""}`} style={{"--chat-main-width":`${chatWidth}%`} as CSSProperties}>
      {headerActionsTarget&&variant==='page'&&Boolean(docs.prototype.content.trim())?createPortal(<button type="button" className="btn btn-primary" onClick={()=>void openPrototypeStudio()}>进入左图右 PRD</button>,headerActionsTarget):null}
      <section className="chat-main">
        <div className="chat-agent-toolbar chat-agent-toolbar--simple" aria-live="polite">
          <div className="chat-agent-toolbar-left">
            {true ? (
              <>
                <div className="chat-thread-picker" ref={threadMenuRef}>
                  <button
                    type="button"
                    className="chat-thread-current"
                    aria-label="切换对话" aria-haspopup="menu" aria-expanded={threadMenuOpen}
                    onClick={() => setThreadMenuOpen((open) => !open)}
                    disabled={!threadsReady || !threads.length || rollingContext || Boolean(rolloverPending)}
                    title={activeThread?.scopeTitle || focusScopeTitle || "当前对话"}
                  >
                    <span>{activeThread?.title || (threadsReady ? "暂无对话" : "加载中…")}</span>
                    <svg className="chat-thread-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  {threadMenuOpen ? (
                    <div className="chat-thread-menu" role="menu" aria-label="对话列表">
                      {threads.map((thread) => (
                        <button
                          key={thread.id}
                          type="button"
                          role="menuitem"
                          className={thread.id === activeThreadId ? "is-active" : ""}
                          onClick={() => {
                            selectActiveThread(thread.id);
                            setThreadMenuOpen(false);
                          }}
                        >
                          <span className="chat-thread-option-label">
                            <span>{thread.title}</span>
                            <small>{thread.scopeTitle || "项目对话"}</small>
                          </span>
                          {getChatLive(`${projectId}::${thread.id}`)?.busy ? (
                            <span className="chat-thread-running">处理中</span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="chat-thread-add"
                  onClick={() => void createNewThread()}
                  disabled={!canEdit || !threadsReady || threadBusy || rollingContext || Boolean(rolloverPending)}
                  aria-label="新增对话"
                  title={`新增${nextChatThreadTitle(activeThread?.title || "", focusScopeTitle||"", threads.map(thread => thread.title))}`}
                >
                  {threadBusy ? "…" : "+"}
                </button>
              </>
            ) : null}
            {agentAvailable === false ? (
              <span className="chat-agent-status-warn">未识别到本机 CLI</span>
            ) : null}
            {agentSwitchBusy ? <span className="meta">切换中…</span> : null}
          </div>
        </div>
        <div className="chat-log" ref={chatLogRef} onClickCapture={event=>{
          if(variant!=='page'||!showSidePreview||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
          const anchor=(event.target as HTMLElement).closest?.('a[href]');const url=anchor&&chatWebLink(anchor.getAttribute('href')||'');
          if(url){event.preventDefault();event.stopPropagation();setWebPreviewUrl(url);setChatWidth(33);}
        }}>
          <div className="chat-log-content" ref={chatLogContentRef}>
          {historyWindow.hiddenCount>0?<button type="button" className="btn chat-history-load" onClick={()=>setHistoryVisibleCount(count=>count+40)}>加载更早消息（还有 {historyWindow.hiddenCount} 条）</button>:null}
          {historyWindow.visible.map(({message:m,index:messageIndex}) => {
            const messageNode=(()=>{
            if (m.role === "user" && isSystemUserMessage(m.content)) {
              const display = formatUserMessageForDisplay(m.content);
              if (display.kind !== "normal") {
                return (
                  <div key={m.id} className="chat-bubble user system">
                    <UserActionCard display={display} />
                  </div>
                );
              }
            }

            const executionMeta = m.role === "assistant" ? readChatExecutionMeta(m.content) : null;
            const proseRaw =
              m.role === "assistant" ? stripFormAndArtifact(stripChatExecutionMeta(m.content)) : prototypeRequestDisplayText(m.content);
            const prose = (() => {
              let cleaned = String(proseRaw || "")
                .replace(/<!--pm-ocr-status:\w+-->/g, "")
                .replace(/^图片识别失败[^\n]*\n?/gm, "")
                .replace(/^未识别出可用内容[^\n]*\n?/gm, "")
                .replace(/^【识别过程】\s*/gm, "")
                .trim();
              if (m.role === "assistant") {
                cleaned = chatDrawingDisplay(cleanAssistantProseForDisplay(cleaned));
                // 规则/提示词回显不当正文展示
                if (looksLikeInstructionEcho(cleaned)) {
                  return "";
                }
                // 「原型未保存」说明改由下方状态卡展示，避免与正文重复
                cleaned = cleaned
                  .replace(/（原型未保存[：:][^）]*）/g, "")
                  .replace(/（未得到有效 PRD[：:][^）]*）/g, "")
                  .replace(/\n{3,}/g, "\n\n")
                  .trim();
              }
              return cleaned;
            })();
            const msgForm =
              interactionMode!=="chat" && m.role === "assistant" && !executionMeta?.savedDocs?.length ? extractQuestionForm(m.content) : null;
            const protoSaveFailed =
              m.role === "assistant" &&
              isPrototypeSaveFailedMessage(m.content);
            const protoFailNote =
              m.role === "assistant"
                ? extractPrototypeSaveFailureNote(m.content)
                : null;
            const prdFailNote =
              m.role === "assistant"
                ? extractPrdGenerateFailureNote(m.content)
                : null;
            const msgArts =
              m.role === "assistant"
                ? dedupeArtifactsByType(
                    [...extractArtifacts(m.content),...(executionMeta?.savedDocs||[]).map(type=>({type,content:''}))].filter(
                      // 未落库的原型不要显示「已生成 / 进入预览」，避免点进去还是旧稿
                      (a) => !(a.type === "prototype" && protoSaveFailed),
                    ),
                  )
                : [];
            const reviewArtifact =
              m.role === "assistant"
                ? extractPrdReviewArtifact(m.content)
                : null;
            const questionChecklist =
              m.role === "assistant"
                ? extractAiQuestionChecklist(m.content)
                : null;
            const ocrFromContent =
              m.role === "assistant" ? getOcrCardState(m.content) : null;
            const ocrCached = m.role === "assistant" ? ocrDetailsByMsgId[m.id] : null;
            const ocrStatus =
              ocrFromContent?.status || ocrCached?.status || null;
            const ocrDetail =
              (ocrFromContent?.detail || ocrCached?.detail || "").trim();
            const isActiveInline =
              Boolean(msgForm && activeForm && activeFormMsgId === m.id);
            // 有识别结构框时，不把 OCR/失败说明当普通正文刷出来
            const showProse =
              Boolean(prose) &&
              !msgForm &&
              !msgArts.length &&
              !protoSaveFailed &&
              !ocrStatus &&
              !(ocrDetail && extractOcrDetail(m.content));
            // 有表单/产物/保存失败时：折叠区与气泡用同一份 cleaned 文案
            const replyForDetails = prose.trim();
            const showReplyDetails =
              m.role === "assistant" &&
              Boolean(replyForDetails) &&
              (Boolean(msgForm) || msgArts.length > 0 || protoSaveFailed);
            // 历史消息必须显示当时真正执行的 Agent，不能因为用户后来切换
            // Agent，就把 Codex 的结果误标成 Cursor（或反之）。
            const messageSource = chatMessageSource(m);
            const messageAgentLabel = messageSource.agent ? labelForAgent(messageSource.agent)+(messageSource.model ? ' · '+messageSource.model : '') : 'AI';

            if (m.role === "user") {
              return (
                <div key={m.id} className="chat-user-turn">
                  <div className="chat-bubble user">
                    <MarkdownView onEmbedPrdFlow={canEdit && !busy ? embedFlowInPrd : undefined}>{proseRaw}</MarkdownView>
                  </div>
                  <CopyMessageButton text={prototypeRequestDisplayText(m.content)} />
                </div>
              );
            }

            return (
              <div key={m.id} className={`chat-bubble ${m.role}`}>
                    <div className="chat-role">{messageAgentLabel}</div>
                    {ocrStatus && ocrDetail ? (
                      <OcrResultCard
                        detail={ocrDetail}
                        status={ocrStatus}
                        onRetry={
                          ocrStatus === "failed" ? retryOcrRecognition : undefined
                        }
                        retryBusy={busy}
                      />
                    ) : null}
                    {executionMeta?.nativeOutput ? <NativeAgentStream compactDrawings events={executionMeta.nativeEvents||[]} fallback={prose}/> : showProse ? <MarkdownView onEmbedPrdFlow={canEdit && !busy ? embedFlowInPrd : undefined}>{prose}</MarkdownView> : null}
                    {reviewArtifact ? (
                      <button
                        type="button"
                        className="inline-form-card inline-form-card-muted"
                        onClick={onOpenPrdReview}
                        aria-label="打开需求评审预览"
                      >
                        <div className="inline-form-head">
                          <h2 className="inline-form-title">需求评审已完成</h2>
                          <p className="inline-form-desc">
                            点击查看右侧“需求评审”预览
                          </p>
                        </div>
                      </button>
                    ) : null}
                    {questionChecklist ? (
                      <AiQuestionChecklistCard
                        onOpen={() => {
                          setAiQuestionChecklist(questionChecklist);
                          setActiveDoc("ai_questions");
                        }}
                        onGenerateRequirements={generateRequirementsFromContext}
                        canGenerate={canEdit && !busy}
                      />
                    ) : null}
                    {showReplyDetails ? (
                      <details className="chat-ai-reply-details">
                        <summary>查看 AI 回复</summary>
                        <div className="chat-ai-reply-body">
                          <MarkdownView onEmbedPrdFlow={canEdit && !busy ? embedFlowInPrd : undefined}>{replyForDetails}</MarkdownView>
                        </div>
                      </details>
                    ) : null}

                {isActiveInline && displayActiveForm ? (
                  <QuestionFormView
                    form={displayActiveForm}
                    initialSkillTemplateId={confirmedNodeSkill.current?.key===`${projectId}::${activeThreadIdRef.current}::${agentIdRef.current}`&&confirmedNodeSkill.current.kind==='prototype'?confirmedNodeSkill.current.id:undefined}
                    selectedAgent={String(agentId)}
                    variant="inline"
                    canEdit={canEdit && !busy}
                    busy={busy}
                    onSubmit={onFormSubmit}
                    onCompleteClarification={(answers) => onFormSubmit(answers, true)}
                  />
                ) : null}

                {msgForm && !isActiveInline ? (
                  <button
                    type="button"
                    className="inline-form-card inline-form-card-muted"
                    onClick={() => {
                      pendingFormAttachmentsRef.current = formAttachmentsFromHistory(messages,m.id,projectId);
                      if (variant === "drawer") {
                        setInteractionMode("modify");
                      }
                      setActiveForm(msgForm);
                      setActiveFormMsgId(m.id);
                    }}
                  >
                    <div className="inline-form-head">
                      <h2 className="inline-form-title">{msgForm.title || "下一步"}</h2>
                      <p className="inline-form-desc">点击重新打开表单</p>
                    </div>
                    <div className="inline-form-row">
                      <span className="inline-form-row-icon" aria-hidden>
                        ✦
                      </span>
                      <span className="inline-form-row-label">查看 / 修改选项</span>
                      <span className="inline-form-row-chevron">›</span>
                    </div>
                  </button>
                ) : null}

                {prdFailNote ? (
                  <div className="inline-form-card inline-form-card-muted" role="status">
                    <div className="inline-form-head">
                      <h2 className="inline-form-title">PRD 未生成</h2>
                      <p className="inline-form-desc">
                        {prdFailNote.replace(/^（|）$/g, "")}
                      </p>
                    </div>
                    <div className="inline-form-row">
                      <span className="inline-form-row-icon" aria-hidden>
                        !
                      </span>
                      <span className="inline-form-row-label">
                        请再点需求分析卡片上的「根据需求分析生成 PRD」
                      </span>
                    </div>
                  </div>
                ) : null}

                {protoFailNote && !prdFailNote ? (
                  <div className="inline-form-card inline-form-card-muted" role="status">
                    <div className="inline-form-head">
                      <h2 className="inline-form-title">原型未写入预览页</h2>
                      <p className="inline-form-desc">
                        {protoFailNote.replace(/^（|）$/g, "")}
                      </p>
                    </div>
                    <div className="inline-form-row">
                      <span className="inline-form-row-icon" aria-hidden>
                        !
                      </span>
                      <span className="inline-form-row-label">
                        {/点选|修改片段|选区/.test(protoFailNote)
                          ? "请重新点选要改的控件，写清改法后再确认"
                          : /结构化表单|确认影响范围/.test(protoFailNote)
                            ? "请先填写上方/对话里的结构化表单，确认影响范围后再继续"
                            : /未能安全按影响范围合并|安全校验未通过/.test(
                                  protoFailNote,
                                )
                              ? "已确认范围，但合并未通过安全校验（常见：多写了全局 style）。请再试一次缩小改动；其它页未改"
                              : /未解析到可预览的 HTML|再生成一次/.test(
                                    protoFailNote,
                                  )
                                ? "AI 这次没交出可合并的页面 HTML。请再点「生成原型」重试（选 AI自由生成或系统组件均可）"
                                : protoFailNote.includes("原型未保存")
                                  ? protoFailNote.replace(/^（|）$/g, "")
                                  : "请查看上方失败原因后重试；成功后会刷新预览"}
                      </span>
                    </div>
                  </div>
                ) : null}

                {!executionMeta?.nativeOutput && m.role === "assistant" && messageSource.agent !== "hermes" && executionMeta?.messages ? <details className="chat-think-block"><summary className="chat-think-head">过程消息</summary><div className="chat-think-prose"><MarkdownView>{executionMeta.messages}</MarkdownView></div></details> : null}
                {executionMeta?.nativeOutput ? null : m.role === "assistant" && executionMeta ? <ChatToolTimeline tools={executionMeta.tools} busy={false} elapsedMs={executionMeta.elapsedMs} hasResult={msgArts.length > 0}/> : !busy && m.role === "assistant" && !messages.slice(messageIndex + 1).some(item => item.role === "assistant") ? <ChatToolTimeline tools={toolCalls} busy={false} elapsedMs={toolElapsedMs} hasResult={msgArts.length > 0}/> : null}

                {m.role==='assistant'&&nativeDrawingResults.get(m.id)?.drawings.map(drawing=><ChatDrawingReadyCard key={drawing.id} drawing={drawing} onOpen={()=>{setActiveDrawing(drawing.id);setChatWidth(33);}}/>)}
                {m.role==='assistant'&&nativeDrawingResults.get(m.id)?.errors.map((issue,index)=><p key={'drawing-error-'+index} className="chat-native-drawing-error" role="alert">{issue}，请让 AI 修正图稿后重试。</p>)}
                {msgArts.map((a) => (
                  <DocReadyCard selectedAgent={String(agentId)}
                    key={`${m.id}-${a.type}`}
                    projectId={projectId}
                    type={a.type}
                    onOpen={() => openDoc(a.type)}
                    onNext={nextStepsFor(a.type)}
                    canNext={canEdit && !busy}
                  />
                ))}
              </div>
            );
            })();
            return <Fragment key={m.id}>{messageNode}{nodeSkillAnchor===m.id?(scopePlanForm||nodeSkillForm):null}</Fragment>;
          })}
          {!hasNodeSkillAnchor?(scopePlanForm||nodeSkillForm):null}

          {busy ? (
            <div className="chat-bubble assistant streaming">
              <div className="chat-role">{agentLabel}</div>
              {showNativeOutput ? <NativeAgentStream compactDrawings events={nativeEvents} waiting/> : <>
              <AgentActivityStatus phase={agentPhase} label={generatingDoc?({requirements:"需求分析",prd:"PRD",prototype:"原型"}[generatingDoc]+"正在生成中…"):agentId==="xiaop"&&agentPhase==="thinking"&&!streamVisible.trim()?"思考中…":undefined} elapsedSeconds={thinkElapsedSec} startedAt={thinkStartedAtRef.current ?? undefined} thinkingOnly={!toolCalls.length} light={/推理模式:\s*轻量|\[value:\s*light\]/.test([...messages].reverse().find(item=>item.role==='user')?.content||'')} writing={Boolean(streamVisible.trim()||agentMessages.trim())}/>
              <AgentProgressLine thinking={canvasGenerationStatus?"":thinking} status={canvasGenerationStatus||(generatingDoc?(pendingAction||"文档正在生成中…"):statusText)} tools={canvasGenerationStatus?[]:toolCalls} phase={canvasGenerationStatus?"thinking":agentPhase}/>
              {streamingForm ? <QuestionFormView form={streamingForm} selectedAgent={String(agentId)} variant="inline" canEdit={false} busy onSubmit={() => undefined}/> : null}
              {agentId !== "hermes" && (agentPhase === "thinking" || agentPhase === "recovered") && chatDrawingDisplay(agentMessages).trim() ? <div className="chat-text chat-agent-messages" aria-label="智能体实时消息"><MarkdownView>{chatDrawingDisplay(agentMessages)}</MarkdownView></div> : null}
              {chatDrawingDisplay(streamVisible).trim() ? <div className="chat-text" aria-label="正在输出"><MarkdownView>{chatDrawingDisplay(streamVisible)}</MarkdownView></div> : null}
              </>}
              {nativeDrawings.filter(drawing=>drawing.id.startsWith('streaming:')).map(drawing=><ChatDrawingReadyCard key={drawing.id} drawing={drawing} onOpen={()=>{setActiveDrawing(drawing.id);setChatWidth(33);}}/>)}
            </div>
          ) : null}
          {busy && !showNativeOutput && (agentPhase === "thinking" || agentPhase === "recovered") ? <ChatToolTimeline tools={toolCalls} busy elapsedMs={thinkElapsedSec * 1000}/> : null}
          <div ref={bottomRef} />
          </div>
        </div>

        {variant === "page" && !workModeReady ? (
          <WorkModeChoiceForm value={workModeChoice} onChange={value=>{setWorkModeChoice(value);setWorkspaceNotice(value==='workspace');}} workspaceNotice={workspaceNotice} disabled={!canEdit||!historyLoaded} onContinue={()=>chooseWorkMode(workModeChoice)}/>
        ) : null}
        {variant === "page" && workModeReady && interactionMode === "chat" ? (
          <div role="toolbar" aria-label="根据上下文生成文档" style={{display:'flex',gap:8,flexWrap:'wrap',padding:'8px 16px'}}>
            {([
              ['requirements','生成需求分析'],['prd','生成PRD'],['prototype','生成原型'],['review_prd','进行评审']
            ] as const).map(([kind,label]) => <button key={kind} type="button" className="btn" disabled={!canEdit || busy || !historyLoaded || !activeThreadId} onClick={()=>void sendMessage(
              freeChatDocumentCommand(kind)
            )}>{label}</button>)}
          </div>
        ) : null}
        {error ? <div className="error" role="alert">{agentFailureMessage(error)}</div> : null}
        {visibleAttachHint ? <div className="ok chat-attach-hint">{visibleAttachHint}</div> : null}

        <form
          className={`chat-input-bar${attachDragOver ? " is-drag-over" : ""}`}
          onSubmit={onSubmit}
          onDragEnter={onAttachDragEnter}
          onDragLeave={onAttachDragLeave}
          onDragOver={onAttachDragOver}
          onDrop={(e) => {
            void onAttachDrop(e);
          }}
          onPaste={(e) => {
            void onComposerPaste(e);
          }}
        >
          {attachDragOver ? (
            <div className="chat-input-drop-hint" aria-hidden>
              松开鼠标，添加附件
            </div>
          ) : null}
          <ChatContextBar
            projectId={projectId}
            disabled={!canEdit || busy}
            citations={citations}
            attachments={attachments}
            citedContext={citedContext}
            kbOpen={kbOpen}
            onKbOpenChange={setKbOpen}
            onCitationsChange={setCitations}
            onAttachmentsChange={handleAttachmentsChange}
            onCitedContextChange={setCitedContext}
            onCitedHint={setAttachHint}
          />
          {queue.items.length > 0 && <div className="chat-message-queue" role="list" aria-label="排队消息">
            {queue.items.map((item,index)=><div className="chat-message-queue-item" role="listitem" key={item.id}>
              <span className="chat-queue-position" aria-hidden="true">{index+1}</span>
              <textarea
                aria-label={`排队消息 ${index+1}`}
                title="点击编辑排队消息"
                value={item.text}
                rows={1}
                onFocus={e=>{ e.currentTarget.style.height='auto'; e.currentTarget.style.height=`${Math.min(e.currentTarget.scrollHeight,120)}px`; }}
                onBlur={e=>{e.currentTarget.style.height='';}}
                onChange={e=>{messageQueues.edit(queueKey,item.id,e.target.value);e.currentTarget.style.height='auto';e.currentTarget.style.height=`${Math.min(e.currentTarget.scrollHeight,120)}px`;}}
                onKeyDown={e=>{if(e.key==='Escape'||(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing)){e.preventDefault();e.currentTarget.blur();}}}
              />
              <div className="chat-queue-row-actions">
                <button type="button" title="立即发送：中断当前生成" aria-label="立即发送排队消息" disabled={!canEdit || cancelling || Boolean(immediateRequest) || !item.text.trim()} onClick={()=>void sendQueuedImmediately(item.id)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 5-10 5 2-5-2-5Zm2 5h8"/></svg></button>
                <button type="button" title="上移" aria-label="上移消息" disabled={index===0} onClick={()=>messageQueues.move(queueKey,item.id,-1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 9 4-4 4 4"/></svg></button>
                <button type="button" title="下移" aria-label="下移消息" disabled={index===queue.items.length-1} onClick={()=>messageQueues.move(queueKey,item.id,1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button>
                <button type="button" title="删除" aria-label="删除排队消息" onClick={()=>messageQueues.remove(queueKey,item.id)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 5 6 6m0-6-6 6"/></svg></button>
              </div>
            </div>)}
          </div>}
          <div className="chat-composer-shell">
            <textarea
              ref={draftInputRef}
              className="chat-composer-input"
              defaultValue=""
              onChange={(e) => {
                const value = e.currentTarget.value;
                draftRef.current = value;
                syncDraftEmpty(value);
                scheduleDraftResize();
                if (sendButtonRef.current) {
                  sendButtonRef.current.disabled = !canEdit || !value.trim();
                }
              }}
              onKeyDown={onDraftKeyDown}
              placeholder={
                busy
                  ? `${agentLabel} 正在回复，输入消息可加入队列`
                  : activeForm && interactionMode!=="chat"
                    ? "可在上方表单点「继续」，或在此补充说明"
                    : variant === "page"
                        ? interactionMode === "chat" ? "输入消息，与当前智能体或模型自由对话" : flowPlaceholder
                        : interactionMode === "chat"
                        ? "结合当前原型和 PRD 自由对话，也可以直接提出修改要求"
                        : interactionMode === "question"
                          ? "输入想问的问题（提问模式不会修改文档或原型）"
                        : variant === "drawer"
                          ? "输入修改需求，发送后确认修改范围"
                          : flowPlaceholder
              }
              disabled={!canEdit || !workModeReady}
              rows={1}
              wrap="soft"
            />
            <div className="chat-composer-row">
              <div className="chat-composer-tools">
                <button
                  type="button"
                  className={`chat-composer-icon-btn${
                    citedContext || citations.length ? " is-on" : ""
                  }`}
                  title="引用知识库"
                  aria-label="引用知识库"
                  disabled={!canEdit || busy}
                  onClick={() => setKbOpen(true)}
                >
                  <svg
                    className="chat-composer-icon"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M4.5 5.25A2.25 2.25 0 0 1 6.75 3H11v15.75H6.75A2.25 2.25 0 0 0 4.5 21V5.25Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M19.5 5.25A2.25 2.25 0 0 0 17.25 3H13v15.75h4.25A2.25 2.25 0 0 1 19.5 21V5.25Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M13 3v15.75"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`chat-composer-icon-btn${
                    attachments.length ? " is-on" : ""
                  }`}
                  title="上传附件（可拖入或 Ctrl/⌘+V 粘贴截图）"
                  aria-label="上传附件"
                  disabled={!canEdit || busy}
                  onClick={() => attachFileRef.current?.click()}
                >
                  <svg
                    className="chat-composer-icon"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M15.5 7.5 8.62 14.38a2.25 2.25 0 0 0 3.18 3.18l7.56-7.56a3.75 3.75 0 0 0-5.3-5.3l-8.14 8.13a5.25 5.25 0 0 0 7.42 7.43l6.72-6.72"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <input
                  ref={attachFileRef}
                  type="file"
                  multiple
                  hidden
                  onChange={(e) => {
                    void onPickAttachFiles(e.target.files);
                  }}
                />
                <div className="chat-composer-agent-wrap" ref={agentMenuRef}>
                  <button
                    type="button"
                    className={`chat-composer-agent-trigger${
                      agentMenuOpen ? " is-open" : ""
                    }`}
                    disabled={busy || agentSwitchBusy}
                    aria-haspopup="listbox"
                    aria-expanded={agentMenuOpen}
                    aria-label={`当前智能体 ${agentLabel}，点击切换`}
                    title={
                      agentAvailable === false
                        ? (agentId === "xiaop" ? "小P · 请检查云端登录与连接" : `${agentLabel} · 未识别到本机 CLI`)
                        : `当前：${agentLabel}（点击切换）`
                    }
                    onClick={() => {
                      if (!agents.length) void refreshAgentsStatus();
                      setAgentMenuOpen((v) => !v);
                    }}
                  >
                    <AgentIcon
                      agent={
                        (CHAT_SWITCHABLE_AGENTS.includes(
                          agentId as (typeof CHAT_SWITCHABLE_AGENTS)[number],
                        )
                          ? agentId
                          : "hermes") as AgentId
                      }
                      size={14}
                    />
                    <span>{agentLabel}</span>
                  </button>
                  {agentMenuOpen ? (
                    <div
                      className="chat-composer-agent-menu"
                      role="listbox"
                      aria-label="选择智能体"
                    >
                      {CHAT_SWITCHABLE_AGENTS.map((id) => {
                        const selected = agentId === id;
                        const hint = agentStatusHint(id);
                        const unavailable =
                          Boolean(agents.length) &&
                          (hint === "未检测到" || hint === "未登录");
                        return (
                          <button
                            key={id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`chat-composer-agent-option${
                              selected ? " is-active" : ""
                            }${unavailable ? " is-unavailable" : ""}`}
                            disabled={agentSwitchBusy}
                            onClick={() => void selectChatAgent(id)}
                          >
                            <span className="chat-composer-agent-option-main">
                              <AgentIcon agent={id} size={16} />
                              <span>{AGENT_LABELS[id]}</span>
                            </span>
                            {hint ? (
                              <span className="chat-composer-agent-option-meta">
                                {hint}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              {variant === "page" && workModeReady ? <label className="chat-composer-mode-select">
                <select aria-label="工作模式" value={interactionMode === 'chat' ? 'chat' : 'flow'} disabled={busy} onChange={event=>chooseWorkMode(event.target.value)}>
                  <option value="chat">自由对话模式</option><option value="flow">结构化流程模式</option><option value="workspace">Agent工作空间模式</option>
                </select>
                {workspaceNotice ? <span role="status">暂未开发，敬请期待</span> : null}
              </label> : null}
              <ComposerModelPicker key={agentId} models={agents.find(a=>a.id===agentId)?.models||[]} defaultModel={agents.find(a=>a.id===agentId)?.currentModel} value={conversationModel} onChange={setConversationModel} disabled={agentSwitchBusy} onRefresh={refreshSelectedAgent}/>
                {variant !== "page" ? (
                  <label
                    className="chat-composer-mode-select"
                    aria-label="对话模式"
                    title={
                      interactionMode === "modify"
                        ? "修改模式：发送后确认影响范围与改动方式"
                        : interactionMode === "question"
                          ? "提问模式：只对话，不修改正式文档"
                          : "自由对话：结合当前原型、PRD 和对话上下文处理请求"
                    }
                  >
                    <select
                      aria-label="对话模式"
                      value={interactionMode}
                      disabled={busy}
                      onChange={(event) => {
                        const nextMode = event.target.value as ChatInteractionMode;
                        setAgentMenuOpen(false);
                        setInteractionMode(nextMode);
                        setActiveForm(null);
                        setActiveFormMsgId(null);
                        pendingFormAttachmentsRef.current = [];
                      }}
                    >
                      <option value="chat">自由对话模式</option>
                      <option value="question">提问模式</option>
                      <option value="modify">修改模式</option>
                    </select>
                    <span
                      className="chat-composer-mode-select-chevron"
                      aria-hidden="true"
                    />
                  </label>
                ) : null}
              </div>
              <div className="chat-composer-actions">
              {(busy || queue.paused || queue.resume) && (
                <button
                  type="button"
                  className="chat-composer-stop"
                  title={busy ? "暂停生成" : queue.resume ? "继续生成" : "继续队列"}
                  aria-label={busy ? "暂停生成" : queue.resume ? "继续生成" : "继续队列"}
                  disabled={!canEdit || cancelling || (busy ? !(activeQueuedRequests.has(queueKey) || queue.active) : settling)}
                  onMouseDown={e => e.preventDefault()}
                  onClick={e => { e.preventDefault(); if (busy) pauseGeneration(); else resumeGeneration(); }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    {busy ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4v16l14-8z" />}
                  </svg>
                </button>
              )}
                <button
                  ref={sendButtonRef}
                  className="landing-send landing-send--icon chat-composer-send"
                  type="submit"
                  disabled={!canEdit || !draftRef.current.trim()}
                  aria-label={busy || cancelling || (!queue.resume && (queue.paused || queue.items.length)) ? "加入队列" : "发送"}
                  title={busy || cancelling || (!queue.resume && (queue.paused || queue.items.length)) ? "加入队列" : "发送"}
                >
                  <svg
                    className="landing-send-icon"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path
                      fill="currentColor"
                      d="M3.4 20.4 21 12 3.4 3.6 3 10l11 2-11 2z"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {showSide&&<div className="chat-workspace-divider" role="separator" aria-label="调整对话区和文档区宽度" aria-orientation="vertical" aria-valuemin={30} aria-valuemax={70} aria-valuenow={Math.round(chatWidth)} tabIndex={0}
        onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);setSplitDragging(true);}}
        onPointerMove={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId))return;const rect=splitRootRef.current?.getBoundingClientRect();if(rect?.width)setChatWidth(clampChatWidth((event.clientX-rect.left)/rect.width*100));}}
        onPointerUp={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);setSplitDragging(false);}}
        onPointerCancel={()=>setSplitDragging(false)} onLostPointerCapture={()=>setSplitDragging(false)} onDoubleClick={()=>setChatWidth(activeDoc==='prototype'?33:50)}
        onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();setChatWidth(value=>event.key==='Home'?30:event.key==='End'?70:clampChatWidth(value+(event.key==='ArrowLeft'?-2:2)));}}/>}
      {showSide?<div className="chat-preview-stack">
      {previewLinks.map(url=><div className="chat-preview-stack-pane" hidden={Boolean(activeDrawing)||url!==webPreviewUrl} key={projectId+'::'+activeThreadId+'::'+url}><ChatWebPreview url={url} tabBar={<WorkspacePreviewTabs tabs={previewTabs} activeId={activeTabId} onSelect={selectTab} onClose={closeTab}/>} onClose={()=>{setWebPreviewUrl(null);setActiveDoc(null);}}/></div>)}
      {activeDrawing?<div className="chat-preview-stack-pane" key={nativeDrawingIdentity+'::'+activeDrawing.id}><ChatNativeDrawingPreview
        key={nativeDrawingIdentity+'::'+activeDrawing.id} drawing={activeDrawing} identity={nativeDrawingIdentity} canEdit={canEdit&&!busy}
        tabBar={<WorkspacePreviewTabs tabs={previewTabs} activeId={activeTabId} onSelect={selectTab} onClose={closeTab}/>}
        onClose={()=>closeTab('drawing:'+activeDrawing.id)} onSourceChange={source=>nativeDrawingSources.current.set(nativeDrawingIdentity+'::'+activeDrawing.id,source)}/></div>:null}
      {activeDoc&&sideDoc?<div className="chat-preview-stack-pane" key="documents" hidden={Boolean(webPreviewUrl||activeDrawing)}>
        <SideDocPreview onScopeSelect={focus=>setPreviewFocus(previous=>focus?(previous?.projectId===projectId&&previous.scopeId===focus.scopeId&&previous.surfaceId===focus.surfaceId&&previous.title===focus.title?previous:{...focus,projectId}):null)} directory={prototypeDirectory||undefined} onDirectoryUpdated={next=>onScopeBindingsSavedRef.current?.({revision:next.revision,bindings:next.bindings,navOrder:next.navOrder})} threadId={activeThreadId} selectedAgent={String(agentId)}
          projectId={projectId}
          type={activeDoc}
          visible={!webPreviewUrl}
          tabBar={<WorkspacePreviewTabs tabs={previewTabs} activeId={activeTabId} onSelect={selectTab} onClose={closeTab}/>}
          content={sideDoc.content}
          revision={sideDoc.revision}
          progressivePreview={busy&&activeDoc==='prototype'&&progressivePreview?.baseRevision===sideDoc.revision?progressivePreview:null}
          rendering={busy && (generatingDoc===activeDoc || (expectedStreamDocRef.current === "prd" && activeDoc === "prd"))}
          canEdit={canEdit && !busy}
          onClose={() => setActiveDoc(null)}
          hideOpenStudio={Boolean(headerActionsTarget)}
          onOpenStudio={openPrototypeStudio}
          onTypeChange={(t) => setActiveDoc(t)}
          onRelatedDocumentUpdated={updateDoc}
          onUpdated={(next) => {
            if (activeDoc !== "ai_questions") updateDoc(activeDoc, next);
          }}
          onNext={
            activeDoc === "ai_questions"
              ? [
                  {
                    label: "生成需求分析",
                    onClick: generateRequirementsFromContext,
                  },
                ]
              : nextStepsFor(activeDoc)
          }
        />
      </div>:null}
      </div>:null}

      <PrototypePagePlanDialog
        open={pagePlanOpen}
        projectId={projectId}
        agent={agentId}
        model={conversationModel}
        brief={pagePlanBrief}
        answers={pendingProtoOnlyFormMsg || ""}
        attachmentIds={pendingProtoOnlyAttachmentsRef.current.map(a=>a.id)}
        initial={pendingPagePlan}
        onClose={()=>{setPagePlanOpen(false);setPendingProtoOnlyFormMsg(null);}}
        onConfirm={plan=>{setPendingPagePlan(plan);setPagePlanOpen(false);setStylePickerOpen(true);}}
      />
      <PrototypeStyleDialog selectedAgent={String(agentId)}
        open={stylePickerOpen}
        busy={busy}
        projectId={projectId}
        onClose={() => {
          setStylePickerOpen(false);
          if(pendingProtoOnlyFormMsg) setPendingProtoOnlyFormMsg(null);
        }}
        onConfirm={confirmPrototypeStyle}
      />
    </div>
  );
}
