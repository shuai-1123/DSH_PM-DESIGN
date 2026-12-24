import { useEffect, useRef, useState } from "react";
import { copyMessageContent } from "../messageClipboard";

export function CopyMessageButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const [error, setError] = useState("");
  const [copying, setCopying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const label = status === "copied" ? "已复制" : status === "error" ? error || "复制失败，请重试" : copying ? "正在复制图片…" : "复制消息";
  async function copy() {
    try {
      setCopying(true); setError(""); setStatus("idle");
      await copyMessageContent(text);
      setStatus("copied");
    } catch (err) {
      setError(err instanceof Error ? err.message : "复制失败，请重试");
      setStatus("error");
    } finally { setCopying(false); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2000);
  }
  return <div className="chat-message-actions">
    <button type="button" className={`chat-copy-message is-${status}`} onClick={() => void copy()}
      title={label} aria-label={label} disabled={!text.trim() || copying}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {status === "copied" ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1" /></>}
      </svg>
    </button>
    <span className="chat-copy-feedback" role="status">{status === "idle" ? "" : label}</span>
  </div>;
}
