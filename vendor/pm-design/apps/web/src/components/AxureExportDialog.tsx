import { useEffect, useRef, useState } from 'react';
import { AXURE_RUNTIME_FONT_LINK, buildAxureRuntimeExport } from '../axureRuntimeExport';

type Props = { html: string; title: string; screenId?: string; overlayId?: string; mobile: boolean; onClose: () => void };

export function AxureExportDialog({ onClose, ...input }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  async function copy(runtimeLink = false) {
    setBusy(true); setStatus(''); setError('');
    try {
      const text = runtimeLink ? AXURE_RUNTIME_FONT_LINK : buildAxureRuntimeExport(input).clipboard;
      await navigator.clipboard.writeText(text);
      setStatus(runtimeLink ? 'Runtime 配置已复制，请粘贴到 Axure 的字体链接设置中。' : '组件已复制，请到 Axure 画布粘贴，再通过 HTTP 预览验证交互。');
    } catch (e) { setError(e instanceof Error ? e.message : '复制失败，请重试'); }
    finally { setBusy(false); }
  }
  return <dialog ref={ref} className="share-dialog panel figma-export-dialog" aria-labelledby="axure-export-title" onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="share-dialog-head"><h2 id="axure-export-title">复制到 Axure · 交互试验版</h2><button type="button" className="btn btn-ghost" onClick={onClose}>关闭</button></div>
    <div className="share-dialog-body">
      <p>导出「{input.title}」，以当前页面为入口，保留相关页面及脚本，支持原型内跳转。</p>
      <ol className="figma-export-steps">
        <li>首次使用：在 Axure 的「发布 → 生成 HTML → 设置 → 字体 → 添加字体」中填入 Runtime 配置链接（包含引号）。<button type="button" className="btn" disabled={busy} onClick={() => void copy(true)}>复制 Runtime 配置</button></li>
        <li>点击下方按钮，回到 Axure 画布粘贴组件。官方提示需使用构建号 3743 及以上版本。</li>
        <li>通过 Axure 的 HTTP 预览或托管链接打开，检查按钮、弹窗及页面跳转。直接打开 file:// 文件可能无法加载 Runtime 数据。</li>
      </ol>
      <p className="meta">依赖在线 Axhub Runtime。内部控件仍由网页运行，不是 Axure 原生元件。外部图片、接口、相对路径及依赖浏览器存储的交互可能需要适配；尚未完成 Axure 客户端实测。</p>
      {status ? <p role="status">{status}</p> : null}
      {error ? <p className="error" role="alert">{error}</p> : null}
    </div>
    <div className="share-dialog-head"><button type="button" className="btn" onClick={onClose}>取消</button><button type="button" className="btn btn-primary" disabled={busy || !input.html.trim()} onClick={() => void copy()}>{busy ? '正在准备…' : '复制交互原型到 Axure'}</button></div>
  </dialog>;
}
