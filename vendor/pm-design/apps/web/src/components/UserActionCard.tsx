import type { ReactNode } from "react";
import type { UserMessageDisplay } from "../chatDisplay";

type Props = {
  display: UserMessageDisplay;
};

/** 系统指令 / 表单提交在对话中的友好展示 */
export function UserActionCard({ display }: Props) {
  if (display.kind === "action") {
    return (
      <div className="chat-action-card">
        <div className="chat-action-icon" aria-hidden>
          ↪
        </div>
        <div>
          <div className="chat-action-title">{display.title}</div>
          {display.subtitle ? (
            <div className="chat-action-sub">{display.subtitle}</div>
          ) : null}
        </div>
      </div>
    );
  }

  if (display.kind === "form") {
    if (display.title === "已确认需求问题") {
      return (
        <details className="inline-form-card confirmed-questions">
          <summary>
            <span className="confirmed-questions-check" aria-hidden>✓</span>
            <strong>{display.title}</strong>
            <span className="confirmed-questions-count">{display.lines.length} 项</span>
            <span className="confirmed-questions-toggle"><span className="when-closed">展开</span><span className="when-open">收起</span><span aria-hidden>⌄</span></span>
          </summary>
          <dl className="confirmed-questions-list">
            {display.lines.map((line, index) => {
              const separator = line.indexOf("：");
              return (
                <div key={index} className="confirmed-questions-item">
                  <dt><span className="confirmed-questions-number">{index + 1}</span>{separator < 0 ? line : line.slice(0, separator)}</dt>
                  <dd>{separator < 0 ? "未填写" : line.slice(separator + 1)}</dd>
                </div>
              );
            })}
          </dl>
        </details>
      );
    }
    if (display.title === "已确认生成模式") {
      const mode = display.lines.find(line => line.startsWith("生成模式："));
      const excerpt = display.lines.find(line => line !== mode);
      return (
        <details className="inline-form-card chat-form-summary chat-generation-summary">
          <summary>
            <span className="chat-generation-summary-heading"><strong>{display.title}</strong><span className="chat-generation-summary-toggle"><span className="when-closed">展开详情</span><span className="when-open">收起详情</span></span></span>
            {mode ? <span className="chat-generation-summary-mode">{mode}</span> : null}
            {excerpt ? <span className="chat-generation-summary-excerpt">{excerpt}</span> : null}
          </summary>
          <div className="chat-form-summary-lines chat-generation-summary-content">
            {display.lines.map((line, index) => <div key={index} className="chat-form-summary-line">{line}</div>)}
          </div>
        </details>
      );
    }
    return (
      <div className="inline-form-card chat-form-summary">
        <div className="inline-form-head">
          <h2 className="inline-form-title">{display.title}</h2>
        </div>
        <div className="chat-form-summary-lines">
          {display.lines.map((line) => (
            <div key={line} className="chat-form-summary-line">
              {line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export function StreamingStatus({ children }: { children: ReactNode }) {
  const text = typeof children === "string" ? children : null;
  if (text && text.includes(" · 已用时 ")) {
    const [main, elapsed] = text.split(" · 已用时 ");
    return (
      <div className="chat-streaming-status">
        <span className="chat-streaming-dot" />
        <span>
          {main}
          {elapsed ? (
            <>
              {" "}
              <span className="chat-elapsed">· 已用时 {elapsed}</span>
            </>
          ) : null}
        </span>
      </div>
    );
  }
  return (
    <div className="chat-streaming-status">
      <span className="chat-streaming-dot" />
      <span>{children}</span>
    </div>
  );
}
