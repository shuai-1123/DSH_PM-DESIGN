import { api, apiUrl, getToken } from "./api";

/** 文档里引用的项目附件：/api/projects/:pid/attachments/:id/file（可带域名、?token） */
const ATTACHMENT_ID_RE =
  /(?:https?:\/\/[^/\s)"']+)?\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file/gi;

/** 从 Markdown / HTML 中收集附件 id */
export function extractProjectAttachmentIds(...texts: string[]): string[] {
  const ids = new Set<string>();
  for (const text of texts) {
    if (!text) continue;
    const re = new RegExp(ATTACHMENT_ID_RE.source, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (m[1]) ids.add(m[1]);
    }
  }
  return Array.from(ids);
}

/**
 * 预览 / 编辑器里把相对附件地址拼成可加载的 URL：
 * - 云端 API 基址
 * - 登录 token（img 标签带不上 Authorization）
 * - 分享页用的 /api/share/... 保持同源相对路径（不要拼工作台云端地址）
 */
export function resolveMarkdownImageSrc(src: string | undefined | null): string {
  const raw = String(src || "").trim();
  if (!raw) return "";
  if (
    raw.startsWith("data:") ||
    raw.startsWith("blob:") ||
    /^https?:\/\//i.test(raw)
  ) {
    return raw;
  }

  const path = raw.startsWith("/") ? raw : `/${raw}`;
  // 分享主机上的附件：必须走当前域名，绝不能拼到工作室云端 API
  if (/\/api\/share\//i.test(path)) {
    const m = path.match(
      /\/api\/share\/([^/]+)\/attachments\/([A-Za-z0-9_-]+)(?:\/file)?/i,
    );
    if (m) return `/api/share/${m[1]}/attachments/${m[2]}/file`;
    return path.split("?")[0] || path;
  }

  let url = apiUrl(path);

  if (
    /\/attachments\/[^/]+\/file/i.test(url) &&
    !/[?&]token=/.test(url)
  ) {
    const token = getToken();
    if (token) {
      url += `${url.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`;
    }
  }
  return url;
}

export type ShareAttachmentPayload = {
  filename: string;
  mime: string;
  contentBase64: string;
  /** file=需求附件；缺省视为文档内媒体 */
  kind?: "media" | "file";
};

/** 写入快照 attachments 的附件清单（旧版分享主机也会原样存，分享页可回退读取） */
export const PM_PROJECT_FILES_META_ID = "__pm_project_files__";

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + chunk, bytes.length)),
    );
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64.replace(/^data:[^;]+;base64,/, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** 把项目附件路径改写成公开分享路径（分享接口返回 / 上传前改写） */
export function rewriteAttachmentUrlsForShare(
  text: string,
  shareToken: string,
): string {
  if (!text || !shareToken) return text;
  const token = encodeURIComponent(shareToken);
  // 含绝对地址时整段换成同源相对路径，避免残留工作台域名导致分享页裂图
  let out = text.replace(
    /(?:https?:\/\/[^/\s)"']+)?\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file(?:\?[^)\s"']*)?/gi,
    `/api/share/${token}/attachments/$1/file`,
  );
  // 旧快照可能是无 /file 的分享路径，或带了错误外域前缀
  out = out.replace(
    /(?:https?:\/\/[^/\s)"']+)?\/api\/share\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)(?:\/file)?(?:\?[^)\s"']*)?/gi,
    `/api/share/${token}/attachments/$1/file`,
  );
  return out;
}

/** 分享上传：把文档引用的项目附件打成 base64，写入远程快照 */
export async function collectShareAttachments(
  projectId: string,
  ...texts: string[]
): Promise<Record<string, ShareAttachmentPayload>> {
  const ids = extractProjectAttachmentIds(...texts);
  return collectShareAttachmentsByIds(projectId, ids);
}

/** 按 id 拉取附件二进制，打进分享快照 */
export async function collectShareAttachmentsByIds(
  projectId: string,
  ids: string[],
): Promise<Record<string, ShareAttachmentPayload>> {
  const unique = Array.from(new Set((ids || []).map((x) => String(x || "").trim()).filter(Boolean)));
  if (!unique.length || !projectId) return {};
  const token = getToken();
  const out: Record<string, ShareAttachmentPayload> = {};
  for (const id of unique) {
    try {
      const path = `/api/projects/${projectId}/attachments/${id}/file`;
      const base = apiUrl(path);
      const fileUrl = token
        ? `${base}${base.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`
        : base;
      const res = await fetch(fileUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        console.warn(
          "[collectShareAttachments] 读取附件失败",
          id,
          res.status,
          await res.text().catch(() => ""),
        );
        continue;
      }
      const mime =
        res.headers.get("content-type") || "application/octet-stream";
      const disposition = res.headers.get("content-disposition") || "";
      const nameMatch = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(
        disposition,
      );
      const filename = decodeURIComponent(
        nameMatch?.[1] || nameMatch?.[2] || id,
      );
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (!bytes.length) {
        console.warn("[collectShareAttachments] 附件为空", id);
        continue;
      }
      let binary = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(
          ...bytes.subarray(i, Math.min(i + chunk, bytes.length)),
        );
      }
      out[id] = {
        filename,
        mime,
        contentBase64: btoa(binary),
      };
    } catch (err) {
      console.warn("[collectShareAttachments] 读取附件失败", id, err);
    }
  }
  return out;
}

export type ProjectFileMeta = {
  id: string;
  filename: string;
  mime: string;
  size: number;
};

/** 拉取需求附件列表，并打包进分享快照 */
export async function collectProjectFilesForShare(
  projectId: string,
  referencedIds?: string[],
): Promise<{
  projectFiles: ProjectFileMeta[];
  attachments: Record<string, ShareAttachmentPayload>;
}> {
  if (!projectId) return { projectFiles: [], attachments: {} };
  try {
    const r = await api<{
      attachments: Array<{
        id: string;
        filename: string;
        mime: string;
        size: number;
      }>;
    }>(`/api/projects/${projectId}/attachments?kind=file`);
    const projectFiles: ProjectFileMeta[] = (r.attachments || []).filter(a=>!referencedIds||referencedIds.includes(a.id)).map((a) => ({
      id: a.id,
      filename: a.filename,
      mime: a.mime || "application/octet-stream",
      size: a.size || 0,
    }));
    const attachments = await collectShareAttachmentsByIds(
      projectId,
      projectFiles.map((f) => f.id),
    );
    for (const id of Object.keys(attachments)) {
      attachments[id] = { ...attachments[id]!, kind: "file" };
    }
    // 兼容旧分享主机：把清单塞进 attachments，GET 即使不返回 projectFiles 也能找回
    if (projectFiles.length) {
      attachments[PM_PROJECT_FILES_META_ID] = {
        filename: "project-files.json",
        mime: "application/json",
        kind: "file",
        contentBase64: utf8ToBase64(JSON.stringify(projectFiles)),
      };
    }
    return { projectFiles, attachments };
  } catch (err) {
    console.warn("[collectProjectFilesForShare] 失败", err);
    return { projectFiles: [], attachments: {} };
  }
}

/** 分享页：API 未带 projectFiles 时，从快照内元数据附件回退读取 */
export async function resolveShareProjectFiles(
  shareToken: string,
  initial?: ProjectFileMeta[] | null,
): Promise<ProjectFileMeta[]> {
  if (initial?.length) return initial;
  const token = String(shareToken || "").trim();
  if (!token) return [];
  try {
    const href = `/api/share/${encodeURIComponent(token)}/attachments/${encodeURIComponent(PM_PROJECT_FILES_META_ID)}/file`;
    const res = await fetch(href, { cache: "no-store" });
    if (!res.ok) return [];
    const raw = await res.text();
    let parsed: unknown = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // 少数情况可能仍是 base64 JSON
      try {
        parsed = JSON.parse(base64ToUtf8(raw.trim()));
      } catch {
        return [];
      }
    }
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const o = item as Record<string, unknown>;
        const id = String(o.id || "").trim();
        if (!id || id === PM_PROJECT_FILES_META_ID) return null;
        return {
          id,
          filename: String(o.filename || id).slice(0, 200),
          mime: String(o.mime || "application/octet-stream").slice(0, 120),
          size: Math.max(0, Number(o.size) || 0),
        } as ProjectFileMeta;
      })
      .filter(Boolean) as ProjectFileMeta[];
  } catch (err) {
    console.warn("[resolveShareProjectFiles] 失败", err);
    return [];
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + chunk, bytes.length)),
    );
  }
  return btoa(binary);
}

/** 从 Markdown / HTML 收集需要拉取的图片地址（跳过 data/blob） */
export function extractMarkdownImageUrls(markdown: string): string[] {
  const urls = new Set<string>();
  const text = String(markdown || "");
  const patterns = [
    /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,
    /<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    const r = new RegExp(re.source, re.flags);
    while ((m = r.exec(text))) {
      const u = String(m[1] || "").trim();
      if (!u || /^data:/i.test(u) || /^blob:/i.test(u)) continue;
      urls.add(u);
    }
  }
  return Array.from(urls);
}

/**
 * 下载 PRD：把图片改成当前分享域名的绝对链接（不再内嵌 base64）。
 * - 相对路径 /api/share/... → https://域名/api/share/...
 * - 若仍是工作台 /api/projects/...，先按 shareToken 改写成分享路径再绝对化
 * - 已是 http(s) 的保持不变；残留的 data: 无法还原为域名链接，原样保留
 */
export function absolutizeMarkdownImageUrls(
  markdown: string,
  opts?: { origin?: string; shareToken?: string },
): string {
  let content = String(markdown || "");
  if (!content.trim()) return content;

  const token = String(opts?.shareToken || "").trim();
  if (token) {
    content = rewriteAttachmentUrlsForShare(content, token);
  }

  const origin = String(
    opts?.origin ||
      (typeof window !== "undefined" ? window.location.origin : "") ||
      "",
  )
    .trim()
    .replace(/\/+$/, "");
  if (!origin) return content;

  const urls = extractMarkdownImageUrls(content);
  if (!urls.length) return content;

  // 长 URL 先替换，避免短路径误伤
  const ordered = [...urls].sort((a, b) => b.length - a.length);
  for (const url of ordered) {
    if (/^data:/i.test(url) || /^blob:/i.test(url)) continue;
    if (/^https?:\/\//i.test(url)) continue;
    const resolved = resolveMarkdownImageSrc(url) || url;
    if (/^https?:\/\//i.test(resolved)) {
      content = content.split(url).join(resolved);
      continue;
    }
    const path = resolved.startsWith("/") ? resolved : `/${resolved}`;
    content = content.split(url).join(`${origin}${path}`);
  }
  return content;
}

/**
 * （旧）下载 PRD 前把图片换成 data URL，便于离线打开。
 * 分享下载已改为 absolutizeMarkdownImageUrls；保留此函数供其它场景。
 */
export async function embedMarkdownImagesAsDataUrls(
  markdown: string,
): Promise<{ content: string; embedded: number; failed: number }> {
  const source = String(markdown || "");
  const urls = extractMarkdownImageUrls(source);
  if (!urls.length) return { content: source, embedded: 0, failed: 0 };

  const cache = new Map<string, string>();
  let failed = 0;
  await Promise.all(
    urls.map(async (url) => {
      try {
        // 分享页同源相对路径；带绝对域名的也尝试拉取
        const href = resolveMarkdownImageSrc(url) || url;
        const res = await fetch(href, { cache: "no-store" });
        if (!res.ok) {
          failed += 1;
          return;
        }
        const blob = await res.blob();
        if (!blob.size) {
          failed += 1;
          return;
        }
        let mime = blob.type || "application/octet-stream";
        if (!/^image\//i.test(mime)) {
          const name = url.toLowerCase();
          if (/\.png(?:$|\?)/i.test(name)) mime = "image/png";
          else if (/\.jpe?g(?:$|\?)/i.test(name)) mime = "image/jpeg";
          else if (/\.gif(?:$|\?)/i.test(name)) mime = "image/gif";
          else if (/\.webp(?:$|\?)/i.test(name)) mime = "image/webp";
          else if (/\.svg(?:$|\?)/i.test(name)) mime = "image/svg+xml";
          else mime = "image/png";
        }
        const bytes = new Uint8Array(await blob.arrayBuffer());
        cache.set(url, `data:${mime};base64,${bytesToBase64(bytes)}`);
      } catch {
        failed += 1;
      }
    }),
  );

  if (!cache.size) return { content: source, embedded: 0, failed };

  // 按 URL 长度降序替换，避免短路径误伤长路径
  const ordered = Array.from(cache.entries()).sort(
    (a, b) => b[0].length - a[0].length,
  );
  let content = source;
  for (const [url, dataUrl] of ordered) {
    content = content.split(url).join(dataUrl);
  }
  return { content, embedded: cache.size, failed };
}
