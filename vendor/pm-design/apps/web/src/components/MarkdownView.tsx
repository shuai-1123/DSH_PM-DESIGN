import {remarkChineseStrong} from '../remarkChineseStrong';
import {repairListWrappedTables} from '../../../shared/markdownTables';
import {remarkLineBreaks} from '../remarkLineBreaks';
import { remarkNotionCallouts } from "../notionCallouts";
import "../notionCallouts.css";
import type { PrdFlow } from "../embedPrdFlow";
import {
  Children,
  createContext,
  isValidElement,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { parseTableLayout, remarkTableLayout } from "../tableLayout";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { FlowchartEmbed } from "../flowchart/FlowchartEmbed";
import { FlowchartEditorDialog } from "../flowchart/FlowchartEditorDialog";
import { replacePmFlowBlockMatching, parseFlowDoc } from "../flowchart/model";
import { MindmapEmbed } from "../mindmap/MindmapEmbed";
import { MindmapEditorDialog } from "../mindmap/MindmapEditorDialog";
import { parseMindmapDoc, replacePmMindmapBlockMatching } from "../mindmap/model";
import { useAuthImageSrc } from "../authImages";
import { streamKnowledgeAsk } from "../api";
import { stripHermesToolChromeForDisplay } from "../chatDisplay";
import {
  formatKnowledgeCiteForView,
  looksLikeWeakKnowledgeCite,
} from "../knowledgeAnswerFormat";
import {
  citeSourceDocumentTitle,
  parsePmKbCiteBody,
  parsePmKbCiteRefId,
  removePmKbCiteFenceMatching,
} from "../kbCite";
import { useKnowledgeCiteLive } from "./KnowledgeCiteLiveContext";
import { KnowledgeResultView } from "./KnowledgeResultView";
import {
  hoistPmKbCiteFences,
  resolvePmKbCiteBodies,
} from "../mdFences";
import {
  HoverOutlineRail,
  scrollToHeadingIn,
  useHeadingOutline,
} from "./HoverOutlineRail";
import { MermaidBlock } from "./MermaidBlock";
import {
  resolveMermaidFromFencelessCode,
  resolveMermaidFromMarkdownCode,
} from "../processFlowMermaid";

/** hoist 后的完整引用正文：key = ref id */
const KbCiteBodiesCtx = createContext<Record<string, string>>({});
const KbCiteDeleteCtx = createContext<((body: string) => void) | null>(null);

type Props = {
  children: string;
  preserveLineBreaks?: boolean;
  className?: string;
  /** 右侧悬浮目录：鼠标移到右缘展开，点击标题跳转 */
  hoverOutline?: boolean;
  /**
   * 提供后：预览里的流程图可点开编辑，并写回 Markdown。
   * 聊天消息、分享页等只读场景不要传（点击仅查看）。
   */
  onMarkdownChange?: (next: string) => void;
  /** 删除单条知识库引用后立即持久化；未提供时不显示删除按钮。 */
  onCitationRemove?: (next: string) => void;
  /**
   * 写回时使用的完整文档。预览若是章节切片，必须传全文，
   * 否则保存会把整篇 PRD 覆盖成当前切片。
   */
  documentMarkdown?: string;
  /**
   * 强制流程图只读（如分享链接）。为 true 时即使有 onMarkdownChange 也不可编辑。
   */
  flowchartReadonly?: boolean;
  onEmbedPrdFlow?: (flow: PrdFlow) => Promise<string>;
};

type FlowMdCtxValue = {
  onEmbedPrdFlow?: (flow: PrdFlow) => Promise<string>;
  canEdit: boolean;
  editingIndex: number | null;
  openFlow: (blockIndex: number, source: string) => void;
  nextFlowIndex: () => number;
  openMindmap: (source: string) => void;
};

const FlowMdCtx = createContext<FlowMdCtxValue | null>(null);
/** 区分 fenced code block 与行内 `code`，避免列表里的箭头文字被画成流程图。 */
const MarkdownCodeBlockCtx = createContext(false);

const REMARK_PLUGINS = [remarkGfm, remarkChineseStrong, remarkTableLayout, remarkNotionCallouts];
const REMARK_LINE_BREAK_PLUGINS = [...REMARK_PLUGINS,remarkLineBreaks];

/**
 * react-markdown 默认 urlTransform 只放行 http(s)/mailto 等，会把 data:/blob: 清空，
 * 分享页内联图就会变成空白 <p></p>。rehype-sanitize 已限制协议，这里放行图片需要的地址。
 */
function pmUrlTransform(url: string) {
  const value = String(url || "");
  if (
    value.startsWith("data:") ||
    value.startsWith("blob:") ||
    value.startsWith("/") ||
    value.startsWith("#") ||
    value.startsWith("./") ||
    value.startsWith("../")
  ) {
    return value;
  }
  return defaultUrlTransform(value);
}

/**
 * 允许正文 <br>、粘贴图 data:、以及相对路径附件。
 * 默认 schema 的 src 只有 http/https，会把 data: 图整段剥掉。
 */
const REHYPE_PLUGINS: NonNullable<
  ComponentProps<typeof ReactMarkdown>["rehypePlugins"]
> = [
  rehypeRaw,
  [
    rehypeSanitize,
    {
      ...defaultSchema,
      tagNames: Array.from(
        new Set([...(defaultSchema.tagNames || []), "br", "img", "details", "summary", "mark", "u", "kbd"]),
      ),
      attributes: {
        ...defaultSchema.attributes,
        blockquote: [["className", "pm-notion-callout", "pm-notion-callout-note", "pm-notion-callout-tip", "pm-notion-callout-important", "pm-notion-callout-warning", "pm-notion-callout-caution"]],
        table: [...(defaultSchema.attributes?.table || []), "dataPmTableLayout"],
        span: [
          ...(defaultSchema.attributes?.span || []),
          ["className", "prd-diff-inline-add", "prd-diff-inline-del"],
        ],
        img: [
          ...(defaultSchema.attributes?.img || []),
          "src",
          "alt",
          "title",
          "width",
          "height",
          "className",
        ],
      },
      protocols: {
        ...defaultSchema.protocols,
        src: Array.from(
          new Set([
            ...((defaultSchema.protocols?.src as string[] | undefined) || []),
            "http",
            "https",
            "data",
            "blob",
          ]),
        ),
      },
    },
  ],
];

/** 稳定组件：避免 react-markdown 因 inline components 换 identity 而整块卸载 */
function PmMarkdownPre({ children }: { children?: ReactNode }) {
  const codeEl = firstCodeElement(children);
  const classNameProp = String(codeEl?.props?.className || "");
  if (
    classNameProp.includes("language-pm-flow") ||
    classNameProp.includes("language-pm-mindmap") ||
    classNameProp.includes("language-mermaid") ||
    classNameProp.includes("language-pm-kb-cite")
  ) {
    return (
      <MarkdownCodeBlockCtx.Provider value>
        {children}
      </MarkdownCodeBlockCtx.Provider>
    );
  }
  // 无 language 的「箭头流程 / 裸 mermaid」也会画成图，勿再包一层 <pre>
  if (!classNameProp.includes("language-")) {
    const raw = codeChildrenToText(codeEl?.props?.children).replace(/\n$/, "");
    if (resolveMermaidFromFencelessCode(raw)) {
      return (
        <MarkdownCodeBlockCtx.Provider value>
          {children}
        </MarkdownCodeBlockCtx.Provider>
      );
    }
  }
  return (
    <pre>
      <MarkdownCodeBlockCtx.Provider value>
        {children}
      </MarkdownCodeBlockCtx.Provider>
    </pre>
  );
}

/** 蓝色「知识库引用」标签；弹窗挂到 document.body，保证在整页正中 */
function PmKbCiteChip({ source }: { source: string }) {
  const cites = useContext(KbCiteBodiesCtx);
  const removeCite = useContext(KbCiteDeleteCtx);
  const resolvedSource = useMemo(() => {
    const refId = parsePmKbCiteRefId(source);
    if (refId != null && cites[refId] != null) return cites[refId];
    return source;
  }, [source, cites]);
  const [open, setOpen] = useState(false);
  const { query, answer } = useMemo(
    () => parsePmKbCiteBody(resolvedSource),
    [resolvedSource],
  );
  const docTitle = useMemo(
    () => citeSourceDocumentTitle(query, answer),
    [query, answer],
  );
  const storedAnswer = useMemo(
    () => formatKnowledgeCiteForView(answer),
    [answer],
  );
  const live = useKnowledgeCiteLive();
  const [liveAnswer, setLiveAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const hideCatalogWhileAsking =
    asking && looksLikeWeakKnowledgeCite(storedAnswer) && !liveAnswer.trim();
  const viewAnswer = liveAnswer.trim() || (hideCatalogWhileAsking ? "" : storedAnswer);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setLiveAnswer("");
      setAsking(false);
      setAskError("");
      return;
    }
    if (!live.projectId || !looksLikeWeakKnowledgeCite(storedAnswer)) return;
    const topic = String(live.queryHint || "")
      .replace(/\s+/g, " ")
      .trim();
    const doc = (docTitle || query)
      .replace(/^可能影响点[·.\s]+/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const askQuery = [
      topic ? `当前需求：${topic}` : "",
      doc ? `相关知识文档：${doc}` : "",
      "请说明该需求会涉及哪些业务逻辑、规则、流程、页面和权限。必须按结论、业务逻辑、代码逻辑、影响范围作答。影响范围每一行写清具体功能点（页面/按钮/流程节点，如转单、审核、合单策略）以及该功能点的规则或处理逻辑。功能点和涉及内容都不要用疑问句，不要把「为什么没转成…」这类 FAQ 标题当功能点，也不要把文档名、文件路径或「文档口径」「核心结论」写进功能点。",
    ]
      .filter(Boolean)
      .join("\n");
    let cancelled = false;
    let raw = "";
    setAsking(true);
    setAskError("");
    setLiveAnswer("");
    void streamKnowledgeAsk(live.projectId, { query: askQuery }, (ev) => {
      if (cancelled) return;
      if (ev.type === "delta") {
        raw += String(ev.text || "");
        setLiveAnswer(
          formatKnowledgeCiteForView(stripHermesToolChromeForDisplay(raw)),
        );
      } else if (ev.type === "error") {
        setAskError(String(ev.message || "整理影响逻辑失败"));
      } else if (ev.type === "end") {
        setLiveAnswer(
          formatKnowledgeCiteForView(stripHermesToolChromeForDisplay(raw)),
        );
      }
    })
      .catch((err) => {
        if (!cancelled) {
          setAskError(err instanceof Error ? err.message : "整理影响逻辑失败");
        }
      })
      .finally(() => {
        if (!cancelled) setAsking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, live.projectId, live.queryHint, query, docTitle, storedAnswer]);

  const modal =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            className="share-dialog-backdrop kb-cite-backdrop pm-kb-cite-view-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pm-kb-cite-view-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="kb-cite-dialog">
              <header className="kb-cite-head">
                <h2 id="pm-kb-cite-view-title" className="kb-cite-title">
                  {docTitle || "知识库引用"}
                </h2>
              </header>
              <KnowledgeResultView
                query={docTitle || live.queryHint || query}
                label={asking ? "正在整理影响逻辑" : askError ? "查询未完成" : "检索结果"}
                copyText={viewAnswer}
                showCopy={Boolean(viewAnswer.trim()) && !asking}
                busy={asking}
              >
                {askError ? <div className="error">{askError}</div> : null}
                {asking && !viewAnswer.trim() ? (
                  <p className="meta kb-cite-status" role="status">
                    正在按当前需求整理会涉及的业务规则，不再只列文档目录…
                  </p>
                ) : null}
                {viewAnswer.trim() ? (
                  <div className="kb-cite-answer">
                    <MarkdownView>{viewAnswer}</MarkdownView>
                  </div>
                ) : !asking && !askError ? (
                  <div className="kb-result-empty">
                    <strong>暂无可展示的结果</strong>
                    <p>
                      引用正文为空。请删除这条蓝色标签后，重新从知识库查询并引用。
                    </p>
                  </div>
                ) : null}
              </KnowledgeResultView>
              <div className="kb-cite-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setOpen(false)}
                >
                  关闭
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <span className="pm-kb-cite-chip-wrap">
      <button
        type="button"
        className="pm-kb-cite-chip"
        onClick={() => setOpen(true)}
        title={docTitle ? `知识库引用 · ${docTitle}` : "点击查看知识库引用"}
      >
        <span className="pm-kb-cite-chip-mark" aria-hidden />
        知识库引用
        {docTitle ? <span className="pm-kb-cite-chip-q">{docTitle}</span> : null}
      </button>
      {removeCite ? (
        <button
          type="button"
          className="pm-kb-cite-chip-remove"
          aria-label={`删除知识库引用${docTitle ? `：${docTitle}` : ""}`}
          title="删除此引用"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
            removeCite(resolvedSource);
          }}
        >
          ×
        </button>
      ) : null}
      {modal}
    </span>
  );
}

function codeChildrenToText(children: ReactNode): string {
  if (children == null || children === false) return "";
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(codeChildrenToText).join("");
  }
  if (isValidElement(children)) {
    const props = children.props as { children?: ReactNode };
    return codeChildrenToText(props?.children);
  }
  return "";
}

function ChatFlowAction({flow, children}: {flow: PrdFlow; children: ReactNode}) {
  const ctx = useContext(FlowMdCtx);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  if (!ctx?.onEmbedPrdFlow) return <>{children}</>;
  return <div>{children}{ctx?.onEmbedPrdFlow ? <div className="chat-flow-prd-action">
    <button type="button" disabled={pending} onClick={async()=>{
      setPending(true);setMessage('');
      try {setMessage(await ctx.onEmbedPrdFlow!(flow));}
      catch(error){setMessage(error instanceof Error ? error.message : '嵌入失败，请重试');}
      finally{setPending(false);}
    }}>{pending?'正在嵌入…':'嵌入 PRD'}</button>
    {message?<span role="status">{message}</span>:null}
  </div>:null}</div>;
}

function PmMarkdownCode({
  className: codeClass,
  children: codeChildren,
  ...rest
}: {
  className?: string;
  children?: ReactNode;
}) {
  const ctx = useContext(FlowMdCtx);
  const isCodeBlock = useContext(MarkdownCodeBlockCtx);
  const lang = /language-([\w-]+)/.exec(String(codeClass || ""))?.[1];
  const raw = codeChildrenToText(codeChildren).replace(/\n$/, "");
  if (lang === "mermaid") {
    return <ChatFlowAction flow={{language:"mermaid", source:raw}}><MermaidBlock source={raw} /></ChatFlowAction>;
  }
  if (lang === "pm-kb-cite") {
    return <PmKbCiteChip source={raw} />;
  }
  if (lang === "pm-flow" && ctx) {
    const blockIndex = ctx.nextFlowIndex();
    return (
      <ChatFlowAction flow={{language:"pm-flow", source:raw}}><FlowchartEmbed
        source={raw}
        canEdit={ctx.canEdit}
        showCanvas={ctx.editingIndex !== blockIndex}
        onOpen={() => ctx.openFlow(blockIndex, raw)}
      /></ChatFlowAction>
    );
  }
  if (lang === "pm-mindmap" && ctx) {
    return <MindmapEmbed source={raw} canEdit={ctx.canEdit} onOpen={() => ctx.openMindmap(raw)} />;
  }
  // 需求分析常见：``` 无语言 +「A → B → C」或裸 mermaid → 画成流程图
  if (!lang) {
    const mermaidSrc = resolveMermaidFromMarkdownCode(raw, isCodeBlock);
    if (mermaidSrc) {
      return <ChatFlowAction flow={{language:"mermaid", source:mermaidSrc}}><MermaidBlock source={mermaidSrc} /></ChatFlowAction>;
    }
  }
  return (
    <code className={codeClass} {...rest}>
      {codeChildren}
    </code>
  );
}

function PmMarkdownImg({
  src,
  alt,
  title,
}: {
  src?: string;
  alt?: string;
  title?: string;
}) {
  const resolved = useAuthImageSrc(src);
  if (!resolved) return null;
  return (
    <img
      className="markdown-img"
      src={resolved}
      alt={alt || ""}
      title={title || alt || "单击放大查看"}
      loading="lazy"
    />
  );
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 4;
const ZOOM_STEP = 0.25;

function clampZoom(n: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(n * 100) / 100));
}

/** 整页居中预览：滚轮 / 按钮缩放，放大后可拖动 */
function MarkdownImageLightbox({
  src,
  onClose,
}: {
  src: string;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const zoomBy = useCallback((delta: number) => {
    setScale((s) => {
      const next = clampZoom(s + delta);
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomBy(ZOOM_STEP);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomBy(-ZOOM_STEP);
      } else if (e.key === "0") {
        e.preventDefault();
        resetZoom();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, zoomBy, resetZoom]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      setOffset({
        x: d.originX + (e.clientX - d.startX),
        y: d.originY + (e.clientY - d.startY),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      setDragging(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const pct = Math.round(scale * 100);

  return (
    <div
      className="markdown-img-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="图片放大预览"
      onClick={onClose}
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        zoomBy(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
      }}
    >
      <div
        className="markdown-img-lightbox-toolbar"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="markdown-img-lightbox-btn"
          aria-label="缩小"
          disabled={scale <= ZOOM_MIN}
          onClick={() => zoomBy(-ZOOM_STEP)}
        >
          −
        </button>
        <button
          type="button"
          className="markdown-img-lightbox-btn markdown-img-lightbox-pct"
          aria-label="重置缩放"
          title="重置为 100%"
          onClick={resetZoom}
        >
          {pct}%
        </button>
        <button
          type="button"
          className="markdown-img-lightbox-btn"
          aria-label="放大"
          disabled={scale >= ZOOM_MAX}
          onClick={() => zoomBy(ZOOM_STEP)}
        >
          +
        </button>
        <button
          type="button"
          className="markdown-img-lightbox-btn"
          aria-label="关闭"
          onClick={onClose}
        >
          关闭
        </button>
      </div>
      <div
        className={`markdown-img-lightbox-stage${scale > 1 ? " is-zoomable" : ""}${dragging ? " is-dragging" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt="放大预览"
          draggable={false}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
          onPointerDown={(e) => {
            if (scale <= 1) return;
            e.preventDefault();
            dragRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              originX: offset.x,
              originY: offset.y,
            };
            setDragging(true);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (scale > 1) resetZoom();
            else zoomBy(1);
          }}
        />
      </div>
      <p className="markdown-img-lightbox-hint">
        滚轮或 +/− 缩放 · 放大后可拖动 · Esc 关闭
      </p>
    </div>
  );
}

type MarkdownTableNode = { tagName?: string; value?: string; children?: MarkdownTableNode[] };
function markdownTableText(node: MarkdownTableNode): string {
  return node.value || node.children?.map(markdownTableText).join('') || '';
}

const MARKDOWN_COMPONENTS = {
  pre: PmMarkdownPre,
  code: PmMarkdownCode,
  br: () => <br />,
  img: PmMarkdownImg,
  /** 宽表横向滚动，避免被父级裁切后看起来「不像表格」 */
  table: ({ children, node }: { children?: ReactNode; node?: { properties?: Record<string, unknown>; children?: MarkdownTableNode[] } }) => {
    const layout = parseTableLayout(String(node?.properties?.dataPmTableLayout || ""));
    const headers = node?.children?.find(n => n.tagName === 'thead')?.children?.find(n => n.tagName === 'tr')?.children?.filter(n => n.tagName === 'th').map(markdownTableText);
    const isChangeLog = (headers?.join('|') === '变更时间|变更内容' || headers?.join('|') === '更新时间');
    return <div className="md-table-wrap">
      <table className={isChangeLog ? 'prd-change-log-table' : undefined} style={!isChangeLog && layout ? { width: layout.width, maxWidth: "none", tableLayout: "fixed" } : undefined}>
        {!isChangeLog && layout && <colgroup>{layout.columns.map((width, i) => <col key={i} style={{ width: `${100 * width / layout.columns.reduce((a, b) => a + b, 0)}%` }} />)}</colgroup>}
        {children}
      </table>
    </div>;
  },
};

// Progress, elapsed time and editor callbacks must not reparse an unchanged PRD.
// Keep providers outside: context updates still reach citation/flow components.
const MarkdownBody = memo(function MarkdownBody({ children,preserveLineBreaks }: { children: string;preserveLineBreaks:boolean }) {
  return <ReactMarkdown remarkPlugins={preserveLineBreaks?REMARK_LINE_BREAK_PLUGINS:REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS}
    urlTransform={pmUrlTransform} components={MARKDOWN_COMPONENTS}>{children}</ReactMarkdown>;
});

/** 统一 Markdown 渲染（含 GFM：表格、任务列表、删除线等；```pm-flow / ```mermaid 流程图） */
export function MarkdownView({
  children,
  className,
  hoverOutline = false,
  preserveLineBreaks = false,
  onMarkdownChange,
  onCitationRemove,
  documentMarkdown,
  flowchartReadonly = false,
  onEmbedPrdFlow,
}: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const sourceMarkdown = useMemo(()=>repairListWrappedTables(children || ""),[children]);
  const { markdown: renderMarkdown, cites: kbCiteBodies } = useMemo(() => {
    if (!sourceMarkdown.trim()) {
      return { markdown: "（空）", cites: {} as Record<string, string> };
    }
    const hoisted = hoistPmKbCiteFences(sourceMarkdown);
    const fullDoc = (documentMarkdown || "").trim();
    if (!fullDoc || fullDoc === sourceMarkdown.trim()) {
      return hoisted;
    }
    return {
      markdown: hoisted.markdown,
      cites: resolvePmKbCiteBodies(hoisted.cites, fullDoc),
    };
  }, [sourceMarkdown, documentMarkdown]);
  const headings = useHeadingOutline(sourceMarkdown, hoverOutline);
  const canEditFlow = Boolean(onMarkdownChange) && !flowchartReadonly;

  const markdownRef = useRef(sourceMarkdown);
  markdownRef.current = sourceMarkdown;
  const documentMarkdownRef = useRef(documentMarkdown);
  documentMarkdownRef.current = documentMarkdown;
  const onMarkdownChangeRef = useRef(onMarkdownChange);
  onMarkdownChangeRef.current = onMarkdownChange;
  const onCitationRemoveRef = useRef(onCitationRemove);
  onCitationRemoveRef.current = onCitationRemove;

  /** 弹窗挂在 MarkdownView，不随代码块重渲染卸载 → 避免编辑闪退 */
  const [flowDialog, setFlowDialog] = useState<{
    blockIndex: number;
    source: string;
  } | null>(null);
  const [mindmapDialog, setMindmapDialog] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const flowIndexRef = useRef(0);
  flowIndexRef.current = 0;

  const openFlow = useCallback((blockIndex: number, source: string) => {
    setFlowDialog({ blockIndex, source });
  }, []);

  const nextFlowIndex = useCallback(() => {
    const i = flowIndexRef.current;
    flowIndexRef.current += 1;
    return i;
  }, []);

  const flowCtx = useMemo<FlowMdCtxValue>(
    () => ({
      canEdit: canEditFlow,
      onEmbedPrdFlow,
      editingIndex: flowDialog?.blockIndex ?? null,
      openFlow,
      nextFlowIndex,
      openMindmap: setMindmapDialog,
    }),
    [canEditFlow, flowDialog?.blockIndex, openFlow, nextFlowIndex, onEmbedPrdFlow],
  );

  const removeCite = useCallback((citeBody: string) => {
    const displayMd = markdownRef.current || "";
    const fullRaw = documentMarkdownRef.current;
    const fullMd =
      fullRaw != null && fullRaw !== ""
        ? fullRaw === "（空）"
          ? ""
          : fullRaw
        : displayMd;
    const next = removePmKbCiteFenceMatching(fullMd, citeBody);
    if (next !== fullMd) onCitationRemoveRef.current?.(next);
  }, []);

  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLImageElement)) return;
      if (!t.classList.contains("markdown-img")) return;
      const src = t.currentSrc || t.getAttribute("src") || "";
      if (!src) return;
      e.preventDefault();
      e.stopPropagation();
      setLightboxSrc(src);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [sourceMarkdown]);

  const lightbox =
    lightboxSrc && typeof document !== "undefined"
      ? createPortal(
          <MarkdownImageLightbox
            src={lightboxSrc}
            onClose={() => setLightboxSrc(null)}
          />,
          document.body,
        )
      : null;

  const body = (
    <FlowMdCtx.Provider value={flowCtx}>
      <KbCiteDeleteCtx.Provider value={onCitationRemove ? removeCite : null}>
        <KbCiteBodiesCtx.Provider value={kbCiteBodies}>
          <div
            ref={bodyRef}
            className={className ? `markdown-body ${className}` : "markdown-body"}
          >
            <MarkdownBody preserveLineBreaks={preserveLineBreaks}>{renderMarkdown}</MarkdownBody>
          </div>
        </KbCiteBodiesCtx.Provider>
      </KbCiteDeleteCtx.Provider>
      <FlowchartEditorDialog
        open={Boolean(flowDialog)}
        source={flowDialog?.source || ""}
        canEdit={canEditFlow}
        title={canEditFlow ? "编辑流程图" : "查看流程图（可缩放）"}
        saveLabel="保存到文档"
        onClose={() => setFlowDialog(null)}
        onSave={(nextSource) => {
          if (!flowDialog) return;
          const displayMd = markdownRef.current || "";
          const fullRaw = documentMarkdownRef.current;
          const fullMd =
            fullRaw != null && fullRaw !== ""
              ? fullRaw === "（空）"
                ? ""
                : fullRaw
              : displayMd;
          const doc = parseFlowDoc(nextSource);
          const next = replacePmFlowBlockMatching(
            fullMd,
            flowDialog.source,
            doc,
            // 全文与预览相同才可用预览内序号；切片预览时序号对全文无效
            fullMd === displayMd ? flowDialog.blockIndex : undefined,
          );
          if (next === fullMd) {
            window.alert(
              "未能写入文档：找不到对应的流程图代码块。请切到编辑模式确认流程图仍在文档中，或重新插入后再试。",
            );
            return;
          }
          onMarkdownChangeRef.current?.(next);
          setFlowDialog(null);
        }}
      />
      <MindmapEditorDialog
        open={Boolean(mindmapDialog)}
        source={mindmapDialog || ""}
        canEdit={canEditFlow}
        onClose={() => setMindmapDialog(null)}
        onSave={(nextSource) => {
          if (!mindmapDialog) return;
          const displayMd = markdownRef.current || "";
          const fullRaw = documentMarkdownRef.current;
          const fullMd = fullRaw != null && fullRaw !== "" ? (fullRaw === "（空）" ? "" : fullRaw) : displayMd;
          const next = replacePmMindmapBlockMatching(fullMd, mindmapDialog, parseMindmapDoc(nextSource));
          if (next === fullMd) { window.alert("未能写入文档：找不到对应的思维导图。请确认导图仍在正式文档中。"); return; }
          onMarkdownChangeRef.current?.(next);
          setMindmapDialog(null);
        }}
      />
      {lightbox}
    </FlowMdCtx.Provider>
  );

  if (!hoverOutline) return body;

  return (
    <div className="markdown-view-wrap has-hover-outline">
      {body}
      <HoverOutlineRail
        headings={headings}
        onJump={(index) => scrollToHeadingIn(bodyRef.current, index)}
      />
    </div>
  );
}

function firstCodeElement(children: ReactNode): {
  props?: { className?: string; children?: ReactNode };
} | null {
  const list = Children.toArray(children);
  for (const child of list) {
    if (!isValidElement(child)) continue;
    const props = child.props as { className?: string; children?: ReactNode };
    if (
      child.type === "code" ||
      String(props.className || "").includes("language-")
    ) {
      return { props };
    }
  }
  return null;
}
