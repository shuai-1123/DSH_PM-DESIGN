import {useHarnessDocumentRefresh} from '../../../../../../src/useDocumentRefresh';
import {DocumentAutosaveIndicator,DocumentAutosaveNotice} from './DocumentAutosaveIndicator';
import {keepManualPrdDraft,wouldErasePrdBody} from "../../../shared/prdDraftSafety.js";
import {needsLegacyPrototypeNavigation} from '../../../shared/prototypeNavigationContract';
import {inspectLegacyPrototypeDirectory} from '../../../shared/legacyPrototypeDirectory';
import {useDocumentAutosave} from '../useDocumentAutosave';
import {historicalPrototypeBindings} from '../chatPrototypeDirectory';
import {prototypeHtmlDocuments,documentForSurface,replaceHtmlDocument} from '../../../shared/prototypeHtmlDocuments';
import {currentGeneratingPage} from '../prototypeCurrentGeneration';
import {PrototypeCurrentPageGeneration} from './PrototypeCurrentPageGeneration';
import {useCanvasLive} from '../prototypeCanvasLive';
import {PrototypeCanvasPanel} from './PrototypeCanvasPanel';
import {ProgressivePrototypePreview} from './ProgressivePrototypePreview';
import {visibleProgressivePreview,type PrototypeProgressivePreview} from '../../../shared/prototypeProgressivePreview';
import {ReviewReportPreview} from './ReviewReportPreview';
import {ReviewSpace} from './ReviewSpace';
import {requirementsBelongInDocumentTab} from '../savedProjectPreview';
import {appendPrototypeVisualOperation} from '../prototypeVisualOperations';
import {PrototypeElementInspector} from './PrototypeElementInspector';
import {PrototypeSourceEditor} from './PrototypeSourceEditor';
import {emptyBoard} from '../../../shared/board';
import {ScopeDeletionProgress} from './ScopeDeletionProgress';
import {useTransientNotice} from '../useTransientNotice';
import {prototypePreviewMountKey} from '../prototypePreviewMountKey';
import {saveGeneratedPrototypeWithDraft} from '../generatedPrototypeSave';
import {preparePrototypePreviewHtml} from '../prototypePreviewPreparation';
import { StudioActionTooltip } from "./StudioActionTooltip";
import { StudioActionIcon } from "./StudioActionIcon";
import {stripPrdChangeLog} from "../prdChangeLog";
import type { DynamicMarkTarget } from "../prototypeDynamicMarks";
import { PrdPreviewEmpty } from "./PrdPreviewEmpty";
import { PrototypeLibraryEmpty } from "./PrototypeLibraryEmpty";
import { PrototypeLibraryPicker } from "./PrototypeLibraryPicker";
import { useAuth } from "../auth";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { api, generationDraftOwner, streamGenerate, streamImageToPrototype, type AgentId } from "../api";
import {
  buildImpactScopes,
  extractScopePrototypeHtml,
  mergeScopeNavOrder,
  parseRequirementsScopes,
  titlesCompatibleForScope,
  type ImpactScope,
  type ScopeBindingOverride,
} from "../impactScope";
import {
  hasPrototypeSurface,
  resolvePrototypeAuthoringMode,
  type PrototypeAuthoringMode,
} from "../prototypeAuthoringMode";
import {
  formatNextPrdReviewMessage,
  formatPatchPrototypeMessage,
  type DocType,
} from "../questionFormParse";
import type { DocsUpdateMeta, DocState } from "./ChatSession";
import { ChatSession } from "./ChatSession";
import {
  DocVersionSelect,
  fetchVersionView,
  type VersionView,
} from "./DocVersionSelect";
import { AutoSnapshotRestore } from "./AutoSnapshotRestore";
import { PanelSplitHandle } from "./PanelSplitHandle";
import { MarkdownView } from "./MarkdownView";
import {
  formatDocContentForPreview,
  sanitizeDocContentForPreview,
} from "../docPreviewFormat";
import { isPlaceholderDocContent } from "../docPlaceholder";
import {
  buildLivePrototypePreview,
  resolveCommittedPrototypePreview,
} from "../prototypeMergePreview";
import {cleanEditablePrototypeHtml as cleanPrototypeHtmlForPreview} from "../prototypeEditableSource";
import { createPrototypeVisualEditSession, visualEditSaveRevision, type PrototypeVisualEditSession } from "../prototypeVisualEditSession";
import {
  KnowledgeCiteModal,
  type KnowledgeCiteResult,
} from "./KnowledgeCiteModal";
import { appendKbCiteToPrd, insertKbCiteAtOffset, removeAllPmKbCiteFences, countPmKbCiteFences, toPmKbCiteFence } from "../kbCite";
import { repairPmKbCiteFences } from "../mdFences";
import {
  countOrphanBlobImages,
  scrubOrphanBlobImages,
} from "../authImages";
import {
  ScaledPrototypeFrame,
  type PrototypeSelection,
  type PrototypeVisualCommand,
  type PrototypeVisualOperation,
  type PrototypeVisualSelection,
} from "./ScaledPrototypeFrame";
import {
  ScopeBindingPanel,
  ScopeBindIcon,
} from "./ScopeBindingPanel";
import { AddPageDialog, AddScopeDialog } from "./AddScopeDialog";
import { StudioDocumentPage } from "./StudioDocumentPage";
import {
  ensureStudioDocumentPages,
  isStudioDocumentPage,
  writeDiagramBackToRequirements,
} from "../studioPages";
import { serializeFlowDoc, createDefaultFlowDoc } from "../flowchart/model";
import { DEFAULT_MINDMAP_DOC, serializeMindmapDoc } from "../mindmap/model";
import { ImageToPrototypeDialog } from "./ImageToPrototypeDialog";
import {
  GeneratePrdFromPrototypeDialog,
  type PrdFromPrototypeMode,
  type PrdFromPrototypeScope,
} from "./GeneratePrdFromPrototypeDialog";
import type { LogicStep } from "../agentLogic";
import {
  parseLogicEvent,
  percentFromLogicSteps,
  runningLogicLabel,
} from "../agentLogic";
import { ScopeBlockConfigDialog } from "./ScopeBlockConfigDialog";
import { ScopeComponentToolbar } from "./ScopeComponentToolbar";
import {
  bindModalToHostBlocks,
  detailActionKeys,
  createDefaultBlock,
  describeScopePrototypeForPrd,
  detailBlockSurfaceId,
  extractTableBlocksFromHtml,
  extractCardListBlocksFromHtml,
  listActionBindOptions,
  listParentMenuOptions,
  mergeActionModals,
  extractDetailBlocksFromHtml,
  mergeLinkedDetailBlocksFromHtml,
  dropForeignLinkedSurfaces,
  mergeScopeBlocksFromHtml,
  normalizeTableBlock,
  sanitizeDetailBlock,
  modalBlockSurfaceId,
  normalizeBlocks,
  stripRedundantQueryActionBlocks,
  applyQueryFieldCanonicalization,
  refreshBlockFromHtml,
  patchPrototypeSurfaceMeta,
  removePrototypeSurface,
  extractScreenSectionHtml,
  extractScreenSectionByDataScope,
  extractScreenSectionContainingBlockId,
  ensureBuilderAssets,
  hasCatastrophicPrototypeSurfaceLoss,
  shouldRejectPrototypePreviewUpdate,
  ensureMobilePageTitleBlock,
  flattenMenusForMobile,
  builderBlocksLookCanonical,
  canonicalizePrototypeBuilderBlocks,
  patchBuilderScreenSider,
  slugifyScopeId,
  sortBlocksForScreen,
  syncEmbeddedDetailsInHtml,
  syncEmbeddedModalsInHtml,
  syncShortcutLinkPagesInHtml,
  prepareShortcutItemsWithLinks,
  listShortcutLinkedPages,
  collectShortcutLinkSurfaceIds,
  unbindModalFromHostBlocks,
  upsertPrototypeSurface,
  injectUnmarkedHtmlIntoSurfaceMain,
  appendUnmarkedHtmlToSurfaceMain,
  clearPrototypeSurfaceMain,
  dedupeListPageBuilderBlocks,
  repairMissingBoundSurfaceTargets,
  repairBuilderPrototypeSurfaceHtml,
  isAiFullPageSurface,
  detectSurfacePlatform,
  clearPrototypeBlockMarks,
  extractPrototypeMarks,
  applyPrototypeMarks,
  setPrototypeMarkByIndexPath,
  detailPageTitleBlockId,
  detailPageBackBlockId,
  parseDetailShellBlockId,
  resolveScopePreviewSurfaceTargets,
  type BuilderBlock,
  type BuilderBlockType,
  type BuilderShortcutItem,
  type ScopePlatform,
} from "../scopeBuilder";
import { TyporaEditor, type TyporaEditorHandle } from "./TyporaEditor";
import { AxureEditableExportDialog } from "./AxureEditableExportDialog";
import { FigmaExportDialog } from "./FigmaExportDialog";
import { ProjectFilesModal } from "./ProjectFilesModal";
import { reorderPrdByScopeTitles } from "../prdReorder";
import { registerProjectNavigationGuard } from "../projectNavigationGuard";
import { reorderRequirementsImpactScopes } from "../requirementsReorder";

type Props = {
  projectId: string;
  projectName?: string;
  headerActionsTarget?: HTMLElement | null;
  detailActions?: import("react").ReactNode;
  onSaveToLibrary?: () => void;
  /** 小需求可随时根据原型生成 PRD */
  projectKind?: "project" | "mini";
  canEdit: boolean;
  onView: () => void;
};

const PROTO_RATIO_KEY = "pm-design-harness-proto-ratio-v2";
const DEFAULT_PROTO_RATIO = 0.62;
const PROTO_RATIO_MIN = 0.25;
const PROTO_RATIO_MAX = 0.75;

function readStoredNumber(key: string, fallback: number) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function PrototypeStudioPage({
  projectId,
  projectName = "",
  headerActionsTarget,
  detailActions,
  onSaveToLibrary,
  projectKind = "project",
  canEdit,
  onView,
}: Props) {
  const { user } = useAuth();
  const generatedPrdRef = useRef<{ projectId: string; content: string; revision: number } | null>(null);
  const prdRecoveryKey = `pm-prd-generated-draft:${user?.id || ""}:${projectId}`;
  function keepGeneratedPrd(content: string, revision: number) {
    generatedPrdRef.current = { projectId, content, revision };
    try { localStorage.setItem(prdRecoveryKey, JSON.stringify(generatedPrdRef.current)); } catch { /* keep in memory if storage is full */ }
  }
  function clearGeneratedPrd() {
    generatedPrdRef.current = null;
    try { localStorage.removeItem(prdRecoveryKey); } catch { /* unavailable storage */ }
  }
  const [searchParams, setSearchParams] = useSearchParams();
  const preferredThreadId = searchParams.get("threadId") || null;
  const [prototype, setPrototype] = useState<DocState>({
    content: "",
    revision: 1,
  });
  const [prototypeLoading, setPrototypeLoading] = useState(true);
  const [prd, setPrd] = useState<DocState>({ content: "", revision: 1 });
  const [prdLoading, setPrdLoading] = useState(true);
  const [requirements, setRequirements] = useState<DocState>({
    content: "",
    revision: 1,
  });
  /** 需求分析连续自动保存时用最新 revision，避免后一次请求带着旧版本号 */
  const requirementsRevisionRef = useRef(1);
  const [requirementsMode, setRequirementsMode] = useState<"preview" | "edit">("preview");
  const [requirementsDraft, setRequirementsDraft] = useState("");
  const [prdMode, setPrdMode] = useState<"preview" | "edit">("preview");
  /** 右侧文档区页签：需求分析 | PRD（默认）| 需求评审 */
  const [rightPanelTab, setRightPanelTab] = useState<
    "requirements" | "prd" | "review"
  >("prd");
  /** 预览时是否展示整份 PRD（否则只看当前影响范围章节） */
  const [prdShowFull, setPrdShowFull] = useState(false);
  const [prdDraft, setPrdDraft] = useState("");
  const prdSaveRevisionsRef=useRef(new Map<string,number>());if(!prdSaveRevisionsRef.current.has(projectId))prdSaveRevisionsRef.current.set(projectId,prd.revision);
  const [prdManualSaving, setPrdManualSaving] = useState(false);
  const prdAutosaveConflictRef=useRef(false);
  /** 最近一次需求评审报告（来自对话 artifact，不落库） */
  const [prdReviewReport, setPrdReviewReport] = useState("");
  const [reviewSpaceOpen,setReviewSpaceOpen]=useState(false);
  const [reviewMode, setReviewMode] = useState<"preview" | "edit">("preview");
  const [reviewDraft, setReviewDraft] = useState("");
  const [prdKbCiteOpen, setPrdKbCiteOpen] = useState(false);
  const prdEditorRef = useRef<TyporaEditorHandle | null>(null);
  /** 防止连续点击不同页签时并发提交同一份 PRD 草稿。 */
  const prdLeaveSavingRef = useRef(false);
  const projectSwitchGuardRef = useRef<() => Promise<boolean>>(
    async () => true,
  );
  const prdPreviewHostRef = useRef<HTMLDivElement | null>(null);
  const prdCaretOffsetRef = useRef<number | null>(null);
  /** 点「编辑」后，等编辑器挂载再跳到该影响范围对应章节 */
  const pendingPrdJumpTitleRef = useRef<string | null>(null);
  const [projectFilesOpen, setProjectFilesOpen] = useState(false);
  const [activeScopeId, setActiveScopeId] = useState("");
  /** 新增后优先定位到该影响范围，避免被「默认第一项」逻辑抢走 */
  const preferScopeIdRef = useRef<string | null>(null);
  const [bindingOpen, setBindingOpen] = useState(false);
  const [bindings, setBindings] = useState<ScopeBindingOverride[]>([]);
  const [scopeNavOrder, setScopeNavOrder] = useState<string[]>([]);
  const [bindingsRevision, setBindingsRevision] = useState(0);
  /** 并发保存时用最新 revision，避免自动回填抢写打出 409 误报 */
  const bindingsRevisionRef = useRef(0);
  /** 原型 revision 与绑定一样用 ref，避免自动清洗抢写导致改名 409 */
  const prototypeRevisionRef = useRef(0);
  const [bindingBusy, setBindingBusy] = useState(false);
  const [deletingScope, setDeletingScope] = useState<{projectId:string;title:string}|null>(null);
  const scopeDeletionRef = useRef(false);
  /** 避免 AI 组件 HTML → bindings 回填重复写入 */
  const builderHydrateKeyRef = useRef("");
  /** 避免 AI 组件样式规范化重复写原型 */
  const builderCanonicalizeRevRef = useRef<number | null>(null);
  /** 已保存过的规范化结果指纹，防止非幂等死循环 */
  const builderCanonicalizeHashRef = useRef("");
  /** 绑定指向的整页从 HTML 丢失时，按 blocks 自动重建 */
  const builderSurfaceHealRevRef = useRef<number | null>(null);
  const builderSurfaceHealHashRef = useRef("");
  /**
   * 当前页已成功加载文档的 projectId。切 Tab 时旧请求晚到会串写其它需求的原型/绑定，
   * 自动「补页」效应必须等本字段与 projectId 一致后再跑。
   */
  const docsReadyProjectIdRef = useRef<string>("");
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;
  /** 流式生成原型时的合并基线（发送前全文，避免把上一轮预览当基线叠错） */
  const prototypePreviewBaseRef = useRef("");

  /** 自动清洗/规范化：忽略仅空白差异，避免死循环写库导致原型区一直闪 */
  function meaningfulPrototypeChange(before: string, after: string): boolean {
    if (before === after) return false;
    const norm = (s: string) => String(s || "").replace(/\s+/g, " ").trim();
    return norm(before) !== norm(after);
  }
  useEffect(() => {
    bindingsRevisionRef.current = bindingsRevision;
  }, [bindingsRevision]);
  useEffect(() => {
    prototypeRevisionRef.current = prototype.revision;
  }, [prototype.revision]);
  const [addScopeOpen, setAddScopeOpen] = useState(false);
  const [addPageOpen, setAddPageOpen] = useState(false);
  useEffect(()=>{const add=()=>{if(canEdit)setAddPageOpen(true);};window.addEventListener('pm-harness-add-scope',add);return()=>window.removeEventListener('pm-harness-add-scope',add);},[canEdit]);
  /** 页面目录默认在左侧展开，收起后变成顶部下拉框 */
  const [pageListCollapsed, setPageListCollapsed] = useState(true);
  const [editScopeId, setEditScopeId] = useState<string | null>(null);
  const [scopeMenu, setScopeMenu] = useState<{
    x: number;
    y: number;
    scopeId: string;
  } | null>(null);
  const [scopeDragFrom, setScopeDragFrom] = useState<number | null>(null);
  const [scopeDragOver, setScopeDragOver] = useState<number | null>(null);
  const [blockMenu, setBlockMenu] = useState<{
    x: number;
    y: number;
    blockId: string;
    blockType?: string;
    /** AI 自由口袋：可提示，不可删除 */
    aiFree?: boolean;
  } | null>(null);
  /** 正在编辑的组件（右键 → 编辑） */
  const [editingBlock, setEditingBlock] = useState<BuilderBlock | null>(null);
  const [editingBlockScopeId, setEditingBlockScopeId] = useState<string | null>(
    null,
  );
  /** 原型 iframe 当前屏（快捷链接内嵌页等） */
  const [previewScreenId, setPreviewScreenId] = useState("");
  /** 弹窗确认时用 ref，避免闭包仍是宿主屏 id */
  const previewScreenIdRef = useRef("");
  const [blockConfigType, setBlockConfigType] =
    useState<BuilderBlockType | null>(null);
  const [draftBlocks, setDraftBlocks] = useState<BuilderBlock[]>([]);
  /** Prevent a scope switch from rendering the new page with the previous scope's blocks. */
  const draftBlocksScopeIdRef = useRef("");
  const [draftParentScreenId, setDraftParentScreenId] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  /**
   * 对话抽屉首次打开后再挂载。此前隐藏抽屉会在进页时立即读取线程、历史和
   * 三份完整文档，再通过 onDocsUpdated 重复回写宿主，导致大原型被重复下载、
   * 清洗和构建影响范围。首次按需挂载后保持实例，收起时不会丢失输入或任务状态。
   */
  const [chatMounted, setChatMounted] = useState(false);
  const [canvasMode,setCanvasMode]=useState(false);
  useEffect(()=>{setCanvasMode(false);if(searchParams.get('view')==='canvas'){const next=new URLSearchParams(searchParams);next.delete('view');setSearchParams(next,{replace:true});}},[searchParams,setSearchParams]);
  // A refreshed studio may keep the drawer closed, but its run subscription
  // must mount so in-progress previews and final receipts can recover.
  useEffect(()=>{if(preferredThreadId&&!prototypeLoading)setChatMounted(true);},[preferredThreadId,prototypeLoading]);
  const [prototypeGenerating, setPrototypeGenerating] = useState(false);
  const studioCanvasRun=useCanvasLive(projectId);
  const currentPageGeneration=currentGeneratingPage(studioCanvasRun,activeScopeId,'');
  const inlinePageGeneration=!canvasMode&&prototypeGenerating&&(!preferredThreadId||studioCanvasRun?.threadId===preferredThreadId)?currentPageGeneration:undefined;
  const lastActiveStudioRun=useRef('');
  useEffect(()=>{if(studioCanvasRun&&['running','validating'].includes(studioCanvasRun.status))lastActiveStudioRun.current=studioCanvasRun.id;else if(studioCanvasRun?.status==='saved'&&lastActiveStudioRun.current===studioCanvasRun.id){lastActiveStudioRun.current='';void refreshAuthoritativePrototype();}},[studioCanvasRun?.id,studioCanvasRun?.status]);
  const prototypeGeneratingRef = useRef(false);
  const authoritativePrototypeRefreshRef = useRef(false);
  /** AI 流式 HTML 仅用于 iframe 预览；正式 prototype 只由 document_saved 更新。 */
  const [livePrototypeHtml, setLivePrototypeHtml] = useState<string | null>(null);
  const [progressivePreview,setProgressivePreview]=useState<PrototypeProgressivePreview|null>(null);
  // Edits retain the committed preview. Do not wake the entire studio for
  // progressive drafts which visibleProgressivePreview would reject anyway.
  const acceptProgressivePreview = useCallback((preview:PrototypeProgressivePreview|null)=>{
    if(prototype.content.trim())return;
    setProgressivePreview(preview);
  },[prototype.content]);
  /** 当前流式预览开始时所基于的正式 revision；提交更高 revision 后旧稿失效。 */
  const livePrototypeBaseRevisionRef = useRef(0);
  const [axureEditableOpen, setAxureEditableOpen] = useState(false);
  const [figmaExportOpen, setFigmaExportOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [sourceEdit,setSourceEdit]=useState<{html:string;revision:number;projectId:string;documentId?:string;fullHtml?:string}|null>(null);
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [visualEditBase, setVisualEditBase] = useState<PrototypeVisualEditSession | null>(null);
  const [visualEditScopeId, setVisualEditScopeId] = useState("");
  const [visualSelection, setVisualSelection] =
    useState<PrototypeVisualSelection | null>(null);
  const [visualOperations, setVisualOperations] = useState<
    PrototypeVisualOperation[]
  >([]);
  const [visualCommand, setVisualCommand] =
    useState<PrototypeVisualCommand | null>(null);
  const [visualValue, setVisualValue] = useState("");
  const [visualTextIndex, setVisualTextIndex] = useState(0);
  const [visualSaving, setVisualSaving] = useState(false);
  const [visualDependencyErrors, setVisualDependencyErrors] = useState<string[]>([]);
  const [visualEditSession, setVisualEditSession] = useState(0);
  const visualCommandIdRef = useRef(0);
  const [markMode, setMarkMode] = useState(false);
  const [selection, setSelection] = useState<PrototypeSelection | null>(null);
  const [patchDraft, setPatchDraft] = useState("");
  const [autoSendMessage, setAutoSendMessage] = useState<string | null>(null);
  const [autoSendRestoreText, setAutoSendRestoreText] = useState<string | null>(null);
  const [autoSendTemplateId, setAutoSendTemplateId] = useState<string | null>(
    null,
  );
  const [prdReviewBusy, setPrdReviewBusy] = useState(false);
  /** 用户主动点「开始评审」后才切到评审页签；历史回填不抢默认 PRD */
  const prdReviewAwaitingRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [prdFromProtoBusy, setPrdFromProtoBusy] = useState(false);
  const [imageToProtoOpen, setImageToProtoOpen] = useState(false);
  const [prdFromProtoOpen, setPrdFromProtoOpen] = useState(false);
  const [imageToProtoBusy, setImageToProtoBusy] = useState(false);
  const imageGenerationAbortRef=useRef<AbortController|null>(null);
  useEffect(()=>()=>{imageGenerationAbortRef.current?.abort(new DOMException("需求已切换或页面已关闭","AbortError"));},[projectId]);
  const [imageToProtoProgress, setImageToProtoProgress] = useState({
    percent: 0,
    label: "",
  });
  const [imageToProtoLogic, setImageToProtoLogic] = useState<{
    title: string;
    steps: LogicStep[];
  }>({ title: "图片转原型", steps: [] });
  const [prdFromProtoProgress, setPrdFromProtoProgress] = useState({
    percent: 0,
    label: "",
  });
  const [prdFromProtoLogic, setPrdFromProtoLogic] = useState<{
    title: string;
    steps: LogicStep[];
  }>({ title: "生成 PRD", steps: [] });
  const [error, setError] = useTransientNotice();
  const [msg, setMsg, noticeSequence] = useTransientNotice();
  const setModeLockNotice = setMsg;
  const scopeDropdownRef = useRef<HTMLDetailsElement>(null);
  const [protoRatio, setProtoRatio] = useState(() =>
    clamp(
      readStoredNumber(PROTO_RATIO_KEY, DEFAULT_PROTO_RATIO),
      PROTO_RATIO_MIN,
      PROTO_RATIO_MAX,
    ),
  );
  /** 空字符串 = 当前最新 */
  const [versionId, setVersionId] = useState("");
  const [versionRefresh, setVersionRefresh] = useState(0);
  const [versionView, setVersionView] = useState<VersionView | null>(null);
  const viewingHistory = Boolean(versionId);

  useEffect(() => {
    try {
      localStorage.setItem(PROTO_RATIO_KEY, String(protoRatio));
    } catch {
      /* ignore */
    }
  }, [protoRatio]);

  useEffect(() => {
    if (!scopeMenu && !blockMenu) return;
    const close = () => {
      setScopeMenu(null);
      setBlockMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [scopeMenu, blockMenu]);

  useEffect(() => {
    onView();
    let cancelled = false;
    const loadController = new AbortController();
    const loadTimeout = window.setTimeout(() => loadController.abort(), 60_000);
    const loadId = projectId;
    // 立刻标记未就绪，避免沿用上一需求的 HTML/bindings 触发补页/规范化并写进新项目
    docsReadyProjectIdRef.current = "";
    builderHydrateKeyRef.current = "";
    builderCanonicalizeRevRef.current = null;
    builderCanonicalizeHashRef.current = "";
    builderSurfaceHealRevRef.current = null;
    builderSurfaceHealHashRef.current = "";
    setSourceEdit(null);
    setPrototype({ content: "", revision: 1 });
    setPrototypeLoading(true);
    prototypeRevisionRef.current = 1;
    generatedPrdRef.current = null;
    setPrd({ content: "", revision: 1 });
    setPrdLoading(true);
    setPrdDraft("");
    setRequirements({ content: "", revision: 1 });
    requirementsRevisionRef.current = 1;
    setPrdReviewReport("");
    setReviewDraft("");
    setBindings([]);
    setScopeNavOrder([]);
    bindingsRevisionRef.current = 0;
    setBindingsRevision(0);
    setActiveScopeId("");
    // 切需求时旧交互模式不能跨项目保留；标记模式会冻结 iframe srcDoc，
    // 若此时文档尚未加载，空 srcDoc 会表现为一直灰屏。
    setSelectMode(false);
    setVisualEditMode(false);
    setVisualEditScopeId("");
    setVisualSelection(null);
    setVisualOperations([]);
    setVisualCommand(null);
    setMarkMode(false);
    setRightPanelTab("prd");
    setPrdMode("preview");
    setPrdShowFull(false);
    setChatOpen(false);
    setChatMounted(false);
    setPrototypeGenerating(false);
    prdReviewAwaitingRef.current = false;
    setReviewSpaceOpen(false);
    setPrdReviewBusy(false);
    const prototypeRequest = api<{ document: DocState }>(
      `/api/projects/${loadId}/documents/prototype`,
      { signal: loadController.signal },
    ).then((p) => {
      if (cancelled || projectIdRef.current !== loadId) return;
      if (Number(p.document.revision || 0) < prototypeRevisionRef.current) return;
      prototypeRevisionRef.current = Number(p.document.revision || 0);
      setPrototype({
        ...p.document,
        content: cleanPrototypeHtmlForPreview(p.document.content || ""),
      });
      setPrototypeLoading(false);
    });
    const prdRequest = api<{ document: DocState }>(
      `/api/projects/${loadId}/documents/prd`,
      { signal: loadController.signal },
    ).then((d) => {
      if (cancelled || projectIdRef.current !== loadId) return;
      let restored = d.document.content;
      try {
        const draft = JSON.parse(localStorage.getItem(prdRecoveryKey) || "null");
        if (draft?.projectId === loadId && typeof draft.content === "string" && draft.content.trim() && draft.revision === d.document.revision) {
          generatedPrdRef.current = draft;
          restored = draft.content;
          setPrdShowFull(true);
          setMsg("已恢复上次未保存的 PRD 生成稿，可修改后保存");
        }
      } catch { /* ignore invalid local draft */ }
      setPrd({ ...d.document, content: restored });
      setPrdDraft(restored);
      setPrdLoading(false);
      return {...d.document,content:restored};
    });
    const metadataRequest = Promise.all([
      api<{ document: DocState }>(
        `/api/projects/${loadId}/documents/requirements`,
        { signal: loadController.signal },
      ),
      api<{ document: DocState }>(`/api/projects/${loadId}/prd-review`, {
        signal: loadController.signal,
      }),
      api<{
        revision: number;
        bindings: ScopeBindingOverride[];
        navOrder?: string[];
      }>(`/api/projects/${loadId}/scope-bindings`, {
        signal: loadController.signal,
      }),
    ]).then(async([r, review, b]) => {
        const loadedPrd=await prdRequest;
        if (cancelled || projectIdRef.current !== loadId) return;
        setRequirements(r.document);
        if(requirementsBelongInDocumentTab(r.document,loadedPrd))setRightPanelTab('requirements');
        setPrdReviewReport(review.document.content || "");
        setReviewDraft(review.document.content || "");
        setBindings(b.bindings || []);
        setScopeNavOrder(b.navOrder || []);
        const rev = b.revision || 0;
        bindingsRevisionRef.current = rev;
        setBindingsRevision(rev);
      });
    Promise.all([prototypeRequest, prdRequest, metadataRequest])
      .then(() => {
        window.clearTimeout(loadTimeout);
        if (!cancelled && projectIdRef.current === loadId) {
          docsReadyProjectIdRef.current = loadId;
        }
      })
      .catch((e) => {
        window.clearTimeout(loadTimeout);
        if (!cancelled && projectIdRef.current === loadId) {
          setPrototypeLoading(false);
          setPrdLoading(false);
          setError(e?.name === "AbortError" ? "文档加载超时，请刷新后重试" : e.message);
        }
      });
    return () => {
      cancelled = true;
      window.clearTimeout(loadTimeout);
      loadController.abort();
    };
  }, [projectId]);

  async function refreshAuthoritativePrototype() {
    if (viewingHistory || authoritativePrototypeRefreshRef.current) return;
    const refreshForId = projectIdRef.current;
    if (!refreshForId) return;
    authoritativePrototypeRefreshRef.current = true;
    try {
      const response = await api<{ document: DocState }>(
        `/api/projects/${refreshForId}/documents/prototype`,
      );
      if (projectIdRef.current !== refreshForId || viewingHistory) return;
      const formal = {
        ...response.document,
        content: cleanPrototypeHtmlForPreview(
          response.document.content || "",
        ),
      };
      if (!formal.content.trim() || Number(formal.revision || 0) < prototypeRevisionRef.current) return;
      // 数据库复读是最终事实来源；即使本地曾被流式稿或错误 revision 污染，
      // 也必须回到服务端正式稿，不能继续展示旧 iframe。
      setPrototype((prev) =>
        prev.revision === formal.revision && prev.content === formal.content
          ? prev
          : formal,
      );
      prototypeRevisionRef.current = Number(formal.revision || 0);
      prototypePreviewBaseRef.current = "";
      livePrototypeBaseRevisionRef.current = Number(formal.revision || 0);
      setLivePrototypeHtml(null);
      docsReadyProjectIdRef.current = refreshForId;
    } catch {
      // 页面原有加载错误提示负责网络异常；后台校准失败不覆盖用户当前画布。
    } finally {
      authoritativePrototypeRefreshRef.current = false;
    }
  }



  useEffect(() => {
    let cancelled = false;
    // 切到历史版本才清空；看「当前最新」时保留旧 view，避免整页闪一下等接口
    if (versionId) {
      setVersionView(null);
    }
    if (!versionId) {
      setVersionView((previous) => ({
        versionId: null,
        label: "当前最新",
        requirements: requirements.content,
        prd: prd.content,
        prototype: prototype.content,
        previousPrd: previous?.isLatest ? previous.previousPrd : "",
        isLatest: true,
      }));
      return () => { cancelled = true; };
    }
    fetchVersionView(projectId, versionId, {
      requirements: requirements.content,
      prd: prd.content,
      prototype: prototype.content,
    })
      .then((v) => {
        if (!cancelled) setVersionView(v);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [
    projectId,
    versionId,
    versionRefresh,
    // 最新文档直接从 live state 回显；历史版本不随 live 内容重复请求。
    viewingHistory ? "" : requirements.content,
    viewingHistory ? "" : prd.content,
    viewingHistory ? "" : prototype.content,
  ]);

  const viewReady =
    versionView != null &&
    (viewingHistory
      ? versionView.versionId === versionId
      : versionView.isLatest);

  // 正式文档视图不混入流式稿；流式原型只通过 previewPrototype 临时进入 iframe。
  const viewRequirements = viewingHistory
    ? viewReady
      ? versionView.requirements || ""
      : ""
    : requirements.content ||
      (viewReady ? versionView.requirements || "" : "");
  const viewPrd = viewingHistory
    ? viewReady
      ? versionView.prd || ""
      : ""
    : prdDraft ||
      prd.content ||
      (viewReady ? versionView.prd || "" : "");
  const viewPrototype = viewingHistory
    ? viewReady
      ? versionView.prototype || ""
      : ""
    : prototype.content ||
      (viewReady ? versionView.prototype || "" : "");

  useEffect(() => {
    if (requirementsMode === "preview") setRequirementsDraft(viewRequirements);
  }, [requirementsMode, viewRequirements]);

  useEffect(() => {
    if (reviewMode === "preview") setReviewDraft(prdReviewReport);
  }, [reviewMode, prdReviewReport]);
  useEffect(()=>setProgressivePreview(null),[projectId]);
  const previewPrototype = resolveCommittedPrototypePreview(
    viewPrototype,
    Number(prototype.revision || 0),
    livePrototypeHtml,
    livePrototypeBaseRevisionRef.current,
    viewingHistory,
  );

  // 双保险：revision 提升代表正式稿已经写入。即使 document_saved 到达时
  // 对话抽屉刚好切换/卸载，也不能让旧 live HTML 留在内存里继续遮住正式稿。
  useEffect(() => {
    if (
      livePrototypeHtml?.trim() &&
      Number(prototype.revision || 0) > livePrototypeBaseRevisionRef.current
    ) {
      setLivePrototypeHtml(null);
    }
  }, [prototype.revision, livePrototypeHtml]);

  const scopes: ImpactScope[] = useMemo(
    () =>
      buildImpactScopes(
        viewRequirements,
        viewPrd,
        // 影响范围目录和当前选中项只能由正式原型驱动。对话线程里的
        // 流式 HTML 可能是不完整片段；若拿它重建目录，切换对话时会让
        // activeScopeId 短暂失效并回落到第一屏，表现为中间原型跟着切换。
        viewPrototype,
        viewingHistory ? historicalPrototypeBindings(viewPrototype,bindings) : bindings,
        scopeNavOrder,
        viewingHistory ? false : bindingsRevision > 0,
      ),
    [viewRequirements, viewPrd, viewPrototype, bindings, scopeNavOrder, bindingsRevision, viewingHistory],
  );

  const studioPages = useMemo(() => {
    const documents = bindings
      .filter((binding) => isStudioDocumentPage(binding))
      .map((binding) => ({
        id: binding.scopeId,
        title: binding.title || "未命名页面",
        kind: binding.pageKind || "background",
        binding,
        scope: null as ImpactScope | null,
      }));
    const scopePages = scopes.map((scope) => ({
      id: scope.id,
      title: scope.title,
      kind: "scope" as const,
      binding: null as ScopeBindingOverride | null,
      scope,
    }));
    const byId = new Map<string, (typeof documents)[number] | (typeof scopePages)[number]>();
    for (const page of [...documents, ...scopePages]) byId.set(page.id, page);
    const ordered: Array<(typeof documents)[number] | (typeof scopePages)[number]> = [];
    const seen = new Set<string>();
    for (const id of scopeNavOrder) {
      const page = byId.get(id);
      if (!page || seen.has(page.id)) continue;
      ordered.push(page);
      seen.add(page.id);
    }
    for (const page of [...documents, ...scopePages]) {
      if (seen.has(page.id)) continue;
      ordered.push(page);
      seen.add(page.id);
    }
    return ordered;
  }, [bindings, scopes, scopeNavOrder]);

  const requirementsInDocumentTab=requirementsBelongInDocumentTab(requirements,prd);
  const activeDocumentPage = useMemo(() => {
    const binding = bindings.find((item) => item.scopeId === activeScopeId);
    return binding && isStudioDocumentPage(binding) ? binding : null;
  }, [bindings, activeScopeId]);

  useEffect(() => {
    if (!studioPages.length) {
      setActiveScopeId("");
      return;
    }
    const linkedPage=searchParams.get("pageId");
    if(linkedPage && studioPages.some(page=>page.id===linkedPage)) {
      preferScopeIdRef.current=linkedPage;
      const nextParams=new URLSearchParams(searchParams);nextParams.delete("pageId");
      setSearchParams(nextParams,{replace:true});
    }
    const prefer = preferScopeIdRef.current;
    if (prefer) {
      const preferredPage = studioPages.find((page) => page.id === prefer);
      const legacyScope = preferredPage
        ? undefined
        : scopes.find((s) => s.id === prefer) ||
          (prefer.startsWith("manual-")
            ? scopes.find((s) => {
                const rest = prefer.slice("manual-".length);
                return (
                  s.id === `screen-${rest}` ||
                  s.id === `modal-${rest}` ||
                  s.screenId === rest ||
                  s.overlayId === rest
                );
              })
            : undefined) ||
          scopes.find((s) => s.screenId && prefer.endsWith(s.screenId)) ||
          scopes.find((s) => s.overlayId && prefer.endsWith(s.overlayId));
      const nextId = preferredPage?.id || legacyScope?.id;
      if (!nextId) return;
      if (activeScopeId !== nextId) {
        setActiveScopeId(nextId);
        return;
      }
      preferScopeIdRef.current = null;
      return;
    }
    if(requirementsInDocumentTab&&(!activeScopeId||bindings.some(b=>b.scopeId===activeScopeId&&b.assetKey==='requirements'&&b.pageKind==='background'&&!b.pageContent?.trim()))){setActiveScopeId(scopes[0]?.id||'');return;}
    if (!studioPages.some((page) => page.id === activeScopeId)) {
      setActiveScopeId((canvasMode&&prototype.content.trim()?studioPages.find(page=>page.kind==='scope')?.id:undefined)||studioPages[0].id);
    }
  }, [studioPages, scopes, activeScopeId, searchParams, setSearchParams,requirementsInDocumentTab,bindings,canvasMode,prototype.content]);

  // 影响范围是“左图右 PRD”的章节导航。只有左侧选择或绑定刷新确实使
  // activeScopeId 变化时，右侧才回到该章节的预览态；切换对话不参与切屏。
  // ChatSession 随线程切换回传全文时不得把这里再次覆盖成编辑/显示全文。
  useEffect(() => {
    if (!activeScopeId) return;
    setPrdMode("preview");
    setPrdShowFull(false);
  }, [activeScopeId]);

  // 新建后把左侧列表滚到当前影响范围
  useEffect(() => {
    if (!activeScopeId) return;
    const row = document.querySelector(
      `.prototype-scope-row[data-scope-id="${CSS.escape(activeScopeId)}"]`,
    );
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeScopeId]);

  const activeScope = useMemo(() => {
    const byActive = scopes.find((s) => s.id === activeScopeId);
    if (byActive) return byActive;
    const prefer = preferScopeIdRef.current;
    if (prefer) {
      // 新建影响范围尚未进目录时：宁可暂时没有 activeScope，也不要回落到第一项旧页
      return (
        scopes.find((s) => s.id === prefer) ||
        (prefer.startsWith("manual-")
          ? scopes.find((s) => {
              const rest = prefer.slice("manual-".length);
              return (
                s.id === `screen-${rest}` ||
                s.id === `modal-${rest}` ||
                s.screenId === rest ||
                s.overlayId === rest
              );
            })
          : undefined) ||
        null
      );
    }
    if (activeScopeId) return null;
    return scopes[0] || null;
  }, [scopes, activeScopeId]);

  function updatePreviewScreenId(
    sid: string,
    opts?: { fromIframe?: boolean },
  ) {
    const next = String(sid || "");
    const prev = previewScreenIdRef.current;
    previewScreenIdRef.current = next;
    if (opts?.fromIframe) {
      // iframe 内部 switchScreen 已切屏；若再 setState → 重算整份 HTML → srcDoc 重载会闪
      // 仅在 Web/移动端画布尺寸可能变化时才更新 state
      const html = viewPrototype || prototype.content;
      const prevMobile =
        prev && detectSurfacePlatform(html, prev) === "mobile";
      const nextMobile =
        next && detectSurfacePlatform(html, next) === "mobile";
      if (Boolean(prevMobile) !== Boolean(nextMobile)) {
        setPreviewScreenId(next);
      }
      return;
    }
    setPreviewScreenId(next);
  }

  // 切换左侧影响范围：同步宿主屏（在 render 阶段写 ref，供紧接着的 displayHtml 使用）
  const activeScopePreviewBinding = activeScope
    ? bindings.find((b) => b.scopeId === activeScope.id) ||
      bindings.find((b) => b.title === activeScope.title)
    : undefined;
  const activeScopeSurfaceId = useMemo(() => activeScope
    ? resolveSurfaceIdForScope(activeScope,activeScopePreviewBinding,viewPrototype || prototype.content)
    : "", [activeScope,activeScopePreviewBinding,viewPrototype,prototype.content]);
  const activeScopePreviewTargets = useMemo(() => resolveScopePreviewSurfaceTargets({
    html: viewPrototype || prototype.content,
    surfaceId: activeScopeSurfaceId,
    surfaceKind: activeScopePreviewBinding?.surfaceKind || activeScope?.surfaceKind,
    parentScreenId: activeScopePreviewBinding?.parentScreenId || activeScope?.parentScreenId,
  }), [viewPrototype,prototype.content,activeScopeSurfaceId,activeScopePreviewBinding?.surfaceKind,
    activeScope?.surfaceKind,activeScopePreviewBinding?.parentScreenId,activeScope?.parentScreenId]);
  const scopeHostScreenId = activeScopePreviewTargets.screenId;
  const scopeOverlayId = activeScopePreviewTargets.overlayId;
  const prevActiveScopeIdForPreviewRef = useRef(activeScopeId);
  if (prevActiveScopeIdForPreviewRef.current !== activeScopeId) {
    prevActiveScopeIdForPreviewRef.current = activeScopeId;
    // 切影响范围必须同步预览屏；无宿主时清空，避免仍停在上一页（如统计看板）
    previewScreenIdRef.current = scopeHostScreenId
      ? String(scopeHostScreenId)
      : "";
  }

  // 仅切换左侧影响范围时，预览屏 state 与宿主对齐（不要在 bindings 变化时清掉链接页）
  useEffect(() => {
    // 无宿主也要清空，否则会停在上一页（常见：一直停在统计看板）
    updatePreviewScreenId(String(scopeHostScreenId || ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在切影响范围时重置宿主屏
  }, [activeScopeId]);

  /** 当前预览是否应按移动端画布（375）显示 */
  const previewIsMobile = useMemo(() => {
    const sid =
      previewScreenId ||
      activeScope?.screenId ||
      bindings.find((b) => b.scopeId === activeScope?.id)?.surfaceId ||
      "";
    const configured=bindings.find(b=>b.scopeId===activeScope?.id)?.platform||activeScope?.platform;
    if(configured==='web'||configured==='mobile')return configured==='mobile';
    if (
      bindings.find((b) => b.scopeId === activeScope?.id)?.platform ===
      "mobile"
    ) {
      return true;
    }
    if (
      sid &&
      detectSurfacePlatform(viewPrototype || prototype.content, sid) ===
        "mobile"
    ) {
      return true;
    }
    return false;
  }, [
    previewScreenId,
    activeScope,
    bindings,
    viewPrototype,
    prototype.content,
  ]);

  const existingBinding = useMemo(() => {
    if (!activeScope) return null;
    return (
      bindings.find((b) => b.scopeId === activeScope.id) ||
      bindings.find(
        (b) =>
          b.title === activeScope.title &&
          (b.platform || "web") === (activeScope.platform || "web"),
      ) ||
      bindings.find((b) => b.title === activeScope.title) ||
      null
    );
  }, [bindings, activeScope]);

  const activePrototypeSurfaceHtml = useMemo(() => {
    if (!activeScope) return "";
    const kind = existingBinding?.surfaceKind || activeScope.surfaceKind;
    const surfaceId = String(
      activeScopeSurfaceId ||
        activeScope.overlayId ||
        activeScope.screenId ||
        "",
    ).trim();
    return extractScopePrototypeHtml(prototype.content, {
      ...activeScope,
      platform: existingBinding?.platform || activeScope.platform || "web",
      surfaceKind: kind,
      screenId:
        kind === "screen"
          ? surfaceId
          : activeScope.screenId,
      overlayId:
        kind === "modal" || kind === "drawer"
          ? surfaceId
          : activeScope.overlayId,
    });
  }, [activeScope?.id,activeScope?.title,activeScope?.surfaceKind,activeScope?.screenId,activeScope?.overlayId,activeScope?.parentScreenId,activeScope?.platform,existingBinding?.surfaceKind,existingBinding?.platform,activeScopeSurfaceId,prototype.content]);

  // Chat/stream status changes do not change this source. Parsing it on every
  // render stalls the main thread for large existing prototypes.
  const activeScopeHasPrototype = useMemo(
    () => hasPrototypeSurface(activePrototypeSurfaceHtml),
    [activePrototypeSurfaceHtml],
  );
  const activePrototypeMode = useMemo(()=>resolvePrototypeAuthoringMode(
    activePrototypeSurfaceHtml,
    existingBinding?.prototypeMode,
    activeScopeSurfaceId||undefined,
  ),[activePrototypeSurfaceHtml,existingBinding?.prototypeMode,activeScopeSurfaceId]);

  function beginVisualEdit() {
    setVisualDependencyErrors([]);
    if (!canEdit || viewingHistory || !activeScope || !viewPrototype.trim()) {
      return;
    }
    try {
      setVisualEditBase(createPrototypeVisualEditSession(prototype.content, prototype.revision));
    } catch (err) {
      setError(err instanceof Error ? err.message : "正式原型尚未加载完成");
      return;
    }
    setLivePrototypeHtml(null);
    // Enter on the mounted preview so open dialogs and their runtime content survive.
    // Only discard/remount on cancel (or when the formal revision changes on save).
    setSelectMode(false);
    setMarkMode(false);
    setSelection(null);
    setPatchDraft("");
    setVisualSelection(null);
    setVisualOperations([]);
    setVisualCommand(null);
    setVisualValue("");
    setError("");
    setMsg("已进入原型编辑模式：双击文字直接修改，也可选择元素编辑内容、外观与结构");
    setVisualEditMode(true);
    setVisualEditScopeId(activeScope.id);
  }

  function cancelVisualEdit(force = false) {
    if (visualSaving && !force) return;
    if (
      !force &&
      visualOperations.length > 0 &&
      !window.confirm("当前修改尚未保存，确定退出并放弃吗？")
    ) {
      return;
    }
    setVisualEditMode(false);
    setVisualEditScopeId("");
    setVisualSelection(null);
    setVisualOperations([]);
    setVisualCommand(null);
    setVisualValue("");
    setVisualEditSession((value) => value + 1);
  }

  function appendVisualOperation(operation: PrototypeVisualOperation) {
    setVisualDependencyErrors([]);
    setVisualOperations((current) => appendPrototypeVisualOperation(current,operation));
  }

  function applyVisualCommand(operation: PrototypeVisualOperation) {
    if (visualSaving) return;
    appendVisualOperation(operation);
    visualCommandIdRef.current += 1;
    setVisualCommand({ id: visualCommandIdRef.current, operation });
  }

  function selectVisualNode(next: PrototypeVisualSelection | null) {
    const index = next?.nodeId === visualSelection?.nodeId && next?.textOptions?.[visualTextIndex] ? visualTextIndex : 0;
    setVisualTextIndex(index);
    setVisualSelection(next);
    setVisualValue(
      next?.attributeName ? next.attributeValue || "" : next?.textOptions?.[index]?.originalText ?? next?.text ?? "",
    );
    if (next?.screenId) {
      updatePreviewScreenId(next.screenId, { fromIframe: true });
    }
  }

  function applyVisualValue() {
    if (!visualSelection) return;
    if (visualSelection.attributeName) {
      applyVisualCommand({
        op: "set_attributes",
        nodeId: visualSelection.nodeId,
        attributes: { [visualSelection.attributeName]: visualValue },
      });
      setMsg("字段属性已修改，保存后写入正式原型");
      return;
    }
    if (!visualSelection.canEditText) {
      setError(
        visualSelection.unavailableReason ||
          "该容器不能直接修改文字，请双击内部具体文字节点",
      );
      return;
    }
    const textTarget = visualSelection.textOptions?.[visualTextIndex];
    const dynamicTarget = textTarget?.dynamicTarget || visualSelection.dynamicTarget;
    applyVisualCommand(dynamicTarget ? {
      op: "set_dynamic_text",
      nodeId: textTarget?.dynamicNodeId || visualSelection.nodeId,
      target: textTarget?.dynamicTarget || (textTarget ? { ...dynamicTarget, textPath: textTarget.path, originalText: textTarget.originalText } : dynamicTarget),
      text: visualValue,
    } : {
      op: "set_text",
      nodeId: visualSelection.nodeId,
      text: visualValue,
      ...(textTarget ? { textTarget } : {}),
    });
    setMsg("字段文字已修改，保存后写入正式原型");
  }

  function removeVisualNode() {
    if (!visualSelection?.canDelete) return;
    if (!window.confirm(`确定删除「${visualSelection.label || visualSelection.tag}」吗？`)) {
      return;
    }
    applyVisualCommand({
      op: "remove_node",
      nodeId: visualSelection.nodeId,
    });
    setVisualSelection(null);
    setVisualValue("");
    setMsg("组件已从草稿移除，保存后写入正式原型");
  }

  async function saveVisualEdits(repairDependencies = false) {
    if (!activeScope || !visualOperations.length || visualSaving) return;
    if (visualEditScopeId !== activeScope.id) {
      setError("影响范围已切换，请重新进入原型编辑模式");
      return;
    }
    setVisualSaving(true);
    setError("");
    const saveProjectId = projectId;
    try {
      const editRevision = visualEditSaveRevision(visualEditBase, prototypeRevisionRef.current || prototype.revision);
      const response = await api<{ document: DocState; unchanged?: boolean; message?: string }>(
        `/api/projects/${projectId}/prototype-visual-edit`,
        {
          method: "POST",
          body: JSON.stringify({
            revision: editRevision,
            scopeId: visualEditScopeId,
            operations: visualOperations,
            repairDependencies,
          }),
        },
      );
      if (projectIdRef.current !== saveProjectId) return;
      const document = {
        ...response.document,
        content: cleanPrototypeHtmlForPreview(
          response.document.content || "",
        ),
      };
      // Internal create/detail pages may be hidden until an authored click opens
      // them. Never restore that transient ID into a fresh iframe after saving.
      previewScreenIdRef.current = String(scopeHostScreenId || "");
      setPreviewScreenId(String(scopeHostScreenId || ""));
      setVisualEditBase(null);
      setVisualEditSession(value => value + 1);
      prototypeRevisionRef.current = Number(document.revision || 0);
      setPrototype(document);
      setLivePrototypeHtml(null);
      prototypePreviewBaseRef.current = "";
      setVersionId("");
      setVersionRefresh((value) => value + 1);
      setVisualEditMode(false);
      setVisualEditScopeId("");
      setVisualSelection(null);
      setVisualOperations([]);
      setVisualDependencyErrors([]);
      setVisualCommand(null);
      setMsg(response.unchanged ? response.message || "未识别到原型的修改内容，原型未修改。" : "原型可视化修改已保存并写入正式版本");
    } catch (err) {
      if (projectIdRef.current !== saveProjectId) return;
      const message = err instanceof Error ? err.message : "保存失败";
      const data = (err as { data?: { code?: string; dependencies?: string[] } }).data;
      setError("");
      if (data?.code === 'PROTOTYPE_DEPENDENCY_REPAIR_REQUIRED' && !repairDependencies) {
        setMsg("正在同步更新关联交互并保存修改…");
        await saveVisualEdits(true);
        return;
      }
      setVisualDependencyErrors([]);
      setMsg((err as {status?:number}).status === 409
        ? "原型已有更新，正在同步最新版本，请确认后继续修改。"
        : "本次修改尚未全部完成，原型保持不变，可继续处理。");
      if ((err as { status?: number }).status === 409 || /已被其它对话更新|revision|版本/.test(message)) {
        await refreshAuthoritativePrototype();
      }
    } finally {
      setVisualSaving(false);
    }
  }

  /** 只取当前影响范围对应整页 HTML，避免合并进其他范围的菜单 */
  function htmlForScopeMerge(scope?: ImpactScope | null): string {
    if (!scope) return "";
    const binding =
      bindings.find((b) => b.scopeId === scope.id) ||
      bindings.find(
        (b) =>
          b.title === scope.title &&
          (b.platform || "web") === (scope.platform || "web"),
      ) ||
      bindings.find((b) => b.title === scope.title);
    if (binding?.surfaceId) {
      const kind = binding.surfaceKind || scope.surfaceKind || "screen";
      return extractScopePrototypeHtml(prototype.content, {
        ...scope, surfaceKind: kind,
        platform: binding.platform || scope.platform || "web",
        screenId: kind === "screen" ? binding.surfaceId : undefined,
        overlayId: kind !== "screen" ? binding.surfaceId : undefined,
      });
    }
    const surfaceId = resolveSurfaceIdForScope(
      scope,
      binding,
      prototype.content,
    );
    const byId = surfaceId
      ? extractScreenSectionHtml(prototype.content, surfaceId)
      : "";
    if (byId.trim()) return byId;
    const claimedId = String(binding?.surfaceId || scope.screenId || "").trim();
    // 绑定 id 仍在文档里：不要按标题落到其它屏（新建空白页会误带当前页）
    if (
      claimedId &&
      new RegExp(
        `\\bid=["']${claimedId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`,
        "i",
      ).test(prototype.content)
    ) {
      return "";
    }
    // 绑定 id 已不在原型里（表单/屏被改过）→ 按标题找回，与样机申请一致
    const byTitle = extractScreenSectionByDataScope(
      prototype.content,
      scope.title,
    );
    if (!byTitle.trim()) return "";
    // 标题命中的屏若已被其它绑定占用，也不要用（防串台）
    const hitId =
      byTitle.match(/<section\b[^>]*\bid=["']([^"']+)["']/i)?.[1] || "";
    if (
      hitId &&
      bindings.some(
        (b) =>
          b.scopeId !== scope.id &&
          String(b.surfaceId || "").trim() === hitId,
      )
    ) {
      return "";
    }
    return byTitle;
  }

  // 仅在切换影响范围 / 绑定版本时同步组件草稿
  useEffect(() => {
    const prefer = preferScopeIdRef.current;
    const scope =
      scopes.find((s) => s.id === activeScopeId) ||
      (prefer ? scopes.find((s) => s.id === prefer) : null) ||
      // 正在等待新建项出现时，不要回落到第一项的草稿
      (prefer ? null : scopes[0] || null);
    if (!scope) {
      // 新建过程中先用 createManualScope 设好的草稿，这里不要清空
      if (prefer) return;
      draftBlocksScopeIdRef.current = "";
      setDraftBlocks([]);
      setDraftParentScreenId("");
      return;
    }
    const b =
      bindings.find((x) => x.scopeId === scope.id) ||
      bindings.find((x) => x.title === scope.title);
    const fromBinding = normalizeBlocks(b?.blocks);
    const sectionHtml = htmlForScopeMerge(scope);
    if (isAiFullPageSurface(sectionHtml)) {
      draftBlocksScopeIdRef.current = scope.id;
      setDraftBlocks([]);
      setDraftParentScreenId(b?.parentScreenId || scope.parentScreenId || "");
      return;
    }
    // 只从当前整页回填；绑定已有菜单时不从 HTML 合菜单（避免串范围）
    // 「更多」等打开的嵌入表单在宿主 section 外，需按绑定目标一并回填
    let merged = mergeScopeBlocksFromHtml(fromBinding, sectionHtml);
    const hostSid = resolveSurfaceIdForScope(scope, b, prototype.content);
    merged = mergeLinkedDetailBlocksFromHtml(
      merged,
      prototype.content,
      hostSid,
    );
    merged = dropForeignLinkedSurfaces(merged, prototype.content, hostSid);
    merged = dedupeListPageBuilderBlocks(
      stripRedundantQueryActionBlocks(normalizeBlocks(merged)),
    );
    draftBlocksScopeIdRef.current = scope.id;
    setDraftBlocks(merged);
    setDraftParentScreenId(b?.parentScreenId || scope.parentScreenId || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeScopeId, bindingsRevision, viewingHistory, prototype.content]);

  /**
   * AI「用系统组件生成」后 HTML 有 data-pm-block-*，但 bindings.blocks 常为空。
   * 回填并落库，才能右键编辑/删除，体验与手拖组件一致。
   */
  useEffect(() => {
    if (!canEdit || viewingHistory || bindingBusy) return;
    if (docsReadyProjectIdRef.current !== projectId) return;
    const scope = scopes.find((s) => s.id === activeScopeId);
    if (!scope) return;
    const sectionHtml = htmlForScopeMerge(scope);
    if (isAiFullPageSurface(sectionHtml)) return;
    if (!/data-pm-block-id\s*=/i.test(sectionHtml)) return;
    const b =
      bindings.find((x) => x.scopeId === scope.id) ||
      bindings.find((x) => x.title === scope.title);
    const fromBinding = normalizeBlocks(b?.blocks);
    let merged = mergeScopeBlocksFromHtml(fromBinding, sectionHtml);
    const hostSid = resolveSurfaceIdForScope(scope, b, prototype.content);
    merged = mergeLinkedDetailBlocksFromHtml(
      merged,
      prototype.content,
      hostSid,
    );
    merged = dropForeignLinkedSurfaces(merged, prototype.content, hostSid);
    // 与 normalizeBlocks 对齐，避免「HTML 再加回搜索/重置 → 保存 → 再剥离」死循环
    // 列表页去重：防止第二份查询/列表被当成「更丰富」再落库
    merged = dedupeListPageBuilderBlocks(
      stripRedundantQueryActionBlocks(normalizeBlocks(merged)),
    );
    if (!merged.length) return;

    const richerContent = merged.some((m) => {
      const old = fromBinding.find((x) => x.id === m.id);
      if (!old) {
        // 同类型已有一份时，多出来的 id 不算更丰富（避免保存误增）
        if (
          (m.type === "query" || m.type === "table" || m.type === "cardList") &&
          fromBinding.some((x) => x.type === m.type)
        ) {
          return false;
        }
        return true; // 新增嵌入表单等
      }
      if (old.type !== m.type) return false;
      if (m.type === "table" && old.type === "table") {
        const oldModals = Object.keys(old.actionModals || {}).filter((k) =>
          String((old.actionModals || {})[k] || "").trim(),
        ).length;
        const newModals = Object.keys(m.actionModals || {}).filter((k) =>
          String((m.actionModals || {})[k] || "").trim(),
        ).length;
        return (
          (m.columns?.length || 0) > (old.columns?.length || 0) ||
          newModals > oldModals
        );
      }
      if (m.type === "query" && old.type === "query") {
        return (m.fields?.length || 0) > (old.fields?.length || 0);
      }
      if (m.type === "action" && old.type === "action") {
        return Boolean(m.title?.trim()) && !old.title?.trim();
      }
      if (m.type === "cardList" && old.type === "cardList") {
        return (m.actions?.length || 0) > (old.actions?.length || 0);
      }
      if (m.type === "detail" && old.type === "detail") {
        const score = (d: Extract<BuilderBlock, { type: "detail" }>) => {
          const secs = d.sections || [];
          const listN = secs.length
            ? secs.reduce((n, s) => n + (s.lists || []).length, 0)
            : (d.lists || []).length;
          const fieldN = secs.length
            ? secs.reduce((n, s) => n + (s.fields || []).length, 0)
            : (d.fields || []).length;
          return listN * 10 + fieldN + (d.actions?.length || 0);
        };
        return score(m) > score(old);
      }
      return false;
    });
    if (merged.length <= fromBinding.length && !richerContent) return;

    const key = `${scope.id}@${bindingsRevision}:${merged
      .map((x) => {
        if (x.type === "table") return `${x.id}:table:${(x.columns || []).length}`;
        if (x.type === "query") return `${x.id}:query:${(x.fields || []).length}`;
        if (x.type === "cardList")
          return `${x.id}:cardList:${(x.actions || []).length}`;
        if (x.type === "detail") {
          const secs = x.sections || [];
          const listN = secs.length
            ? secs.reduce((n, s) => n + (s.lists || []).length, 0)
            : (x.lists || []).length;
          const fieldN = secs.length
            ? secs.reduce((n, s) => n + (s.fields || []).length, 0)
            : (x.fields || []).length;
          return `${x.id}:detail:a${(x.actions || []).length}:f${fieldN}:l${listN}`;
        }
        return `${x.id}:${x.type}`;
      })
      .join("|")}`;
    if (builderHydrateKeyRef.current === key) return;
    builderHydrateKeyRef.current = key;

    const surfaceId = resolveSurfaceIdForScope(
      scope,
      b,
      prototype.content,
    );
    const platform: ScopePlatform =
      b?.platform === "mobile" ||
      scope.platform === "mobile" ||
      detectSurfacePlatform(prototype.content, surfaceId) === "mobile"
        ? "mobile"
        : "web";
    const nextBinding: ScopeBindingOverride = {
      scopeId: scope.id,
      title: scope.title,
      manual: Boolean(b?.manual || scope.isManualScope),
      source: scope.isManualScope ? "manual" : b?.source || "requirements",
      surfaceKind:
        scope.surfaceKind === "modal" || scope.surfaceKind === "drawer"
          ? "modal"
          : "screen",
      surfaceId,
      parentScreenId: b?.parentScreenId || scope.parentScreenId || null,
      blocks: merged,
      brief: b?.brief ?? null,
      prdTitle: b?.prdTitle ?? null,
      platform,
      // 能进入搭建区块回填说明当前表面已经是手动拖拽原型。
      // 显式保留模式，避免静默同步 binding 时把已锁定模式清空。
      prototypeMode: "manual",
    };
    const rest = bindings.filter(
      (x) => x.scopeId !== scope.id && x.title !== scope.title,
    );
    void persistBindings([...rest, nextBinding], undefined, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prototype.content,
    activeScopeId,
    bindingsRevision,
    canEdit,
    viewingHistory,
  ]);

  // 手动拖拽模式下始终展示组件工具栏，包括尚未创建首个组件的空范围。
  const builderEditEnabled =
    canEdit &&
    !viewingHistory &&
    Boolean(activeScope) &&
    activePrototypeMode === "manual";

  function bindingSurfaceFallback(
    scope: ImpactScope,
    b?: ScopeBindingOverride,
  ): string {
    return (
      scope.parentScreenId ||
      scope.screenId ||
      b?.surfaceId ||
      slugifyScopeId(scope.title)
    );
  }

  /**
   * 解析影响范围对应的原型表面 id。
   * 移动端不得复用 Web 页 surfaceId（否则预览会显示成 PC 中后台样式）；
   * Web 也不得复用移动端 surfaceId（否则小程序组件会混进中后台页）。
   */
  function resolveSurfaceIdForScope(
    scope: ImpactScope,
    b?: ScopeBindingOverride | null,
    html?: string,
  ): string {
    // Historical physical page roots outrank stale parent metadata and inferred hosts.
    if (html && b?.surfaceId && inspectLegacyPrototypeDirectory(html,[b]).primaryIds.has(b.surfaceId)) return b.surfaceId;
    const fromScopeId = String(scope.id || "")
      .replace(/^(screen|modal)-/, "")
      .trim();
    const kind = scope.surfaceKind;
    // 已固化 binding.surfaceId 优先：避免 buildImpactScopes 误把「2」解析成「1」的 screenId 后盖掉真实绑定
    let sid = String(
      b?.surfaceId ||
        (kind === "modal" || kind === "drawer"
          ? scope.overlayId
          : scope.screenId) ||
        fromScopeId ||
        "",
    ).trim();
    // 整页范围误绑到详情/导入等子弹窗 id 时，改用当前解析出的真实 screenId。
    if (
      (kind === "screen" || !kind) &&
      html &&
      sid &&
      scope.screenId &&
      sid !== scope.screenId
    ) {
      const boundIsChildOverlay =
        /-detail$/i.test(sid) ||
        /-export$/i.test(sid) ||
        /-import$/i.test(sid) ||
        /-delete$/i.test(sid) ||
        new RegExp(
          `<[^>]+\\bid=["']${sid.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}["'][^>]*\\bdata-parent-screen=`,
          "i",
        ).test(html) ||
        new RegExp(
          `<[^>]+\\bid=["']${sid.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}["'][^>]*\\bdata-pm-auto-action=`,
          "i",
        ).test(html);
      if (boundIsChildOverlay) sid = String(scope.screenId).trim();
    }
    const platform: ScopePlatform =
      b?.platform === "mobile" || scope.platform === "mobile"
        ? "mobile"
        : "web";
    if (!sid) {
      return fromScopeId || slugifyScopeId(scope.title);
    }
    if (platform === "mobile") {
      const occupiedByWeb = bindings.some(
        (x) =>
          x.surfaceId === sid &&
          x.scopeId !== scope.id &&
          x.platform === "web",
      );
      const htmlIsWeb =
        Boolean(html) && detectSurfacePlatform(html || "", sid) === "web";
      if (occupiedByWeb || htmlIsWeb) {
        if (fromScopeId && fromScopeId !== sid) return fromScopeId;
        return slugifyScopeId(`${scope.title}-mobile`);
      }
    } else {
      const occupiedByMobile = bindings.some(
        (x) =>
          x.surfaceId === sid &&
          x.scopeId !== scope.id &&
          x.platform === "mobile",
      );
      const htmlIsMobile =
        Boolean(html) && detectSurfacePlatform(html || "", sid) === "mobile";
      if (occupiedByMobile || htmlIsMobile) {
        if (fromScopeId && fromScopeId !== sid) return fromScopeId;
        return slugifyScopeId(`${scope.title}-web`);
      }
    }
    return sid;
  }

  async function persistBindings(
    next: ScopeBindingOverride[],
    nextNavOrder?: string[],
    opts?: { silent?: boolean; retry?: boolean; expectedProjectId?:string; expectedRevision?:number },
  ) {
    const saveForId = projectIdRef.current;
    if(opts?.expectedProjectId&&opts.expectedProjectId!==saveForId)throw new Error("原型已保存到原需求；需求已切换，未继续写入范围绑定");
    if (!saveForId || docsReadyProjectIdRef.current !== saveForId) {
      throw new Error("项目文档尚未加载完成，已取消保存绑定");
    }
    // 后台静默回填不要置灰组件条/自动快照，否则会一直闪
    if (!opts?.silent) setBindingBusy(true);
    if (!opts?.silent) setError("");
    const navOrderExplicit = nextNavOrder !== undefined;
    const navOrder = nextNavOrder ?? scopeNavOrder;
    const requestRevision = opts?.expectedRevision ?? bindingsRevisionRef.current;
    try {
      const r = await api<{
        revision: number;
        bindings: ScopeBindingOverride[];
        navOrder?: string[];
      }>(`/api/projects/${saveForId}/scope-bindings`, {
        method: "PUT",
        body: JSON.stringify({
          automatic: Boolean(opts?.silent),
          revision: requestRevision,
          bindings: next,
          navOrder,
        }),
      });
      if (projectIdRef.current !== saveForId) return;
      // 删除可能在本请求飞行期间先完成。旧响应绝不能覆盖更高 revision，
      // 否则左侧会短暂或永久重新出现刚删除的影响范围。
      const responseRevision = Number(r.revision || 0);
      if (
        responseRevision > 0 &&
        responseRevision < bindingsRevisionRef.current
      ) {
        return;
      }
      setBindings(r.bindings || []);
      setScopeNavOrder(r.navOrder || navOrder);
      bindingsRevisionRef.current = r.revision || 0;
      setBindingsRevision(r.revision || 0);
      // 不在这里 setMsg，避免冲掉「已新增…」等业务提示
    } catch (err) {
      const e = err as Error & {
        status?: number;
        data?: {
          revision?: number;
          bindings?: ScopeBindingOverride[];
          navOrder?: string[];
        };
      };
      if (
        e.status === 409 &&
        e.data?.bindings &&
        projectIdRef.current === saveForId
      ) {
        const serverBindings = e.data.bindings;
        const serverNav = e.data.navOrder || navOrder;
        const serverRev = e.data.revision || 0;
        if (serverRev > 0 && serverRev < bindingsRevisionRef.current) {
          return;
        }
        setBindings(serverBindings);
        setScopeNavOrder(serverNav);
        bindingsRevisionRef.current = serverRev;
        setBindingsRevision(serverRev);
        // 静默任务拿到 409 表示其输入已过期。服务端绑定是唯一事实来源，
        // 不得把服务端已不存在的 scope_id 合回去（用户可能刚刚删除它）。
        if (opts?.silent) return;
        // 显式操作：合并后重试一次，避免用户刚输入的绑定改动丢失。
        if (!opts?.retry && opts?.expectedRevision===undefined) {
          const byId = new Map(
            serverBindings.map((b) => [b.scopeId, b] as const),
          );
          for (const b of next) {
            byId.set(b.scopeId, b);
          }
          const mergedIds = [...byId.values()].map((b) => b.scopeId);
          // 拖拽等显式传了顺序：冲突时仍以本次顺序为准，避免被服务端旧序盖掉
          const retryNav = navOrderExplicit
            ? mergeScopeNavOrder(mergedIds, navOrder)
            : mergeScopeNavOrder(mergedIds, serverNav);
          try {
            await persistBindings([...byId.values()], retryNav, {
              silent: true,
              retry: true,
            });
            return;
          } catch {
            /* 下面再决定是否提示 */
          }
        }
        if (!opts?.silent && projectIdRef.current === saveForId) {
          setError("绑定已被更新，已刷新为最新，请再试一次");
        }
      } else if (!opts?.silent && projectIdRef.current === saveForId) {
        setError(e.message || "保存绑定失败");
      }
      throw err;
    } finally {
      if (!opts?.silent && projectIdRef.current === saveForId) {
        setBindingBusy(false);
      }
    }
  }

  async function reorderScopes(from: number, to: number) {
    if (viewingHistory || !canEdit) return;
    if (from < 0 || to < 0 || from >= studioPages.length || to >= studioPages.length) {
      return;
    }
    if (from === to) return;
    const ids = studioPages.map((page) => page.id);
    const [moved] = ids.splice(from, 1);
    if (!moved) return;
    ids.splice(to, 0, moved);
    const nextOrder = mergeScopeNavOrder(ids, ids);
    const reordered = [...studioPages];
    const [movedPage] = reordered.splice(from, 1);
    if (movedPage) reordered.splice(to, 0, movedPage);
    const scopePages = reordered.filter((page) => page.kind === "scope" && page.scope);
    const scopeTitles = scopePages.map((page) => page.scope!.title);
    const prdTitles = scopePages.map((page) => page.scope!.matchedPrdTitle || page.scope!.title);
    const previousOrder = scopeNavOrder;
    setScopeNavOrder(nextOrder);
    try {
      const baseReq = requirements.content || "";
      const nextReq = reorderRequirementsImpactScopes(baseReq, scopeTitles);
      const base = prdDraft || prd.content || "";
      const nextPrd = reorderPrdByScopeTitles(base, prdTitles);
      const r = await api<{
        revision: number;
        bindings: ScopeBindingOverride[];
        navOrder: string[];
        updatedAt: string;
        documents: {
          requirements: DocState;
          prd: DocState;
        };
      }>(`/api/projects/${projectId}/scope-bindings/reorder`, {
        method: "PUT",
        body: JSON.stringify({
          bindings,
          navOrder: nextOrder,
          bindingsRevision: bindingsRevisionRef.current,
          requirementsContent: nextReq,
          requirementsRevision: requirements.revision,
          prdContent: nextPrd,
          prdRevision: prd.revision,
        }),
      });
      setBindings(r.bindings || []);
      setScopeNavOrder(r.navOrder || nextOrder);
      setBindingsRevision(r.revision || bindingsRevisionRef.current + 1);
      bindingsRevisionRef.current = r.revision || bindingsRevisionRef.current + 1;
      setRequirements(r.documents.requirements);
      setPrd(r.documents.prd);
      setPrdDraft(r.documents.prd.content);
      setMsg("已调整影响范围顺序，并同步需求清单 / PRD");
    } catch (error) {
      // 原子接口失败时回滚本地乐观顺序，避免页面显示一个尚未落库的假顺序。
      setScopeNavOrder(previousOrder);
      setError(error instanceof Error ? error.message : "保存影响范围顺序失败");
    }
  }

  async function moveScopeById(scopeId: string, dir: -1 | 1) {
    const idx = studioPages.findIndex((page) => page.id === scopeId);
    if (idx < 0) return;
    await reorderScopes(idx, idx + dir);
  }

  const documentPageSeedRef = useRef("");
  useEffect(() => {
    if (!canEdit || viewingHistory) return;
    if (docsReadyProjectIdRef.current !== projectId) return;
    const seedKey = `${projectId}:${requirements.revision}:${prototype.revision}:${requirementsInDocumentTab}`;
    if (documentPageSeedRef.current === seedKey) return;
    const next = ensureStudioDocumentPages(requirements.content || "", {
      bindings,
      navOrder: scopeNavOrder,
    },{requirementsInDocumentTab});
    documentPageSeedRef.current = seedKey;
    if (!next.changed) return;
    void persistBindings(next.bindings, next.navOrder, { silent: true }).catch((error) => {
      documentPageSeedRef.current = "";
      setError(error instanceof Error ? error.message : "补齐页面失败");
    });
  }, [canEdit, viewingHistory, projectId, prototype.revision,requirements.revision, requirements.content,requirementsInDocumentTab, bindings, scopeNavOrder]);

  async function savePrototypeHtml(
    content: string,
    opts?: { retry?: boolean; rebase?: (latest: string) => string; expectedRevision?:number; expectedProjectId?:string },
  ) {
    const saveForId = projectIdRef.current;
    if(opts?.expectedProjectId&&opts.expectedProjectId!==saveForId)throw new Error("需求已切换，已取消生成结果回填");
    if (
      !saveForId ||
      docsReadyProjectIdRef.current !== saveForId
    ) {
      throw new Error("项目文档尚未加载完成，已取消保存，请稍后重试");
    }
    try {
      const r = await api<{ document: DocState }>(
        `/api/projects/${saveForId}/documents/prototype`,
        {
          method: "PUT",
          body: JSON.stringify({
            content,
            revision: opts?.expectedRevision ?? (prototypeRevisionRef.current || prototype.revision),
          }),
        },
      );
      // 保存返回时若已切到其它需求，勿覆盖当前页状态
      if (projectIdRef.current !== saveForId) return r.document;
      setPrototype(r.document);
      prototypeRevisionRef.current = r.document.revision || 0;
      setVersionId("");
      setVersionRefresh((n) => n + 1);
      return r.document;
    } catch (err) {
      // 他人/外部已写入更新版：先把界面同步到服务器内容，避免一直显示旧稿（如移动端首页丢失）
      const e = err as Error & {
        status?: number;
        data?: { document?: DocState };
      };
      const doc = e.status === 409 ? e.data?.document : null;
      if (
        doc &&
        typeof doc.revision === "number" &&
        doc.content != null &&
        projectIdRef.current === saveForId
      ) {
        setPrototype(doc);
        prototypeRevisionRef.current = doc.revision;
        setVersionId("");
        setVersionRefresh((n) => n + 1);
        if (!opts?.retry && opts?.rebase && opts.expectedRevision===undefined) {
          const next = opts.rebase(doc.content);
          return savePrototypeHtml(next, { retry: true });
        }
      }
      throw err;
    }
  }

  /**
   * 绑定里有 surfaceId，但原型 HTML 缺对应整页时自动重建。
   * 常见于：外部修好后，旧标签页仍用内存旧稿覆盖；或移动端首页被误删后预览串成 PC 页。
   * 页面加载阶段禁止自动删除源码。外来页面应在生成回填事务中按 scope_id 拒绝，
   * 不能像旧逻辑一样通过标题猜测后静默覆盖正式原型。
   */
  useEffect(() => {
    if (!canEdit || viewingHistory || bindingBusy) return;
    if (docsReadyProjectIdRef.current !== projectId) return;
    const html = prototype.content || "";
    if (!html.trim()) return;
    if (builderSurfaceHealRevRef.current === prototype.revision) return;

    const reqTitles = parseRequirementsScopes(
      requirements.content || "",
    ).map((r) => r.title);
    let next = html;

    let healed = 0;
    for (const b of bindings) {
      // 新增影响范围只预留绑定，不等于已经创建原型。AI 模式不补手拖壳；
      // 手动模式也要等用户真正拖入第一个组件后再生成页面。
      if (b.prototypeMode === "ai") continue;
      if (
        b.prototypeMode === "manual" &&
        normalizeBlocks(b.blocks).length === 0
      ) {
        continue;
      }
      const sid = String(b.surfaceId || "").trim();
      if (!sid) continue;
      if (b.surfaceKind === "modal") continue;
      // 外来绑定（标题不在清单且非手建）不补页，避免再把统计页写回来
      const title = String(b.title || "").trim();
      const titleOk =
        !reqTitles.length ||
        b.source === "manual" ||
        reqTitles.some((t) => titlesCompatibleForScope(t, title));
      if (!titleOk) continue;
      if (extractScreenSectionHtml(next, sid).trim()) continue;
      const platform: ScopePlatform =
        b.platform === "mobile" ? "mobile" : "web";
      let blocks = normalizeBlocks(b.blocks);
      if (platform === "mobile") {
        blocks = ensureMobilePageTitleBlock(
          flattenMenusForMobile(blocks),
          b.title || sid,
        );
      } else if (!blocks.length) {
        // Web 空绑定不造空白页，避免误建
        continue;
      }
      next = upsertPrototypeSurface(next, {
        surfaceId: sid,
        title: b.title || sid,
        kind: "screen",
        parentScreenId: b.parentScreenId,
        blocks,
        makeActive: false,
        platform,
      });
      healed += 1;
    }
    if (!healed) {
      builderSurfaceHealRevRef.current = prototype.revision;
      return;
    }
    if (!meaningfulPrototypeChange(html, next)) {
      builderSurfaceHealRevRef.current = prototype.revision;
      return;
    }
    if (builderSurfaceHealHashRef.current === next) {
      builderSurfaceHealRevRef.current = prototype.revision;
      return;
    }
    builderSurfaceHealHashRef.current = next;
    builderSurfaceHealRevRef.current = prototype.revision;
    void savePrototypeHtml(next)
      .then((doc) => {
        builderSurfaceHealRevRef.current = doc.revision;
        if (healed === 1) {
          setMsg("已自动恢复缺失的原型页面");
        } else if (healed > 1) {
          setMsg(`已自动恢复 ${healed} 个缺失的原型页面`);
        }
      })
      .catch(() => {
        // 409 时 savePrototypeHtml 已同步服务器内容；仍清标记以便下次再检查
        builderSurfaceHealRevRef.current = null;
        builderSurfaceHealHashRef.current = "";
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prototype.content,
    prototype.revision,
    bindings,
    requirements.content,
    canEdit,
    viewingHistory,
    bindingBusy,
  ]);

  /**
   * AI 按系统组件生成的 HTML 常与手拖结构不一致：
   * 检测到非标准结构时，解析后按标准渲染器重写并落库。
   */
  useEffect(() => {
    if (!canEdit || viewingHistory || bindingBusy) return;
    if (docsReadyProjectIdRef.current !== projectId) return;
    const html = prototype.content || "";
    if (
      !/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(html)
    ) {
      return;
    }
    if (builderCanonicalizeRevRef.current === prototype.revision) return;
    if (builderBlocksLookCanonical(html)) {
      builderCanonicalizeRevRef.current = prototype.revision;
      return;
    }
    const next = canonicalizePrototypeBuilderBlocks(html);
    if (!meaningfulPrototypeChange(html, next)) {
      builderCanonicalizeRevRef.current = prototype.revision;
      return;
    }
    // 同一份规范化结果只保存一次，避免 ensureAssets 等非幂等导致死循环转圈
    if (builderCanonicalizeHashRef.current === next) {
      builderCanonicalizeRevRef.current = prototype.revision;
      return;
    }
    // 规范化后仍判为非标准：只尝试一次，避免「永远差一个换行」把预览刷闪
    if (!builderBlocksLookCanonical(next)) {
      builderCanonicalizeHashRef.current = next;
      builderCanonicalizeRevRef.current = prototype.revision;
      void savePrototypeHtml(next)
        .then((doc) => {
          builderCanonicalizeRevRef.current = doc.revision;
        })
        .catch(() => {
          builderCanonicalizeRevRef.current = null;
          builderCanonicalizeHashRef.current = "";
        });
      return;
    }
    builderCanonicalizeHashRef.current = next;
    builderCanonicalizeRevRef.current = prototype.revision;
    void savePrototypeHtml(next)
      .then((doc) => {
        builderCanonicalizeRevRef.current = doc.revision;
        setMsg("已将 AI 生成的系统组件对齐为标准样式");
      })
      .catch(() => {
        builderCanonicalizeRevRef.current = null;
        builderCanonicalizeHashRef.current = "";
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prototype.content,
    prototype.revision,
    canEdit,
    viewingHistory,
    bindingBusy,
  ]);

  /** 打标记：按小组件在 body 下的路径写入红框（持久保存） */
  async function persistBlockMark(ev: {
    dynamicMark?: DynamicMarkTarget;
    markId: string;
    marked: boolean;
    indexPath: string;
    surfaceId?: string;
    relativePath?: string;
    elementId?: string;
    nodeId?: string;
    label?: string;
  }) {
    if (!canEdit || viewingHistory || !ev.indexPath) return;
    try {
      const html = setPrototypeMarkByIndexPath(
        prototype.content,
        ev.indexPath,
        ev.marked,
        ev.markId || undefined,
        {
          surfaceId: ev.surfaceId,
          relativePath: ev.relativePath,
          elementId: ev.elementId,
          nodeId: ev.nodeId,
          dynamicMark: ev.dynamicMark,
        },
      );
      if (html === prototype.content) {
        setError("未能定位标记目标，请刷新原型后重试");
        return;
      }
      await savePrototypeHtml(html);
      const name = (ev.label || "该项").slice(0, 20);
      setMsg(ev.marked ? `已标记「${name}」` : `已取消「${name}」的标记`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存标记失败");
    }
  }

  async function clearAllMarks() {
    if (!canEdit || viewingHistory) return;
    // 只清当前影响范围对应屏（含其下内嵌页），不动其它影响范围的红框
    const surfaceId =
      activeScope?.overlayId ||
      activeScope?.screenId ||
      existingBinding?.surfaceId ||
      "";
    if (!surfaceId) {
      setError("请先选中一个影响范围");
      return;
    }
    try {
      const html = clearPrototypeBlockMarks(prototype.content, { surfaceId });
      if (html === prototype.content) {
        setMsg(
          activeScope?.title
            ? `「${activeScope.title}」当前没有标记`
            : "当前没有标记",
        );
        return;
      }
      await savePrototypeHtml(html);
      setMsg(
        activeScope?.title
          ? `已清除「${activeScope.title}」的标记`
          : "已清除当前影响范围的标记",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "清除标记失败");
    }
  }

  async function saveScopeBinding(binding: ScopeBindingOverride) {
    const prev = bindings.find((b) => b.scopeId === binding.scopeId);
    // 合并保存：避免联动弹窗覆盖掉「手建」目录来源、搭建区块等字段
    const merged: ScopeBindingOverride = {
      ...prev,
      ...binding,
      source: binding.source ?? prev?.source,
      blocks:
        binding.blocks !== undefined ? binding.blocks : prev?.blocks,
      brief:
        binding.brief !== undefined ? binding.brief : prev?.brief ?? null,
      parentScreenId:
        binding.parentScreenId !== undefined
          ? binding.parentScreenId
          : prev?.parentScreenId ?? null,
      title: binding.title || prev?.title || "",
    };
    const next = bindings.filter((b) => b.scopeId !== merged.scopeId);
    next.push(merged);
    await persistBindings(next);
  }

  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false);
  const [libraryApplyBusy, setLibraryApplyBusy] = useState(false);
  useEffect(() => { setLibraryPickerOpen(false); }, [projectId, activeScope?.id]);
  async function applyLibraryPrototype(id: string): Promise<boolean> {
    if (!activeScope || !canEdit || activeScopeHasPrototype || libraryApplyBusy) return false;
    const saveForId = projectId;
    setLibraryApplyBusy(true);
    setError("");
    try {
      const r = await api<{document: DocState; bindings: ScopeBindingOverride[]; bindingRevision: number; prototypeMode: "ai" | "manual"}>(`/api/prototype-library/${id}/apply`, {
        method: "POST", body: JSON.stringify({ projectId, scopeId: activeScope.id, revision: prototypeRevisionRef.current, bindingRevision: bindingsRevisionRef.current }),
      });
      if (projectIdRef.current !== saveForId) return false;
      setPrototype(r.document);
      prototypeRevisionRef.current = r.document.revision;
      setBindings(r.bindings);
      bindingsRevisionRef.current = r.bindingRevision;
      setBindingsRevision(r.bindingRevision);
      setVersionRefresh(n => n + 1);
      setMsg(`已从原型库导入，保留${r.prototypeMode === "manual" ? "手动拖拽" : "AI 绘制"}模式`);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "原型导入失败");
      return false;
    }
    finally { setLibraryApplyBusy(false); }
  }

  async function changePrototypeAuthoringMode(
    nextMode: PrototypeAuthoringMode,
  ) {
    if (!activeScope || !canEdit || viewingHistory || bindingBusy) return;
    if (nextMode === activePrototypeMode) return;
    if (activeScopeHasPrototype) {
      setError("");
      setModeLockNotice(
        `「${activeScope.title}」已经存在${
          activePrototypeMode === "manual" ? "手动拖拽" : "AI 绘制"
        }原型，创建原型后不能修改模式。`,
      );
      return;
    }

    setError("");
    const surfaceKind =
      activeScope.surfaceKind === "modal" ||
      activeScope.surfaceKind === "drawer"
        ? activeScope.surfaceKind
        : "screen";
    const surfaceId =
      existingBinding?.surfaceId ||
      activeScope.overlayId ||
      activeScope.screenId ||
      slugifyScopeId(activeScope.title);
    try {
      await saveScopeBinding({
        ...existingBinding,
        scopeId: activeScope.id,
        title: activeScope.title,
        manual:
          existingBinding?.manual ?? Boolean(activeScope.isManualScope),
        source:
          existingBinding?.source ||
          (activeScope.isManualScope ? "manual" : "requirements"),
        surfaceKind,
        surfaceId,
        parentScreenId:
          surfaceKind === "modal" || surfaceKind === "drawer"
            ? existingBinding?.parentScreenId ||
              activeScope.parentScreenId ||
              null
            : null,
        blocks: existingBinding?.blocks || [],
        platform:
          existingBinding?.platform || activeScope.platform || "web",
        prototypeMode: nextMode,
      });
      setMsg(
        `原型模式已切换为${
          nextMode === "manual" ? "「手动拖拽」" : "「AI 绘制」"
        }；生成实际原型后模式将锁定。`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换原型模式失败");
    }
  }

  async function resetScopeBinding(scopeId: string) {
    const prev = bindings.find((b) => b.scopeId === scopeId);
    // 手建目录条目不能整条删掉，否则左侧会消失；只清 PRD 覆盖，回到自动标题匹配
    if (prev?.source === "manual") {
      await saveScopeBinding({
        ...prev,
        prdTitle: null,
        manual: true,
        source: "manual",
      });
      setMsg("已恢复自动匹配（手建目录保留）");
      return;
    }
    const next = bindings.filter((b) => b.scopeId !== scopeId);
    await persistBindings(next);
    setMsg("已恢复自动匹配");
  }

  async function createDocumentPage(input: {
    kind: "background" | "flowchart" | "mindmap" | "board";
    title: string;
  }) {
    const scopeId = `page-manual-${input.kind}-${Date.now().toString(36)}`;
    const pageContent =
      input.kind === "flowchart"
        ? serializeFlowDoc(createDefaultFlowDoc())
        : input.kind === "mindmap"
          ? serializeMindmapDoc(DEFAULT_MINDMAP_DOC)
          : input.kind === "board" ? JSON.stringify(emptyBoard()) : `# ${input.title}\n\n`;
    const binding: ScopeBindingOverride = {
      scopeId,
      title: input.title,
      manual: true,
      source: "manual",
      pageKind: input.kind,
      pageContent,
      assetKey: `manual:${scopeId}`,
    };
    const ordered = scopeNavOrder.filter((id) =>
      bindings.some((item) => item.scopeId === id),
    );
    let lastDocument = -1;
    for (let index = 0; index < ordered.length; index += 1) {
      const current = bindings.find((item) => item.scopeId === ordered[index]);
      if (!isStudioDocumentPage(current)) break;
      lastDocument = index;
    }
    const nextNav = [
      ...ordered.slice(0, lastDocument + 1),
      scopeId,
      ...ordered.slice(lastDocument + 1),
    ];
    const next = [...bindings, binding];
    preferScopeIdRef.current = scopeId;
    setBindings(next);
    setScopeNavOrder(nextNav);
    setActiveScopeId(scopeId);
    setAddPageOpen(false);
    await persistBindings(next, nextNav);
    const kindLabel =
      input.kind === "background" ? "需求背景" : input.kind === "flowchart" ? "流程图" : input.kind === "board" ? "画板" : "思维导图";
    setMsg(`已新增${kindLabel}「${input.title}」`);
  }

  const bindingsLiveRef = useRef(bindings);
  bindingsLiveRef.current = bindings;
  const scopeNavLiveRef = useRef(scopeNavOrder);
  scopeNavLiveRef.current = scopeNavOrder;
  const requirementsLiveRef = useRef(requirements);
  requirementsLiveRef.current = requirements;
  if ((requirements.revision || 0) >= (requirementsRevisionRef.current || 0)) {
    requirementsRevisionRef.current = requirements.revision || 0;
  }
  /** 流程图、思维导图连续改动时排队保存，避免两次写入撞版本号 */
  const diagramSaveChainRef = useRef<Promise<void>>(Promise.resolve());

  function enqueueDiagramSave(scopeId: string, content: string) {
    diagramSaveChainRef.current = diagramSaveChainRef.current
      .catch(() => undefined)
      .then(() => saveDocumentPageContent(content, { quiet: true, scopeId }));
  }

  async function saveDocumentPageContent(
    content: string,
    opts?: { quiet?: boolean; scopeId?: string },
  ) {
    const scopeId = opts?.scopeId || activeScopeId;
    const page = bindingsLiveRef.current.find((item) => item.scopeId === scopeId);
    if (!page || !isStudioDocumentPage(page)) return;
    if ((page.pageContent || "") === content) return;
    const next = bindingsLiveRef.current.map((item) =>
      item.scopeId === page.scopeId ? { ...item, pageContent: content } : item,
    );
    bindingsLiveRef.current = next;
    await persistBindings(next, scopeNavLiveRef.current, opts?.quiet ? { silent: true } : undefined);
    const assetKey = String(page.assetKey || "");
    if (page.pageKind !== "background" && assetKey && !assetKey.startsWith("manual:")) {
      const currentRequirements = requirementsLiveRef.current.content || "";
      const rewritten = writeDiagramBackToRequirements(
        currentRequirements,
        assetKey,
        content,
      );
      if (rewritten !== currentRequirements) {
        try {
          await saveRequirements(rewritten, { keepPreview: true, quiet: opts?.quiet });
        } catch (err) {
          setError(err instanceof Error ? err.message : "写回需求分析失败");
        }
      }
    }
    if (!opts?.quiet) setMsg("已保存");
  }

  async function deleteDocumentPage(page: ScopeBindingOverride) {
    if (
      !window.confirm(
        `确定删除页面「${page.title || "未命名页面"}」？\n只从左侧去掉这一页，不删除需求分析和原型。`,
      )
    ) {
      return;
    }
    const deleteProjectId=projectIdRef.current;
    setBindingBusy(true);setError("");
    try{
      const latest=await api<{revision:number;bindings:ScopeBindingOverride[];navOrder?:string[]}>(`/api/projects/${deleteProjectId}/scope-bindings`);
      if(projectIdRef.current!==deleteProjectId)return;
      const next=latest.bindings.filter(item=>item.scopeId!==page.scopeId);
      const nextNav=(latest.navOrder||[]).filter(id=>id!==page.scopeId);
      await persistBindings(next,nextNav,{expectedProjectId:deleteProjectId,expectedRevision:latest.revision});
      if(projectIdRef.current!==deleteProjectId)return;
      if(activeScopeId===page.scopeId){preferScopeIdRef.current=null;setActiveScopeId("");}
      setMsg("已删除页面");
    }catch(error){if(projectIdRef.current===deleteProjectId)setError(error instanceof Error?error.message:"删除未完成，请刷新后重试");}
    finally{setBindingBusy(false);}
  }

  async function renameDocumentPage(page: ScopeBindingOverride) {
    const name = window.prompt("页面名称", page.title || "");
    const title = String(name || "").trim();
    if (!title || title === page.title) return;
    const next = bindings.map((item) =>
      item.scopeId === page.scopeId ? { ...item, title } : item,
    );
    await persistBindings(next, scopeNavOrder);
    setMsg(`已改名为「${title}」`);
  }

  async function createManualScope(input: {
    title: string;
    kind: "screen" | "modal";
    parentScreenId?: string;
    platform: ScopePlatform;
  }) {
    setBindingBusy(true);
    setError("");
    try {
      // PRD 先保存、再从工具栏新增同名范围时，复用按标题首次生成的
      // 稳定 scope_id，不能再造一条同名 binding。
      const existingTitleBinding = bindings.find(
        (binding) =>
          (binding.title || "").trim() === input.title.trim() &&
          (!binding.platform || binding.platform === input.platform),
      );
      let surfaceId = slugifyScopeId(input.title);
      // 避免与已有绑定 / 原型 HTML 屏 id 撞车（撞车会 upsert 进旧屏，看起来像「把当前页带到新范围」）
      const occupied = new Set(
        bindings.map((b) => String(b.surfaceId || "").trim()).filter(Boolean),
      );
      for (const m of String(prototype.content || "").matchAll(
        /<section\b[^>]*\bid=["']([^"']+)["']/gi,
      )) {
        const id = String(m[1] || "").trim();
        if (id) occupied.add(id);
      }
      let guard = 0;
      while (occupied.has(surfaceId) && guard < 8) {
        surfaceId = slugifyScopeId(
          `${input.title}-${input.platform === "mobile" ? "mobile" : "web"}`,
        );
        guard += 1;
      }
      // 与 buildImpactScopes 从原型表面生成的 id 一致（screen-xxx / modal-xxx）
      const scopeId =
        existingTitleBinding?.scopeId ||
        `${input.kind === "modal" ? "modal" : "screen"}-${surfaceId}`;
      const platform: ScopePlatform =
        input.platform === "mobile" ? "mobile" : "web";
      // 新增影响范围只建立目录与绑定，不创建空白 HTML 页面。
      // 原型模式默认 AI；用户切到手动拖拽并添加首个组件时才生成手拖页。
      const blocks: BuilderBlock[] = [];

      const binding: ScopeBindingOverride = {
        ...existingTitleBinding,
        scopeId,
        title: input.title,
        manual: true,
        source: "manual",
        surfaceKind: input.kind,
        surfaceId,
        parentScreenId: input.parentScreenId || null,
        blocks,
        platform,
        prototypeMode: existingTitleBinding?.prototypeMode || "ai",
      };
      // 无需求清单时：把左侧已有、尚未落 binding 的整页一并收成手建绑定，
      // 避免「只留下新建这一条、其它未绑定项像被删掉」
      const hasReqScopes = parseRequirementsScopes(
        requirements.content || "",
      ).length;
      const migrated: ScopeBindingOverride[] = [];
      if (!hasReqScopes) {
        for (const s of scopes) {
          const sid = String(s.screenId || s.overlayId || "").trim();
          if (!sid) continue;
          const exists = bindings.some(
            (b) =>
              b.scopeId === s.id ||
              b.surfaceId === sid ||
              (b.title || "").trim() === s.title,
          );
          if (exists) continue;
          const kind =
            s.surfaceKind === "modal" || s.surfaceKind === "drawer"
              ? "modal"
              : "screen";
          migrated.push({
            scopeId: s.id,
            title: s.title,
            manual: true,
            source: "manual",
            surfaceKind: kind,
            surfaceId: sid,
            parentScreenId: s.parentScreenId || null,
            blocks: [],
            platform: s.platform === "mobile" ? "mobile" : "web",
            prototypeMode: resolvePrototypeAuthoringMode(
              extractScopePrototypeHtml(prototype.content, s),
              null,
            ),
          });
        }
      }
      const byId = new Map<string, ScopeBindingOverride>();
      for (const b of [...bindings, ...migrated, binding]) {
        byId.set(b.scopeId, b);
      }
      const next = Array.from(byId.values());
      const documentIds = bindings
        .filter((item) => isStudioDocumentPage(item))
        .map((item) => item.scopeId);
      const nextNav = mergeScopeNavOrder(
        [
          ...documentIds,
          ...scopes.map((s) => s.id).filter((id) => id !== scopeId),
          ...migrated.map((m) => m.scopeId),
          scopeId,
        ],
        scopeNavOrder,
      );

      // 先钉住「要看的屏」，避免 savePrototype 触发重渲时仍用旧 previewScreenId 激活上一页
      const previewSid =
        input.kind === "modal" ? String(input.parentScreenId || "") : "";
      preferScopeIdRef.current = scopeId;
      previewScreenIdRef.current = previewSid;

      setBindings(next);
      setScopeNavOrder(nextNav);
      draftBlocksScopeIdRef.current = scopeId;
      setDraftBlocks(blocks);
      setDraftParentScreenId(input.parentScreenId || "");
      preferScopeIdRef.current = scopeId;
      setActiveScopeId(scopeId);
      updatePreviewScreenId(previewSid);
      setAddScopeOpen(false);
      setAddPageOpen(false);

      await persistBindings(next, nextNav);
      preferScopeIdRef.current = scopeId;
      setActiveScopeId(scopeId);
      updatePreviewScreenId(previewSid);
      setMsg(
        platform === "mobile"
          ? `已新增移动端影响范围「${input.title}」，原型模式默认为 AI 绘制`
          : `已新增影响范围「${input.title}」，原型模式默认为 AI 绘制`,
      );
    } catch (err) {
      preferScopeIdRef.current = null;
      setError(err instanceof Error ? err.message : "新增失败");
    } finally {
      setBindingBusy(false);
    }
  }

  async function editManualScope(input: {
    title: string;
    kind: "screen" | "modal";
    parentScreenId?: string;
    platform: ScopePlatform;
  }) {
    if (!editScopeId) return;
    if (prdMode === "edit" && !(await savePrdDraftBeforeLeavingEditor())) return;
    const scope = scopes.find((s) => s.id === editScopeId);
    if (!scope) return;
    setBindingBusy(true);
    setError("");
    try {
      const kind =
        scope.surfaceKind === "modal" || scope.surfaceKind === "drawer"
          ? "modal"
          : "screen";
      const binding =
        bindings.find((b) => b.scopeId === scope.id) ||
        bindings.find((b) => b.title === scope.title);
      const surfaceId =
        kind === "screen"
          ? scope.screenId || binding?.surfaceId || ""
          : scope.overlayId || binding?.surfaceId || "";
      const platform: ScopePlatform =
        input.platform === "mobile" ? "mobile" : "web";
      const prevPlatform: ScopePlatform =
        binding?.platform === "mobile" || scope.platform === "mobile"
          ? "mobile"
          : "web";
      const platformChanged = platform !== prevPlatform;
      const dup = scopes.some(
        (s) =>
          s.id !== scope.id &&
          (s.platform || "web") === platform &&
          String(s.title || "").trim() === input.title,
      );
      if (dup) {
        throw new Error(`已有同名影响范围「${input.title}」，请换一个名称`);
      }
      const rawBlocks = normalizeBlocks(binding?.blocks);
      const blocks =
        platform === "mobile"
          ? ensureMobilePageTitleBlock(
              flattenMenusForMobile(rawBlocks),
              input.title,
            )
          : rawBlocks.filter(
              (b) => b.type !== "back" && b.type !== "pageTitle",
            );
      const patchMeta = (html: string) =>
        patchPrototypeSurfaceMeta(html, {
          surfaceId,
          title: input.title,
          kind,
          parentScreenId: kind === "modal" ? input.parentScreenId : undefined,
        });
      let html = prototype.content;
      if (surfaceId) {
        if (kind === "screen" && platformChanged) {
          // 端类型变更时重套壳，保留组件
          html = upsertPrototypeSurface(html, {
            surfaceId,
            title: input.title,
            kind: "screen",
            blocks,
            makeActive: true,
            platform,
          });
        } else {
          // 只改名称：不要整页重编译，否则容易保存失败并冲掉表单
          html = patchMeta(html);
        }
        if (html !== prototype.content) {
          await savePrototypeHtml(html, {
            rebase: (latest) =>
              kind === "screen" && platformChanged
                ? upsertPrototypeSurface(latest, {
                    surfaceId,
                    title: input.title,
                    kind: "screen",
                    blocks,
                    makeActive: true,
                    platform,
                  })
                : patchMeta(latest),
          });
        }
      }
      const keepManual =
        scope.isManualScope || binding?.source === "manual";
      const nextBinding: ScopeBindingOverride = {
        scopeId: scope.id,
        title: input.title,
        manual: keepManual,
        source: keepManual ? "manual" : binding?.source || "requirements",
        surfaceKind: kind,
        surfaceId: surfaceId || binding?.surfaceId || null,
        parentScreenId:
          kind === "modal" ? input.parentScreenId || null : null,
        blocks,
        prdTitle:
          binding?.prdTitle ||
          scope.matchedPrdTitle ||
          scope.title ||
          null,
        platform,
        brief: binding?.brief ?? null,
        prototypeMode: binding?.prototypeMode || activePrototypeMode,
      };
      const next = [
        ...bindings.filter((b) => b.scopeId !== scope.id),
        nextBinding,
      ];
      await persistBindings(next);
      setEditScopeId(null);
      setMsg(`已更新「${input.title}」`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "编辑失败");
    } finally {
      setBindingBusy(false);
    }
  }

  async function deleteScope(scope: ImpactScope) {
    if (bindingBusy || scopeDeletionRef.current) return;
    const deleteProjectId = projectId;
    if (
      !window.confirm(
        `确定删除影响范围「${scope.title}」？\n将移除该影响范围及对应 PRD 内容；如果原型被其它页面或影响范围复用，则保留原型。需求分析保持不变。`,
      )
    ) {
      return;
    }
    scopeDeletionRef.current = true;
    setDeletingScope({projectId:deleteProjectId,title:scope.title});
    setBindingBusy(true);
    setError("");
    try {
      // Paint the progress layer before parsing a large prototype; a background
      // tab must still continue even when animation frames are paused.
      await new Promise<void>(resolve => {
        const timer = window.setTimeout(resolve, 100);
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
          window.clearTimeout(timer);
          resolve();
        }));
      });
      // Resolve the requested ID against the current directory before deriving a
      // destructive update; a stale tab must not erase another newly added page.
      const latest = await api<{revision:number;bindings:ScopeBindingOverride[];navOrder?:string[]}>(`/api/projects/${deleteProjectId}/scope-bindings`);
      if(projectIdRef.current!==deleteProjectId)return;
      const bindings=latest.bindings||[],scopeNavOrder=latest.navOrder||[];
      setBindings(bindings);setScopeNavOrder(scopeNavOrder);
      bindingsRevisionRef.current=latest.revision;setBindingsRevision(latest.revision);
      const currentPage=bindings.find(item=>item.scopeId===scope.id);
      if(isStudioDocumentPage(currentPage)){
        await persistBindings(bindings.filter(item=>item.scopeId!==scope.id),scopeNavOrder.filter(id=>id!==scope.id),{expectedProjectId:deleteProjectId,expectedRevision:latest.revision});
        if(projectIdRef.current===deleteProjectId){if(activeScopeId===scope.id)setActiveScopeId("");setMsg("已删除页面，需求分析和原型保持不变");}
        return;
      }
      const scopes=buildImpactScopes(requirements.content,prd.content,prototype.content,bindings,scopeNavOrder,latest.revision>0);
      scope=scopes.find(item=>item.id===scope.id)||scope;
      const kind =
        scope.surfaceKind === "modal" || scope.surfaceKind === "drawer"
          ? "modal"
          : "screen";
      const binding = bindings.find((b) => b.scopeId === scope.id);
      // Persisted identity wins over display-time title/index inference.
      const surfaceId = binding?.surfaceId ||
        (kind === "screen" ? scope.screenId : scope.overlayId) || "";
      let html = prototype.content;
      if (surfaceId) {
        html = removePrototypeSurface(html, surfaceId, kind);
      }
      // 删除发生在首次固化之前时，先把其它可见范围转换成稳定绑定；否则
      // bindings=[] 会让本次删除看起来像“全部清空”，下次解析又会把范围补回来。
      const bindingById = new Map(
        bindings.map((item) => [item.scopeId, item] as const),
      );
      for (const item of scopes) {
        if (bindingById.has(item.id)) continue;
        const itemKind =
          item.surfaceKind === "modal" || item.surfaceKind === "drawer"
            ? "modal"
            : "screen";
        bindingById.set(item.id, {
          scopeId: item.id,
          title: item.title,
          manual: Boolean(item.isManualScope),
          source: item.isManualScope ? "manual" : "requirements",
          surfaceKind: itemKind,
          surfaceId:
            itemKind === "modal" ? item.overlayId || null : item.screenId || null,
          parentScreenId: item.parentScreenId || null,
          blocks: [],
          prdTitle: item.matchedPrdTitle || item.title || null,
          platform: item.platform === "mobile" ? "mobile" : "web",
        });
      }
      // scope_id 是唯一身份。标题允许重名/改名，不能再用标题做删除条件。
      const next = [...bindingById.values()].filter(
        (item) => item.scopeId !== scope.id,
      );
      // 删除最后一个影响范围时，共享导航壳已经没有可展示的业务页面。
      // 一并清空正式原型，避免预览仍显示一张只有菜单的旧图。
      if (!next.some((item) => !isStudioDocumentPage(item))) html = "";
      const nextNav = mergeScopeNavOrder(
        [
          ...next.filter((item) => isStudioDocumentPage(item)).map((item) => item.scopeId),
          ...scopes.map((s) => s.id).filter((id) => id !== scope.id),
        ],
        scopeNavOrder.filter((id) => id !== scope.id),
      );
      const result = await api<{
        documents: Array<{
          type: DocType;
          content: string;
          revision: number;
          updatedAt: string;
          unchanged: boolean;
        }>;
        bindingRevision: number | null;
        prototypePreserved: boolean;
      }>(`/api/projects/${projectId}/documents/mutation`, {
        method: "POST",
        body: JSON.stringify({
          reason: "delete_scope",
          scopeId: scope.id,
          scopeTitle: scope.matchedPrdTitle || scope.title,
          writes: [
            {
              type: "prototype",
              content: html,
              revision: prototypeRevisionRef.current || prototype.revision,
            },
          ],
          binding: {
            revision: bindingsRevisionRef.current,
            bindings: next,
            navOrder: nextNav,
          },
        }),
      });
      if (projectIdRef.current !== deleteProjectId) return;
      const committedPrototype = result.documents.find(
        (document) => document.type === "prototype",
      );
      if (committedPrototype) {
        const nextPrototype = {
          content: committedPrototype.content,
          revision: committedPrototype.revision,
        };
        setPrototype(nextPrototype);
        prototypeRevisionRef.current = nextPrototype.revision;
      }
      const committedPrd = result.documents.find(
        (document) => document.type === "prd",
      );
      if (committedPrd) {
        const nextPrd = {
          content: committedPrd.content,
          revision: committedPrd.revision,
        };
        setPrd(nextPrd);
        setPrdDraft(nextPrd.content);
      }
      setBindings(next);
      setScopeNavOrder(nextNav);
      const nextBindingRevision =
        result.bindingRevision ?? bindingsRevisionRef.current;
      setBindingsRevision(nextBindingRevision);
      bindingsRevisionRef.current = nextBindingRevision;
      setVersionId("");
      setVersionRefresh((value) => value + 1);
      if (activeScopeId === scope.id) {
        preferScopeIdRef.current = null;
        setActiveScopeId("");
        draftBlocksScopeIdRef.current = "";
        setDraftBlocks([]);
      }
      setMsg(result.prototypePreserved
        ? `已删除「${scope.title}」及对应 PRD，共享原型已保留`
        : `已删除「${scope.title}」及对应 PRD`);
    } catch (err) {
      if (projectIdRef.current === deleteProjectId) setError(err instanceof Error ? err.message : "删除失败");
    } finally {
      scopeDeletionRef.current = false;
      setDeletingScope(current => current?.projectId === deleteProjectId ? null : current);
      setBindingBusy(false);
    }
  }

  /**
   * 快捷卡片「链接页面」：只准备内嵌页数据（不新建影响范围）。
   * 实际 HTML 由 writeBlocksToScope → syncShortcutLinkPagesInHtml 写入。
   */
  function stripOrphanShortcutLinkBindings(
    hostBlocks: BuilderBlock[],
    hostSurfaceId: string,
    baseBindings: ScopeBindingOverride[],
  ): ScopeBindingOverride[] {
    const linkIds = collectShortcutLinkSurfaceIds(hostBlocks);
    if (!linkIds.size) return baseBindings;
    return baseBindings.filter((b) => {
      const sid = String(b.surfaceId || "").trim();
      if (!sid || !linkIds.has(sid)) return true;
      // 曾误建为影响范围的快捷链接页：从目录中移除
      if (b.source === "manual" && b.surfaceKind === "screen") {
        const parent = String(b.parentScreenId || "").trim();
        if (!parent || parent === hostSurfaceId) return false;
      }
      return true;
    });
  }

  /** 当前预览是否落在某快捷卡片的链接内嵌页上 */
  function findShortcutLinkContext(screenId: string): {
    hostScope: ImpactScope;
    hostBlocks: BuilderBlock[];
    shortcut: Extract<BuilderBlock, { type: "shortcut" }>;
    item: BuilderShortcutItem;
    itemIndex: number;
  } | null {
    const sid = String(screenId || "").trim();
    if (!sid) return null;
    const norm = (s: string) =>
      String(s || "")
        .replace(/\s+/g, "")
        .toLowerCase();

    const tryHost = (
      scope: ImpactScope,
      blocks: BuilderBlock[],
    ): ReturnType<typeof findShortcutLinkContext> => {
      for (const b of blocks) {
        if (b.type !== "shortcut") continue;
        let itemIndex = (b.items || []).findIndex(
          (it) => String(it.linkSurfaceId || "").trim() === sid,
        );
        // 兜底：按链接页标题匹配（旧数据 id 漂移时）
        if (itemIndex < 0) {
          itemIndex = (b.items || []).findIndex((it) => {
            const title = String(it.linkPageTitle || "").trim();
            return title && norm(title) === norm(sid);
          });
        }
        if (itemIndex < 0) continue;
        return {
          hostScope: scope,
          hostBlocks: blocks,
          shortcut: b,
          item: b.items[itemIndex],
          itemIndex,
        };
      }
      return null;
    };

    if (activeScope) {
      const hostBlocks = mergeScopeBlocksFromHtml(
        draftBlocks,
        htmlForScopeMerge(activeScope),
      );
      const hit = tryHost(activeScope, hostBlocks);
      if (hit) return hit;
    }

    for (const binding of bindings) {
      const scope = scopes.find((s) => s.id === binding.scopeId);
      if (!scope) continue;
      const hit = tryHost(scope, normalizeBlocks(binding.blocks));
      if (hit) return hit;
    }
    return null;
  }

  /**
   * 当前预览是否落在「整页表单」内嵌屏上（表单组件挂在宿主/链接页 blocks 里）。
   */
  function findDetailFormContext(screenId: string): {
    hostScope: ImpactScope;
    hostBlocks: BuilderBlock[];
    detail: Extract<BuilderBlock, { type: "detail" }>;
    shortcutLink?: {
      shortcutId: string;
      itemIndex: number;
      hostBlocks: BuilderBlock[];
    };
  } | null {
    const sid = String(screenId || "").trim();
    if (!sid) return null;

    const matchDetail = (
      blocks: BuilderBlock[],
    ): Extract<BuilderBlock, { type: "detail" }> | null => {
      for (const b of blocks) {
        if (b.type !== "detail") continue;
        if ((b.interactType || "modal") !== "page") continue;
        if (detailBlockSurfaceId(b) === sid) return b;
      }
      return null;
    };

    const tryHost = (
      scope: ImpactScope,
      hostBlocks: BuilderBlock[],
    ): ReturnType<typeof findDetailFormContext> => {
      const onHost = matchDetail(hostBlocks);
      if (onHost) {
        return { hostScope: scope, hostBlocks, detail: onHost };
      }
      for (const b of hostBlocks) {
        if (b.type !== "shortcut") continue;
        for (let i = 0; i < (b.items || []).length; i++) {
          const pageBlocks = normalizeBlocks(b.items[i].linkPageBlocks);
          const hit = matchDetail(pageBlocks);
          if (!hit) continue;
          return {
            hostScope: scope,
            hostBlocks: pageBlocks,
            detail: hit,
            shortcutLink: {
              shortcutId: b.id,
              itemIndex: i,
              hostBlocks,
            },
          };
        }
      }
      return null;
    };

    if (activeScope) {
      let hostBlocks = mergeScopeBlocksFromHtml(
        draftBlocks,
        htmlForScopeMerge(activeScope),
      );
      hostBlocks = mergeLinkedDetailBlocksFromHtml(
        hostBlocks,
        prototype.content,
        resolveSurfaceIdForScope(
          activeScope,
          bindings.find((x) => x.scopeId === activeScope.id),
          prototype.content,
        ),
      );
      const hit = tryHost(activeScope, hostBlocks);
      if (hit) return hit;
    }
    for (const binding of bindings) {
      const scope = scopes.find((s) => s.id === binding.scopeId);
      if (!scope) continue;
      let hostBlocks = mergeLinkedDetailBlocksFromHtml(
        normalizeBlocks(binding.blocks),
        prototype.content,
        resolveSurfaceIdForScope(scope, binding, prototype.content),
      );
      const hit = tryHost(scope, hostBlocks);
      if (hit) return hit;
    }
    // HTML 兜底：嵌入表单屏本身带 detail 标记，但绑定尚未收录
    const section = extractScreenSectionHtml(prototype.content, sid);
    if (section.trim()) {
      const details = extractDetailBlocksFromHtml(section);
      const detail0 = details[0];
      if (detail0) {
        const detail = {
          ...detail0,
          surfaceId: detail0.surfaceId || sid,
          interactType: "page" as const,
        };
        const parentId =
          section.match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1]?.trim() ||
          "";
        let hostScope: ImpactScope | undefined;
        if (parentId) {
          const bySurface = bindings.find((x) => x.surfaceId === parentId);
          if (bySurface) {
            hostScope =
              scopes.find((s) => s.id === bySurface.scopeId) ||
              scopes.find((s) => s.title === bySurface.title);
          }
          if (!hostScope) {
            hostScope = scopes.find((s) => {
              const bind =
                bindings.find((x) => x.scopeId === s.id) ||
                bindings.find((x) => x.title === s.title);
              return (
                resolveSurfaceIdForScope(s, bind, prototype.content) ===
                parentId
              );
            });
          }
        }
        hostScope = hostScope || activeScope || scopes[0];
        if (hostScope) {
          let hostBlocks = mergeScopeBlocksFromHtml(
            hostScope.id === activeScopeId
              ? draftBlocks
              : normalizeBlocks(
                  (
                    bindings.find((x) => x.scopeId === hostScope!.id) ||
                    bindings.find((x) => x.title === hostScope!.title)
                  )?.blocks,
                ),
            htmlForScopeMerge(hostScope),
          );
          hostBlocks = mergeLinkedDetailBlocksFromHtml(
            hostBlocks,
            prototype.content,
          );
          const blocks = hostBlocks.some((b) => b.id === detail.id)
            ? hostBlocks.map((b) => (b.id === detail.id ? detail : b))
            : [...hostBlocks, detail];
          return { hostScope, hostBlocks: blocks, detail };
        }
      }
    }
    return null;
  }

  function patchShortcutLinkPageBlocks(
    hostBlocks: BuilderBlock[],
    shortcutId: string,
    itemIndex: number,
    pageBlocks: BuilderBlock[],
  ): BuilderBlock[] {
    return hostBlocks.map((b) => {
      if (b.type !== "shortcut" || b.id !== shortcutId) return b;
      const items = b.items.map((it, i) =>
        i === itemIndex
          ? { ...it, linkPageBlocks: sortBlocksForScreen(pageBlocks) }
          : it,
      );
      return { ...b, items };
    });
  }

  /** 把区块写入指定影响范围的原型并立刻回显；返回最新 HTML 与 surfaceId */
  async function writeBlocksToScope(
    scope: ImpactScope,
    blocks: BuilderBlock[],
    opts?: {
      parentScreenId?: string;
      generatedBase?:{projectId:string;revision:number;content:string;owner:string;bindingsRevision:number};
      htmlBase?: string;
      title?: string;
      surfaceId?: string;
      /** 图片转原型时写入的需求描述 */
      brief?: string | null;
      /** 系统组件表达不了的 AI 自由 HTML（先写入主区，再与组件 hybrid 合并） */
      freeHtml?: string | null;
      /**
       * 图片转原型：清空旧主区后按组件重建，避免上次误抄的分页等脏 HTML 被 hybrid 留在查询上方
       */
      rebuildMain?: boolean;
      /** 一并写入的其它影响范围绑定 */
      extraBindings?: ScopeBindingOverride[];
    },
  ): Promise<{ content: string; surfaceId: string }> {
    // 手建整页 / 弹窗
    const kind =
      scope.surfaceKind === "modal" || scope.surfaceKind === "drawer"
        ? "modal"
        : "screen";
    const binding =
      bindings.find((b) => b.scopeId === scope.id) ||
      bindings.find(
        (b) =>
          b.title === scope.title &&
          (b.platform || "web") === (scope.platform || "web"),
      ) ||
      bindings.find((b) => b.title === scope.title);
    const surfaceId =
      opts?.surfaceId ||
      resolveSurfaceIdForScope(scope, binding, opts?.htmlBase ?? prototype.content);
    const parentScreenId =
      kind === "modal"
        ? opts?.parentScreenId ||
          draftParentScreenId ||
          binding?.parentScreenId ||
          scope.parentScreenId ||
          undefined
        : undefined;
    const title = opts?.title || scope.title;
    let htmlBase = opts?.htmlBase ?? prototype.content;
    const platform: ScopePlatform =
      binding?.platform === "mobile" ||
      scope.platform === "mobile" ||
      detectSurfacePlatform(htmlBase, surfaceId) === "mobile"
        ? "mobile"
        : "web";
    // 写入以传入 blocks 为准（删除菜单等会丢）；调用方在「新增」前自行 merge
    // 移动端：菜单拍平 + 保证有页面标题组件
    let blocksToPersist =
      platform === "mobile" ? flattenMenusForMobile(blocks) : blocks;
    if (platform === "mobile" && kind === "screen") {
      blocksToPersist = ensureMobilePageTitleBlock(blocksToPersist, title);
    }
    if (platform === "web") {
      blocksToPersist = blocksToPersist.filter(
        (b) =>
          b.type !== "back" &&
          b.type !== "pageTitle" &&
          b.type !== "shortcut" &&
          b.type !== "cardList",
      );
    }
    blocksToPersist = dedupeListPageBuilderBlocks(
      stripRedundantQueryActionBlocks(normalizeBlocks(blocksToPersist)),
    );
    const freeHtml = String(opts?.freeHtml || "").trim();
    const rebuildMain = Boolean(opts?.rebuildMain);
    // 图片转原型：先清空主区，避免旧分页/错位按钮被 hybrid 合并保留
    if (rebuildMain && kind === "screen") {
      htmlBase = upsertPrototypeSurface(htmlBase, {
        surfaceId,
        title,
        kind,
        parentScreenId,
        blocks: [],
        makeActive: true,
        platform,
      });
      htmlBase = clearPrototypeSurfaceMain(htmlBase, surfaceId);
    } else if (freeHtml && kind === "screen") {
      // 普通混排：先落自由 HTML，再 upsert 组件
      htmlBase = upsertPrototypeSurface(htmlBase, {
        surfaceId,
        title,
        kind,
        parentScreenId,
        blocks: [],
        makeActive: true,
        platform,
      });
      htmlBase = injectUnmarkedHtmlIntoSurfaceMain(
        htmlBase,
        surfaceId,
        freeHtml,
      );
    }
    const prevBlocks = normalizeBlocks(binding?.blocks);
    // 改组件会重编译 HTML，需把打标记迁回，否则保存后红框消失
    const preservedMarks = extractPrototypeMarks(htmlBase);
    let html = upsertPrototypeSurface(htmlBase, {
      surfaceId,
      title,
      kind,
      parentScreenId,
      blocks: blocksToPersist,
      makeActive: kind === "screen",
      platform,
    });
    // 图片转原型：自由 HTML 挂在组件后面，不要盖在查询上面
    if (rebuildMain && freeHtml && kind === "screen") {
      html = appendUnmarkedHtmlToSurfaceMain(html, surfaceId, freeHtml);
    }
    // 无论新旧路径：落库前扫掉分页器 / ain> / 误嵌套壳（旧稿 clear 失败时仍能洗净）
    html = repairBuilderPrototypeSurfaceHtml(html, surfaceId);
    // 整页内嵌的弹窗 / 表单：同步 HTML，不另建影响范围
    if (kind === "screen") {
      html = syncEmbeddedModalsInHtml(
        html,
        surfaceId,
        prevBlocks,
        blocksToPersist,
        platform,
      );
      html = syncEmbeddedDetailsInHtml(
        html,
        surfaceId,
        prevBlocks,
        blocksToPersist,
        platform,
      );
      html = syncShortcutLinkPagesInHtml(
        html,
        surfaceId,
        prevBlocks,
        blocksToPersist,
        platform,
      );
    }
    html = applyPrototypeMarks(html, preservedMarks);
    // 修复历史稿：按钮绑到不存在的表面 id（随机后缀不一致）
    html = repairMissingBoundSurfaceTargets(html);
    const nextBinding: ScopeBindingOverride = {
      scopeId: scope.id,
      title,
      manual: true,
      source: scope.isManualScope ? "manual" : "requirements",
      surfaceKind: kind,
      surfaceId,
      parentScreenId: parentScreenId || null,
      blocks: blocksToPersist,
      brief:
        opts?.brief !== undefined ? opts.brief : binding?.brief ?? null,
      prdTitle: binding?.prdTitle ?? null,
      platform,
      prototypeMode: "manual",
    };
    const cleaned = stripOrphanShortcutLinkBindings(
      blocksToPersist,
      surfaceId,
      bindings,
    );
    const extras = opts?.extraBindings || [];
    const next = cleaned.filter((b) => b.scopeId !== nextBinding.scopeId);
    next.push(nextBinding);
    for (const extra of extras) {
      if (!next.some((b) => b.scopeId === extra.scopeId)) {
        next.push(extra);
      }
    }
    const generatedBase=opts?.generatedBase;
    const writeBase=generatedBase||{projectId:projectIdRef.current,revision:prototypeRevisionRef.current||prototype.revision,owner:generationDraftOwner(),bindingsRevision:bindingsRevisionRef.current};
    const commit=async()=>{
      if(!writeBase.projectId||projectIdRef.current!==writeBase.projectId||generationDraftOwner()!==writeBase.owner)throw new Error('需求或登录账号已变化，已取消回填');
      const result=await api<{documents:Array<DocState&{type:string}>;bindingRevision:number}>(`/api/projects/${encodeURIComponent(writeBase.projectId)}/documents/mutation`,{method:'POST',body:JSON.stringify({writes:[{type:'prototype',content:html,revision:writeBase.revision}],binding:{bindings:next,navOrder:scopeNavOrder,revision:writeBase.bindingsRevision}})});
      const document=result.documents?.find(d=>d.type==='prototype');
      if(!document||!Number.isInteger(document.revision)||!Number.isInteger(result.bindingRevision))throw new Error('未收到完整原子保存确认，请刷新核对');
      if(projectIdRef.current===writeBase.projectId){setPrototype(document);prototypeRevisionRef.current=document.revision;setVersionId('');setVersionRefresh(n=>n+1);setBindings(next);setBindingsRevision(result.bindingRevision);bindingsRevisionRef.current=result.bindingRevision;}
      return document;
    };
    const doc=generatedBase?await saveGeneratedPrototypeWithDraft({id:crypto.randomUUID(),owner:writeBase.owner,projectId:writeBase.projectId,kind:'prototype',content:html,baseRevision:writeBase.revision,updatedAt:Date.now(),status:'saving',binding:{revision:writeBase.bindingsRevision,bindings:next,navOrder:scopeNavOrder}},commit,warning=>setError(warning)):await commit();
    // 仅当写的是当前选中影响范围时，同步本地草稿（用新 HTML，勿从旧稿把已删菜单合回来）
    if (projectIdRef.current===writeBase.projectId && scope.id === activeScopeId) {
      draftBlocksScopeIdRef.current = scope.id;
      setDraftBlocks(blocksToPersist);
      if (parentScreenId) setDraftParentScreenId(parentScreenId);
    }
    return { content: doc.content, surfaceId };
  }

  /** 按组件 id 找到所属影响范围与区块列表（含快捷链接内嵌页、整页表单顶栏） */
  function findBlockOwner(blockId: string): {
    scope: ImpactScope;
    block: BuilderBlock;
    blocks: BuilderBlock[];
    /** 组件在快捷链接内嵌页上时，用于回写 host */
    shortcutLink?: {
      shortcutId: string;
      itemIndex: number;
      hostBlocks: BuilderBlock[];
    };
    /** 整页表单顶栏标题：保存时写回表单组件 title */
    detailFormTitleOf?: Extract<BuilderBlock, { type: "detail" }>;
  } | null {
    const id = String(blockId || "").trim();
    if (!id) return null;

    const searchShortcutLinks = (
      scope: ImpactScope,
      hostBlocks: BuilderBlock[],
    ) => {
      for (const b of hostBlocks) {
        if (b.type !== "shortcut") continue;
        for (let i = 0; i < (b.items || []).length; i++) {
          const pageBlocks = normalizeBlocks(b.items[i].linkPageBlocks);
          const block = pageBlocks.find((x) => x.id === id);
          if (!block) continue;
          return {
            scope,
            block,
            blocks: pageBlocks,
            shortcutLink: {
              shortcutId: b.id,
              itemIndex: i,
              hostBlocks,
            },
          };
        }
      }
      return null;
    };

    const findDetailIn = (
      blocks: BuilderBlock[],
      detailId: string,
    ): Extract<BuilderBlock, { type: "detail" }> | null => {
      const hit = blocks.find((b) => b.id === detailId && b.type === "detail");
      return hit && hit.type === "detail" ? hit : null;
    };

    // 整页表单顶栏：稳定 id（detailId__pt / __back）
    const shell = parseDetailShellBlockId(id);
    if (shell) {
      const tryDetailOwner = (
        scope: ImpactScope,
        hostBlocks: BuilderBlock[],
        shortcutLink?: {
          shortcutId: string;
          itemIndex: number;
          hostBlocks: BuilderBlock[];
        },
      ) => {
        const detail = findDetailIn(hostBlocks, shell.detailId);
        if (!detail) return null;
        if (shell.kind === "pt") {
          return {
            scope,
            block: {
              id,
              type: "pageTitle" as const,
              title: detail.title || "表单",
            },
            blocks: hostBlocks,
            shortcutLink,
            detailFormTitleOf: detail,
          };
        }
        return {
          scope,
          block: {
            id,
            type: "back" as const,
            title: "返回",
          },
          blocks: hostBlocks,
          shortcutLink,
          detailFormTitleOf: detail,
        };
      };

      if (activeScope) {
        let hostBlocks = mergeScopeBlocksFromHtml(
          draftBlocks,
          htmlForScopeMerge(activeScope),
        );
        hostBlocks = mergeLinkedDetailBlocksFromHtml(
          hostBlocks,
          prototype.content,
        );
        const direct = tryDetailOwner(activeScope, hostBlocks);
        if (direct) return direct;
        for (const b of hostBlocks) {
          if (b.type !== "shortcut") continue;
          for (let i = 0; i < (b.items || []).length; i++) {
            const pageBlocks = mergeLinkedDetailBlocksFromHtml(
              normalizeBlocks(b.items[i].linkPageBlocks),
              prototype.content,
            );
            const hit = tryDetailOwner(activeScope, pageBlocks, {
              shortcutId: b.id,
              itemIndex: i,
              hostBlocks,
            });
            if (hit) return hit;
          }
        }
      }
      for (const binding of bindings) {
        const scope =
          scopes.find((s) => s.id === binding.scopeId) ||
          scopes.find((s) => s.title === binding.title);
        if (!scope) continue;
        let hostBlocks = mergeLinkedDetailBlocksFromHtml(
          normalizeBlocks(binding.blocks),
          prototype.content,
        );
        const direct = tryDetailOwner(scope, hostBlocks);
        if (direct) return direct;
        for (const b of hostBlocks) {
          if (b.type !== "shortcut") continue;
          for (let i = 0; i < (b.items || []).length; i++) {
            const pageBlocks = mergeLinkedDetailBlocksFromHtml(
              normalizeBlocks(b.items[i].linkPageBlocks),
              prototype.content,
            );
            const hit = tryDetailOwner(scope, pageBlocks, {
              shortcutId: b.id,
              itemIndex: i,
              hostBlocks,
            });
            if (hit) return hit;
          }
        }
      }
    }

    const inDraft = draftBlocks.find((b) => b.id === id);
    if (inDraft && activeScope) {
      return { scope: activeScope, block: inDraft, blocks: draftBlocks };
    }
    if (activeScope) {
      let hostBlocks = mergeScopeBlocksFromHtml(
        draftBlocks,
        htmlForScopeMerge(activeScope),
      );
      hostBlocks = mergeLinkedDetailBlocksFromHtml(
        hostBlocks,
        prototype.content,
      );
      const inMerged = hostBlocks.find((b) => b.id === id);
      if (inMerged) {
        return { scope: activeScope, block: inMerged, blocks: hostBlocks };
      }
      const linkHit = searchShortcutLinks(activeScope, hostBlocks);
      if (linkHit) return linkHit;
    }
    for (const binding of bindings) {
      let blocks = mergeLinkedDetailBlocksFromHtml(
        normalizeBlocks(binding.blocks),
        prototype.content,
      );
      const block = blocks.find((b) => b.id === id);
      const scope =
        scopes.find((s) => s.id === binding.scopeId) ||
        scopes.find((s) => s.title === binding.title);
      if (!scope) continue;
      if (block) {
        return { scope, block, blocks };
      }
      const linkHit = searchShortcutLinks(scope, blocks);
      if (linkHit) return linkHit;
    }
    // 兜底：绑定里已没有，但原型 HTML 里还有（上次删除未清干净时）
    if (activeScope) {
      const merged = mergeScopeBlocksFromHtml(
        draftBlocks,
        htmlForScopeMerge(activeScope),
      );
      const block = merged.find((b) => b.id === id);
      if (block) {
        return { scope: activeScope, block, blocks: merged };
      }
    }
    // 再兜底：整份原型里按组件 id 找所属屏（嵌入表单挂在 data-parent-screen 宿主下）
    const sectionHtml = extractScreenSectionContainingBlockId(
      prototype.content,
      id,
    );
    if (sectionHtml.trim()) {
      const fromSec = mergeScopeBlocksFromHtml([], sectionHtml);
      const block = fromSec.find((b) => b.id === id);
      const parentId =
        sectionHtml
          .match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1]
          ?.trim() || "";
      let hostScope: ImpactScope | undefined;
      if (parentId) {
        const bySurface = bindings.find((x) => x.surfaceId === parentId);
        if (bySurface) {
          hostScope =
            scopes.find((s) => s.id === bySurface.scopeId) ||
            scopes.find((s) => s.title === bySurface.title);
        }
        if (!hostScope) {
          hostScope = scopes.find((s) => {
            const bind =
              bindings.find((x) => x.scopeId === s.id) ||
              bindings.find((x) => x.title === s.title);
            return (
              resolveSurfaceIdForScope(s, bind, prototype.content) === parentId
            );
          });
        }
      }
      if (!hostScope) {
        const scopeTitle =
          sectionHtml.match(/\bdata-scope=["']([^"']+)["']/i)?.[1]?.trim() ||
          "";
        hostScope =
          (scopeTitle &&
            (scopes.find((s) => s.title === scopeTitle) ||
              scopes.find((s) => s.title.includes(scopeTitle)))) ||
          activeScope ||
          scopes[0];
      }
      if (hostScope && block) {
        const hostBlocksBase = normalizeBlocks(
          (
            bindings.find((x) => x.scopeId === hostScope!.id) ||
            bindings.find((x) => x.title === hostScope!.title)
          )?.blocks,
        );
        let hostBlocks = mergeScopeBlocksFromHtml(
          hostScope.id === activeScopeId ? draftBlocks : hostBlocksBase,
          htmlForScopeMerge(hostScope),
        );
        hostBlocks = mergeLinkedDetailBlocksFromHtml(
          hostBlocks,
          prototype.content,
        );
        const surfaceIdFromSec =
          sectionHtml.match(/\bid=["']([^"']+)["']/i)?.[1] || null;
        const enriched =
          block.type === "detail"
            ? {
                ...block,
                surfaceId: block.surfaceId || surfaceIdFromSec,
              }
            : block;
        const blocks = hostBlocks.some((b) => b.id === enriched.id)
          ? hostBlocks.map((b) => (b.id === enriched.id ? enriched : b))
          : [...hostBlocks, enriched];
        return {
          scope: hostScope,
          block: enriched,
          blocks,
        };
      }
    }
    return null;
  }

  function openEditBlock(blockId: string, blockTypeHint?: string) {
    let owner = findBlockOwner(blockId);
    const previewSid = previewScreenIdRef.current || previewScreenId;
    // 整页表单：顶栏标题 / 表单本体 / 绑定未收录时，按当前预览屏兜底
    if (
      !owner &&
      (blockTypeHint === "pageTitle" ||
        blockTypeHint === "detail" ||
        blockTypeHint === "back" ||
        !blockTypeHint)
    ) {
      const detailCtx = findDetailFormContext(previewSid);
      if (detailCtx) {
        const detail = detailCtx.detail;
        if (
          blockTypeHint === "detail" ||
          blockId === detail.id ||
          (!blockTypeHint &&
            (blockId === detail.id ||
              blockId === detailBlockSurfaceId(detail) ||
              blockId === previewSid))
        ) {
          owner = {
            scope: detailCtx.hostScope,
            block: detail,
            blocks: detailCtx.hostBlocks,
            shortcutLink: detailCtx.shortcutLink,
          };
        } else if (blockTypeHint === "pageTitle" || parseDetailShellBlockId(blockId)?.kind === "pt") {
          owner = {
            scope: detailCtx.hostScope,
            block: {
              id: detailPageTitleBlockId(detail.id),
              type: "pageTitle",
              title: detail.title || "表单",
            },
            blocks: detailCtx.hostBlocks,
            shortcutLink: detailCtx.shortcutLink,
            detailFormTitleOf: detail,
          };
        } else if (blockTypeHint === "back" || parseDetailShellBlockId(blockId)?.kind === "back") {
          owner = {
            scope: detailCtx.hostScope,
            block: {
              id: detailPageBackBlockId(detail.id),
              type: "back",
              title: "返回",
            },
            blocks: detailCtx.hostBlocks,
            shortcutLink: detailCtx.shortcutLink,
            detailFormTitleOf: detail,
          };
        }
      }
    }
    if (!owner) {
      if (blockTypeHint === "action-row") {
        setError("请点具体按钮、查询区或列表进行编辑（操作行只是外壳）");
        return;
      }
      setError(
        "找不到该组件。请确认左侧选中了对应影响范围，或刷新后重试；若仍失败，可用组件工具栏重新拖入。",
      );
      return;
    }
    // 旧版内嵌弹窗没有保存 bindActionKey：从宿主页操作绑定反推，
    // 避免打开编辑后保存时把原有「新增 → 表单」关系解除。
    if (
      (owner.block.type === "modal" || owner.block.type === "detail") &&
      !owner.block.bindActionKey
    ) {
      const sid =
        owner.block.surfaceId ||
        (owner.block.type === "modal"
          ? modalBlockSurfaceId(owner.block)
          : detailBlockSurfaceId(owner.block));
      let inferred: string | null = null;
      for (const candidate of owner.blocks) {
        if (candidate.type === "action" && candidate.modalSurfaceId === sid) {
          inferred = `action:${candidate.id}`;
          break;
        }
        if (candidate.type === "table") {
          const hit = Object.entries(candidate.actionModals || {}).find(
            ([, target]) => target === sid,
          );
          if (hit) {
            inferred = `table:${candidate.id}:${hit[0]}`;
            break;
          }
        }
      }
      if (inferred) {
        const ownerBlockId = owner.block.id;
        owner = {
          ...owner,
          block: { ...owner.block, bindActionKey: inferred },
          blocks: owner.blocks.map((candidate) =>
            candidate.id === ownerBlockId
              ? { ...candidate, bindActionKey: inferred }
              : candidate,
          ),
        };
      }
    }
    // 系统组件生成后 bindings 可能是空壳：打开编辑前用页面 HTML 回填字段/列等
    // 整页表单挂在嵌入屏：必须用表单屏 HTML，不能只用宿主列表页（否则永远回填不到字段）
    let pageHtml = "";
    if (owner.block.type === "detail") {
      const sid = detailBlockSurfaceId(
        owner.block as Extract<BuilderBlock, { type: "detail" }>,
      );
      pageHtml =
        (sid && extractScreenSectionHtml(prototype.content, sid)) ||
        extractScreenSectionContainingBlockId(prototype.content, blockId) ||
        extractScreenSectionContainingBlockId(
          prototype.content,
          owner.block.id,
        ) ||
        "";
    }
    if (!pageHtml.trim()) {
      pageHtml =
        htmlForScopeMerge(owner.scope) ||
        extractScreenSectionContainingBlockId(prototype.content, blockId) ||
        "";
    }
    const enriched = refreshBlockFromHtml(owner.block, pageHtml);
    setEditingBlock(JSON.parse(JSON.stringify(enriched)) as BuilderBlock);
    setEditingBlockScopeId(owner.scope.id);
    setBlockConfigType(enriched.type);
    setBlockMenu(null);
    setScopeMenu(null);
  }

  async function deleteBuilderBlock(blockId: string) {
    const owner = findBlockOwner(blockId);
    if (!owner) {
      setError("找不到该组件，请刷新后重试");
      return;
    }
    const label =
      owner.block.type === "action"
        ? owner.block.title
        : owner.block.type === "modal"
          ? owner.block.title
          : owner.block.type === "detail"
            ? owner.block.title || "表单"
            : owner.block.type === "menu"
              ? owner.block.title || "菜单"
              : owner.block.type === "back"
                ? owner.block.title || "返回"
                : owner.block.type === "pageTitle"
                  ? owner.block.title || "页面标题"
                  : owner.block.type === "shortcut"
                    ? owner.block.title || "快捷卡片"
                    : owner.block.type === "cardList"
                      ? owner.block.title || "卡片列表"
              : owner.block.type === "query"
                ? owner.block.title || "查询条件"
                : owner.block.type === "table"
                  ? owner.block.title || "列表"
                  : "组件";
    const ownerIsMobile =
      owner.scope.platform === "mobile" ||
      bindings.find((b) => b.scopeId === owner.scope.id)?.platform ===
        "mobile" ||
      bindings.find((b) => b.title === owner.scope.title)?.platform ===
        "mobile";
    // 页面标题：不能删，直接打开编辑
    if (owner.block.type === "pageTitle") {
      setBlockMenu(null);
      openEditBlock(owner.block.id, "pageTitle");
      return;
    }
    // 整页表单顶栏返回：不能删
    if (owner.detailFormTitleOf && owner.block.type === "back") {
      setBlockMenu(null);
      setError("表单页返回按钮不能删除；可编辑表单页名称（顶栏标题）");
      return;
    }
    const childMenus =
      owner.block.type === "menu" &&
      owner.block.menuLevel === "1" &&
      !ownerIsMobile
        ? owner.blocks.filter(
            (b) =>
              b.type === "menu" &&
              b.menuLevel === "2" &&
              b.parentMenuId === owner.block.id,
          )
        : [];
    const confirmText =
      childMenus.length > 0
        ? `确定删除菜单「${label}」？\n其下 ${childMenus.length} 个二级菜单也会一起删除。`
        : `确定删除组件「${label}」？\n只会从当前原型去掉，不会改需求清单/PRD。`;
    if (!window.confirm(confirmText)) {
      return;
    }
    setBlockMenu(null);
    // 弹窗 / 表单组件：从当前页区块移除并删 HTML，不删影响范围
    if (owner.block.type === "modal" || owner.block.type === "detail") {
      setBindingBusy(true);
      setError("");
      try {
        const sid =
          owner.block.type === "modal"
            ? modalBlockSurfaceId(owner.block)
            : detailBlockSurfaceId(owner.block);
        let next = owner.blocks.filter((b) => b.id !== owner.block.id);
        next = unbindModalFromHostBlocks(next, sid);
        next = sortBlocksForScreen(next);
        if (owner.shortcutLink) {
          const nextHost = patchShortcutLinkPageBlocks(
            owner.shortcutLink.hostBlocks,
            owner.shortcutLink.shortcutId,
            owner.shortcutLink.itemIndex,
            next,
          );
          await writeBlocksToScope(owner.scope, nextHost);
        } else {
          await writeBlocksToScope(owner.scope, next);
        }
        setMsg(`已删除组件「${label}」`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "删除组件失败");
      } finally {
        setBindingBusy(false);
      }
      return;
    }
    setBindingBusy(true);
    setError("");
    try {
      const removeIds = new Set([
        owner.block.id,
        ...childMenus.map((c) => c.id),
      ]);
      const nextPage = sortBlocksForScreen(
        owner.blocks.filter((b) => !removeIds.has(b.id)),
      );
      if (owner.shortcutLink) {
        const nextHost = patchShortcutLinkPageBlocks(
          owner.shortcutLink.hostBlocks,
          owner.shortcutLink.shortcutId,
          owner.shortcutLink.itemIndex,
          nextPage,
        );
        await writeBlocksToScope(owner.scope, nextHost);
      } else {
        await writeBlocksToScope(owner.scope, nextPage);
        if (owner.scope.id === activeScope?.id) {
          draftBlocksScopeIdRef.current = owner.scope.id;
          setDraftBlocks(nextPage);
        }
      }
      setMsg(
        childMenus.length
          ? `已删除菜单「${label}」及 ${childMenus.length} 个二级菜单`
          : `已删除组件「${label}」`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除组件失败");
    } finally {
      setBindingBusy(false);
    }
  }

  function closeBlockConfig() {
    setBlockConfigType(null);
    setEditingBlock(null);
    setEditingBlockScopeId(null);
  }

  async function confirmBlockConfig(block: BuilderBlock) {
    if (!canEdit) return;
    setBindingBusy(true);
    setError("");
    try {
      // —— 编辑已有组件 ——
      if (editingBlock && editingBlockScopeId) {
        const ownerScope =
          scopes.find((s) => s.id === editingBlockScopeId) || activeScope;
        if (!ownerScope) {
          setError("找不到所属影响范围");
          return;
        }
        const ownerMeta = findBlockOwner(editingBlock.id);
        const editingShortcutLink = ownerMeta?.shortcutLink;
        // 编辑必须以「页面上真实存在的组件列表」为准，不能只用可能过期的 draftBlocks，
        // 否则 id 对不上时 map 改不到 → 后面又当新增追加，出现双份；删除也会对不上。
        const ownerBlocksRaw =
          editingShortcutLink
            ? ownerMeta!.blocks
            : ownerMeta?.blocks?.length
              ? ownerMeta.blocks
              : ownerScope.id === activeScope?.id
                ? draftBlocks
                : normalizeBlocks(
                    (
                      bindings.find((b) => b.scopeId === ownerScope.id) ||
                      bindings.find((b) => b.title === ownerScope.title)
                    )?.blocks,
                  );
        /** 编辑只替换，找不到就报错——禁止当成新增追加（否则会越存越多） */
        const replaceExisting = (
          list: BuilderBlock[],
          id: string,
          nextBlock: BuilderBlock,
        ): BuilderBlock[] => {
          if (!list.some((b) => b.id === id)) {
            throw new Error(
              "找不到要更新的组件，请关闭弹窗后重试（已阻止误新增重复组件）",
            );
          }
          return list.map((b) => (b.id === id ? nextBlock : b));
        };
        const ownerBlocks = ownerBlocksRaw;

        // 整页表单顶栏标题：改的是表单组件名称（同步顶栏）
        if (
          block.type === "pageTitle" &&
          (ownerMeta?.detailFormTitleOf ||
            parseDetailShellBlockId(editingBlock.id)?.kind === "pt")
        ) {
          const detail =
            ownerMeta?.detailFormTitleOf ||
            (ownerBlocks.find(
              (b) =>
                b.type === "detail" &&
                b.id === parseDetailShellBlockId(editingBlock.id)?.detailId,
            ) as Extract<BuilderBlock, { type: "detail" }> | undefined);
          if (!detail) {
            setError("找不到对应表单，请刷新后重试");
            return;
          }
          const nextTitle = String(block.title || "").trim() || "表单";
          const nextPage = sortBlocksForScreen(
            ownerBlocks.map((b) =>
              b.id === detail.id && b.type === "detail"
                ? { ...b, title: nextTitle }
                : b,
            ),
          );
          if (editingShortcutLink) {
            const nextHost = patchShortcutLinkPageBlocks(
              editingShortcutLink.hostBlocks,
              editingShortcutLink.shortcutId,
              editingShortcutLink.itemIndex,
              nextPage,
            );
            await writeBlocksToScope(ownerScope, nextHost);
          } else {
            await writeBlocksToScope(ownerScope, nextPage);
          }
          closeBlockConfig();
          setMsg(`已更新表单页名称「${nextTitle}」`);
          return;
        }

        const isModalSurface =
          ownerScope.surfaceKind === "modal" ||
          ownerScope.surfaceKind === "drawer";

        let merged: BuilderBlock = {
          ...block,
          id: editingBlock.id,
        };
        if (merged.type === "action" && editingBlock.type === "action") {
          merged = {
            ...merged,
            modalSurfaceId: editingBlock.modalSurfaceId,
          };
        }
        if (merged.type === "table" && editingBlock.type === "table") {
          // 保存列表时必须保留行内操作绑定；并从当前 HTML 补回
          //（旧解析漏掉 pmOpenBoundSurface 时 bindings 里可能已被清空）
          const surfaceIdForParse =
            resolveSurfaceIdForScope(
              ownerScope,
              bindings.find((b) => b.scopeId === ownerScope.id) ||
                bindings.find((b) => b.title === ownerScope.title),
              prototype.content,
            ) || "";
          const sectionHtml =
            extractScreenSectionHtml(prototype.content, surfaceIdForParse) ||
            extractScreenSectionByDataScope(
              prototype.content,
              ownerScope.title,
            ) ||
            extractScreenSectionContainingBlockId(
              prototype.content,
              editingBlock.id,
            );
          const fromHtml = extractTableBlocksFromHtml(sectionHtml).find(
            (t) => t.id === editingBlock.id,
          );
          merged = normalizeTableBlock({
            ...merged,
            actionModals: mergeActionModals(
              editingBlock.actionModals,
              fromHtml?.actionModals,
            ),
          });
        }
        if (merged.type === "cardList" && editingBlock.type === "cardList") {
          const surfaceIdForParse =
            resolveSurfaceIdForScope(
              ownerScope,
              bindings.find((b) => b.scopeId === ownerScope.id) ||
                bindings.find((b) => b.title === ownerScope.title),
              prototype.content,
            ) || "";
          const sectionHtml =
            extractScreenSectionHtml(prototype.content, surfaceIdForParse) ||
            extractScreenSectionByDataScope(
              prototype.content,
              ownerScope.title,
            ) ||
            extractScreenSectionContainingBlockId(
              prototype.content,
              editingBlock.id,
            );
          const fromHtml = extractCardListBlocksFromHtml(sectionHtml).find(
            (t) => t.id === editingBlock.id,
          );
          merged = {
            ...merged,
            actionModals: mergeActionModals(
              editingBlock.actionModals,
              fromHtml?.actionModals,
            ),
          };
        }
        if (merged.type === "modal" && editingBlock.type === "modal") {
          const sid =
            editingBlock.surfaceId ||
            modalBlockSurfaceId(editingBlock);
          const bindKey =
            (block.type === "modal" ? block.bindActionKey : null) ??
            editingBlock.bindActionKey ??
            null;
          merged = {
            ...merged,
            surfaceId: sid,
            bindActionKey: bindKey,
          };

          if (isModalSurface) {
            // 旧数据：弹窗曾是独立影响范围
            await writeBlocksToScope(ownerScope, [merged], {
              title: merged.title,
            });
          } else if (editingShortcutLink) {
            let nextPage = replaceExisting(
              ownerBlocks,
              editingBlock.id,
              merged,
            );
            nextPage = unbindModalFromHostBlocks(nextPage, sid);
            if (bindKey) {
              nextPage = bindModalToHostBlocks(nextPage, bindKey, sid);
            }
            nextPage = sortBlocksForScreen(nextPage);
            const nextHost = patchShortcutLinkPageBlocks(
              editingShortcutLink.hostBlocks,
              editingShortcutLink.shortcutId,
              editingShortcutLink.itemIndex,
              nextPage,
            );
            await writeBlocksToScope(ownerScope, nextHost);
          } else {
            // 弹窗挂在整页 blocks 里（可绑到快捷链接内嵌页的操作）
            let next = replaceExisting(ownerBlocks, editingBlock.id, merged);
            next = unbindModalFromHostBlocks(next, sid);
            if (bindKey) {
              next = bindModalToHostBlocks(next, bindKey, sid);
            }
            next = sortBlocksForScreen(next);
            await writeBlocksToScope(ownerScope, next);
          }
        } else if (merged.type === "detail" && editingBlock.type === "detail") {
          const sid =
            editingBlock.surfaceId || detailBlockSurfaceId(editingBlock);
          const bindKeys = detailActionKeys(block.type === "detail" ? block : editingBlock);
          merged = sanitizeDetailBlock({
            ...merged,
            interactType:
              block.type === "detail" && block.interactType === "page"
                ? "page"
                : "modal",
            surfaceId: sid,
            bindActionKey: bindKeys[0] || null,
            bindActionKeys: bindKeys,
          });
          if (editingShortcutLink) {
            let nextPage = replaceExisting(
              ownerBlocks,
              editingBlock.id,
              merged,
            );
            nextPage = unbindModalFromHostBlocks(nextPage, sid);
            for (const bindKey of bindKeys) {
              nextPage = bindModalToHostBlocks(nextPage, bindKey, sid);
            }
            nextPage = sortBlocksForScreen(nextPage);
            const nextHost = patchShortcutLinkPageBlocks(
              editingShortcutLink.hostBlocks,
              editingShortcutLink.shortcutId,
              editingShortcutLink.itemIndex,
              nextPage,
            );
            await writeBlocksToScope(ownerScope, nextHost);
          } else {
            let next = replaceExisting(ownerBlocks, editingBlock.id, merged);
            next = unbindModalFromHostBlocks(next, sid);
            for (const bindKey of bindKeys) {
              next = bindModalToHostBlocks(next, bindKey, sid);
            }
            next = sortBlocksForScreen(next);
            await writeBlocksToScope(ownerScope, next);
          }
        } else if (
          merged.type === "shortcut" &&
          editingBlock.type === "shortcut"
        ) {
          const items = prepareShortcutItemsWithLinks(
            merged.items,
            editingBlock.items,
          );
          merged = { ...merged, items };
          const next = sortBlocksForScreen(
            replaceExisting(ownerBlocks, editingBlock.id, merged),
          );
          await writeBlocksToScope(ownerScope, next);
          const linkedCount = listShortcutLinkedPages(items).length;
          closeBlockConfig();
          setMsg(
            linkedCount
              ? `已更新「${merged.title}」（链接页为内嵌页，不占影响范围）`
              : `已更新组件「${merged.title}」`,
          );
          return;
        } else if (editingShortcutLink) {
          const nextPage = sortBlocksForScreen(
            replaceExisting(ownerBlocks, editingBlock.id, merged),
          );
          const nextHost = patchShortcutLinkPageBlocks(
            editingShortcutLink.hostBlocks,
            editingShortcutLink.shortcutId,
            editingShortcutLink.itemIndex,
            nextPage,
          );
          await writeBlocksToScope(ownerScope, nextHost);
          closeBlockConfig();
          setMsg(`已更新组件「${merged.title}」`);
          return;
        } else {
          const next = sortBlocksForScreen(
            replaceExisting(ownerBlocks, editingBlock.id, merged),
          );
          await writeBlocksToScope(ownerScope, next);
        }
        closeBlockConfig();
        setMsg(`已更新组件「${merged.title}」`);
        return;
      }

      if (!activeScope) return;
      const isModalSurface =
        activeScope.surfaceKind === "modal" ||
        activeScope.surfaceKind === "drawer";

      // 预览落在快捷链接内嵌页：组件写到该页，不新建影响范围（用 ref 避免弹窗闭包仍是宿主屏）
      const screenForWrite =
        previewScreenIdRef.current || previewScreenId || "";
      const linkCtx =
        !isModalSurface && screenForWrite
          ? findShortcutLinkContext(screenForWrite)
          : null;
      if (linkCtx && block.type !== "shortcut") {
        let pageBlocks = normalizeBlocks(linkCtx.item.linkPageBlocks);
        if (block.type === "back") {
          pageBlocks = sortBlocksForScreen([
            ...pageBlocks.filter((b) => b.type !== "back"),
            block,
          ]);
        } else if (block.type === "pageTitle") {
          pageBlocks = sortBlocksForScreen([
            ...pageBlocks.filter((b) => b.type !== "pageTitle"),
            block,
          ]);
        } else if (block.type === "modal" || block.type === "detail") {
          const bindKeys = block.type === "detail" ? detailActionKeys(block) : [block.bindActionKey?.trim() || ""].filter(Boolean);
          const bindKey = bindKeys[0];
          if (!bindKey) {
            setError("请先选择要绑定的操作项（单独操作、列表或卡片列表操作）");
            return;
          }
          const actionOpts = listActionBindOptions(pageBlocks);
          if (!bindKeys.every(key => actionOpts.some(o => o.key === key))) {
            setError(
              "绑定的操作项不存在，请先在本页添加「操作项」、列表或卡片列表操作",
            );
            return;
          }
          const surfaceId =
            slugifyScopeId(block.title) ||
            `${block.type === "detail" ? "detail" : "modal"}-${block.id}`;
          const surfaceBlock: BuilderBlock =
            block.type === "detail"
              ? {
                  ...block,
                  interactType: block.interactType === "page" ? "page" : "modal",
                  surfaceId,
                  bindActionKey: bindKey,
                  bindActionKeys: bindKeys,
                }
              : {
                  ...block,
                  surfaceId,
                  bindActionKey: bindKey,
                };
          pageBlocks = sortBlocksForScreen([...pageBlocks, surfaceBlock]);
          for (const key of bindKeys) pageBlocks = bindModalToHostBlocks(pageBlocks, key, surfaceId);
        } else {
          pageBlocks = sortBlocksForScreen([...pageBlocks, block]);
        }
        const nextHost = patchShortcutLinkPageBlocks(
          linkCtx.hostBlocks,
          linkCtx.shortcut.id,
          linkCtx.itemIndex,
          pageBlocks,
        );
        await writeBlocksToScope(linkCtx.hostScope, nextHost);
        closeBlockConfig();
        setMsg(
          `已添加「${block.title}」到页面「${linkCtx.item.linkPageTitle || linkCtx.item.label}」`,
        );
        return;
      }

      // 在整页上点「弹窗」→ 挂到当前页，绑定操作项（不新增影响范围）
      if (block.type === "modal" && !isModalSurface) {
        const bindKey = block.bindActionKey?.trim() || "";
        if (!bindKey) {
          setError("请先选择要绑定的操作项（单独操作、列表或卡片列表操作）");
          return;
        }
        const baseBlocks = mergeScopeBlocksFromHtml(
          draftBlocks,
          htmlForScopeMerge(activeScope),
        );
        const actionOpts = listActionBindOptions(baseBlocks);
        if (!actionOpts.some((o) => o.key === bindKey)) {
          setError(
            "绑定的操作项不存在，请先添加「操作项」、列表或卡片列表操作（含快捷链接页）",
          );
          return;
        }

        const surfaceId = slugifyScopeId(block.title) || `modal-${block.id}`;
        const modalBlock: BuilderBlock = {
          ...block,
          surfaceId,
          bindActionKey: bindKey,
        };
        let hostBlocks = sortBlocksForScreen([...baseBlocks, modalBlock]);
        hostBlocks = bindModalToHostBlocks(hostBlocks, bindKey, surfaceId);
        await writeBlocksToScope(activeScope, hostBlocks);
        closeBlockConfig();
        preferScopeIdRef.current = activeScope.id;
        setActiveScopeId(activeScope.id);
        setMsg(`已添加弹窗「${block.title}」，点击绑定的操作项可打开`);
        return;
      }

      // 在整页上点「表单」→ 挂到当前页，绑定操作项
      if (block.type === "detail" && !isModalSurface) {
        const bindKeys = detailActionKeys(block);
        if (!bindKeys.length) {
          setError("请先选择要绑定的操作项（单独操作、列表或卡片列表操作）");
          return;
        }
        const baseBlocks = mergeScopeBlocksFromHtml(
          draftBlocks,
          htmlForScopeMerge(activeScope),
        );
        const actionOpts = listActionBindOptions(baseBlocks);
        if (!bindKeys.every(key => actionOpts.some(o => o.key === key))) {
          setError(
            "绑定的操作项不存在，请先添加「操作项」、列表或卡片列表操作（含快捷链接页）",
          );
          return;
        }

        const surfaceId = slugifyScopeId(block.title) || `detail-${block.id}`;
        const detailBlock: BuilderBlock = {
          ...block,
          interactType: block.interactType === "page" ? "page" : "modal",
          surfaceId,
          bindActionKey: bindKeys[0],
          bindActionKeys: bindKeys,
        };
        let hostBlocks = sortBlocksForScreen([...baseBlocks, detailBlock]);
        for (const key of bindKeys) hostBlocks = bindModalToHostBlocks(hostBlocks, key, surfaceId);
        await writeBlocksToScope(activeScope, hostBlocks);
        closeBlockConfig();
        preferScopeIdRef.current = activeScope.id;
        setActiveScopeId(activeScope.id);
        const how =
          detailBlock.interactType === "page" ? "进入整页表单" : "打开弹窗表单";
        setMsg(`已添加表单「${block.title}」，点击绑定的操作项可${how}`);
        return;
      }

      // 返回：顶栏左侧只保留一个
      if (block.type === "back" && !isModalSurface) {
        const baseBlocks = mergeScopeBlocksFromHtml(
          draftBlocks,
          htmlForScopeMerge(activeScope),
        );
        const withoutOld = baseBlocks.filter((b) => b.type !== "back");
        const blocksToWrite = sortBlocksForScreen([...withoutOld, block]);
        await writeBlocksToScope(activeScope, blocksToWrite);
        closeBlockConfig();
        setMsg("已添加返回到小程序顶栏左侧");
        return;
      }

      // 页面标题：顶栏只保留一个
      if (block.type === "pageTitle" && !isModalSurface) {
        const baseBlocks = mergeScopeBlocksFromHtml(
          draftBlocks,
          htmlForScopeMerge(activeScope),
        );
        const withoutOld = baseBlocks.filter((b) => b.type !== "pageTitle");
        const blocksToWrite = sortBlocksForScreen([...withoutOld, block]);
        await writeBlocksToScope(activeScope, blocksToWrite);
        closeBlockConfig();
        setMsg(`已更新页面标题为「${block.title}」`);
        return;
      }

      // 快捷卡片：链接页为内嵌整页，不占影响范围
      if (block.type === "shortcut" && !isModalSurface) {
        const baseBlocks = mergeScopeBlocksFromHtml(
          draftBlocks,
          htmlForScopeMerge(activeScope),
        );
        const items = prepareShortcutItemsWithLinks(block.items);
        const shortcutBlock: BuilderBlock = { ...block, items };
        const blocksToWrite = sortBlocksForScreen([
          ...baseBlocks,
          shortcutBlock,
        ]);
        await writeBlocksToScope(activeScope, blocksToWrite);
        closeBlockConfig();
        const linkedCount = listShortcutLinkedPages(items).length;
        setMsg(
          linkedCount
            ? `已添加「${block.title}」（${linkedCount} 个链接页为内嵌页，不占影响范围）`
            : `已添加「${block.title}」到原型`,
        );
        return;
      }

      const baseBlocks = mergeScopeBlocksFromHtml(
        draftBlocks,
        htmlForScopeMerge(activeScope),
      );
      const blocksToWrite = isModalSurface
        ? [block]
        : sortBlocksForScreen([...baseBlocks, block]);
      await writeBlocksToScope(activeScope, blocksToWrite);
      closeBlockConfig();
      setMsg(`已添加「${block.title}」到原型`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "添加组件失败");
    } finally {
      setBindingBusy(false);
    }
  }

  // 清理原型和注入搭建器资源都需要扫描整份 HTML。大原型上这一过程可达数百
  // 毫秒，因此只在原型内容本身变化时执行；切换影响范围、编辑区块或更新绑定时
  // 复用结果，避免页面进入阶段连续阻塞主线程。
  const preparedPreviewPrototype = useMemo(() => {
    const source = visualEditMode && visualEditBase ? visualEditBase.html : previewPrototype;
    if (!source) return "";
    return preparePrototypePreviewHtml(source,activePrototypeMode === 'manual');
  }, [previewPrototype, visualEditMode, visualEditBase, activePrototypeMode]);

  const previewTargetScreenId = useMemo(() => {
    if (!preparedPreviewPrototype) return "";
    const hostSurfaceId = String(scopeHostScreenId || "").trim();
    const rememberedScreenId = String(previewScreenIdRef.current || "").trim();
    if (rememberedScreenId && rememberedScreenId !== hostSurfaceId) {
      const rememberedExists = Boolean(
        extractScreenSectionHtml(preparedPreviewPrototype, rememberedScreenId).trim(),
      );
      if (rememberedExists) return rememberedScreenId;
      previewScreenIdRef.current = hostSurfaceId;
    }
    return hostSurfaceId;
  }, [preparedPreviewPrototype, scopeHostScreenId, activeScopeId]);

  const displayHtml = useMemo(() => {
    if (!preparedPreviewPrototype) return "";
    let html = preparedPreviewPrototype;
    const hostSurfaceId = String(scopeHostScreenId || "").trim();
    // 预览侧栏只显示当前影响范围的菜单
    if (
      activeScope &&
      activeScope.surfaceKind !== "modal" &&
      activeScope.surfaceKind !== "drawer"
    ) {
      if (
        hostSurfaceId &&
        builderEditEnabled &&
        draftBlocksScopeIdRef.current === activeScope.id
      ) {
        html = patchBuilderScreenSider(html, hostSurfaceId, draftBlocks);
      }
    }
    return html;
    // findShortcutLinkContext 依赖 draft/bindings，已列入 deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    preparedPreviewPrototype,
    activeScope,
    draftBlocks,
    bindings,
    activeScopeId,
    scopeHostScreenId,
    builderEditEnabled,
  ]);

  const fullPrdText = useMemo(() => stripPrdChangeLog(
    viewingHistory ? viewPrd || "" : prdDraft || prd.content || "",
  ), [viewingHistory,viewPrd,prdDraft,prd.content]);
  const displayPrd = useMemo(() => {
    if (prdMode === "edit" || prdShowFull) {
      return fullPrdText.trim() || "（空）";
    }
    const sectionRaw = String(activeScope?.prdMarkdown || "").trim();
    const sectionIsPlaceholder =
      !sectionRaw ||
      /暂无对应\s*PRD\s*章节|暂无对应章节/.test(sectionRaw);
    // 预览「当前影响范围」：有真实章节就只显示该章（勿用「全文更长」误判成直播稿）
    if (!sectionIsPlaceholder) {
      return stripPrdChangeLog(
        repairPmKbCiteFences(sectionRaw, fullPrdText),
      ) || "（空）";
    }
    // 尚无对应章节：生成中才回退全文，避免空白；平时显示占位提示
    const streamingPrd = Boolean(autoSendMessage);
    if (streamingPrd && fullPrdText.trim()) {
      return repairPmKbCiteFences(fullPrdText, fullPrdText) || "（空）";
    }
    return sectionRaw || "（空）";
  }, [prdMode, prdShowFull, fullPrdText, activeScope?.prdMarkdown, autoSendMessage]);
  const formattedPrdPreview = useMemo(
    () => formatDocContentForPreview("prd", displayPrd || "（空）"),
    [displayPrd],
  );

  const prdPreviewIsEmpty = isPlaceholderDocContent("prd", displayPrd);

  useEffect(() => {
    if (autoSendMessage?.trim()) {
      prototypePreviewBaseRef.current = prototype.content;
    }
  }, [autoSendMessage]);

  function shouldApplyIncomingDoc(
    next: DocState,
    prev: DocState,
    opts?: { allowShorter?: boolean },
  ): boolean {
    const nextLen = String(next.content || "").trim().length;
    const prevLen = String(prev.content || "").trim().length;
    // 任何情况下都禁止用空内容盖住已有正文（对话回写曾导致右侧 PRD 白屏）
    if (prevLen > 0 && nextLen === 0) return false;
    const nr = Number(next.revision || 0);
    const pr = Number(prev.revision || 0);
    if (nr > pr) return true;
    // 流式回写：对话侧 docs 常带着更旧的 revision（抽屉默认 revision:1），
    // 不能因此挡住右侧 PRD / 需求分析的实时刷新
    if (opts?.allowShorter && nextLen > 0) return true;
    if (nr < pr) return false;
    return nextLen >= prevLen || prevLen === 0;
  }

  function onDocsUpdated(
    docs: Partial<Record<DocType, DocState>>,
    meta?: DocsUpdateMeta,
  ) {
    // 对话流式回写：允许短稿覆盖，否则重生成开头会被旧文挡住
    const streamOpts = { allowShorter: true };
    const revisionBumped =
      (docs.prototype != null &&
        Number(docs.prototype.revision || 0) >
          Number(prototype.revision || 0)) ||
      (docs.requirements != null &&
        Number(docs.requirements.revision || 0) >
          Number(requirements.revision || 0)) ||
      (docs.prd != null &&
        Number(docs.prd.revision || 0) > Number(prd.revision || 0));

    if (docs.prototype && meta?.committed) {
      const incoming = docs.prototype;
      const content = incoming.content || "";
      // Ignore late older reads; committed content has no length/streaming-draft gate.
      if (content.trim() && Number(incoming.revision || 0) >= prototypeRevisionRef.current) {
        const committed = { ...incoming, content };
        prototypePreviewBaseRef.current = "";
        livePrototypeBaseRevisionRef.current = Number(
          committed.revision || 0,
        );
        setLivePrototypeHtml(null);
        setPrototype(committed);
        prototypeRevisionRef.current = Number(committed.revision || 0);
        if (meta.prototypeReady) {
          prototypeGeneratingRef.current = false;
          setPrototypeGenerating(false);
        }
        setPrototypeLoading(false);
        docsReadyProjectIdRef.current = projectIdRef.current;
      }
    } else if (docs.prototype) {
      setPrototype((prev) => {
        const incoming = docs.prototype!;
        const nr = Number(incoming.revision || 0);
        const pr = Number(prev.revision || 0);
        const isStreamSave = nr > pr;
        if (!isStreamSave && !prototypePreviewBaseRef.current) {
          prototypePreviewBaseRef.current = prev.content;
        }
        if (isStreamSave) {
          prototypePreviewBaseRef.current = "";
        }

        const rawIncoming = incoming.content || "";
        let content = formatDocContentForPreview("prototype", rawIncoming);
        if (!isStreamSave && rawIncoming.trim()) {
          const merged = buildLivePrototypePreview(
            prototypePreviewBaseRef.current || prev.content,
            rawIncoming,
            {
              focusScopes: activeScope?.title ? [activeScope.title] : undefined,
              partial: true,
            },
          );
          if (merged.trim()) content = cleanPrototypeHtmlForPreview(merged);
        }
        // 流式半成品可能暂时 scrub 成空：勿用空盖住已有可预览页
        if (!content.trim() && rawIncoming.trim()) {
          content = prev.content;
        }
        // 更高 revision 来自服务端 document_saved，已完成外科合并与完整性校验，
        // 必须正式替换当前稿。丢页保护只用于尚未落库的流式半成品。
        if (
          activePrototypeMode === 'manual' && shouldRejectPrototypePreviewUpdate(
            prev.content,
            content,
            isStreamSave,
          )
        ) {
          content = prev.content;
        }
        const formatted = { ...incoming, content };
        const normalized =
          Number(formatted.revision || 0) < Number(prev.revision || 0)
            ? { ...formatted, revision: prev.revision }
            : formatted;
        return shouldApplyIncomingDoc(normalized, prev, streamOpts)
          ? normalized
          : prev;
      });
    }
    if (docs.requirements) {
      setRequirements((prev) => {
        const incoming = docs.requirements!;
        const formatted = {
          ...incoming,
          content: sanitizeDocContentForPreview(
            "requirements",
            incoming.content || "",
          ),
        };
        const normalized =
          Number(formatted.revision || 0) < Number(prev.revision || 0)
            ? { ...formatted, revision: prev.revision }
            : formatted;
        return shouldApplyIncomingDoc(normalized, prev, streamOpts)
          ? normalized
          : prev;
      });
      if ((docs.requirements.content || "").trim().length > 20) {
        setRightPanelTab("requirements");
        setPrdMode("preview");
      }
    }
    const preserveManualPrd = docs.prd && keepManualPrdDraft({
      editing: prdMode === "edit", draft: prdDraft, saved: prd.content,
      incoming: docs.prd.content || "",
    });
    if (docs.prd && !preserveManualPrd) {
      setPrd((prev) => {
        const incoming = docs.prd!;
        const draft = generatedPrdRef.current;
        if (draft?.projectId === projectId && Number(incoming.revision || 0) <= draft.revision) return prev;
        const formatted = {
          ...incoming,
          content: sanitizeDocContentForPreview("prd", incoming.content || ""),
        };
        // 流式包常带偏低 revision：写入正文时保留工作室侧已有 revision，避免假降版
        const normalized =
          Number(formatted.revision || 0) < Number(prev.revision || 0)
            ? { ...formatted, revision: prev.revision }
            : formatted;
        if (!shouldApplyIncomingDoc(normalized, prev, streamOpts)) return prev;
        setPrdDraft(normalized.content);
        return normalized;
      });
      if ((docs.prd.content || "").trim().length > 20) {
        setRightPanelTab("prd");
        setPrdMode("preview");
        // 切换影响范围会同时切换对应对话；对话初始化回传的是同一份 PRD
        // 全文，不能因此覆盖当前章节预览。尚无范围时才展示全文；有范围时
        // displayPrd 会在生成中的章节为空时自行回退到实时全文。
        setPrdShowFull(!activeScopeId);
      }
    }
    // 仅落库抬 revision 后再刷版本快照；流式 delta 不打 version API
    if (revisionBumped) {
      setVersionId("");
      setVersionRefresh((n) => n + 1);
    }
  }

  function submitSelectedPatch() {
    if (!selection || !canEdit) return;
    const instruction = patchDraft.trim();
    if (!instruction) return;
    if (!selection.outerHTML?.trim()) {
      setError("选中的区域太大或不完整，请点具体按钮或一小段文字再改");
      return;
    }
    // 点选修改可能发生在 iframe 内已经切换到的页面，而左侧影响范围仍停留
    // 在上一次选择（例如任务列表）。选区自身的 scope / screen 才是本次修改
    // 的真实归属，不能让旧 activeScope 把操作错误绑定到别的影响范围。
    const selectedScope =
      (selection.scope
        ? scopes.find((scope) => scope.title === selection.scope)
        : undefined) ||
      (selection.screenId
        ? scopes.find((scope) => scope.screenId === selection.screenId)
        : undefined);
    const defaultScope =
      selectedScope?.title ||
      selection.scope ||
      activeScope?.title ||
      "";
    const targetScopes = defaultScope ? [defaultScope] : [];
    // 保存后回到实际被修改的页面；否则在原型内从任务列表跳到测评管理后，
    // 修改弹窗仍会被旧目录选择拉回任务列表。
    if (selectedScope?.id) preferScopeIdRef.current = selectedScope.id;
    else if (activeScopeId) preferScopeIdRef.current = activeScopeId;
    const message = formatPatchPrototypeMessage(selection, instruction, {
      changeTarget: "prototype_only",
      scopes: targetScopes,
    });
    setAutoSendTemplateId(null);
    setAutoSendRestoreText(instruction);
    setAutoSendMessage(message);
    openChatOverlay();
    setSelectMode(false);
    setSelection(null);
    setPatchDraft("");
    setMsg("已发起局部修改：仅修改当前原型。请在对话中查看进度");
  }

  useEffect(()=>window.pmDesignDesktop?.onReviewCompleted?.(payload=>{
    if(payload.projectId!==projectId)return;
    setPrdReviewReport(payload.content);
    if(reviewMode==='edit'&&reviewDraft!==prdReviewReport){
      setMsg('评审结论已保存；当前未保存的编辑草稿已保留，请核对后再保存');
      return;
    }
    setReviewDraft(payload.content);setReviewMode('preview');setRightPanelTab('review');
    setMsg('本轮评审结论和建议已保存到需求评审文档');
  }),[projectId,reviewMode,reviewDraft,prdReviewReport]);

  /** 原型与 PRD 使用同一轮快照，在专用空间中依次评审。 */
  async function triggerPrdReview() {
    if (!canEdit || viewingHistory || prdReviewBusy || Boolean(autoSendMessage)) return;
    const latestPrd=prdMode==='edit'?(prdEditorRef.current?.getMarkdown()??prdDraft):prd.content;
    if (!latestPrd.trim() && !prototype.content.trim()) {
      setError("请先准备原型或 PRD 再评审"); return;
    }
    if(prdMode==='edit')setPrdDraft(latestPrd);
    if(window.pmDesignDesktop?.isDesktop){
      try{
        if(!window.pmDesignDesktop.openReviewWindow)throw new Error('请更新桌面客户端后使用独立评审窗口');
        const result=await window.pmDesignDesktop.openReviewWindow({projectId,projectName,session:Object.fromEntries(['pm-design-session-edition','pm-design-team-data-session'].flatMap(key=>{const value=sessionStorage.getItem(key);return value===null?[]:[[key,value]];})),materials:{prd:{content:latestPrd,revision:prd.revision,draft:prdMode==='edit'&&latestPrd!==prd.content},prototype:{content:prototype.content,revision:prototype.revision},requirements:requirements.content}});
        if(!result.opened)throw new Error('打开评审窗口失败，请重试');
      }catch(error){setError(error instanceof Error?error.message:'打开评审窗口失败');}
      return;
    }
    setReviewSpaceOpen(true);
  }

  /**
   * 切换顶部需求项目前，从 Vditor 直接读取最后一帧 Markdown 并持久化。
   * 不能只依赖 onChange/React state：中文输入法合成态或编辑器卸载时，
   * prdDraft 可能比 Vditor 内部值少最后一次输入。
   */
  const prdAutosave=useDocumentAutosave({identity:`studio-prd:${user?.id||''}:${projectId}`,isolateStatus:true,content:prd.content,enabled:canEdit&&!viewingHistory&&!prdLoading&&prdMode==='edit',flushKey:activeScopeId+':'+rightPanelTab+':'+prdMode,restore:setPrdDraft,read:()=>prdMode==='edit'?prdEditorRef.current?.getMarkdown():undefined,save:async value=>{
    if(prdAutosaveConflictRef.current)return false;
    return persistPrd(value,{keepPreview:true,quiet:true,autosave:true});
  }});
  useEffect(()=>{
    if(prd.revision===prdSaveRevisionsRef.current.get(projectId))return;
    if(prdAutosave.dirty()){prdAutosaveConflictRef.current=true;setError('PRD 已被其他操作更新，自动保存已暂停，草稿已保留');}
    else {prdSaveRevisionsRef.current.set(projectId,prd.revision);prdAutosaveConflictRef.current=false;}
  },[prd.revision]);
  // HARNESS_REFRESH_HOOK
  useHarnessDocumentRefresh({projectId,bindingRevision:bindingsRevision,identity:user?.id||'',blocked:prototypeLoading||prdLoading||viewingHistory||prdMode==='edit'||Boolean(sourceEdit)||visualEditMode||visualSaving||bindingBusy||bindingOpen||Boolean(patchDraft.trim())||Boolean(generatedPrdRef.current)||prdAutosave.dirty(),revisions:{prd:prd.revision,prototype:prototype.revision},deferred:()=>setMsg('回填已完成，当前编辑内容已保留；退出编辑后自动更新原型和 PRD。'),refreshed:()=>setMsg('回填已完成，原型和 PRD 已自动更新。'),apply:(docs,nextBindings)=>{onDocsUpdated(docs,{committed:true,prototypeReady:true});if(Number(nextBindings.revision||0)>=bindingsRevisionRef.current){setBindings(nextBindings.bindings||[]);setScopeNavOrder(nextBindings.navOrder||[]);setBindingsRevision(nextBindings.revision||0);bindingsRevisionRef.current=nextBindings.revision||0;}}});
  async function savePrdDraftBeforeLeavingEditor(): Promise<boolean> {
    if (!canEdit || viewingHistory) return true;
    if (prdLeaveSavingRef.current) return false;

    const latest =
      (prdMode === "edit" ? prdEditorRef.current?.getMarkdown() : null) ??
      prdDraft;
    setPrdDraft(latest);
    if (latest === prd.content) return true;
    // 自动保存不执行“清空整篇 PRD”这种高风险动作；用户仍可用明确的保存按钮完成。
    if (!latest.trim() && prd.content.trim()) {
      setError("检测到 PRD 草稿为空，已停止切换且未自动覆盖原文");
      return false;
    }

    prdLeaveSavingRef.current = true;
    try {
      prdAutosave.change(latest);
      return await prdAutosave.flush();
    } finally {
      prdLeaveSavingRef.current = false;
    }
  }

  // 顶部项目 Tab 在导航前会等待这里；保存失败则取消本次项目切换。
  projectSwitchGuardRef.current = savePrdDraftBeforeLeavingEditor;
  useEffect(
    () =>
      registerProjectNavigationGuard(() => projectSwitchGuardRef.current()),
    [],
  );

  async function switchRightPanelTab(tab: "requirements" | "prd" | "review") {
    if (tab === rightPanelTab) return;
    if(prdMode==='edit'&&!(await savePrdDraftBeforeLeavingEditor()))return;
    if (prdMode === "edit") setPrdMode("preview");
    setRightPanelTab(tab);
  }

  /**
   * 对话抽屉与 PRD 编辑器占用同一块右侧区域。打开抽屉前先卸载编辑器，
   * 避免 Vditor 的工具栏、浮层和编辑态布局穿透到对话层。prdDraft 已由
   * onChange 实时保存在 React 状态中，因此这里只切换展示态，不会丢草稿。
   */
  async function openChatOverlay() {
    if(prdMode==='edit'&&!(await savePrdDraftBeforeLeavingEditor()))return;
    if (prdMode === "edit") {
      setPrdShowFull(true);
      setPrdMode("preview");
    }
    setChatMounted(true);
    setChatOpen(true);
  }

  function toggleChatOverlay() {
    if (chatOpen) {
      setChatOpen(false);
      return;
    }
    openChatOverlay();
  }

  /** 图片转原型：识别截图 → 写入当前影响范围组件，并保存需求描述 */
  async function convertImageToPrototype(input: {
    brief: string;
    imageDataUrl: string;
    imageName: string;
  }) {
    if (!canEdit || !activeScope || viewingHistory) return;
    const generatedBase={projectId,revision:prototypeRevisionRef.current||prototype.revision,content:prototype.content,owner:generationDraftOwner(),bindingsRevision:bindingsRevisionRef.current};
    setImageToProtoBusy(true);
    setImageToProtoProgress({ percent: 2, label: "准备中…" });
    setImageToProtoLogic({ title: "图片转原型", steps: [] });
    setError("");
    setMsg("正在识图（识图最多 5 分钟，需求调整最多 2 分钟）…");
    const ac = new AbortController();
    imageGenerationAbortRef.current=ac;
    // 客户端窗口覆盖识图、一次调整和网络返回。
    const timer = window.setTimeout(() => ac.abort(new DOMException("图片生成超时","TimeoutError")), 8 * 60 * 1000);
    try {
      let agent: AgentId = "demo";
      try {
        const st = await api<{ settings?: { defaultAgent?: string } }>(
          "/api/agents/status",
        );
        const a = st.settings?.defaultAgent;
        if (
          a === "hermes" ||
          a === "deepseek" ||
          a === "codex" ||
          a === "codebuddy" || a === "harness" || a === "cursor" ||
          a === "openclaw" ||
          a === "demo"
        ) {
          agent = a;
        }
      } catch {
        /* demo */
      }

      if (agent === "demo") {
        setError(
          "当前是演示模式，无法看图。请到设置切换 Hermes、Codex 或 Cursor 后再试",
        );
        return;
      }

      setImageToProtoProgress({
        percent: 8,
        label: `正在识图（${agent === "hermes" ? "Hermes" : agent === "codex" ? "Codex" : agent === "cursor" ? "Cursor" : agent}）…`,
      });
      setMsg(
        `正在识图，随后会把需求描述合并进原型（${agent === "hermes" ? "Hermes" : agent === "codex" ? "Codex" : agent === "cursor" ? "Cursor" : agent}）…`,
      );

      let blocks: BuilderBlock[] = [];
      let freeHtml = "";
      let streamError = "";
      await streamImageToPrototype(
        projectId,
        {
          brief: input.brief,
          imageDataUrl: input.imageDataUrl,
          imageName: input.imageName,
          scopeTitle: prdTitleForScope(activeScope),
          agent,
          baseRevision:generatedBase.revision,
        },
        (ev) => {
          if (ev.type === "logic") {
            const parsed = parseLogicEvent(ev);
            if (parsed) {
              setImageToProtoLogic(parsed);
              setImageToProtoProgress({
                percent: percentFromLogicSteps(parsed.steps),
                label: runningLogicLabel(parsed.steps, "处理中…"),
              });
            }
          }
          if (ev.type === "progress") {
            const percent = Number(ev.percent) || 0;
            const message = String(ev.message || "处理中…");
            setImageToProtoProgress((prev) => ({
              percent: Math.max(prev.percent, percent),
              label: message,
            }));
            setMsg(message);
          }
          if (ev.type === "result") {
            blocks = normalizeBlocks(ev.blocks);
            freeHtml = String(ev.freeHtml || "").trim();
          }
          if (ev.type === "error") {
            streamError = String(ev.message || "图片转原型失败");
          }
        },
        ac.signal,
      );

      ac.signal.throwIfAborted();
      if(projectIdRef.current!==generatedBase.projectId)throw new Error("需求已切换，已取消生成结果回填");
      if (streamError) {
        setError(streamError);
        return;
      }
      if (!blocks.length && !freeHtml) {
        setError("未识别到可用组件，请换图或补充需求描述后重试");
        return;
      }
      // 查询组件自带查询/重置；行内操作不应再占工具栏
      const tableActionNames = new Set<string>();
      for (const b of blocks) {
        if (b.type !== "table") continue;
        for (const a of b.actions || []) {
          const n = String(a || "").trim();
          if (n) tableActionNames.add(n);
        }
      }
      blocks = blocks.filter((b) => {
        if (b.type !== "action") return true;
        const title = String(b.title || "").trim();
        if (/^(查询|重置|搜索)$/.test(title)) return false;
        if (tableActionNames.has(title)) return false;
        return true;
      });
      blocks = applyQueryFieldCanonicalization(
        dedupeListPageBuilderBlocks(
          stripRedundantQueryActionBlocks(normalizeBlocks(blocks)),
        ),
      );
      setImageToProtoProgress({
        percent: 96,
        label: "正在写入原型…",
      });
      setImageToProtoLogic(previous=>({...previous,steps:previous.steps.map(step=>step.id==='write'?{...step,status:'running',detail:'原子保存正文和页面范围'}:step)}));
      await writeBlocksToScope(activeScope, sortBlocksForScreen(blocks), {
        brief: input.brief.trim(),
        freeHtml: freeHtml || null,
        rebuildMain: true,
        htmlBase:generatedBase.content,
        generatedBase,
      });
      setImageToProtoLogic(previous=>({...previous,steps:previous.steps.map(step=>step.id==='write'?{...step,status:'done',detail:'已收到事务保存确认'}:step)}));
      setImageToProtoProgress({ percent: 100, label: "完成" });
      setImageToProtoOpen(false);
      const freeNote = freeHtml ? "，另含自由 HTML 区域" : "";
      setMsg(
        `已根据图片生成原型（${blocks.length} 个系统组件${freeNote}）。需求描述已保存，可点「根据原型生成PRD」自动带入。`,
      );
    } catch (err) {
      if (ac.signal.aborted) {
        setError(ac.signal.reason?.name==="TimeoutError"?"图片生成超时，请重试或更换 Agent":"已停止图片生成，未回填生成结果");
      } else {
        setError(err instanceof Error ? err.message : "图片转原型失败");
      }
    } finally {
      window.clearTimeout(timer);
      if(imageGenerationAbortRef.current===ac)imageGenerationAbortRef.current=null;
      setImageToProtoBusy(false);
      setImageToProtoProgress({ percent: 0, label: "" });
    }
  }

  /** 小需求 / 手建影响范围：弹窗选择按需求描述或按原型生成 PRD */
  function openGeneratePrdDialog() {
    if (!canEdit || !activeScope || viewingHistory) return;
    setError("");
    setPrdFromProtoOpen(true);
  }

  function prdTitleForScope(scope: ImpactScope): string {
    const binding = bindings.find(b => b.scopeId === scope.id);
    return (scope.matchedPrdTitle || binding?.prdTitle || scope.title).trim();
  }

  function blocksForScopeDigest(scope: ImpactScope): BuilderBlock[] {
    const binding =
      bindings.find((b) => b.scopeId === scope.id) ||
      bindings.find((b) => b.title === scope.title);
    if (activeScope && scope.id === activeScope.id) {
      return normalizeBlocks(
        draftBlocks.length ? draftBlocks : binding?.blocks,
      );
    }
    return normalizeBlocks(binding?.blocks);
  }

  /** AI 自由生成页没有系统组件 JSON：从当前页面真实 HTML 提取可供 PRD 使用的结构与文案。 */
  function describeScopeHtmlForPrd(scope: ImpactScope): string {
    const scopedHtml = htmlForScopeMerge(scope).trim();
    const html =
      scopedHtml || (activeScope?.id === scope.id ? prototype.content.trim() : "");
    if (!html || typeof DOMParser === "undefined") return "";
    const markup = html.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)\s*>/gi, "");
    const doc = new DOMParser().parseFromString(markup, "text/html");
    doc.querySelectorAll("script, style, link, svg").forEach((node) => node.remove());
    const unique = (values: string[], limit: number) =>
      Array.from(new Set(values.map((value) => value.replace(/\s+/g, " ").trim())))
        .filter(Boolean)
        .slice(0, limit);
    const textOf = (selector: string, limit: number) =>
      unique(
        Array.from(doc.querySelectorAll(selector)).map(
          (node) => (node.textContent || "").trim(),
        ),
        limit,
      );
    const headings = textOf("h1, h2, h3, h4, [class*='title']", 30);
    const actions = textOf("button, a, [role='button'], [class*='action']", 50);
    const fields = unique(
      Array.from(doc.querySelectorAll("label, input, select, textarea")).map(
        (node) =>
          node.getAttribute("aria-label") ||
          node.getAttribute("placeholder") ||
          (node.textContent || ""),
      ),
      50,
    );
    const bodyText = (doc.body.textContent || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 5000);
    if (!headings.length && !actions.length && !fields.length && !bodyText) return "";
    return [
      `影响范围：${prdTitleForScope(scope)}`,
      `端：${scope.platform === "mobile" ? "移动端" : "Web端"}`,
      headings.length ? `页面标题/分区：${headings.join("、")}` : "",
      fields.length ? `字段/输入：${fields.join("、")}` : "",
      actions.length ? `按钮/操作：${actions.join("、")}` : "",
      bodyText ? `页面可见内容：${bodyText}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  /** 只取当前选中影响范围（当页）的原型结构摘要 */
  function buildCurrentPrototypeDigest(): string {
    if (!activeScope) return "";
    const structured = describeScopePrototypeForPrd({
      scopeTitle: prdTitleForScope(activeScope),
      surfaceKind: activeScope.surfaceKind,
      blocks: blocksForScopeDigest(activeScope),
      platform:
        activeScope.platform === "mobile" ||
        bindings.find((b) => b.scopeId === activeScope.id)?.platform ===
          "mobile"
          ? "mobile"
          : "web",
    });
    const fromHtml = describeScopeHtmlForPrd(activeScope);
    return [structured, fromHtml].filter(Boolean).join("\n\n");
  }

  /** 全部相关影响范围的原型结构摘要 */
  function buildAllPrototypeDigest(): string {
    const targets = scopes;
    const list =
      targets.length > 0
        ? targets
        : activeScope
          ? [activeScope]
          : [];
    return list
      .map((scope) => {
        const structured = describeScopePrototypeForPrd({
          scopeTitle: prdTitleForScope(scope),
          surfaceKind: scope.surfaceKind,
          blocks: blocksForScopeDigest(scope),
          platform:
            scope.platform === "mobile" ||
            bindings.find((b) => b.scopeId === scope.id)?.platform === "mobile"
              ? "mobile"
              : "web",
        });
        const fromHtml = describeScopeHtmlForPrd(scope);
        return [structured, fromHtml].filter(Boolean).join("\n\n");
      })
      .filter(Boolean)
      .join("\n\n---\n\n");
  }

  async function generatePrdFromPrototype(input: {
    mode: PrdFromPrototypeMode;
    scope: PrdFromPrototypeScope;
    brief: string;
    templateId: string;
  }) {
    if (!canEdit || !activeScope || viewingHistory) return;

    const scopeRange: PrdFromPrototypeScope =
      input.scope === "all" ? "all" : "current";
    const scopeBrief =
      input.mode === "brief" ? input.brief.trim() : "";
    const prototypeDigest =
      input.mode === "prototype"
        ? (scopeRange === "all"
            ? buildAllPrototypeDigest()
            : buildCurrentPrototypeDigest()
          ).trim()
        : "";
    const templateId = String(input.templateId || "").trim();

    if (!templateId) {
      setError("请选择 PRD 模版");
      return;
    }
    if (input.mode === "brief" && !scopeBrief) {
      setError("请填写需求描述");
      return;
    }
    if (input.mode === "prototype" && !prototypeDigest) {
      setError(
        scopeRange === "all"
          ? "当前没有可识别的原型组件，请先搭建页面或改用需求描述生成"
          : "当前页面没有可识别的原型组件，请先搭建页面或改用需求描述生成",
      );
      return;
    }

    // 按需求描述生成时，把弹窗里的描述写回当前影响范围（方便下次自动带入）
    if (input.mode === "brief" && activeScope) {
      const binding =
        bindings.find((b) => b.scopeId === activeScope.id) ||
        bindings.find((b) => b.title === activeScope.title);
      if (binding) {
        try {
          await saveScopeBinding({ ...binding, brief: scopeBrief });
        } catch {
          /* 生成仍继续，仅同步描述失败时不阻断 */
        }
      } else {
        try {
          await saveScopeBinding({
            scopeId: activeScope.id,
            title: activeScope.title,
            manual: Boolean(activeScope.isManualScope),
            source: activeScope.isManualScope ? "manual" : "requirements",
            surfaceKind:
              activeScope.surfaceKind === "modal" ||
              activeScope.surfaceKind === "drawer"
                ? "modal"
                : "screen",
            surfaceId:
              activeScope.screenId ||
              activeScope.overlayId ||
              slugifyScopeId(activeScope.title),
            blocks: normalizeBlocks(draftBlocks),
            brief: scopeBrief,
          });
        } catch {
          /* ignore */
        }
      }
    }

    setPrdFromProtoBusy(true);
    setPrdFromProtoProgress({ percent: 5, label: "准备中…" });
    setPrdFromProtoLogic({ title: "生成 PRD", steps: [] });
    setError("");
    setMsg(
      input.mode === "brief"
        ? "正在根据需求描述调用 PRD Skill 生成…"
        : scopeRange === "all"
          ? "正在根据全部原型调用 PRD Skill 生成…"
          : "正在根据当页原型调用 PRD Skill 生成…",
    );
    try {
      // Agent 的最终默认值由服务端配置决定。状态接口短暂失败时不能静默
      // 降级成 demo，否则 demo 的固定文案会绕开用户选择的 PRD Skill。
      let agent: AgentId | undefined;
      try {
        const st = await api<{ settings?: { defaultAgent?: string } }>(
          "/api/agents/status",
        );
        const a = st.settings?.defaultAgent;
        if (
          a === "hermes" ||
          a === "deepseek" ||
          a === "codex" ||
          a === "codebuddy" || a === "harness" || a === "cursor" ||
          a === "openclaw" ||
          a === "demo"
        ) {
          agent = a;
        }
      } catch {
        /* 省略 agent，交给服务端使用权威默认配置 */
      }

      setPrdFromProtoProgress({
        percent: 15,
        label: `正在调用 ${agent === "hermes" ? "Hermes" : agent === "codex" ? "Codex" : agent === "cursor" ? "Cursor" : agent === "demo" ? "演示模式" : agent || "默认 Agent"}…`,
      });

      // 当前范围用于章节合并；完整目录仅用于旧 PRD 首次补齐影响范围元数据。
      // 两者不可混用，否则“当页生成”会误触发其它范围重写。
      const boundDirectoryTitles = scopes
        .map((s) => s.title.trim())
        .filter(Boolean);
      const allScopeTitles = scopes.map(prdTitleForScope).filter(Boolean);
      const activePrdTitle = prdTitleForScope(activeScope);
      const titles =
        scopeRange === "all"
          ? allScopeTitles.length > 0
            ? allScopeTitles
            : [activePrdTitle]
          : [activePrdTitle].filter(Boolean);

      const modeLabel =
        input.mode === "brief"
          ? "需求描述"
          : scopeRange === "all"
            ? "全部原型结构"
            : "当页原型结构";

      let deltaTicks = 0;
      let savedReceived = false;
      let streamError = "";
      await streamGenerate(
        projectId,
        {
          kind: "prd",
          brief: `项目「${projectName || "未命名"}」。请根据${modeLabel}，为影响范围生成/更新 PRD。当前聚焦：「${activePrdTitle}」。${
            scopeRange === "current"
              ? `本次只允许更新与「${activePrdTitle}」同名的 ## / ### 章节；其它影响范围章节必须原样保留，不要输出、不要改写。`
              : "章节标题须与影响范围同名。"
          }`,
          agent,
          useExisting: true,
          templateId,
          ...(input.mode === "brief"
            ? { scopeBrief }
            : { prototypeDigest }),
          scopeTitles: titles,
          allScopeTitles:
            boundDirectoryTitles.length > 0
              ? boundDirectoryTitles
              : [activeScope.title].filter(Boolean),
        },
        (ev) => {
          if (ev.type === "logic") {
            const parsed = parseLogicEvent(ev);
            if (parsed) {
              setPrdFromProtoLogic(parsed);
              setPrdFromProtoProgress({
                percent: percentFromLogicSteps(parsed.steps),
                label: runningLogicLabel(parsed.steps, "正在生成 PRD…"),
              });
            }
          }
          if (ev.type === "delta") {
            deltaTicks += 1;
            const percent = Math.min(82, 22 + deltaTicks * 2);
            setPrdFromProtoProgress((prev) => prev.percent >= percent ? prev : ({
              percent: Math.max(prev.percent, percent),
              label: prev.label || "正在生成 PRD 内容…",
            }));
          }
          if (ev.type === "tick") {
            const elapsed = Number(ev.elapsedSec) || 0;
            setPrdFromProtoProgress((prev) => ({
              percent: Math.max(prev.percent, Math.min(70, 18 + elapsed / 4)),
              label:
                String(ev.message || "").trim() ||
                `AI 正在生成 PRD…已 ${elapsed} 秒`,
            }));
          }
          if (ev.type === "artifact") {
            const content = String(ev.content || "");
            if (!content.trim()) return;
            keepGeneratedPrd(content, prd.revision);
            setPrdDraft(content);
            setPrd((p) => ({ ...p, content }));
            setPrdShowFull(true);
            setPrdMode("preview");
            setPrdFromProtoProgress({
              percent: 90,
              label: "正在整理并保存 PRD…",
            });
          }
          if (ev.type === "saved") {
            savedReceived = true;
            clearGeneratedPrd();
            setPrd((p) => ({
              ...p,
              revision: Number(ev.revision) || p.revision,
            }));
            setPrdFromProtoProgress({ percent: 100, label: "完成" });
            setMsg(
              `已根据${modeLabel}生成 PRD（影响范围「${activeScope.title}」）`,
            );
            setPrdFromProtoOpen(false);
            setVersionId("");
            setVersionRefresh((n) => n + 1);
          }
          if (ev.type === "error") {
            streamError = String(ev.message || "生成 PRD 失败");
            setError(generatedPrdRef.current?.projectId === projectId ? `${streamError}。生成稿已保留，可关闭弹窗修改后保存，刷新后也可恢复。` : streamError);
          }
        },
      );
      if (!savedReceived) {
        throw new Error(
          streamError || "生成流程已结束，但没有生成并保存 PRD，请重试",
        );
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : "生成 PRD 失败";
      setError(generatedPrdRef.current?.projectId === projectId ? `${detail}。生成稿已保留，可关闭弹窗修改后保存。` : detail);
    } finally {
      setPrdFromProtoBusy(false);
      setPrdFromProtoProgress({ percent: 0, label: "" });
    }
  }

  async function persistPrd(
    nextContent: string,
    opts?: { keepPreview?: boolean; quiet?: boolean; okMsg?: string; autosave?:boolean },
  ): Promise<boolean> {
    if(!opts?.autosave)setBusy(true);
    setError("");
    if (!opts?.quiet) setMsg("");
    try {
      const activeTitleBeforePrdSave =
        scopes.find((scope) => scope.id === activeScopeId)?.title || "";
      let contentToSave = scrubOrphanBlobImages(nextContent);
      // 防误伤：预览章节/切片被当成全文保存时，字数会骤降
      const prev = String(prd.content || prdDraft || "");
      const erasesBody = wouldErasePrdBody(prev, contentToSave);
      if (erasesBody && opts?.autosave) {
        setError("已阻止空白草稿覆盖 PRD 正文，原文和本地草稿已保留");
        return false;
      }
      if (erasesBody && !window.confirm("待保存的 PRD 只剩标题或空白，确定清空现有正文吗？")) return false;
      const next = String(contentToSave || "");
      const prevH2 = (prev.match(/^##\s+/gm) || []).length;
      const nextH2 = (next.match(/^##\s+/gm) || []).length;
      if (
        prev.length > 8000 &&
        next.length > 0 &&
        next.length < prev.length * 0.35 &&
        prevH2 >= 3 &&
        nextH2 <= 1
      ) {
        setError(
          "已拦截一次危险保存：待写入内容只剩约 1 个章节，疑似把「当前章节」当成了全文。请切到「显示全文」或刷新后再保存。",
        );
        if(!opts?.autosave)setBusy(false);
        return false;
      }
      const scrubbed = countOrphanBlobImages(nextContent);
      const r = await api<{ document: DocState }>(
        `/api/projects/${projectId}/documents/prd`,
        {
          method: "PUT",
          body: JSON.stringify({
            content: contentToSave,
            allowClearPrd: erasesBody && !opts?.autosave,
            revision: prdSaveRevisionsRef.current.get(projectId)??prd.revision,
          }),
        },
      );
      prdSaveRevisionsRef.current.set(projectId,r.document.revision);
      if(projectIdRef.current!==projectId)return true;
      clearGeneratedPrd();prdAutosaveConflictRef.current=false;
      setPrd(r.document);
      // A save acknowledgement must not replace the live editor document.
      if (!opts?.autosave) setPrdDraft(r.document.content);
      // PRD 首次手写且没有“影响范围”章节时，服务端会按页面标题创建
      // scope_bindings。保存成功后立即刷新左侧目录，避免必须手动刷新页面。
      try {
        const bindingDoc = await api<{
          revision: number;
          bindings: ScopeBindingOverride[];
          navOrder?: string[];
        }>(`/api/projects/${projectId}/scope-bindings`);
        if (projectIdRef.current === projectId) {
          setBindings(bindingDoc.bindings || []);
          setScopeNavOrder(bindingDoc.navOrder || []);
          bindingsRevisionRef.current = bindingDoc.revision || 0;
          setBindingsRevision(bindingDoc.revision || 0);
          // 首次按标题固化 scope_id 会让临时 prd-* ID 变成稳定 ID；
          // 按标题迁移当前选中项，避免保存后无故跳回第一项。
          const nextActive = (bindingDoc.bindings || []).find(
            (binding) => binding.title === activeTitleBeforePrdSave,
          );
          if (nextActive) setActiveScopeId(nextActive.scopeId);
        }
      } catch {
        // 文档已保存；绑定刷新失败不应把成功提示变成保存失败，下一次加载会补齐。
      }
      if (!opts?.keepPreview) setPrdMode("preview");
      if (!opts?.quiet) {
        let msg =
          opts?.okMsg ||
          (opts?.keepPreview ? "流程图已保存" : "PRD 已保存");
        if (scrubbed > 0) {
          msg += `（已清除 ${scrubbed} 张失效临时图，请重新插入图片后再分享）`;
        }
        setMsg(msg);
      }
      setVersionId("");
      setVersionRefresh((n) => n + 1);
      return true;
    } catch (err) {
      const e = err as Error & {
        status?: number;
        data?: { document?: DocState };
      };
      if (e.status === 409 && e.data?.document) {
        prdAutosaveConflictRef.current=true;
        setPrd(e.data.document);
        // 冲突时不能用服务端正文覆盖本地未保存稿；否则自动保存失败本身
        // 又会造成一次内容丢失。保留草稿并停留在编辑态，供用户核对重试。
        setPrdDraft(nextContent);
        setError(
          "PRD 已被其他操作更新，保存未完成；你的草稿仍保留在编辑器中，请核对后再次保存",
        );
      } else {
        setError(e.message);
      }
      return false;
    } finally {
      if(!opts?.autosave)setBusy(false);
    }
  }

  async function insertPrdKnowledgeCite(result: KnowledgeCiteResult) {
    if (!canEdit || viewingHistory) return;
    const fence = toPmKbCiteFence(result);
    const base =
      prdEditorRef.current?.getMarkdown() ||
      prdDraft ||
      prd.content ||
      "";
    const caret = prdCaretOffsetRef.current;
    // 优先插在记住的光标处；没有光标时再退回当前章节末尾 / 文末
    const next =
      caret != null && caret >= 0
        ? insertKbCiteAtOffset(base, fence, caret)
        : appendKbCiteToPrd(
            base,
            fence,
            !prdShowFull && prdMode === "preview" ? activeScope?.title : null,
          );
    prdCaretOffsetRef.current = null;
    setPrdDraft(next);
    if (prdMode !== "edit") {
      setPrdShowFull(true);
      setPrdMode("edit");
    }
    await persistPrd(next, {
      keepPreview: true,
      okMsg: "已在光标处插入知识库引用（预览中点蓝色标签可查看）",
    });
  }

  function openPrdKnowledgeCite() {
    if (!canEdit || viewingHistory || busy) return;
    if (prdMode !== "edit") {
      setPrdShowFull(true);
      setPrdMode("edit");
      setMsg("已切换到编辑：请先点击要插入的位置，再点「知识库」");
      prdCaretOffsetRef.current = null;
      return;
    }
    prdEditorRef.current?.rememberCaret();
    prdCaretOffsetRef.current = prdEditorRef.current?.getCaretOffset() ?? null;
    setPrdKbCiteOpen(true);
  }

  function clearAllPrdKbCites() {
    if (!canEdit || viewingHistory || busy) return;
    const base =
      prdEditorRef.current?.getMarkdown() ||
      prdDraft ||
      prd.content ||
      "";
    const n = countPmKbCiteFences(base);
    if (n <= 0) {
      setMsg("当前没有知识库引用");
      return;
    }
    if (
      !window.confirm(
        `确定清除全文中的 ${n} 处知识库引用？此操作可在保存前用撤销或切回预览放弃。`,
      )
    ) {
      return;
    }
    const next = removeAllPmKbCiteFences(base);
    setPrdDraft(next);
    setPrdShowFull(true);
    setPrdMode("edit");
    setMsg(`已清除 ${n} 处知识库引用，请点「保存」写入`);
  }

  /** 进入编辑全文，并滚到当前影响范围对应的 PRD 章节 */
  function enterPrdEditFullAtActiveScope() {
    const title =
      String(activeScope?.matchedPrdTitle || activeScope?.title || "").trim();
    if (prdMode === "edit") {
      setPrdShowFull(true);
      if (title) {
        // 已在编辑态：直接跳；DOM 未就绪则稍后再试
        let tries = 0;
        const tick = () => {
          const ok = prdEditorRef.current?.jumpToHeadingTitle(title);
          if (!ok && tries < 24) {
            tries += 1;
            window.setTimeout(tick, 50);
          }
        };
        tick();
      }
      return;
    }
    pendingPrdJumpTitleRef.current = title || null;
    setPrdShowFull(true);
    setPrdMode("edit");
  }

  useEffect(() => {
    if (prdMode !== "edit") return;
    const title = pendingPrdJumpTitleRef.current;
    if (!title) return;
    pendingPrdJumpTitleRef.current = null;
    let cancelled = false;
    let tries = 0;
    const tick = () => {
      if (cancelled) return;
      const ok = prdEditorRef.current?.jumpToHeadingTitle(title);
      if (!ok && tries < 30) {
        tries += 1;
        window.setTimeout(tick, 50);
      }
    };
    const t = window.setTimeout(tick, 40);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [prdMode]);

  // 切换影响范围：章节预览滚回顶部；编辑态定位到对应章节标题。
  // “显示全文”只切换内容，不主动滚动，避免带动右侧面板或整个页面。
  useEffect(() => {
    if (rightPanelTab !== "prd") return;
    if (!activeScopeId) return;
    const title = String(
      activeScope?.matchedPrdTitle || activeScope?.title || "",
    ).trim();

    if (prdMode === "edit") {
      if (!title) return;
      let tries = 0;
      const tick = () => {
        const ok = prdEditorRef.current?.jumpToHeadingTitle(title);
        if (!ok && tries < 24) {
          tries += 1;
          window.setTimeout(tick, 50);
        }
      };
      const t = window.setTimeout(tick, 40);
      return () => window.clearTimeout(t);
    }

    // 章节预览：内容已换成当前章，滚回顶部即可
    if (!prdShowFull) {
      const host = prdPreviewHostRef.current;
      if (host) host.scrollTop = 0;
      const wrap = host?.querySelector(".markdown-view-wrap") as HTMLElement | null;
      if (wrap) wrap.scrollTop = 0;
      return;
    }

    return;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 随影响范围切换定位，不跟全文内容抖动
  }, [activeScopeId, rightPanelTab, prdMode, prdShowFull]);

  async function savePrd() {
    if (prdManualSaving) return;
    if(prdAutosaveConflictRef.current){prdAutosaveConflictRef.current=false;prdSaveRevisionsRef.current.set(projectId,prd.revision);}
    const draft = prdEditorRef.current?.getMarkdown() ?? prdDraft;
    setMsg("");
    setError("");
    setPrdManualSaving(true);
    try {
      const saved = await prdAutosave.save(draft);
      if (projectIdRef.current !== projectId) return;
      if (saved) {
        setMsg(draft === prd.content ? "PRD 已是最新版本" : "PRD 已保存");
      } else {
        setError(current => current || "PRD 保存失败，草稿已保留");
      }
    } finally {
      setPrdManualSaving(false);
    }
  }

  async function saveRequirements(
    nextContent = requirementsDraft,
    opts?: { keepPreview?: boolean; quiet?: boolean },
  ) {
    const quiet = Boolean(opts?.quiet);
    if (!quiet) {
      setBusy(true);
      setError("");
    }
    try {
      const r = await api<{ document: DocState }>(
        `/api/projects/${projectId}/documents/requirements`,
        {
          method: "PUT",
          body: JSON.stringify({
            content: nextContent,
            revision: requirementsRevisionRef.current,
          }),
        },
      );
      requirementsRevisionRef.current = Number(r.document.revision || 0) || requirementsRevisionRef.current;
      requirementsLiveRef.current = r.document;
      setRequirements(r.document);
      setRequirementsDraft(r.document.content);
      if (!quiet && !opts?.keepPreview) setRequirementsMode("preview");
      if (!quiet) {
        setVersionId("");
        setVersionRefresh((n) => n + 1);
        setMsg("需求分析已保存");
      }
    } catch (err) {
      if (!quiet) setError(err instanceof Error ? err.message : "需求分析保存失败");
      else throw err;
    } finally {
      if (!quiet) setBusy(false);
    }
  }

  async function saveReviewDraft() {
    setBusy(true);
    setError("");
    try {
      const response=await api<{document:DocState}>(`/api/projects/${projectId}/prd-review`,{method:"PUT",body:JSON.stringify({content:reviewDraft})});
      setPrdReviewReport(response.document.content);
      setReviewDraft(response.document.content);
      setReviewMode("preview");
      setMsg("需求评审内容已保存");
    } catch(err) {
      setError(err instanceof Error?err.message:"需求评审保存失败");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const close = (event: PointerEvent) => {
      const dropdown = scopeDropdownRef.current;
      if (dropdown && !dropdown.contains(event.target as Node)) dropdown.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && scopeDropdownRef.current?.open) {
        scopeDropdownRef.current.open = false;
        scopeDropdownRef.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  useEffect(() => {
    if (!chatOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setChatOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chatOpen]);

  const versionActions = (<>
          <DocVersionSelect
            iconOnly
            projectId={projectId}
            value={versionId}
            refreshKey={versionRefresh}
            loading={viewingHistory && !viewReady}
            onChange={(id) => {
              setVersionId(id);
              setPrdMode("preview");
              setSelectMode(false);
              setSelection(null);
              setPatchDraft("");
              if (id) {
                setMsg(`正在查看历史版本（只读）。`);
              } else {
                setMsg("");
              }
            }}
          />
          <AutoSnapshotRestore
            iconOnly
            projectId={projectId}
            canEdit={canEdit && !viewingHistory}
            disabled={bindingBusy}
            onRestored={async (restored) => {
              setVersionId("");
              setVersionRefresh((n) => n + 1);
              // 快照恢复必须同时清掉 AI 流式预览与旧合并基线，否则界面仍会
              // 被恢复前的临时 HTML 覆盖，看起来像“恢复没有生效”。
              setLivePrototypeHtml(null);
              setPrototypeGenerating(false);
              prototypePreviewBaseRef.current = "";
              try {
                const payloadDocs = restored.documents;
                const [p, d, r, b] = payloadDocs?.prototype && payloadDocs?.prd && payloadDocs?.requirements
                  ? [
                      { document: payloadDocs.prototype as DocState },
                      { document: payloadDocs.prd as DocState },
                      { document: payloadDocs.requirements as DocState },
                      {
                        revision: restored.bindingsRevision,
                        bindings: (restored.bindings || []) as ScopeBindingOverride[],
                        navOrder: restored.navOrder || [],
                      },
                    ]
                  : await Promise.all([
                    api<{ document: DocState }>(
                      `/api/projects/${projectId}/documents/prototype`,
                    ),
                    api<{ document: DocState }>(
                      `/api/projects/${projectId}/documents/prd`,
                    ),
                    api<{ document: DocState }>(
                      `/api/projects/${projectId}/documents/requirements`,
                    ),
                    api<{
                      revision: number;
                      bindings: ScopeBindingOverride[];
                      navOrder?: string[];
                    }>(`/api/projects/${projectId}/scope-bindings`),
                  ]);
                const restoredPrototype = {
                  ...p.document,
                  content: cleanPrototypeHtmlForPreview(p.document.content || ""),
                };
                setPrototype(restoredPrototype);
                prototypeRevisionRef.current = restoredPrototype.revision || 0;
                setPrd(d.document);
                setPrdDraft(d.document.content);
                setRequirements(r.document);
                setBindings(b.bindings || []);
                setScopeNavOrder(b.navOrder || []);
                const bindingRev = b.revision || 0;
                bindingsRevisionRef.current = bindingRev;
                setBindingsRevision(bindingRev);
                docsReadyProjectIdRef.current = projectId;
                setMsg("已从自动快照恢复");
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "刷新恢复后的内容失败",
                );
              }
            }}
          />
  </>);

  const pageListActions = (
    <span className="prototype-scope-nav-actions">
      <StudioActionTooltip label={pageListCollapsed ? "展开到左侧" : "收起为下拉框"}>
        <button
          type="button"
          className="btn studio-icon-action"
          aria-label={pageListCollapsed ? "展开到左侧" : "收起为下拉框"}
          onClick={() => {
            setPageListCollapsed((open) => !open);
            if (scopeDropdownRef.current) scopeDropdownRef.current.open = false;
          }}
        >
          <PageListActionIcon name={pageListCollapsed ? "expand" : "collapse"} />
        </button>
      </StudioActionTooltip>
      {canEdit && !viewingHistory ? (
        <StudioActionTooltip label="新增页面">
          <button
            type="button"
            className="btn studio-icon-action"
            aria-label="新增页面"
            onClick={() => setAddPageOpen(true)}
          >
            <PageListActionIcon name="add" />
          </button>
        </StudioActionTooltip>
      ) : null}
    </span>
  );

  // HARNESS_SCOPE_DIRECTORY: one scope is implicit; multiple scopes stay in the left rail.
  const showScopeSidebar=studioPages.length>1;
  const pageNav = (
    <nav className="prototype-scope-nav is-expanded pm-harness-scope-nav" aria-label="影响范围">
      <div className="pm-harness-scope-heading"><strong>影响范围</strong><span>{studioPages.length}</span>{canEdit&&!viewingHistory?<button type="button" className="btn btn-ghost" aria-label="新增影响范围" title="新增影响范围" onClick={()=>setAddPageOpen(true)}>＋</button>:null}</div>
      <div className="prototype-scope-list">
        {!studioPages.length ? (
          <p className="meta prototype-scope-empty">
            暂无页面，点上方加号开始
          </p>
        ) : null}
        {studioPages.map((page, index) => {
          const s = page.scope;
          const needsBind = Boolean(
            s &&
              (s.linkStatus === "prd_missing" ||
                s.linkStatus === "proto_missing" ||
                s.linkStatus === "both_missing" ||
                s.linkStatus === "stale"),
          );
          const canReorder = canEdit && !viewingHistory && studioPages.length > 1;
          const isDragging = scopeDragFrom === index;
          const isDragOver =
            scopeDragOver === index &&
            scopeDragFrom != null &&
            scopeDragFrom !== index;
          return (
            <div
              key={page.id}
              data-scope-id={page.id}
              className={`prototype-scope-row ${
                page.id === activeScopeId ? "active" : ""
              }${isDragging ? " is-dragging" : ""}${
                isDragOver ? " is-drag-over" : ""
              }`}
              onDragOver={(e) => {
                if (!canReorder || scopeDragFrom == null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setScopeDragOver(index);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (!canReorder || scopeDragFrom == null) return;
                const from = scopeDragFrom;
                setScopeDragFrom(null);
                setScopeDragOver(null);
                void reorderScopes(from, index);
              }}
              onContextMenu={(e) => {
                if (!canEdit || viewingHistory) return;
                e.preventDefault();
                e.stopPropagation();
                setActiveScopeId(page.id);
                setScopeMenu({
                  x: e.clientX,
                  y: e.clientY,
                  scopeId: page.id,
                });
              }}
            >
              {canReorder ? (
                <button
                  type="button"
                  className="btn btn-ghost prototype-scope-drag-handle"
                  title="拖拽调整顺序"
                  aria-label={`拖拽调整「${page.title}」顺序`}
                  disabled={bindingBusy}
                  draggable={!bindingBusy}
                  onDragStart={(e) => {
                    if (bindingBusy) {
                      e.preventDefault();
                      return;
                    }
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", page.id);
                    setScopeDragFrom(index);
                    setScopeDragOver(index);
                  }}
                  onDragEnd={() => {
                    setScopeDragFrom(null);
                    setScopeDragOver(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <ScopeDragIcon />
                </button>
              ) : null}
              <button
                type="button"
                className="prototype-scope-item"
                onClick={async () => {
                  if(prdMode==='edit'&&!(await savePrdDraftBeforeLeavingEditor()))return;
                  setActiveScopeId(page.id);
                  if (scopeDropdownRef.current) scopeDropdownRef.current.open = false;
                  if (!s) {
                    setSelection(null);
                    setPatchDraft("");
                    return;
                  }
                  // 立刻同步预览宿主屏，避免仍停在上一影响范围的原型
                  const host = resolveSurfaceIdForScope(
                    s,
                    bindings.find((b) => b.scopeId === s.id) ||
                      bindings.find((b) => b.title === s.title),
                    previewPrototype || viewPrototype || prototype.content,
                  );
                  const binding =
                    bindings.find((b) => b.scopeId === s.id) ||
                    bindings.find((b) => b.title === s.title);
                  const targets = resolveScopePreviewSurfaceTargets({
                    html: previewPrototype || viewPrototype || prototype.content,
                    surfaceId: host,
                    surfaceKind: binding?.surfaceKind || s.surfaceKind,
                    parentScreenId: binding?.parentScreenId || s.parentScreenId,
                  });
                  updatePreviewScreenId(targets.screenId);
                  // 右侧切到 PRD，并按当前影响范围只看对应章节
                  if (rightPanelTab !== "prd") switchRightPanelTab("prd");
                  setPrdShowFull(false);
                  setPrdMode("preview");
                  setSelection(null);
                  setPatchDraft("");
                }}
              >
                <span className="prototype-scope-item-label">
                  {page.title}
                  {page.kind === "background" ? (
                    <span className="prototype-scope-platform-tag">背景</span>
                  ) : page.kind === "flowchart" ? (
                    <span className="prototype-scope-platform-tag">流程</span>
                  ) : page.kind === "mindmap" ? (
                    <span className="prototype-scope-platform-tag">导图</span>
                  ) : s?.platform === "mobile" ? (
                    <span className="prototype-scope-platform-tag is-mobile">
                      移动
                    </span>
                  ) : s?.platform === "web" || s?.isManualScope ? (
                    <span className="prototype-scope-platform-tag">Web</span>
                  ) : null}
                </span>
              </button>
              {!viewingHistory && s ? (
                <button
                  type="button"
                  className={`prototype-scope-bind-icon ${
                    s.bindingMode === "manual" ? "is-manual" : ""
                  } ${needsBind ? "is-warn" : ""}`}
                  title={
                    canEdit
                      ? `设置「${s.title}」与 PRD / 原型的绑定`
                      : `查看「${s.title}」绑定`
                  }
                  aria-label={`绑定设置：${s.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveScopeId(s.id);
                    setBindingOpen(true);
                  }}
                >
                  <ScopeBindIcon />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div className="prototype-studio">
      {reviewSpaceOpen && canEdit && !viewingHistory ? <ReviewSpace key={projectId} projectId={projectId} projectName={projectName} materials={{prd:{content:prdMode==='edit'?prdDraft:prd.content,revision:prd.revision,draft:prdMode==='edit'&&prdDraft!==prd.content},prototype:{content:prototype.content,revision:prototype.revision},requirements:requirements.content}} onClose={()=>setReviewSpaceOpen(false)} onComplete={content=>{setPrdReviewReport(content);setReviewDraft(content);setReviewMode('preview');setRightPanelTab('review');setReviewSpaceOpen(false);setMsg('本轮评审结论和建议已保存到需求评审文档');}}/> : null}
      {deletingScope?.projectId === projectId ? <ScopeDeletionProgress title={deletingScope.title}/> : null}
      <header className="prototype-studio-toolbar">
        <div className="prototype-studio-toolbar-left">
          {headerActionsTarget ? createPortal(versionActions, headerActionsTarget) : versionActions}
          {pageListCollapsed ? (
          <details className="studio-scope-dropdown" ref={scopeDropdownRef}>
            <summary>
              <span className="studio-scope-caption">页面</span>
              <strong>{activeDocumentPage?.title || activeScope?.title || "选择页面"}</strong>
              <svg className="studio-scope-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
        {pageNav}
          </details>
          ) : (
            <div className="studio-page-list-head">
              <span className="prototype-scope-nav-heading">页面</span>
              {pageListActions}
            </div>
          )}
        </div>
        {/* 需求背景 / 流程图 / 思维导图不是原型页：不展示原型库 / Figma / Axure；对话若已打开仍保留收起按钮 */}
        {!activeDocumentPage ? (
          <div className="toolbar">
            {canEdit && onSaveToLibrary && <StudioActionTooltip label="保存至原型库"><button type="button" className="btn studio-icon-action" aria-label="保存至原型库" onClick={onSaveToLibrary}><StudioActionIcon name="library" /></button></StudioActionTooltip>}
            <StudioActionTooltip label="导出到 Figma"><button type="button" className="btn studio-icon-action" disabled={!viewPrototype.trim()} aria-label="导出到 Figma" onClick={() => setFigmaExportOpen(true)}><StudioActionIcon name="figma" /></button></StudioActionTooltip>
            <StudioActionTooltip label="复制到 Axure"><button type="button" className="btn studio-icon-action" disabled={!displayHtml.trim() || prototypeLoading || prototypeGenerating} aria-label="复制到 Axure" onClick={() => setAxureEditableOpen(true)}><StudioActionIcon name="axure" /></button></StudioActionTooltip>
            <StudioActionTooltip label={chatOpen&&!canvasMode ? "收起对话" : "继续对话"}><button type="button" className={`btn studio-icon-action ${chatOpen&&!canvasMode ? "btn-ghost is-active" : "btn-primary"}`} aria-pressed={chatOpen&&!canvasMode} aria-label={chatOpen&&!canvasMode ? "收起对话" : "继续对话"} onClick={() => { setError(""); if(canvasMode){setCanvasMode(false);openChatOverlay();}else toggleChatOverlay(); }}><StudioActionIcon name="chat" /></button></StudioActionTooltip>
          </div>
        ) : chatOpen ? (
          <div className="toolbar">
            <StudioActionTooltip label="收起对话"><button type="button" className="btn studio-icon-action btn-ghost is-active" aria-pressed={true} aria-label="收起对话" onClick={() => { setError(""); toggleChatOverlay(); }}><StudioActionIcon name="chat" /></button></StudioActionTooltip>
          </div>
        ) : null}
      </header>

      {canvasMode&&!activeDocumentPage&&!viewingHistory&&<PrototypeCanvasPanel key={projectId} projectId={projectId} html={prototype.content} bindings={bindings} livePreview={progressivePreview} generating={prototypeGenerating} canEdit={canEdit} onClose={()=>setCanvasMode(false)} onEditPage={scopeId=>{setActiveScopeId(scopeId);setCanvasMode(false);}} onSaved={()=>{void refreshAuthoritativePrototype();void api<{revision:number;bindings:ScopeBindingOverride[];navOrder:string[]}>(`/api/projects/${projectId}/scope-bindings`).then(value=>{setBindings(value.bindings);setBindingsRevision(value.revision);setScopeNavOrder(value.navOrder);}).catch(e=>setError(e.message));}}/>}
      {error ? <div className="error prototype-studio-error">{error}</div> : null}
      {msg ? (
        <DocumentAutosaveNotice controller={prdAutosave} active={prdMode==='edit'}><div key={noticeSequence} className="prototype-studio-toast" role="status" aria-live="polite">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 11v6m0-10v.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>{msg}</span>
        </div></DocumentAutosaveNotice>
      ) : null}

      <div style={canvasMode&&!activeDocumentPage&&!viewingHistory?{display:"none"}:undefined} className={`prototype-studio-shell${showScopeSidebar ? " is-page-list pm-harness-multi-scope" : " is-scope-dropdown"}`}>
        {showScopeSidebar ? pageNav : null}

        <div
          className={`prototype-studio-body${
            activeDocumentPage ? " is-document-page" : ""
          }${
            rightPanelTab === "prd" && prdMode === "edit" && !chatOpen
              ? " is-prd-editing"
              : ""
          }`}
          style={{
            gridTemplateColumns: `minmax(0, ${protoRatio}fr) 6px minmax(0, ${
              1 - protoRatio
            }fr)`,
          }}
        >
          <section className="prototype-studio-left panel">
            <div className="prototype-pane-head">
              <div className="prototype-pane-head-left">
                {activeScope ? (
                  <div
                    className={`prototype-mode-switch${
                      activeScopeHasPrototype ? " is-locked" : ""
                    }`}
                    aria-label="原型模式"
                    title={
                      activeScopeHasPrototype
                        ? "当前影响范围已有原型，模式已锁定"
                        : "生成实际原型前可切换模式"
                    }
                  >
                    <span className="prototype-mode-label">模式</span>
                    {(
                      [
                        { value: "ai", label: "AI 绘制" },
                        { value: "manual", label: "手动拖拽" },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.value}
                        type="button"
                        className={`prototype-mode-option${
                          activePrototypeMode === mode.value
                            ? " is-active"
                            : ""
                        }`}
                        aria-pressed={activePrototypeMode === mode.value}
                        disabled={!canEdit || viewingHistory || bindingBusy}
                        onClick={() =>
                          void changePrototypeAuthoringMode(mode.value)
                        }
                      >
                        {mode.label}
                      </button>
                    ))}
                    {activeScopeHasPrototype ? (
                      <span className="prototype-mode-lock">已锁定</span>
                    ) : null}
                  </div>
                ) : null}
                {selectMode ? (
                  <span className="meta prototype-select-hint">
                    点击原型上的元素进行选择
                  </span>
                ) : null}
                {markMode ? (
                  <span className="meta prototype-select-hint">
                    点击查询项 / 表头 / 按钮等小组件打红框，再点取消
                  </span>
                ) : null}
              </div>
              {activeScopeHasPrototype ? (
              <div className="toolbar">
                {canEdit && !viewingHistory && activeScope ? (
                  <StudioActionTooltip label={visualEditMode ? "退出文字编辑" : "直接编辑文字"}><button
                    type="button" aria-label={visualEditMode ? "退出文字编辑" : "直接编辑文字"} aria-pressed={visualEditMode}
                    className={`btn btn-ghost studio-icon-action ${visualEditMode ? "is-active" : ""}`}
                    disabled={!viewPrototype || bindingBusy || visualSaving || (!visualEditMode && prototypeGenerating)}
                    onClick={() =>
                      visualEditMode ? cancelVisualEdit() : beginVisualEdit()
                    }
                  ><StudioActionIcon name="edit" /></button></StudioActionTooltip>
                ) : null}
                {canEdit&&!viewingHistory&&activeScope&&!visualEditMode?<StudioActionTooltip label="编辑源码"><button type="button" aria-label="编辑源码" className="btn btn-ghost studio-icon-action" disabled={bindingBusy||visualSaving||prototypeGenerating} onClick={()=>{const docs=prototypeHtmlDocuments(prototype.content),selected=docs?documentForSurface(docs,scopeHostScreenId||undefined):undefined;setSourceEdit({html:selected?.html??prototype.content,fullHtml:prototype.content,documentId:selected?.id,revision:prototypeRevisionRef.current||prototype.revision,projectId});}}><StudioActionIcon name="code" /></button></StudioActionTooltip>:null}
                {visualEditMode ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!visualOperations.length || visualSaving}
                    onClick={() => void saveVisualEdits()}
                  >
                    {visualSaving
                      ? "保存中…"
                      : `保存修改${visualOperations.length ? `（${visualOperations.length}）` : ""}`}
                  </button>
                ) : null}
                {canEdit && !viewingHistory && activeScope && !visualEditMode ? (
                  <StudioActionTooltip label={markMode ? "完成标记" : "打标记"}><button
                    type="button" aria-label={markMode ? "完成标记" : "打标记"} aria-pressed={markMode}
                    className={`btn btn-ghost studio-icon-action ${markMode ? "is-active" : ""}`}
                    disabled={!viewPrototype || bindingBusy || visualEditMode || prototypeGenerating}
                    onClick={() => {
                      setMarkMode((v) => {
                        if (!v) {
                          setSelectMode(false);
                          setSelection(null);
                          setPatchDraft("");
                        }
                        return !v;
                      });
                    }}
                  ><StudioActionIcon name="mark" /></button></StudioActionTooltip>
                ) : null}
                {canEdit && !viewingHistory && markMode ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    title="只清除当前影响范围上的红框标记，其它范围保留"
                    disabled={bindingBusy || prototypeGenerating}
                    onClick={() => void clearAllMarks()}
                  >
                    清除标记
                  </button>
                ) : null}
                {canEdit && !viewingHistory && activeScope && !visualEditMode ? (
                  <StudioActionTooltip label={selectMode ? "退出 AI 编辑" : "编辑原型"}><button
                    type="button" aria-label={selectMode ? "退出 AI 编辑" : "编辑原型"} aria-pressed={selectMode}
                    className={`btn btn-ghost studio-icon-action ${selectMode ? "is-active" : ""}`}
                    disabled={!viewPrototype || bindingBusy || visualEditMode || prototypeGenerating}
                    onClick={() => {
                      setSelectMode((v) => {
                        if (v) {
                          setSelection(null);
                          setPatchDraft("");
                        } else {
                          setMarkMode(false);
                        }
                        return !v;
                      });
                    }}
                  ><StudioActionIcon name="select" /></button></StudioActionTooltip>
                ) : null}
                {canEdit && !viewingHistory && activeScope && !visualEditMode ? (
                  <StudioActionTooltip label={prdFromProtoBusy ? "生成中…" : "根据原型生成PRD"}><button
                    type="button" aria-label={prdFromProtoBusy ? "生成中…" : "根据原型生成PRD"}
                    className="btn studio-icon-action"
                    disabled={
                      prdFromProtoBusy ||
                      bindingBusy ||
                      imageToProtoBusy ||
                      visualEditMode
                    }
                    onClick={() => openGeneratePrdDialog()}
                  ><StudioActionIcon name="prd" /></button></StudioActionTooltip>
                ) : null}
              </div>
              ) : null}
            </div>
            {canEdit &&
            !viewingHistory &&
            activeScope &&
            builderEditEnabled ? (
              <ScopeComponentToolbar
                surfaceKind={
                  activeScope.surfaceKind === "modal" ||
                  activeScope.surfaceKind === "drawer"
                    ? "modal"
                    : "screen"
                }
                platform={
                  activeScope.platform === "mobile"
                    ? "mobile"
                    : bindings.find((b) => b.scopeId === activeScope.id)
                          ?.platform === "mobile"
                      ? "mobile"
                      : "web"
                }
                disabled={bindingBusy || visualEditMode}
                onPick={(type) => {
                  setSelectMode(false);
                  setMarkMode(false);
                  setSelection(null);
                  setEditingBlock(null);
                  setEditingBlockScopeId(null);
                  // 返回：点选后直接放到小程序顶栏左侧，无需再弹窗
                  if (type === "back") {
                    void confirmBlockConfig(createDefaultBlock("back"));
                    return;
                  }
                  // 页面标题：已有则编辑，没有则新建（弹窗里填标题）
                  // 若当前在快捷链接页，改的是链接页标题，不是宿主页
                  if (type === "pageTitle" && activeScope) {
                    const screenId =
                      previewScreenIdRef.current || previewScreenId;
                    // 整页表单：改表单页顶栏名称（= 表单标题）
                    const detailCtx = screenId
                      ? findDetailFormContext(screenId)
                      : null;
                    if (detailCtx) {
                      setEditingBlock({
                        id: detailPageTitleBlockId(detailCtx.detail.id),
                        type: "pageTitle",
                        title: detailCtx.detail.title || "表单",
                      });
                      setEditingBlockScopeId(detailCtx.hostScope.id);
                      setBlockConfigType("pageTitle");
                      return;
                    }
                    const linkCtx = screenId
                      ? findShortcutLinkContext(screenId)
                      : null;
                    if (linkCtx) {
                      const pageBlocks = normalizeBlocks(
                        linkCtx.item.linkPageBlocks,
                      );
                      const existing = pageBlocks.find(
                        (b) => b.type === "pageTitle",
                      );
                      if (existing) {
                        setEditingBlock(
                          JSON.parse(
                            JSON.stringify(existing),
                          ) as BuilderBlock,
                        );
                        setEditingBlockScopeId(linkCtx.hostScope.id);
                      }
                      setBlockConfigType("pageTitle");
                      return;
                    }
                    const base = mergeScopeBlocksFromHtml(
                      draftBlocks,
                      htmlForScopeMerge(activeScope),
                    );
                    const existing = base.find((b) => b.type === "pageTitle");
                    if (existing) {
                      setEditingBlock(
                        JSON.parse(JSON.stringify(existing)) as BuilderBlock,
                      );
                      setEditingBlockScopeId(activeScope.id);
                    }
                    setBlockConfigType("pageTitle");
                    return;
                  }
                  setBlockConfigType(type);
                }}
              />
            ) : null}
            {libraryPickerOpen && activeScope ? <PrototypeLibraryPicker platform={existingBinding?.platform || activeScope.platform || "web"} title={activeScope.title} kind={existingBinding?.surfaceKind || activeScope.surfaceKind || "screen"} busy={libraryApplyBusy} onClose={() => setLibraryPickerOpen(false)} onApply={applyLibraryPrototype}/> : null}
            {inlinePageGeneration&&!viewingHistory&&!visualEditMode?<PrototypeCurrentPageGeneration key={studioCanvasRun!.id+inlinePageGeneration.id} page={inlinePageGeneration}/>:!canvasMode&&progressivePreview&&visibleProgressivePreview(progressivePreview,{scopeId:activeScope?.id||'',surfaceId:activeScopeSurfaceId,revision:Number(prototype.revision||0),viewingHistory,hasExistingPrototype:activeScopeHasPrototype})&&!visualEditMode ? <ProgressivePrototypePreview preview={progressivePreview} surfaceId={activeScopeSurfaceId} scopeId={activeScope?.id||''} scopeTitle={activeScope?.title||''} mobile={activeScope?previewIsMobile:undefined}/> : <ScaledPrototypeFrame
              respectAuthorStyles={activePrototypeMode === 'ai'}
              legacyNavigation={needsLegacyPrototypeNavigation(viewPrototype || prototype.content)}
              navigationPageIds={[...new Set([...bindings.filter(b=>b.surfaceKind==='screen'||!b.surfaceKind).map(b=>b.surfaceId||''),...scopes.map(scope=>scope.screenId||'')].filter(Boolean))]}
              key={prototypePreviewMountKey(projectId, Number(prototype.revision || 0),
                viewingHistory ? versionId || "history" : "", visualEditSession,
                visualEditMode ? Number(visualEditBase?.revision ?? prototype.revision ?? 0) : undefined)}
              html={
                // 新影响范围还没有本页原型时，生成中也不要透出其它页当背景。
                canvasMode || !viewingHistory &&
                !visualEditMode &&
                (!activeScope || !activeScopeHasPrototype)
                  ? ""
                  : displayHtml
              }
              activeScreenId={previewTargetScreenId}
              activeOverlayId={
                scopeOverlayId
              }
              emptyAction={canEdit && !viewingHistory && activeScope && !activeScopeHasPrototype ? <PrototypeLibraryEmpty disabled={bindingBusy || libraryApplyBusy} onChoose={() => setLibraryPickerOpen(true)} /> : null}
              loading={prototypeLoading || prototypeGenerating}
              loadingText={prototypeLoading ? "正在加载原型…" : activeScopeHasPrototype ? "AI 正在修改原型，完成后将自动更新" : "AI 正在生成原型，完成后将自动更新"}
              loadingOperation={activeScopeHasPrototype?"modify":"generate"}
              loadingVariant={prototypeGenerating ? "prototype" : "spinner"}
              fitAvailable
              designWidth={previewIsMobile ? 375 : 1280}
              designHeight={previewIsMobile ? 812 : 800}
              emptyText={
                viewingHistory && !viewReady
                  ? "正在加载历史快照…"
                  : builderEditEnabled
                    ? "还没有原型，可点上方组件添加；已添加的可右键编辑/删除"
                    : activeScope
                      ? "当前为 AI 自由生成原型，可用「点选修改」调整"
                      : "还没有原型，可点左侧「+ 新增」或对话生成"
              }
              selectMode={selectMode && canEdit && !viewingHistory}
              inlineEdit={selectMode&&selection&&!viewingHistory?{value:patchDraft,onChange:setPatchDraft,onSubmit:submitSelectedPatch,onClose:()=>{setSelection(null);setPatchDraft("");},busy:Boolean(autoSendMessage)}:undefined}
              visualEditMode={visualEditMode && canEdit && !viewingHistory && !visualSaving}
              visualCommand={visualCommand}
              markMode={markMode && canEdit && !viewingHistory}
              blockMenuEnabled={
                canEdit &&
                !viewingHistory &&
                !markMode &&
                !visualEditMode &&
                builderEditEnabled
              }
              onNavigatePage={id=>{const scope=scopes.find(scope=>scope.screenId===id||scope.overlayId===id);if(scope)setActiveScopeId(scope.id);}}
              onScreenChange={(sid) => {
                if (!sid) return;
                updatePreviewScreenId(sid, { fromIframe: true });
                // Multiple scopes can describe one screen. Keep the current one
                // in that case, and never guess which other scope to select.
                const matches = scopes.filter(scope => !scope.overlayId && !scope.parentScreenId &&
                  (bindings.find(binding => binding.scopeId === scope.id)?.surfaceId || scope.screenId) === sid);
                if (matches.length === 1 && matches[0].id !== activeScopeId) {
                  setActiveScopeId(matches[0].id);
                }
              }}
              onSelect={(sel) => {
                if (sel.tooLarge || !sel.outerHTML?.trim()) {
                  setSelection(null);
                  setError("选中的区域太大，请点具体按钮或一小段文字再改");
                  return;
                }
                setPatchDraft("");
                setSelection(sel);
                setError("");
                setMsg("");
                if (sel.screenId) {
                  updatePreviewScreenId(String(sel.screenId), {
                    fromIframe: true,
                  });
                }              }}
              onVisualSelect={selectVisualNode}
              onVisualOperation={(operation) => {
                appendVisualOperation(operation);
                setMsg("原型文字已修改，保存后写入正式版本");
              }}
              onMarkToggle={(ev) => {
                void persistBlockMark(ev);
              }}
              onBlockContextMenu={(ev) => {
                if (!canEdit || viewingHistory) return;
                setScopeMenu(null);
                if (ev.aiFree) {
                  setBlockMenu(null);
                  setMsg("AI生成区域（不可删除）；系统组件仍可右键删除");
                  return;
                }
                setBlockMenu({
                  x: ev.clientX,
                  y: ev.clientY,
                  blockId: ev.blockId,
                  blockType: ev.blockType,
                  aiFree: false,
                });
              }}
            />}
            {visualEditMode && !viewingHistory ? (
              <div className="prototype-visual-edit-bar">
                {visualDependencyErrors.length > 0 ? (
                  <div role="alert" className="prototype-dependency-repair">
                    <strong>当前修改尚未保存，草稿已保留</strong>
                    <ul>{visualDependencyErrors.map((message, index) => <li key={index}>{message}</li>)}</ul>
                    <p>使用当前配置的 AI 同步修改相关交互脚本，校验通过后保存。修复失败时保留草稿。</p>
                    <button className="btn" disabled={visualSaving || prototypeGenerating} onClick={() => void saveVisualEdits(true)}>
                      {visualSaving ? '正在修复并保存…' : '同步修改交互脚本并保存'}
                    </button>
                  </div>
                ) : null}
                {visualSelection ? (
                  <>
                    <div className="prototype-patch-selected">
                      已选中：
                      <strong>
                        {visualSelection.tag}「{visualSelection.label}」
                      </strong>
                      <span className="meta">
                        · Enter 换行，⌘/Ctrl + Enter 应用；也可双击文字编辑
                      </span>
                    </div>
                    <PrototypeElementInspector selection={visualSelection} disabled={visualSaving} onApply={applyVisualCommand} onParent={()=>{visualCommandIdRef.current+=1;setVisualCommand({id:visualCommandIdRef.current,operation:{op:'select_parent',nodeId:visualSelection.nodeId}});}}/>
                    <div className="prototype-patch-row">
                      {visualSelection.attributeOptions ? (
                        <label className="field"><span>编辑内容</span>
                          <select aria-label="编辑内容" value={visualSelection.attributeName||""} onChange={event => {
                            if(!event.target.value){setVisualSelection({...visualSelection,attributeName:undefined});setVisualValue(visualSelection.textOptions?.[visualTextIndex]?.originalText||visualSelection.text);return;}
                            const option = visualSelection.attributeOptions?.find(item => item.name === event.target.value);
                            if (option) { setVisualSelection({ ...visualSelection, attributeName: option.name, attributeValue: option.value }); setVisualValue(option.value); }
                          }}>
                            {visualSelection.canEditText?<option value="">文字内容</option>:null}
                            {visualSelection.attributeOptions.map(item => <option key={item.name} value={item.name}>{item.label}</option>)}
                          </select>
                        </label>
                      ) : null}
                      {!visualSelection.attributeName && (visualSelection.textOptions?.length || 0) > 1 ? (
                        <label className="field"><span>选择要编辑的文字</span>
                          <select aria-label="选择要编辑的文字" value={visualTextIndex} onChange={event => {
                            const index = Number(event.target.value);
                            setVisualTextIndex(index);
                            setVisualValue(visualSelection.textOptions?.[index]?.originalText || "");
                          }}>
                            {visualSelection.textOptions?.map((item, index) => <option key={item.path.join(".")} value={index}>{index + 1}. {item.originalText.trim().slice(0, 60)}</option>)}
                          </select>
                        </label>
                      ) : null}
                      <textarea
                        className="prototype-patch-input"
                        rows={visualSelection.attributeName ? 1 : 4}
                        aria-label={visualSelection.attributeName ? "编辑属性" : "编辑文字（支持换行）"}
                        value={visualValue}
                        onChange={(event) => setVisualValue(event.target.value)}
                        placeholder={
                          visualSelection.attributeName
                            ? `修改 ${visualSelection.attributeName}`
                            : visualSelection.canEditText
                              ? "修改文字，Enter 换行，⌘/Ctrl + Enter 应用"
                              : visualSelection.unavailableReason ||
                                "请双击内部具体文字节点"
                        }
                        disabled={
                          !visualSelection.attributeName &&
                          !visualSelection.canEditText
                        }
                        onKeyDown={(event) => {
                          if (!event.nativeEvent.isComposing && event.key === "Enter" && (visualSelection.attributeName || event.ctrlKey || event.metaKey)) {
                            event.preventDefault();
                            applyVisualValue();
                          }
                        }}
                      />
                      {visualSelection.unavailableReason ? (
                        <span className="meta">
                          {visualSelection.unavailableReason}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="btn"
                        disabled={
                          !visualSelection.attributeName &&
                          !visualSelection.canEditText
                        }
                        onClick={applyVisualValue}
                      >
                        应用
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={!visualSelection.canDelete}
                        onClick={removeVisualNode}
                      >
                        删除
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="prototype-visual-empty-hint">
                    单击画布中的字段进行选择；双击文字直接修改。修改只保存在草稿中，点击“保存修改”后才写入正式原型。
                  </div>
                )}
              </div>
            ) : null}

          </section>

          <PanelSplitHandle
            label="调整原型与 PRD 宽度"
            onDrag={(dx) => {
              const body = document.querySelector(
                ".prototype-studio-body",
              ) as HTMLElement | null;
              const total = body?.clientWidth || 1;
              setProtoRatio((r) =>
                clamp(r + dx / total, PROTO_RATIO_MIN, PROTO_RATIO_MAX),
              );
            }}
            onReset={() => setProtoRatio(DEFAULT_PROTO_RATIO)}
          />

          <section
            className={`prototype-studio-right panel${
              rightPanelTab === "prd" && prdMode === "edit" && !chatOpen
                ? " is-prd-editing"
                : ""
            }${chatOpen ? " is-chat-overlay-open" : ""}`}
          >
            {activeDocumentPage ? (
              <StudioDocumentPage
                page={activeDocumentPage}
                requirements={viewRequirements}
                canEdit={canEdit && !viewingHistory}
                busy={busy || bindingBusy}
                projectId={projectId}
                onSaveBackground={(content, linked) => {
                  if (linked) void saveRequirements(content, { keepPreview: true });
                  else void saveDocumentPageContent(content);
                }}
                onSaveDiagram={(scopeId, content) => enqueueDiagramSave(scopeId, content)}
              />
            ) : (
            <>
            <div className="side-preview-toolbar">{detailActions?<div className="pm-harness-detail-actions">{detailActions}</div>:null}
              <div className="side-preview-title">
                <div
                  className="side-preview-tabs"
                  role="tablist"
                  aria-label="右侧文档"
                >
                  {(
                    [
                      { id: "prd", label: "PRD" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={rightPanelTab === tab.id}
                      className={`side-preview-tab ${
                        rightPanelTab === tab.id ? "is-active" : ""
                      }`}
                      onClick={() => switchRightPanelTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="toolbar prd-action-toolbar">
                {rightPanelTab === "requirements" ? (
                  <>
                    <StudioActionTooltip label="预览"><button aria-label="预览" type="button" className={`btn btn-ghost studio-icon-action ${requirementsMode === "preview" ? "is-active" : ""}`} onClick={() => setRequirementsMode("preview")}><StudioActionIcon name="preview" /></button></StudioActionTooltip>
                    {canEdit && !viewingHistory ? <StudioActionTooltip label="编辑"><button aria-label="编辑" type="button" className={`btn btn-ghost studio-icon-action ${requirementsMode === "edit" ? "is-active" : ""}`} onClick={() => { setRequirementsDraft(viewRequirements); setRequirementsMode("edit"); }}><StudioActionIcon name="edit" /></button></StudioActionTooltip> : null}
                    {canEdit && !viewingHistory && requirementsMode === "edit" ? <StudioActionTooltip label={busy ? "保存中…" : "保存"}><button aria-label={busy ? "保存中…" : "保存"} type="button" className="btn btn-primary studio-icon-action" disabled={busy} onClick={() => void saveRequirements()}><StudioActionIcon name="save" /></button></StudioActionTooltip> : null}
                  </>
                ) : null}
                {rightPanelTab === "prd" ? (
                  <>
                    <DocumentAutosaveIndicator controller={prdAutosave}/>
                    {canEdit && !viewingHistory ? (
                      <>
                        <StudioActionTooltip label="预览"><button aria-label="预览"
                          type="button"
                          className={`btn btn-ghost studio-icon-action ${
                            prdMode === "preview" && !prdShowFull
                              ? "is-active"
                              : ""
                          }`}
                          onClick={async () => {
                            if(prdMode==='edit'&&!(await savePrdDraftBeforeLeavingEditor()))return;
                            setPrdShowFull(false);
                            setPrdMode("preview");
                          }}
                        ><StudioActionIcon name="preview" /></button></StudioActionTooltip>
                        <StudioActionTooltip label="编辑整份 PRD，并定位到当前影响范围对应章节"><button aria-label="编辑"
                          type="button"
                          className={`btn btn-ghost studio-icon-action ${prdMode === "edit" ? "is-active" : ""}`}
                          onClick={() => enterPrdEditFullAtActiveScope()}
                        ><StudioActionIcon name="edit" /></button></StudioActionTooltip>
                      </>
                    ) : null}
                    <StudioActionTooltip label="显示全文"><button aria-label="显示全文"
                      type="button"
                      className={`btn btn-ghost studio-icon-action ${
                        prdMode === "preview" && prdShowFull ? "is-active" : ""
                      }`}
                      onClick={async () => {
                        if(prdMode==='edit'&&!(await savePrdDraftBeforeLeavingEditor()))return;
                        setPrdShowFull(true);
                        setPrdMode("preview");
                      }}
                    ><StudioActionIcon name="fulltext" /></button></StudioActionTooltip>
                    <StudioActionTooltip label="上传或管理需求附件；分享后对方可下载"><button aria-label="附件"
                      type="button"
                      className="btn btn-ghost studio-icon-action"
                      onClick={() => setProjectFilesOpen(true)}
                    ><StudioActionIcon name="attachment" /></button></StudioActionTooltip>
                    {canEdit && !viewingHistory ? (
                      <StudioActionTooltip label="先把光标放到插入位置，再检索知识库并插入"><button aria-label="知识库"
                        type="button"
                        className="btn btn-ghost studio-icon-action"
                        disabled={busy}
                        onMouseDown={(e) => {
                          if (prdMode === "edit") e.preventDefault();
                        }}
                        onClick={openPrdKnowledgeCite}
                      ><StudioActionIcon name="knowledge" /></button></StudioActionTooltip>
                    ) : null}
                    {canEdit && !viewingHistory && prdMode === "edit" ? (
                      <StudioActionTooltip label="一键删除全文中的知识库引用标签"><button aria-label="清除引用"
                        type="button"
                        className="btn btn-ghost studio-icon-action"
                        disabled={busy}
                        onClick={clearAllPrdKbCites}
                      ><StudioActionIcon name="clear-citations" /></button></StudioActionTooltip>
                    ) : null}
                    {canEdit && !viewingHistory && prdMode === "edit" ? (
                      <StudioActionTooltip label={prdManualSaving ? "保存中…" : "保存"}><button aria-label={prdManualSaving ? "保存中…" : "保存"}
                        type="button"
                        className="btn btn-primary studio-icon-action"
                        disabled={busy || prdManualSaving}
                        onClick={savePrd}
                      ><StudioActionIcon name="save" /></button></StudioActionTooltip>
                    ) : null}
                  </>
                ) : null}
                {rightPanelTab === "review" ? (
                  <>
                    <StudioActionTooltip label="预览"><button type="button" className="btn btn-ghost studio-icon-action is-active" aria-label="预览" aria-pressed={true}><StudioActionIcon name="preview" /></button></StudioActionTooltip>
                    {canEdit && !viewingHistory ? <StudioActionTooltip label={prdReviewReport.trim() ? "重新评审" : "开始评审"}><button aria-label={prdReviewReport.trim() ? "重新评审" : "开始评审"}
                    type="button"
                    className="btn btn-primary studio-icon-action"
                    disabled={
                      prdReviewBusy ||
                      Boolean(autoSendMessage) ||
                      !((viewingHistory ? viewPrd : prdMode === 'edit' ? prdDraft : prd.content)?.trim() || prototype.content.trim())
                    }
                    onClick={triggerPrdReview}
                  >
                    <StudioActionIcon name="review" />
                  </button></StudioActionTooltip> : null}</>
                ) : null}
              </div>
            </div>

            {rightPanelTab === "requirements" ? (
              requirementsMode === "edit" && canEdit && !viewingHistory ? (
                <TyporaEditor value={requirementsDraft} onChange={setRequirementsDraft} fillHeight hoverOutline disabled={busy} projectId={projectId} />
              ) : <div className="prototype-studio-prd-preview requirements-preview-host">
                {viewingHistory && !viewReady ? (
                  <p className="meta" style={{ padding: 16 }}>
                    正在加载历史快照…
                  </p>
                ) : isPlaceholderDocContent("requirements", viewRequirements || "") ? (
                  <PrdPreviewEmpty message="暂无需求分析内容，点击「继续对话」输入需求并生成需求分析，生成后将在这里展示。" />
                ) : (
                  <MarkdownView
                    hoverOutline
                    documentMarkdown={viewRequirements}
                    onCitationRemove={
                      canEdit && !viewingHistory && !busy
                        ? (next) => {
                            setRequirementsDraft(next);
                            void saveRequirements(next, { keepPreview: true });
                          }
                        : undefined
                    }
                  >
                    {formatDocContentForPreview(
                      "requirements",
                      viewRequirements?.trim() || "（暂无需求分析）",
                    )}
                  </MarkdownView>
                )}
              </div>
            ) : null}

            {rightPanelTab === "review" ? (
              <div className="prototype-studio-prd-preview">
                {prdReviewBusy || Boolean(autoSendMessage) ? (
                  <p className="meta" style={{ padding: 16 }}>
                    正在评审，请稍候…报告生成后会在此处展示。
                  </p>
                ) : null}
                {prdReviewReport.trim() ? (
                  <ReviewReportPreview content={prdReviewReport.trim()}/>
                ) : !prdReviewBusy && !autoSendMessage ? (
                  <PrdPreviewEmpty message="暂无需求评审报告。点击「开始评审」进入评审空间，由三位总监依次评审原型和 PRD；完成评审后，结论和建议将在这里展示。" />
                ) : null}
              </div>
            ) : null}

            {rightPanelTab === "prd" ? (
              prdMode === "edit" && canEdit && !viewingHistory ? (
                <TyporaEditor
                  ref={prdEditorRef}
                  value={prdDraft}
                  onDirty={()=>prdAutosave.touch()}
                  onChange={value=>{setMsg("");prdAutosave.change(value);setPrdDraft(value);}}
                  fillHeight
                  hoverOutline
                  disabled={busy}
                  projectId={projectId}
                />
              ) : (
                <div
                  ref={prdPreviewHostRef}
                  className="prototype-studio-prd-preview prd-preview-host"
                >
                  {prdLoading && !viewingHistory ? (
                    <p className="meta" style={{ padding: 16 }}>
                      正在加载 PRD…
                    </p>
                  ) : viewingHistory && !viewReady ? (
                    <p className="meta" style={{ padding: 16 }}>
                      正在加载历史快照…
                    </p>
                  ) : prdPreviewIsEmpty ? (
                    <PrdPreviewEmpty message={!prdShowFull && activeScope
                      ? `当前影响范围「${activeScope.title}」暂无对应 PRD 章节。可点击「编辑」补充内容，或在左侧「联动设置」绑定已有章节。`
                      : "暂无 PRD 内容。可点击「编辑」直接撰写，或通过对话生成，生成后将在这里展示。"} />
                  ) : (
                    <MarkdownView
                      hoverOutline
                      documentMarkdown={fullPrdText}
                      onMarkdownChange={
                        canEdit && !viewingHistory && !busy
                          ? (next) => {
                              setPrdDraft(next);
                              void persistPrd(next, { keepPreview: true });
                            }
                          : undefined
                      }
                      onCitationRemove={
                        canEdit && !viewingHistory && !busy
                          ? (next) => {
                              setPrdDraft(next);
                              void persistPrd(next, {
                                keepPreview: true,
                                okMsg: "知识库引用已删除",
                              });
                            }
                          : undefined
                      }
                    >
                      {formattedPrdPreview}
                    </MarkdownView>
                  )}
                </div>
              )
            ) : null}

            {chatMounted ? (
              <aside
                className={`studio-prd-chat-host${chatOpen ? " is-open" : ""}`}
                aria-label="继续对话"
                aria-hidden={!chatOpen}
                {...(chatOpen ? {} : { inert: true })}
              >
                <div className="studio-prd-chat-host-body">
                  <ChatSession
                  projectId={projectId}
                  canEdit={canEdit}
                  variant="drawer"
                  defaultInteractionMode="chat"
                  showSidePreview={false}
                  liveDocumentPreview={false}
                  focusScopeId={activeScope?.id || null}
                  focusSurfaceId={activeScopeSurfaceId || null}
                  focusScopeTitle={activeScope?.title || null}
                  preferredThreadId={preferredThreadId}
                  onActiveThreadChange={(threadId) => {
                    if (searchParams.get("threadId") === threadId) return;
                    const next = new URLSearchParams(searchParams);
                    next.set("threadId", threadId);
                    setSearchParams(next, { replace: true });
                  }}
                  autoSendMessage={autoSendMessage}
                  autoSendTemplateId={autoSendTemplateId}
                  autoSendRestoreText={autoSendRestoreText}
                  onAutoSendConsumed={() => {
                    setAutoSendMessage(null);
                    setAutoSendTemplateId(null);
                    setAutoSendRestoreText(null);
                  }}
                  onDocsUpdated={onDocsUpdated}
                  onProgressivePrototypePreview={acceptProgressivePreview}
                  onPrototypeLivePreview={(html) => {
                    if(prototype.content.trim()){setLivePrototypeHtml(null);return;}
                    if (html?.trim()) {
                      livePrototypeBaseRevisionRef.current = Number(
                        prototypeRevisionRef.current || prototype.revision || 0,
                      );
                    }
                    setLivePrototypeHtml(html);
                  }}
                  onPrototypeGeneratingChange={(generating) => {
                    const wasGenerating = prototypeGeneratingRef.current;
                    if (wasGenerating === generating) return;
                    prototypeGeneratingRef.current = generating;
                    setPrototypeGenerating(generating);
                    setProgressivePreview(null);
                    // 开始前不沿用上一轮；结束后也只显示服务端正式稿。
                    setLivePrototypeHtml(null);
                    if (!generating && wasGenerating) {
                      void refreshAuthoritativePrototype();
                    }
                  }}
                  onOpenDoc={(type) => {
                    if (type === "requirements") {
                      setRightPanelTab("requirements");
                      setPrdMode("preview");
                    } else if (type === "prd") {
                      setRightPanelTab("prd");
                      setPrdMode("preview");
                      setPrdShowFull(true);
                    }
                  }}
                  onScopeBindingsSaved={(payload) => {
                    setBindings(
                      (payload.bindings || []) as ScopeBindingOverride[],
                    );
                    if (payload.navOrder) setScopeNavOrder(payload.navOrder);
                    setBindingsRevision(payload.revision || 0);
                    setMsg("影响范围目录已更新");
                  }}
                  onPrdReview={(markdown) => {
                    setPrdReviewReport(markdown);
                    setPrdReviewBusy(false);
                    // 历史对话里的旧评审只缓存正文，不抢默认「PRD」页签
                    if (prdReviewAwaitingRef.current) {
                      prdReviewAwaitingRef.current = false;
                      setRightPanelTab("review");
                      setMsg("需求评审报告已更新");
                    }
                  }}
                  onPrdReviewFinished={() => {
                    setPrdReviewBusy(false);
                    prdReviewAwaitingRef.current = false;
                  }}
                  onOpenPrdReview={() => {
                    setRightPanelTab("review");
                    setPrdMode("preview");
                    setChatOpen(false);
                    setMsg("已打开需求评审预览");
                  }}
                  />
                </div>
              </aside>
            ) : null}
            </>
            )}
          </section>
        </div>
      </div>

      {sourceEdit?<PrototypeSourceEditor html={sourceEdit.html} onClose={()=>setSourceEdit(current=>current===sourceEdit?null:current)} onSave={async html=>{if(projectIdRef.current!==sourceEdit.projectId)throw new Error('需求已切换，请重新打开编辑器');await savePrototypeHtml(sourceEdit.documentId?replaceHtmlDocument(sourceEdit.fullHtml!,sourceEdit.documentId,html):html,{expectedRevision:sourceEdit.revision,expectedProjectId:sourceEdit.projectId});if(projectIdRef.current!==sourceEdit.projectId)return;previewScreenIdRef.current=String(scopeHostScreenId||'');setPreviewScreenId(String(scopeHostScreenId||''));setLivePrototypeHtml(null);prototypePreviewBaseRef.current='';setVisualEditSession(n=>n+1);setMsg('原型源码已保存，预览已刷新');}}/>:null}
      {axureEditableOpen ? <AxureEditableExportDialog prd={fullPrdText} html={displayHtml} title={activeScope?.title || projectName} screenId={previewTargetScreenId} overlayId={scopeOverlayId || undefined} mobile={previewIsMobile} onClose={() => setAxureEditableOpen(false)} /> : null}

      <FigmaExportDialog
        open={figmaExportOpen}
        onClose={() => setFigmaExportOpen(false)}
        projectId={projectId}
        projectName={projectName}
        prototypeHtml={viewPrototype}
        prd={viewPrd}
        requirements={viewRequirements}
      />

      <KnowledgeCiteModal
        open={prdKbCiteOpen}
        projectId={projectId}
        purpose="prd"
        disabled={busy || !canEdit || viewingHistory}
        onClose={() => setPrdKbCiteOpen(false)}
        onCite={(result) => {
          void insertPrdKnowledgeCite(result);
        }}
      />

      <ProjectFilesModal
        open={projectFilesOpen}
        projectId={projectId}
        canEdit={canEdit && !viewingHistory}
        onClose={() => setProjectFilesOpen(false)}
      />

      <ScopeBindingPanel
        open={bindingOpen && !viewingHistory}
        scope={activeScope}
        prd={viewPrd}
        prototypeHtml={viewPrototype}
        canEdit={canEdit}
        busy={bindingBusy}
        existing={existingBinding}
        onClose={() => setBindingOpen(false)}
        onSave={async (b) => {
          await saveScopeBinding(b);
        }}
        onResetAuto={async (id) => {
          await resetScopeBinding(id);
        }}
      />

      <AddPageDialog
        open={addPageOpen && !viewingHistory}
        busy={bindingBusy}
        prototypeHtml={viewPrototype || prototype.content}
        onClose={() => setAddPageOpen(false)}
        onCreate={(input) => void createDocumentPage(input)}
        onCreateScope={(input) => void createManualScope(input)}
      />

      <AddScopeDialog
        open={addScopeOpen && !viewingHistory}
        prototypeHtml={viewPrototype || prototype.content}
        busy={bindingBusy}
        onClose={() => setAddScopeOpen(false)}
        onConfirm={createManualScope}
      />

      <ImageToPrototypeDialog
        open={imageToProtoOpen && !viewingHistory}
        busy={imageToProtoBusy}
        onCancel={imageToProtoProgress.percent<96?()=>imageGenerationAbortRef.current?.abort(new DOMException("用户停止生成","AbortError")):undefined}
        progressPercent={imageToProtoProgress.percent}
        progressLabel={imageToProtoProgress.label}
        logicSteps={imageToProtoLogic.steps}
        logicTitle={imageToProtoLogic.title}
        initialBrief={
          activeScope
            ? String(
                (
                  bindings.find((b) => b.scopeId === activeScope.id) ||
                  bindings.find((b) => b.title === activeScope.title)
                )?.brief || "",
              )
            : ""
        }
        onClose={() => {
          if (!imageToProtoBusy) setImageToProtoOpen(false);
        }}
        onConfirm={(input) => void convertImageToPrototype(input)}
      />

      <GeneratePrdFromPrototypeDialog
        open={prdFromProtoOpen && !viewingHistory}
        projectId={projectId}
        busy={prdFromProtoBusy}
        progressPercent={prdFromProtoProgress.percent}
        progressLabel={prdFromProtoProgress.label}
        logicSteps={prdFromProtoLogic.steps}
        logicTitle={prdFromProtoLogic.title}
        error={error}
        initialBrief={
          activeScope
            ? String(
                (
                  bindings.find((b) => b.scopeId === activeScope.id) ||
                  bindings.find((b) => b.title === activeScope.title)
                )?.brief || "",
              )
            : ""
        }
        onClose={() => {
          if (!prdFromProtoBusy || error) setPrdFromProtoOpen(false);
        }}
        onConfirm={generatePrdFromPrototype}
      />

      <AddScopeDialog
        open={Boolean(editScopeId) && !viewingHistory}
        prototypeHtml={viewPrototype || prototype.content}
        busy={bindingBusy}
        lockKind
        initial={
          editScopeId
            ? (() => {
                const s = scopes.find((x) => x.id === editScopeId);
                if (!s) return null;
                const kind =
                  s.surfaceKind === "modal" || s.surfaceKind === "drawer"
                    ? "modal"
                    : "screen";
                const b =
                  bindings.find((x) => x.scopeId === s.id) ||
                  bindings.find((x) => x.title === s.title);
                return {
                  title: s.title,
                  kind,
                  parentScreenId:
                    b?.parentScreenId || s.parentScreenId || undefined,
                  platform:
                    b?.platform === "mobile" || s.platform === "mobile"
                      ? "mobile"
                      : "web",
                };
              })()
            : null
        }
        onClose={() => setEditScopeId(null)}
        onConfirm={editManualScope}
      />

      <ScopeBlockConfigDialog
        open={Boolean(blockConfigType) && !viewingHistory}
        type={blockConfigType}
        initial={editingBlock}
        busy={bindingBusy}
        actionOptions={listActionBindOptions(
          (() => {
            const optScope = editingBlockScopeId
              ? scopes.find((s) => s.id === editingBlockScopeId) || activeScope
              : activeScope;
            const base =
              editingBlockScopeId && editingBlockScopeId !== activeScope?.id
                ? normalizeBlocks(
                    (
                      bindings.find((b) => b.scopeId === editingBlockScopeId) ||
                      bindings.find(
                        (b) =>
                          b.title ===
                          scopes.find((s) => s.id === editingBlockScopeId)
                            ?.title,
                      )
                    )?.blocks,
                  )
                : draftBlocks;
            return mergeScopeBlocksFromHtml(base, htmlForScopeMerge(optScope));
          })(),
        )}
        parentMenuOptions={listParentMenuOptions(
          draftBlocks,
          editingBlock?.type === "menu" ? editingBlock.id : undefined,
        )}
        platform={
          (() => {
            const s = editingBlockScopeId
              ? scopes.find((x) => x.id === editingBlockScopeId)
              : activeScope;
            if (!s) return "web";
            if (s.platform === "mobile") return "mobile";
            const b =
              bindings.find((x) => x.scopeId === s.id) ||
              bindings.find((x) => x.title === s.title);
            return b?.platform === "mobile" ? "mobile" : "web";
          })()
        }
        seedTitle={
          blockConfigType === "pageTitle" && !editingBlock
            ? activeScope?.title || ""
            : undefined
        }
        requireActionBind={
          (blockConfigType === "modal" || blockConfigType === "detail") &&
          (() => {
            const s = editingBlockScopeId
              ? scopes.find((x) => x.id === editingBlockScopeId)
              : activeScope;
            return (
              s?.surfaceKind !== "modal" && s?.surfaceKind !== "drawer"
            );
          })()
        }
        onClose={closeBlockConfig}
        onConfirm={confirmBlockConfig}
      />

      {scopeMenu ? (
        <div
          className="scope-context-menu"
          style={{ left: scopeMenu.x, top: scopeMenu.y }}
          role="menu"
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <button
            type="button"
            role="menuitem"
            className="scope-context-menu-item"
            onClick={() => {
              const page = bindings.find((item) => item.scopeId === scopeMenu.scopeId);
              setScopeMenu(null);
              if (page && isStudioDocumentPage(page)) {
                void renameDocumentPage(page);
                return;
              }
              setEditScopeId(scopeMenu.scopeId);
            }}
          >
            编辑
          </button>
          <button
            type="button"
            role="menuitem"
            className={`scope-context-menu-item ${
              studioPages.findIndex((x) => x.id === scopeMenu.scopeId) <= 0
                ? "is-disabled"
                : ""
            }`}
            disabled={
              bindingBusy ||
              studioPages.findIndex((x) => x.id === scopeMenu.scopeId) <= 0
            }
            onClick={() => {
              const id = scopeMenu.scopeId;
              setScopeMenu(null);
              void moveScopeById(id, -1);
            }}
          >
            上移
          </button>
          <button
            type="button"
            role="menuitem"
            className={`scope-context-menu-item ${
              (() => {
                const i = studioPages.findIndex((x) => x.id === scopeMenu.scopeId);
                return i < 0 || i >= studioPages.length - 1;
              })()
                ? "is-disabled"
                : ""
            }`}
            disabled={
              bindingBusy ||
              (() => {
                const i = studioPages.findIndex((x) => x.id === scopeMenu.scopeId);
                return i < 0 || i >= studioPages.length - 1;
              })()
            }
            onClick={() => {
              const id = scopeMenu.scopeId;
              setScopeMenu(null);
              void moveScopeById(id, 1);
            }}
          >
            下移
          </button>
          <button
            type="button"
            role="menuitem"
            className="scope-context-menu-item is-danger"
            title="删除此页面"
            onClick={() => {
              const id = scopeMenu.scopeId;
              setScopeMenu(null);
              const documentPage = bindings.find(
                (item) => item.scopeId === id && isStudioDocumentPage(item),
              );
              if (documentPage) {
                void deleteDocumentPage(documentPage);
                return;
              }
              const s = scopes.find((x) => x.id === id);
              if (s) void deleteScope(s);
            }}
          >
            删除
          </button>
        </div>
      ) : null}

      {blockMenu ? (
        <div
          className="scope-context-menu"
          style={{ left: blockMenu.x, top: blockMenu.y }}
          role="menu"
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <button
            type="button"
            role="menuitem"
            className="scope-context-menu-item"
            onClick={() =>
              openEditBlock(blockMenu.blockId, blockMenu.blockType)
            }
          >
            编辑
          </button>
          <button
            type="button"
            role="menuitem"
            className="scope-context-menu-item is-danger"
            disabled={
              Boolean(parseDetailShellBlockId(blockMenu.blockId)) ||
              blockMenu.blockType === "pageTitle" ||
              blockMenu.blockType === "back"
            }
            title={
              parseDetailShellBlockId(blockMenu.blockId) ||
              blockMenu.blockType === "pageTitle" ||
              blockMenu.blockType === "back"
                ? "顶栏返回/标题不能删，可点编辑改名称"
                : undefined
            }
            onClick={() => void deleteBuilderBlock(blockMenu.blockId)}
          >
            删除
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ScopeDragIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden>
      <circle cx="5.5" cy="4" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="4" r="1.1" fill="currentColor" />
      <circle cx="5.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="5.5" cy="12" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="12" r="1.1" fill="currentColor" />
    </svg>
  );
}

function PageListActionIcon({ name }: { name: "collapse" | "expand" | "add" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "add" ? <path d="M12 5v14M5 12h14" /> : null}
      {name === "collapse" ? (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M9 4v16M14 9l-3 3 3 3" />
        </>
      ) : null}
      {name === "expand" ? (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M9 4v16M12 9l3 3-3 3" />
        </>
      ) : null}
    </svg>
  );
}
