import { useEffect, type ReactNode } from "react";

type Props = {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * 右侧对话抽屉。
 * 关闭时只隐藏、不卸载 children，避免「打开即自动发消息」在 React StrictMode
 * 下因卸载丢弃 SSE，看起来像 AI 不回复。
 */
export function ChatDrawer({
  open,
  title = "继续对话",
  onClose,
  children,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={`chat-drawer-root${open ? " is-open" : " is-closed"}`}
      role="presentation"
      aria-hidden={!open}
    >
      {open ? (
        <button
          type="button"
          className="chat-drawer-backdrop"
          aria-label="关闭对话"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }}
        />
      ) : null}
      <aside
        className="chat-drawer-panel"
        role="dialog"
        aria-modal={open || undefined}
        aria-label={title}
        {...(open ? {} : { inert: true })}
      >
        <header className="chat-drawer-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="btn btn-ghost chat-drawer-close"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
          >
            关闭
          </button>
        </header>
        <div className="chat-drawer-body">{children}</div>
      </aside>
    </div>
  );
}
