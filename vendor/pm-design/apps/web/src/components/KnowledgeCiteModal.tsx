import { createPortal } from "react-dom";
import { formatKnowledgeCiteForView } from "../knowledgeAnswerFormat";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { streamKnowledgeAsk } from "../api";
import { stripHermesToolChromeForDisplay } from "../chatDisplay";
import { createCoalescedUpdate } from "../coalescedUpdate";
import { KnowledgeResultView } from "./KnowledgeResultView";
import { MarkdownView } from "./MarkdownView";

export type KnowledgeCiteResult = {
  query: string;
  answer: string;
};

type Props = {
  open: boolean;
  projectId: string | null;
  disabled?: boolean;
  /** chat：带入对话；prd：插入 PRD 文档 */
  purpose?: "chat" | "prd";
  onClose: () => void;
  onCite: (result: KnowledgeCiteResult) => void;
};

export function KnowledgeCiteModal({
  open,
  projectId,
  disabled,
  purpose = "chat",
  onClose,
  onCite,
}: Props) {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [searchMeta, setSearchMeta] = useState<{ mode?: string; hitCount?: number }>({});
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  /** 原始流式文本（含工具进度）；展示前再剥干净 */
  const rawAnswerRef = useRef("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setStatus("");
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); handleClose(); }
    };
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("keydown", onEscape);
      if (requestRef.current) {
        requestRef.current.abort();
        setAnswer("");
        setSearched(false);
      }
      requestRef.current = null;
      setAsking(false);
    };
  }, [open]);

  function cancelSearch() {
    requestRef.current?.abort();
    requestRef.current = null;
    setAsking(false);
    setAnswer("");
    setError("");
    setSearched(false);
    setStatus("搜索已取消");
  }

  function handleClose() {
    if (requestRef.current) cancelSearch();
    onClose();
  }

  if (!open) return null;

  async function onAsk(e?: FormEvent) {
    e?.preventDefault();
    const q = query.trim();
    if (!q || asking || requestRef.current || disabled) return;
    if (!projectId) {
      setError("请先打开或创建一个需求项目，再查询你的知识库。");
      return;
    }
    const controller = new AbortController();
    requestRef.current = controller;
    const isCurrent = () => requestRef.current === controller && !controller.signal.aborted;
    setAsking(true);
    setSubmittedQuery(q);
    setSearched(true);
    setSearchMeta({});
    setError("");
    setAnswer("");
    rawAnswerRef.current = "";
    setStatus("正在连接 AI 智能体…");
    const update = createCoalescedUpdate(() => {
      if (!isCurrent()) return;
      const cleaned = formatKnowledgeCiteForView(stripHermesToolChromeForDisplay(rawAnswerRef.current));
      setAnswer(cleaned);
      setStatus(cleaned.trim() ? "" : "正在检索知识库…");
    });
    try {
      await streamKnowledgeAsk(projectId, { query: q }, (ev) => {
        if (!isCurrent()) return;
        if (ev.type === "status") {
          setSearchMeta({ mode: String(ev.mode || ""), hitCount: typeof ev.hitCount === "number" ? ev.hitCount : undefined });
          setStatus("正在检索相关文档并整理答案…");
        } else if (ev.type === "delta") {
          rawAnswerRef.current += String(ev.text || "");
          update.schedule();
        } else if (ev.type === "error") {
          setError(String(ev.message || "查询失败"));
        } else if (ev.type === "end") {
          update.flush();
          const cleaned = formatKnowledgeCiteForView(stripHermesToolChromeForDisplay(rawAnswerRef.current));
          setAnswer(cleaned);
          setStatus("");
        }
      }, controller.signal);
    } catch (err) {
      if (isCurrent()) setError(err instanceof Error ? err.message : "查询失败");
    } finally {
      update.flush();
      update.cancel();
      if (requestRef.current === controller) {
        requestRef.current = null;
        setAsking(false);
      }
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void onAsk();
    }
  }

  function handleCite() {
    const a = stripHermesToolChromeForDisplay(answer).trim();
    if (!a || asking || error) return;
    onCite({ query: submittedQuery, answer: a });
    onClose();
  }

  const isPrd = purpose === "prd";

  return createPortal(
    <div
      className="share-dialog-backdrop kb-cite-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kb-cite-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="kb-cite-dialog">
        <header className="kb-cite-head">
          <h2 id="kb-cite-title" className="kb-cite-title">
            搜索知识库
          </h2>
          <p className="kb-cite-sub">
            {isPrd
              ? "检索你的知识库，一键插入到 PRD 光标处；预览里显示蓝色「知识库引用」，点击可在页面中间查看全文"
              : "仅检索你本人导入的知识，确认后可一键带入产品设计流程"}
          </p>
        </header>

        <form className="kb-cite-search" onSubmit={onAsk}>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="搜索设计功能相关的已有逻辑"
            disabled={disabled || asking}
            aria-label="知识库检索"
          />
          <button
            type="submit"
            className="kb-cite-send"
            disabled={disabled || asking || !query.trim()}
            title="用 AI 查询"
            aria-label="发送查询"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M3.4 20.4 21 12 3.4 3.6 3 10l11 2-11 2z"
              />
            </svg>
          </button>
        </form>

        {searched ? (
          <KnowledgeResultView
            query={submittedQuery}
            label={asking ? "正在整理" : error ? "查询未完成" : "检索结果"}
            sourceLabel={searchMeta.mode === "folder" ? "本机知识库" : "知识库内容"}
            hitCount={searchMeta.hitCount}
            copyText={answer}
            showCopy={Boolean(answer && !asking)}
            busy={asking}
          >
            {!projectId ? (
              <p className="meta">
                还没有可用项目。请先在首页发一条 Brief 创建需求，或打开已有需求后再引用知识库。
              </p>
            ) : null}
            {status ? <p className="meta kb-cite-status" role="status">{status}</p> : null}

            {answer ? (
              <div className="kb-cite-answer">
                <MarkdownView>{answer}</MarkdownView>
              </div>
            ) : searched && !asking && !error ? (
              <div className="kb-result-empty"><strong>暂无可展示的结果</strong><p>试试具体的功能名称、业务规则或文档关键词。</p></div>
            ) : !asking && !status && projectId && isPrd ? (
              <p className="meta kb-cite-hint">
                先在编辑全文里点好光标位置，再来检索。点「引用到 PRD」会插到光标处。
              </p>
            ) : null}
            {error ? <div className="error">{error}</div> : null}
          </KnowledgeResultView>
        ) : (
          <div className="kb-cite-body" aria-busy={asking}>
            {!projectId ? (
              <p className="meta">
                还没有可用项目。请先在首页发一条 Brief 创建需求，或打开已有需求后再引用知识库。
              </p>
            ) : null}
            {status ? <p className="meta kb-cite-status" role="status">{status}</p> : null}
            {!asking && !status && projectId && isPrd ? (
              <p className="meta kb-cite-hint">
                先在编辑全文里点好光标位置，再来检索。点「引用到 PRD」会插到光标处。
              </p>
            ) : null}
            {error ? <div className="error">{error}</div> : null}
          </div>
        )}

        <div className="kb-cite-actions">
          <button
            type="button"
            className="btn"
            onClick={asking ? cancelSearch : handleClose}
          >
            {asking ? "取消搜索" : "取消"}
          </button>
          <button
            type="button"
            className="btn btn-primary kb-cite-primary"
            disabled={asking || Boolean(error) || !answer.trim()}
            onClick={handleCite}
          >
            {isPrd ? "引用到 PRD" : "引用到对话"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
