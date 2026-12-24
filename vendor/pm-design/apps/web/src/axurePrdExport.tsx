import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isScopeIdMarkerText } from './scopeIdMarker';

/** Render Markdown as layout/text, not a screenshot, for the editable exporter. */
export function buildAxurePrdHtml(markdown: string): string {
  // Binding metadata belongs to the saved PRD, not the exported document.
  const content = markdown.split(/\r?\n/).filter(line => !isScopeIdMarkerText(line)).join('\n');
  const body = renderToStaticMarkup(<ReactMarkdown skipHtml remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>);
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;background:#fff;color:#263247}
    body{padding:32px;font:14px/1.8 Arial,"Microsoft YaHei",sans-serif;overflow:visible}
    h1{font-size:26px}h2{font-size:21px}h3{font-size:17px}h1,h2,h3,h4{line-height:1.6;margin:24px 0 12px}
    p,ul,ol,blockquote,pre,table{margin:12px 0}li{margin:6px 0}p,li,td,th{overflow-wrap:anywhere}
    table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #dbe2ec;padding:10px;vertical-align:top}th{background:#f1f5fa;text-align:left}
    blockquote{border-left:3px solid #a9bfdc;padding:2px 16px;color:#65748a}
    pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f7fa;padding:16px;border-radius:6px}code{font-family:monospace}
    img{max-width:100%;height:auto}a{color:#3976cf}hr{border:0;border-top:1px solid #dbe2ec;margin:24px 0}
  </style></head><body>${body}</body></html>`;
}
