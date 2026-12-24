import { useMemo, useState } from "react";
import {
  buildPmFigmaExport,
  copyPmFigmaExport,
  downloadPmFigmaExport,
  enrichExportWithLayers,
  type PmFigmaExportPayload,
} from "../figmaExport";

type Props = {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  prototypeHtml: string;
  prd: string;
  requirements: string;
};

/**
 * 原型工作室：导出可编辑 Figma 图层。
 */
export function FigmaExportDialog({
  open,
  onClose,
  projectId,
  projectName,
  prototypeHtml,
  prd,
  requirements,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [lastPayload, setLastPayload] = useState<PmFigmaExportPayload | null>(
    null,
  );

  const preview = useMemo(() => {
    if (!open) return null;
    try {
      return buildPmFigmaExport({
        projectId,
        projectName,
        prototypeHtml,
        prd,
        requirements,
      });
    } catch {
      return null;
    }
  }, [open, projectId, projectName, prototypeHtml, prd, requirements]);

  if (!open) return null;

  async function preparePayload(): Promise<PmFigmaExportPayload> {
    const base = buildPmFigmaExport({
      projectId,
      projectName,
      prototypeHtml,
      prd,
      requirements,
    });
    if (!base.screens.length) {
      throw new Error("未能拆出屏幕，请确认原型里有带 data-scope 的 .screen");
    }
    setProgress(`正在转换图层 0/${base.screens.length}…`);
    const enriched = await enrichExportWithLayers(base, (done, total) => {
      setProgress(`正在转换图层 ${done}/${total}…`);
    });
    const ok = enriched.screens.filter((s) => s.layers).length;
    setLastPayload(enriched);
    if (!ok) {
      setProgress("");
      // 仍返回：文件含 HTML，可用社区插件兜底
      setMsg(
        "本机图层转换未成功，文件仍含各屏 HTML，可在 Figma 用社区 HTML to Figma 插件导入。",
      );
    }
    return enriched;
  }

  async function onDownload() {
    setBusy(true);
    setError("");
    setMsg("");
    setProgress("");
    try {
      if (!prototypeHtml.trim()) {
        setError("当前没有原型内容，请先生成原型");
        return;
      }
      const p = await preparePayload();
      downloadPmFigmaExport(p);
      const ok = p.screens.filter((s) => s.layers).length;
      setMsg(
        ok === p.screens.length ? "已下载，可在 Figma 插件中导入" : `已下载，${p.screens.length - ok} 个页面未完成图层转换`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "导出失败");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  async function onCopy() {
    setBusy(true);
    setError("");
    setMsg("");
    setProgress("");
    try {
      if (!prototypeHtml.trim()) {
        setError("当前没有原型内容，请先生成原型");
        return;
      }
      const p = lastPayload?.screens.some((s) => s.layers)
        ? lastPayload
        : await preparePayload();
      await copyPmFigmaExport(p);
      setMsg("已复制，可在 Figma 插件中粘贴");
    } catch (e) {
      setError(e instanceof Error ? e.message : "复制失败");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  const screenCount = preview?.screens.length ?? 0;

  return (
    <div className="share-dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="share-dialog panel figma-export-dialog figma-export-visual"
        role="dialog"
        aria-labelledby="figma-export-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="figma-export-title">导出到 Figma</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>
        <div className="share-dialog-body">
          <div className={`figma-export-art${busy ? " is-converting" : ""}${msg && !error && !busy ? " is-complete" : ""}`} aria-hidden="true">
            <svg viewBox="0 0 360 180" fill="none">
              <rect x="35" y="34" width="112" height="112" rx="14" fill="white" stroke="#d1daf1"/>
              <rect x="48" y="48" width="86" height="13" rx="4" fill="#e8edfb"/>
              <rect x="48" y="72" width="25" height="59" rx="5" fill="#dce7ff"/>
              <path d="M85 79h35M85 93h28M85 107h35M85 121h22" stroke="#b8c8e6" strokeWidth="4" strokeLinecap="round"/>
              <path d="M164 90h42m-8-8 8 8-8 8" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle className="figma-export-particle" cx="166" cy="90" r="4" fill="var(--accent)"/>
              <g className="figma-export-pieces">
                <rect x="232" y="42" width="34" height="32" rx="16" fill="#f57669"/>
                <rect x="266" y="42" width="34" height="32" rx="16" fill="#ffac9f"/>
                <rect x="232" y="74" width="34" height="32" rx="16" fill="#a17aef"/>
                <circle cx="283" cy="90" r="16" fill="#64b5f6"/>
                <path d="M232 122a16 16 0 0 1 16-16h18v16a17 17 0 0 1-34 0" fill="#61caa4"/>
              </g>
              {msg && !error && !busy ? <g><circle cx="308" cy="137" r="20" fill="#31ad78" stroke="white" strokeWidth="4"/><path d="m299 137 6 6 11-12" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></g> : null}
            </svg>
          </div>
          <div className="figma-export-status" role="status" aria-live="polite">
            {busy ? <><span className="axure-status-spinner"/>{progress || "正在转换…"}</> : error ? null : msg || `${screenCount} 个页面 · 原型与 PRD`}
          </div>
          {error ? <div className="error" role="alert">{error}</div> : null}
          <p className="figma-export-hint">在 Figma 中运行「PM Design → Figma」插件，导入文件或粘贴内容。</p>
          <details className="figma-export-help">
            <summary>首次使用：安装插件</summary>
            <p>在「设置」下载插件并解压，然后在 Figma 的 Plugins → Development → Import plugin from manifest 中选择 manifest.json。</p>
          </details>
        </div>

        <div className="share-dialog-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !prototypeHtml.trim()}
            onClick={() => void onDownload()}
          >
            {busy ? "转换中…" : "下载文件"}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || !prototypeHtml.trim()}
            onClick={() => void onCopy()}
          >
            复制内容
          </button>
        </div>
      </div>
    </div>
  );
}
