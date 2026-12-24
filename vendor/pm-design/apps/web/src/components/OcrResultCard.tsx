import { useState } from "react";

type Props = {
  detail: string;
  status?: "success" | "failed";
  /** 默认收起；true 时首次展开 */
  defaultOpen?: boolean;
  onRetry?: () => void;
  retryBusy?: boolean;
};

/** 图片识别结果结构框：成功可查看详情；失败可重试 */
export function OcrResultCard({
  detail,
  status = "success",
  defaultOpen = false,
  onRetry,
  retryBusy,
}: Props) {
  const [open, setOpen] = useState(defaultOpen || status === "failed");
  const failed = status === "failed";
  const preview = detail.replace(/\s+/g, " ").trim().slice(0, 72);

  return (
    <div
      className={`inline-form-card ocr-result-card${open ? " is-open" : ""}${
        failed ? " is-failed" : ""
      }`}
    >
      <button
        type="button"
        className="doc-ready-open"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div className="inline-form-head">
          <h2 className="inline-form-title">
            {failed ? "图片识别失败" : "图片识别完成"}
          </h2>
          <p className="inline-form-desc">
            {failed
              ? "请重试。未识别成功时不会生成需求清单。"
              : open
                ? "点击收起详情"
                : preview
                  ? `识别摘要：${preview}${detail.length > 72 ? "…" : ""}`
                  : "点击查看识别的详细内容"}
          </p>
        </div>
        <div className="inline-form-row">
          <span className="inline-form-row-icon" aria-hidden>
            {failed ? "!" : "◈"}
          </span>
          <span className="inline-form-row-label">
            {open ? "收起识别详情" : "查看识别详情"}
          </span>
          <span className="inline-form-row-chevron">{open ? "⌃" : "›"}</span>
        </div>
      </button>

      {open ? (
        <div className="ocr-result-detail" role="region" aria-label="图片识别详情">
          <pre className="ocr-result-pre">{detail || "未识别出可用内容"}</pre>
        </div>
      ) : null}

      {failed && onRetry ? (
        <div className="ocr-result-actions">
          <button
            type="button"
            className="btn ocr-retry-btn"
            disabled={retryBusy}
            onClick={(e) => {
              e.stopPropagation();
              onRetry();
            }}
          >
            {retryBusy ? "重试中…" : "重试"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
