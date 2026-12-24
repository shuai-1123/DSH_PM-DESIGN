import { useCallback, useEffect, useId, useState } from "react";
import { api } from "../api";

export type DocSnapshot = {
  requirements?: string;
  prd: string;
  prototype: string;
  revisions?: {
    requirements?: number;
    prd?: number;
    prototype?: number;
  };
};

export type VersionListItem = {
  id: string;
  label: string;
  note: string;
  createdAt: string;
  createdByName: string;
};

export type VersionView = {
  versionId: string | null;
  label: string;
  requirements: string;
  prd: string;
  prototype: string;
  previousPrd: string;
  isLatest: boolean;
};

export async function fetchVersionView(
  projectId: string,
  versionId: string | null,
  live: { requirements: string; prd: string; prototype: string },
): Promise<VersionView> {
  if (!versionId) {
    let previousPrd = "";
    try {
      const r = await api<{
        previous: { snapshot: DocSnapshot; label: string } | null;
      }>(`/api/projects/${projectId}/versions/compare/latest`);
      previousPrd = r.previous?.snapshot.prd || "";
    } catch {
      // 对比失败不影响「当前最新」预览（例如某条历史版本 JSON 损坏）
      previousPrd = "";
    }
    return {
      versionId: null,
      label: "当前最新",
      requirements: live.requirements,
      prd: live.prd,
      prototype: live.prototype,
      previousPrd,
      isLatest: true,
    };
  }

  const r = await api<{
    version: {
      id: string;
      label: string;
      snapshot: DocSnapshot;
      previous: { snapshot: DocSnapshot } | null;
    };
  }>(`/api/projects/${projectId}/versions/${versionId}`);

  return {
    versionId: r.version.id,
    label: r.version.label,
    requirements: r.version.snapshot.requirements || "",
    prd: r.version.snapshot.prd || "",
    prototype: r.version.snapshot.prototype || "",
    previousPrd: r.version.previous?.snapshot.prd || "",
    isLatest: false,
  };
}

function formatVersionOption(v: VersionListItem): string {
  const d = new Date(v.createdAt);
  const time = Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString(undefined, {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
  return time ? `${v.label} · ${time}` : v.label;
}

type Props = {
  projectId: string;
  value: string;
  onChange: (versionId: string) => void;
  disabled?: boolean;
  loading?: boolean;
  iconOnly?: boolean;
  /** 外部触发刷新列表（例如保存后） */
  refreshKey?: number | string;
};

export function DocVersionSelect({
  projectId,
  value,
  onChange,
  disabled,
  loading,
  refreshKey,
  iconOnly = false,
}: Props) {
  const [versions, setVersions] = useState<VersionListItem[]>([]);
  const [error, setError] = useState("");
  const tooltipId = useId();
  const tooltip = loading ? "正在加载版本…" : value
    ? `历史版本：${versions.find(v => v.id === value)?.label || "查看中"} · 点击切换版本`
    : "当前版本 · 点击查看或切换历史版本";

  const loadList = useCallback(async () => {
    try {
      const r = await api<{ versions: VersionListItem[] }>(
        `/api/projects/${projectId}/versions`,
      );
      setVersions(r.versions);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载版本列表失败");
    }
  }, [projectId]);

  useEffect(() => {
    loadList().catch(() => undefined);
  }, [loadList, refreshKey]);

  return (
    <div
      className={`doc-version-select ${loading ? "is-loading" : ""}${iconOnly ? " is-icon-only" : ""}${value ? " is-history" : ""}`}
      title={iconOnly ? undefined : error || tooltip}
    >
      <span className="doc-version-select-icon" aria-hidden>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M8 4.5V8l2.25 1.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <label className="doc-version-select-label" htmlFor={`ver-${projectId}`}>
        版本
      </label>
      <div className="doc-version-select-control">
        <select
          id={`ver-${projectId}`}
          aria-label="当前版本与历史版本"
          aria-describedby={iconOnly ? tooltipId : undefined}
          className="doc-version-select-input"
          value={value}
          disabled={disabled || loading}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">当前最新</option>
          {versions.map((v) => (
            <option key={v.id} value={v.id}>
              {formatVersionOption(v)}
            </option>
          ))}
        </select>
        <span className="doc-version-select-chevron" aria-hidden>
          ▾
        </span>
      </div>
      {iconOnly ? <span id={tooltipId} role="tooltip" className="studio-icon-tooltip">{tooltip}</span> : null}
      {error ? <span className="doc-version-select-error">{error}</span> : null}
    </div>
  );
}
