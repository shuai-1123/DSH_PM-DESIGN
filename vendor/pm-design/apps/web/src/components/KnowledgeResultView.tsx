import { useState, type ReactNode } from "react";

type Props = {
  query: string;
  label?: string;
  sourceLabel?: string;
  hitCount?: number;
  copyText?: string;
  showCopy?: boolean;
  busy?: boolean;
  children: ReactNode;
};

/**
 * 首页知识库查询与需求分析/PRD 引用弹窗共用的结果区：
 * 检索摘要 + 可复制 + 下方正文。
 */
export function KnowledgeResultView({
  query,
  label = "检索结果",
  sourceLabel = "知识库内容",
  hitCount,
  copyText,
  showCopy = true,
  busy,
  children,
}: Props) {
  const [copied, setCopied] = useState(false);

  async function copyResult() {
    const text = String(copyText || "").trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <div className="kb-result-summary">
        <div className="kb-result-label">{label}</div>
        {query ? <div className="kb-result-query">{query}</div> : null}
        <div className="kb-result-meta">
          <span>{sourceLabel}</span>
          {hitCount !== undefined ? <span>选用 {hitCount} 篇文档</span> : null}
          {showCopy && copyText?.trim() ? (
            <button
              type="button"
              className="kb-result-copy"
              onClick={() => void copyResult()}
            >
              {copied ? "已复制" : "复制结果"}
            </button>
          ) : null}
        </div>
      </div>
      <div className="kb-cite-body" aria-busy={busy}>
        {children}
      </div>
    </>
  );
}
