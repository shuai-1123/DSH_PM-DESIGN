import {reconcileChatPageDeletion} from '../chatPageDeletion.js';
import {persistAcceptedChatUserMessage} from '../chatUserSubmission.js';
import {resolveChatPrototypeFocus} from '../../../shared/chatPrototypeFocus.js';
import {CHAT_NATIVE_DRAWING_RULE} from '../../../shared/chatNativeDrawings.js';
import {collapseInterruptedUserMessages,interruptedUserMessageIds,reusableInterruptedUserMessage} from '../chatUserMessageRetry.js';
import {validatePrototypeWorkspaceDelivery} from '../prototypeWorkspace';
import {scopeRecognitionDiagnostic} from '../prototypeScopeDiagnostics.js';
import {SCREENSHOT_RECONSTRUCTION_ID,isScreenshotReconstructionRequest} from '../../../shared/prototypeScreenshotReconstruction.js';
import {prototypeCanvasContext} from '../prototypeCanvasContext.js';
import {restoreCanvasCompletionCards} from '../prototypeCanvasCompletion.js';
import {canStreamNewPrototype} from '../../../shared/prototypePreviewPolicy.js';
import {bindNewGeneratedScreens} from '../prototypeGeneratedBindings.js';
import {canvasChatMiddleware} from '../prototypeCanvasChat.js';
import {cancelCanvasRun} from '../prototypeCanvasService.js';
import {indexGeneratedScopePage,prepareRequestedScopeBindings,registerRequestedScopeBindings,type RequestedScopeAddition} from '../scopeBindings.js';
import {createPrototypePreviewPublisher} from '../prototypeProgressivePreview.js';
import {prepareHostPlatformWrite} from '../prototypeHostPlatform';
import {recordProjectAutoSnapshot} from '../projectSnapshots.js';
import {freeChatPlainQuestions} from '../../../shared/freeChatQuestions.js';
import {freeChatExecutionTask} from '../freeChatExecutionPolicy.js';
import {freeChatModificationPlan} from '../freeChatModification.js';
import {browserChatScope,isConnectedBrowserTask} from '../../../shared/browserChatScope.js';
import {inspectBrowserScreenshot} from '../browserScreenshot.js';
import {connectedBrowser,runBrowserChat} from '../browserChat.js';
import {confirmPrototypeDirectory} from '../scopeBindings.js';
import {recoverPendingChatSkillSelection} from '../pendingChatSkillSelection.js';
import {recognizeNaturalDocumentTask,naturalDocumentTaskRoute,needsNaturalTaskSkillSelection} from '../naturalDocumentTask.js';
import {appendNativeOutput,type NativeOutputEvent} from '../../../shared/nativeOutput.js';
import {resolveNativeRuntime,nativeRun,runNativeChat,nativeConversationHandoff} from '../nativeChatService.js';
import {nativeDisabledReason} from '../nativeChatStore.js';
import {chatContextBudget,estimateChatTokens} from '../../../shared/chatContextBudget.js';
import {compactFreeChatHistory} from '../chatContextMemory.js';
import {buildBudgetedFreeChatPrompt,configuredChatWindows, type FreeChatPromptParts} from '../freeChatContext.js';
import {ensureChatContinuationSchema,recordChatContinuation,existingChatContinuation,readChatContinuationHistory} from '../../../shared/chatContinuationContext.js';
import {FREE_PROTOTYPE_DESIGN_ID} from '../../../shared/prototypeFreeDesign.js';
import {xiaopAgentRequest} from '../xiaopAgentContext.js';
import {prototypeRepairGuidance,shouldRepairPrototypeFailure} from '../prototypeDiagnostics.js';
import {nativeSkillTemplateForUse} from '../nativeSkillUses.js';
import {recordPrototypeDiagnostic as persistPrototypeDiagnostic} from '../prototypeDiagnostics.js';
import {isPrototypeOnlyCreation} from "../prototypeOnlyContext.js";
import {buildMobilePrototypeOperationsPrompt,parseMobilePrototypeOperations,MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE} from '../mobilePrototypeOperations.js';
import {publicHermesFailure} from '../hermesCloud.js';
import {mobileCollaborationPolicy,buildMobileDirectPrompt} from '../mobileCollaborationPolicy.js';
import {isExpiredAgentSessionError,mergeChatRepairDeliveries} from "../chatRepairPolicy.js";
import {resolvePrototypeEditPlan,prototypeEditPlanPrompt} from '../prototypeEditPlan.js';
import {ensureConfirmedProjectScopeBindings} from '../scopeBindings.js';
import {resolveProjectChangeScopePlan} from '../changeScopeForm.js';
import {isMissingPrototypeNode,PROTOTYPE_NO_CHANGE_MESSAGE} from '../prototypeNoChange.js';
import {runImpactExecution,hasAttemptedImpactExecution,ExecutionClarificationError} from '../executionImpactPlan.js';
import {canOptimizeWorkspace,optimizedWorkspaceTask,cleanExecutionHistory,withExecutionOptimization,executionOptimizationEnabled} from '../executionOptimization.js';
import { resolvePrototypeTaskDecision } from '../prototypeTaskDecision.js';
import {buildPrototypePagePlanningPrompt,recognizePrototypePagePlan} from "../prototypePagePlanner.js";
import {parseConfirmedPrototypePagePlan,type PrototypePagePlan} from "../../../shared/prototypePagePlan.js";
import {normalizePrototypeForAcceptance,prototypeContentDigest} from '../prototypeAcceptedContent.js';
import {preparePrototypeForSave} from '../prototypeSavePreparation.js';
import {UNVERIFIED_PREVIEW_NOTICE,type GeneratedPreviewSession} from '../prototypePreviewAvailability.js';
import {chatMessageProvenance} from "../chatMessageProvenance.js";
import { prototypeInteractionRepairInstruction } from "../prototypeFinalInteractions.js";
import {resolvePrototypeStyle,mappedPrototypeStyle} from '../prototypeStyleContext.js';
import {stylePlatform,embeddedStyleReference,replaceEmbeddedStyle} from '../prototypeStylePrompt.js';
import {scopedPrototypeContext} from '../generationContext.js';
import {GenerationTimingStore} from '../generationTimingStore.js';
import {runMeteredAgent} from '../runMeteredAgent.js';
import {documentBaseRevision} from '../documentRevision.js';
import {isApiProvider,ADDITIONAL_API_PROVIDERS} from '../../../shared/apiProviders.js';
import {parseRequestModel,withRequestModel,requestModelFor} from "../agents/requestModel.js";
import {supportsReasoningMode,type ReasoningMode} from "../agents/reasoningMode.js";
import {writeChatExecutionMeta,stripChatExecutionMeta} from "../../../web/src/chatExecutionMeta.js";
import {mergeChatToolCall,type ChatToolCall} from "../../../web/src/chatToolProgress.js";
import {handleExplicitSystemSkill} from '../systemSkillExecution.js';
import { mobilePrototypeRepairInstruction } from "../prototypeMobileAcceptance.js";
import { PROTOTYPE_HTML_ACCEPTANCE, PROTOTYPE_OPERATIONS_ACCEPTANCE, SIMPLE_PROTOTYPE_PRESENTATION_RULE } from "../systemSkillContracts.js";
import { embedReferencedFlows } from "../referencedFlow.js";
import { embedReferencedMindmaps } from "../referencedMindmap.js";
import { lockedGenerationModesByScope } from "../changeScopeForm.js";
import { createStreamEventBuffer } from "../streamEventBuffer.js";
import { Router } from "express";
import { nanoid } from "nanoid";
import { createHash } from "node:crypto";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { addActivity, listActivities } from "../activity.js";
import {
  looksLikeFreeHtmlPrototypePrompt,
  resolveChatGenerationTimeoutMs,
  stripHermesCliChrome,
  looksLikeInstructionEcho,
} from "../agents/runner.js";
import {
  appendCloudChatMessages,
  bridgeSaveScopeBindings,
  flushCloudDocumentPuts,
  bridgeGetDocument,
  getCloudBridge,
  loadCloudBridgeStore,
  runWithCloudBridge,
} from "../cloudDataBridge.js";
import { getDb, nowIso, type DocType } from "../db.js";
import { extractPrdReviewContent, savePrdReview } from "../prdReviews.js";
import { demoPatchPrototype, parsePatchPrototypeMessage } from "../demo.js";
import {
  buildChatPrompt,
  buildChatResumeQuery,
  buildProjectQuestionPrompt,
  substantiveQuestionDocs,
  type ChatPromptExtras,
} from "../prompts/odChat.js";
import { buildPrototypeFilePrompt } from "../prompts/prototypeFile.js";
import { withStructuredBusinessContext } from "../prompts/structuredBusinessContext.js";
import { prepareChatAttachments, ChatAttachmentError } from "../chatAttachments.js";
import {
  getAgentsMdSummary,
  getKnowledgeChunksByIds,
} from "../knowledge.js";
import { detectAgents } from "../agents/detect.js";
import {
  resolveVisionChatAgent,
} from "../agents/vision.js";
import { loadAgentSettings, isChatCliAgent, type AgentId, type ChatCliAgentId } from "../agents/settings.js";
import {
  ensureExpectedDocumentArtifacts,
  ensureProjectDocuments,
  getDocument,
  looksLikePrdMarkdown,
  parseArtifactBlocks,
  saveDocumentContent,
  stripArtifactBlocksByType,
} from "../documents.js";
import {
  commitLocalDocumentMutation,
  type PreparedDocumentWrite,
} from "../documentMutation.js";
import {
  mergePatchIntoPrototype,
  rewriteAssistantWithMergedPrototype,
} from "../prototypePatch.js";
import {
  applyPrototypeOperations,
  buildConfirmedChangeRequirements,
  buildPrototypeOperationsPrompt,
  parsePrototypeOperationEnvelope,
  prototypeHtmlFromLooseOperations,
  shouldUseRecoveredPrototypeOperations,
  prototypeNavigationEditsFromPlan,
  stripPrototypeOperationsArtifacts,
  type PrototypeOperationEnvelope,
  type PrototypeOperationReceipt,
  type PrototypeOperationTarget,
} from "../prototypeOperations.js";
import {
  applyPrototypeNavigationLabelEdits,
  buildCanonicalPrototypeEditContext,
  buildCanonicalPrototypePatchContext,
  isPrototypeContentRemovalIntent,
  listPrototypeSurfacesDeep,
  markAiFullPageReplacement,
  mergePrototypeByAllowedScopes,
  validateCanonicalPrototypeEdit,
  validatePrototypeSafeUpdate,
  validatePrototypeStructureComplete,
  validatePrototypeSubstance,
  validatePrototypeRequestedLabels,
} from "../prototypeSafety.js";
import { sanitizePrototypeCandidateSource } from "../prototypeSanitize.js";
import { dynamicScriptRepairInstruction } from "../prototypeDynamicScript.js";
import {
  shouldRunPrototypeArtifactPreflight,
  shouldRunPrototypePreMergeSafety,
  validatePrototypeArtifactDelivery,
} from "../prototypeDeliveryPreflight.js";
import {
  agentSupportsPrototypeSourceWorkspace,
  buildPrototypeSourceWorkspacePrompt,
  normalizePrototypeSourceWorkspaceTask,
  preparePrototypeSourceWorkspace,
  resetPrototypeSourceWorkspace,
  shouldFallbackPrototypeWorkspaceToOperations,
  deliverPrototypeAsFullHtml,
  preferPrototypeOperationsForLocalEdit,
  shouldRequireStructuredPrototypeOperations,
  draftPrototypeRepairInstruction,
  stripStructuredPrototypeProtocol,
  webPageChromeRepairInstruction,
  validatePrototypeCandidate,
  validatePrototypeSourceWorkspacePrd,
  validatePrototypeSourceWorkspace,
  type PrototypeSourceWorkspace,
} from "../prototypeWorkspace.js";
import {
  buildPrototypeFailureReceipt,
  missingPrototypeOperationsReason,
  buildPrototypeSuccessReceipt,
  type PrototypeDeliveryPath,
} from "../prototypeDeliveryReceipt.js";
import {
  DEFAULT_PROTOTYPE_GENERATION_MODE,
  countBuilderBlocksInHtml,
  describeComponentsModeOutcome,
  looksLikePrototypeHtmlSurface,
  parseGenerationModeFromText,
  parsePrototypeFocusScopes,
  resolveGenerationModeForPrompt,
} from "../prototypeGenerationMode.js";
import {
  compileComponentsPrototype,
  looksLikeComponentsPrototypeJson,
} from "../../../web/src/compileComponentsPrototype.ts";
import { normalizePrdPreviewMd } from "../../../web/src/prdPreviewMd.ts";
import { titlesCompatibleForScope } from "../../../web/src/impactScope.ts";
import {
  applyNavigationLabelEditsToBindings,
  canonicalizeNavOrder,
  mergeCompiledBindingsPreferStableIds,
  mergeNavOrderPreferExisting,
  parseBindingsJson,
  serializeBindingsJson,
  stampPrdScopeIds,
  stampPrototypeScopeIds,
  syncScopeBindingsFromPrototype,
  bindGeneratedPrototypeToCurrentPage,
  generatedPageIdentityContext,
  type ScopeBinding,
} from "../scopeBindings.js";
import { ensureStudioDocumentPages, isStudioDocumentPage } from "../../../web/src/studioPages.ts";
import {
  applyPrototypeOutcomeToLogic,
  buildChatLogicPlan,
  createLogicTracker,
  type LogicTracker,
} from "../agentLogicSteps.js";
import { buildProjectStatusDigest } from "../projectStatusDigest.js";
import { resolveSkillContent } from "../skillTemplates.js";
import {
  parseImpactScopeTitles,
  validatePrdImpactScopeStructure,
} from "../impactScopes.js";
import { ensurePrdReviewArtifact, type SkillKind } from "../skills.js";
import {
  gateChatResponseForImages,
  isExplicitImageRecognitionFailure,
  isImageAttachmentFilename,
} from "../ocrGate.js";
import {
  buildChangeScopeFormMessage,
  emptyChangeScopeAction,
  attachScopePlatforms,
  canonicalizeBoundChangeScopePlan,
  chooseChangeExecutionScope,
  collectChangeScopeTitles,
  formatScopedChangeMessage,
  guessChangeTarget,
  guessScopesFromMessage,
  hasDesignTriad,
  parseChangeScopeFormAnswers,
  resolveChangeExecutionScope,
  shouldOfferChangeScopeForm,
  slicePrdForScopes,
  validateBoundChangeScope,
  type ChangeScopePlan,
} from "../changeScopeForm.js";
import {
  buildDiscoveryFormMessage,
  formatScopeDirectoryHint,
  isCommandUserMessage,
  isDocWriteWithoutProtoMessage,
  isForceFullPromptMessage,
  isGeneratePrdMessage,
  isGenerateRequirementsMessage,
  isClarifyPipeline,
  isPrototypeScopeSelectionConflict,
  selectDocsForChatPrompt,
  stripEmbeddedPrototypePrd,
  shouldForceFirstTurnForm,
  shouldOfferDiscoveryForm,
  shouldStartRequirementsInterview,
  type ChatIntent,
} from "../chatTurnPolicy.js";
import { resolveChatIntentWithAi } from "../chatIntentAi.js";
import {
  appendAiQuestionChecklist,
  collectReqClarifyAnswerMessages,
  isReqClarifyFormAnswers,
  stripAiQuestionChecklist,
  isClarifiedRequirementsContext,
  stripPendingRequirementsQuestions,
  stripReqClarifyFormFromAssistantText,
} from "../reqClarifyForm.js";
import {
  buildGrillMePrompt,
  extractOriginalBriefForGrill,
  normalizeAiGrillMeDecision,
  resolveGrillMeSkill,
} from "../grillMeForm.js";
import {
  appendChatRunEvent,
  createChatRun,
  getChatRun,
  getLatestActiveChatRun,
  hasActiveRunForScope,
  isChatRunPersistable,
  listChatRunEvents,
  updateChatRun,
} from "../chatRuns.js";
import { chatCancellationRegistry } from "../chatCancellation.js";
import {
  LEGACY_CHAT_THREAD_ID,
  createChatThread,
  ensureProjectChatThread,
  getChatThread,
  hasLegacyChatMessages,
  listVisibleChatThreads,
  setThreadHermesSession,
  syncChatThreadScopeTitle,
  touchChatThread,
} from "../chatThreads.js";
import {
  evaluateChatDelivery,
  expectedChatDeliveries,
  type DeliveryExpectation,
} from "../chatDelivery.js";
import {
  isReadOnlyChatMode,
  parseChatInteractionMode,
  shouldForceDiscoveryForm,
  shouldForceModifyForm,
  shouldInferChatIntent,
} from "../chatInteractionMode.js";
import { mergePrdByScopeTitles, listPrdSections } from "../prdMerge.js";
import { missingPrdSubsections } from "../prdPreservation.js";
import {
  isInitRequirementsGeneration,
  retrieveAutoKbCitesForRequirements,
} from "../autoKbForRequirements.js";
import {
  appendRequirementsKbSection,
  preserveRequirementsKbSection,
  syncRequirementsArtifactInAssistantText,
} from "../kbCiteFence.js";

function detectChatSkillKind(message: string): SkillKind | null {
  if (message.startsWith("[patch — prototype]")) return "prototype";
  if (message.startsWith("[change — scoped]")) {
    if (/改动目标：prd_only/.test(message)) return "prd";
    if (/改动目标：prototype_only/.test(message)) return "prototype";
    if (/改动目标：both/.test(message)) return "prototype"; // 随后会叠加 PRD Skill
    return "prototype";
  }
  if (message.startsWith("[next — review_prd]") || /^\s*\[next\s*[—–\-−]\s*review_prd\]/i.test(message))
    return "prd_review";
  if (
    message.startsWith("[next — generate_prototype]") ||
    /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message)
  )
    return "prototype";
  if (isGenerateRequirementsMessage(message)) return "requirements";
  if (isGeneratePrdMessage(message)) return "prd";
  if (message.startsWith("[form answers — change_scope]")) {
    if (/只改\s*PRD|prd_only/i.test(message)) return "prd";
    if (/只改原型|prototype_only/i.test(message)) return "prototype";
    return "prototype";
  }
  if (message.startsWith("[form answers — req_clarify]")) {
    return "requirements";
  }
  if (message.startsWith("[form answers — discovery]")) {
    if (/proto_only/.test(message)) return "prototype";
    // 只有澄清流程先返回 req_clarify；其它非原型模式直接生成需求分析。
    if (isClarifyPipeline(message)) return null;
    return "requirements";
  }
  return null;
}

function getHermesSession(projectId: string, threadId = ""): string | null {
  if (getCloudBridge()) return null;
  if (threadId) {
    return getChatThread(projectId, threadId)?.hermesSessionId || null;
  }
  const row = getDb()
    .prepare(`SELECT hermes_session_id as hermesSessionId FROM projects WHERE id = ?`)
    .get(projectId) as { hermesSessionId?: string | null } | undefined;
  return row?.hermesSessionId || null;
}

function setHermesSession(projectId: string, sessionId: string | null, threadId = "") {
  if (getCloudBridge()) return;
  if (threadId) {
    setThreadHermesSession(projectId, threadId, sessionId);
    return;
  }
  getDb()
    .prepare(`UPDATE projects SET hermes_session_id = ? WHERE id = ?`)
    .run(sessionId, projectId);
}

/** 对话可用的本机 Agent：严格按用户选择，不静默换另一个 */
function resolveChatAgent(
  agents: Awaited<ReturnType<typeof detectAgents>>,
  preferredOverride?: string | null,
): { agent: ChatCliAgentId; label: string } | null {
  const settings = loadAgentSettings();
  const preferred = (preferredOverride || settings.defaultAgent || "").trim();
  const pick = (id: ChatCliAgentId) => {
    const a = agents.find((x) => x.id === id);
    if (!a?.available) return null;
    if (
      (isApiProvider(id) || id === "codebuddy" || id === "harness" || id === "codex" || id === "cursor" || id === "openclaw") &&
      a.authOk === false
    ) {
      return null;
    }
    return { agent: id, label: a.label };
  };
  if (isChatCliAgent(preferred)) {
    return pick(preferred);
  }
  // 未指定时再按可用性挑一个
  return (
    pick("hermes") ||
    pick("deepseek") || pick("kimi") || pick("glm") || pick("qwen") ||
    pick("codex") ||
    pick("codebuddy") ||
    pick("cursor") ||
    pick("openclaw")
  );
}

function isAbortLikeError(err: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  const msg =
    typeof err === "string"
      ? err
      : err instanceof Error
        ? err.message
        : String(err || "");
  const name = err instanceof Error ? err.name : "";
  return (
    name === "AbortError" ||
    /已取消生成|The user aborted|aborted|SIGKILL|SIGINT|signal\s*kill/i.test(
      msg,
    )
  );
}

function asAbortError(err?: unknown): Error {
  const msg =
    typeof err === "string"
      ? err
      : err instanceof Error
        ? err.message
        : "";
  const e = new Error(/已取消/.test(msg) ? msg : "已取消生成");
  e.name = "AbortError";
  return e;
}

/** Hermes 已收到 --image 但仍说看不了图（常见于 DeepSeek 主模型 + 辅助视觉未配好） */
export function looksLikeHermesVisionMiss(text: string): boolean {
  const t = String(text || "");
  if (!t.trim()) return false;
  return /没有成功传|看不了(内容|图|图片)|无法查看(该)?图|cannot see (the )?image|no image (attached|provided)|图片.*(失败|无法|看不到)|未能.*识图|vision_analyze.*(fail|error|timeout)/i.test(
    t,
  );
}

export const HERMES_VISION_MISS_TIP = [
  "（本机提示：截图其实已通过 --image 附带；若仍看不了，多半是当前 Hermes 主模型不能直接看图。",
  "请打开 ~/.hermes/config.yaml，在 auxiliary.vision 配置可用的视觉模型（如 gpt-4o / claude / qwen-vl），",
  "或把 model.default 换成带视觉能力的模型后重试。）",
].join("");

async function streamAgentChat(opts:Parameters<typeof streamAgentChatOnce>[0]):Promise<{full:string;sessionId:string|null}>{
 const w=opts.sourceWorkspace;
 if(!w||!canOptimizeWorkspace(w)||hasAttemptedImpactExecution(w))return streamAgentChatOnce({...opts,executionProfile:'legacy'});
 return runImpactExecution({workspace:w,signal:opts.signal,notify:message=>opts.send({type:'status',phase:'thinking',message}),execute:(profile,feedback)=>streamAgentChatOnce({...opts,executionProfile:profile,executionRepair:feedback})});
}

async function streamAgentChatOnce(opts: {
  executionProfile?:'inline'|'legacy';
  executionRepair?:string;
  userId: string;
  browserScope?:string;
  fastEdit?: boolean;
  mobileDirect?: boolean;
  reasoningMode?: ReasoningMode;
  agent: ChatCliAgentId;
  message: string;
  history: Array<{ role: string; content: string }>;
  docs: { requirements?: string; prd?: string; prototype?: string };
  skill?: { label: string; content: string };
  hermesSessionId?: string | null;
  extras?: ChatPromptExtras;
  /** 普通问答：只读携带当前需求文档，不使用生成文档协议。 */
  lightChat?: boolean;
  freeChat?: {key:string;model:string;budgetScale?:number;runtimeInfo?:{path:string|null;command:string;currentModel:string|null}};
  /** 本轮图片附件本机路径，经 CLI --image 附带 */
  imagePaths?: string[];
  /** 客户端断开 / 点停止时中止 CLI */
  signal?: AbortSignal;
  /** 隔离的原型源码目录；正式产物由 Host 读取 prototype.html。 */
  sourceWorkspace?: PrototypeSourceWorkspace | null;
  /** 文件稳定并通过 Host 验收后提前结束 CLI，不等待其自行退出。 */
  sourceWorkspaceCompletionProbe?: (() => boolean) | null;
  /** 文件交付时聊天只展示思考和状态，不展示模型草稿正文。 */
  suppressAssistantDeltas?: boolean;
  send: (payload: unknown) => void;
  onStreamStart?: () => void;
}): Promise<{
  full: string;
  sessionId: string | null;
}> {
  // 自由 HTML / 指令回合 / 带 Skill / 带图：禁止 resume（续聊易丢掉本轮任务锁或丢图）
  const freeHtml = looksLikeFreeHtmlPrototypePrompt(opts.message);
  const hasImages = Boolean(opts.imagePaths?.length);
  const docs = selectDocsForChatPrompt(opts.message, opts.docs);
  // docs were scoped once when the turn was prepared; do not narrow a full-generation PRD again here.
  if (opts.sourceWorkspace) {
    // prototype.html 已在 cwd 中；禁止再把完整正式原型复制进 Prompt。
    docs.prototype = undefined;
  }
  const lightChat =
    Boolean(opts.lightChat) &&
    !opts.skill?.content?.trim() &&
    !freeHtml;
  const forceFullPrompt =
    freeHtml ||
    Boolean(opts.freeChat) ||
    Boolean(opts.skill?.content?.trim()) ||
    lightChat ||
    hasImages ||
    isForceFullPromptMessage(opts.message);
  const useResume =
    !opts.mobileDirect && opts.agent === "hermes" &&
    !opts.sourceWorkspace &&
    Boolean(opts.hermesSessionId) &&
    !forceFullPrompt;
  const renderPrompt = (context: FreeChatPromptParts) => {
    const optimized=opts.executionProfile==='inline';
    const baseTaskMessage=optimized ? optimizedWorkspaceTask(opts.sourceWorkspace!)+"\n【对话业务参考】\n"+context.memory+"\n"+cleanExecutionHistory(context.history) : opts.sourceWorkspace ? opts.message+"\n\n【对话参考，不替代生成规范】\n"+context.memory+"\n"+JSON.stringify(context.history) : opts.message;
    const taskMessage=baseTaskMessage+(opts.executionRepair?"\n\n"+opts.executionRepair:"");
    const extras={...context.extras,conversationMemory:context.memory,contextPrepared:Boolean(opts.freeChat)};
    if(optimized)console.log('[execution-optimization] '+JSON.stringify({phase:'context',strategy:opts.sourceWorkspace?.autonomousEdit?'ai-autonomous':'impact-plan',taskChars:taskMessage.length}));
    return opts.mobileDirect
    ? buildMobileDirectPrompt({message:taskMessage,history:context.history,docs:context.docs,skill:opts.skill ? {...opts.skill,content:opts.skill.content.replaceAll(PROTOTYPE_OPERATIONS_ACCEPTANCE,MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE)} : undefined})
    : opts.sourceWorkspace
    ? buildPrototypeFilePrompt({
        message: taskMessage,
        optimized,
        skill: opts.skill,
        extras,
        requirements: opts.sourceWorkspace.hadBaseSource ? undefined : context.docs.requirements,
        fromBriefOnly: opts.sourceWorkspace.omitProjectDocuments,
      })
    : lightChat
    ? buildProjectQuestionPrompt(taskMessage, context.docs, context.history, extras)
    : useResume
      ? buildChatResumeQuery(taskMessage, context.docs, opts.skill, extras)
      : buildChatPrompt(
          context.history,
          taskMessage,
          context.docs,
          opts.skill,
          extras,
        );
  };
  const prepareManagedHistory=async(checkCurrentRequest=true)=>{
    const profile=chatContextBudget(opts.freeChat!.model,configuredChatWindows());
    const summaryInputTokens=Math.floor(profile.inputBudgetTokens*(opts.freeChat!.budgetScale===0.5 ? 0.5 : 1));
    if(checkCurrentRequest&&estimateChatTokens(opts.message)>summaryInputTokens-700)throw new Error('当前输入超过模型上下文预算，请缩短当前消息；系统未截断当前请求，也未修改正式文档。');
    const compacted=await compactFreeChatHistory({database:getDb(),summaryInputTokens,key:opts.freeChat!.key,history:opts.history,availableDocuments:Object.keys(substantiveQuestionDocs(opts.docs)),signal:opts.signal,
      summarize:async prompt=>{
        opts.send({type:'status',phase:'thinking',message:'正在压缩较早对话，保留已确认规则和最新纠正…'});
        let result='';
        for await(const event of runMeteredAgent({agent:opts.agent,model:opts.freeChat!.model||undefined,kind:'requirements',brief:'[pm-context-summary]',prompt,streamOnly:false,classifyOnly:true,hermesSessionId:null,signal:opts.signal,timeoutMs:45000},opts.userId)){
          if(event.type==='delta')result+=event.text;
          if(event.type==='artifact'&&event.content.trim())result=event.content;
        }
        return result;
      }});
    return compacted;
  };
  if(lightChat&&!opts.sourceWorkspace&&connectedBrowser(opts.userId,opts.browserScope)){
    const prompt=renderPrompt({history:opts.history.slice(-8),memory:'',docs:opts.docs,extras:opts.extras||{}});
    opts.onStreamStart?.();
    const full=await runBrowserChat({owner:opts.userId,scope:opts.browserScope,prompt,signal:opts.signal,inspectScreenshot:opts.agent==='codex'||opts.agent==='cursor'?undefined:images=>inspectBrowserScreenshot({userId:opts.userId,images,question:opts.message,signal:opts.signal,notify:message=>opts.send({type:'status',phase:'thinking',message})}),
      notify:message=>opts.send({type:'status',phase:'thinking',message}),
      invoke:async(content,images)=>{let text='',canonical:string|undefined;
        for await(const event of runMeteredAgent({agent:opts.agent,model:opts.freeChat?.model||undefined,kind:'requirements',brief:'[pm-browser-chat]',prompt:content,streamOnly:true,managedChat:true,hermesSessionId:null,signal:opts.signal,imagePaths:[...(opts.imagePaths||[]),...images],reasoningMode:opts.reasoningMode},opts.userId)){
          if(event.type==='error')throw Error(event.message);
          if(event.type==='delta')text+=event.text;
          else if(event.type==='artifact')canonical=event.content;
          else if(['thinking','tool','connection','usage','tick'].includes(event.type))opts.send(event);
        }return canonical??text;
      }});
    opts.send({type:'delta',text:full});return {full,sessionId:null};
  }
  const nativeRuntime=opts.freeChat?await resolveNativeRuntime(opts.agent,opts.freeChat.model,opts.signal,opts.freeChat.runtimeInfo):null;
  let nativeHandoff:string|null=null;
  if(opts.freeChat&&nativeRuntime?.supported){
    if(lightChat&&!opts.sourceWorkspace&&!opts.mobileDirect){
      const nativeResult=await runNativeChat({database:getDb(),key:opts.freeChat.key,runtime:nativeRuntime,run:nativeRun(nativeRuntime,opts.userId),message:opts.message,history:opts.history,docs:opts.docs,extras:opts.extras,signal:opts.signal,images:opts.imagePaths,send:opts.send,bootstrap:()=>prepareManagedHistory(false)});
      if(nativeResult)return {full:nativeResult.text,sessionId:null};
    }else if(!lightChat){
      nativeHandoff=await nativeConversationHandoff({database:getDb(),key:opts.freeChat.key,runtime:nativeRuntime,run:nativeRun(nativeRuntime,opts.userId),signal:opts.signal,send:opts.send});
    }
  }
  let contextHistory=opts.history, contextMemory='', summaryMode:'none'|'semantic'|'extractive'='none';
  if(opts.freeChat){
    const compacted=nativeHandoff?{history:opts.history.slice(-4),memory:nativeHandoff,mode:'semantic' as const}:await prepareManagedHistory();
    contextHistory=compacted.history;contextMemory=compacted.memory;summaryMode=compacted.mode;
    if(summaryMode==='extractive')opts.send({type:'status',phase:'thinking',message:'摘要暂未生成，正在使用关键原文节选；完整历史仍保留。'});
  }
  let prompt:string;
  if(opts.freeChat){
    const built=buildBudgetedFreeChatPrompt({model:opts.freeChat.model,budgetScale:opts.freeChat.budgetScale,request:opts.message,history:contextHistory,originalHistory:opts.history,memory:contextMemory,mode:summaryMode,docs:opts.sourceWorkspace?{requirements:opts.sourceWorkspace.hadBaseSource?undefined:opts.docs.requirements}:opts.docs,extras:opts.extras,render:renderPrompt});
    prompt=built.prompt;
    opts.send({type:'context_usage',usage:{...built.report,management:!lightChat?'task':'pm',managementReason:!lightChat&&nativeHandoff?'已提取原生会话摘要，使用独立文档任务生成':nativeRuntime?.reason||(nativeRuntime?nativeDisabledReason(getDb(),nativeRuntime.fingerprint):'')}});
    opts.send({type:'status',phase:'thinking',message:'正在根据当前对话思考…'});
  }else prompt=renderPrompt({history:opts.history,memory:'',docs:lightChat?opts.docs:docs,extras:opts.extras||{}});
  console.log(
    `[chat] prompt skill=${opts.skill?.label || "-"} skillChars=${
      opts.skill?.content?.length || 0
    } resume=${useResume ? 1 : 0} promptChars=${prompt.length} msg=${String(
      opts.message || "",
    ).slice(0, 48)}`,
  );

  let full = "";
  let sessionId: string | null =
    opts.agent === "hermes" ? opts.hermesSessionId || null : null;
  let streamStarted = false;

  const progressivePreview=createPrototypePreviewPublisher({enabled:canStreamNewPrototype(opts.sourceWorkspace?.baseHtml||opts.docs.prototype),emit:opts.send,sourcePath:opts.sourceWorkspace?.sourcePath,baseSource:opts.sourceWorkspace?.baseHtml,allowStandalone:Boolean(opts.sourceWorkspace)||skillKindForRunner(opts.message,opts.skill?.label)==='prototype'});
  try {
  for await (const event of runMeteredAgent({
    agent: opts.agent,
    kind: skillKindForRunner(opts.message, opts.skill?.label),
    prompt,
    brief: opts.message,
    streamOnly: true,
    fastEdit: opts.fastEdit,
    managedChat:Boolean(opts.freeChat),
    reasoningMode: opts.reasoningMode,
    hermesSessionId: useResume ? opts.hermesSessionId : null,
    imagePaths: opts.imagePaths,
    signal: opts.signal,
    cwd: opts.sourceWorkspace?.root,
    directSourceWorkspace: Boolean(opts.sourceWorkspace),
    directSourceRequiresPrd: Boolean(opts.sourceWorkspace?.requirePrdUpdate),
    optimizedSourceCompletion: opts.executionProfile==='inline',
    executionImpactPlanning: false,
    directSourceCompletion:
      opts.sourceWorkspace && opts.sourceWorkspaceCompletionProbe
        ? {
            sourcePath: opts.sourceWorkspace.sourcePath,
            watchPaths: opts.sourceWorkspace.requirePrdUpdate
              ? [opts.sourceWorkspace.prdPath]
              : [],
            validate: opts.sourceWorkspaceCompletionProbe,
            // 仅在 CLI 正常退出后验收，生成中的阶段文件不能作为成品。
          }
        : undefined,
    // 文件源码编辑与其它正式生成使用统一时限；不会降级到非文件路径。
    // 意图识别 / 结构化表单阶段不会进入本调用。
    timeoutMs: resolveChatGenerationTimeoutMs({
      agent: opts.agent,
      directSourceWorkspace: Boolean(opts.sourceWorkspace),
      hasImages: Boolean(opts.imagePaths?.length),
    }),
  }, opts.userId)) {
    if (opts.signal?.aborted) {
      throw asAbortError();
    }
    if(event.type === "connection"||event.type === "agent_message"){opts.send(event);continue;}
    if (event.type === "tick") {
      const raw =
        event.message || `AI 处理中…已 ${event.elapsedSec} 秒`;
      // 兼容旧文案，不对用户展示「静默模式」
      const message = String(raw).replace(
        /处理中（静默模式暂无中间输出）/g,
        "正在思考",
      );
      opts.send({
        type: "status",
        phase: "thinking",
        message,
      });
      continue;
    }
    if(event.type==="tool"){opts.send({type:"tool",tool:event.tool});continue;}
    if (event.type === "thinking") {
      const piece = String(event.text || "");
      if (!piece) continue;
      if (!streamStarted) {
        streamStarted = true;
        opts.onStreamStart?.();
      }
      // thinking 永不进入正文；HermesReplyClassifier 会把“行首正式 artifact”
      // 单独提升为 delta。这里不再做包含式兜底，避免 artifact 示例带出整段推理。
      opts.send({ type: "thinking", text: piece });
      continue;
    }
    if (event.type === "artifact") {
      if (opts.sourceWorkspace) {
        // 文件级交付不接受 stdout artifact；保留 stdout 仅用于执行摘要。
        continue;
      }
      // 只读问答的 artifact 事件承载最终正文（如 Hermes 原始 Markdown），
      // 不能包装成 prototype，否则保存时被只读边界删除而只剩终端排版。
      if (lightChat && event.content.trim()) {
        full = event.content.trim();
        if (!streamStarted) {
          streamStarted = true;
          opts.onStreamStart?.();
        }
        if (!opts.suppressAssistantDeltas) {
          opts.send({ type: "stream_reset", message: "正在整理回复…" });
          opts.send({ type: "delta", text: full });
        }
        continue;
      }
      // streamOnly 结束时 runner 可能补吐产物；补进 full 以便落库回填原型区
      const inner = String(event.content || "").trim();
      if (!inner) continue;
      if ('authoritative' in event && event.authoritative === true) {
        full = inner;
        if (!streamStarted) {streamStarted=true;opts.onStreamStart?.();}
        opts.send({type:"stream_reset",message:"正在整理最终回复…"});
        if (!opts.suppressAssistantDeltas) opts.send({type:"delta",text:full});
        continue;
      }
      // streamOnly 结束时 runner 会从完整 stdout 再补一份 artifact。若流里
      // 已经收到完整 artifact，这只是兜底重复，不能再误包成 prototype。
      const recoveredArtifact = /<artifact\b/i.test(inner)
        ? inner
        : `<artifact type="prototype">\n${inner}\n</artifact>`;
      const useRecoveredOperations = shouldUseRecoveredPrototypeOperations(
        full,
        recoveredArtifact,
      );
      if (
        /<artifact\b[^>]*>[\s\S]*?<\/artifact\s*>/i.test(full) &&
        !useRecoveredOperations
      ) {
        continue;
      }
      if (/<artifact\b/i.test(full) && full.includes(inner.slice(0, Math.min(120, inner.length)))) {
        continue;
      }
      const wrapped = recoveredArtifact;
      if (!full) {
        if (!streamStarted) {
          streamStarted = true;
          opts.onStreamStart?.();
        }
        opts.send({ type: "status", phase: "streaming", message: "正在输出…" });
      }
      if (useRecoveredOperations) {
        full=wrapped;
        opts.send({type:"stream_reset",message:"正在整理最终回复…"});
        if (!opts.suppressAssistantDeltas) opts.send({type:"delta",text:full});
      } else {
        full = `${full.trim()}\n\n${wrapped}`.trim();
        opts.send({ type: "delta", text: `\n\n${wrapped}` });
      }
      continue;
    }
    if (event.type === "delta") {
      const piece = String(event.text || "");
      if (!piece) continue;
      // 规则回显块不进对话框流
      if (looksLikeInstructionEcho(piece) && !full) continue;
      if (!full) {
        if (!streamStarted) {
          streamStarted = true;
          opts.onStreamStart?.();
        }
        opts.send({ type: "status", phase: "streaming", message: "正在输出…" });
      }
      full += piece;
      progressivePreview.pushText(full);
      if (!opts.suppressAssistantDeltas) {
        opts.send({ type: "delta", text: piece });
      }
    } else if (event.type === "session") {
      sessionId = event.sessionId;
    } else if (event.type === "error") {
      if (isAbortLikeError(event.message, opts.signal)) {
        throw asAbortError(event.message);
      }
      opts.send({ type: "error", message: event.message });
      throw new Error(event.message);
    }
  }

  } finally {
    progressivePreview.pushText(full);
    progressivePreview.close(!opts.signal?.aborted);
  }

  if (opts.signal?.aborted) {
    throw asAbortError();
  }
  // 兜底：若仍混入 Hermes Query / 规则回显，落库前剥掉
  let cleaned =
    opts.agent === "hermes" ? stripHermesCliChrome(full) : full;
  if (looksLikeInstructionEcho(cleaned)) {
    cleaned =
      "（AI 未给出有效回复，可能复读了内部说明。请换一句再说，或点停止后重试。）";
  }
  if (hasImages && looksLikeHermesVisionMiss(cleaned)) {
    cleaned = `${cleaned.trim()}\n\n${HERMES_VISION_MISS_TIP}`;
  }
  return { full: cleaned, sessionId };
}

async function generateDynamicGrillMeForm(opts: {
  agent: ChatCliAgentId;
  brief: string;
  discoveryAnswers: string;
  interviewAnswers?: string;
  allowComplete?: boolean;
  continuous?: boolean;
  userId: string;
  signal?: AbortSignal;
  send: (payload: unknown) => void;
}): Promise<
  | { complete: true; skillLabel: string }
  | { complete: false; message: string; questionCount: number; skillLabel: string }
> {
  const skill = resolveGrillMeSkill(opts.userId);
  let repairReason = "";

  for (let attempt = 1; attempt <= (opts.continuous ? 1 : 2); attempt += 1) {
    const prompt = buildGrillMePrompt({
      brief: opts.brief,
      discoveryAnswers: opts.discoveryAnswers,
      interviewAnswers: opts.interviewAnswers,
      allowComplete: opts.allowComplete,
      continuous: opts.continuous,
      skill,
      repairReason,
    });
    let full = "";
    opts.send({
      type: "status",
      phase: "thinking",
      message:
        attempt === 1
          ? opts.allowComplete
            ? "正在调用系统工具，判断是否还需继续追问…"
            : "正在调用系统工具，根据 Brief 生成针对性问题…"
          : "正在修正问题表单格式…",
    });

    for await (const event of runMeteredAgent({
      agent: opts.agent,
      kind: "requirements",
      prompt,
      brief: "[grill-me — generate_questions]",
      streamOnly: true,
      fastEdit: true,
      hermesSessionId: null,
      signal: opts.signal,
      timeoutMs: resolveChatGenerationTimeoutMs({
        agent: opts.agent,
        directSourceWorkspace: false,
        hasImages: false,
      }),
    }, opts.userId)) {
      if (event.type === "delta") full += event.text;
      else if (event.type === "artifact" && !full.includes(event.content)) {
        full += event.content;
      } else if(event.type==="tool"){opts.send({type:"tool",tool:event.tool});
      } else if (event.type === "thinking" && event.text.trim()) {
        opts.send({ type: "thinking", text: event.text });
      } else if (event.type === "tick") {
        opts.send({
          type: "status",
          phase: "thinking",
          message: event.message || `AI 正在设计问题…已 ${event.elapsedSec} 秒`,
        });
      } else if (event.type === "error") {
        throw new Error(event.message);
      }
    }

    const normalized = normalizeAiGrillMeDecision(
      full,
      Boolean(opts.allowComplete),
    );
    if (normalized.ok) {
      if (normalized.complete) {
        return { complete: true, skillLabel: skill.label };
      }
      return {
        complete: false,
        message: normalized.message,
        questionCount: normalized.questions.length,
        skillLabel: skill.label,
      };
    }
    repairReason = normalized.reason;
  }

  throw new Error(`grill-me 未返回有效访谈结果：${repairReason}`);
}

function skillKindForRunner(
  message: string,
  skillLabel?: string,
): "requirements" | "prd" | "prototype" | "prd_review" {
  // 优先消息前缀 / 表单意图，避免正文「需求清单」把 PRD 回合误标成 requirements
  const detected = detectChatSkillKind(message);
  if (detected) return detected;
  const label = String(skillLabel || "");
  if (/评审/.test(label) || /review_prd/.test(message)) return "prd_review";
  if (/原型/.test(label) || /proto_only|generate_prototype|generationMode\s*=\s*free/i.test(message)) {
    return "prototype";
  }
  if (/PRD/.test(label) || /generate_prd|prd_from_brief/i.test(message)) {
    return "prd";
  }
  if (/需求分析/.test(label) || /requirements/i.test(message)) {
    return "requirements";
  }
  return "prd";
}

function currentProjectScopeBindings(projectId: string): ScopeBinding[] {
  const bridge = getCloudBridge();
  if (bridge) return parseBindingsJson(bridge.scopeBindingsJson || "").bindings;
  const row = getDb()
    .prepare(
      `SELECT bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?`,
    )
    .get(projectId) as { bindingsJson?: string } | undefined;
  return parseBindingsJson(row?.bindingsJson || "").bindings;
}

function refreshThreadScopeTitles<T extends { id: string; scopeId: string; scopeTitle: string }>(
  projectId: string,
  threads: T[],
): T[] {
  const byId = new Map(
    currentProjectScopeBindings(projectId).map((binding) => [
      binding.scopeId,
      binding.title,
    ]),
  );
  return threads.map((thread) => {
    if (!thread.scopeId) return thread;
    const currentTitle = byId.get(thread.scopeId);
    if (!currentTitle || currentTitle === thread.scopeTitle) return thread;
    syncChatThreadScopeTitle(projectId, thread.id, currentTitle);
    return { ...thread, scopeTitle: currentTitle };
  });
}

function visibleThreadScopeAliases(
  projectId: string,
  requestedScopeId: string,
  requestedScopeTitle: string,
): string[] {
  const id = String(requestedScopeId || "").trim();
  const titleKey = String(requestedScopeTitle || "")
    .replace(/\s+/g, "")
    .replace(/(?:页面|页)$/u, "")
    .toLowerCase();
  const bindings = currentProjectScopeBindings(projectId);
  const exact = bindings.find((binding) => {
    const surfaceId = String(binding.surfaceId || "").trim();
    return (
      binding.scopeId === id ||
      surfaceId === id ||
      `screen-${surfaceId}` === id ||
      `modal-${surfaceId}` === id ||
      `drawer-${surfaceId}` === id
    );
  });
  const byTitle = titleKey
    ? bindings.filter(
        (binding) =>
          String(binding.title || "")
            .replace(/\s+/g, "")
            .replace(/(?:页面|页)$/u, "")
            .toLowerCase() === titleKey,
      )
    : [];
  const matched = exact || (byTitle.length === 1 ? byTitle[0] : null);
  if (!matched) return [];
  const surfaceId = String(matched.surfaceId || "").trim();
  return [
    matched.scopeId,
    surfaceId,
    surfaceId ? `screen-${surfaceId}` : "",
    surfaceId ? `modal-${surfaceId}` : "",
    surfaceId ? `drawer-${surfaceId}` : "",
  ].filter(Boolean);
}

export const chatRouter = Router({ mergeParams: true });
chatRouter.use(authMiddleware);
chatRouter.use(xiaopAgentRequest);
chatRouter.use((_req,_res,next)=>withExecutionOptimization(executionOptimizationEnabled(),next));
// Planning only: no chat messages, runs, prototype workspaces or document writes.
chatRouter.post("/prototype-page-plan",requireProjectRole("owner","editor"),async(req,res)=>{
 const abort=new AbortController();const recognitionStartedAt=Date.now();
 const disconnect=()=>{if(!res.writableEnded)abort.abort();};
 res.on("close",disconnect);
 let cleanup:(()=>void)|undefined;
 try{
  const brief=String(req.body?.brief||"").trim(),answers=String(req.body?.answers||"").trim();
  if(!brief)return void res.status(400).json({error:"请先填写业务需求，再确认页面清单"});
  const model=parseRequestModel(req.body?.model);
  const agent=String(req.body?.agent||loadAgentSettings().defaultAgent);
  if(!isChatCliAgent(agent))return void res.status(400).json({error:"请选择可用智能体"});
  const attachments=await prepareChatAttachments({
   projectId:req.params.projectId,ids:Array.isArray(req.body?.attachmentIds)?req.body.attachmentIds.map(String):[],message:brief,
   cloud:req.cloudDataBase&&req.cloudToken?{projectId:req.params.projectId,base:req.cloudDataBase,token:req.cloudToken}:undefined,
   signal:abort.signal,
  });cleanup=attachments.cleanup;
  const detected=await detectAgents(false,agent);
  if(!resolveChatAgent(detected,agent))throw new Error("当前智能体不可用，请检查登录或选择其它智能体");
  if(attachments.imagePaths.length&&!resolveVisionChatAgent(detected,agent))throw new Error("当前智能体不支持识图，请选择支持图片的模型，或手动填写页面清单");
  const prompt=buildPrototypePagePlanningPrompt(brief,answers,attachments.rows.map(row=>row.extractedText||"").join("\n\n"),req.cloudDataBase?"团队项目上下文以本轮 Brief、对话与附件为准":prototypeCanvasContext(req.params.projectId,String(req.body?.threadId||"")));
  const plan=await recognizePrototypePagePlan({prompt,signal:abort.signal,generate:async planningPrompt=>{
   let output='',artifact='';
   for await(const event of runMeteredAgent({agent,model,kind:'requirements',brief:'[pm-prototype-page-plan]',prompt:planningPrompt,
     streamOnly:true,classifyOnly:true,fastEdit:true,hermesSessionId:null,imagePaths:attachments.imagePaths,
     signal:abort.signal,timeoutMs:resolveChatGenerationTimeoutMs({agent,directSourceWorkspace:false,hasImages:attachments.imagePaths.length>0})},req.user!.id)){
    if(event.type==='delta')output+=event.text;
    else if(event.type==='artifact')artifact=event.content;
    else if(event.type==='error')throw new Error(event.message);
   }
   return artifact.trim() ? [artifact] : [output].filter(Boolean);
  }});
  res.json({plan});
 }catch(error){
  if(!abort.signal.aborted&&!res.headersSent)res.status(error instanceof ChatAttachmentError?422:400).json(scopeRecognitionDiagnostic(error,{projectId:req.params.projectId,agent:String(req.body?.agent||''),model:String(req.body?.model||''),elapsedMs:Date.now()-recognitionStartedAt}));
 }finally{res.off("close",disconnect);cleanup?.();}
});


/** 前端点「停止」：主动中止本项目当前对话（杀掉 CLI） */
chatRouter.post(
  "/cancel",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const runId = String(req.body?.runId || "").trim();
    const requestedThreadId = String(req.body?.threadId || "").trim();
    const threadId = requestedThreadId === LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    const canvasCancelled=runId?cancelCanvasRun(req.user!.id,req.params.projectId,runId):false;
    const ok = canvasCancelled || chatCancellationRegistry.cancel(
      req.user!.id,
      req.params.projectId,
      runId || undefined,
      threadId,
    );
    if (runId) {
      const run = getChatRun(runId);
      if (
        run &&
        run.userId === req.user!.id &&
        run.projectId === req.params.projectId &&
        (run.status === "queued" || run.status === "running")
      ) {
        updateChatRun(runId, {
          status: "cancelled",
          deliveryStatus: "no_result",
          failureCode: "user_cancelled",
          failureMessage: "用户已停止生成",
          resumable: false,
        });
      }
    }
    res.json({ ok: true, cancelled: ok });
  },
);

/** SSE 断线后查询本轮状态，并从最后收到的 sequence 续取事件。 */
chatRouter.get(
  "/runs/active",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const requestedThreadId = String(req.query.threadId || "").trim();
    const threadId = requestedThreadId === LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    res.json({
      run: getLatestActiveChatRun(req.params.projectId, req.user!.id, threadId),
    });
  },
);

chatRouter.get(
  "/threads",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const scopeId = String(req.query.scopeId || "").trim();
    const scopeTitle = String(req.query.scopeTitle || "").trim();
    const scopeAliases = visibleThreadScopeAliases(
      req.params.projectId,
      scopeId,
      scopeTitle,
    );
    const threads = refreshThreadScopeTitles(
      req.params.projectId,
      listVisibleChatThreads(req.params.projectId, scopeId, getDb(), scopeAliases),
    );
    res.json({
      threads,
      hasLegacy: hasLegacyChatMessages(req.params.projectId),
    });
  },
);

chatRouter.post(
  "/threads",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const scopeId = String(req.body?.scopeId || "").trim();
    const requestedScopeTitle = String(req.body?.scopeTitle || "").trim();
    const projectLevel = req.body?.projectLevel === true;
    if(req.body?.freeChatContinuation===true){
      const database=getDb(),sourceId=String(req.body?.sourceThreadId||'').trim();
      const source=sourceId===LEGACY_CHAT_THREAD_ID?null:getChatThread(req.params.projectId,sourceId);
      if(!source&&sourceId!==LEGACY_CHAT_THREAD_ID)return res.status(404).json({error:'续接来源对话不存在'});
      const key=String(req.body?.continuationKey||'').slice(0,200);
      if(!key)return res.status(400).json({error:'缺少续接请求标识'});
      ensureChatContinuationSchema(database);
      const result=database.transaction(()=>{
        const existing=existingChatContinuation(database,req.params.projectId,sourceId,key);
        if(existing)return getChatThread(req.params.projectId,existing)!;
        const thread=createChatThread({projectId:req.params.projectId,scopeId:source?.scopeId||'',scopeTitle:source?.scopeTitle||'',createdBy:req.user!.id,sourceThreadId:source?.id,agent:String(req.body?.agent||source?.agent||'')});
        recordChatContinuation(database,req.params.projectId,thread.id,sourceId,key,String(req.body?.pendingMessage||''));
        return thread;
      })();
      return res.json({thread:result});
    }
    if (projectLevel) {
      if (scopeId || requestedScopeTitle) {
        return res.status(400).json({ error: "项目默认对话不能绑定影响范围" });
      }
      if(req.body?.createNew===true){
        const thread=createChatThread({projectId:req.params.projectId,scopeId:'',scopeTitle:'',createdBy:req.user!.id,sourceThreadId:String(req.body?.sourceThreadId||'').trim(),agent:String(req.body?.agent||'').trim()});
        return res.json({thread});
      }
      const thread = ensureProjectChatThread({
        projectId: req.params.projectId,
        createdBy: req.user!.id,
        title: String(req.body?.title || "").trim(),
        agent: String(req.body?.agent || "").trim(),
      });
      return res.json({ thread });
    }
    if (!scopeId || !requestedScopeTitle) {
      return res.status(400).json({ error: "请先选择影响范围后再新增对话" });
    }
    const currentBinding = currentProjectScopeBindings(req.params.projectId).find(
      (binding) => binding.scopeId === scopeId,
    );
    if (!currentBinding) {
      return res.status(409).json({ error: "当前影响范围已不存在，请刷新后重试" });
    }
    const thread = createChatThread({
      projectId: req.params.projectId,
      scopeId,
      scopeTitle: currentBinding.title,
      sourceThreadId: String(req.body?.sourceThreadId || "").trim(),
      createdBy: req.user!.id,
      title: String(req.body?.title || "").trim(),
      agent: String(req.body?.agent || "").trim(),
    });
    res.json({ thread });
  },
);

chatRouter.get('/runs/provenance',requireProjectRole('owner','editor','viewer'),(req,res)=>{
 const raw=String(req.query.threadId||'').trim();
 res.json({sources:chatMessageProvenance(getDb(),req.params.projectId,req.user!.id,raw===LEGACY_CHAT_THREAD_ID?'':raw)});
});

chatRouter.get(
  "/runs/:runId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const run = getChatRun(req.params.runId);
    if (!run || run.projectId !== req.params.projectId) {
      return res.status(404).json({ error: "未找到该对话任务" });
    }
    res.json({ run });
  },
);

chatRouter.get(
  "/runs/:runId/events",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const run = getChatRun(req.params.runId);
    if (!run || run.projectId !== req.params.projectId) {
      return res.status(404).json({ error: "未找到该对话任务" });
    }
    const after = Number(req.query.after || 0);
    res.json({ run, events: listChatRunEvents(run.id, after) });
  },
);

chatRouter.get(
  "/messages",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    ensureProjectDocuments(req.params.projectId);
    const requestedThreadId = String(req.query.threadId || "").trim();
    const threadId = requestedThreadId === LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    const thread = threadId ? getChatThread(req.params.projectId, threadId) : null;
    if (threadId && !thread) {
      return res.status(404).json({ error: "未找到该对话" });
    }
    const messages = getDb()
      .prepare(
        `SELECT
           m.id,
           m.role,
           m.content,
           m.created_at as createdAt,
           '' AS agent
         FROM chat_messages m
         WHERE m.project_id = ? AND COALESCE(m.thread_id, '') = ?
         ORDER BY m.created_at ASC`,
      )
      .all(req.params.projectId, threadId) as Array<{id:string;agent:string;role:string;content:string;createdAt:string}>;
    const sources=chatMessageProvenance(getDb(),req.params.projectId,req.user!.id,threadId);
    for(const message of messages)message.agent=sources[message.id]?.agent||'';
    const requirements = getDocument(req.params.projectId, "requirements");
    const prd = getDocument(req.params.projectId, "prd");
    const prototype = getDocument(req.params.projectId, "prototype");
    res.json({
      messages:restoreCanvasCompletionCards(getDb(),req.params.projectId,threadId,collapseInterruptedUserMessages(messages,interruptedUserMessageIds(getDb(),req.params.projectId,threadId))),
      ...(req.query.includeContinuation==='1'?{contextHistory:readChatContinuationHistory(getDb(),req.params.projectId,threadId)}:{}),
      agent: thread?.agent || loadAgentSettings().defaultAgent,
      pendingSkillSelection:recoverPendingChatSkillSelection(getDb(),req.params.projectId,req.user!.id,threadId),
      documents: { requirements, prd, prototype },
    });
  },
);

/** 混合模式：本机 AI 跑完后把对话写回云端 */
chatRouter.post(
  "/messages",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const projectId = req.params.projectId;
    const requestedThreadId = String(req.body?.threadId || "").trim();
    const threadId = requestedThreadId === LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    if (threadId && !getChatThread(projectId, threadId)) {
      return res.status(404).json({ error: "未找到该对话" });
    }
    const raw = Array.isArray(req.body?.messages)
      ? req.body.messages
      : [req.body];
    const db = getDb();
    const inserted: Array<{ id: string; role: string; createdAt: string }> =
      [];
    for (const item of raw) {
      const role = String(item?.role || "").trim();
      const content = String(item?.content || "");
      if (role !== "user" && role !== "assistant") continue;
      if (!content.trim()) continue;
      const id = nanoid();
      const createdAt = nowIso();
      db.prepare(
        `INSERT INTO chat_messages (id, project_id, thread_id, role, content, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(id, projectId, threadId, role, content, createdAt);
      inserted.push({ id, role, createdAt });
    }
    if (inserted.length) {
      db.prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`).run(
        nowIso(),
        projectId,
      );
    }
    res.json({ ok: true, inserted });
  },
);

chatRouter.post("/", requireProjectRole("owner", "editor"), canvasChatMiddleware, (req,res,next)=>{
 let model:string|undefined;
 try{model=parseRequestModel(req.body?.model);}catch(error){return void res.status(400).json({error:(error as Error).message});}
 return withRequestModel(String(req.body?.agent||loadAgentSettings().defaultAgent),model,()=>next());
}, async(req,res,next)=>{
 if(!req.cloudDataBase||!req.cloudToken||!req.user)return next();
 try{
  const raw=String(req.body?.threadId||'').trim(),threadId=raw===LEGACY_CHAT_THREAD_ID?'':raw;
  const store=await loadCloudBridgeStore(req.cloudDataBase,req.cloudToken,req.user,req.params.projectId,threadId,String(req.body?.threadScopeId||''));
  await runWithCloudBridge(store,async()=>{next();});
 }catch(error){res.status(502).json({error:error instanceof Error?error.message:'团队数据读取失败'});}
}, async (req, res) => {
  let message = String(req.body?.message || "").trim();
  if (!message) return res.status(400).json({ error: "请输入内容" });
  if(await handleExplicitSystemSkill(req,res,message,'studio'))return;
  let interactionMode = parseChatInteractionMode(req.body?.interactionMode);
  const fromFreeChat = interactionMode==='chat';
  let commandMessage = isCommandUserMessage(message);
  const mobilePolicy = mobileCollaborationPolicy(req.body?.collaborationProfile,interactionMode,message.startsWith("[form answers — change_scope]") || message.startsWith("[change — scoped]"));
  let mobileDirectEdit = false;
  // 聊天/提问模式默认只读；显式产物指令仍须调用相应 Skill 并允许落库。
  const connectedWebTask=isConnectedBrowserTask(message,!!connectedBrowser(req.user!.id,browserChatScope(req.params.projectId,String(req.body?.threadId||''))));
  if(connectedWebTask&&!commandMessage)interactionMode='chat';
  let pureChatMode = isReadOnlyChatMode(interactionMode) && !commandMessage;
  let isDiscoveryPrototypeTurn = !pureChatMode && isPrototypeOnlyCreation(message);
  let forceModifyModeForm = shouldForceModifyForm({
    mode: interactionMode,
    commandMessage,
  });
  const forceFlowDiscoveryForm = shouldForceDiscoveryForm({
    mode: interactionMode,
    commandMessage,
  });

  // 一进接口就登记，方便用户在 detectAgents 等慢步骤期间点停止
  const clientAbort = new AbortController();
  const userId = req.user!.id;
  const projectId = req.params.projectId;
  const requestedThreadId = String(req.body?.threadId || "").trim();
  const threadId = requestedThreadId === LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
  const chatThread = threadId ? getChatThread(projectId, threadId) : null;
  if (threadId && !chatThread) {
    return res.status(404).json({ error: "未找到该对话，请刷新后重试" });
  }
  let submittedScopedPlan = pureChatMode
    ? null
    : parseChangeScopeFormAnswers(message);
  // 点选修改弹窗虽然不是 question-form，但用户同样已经明确选择了影响范围。
  // 必须在创建 run / 读取历史前就解析，不能继续沿用对话旧绑定。
  const submittedPatchMeta = pureChatMode
    ? null
    : parsePatchPrototypeMessage(message);
  let formResolvedScope: { scopeId: string; scopeTitle: string } | null = null;
  // 表单选择是本轮写入目标的唯一事实源。线程 scope 只帮助兼容范围改名，
  // 不能覆盖用户刚刚确认的范围，否则项目级/旧线程会产生“范围不匹配”。
  if (submittedScopedPlan) {
    const formResolution = !chatThread?.scopeId
      ? resolveProjectChangeScopePlan(submittedScopedPlan,currentProjectScopeBindings(projectId),getDocument(projectId,"prototype")?.content||"")
      : resolveChangeExecutionScope(
      submittedScopedPlan,
      chatThread?.scopeId
        ? { scopeId: chatThread.scopeId, scopeTitle: chatThread.scopeTitle }
        : null,
      currentProjectScopeBindings(projectId),
    );
    if (!formResolution.ok) {
      return res.status(409).json({ error: formResolution.error });
    }
    submittedScopedPlan = formResolution.plan;
    if (submittedScopedPlan.changeTarget !== "prd_only") {
      const locked = lockedGenerationModesByScope(currentProjectScopeBindings(projectId), getDocument(projectId, "prototype")?.content || "");
      const modes = [...new Set(submittedScopedPlan.scopes.map(title => locked[title]).filter(Boolean))];
      if (modes.length > 1) return res.status(409).json({ error: "所选影响范围的绘制模式不同，请分别提交修改" });
      if (modes[0]) submittedScopedPlan.generationMode = modes[0];
      else if (submittedScopedPlan.generationMode === "library") submittedScopedPlan.generationMode = "free";
    }
    formResolvedScope = formResolution.scope;
  } else if (submittedPatchMeta?.scopes.length) {
    const patchResolution = resolveChangeExecutionScope(
      {
        scopes: submittedPatchMeta.scopes,
        prototypeSurfaceIds: [],
        changeTarget: submittedPatchMeta.changeTarget,
        userIntent: submittedPatchMeta.instruction,
        generationMode: submittedPatchMeta.generationMode,
      },
      chatThread?.scopeId
        ? { scopeId: chatThread.scopeId, scopeTitle: chatThread.scopeTitle }
        : null,
      currentProjectScopeBindings(projectId),
    );
    if (!patchResolution.ok) {
      return res.status(409).json({ error: patchResolution.error });
    }
    formResolvedScope = patchResolution.scope;
  }
  const historicalRunBoundScope = chatThread?.scopeId
    ? { scopeId: chatThread.scopeId, scopeTitle: chatThread.scopeTitle }
    : null;
  const runBoundScope = chooseChangeExecutionScope(
    formResolvedScope,
    historicalRunBoundScope,
    currentProjectScopeBindings(projectId),
  );
  if (!formResolvedScope && chatThread?.scopeId && runBoundScope) {
    syncChatThreadScopeTitle(projectId, chatThread.id, runBoundScope.scopeTitle);
  }
  if (
    hasActiveRunForScope(
      projectId,
      (fromFreeChat ? "" : runBoundScope?.scopeId) || "",
      threadId || "__legacy_unbound__",
    )
  ) {
    return res.status(409).json({
      error: runBoundScope ? `影响范围「${runBoundScope.scopeTitle}」已有其他对话正在修改，请等待完成；不同影响范围可并行。` : "项目已有其他对话正在修改，请等待完成后再进行项目级修改",
    });
  }
  const freeChatFocus=fromFreeChat?resolveChatPrototypeFocus(currentProjectScopeBindings(projectId),{scopeId:req.body?.focusScopeId,surfaceId:req.body?.focusSurfaceId},chatThread?.scopeId):null;
  const currentContextScopeId=fromFreeChat?freeChatFocus?.scopeId:runBoundScope?.scopeId||chatThread?.scopeId;
  const effectiveFocusScopeTitle = fromFreeChat ? freeChatFocus?.title || "" :
    runBoundScope?.scopeTitle || (chatThread?.scopeId ? String(req.body?.focusScopeTitle || "").trim() : "");
  const runId = String(req.body?.runId || nanoid());
  createChatRun({
    id: runId,
    projectId,
    userId,
    threadId,
    scopeId: fromFreeChat ? "" : runBoundScope?.scopeId || "",
    agent: String(req.body?.agent || ""),
  });
  // 停止请求可能在本 POST 之前到达；命中墓碑时绝不能再创建 AI 进程。
  if (chatCancellationRegistry.isCancelledBeforeStart(userId, projectId, runId, threadId)) {
    updateChatRun(runId, {
      status: "cancelled",
      deliveryStatus: "no_result",
      failureCode: "user_cancelled",
      failureMessage: "用户已停止生成",
      resumable: false,
    });
    return res.status(499).json({ error: "已取消生成" });
  }
  chatCancellationRegistry.register(userId, projectId, clientAbort, runId, threadId);
  // Recognition may legitimately run for ten minutes without emitting SSE yet.
  const recognitionHeartbeat=setInterval(()=>{
    try{getDb().prepare("UPDATE chat_runs SET updated_at=? WHERE id=? AND status IN ('queued','running')").run(nowIso(),runId);}catch{/* Retry at the next heartbeat if SQLite is temporarily busy. */}
  },2000);
  recognitionHeartbeat.unref();
  // 连接生命周期与生成任务分离；主动停止只走 /cancel。
  let transportClosed = false;
  const onClientGone = () => { transportClosed = true; };
  // 注意：不要用 req.on("close")——POST 正文读完就会 close，会误当成「用户取消」
  req.on("aborted", onClientGone);
  const onResponseOrSocketClosed = () => {
    if (!res.writableEnded) onClientGone();
  };
  res.on("close", onResponseOrSocketClosed);
  req.socket?.once("close", onResponseOrSocketClosed);

  let cleanupChatAttachments = () => {};
  const runChat = async () => {
  if (clientAbort.signal.aborted) {
    const err = new Error("已取消生成");
    err.name = "AbortError";
    throw err;
  }
  // 注意：以下为对话主流程；混合模式外层会注入云端文档桥接
  let requestedScopeAdditions:RequestedScopeAddition[]=[];
  let naturalDirectoryOnly=false;
  const templateId = req.body?.templateId
    ? String(req.body.templateId)
    : isScreenshotReconstructionRequest(message) ? SCREENSHOT_RECONSTRUCTION_ID : undefined;
  const requestedAgent = req.body?.agent
    ? String(req.body.agent)
    : undefined;
  const citationIds = Array.isArray(req.body?.citationIds)
    ? (req.body.citationIds as unknown[])
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const attachmentIds = Array.isArray(req.body?.attachmentIds)
    ? (req.body.attachmentIds as unknown[])
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const citedContext = String(req.body?.citedContext || "")
    .trim()
    .slice(0, 12000);
  const citedQuery = String(req.body?.citedQuery || "")
    .trim()
    .slice(0, 500);

  const citationRows = isDiscoveryPrototypeTurn ? [] : getKnowledgeChunksByIds(
    req.params.projectId,
    citationIds,
    req.user!.id,
  );
  const preparedAttachments = await prepareChatAttachments({
    projectId: req.params.projectId, ids: attachmentIds, message,
    cloud: getCloudBridge(), signal: clientAbort.signal,
  });
  cleanupChatAttachments = preparedAttachments.cleanup;
  const attachmentRows = preparedAttachments.rows;
  const chatImagePaths = preparedAttachments.imagePaths;
  // A mobile executor has no member-local knowledge base or account mirror.
  const agentsMd = (isDiscoveryPrototypeTurn || process.env.PM_MOBILE_AI_EXECUTOR==='1') ? '' : getAgentsMdSummary(
    req.params.projectId,
    4000,
    req.user!.id,
  );
  const promptExtras: ChatPromptExtras = {
    userId: req.user!.id,
    citations: citationRows.map((c) => ({
      title: c.title,
      heading: c.heading,
      content: c.content,
    })),
    attachments: attachmentRows.map((a) => ({
      filename: a.filename,
      text: a.extractedText,
      isImage:
        isImageAttachmentFilename(a.filename) ||
        /^image\//i.test(String(a.mime || "")),
      attachedViaCli: chatImagePaths.length > 0,
    })),
    agentsMd: agentsMd || undefined,
    citedContext: isDiscoveryPrototypeTurn ? undefined : citedContext || undefined,
  };

  let storeMessage = message;
  if (citationRows.length || attachmentRows.length || citedContext) {
    const bits: string[] = [message, ""];
    if (citedContext) {
      bits.push(
        `【一键引用知识库${citedQuery ? ` · 检索：${citedQuery}` : ""}】`,
        citedContext.slice(0, 4000),
        "",
      );
    }
    if (citationRows.length) {
      bits.push("【已引用知识库】");
      for (const c of citationRows) {
        bits.push(`- ${c.title}${c.heading ? ` > ${c.heading}` : ""}`);
      }
    }
    if (attachmentRows.length) {
      bits.push("【附件】");
      for (const a of attachmentRows) {
        const isImage =
          isImageAttachmentFilename(a.filename) ||
          /^image\//i.test(String(a.mime || ""));
        if (isImage) {
          const alt = String(a.filename || "截图").replace(/([\\\]])/g, "\\$1");
          bits.push(
            `![${alt}](/api/projects/${encodeURIComponent(req.params.projectId)}/attachments/${encodeURIComponent(a.id)}/file "点击放大查看")`,
          );
        } else {
          bits.push(`- ${a.filename}`);
        }
      }
    }
    storeMessage = bits.join("\n");
  }

  if (clientAbort.signal.aborted) {
    const err = new Error("已取消生成");
    err.name = "AbortError";
    throw err;
  }
  const db=getDb(),bridge=getCloudBridge();
  const t=nowIso();
  const acceptedMessage=bridge?{id:nanoid(),createdAt:t}:persistAcceptedChatUserMessage(db,{projectId,threadId,runId,content:storeMessage,createdAt:t,...(templateId&&typeof req.body?.skillContinuationRunId==='string'?{skillContinuationRunId:req.body.skillContinuationRunId}:{})});
  if('content' in acceptedMessage&&typeof acceptedMessage.content==='string')storeMessage=acceptedMessage.content;
  const userMsgId=acceptedMessage.id;
  if(!bridge)touchChatThread(projectId,threadId,requestedAgent||loadAgentSettings().defaultAgent||"");
  const preferred = requestedAgent || loadAgentSettings().defaultAgent || "";
  const agents = await detectAgents(false, isChatCliAgent(preferred) ? preferred : undefined);
  if (clientAbort.signal.aborted) {
    const err = new Error("已取消生成");
    err.name = "AbortError";
    throw err;
  }
  let chatAgent = resolveChatAgent(agents, preferred);
  const hasImageAttachments = attachmentRows.some(
    (a) =>
      isImageAttachmentFilename(a.filename) ||
      /^image\//i.test(String(a.mime || "")),
  );
  const visionRoute = hasImageAttachments
    ? resolveVisionChatAgent(agents, preferred)
    : null;
  if (hasImageAttachments && !visionRoute) {
    const hint =
      `当前所选 ${preferred || "Agent"} 不可用或不支持识图。请检查该 Agent 的登录与视觉模型配置，或手动选择其他 Agent；系统不会自动切换。`;
    updateChatRun(runId, {
      status: "failed",
      deliveryStatus: "delivery_failed",
      failureCode: "VISION_AGENT_UNAVAILABLE",
      failureMessage: hint,
      resumable: true,
    });
    return res.status(400).json({
      error: hint,
      code: "VISION_AGENT_UNAVAILABLE",
      requestedAgent: preferred || null,
      visionAgents: agents
        .filter((item) => item.visionCapable)
        .map((item) => ({
          id: item.id,
          label: item.label,
          available: item.available,
          authOk: item.authOk,
          hint: item.visionHint,
        })),
    });
  }
  if (visionRoute) {
    chatAgent = {
      agent: visionRoute.agent,
      label: visionRoute.label,
    };
  }
  // Natural-language actions in free chat use the same authorized artifact/scoped paths.
  // Classification never changes project identity or bypasses revision/scope acceptance.
  if(interactionMode==='chat'&&!commandMessage&&chatAgent&&!connectedWebTask){
    const projectName=getCloudBridge()?undefined:(getDb().prepare('SELECT name FROM projects WHERE id=?').get(projectId) as {name:string}|undefined)?.name;
    const recent=getCloudBridge()?.chatHistory||(getDb().prepare('SELECT role,content FROM chat_messages WHERE project_id=? AND thread_id=? AND id!=? ORDER BY created_at DESC LIMIT 8').all(projectId,threadId,userMsgId) as Array<{role:string;content:string}>).reverse();
    const candidates=currentProjectScopeBindings(projectId).filter(binding=>!isStudioDocumentPage(binding));
    const task=await recognizeNaturalDocumentTask({agent:chatAgent.agent,message,projectName,history:recent,scopeCandidates:candidates.map(({scopeId,title,surfaceId})=>({scopeId,title,surfaceId})),pageCandidates:listPrototypeSurfacesDeep(getDocument(projectId,"prototype")?.content||"").map(({id,title,scope,kind})=>({surfaceId:id||"",title,scope,kind})).filter(page=>page.surfaceId),currentScopeId:currentContextScopeId,autonomous:true,businessContext:{requirements:getDocument(projectId,"requirements")?.content,prd:getDocument(projectId,"prd")?.content,attachments:attachmentRows.map(row=>({filename:row.filename,text:row.extractedText})),citations:promptExtras.citations,citedContext},imagePaths:chatImagePaths,signal:clientAbort.signal});
    if(task.recognitionFailed){
      if(bridge)await appendCloudChatMessages(bridge,projectId,[{role:"user",content:storeMessage}]);
      const cancelled=clientAbort.signal.aborted;
      updateChatRun(runId,{status:cancelled?'cancelled':'failed',deliveryStatus:'no_result',failureCode:cancelled?'user_cancelled':'task_recognition_failed',failureMessage:cancelled?'已取消生成':'需求识别暂时失败，未执行修改，请重试',resumable:!cancelled});
      res.status(cancelled?499:502).json({error:cancelled?'已取消生成':'需求识别暂时失败，未执行修改，请重试。无需重新确认项目或修改范围。'});return;
    }
    let route=naturalDocumentTaskRoute(task,message,projectName,{hasPrototype:Boolean(getDocument(projectId,"prototype")?.content?.trim()),autonomous:true});
    if(needsNaturalTaskSkillSelection(route,templateId,task.documents.length)){
      if(bridge)await appendCloudChatMessages(bridge,projectId,[{role:"user",content:storeMessage}]);
      // Pause after semantic recognition; no execution model or document writes before confirmation.
      res.setHeader('Content-Type','text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control','no-cache, no-transform');
      const emit=(payload:Record<string,unknown>)=>res.write('data: '+JSON.stringify(appendChatRunEvent(runId,payload))+'\n\n');
      emit({type:'run_started'});
      emit({type:'user_message',id:userMsgId,content:storeMessage,createdAt:acceptedMessage.createdAt});
      emit({type:'skill_selection_required',kind:task.documents[0],message:route.message,interactionMode:route.mode,agent:chatAgent.agent});
      updateChatRun(runId,{status:'succeeded',deliveryStatus:'no_result',resumable:false});
      emit({type:'end',mode:chatAgent.agent});res.end();return;
    }
    if(route.actionable){requestedScopeAdditions=task.scopeAdditions||[];naturalDirectoryOnly=task.directoryOnly===true&&requestedScopeAdditions.length>0;}
    if(route.actionable&&route.mode==='modify'){
      const plan=freeChatModificationPlan(task,message,candidates,true);
      if(plan){submittedScopedPlan=plan;route={mode:'modify',actionable:true,message:'[change — scoped]\n改动目标：'+plan.changeTarget+'\n'+freeChatExecutionTask(plan.userIntent,plan.changeTarget)};}
    }
    message=route.message;interactionMode=route.mode;commandMessage=isCommandUserMessage(message);
    pureChatMode=isReadOnlyChatMode(interactionMode)&&!commandMessage;
    forceModifyModeForm=shouldForceModifyForm({mode:interactionMode,commandMessage});
    isDiscoveryPrototypeTurn=!pureChatMode&&isPrototypeOnlyCreation(message);
  }
  const isPatch = !pureChatMode && message.startsWith("[patch — prototype]");
  const isGeneratePrototypeTurn =
    !pureChatMode &&
    /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message);
  /** 用户主动「根据 PRD 整页重生成原型」：允许换屏 id / 重写 style，不做「防误删旧屏」校验 */
  let confirmedPagePlan:PrototypePagePlan|undefined;
  if(isDiscoveryPrototypeTurn||isGeneratePrototypeTurn)confirmedPagePlan=parseConfirmedPrototypePagePlan(message);
  const focusScopesEarly = confirmedPagePlan?.pages.map(page=>page.title) || parsePrototypeFocusScopes(message);
  const genModeEarly = parseGenerationModeFromText(message);
  /** 自由生成 + 指定影响范围：只覆盖这些页，不做整站替换 */
  const isFreeScopeOverwrite =
    message.startsWith("[next — generate_prototype]") &&
    genModeEarly === "free" &&
    focusScopesEarly.length > 0;
  const isFullPrototypeRegen =
    message.startsWith("[next — generate_prototype]") && !isFreeScopeOverwrite;

  ensureProjectDocuments(req.params.projectId, req.user!.id);
  const reqDocEarly = getDocument(req.params.projectId, "requirements");
  const prdDocEarly = getDocument(req.params.projectId, "prd");
  const protoDocEarly = getDocument(req.params.projectId, "prototype");
  const baseRevisions = {
    requirements: documentBaseRevision(reqDocEarly),
    prd: documentBaseRevision(prdDocEarly),
    prototype: documentBaseRevision(protoDocEarly),
  };
  updateChatRun(runId, {
    status: "running",
    agent: chatAgent?.agent || "",
    baseRevisions,
  });

  const bridgeEarly = getCloudBridge();
  const isFirstUserTurnEarly = bridgeEarly
    ? !bridgeEarly.chatHistory.some((item) => item.role === "user")
    : Number(
        (
          getDb()
            .prepare(
              `SELECT COUNT(*) as count FROM chat_messages WHERE project_id = ? AND role = 'user' AND id != ?`,
            )
            .get(req.params.projectId,userMsgId) as { count?: number } | undefined
        )?.count || 0,
      ) === 0;
  let bindingsJsonEarly = "";
  if (bridgeEarly) {
    bindingsJsonEarly = bridgeEarly.scopeBindingsJson || "";
  } else {
    const bindingsRowEarly = getDb()
      .prepare(
        `SELECT bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?`,
      )
      .get(req.params.projectId) as { bindingsJson?: string } | undefined;
    bindingsJsonEarly = bindingsRowEarly?.bindingsJson || "";
  }
  const { bindings: bindingsEarly, navOrder: navOrderEarly } =
    parseBindingsJson(bindingsJsonEarly);
  /** 与左侧影响范围一致。需求背景、流程图、思维导图不是原型页面，不进入修改范围。 */
  const projectScopeTitles = (() => {
    const impactBindings = bindingsEarly.filter((b) => !isStudioDocumentPage(b));
    const byId = new Map(impactBindings.map((b) => [b.scopeId, b.title]));
    const ordered: string[] = [];
    const seen = new Set<string>();
    for (const id of navOrderEarly) {
      const t = byId.get(id);
      if (!t || seen.has(t)) continue;
      seen.add(t);
      ordered.push(t);
    }
    for (const b of impactBindings) {
      if (!b.title || seen.has(b.title)) continue;
      seen.add(b.title);
      ordered.push(b.title);
    }
    return ordered;
  })();

  // Resolve legacy natural-language routing before any form can be selected.
  // Explicit UI modes and protocol messages are already user choices.
  const inferredIntent = shouldInferChatIntent(interactionMode) && !commandMessage && chatAgent
    ? await resolveChatIntentWithAi({agent:chatAgent.agent,message,requirements:reqDocEarly?.content,
        prd:prdDocEarly?.content,prototype:protoDocEarly?.content,scopeTitles:projectScopeTitles,signal:clientAbort.signal})
    : null;
  const offerChangeScopeFormRules = !pureChatMode && !submittedScopedPlan && !forceFlowDiscoveryForm &&
    (forceModifyModeForm || shouldOfferChangeScopeForm(message, {
      requirements:reqDocEarly?.content,prd:prdDocEarly?.content,prototype:protoDocEarly?.content,
    },projectScopeTitles,inferredIntent?.intent || "other"));

  // 无 CLI 时：点选演示 / 服务端表单仍可走；真正调模型的回合才拦
  const mayServeWithoutCli =
    !pureChatMode &&
    (isPatch ||
      isFirstUserTurnEarly ||
      offerChangeScopeFormRules ||
      shouldOfferDiscoveryForm({
        message,
        history: [],
        requirements: reqDocEarly?.content,
        prd: prdDocEarly?.content,
        prototype: protoDocEarly?.content,
        scopeTitleCount: projectScopeTitles.length,
      }));
  if (!chatAgent && !mayServeWithoutCli) {
    const codex = agents.find((a) => a.id === "codex");
    const hermes = agents.find((a) => a.id === "hermes");
    const deepseek = agents.find((a) => a.id === "deepseek");
    const cursor = agents.find((a) => a.id === "cursor");
    let hint =
      "未检测到可用的 Hermes / DeepSeek / Codex / Cursor。请配置或安装其一，并在首页选择。";
    if (isApiProvider(preferred)&&preferred!=='deepseek') {
      hint=`当前选择了 ${ADDITIONAL_API_PROVIDERS[preferred].label}，请到设置中的「Agent」检查 API Key 和服务地址。`;
    } else if (preferred === "deepseek") {
      hint = deepseek?.authOk
        ? "DeepSeek 暂时不可用，请检查 DEEPSEEK_BASE_URL 或网络连接。"
        : "当前选择了 DeepSeek，但未配置 API Key。请到侧栏「Agent 配置」填写后重试。";
    } else if (preferred === "codex") {
      if (!codex?.available) {
        hint = "当前选择了 Codex，但本机未检测到 codex 命令。请安装后重试。";
      } else if (codex.authOk === false) {
        // 不把“codex.cmd 找到了但 node.exe/CLI 启动失败”误报成未登录；
        // Windows 的真实启动错误已按本机代码页解码，可直接指导用户修复。
        hint = codex.authHint ||
          "当前选择了 Codex，但尚未登录。请在终端运行：codex login";
      }
    } else if (preferred === "codebuddy") {
      const buddy = agents.find(a => a.id === "codebuddy");
      hint = buddy?.authHint || buddy?.hint || "请安装 CodeBuddy CLI，并在终端运行 codebuddy 完成登录";
    } else if (preferred === "harness") {
      const harness = agents.find(a => a.id === "harness");
      hint = harness?.authHint || harness?.hint || "请安装 DeepSeek Harness 并配置模型与凭据";
    } else if (preferred === "cursor") {
      if (!cursor?.available) {
        hint =
          "当前选择了 Cursor，但本机未检测到 agent 命令。请安装：curl https://cursor.com/install -fsS | bash";
      } else if (cursor.authOk === false) {
        hint =
          "当前选择了 Cursor，但尚未登录。请在终端运行：agent login（或设置 CURSOR_API_KEY）";
      }
    } else if (preferred === "hermes") {
      hint = hermes?.available
        ? "Hermes 暂时不可用，请检查 hermes status / 密钥配置。"
        : "当前选择了 Hermes，但本机未检测到 hermes。请安装后重试。";
    } else if (codex?.available && codex.authOk === false) {
      hint = codex.authHint ||
        "检测到 Codex 但未登录，请终端运行 codex login；或改选 Hermes / Cursor。";
    } else if (cursor?.available && cursor.authOk === false) {
      hint =
        "检测到 Cursor 但未登录，请终端运行 agent login；或改选 Hermes / Codex。";
    }
    updateChatRun(runId, {
      status: "failed",
      deliveryStatus: "delivery_failed",
      failureCode: "AGENT_UNAVAILABLE",
      failureMessage: hint,
      resumable: true,
    });
    return res.status(400).json({
      error: hint,
      agent: preferred || null,
      hermesAvailable: Boolean(hermes?.available),
      deepseekAvailable: Boolean(deepseek?.available),
      deepseekAuthOk: deepseek?.authOk ?? null,
      codexAvailable: Boolean(codex?.available),
      codexAuthOk: codex?.authOk ?? null,
      cursorAvailable: Boolean(cursor?.available),
      cursorAuthOk: cursor?.authOk ?? null,
    });
  }

  if(!bridge)touchChatThread(projectId,threadId,chatAgent?.agent||String(req.body?.agent||""));

  const history = bridge
    ? bridge.chatHistory
    : (db
        .prepare(
          `SELECT role, content FROM chat_messages
       WHERE project_id = ? AND COALESCE(thread_id, '') = ? AND id != ?
       ORDER BY created_at ASC`,
        )
        .all(req.params.projectId, threadId, userMsgId) as Array<{
        role: string;
        content: string;
      }>);
  // 用户在结构化表单/点选弹窗中选择了另一个范围时，本轮不得继续把旧范围
  // 的消息或 Hermes session 交给 Agent，否则模型容易照旧页面修改并在最终
  // 安全校验阶段被判“范围不匹配”。历史仍保存在原对话，只是不参与本轮生成。
  const executionScopeDiffersFromThread = Boolean(
    runBoundScope?.scopeId &&
      chatThread?.scopeId &&
      runBoundScope.scopeId !== chatThread.scopeId,
  );
  let inheritedHistory=(fromFreeChat||interactionMode==='chat')?(bridge?.inheritedChatHistory||readChatContinuationHistory(db,projectId,threadId)):[];
  if(req.body?.contextPressure===true&&!history.length){
    let lastUser=-1;for(let i=inheritedHistory.length-1;i>=0;i--)if(inheritedHistory[i].role==='user'){lastUser=i;break;}
    if(lastUser>=0&&[message.trim(),storeMessage.trim()].includes(inheritedHistory[lastUser].content.trim()))inheritedHistory=inheritedHistory.slice(0,lastUser);
  }
  let executionHistory = executionScopeDiffersFromThread ? [] : [...inheritedHistory,...history].map(item => ({...item,content:stripChatExecutionMeta(item.content)}));
  const forceFirstTurnForm =
    interactionMode === null && inferredIntent?.intent === "new_work" &&
    shouldForceFirstTurnForm({
      message,
      history,
      changeScopeForm: offerChangeScopeFormRules,
    });
  const isFirstUserTurn = !history.some((item) => item.role === "user");

  const reqDoc = isDiscoveryPrototypeTurn ? undefined : reqDocEarly;
  const prdDoc = isDiscoveryPrototypeTurn ? undefined : prdDocEarly;
  const protoDoc = protoDocEarly;
  const patchMetaEarly = isPatch ? submittedPatchMeta : null;

  const bindings = bindingsEarly;
  const extraScopeTitles = bindings
    .filter((b) => b.source === "manual")
    .map((b) => b.title);
  const recentActs = listActivities(req.params.projectId, 5) as Array<{
    action: string;
    detail?: string;
    createdAt: string;
    displayName?: string;
    username?: string;
  }>;

  /** 改动确认表单提交后：改写指令 + 裁剪 PRD 上下文 */
  // 旧客户端曾把完整 PRD 拼进用户消息；服务端统一剥离后，从数据库按
  // scope_bindings 读取唯一版本，保证同一轮提示词只携带一次 PRD。
  let agentMessage = stripEmbeddedPrototypePrd(message);
  const clarifiedRequirements = isClarifiedRequirementsContext(history, message);
  if (isGenerateRequirementsMessage(message)) {
    agentMessage = `${agentMessage}\n\n【本轮强制】请基于当前对话上下文与正式文档，调用需求分析 Skill，输出完整 <artifact type="requirements">；不要输出 PRD 或原型。`;
    if (clarifiedRequirements) agentMessage += "\n【澄清需求模式】需求访谈已结束。需求分析不生成任何待补充问题、待确认问题或待澄清问题区域，包括空表和占位标题。按已有答案生成；未回答内容不视为用户已确认，不编造业务规则。此规则优先于需求分析 Skill 的通用章节要求。";
  }
  let requirementsInterviewAnswerSource =
    collectReqClarifyAnswerMessages(history, message) || message;
  let scopedPlan: ChangeScopePlan | null = submittedScopedPlan;
  if (!fromFreeChat && scopedPlan && runBoundScope) {
    scopedPlan = canonicalizeBoundChangeScopePlan(
      scopedPlan,
      historicalRunBoundScope || runBoundScope,
      bindings,
    );
  }
  if (scopedPlan) {
    scopedPlan = attachScopePlatforms(scopedPlan, bindings);
  }
  const formalPrototypeSurfaces = listPrototypeSurfacesDeep(
    isDiscoveryPrototypeTurn ? "" : protoDoc?.content || "",
  );
  const prototypeCreationScopes = scopedPlan
    ? scopedPlan.changeTarget === "prd_only"
      ? []
      : scopedPlan.scopes
    : (isGeneratePrototypeTurn || Boolean(confirmedPagePlan))
      ? focusScopesEarly
      : [];
  const missingPrototypeScopes = prototypeCreationScopes.filter(
    (scopeTitle) => {
        const binding = bindings.find(
          (item) => item.title === scopeTitle,
        );
        const boundSurfaceId = String(binding?.surfaceId || "").trim();
        const hasBoundSurface = Boolean(
          boundSurfaceId &&
            formalPrototypeSurfaces.some(
              (surface) => surface.id === boundSurfaceId,
            ),
        );
        const hasScopeSurface = formalPrototypeSurfaces.some((surface) =>
          titlesCompatibleForScope(String(surface.scope || ""), scopeTitle),
        );
        return !hasBoundSurface && !hasScopeSurface;
      },
  );
  const isInitialPrototypeSurfaceCreation = Boolean(
    isDiscoveryPrototypeTurn || (prototypeCreationScopes.length > 0 &&
      missingPrototypeScopes.length > 0 &&
      missingPrototypeScopes.length === prototypeCreationScopes.length),
  );
  if (isInitialPrototypeSurfaceCreation) {
    // A new scope is a new page, not a continuation of another scope's HTML.
    executionHistory = [];
    agentMessage += `\n\n【独立影响范围】本轮只为当前影响范围生成独立原型，导航可展示当前项目已确认的同端其它影响范围，默认选中并高亮当前影响范围；已有真实目标的菜单正常跳转，没有目标的仅展示并明确不可点击。菜单展示不授权新增或修改其它范围页面，不虚构空壳页面，不混入其它端入口。不继承其它范围的业务内容或示例数据。独立 Web 页面默认必须包含本页业务菜单、顶部导航/页签、正文及必要交互，不因未选样式或轻量模式省略。动笔时就按这个结构写：section.screen 里面先 aside 本页菜单，再 header 本页页签，再业务正文。禁止把侧栏或页签写在 section 外面的 body 或 .app 上，不得依赖其它范围的页面外壳。移动端、弹窗、抽屉及嵌入详情不强加菜单。`;
  }
  if (scopedPlan && isInitialPrototypeSurfaceCreation) {
    // 旧表单可能携带项目内其它页面的 ID。当前范围没有正式页面时这些 ID
    // 不可能是合法目标，统一清空并进入首次创建路径，不能误改其它范围。
    scopedPlan = { ...scopedPlan, prototypeSurfaceIds: [] };
  }
  const scopedPrdScopes = scopedPlan
    ? scopedPlan.scopes.map((scopeTitle) => {
        const boundByThread = runBoundScope
          ? bindings.find((binding) => binding.scopeId === runBoundScope.scopeId)
          : undefined;
        const binding =
          (boundByThread?.title === scopeTitle ? boundByThread : undefined) ||
          bindings.find((item) => item.title === scopeTitle);
        return String(binding?.prdTitle || binding?.title || scopeTitle).trim();
      })
    : [];
  const boundScopeError =
    !fromFreeChat && scopedPlan && runBoundScope
      ? validateBoundChangeScope(
          scopedPlan,
          runBoundScope,
          bindings,
          protoDoc?.content || "",
        )
      : null;
  if (boundScopeError) {
    updateChatRun(runId, {
      status: "failed",
      deliveryStatus: "no_result",
      failureCode: "THREAD_SCOPE_MISMATCH",
      failureMessage: boundScopeError,
      resumable: true,
    });
    chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
    return res.status(409).json({
      error: `${boundScopeError}。请切换对应影响范围的对话。`,
    });
  }
  mobileDirectEdit = mobilePolicy.directEdit && Boolean(scopedPlan);
  const semanticPrototypeTask = !fromFreeChat && !mobileDirectEdit && chatAgent && ((scopedPlan && scopedPlan.changeTarget !== "prd_only") || isGeneratePrototypeTurn || isDiscoveryPrototypeTurn)
    ? await resolvePrototypeTaskDecision({ deferExecutionPlan:Boolean(scopedPlan&&scopedPlan.changeTarget!=='prd_only'&&agentSupportsPrototypeSourceWorkspace(chatAgent.agent)&&!isInitialPrototypeSurfaceCreation&&!isFreeScopeOverwrite&&!isFullPrototypeRegen), agent: chatAgent.agent, model: requestModelFor(chatAgent.agent),
        onTiming:sample=>{try{new GenerationTimingStore(getDb()).record('prototype:'+chatAgent!.agent,sample.inline?'task-plan-inline':sample.cacheHit?'task-plan-cache':'task-plan',sample.elapsedMs);}catch{}},
        reuse:{owner:userId,projectId,workspace:req.cloudDataBase||'local',baseRevision:protoDoc?.revision||0,contextRevision:JSON.stringify([reqDoc?.revision,prdDoc?.revision,templateId,bindings])},
        task: withStructuredBusinessContext(scopedPlan?.userIntent || message, executionScopeDiffersFromThread ? [] : history, message), scopes: scopedPlan?.scopes || prototypeCreationScopes,
        baseHtml:isDiscoveryPrototypeTurn?"":protoDoc?.content, hasImageReference:chatImagePaths.length>0, imagePaths:chatImagePaths, prd:prdDoc?.content,
        selectedSkill:(()=>{try{return resolveSkillContent(projectId,"prototype",templateId,userId,chatAgent.agent);}catch{return "";}})(),
        targets: formalPrototypeSurfaces.filter(surface => scopedPlan?.prototypeSurfaceIds?.length
          ? scopedPlan.prototypeSurfaceIds.includes(surface.id || "")
          : Boolean(scopedPlan?.scopes.includes(surface.scope || ""))).map(({id,kind,title,scope}) => ({id: id || undefined,kind,title:title || undefined,scope:scope || undefined})),
        referenceCatalog: formalPrototypeSurfaces.map(({id,kind,title,scope})=>({id:id||undefined,kind,title:title||undefined,scope:scope||undefined})),
        signal: clientAbort.signal })
    : null;
  const prototypeEditPlan = fromFreeChat ? resolvePrototypeEditPlan("",[],null,[]) : resolvePrototypeEditPlan(isDiscoveryPrototypeTurn ? "" : protoDoc?.content || "", scopedPlan?.prototypeSurfaceIds?.length ? scopedPlan.prototypeSurfaceIds : formalPrototypeSurfaces.filter(s=>scopedPlan?.scopes.includes(s.scope || "")).map(s=>s.id || ""), semanticPrototypeTask, scopedPlan?.scopes || prototypeCreationScopes);
  const hasExplicitEditPlan = prototypeEditPlan.references.length > 0 || prototypeEditPlan.presentationChanges.length > 0 || Boolean(prototypeEditPlan.replacementSurfaceIds?.length);
  const projectCreatesMissing = !chatThread?.scopeId && missingPrototypeScopes.length > 0;
  const scopedFullPageReplacement = semanticPrototypeTask?.redraw === true;
  // 「重新生成原型 + AI 自由生成 + 指定范围」本身就是所选范围的整页覆盖。
  const allowScopeFullPageReplacement =
    scopedFullPageReplacement ||
    isFreeScopeOverwrite ||
    isInitialPrototypeSurfaceCreation;
  let canonicalTargetSurfaceIds: string[] = [];
  let prototypeOperationTargets: PrototypeOperationTarget[] = [];
  const prototypeOperationBaseRevision = Number(protoDoc?.revision || 0);
  const prototypeTurnRequestsSource = Boolean(
    isGeneratePrototypeTurn ||
      isDiscoveryPrototypeTurn ||
      isPatch ||
      (scopedPlan &&
        (scopedPlan.changeTarget === "prototype_only" ||
          scopedPlan.changeTarget === "both")),
  );
  const executionSource = {agent:chatAgent?.agent||'demo',model:chatAgent ? requestModelFor(chatAgent.agent)||loadAgentSettings()[chatAgent.agent]?.model||'' : ''};
  const selectedReasoningMode: ReasoningMode | undefined = scopedPlan && chatAgent && supportsReasoningMode(chatAgent.agent) ? scopedPlan.reasoningMode || "light" : undefined;
  const localEditSurfaceIds = scopedPlan?.prototypeSurfaceIds || [];
  const localEditScopes = scopedPlan?.scopes || [];
  // Routing is based on existing authorized pages and explicit redraw intent,
  // never on whether handlers happen to reference DOM elements.
  const hasExistingPrototypeTarget = scopedPlan
    ? scopedPlan.scopes.length > 0 && missingPrototypeScopes.length === 0
    : formalPrototypeSurfaces.length > 0;
  const fullHtmlArtifact = fromFreeChat || hasExistingPrototypeTarget ? true : deliverPrototypeAsFullHtml({
    hasExistingPrototype: hasExistingPrototypeTarget,
    redrawRequested: allowScopeFullPageReplacement || isFullPrototypeRegen,
    usesSourceWorkspace: false,
  });
  const structuredOperationsPreferred = !fromFreeChat && !hasExistingPrototypeTarget && !projectCreatesMissing && preferPrototypeOperationsForLocalEdit({
    html: protoDoc?.content || "",
    intent: scopedPlan?.userIntent || message,
    surfaceIds: localEditSurfaceIds,
    scopes: localEditScopes,
    allowFullPageReplacement: allowScopeFullPageReplacement,
    hasImages: chatImagePaths.length > 0,
    prototypeOnly: Boolean(scopedPlan && scopedPlan.changeTarget !== "prd_only") || isPatch,
  });
  const usePrototypeSourceWorkspace = Boolean(
    !mobileDirectEdit && chatAgent &&
      prototypeTurnRequestsSource &&
      agentSupportsPrototypeSourceWorkspace(chatAgent.agent),
  );
  if (
    patchMetaEarly &&
    patchMetaEarly.changeTarget !== "prd_only"
  ) {
    const canonicalPatch = buildCanonicalPrototypePatchContext(
      protoDoc?.content || "",
      patchMetaEarly,
    );
    if (!canonicalPatch.ok && !fullHtmlArtifact) {
      const failure = `点选修改已阻断：${canonicalPatch.reason || "无法从正式原型定位选中组件"}`;
      updateChatRun(runId, {
        status: "failed",
        deliveryStatus: "no_result",
        failureCode: "PATCH_TARGET_NOT_FOUND",
        failureMessage: failure,
        resumable: true,
      });
      chatCancellationRegistry.clear(
        userId,
        projectId,
        clientAbort,
        runId,
        threadId,
      );
      return res.status(422).json({
        error: failure,
        code: "PATCH_TARGET_NOT_FOUND",
      });
    }
    if(canonicalPatch.ok){
    // 客户端 outerHTML 只用于服务端定位，不再原样发送；目标源码统一取数据库正式版本。
    agentMessage = message.replace(
      /HTML片段：\n[\s\S]*?\n\n用户要求：/,
      "HTML片段：已由服务端从正式原型定位\n\n用户要求：",
    );
    if (!usePrototypeSourceWorkspace) {
      agentMessage += `\n\n${canonicalPatch.prompt}`;
    } else {
      agentMessage += `\n\n【授权源码目标】点选组件 ${
        patchMetaEarly.blockId || patchMetaEarly.scope || "selected-component"
      }；请在 prototype.html 内定位并只修改该目标。`;
    }
    if (canonicalPatch.targetHtml) {
      // File edits need the same enclosing-surface boundary as scoped edits.
      // A selected button may add a sibling without changing the button itself.
      const host = listPrototypeSurfacesDeep(protoDoc?.content || "")
        .filter(surface => surface.id && surface.html.includes(canonicalPatch.targetHtml!))
        .sort((a, b) => a.html.length - b.html.length)[0];
      if (host?.id) canonicalTargetSurfaceIds = [host.id];
      prototypeOperationTargets = [
        {
          ref: "selected-component",
          kind: "component",
          id: patchMetaEarly.blockId || undefined,
          scope: patchMetaEarly.scope || undefined,
          html: canonicalPatch.targetHtml,
          allowReplaceTarget: true,
        },
      ];
    }
    }
  }
  if (
    scopedPlan &&
    (scopedPlan.changeTarget === "prototype_only" ||
      scopedPlan.changeTarget === "both")
  ) {
    scopedPlan = {
      ...scopedPlan,
      prototypeDelivery: usePrototypeSourceWorkspace
        ? "source"
        : fullHtmlArtifact
          ? "artifact"
          : "operations",
    };
  }
  if (!fromFreeChat && prototypeTurnRequestsSource) {
    try {
      const scopes = scopedPlan?.scopes || patchMetaEarly?.scopes || focusScopesEarly;
      const platforms = [...new Set(scopes.map(scope => bindings.find(b=>b.title===scope)?.platform || stylePlatform(message)))];
      const platform = (platforms[0] || stylePlatform(message)) === 'mobile' ? 'mobile' : 'web';
      const embedded = embeddedStyleReference(agentMessage);
      if(templateId!==FREE_PROTOTYPE_DESIGN_ID&&templateId!==SCREENSHOT_RECONSTRUCTION_ID&&(scopedPlan?.visualStyle?.id||embedded.id||embedded.name)){
      if(platforms.length>1)throw new Error("旧样式配置不能跨 Web 与移动端使用，请分别生成或选择统一原型 Skill");
      const chosen = await resolvePrototypeStyle(userId,platform,scopedPlan?.visualStyle?.id || embedded.id,scopedPlan?.visualStyle?.id?undefined:embedded.name,chatAgent?.agent);
      const newPage = isInitialPrototypeSurfaceCreation || scopes.some(scope=>missingPrototypeScopes.includes(scope));
      const ids = scopedPlan?.prototypeSurfaceIds?.length ? scopedPlan.prototypeSurfaceIds : patchMetaEarly?.blockId ? [patchMetaEarly.blockId] : canonicalTargetSurfaceIds;
      const modules = !newPage && !allowScopeFullPageReplacement && (scopedPlan || isPatch) ? (semanticPrototypeTask?.styleModules.length ? semanticPrototypeTask.styleModules : null) : null;
      const visualStyle = mappedPrototypeStyle(chosen,platform,modules);
      if(scopedPlan)scopedPlan={...scopedPlan,useStyleSkill:true,inheritExistingPageStyle:false,visualStyle};
      else agentMessage=replaceEmbeddedStyle(agentMessage,visualStyle.prompt);
      }
    } catch(error) {
      const failure=error instanceof Error?error.message:String(error);
      updateChatRun(runId,{status:'failed',deliveryStatus:'no_result',failureCode:'STYLE_RESOLUTION_FAILED',failureMessage:failure,resumable:true});
      chatCancellationRegistry.clear(userId,projectId,clientAbort,runId,threadId);
      return res.status(422).json({error:failure});
    }
  }
  if (scopedPlan) {
    agentMessage = fromFreeChat ? freeChatExecutionTask(scopedPlan.userIntent,scopedPlan.changeTarget,usePrototypeSourceWorkspace) : formatScopedChangeMessage(scopedPlan);
    if(projectCreatesMissing)agentMessage += `\n【本轮确认新增】为以下尚无原型的范围创建独立页面，并按改动范围生成对应 PRD：${missingPrototypeScopes.join("、")}。已有页面仅修改选中节点，范围外内容保留。`;
    const renamedPrdMappings = scopedPlan.scopes
      .map((scope, index) => ({ scope, prd: scopedPrdScopes[index] || scope }))
      .filter((item) => item.prd && item.prd !== item.scope);
    if (renamedPrdMappings.length) {
      agentMessage += `\n\n【稳定范围到 PRD 章节映射】\n${renamedPrdMappings
        .map((item) => `- 影响范围「${item.scope}」对应既有 PRD 章节「${item.prd}」；修改 PRD 时必须保留该章节标题`)
        .join("\n")}`;
    }
    if (!fromFreeChat && (
      scopedPlan.changeTarget === "prototype_only" ||
      scopedPlan.changeTarget === "both"
    )) {
      const canonical = buildCanonicalPrototypeEditContext(
        protoDoc?.content || "",
        scopedPlan.scopes,
        {
          allowFullPageReplacement: allowScopeFullPageReplacement,
          allowMissingSurfaceCreation:
            isInitialPrototypeSurfaceCreation || projectCreatesMissing,
          sourceWorkspaceDelivery: usePrototypeSourceWorkspace,
          fullHtmlArtifact: fullHtmlArtifact && !usePrototypeSourceWorkspace,
          userIntent: scopedPlan.userIntent,
          targetSurfaceIds: scopedPlan.prototypeSurfaceIds,
        },
      );
      canonicalTargetSurfaceIds = canonical.targetSurfaceIds || [];
      if (!canonical.ok) {
        const failure = `原型编辑已阻断：${canonical.reason || "无法读取正式目标表面"}`;
        updateChatRun(runId, {
          status: "failed",
          deliveryStatus: "no_result",
          failureCode: "CANONICAL_CONTEXT_INVALID",
          failureMessage: failure,
          resumable: true,
        });
        chatCancellationRegistry.clear(
          userId,
          projectId,
          clientAbort,
          runId,
          threadId,
        );
        return res.status(422).json({
          error: failure,
          code: "CANONICAL_CONTEXT_INVALID",
        });
      }
      if (!usePrototypeSourceWorkspace) {
        agentMessage += `\n\n${canonical.prompt}`;
      } else {
        const refs = canonical.surfaces
          .map((surface) => surface.id || surface.scope)
          .filter(Boolean);
        agentMessage += isInitialPrototypeSurfaceCreation
          ? `\n\n【授权新增源码目标】${scopedPlan.scopes.join("、")}；当前正式原型没有对应页面，请在 prototype.html 中新增且仅新增该范围的完整 screen，禁止修改其它范围。`
          : `\n\n【授权源码目标】${
              refs.length ? refs.join("、") : scopedPlan.scopes.join("、")
            }；请在 prototype.html 中直接定位这些表面，禁止修改其它范围。`;
      }
      prototypeOperationTargets = canonical.surfaces.map((surface, index) => ({
        ref: surface.id ? `surface:${surface.id}` : `surface:target-${index + 1}`,
        kind: surface.id ? "surface" : "component",
        id: surface.id || undefined,
        scope: surface.scope || undefined,
        html: surface.html,
        allowReplaceTarget: scopedFullPageReplacement,
      }));

    }
  }
  // Existing page edits return bounded operations (or local file edits).
  // Only initial creation and explicit redraw return a full prototype artifact.
  let requiresPrototypeOperations = !fromFreeChat && shouldRequireStructuredPrototypeOperations({
    targetCount: prototypeOperationTargets.length,
    usesSourceWorkspace: usePrototypeSourceWorkspace,
    fullHtmlArtifact,
  }) && Boolean(chatAgent);
  const confirmedPrototypeRequirements = buildConfirmedChangeRequirements(
    patchMetaEarly?.instruction || scopedPlan?.userIntent || message,
  );
  // 文件模式失败后的结构化兜底必须使用“尚未追加文件交付契约”的任务原文，
  // 否则同一提示词同时要求写文件和返回 operations，会让 Agent 再次只复述任务。
  const prototypeOperationsFallbackTask = agentMessage
    .replace(
      /；请在 prototype\.html 中直接定位这些表面，禁止修改其它范围。/g,
      "；仅允许修改这些正式目标，禁止修改其它范围。",
    )
    .replace(
      /；请在 prototype\.html 内定位并只修改该目标。/g,
      "；仅允许修改该正式目标。",
    );
  const applyPrototypeNavigationForRun = (
    html: string,
    envelope?: PrototypeOperationEnvelope | null,
  ) => {
    if (!scopedPlan) return { html, changed: false, edits: [] };
    const targetIds = prototypeOperationTargets
      .filter((target) => target.kind === "surface" && target.id)
      .map((target) => target.id!);
    return envelope && envelope.version >= 2
      ? applyPrototypeNavigationLabelEdits(
          html,
          prototypeNavigationEditsFromPlan(envelope),
          targetIds,
        )
      : applyPrototypeNavigationLabelEdits(
          html,
          semanticPrototypeTask?.navigationEdits || [],
          targetIds,
        );
  };
  if (requiresPrototypeOperations) {
    agentMessage += `\n\n${mobileDirectEdit ? buildMobilePrototypeOperationsPrompt(prototypeOperationTargets) : buildPrototypeOperationsPrompt({
      baseRevision: prototypeOperationBaseRevision,
      targets: prototypeOperationTargets,
      confirmedRequirements: confirmedPrototypeRequirements,
      intent: scopedPlan?.userIntent,
    })}`;
  }

  let freeIntent: ChatIntent | null = pureChatMode
    ? "other"
    : forceModifyModeForm
      ? "modify"
      : forceFlowDiscoveryForm
        ? "new_work"
        : !commandMessage ? inferredIntent?.intent || "other" : null;
  let offerChangeScopeForm = offerChangeScopeFormRules;
  if (interactionMode) {
    console.log(
      `[chat] interactionMode=${interactionMode} offerChangeScope=${offerChangeScopeForm ? 1 : 0}`,
    );
  } else if (freeIntent) {
    console.log(
      `[chat] intent(ai/ui)=${freeIntent} offerDiscovery=${shouldOfferDiscoveryForm({
        message,
        history,
        requirements: reqDoc?.content,
        prd: prdDoc?.content,
        prototype: protoDoc?.content,
        scopeTitleCount: projectScopeTitles.length,
        intent: freeIntent,
      }) ? 1 : 0} offerChangeScope=${offerChangeScopeForm ? 1 : 0} msg=${message.slice(0, 48)}`,
    );
  }

  // Prototype-only creation does not inherit project documents or status.
  if (!isDiscoveryPrototypeTurn && (
    scopedPlan ||
    message.startsWith("[form answers — discovery]") ||
    message.startsWith("[next —") ||
    /^\s*\[(next|form answers|change)\s*[—–\-−]/i.test(message) ||
    message.startsWith("[change — scoped]")
  )) {
    let digest = buildProjectStatusDigest({
      requirements: reqDoc,
      prd: prdDoc,
      prototype: protoDoc,
      activities: recentActs,
      extraScopeTitles,
    });
    if (isGeneratePrdMessage(message)) {
      digest +=
        "\n\n【本轮强制】用户正在「生成 PRD」。必须输出完整 <artifact type=\"prd\">；禁止输出原型/HTML；不得以「已齐全/修订 N/缺口在原型」为由换任务。";
    }
    promptExtras.statusDigest = digest;
  }

  // 自由聊兜底目录：AI 意图确认后再决定是否保留（见下方表单分流）
  const attachScopeDirectoryHint = () => {
    if (isCommandUserMessage(message) || offerChangeScopeForm) {
      delete promptExtras.scopeDirectoryHint;
      return;
    }
    if (projectScopeTitles.length > 0) {
      promptExtras.scopeDirectoryHint =
        formatScopeDirectoryHint(projectScopeTitles);
    } else {
      const fromDocs = collectChangeScopeTitles({
        requirements: reqDoc?.content,
        prd: prdDoc?.content,
        projectScopeTitles,
      });
      if (fromDocs.length) {
        promptExtras.scopeDirectoryHint = formatScopeDirectoryHint(fromDocs);
      }
    }
  };
  if(!isDiscoveryPrototypeTurn)attachScopeDirectoryHint();

  const skillKind = detectChatSkillKind(agentMessage);
  // 团队成员都可使用当前团队的 Skill；只有模版编辑仍由管理员接口控制。
  // getSkillTemplate 会按 active team 校验，不能借 templateId 读取其它团队内容。
  const customSkillUserId = req.user!.id;
  const customSkillTemplateId = templateId;
  const skipPrototypeStyleSkill = false;
  let skill: { label: string; content: string } | undefined =
    skillKind != null && !skipPrototypeStyleSkill
      ? {
          label:
            skillKind === "requirements"
              ? "需求分析 Skill 模版"
              : skillKind === "prd"
                ? "PRD Skill 模版"
                : skillKind === "prd_review"
                  ? "需求评审 Skill 模版"
                  : "原型 Skill 模版",
          content: resolveSkillContent(
            req.params.projectId,
            skillKind,
            customSkillTemplateId,
            customSkillUserId,
            chatAgent?.agent,
          ),
        }
      : undefined;
  if (skillKind && !skipPrototypeStyleSkill && !skill?.content?.trim()) {
    console.warn(
      `[chat] skill empty after resolve kind=${skillKind} → force builtin`,
    );
    skill = {
      label:
        skillKind === "requirements"
          ? "需求分析 Skill 模版"
          : skillKind === "prd"
            ? "PRD Skill 模版"
            : skillKind === "prd_review"
              ? "需求评审 Skill 模版"
              : "原型 Skill 模版",
      content: resolveSkillContent(
        req.params.projectId,
        skillKind,
        undefined,
        undefined,
      ),
    };
  }
  if (skillKind) {
    console.log(
      `[chat] skillBound kind=${skillKind} label=${skill?.label} chars=${skill?.content?.length || 0}`,
    );
  }

  // 原型 & PRD 都改：叠加两份 Skill，保证输出格式
  const wantsBothDocs =
    scopedPlan?.changeTarget === "both" ||
    /改动目标：both/.test(agentMessage);
  if (wantsBothDocs) {
    const prdSkill = resolveSkillContent(
      req.params.projectId,
      "prd",
      nativeSkillTemplateForUse(customSkillUserId,customSkillTemplateId,'prd'),
      customSkillUserId,
      chatAgent?.agent,
    );
    const protoSkill = resolveSkillContent(
      req.params.projectId,
      "prototype",
      nativeSkillTemplateForUse(customSkillUserId,customSkillTemplateId,'prototype'),
      customSkillUserId,
      chatAgent?.agent,
    );
    skill = {
      label: "PRD 与原型 Skill 模版",
      content: [
        "【本回合须同时按下列两份 Skill 输出对应 artifact】",
        "",
        "=== PRD Skill ===",
        prdSkill,
        "",
        "=== 原型 Skill ===",
        protoSkill,
      ].join("\n"),
    };
  }

  /** 初始化需求分析：检索知识库「可能影响点」，只写入文末「知识库引用」（不注入提示词、不强制写正文） */
  let autoKbCites: Awaited<ReturnType<typeof retrieveAutoKbCitesForRequirements>> = [];
  if (
    interactionMode !== "question" &&
    skillKind === "requirements" &&
    isInitRequirementsGeneration(message) &&
    !promptExtras.citedContext?.trim() &&
    !(promptExtras.citations && promptExtras.citations.length)
  ) {
    const projectName =
      (
        db
          .prepare(`SELECT name FROM projects WHERE id = ?`)
          .get(req.params.projectId) as { name?: string } | undefined
      )?.name || "";
    const priorUserTexts = history
      .filter((m) => m.role === "user")
      .map((m) => m.content)
      .slice(-6);
    autoKbCites = await retrieveAutoKbCitesForRequirements(
      req.params.projectId,
      message,
      req.user!.id,
      { projectName, priorUserTexts },
    );
  }

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const emitPersistedEvent = (payload: unknown) => {
    try {
      const normalized = (payload && typeof payload === "object"
        ? payload
        : { type: "unknown", value: payload }) as Record<string, unknown>;
      let event = normalized;
      try {
        event = appendChatRunEvent(runId, normalized);
      } catch (persistErr) {
        console.warn("[chat-run] event persistence failed", persistErr);
      }
      if (!transportClosed && !res.writableEnded && !res.destroyed) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
    } catch {
      onClientGone();
    }
  };

  const streamBuffer = createStreamEventBuffer(emitPersistedEvent);
  let executionTools: ChatToolCall[] = [];
  let executionReasoning="",executionMessages="";
  let executionNative=false,executionNativeEvents:NativeOutputEvent[]=[];
  const executionStartedAt = Date.parse(t);
  const freeChatContext=interactionMode==='chat'&&pureChatMode?{runtimeInfo:agents.find(item=>item.id===chatAgent?.agent),budgetScale:req.body?.contextPressure===true ? 0.5 : 1,key:JSON.stringify([userId,bridge?.base||'local',projectId,threadId]),model:requestModelFor(chatAgent?.agent||'')||loadAgentSettings()[chatAgent?.agent||'codex']?.model||''}:undefined;
  const send = (payload: unknown) => {
    const event = payload && typeof payload === "object" ? payload as Record<string, unknown> : {type:"unknown",value:payload};
    if(event.type==='prototype_preview'){
      Object.assign(event,{baseRevision:baseRevisions.prototype,scopeId:String(currentContextScopeId||''),scopeTitle:String(effectiveFocusScopeTitle||''),surfaceId:String(fromFreeChat?freeChatFocus?.surfaceId||'':req.body?.focusSurfaceId||'')});
    }
    if(event.type==='native_stream_started')executionNative=true;
    if(event.type==='native_event'){executionNative=true;executionNativeEvents=appendNativeOutput(executionNativeEvents,event.event);}
    if(event.type === "tool") executionTools = mergeChatToolCall(executionTools,event.tool);
    if(event.type==='thinking')executionReasoning=(executionReasoning+String(event.text||'')).slice(-24000);
    if(event.type==='agent_message')executionMessages=(executionMessages+String(event.text||'')).slice(-24000);
    streamBuffer.push(event);
  };
  if(prototypeEditPlan.interactions?.recognition==='unavailable')send({type:'status',phase:'thinking',message:'本轮交互识别未完成，保留已有交互和原始要求；不自动增加通用交互检查项。'});
  // 断线时仍需将缓冲文本落库，刷新后按 sequence 重放。
  res.once("close", streamBuffer.flush);
  res.once("finish", streamBuffer.flush);

  const assertCurrentRun = () => {
    if (!isChatRunPersistable(runId)) {
      const err = new Error("本轮任务已进入终态，迟到的 AI 结果不会回填");
      err.name = "TerminatedChatRunError";
      throw err;
    }
    if (
      clientAbort.signal.aborted ||
      !chatCancellationRegistry.isActive(userId, projectId, runId, threadId)
    ) {
      const err = new Error("本轮生成已被新的任务替代，旧结果不会回填");
      err.name = "AbortError";
      throw err;
    }
  };

  send({ type: "run_started", runId, baseRevisions });

  send({ type: "user_message", id: userMsgId, content: storeMessage, createdAt: acceptedMessage.createdAt });

  if(!naturalDirectoryOnly&&!pureChatMode&&commandMessage){
    const docType=detectChatSkillKind(message);
    const labels:Record<string,string>={requirements:'需求分析',prd:'PRD',prototype:'原型',prd_review:'评审报告'};
    if(docType&&labels[docType])send({type:'document_task',docType,message:labels[docType]+'正在生成中…'});
  }

  if (chatAgent) {
    send({
      type: "agent",
      agent: chatAgent.agent,
      label: chatAgent.label,
      ...(visionRoute?.autoSwitched
        ? {
            autoSwitched: true,
            previousAgent: visionRoute.previousAgent,
            message: `${
              agents.find((item) => item.id === visionRoute.previousAgent)?.label ||
              visionRoute.previousAgent ||
              "当前 Agent"
            } 不支持识图，已自动切换至 ${visionRoute.label}`,
          }
        : {}),
    });
  }

  const docsCtx = {
    requirements: reqDoc?.content,
    prd: prdDoc?.content,
    prototype: isInitialPrototypeSurfaceCreation ? undefined : protoDoc?.content,
  };
  if (!fromFreeChat && scopedPlan) {
    docsCtx.prd = slicePrdForScopes(
      docsCtx.prd || "",
      scopedPrdScopes.length ? scopedPrdScopes : scopedPlan.scopes,
    );
  } else if (isGeneratePrototypeTurn) {
    const generationScopes = focusScopesEarly.length
      ? focusScopesEarly
      : projectScopeTitles.length
        ? projectScopeTitles
        : parseImpactScopeTitles(docsCtx.prd || "", {
            preferImpactPoint: true,
          });
    docsCtx.requirements = undefined;
    // Full generation needs the complete current PRD, including global rules and unbound chapters.
    // Only an explicit focus selector authorizes narrowing the input.
    if (focusScopesEarly.length) docsCtx.prd = slicePrdForScopes(docsCtx.prd || "", focusScopesEarly);
    if (generationScopes.length) {
      agentMessage += [
        "",
        "【本轮生成影响范围（来自 scope_bindings）】",
        ...generationScopes.map((scope) => `- ${scope}`),
        focusScopesEarly.length ? "【PRD 注入规则】仅使用服务端附带的上述范围 PRD；禁止补画未列出的范围。" : "【PRD 注入规则】已附带当前完整 PRD，必须读取全部正文和全局规则；页面交付范围以上述列表为准。",
      ].join("\n");
    }
  }

  // 结构化流程独立保留业务 Brief 和本轮确认答案，不能依赖最近几轮历史窗口。
  // 使用当前线程 history；首次建页可能已清空 executionHistory。
  agentMessage = withStructuredBusinessContext(agentMessage, executionScopeDiffersFromThread ? [] : history, message);
  if(fromFreeChat&&!commandMessage)agentMessage+='\n\n'+CHAT_NATIVE_DRAWING_RULE;
  if(isDiscoveryPrototypeTurn)executionHistory=[];

  const workspaceScopes = scopedPlan?.scopes?.length
    ? scopedPlan.scopes
    : patchMetaEarly?.scopes?.length ? patchMetaEarly.scopes : focusScopesEarly;
  if (!fromFreeChat && prototypeTurnRequestsSource && docsCtx.prototype && workspaceScopes.length) {
    docsCtx.prototype = scopedPrototypeContext(docsCtx.prototype, workspaceScopes);
  }
  const currentPageIdentityContext = generatedPageIdentityContext(protoDoc?.content || "", bindings, currentContextScopeId);
  if (currentPageIdentityContext) agentMessage += "\n" + currentPageIdentityContext;
  const sourceWorkspaceAgentMessage = usePrototypeSourceWorkspace
    ? normalizePrototypeSourceWorkspaceTask(agentMessage, {
        requirePrdUpdate: wantsBothDocs,
      })
    : agentMessage;
  // 所有原型回合都建立同一份隔离候选工作区。文件型 Agent 直接编辑它；
  // DeepSeek/operations 与兼容 artifact 在产出 HTML 后暂存到同一工作区验收。
  // 由此统一的是“验收与预览”，不是强迫所有 Agent 使用同一种工具协议。
  agentMessage += "\n" + prototypeEditPlanPrompt(prototypeEditPlan);
  const prototypeValidationWorkspace = prototypeTurnRequestsSource
    ? preparePrototypeSourceWorkspace({
        projectId: req.params.projectId,
        runId,
        baseRevision: Number(protoDoc?.revision || 0),
        currentHtml: isDiscoveryPrototypeTurn ? "" : protoDoc?.content || "",
        omitProjectDocuments: isDiscoveryPrototypeTurn,
        task: sourceWorkspaceAgentMessage + "\n" + prototypeEditPlanPrompt(prototypeEditPlan),
        editPlan: prototypeEditPlan,
        generationMode: scopedPlan?.generationMode || patchMetaEarly?.generationMode || genModeEarly || undefined,
        prd: docsCtx.prd || "",
        allowedScopes: fromFreeChat ? [] : workspaceScopes,
        allowedSurfaceIds: fromFreeChat ? [] : canonicalTargetSurfaceIds,
        userIntent: [patchMetaEarly?.instruction || scopedPlan?.userIntent || (isDiscoveryPrototypeTurn ? withStructuredBusinessContext(message, executionScopeDiffersFromThread ? [] : history) : message), currentPageIdentityContext].filter(Boolean).join("\n"),
        confirmedPagePlan: fromFreeChat ? undefined : confirmedPagePlan,
        hasImageReference: chatImagePaths.length > 0,
        inheritExistingPageStyle: scopedPlan?.inheritExistingPageStyle === true,
        requirePageChrome: confirmedPagePlan?.pages.every(page=>(page.platform||confirmedPagePlan.platform)==="mobile") ? false : isInitialPrototypeSurfaceCreation && (scopedPlan?.generationMode || patchMetaEarly?.generationMode || genModeEarly || "free") === "free" ? true : undefined,
        allowFullPageReplacement: allowScopeFullPageReplacement,
        allowMissingSurfaceCreation:
          isInitialPrototypeSurfaceCreation || projectCreatesMissing,
        requirePrdUpdate: usePrototypeSourceWorkspace && wantsBothDocs,
        autonomousEdit: fromFreeChat,
        completeFileDelivery: true,
      })
    : null;
  const prototypeSourceWorkspace = usePrototypeSourceWorkspace
    ? prototypeValidationWorkspace
    : null;
  if (prototypeSourceWorkspace) {
    agentMessage = `${sourceWorkspaceAgentMessage}\n\n${buildPrototypeSourceWorkspacePrompt(
      prototypeSourceWorkspace,
    )}`;
    send({
      type: "status",
      phase: "thinking",
      message: prototypeSourceWorkspace.requirePrdUpdate
        ? "已创建隔离源码，Agent 正在同步编辑 prototype.html 与 PRD.md…"
        : "已创建隔离原型源码，Agent 正在直接编辑 prototype.html…",
    });
  } else if (prototypeValidationWorkspace?.autonomousEdit) {
    agentMessage += '\n'+freeChatExecutionTask(scopedPlan?.userIntent||message,scopedPlan?.changeTarget||'prototype_only',false);
  } else if (prototypeValidationWorkspace) {
    agentMessage += `\n\n${requiresPrototypeOperations ? (mobileDirectEdit ? MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE : PROTOTYPE_OPERATIONS_ACCEPTANCE) : PROTOTYPE_HTML_ACCEPTANCE}`;

  }

  const recordPrototypeDiagnostic=(stage:string,reason:string,round?:number)=>{
    const diagnostic=persistPrototypeDiagnostic(prototypeValidationWorkspace?.root,{runId,stage,reason,round});
    console.warn('[prototype-diagnostic]',diagnostic);
    send({type:'prototype_validation',...diagnostic});
    return diagnostic;
  };
  const validateRequestedDirectory=(prototype:string)=>{if(fromFreeChat&&requestedScopeAdditions.length)registerRequestedScopeBindings({bindings:currentProjectScopeBindings(projectId),navOrder:[]},requestedScopeAdditions,prototype);};
  const recordPrototypePreviewTiming=(sample:{totalMs:number;verifiedPreviews:number;requestedPreviews:number})=>{try{new GenerationTimingStore(getDb()).record('prototype:'+(chatAgent?.agent||'unknown'),sample.verifiedPreviews===sample.requestedPreviews?'delivery-preview':'delivery-preview-unverified',sample.totalMs);}catch{}};
  const generatedPreviewSession: GeneratedPreviewSession = {
    onUnavailable: error => {
      recordPrototypeDiagnostic('browser_validation_skipped',error.message);
      send({type:'status',phase:'thinking',message:'预览验收环境不可用，已跳过浏览器检查，保留 AI 生成结果…'});
    },
  };
  const parseRunOperations = (text: string) => mobileDirectEdit
    ? parseMobilePrototypeOperations(text,prototypeOperationBaseRevision,prototypeOperationTargets)
    : parsePrototypeOperationEnvelope(text);
  let logicTracker: LogicTracker | null = null;
  // 助手回复会先暂存以支持长任务恢复；若正式提交抛错，catch 必须把这条
  // 临时成功说明改成失败回执，不能让历史会话继续显示“已经修改”。
  let pendingAssistantMessageId: string | null = null;

  const finishAssistant = async (
    content: string,
    mode: AgentId,
    activityTitle: string,
    options?: { expectedDeliveries?: DeliveryExpectation[] },
  ) => {
    assertCurrentRun();
    logicTracker?.start('interactions','解析结构化产物和交互操作，准备合并授权范围');
    const assistantId = nanoid();
    const at = nowIso();
    let text = (fromFreeChat?freeChatPlainQuestions(content):content).trim() || "（模型未返回文本）";

    /*
     * 文件型 CLI 由隔离 prototype.html 交付；无文件工具的 API Agent 才
     * 兼容结构化操作。两条路径都只认 Host 验收和事务回执，AI 文案不构成成功。
     */
    let prototypeOperationsApplied = false;
    let prototypeNoChange = false;
    let prototypeValidationFailureReason = "";
    const notePrototypeValidationFailure = (reason: string) => {
      recordPrototypeDiagnostic("final_validation",reason);
      if (!prototypeValidationFailureReason) {
        prototypeValidationFailureReason = String(reason || "").trim();
      }
    };
    let prototypeOperationEnvelope: PrototypeOperationEnvelope | null = null;
    let prototypeOperationReceipts: PrototypeOperationReceipt[] = [];
    let prototypeOperationTouchedRefs: string[] = [];
    let prototypeOperationSaveBaseRevision: number | null = null;
    let prototypeOperationCanonicalBaseHtml = "";
    let syntheticPrototypeContent: string | null = null;
    let committedPrototypeMutation:
      | {
          revision: number;
          contentHash: string;
          changed: boolean;
        }
      | null = null;
    let parsedOperations = prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled ? null : parseRunOperations(text);
    if (parsedOperations && !parsedOperations.ok) {
      const recoveredHtml = prototypeHtmlFromLooseOperations(content);
      if (recoveredHtml) {
        text = `${stripPrototypeOperationsArtifacts(text).trim()}\n\n<artifact type="prototype">\n${recoveredHtml}\n</artifact>`.trim();
        parsedOperations = null;
      }
    }
    if (parsedOperations) {
      text = stripPrototypeOperationsArtifacts(text);
      if (!parsedOperations.ok) {
        notePrototypeValidationFailure(parsedOperations.reason);
        text = `${text || "原型修改未执行。"}\n\n（原型未保存：${parsedOperations.reason}。正式原型保持不变。）`;
      } else if (!prototypeOperationTargets.length) {
        notePrototypeValidationFailure("本轮没有可写入的授权目标");
        text = `${text || "原型修改未执行。"}\n\n（原型未保存：本轮没有可写入的授权目标。正式原型保持不变。）`;
      } else {
        const latestPrototype = getDocument(req.params.projectId, "prototype");
        const applied = applyPrototypeOperations({
          currentHtml: latestPrototype?.content || protoDoc?.content || "",
          envelope: parsedOperations.envelope,
          expectedBaseRevision: prototypeOperationBaseRevision,
          targets: prototypeOperationTargets,
        });
        if ((!applied.ok && isMissingPrototypeNode(applied.reason)) ||
            (applied.ok && !applied.changed)) {
          prototypeNoChange = true;
          // Preserve independently generated PRD/analysis artifacts, but never
          // submit a partial prototype or report it as generated/saved.
          const otherArtifacts = parseArtifactBlocks(text).filter(block => block.type !== "prototype")
            .map(block => `<artifact type="${block.type}">${block.content}</artifact>`).join("\n");
          text = [PROTOTYPE_NO_CHANGE_MESSAGE, otherArtifacts].filter(Boolean).join("\n\n");
        } else if (!applied.ok) {
          notePrototypeValidationFailure(
            `结构化修改校验失败——${applied.reason}`,
          );
          text = `${text || "原型修改未执行。"}\n\n（原型未保存：结构化修改校验失败——${applied.reason}。正式原型保持不变。）`;
        } else {
          const navigationEdit = applyPrototypeNavigationForRun(
            applied.html,
            parsedOperations.envelope,
          );
          const unifiedCandidate = prototypeValidationWorkspace
            ? validatePrototypeCandidate(
                prototypeValidationWorkspace,
                navigationEdit.html,
                {
                  baseHtml:
                    latestPrototype?.content || protoDoc?.content || "",
                },
              )
            : ({ ok: true, html: navigationEdit.html } as const);
          if (!unifiedCandidate.ok) {
            notePrototypeValidationFailure(unifiedCandidate.reason);
            text = `${text || "原型修改未执行。"}\n\n（原型未保存：${unifiedCandidate.reason}。正式原型保持不变。）`;
          } else {
            prototypeOperationsApplied = true;
            prototypeOperationEnvelope = parsedOperations.envelope;
            prototypeOperationReceipts = applied.receipts;
            prototypeOperationTouchedRefs = applied.touchedTargetRefs;
            prototypeOperationSaveBaseRevision = Number(
              latestPrototype?.revision || prototypeOperationBaseRevision,
            );
            prototypeOperationCanonicalBaseHtml =
              latestPrototype?.content || protoDoc?.content || "";
            // 公共导航在落库前的专用阶段确定性应用；这里保持 AI 授权目标的
            // 结果，避免通用 scope 安全校验把壳层导航变化误判成越权重画。
            syntheticPrototypeContent = unifiedCandidate.html;
            if (!text.trim()) {
              text = applied.changed || navigationEdit.changed
                ? `已提交 ${applied.receipts.length} 项原型修改，等待正式写入校验。`
                : "当前正式原型已满足修改要求，没有产生重复写入。";
            }
          }
        }
      }
    }
    if (!parsedOperations && requiresPrototypeOperations) {
      notePrototypeValidationFailure(missingPrototypeOperationsReason(text, {
        prototypeHtml: protoDoc?.content || "",
        authorizedTargetHtml: prototypeOperationTargets.map(target => target.html).join("\n"),
      }));
      const stripped = stripArtifactBlocksByType(text, ["prototype"]);
      text = stripped.text
        .replace(
          /<artifact\s+type=["']prototype(?:-|_)patch["']>[\s\S]*?<\/artifact>/gi,
          "",
        )
        .trim();
      text = `${text || "原型修改未执行。"}\n\n（原型未保存：${prototypeValidationFailureReason}。正式原型保持不变。）`;
    }

    // 点选局部改：把片段合并进现有原型，禁止用整页重写覆盖点选外内容
    // hydratePrototypeFromWorkspace already supplies a complete, validated
    // candidate. Re-extracting only the selected button loses sibling inserts.
    let patchMerged = Boolean(isPatch && prototypeSourceWorkspace &&
      prototypeWorkspaceDeliveryEnabled && prototypeWorkspaceValidated);
    if (
      isPatch &&
      patchMetaEarly?.changeTarget !== "prd_only" &&
      !patchMerged &&
      !prototypeSourceWorkspace?.completeFileDelivery &&
      !prototypeOperationsApplied &&
      !parsedOperations &&
      !requiresPrototypeOperations
    ) {
      logicTracker?.start("merge", "正在把修改合并进现有原型…");
      const parsed = patchMetaEarly;
      const merged = mergePatchIntoPrototype(
        protoDoc?.content || "",
        parsed?.outerHTML || "",
        text,
      );
      if (merged.ok) {
        text = rewriteAssistantWithMergedPrototype(text, merged.html);
        patchMerged = true;
        logicTracker?.done("merge", "已合并，点选外未改动");
      } else {
        notePrototypeValidationFailure("AI 未返回可合并的点选片段，无法定位本次修改结果");
        logicTracker?.fail(
          "merge",
          "未能合并进现有原型，请重新点选一小块再试",
        );
        text = text
          .replace(
            /<artifact\s+type=["']prototype-patch["']>[\s\S]*?<\/artifact>/gi,
            "",
          )
          .replace(
            /<artifact\s+type=["']prototype["']>[\s\S]*?<\/artifact>/gi,
            "",
          )
          .trim();
        // 模型常把规则原文回念出来：不要把说明文字留给用户看
        const echoedRules =
          /禁止完整 HTML|服务端会把片段合并|禁止复述|prototype-patch|不要输出\s*<artifact/i.test(
            text,
          ) && text.length < 1200;
        if (!text || echoedRules) {
          text =
            "未能把修改写进现有原型（AI 未返回可用 HTML 片段）。请重新点选一小块并写清改法后重试；点选外内容未改动。";
        } else if (!/未能|未改动|合并/.test(text)) {
          text +=
            "\n\n（未能把修改写进现有原型。请重新点选一小块控件/标题再试；点选外内容未改动。）";
        }
      }
    }
    if (isPatch && prototypeOperationsApplied) patchMerged = true;

    if (skillKind === "prd_review") {
      text = ensurePrdReviewArtifact(text);
      const reviewContent = extractPrdReviewContent(text);
      if (reviewContent) savePrdReview(req.params.projectId, reviewContent, req.user!.id);
    }

    if (!getCloudBridge()) {
      pendingAssistantMessageId = assistantId;
      db.prepare(
        `INSERT INTO chat_messages
          (id, project_id, thread_id, role, content, created_at)
         VALUES (?, ?, ?, 'assistant', ?, ?)`,
      ).run(assistantId, req.params.projectId, threadId, text, at);
      db.prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`).run(
        at,
        req.params.projectId,
      );
    }

    const saved: Array<{
      type: string;
      revision: number;
      unchanged: boolean;
    }> = [];
    const preparedWrites: Array<
      PreparedDocumentWrite & {
        acceptedPrototypeDigest?: string;
        compiledBindings?: ScopeBinding[] | null;
        compiledNavOrder?: string[] | null;
        prototypeOperationsApplied?: boolean;
        completeFileDelivery?: boolean;
      }
    > = [];
    let savedRequirementsContent = "";
    let needsScopeRecoveryForm = false;
    /** 生成 PRD / 需求分析回合：严禁顺带落库原型（须走「生成原型」结构化表单） */
    const isGeneratePrdTurn = !pureChatMode && isGeneratePrdMessage(message);
    const isDocWriteWithoutProto =
      !pureChatMode && isDocWriteWithoutProtoMessage(message);
    /** 多个假 prototype 时先失败会污染提示；成功落库前只记最后/首次失败原因 */
    let pendingProtoFailNote: string | null = null;
    const rememberProtoFail = (note: string) => {
      if (!pendingProtoFailNote) pendingProtoFailNote = note;
      notePrototypeValidationFailure(note);
    };
    const flushProtoFailNote = () => {
      if (!pendingProtoFailNote) return;
      if (saved.some((s) => s.type === "prototype")) return;
      if (text.includes("原型未保存")) return;
      if (!fromFreeChat && needsScopeRecoveryForm && projectScopeTitles.length > 0) {
        // 防御性兜底：分类器异常绕过 change_scope 时，不把大段未保存 HTML
        // 留给用户，也不能只给一个无处填写的报错。重新下发同一张范围表单；
        // 前端会继续携带本轮截图，确认后才真正识图/修改/保存。
        const stripped = stripArtifactBlocksByType(text, ["prototype"]);
        const recoveryForm = buildChangeScopeFormMessage({
          userMessage: message,
          scopeTitles: projectScopeTitles,
          prototypeHtml: protoDoc?.content || "",
          scopeBindings: bindings,
          currentScopeTitle:
            runBoundScope?.scopeTitle || effectiveFocusScopeTitle || null,
          guessedScopes: guessScopesFromMessage(message, projectScopeTitles),
          guessedTarget: "prototype_only",
        });
        text = `${stripped.text.trim() || "本轮生成结果未写入原型。"}\n\n${buildPrototypeFailureReceipt(pendingProtoFailNote)}\n\n${recoveryForm}`;
      } else {
        text = buildPrototypeFailureReceipt(pendingProtoFailNote);
      }
      if (!getCloudBridge()) {
        db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(
          text,
          assistantId,
        );
      }
    };

    if (pureChatMode) {
      // 聊天模式是硬只读边界。即使模型误输出 artifact，也只保留正文，
      // 绝不准备任何文档写入。
      const stripped = stripArtifactBlocksByType(text, [
        "requirements",
        "prd",
        "prototype",
      ]);
      text =
        stripped.text.trim() ||
        "当前为聊天模式，本轮未执行文档或原型修改。";
      if (!getCloudBridge()) {
        db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(
          text,
          assistantId,
        );
      }
    }
    if (!pureChatMode) {
      const expectedDocs =
        options?.expectedDeliveries ??
        expectedChatDeliveries({
          message,
          isPatch,
          scopedTarget: scopedPlan?.changeTarget || null,
        });
      text = ensureExpectedDocumentArtifacts(text, prototypeNoChange ? expectedDocs.filter(type => type !== "prototype") : expectedDocs);
    }
    let parsedBlocks = pureChatMode ? [] : parseArtifactBlocks(text);
    if (!pureChatMode && syntheticPrototypeContent != null) {
      parsedBlocks = [
        ...parsedBlocks.filter((block) => block.type !== "prototype"),
        { type: "prototype" as const, content: syntheticPrototypeContent },
      ];
    }
    // 一个文档只有一个正式写入目标。同一回复重复输出同类型 artifact 时，
    // 只提交最后一份，避免半成品/重复壳连续抬版本并互相覆盖。
    const lastBlockByType = new Map(
      parsedBlocks.map((block) => [block.type, block] as const),
    );
    const commitBlocks = parsedBlocks.filter(
      (block) => lastBlockByType.get(block.type) === block,
    );
    logicTracker?.done('interactions','结构化操作已解析，进入完整候选校验');
    logicTracker?.start('validate','正在本地编译、检查结构与修改范围');
    for (const block of commitBlocks) {
      assertCurrentRun();
      if (isPatch && block.type === "prototype") {
        if (patchMetaEarly?.changeTarget === "prd_only") continue;
        if (!patchMerged && !prototypeValidationWorkspace?.completeFileDelivery) continue;
      }
      let saveContent = block.content;
      // 先切掉思考文前缀，再做后续闸门（否则「说明+HTML」会因全文有 screen 而误落库）
      if (block.type === "prototype" && !(prototypeValidationWorkspace?.completeFileDelivery || prototypeValidationWorkspace?.autonomousEdit || prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled)) {
        saveContent = sanitizePrototypeCandidateSource(saveContent);
        const structureErr = validatePrototypeStructureComplete(
          saveContent,
          scopedPlan?.scopes?.length
            ? scopedPlan.scopes
            : focusScopesEarly.length
              ? focusScopesEarly
              : undefined,
        );
        if (structureErr) {
          rememberProtoFail(
            `（原型未保存：${structureErr}。半成品未覆盖正式原型。）`,
          );
          continue;
        }
      }
      // 已有实质原型时：禁止「自由聊天直接交整页 HTML」落库，必须先走结构化表单 / 生成原型 / 点选
      // 生成 PRD / 非 proto_only 的 discovery：无论有无旧原型，都禁止本回合写原型
      const allowPrototypeWrite =
        !isDocWriteWithoutProto &&
        (isPatch ||
          Boolean(scopedPlan) ||
          /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message) ||
          (/^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message) &&
            /(?:pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]|只需画原型\s*[\[（(]*value:\s*proto_only)/i.test(
              message,
            )));
      if (block.type === "prototype" && !allowPrototypeWrite) {
        // 写文档回合（discovery→分析/PRD、生成 PRD）：不落库、不挂「原型未保存」卡
        // （后面会统一提示「本回合是写文档」；勿误导用户去填改范围表单）
        if (isDocWriteWithoutProto || isGeneratePrdTurn) continue;
        rememberProtoFail(
          "（原型未保存：请先通过结构化表单确认影响范围与改动方式，再修改原型。其它页未改动。）",
        );
        needsScopeRecoveryForm = true;
        continue;
      }
      if (block.type === 'prototype' && ((prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled)||prototypeValidationWorkspace?.completeFileDelivery||prototypeValidationWorkspace?.autonomousEdit)) {
        const fullWorkspace=prototypeSourceWorkspace||prototypeValidationWorkspace!;
        // No rebasing, scope merge, source normalisation or restamping. The same
        // complete candidate is compared, previewed, and handed to the CAS write.
        const latest=getDocument(req.params.projectId,'prototype');
        if(Number(latest?.revision||0)!==fullWorkspace.baseRevision){
          rememberProtoFail('正式原型版本已变化，完整文件未覆盖最新版本，请基于最新版本重试');continue;
        }
        const candidate=prototypeSourceWorkspace?validatePrototypeWorkspaceDelivery(fullWorkspace,block.content):validatePrototypeCandidate(fullWorkspace,block.content);
        if(!candidate.ok){rememberProtoFail(candidate.reason);continue;}
        try { validateRequestedDirectory(candidate.html); await preparePrototypeForSave(candidate.html,{preserveSource:true,generatedSession:generatedPreviewSession,onPerformance:recordPrototypePreviewTiming,validationMode:'scope',editPlan:prototypeEditPlan,scopes:fullWorkspace.allowedScopes,surfaceIds:fullWorkspace.allowedSurfaceIds,confirmedPagePlan:fullWorkspace.confirmedPagePlan,signal:clientAbort.signal}); }
        catch(error){rememberProtoFail(error instanceof Error?error.message:String(error));continue;}
        preparedWrites.push({type:'prototype',content:candidate.html,expectedRevision:fullWorkspace.baseRevision,acceptedPrototypeDigest:prototypeContentDigest(candidate.html),completeFileDelivery:true});
        continue;
      }
      // Hermes 误回显系统提示词 / 补丁规则时，禁止当原型落库（否则安全校验会报 10→0）
      // 注意：须在 strip 思考文之后判断；若 strip 后仍无 HTML 表面，下一闸会拦
      const looksLikeInstructionEcho =
        /你是资深产品设计 Agent|固定流水线（必须遵守）|^\s*Query:|禁止完整 HTML 文档|禁止复述|服务端会把片段合并进现有原型，因此不要输出|Skill\s+template|Key\s+requirements|following\s+the\s+prototype/i.test(
          saveContent.slice(0, 2500),
        ) && !looksLikePrototypeHtmlSurface(saveContent);
      if (block.type === "prototype" && looksLikeInstructionEcho) {
        rememberProtoFail(
          isPatch
            ? "（原型未保存：AI 未返回可用的修改片段，请重新点选一小块并写清改法后重试。）"
            : isFreeScopeOverwrite
              ? "（原型未保存：AI 回显了说明文字而非 HTML，请再点「生成原型」选 AI自由生成，覆盖当前影响范围。）"
              : "（原型未保存：AI 回显了说明文字而非 HTML，请先确认影响范围表单后再试。）",
        );
        continue;
      }
      // 自由/HTML 产物必须能看到屏表面；否则不要走安全校验吓人（10→0）
      if (
        block.type === "prototype" &&
        !looksLikeComponentsPrototypeJson(saveContent) &&
        !looksLikePrototypeHtmlSurface(saveContent)
      ) {
        rememberProtoFail(
          isPatch
            ? "（原型未保存：未解析到可合并的 HTML 片段，请重新点选后重试。）"
            : "（原型未保存：未解析到可预览的 HTML 屏，请再生成一次。）",
        );
        continue;
      }
      // 用系统组件生成：AI 只交 JSON，本机用手建渲染器编译并写 bindings
      let compiledBindings: ScopeBinding[] | null = null;
      let compiledNavOrder: string[] | null = null;
      if (
        block.type === "prototype" &&
        looksLikeComponentsPrototypeJson(saveContent)
      ) {
        try {
          const compiled = compileComponentsPrototype(saveContent, {
            prd: prdDoc?.content || "",
            confirmedPagePlan,
          });
          saveContent = compiled.html;
          compiledBindings = compiled.bindings as ScopeBinding[];
          compiledNavOrder = compiled.navOrder;
          const note = `（已按系统组件 JSON 编译：${compiled.pageCount} 个表面${
            compiled.freeRegionCount
              ? `，${compiled.freeRegionCount} 处 AI 自由区`
              : ""
          }）`;
          if (!text.includes("已按系统组件 JSON 编译")) {
            text = `${text.trim()}\n\n${note}`;
            if (!getCloudBridge()) {
              db.prepare(
                `UPDATE chat_messages SET content = ? WHERE id = ?`,
              ).run(text, assistantId);
            }
          }
        } catch (err) {
          rememberProtoFail(
            `（原型未保存：组件 JSON 编译失败——${
              err instanceof Error ? err.message : "未知错误"
            }）`,
          );
          continue;
        }
      }
      // 按影响范围改原型：只外科替换选定屏，禁止整页覆盖
      // （含：工作室「AI自由生成」仅覆盖当前影响范围）
      const mergeScopes =
        scopedPlan &&
        (scopedPlan.changeTarget === "prototype_only" ||
          scopedPlan.changeTarget === "both") &&
        scopedPlan.scopes.length
          ? scopedPlan.scopes
          : isFreeScopeOverwrite
            ? focusScopesEarly
            : [];
      if (
        block.type === "prototype" &&
        mergeScopes.length &&
        !prototypeValidationWorkspace &&
        !prototypeOperationsApplied &&
        (protoDoc?.content || "").trim()
      ) {
        const canonicalEdit = scopedPlan
          ? validateCanonicalPrototypeEdit(
              protoDoc!.content,
              saveContent,
              mergeScopes,
              scopedPlan.userIntent,
              {
                allowFullPageReplacement: allowScopeFullPageReplacement,
                allowMissingSurfaceCreation:
                  isInitialPrototypeSurfaceCreation,
                allowDynamicDocument: fullHtmlArtifact,
                targetSurfaceIds: canonicalTargetSurfaceIds,
              },
            )
          : { ok: true, reasons: [] };
        if (!canonicalEdit.ok) {
          rememberProtoFail(
            `（原型未保存：返回内容不是基于当前正式原型的安全局部编辑——${canonicalEdit.reasons.slice(0, 3).join("；")}。原样式与其它内容已保留。）`,
          );
          continue;
        }
        const incomingErr = validatePrototypeSubstance(
          saveContent,
          mergeScopes,
          canonicalTargetSurfaceIds,
        );
        if (incomingErr) {
          rememberProtoFail(`（原型未保存：${incomingErr}）`);
          continue;
        }
        const merged = mergePrototypeByAllowedScopes(
          protoDoc!.content,
          saveContent,
          mergeScopes,
          {
            allowFullPageReplacement: allowScopeFullPageReplacement,
            targetSurfaceIds: canonicalTargetSurfaceIds,
            expectedPlatforms: scopedPlan?.scopePlatforms,
          },
        );
        if (merged.ok) {
          let mergedHtml = allowScopeFullPageReplacement
            ? markAiFullPageReplacement(merged.html, mergeScopes)
            : merged.html;
          const navigationEdit = scopedPlan
            ? applyPrototypeNavigationLabelEdits(
                mergedHtml,
                semanticPrototypeTask?.navigationEdits || [],
                canonicalTargetSurfaceIds,
              )
            : { html: mergedHtml, changed: false, edits: [] };
          saveContent = navigationEdit.html;
          const requestedLabelsErr = scopedPlan
            ? validatePrototypeRequestedLabels(
                saveContent,
                scopedPlan.userIntent,
              )
            : null;
          if (requestedLabelsErr) {
            console.warn(
              `[pm-design] 原型中文字段覆盖诊断（非阻断） project=${req.params.projectId}: ${requestedLabelsErr}`,
            );
          }
          if (
            merged.unchanged &&
            !navigationEdit.changed &&
            block.type === "prototype" &&
            protoDoc
          ) {
            // 幂等编辑不重复升版本，但仍下发数据库正式稿，让可能滞后的
            // iframe/工作室预览立即与服务端唯一事实源重新同步。
            preparedWrites.push({
              type: block.type,
              content: protoDoc.content,
              expectedRevision: protoDoc.revision,
              prototypeOperationsApplied,
            });
            logicTracker?.done("save", "当前原型已满足要求，无需重复写入");
            logicTracker?.done("merge_scope", "目标表面已定位，内容与正式稿一致");
            continue;
          }
        } else {
          rememberProtoFail(
            `（原型未保存：未能安全按影响范围合并——${merged.reason || "未知原因"}。其它页未改动。）`,
          );
          continue;
        }
      }
      // 已有实质原型时：落库前安全校验（屏/组件/样式/脚本/配对页）
      // 点选合并已在 mergePatchIntoPrototype 内校验组件，此处跳过以免误伤选中区内的合法改动
      // 整页「重新生成原型」允许换掉旧屏 id / 重写 style，否则会误拦导致对话有稿、库未更新
      // 统一源码工作区可以交付「仅授权页」候选；它必须先由
      // validatePrototypeCandidate 外科合回正式底稿，再做同款安全校验。
      // 若在合并前按完整原型体积校验，会把合法的局部候选误判为「误删其它页」。
      if (
        block.type === "prototype" &&
        shouldRunPrototypePreMergeSafety({
          prototypeOperationsApplied,
          hasValidationWorkspace: Boolean(prototypeValidationWorkspace),
          isPatchMerged: Boolean(isPatch && patchMerged),
          isFullPrototypeRegen,
          hasSubstantialBase:
            (
              prototypeOperationCanonicalBaseHtml ||
              protoDoc?.content ||
              ""
            ).trim().length > 80,
        })
      ) {
        const safety = validatePrototypeSafeUpdate(
          prototypeOperationCanonicalBaseHtml || protoDoc!.content,
          saveContent,
          {
            allowedScopes:
              scopedPlan?.scopes ||
              (isFreeScopeOverwrite ? focusScopesEarly : undefined),
            // 点选合并后的整页允许保持原 style 数；禁止新增
            allowMoreStyles: false,
            allowSurfaceRemovalWithinScopes: allowScopeFullPageReplacement,
            allowLargeRemovalWithinScopes: Boolean(
              scopedPlan &&
                isPrototypeContentRemovalIntent(scopedPlan.userIntent),
            ),
          },
        );
        if (!safety.ok) {
          rememberProtoFail(
            `（原型未保存：安全校验未通过——${safety.reasons.slice(0, 3).join("；")}。其它页未改动。）`,
          );
          continue;
        }
      }
      if (
        block.type === "prototype" &&
        isFullPrototypeRegen &&
        (!saveContent.trim() || saveContent.trim().length < 80)
      ) {
        rememberProtoFail("（原型未保存：新生成的原型过短或为空。）");
        continue;
      }
      if (block.type === "prototype") {
        if (prototypeSourceWorkspace && scopedPlan) {
          const navigationEdit = applyPrototypeNavigationLabelEdits(
            saveContent,
            semanticPrototypeTask?.navigationEdits || [],
            canonicalTargetSurfaceIds,
          );
          saveContent = navigationEdit.html;
          const requestedLabelsErr = validatePrototypeRequestedLabels(
            saveContent,
            scopedPlan.userIntent,
          );
          if (requestedLabelsErr) {
            console.warn(
              `[pm-design] 原型源码中文字段覆盖诊断（非阻断） project=${req.params.projectId}: ${requestedLabelsErr}`,
            );
          }
        }
        if (prototypeOperationsApplied && scopedPlan) {
          const navigationEdit = applyPrototypeNavigationForRun(
            saveContent,
            prototypeOperationEnvelope,
          );
          saveContent = navigationEdit.html;
          const requestedLabelsErr = validatePrototypeRequestedLabels(
            saveContent,
            scopedPlan.userIntent,
          );
          if (requestedLabelsErr) {
            console.warn(
              `[pm-design] 原型操作中文字段覆盖诊断（非阻断） project=${req.params.projectId}: ${requestedLabelsErr}`,
            );
          }
        }
        const substanceScopes =
          mergeScopes.length > 0
            ? mergeScopes
            : isFreeScopeOverwrite
              ? focusScopesEarly
              : scopedPlan?.scopes;
        const substanceErr = validatePrototypeSubstance(
          saveContent,
          substanceScopes,
          canonicalTargetSurfaceIds,
        );
        if (substanceErr) {
          rememberProtoFail(`（原型未保存：${substanceErr}）`);
          continue;
        }
      }
      // 按影响范围改 PRD：只合并选定章节，避免整份覆盖
      if (
        block.type === "prd" &&
        !fromFreeChat && scopedPlan &&
        (scopedPlan.changeTarget === "prd_only" ||
          scopedPlan.changeTarget === "both") &&
        scopedPlan.scopes.length
      ) {
        saveContent = mergePrdByScopeTitles(
          prdDoc?.content || "",
          block.content,
          scopedPrdScopes.length ? scopedPrdScopes : scopedPlan.scopes,
        );
      } else if (!fromFreeChat && block.type === "prd" && isPatch) {
        // 点选改原型同步 PRD：模型常只回当前屏一章；必须按章节合并，禁止整份覆盖
        const patchMeta = patchMetaEarly || parsePatchPrototypeMessage(message);
        if (patchMeta?.changeTarget === "prototype_only") continue;
        const scopeTitle = String(patchMeta?.scope || "").trim();
        const titles: string[] = [...(patchMeta?.scopes || [])];
        if (
          scopeTitle &&
          scopeTitle !== "（未命名）" &&
          !titles.includes(scopeTitle)
        ) {
          titles.push(scopeTitle);
        }
        // 再用生成稿里的 ## 标题兜底（如「八、样机出库单」）
        for (const s of listPrdSections(block.content)) {
          if (s.level === 2 && !titles.includes(s.title)) {
            titles.push(s.title);
          }
        }
        if (titles.length && (prdDoc?.content || "").trim()) {
          saveContent = mergePrdByScopeTitles(
            prdDoc?.content || "",
            block.content,
            titles,
          );
        } else if (!(prdDoc?.content || "").trim()) {
          saveContent = block.content;
        } else {
          // 无法定位章节时宁可不同步 PRD，也不清空其它章
          continue;
        }
      }
      if (block.type === "prototype") {
        logicTracker?.start("validate", "正在校验原型结构与交互…");
        const genMode =
          parseGenerationModeFromText(message) ||
          scopedPlan?.generationMode ||
          DEFAULT_PROTOTYPE_GENERATION_MODE;
        const outcome = describeComponentsModeOutcome(genMode, saveContent);
        if (logicTracker) {
          applyPrototypeOutcomeToLogic(logicTracker, {
            mode: genMode,
            blockCount: countBuilderBlocksInHtml(saveContent),
            usedFreeFallback: outcome.usedFallback,
          });
        }
        if (outcome.note && !text.includes(outcome.note)) {
          text = `${text.trim()}\n\n${outcome.note}`;
          if (!getCloudBridge()) {
            db.prepare(
              `UPDATE chat_messages SET content = ? WHERE id = ?`,
            ).run(text, assistantId);
          }
        }
      }
      if (!fromFreeChat && block.type === "prd") {
        logicTracker?.done("prd");
        logicTracker?.done("prd_merge", "已按章节合并 PRD");
        logicTracker?.start("save", "正在保存 PRD…");
        // 与需求分析一致：落库前转成预览可读结构（升标题 / 表格 / mermaid）
        saveContent = normalizePrdPreviewMd(saveContent);
        const validation = validatePrdImpactScopeStructure(saveContent);
        if (!validation.ok) {
          const message = `（PRD 未保存：影响范围结构不完整——${validation.errors.slice(0, 4).join("；")}。）`;
          text = `${text.trim()}\n\n${message}`;
          if (!getCloudBridge()) {
            db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(
              text,
              assistantId,
            );
          }
          logicTracker?.fail("save", message);
          continue;
        }
      }
      if (block.type === "requirements") {
        logicTracker?.done("ai");
        logicTracker?.start("save", "正在保存需求分析…");
        // 保留当前所选 Skill 的正文结构，不在保存阶段重排标题、流程或问题表格。
        // 初始化：文末「## 知识库引用」只列可能影响点（不驱动正文写作）
        if (autoKbCites.length && isInitRequirementsGeneration(message)) {
          saveContent = appendRequirementsKbSection(saveContent, autoKbCites, {
            kind: "impact_points",
          });
          send({
            type: "status",
            phase: "thinking",
            message: `已列出知识库可能影响点 ${autoKbCites.length} 条，写入「知识库引用」`,
          });
        } else if (
          isInitRequirementsGeneration(message) &&
          citedContext.trim()
        ) {
          // 用户手动一键引用时，同样写入可点击目录（勿只进提示词）
          saveContent = appendRequirementsKbSection(
            saveContent,
            [
              {
                query: citedQuery || "知识库引用",
                answer: citedContext,
              },
            ],
            { kind: "manual" },
          );
          send({
            type: "status",
            phase: "thinking",
            message: "已写入「知识库引用」目录（可点击查看）",
          });
        } else {
          // 任意回写/重生成：新稿若无引用节则保留旧节，避免蓝标消失
          saveContent = preserveRequirementsKbSection(
            saveContent,
            reqDoc?.content || "",
          );
        }
        savedRequirementsContent = saveContent;
      }
      /*
       * 多对话可在不同影响范围并行生成。AI 开始后其它线程可能已提升整份
       * document revision；此时不能拿旧全文覆盖，也不应让无关范围互相 409。
       * 在最终同步写入前基于数据库最新稿，再按 scope/surface 做一次外科合并。
       * 同一影响范围由入口处的 active-run 锁串行化。
       */
      let expectedRevisionForSave =
        block.type === "prototype" && prototypeOperationSaveBaseRevision != null
          ? prototypeOperationSaveBaseRevision
          : baseRevisions[block.type];
      if (
        block.type === "prototype" &&
        prototypeOperationsApplied &&
        prototypeOperationEnvelope
      ) {
        const latest = getDocument(req.params.projectId, "prototype");
        if (
          latest &&
          Number(latest.revision) !== Number(expectedRevisionForSave)
        ) {
          const reapplied = applyPrototypeOperations({
            currentHtml: latest.content || "",
            envelope: prototypeOperationEnvelope,
            expectedBaseRevision: prototypeOperationBaseRevision,
            targets: prototypeOperationTargets,
          });
          if (!reapplied.ok) {
            rememberProtoFail(
              `（原型未保存：并行版本校验失败——${reapplied.reason}。其它影响范围未改动。）`,
            );
            continue;
          }
          saveContent = reapplied.html;
          prototypeOperationReceipts = reapplied.receipts;
          prototypeOperationTouchedRefs = reapplied.touchedTargetRefs;
          saveContent = applyPrototypeNavigationForRun(
            saveContent,
            prototypeOperationEnvelope,
          ).html;
          expectedRevisionForSave = latest.revision;
        }
      }
      if (
        !fromFreeChat && scopedPlan &&
        (block.type === "prd" || block.type === "prototype") &&
        scopedPlan.scopes.length &&
        !(block.type === "prototype" && prototypeOperationsApplied)
      ) {
        const latest = getDocument(req.params.projectId, block.type);
        if (
          latest &&
          Number(latest.revision) !== Number(expectedRevisionForSave)
        ) {
          if (block.type === "prd") {
            saveContent = mergePrdByScopeTitles(
              latest.content || "",
              saveContent,
              scopedPrdScopes.length ? scopedPrdScopes : scopedPlan.scopes,
            );
          } else {
            const rebased = mergePrototypeByAllowedScopes(
              latest.content || "",
              saveContent,
              scopedPlan.scopes,
              {
                allowFullPageReplacement: allowScopeFullPageReplacement,
                targetSurfaceIds: canonicalTargetSurfaceIds,
                expectedPlatforms: scopedPlan.scopePlatforms,
              },
            );
            if (!rebased.ok) {
              rememberProtoFail(
                `（原型未保存：并行合并最新版本失败——${rebased.reason || "目标表面已变化"}。其它影响范围未改动。）`,
              );
              continue;
            }
            saveContent = allowScopeFullPageReplacement
              ? markAiFullPageReplacement(rebased.html, scopedPlan.scopes)
              : rebased.html;
          }
          expectedRevisionForSave = latest.revision;
        }
      }
      // 文件级源码编辑、结构化 operations 与传统 HTML 合并最终都走到这里。
      // 自由生成整页必须统一声明 AI 页面归属；不能只在传统 merge 分支打标，
      // 否则 workspace/operations 成功时会残留旧 data-pm-builder，前端便会
      // 用空 bindings 重编译侧栏并错误展示手拖组件工具栏。
      if (
        block.type === "prototype" &&
        !prototypeValidationWorkspace?.completeFileDelivery &&
        allowScopeFullPageReplacement &&
        scopedPlan?.scopes.length
      ) {
        saveContent = markAiFullPageReplacement(
          saveContent,
          scopedPlan.scopes,
        );
      }
      if (block.type === "prototype" && prototypeValidationWorkspace) {
        const latestFormalPrototype = getDocument(
          req.params.projectId,
          "prototype",
        );
        const unifiedCandidate = validatePrototypeCandidate(
          prototypeValidationWorkspace,
          saveContent,
          {
            baseHtml:
              latestFormalPrototype?.content || protoDoc?.content || "",
          },
        );
        if (!unifiedCandidate.ok) {
          rememberProtoFail(
            `（原型未保存：统一源码验收失败——${unifiedCandidate.reason}。正式原型保持不变。）`,
          );
          continue;
        }
        // preview.html 与即将原子写入数据库的内容来自同一份验收结果，
        // 不再允许 Agent 分支各自产生“预览一份、落库另一份”。
        saveContent = unifiedCandidate.html;
      }
      if(block.type==='prototype'){
        try{if (!mobileDirectEdit) await preparePrototypeForSave(saveContent,{preserveSource:prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled,generatedSession:generatedPreviewSession,onPerformance:recordPrototypePreviewTiming,validationMode:"scope",editPlan:prototypeEditPlan,styleIntent:scopedPlan?.userIntent,styleBaseHtml:protoDoc?.content,scopes:prototypeValidationWorkspace?.allowedScopes,surfaceIds:prototypeValidationWorkspace?.allowedSurfaceIds,confirmedPagePlan:prototypeValidationWorkspace?.confirmedPagePlan,signal:clientAbort.signal});}
        catch(error){rememberProtoFail(`（原型未保存：${error instanceof Error?error.message:String(error)}。正式原型保持不变。）`);continue;}
      }
      if (block.type === "requirements" || block.type === "prd") {
        const referencedSources = [
          message,
          ...(block.type === "prd" ? [savedRequirementsContent || reqDoc?.content || ""] : []),
          ...history.filter((item) => item.role === "user").map((item) => item.content).reverse(),
        ];
        saveContent = embedReferencedFlows(saveContent, block.type, referencedSources);
        saveContent = embedReferencedMindmaps(saveContent, block.type, referencedSources);
        if (block.type === "requirements") {
          // 问答使用独立的 AI 问题清单页签展示，不写入需求分析正文。
          saveContent = stripAiQuestionChecklist(saveContent);
          if (clarifiedRequirements) saveContent = stripPendingRequirementsQuestions(saveContent);
          savedRequirementsContent = saveContent;
        } else {
          saveContent = appendAiQuestionChecklist(
            saveContent,
            requirementsInterviewAnswerSource,
          );
        }
      }
      if (!fromFreeChat && block.type === "prd") {
        // Validate the final candidate against the latest formal PRD, including
        // concurrent updates. Scope merging alone does not protect a chapter's
        // existing subsections from a model returning only the requested addition.
        const latestPrd = getDocument(req.params.projectId, "prd");
        const titles = [...new Set(listPrdSections(latestPrd?.content || "")
          .map(section => section.title))];
        const missing = missingPrdSubsections(latestPrd?.content || "", saveContent, titles);
        if (missing.length) {
          const warning = `（PRD 未保存：生成结果遗漏原有小节：${missing.slice(0, 8).join("、")}。请保留现有完整章节后重试；正式 PRD 未被覆盖。）`;
          text = `${text.trim()}\n\n${warning}`;
          if (!getCloudBridge()) {
            db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(text, assistantId);
          }
          logicTracker?.fail("save", warning);
          continue;
        }
      }
      preparedWrites.push({
        type: block.type,
        content: saveContent,
        expectedRevision: expectedRevisionForSave,
        compiledBindings,
        compiledNavOrder,
        prototypeOperationsApplied:
          block.type === "prototype" && prototypeOperationsApplied,
      });
    }

    flushProtoFailNote();

    const expected =
      options?.expectedDeliveries ??
      expectedChatDeliveries({
        message: pureChatMode ? "" : message,
        isPatch,
        scopedTarget: scopedPlan?.changeTarget || null,
      });
    const delivery = evaluateChatDelivery({
      expected: prototypeNoChange ? expected.filter(type => type !== "prototype") : expected,
      saved: preparedWrites,
      assistantText: text,
    });
    if (!delivery.ok) {
      // 所有内容仍在内存预提交区；缺任一正式产物时不触碰文档、绑定或活动记录。
      const missingLabels = delivery.missing
        .map((type) =>
          type === "prototype" ? "原型" : type === "prd" ? "PRD" : "需求分析",
        )
        .join("、");
      const deliveryNote = `（本轮未完成回填：缺少${missingLabels}正式产物，原数据未被覆盖。请重试本轮。）`;
      if (delivery.missing.includes("prototype")) {
        text = buildPrototypeFailureReceipt(
          prototypeWorkspaceFailureReason ||
            prototypeValidationFailureReason ||
            "最终验收未得到可提交的正式原型产物",
        );
      } else if (!text.includes("本轮未完成回填")) {
        text = `${text.trim()}\n\n${deliveryNote}`;
      }
      if (!getCloudBridge()) {
        db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(
          text,
          assistantId,
        );
      }
      const failureDiagnostic=delivery.missing.includes('prototype')?recordPrototypeDiagnostic('delivery_failed',prototypeWorkspaceFailureReason||prototypeValidationFailureReason||'最终验收未得到可提交的正式原型产物'):null;
      if(failureDiagnostic)logicTracker?.fail('validate',`${failureDiagnostic.summary}：${failureDiagnostic.reason}`);
      updateChatRun(runId, {
        status: "failed",
        deliveryStatus: delivery.status,
        failureCode: delivery.status.toUpperCase(),
        failureMessage: failureDiagnostic?`${text}\n\n诊断 [${failureDiagnostic.code}]：${failureDiagnostic.reason}`:deliveryNote,
        resumable: true,
      });
      send({
        type: "delivery_failed",
        code: delivery.status.toUpperCase(),
        message: delivery.missing.includes("prototype") ? text : deliveryNote,
        missing: delivery.missing,
        resumable: true,
      });
    } else {
      const latestDocs = {
        requirements: getDocument(req.params.projectId, "requirements"),
        prd: getDocument(req.params.projectId, "prd"),
        prototype: getDocument(req.params.projectId, "prototype"),
      };
      const finalContent: Record<DocType, string> = {
        requirements: latestDocs.requirements?.content || "",
        prd: latestDocs.prd?.content || "",
        prototype: latestDocs.prototype?.content || "",
      };
      for (const write of preparedWrites) finalContent[write.type] = write.content;

      const bindingRow = !getCloudBridge()
        ? (getDb()
            .prepare(
              `SELECT revision, bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?`,
            )
            .get(req.params.projectId) as
            | { revision: number; bindingsJson: string }
            | undefined)
        : undefined;
      const storedBindings = parseBindingsJson(
        bindingRow?.bindingsJson || getCloudBridge()?.scopeBindingsJson || "[]",
      );
      const plannedBindings = !chatThread?.scopeId && scopedPlan?.newScopes?.length
        ? ensureConfirmedProjectScopeBindings(storedBindings,scopedPlan.newScopes,finalContent.prototype,finalContent.prd,scopedPlan.changeTarget,scopedPlan.generationMode)
        : storedBindings;
      const confirmedBindings=confirmedPagePlan?confirmPrototypeDirectory(plannedBindings,confirmedPagePlan):plannedBindings;
      const deletedPage = !getCloudBridge() && preparedWrites.some(write => write.type === "prototype")
        ? reconcileChatPageDeletion({message: scopedPlan?.userIntent || message, scopeId: currentContextScopeId,
            before: latestDocs.prototype?.content || "", after: finalContent.prototype,
            prd: latestDocs.prd?.content || "", directory: storedBindings}) : null;
      if (deletedPage) {
        finalContent.prd = deletedPage.prd;
        const prdWrite = preparedWrites.find(write => write.type === "prd");
        if (prdWrite) { prdWrite.content = deletedPage.prd; prdWrite.expectedRevision = latestDocs.prd!.revision; }
        else if (deletedPage.prd !== (latestDocs.prd?.content || "")) preparedWrites.push({type:"prd",content:deletedPage.prd,expectedRevision:latestDocs.prd!.revision});
      }
      const currentPageWrite = preparedWrites.find(write => write.type === "prototype" && !write.prototypeOperationsApplied);
      if (currentPageWrite && currentContextScopeId && !deletedPage?.deletedScopeIds.includes(currentContextScopeId)) {
        const indexed = indexGeneratedScopePage(finalContent.prototype, confirmedBindings.bindings, currentContextScopeId);
        if (indexed !== finalContent.prototype) {
          currentPageWrite.content = normalizePrototypeForAcceptance(indexed);
          currentPageWrite.acceptedPrototypeDigest = prototypeContentDigest(currentPageWrite.content);
          finalContent.prototype = currentPageWrite.content;
        }
      }
      const requestedDirectory=fromFreeChat&&requestedScopeAdditions.length
        ?prepareRequestedScopeBindings(storedBindings,requestedScopeAdditions,finalContent.prototype)
        :undefined;
      const directoryBindings=requestedDirectory||confirmedBindings;
      if(requestedDirectory&&requestedDirectory.content!==finalContent.prototype){
        const write=preparedWrites.find(item=>item.type==='prototype');
        if(!write)throw Error('新增页面索引需要随原型一起保存');
        write.content=normalizePrototypeForAcceptance(requestedDirectory.content,latestDocs.prototype?.content||'');
        write.acceptedPrototypeDigest=prototypeContentDigest(write.content);
        finalContent.prototype=write.content;
      }
      const previousBindings = deletedPage ? {bindings:deletedPage.bindings,navOrder:deletedPage.navOrder} : !(fromFreeChat&&requestedScopeAdditions.length)&&preparedWrites.some(write => write.type === "prototype" && !write.prototypeOperationsApplied)
        ? bindGeneratedPrototypeToCurrentPage(finalContent.prototype, latestDocs.prototype?.content || "", directoryBindings, {
            scopeId: currentContextScopeId,
            scopeTitle: effectiveFocusScopeTitle || undefined,
          })
        : directoryBindings;
      const compiledWrite = [...preparedWrites]
        .reverse()
        .find((write) => write.type === "prototype" && write.compiledBindings?.length);
      const shouldSyncBindings = Boolean(deletedPage) || (fromFreeChat&&requestedScopeAdditions.length>0)||preparedWrites.some(
        (write) =>
          (write.type === "prd" || write.type === "prototype") &&
          !(write.type === "prototype" && write.prototypeOperationsApplied),
      );
      let finalBinding:
        | { bindings: ScopeBinding[]; navOrder: string[]; expectedRevision: number }
        | null = null;
      if (shouldSyncBindings) {
        const compiledDirectory = deletedPage ? previousBindings : compiledWrite?.compiledBindings?.length
          ? (() => {
              const bindings = mergeCompiledBindingsPreferStableIds(
                previousBindings.bindings,
                compiledWrite.compiledBindings!,
              );
              return ensureStudioDocumentPages(finalContent.requirements, {
                bindings,
                navOrder: mergeNavOrderPreferExisting(
                  previousBindings.navOrder,
                  bindings.map((binding) => binding.scopeId),
                  canonicalizeNavOrder(bindings, compiledWrite.compiledNavOrder),
                ),
              });
            })()
          : syncScopeBindingsFromPrototype(
              finalContent.requirements,
              finalContent.prd,
              finalContent.prototype,
              previousBindings,
            );
        const synced=deletedPage ? previousBindings : requestedDirectory|| (preparedWrites.some(write=>write.type==='prototype')?bindNewGeneratedScreens(latestDocs.prototype?.content||'',finalContent.prototype,compiledDirectory):compiledDirectory);
        if(!requestedDirectory&&preparedWrites.some(write=>write.type==='prototype'&&write.completeFileDelivery)){
          const editedScopeIds=new Set((fromFreeChat?[currentContextScopeId]:[runBoundScope?.scopeId,chatThread?.scopeId]).filter(Boolean));
          const editedTitles=new Set([...(scopedPlan?.scopes||[]),...focusScopesEarly]);
          synced.bindings=synced.bindings.map(b=>editedScopeIds.has(b.scopeId)||editedTitles.has(b.title||'')||canonicalTargetSurfaceIds.includes(b.surfaceId||'')?{...b,prototypeMode:'ai' as const}:b);
        }
        finalBinding = {
          ...synced,
          expectedRevision:
            bindingRow?.revision || getCloudBridge()?.scopeBindingsRevision || 0,
        };
        for (const write of preparedWrites) {
          if (write.type === "prd") {
            write.content = stampPrdScopeIds(write.content, synced.bindings);
          } else if (write.type === "prototype" && !write.completeFileDelivery) {
            write.content = stampPrototypeScopeIds(write.content, synced.bindings);
          }
        }
      }
      // 节点级 prototype-operations 不重新解析整份 Markdown/HTML，但公共导航
      // 可能同时存在于正式源码和 builder blocks。把已在 HTML 中验收成功的改名
      // 原子同步到同一 scope binding，防止预览层用旧 blocks 覆盖新菜单。
      if (!requestedDirectory && prototypeOperationsApplied && prototypeOperationEnvelope) {
        const targetSurfaceIds = prototypeOperationTargets
          .filter((target) => target.kind === "surface" && target.id)
          .map((target) => target.id!);
        const appliedNavigation = applyPrototypeNavigationForRun(
          finalContent.prototype,
          prototypeOperationEnvelope,
        ).edits;
        const baseBinding = finalBinding || {
          bindings: previousBindings.bindings,
          navOrder: previousBindings.navOrder,
          expectedRevision:
            bindingRow?.revision || getCloudBridge()?.scopeBindingsRevision || 0,
        };
        const synchronized = applyNavigationLabelEditsToBindings(
          baseBinding.bindings,
          appliedNavigation,
          targetSurfaceIds,
        );
        if (synchronized.changed) {
          finalBinding = {
            ...baseBinding,
            bindings: synchronized.bindings,
          };
        }
      }

      for(const write of preparedWrites){if(write.type==='prototype')Object.assign(write,prepareHostPlatformWrite(write.content,write.acceptedPrototypeDigest,finalBinding?.bindings||previousBindings.bindings));}
      for(const write of preparedWrites){if(write.type==='prototype'&&!write.completeFileDelivery){
        write.content=normalizePrototypeForAcceptance(write.content,latestDocs.prototype?.content||'');
        if (!mobileDirectEdit) await preparePrototypeForSave(write.content,{preserveSource:prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled,generatedSession:generatedPreviewSession,onPerformance:recordPrototypePreviewTiming,validationMode:"scope",editPlan:prototypeEditPlan,styleIntent:scopedPlan?.userIntent,styleBaseHtml:protoDoc?.content,scopes:prototypeValidationWorkspace?.allowedScopes,surfaceIds:prototypeValidationWorkspace?.allowedSurfaceIds,confirmedPagePlan:prototypeValidationWorkspace?.confirmedPagePlan,signal:clientAbort.signal});
        write.acceptedPrototypeDigest=prototypeContentDigest(write.content);
      }}
      logicTracker?.done('validate','完整候选与范围绑定已通过本地校验');
      logicTracker?.start('save','正在原子提交文档与范围绑定');
      // 校验后的完整候选先进入持久化事件流；CAS/云端失败仍可恢复草稿。
      for (const write of preparedWrites) {
        send({ type: 'generation_draft', runId, docType: write.type,
          content: write.content, baseRevision: write.expectedRevision,
          ...(write.type === 'prototype' && finalBinding ? {binding: {
            bindings: finalBinding.bindings, navOrder: finalBinding.navOrder,
            revision: finalBinding.expectedRevision,
          }} : {}),
        });
      }

      if (getCloudBridge()) {
        // 云端桥接先完成文档与绑定回写，再向前端发送已保存事件。
        // 避免 UI 提前显示成功，随后云端 CAS 失败而正式数据并未更新。
        const cloudCommitted: Array<{
          type: DocType;
          content: string;
          revision: number;
          updatedAt: string;
          unchanged: boolean;
        }> = [];
        for (const write of preparedWrites) {
          const doc = saveDocumentContent(
            req.params.projectId,
            write.type,
            write.content,
            req.user!.id,
            { expectedRevision: write.expectedRevision,acceptedPrototypeDigest:write.acceptedPrototypeDigest,platformBindings:finalBinding?.bindings||previousBindings.bindings },
          );
          cloudCommitted.push({
            type: write.type,
            content: doc.content,
            revision: doc.revision,
            updatedAt: doc.updatedAt,
            unchanged: doc.revision === write.expectedRevision,
          });
        }
        let cloudBindingRevision: number | null = null;
        if (finalBinding) {
          cloudBindingRevision = bridgeSaveScopeBindings(
            serializeBindingsJson(finalBinding.bindings, finalBinding.navOrder),
            finalBinding.expectedRevision,
          );
        }
        await flushCloudDocumentPuts(getCloudBridge()!);
        if(finalBinding)cloudBindingRevision=getCloudBridge()!.scopeBindingsRevision;
        for (const doc of cloudCommitted) {
          const committed=bridgeGetDocument(req.params.projectId,doc.type);
          if(!committed)throw new Error('云端保存确认缺少文档');
          Object.assign(doc,{content:committed.content,revision:committed.revision,updatedAt:committed.updatedAt,unchanged:committed.revision===preparedWrites.find(write=>write.type===doc.type)!.expectedRevision});
          saved.push({
            type: doc.type,
            revision: doc.revision,
            unchanged: doc.unchanged,
          });
          logicTracker?.done("save", `已保存 ${doc.type}`);
          logicTracker?.done("merge_scope", "已按影响范围合并进现有原型");
          send({
            type: "document_saved",
            runId,
            docType: doc.type,
            content: doc.content,
            revision: doc.revision,
            updatedAt: doc.updatedAt,
            contentHash: createHash("sha256").update(doc.content).digest("hex"),
            unchanged: doc.unchanged,
          });
          if (doc.type === "prototype" && prototypeOperationsApplied) {
            committedPrototypeMutation = {
              revision: doc.revision,
              contentHash: createHash("sha256").update(doc.content).digest("hex"),
              changed: !doc.unchanged,
            };
          }
        }
        if (finalBinding && cloudBindingRevision != null) {
          send({
            type: "scope_bindings_saved",
            runId,
            revision: cloudBindingRevision,
            bindings: finalBinding.bindings,
            navOrder: finalBinding.navOrder,
            updatedAt: new Date().toISOString(),
          });
        }
      } else {
        if(fromFreeChat&&(preparedWrites.length||finalBinding))recordProjectAutoSnapshot(req.params.projectId,'before-free-chat-save');
        const committed = commitLocalDocumentMutation({
          projectId: req.params.projectId,
          userId: req.user!.id,
          writes: preparedWrites,
          allowPrototypeSurfaceDeletion: Boolean(deletedPage),
          allowedDeletedSurfaceIds: deletedPage?.deletedSurfaceIds,
          binding: finalBinding
            ? {
                bindingsJson: serializeBindingsJson(
                  finalBinding.bindings,
                  finalBinding.navOrder,
                ),
                expectedRevision: finalBinding.expectedRevision,
              }
            : null,
        });
        for (const doc of committed.documents) {
          saved.push({
            type: doc.type,
            revision: doc.revision,
            unchanged: doc.unchanged,
          });
          logicTracker?.done("save", `已保存 ${doc.type}`);
          logicTracker?.done("merge_scope", "已按影响范围合并进现有原型");
          send({
            type: "document_saved",
            runId,
            docType: doc.type,
            content: doc.content,
            revision: doc.revision,
            updatedAt: doc.updatedAt,
            contentHash: createHash("sha256").update(doc.content).digest("hex"),
            unchanged: doc.unchanged,
          });
          if (doc.type === "prototype" && prototypeOperationsApplied) {
            committedPrototypeMutation = {
              revision: doc.revision,
              contentHash: createHash("sha256").update(doc.content).digest("hex"),
              changed: !doc.unchanged,
            };
          }
        }
        if (finalBinding && committed.bindingRevision != null) {
          send({
            type: "scope_bindings_saved",
            runId,
            revision: committed.bindingRevision,
            bindings: finalBinding.bindings,
            navOrder: finalBinding.navOrder,
            updatedAt: committed.updatedAt,
          });
        }
      }
      updateChatRun(runId, {
        deliveryStatus: "delivered",
      });
      if (committedPrototypeMutation && prototypeOperationsApplied) {
        send({
          type: "prototype_mutation_committed",
          runId,
          baseRevision: prototypeOperationBaseRevision,
          revision: committedPrototypeMutation.revision,
          contentHash: committedPrototypeMutation.contentHash,
          changed: committedPrototypeMutation.changed,
          targetRefs: prototypeOperationTouchedRefs,
          receipts: prototypeOperationReceipts,
        });
      }
    }

    const committedPrototype = saved.find(
      (item) => item.type === "prototype",
    );
    if (delivery.ok && committedPrototype && expected.includes("prototype")) {
      // 所有 Agent 的最终文案只认 Host 提交结果。源码、结构化 operations、
      // 传统 artifact 都不能把模型自己的“已完成”表述带到最终消息中。
      const path: PrototypeDeliveryPath = prototypeOperationsApplied
        ? "structured_operations"
        : prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled
          ? "source_workspace"
          : "artifact";
      text = buildPrototypeSuccessReceipt({
        changed: !committedPrototype.unchanged,
        browserVerificationSkipped: generatedPreviewSession.unavailable||mobileDirectEdit,
        interactionPlanUnavailable:prototypeEditPlan.interactions?.recognition==='unavailable',
        deliveryVerified:!generatedPreviewSession.unavailable&&!mobileDirectEdit,
        requiredInteractionCount:prototypeEditPlan.interactions?.required.length,
        path,
      });
      if (!getCloudBridge()) {
        db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(
          text,
          assistantId,
        );
      }
    }

    if(delivery.ok&&fromFreeChat&&requestedScopeAdditions.length)text+='\n\n影响范围已处理：'+[...new Set(requestedScopeAdditions.map(item=>item.title))].join('、')+'。';

    // 需求分析落库后：同步正式正文进对话产物，并剥掉模型误带的第二份访谈表单。
    if (savedRequirementsContent) {
      let nextText = syncRequirementsArtifactInAssistantText(
        text,
        savedRequirementsContent,
      );
      nextText = stripReqClarifyFormFromAssistantText(nextText);
      if (nextText !== text) {
        text = nextText;
        if (!getCloudBridge()) {
          db.prepare(
            `UPDATE chat_messages SET content = ? WHERE id = ?`,
          ).run(text, assistantId);
        }
      }
    }

    // 生成 PRD 回合：对话里也不展示误出的原型 HTML（已禁止落库）
    if (isDocWriteWithoutProto) {
      const stripped = stripArtifactBlocksByType(text, ["prototype"]);
      if (stripped.removed.length) {
        text = `${stripped.text}\n\n（本回合是写文档，不是生成原型：已忽略 AI 误输出的原型。请用「下一步 → 生成原型」并填写结构化表单。）`;
        if (!getCloudBridge()) {
          db.prepare(
            `UPDATE chat_messages SET content = ? WHERE id = ?`,
          ).run(text, assistantId);
        }
      }
      // 清掉「原型未保存」误导提示（本回合本就不该写原型）
      text = text
        .replace(/（原型未保存[：:][^）]*）/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (
        isGeneratePrdTurn &&
        !saved.some((s) => s.type === "prd") &&
        !/<artifact\s+type=["']prd["']/i.test(text)
      ) {
        const miss =
          "（未得到有效 PRD：AI 未按「生成 PRD」输出文档，请再点一次「根据需求分析生成 PRD」。不要跳去画原型。）";
        if (!text.includes("未得到有效 PRD")) {
          text = `${text.trim()}\n\n${miss}`;
        }
        if (!getCloudBridge()) {
          db.prepare(
            `UPDATE chat_messages SET content = ? WHERE id = ?`,
          ).run(text, assistantId);
        }
      }
    }

    // 收尾：仍挂着的步骤标完成（无产物时也结束清单）
    logicTracker?.settle({
      saved: saved.length > 0,
      saveDetail: saved.length
        ? `已保存 ${saved.map((s) => s.type).join("、")}`
        : "本轮无文档落库",
    });

    if (delivery.ok) {
      addActivity(
        req.params.projectId,
        req.user!.id,
        activityTitle,
        saved.length
          ? `已保存 ${saved.map((s) => s.type).join("、")}`
          : message.slice(0, 40),
      );
    }

    text = writeChatExecutionMeta(text, {...executionSource,...(executionNative?{nativeOutput:true,nativeEvents:executionNativeEvents}:{}),savedDocs:saved.map(doc=>doc.type).filter((type):type is 'requirements'|'prd'|'prototype'=>type==='requirements'||type==='prd'||type==='prototype'),elapsedMs:Math.max(0,Date.now()-executionStartedAt),tools:executionTools,...(executionReasoning?{reasoning:executionReasoning}:{}),...(executionMessages?{messages:executionMessages}:{})});
    if (!getCloudBridge()) db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text,assistantId);
    const cloudStore = getCloudBridge();
    if (cloudStore) {
      try {
        await flushCloudDocumentPuts(cloudStore);
        await appendCloudChatMessages(cloudStore, req.params.projectId, [
          { role: "user", content: storeMessage },
          { role: "assistant", content: text },
        ]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`云端回写失败：${msg}`);
      }
    }

    if (delivery.ok) {
      updateChatRun(runId, {
        status: "succeeded",
        deliveryStatus: "delivered",
        failureCode: "",
        failureMessage: "",
        resumable: false,
      });
    }

    send({
      type: "assistant_message",
      ...executionSource,
      runId,
      id: assistantId,
      content: text,
      createdAt: at,
      saved,
    });
    send({ type: "end", mode });
    pendingAssistantMessageId = null;
  };

  if (inferredIntent) attachScopeDirectoryHint();

  // 用户主动结束访谈时直接汇总，不再交给 AI 判断是否继续追问。
  if (req.body?.completeClarification === true && isReqClarifyFormAnswers(message)) {
    const allAnswers = collectReqClarifyAnswerMessages(history, message);
    const checklist = appendAiQuestionChecklist("", allAnswers) || "## AI 问题清单\n\n本次需求澄清已结束，暂无已回答的问题。";
    const completeMessage = [
      "已按你的选择结束需求澄清，并汇总已回答内容。未回答的问题不视为已确认。",
      `<ai-question-checklist>\n${checklist}\n</ai-question-checklist>`,
    ].join("\n\n");
    send({ type: "delta", text: completeMessage });
    await finishAssistant(completeMessage, (chatAgent?.agent || "demo") as AgentId, "需求澄清完成", { expectedDeliveries: [] });
    if (!res.writableEnded) res.end();
    return;
  }

  /**
   * 用户显式开启的提问模式。系统工具直接读取当前对话、需求分析、PRD
   * 和原型源码来生成针对性问题；本回合不写入任何正式文档。
   */
  if (
    interactionMode === "question" &&
    (!commandMessage || isReqClarifyFormAnswers(message))
  ) {
    if (!chatAgent) {
      const failure =
        "无法生成针对性问题：当前没有可用的 AI Agent。请先启用 Hermes、DeepSeek、Codex 或 Cursor。";
      send({ type: "status", phase: "error", message: failure });
      send({ type: "delta", text: failure });
      await finishAssistant(failure, "demo", "AI 提问失败", {
        expectedDeliveries: [],
      });
      if (!res.writableEnded) res.end();
      return;
    }
    const recentConversation = executionHistory
      .slice(-12)
      .map((item) => `${item.role === "user" ? "用户" : "AI"}：${item.content}`)
      .join("\n\n");
    const documentContext = [
      `【当前需求分析】\n${String(reqDoc?.content || "暂无").slice(0, 18000)}`,
      `【当前 PRD】\n${String(prdDoc?.content || "暂无").slice(0, 18000)}`,
      `【当前原型源码】\n${String(protoDoc?.content || "暂无").slice(0, 24000)}`,
    ].join("\n\n");
    const allAnswers = collectReqClarifyAnswerMessages(history, message);
    try {
      const generated = await generateDynamicGrillMeForm({
        agent: chatAgent.agent,
        brief: `【本轮提问主题】\n${message}\n\n【最近对话】\n${recentConversation}\n\n${documentContext}`,
        discoveryAnswers:
          "用户已手动开启提问模式。请阅读当前对话和三类正式文档，提出能推进当前需求的针对性问题。",
        interviewAnswers: allAnswers || undefined,
        allowComplete: !mobilePolicy.continuousQuestions && isReqClarifyFormAnswers(message),
        continuous: mobilePolicy.continuousQuestions,
        userId: req.user!.id,
        signal: clientAbort.signal,
        send,
      });
      if (generated.complete) {
        const checklist = appendAiQuestionChecklist("", allAnswers);
        const completeMessage = [
          "本轮提问已完成，未发现需要继续确认的关键问题。",
          `<ai-question-checklist>\n${checklist}\n</ai-question-checklist>`,
        ].join("\n\n");
        send({
          type: "status",
          phase: "streaming",
          message: "系统工具已确认信息充分，正在汇总 AI 问题清单",
        });
        send({ type: "delta", text: completeMessage });
        await finishAssistant(
          completeMessage,
          chatAgent.agent as AgentId,
          "AI 提问完成",
          { expectedDeliveries: [] },
        );
        if (!res.writableEnded) res.end();
        return;
      }
      const questionMessage = generated.message
        .replace('"title": "AI 需求访谈"', '"title": "AI 提问"')
        .replace(
          '"description": "以下问题由 AI 根据当前 Brief 和此前回答动态生成。请全部回答；提交后 AI 会继续判断是否需要下一轮，信息充分后再生成需求分析。"',
          mobilePolicy.continuousQuestions ? '"description": "回答后继续探讨，你可以随时补充或切换话题。"' : '"description": "以下问题由 AI 根据当前对话、需求分析、PRD 和原型动态生成。回答后可继续提问，或使用上方按钮生成文档与原型。"',
        );
      send({
        type: "status",
        phase: "streaming",
        message: `系统工具已生成 ${generated.questionCount} 个针对性问题`,
      });
      send({ type: "delta", text: questionMessage });
      await finishAssistant(
        questionMessage,
        chatAgent.agent as AgentId,
        "AI 提问",
        { expectedDeliveries: [] },
      );
    } catch (error) {
      const failure = `AI 提问失败：${error instanceof Error ? error.message : String(error)}。请重试本轮。`;
      send({ type: "status", phase: "error", message: failure });
      send({ type: "delta", text: failure });
      await finishAssistant(
        failure,
        chatAgent.agent as AgentId,
        "AI 提问失败",
        { expectedDeliveries: [] },
      );
    }
    if (!res.writableEnded) res.end();
    return;
  }

  // 已有完整需求但尚无固化绑定时，禁止修改路径临时重解析 PRD 或默认第一屏。
  if (
    !scopedPlan &&
    freeIntent === "modify" &&
    projectScopeTitles.length === 0 &&
    hasDesignTriad({
      requirements: reqDoc?.content,
      prd: prdDoc?.content,
      prototype: protoDoc?.content,
    })
  ) {
    const structureError =
      "影响范围结构不完整：未找到已固化的 scope_bindings。请先在联动设置中完成唯一绑定后再修改。";
    send({ type: "status", phase: "error", message: structureError });
    send({ type: "delta", text: structureError });
    await finishAssistant(
      structureError,
      (chatAgent?.agent || "demo") as AgentId,
      "影响范围结构不完整",
    );
    if (!res.writableEnded) res.end();
    return;
  }

  /**
   * discovery 选择“澄清需求”后，先返回 Grill Me 风格的必答访谈。
   * 其它非原型模式直接进入需求分析 Skill。
   */
  if (shouldStartRequirementsInterview(message)) {
    if (!chatAgent) {
      const failure =
        "无法动态生成访谈问题：当前没有可用的 AI Agent。请先在 Agent 配置中启用 Hermes、DeepSeek、Codex 或 Cursor 后重试。";
      send({ type: "status", phase: "error", message: failure });
      send({ type: "delta", text: failure });
      await finishAssistant(failure, "demo", "AI 需求访谈生成失败");
      if (!res.writableEnded) res.end();
      return;
    }
    try {
      const generated = await generateDynamicGrillMeForm({
        agent: chatAgent.agent,
        brief: extractOriginalBriefForGrill(executionHistory, message),
        discoveryAnswers: message,
        userId: req.user!.id,
        signal: clientAbort.signal,
        send,
      });
      if (generated.complete) {
        throw new Error("首次访谈未生成问题");
      }
      send({
        type: "status",
        phase: "streaming",
        message: `${generated.skillLabel} 已生成 ${generated.questionCount} 个针对性问题`,
      });
      send({ type: "delta", text: generated.message });
      await finishAssistant(
        generated.message,
        chatAgent.agent as AgentId,
        "AI 需求访谈",
      );
    } catch (error) {
      const failure = `动态访谈问题生成失败：${error instanceof Error ? error.message : String(error)}。请重试本轮。`;
      send({ type: "status", phase: "error", message: failure });
      send({ type: "delta", text: failure });
      await finishAssistant(
        failure,
        chatAgent.agent as AgentId,
        "AI 需求访谈生成失败",
      );
    }
    if (!res.writableEnded) res.end();
    return;
  }

  /**
   * 每轮访谈回答后再次调用 grill-me：有关键缺口就继续提问，信息充分
   * 才放行到下方需求分析 Skill。整个循环不设置固定轮数。
   */
  if (isReqClarifyFormAnswers(message)) {
    const allAnswers = collectReqClarifyAnswerMessages(history, message);
    const originalBrief = extractOriginalBriefForGrill(executionHistory, message);
    const discoveryAnswers = [...history]
      .reverse()
      .find(
        (item) =>
          item.role === "user" &&
          /^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(item.content),
      )?.content || "未找到 discovery 选择，按需求分析流程处理。";
    if (!chatAgent) {
      const failure =
        "无法继续 AI 需求访谈：当前没有可用的 AI Agent。请先在 Agent 配置中启用 Hermes、DeepSeek、Codex 或 Cursor 后重试。";
      send({ type: "status", phase: "error", message: failure });
      send({ type: "delta", text: failure });
      await finishAssistant(failure, "demo", "AI 需求访谈生成失败");
      if (!res.writableEnded) res.end();
      return;
    }
    try {
      const decision = await generateDynamicGrillMeForm({
        agent: chatAgent.agent,
        brief: originalBrief,
        discoveryAnswers,
        interviewAnswers: allAnswers,
        allowComplete: true,
        userId: req.user!.id,
        signal: clientAbort.signal,
        send,
      });
      if (!decision.complete) {
        send({
          type: "status",
          phase: "streaming",
          message: `${decision.skillLabel} 发现仍有关键缺口，继续追问 ${decision.questionCount} 个问题`,
        });
        send({ type: "delta", text: decision.message });
        await finishAssistant(
          decision.message,
          chatAgent.agent as AgentId,
          "AI 需求访谈",
          { expectedDeliveries: [] },
        );
        if (!res.writableEnded) res.end();
        return;
      }
      if (isClarifyPipeline(discoveryAnswers)) {
        const checklist = appendAiQuestionChecklist("", allAnswers);
        const completeMessage = [
          "需求澄清已完成。你可以先查看 AI 问题清单，确认后再生成需求分析。",
          `<ai-question-checklist>\n${checklist}\n</ai-question-checklist>`,
        ].join("\n\n");
        send({
          type: "status",
          phase: "streaming",
          message: `${decision.skillLabel} 已确认信息充分，正在汇总 AI 问题清单`,
        });
        send({ type: "delta", text: completeMessage });
        await finishAssistant(
          completeMessage,
          chatAgent.agent as AgentId,
          "需求澄清完成",
          { expectedDeliveries: [] },
        );
        if (!res.writableEnded) res.end();
        return;
      }
      requirementsInterviewAnswerSource = allAnswers;
      agentMessage = `${message}

【原始 Brief】
${originalBrief}

【grill-me 已确认的信息：全部访谈问答】
${allAnswers}`;
      send({
        type: "status",
        phase: "thinking",
        message: `${decision.skillLabel} 已确认信息充分，正在调用需求分析 Skill…`,
      });
    } catch (error) {
      const failure = `AI 需求访谈判断失败：${error instanceof Error ? error.message : String(error)}。请重试本轮。`;
      send({ type: "status", phase: "error", message: failure });
      send({ type: "delta", text: failure });
      await finishAssistant(
        failure,
        chatAgent.agent as AgentId,
        "AI 需求访谈判断失败",
      );
      if (!res.writableEnded) res.end();
      return;
    }
  }

  if(fromFreeChat&&naturalDirectoryOnly&&requestedScopeAdditions.length){
    send({type:'status',phase:'thinking',message:'正在登记影响范围…'});
    await finishAssistant('已按本轮要求处理影响范围。',(chatAgent?.agent||'demo') as AgentId,'新增影响范围并绑定页面',{expectedDeliveries:[]});
    if(!res.writableEnded)res.end();
    return;
  }

  /** 路径 B：新需求 → discovery 结构化表单 */
  if (
    interactionMode !== "chat" &&
    interactionMode !== "modify" &&
    (forceFlowDiscoveryForm ||
      forceFirstTurnForm ||
      shouldOfferDiscoveryForm({
        message,
        history,
        requirements: reqDoc?.content,
        prd: prdDoc?.content,
        prototype: protoDoc?.content,
        scopeTitleCount: projectScopeTitles.length,
        intent: freeIntent ?? undefined,
      }))
  ) {
    const formMsg = buildDiscoveryFormMessage();
    send({
      type: "status",
      phase: "streaming",
      message: "识别为新需求，请先确认生成模式…",
    });
    send({ type: "delta", text: formMsg });
    await finishAssistant(
      formMsg,
      (chatAgent?.agent || "demo") as AgentId,
      "快速确认",
    );
    if (!res.writableEnded) res.end();
    return;
  }

  /**
   * 路径 A：涉及修改需求 → change_scope（影响范围 + 改动范围）
   * 提交后再查项目情况并渲染到 PRD / 原型
   */
  if (offerChangeScopeForm) {
    const allScopeTitles = collectChangeScopeTitles({
      requirements: docsCtx.requirements,
      prd: docsCtx.prd,
      projectScopeTitles,
    });
    // The thread supplies the default selection, never the directory's available choices.
    const scopeTitles = chatThread?.scopeId
      ? allScopeTitles.filter(title => title === runBoundScope?.scopeTitle)
      : allScopeTitles;
    const emptyAction=emptyChangeScopeAction({scopeTitles,requirements:docsCtx.requirements,prd:docsCtx.prd,prototype:docsCtx.prototype});
    if(emptyAction && chatThread?.scopeId){
      const reply=emptyAction==='create'
        ? '当前需求还没有可修改的影响范围，请先确认生成方式。\n\n'+buildDiscoveryFormMessage()
        : '当前需求已有文档，但影响范围目录为空或尚未建立绑定，暂时无法确定可修改的页面。请先在左侧目录中补建或恢复影响范围，再重新发送修改要求。已有文档保持不变。';
      send({type:'status',phase:'streaming',message:emptyAction==='create'?'新需求：请确认生成方式':'缺少影响范围目录，未执行修改'});
      send({type:'delta',text:reply});
      await finishAssistant(reply,(chatAgent?.agent||'demo') as AgentId,emptyAction==='create'?'快速确认':'影响范围待完善',{expectedDeliveries:[]});
      if(!res.writableEnded)res.end();return;
    }
    const formMsg = buildChangeScopeFormMessage({
      userMessage: message,
      scopeTitles,
      projectWide: !chatThread?.scopeId,
      prototypeHtml: docsCtx.prototype,
      scopeBindings: bindings,
      currentScopeTitle: runBoundScope?.scopeTitle || effectiveFocusScopeTitle || null,
      guessedScopes: guessScopesFromMessage(message, scopeTitles),
      guessedTarget: guessChangeTarget(message),
    });
    send({
      type: "status",
      phase: "streaming",
      message: "修改模式：请确认影响范围与改动方式…",
    });
    send({ type: "delta", text: formMsg });
    await finishAssistant(
      formMsg,
      (chatAgent?.agent || "demo") as AgentId,
      "确认修改范围",
    );
    if (!res.writableEnded) res.end();
    return;
  }

  /** 无本机 CLI 时：局部改原型走演示模式 */
  if (!chatAgent && isPatch) {
    const patchPlan = buildChatLogicPlan({
      message: agentMessage,
      isPatch: true,
      skillKind: "prototype",
      changeTarget: parsePatchPrototypeMessage(message)?.changeTarget || null,
    });
    logicTracker = createLogicTracker(send, patchPlan.steps, {
      title: patchPlan.title,profile:"chat:demo:patch",timingStore:new GenerationTimingStore(getDb()),
    });
    logicTracker.start("parse");
    logicTracker.done("parse");
    logicTracker.start('mode','已确定点选范围');
    logicTracker.done('mode');
    logicTracker.start("ai", "演示模式改写中…");
    send({
      type: "status",
      phase: "thinking",
      message: "演示模式：正在局部修改原型…",
    });
    try {
      const full = demoPatchPrototype(
        protoDoc?.content || "",
        message,
        prdDoc?.content || "",
      );
      send({ type: "delta", text: full });
      logicTracker.done("ai");
      await finishAssistant(full, "demo", "演示 · 局部改原型");
    } catch (err) {
      logicTracker.failRunning(
        err instanceof Error ? err.message : String(err),
      );
      send({
        type: "error",
        message: err instanceof Error ? err.message : String(err),
      });
      send({ type: "end", mode: "demo" });
    }
    if (!res.writableEnded) res.end();
    return;
  }

  let active = chatAgent!;
  const genModeSelected =
    scopedPlan?.generationMode ||
    parseGenerationModeFromText(agentMessage) ||
    DEFAULT_PROTOTYPE_GENERATION_MODE;
  const logicPlan = buildChatLogicPlan({
    message: agentMessage,
    isPatch,
    skillKind,
    generationMode: genModeSelected,
    changeTarget: scopedPlan?.changeTarget || null,
    hasImages: chatImagePaths.length > 0,
  });
  if (!pureChatMode && (skillKind === 'requirements' || skillKind === 'prd' || skillKind === 'prototype')) {
    send({type:'document_task',docType:skillKind});
  }
  logicTracker = createLogicTracker(send, logicPlan.steps, {
    title: logicPlan.title,profile:`chat:${active}:${skillKind}:${genModeSelected}`,timingStore:new GenerationTimingStore(getDb()),
  });

  const planStepIds = new Set(logicPlan.steps.map((s) => s.id));
  // 修改路径：查项目情况（原型及文档数据）
  if (planStepIds.has("digest")) {
    send({
      type: "status",
      phase: "thinking",
      message: "正在查项目情况（原型及文档数据）…",
    });
    logicTracker?.start("digest", "查项目情况（原型及文档数据）…");
    logicTracker?.done("digest");
  }
  if (planStepIds.has("scope")) {
    logicTracker?.start("scope", "确认修改范围…");
    logicTracker?.done("scope");
  }
  if (planStepIds.has("parse")) {
    logicTracker?.start("parse", "解析点选区域…");
    logicTracker?.done("parse");
  }

  const chatHasImages = chatImagePaths.length > 0;
  if (!chatHasImages) {
    logicTracker?.skip("ocr");
  } else {
    // 识图与生成同一次 Agent 调用，完成前不要标 done（否则步骤提前绿完像卡住）
    logicTracker?.start(
      "ocr",
      `已附带 ${chatImagePaths.length} 张参考图，模型正在结合参考图处理本轮修改…`,
    );
  }

  if (planStepIds.has("mode")) {
    logicTracker?.start(
      "mode",
      `生成模式：${genModeSelected}`,
    );
  }
  let effectiveGenMode = genModeSelected;
  if (
    genModeSelected === "library" &&
    req.user?.id &&
    (skillKind === "prototype" ||
      isPatch ||
      Boolean(scopedPlan))
  ) {
    const resolved = resolveGenerationModeForPrompt({
      userId: req.user.id,
      mode: "library",
      matchTexts: [
        agentMessage,
        docsCtx.requirements || "",
        docsCtx.prd || "",
      ],
    });
    effectiveGenMode = resolved.effectiveMode;
    logicTracker?.done(
      "library",
      resolved.note ||
        (resolved.effectiveMode === "library"
          ? "已匹配原型库条目"
          : "未匹配，已降级系统组件"),
    );
    logicTracker?.done(
      "mode",
      resolved.note ||
        (resolved.effectiveMode === "library"
          ? "原型库"
          : "已降级为系统组件"),
    );
  } else {
    if (planStepIds.has("mode")) logicTracker?.done("mode");
    if (planStepIds.has("library") && genModeSelected !== "library") {
      logicTracker?.skip("library", "本轮未使用原型库模式");
    }
  }

  send({
    type: "status",
    phase: "thinking",
    message:
      logicPlan.title === "对话"
        ? `${active.label} 正在回复…`
        : `${active.label} 正在思考…`,
  });

  if (isPatch) {
    send({
      type: "status",
      phase: "thinking",
      message:
        "正在按选中区域改写并合并进现有原型（点选外不动）；若属内容变更会同步对应 PRD…",
    });
  }
  if (scopedPlan) {
    send({
      type: "status",
      phase: "thinking",
      message: `按确认范围改动：${scopedPlan.scopes.join("、")}（${
        scopedPlan.changeTarget === "prototype_only"
          ? "只改原型"
          : scopedPlan.changeTarget === "prd_only"
            ? "只改 PRD"
            : "原型与 PRD"
      }）…`,
    });
  }

  if (chatImagePaths.length) {
    send({
      type: "status",
      phase: "ocr",
      message: `${active.label} 正在查看参考图并处理本轮修改（已附带 ${chatImagePaths.length} 张）…`,
    });
  }

  // 进入 AI 主步骤（组件模式时 map 即长时间等待点）
  if (effectiveGenMode === "free" || isPatch || skillKind !== "prototype") {
    logicTracker?.start(
      "ai",
      `任务已提交，等待 ${active.label} 返回…`,
    );
  } else {
    logicTracker?.start(
      "map",
      `${active.label} 正在将需求转化为系统组件…`,
    );
  }

  let full = "";
  let nextSessionId: string | null =
    active.agent === "hermes" && !chatHasImages && !executionScopeDiffersFromThread
      ? getHermesSession(req.params.projectId, threadId)
      : null;
  let visionFailedAfterRetries = false;

  const onStreamStart = () => {
    if (!logicTracker) return;
    const mapRunning = logicTracker.steps.some(
      (s) => s.id === "map" && s.status === "running",
    );
    logicTracker.start(mapRunning ? "map" : "ai", "AI 开始输出…");
  };

  let prototypeWorkspaceFailureReason = "";
  let prototypePreviewRetryable = true;
  let prototypeWorkspaceValidated = false;
  let prototypeWorkspaceDeliveryEnabled = Boolean(prototypeSourceWorkspace);
  const hydratePrototypeFromWorkspace = async (reply: string): Promise<string> => {
    if (!prototypeSourceWorkspace || !prototypeWorkspaceDeliveryEnabled) {
      return reply;
    }
    const deliveredArtifact=[...parseArtifactBlocks(reply)].reverse().find(block=>block.type==='prototype')?.content;
    const candidate = validatePrototypeWorkspaceDelivery(prototypeSourceWorkspace,deliveredArtifact);
    if (!candidate.ok) {
      prototypeWorkspaceValidated = false;
      // 每次文件重写后都必须保留最新验收结果。旧的 `||=` 会把首次失败
      // 永久锁住，导致后续 CSS 修复即使改变了源码，状态机仍按旧原因分支。
      prototypeWorkspaceFailureReason = isExplicitImageRecognitionFailure(reply)
        ? "参考图片未能读取或识别，请确认附件可用后重试"
        : candidate.reason;
      recordPrototypeDiagnostic("source_validation",prototypeWorkspaceFailureReason);
      return stripArtifactBlocksByType(reply, ["prototype"]).text;
    }
    try{validateRequestedDirectory(candidate.html);if (!mobileDirectEdit) await preparePrototypeForSave(candidate.html,{preserveSource:prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled,generatedSession:generatedPreviewSession,onPerformance:recordPrototypePreviewTiming,validationMode:"scope",editPlan:prototypeEditPlan,styleIntent:scopedPlan?.userIntent,styleBaseHtml:protoDoc?.content,scopes:prototypeSourceWorkspace.allowedScopes,surfaceIds:prototypeSourceWorkspace.allowedSurfaceIds,confirmedPagePlan:prototypeSourceWorkspace.confirmedPagePlan,signal:clientAbort.signal});}
    catch(error){if(error && typeof error === "object" && "retryable" in error && error.retryable === false) prototypePreviewRetryable=false;prototypeWorkspaceValidated=false;prototypeWorkspaceFailureReason=error instanceof Error?error.message:String(error);recordPrototypeDiagnostic("preview_validation",prototypeWorkspaceFailureReason);return stripArtifactBlocksByType(reply,['prototype']).text;}
    prototypeWorkspaceValidated = true;
    prototypeWorkspaceFailureReason = "";
    const withoutTransportHtml = stripArtifactBlocksByType(reply, [
      "prototype",
    ]).text.trim();
    const prdCandidate = validatePrototypeSourceWorkspacePrd(
      prototypeSourceWorkspace,
    );
    const prdArtifact =
      prototypeSourceWorkspace.requirePrdUpdate && prdCandidate.ok
        ? `\n\n<artifact type="prd">\n${prdCandidate.content}\n</artifact>`
        : "";
    return `${withoutTransportHtml}\n\n<artifact type="prototype">\n${candidate.html}\n</artifact>${prdArtifact}`.trim();
  };

  const workspaceStreamOptions = prototypeSourceWorkspace
    ? {
        sourceWorkspace: prototypeSourceWorkspace,
        suppressAssistantDeltas: true,
        // 截图任务通常先分段写 DOM、最后再写 CSS。文件监控若在中间态
        // 首次“可编译”时就 SIGTERM Agent，会稳定留下只有 class 的裸 HTML。
        // 因此视觉任务必须等待 Agent 正常结束，再执行完整源码验收；普通
        // 文本修改仍保留稳定文件提前完成机制以缩短等待时间。
        sourceWorkspaceCompletionProbe: prototypeSourceWorkspace.completeFileDelivery || chatImagePaths.length
          ? null
          : () =>
              validatePrototypeSourceWorkspace(prototypeSourceWorkspace).ok &&
              validatePrototypeSourceWorkspacePrd(prototypeSourceWorkspace).ok,
      }
    : {};

  let imageRepairAttempts = 0;
  const canRepairImage = () => !mobileDirectEdit && (!chatHasImages || imageRepairAttempts < 1);
  try {
    if (chatHasImages) {
      // 所选 Agent 的失败必须原样报告，不能换供应商后覆盖原始错误。
      const visionStartedAt = Date.now();
      try {
        const result = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
          agent: active.agent,
          reasoningMode: selectedReasoningMode,
          message: agentMessage,
          history: executionHistory,
          freeChat:freeChatContext,
          docs: docsCtx,
          skill,
          hermesSessionId: null,
          extras: promptExtras,
          lightChat: freeIntent === "other",
          imagePaths: chatImagePaths,
          signal: clientAbort.signal,
          send,
          onStreamStart,
          ...workspaceStreamOptions,
        });
        full = result.full;
        visionFailedAfterRetries = isExplicitImageRecognitionFailure(full);
      } catch (visionErr) {
        if(visionErr instanceof ExecutionClarificationError)throw visionErr;
        if (isAbortLikeError(visionErr, clientAbort.signal)) throw asAbortError(visionErr);
        visionFailedAfterRetries = true;
        throw new Error(`${active.label} 截图任务执行失败（未切换 Agent）：${visionErr instanceof Error ? visionErr.message : String(visionErr)}`);
      } finally {
        console.log(`[chat-vision] run=${runId} agent=${active.agent} elapsedMs=${Date.now() - visionStartedAt} failed=${visionFailedAfterRetries}`);
      }
    } else {
      try {
        const result = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
          agent: active.agent,
          reasoningMode: selectedReasoningMode,
          message: agentMessage,
          history: executionHistory,
          freeChat:freeChatContext,
          docs: docsCtx,
          skill,
          hermesSessionId: nextSessionId,
          extras: promptExtras,
          lightChat: freeIntent === "other",
          imagePaths: chatImagePaths,
          signal: clientAbort.signal,
          send,
          onStreamStart,
          ...workspaceStreamOptions,
        });
        full = result.full;
        visionFailedAfterRetries = isExplicitImageRecognitionFailure(full);
        if (result.sessionId) nextSessionId = result.sessionId;
      } catch (firstErr) {
        // 用户点停止后绝不能再发起第二次 Hermes（旧逻辑会「又发送一条」）
        if (isAbortLikeError(firstErr, clientAbort.signal)) {
          throw asAbortError(firstErr);
        }
        if (!mobileDirectEdit && active.agent === "hermes" && nextSessionId && !prototypeSourceWorkspace && isExpiredAgentSessionError(firstErr)) {
          if (clientAbort.signal.aborted) throw asAbortError();
          setHermesSession(req.params.projectId, null, threadId);
          nextSessionId = null;
          send({
            type: "status",
            phase: "thinking",
            message: "会话已过期，正在用完整上下文重试…",
          });
          logicTracker?.start("ai", "会话过期，正在重试…");
          const result = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
            agent: "hermes",
            reasoningMode: selectedReasoningMode,
            message: agentMessage,
            history: executionHistory,
            freeChat:freeChatContext,
            docs: docsCtx,
            skill,
            hermesSessionId: null,
            extras: promptExtras,
            lightChat: freeIntent === "other",
            imagePaths: chatImagePaths,
            signal: clientAbort.signal,
            send,
            onStreamStart,
            ...workspaceStreamOptions,
          });
          full = result.full;
          if (result.sessionId) nextSessionId = result.sessionId;
        } else {
          throw firstErr;
        }
      }
    }

    if (prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled) {
      full = await hydratePrototypeFromWorkspace(full);
      if (!prototypeWorkspaceFailureReason) {
        send({
          type: "status",
          phase: "streaming",
          message: generatedPreviewSession.unavailable ? UNVERIFIED_PREVIEW_NOTICE : "源码与隔离预览完整性检查通过，正在准备原子提交；业务交互由智能体自检…",
        });
      }
    }

    // 截图生成的视觉完整性属于源码验收本身，必须紧跟首次文件验收执行。
    // 不能依赖后面的“是否缺少聊天 artifact”判断：文件已发生改动时，通用
    // 交付层可能认为已有产物，从而让裸 HTML 绕过 CSS 专项修复。
    if (
      canRepairImage() &&
      prototypeSourceWorkspace &&
      prototypeWorkspaceDeliveryEnabled &&
      !prototypeWorkspaceValidated &&
      /截图页面包含\s*\d+\s*个需要检查的自定义 class.*有效 CSS|补充完整 <style>/i.test(
        prototypeWorkspaceFailureReason,
      ) &&
      !visionFailedAfterRetries &&
      !clientAbort.signal.aborted
    ) {
      send({
        type: "status",
        phase: "thinking",
        message: `${active.label} 已生成页面结构，正在自动补齐截图视觉样式…`,
      });
      send({ type: "stream_reset", message: "正在补齐页面 CSS…" });
      const cssRepairMessage = `${agentMessage}

【截图视觉 CSS 定向修复 — 必须执行】
上一轮源码验收结果：${prototypeWorkspaceFailureReason}

现在只做以下工作：
1. 打开当前 workspace 的 prototype.html，定位授权页面 ${prototypeSourceWorkspace.allowedSurfaceIds.join("、") || prototypeSourceWorkspace.allowedScopes.join("、")}。
2. 保留现有 DOM、业务文案、id、data-scope 与交互，不要重新生成裸 HTML。
3. 在该 .screen 根节点内部写入 scope-local <style>，逐个为该页面所有自定义 class 补齐真实 CSS。
4. 必须根据参考截图还原布局、分栏、宽高、间距、颜色、字体、边框、卡片、表格与响应式表现；禁止只写 display:block 或空规则应付校验。
5. 完成前重新读取该 .screen，核对每个 class 都能在局部 <style> 或内联 style 中找到定义；没有全部补齐就继续修改，禁止结束。
6. 只修改 prototype.html 文件，最终回复只写一句完成摘要，不要输出源码。`;
      if (chatHasImages) imageRepairAttempts += 1;
      const cssRepair = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
        agent: active.agent,
          reasoningMode: selectedReasoningMode,
        message: cssRepairMessage,
        history: executionHistory,
        freeChat:freeChatContext,
        docs: docsCtx,
        skill,
        hermesSessionId: null,
        extras: promptExtras,
        lightChat: false,
        imagePaths: chatImagePaths,
        signal: clientAbort.signal,
        send,
        onStreamStart,
        ...workspaceStreamOptions,
      });
      if (cssRepair.full.trim()) full = cssRepair.full;
      full = await hydratePrototypeFromWorkspace(full);
      if (prototypeWorkspaceValidated) {
        send({
          type: "status",
          phase: "streaming",
          message: "截图视觉样式已补齐并通过源码验收，正在准备原子提交…",
        });
      }
      if (active.agent === "hermes" && cssRepair.sessionId) {
        nextSessionId = cssRepair.sessionId;
        setHermesSession(req.params.projectId, cssRepair.sessionId, threadId);
      }
    }

    // 生成 PRD：漏标签但正文已是 PRD 时，按 DeepSeek 一样补标签，不要冲掉已写成的稿
    if (isGeneratePrdMessage(agentMessage)) {
      full = ensureExpectedDocumentArtifacts(full, ["prd"]);
    }
    // 生成 PRD 却没出 PRD（常误去画原型）：清会话后强制重试一次
    if (
      canRepairImage() &&
      isGeneratePrdMessage(agentMessage) &&
      !visionFailedAfterRetries &&
      !/<artifact\s+type=["']prd["']/i.test(full) &&
      !looksLikePrdMarkdown(full) &&
      !clientAbort.signal.aborted
    ) {
      send({
        type: "status",
        phase: "thinking",
        message: "未得到 PRD，正在按「只写 PRD」重试…",
      });
      send({ type: "stream_reset" });
      logicTracker?.start("ai", "未得到 PRD，强制重试…");
      if (active.agent === "hermes") {
        setHermesSession(req.params.projectId, null, threadId);
        nextSessionId = null;
      }
      const retryMessage = `${agentMessage}

【系统纠错 — 必须遵守】
上一轮你没有输出 <artifact type="prd">，却去写原型或声称 PRD 已齐。
本回合只允许输出完整 Markdown PRD，包在 <artifact type="prd">...</artifact> 中。
禁止：prototype、完整 HTML、<!DOCTYPE、question-form。`;
      if (chatHasImages) imageRepairAttempts += 1;
      const retry = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
        agent: active.agent,
          reasoningMode: selectedReasoningMode,
        message: retryMessage,
        history: executionHistory,
        freeChat:freeChatContext,
        docs: docsCtx,
        skill,
        hermesSessionId: null,
        extras: promptExtras,
        lightChat: false,
        imagePaths: chatImagePaths,
        signal: clientAbort.signal,
        send,
        onStreamStart,
        // PRD correction is an artifact task; never re-open the prototype file task.
      });
      if (retry.full.trim()) full = mergeChatRepairDeliveries(full,retry.full,["prd"]);
      if (retry.sessionId) nextSessionId = retry.sessionId;
    }

    if (active.agent === "hermes" && nextSessionId) {
      setHermesSession(req.params.projectId, nextSessionId, threadId);
    }

    // 通用交付纠错：模型只说“好的/我会修改”但没交正式 artifact 时，
    // 同一 run 内强制重试一次；仍失败再由 delivery gate 明确标记失败。
    const expectedForRun = expectedChatDeliveries({
      message: pureChatMode ? "" : message,
      isPatch,
      scopedTarget: scopedPlan?.changeTarget || null,
    });
    if (!pureChatMode) {
      full = ensureExpectedDocumentArtifacts(full, expectedForRun);
    }
    const presentTypes = new Set(parseArtifactBlocks(full).map((b) => b.type));
    const presentPrototypeOperations = parseRunOperations(full);
    let prototypeOperationsPreflightReason = "";
    let prototypeArtifactPreflightReason = "";
    if (requiresPrototypeOperations) {
      presentTypes.delete("prototype");
      if (!presentPrototypeOperations) {
        prototypeOperationsPreflightReason = "未返回 prototype-operations";
      } else if (!presentPrototypeOperations.ok) {
        prototypeOperationsPreflightReason = presentPrototypeOperations.reason;
      } else {
        const latestPrototype = getDocument(req.params.projectId, "prototype");
        const preflight = applyPrototypeOperations({
          currentHtml: latestPrototype?.content || protoDoc?.content || "",
          envelope: presentPrototypeOperations.envelope,
          expectedBaseRevision: prototypeOperationBaseRevision,
          targets: prototypeOperationTargets,
        });
        if (!preflight.ok) {
          prototypeOperationsPreflightReason = preflight.reason;
        } else {
          const navigationEdit = applyPrototypeNavigationForRun(
            preflight.html,
            presentPrototypeOperations.envelope,
          );
          const unifiedCandidate = prototypeValidationWorkspace
            ? validatePrototypeCandidate(
                prototypeValidationWorkspace,
                navigationEdit.html,
                {
                  baseHtml:
                    latestPrototype?.content || protoDoc?.content || "",
                },
              )
            : ({ ok: true } as const);
          prototypeOperationsPreflightReason = unifiedCandidate.ok
            ? ""
            : unifiedCandidate.reason;
        }
      }
      if (!prototypeOperationsPreflightReason) presentTypes.add("prototype");
    }
    // 首次生成/整页重绘不能只凭“出现过 prototype 标签”就算交付。
    // Hermes 可能在思考文字中写出 `<artifact>...</artifact>` 示例，旧逻辑
    // 会跳过自动纠错，直到最终落库才发现没有任何可预览 screen。
    if (prototypeWorkspaceValidated) {
      // prototype.html 已由 Host 编译、隔离预览和范围验收；它不是聊天
      // artifact，不能再被旧的回复预检误判为缺少产物并触发第二轮生成。
      presentTypes.add("prototype");
    }
    if (
      shouldRunPrototypeArtifactPreflight({
        expectedPrototype: expectedForRun.includes("prototype"),
        requiresPrototypeOperations,
        sourceWorkspaceValidated: prototypeWorkspaceValidated,
      })
    ) {
      prototypeArtifactPreflightReason = validatePrototypeArtifactDelivery(
        full,
        {
          prd: docsCtx.prd || prdDoc?.content || "",
          allowedScopes: focusScopesEarly.length
            ? focusScopesEarly
            : undefined,
          validateCandidate: prototypeValidationWorkspace
            ? (candidate) => validatePrototypeCandidate(prototypeValidationWorkspace, candidate, {
                baseHtml: isDiscoveryPrototypeTurn ? "" : getDocument(req.params.projectId, "prototype")?.content || protoDoc?.content || "",
                writePreview: false,
              })
            : undefined,
        },
      );
      if (prototypeArtifactPreflightReason) {
        presentTypes.delete("prototype");
      }
    }
    const checkReplyPreview=async(reply:string):Promise<string>=>{
      try{
        let candidate=parseArtifactBlocks(reply).find(block=>block.type==='prototype')?.content||'';
        const operations=parseRunOperations(reply);
        if(requiresPrototypeOperations&&operations?.ok){
          const applied=applyPrototypeOperations({currentHtml:getDocument(req.params.projectId,'prototype')?.content||protoDoc?.content||'',envelope:operations.envelope,expectedBaseRevision:prototypeOperationBaseRevision,targets:prototypeOperationTargets});
          if(!applied.ok)return applied.reason;
          candidate=applyPrototypeNavigationForRun(applied.html,operations.envelope).html;
        }
        if(!candidate.trim())return '';
        if(looksLikeComponentsPrototypeJson(candidate))candidate=compileComponentsPrototype(candidate,{prd:docsCtx.prd||'',confirmedPagePlan}).html;
        if(prototypeValidationWorkspace){const validated=validatePrototypeCandidate(prototypeValidationWorkspace,candidate,{baseHtml:getDocument(req.params.projectId,'prototype')?.content||protoDoc?.content||'',writePreview:false});if(!validated.ok)return validated.reason;candidate=validated.html;}
        validateRequestedDirectory(candidate);if (!mobileDirectEdit) await preparePrototypeForSave(candidate,{preserveSource:prototypeSourceWorkspace?.completeFileDelivery && prototypeWorkspaceDeliveryEnabled,generatedSession:generatedPreviewSession,onPerformance:recordPrototypePreviewTiming,validationMode:"scope",editPlan:prototypeEditPlan,styleIntent:scopedPlan?.userIntent,styleBaseHtml:protoDoc?.content,scopes:prototypeValidationWorkspace?.allowedScopes,surfaceIds:prototypeValidationWorkspace?.allowedSurfaceIds,confirmedPagePlan:prototypeValidationWorkspace?.confirmedPagePlan,signal:clientAbort.signal});return '';
      }catch(error){if(error && typeof error === "object" && "retryable" in error && error.retryable === false) prototypePreviewRetryable=false;return error instanceof Error?error.message:String(error);}
    };
    if(presentTypes.has('prototype')&&!prototypeWorkspaceValidated){const reason=await checkReplyPreview(full);if(reason){prototypeArtifactPreflightReason=reason;presentTypes.delete('prototype');}}
    let missingBeforeCommit = expectedForRun.filter(
      (type) => !presentTypes.has(type),
    );
    if (!fromFreeChat && missingBeforeCommit.includes("prototype") && scopedPlan && !hasExplicitEditPlan && isPrototypeScopeSelectionConflict(full)) {
      const scopeForm = fromFreeChat ? "请直接说明本次还需要修改哪个页面或弹窗，我会结合当前对话继续处理。" : buildChangeScopeFormMessage({
        userMessage: scopedPlan.userIntent,
        scopeTitles: scopedPlan.scopes,
        prototypeHtml: protoDoc?.content || "",
        scopeBindings: bindings,
        currentScopeTitle: effectiveFocusScopeTitle || scopedPlan.scopes[0],
        guessedScopes: scopedPlan.scopes,
        guessedTarget: scopedPlan.changeTarget,
      });
      const reply = `本次选择的原型范围未覆盖需要修改的表单，请确认下方弹窗或抽屉后继续修改。\n\n${scopeForm}`;
      send({ type: "stream_reset", message: "请确认实际需要修改的原型范围" });
      send({ type: "delta", text: reply });
      await finishAssistant(reply, active.agent as AgentId, "确认原型修改范围", { expectedDeliveries: [] });
      if (!res.writableEnded) res.end();
      return;
    }
    let automaticPrototypeRepairs = 0;
    let previousPrototypeRepairReason='';
    for (let repairRound = 0;
      // Keep repair bounded; a second targeted pass can finish remaining fields/dependencies.
      repairRound < 2 && !prototypeValidationWorkspace?.completeFileDelivery && !prototypeValidationWorkspace?.autonomousEdit && shouldRepairPrototypeFailure(prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || '') && prototypePreviewRetryable && canRepairImage() && missingBeforeCommit.length &&
      !visionFailedAfterRetries && !clientAbort.signal.aborted;
      repairRound += 1
    ) {
      automaticPrototypeRepairs += 1;
      const fallbackToOperations =
        !fromFreeChat && !prototypeSourceWorkspace?.completeFileDelivery &&
        missingBeforeCommit.includes("prototype") &&
        !fullHtmlArtifact &&
        shouldFallbackPrototypeWorkspaceToOperations({
          workspace: prototypeSourceWorkspace,
          failureReason: prototypeWorkspaceFailureReason,
          targetCount: prototypeOperationTargets.length,
        });
      const firstWorkspaceFailure = prototypeWorkspaceFailureReason;
      if (fallbackToOperations && prototypeSourceWorkspace) {
        // 这是同一 Agent 的第二种交付模式，不是切换模型。只有文件进程已经
        // 正常结束且源码零改动才启用；结构化结果仍会在 finishAssistant 中
        // 经过 hash、nodeId、范围、意图覆盖与最终数据库事务验收。
        resetPrototypeSourceWorkspace(prototypeSourceWorkspace);
        prototypeWorkspaceDeliveryEnabled = false;
        prototypeWorkspaceValidated = false;
        prototypeWorkspaceFailureReason = "";
        requiresPrototypeOperations = true;
        send({
          type: "status",
          phase: "thinking",
          message: `${active.label} 未写入源码文件，正在由同一 Agent 改用结构化安全写入…`,
        });
      }
      const deliveryFailureText = prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || "";
      const repairDiagnostic=recordPrototypeDiagnostic("automatic_repair",deliveryFailureText||"未收到可回填产物",repairRound+1);
      const interactionRepairRule = fromFreeChat ? "" : prototypeInteractionRepairInstruction(deliveryFailureText);
      const acceptanceRepairRule=fromFreeChat ? "按原始需求自行修复实际错误，保留正确改动；删除、替换和迁移以用户要求为准，不按旧控件或范围清单恢复内容。" : prototypeRepairGuidance(deliveryFailureText,previousPrototypeRepairReason);
      previousPrototypeRepairReason=deliveryFailureText;
      send({
        type: "status",
        phase: "thinking",
        message: interactionRepairRule
          ? `${active.label} 正在补全交互并重新验收…`
          : prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason
          ? `${active.label} 正在补齐修改内容并检查预览…`
          : "未收到可回填产物，正在自动纠正一次…",
      });
      send({type:'status',phase:'thinking',message:`自动修复 ${repairRound+1}/2：${repairDiagnostic.summary}，正在交给同一智能体修复。`});
      send({ type: "stream_reset", message: interactionRepairRule ? "正在补全交互并重新验收…" : "正在重新生成正式产物…" });
      const chromeRepair = webPageChromeRepairInstruction(deliveryFailureText);
      const draftRepair = draftPrototypeRepairInstruction(deliveryFailureText);
      const htmlRepair = requiresPrototypeOperations ? "" : chromeRepair || draftRepair;
      const fileDelivery = Boolean(prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled);
      const required = missingBeforeCommit
        .map((type) =>
          type === "prototype" && fileDelivery
            ? "直接完成当前工作目录 prototype.html 的真实源码编辑"
            : type === "prototype" && requiresPrototypeOperations && !htmlRepair
              ? "一份 type=prototype-operations 的 artifact；标签内必须是完整、可被 JSON.parse 解析的 JSON 对象"
              : `一份 type=${type} 的完整 artifact`,
        )
        .join("、");
      const sourceRetryRule =
        prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled
        ? "禁止在回复中粘贴 HTML/artifact；必须使用文件工具读写 prototype.html，完成后重新读取文件自检。"
        : "禁止在正式答复前输出 HTML 设计草稿、伪标签或实现计划；禁止用省略号、same shell 或伪代码代替整段页面，页码里的省略号可以保留。prototype artifact 内必须是完整组件 JSON，或包含真实 .screen/.modal/.drawer 的完整 HTML；必须逐字段输出完整值。";
      const fallbackCanonicalSource = fallbackToOperations
        ? prototypeOperationTargets
            .map(
              (target) =>
                `--- canonical-target:${target.ref}:start ---\n${target.html}\n--- canonical-target:${target.ref}:end ---`,
            )
            .join("\n\n")
        : "";
      const fallbackProtocol = fallbackToOperations
        ? buildPrototypeOperationsPrompt({
            baseRevision: prototypeOperationBaseRevision,
            targets: prototypeOperationTargets,
            confirmedRequirements: confirmedPrototypeRequirements,
                  intent: scopedPlan?.userIntent,
          })
        : "";
      const mobileRepairRule = mobilePrototypeRepairInstruction(prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || "");
      const sharedScriptRepairRule=dynamicScriptRepairInstruction(prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || "");
      const fileRepairTask = prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled
        ? `【当前候选定向修复】本轮原始业务要求：${prototypeSourceWorkspace.userIntent}。当前文件已含上一轮候选。保留已经实现的页面、字段和交互，只修复下面的验收问题；不要重新设计，不重复扫描旧页面或读取全文件多遍，不重做已完成工作。原始完整规范仍在 TASK.md，只有缺少必要细节时再按相关章节读取。\n${buildPrototypeSourceWorkspacePrompt(prototypeSourceWorkspace)}`
        : htmlRepair
          ? stripStructuredPrototypeProtocol(agentMessage)
          : agentMessage;
      const repairingPrototype = missingBeforeCommit.includes("prototype");
      const retryMessage = !repairingPrototype
        ? `本轮仅补齐缺失文档：${missingBeforeCommit.join("、")}。业务要求：${scopedPlan?.userIntent || message}。此前原型已完成并通过预检，严禁重新生成或修改原型，不输出 prototype/prototype-operations。只输出缺失文档的完整 artifact。`
        : fallbackToOperations && !htmlRepair
        ? `${prototypeOperationsFallbackTask}\n\n【自动切换交付路径】文件进程已正常结束，但没有修改 prototype.html（${firstWorkspaceFailure}）。不要再使用文件工具；请基于下面的正式目标源码返回结构化操作。\n\n${fallbackCanonicalSource}\n\n${fallbackProtocol}${wantsBothDocs ? "\n\n本轮还要求同步修改 PRD；除 prototype-operations 外，必须同时返回一份完整的 <artifact type=\"prd\">。" : ""}`
        : `${fileRepairTask}\n\n【交付纠错】上一轮没有可保存的正式产物${deliveryFailureText ? `：${deliveryFailureText}` : ""}。本轮必须实际完成：${required}。${sourceRetryRule}必须覆盖用户明确列出的每一项增删改；不要只回复“好的”或复述任务。${htmlRepair ? `\n${htmlRepair}` : ""}${mobileRepairRule}\n${sharedScriptRepairRule}\n${interactionRepairRule}\n${acceptanceRepairRule}`;
      if (chatHasImages) imageRepairAttempts += 1;
      const retry = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
        agent: active.agent,
          reasoningMode: selectedReasoningMode,
        message: retryMessage,
        history: prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled ? [] : [...executionHistory, { role: "assistant", content: full }],
        freeChat:freeChatContext,
        docs: fallbackToOperations
          ? { ...docsCtx, prototype: undefined }
          : docsCtx,
        skill: repairingPrototype ? skill : undefined,
        hermesSessionId: null,
        extras: promptExtras,
        lightChat: false,
        imagePaths: chatImagePaths,
        signal: clientAbort.signal,
        send,
        onStreamStart,
        ...(!repairingPrototype || fallbackToOperations ? {} : workspaceStreamOptions),
      });
      if (retry.full.trim()) full = mergeChatRepairDeliveries(full,retry.full,missingBeforeCommit);
      if (repairingPrototype && prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled) {
        full = await hydratePrototypeFromWorkspace(full);
      }
      if (active.agent === "hermes" && retry.sessionId) {
        nextSessionId = retry.sessionId;
        setHermesSession(req.params.projectId, retry.sessionId, threadId);
      }
      // Repair the actual failed candidate, then recheck before deciding on
      // another attempt. Never persist a substitute blank or broken page.
      full = ensureExpectedDocumentArtifacts(full, expectedForRun);
      const repairedTypes = new Set(parseArtifactBlocks(full).map(block => block.type));
      if (prototypeWorkspaceValidated) repairedTypes.add("prototype");
      if (requiresPrototypeOperations) break; // Operations keep their hash/CAS commit gate.
      if (expectedForRun.includes("prototype") && !prototypeWorkspaceValidated) {
        prototypeArtifactPreflightReason = validatePrototypeArtifactDelivery(full, {
          prd: docsCtx.prd || prdDoc?.content || "",
          allowedScopes: focusScopesEarly.length ? focusScopesEarly : undefined,
          validateCandidate: prototypeValidationWorkspace ? candidate => validatePrototypeCandidate(prototypeValidationWorkspace, candidate, {
            baseHtml: isDiscoveryPrototypeTurn ? "" : getDocument(req.params.projectId, "prototype")?.content || protoDoc?.content || "",
            writePreview: false,
          }) : undefined,
        });
        if (prototypeArtifactPreflightReason) repairedTypes.delete("prototype");
      }
      if(repairedTypes.has('prototype')){const reason=await checkReplyPreview(full);if(reason){prototypeArtifactPreflightReason=reason;repairedTypes.delete('prototype');}}
      missingBeforeCommit = expectedForRun.filter(type => !repairedTypes.has(type));
    }

    // 既有原型的按范围修改如果返回了整页壳、重复 surface 或重画后的低保留率 HTML，
    // 不能直接结束让用户手工重试。用同一份 canonical source 再做一次定向纠正；
    // 正式原型仍由 finishAssistant 内的完整闸门校验，纠正失败也绝不落库。
    const scopedPrototypeRepairReasons = (reply: string): string[] => {
      // File, operations and artifact delivery share candidate preflight now.
      // Avoid running a second legacy fragment gate against its full document.
      if (prototypeValidationWorkspace) return [];
      if (
        !scopedPlan ||
        (scopedPlan.changeTarget !== "prototype_only" &&
          scopedPlan.changeTarget !== "both") ||
        !(protoDoc?.content || "").trim()
      ) {
        return [];
      }
      if (requiresPrototypeOperations) return [];
      if (parseRunOperations(reply)?.ok) return [];
      const prototypeBlock = [...parseArtifactBlocks(reply)]
        .reverse()
        .find((block) => block.type === "prototype");
      if (!prototypeBlock) return [];
      const candidate = sanitizePrototypeCandidateSource(prototypeBlock.content);
      // 系统组件 JSON 要先在正式提交阶段编译成 HTML，不能用 HTML 编辑闸门误判。
      if (looksLikeComponentsPrototypeJson(candidate)) return [];
      const reasons: string[] = [];
      const structureErr = validatePrototypeStructureComplete(
        candidate,
        scopedPlan.scopes,
      );
      if (structureErr) reasons.push(structureErr);
      const canonical = validateCanonicalPrototypeEdit(
        protoDoc!.content,
        candidate,
        scopedPlan.scopes,
        scopedPlan.userIntent,
        {
          allowFullPageReplacement: allowScopeFullPageReplacement,
          allowMissingSurfaceCreation:
            isInitialPrototypeSurfaceCreation,
          allowDynamicDocument: fullHtmlArtifact,
          targetSurfaceIds: canonicalTargetSurfaceIds,
        },
      );
      reasons.push(...canonical.reasons);
      // Compatibility artifact agents must see merge/interaction failures in
      // this retry stage, not discover them only after finishAssistant starts.
      if (!reasons.length) {
        const merged = mergePrototypeByAllowedScopes(protoDoc!.content, candidate, scopedPlan.scopes, {
          allowFullPageReplacement: allowScopeFullPageReplacement,
          targetSurfaceIds: canonicalTargetSurfaceIds,
          expectedPlatforms: scopedPlan.scopePlatforms,
        });
        if (!merged.ok) reasons.push(merged.reason || "局部原型交互未通过验收");
      }
      return [...new Set(reasons)].slice(0, 5);
    };

    const unsafeScopedPrototypeReasons = scopedPrototypeRepairReasons(full);
    if (
      automaticPrototypeRepairs === 0 &&
      prototypePreviewRetryable &&
      canRepairImage() &&
      unsafeScopedPrototypeReasons.length &&
      !visionFailedAfterRetries &&
      !clientAbort.signal.aborted
    ) {
      send({
        type: "status",
        phase: "thinking",
        message: "返回原型偏离正式源码，正在按所选页面自动纠正…",
      });
      send({
        type: "stream_reset",
        message: "正在重新生成安全的局部修改…",
      });
      const targetDescription = canonicalTargetSurfaceIds.length
        ? canonicalTargetSurfaceIds.map((id) => `id=\"${id}\"`).join("、")
        : scopedPlan!.scopes.map((scope) => `data-scope=\"${scope}\"`).join("、");
      const scopedRepairInstruction = prototypeSourceWorkspace
        ? `${agentMessage}\n\n【原型安全纠错 — 最高优先级】\n上一轮源码被拒绝：${unsafeScopedPrototypeReasons.join("；")}。\n这不是重新设计任务。重新读取 prototype.html，只在 ${targetDescription} 对应的授权源码内修正。\n禁止改写公共侧栏、顶栏或其它 screen/modal/drawer；用户没有点名的 DOM、class、属性、文案必须保持不变。\n请直接编辑文件并自检，最终回复不要粘贴 HTML 或 artifact。`
        : fullHtmlArtifact
          ? `${agentMessage}\n\n【原型安全纠错 — 最高优先级】\n上一轮原型被拒绝：${unsafeScopedPrototypeReasons.join("；")}。\n${SIMPLE_PROTOTYPE_PRESENTATION_RULE}\n不要重写整份原型，不要返回 prototype-operations，也不要交绘制函数。\n只返回 ${targetDescription} 这些根节点，根标签和 id 必须与正式源码一致。把要看见的内容和点击事件直接写进去。没点名的页面和弹窗不要输出。只输出一份 prototype artifact。`
          : `${agentMessage}\n\n【原型安全纠错 — 最高优先级】\n上一轮原型被拒绝：${unsafeScopedPrototypeReasons.join("；")}。\n这不是重新设计任务。必须以 canonical-surface-source 中的正式源码为底稿做逐节点修改。\n只针对 ${targetDescription} 返回最小 prototype-operations，禁止返回整页 HTML 或 prototype artifact。\n保留稳定节点 ID、既有脚本和未修改节点；只执行用户明确要求的增删改，不得重画页面。`;
      if (chatHasImages) imageRepairAttempts += 1;
      const retry = await streamAgentChat({
          mobileDirect: mobileDirectEdit,
          userId: req.user!.id,
          browserScope:browserChatScope(req.params.projectId,threadId),
        agent: active.agent,
          reasoningMode: selectedReasoningMode,
        message: scopedRepairInstruction,
        history: executionHistory,
        freeChat:freeChatContext,
        docs: docsCtx,
        skill,
        hermesSessionId: null,
        extras: promptExtras,
        lightChat: false,
        imagePaths: chatImagePaths,
        signal: clientAbort.signal,
        send,
        onStreamStart,
        ...workspaceStreamOptions,
      });
      if (retry.full.trim()) full = retry.full;
      if (prototypeSourceWorkspace) full = await hydratePrototypeFromWorkspace(full);
      if (active.agent === "hermes" && retry.sessionId) {
        nextSessionId = retry.sessionId;
        setHermesSession(req.params.projectId, retry.sessionId, threadId);
      }
    }

    const gated = gateChatResponseForImages(full, hasImageAttachments);
    if (gated.blockedArtifacts) {
      send({
        type: "status",
        phase: "ocr_failed",
        message: "图片识别失败，请重试",
      });
      logicTracker?.fail("ocr", "图片识别失败");
    } else if (chatHasImages) {
      logicTracker?.done("ocr", "参考图已处理");
    }
    if (clientAbort.signal.aborted) {
      const err = new Error("已取消生成");
      err.name = "AbortError";
      throw err;
    }
    await finishAssistant(gated.content, active.agent, `${active.label} 对话`);
  } catch (err) {
    if(err instanceof ExecutionClarificationError){
      assertCurrentRun();const id=nanoid(),at=nowIso(),content='修改前需要确认：\n\n'+err.questions.map((q,i)=>`${i+1}. ${q}`).join('\n')+'\n\n正式文档未修改。';
      if(!getCloudBridge())db.prepare("INSERT INTO chat_messages(id,project_id,thread_id,role,content,created_at) VALUES(?,?,?,'assistant',?,?)").run(id,projectId,threadId,content,at);
      else await appendCloudChatMessages(getCloudBridge()!,projectId,[{role:'user',content:storeMessage},{role:'assistant',content}]);
      updateChatRun(runId,{status:'succeeded',deliveryStatus:'no_result',failureCode:'',failureMessage:'',resumable:true});
      logicTracker?.done('ai','已识别需要确认的业务口径');send({type:'assistant_message',...executionSource,runId,id,content,createdAt:at,saved:[]});send({type:'end',mode:active.agent});return;
    }
    const errMsg = err instanceof Error ? err.message : String(err);
    if (err instanceof Error && err.name === "TerminatedChatRunError") {
      // 服务重启、停止按钮或新任务已把本轮置为终态。绝不允许迟到结果
      // 再次覆盖状态或保存正式文档。
      logicTracker?.failRunning("任务已结束，迟到结果已丢弃");
      return;
    }
    const aborted =
      (err instanceof Error && err.name === "AbortError") ||
      /已取消生成/.test(errMsg) ||
      clientAbort.signal.aborted;
    if (!getCloudBridge() && pendingAssistantMessageId) {
      const failureText = aborted
        ? "本轮原型修改已停止，正式数据保持不变。"
        : `原型修改未执行。\n\n（本轮未完成回填：${errMsg}。正式数据保持不变。）`;
      db.prepare(`UPDATE chat_messages SET content = ? WHERE id = ?`).run(
        failureText,
        pendingAssistantMessageId,
      );
      pendingAssistantMessageId = null;
    }
    if (aborted) {
      updateChatRun(runId, {
        status: "cancelled",
        failureCode: "CANCELLED",
        failureMessage: "已取消生成",
        resumable: true,
      });
      logicTracker?.failRunning("已取消");
      send({ type: "status", phase: "cancelled", message: "已取消生成" });
      send({ type: "end", mode: active.agent, cancelled: true });
    } else {
      updateChatRun(runId, {
        status: "failed",
        deliveryStatus: "delivery_failed",
        failureCode: "AGENT_ERROR",
        failureMessage: errMsg,
        resumable: true,
      });
      console.warn("[chat-agent]", {runId, reason:errMsg});
      const publicAgentMessage = publicHermesFailure(err) || "本次处理尚未完成确认，已保留本轮要求，可继续处理。";
      logicTracker?.failRunning(publicAgentMessage);
      if (/Authentication Fails|api key:.*invalid|HTTP 401/i.test(errMsg)) {
        setHermesSession(req.params.projectId, null, threadId);
      }
      send({
        type: "error",
        message: publicAgentMessage,
      });
      send({ type: "end", mode: active.agent });
    }
  } finally {
    streamBuffer.flush();
    if (!res.writableEnded) res.end();
  }
  }; // end runChat

  try {
    if (req.cloudDataBase && req.cloudToken && req.user) {
      try {
        const store = getCloudBridge()||await loadCloudBridgeStore(
          req.cloudDataBase,
          req.cloudToken,
          req.user,
          req.params.projectId,
          threadId,
        );
        await runWithCloudBridge(store, runChat);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        updateChatRun(runId, { status: clientAbort.signal.aborted ? "cancelled" : "failed", deliveryStatus: "delivery_failed",
          failureCode: err instanceof ChatAttachmentError ? "ATTACHMENT_UNAVAILABLE" : "BRIDGE_ERROR", failureMessage: msg, resumable: true });
        if (clientAbort.signal.aborted) {
          /* 已取消，不再报桥接错误 */
        } else if (!res.headersSent) {
          res.status(err instanceof ChatAttachmentError ? 422 : 502).json({ error: msg || "云端数据桥接失败" });
        } else {
          try {
            res.write(
              `data: ${JSON.stringify({ type: "error", message: msg })}\n\n`,
            );
            res.write(`data: ${JSON.stringify({ type: "end" })}\n\n`);
          } catch {
            /* ignore */
          }
          res.end();
        }
      }
    } else {
      await runChat();
    }
  } catch (err) {
    const aborted =
      clientAbort.signal.aborted ||
      (err instanceof Error &&
        (err.name === "AbortError" || /已取消生成/.test(err.message)));
    if (aborted) {
      if (!res.headersSent) {
        res.status(499).json({ error: "已取消生成", cancelled: true });
      } else if (!res.writableEnded) {
        try {
          res.write(
            `data: ${JSON.stringify({ type: "status", phase: "cancelled", message: "已取消生成" })}\n\n`,
          );
          res.write(
            `data: ${JSON.stringify({ type: "end", cancelled: true })}\n\n`,
          );
        } catch {
          /* ignore */
        }
        res.end();
      }
    } else {
      const failureMessage = err instanceof Error ? err.message : String(err);
      console.warn("[chat-route]", {runId, reason:failureMessage});
      const publicFailureMessage = publicHermesFailure(err) || (err instanceof ChatAttachmentError ? failureMessage : "本次处理尚未完成，已保留本轮要求和原有内容，可继续处理。");
      updateChatRun(runId, {
        status: "failed",
        deliveryStatus: "delivery_failed",
        failureCode: "BRIDGE_OR_ROUTE_ERROR",
        failureMessage,
        resumable: true,
      });
      // Express 4 不会自动接住 async handler 的 reject；继续 throw 会直接终止
      // 开发服务，继而让左图右 PRD 的后续请求全部变成 500/ECONNREFUSED。
      if (!res.headersSent) {
        res.status(err instanceof ChatAttachmentError ? 422 : 500).json({ error: publicFailureMessage });
      } else if (!res.writableEnded) {
        try {
          res.write(
            `data: ${JSON.stringify({ type: "error", message: publicFailureMessage })}\n\n`,
          );
          res.write(`data: ${JSON.stringify({ type: "end" })}\n\n`);
        } catch {
          /* ignore */
        }
        res.end();
      }
    }
  } finally {
    clearInterval(recognitionHeartbeat);
    cleanupChatAttachments();
    req.off("aborted", onClientGone);
    res.off("close", onResponseOrSocketClosed);
    req.socket?.off("close", onResponseOrSocketClosed);
    chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
  }
});
