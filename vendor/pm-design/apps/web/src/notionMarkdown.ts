import { normalizeNotionCalloutMarkdown } from "./clipboardTables";
export type NotionMarkdownImport = {
  markdown: string;
  title: string;
  summary: string;
  hasRelativeAssets: boolean;
};

/** 修正 Notion Markdown 导出中的常见包装，同时保留标准 Markdown。 */
export function normalizeNotionMarkdown(source: string): NotionMarkdownImport {
  const markdown = normalizeNotionCalloutMarkdown(String(source || ""))
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
  const titleMatch = markdown.match(/^#\s+(.+)$/m);
  const title = titleMatch?.[1]?.replace(/[*_`]/g, "").trim() || "";
  const body = markdown.replace(/^#\s+.+$/m, "").replace(/!\[[^\]]*]\([^)]*\)/g, "").replace(/<[^>]+>/g, "").replace(/[#>*_`~|\[\]()]/g, " ").replace(/\s+/g, " ").trim();
  const hasRelativeAssets = /!\[[^\]]*]\((?!https?:\/\/|data:|\/)[^)]+\)/i.test(markdown);
  return { markdown, title, summary: body.slice(0, 180), hasRelativeAssets };
}
