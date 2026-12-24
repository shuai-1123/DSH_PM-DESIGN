import {EmptyState} from "../components/EmptyState";
import { ArticleLoading } from "../components/ArticleLoading";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api,apiToken,apiUrl } from "../api";
import {knowledgeSquareCache as cache} from "../knowledgeSquareCache";
import { KnowledgeArticleCard, KnowledgeArticleHeader, formatKnowledgeDate } from "../components/KnowledgeArticlePreview";
import { appNavItems } from "../appNav";
import { MarkdownView } from "../components/MarkdownView";
import { WorkspaceShell } from "../components/WorkspaceShell";
import "./KnowledgeSquarePage.css";
import "./KnowledgeSquareTheme.css";
import "./NotionMarkdownCompat.css";

export type KnowledgeArticle = {
  id: string;
  title: string;
  category: string;
  summary: string;
  coverImage: string;
  content?: string;
  status: "draft" | "published";
  isFeatured: boolean;
  readingMinutes: number;
  authorName: string;
  publishedAt: string | null;
  updatedAt: string;
};

export function KnowledgeSquarePage() {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; count: number }>>([]);
  const [active, setActive] = useState("");
  const [query, setQuery] = useState("");
  const [article, setArticle] = useState<KnowledgeArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeHeading, setActiveHeading] = useState(0);
  const [headings, setHeadings] = useState<Array<{ title: string; level: number; element: HTMLElement }>>([]);
  const articleBodyRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    cache.scope(apiUrl('/api/knowledge-square')+'|'+apiToken('/api/knowledge-square'));
    let timer:ReturnType<typeof setTimeout>|undefined;
    setError("");
    if (articleId) {
      const key=`/api/knowledge-square/${articleId}`;
      const cached=cache.get<{article:KnowledgeArticle}>(key);
      setArticle(cached?.article??null);
      setLoading(!cached);
      api<{ article: KnowledgeArticle }>(`/api/knowledge-square/${articleId}`, { signal })
        .then((result) => { if (!signal.aborted) {cache.set(key,result);setArticle(result.article);} })
        .catch((err) => { if (!signal.aborted) {cache.remove(key);setArticle(null);setError(err instanceof Error ? err.message : "文章加载失败");} })
        .finally(() => { if (!signal.aborted) setLoading(false); });
    } else {
      const params = new URLSearchParams();
      if (active) params.set("category", active);
      if (query.trim()) params.set("q", query.trim());
      const key=`/api/knowledge-square?${params}`;
      const cached=cache.get<{articles:KnowledgeArticle[];categories:Array<{name:string;count:number}>}>(key);
      setArticles(cached?.articles??[]);setCategories(cached?.categories??[]);
      setLoading(!cached);
      const load=()=>{void api<{ articles: KnowledgeArticle[]; categories: Array<{ name: string; count: number }> }>(key, { signal })
        .then((result) => { if (!signal.aborted) { cache.set(key,result);setArticles(result.articles || []); setCategories(result.categories || []); } })
        .catch((err) => { if (!signal.aborted) {cache.remove(key);setArticles([]);setCategories([]);setError(err instanceof Error ? err.message : "知识广场加载失败");} })
        .finally(() => { if (!signal.aborted) setLoading(false); });
      };
      if(query.trim())timer=setTimeout(load,250);else load();
    }
    return () => {clearTimeout(timer);controller.abort();};
  }, [articleId, active, query]);

  const featured = useMemo(() => articles.find((item) => item.isFeatured) || articles[0], [articles]);
  useEffect(() => {
    setActiveHeading(0);
    // Read the rendered headings: Markdown emphasis/links are already resolved,
    // and heading-like text in code blocks cannot become a spurious TOC entry.
    const nodes = !loading && !error && article
      ? Array.from(articleBodyRef.current?.querySelectorAll<HTMLElement>("h2,h3") || [])
      : [];
    setHeadings(nodes.map(element => ({
      title: element.textContent?.trim() || "",
      level: Number(element.tagName.slice(1)),
      element,
    })));
    if (!nodes.length) return;
    const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;
        const index = nodes.indexOf(visible.target as HTMLElement);
        if (index >= 0) setActiveHeading(index);
      }, { root: articleBodyRef.current, rootMargin: "-8% 0px -72% 0px", threshold: 0 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [article, loading, error]);

  function jumpToHeading(index: number) {
    const target = headings[index]?.element;
    const body = articleBodyRef.current;
    if (!target || !body) return;
    setActiveHeading(index);
    body.scrollTo({ top: body.scrollTop + target.getBoundingClientRect().top - body.getBoundingClientRect().top - body.clientTop - 24, behavior: "smooth" });
  }

  return <WorkspaceShell items={appNavItems()}>
    <div className={`od-main knowledge-square-page${articleId ? " is-reading" : ""}${loading ? " is-loading" : ""}`}>
      {articleId ? <main className="knowledge-article-page">
        <button className="knowledge-back" onClick={() => navigate("/knowledge-square")}>← 返回知识广场</button>
        {loading ? <ArticleLoading /> : error ? <div className="error">{error}</div> : article ? <>
          <KnowledgeArticleHeader article={article} />
          <div className="knowledge-article-layout"><article className="knowledge-article-body" ref={articleBodyRef}><MarkdownView preserveLineBreaks>{article.content || ""}</MarkdownView></article>{headings.length ? <aside className="knowledge-article-toc"><strong>目录</strong>{headings.map((heading, index) => <button type="button" data-heading-level={heading.level} className={activeHeading === index ? "is-active" : ""} onClick={() => jumpToHeading(index)} key={`${heading.title}-${index}`}>{heading.title}</button>)}</aside> : null}</div>
        </> : null}
      </main> : <main className="knowledge-square-home">
        <WorkspacePageHeader title="知识广场" eyebrow="KNOWLEDGE SQUARE" contained actions={<label className="workspace-page-header-search"><span aria-hidden>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索文章标题、摘要或正文…" aria-label="搜索文章" /></label>} />
        {error ? <div className="error">{error}</div> : null}
        {!loading && featured ? <section className="knowledge-featured" onClick={() => navigate(`/knowledge-square/${featured.id}`)}><div className="knowledge-featured-copy"><span className="knowledge-featured-eyebrow">PM 成长研究所</span><h2>成长专栏</h2><p>产品经理终身学习阵地：精选方法、系统路线与深度阅读，持续精进产品能力。</p><div><b>最新文章 · {formatKnowledgeDate(featured.publishedAt)}</b><span>{featured.title}</span></div></div><div className="knowledge-featured-art" aria-hidden><span className="knowledge-art-sheet is-back"/><span className="knowledge-art-sheet is-front"><i/><i/><i/></span><span className="knowledge-art-book">⌁</span></div></section> : null}
        <div className="knowledge-category-row"><button className={!active ? "is-active" : ""} onClick={() => setActive("")}>全部文章</button>{categories.map((category) => <button key={category.name} className={active === category.name ? "is-active" : ""} onClick={() => setActive(category.name)}>{category.name}<small>{category.count}</small></button>)}</div>
        {loading ? <ArticleLoading /> : articles.length ? <section className="knowledge-card-grid">{articles.map((item) => <KnowledgeArticleCard key={item.id} article={item} onOpen={() => navigate(`/knowledge-square/${item.id}`)} />)}</section> : <EmptyState title="暂无已发布文章" description="文章发布后会显示在这里，稍后再来看看。"/>}
      </main>}
    </div>
  </WorkspaceShell>;
}
