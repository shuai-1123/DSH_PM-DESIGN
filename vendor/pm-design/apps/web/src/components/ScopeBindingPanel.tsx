import { useEffect, useMemo, useState } from "react";
import {
  listPrdBindingCandidates,
  listPrototypeBindingCandidates,
  type ImpactScope,
  type PrototypeSurfaceKind,
  type ScopeBindingOverride,
} from "../impactScope";

type Props = {
  open: boolean;
  scope: ImpactScope | null;
  prd: string;
  prototypeHtml: string;
  canEdit: boolean;
  busy?: boolean;
  onClose: () => void;
  onSave: (binding: ScopeBindingOverride) => void | Promise<void>;
  onResetAuto: (scopeId: string) => void | Promise<void>;
  existing?: ScopeBindingOverride | null;
};

/** 绑定/链接图标（SVG，无 emoji） */
export function ScopeBindIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

export function ScopeBindingPanel({
  open,
  scope,
  prd,
  prototypeHtml,
  canEdit,
  busy,
  onClose,
  onSave,
  onResetAuto,
  existing,
}: Props) {
  const prdOptions = useMemo(() => listPrdBindingCandidates(prd), [prd]);
  const surfaceOptions = useMemo(
    () => listPrototypeBindingCandidates(prototypeHtml),
    [prototypeHtml],
  );

  const [prdTitle, setPrdTitle] = useState("");
  const [surfaceKey, setSurfaceKey] = useState("");

  useEffect(() => {
    if (!open || !scope) return;
    const prdInit =
      existing?.prdTitle || scope.matchedPrdTitle || scope.title || "";
    let surfInit = "";
    if (existing?.surfaceId) {
      surfInit = `${existing.surfaceKind || "screen"}:${existing.surfaceId}`;
    } else if (scope.overlayId) {
      surfInit = `${scope.surfaceKind || "modal"}:${scope.overlayId}`;
    } else if (scope.screenId) {
      surfInit = `screen:${scope.screenId}`;
    }
    setPrdTitle(prdInit);
    const matchedSurface = surfaceOptions.find(s =>
      s.aliasIds.some(id => `${s.kind}:${id}` === surfInit),
    );
    setSurfaceKey(matchedSurface ? `${matchedSurface.kind}:${matchedSurface.id}` : surfInit);
  }, [open, scope?.id, existing, scope, surfaceOptions]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !scope) return null;

  const parseSurface = (
    key: string,
  ): { kind: PrototypeSurfaceKind; id: string } | null => {
    const i = key.indexOf(":");
    if (i < 0) return null;
    const kind = key.slice(0, i) as PrototypeSurfaceKind;
    const id = key.slice(i + 1);
    if (!id || !["screen", "modal", "drawer"].includes(kind)) return null;
    return { kind, id };
  };

  const statusText = (() => {
    switch (scope.linkStatus) {
      case "ok":
        return scope.bindingMode === "manual"
          ? "已手动关联"
          : "已自动关联";
      case "prd_missing":
        return "尚未找到对应的 PRD 章节";
      case "proto_missing":
        return "尚未找到对应的原型页面";
      case "both_missing":
        return "尚未找到对应的 PRD 章节和原型页面";
      case "stale":
        return "关联已失效，请重新选择章节或原型页面";
      default:
        return "";
    }
  })();

  return (
    <div
      className="share-dialog-backdrop scope-binding-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="share-dialog panel scope-binding-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scope-binding-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <div>
            <h2 id="scope-binding-title">关联 PRD 与原型</h2>
            <p className="meta scope-binding-scope-name">{scope.title}</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>

        <p className="meta scope-binding-status">{statusText}</p>

        <div className="share-dialog-body">
          <label className="scope-binding-field">
            <span>PRD 章节</span>
            <select
              value={prdTitle}
              disabled={!canEdit || busy}
              onChange={(e) => setPrdTitle(e.target.value)}
            >
              <option value="">自动查找对应章节</option>
              {prdOptions.map((o) => (
                <option key={`${o.level}-${o.title}`} value={o.title}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="scope-binding-field">
            <span>原型页面</span>
            <select
              value={surfaceKey}
              disabled={!canEdit || busy}
              onChange={(e) => setSurfaceKey(e.target.value)}
            >
              <option value="">自动查找对应页面</option>
              <optgroup label="整页">
                {surfaceOptions
                  .filter((s) => s.kind === "screen")
                  .map((s) => (
                    <option key={s.id} value={`${s.kind}:${s.id}`}>
                      {s.label}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="弹窗">
                {surfaceOptions
                  .filter((s) => s.kind === "modal")
                  .map((s) => (
                    <option key={s.id} value={`${s.kind}:${s.id}`}>
                      {s.label}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="抽屉">
                {surfaceOptions
                  .filter((s) => s.kind === "drawer")
                  .map((s) => (
                    <option key={s.id} value={`${s.kind}:${s.id}`}>
                      {s.label}
                    </option>
                  ))}
              </optgroup>
            </select>
          </label>

          <p className="meta scope-binding-hint">
            手动关联后，章节改名也不会丢失关联。
          </p>
        </div>

        {canEdit ? (
          <div className="toolbar share-dialog-actions scope-binding-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={async () => {
                const surf = parseSurface(surfaceKey);
                await onSave({
                  scopeId: scope.id,
                  title: scope.title,
                  prdTitle: prdTitle || null,
                  surfaceKind: surf?.kind || existing?.surfaceKind || null,
                  surfaceId: surf?.id || existing?.surfaceId || null,
                  manual: true,
                  // 保留手建目录来源与搭建数据，避免保存关联后左侧条目消失
                  source:
                    existing?.source ||
                    (scope.isManualScope ? "manual" : "requirements"),
                  blocks: existing?.blocks,
                  parentScreenId: existing?.parentScreenId ?? null,
                });
                onClose();
              }}
            >
              {busy ? "保存中…" : "保存关联"}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy || scope.bindingMode !== "manual"}
              onClick={async () => {
                await onResetAuto(scope.id);
                onClose();
              }}
            >
              恢复自动匹配
            </button>
          </div>
        ) : (
          <p className="meta">只读账号无法修改关联</p>
        )}
      </div>
    </div>
  );
}

export function scopeLinkStatusLabel(
  status?: ImpactScope["linkStatus"],
  mode?: ImpactScope["bindingMode"],
): string {
  if (mode === "manual" && status === "ok") return "手动";
  switch (status) {
    case "ok":
      return "已联动";
    case "prd_missing":
      return "PRD未匹配";
    case "proto_missing":
      return "尚未找到对应的原型页面";
    case "both_missing":
      return "未匹配";
    case "stale":
      return "绑定失效";
    default:
      return "";
  }
}
