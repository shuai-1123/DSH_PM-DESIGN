import type { LogicStep } from "../agentLogic";
import { runningLogicLabel } from "../agentLogic";

/** 弹窗内任务进度条（识图 / 生成 PRD 等长耗时）；可选内嵌逻辑步骤，无需单独步骤区 */
export function DialogTaskProgress({
  active,
  percent,
  label,
  steps,
}: {
  active: boolean;
  percent: number;
  label?: string;
  /** 有步骤时在进度条内展示，并优先用作当前阶段文案 */
  steps?: LogicStep[];
}) {
  if (!active) return null;
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  const list = Array.isArray(steps) ? steps : [];
  const headLabel =
    (list.length ? runningLogicLabel(list, "") : "") ||
    label ||
    "处理中…";

  return (
    <div
      className="dialog-task-progress"
      role="status"
      aria-live="polite"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className="dialog-task-progress-head">
        <strong>{headLabel}</strong>
        <span className="meta">{pct}%</span>
      </div>
      <div className="dialog-task-progress-track">
        <div
          className="dialog-task-progress-bar"
          style={{ width: `${pct}%` }}
        />
      </div>
      {list.length ? (
        <ol className="dialog-task-progress-steps" aria-label="处理步骤">
          {list.map((s) => (
            <li
              key={s.id}
              className={`dialog-task-progress-step is-${s.status}`}
              title={s.detail || s.label}
            >
              <span className="dialog-task-progress-step-mark" aria-hidden>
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
              <span className="dialog-task-progress-step-label">{s.label}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
