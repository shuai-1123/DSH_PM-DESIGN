import { useEffect, useState } from "react";
import { apiUrl, apiToken, getToken } from "./api";
import { resolveMarkdownImageSrc } from "./markdownImages";

const blobCache = new Map<string, string>();
/** blob: → 可持久化的附件相对路径，防止 getValue 把 blob 写进 Markdown */
const blobToDurableSrc = new Map<string, string>();

/** Only attach credentials to our own article image endpoints. */
export function knowledgeImagePath(src: string): string | null {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  try {
    const url = new URL(src, origin);
    if (!/^\/api\/knowledge-square\/images\/[A-Za-z0-9_-]+\.(png|jpg|gif|webp)$/.test(url.pathname)) return null;
    const apiOrigin = new URL(apiUrl(url.pathname), origin).origin;
    if (url.origin !== origin && url.origin !== apiOrigin) return null;
    return url.pathname;
  } catch { return null; }
}

function isProjectAttachmentPath(src: string): boolean {
  return /\/api\/projects\/[^/]+\/attachments\/[^/]+\/file/i.test(src);
}

function isShareAttachmentPath(src: string): boolean {
  return /\/api\/share\/[^/]+\/attachments\//i.test(src);
}

/** 统一成 /api/share/.../attachments/:id/file */
function normalizeShareAttachmentPath(src: string): string {
  const raw = String(src || "").trim();
  if (!raw) return "";
  const m = raw.match(
    /\/api\/share\/([^/]+)\/attachments\/([A-Za-z0-9_-]+)(?:\/file)?/i,
  );
  if (!m) return raw.startsWith("/") ? raw : `/${raw}`;
  return `/api/share/${m[1]}/attachments/${m[2]}/file`;
}

function rememberBlobMapping(blobUrl: string, durableSrc: string) {
  const blob = String(blobUrl || "").trim();
  const durable = String(durableSrc || "").trim().split("?")[0];
  if (!blob.startsWith("blob:") || !durable) return;
  blobToDurableSrc.set(blob, durable);
}

/** 把 Markdown 里误写入的 blob: 换回附件路径 */
export function rewriteBlobUrlsInMarkdown(md: string): string {
  if (!md || !md.includes("blob:")) return md;
  return md
    .replace(
      /(!\[[^\]]*\]\()(blob:[^)\s]+)(\))/gi,
      (full, a, blob, c) => {
        const durable = blobToDurableSrc.get(blob);
        return durable ? `${a}${durable}${c}` : full;
      },
    )
    .replace(
      /(<img\b[^>]*?\bsrc=["'])(blob:[^"']+)(["'][^>]*>)/gi,
      (full, a, blob, c) => {
        const durable = blobToDurableSrc.get(blob);
        return durable ? `${a}${durable}${c}` : full;
      },
    );
}

/** 统计无法持久化的 blob 图（页面刷新后已失效） */
export function countOrphanBlobImages(md: string): number {
  if (!md) return 0;
  const re = /!\[[^\]]*\]\(blob:[^)]+\)|<img\b[^>]*\bsrc=["']blob:[^"']+["']/gi;
  return (md.match(re) || []).length;
}

/** 去掉无法分享/持久化的 blob 图引用 */
export function scrubOrphanBlobImages(md: string): string {
  if (!md || !/blob:/i.test(md)) return md;
  return rewriteBlobUrlsInMarkdown(md)
    .replace(/!\[[^\]]*\]\(blob:[^)]+\)/gi, "")
    .replace(/<img\b[^>]*\bsrc=["']blob:[^"']+["'][^>]*>/gi, "")
    .replace(/\n{3,}/g, "\n\n");
}

/** 用登录态拉附件并转成 blob:，避免 img 仅靠 ?token= 仍 401 */
export async function loadAuthImageBlobUrl(
  src: string | undefined | null,
): Promise<string> {
  const raw = String(src || "").trim();
  if (!raw) return "";
  if (raw.startsWith("blob:") || raw.startsWith("data:")) return raw;
  const articleImage = knowledgeImagePath(raw);
  if (
    /^https?:\/\//i.test(raw) &&
    !/\/api\/projects\//i.test(raw) &&
    !/\/api\/share\//i.test(raw) && !articleImage
  ) {
    return raw;
  }

  if (articleImage) {
    const token = apiToken(articleImage);
    const key = `${apiUrl(articleImage)}:${token || ""}`;
    const cached = blobCache.get(key);
    if (cached) { rememberBlobMapping(cached, articleImage); return cached; }
    const response = await fetch(apiUrl(articleImage), {headers: token ? {Authorization: `Bearer ${token}`} : {}});
    if (!response.ok) throw new Error("文章图片加载失败");
    const url = URL.createObjectURL(await response.blob());
    blobCache.set(key, url);
    rememberBlobMapping(url, articleImage);
    return url;
  }

  // 分享附件：同源拉取成 blob，规避错误 Content-Type / 路径无 /file
  if (isShareAttachmentPath(raw)) {
    const pathOnly = normalizeShareAttachmentPath(
      raw.replace(/^https?:\/\/[^/]+/i, ""),
    );
    const cacheKey = pathOnly;
    const hit = blobCache.get(cacheKey);
    if (hit) return hit;
    try {
      const res = await fetch(pathOnly, { cache: "no-store" });
      if (!res.ok) return pathOnly;
      const blob = await res.blob();
      if (!blob || blob.size < 8) return pathOnly;
      const url = URL.createObjectURL(blob);
      blobCache.set(cacheKey, url);
      return url;
    } catch {
      return pathOnly;
    }
  }

  const resolved = resolveMarkdownImageSrc(raw);
  if (!resolved) return "";

  if (!isProjectAttachmentPath(raw) && !isProjectAttachmentPath(resolved)) {
    return resolved;
  }

  const durablePath = (raw.split("?")[0] || raw).replace(/^https?:\/\/[^/]+/i, "");
  const durable =
    durablePath.startsWith("/")
      ? durablePath
      : isProjectAttachmentPath(raw)
        ? raw.split("?")[0]
        : resolved.split("?")[0];

  const cacheKey = (resolved.split("?")[0] || resolved).replace(/\/$/, "");
  const hit = blobCache.get(cacheKey);
  if (hit) {
    rememberBlobMapping(hit, durable);
    return hit;
  }

  const token = getToken();
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(resolved, { headers });
  if (!res.ok && token && !/[?&]token=/.test(resolved)) {
    const withToken = `${resolved}${resolved.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`;
    res = await fetch(withToken, { headers });
  }
  if (!res.ok) return resolved;

  const blob = await res.blob();
  if (!blob || blob.size < 8) return resolved;
  const url = URL.createObjectURL(blob);
  blobCache.set(cacheKey, url);
  rememberBlobMapping(url, durable);
  return url;
}

/** Markdown 预览：异步鉴权加载项目附件图 */
export function useAuthImageSrc(src: string | undefined | null): string {
  const [url, setUrl] = useState(() => resolveMarkdownImageSrc(src) || "");

  useEffect(() => {
    let cancelled = false;
    const initial = resolveMarkdownImageSrc(src) || "";
    setUrl(initial);
    const raw = String(src || "");
    if (!raw || (!isProjectAttachmentPath(raw) && !/\/attachments\//i.test(raw) && !knowledgeImagePath(raw))) {
      return;
    }
    loadAuthImageBlobUrl(src)
      .then((next) => {
        if (!cancelled && next) setUrl(next);
      })
      .catch(() => {
        /* keep initial */
      });
    return () => {
      cancelled = true;
    };
  }, [src]);

  return url;
}

/** 编辑器 DOM：把附件 img 换成可加载地址（blob 优先） */
export async function authifyDomImages(root: HTMLElement | null): Promise<void> {
  if (!root) return;
  const imgs = [...(root instanceof HTMLImageElement&&root.hasAttribute("src")?[root]:[]),...root.querySelectorAll<HTMLImageElement>("img[src]")];
  await Promise.all(
    imgs.map(async (img) => {
      const raw = img.getAttribute("src") || "";
      if (!raw || raw.startsWith("data:") || raw.startsWith("blob:")) return;
      const articleImage = knowledgeImagePath(raw);
      if (!/\/attachments\//i.test(raw) && !raw.startsWith("/api/") && !articleImage) return;
      const originalPath = (
        articleImage || img.getAttribute("data-pm-src") ||
        raw.split("?")[0] ||
        raw
      ).trim();
      try {
        const next = await loadAuthImageBlobUrl(
          isProjectAttachmentPath(originalPath) ? originalPath : raw,
        );
        if (next && next !== raw) {
          if (
            isProjectAttachmentPath(originalPath) ||
            originalPath.startsWith("/api/")
          ) {
            img.setAttribute("data-pm-src", originalPath.split("?")[0]);
            rememberBlobMapping(next, originalPath.split("?")[0]);
          }
          img.setAttribute("src", next);
        }
      } catch (err) {
        console.warn("[authifyDomImages]", err);
        const fallback = resolveMarkdownImageSrc(raw);
        if (fallback && fallback !== raw) img.setAttribute("src", fallback);
      }
    }),
  );
}

/** 从编辑器导出 Markdown 前，把 blob src 换回附件相对路径 */
export function restoreEditorImageSrcBeforeExport(root: HTMLElement | null) {
  if (!root) return;
  root.querySelectorAll("img[src]").forEach((node) => {
    const img = node as HTMLImageElement;
    const original = img.getAttribute("data-pm-src");
    const src = img.getAttribute("src") || "";
    if (original) {
      img.setAttribute("src", original);
      return;
    }
    if (src.startsWith("blob:")) {
      const mapped = blobToDurableSrc.get(src);
      if (mapped) img.setAttribute("src", mapped);
    }
  });
}
