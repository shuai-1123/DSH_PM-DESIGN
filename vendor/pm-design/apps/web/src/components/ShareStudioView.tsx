import {readHtmlDocuments} from '../../../shared/prototypeHtmlDocuments';
import {inspectLegacyPrototypeDirectory} from '../../../shared/legacyPrototypeDirectory';
import {resolvePrototypeAuthoringMode} from '../prototypeAuthoringMode';
import {ShareToolbarIcon} from './ShareToolbarIcon';
import './ShareToolbarIcon.css';
import {BoardPage} from '../board/BoardPage';
import {useSharePreviewImages} from '../sharePreviewImages';
import {preparePrototypePreviewHtml} from '../prototypePreviewPreparation';
import {fullscreenElement,requestCompatibleFullscreen,exitCompatibleFullscreen} from '../fullscreenCompatibility';
import {stripPrdChangeLog} from "../prdChangeLog";
import {
  useEffect,
  useRef,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  buildImpactScopes,
  extractScopePrototypeHtml,
  resolvePrimaryScreenSurfaceId,
  type ImpactScope,
  type PrototypeSurfaceKind,
  type ScopeBindingOverride,
  type ScopeLinkStatus,
} from "../impactScope";
import type { ShareScopeSnapshot } from "../shareRemote";
import {
  rewriteAttachmentUrlsForShare,
  resolveShareProjectFiles,
  absolutizeMarkdownImageUrls,
  type ProjectFileMeta,
} from "../markdownImages";
import { repairPmKbCiteFences } from "../mdFences";
import { detectSurfacePlatform } from "../scopeBuilder";
import { isPlaceholderDocContent } from "../docPlaceholder";
import { isStudioDocumentPage, type StudioPageKind } from "../studioPages";
import { PanelSplitHandle } from "./PanelSplitHandle";
import { MarkdownView } from "./MarkdownView";
import { PrdPreviewEmpty } from "./PrdPreviewEmpty";
import { FlowchartEditorDialog } from "../flowchart/FlowchartEditorDialog";
import { MindmapEditorDialog } from "../mindmap/MindmapEditorDialog";
import { downloadPrototypeLongScreenshot } from "../prototypeLongScreenshot";
import { ScaledPrototypeFrame } from "./ScaledPrototypeFrame";

export type ShareProjectFile = ProjectFileMeta;

const EMPTY_SHARE_FILES: ShareProjectFile[] = [];

type DocState = { content: string; revision?: number };

export type ShareStudioDocs = {
  requirements: DocState;
  prd: DocState;
  prototype: DocState;
};

type Props = {
  headerActions?: ReactNode;
  mobileHeaderActions?: (scopePicker:ReactNode)=>ReactNode;
  projectName: string;
  documents: ShareStudioDocs;
  bindings?: ScopeBindingOverride[];
  /** 影响范围目录自定义顺序 */
  navOrder?: string[];
  /**
   * 分享快照里冻结的影响范围（优先使用，与工作室上传时一致）。
   * 本机 live 分享若无此字段，则按文档实时重算。
   */
  scopes?: ShareScopeSnapshot[];
  /**
   * 当前分享 token。有值时会把文档里残留的 /api/projects/.../attachments
   * 改写成 /api/share/:token/attachments，避免远程主机未改写时只显示 image.png。
   */
  shareToken?: string;
  passwordProtected?: boolean;
  allowDownloads?: boolean;
  /** 需求附件（点击「附件」下载） */
  projectFiles?: ShareProjectFile[];
  /** 独立服务器查看页的同源附件下载。 */
  onDownloadProjectFile?: (file: ShareProjectFile) => Promise<void>;
};

const SHARE_PROTO_RATIO_KEY = "pm-design-share-proto-ratio";
const DEFAULT_PROTO_RATIO = 0.5;
const PROTO_RATIO_MIN = 0.25;
const PROTO_RATIO_MAX = 0.75;


function readStoredRatio() {
  try {
    const raw = localStorage.getItem(SHARE_PROTO_RATIO_KEY);
    if (raw == null) return DEFAULT_PROTO_RATIO;
    const n = Number(raw);
    return Number.isFinite(n) ? n : DEFAULT_PROTO_RATIO;
  } catch {
    return DEFAULT_PROTO_RATIO;
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function asSurfaceKind(v: unknown): PrototypeSurfaceKind | undefined {
  return v === "screen" || v === "modal" || v === "drawer" ? v : undefined;
}

function asLinkStatus(v: unknown): ScopeLinkStatus | undefined {
  return v === "ok" ||
    v === "prd_missing" ||
    v === "proto_missing" ||
    v === "both_missing" ||
    v === "stale"
    ? v
    : undefined;
}

/**
 * 有快照 scopes 时：以快照的条目与顺序为准（与上传瞬间工作室一致），
 * 再用实时重算结果补全缺失字段；无快照时退回重算。
 */
function resolveShareScopes(
  snapshotScopes: ShareScopeSnapshot[] | undefined,
  documents: ShareStudioDocs,
  bindings: ScopeBindingOverride[],
  navOrder: string[],
): ImpactScope[] {
  const rebuilt = buildImpactScopes(
    documents.requirements.content || "",
    documents.prd.content || "",
    documents.prototype.content || "",
    bindings,
    navOrder,
  );
  const legacyDirectory=inspectLegacyPrototypeDirectory(documents.prototype.content||'',bindings);
  for(const scope of rebuilt){const binding=bindings.find(b=>b.scopeId===scope.id);if(binding?.surfaceId&&legacyDirectory.primaryIds.has(binding.surfaceId)){scope.screenId=binding.surfaceId;scope.overlayId=undefined;scope.parentScreenId=undefined;scope.surfaceKind='screen';}}
  const source = documents.prototype.content || "";
  const indexedIds = new Set(readHtmlDocuments(source)?.flatMap(document =>
    [document.surfaceId, ...(document.aliases || [])]) || []);
  for (const scope of rebuilt) {
    const binding = bindings.find(item => item.scopeId === scope.id);
    if (binding?.surfaceId && (!binding.surfaceKind || binding.surfaceKind === "screen") && indexedIds.has(binding.surfaceId)) {
      scope.screenId = binding.surfaceId;
      scope.platform = binding.platform || detectSurfacePlatform(source, binding.surfaceId) || scope.platform;
    }
  }
  if (!snapshotScopes?.length) return rebuilt;
  const byId = new Map(rebuilt.map((s) => [s.id, s]));
  const out: ImpactScope[] = [];
  for (const snap of snapshotScopes) {
    const id = String(snap.id || "").trim();
    const title = String(snap.title || "").trim();
    if (!id && !title) continue;
    const hit = (id && byId.get(id)) || undefined;
    const scopeId = id || hit?.id || title;
    const bound=bindings.find(b=>b.scopeId===scopeId);
    const exactPrimaryId=bound?.surfaceId && (legacyDirectory.primaryIds.has(bound.surfaceId) || ((!bound.surfaceKind || bound.surfaceKind === 'screen') && indexedIds.has(bound.surfaceId))) ? bound.surfaceId : undefined;
    out.push({
      id: scopeId,
      title: title || hit?.title || scopeId,
      // 章节正文优先用按全文重算的结果（含完整知识库引用），
      // 旧快照里的 prdMarkdown 常在引用内部标题处被截断。
      prdMarkdown: hit?.prdMarkdown || snap.prdMarkdown || "",
      screenId: exactPrimaryId || resolvePrimaryScreenSurfaceId(
        documents.prototype.content || "",
        {
          surfaceId: snap.screenId || hit?.screenId,
          title: title || hit?.title,
          surfaceKind: exactPrimaryId ? 'screen' : asSurfaceKind(snap.surfaceKind) || hit?.surfaceKind,
        },
      ) || snap.screenId || hit?.screenId,
      overlayId: exactPrimaryId ? undefined : snap.overlayId || hit?.overlayId,
      surfaceKind: exactPrimaryId ? 'screen' : asSurfaceKind(snap.surfaceKind) || hit?.surfaceKind,
      parentScreenId: exactPrimaryId ? undefined : snap.parentScreenId || hit?.parentScreenId,
      bindingMode:
        snap.bindingMode === "manual" || snap.bindingMode === "auto"
          ? snap.bindingMode
          : hit?.bindingMode,
      isManualScope:
        typeof snap.isManualScope === "boolean"
          ? snap.isManualScope
          : hit?.isManualScope,
      platform:
        (exactPrimaryId && (bound?.platform || detectSurfacePlatform(source, exactPrimaryId))) ||
        (snap.platform === "web" || snap.platform === "mobile" ? snap.platform : hit?.platform ?? null),
      linkStatus: asLinkStatus(snap.linkStatus) || hit?.linkStatus || "ok",
      matchedPrdTitle: hit?.matchedPrdTitle,
      requirementsMarkdown: hit?.requirementsMarkdown,
    });
  }
  return out.length ? out : rebuilt;
}

type ShareDocumentPage = {
  kind: "document";
  id: string;
  title: string;
  pageKind: StudioPageKind;
  binding: ScopeBindingOverride;
};

type ShareScopePage = {
  kind: "scope";
  id: string;
  title: string;
  scope: ImpactScope;
};

type SharePage = ShareDocumentPage | ShareScopePage;

const DOCUMENT_KIND_LABEL: Record<StudioPageKind, string> = {
  background: "背景",
  flowchart: "流程",
  mindmap: "导图",
  board: "画板",
};

function isBlankShareBackground(content: string): boolean {
  if (isPlaceholderDocContent("requirements", content)) return true;
  return !content.replace(/^#{1,6}\s+.*$/gm, "").trim();
}

/** 分享页目录和左侧工作室一样：需求背景、流程图、思维导图排在影响范围旁边 */
function buildSharePages(
  scopes: ImpactScope[],
  bindings: ScopeBindingOverride[],
  navOrder: string[],
): SharePage[] {
  const documents: ShareDocumentPage[] = bindings.filter(isStudioDocumentPage).map((binding) => ({
    kind: "document",
    id: binding.scopeId,
    title: String(binding.title || "").trim() || "未命名页面",
    pageKind: binding.pageKind as StudioPageKind,
    binding,
  }));
  const scopePages: ShareScopePage[] = scopes.map((scope) => ({
    kind: "scope",
    id: scope.id,
    title: scope.title,
    scope,
  }));
  const byId = new Map<string, SharePage>();
  for (const page of [...documents, ...scopePages]) byId.set(page.id, page);
  const ordered: SharePage[] = [];
  const seen = new Set<string>();
  for (const id of navOrder) {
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
}

function shareDocumentTitle(page: ShareDocumentPage) {
  if (page.pageKind === "board") return page.title || "画板";
  if (page.pageKind === "mindmap") return "思维导图";
  if (page.pageKind === "flowchart") return page.title || "流程图";
  return page.title || "需求背景";
}

function ShareDocumentPreview({
  page,
  requirements,
}: {
  page: ShareDocumentPage;
  requirements: string;
}) {
  const binding = page.binding;
  let body: ReactNode;
  if (binding.pageKind === "board") {
    body = <BoardPage source={binding.pageContent||""}/>;
  } else if (binding.pageKind === "flowchart") {
    body = (
      <FlowchartEditorDialog
        key={page.id}
        embedded
        open
        canEdit={false}
        source={binding.pageContent || ""}
        title={page.title || "流程图"}
        onClose={() => undefined}
        onSave={() => undefined}
      />
    );
  } else if (binding.pageKind === "mindmap") {
    body = (
      <MindmapEditorDialog
        key={page.id}
        embedded
        open
        canEdit={false}
        title="思维导图"
        source={binding.pageContent || ""}
        onClose={() => undefined}
        onSave={() => undefined}
      />
    );
  } else {
    const source =
      binding.assetKey === "requirements" ? requirements : binding.pageContent || "";
    body = (
      <div className="prototype-studio-prd-preview">
        {isBlankShareBackground(source) ? (
          <PrdPreviewEmpty message="暂无需求背景。" />
        ) : (
          <MarkdownView hoverOutline flowchartReadonly>
            {source}
          </MarkdownView>
        )}
      </div>
    );
  }
  return (
    <div className="studio-background-page">
      <div className="studio-background-toolbar">
        <strong>{shareDocumentTitle(page)}</strong>
      </div>
      <div className="share-document-body">{body}</div>
    </div>
  );
}

/** 去掉流程图代码块，正文单独渲染，避免依赖 Markdown 代码高亮路径 */
function stripPmFlowFences(md: string): string {
  return String(md || "")
    .replace(/```\s*pm-flow[^\n]*\r?\n[\s\S]*?```/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function safeDownloadBaseName(name: string) {
  const raw = String(name || "")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .slice(0, 80);
  return raw || "PRD";
}

/** 浏览器下载 Markdown 文件 */
function downloadMarkdownFile(filename: string, content: string) {
  const base = safeDownloadBaseName(filename.replace(/\.md$/i, ""));
  const blob = new Blob([content || ""], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${base}.md`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const DOWNLOAD_SCOPE_ALL = "__all__";

function isEmptyScopePrd(md: string) {
  const t = String(md || "").trim();
  return isPlaceholderDocContent("prd", t);
}

/** 按选中影响范围拼装待下载的 PRD Markdown */
export function composePrdMarkdownForDownload(
  fullPrd: string,
  scopes: ImpactScope[],
  selectedIds: string[],
): string {
  const ids = selectedIds.filter(Boolean);
  if (!ids.length || ids.includes(DOWNLOAD_SCOPE_ALL)) {
    return stripPrdChangeLog(String(fullPrd || "")).trim();
  }
  const picked = new Set(ids);
  const parts: string[] = [];
  for (const s of scopes) {
    if (!picked.has(s.id)) continue;
    const md = stripPrdChangeLog(String(s.prdMarkdown || "")).trim();
    if (isEmptyScopePrd(md)) continue;
    parts.push(md);
  }
  const body = parts.join("\n\n").trim();
  return body;
}

function formatFileSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** 分享页下载必须走当前域名相对路径，不能拼工作台云端 apiUrl */
async function downloadShareAttachment(
  shareToken: string,
  file: ShareProjectFile,
): Promise<void> {
  if (!shareToken || !file.id) return;
  const href = `/api/share/${encodeURIComponent(shareToken)}/attachments/${encodeURIComponent(file.id)}/file?download=1`;
  try {
    const res = await fetch(href, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`下载失败（${res.status}）`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.filename || "attachment";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch {
    // 回退：新标签打开，由浏览器处理 Content-Disposition
    window.open(href, "_blank", "noopener");
  }
}

/**
 * 与「左原型右 PRD」工作室同结构的只读分享视图。
 * 本机 SharePage 与远程分享主机共用，保证交互一致。
 */
export function ShareStudioView({
  headerActions,
  mobileHeaderActions,
  projectName,
  documents,
  bindings = [],
  navOrder = [],
  scopes: snapshotScopes,
  shareToken = "",
  passwordProtected = false,
  allowDownloads = true,
  projectFiles: projectFilesProp,
  onDownloadProjectFile,
}: Props) {
  // 注意：不能写 projectFiles = []，否则每次渲染都是新数组，会反复取消附件回退加载
  const projectFiles = projectFilesProp?.length
    ? projectFilesProp
    : EMPTY_SHARE_FILES;
  const [activeScopeId, setActiveScopeId] = useState("");
  const [protoRatio, setProtoRatio] = useState(readStoredRatio);
  /** 与工作室一致：章节预览 / 显示全文 */
  const [prdShowFull, setPrdShowFull] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [filesMsg, setFilesMsg] = useState("");
  const [prdDownloading, setPrdDownloading] = useState(false);
  const [prdDownloadOpen, setPrdDownloadOpen] = useState(false);
  /** 下载 PRD：含「全部」或多选影响范围 id */
  const [prdDownloadScopeIds, setPrdDownloadScopeIds] = useState<string[]>([
    DOWNLOAD_SCOPE_ALL,
  ]);
  const [prdDownloadMsg, setPrdDownloadMsg] = useState("");
  const [copyHtmlMsg, setCopyHtmlMsg] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [prototypeFullscreen, setPrototypeFullscreen] = useState(false);
  const [fallbackFullscreen,setFallbackFullscreen]=useState(false);
  const prototypePaneRef = useRef<HTMLElement>(null);
  const captureLock = useRef(false);
  const [resolvedFiles, setResolvedFiles] =
    useState<ShareProjectFile[]>(EMPTY_SHARE_FILES);
  /** 窄屏：原型 / PRD 用顶部切换，避免左右挤成一条缝 */
  const [isNarrow, setIsNarrow] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    try {
      return window.matchMedia("(max-width: 960px)").matches;
    } catch {
      return false;
    }
  });
  const [mobilePane, setMobilePane] = useState<"proto" | "prd">("proto");

  const viewDocuments = useMemo(() => {
    if (!shareToken) return documents;
    return {
      requirements: {
        ...documents.requirements,
        content: rewriteAttachmentUrlsForShare(
          documents.requirements.content || "",
          shareToken,
        ),
      },
      prd: {
        ...documents.prd,
        content: rewriteAttachmentUrlsForShare(
          documents.prd.content || "",
          shareToken,
        ),
      },
      prototype: {
        ...documents.prototype,
        content: rewriteAttachmentUrlsForShare(
          documents.prototype.content || "",
          shareToken,
        ),
      },
    };
  }, [documents, shareToken]);

  const legacyDirectory=useMemo(()=>inspectLegacyPrototypeDirectory(viewDocuments.prototype.content||'',bindings),[viewDocuments.prototype.content,bindings]);

  const viewBindings = useMemo(() => {
    if (!shareToken) return bindings;
    return bindings.map((binding) => ({
      ...binding,
      pageContent: binding.pageContent
        ? rewriteAttachmentUrlsForShare(binding.pageContent, shareToken)
        : binding.pageContent,
    }));
  }, [bindings, shareToken]);

  const viewSnapshotScopes = useMemo(() => {
    if (!shareToken || !snapshotScopes?.length) return snapshotScopes;
    return snapshotScopes.map((s) => ({
      ...s,
      prdMarkdown: rewriteAttachmentUrlsForShare(
        s.prdMarkdown || "",
        shareToken,
      ),
    }));
  }, [snapshotScopes, shareToken]);

  useEffect(() => {
    let cancelled = false;
    if(!allowDownloads){setResolvedFiles(EMPTY_SHARE_FILES);return;}
    if (projectFiles.length) {
      setResolvedFiles(projectFiles);
      return;
    }
    setResolvedFiles(EMPTY_SHARE_FILES);
    if (!shareToken) return;
    // 旧分享主机 GET 不返回 projectFiles：从快照内元数据附件回退
    void resolveShareProjectFiles(shareToken, []).then((list) => {
      if (!cancelled && list.length) setResolvedFiles(list);
    });
    return () => {
      cancelled = true;
    };
  }, [projectFiles, shareToken,allowDownloads]);

  useEffect(() => {
    try {
      localStorage.setItem(SHARE_PROTO_RATIO_KEY, String(protoRatio));
    } catch {
      /* ignore */
    }
  }, [protoRatio]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 960px)");
    const apply = () => setIsNarrow(Boolean(mq.matches));
    apply();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
    mq.addListener(apply);
    return () => mq.removeListener(apply);
  }, []);

  useEffect(() => {
    const syncFullscreenState = () => {
      const element = fullscreenElement(document);
      setPrototypeFullscreen(fallbackFullscreen || Boolean(element && prototypePaneRef.current?.contains(element)));
    };
    syncFullscreenState();
    document.addEventListener("fullscreenchange", syncFullscreenState);
    document.addEventListener("webkitfullscreenchange", syncFullscreenState);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreenState);
      document.removeEventListener("webkitfullscreenchange", syncFullscreenState);
    };
  }, [fallbackFullscreen]);
  useEffect(()=>{
    if(!fallbackFullscreen)return;
    const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    const exit=(event:KeyboardEvent)=>{if(event.key==='Escape')setFallbackFullscreen(false);};
    document.addEventListener('keydown',exit);
    return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',exit);};
  },[fallbackFullscreen]);

  const scopes = useMemo(
    () =>
      resolveShareScopes(
        viewSnapshotScopes,
        viewDocuments,
        viewBindings,
        navOrder,
      ),
    [viewSnapshotScopes, viewDocuments, viewBindings, navOrder],
  );

  const pages = useMemo(
    () => buildSharePages(scopes, viewBindings, navOrder).filter(page=>page.kind!=='scope'||!legacyDirectory.internalScopes.has(page.scope.id)),
    [scopes, viewBindings, navOrder,legacyDirectory],
  );

  useEffect(() => {
    if (!pages.length) {
      setActiveScopeId("");
      return;
    }
    if (!pages.some((page) => page.id === activeScopeId)) {
      setActiveScopeId(pages[0].id);
    }
  }, [pages, activeScopeId]);

  const activePage = pages.find((page) => page.id === activeScopeId) || pages[0] || null;
  const activeDocument = activePage?.kind === "document" ? activePage : null;
  const activeScope = activePage?.kind === "scope" ? activePage.scope : null;

  /** 与工作室一致：移动端影响范围用 375 手机壳，避免小程序被当成宽屏 Web 拉扁 */
  const previewIsMobile = useMemo(() => {

    const binding = bindings.find(
      (b) =>
        b.scopeId === activeScope?.id ||
        (activeScope?.title && b.title === activeScope.title),
    );
    const configured=binding?.platform||activeScope?.platform;
    if(configured==='web'||configured==='mobile')return configured==='mobile';
    const sid =
      activeScope?.surfaceKind === "modal" ||
      activeScope?.surfaceKind === "drawer"
        ? activeScope.parentScreenId || activeScope.screenId
        : resolvePrimaryScreenSurfaceId(viewDocuments.prototype.content || "", {
            surfaceId: activeScope?.screenId || binding?.surfaceId,
            title: activeScope?.title || binding?.title,
            surfaceKind: activeScope?.surfaceKind || binding?.surfaceKind,
          }) ||
          activeScope?.screenId ||
          binding?.surfaceId ||
          "";
    if (
      sid &&
      detectSurfacePlatform(viewDocuments.prototype.content || "", sid) ===
        "mobile"
    ) {
      return true;
    }
    return false;
  }, [activeScope, bindings, viewDocuments.prototype.content]);

  const legacyUnavailable=Boolean(activeScope&&(legacyDirectory.missingScopes.has(activeScope.id)||legacyDirectory.ambiguousScopes.has(activeScope.id)));
  const previewBinding=bindings.find(b=>b.scopeId===activeScope?.id||Boolean(b.surfaceId&&b.surfaceId===(activeScope?.screenId||activeScope?.overlayId)));
  const previewUsesAuthorStyles=useMemo(()=>resolvePrototypeAuthoringMode(viewDocuments.prototype.content,previewBinding?.prototypeMode,activeScope?.screenId||activeScope?.overlayId||'unresolved')!=='manual',[viewDocuments.prototype.content,previewBinding?.prototypeMode,activeScope?.screenId,activeScope?.overlayId]);
  const displayHtml = useMemo(() => {
    if (!viewDocuments.prototype.content) return "";
    return preparePrototypePreviewHtml(viewDocuments.prototype.content, !previewUsesAuthorStyles);
  }, [viewDocuments.prototype.content,previewUsesAuthorStyles]);

  const imageReadyHtml=useSharePreviewImages(displayHtml,passwordProtected?shareToken:undefined);

  const fullPrd = useMemo(()=>stripPrdChangeLog(viewDocuments.prd.content || ""),[viewDocuments.prd.content]);

  /** 章节正文（不含流程图代码块）；全文模式展示完整 PRD（含流程图） */
  const displayPrd = useMemo(() => {
    if (prdShowFull) {
      return fullPrd.trim();
    }
    const section = activeScope ? activeScope.prdMarkdown : fullPrd;
    const repaired = repairPmKbCiteFences(section, fullPrd);
    return stripPmFlowFences(stripPrdChangeLog(repaired)).trim();
  }, [prdShowFull, activeScope?.prdMarkdown, fullPrd]);

  const bodyStyle = isNarrow
    ? undefined
    : ({
        gridTemplateColumns: activeDocument
          ? "224px minmax(0, 1fr)"
          : `224px minmax(0, ${protoRatio}fr) 6px minmax(0, ${
              1 - protoRatio
            }fr)`,
      } as CSSProperties);

  function selectScope(scopeId: string) {
    setActiveScopeId(scopeId);
    setPrdShowFull(false);
  }

  function selectPreviewPage(surfaceId:string){
    if(activeScope?.screenId===surfaceId||activeScope?.overlayId===surfaceId)return;
    const matches=pages.filter(page=>page.kind==='scope'&&
      ((page.scope.surfaceKind==='screen'&&page.scope.screenId===surfaceId)||page.scope.overlayId===surfaceId));
    // A native menu cannot disambiguate two directory entries sharing an ID.
    if(matches.length===1)selectScope(matches[0].id);
  }

  async function togglePrototypeFullscreen() {
    const pane = prototypePaneRef.current;
    if (!pane) return;
    const prototypeFrame = pane.querySelector("iframe");
    if (!prototypeFrame) {
      setCopyHtmlMsg("原型尚未加载完成");
      window.setTimeout(() => setCopyHtmlMsg(""), 2500);
      return;
    }
    try {
      if(fallbackFullscreen){setFallbackFullscreen(false);return;}
      const current=fullscreenElement(document);
      if(current&&pane.contains(current))await exitCompatibleFullscreen(document);
      else{
        if(current)await exitCompatibleFullscreen(document);
        try{if(!await requestCompatibleFullscreen(prototypeFrame))setFallbackFullscreen(true);}
        catch{setFallbackFullscreen(true);}
      }
    } catch {
      setCopyHtmlMsg("当前浏览器不支持全屏查看");
      window.setTimeout(() => setCopyHtmlMsg(""), 2500);
    }
  }

  function openPrdDownloadDialog() {
    if (!fullPrd.trim() || prdDownloading) return;
    setPrdDownloadScopeIds([DOWNLOAD_SCOPE_ALL]);
    setPrdDownloadMsg("");
    setPrdDownloadOpen(true);
  }

  function togglePrdDownloadScope(id: string) {
    setPrdDownloadScopeIds((prev) => {
      if (id === DOWNLOAD_SCOPE_ALL) {
        return [DOWNLOAD_SCOPE_ALL];
      }
      const withoutAll = prev.filter((x) => x !== DOWNLOAD_SCOPE_ALL);
      if (withoutAll.includes(id)) {
        const next = withoutAll.filter((x) => x !== id);
        return next.length ? next : [DOWNLOAD_SCOPE_ALL];
      }
      return [...withoutAll, id];
    });
  }

  async function confirmDownloadPrd() {
    if (prdDownloading) return;
    setPrdDownloadMsg("");
    const md = composePrdMarkdownForDownload(
      fullPrd,
      scopes,
      prdDownloadScopeIds,
    );
    if (!md.trim()) {
      setPrdDownloadMsg("所选影响范围暂无 PRD 内容，请改选「全部」或其它范围。");
      return;
    }
    setPrdDownloading(true);
    try {
      const content = absolutizeMarkdownImageUrls(md, {
        origin:
          typeof window !== "undefined" ? window.location.origin : undefined,
        shareToken,
      });
      const allSelected =
        prdDownloadScopeIds.includes(DOWNLOAD_SCOPE_ALL) ||
        (scopes.length > 0 &&
          prdDownloadScopeIds.length >= scopes.length &&
          scopes.every((s) => prdDownloadScopeIds.includes(s.id)));
      let suffix = "";
      if (!allSelected && prdDownloadScopeIds.length === 1) {
        const hit = scopes.find((s) => s.id === prdDownloadScopeIds[0]);
        if (hit?.title) suffix = `-${hit.title}`;
      } else if (!allSelected) {
        suffix = `-部分${prdDownloadScopeIds.length}项`;
      }
      downloadMarkdownFile(`${projectName}-PRD${suffix}`, content);
      setPrdDownloadOpen(false);
    } catch (err) {
      console.warn("[downloadPrd] 处理图片链接失败，改为原文下载", err);
      downloadMarkdownFile(`${projectName}-PRD`, md);
      setPrdDownloadOpen(false);
    } finally {
      setPrdDownloading(false);
    }
  }

  async function copyCurrentScopeHtml() {
    const html = extractScopePrototypeHtml(
      viewDocuments.prototype.content || "",
      activeScope,
    );
    if (!html.trim()) {
      setCopyHtmlMsg("当前影响范围暂无原型 HTML");
      window.setTimeout(() => setCopyHtmlMsg(""), 2500);
      return;
    }
    try {
      await navigator.clipboard.writeText(html);
      setCopyHtmlMsg("已复制");
      window.setTimeout(() => setCopyHtmlMsg(""), 2000);
    } catch {
      setCopyHtmlMsg("复制失败，请检查浏览器权限");
      window.setTimeout(() => setCopyHtmlMsg(""), 2500);
    }
  }

  function onShareFilesClick() {
    if(!allowDownloads)return;
    setFilesMsg("");
    setFilesOpen(true);
    // 弹窗打开时若清单仍空，再拉一次（避免首屏请求被取消）
    if (!resolvedFiles.length && shareToken) {
      void resolveShareProjectFiles(shareToken, []).then((list) => {
        if (list.length) setResolvedFiles(list);
        else setFilesMsg("未找到附件清单。请确认已重新分享上传，或稍后重试。");
      });
    }
  }

  async function onDownloadFile(file: ShareProjectFile) {
    if(!allowDownloads)return;
    if(onDownloadProjectFile){try{await onDownloadProjectFile(file);setFilesMsg(`已开始下载「${file.filename}」`);}catch(error){setFilesMsg(error instanceof Error?error.message:"附件下载失败");}return;}
    if (!shareToken) {
      setFilesMsg("分享链接无效，无法下载");
      return;
    }
    setFilesMsg(`正在下载「${file.filename}」…`);
    await downloadShareAttachment(shareToken, file);
    setFilesMsg(`已开始下载「${file.filename}」`);
  }

  const visibleFiles = resolvedFiles;
  const scopePicker = isNarrow ? (
            <label className="share-scope-picker">
              <select
                aria-label="切换页面"
                value={activePage?.id || ""}
                disabled={capturing || !pages.length}
                onChange={(event) => selectScope(event.target.value)}
              >
                {pages.length ? pages.map((page) => (
                  <option key={page.id} value={page.id}>
                    {page.title}
                  </option>
                )) : <option value="">暂无页面</option>}
              </select>
            </label>
          ) : null;

  return (
    <div className={`share-page${isNarrow ? " is-narrow" : ""}`}>
      <header className="share-page-topbar">
        <div className="share-page-brand">
          <span className="od-project-name">{projectName}</span>
        </div>
        <div className="share-page-view-actions">
          {isNarrow && mobileHeaderActions ? mobileHeaderActions(scopePicker) : <>{scopePicker}{headerActions}</>}
        </div>
      </header>

      <div className="prototype-studio share-page-studio">
        <div className="prototype-studio-shell share-page-shell">
          {isNarrow && !activeDocument ? (
            <div className="share-mobile-tabs" role="tablist" aria-label="内容切换">
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "proto"}
                className={`share-mobile-tab${
                  mobilePane === "proto" ? " is-active" : ""
                }`}
                onClick={() => setMobilePane("proto")}
              >
                原型
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "prd"}
                className={`share-mobile-tab${
                  mobilePane === "prd" ? " is-active" : ""
                }`}
                onClick={() => setMobilePane("prd")}
              >
                PRD
              </button>
            </div>
          ) : null}

          <div
            className={`prototype-studio-body share-page-body${
              activeDocument ? " is-share-document" : ""
            }${isNarrow ? ` is-mobile-pane-${mobilePane}` : ""}`}
            style={bodyStyle}
          >
            {!isNarrow ? (
              <aside className="share-scope-sidebar" aria-label="页面">
                <div className="share-scope-sidebar-head">
                  <strong>页面</strong>
                </div>
                <nav className="share-scope-list">
                  {pages.length ? pages.map((page) => {
                    const selected = page.id === activePage?.id;
                    return (
                      <button
                        type="button"
                        key={page.id}
                        className={`share-scope-item${selected ? " is-active" : ""}`}
                        aria-current={selected ? "page" : undefined}
                        onClick={() => selectScope(page.id)}
                      >
                        <span className="share-scope-item-title">{page.title}</span>
                        <span className="share-scope-item-meta">
                          {page.kind === "document"
                            ? DOCUMENT_KIND_LABEL[page.pageKind]
                            : page.scope.platform === "mobile"
                              ? "移动端"
                              : page.scope.platform === "web"
                                ? "Web端"
                                : "未指定端"}
                          {page.kind === "scope" && page.scope.linkStatus === "ok" ? <em>已联动</em> : null}
                        </span>
                      </button>
                    );
                  }) : (
                    <span className="share-scope-empty">暂无页面</span>
                  )}
                </nav>
              </aside>
            ) : null}

            <section className={`prototype-studio-left panel${capturing ? " is-capturing" : ""}${fallbackFullscreen ? " is-fallback-fullscreen" : ""}`} ref={prototypePaneRef}>
              <div className="prototype-pane-head">
                <div className="prototype-pane-head-left">
                  <h2>原型</h2>
                  {activeScope ? (
                    <span className="meta">{activeScope.title}</span>
                  ) : null}
                </div>
                <div className="prototype-pane-head-actions">
                  {copyHtmlMsg ? (
                    <span className="meta share-copy-html-msg" role="status">{copyHtmlMsg}</span>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost share-icon-action"
                    disabled={capturing || !activeScope || !viewDocuments.prototype.content || legacyUnavailable}
                    aria-label={capturing ? "截图中" : "一键截图"}
                    aria-busy={capturing}
                    title="一键截图：滚动截取当前原型页面的完整内容并下载 PNG"
                    onClick={async () => {
                      if (captureLock.current) return;
                      const frame = prototypePaneRef.current?.querySelector('iframe');
                      if (!frame) { setCopyHtmlMsg('原型尚未加载完成'); return; }
                      captureLock.current = true;
                      setCapturing(true);
                      setCopyHtmlMsg('正在截取完整页面…');
                      try {
                        await downloadPrototypeLongScreenshot(frame, `${projectName}-${activeScope?.title || '原型'}`);
                        setCopyHtmlMsg('长截图已下载');
                      } catch (error) {
                        setCopyHtmlMsg(error instanceof Error ? error.message : '截图失败，请重试');
                      } finally {
                        captureLock.current = false;
                        setCapturing(false);
                      }
                    }}
                  >
                    <ShareToolbarIcon name="capture" busy={capturing}/>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost share-icon-action"
                    disabled={!activeScope || !viewDocuments.prototype.content || legacyUnavailable}
                    title={
                      activeScope
                        ? `复制「${activeScope.title}」对应的原型 HTML`
                        : "请先选择影响范围"
                    }
                    aria-label="复制HTML代码"
                    onClick={() => void copyCurrentScopeHtml()}
                  >
                    <ShareToolbarIcon name="copy"/>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost share-icon-action"
                    disabled={!viewDocuments.prototype.content || legacyUnavailable}
                    aria-label={prototypeFullscreen ? "退出全屏" : "全屏查看"}
                    title={prototypeFullscreen ? "退出原型全屏" : "全屏查看原型"}
                    onClick={() => void togglePrototypeFullscreen()}
                  >
                    <ShareToolbarIcon name={prototypeFullscreen ? "collapse" : "expand"}/>
                  </button>
                </div>
              </div>
              {legacyUnavailable ? <div className="empty" role="status">{activeScope&&legacyDirectory.missingScopes.has(activeScope.id)?'这个历史分享没有保存此页面的原型内容，请在原项目补齐后更新分享。':'这个历史分享的页面绑定不唯一，请在原项目确认绑定后更新分享。'}</div> : <ScaledPrototypeFrame
                key={shareToken||'shared-preview-navigation'}
                onNavigatePage={selectPreviewPage}
                onScreenChange={selectPreviewPage}
                respectAuthorStyles={previewUsesAuthorStyles}
                legacyNavigation={legacyDirectory.enabled}
                navigationPageIds={scopes.map(scope=>scope.screenId||'').filter(Boolean)}
                activeScreenId={activeScope?.screenId}
                activeOverlayId={activeScope?.overlayId}
                html={imageReadyHtml}
                fitWidth={isNarrow}
                designWidth={previewIsMobile ? 375 : 1280}
                designHeight={previewIsMobile ? 812 : 800}
                emptyText="暂无原型"
                align="top"
              />}
            </section>

            {isNarrow ? null : (
              <PanelSplitHandle
                label="调整原型与 PRD 宽度"
                onDrag={(dx) => {
                  const body = document.querySelector(
                    ".share-page-body",
                  ) as HTMLElement | null;
                  const total = body?.clientWidth || 1;
                  setProtoRatio((r) =>
                    clamp(r + dx / total, PROTO_RATIO_MIN, PROTO_RATIO_MAX),
                  );
                }}
                onReset={() => setProtoRatio(DEFAULT_PROTO_RATIO)}
              />
            )}

            <section className="prototype-studio-right panel">
              {activeDocument ? (
                <ShareDocumentPreview
                  page={activeDocument}
                  requirements={viewDocuments.requirements.content || ""}
                />
              ) : (
              <>
              <div className="side-preview-toolbar">
                <div className="side-preview-title">
                  <span className="side-preview-label">
                    PRD
                    {prdShowFull
                      ? " · 全文"
                      : activeScope
                        ? ` · ${activeScope.title}`
                        : ""}
                  </span>
                </div>
                <div className="toolbar share-prd-toolbar">
                  <button
                    type="button"
                    className={`btn btn-ghost share-icon-action ${!prdShowFull ? "is-active" : ""}`}
                    title="章节" aria-label="章节" aria-pressed={!prdShowFull}
                    onClick={() => setPrdShowFull(false)}
                  >
                    <ShareToolbarIcon name="chapter"/>
                  </button>
                  <button
                    type="button"
                    className={`btn btn-ghost share-icon-action ${prdShowFull ? "is-active" : ""}`}
                    title="显示全文" aria-label="显示全文" aria-pressed={prdShowFull}
                    onClick={() => setPrdShowFull(true)}
                  >
                    <ShareToolbarIcon name="document"/>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost share-icon-action"
                    disabled={!fullPrd.trim() || prdDownloading}
                    title="按影响范围下载 PRD（Markdown，图片为分享域名链接）"
                    aria-label={prdDownloading ? "打包中" : "下载 PRD"} aria-busy={prdDownloading}
                    onClick={openPrdDownloadDialog}
                  >
                    <ShareToolbarIcon name="download" busy={prdDownloading}/>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost share-icon-action"
                    title={
                      visibleFiles.length
                        ? `查看并下载 ${visibleFiles.length} 个附件`
                        : "查看附件"
                    }
                    disabled={!allowDownloads}
                    aria-label="附件"
                    onClick={onShareFilesClick}
                  >
                    <ShareToolbarIcon name="attachment"/>
                  </button>
                </div>
              </div>
              <div
                className="prototype-studio-prd-preview share-page-prd"
              >
                {isEmptyScopePrd(displayPrd) ? (
                  <PrdPreviewEmpty message={!prdShowFull && activeScope
                    ? `当前影响范围「${activeScope.title}」暂无对应 PRD 章节。`
                    : "暂无 PRD 内容。"} />
                ) : (
                  <MarkdownView hoverOutline flowchartReadonly documentMarkdown={fullPrd}>
                    {displayPrd}
                  </MarkdownView>
                )}

              </div>
              </>
              )}
            </section>
          </div>
        </div>
      </div>

      {prdDownloadOpen ? (
        <div
          className="share-dialog-backdrop pm-files-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-prd-download-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !prdDownloading) {
              setPrdDownloadOpen(false);
            }
          }}
        >
          <div className="share-dialog panel pm-files-dialog">
            <div className="share-dialog-head">
              <h2 id="share-prd-download-title">下载 PRD</h2>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={prdDownloading}
                onClick={() => setPrdDownloadOpen(false)}
              >
                关闭
              </button>
            </div>
            <p className="meta share-dialog-desc">
              选择要下载的影响范围（可多选）。选「全部」下载完整
              PRD；图片保存为当前分享域名链接，打开文档需联网查看。
            </p>
            <div className="share-dialog-body pm-files-body">
              {prdDownloadMsg ? <p className="meta">{prdDownloadMsg}</p> : null}
              <ul className="pm-files-list share-prd-download-scopes">
                <li className="pm-files-item">
                  <label className="share-prd-download-check">
                    <input
                      type="checkbox"
                      checked={prdDownloadScopeIds.includes(DOWNLOAD_SCOPE_ALL)}
                      onChange={() => togglePrdDownloadScope(DOWNLOAD_SCOPE_ALL)}
                    />
                    <span>全部</span>
                  </label>
                </li>
                {scopes.map((s) => (
                  <li key={s.id} className="pm-files-item">
                    <label className="share-prd-download-check">
                      <input
                        type="checkbox"
                        checked={
                          !prdDownloadScopeIds.includes(DOWNLOAD_SCOPE_ALL) &&
                          prdDownloadScopeIds.includes(s.id)
                        }
                        onChange={() => togglePrdDownloadScope(s.id)}
                      />
                      <span>{s.title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <div className="share-dialog-actions">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={prdDownloading}
                onClick={() => setPrdDownloadOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={prdDownloading || !prdDownloadScopeIds.length}
                onClick={() => void confirmDownloadPrd()}
              >
                {prdDownloading ? "打包中…" : "开始下载"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {filesOpen ? (
        <div
          className="share-dialog-backdrop pm-files-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-files-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilesOpen(false);
          }}
        >
          <div className="share-dialog panel pm-files-dialog">
            <div className="share-dialog-head">
              <h2 id="share-files-title">附件</h2>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFilesOpen(false)}
              >
                关闭
              </button>
            </div>
            <p className="meta share-dialog-desc">
              {visibleFiles.length
                ? "点击文件名或「下载」即可保存到本地。"
                : "当前分享里还没有附件。请回到工作台打开「附件」上传后，再点「分享 → 重新上传最新内容」。"}
            </p>
            <div className="share-dialog-body pm-files-body">
              {filesMsg ? <p className="meta">{filesMsg}</p> : null}
              {visibleFiles.length ? (
                <ul className="pm-files-list">
                  {visibleFiles.map((f) => (
                    <li key={f.id} className="pm-files-item">
                      <div className="pm-files-item-main">
                        <button
                          type="button"
                          className="pm-files-name"
                          title="下载"
                          onClick={() => void onDownloadFile(f)}
                        >
                          {f.filename}
                        </button>
                        <span className="meta">{formatFileSize(f.size)}</span>
                      </div>
                      <div className="pm-files-item-actions">
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => void onDownloadFile(f)}
                        >
                          下载
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
