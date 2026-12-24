import { useCallback, useEffect, useId, useState } from "react";
import { api } from "../api";

type AutoSnapshot = {
  id: string;
  createdAt: string;
  reason: string;
  contentHash?: string;
  requirementsLen?: number;
  prdLen?: number;
  prototypeLen?: number;
};

type Props = {
  projectId: string;
  canEdit: boolean;
  disabled?: boolean;
  iconOnly?: boolean;
  /** 像设计软件撤销一样允许连续回退的最大历史层数。 */
  maxRollbackVersions?: number;
  /** 恢复成功后回调（例如刷新文档） */
  onRestored?: (result: SnapshotRestoreResult) => void | Promise<void>;
};

export type SnapshotRestoreResult = {
  ok: true;
  id: string;
  createdAt: string;
  bindingsRevision: number;
  documents?: Partial<
    Record<
      "requirements" | "prd" | "prototype",
      { content: string; revision: number; updatedAt?: string }
    >
  >;
  bindings?: unknown[];
  navOrder?: string[];
};

/** 与数据库本地时间一致：年月日 + 24 小时制时分秒 */
function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/** 原型页：像设计软件撤销一样，逐步回退到更早的自动快照。 */
export function AutoSnapshotRestore({
  projectId,
  canEdit,
  disabled,
  iconOnly = false,
  maxRollbackVersions = 10,
  onRestored,
}: Props) {
  const [snapshots, setSnapshots] = useState<AutoSnapshot[]>([]);
  const [currentContentHash, setCurrentContentHash] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const tooltipId = useId();

  const load = useCallback(async () => {
    try {
      const limit = Math.max(1, Math.min(50, maxRollbackVersions));
      const r = await api<{
        snapshots: AutoSnapshot[];
        currentContentHash?: string;
      }>(
        `/api/projects/${projectId}/snapshots?limit=${limit + 1}`,
      );
      setSnapshots(r.snapshots || []);
      setCurrentContentHash(r.currentContentHash || "");
      setError("");
    } catch (e) {
      // 列表失败时保留上次结果，避免下拉文案在「约每10分钟 / 报错」间来回闪
      setError(e instanceof Error ? e.message : "加载快照失败");
    }
  }, [projectId, maxRollbackVersions]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let last = 0;
    const onFocus = () => {
      const now = Date.now();
      if (now - last < 30_000) return;
      last = now;
      void load();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  async function restoreSnapshot(id: string) {
    if (!id || !canEdit) return;
    const hit = snapshots.find((s) => s.id === id);
    if (
      !confirm(
        `回退到上一个版本（${hit ? formatTime(hit.createdAt) : "自动保存点"}）？\n需求清单、PRD、原型和影响范围会一起回退。`,
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const restored = await api<SnapshotRestoreResult>(
        `/api/projects/${projectId}/snapshots/${id}/restore`,
        {
          method: "POST",
          body: "{}",
        },
      );
      setCurrentContentHash(hit?.contentHash || "");
      setMsg("已回退一个版本");
      await onRestored?.(restored);
    } catch (e) {
      setError(e instanceof Error ? e.message : "恢复失败");
    } finally {
      setBusy(false);
    }
  }

  const currentIndex = currentContentHash
    ? snapshots.findIndex((snapshot) => snapshot.contentHash === currentContentHash)
    : -1;
  const rollbackCandidates = snapshots
    .slice(currentIndex >= 0 ? currentIndex + 1 : 0)
    .filter((snapshot) => snapshot.contentHash !== currentContentHash)
    .slice(0, Math.max(1, maxRollbackVersions));
  const previousSnapshot = rollbackCandidates[0] || null;
  const tooltip = busy ? "正在回退版本…" : disabled ? "回退上一步 · 当前操作期间暂不可用" : previousSnapshot
    ? `回退上一步 · 恢复至 ${formatTime(previousSnapshot.createdAt)}`
    : "回退上一步 · 暂无可回退版本";

  if (!canEdit) return null;

  return (
    <>
      <div className={`doc-version-select auto-snapshot-restore${iconOnly ? " is-icon-only" : ""}`}>
        <button
          type="button"
          className="btn btn-ghost auto-snapshot-undo"
          disabled={!previousSnapshot || disabled || busy}
          aria-label={busy ? "回退中" : "回退上一步"}
          aria-describedby={iconOnly ? tooltipId : undefined}
          title={
            iconOnly ? undefined : previousSnapshot
              ? `回退到 ${formatTime(previousSnapshot.createdAt)}，最多连续回退 ${maxRollbackVersions} 个版本`
              : "没有更早的可回退版本"
          }
          onClick={() => {
            if (previousSnapshot) void restoreSnapshot(previousSnapshot.id);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M8 4.5 3.5 9 8 13.5M4 9h10a6.5 6.5 0 0 1 0 13h-2"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0 -1)"
            />
          </svg>
          {!iconOnly ? (busy ? "回退中…" : "回退上一步") : null}
        </button>
        {iconOnly ? <span id={tooltipId} role="tooltip" className="studio-icon-tooltip">{tooltip}</span> : null}
        {error ? <span className="doc-version-select-error">{error}</span> : null}
        {msg ? <span className="meta">{msg}</span> : null}
      </div>

    </>
  );
}
