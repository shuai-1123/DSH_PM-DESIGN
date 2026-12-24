import type { LogicStep } from "../agentLogic";

const STATUS_LABEL: Record<LogicStep["status"], string> = {
  pending: "等待",
  running: "进行中",
  done: "完成",
  skipped: "跳过",
  error: "失败",
};

/** AI 调用逻辑步骤清单（非字流）：展示本轮编排在做什么 */
export function AgentLogicSteps({
  steps,
  title = "处理步骤",
  elapsedSec,
  activity,
}: {
  steps: LogicStep[];
  title?: string;
  elapsedSec?: number;
  activity?: string;
}) {
  if (!steps.length) return null;
  const current = steps.find((step) => step.status === "running");
  return (
    <div className="agent-logic-steps" role="status" aria-live="polite">
      <div className="agent-logic-steps-head">
        <div className="agent-logic-steps-title">{title}</div>
        {typeof elapsedSec === "number" ? (
          <span className="agent-logic-steps-elapsed">{elapsedSec} 秒</span>
        ) : null}
      </div>
      {current || activity ? (
        <div className="agent-logic-current">
          <span className="agent-logic-current-label">当前阶段</span>
          <span>{current?.label || "等待 Agent 返回"}</span>
          {current?.etaMs!==undefined?<span className="meta">{current.etaMs>0?`本阶段预计剩余约 ${Math.ceil(current.etaMs/1000)} 秒（历史样本）`:'已超过历史估计，仍在执行'}</span>:current?<span className="meta">暂无足够历史样本估算剩余时间</span>:null}
          {activity ? <span className="agent-logic-current-activity">{activity}</span> : null}
        </div>
      ) : null}
      <ol className="agent-logic-steps-list">
        {steps.map((s) => (
          <li
            key={s.id}
            className={`agent-logic-step is-${s.status}`}
            data-step-id={s.id}
          >
            <span className="agent-logic-step-mark" aria-hidden>
              {s.status === "done"
                ? "✓"
                : s.status === "running"
                  ? "●"
                  : s.status === "error"
                    ? "!"
                    : s.status === "skipped"
                      ? "–"
                      : "○"}
            </span>
            <div className="agent-logic-step-body">
              <div className="agent-logic-step-label">
                {s.label}
                <span className="agent-logic-step-badge">
                  {STATUS_LABEL[s.status]}{s.elapsedMs !== undefined ? ` · ${(s.elapsedMs / 1000).toFixed(1)} 秒` : ""}
                </span>
              </div>
              {s.detail ? (
                <div className="agent-logic-step-detail">{s.detail}</div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export type { LogicStep } from "../agentLogic";
