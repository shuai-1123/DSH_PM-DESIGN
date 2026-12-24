import { useMemo, useRef } from "react";
import {
  HoverOutlineRail,
  scrollToHeadingIn,
  useHeadingOutline,
} from "./HoverOutlineRail";
import { MarkdownView } from "./MarkdownView";
import {
  buildPrdDiffParts,
  mergePrdDiffRenderParts,
  prdHasVisibleDiff,
} from "../prdDiff";

type Props = {
  /** 当前查看的 PRD 文本 */
  content: string;
  /** 上一版 PRD；有差异时标红新增、删除线标删除 */
  previousContent?: string;
  className?: string;
  hoverOutline?: boolean;
  /** 是否开启变更对比（默认 true） */
  highlightChanges?: boolean;
  comparisonMode?: "cumulative" | "previous";
  flowchartReadonly?: boolean;
  documentMarkdown?: string;
};

function DiffMarkdown({
  source,
  flowchartReadonly,
  documentMarkdown,
}: {
  source: string;
  flowchartReadonly?: boolean;
  documentMarkdown?: string;
}) {
  const text = source.replace(/\n$/, "") || "\u00a0";
  // 对比视图走同一套 MarkdownView，保证 <br> / mermaid 与普通预览一致
  return (
    <MarkdownView
      flowchartReadonly={flowchartReadonly}
      documentMarkdown={documentMarkdown}
    >
      {text}
    </MarkdownView>
  );
}

/** PRD 预览：有上一版时显示增删对比；无差异时走普通 Markdown */
export function PrdDiffView({
  content,
  previousContent,
  className,
  hoverOutline = false,
  highlightChanges = true,
  comparisonMode,
  flowchartReadonly,
  documentMarkdown,
}: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const showDiff =
    highlightChanges &&
    previousContent !== undefined &&
    prdHasVisibleDiff(previousContent, content, { hasPreviousVersion: true });
  const parts = useMemo(
    () =>
      showDiff
        ? mergePrdDiffRenderParts(
            buildPrdDiffParts(previousContent || "", content, {
              compareAgainstEmpty: true,
            }),
          )
        : [],
    [showDiff, previousContent, content],
  );
  const outlineSource = content || "（空）";
  const headings = useHeadingOutline(outlineSource, hoverOutline);

  if (!showDiff) {
    return (
      <MarkdownView
        className={className}
        hoverOutline={hoverOutline}
        flowchartReadonly={flowchartReadonly}
        documentMarkdown={documentMarkdown}
      >
        {content || "（空）"}
      </MarkdownView>
    );
  }

  const body = (
    <div
      ref={bodyRef}
      className={
        className
          ? `markdown-body prd-diff-view ${className}`
          : "markdown-body prd-diff-view"
      }
    >
      <p className="prd-diff-legend meta">
        {comparisonMode === "cumulative" ? "累计变更（相对首次分享）：" : null}
        <span className="prd-diff-legend-add">红色</span>
        ＝新增/改动；
        <span className="prd-diff-legend-del">删除线</span>
        ＝已删除内容
      </p>
      <div className="prd-diff-body">
        {parts.map((part, i) => {
          const chunkClass =
            part.type === "add"
              ? "prd-diff-chunk prd-diff-add"
              : part.type === "del"
                ? "prd-diff-chunk prd-diff-del"
                : part.type === "inline"
                  ? "prd-diff-chunk prd-diff-inline"
                  : "prd-diff-chunk prd-diff-same";
          return (
            <div key={i} className={chunkClass}>
              <DiffMarkdown
                source={part.value}
                flowchartReadonly={flowchartReadonly}
                documentMarkdown={documentMarkdown}
              />
            </div>
          );
        })}
      </div>
    </div>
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
