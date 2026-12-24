import { ensureBuilderAssets } from "../scopeBuilder";
import { cleanPrototypeHtmlForPreview } from "../prototypeSanitize";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, isPersonalEdition } from "../api";
import { ScaledPrototypeFrame } from "./ScaledPrototypeFrame";
import { activatePrototypeScope } from "../impactScope";

type Item = { platform?: "web" | "mobile"; id: string; title: string; aliases: string[]; kind: string; sourceSurfaceId: string; surfaceIds: string[]; sourceScopeId?: string | null; prototypeMode: "ai" | "manual"; sourceProjectName: string };
const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();
export function PrototypeLibraryPicker({ title, kind, platform = "web", busy, onClose, onApply }: {
  title: string; kind: string; platform?: "web" | "mobile"; busy: boolean; onClose: () => void; onApply: (id: string) => Promise<boolean>;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [listPage,setListPage]=useState({page:1,hasMore:false});
  const [moreVersion,setMoreVersion]=useState(0);
  const teamMode=!isPersonalEdition();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [preview, setPreview] = useState<{ id: string; html: string } | null>(null);
  // Never mount a new iframe with the previous selection's document.
  const html = preview?.id === selected ? preview.html : "";
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const [importStage, setImportStage] = useState("");
  const previewCache = useRef(new Map<string,string>());
  const importTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (importTimerRef.current != null) window.clearInterval(importTimerRef.current);
  }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSelected("");
    if(!moreVersion)setItems([]);
    const page=moreVersion?listPage.page+1:1;
    api<{items: Item[];pagination?:{page:number;hasMore:boolean}}>(teamMode?`/api/prototype-library?page=${page}&pageSize=50&kind=${kind}&platform=${platform}&q=${encodeURIComponent(query.trim())}`:"/api/prototype-library").then(r => {
      if (cancelled) return;
      const list = r.items.filter(i => i.kind === kind && (i.platform || "web") === platform);
      setItems(previous=>moreVersion?[...previous,...list.filter(item=>!previous.some(old=>old.id===item.id))]:list);
      setListPage(r.pagination||{page:1,hasMore:false});
      const hit = list.find(i => [i.title, ...i.aliases].some(a => norm(a) === norm(title)))
        || list.find(i => [i.title, ...i.aliases].some(a => norm(a).includes(norm(title))));
      if (hit) setSelected(hit.id);
    }).catch(e => { if (!cancelled) setError(e.message); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [title, kind, platform,teamMode,query,moreVersion]);
  useEffect(() => {
    setError("");
    setPreview(null);
    if (!selected) { setPreviewLoading(false); return; }
    const cached=previewCache.current.get(selected);
    if(cached){setPreview({ id: selected, html: cached });setPreviewLoading(false);return;}
    let cancelled = false;
    setPreviewLoading(true);
    api<{item: Item & {html: string}}>(`/api/prototype-library/${selected}`).then(r => {
      if (cancelled) return;
      // Scope records are already prepared at write time. Re-running the AI
      // artifact cleaner can discard valid child pages or the selected root.
      const preview = r.item.html;
      if (!preview.trim()) throw new Error("该影响范围没有可预览的原型内容");
      if(previewCache.current.size>=4)previewCache.current.delete(previewCache.current.keys().next().value!);
      previewCache.current.set(selected,preview);
      setPreview({ id: selected, html: preview });
    }).catch(e => { if (!cancelled) setError(e.message); }).finally(() => { if (!cancelled) setPreviewLoading(false); });
    return () => { cancelled = true; };
  }, [selected]);
  const filtered = useMemo(() => items.filter(i => [i.title, ...i.aliases].some(a => norm(a).includes(norm(query)))), [items, query]);
  async function applySelected() {
    if (!selected || busy || importProgress > 0) return;
    setError("");
    setImportProgress(8);
    setImportStage("正在准备原型资源…");
    importTimerRef.current = window.setInterval(() => {
      setImportProgress((current) => {
        const next = Math.min(90, current + (current < 45 ? 9 : current < 75 ? 5 : 2));
        setImportStage(next < 45 ? "正在整理页面与交互…" : next < 75 ? "正在写入正式原型…" : "正在刷新预览…");
        return next;
      });
    }, 320);
    const applied = await onApply(selected);
    if (importTimerRef.current != null) window.clearInterval(importTimerRef.current);
    importTimerRef.current = null;
    if (!applied) {
      setImportProgress(0);
      setImportStage("");
      return;
    }
    setImportStage("导入完成，正在回显…");
    setImportProgress(100);
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    onClose();
  }
  return createPortal(<div className="modal-backdrop proto-lib-modal" onClick={() => !busy && onClose()}>
    <div className="panel proto-lib-import-panel" role="dialog" aria-modal="true" aria-label="从原型库选择" onClick={e => e.stopPropagation()}>
      <h3>从原型库选择</h3>
      {error && <p role="alert">{error}</p>}
      <div className="prototype-library-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input aria-label="搜索影响范围" placeholder="搜索影响范围名称" value={query} onChange={e => {setQuery(e.target.value);setMoreVersion(0);}} disabled={busy}/>
      </div>
      {importProgress > 0 ? <div className="prototype-library-apply-progress" role="status" aria-live="polite">
        <div className="prototype-library-apply-progress-head"><span>{importStage}</span><strong>{importProgress}%</strong></div>
        <div className="prototype-library-apply-progress-track"><span style={{width: `${importProgress}%`}} /></div>
      </div> : null}
      <div className="proto-lib-import-split prototype-library-picker-split">
        <div className="proto-lib-import-list">
          {loading ? <p>加载中…</p> : filtered.length ? filtered.map(i => <label key={i.id} className={`proto-lib-import-row prototype-library-choice${selected === i.id ? " is-selected" : ""}`}>
            <input type="radio" name="library-prototype" checked={selected === i.id} onChange={() => setSelected(i.id)} disabled={busy}/>
            <span className="prototype-library-choice-copy">
              <span className="prototype-library-choice-title" title={i.title}>{i.title}</span>
              <small className="prototype-library-choice-source" title={i.sourceProjectName}>{i.sourceProjectName}</small>
            </span>
          </label>) : <p className="meta">{items.length ? "没有匹配的原型，可修改搜索词。" : `暂无${platform === "mobile" ? "移动端" : "桌面端"}的原型`}</p>}
          {listPage.hasMore&&<button className="btn" type="button" disabled={loading} onClick={()=>setMoreVersion(value=>value+1)}>加载更多原型</button>}
        </div>
        <div className="proto-lib-import-preview"><ScaledPrototypeFrame key={`${selected || "empty"}:${html ? "ready" : "loading"}`} html={html} loading={Boolean(selected) && (previewLoading || (!error && !html))} loadingText="正在加载原型…" emptyText={!loading && !items.length ? `暂无${platform === "mobile" ? "移动端" : "桌面端"}的原型` : "选择左侧原型预览"} designWidth={1280} designHeight={800}/></div>
      </div>
      <div className="toolbar" style={{justifyContent: "flex-end", marginTop: 16}}>
        <button className="btn" onClick={onClose} disabled={busy}>取消</button>
        <button className="btn btn-primary" disabled={!selected || busy || importProgress > 0 || previewLoading || !html} onClick={() => void applySelected()}>{busy || importProgress > 0 ? "导入中…" : "使用此原型"}</button>
      </div>
    </div>
  </div>, document.body);
}
