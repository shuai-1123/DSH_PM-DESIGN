import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { safeReleaseImage, type ReleaseHighlight } from '../releaseHighlights';

export function ReleaseHighlightsDialog({ version, items, onClose, onComplete, preview = false }: {
  version: string; items: ReleaseHighlight[]; onClose: () => void; onComplete: () => Promise<void> | void; preview?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedImage, setFailedImage] = useState('');
  const root = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  busyRef.current = busy;
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    const background = Array.from(document.body.children).filter((node): node is HTMLElement => node instanceof HTMLElement && !node.contains(root.current));
    const previousInert = background.map(node => node.inert);
    background.forEach(node => { node.inert = true; });
    document.body.style.overflow = 'hidden';
    root.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); if (!busyRef.current) closeRef.current(); }
      if (event.key !== 'Tab') return;
      const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], [tabindex="0"]') || []);
      const first = nodes[0], last = nodes.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === root.current)) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { background.forEach((node, i) => { node.inert = previousInert[i]; }); document.body.style.overflow = overflow; document.removeEventListener('keydown', key); previous?.focus?.(); };
  }, []);
  const item = items[Math.min(index, items.length - 1)];
  if (!item) return null;
  const image = safeReleaseImage(item.imageUrl);
  async function finish() {
    setBusy(true); setError('');
    try { await onComplete(); } catch { setError('未能记录已读状态，请重试。'); } finally { setBusy(false); }
  }
  return createPortal(<div className="release-highlights-backdrop">
    <section ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="release-highlights-title" className="release-highlights-dialog">
      <header><div><h2 id="release-highlights-title">{preview ? '更新内容预览' : '新版本更新'}</h2><span>v{version || '待填写'}</span></div><button type="button" aria-label="稍后查看更新内容" onClick={onClose} disabled={busy}>×</button></header>
      <main key={item.id + index} className="release-highlight-content" aria-live="polite">
        <div className="release-highlight-heading"><span className="release-category">{item.category || '更新'}</span><h3>{item.title || '更新标题'}</h3></div>
        <p>{item.description || '在这里展示这项更新的详细说明。'}</p>
        {image && failedImage !== image ? <div className="release-highlight-image"><img src={image} alt={`${item.title || '更新内容'}示意图`} onError={() => setFailedImage(image)} referrerPolicy="no-referrer" /></div> : image ? <div className="release-highlight-image-error">配图暂时无法加载，您仍可继续阅读更新说明。</div> : null}
      </main>
      <footer>{error && <p className="form-error" role="alert">{error}</p>}<div className="release-highlight-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>{preview ? '关闭预览' : '稍后再看'}</button>
        <div><button type="button" className="btn" disabled={index === 0 || busy} onClick={() => setIndex(i => i - 1)}>上一条</button>
        {index < items.length - 1 ? <button type="button" className="btn btn-primary" onClick={() => setIndex(i => i + 1)}>下一条（{index + 1}/{items.length}）</button> : <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void finish()}>{busy ? '保存中…' : preview ? `完成预览（${index + 1}/${items.length}）` : `开始使用（${index + 1}/${items.length}）`}</button>}</div>
      </div></footer>
    </section>
  </div>, document.body);
}

const REPLAY = 'pm-show-installed-release';
export function InstalledReleaseHighlights() {
  const [release, setRelease] = useState<{ version: string; items: ReleaseHighlight[] } | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = window.pmDesignDesktop;
    if (!desktop?.getReleaseHighlights) return;
    let cancelled = false;
    const load = (force: boolean) => desktop.getReleaseHighlights!().then(data => {
      if (cancelled || !data?.items?.length) return;
      setRelease(data);
      if (force || !data.acknowledged) setOpen(true);
    }).catch(() => undefined);
    void load(false);
    const replay = () => { void load(true); };
    window.addEventListener(REPLAY, replay);
    return () => { cancelled = true; window.removeEventListener(REPLAY, replay); };
  }, []);
  if (!open || !release) return null;
  return <ReleaseHighlightsDialog {...release} onClose={() => setOpen(false)} onComplete={async () => {
    const result = await window.pmDesignDesktop?.acknowledgeReleaseHighlights?.(release.version);
    if (!result?.ok) throw new Error('未保存');
    setOpen(false);
  }} />;
}

export function ReleaseHighlightsLauncher({iconOnly=false}:{iconOnly?:boolean}) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let disposed = false;
    void window.pmDesignDesktop?.getReleaseHighlights?.().then(data => { if (!disposed) setAvailable(Boolean(data?.items?.length)); }).catch(() => undefined);
    return () => { disposed = true; };
  }, []);
  if (iconOnly) return <button className="home-update-icon" type="button" title={available ? "查看本版本更新内容" : "暂无本版本更新内容"} aria-label="查看本版本更新内容" disabled={!available} onClick={() => window.dispatchEvent(new Event(REPLAY))}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M6.1 6.1a8 8 0 0 1 13.2 3M17.9 17.9a8 8 0 0 1-13.2-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg><span>更新内容</span></button>;
  return available ? <button className="btn btn-ghost" type="button" onClick={() => window.dispatchEvent(new Event(REPLAY))}>查看本版本更新内容</button> : null;
}
