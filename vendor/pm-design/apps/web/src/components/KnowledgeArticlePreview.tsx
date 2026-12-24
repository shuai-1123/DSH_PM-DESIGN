import { useAuthImageSrc } from "../authImages";
import type { KnowledgeArticle } from "../pages/KnowledgeSquarePage";

export function formatKnowledgeDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}`;
}

export function KnowledgeArticleCard({ article, onOpen }: { article: KnowledgeArticle; onOpen: () => void }) {
  const cover = useAuthImageSrc(article.coverImage);
  return <article className="knowledge-card" role="button" tabIndex={0} aria-label={`阅读全文：${article.title}`} onClick={onOpen} onKeyDown={event => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); }
  }}>
    <div className="knowledge-card-cover">{cover ? <img src={cover} alt="" /> : <div className="knowledge-cover-fallback"><span>PM</span><strong>{article.title.slice(0, 12)}</strong></div>}</div>
    <div className="knowledge-card-copy"><span className="knowledge-card-category">{article.category}</span><h3>{article.title}</h3><p>{article.summary || "点击阅读文章全文"}</p><div><time>{formatKnowledgeDate(article.publishedAt)}</time><span>◷ {article.readingMinutes} 分钟</span></div></div>
    <footer><b>阅读全文</b><span>→</span></footer>
  </article>;
}

export function KnowledgeArticleHeader({ article }: { article: KnowledgeArticle }) {
  return <header className="knowledge-article-header"><time>{formatKnowledgeDate(article.publishedAt)}</time><span>{article.category} · {article.readingMinutes} 分钟阅读</span><h1>{article.title}</h1><p>{article.summary}</p></header>;
}
