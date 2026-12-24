/** 前端：解析 SSE logic 事件，与弹窗进度条共用 */

export type LogicStepStatus =
  | "pending"
  | "running"
  | "done"
  | "skipped"
  | "error";

export type LogicStep = {
  id: string;
  label: string;
  detail?: string;
  status: LogicStepStatus;
  elapsedMs?: number;
  etaMs?: number;
};

const STATUSES: LogicStepStatus[] = [
  "pending",
  "running",
  "done",
  "skipped",
  "error",
];

export function parseLogicEvent(ev: Record<string, unknown>): {
  title: string;
  steps: LogicStep[];
} | null {
  if (ev.type !== "logic" || !Array.isArray(ev.steps)) return null;
  const steps = (ev.steps as LogicStep[])
    .map((s) => ({
      etaMs: typeof s?.etaMs==='number'&&Number.isFinite(s.etaMs)&&s.etaMs>=0?s.etaMs:undefined,
      elapsedMs: typeof s?.elapsedMs === "number" && Number.isFinite(s.elapsedMs) && s.elapsedMs >= 0 ? s.elapsedMs : undefined,
      id: String(s?.id || ""),
      label: String(s?.label || ""),
      detail: s?.detail ? String(s.detail) : undefined,
      status: (STATUSES.includes(s?.status as LogicStepStatus)
        ? s.status
        : "pending") as LogicStepStatus,
    }))
    .filter((s) => s.id && s.label);
  if (!steps.length) return null;
  return {
    title: String(ev.title || "处理步骤"),
    steps,
  };
}

/** 根据步骤状态估算进度百分比 */
export function percentFromLogicSteps(steps: LogicStep[]): number {
  if (!steps.length) return 0;
  const weight: Record<LogicStepStatus, number> = {
    pending: 0,
    running: 0.45,
    done: 1,
    skipped: 1,
    error: 1,
  };
  const sum = steps.reduce((acc, s) => acc + weight[s.status], 0);
  return Math.max(1, Math.min(99, Math.round((sum / steps.length) * 100)));
}

/** 当前进行中步骤的文案（作进度条 label） */
export function runningLogicLabel(steps: LogicStep[], fallback = "处理中…"): string {
  const running = steps.find((s) => s.status === "running");
  if (running) {
    return running.detail
      ? `${running.label} · ${running.detail}`
      : running.label;
  }
  const lastDone = [...steps].reverse().find((s) => s.status === "done");
  if (lastDone) return lastDone.label;
  return fallback;
}
