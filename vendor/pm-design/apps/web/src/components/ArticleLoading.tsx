import './ArticleLoading.css';

/** 本地矢量插画，加载状态本身不再依赖图片请求。 */
export function ArticleLoading() {
  return <div className="article-loading" role="status" aria-live="polite">
    <svg className="article-loading-art" viewBox="0 0 220 160" fill="none" aria-hidden="true">
      <ellipse cx="110" cy="140" rx="65" ry="7" fill="#DFE8FA" />
      <circle cx="110" cy="77" r="63" fill="#EDF3FF" />
      <g className="article-loading-spark"><path d="M174 26v12m-6-6h12" stroke="#7EA5F7" strokeWidth="3" strokeLinecap="round"/><circle cx="40" cy="89" r="4" fill="#A9C5FC"/></g>
      <g className="article-loading-sheet">
        <rect x="73" y="23" width="78" height="101" rx="10" fill="#DAE6FF" transform="rotate(9 112 74)" />
        <rect x="65" y="20" width="78" height="101" rx="10" fill="white" stroke="#C7D8F8" strokeWidth="1.5" />
        <rect x="79" y="36" width="25" height="7" rx="3.5" fill="#3675F0" />
        <path d="M79 56h49M79 67h39M79 78h45" stroke="#DBE6F9" strokeWidth="4" strokeLinecap="round" />
        <path className="article-loading-ink" d="M79 91h35" stroke="#8FB0F5" strokeWidth="4" strokeLinecap="round" pathLength="1" />
      </g>
      <path d="M48 109c24-9 42-5 62 5 20-10 38-14 62-5v27c-24-7-42-4-62 4-20-8-38-11-62-4v-27Z" fill="#3675F0" />
      <path d="M53 103c21-5 39-1 57 9 18-10 36-14 57-9v26c-21-5-39-1-57 9-18-10-36-14-57-9v-26Z" fill="white" stroke="#B5CDF9" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M110 113v24M64 113c12-1 23 2 33 7m-33 2c12-1 23 2 33 7m26-9c10-5 21-8 33-7m-33 16c10-5 21-8 33-7" stroke="#D2E1FB" strokeWidth="2" strokeLinecap="round" />
    </svg>
    <span className="article-loading-label">正在加载文章<span className="article-loading-dots" aria-hidden="true"><i/><i/><i/></span></span>
    <span className="article-loading-hint">精彩内容，即将展开</span>
  </div>;
}
