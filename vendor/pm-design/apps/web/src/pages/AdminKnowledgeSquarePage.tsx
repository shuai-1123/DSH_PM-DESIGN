import { ChangeEvent, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { AdminShell } from "../components/AdminShell";
import { MarkdownView } from "../components/MarkdownView";
import { KnowledgeArticleCard, KnowledgeArticleHeader } from "../components/KnowledgeArticlePreview";
import "./KnowledgeSquarePage.css";
import "./KnowledgeSquareTheme.css";
import { TyporaEditor, type TyporaEditorHandle } from "../components/TyporaEditor";
import type { KnowledgeArticle } from "./KnowledgeSquarePage";
import "./AdminReservationsPage.css";
import "./AdminKnowledgeSquarePage.css";
import "./NotionMarkdownCompat.css";
import { normalizeNotionMarkdown } from "../notionMarkdown";

type Draft = {
  id: string;
  title: string;
  category: string;
  summary: string;
  coverImage: string;
  content: string;
  status: "draft" | "published";
  isFeatured: boolean;
};

const EMPTY: Draft = { id: "", title: "", category: "每周学习", summary: "", coverImage: "", content: "# 文章标题\n\n从这里开始编写正文…", status: "draft", isFeatured: false };

function toDraft(article: KnowledgeArticle): Draft {
  return { id: article.id, title: article.title, category: article.category, summary: article.summary, coverImage: article.coverImage, content: article.content || "", status: article.status, isFeatured: article.isFeatured };
}

export function AdminKnowledgeSquarePage() {
  const editorRef = useRef<TyporaEditorHandle>(null);
  const [view, setView] = useState<"edit" | "card" | "article">("edit");
  const [items, setItems] = useState<KnowledgeArticle[]>([]);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY });
  const [uploadCount, setUploadCount] = useState(0);
  const uploading = uploadCount > 0;
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const savedArticle = items.find(item => item.id === draft.id);
  const previewArticle: KnowledgeArticle = {
    ...draft,
    title: draft.title.trim() || "未命名文章",
    category: draft.category.trim() || "未分类",
    summary: draft.summary.trim(),
    coverImage: draft.coverImage.trim(),
    readingMinutes: Math.max(1, Math.ceil(draft.content.trim().replace(/[#>*_`\[\]()!-]/g, "").length / 500)),
    authorName: savedArticle?.authorName || "PM Design",
    publishedAt: savedArticle?.publishedAt || null,
    updatedAt: savedArticle?.updatedAt || "",
  };

  async function load(selectId?: string) {
    setLoading(true);
    try {
      const result = await api<{ articles: KnowledgeArticle[] }>("/api/admin/knowledge-square");
      setItems(result.articles || []);
      const selected = result.articles.find((item) => item.id === selectId);
      if (selected) setDraft(toDraft(selected));
    } catch (err) { setError(err instanceof Error ? err.message : "文章加载失败"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function uploadArticleImages(files: File[]) {
    setUploadCount(value => value + 1); setError(""); setMessage("正在上传图片…");
    try {
      for (const file of files) {
        if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error("图片仅支持 PNG、JPG、WebP 或 GIF");
        if (file.size > 8 * 1024 * 1024) throw new Error("图片不能超过 8MB");
      }
      const result = [];
      for (const file of files) {
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("图片读取失败"));
          reader.readAsDataURL(file);
        });
        const uploaded = await api<{url:string}>("/api/admin/knowledge-square/images", {method:"POST", body:JSON.stringify({data})});
        result.push({url:uploaded.url, filename:file.name || "图片"});
      }
      setMessage("图片已上传，保存文章后生效");
      return result;
    } catch (error) {
      setMessage("");
      throw error;
    } finally { setUploadCount(value => value - 1); }
  }

  async function importArticleImageUrls(urls: string[]) {
    setUploadCount(value => value + 1); setError(""); setMessage("正在导入 Notion 图片…");
    try {
      const result: string[] = [];
      for (const url of urls) {
        const uploaded = await api<{url:string}>("/api/admin/knowledge-square/images", {method:"POST", body:JSON.stringify({url})});
        result.push(uploaded.url);
      }
      setMessage("图片已导入，保存文章后生效");
      return result;
    } catch (error) {
      setMessage("");
      throw error;
    } finally { setUploadCount(value => value - 1); }
  }

  function currentDraft(): Draft {
    // Vditor debounces onChange. Read the live document before save/preview so
    // a just-applied formatting command cannot be overwritten by stale state.
    return view === "edit"
      ? { ...draft, content: editorRef.current?.getMarkdown() ?? draft.content }
      : draft;
  }

  function changeView(next: typeof view) {
    if (view === "edit") setDraft(currentDraft());
    setView(next);
  }

  async function save() {
    const snapshot = currentDraft();
    if (!snapshot.title.trim() || !snapshot.category.trim() || !snapshot.content.trim()) {
      setError("请填写文章标题、分类和正文");
      return;
    }
    setDraft(snapshot);
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await api<{ article: KnowledgeArticle }>(snapshot.id ? `/api/admin/knowledge-square/${snapshot.id}` : "/api/admin/knowledge-square", { method: snapshot.id ? "PUT" : "POST", body: JSON.stringify(snapshot) });
      setDraft(toDraft(result.article));
      setMessage(snapshot.status === "published" ? "文章已发布到云端知识广场，桌面用户重新打开或刷新知识广场后即可查看" : "草稿已保存到云端");
      await load(result.article.id);
    } catch (err) { setError(err instanceof Error ? err.message : "保存失败"); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!draft.id || !window.confirm(`确定删除文章“${draft.title}”吗？删除后无法恢复。`)) return;
    setBusy(true);
    try { await api(`/api/admin/knowledge-square/${draft.id}`, { method: "DELETE" }); setDraft({ ...EMPTY }); await load(); setMessage("文章已删除"); }
    catch (err) { setError(err instanceof Error ? err.message : "删除失败"); }
    finally { setBusy(false); }
  }

  function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { setError("封面仅支持 PNG、JPG、WebP 或 GIF"); return; }
    if (file.size > 4 * 1024 * 1024) { setError("封面图片不能超过 4MB"); return; }
    const reader = new FileReader();
    reader.onload = () => setDraft((value) => ({ ...value, coverImage: String(reader.result || "") }));
    reader.readAsDataURL(file);
  }

  function importNotionMarkdown(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name)) { setError("请选择 Notion 导出的 .md 或 .markdown 文件"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const result = normalizeNotionMarkdown(String(reader.result || ""));
      setDraft((value) => ({ ...value, content: result.markdown, title: value.title.trim() || result.title || file.name.replace(/\.(md|markdown|txt)$/i, ""), summary: value.summary.trim() || result.summary }));
      setError("");
      setMessage(result.hasRelativeAssets ? "Notion Markdown 已导入；检测到相对路径图片，请在正文中上传图片或替换为可访问网址。" : "Notion Markdown 已导入，可继续编辑后发布。");
    };
    reader.onerror = () => setError("Notion Markdown 文件读取失败");
    reader.readAsText(file);
  }

  return <AdminShell><main className="reservation-admin admin-knowledge-page">
    <header><div><p className="reservation-admin-eyebrow">CONTENT STUDIO</p><h1>知识广场</h1><p>使用 Markdown 编写文章，兼容 Notion 导出内容，发布后用户可按分类阅读。</p></div><div className="admin-knowledge-header-actions"><label className="admin-knowledge-notion-import"><input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" onChange={importNotionMarkdown}/><span>导入 Notion Markdown</span></label><button disabled={uploading} className="btn-primary" onClick={() => { setView("edit"); setDraft({ ...EMPTY }); setMessage(""); setError(""); }}>+ 新增文章</button></div></header>
    {error ? <p className="reservation-admin-error">{error}</p> : null}{message ? <p className="admin-knowledge-success">{message}</p> : null}
    <div className="admin-knowledge-layout">
      <aside className="admin-knowledge-list"><div className="admin-knowledge-list-title"><strong>全部文章</strong><span>{items.length}</span></div>{loading ? <p>正在加载…</p> : items.length ? items.map((item) => <button disabled={uploading} key={item.id} className={draft.id === item.id ? "is-active" : ""} onClick={() => { setDraft(toDraft(item)); setMessage(""); setError(""); }}><div><strong>{item.title}</strong><span className={`is-${item.status}`}>{item.status === "published" ? "已发布" : "草稿"}</span></div><p>{item.category} · {new Date(item.updatedAt).toLocaleDateString("zh-CN")}</p></button>) : <p>暂无文章，点击右上角新增。</p>}</aside>
      <section className="admin-knowledge-editor">
        <div className="admin-knowledge-view-bar">
          <div className="admin-knowledge-view-switch" role="group" aria-label="文章展示视图">
            {([["edit", "编辑文章"], ["card", "文章卡片"], ["article", "文章预览"]] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={view === value} onClick={() => changeView(value)}>{label}</button>)}
          </div>
          <span>{view === "edit" ? "编辑后可随时切换预览" : "预览包含未保存修改，不会发布文章"}</span>
        </div>
        <div hidden={view !== "edit"}>
        <div className="admin-knowledge-fields"><label className="field admin-knowledge-title"><span>文章标题</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="例如：了解需求评审" maxLength={120} /></label><label className="field"><span>分类</span><input list="knowledge-categories" value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="每周学习" maxLength={30} /><datalist id="knowledge-categories"><option value="每周学习"/><option value="系统学习"/><option value="深度阅读"/><option value="认知打破"/><option value="工具推荐"/></datalist></label><label className="field admin-knowledge-summary"><span>文章摘要</span><textarea rows={2} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} placeholder="用于文章卡片的简短介绍" maxLength={300} /></label><label className="field"><span>封面网址</span><input value={draft.coverImage.startsWith("data:") ? "已上传本地图片" : draft.coverImage} onChange={(event) => setDraft({ ...draft, coverImage: event.target.value === "已上传本地图片" ? draft.coverImage : event.target.value })} placeholder="https://…" /></label><label className="admin-knowledge-upload"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={uploadCover} /><span>上传封面</span></label>{draft.coverImage ? <div className="admin-knowledge-cover"><img src={draft.coverImage} alt="封面预览"/><button onClick={() => setDraft({ ...draft, coverImage: "" })}>移除</button></div> : null}</div>
        <div className="admin-knowledge-md"><div><strong>Markdown 正文</strong><span>兼容 Notion：标题、待办、表格、引用、折叠块、高亮、代码与图片</span></div><TyporaEditor ref={editorRef} disabled={busy} key={draft.id || "new"} value={draft.content} uploadImages={uploadArticleImages} importImageUrls={importArticleImageUrls} onUploadError={setError} onChange={(content) => setDraft(value => ({ ...value, content }))} fillHeight minHeight={480} placeholder="可直接粘贴截图、Notion 内容，或导入 Notion Markdown…" /></div>
        </div>
        {view !== "edit" ? <section className={`admin-knowledge-preview is-${view}`} aria-label={view === "card" ? "文章卡片预览" : "文章正文预览"}>
          <div className="admin-knowledge-preview-note"><strong>{view === "card" ? "广场卡片效果" : "文章阅读效果"}</strong><span>{draft.status === "draft" ? "草稿预览" : "发布前预览"}{draft.isFeatured ? " · 首页精选" : ""}{!previewArticle.publishedAt ? " · 发布日期待发布后显示" : ""}</span></div>
          {view === "card" ? <div className="admin-knowledge-card-stage"><KnowledgeArticleCard article={previewArticle} onOpen={() => setView("article")} /><p>点击卡片查看文章全文；无封面时使用默认封面。</p></div> : <div className="admin-knowledge-reading"><KnowledgeArticleHeader article={previewArticle} /><article className="knowledge-article-body">{draft.content.trim() ? <MarkdownView preserveLineBreaks>{draft.content}</MarkdownView> : <p className="admin-knowledge-preview-empty">暂无正文，返回编辑文章后即可预览。</p>}</article></div>}
        </section> : null}
        <footer className="admin-knowledge-actions"><label><input type="checkbox" checked={draft.isFeatured} onChange={(event) => setDraft({ ...draft, isFeatured: event.target.checked })}/> 设为首页精选</label><label><span>状态</span><select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Draft["status"] })}><option value="draft">草稿</option><option value="published">发布</option></select></label>{draft.id ? <button className="admin-knowledge-delete" onClick={() => void remove()} disabled={uploading || busy}>删除</button> : null}<button className="btn-primary" onClick={() => void save()} disabled={uploading || busy || !draft.title.trim() || !draft.category.trim() || !draft.content.trim()}>{busy ? "保存中…" : draft.status === "published" ? "保存并发布" : "保存草稿"}</button></footer>
      </section>
    </div>
  </main></AdminShell>;
}
