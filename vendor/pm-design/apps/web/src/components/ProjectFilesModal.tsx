import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiUrl, getToken } from "../api";
import { uploadAttachmentFiles } from "./ChatContextBar";

export type ProjectFileItem = {
  id: string;
  filename: string;
  mime: string;
  size: number;
  createdAt: string;
};

type Props = {
  projectId: string;
  open: boolean;
  canEdit: boolean;
  onClose: () => void;
};

function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** 需求附件：页面居中弹窗，可上传 / 删除 */
export function ProjectFilesModal({
  projectId,
  open,
  canEdit,
  onClose,
}: Props) {
  const [files, setFiles] = useState<ProjectFileItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await api<{ attachments: ProjectFileItem[] }>(
      `/api/projects/${projectId}/attachments?kind=file`,
    );
    setFiles(r.attachments || []);
  }, [projectId]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setMsg("");
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载附件失败");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  async function onUpload(list: FileList | null) {
    if (!canEdit || !list?.length) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await uploadAttachmentFiles(projectId, list, [], { kind: "file" });
      await load();
      setMsg(`已上传 ${list.length} 个附件`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "上传失败");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onDelete(id: string, name: string) {
    if (!canEdit) return;
    if (!window.confirm(`确定删除附件「${name}」？`)) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/projects/${projectId}/attachments/${id}`, {
        method: "DELETE",
      });
      await load();
      setMsg("已删除");
    } catch (e) {
      setError(e instanceof Error ? e.message : "删除失败");
    } finally {
      setBusy(false);
    }
  }

  function onDownload(f: ProjectFileItem) {
    const token = getToken();
    const base = apiUrl(
      `/api/projects/${projectId}/attachments/${f.id}/file?download=1`,
    );
    const href = token
      ? `${base}${base.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`
      : base;
    const a = document.createElement("a");
    a.href = href;
    a.download = f.filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  if (!open) return null;

  return (
    <div
      className="share-dialog-backdrop pm-files-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pm-files-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="share-dialog panel pm-files-dialog">
        <div className="share-dialog-head">
          <h2 id="pm-files-title">附件</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>
        <p className="meta share-dialog-desc">
          上传需求相关文件（单个不超过 8MB）。分享后，对方可在分享页下载这些附件。
        </p>
        <div className="share-dialog-body pm-files-body">
          {canEdit ? (
            <div className="pm-files-toolbar">
              <input
                ref={inputRef}
                type="file"
                multiple
                hidden
                onChange={(e) => void onUpload(e.target.files)}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                {busy ? "处理中…" : "上传附件"}
              </button>
            </div>
          ) : null}
          {error ? <p className="error">{error}</p> : null}
          {msg ? <p className="meta">{msg}</p> : null}
          {files.length ? (
            <ul className="pm-files-list">
              {files.map((f) => (
                <li key={f.id} className="pm-files-item">
                  <div className="pm-files-item-main">
                    <button
                      type="button"
                      className="pm-files-name"
                      title="下载"
                      onClick={() => onDownload(f)}
                    >
                      {f.filename}
                    </button>
                    <span className="meta">{formatSize(f.size)}</span>
                  </div>
                  <div className="pm-files-item-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      onClick={() => onDownload(f)}
                    >
                      下载
                    </button>
                    {canEdit ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={busy}
                        onClick={() => void onDelete(f.id, f.filename)}
                      >
                        删除
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="meta">暂无附件，点击「上传附件」添加。</p>
          )}
        </div>
      </div>
    </div>
  );
}
