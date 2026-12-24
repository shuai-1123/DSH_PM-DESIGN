import { buildLibraryScopePackages, type LibraryScopeSource } from "./prototypeLibraryScopes.js";
import { parseBindingsJson } from "./scopeBindings.js";
/**
 * 团队级原型库：从已有项目导入屏/弹窗作为基础模版。
 * 生成时按名称匹配；分享时同步对应条目，其他编辑仍可手动刷新。
 */
import { createHash } from "node:crypto";
import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";
import { getMemberRole } from "./auth.js";
import { getActiveTeamId, getProjectTeamId } from "./teams.js";

function assertProjectAccess(userId: string, projectId: string) {
  if (!getMemberRole(projectId, userId)) {
    throw new Error("无权访问该项目");
  }
}

function assertSameTeamProject(userId: string, projectId: string) {
  assertProjectAccess(userId, projectId);
  const active = getActiveTeamId(userId);
  const projectTeam = getProjectTeamId(projectId);
  if (!projectTeam || projectTeam !== active) {
    throw new Error("只能从当前团队的项目导入到原型库");
  }
}

export type PrototypeLibraryItem = {
  id: string;
  title: string;
  /** 可匹配的别名（菜单名 / 页面名），含 title */
  aliases: string[];
  kind: "screen" | "modal" | "drawer";
  html: string;
  prototypeMode: "ai" | "manual";
  platform: "web" | "mobile";
  sourceScopeId: string | null;
  surfaceIds: string[];
  /** null = 未分类（根） */
  folderId: string | null;
  sourceProjectId: string;
  sourceProjectName: string;
  sourceSurfaceId: string;
  contentHash: string;
  /** 源项目对应屏相对导入时是否已变更 */
  hasUpdate: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PrototypeLibraryFolder = {
  id: string;
  parentId: string | null;
  name: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type DbRow = {
  id: string;
  title: string;
  aliases_json: string;
  kind: string;
  html: string;
  folder_id: string | null;
  prototype_mode: "ai" | "manual" | null;
  source_scope_id: string | null;
  surface_ids_json: string | null;
  scope_metadata_json: string | null;
  source_project_id: string;
  source_surface_id: string;
  content_hash: string;
  created_at: string;
  updated_at: string;
};

type FolderDbRow = {
  id: string;
  parent_id: string | null;
  name: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ImportSurfaceCandidate = {
  surfaceId: string;
  title: string;
  kind: "screen" | "modal" | "drawer";
  aliases: string[];
};

function hashContent(html: string): string {
  return createHash("sha256")
    .update(String(html || "").trim())
    .digest("hex");
}

function escapeRegExp(s: string) {
  return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeLibraryTitle(raw: string): string {
  return String(raw || "")
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function parseAliases(json: string, title: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (s: string) => {
    const t = String(s || "").trim();
    if (!t) return;
    const key = normalizeLibraryTitle(t);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(t);
  };
  push(title);
  try {
    const arr = JSON.parse(json || "[]") as unknown;
    if (Array.isArray(arr)) {
      for (const x of arr) push(String(x || ""));
    }
  } catch {
    /* ignore */
  }
  return out;
}

function findTaggedBlockRange(
  html: string,
  tag: string,
  id: string,
): { start: number; end: number } | null {
  const openRe = new RegExp(
    `<${tag}\\b[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*>`,
    "i",
  );
  const m = openRe.exec(html);
  if (!m || m.index == null) return null;
  const start = m.index;
  const openEnd = start + m[0].length;
  const lower = html.toLowerCase();
  const openTok = `<${tag.toLowerCase()}`;
  const closeTok = `</${tag.toLowerCase()}>`;
  let depth = 1;
  let i = openEnd;
  while (i < html.length && depth > 0) {
    const nextOpen = lower.indexOf(openTok, i);
    const nextClose = lower.indexOf(closeTok, i);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      const after = lower[nextOpen + openTok.length];
      if (
        after === ">" ||
        after === " " ||
        after === "\n" ||
        after === "\t" ||
        after === "/"
      ) {
        depth += 1;
        i = nextOpen + openTok.length;
        continue;
      }
      i = nextOpen + openTok.length;
      continue;
    }
    depth -= 1;
    i = nextClose + closeTok.length;
  }
  if (depth !== 0) return null;
  return { start, end: i };
}

/** 按 id 取出屏 / 弹窗 / 抽屉整块 HTML */
export function extractSurfaceHtml(html: string, surfaceId: string): string {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return "";
  for (const tag of ["section", "div", "aside", "main", "article"]) {
    const range = findTaggedBlockRange(html, tag, id);
    if (range) return html.slice(range.start, range.end);
  }
  return "";
}

/** 取出源原型里的样式资源（style + stylesheet link），供库条目单独预览 */
export function extractDocumentStyleAssets(fullHtml: string): string {
  const src = String(fullHtml || "");
  if (!src.trim()) return "";
  const parts: string[] = [];
  const seen = new Set<string>();
  const push = (chunk: string) => {
    const t = String(chunk || "").trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    parts.push(t);
  };

  const linkRe =
    /<link\b[^>]*\brel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi;
  let lm: RegExpExecArray | null;
  while ((lm = linkRe.exec(src))) push(lm[0]);

  // 少数写法：rel 在 href 之后
  const linkRe2 =
    /<link\b(?![^>]*\brel=)[^>]*\bhref=["'][^"']+\.css[^"']*["'][^>]*>/gi;
  while ((lm = linkRe2.exec(src))) push(lm[0]);

  const styleRe = /<style\b[^>]*>[\s\S]*?<\/style>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = styleRe.exec(src))) push(sm[0]);

  return parts.join("\n");
}

function extractBodyClass(fullHtml: string): string {
  const m = String(fullHtml || "").match(/<body\b([^>]*)>/i);
  if (!m) return "";
  return attrValue(`<body${m[1]}>`, "class");
}

/** 单页入库时强制可见（源文档里常用 .screen 默认隐藏） */
function ensureSurfaceVisibleForLibrary(
  fragment: string,
  kind: "screen" | "modal" | "drawer",
): string {
  let html = String(fragment || "").trim();
  if (!html) return "";
  const need =
    kind === "screen"
      ? "active"
      : "show";
  const openEnd = html.indexOf(">");
  if (openEnd < 0) return html;
  const open = html.slice(0, openEnd + 1);
  const rest = html.slice(openEnd + 1);
  if (new RegExp(`\\bclass=["'][^"']*\\b${need}\\b`, "i").test(open)) {
    return html;
  }
  if (/\bclass=["']/i.test(open)) {
    const nextOpen = open.replace(
      /\bclass=["']([^"']*)["']/i,
      (_m, cls: string) => `class="${cls} ${need}"`,
    );
    return nextOpen + rest;
  }
  const nextOpen = open.replace(/>$/, ` class="${need}">`);
  return nextOpen + rest;
}

/**
 * 在完整文档里静态加上 active/show，避免预览依赖脚本才显示
 *（脚本失败时整页 display:none，常被误报成「没样式」）。
 */
function markLibrarySurfaceActive(
  fullHtml: string,
  surfaceId: string,
  kind: "screen" | "modal" | "drawer",
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !fullHtml.trim()) return fullHtml;
  let next = fullHtml;

  if (kind === "modal" || kind === "drawer") {
    next = next.replace(
      new RegExp(
        `(<(?:div|section|aside)[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*\\bclass=["'])([^"']*)(["'])`,
        "i",
      ),
      (_m, a: string, classes: string, b: string) => {
        const cls = `${classes.replace(/\bshow\b/g, "").replace(/\s+/g, " ").trim()} show`.trim();
        return `${a}${cls}${b}`;
      },
    );
    next = next.replace(
      new RegExp(
        `(<(?:div|section)[^>]*\\bid=["']${escapeRegExp(id)}Overlay["'][^>]*\\bclass=["'])([^"']*)(["'])`,
        "i",
      ),
      (_m, a: string, classes: string, b: string) => {
        const cls = `${classes.replace(/\bshow\b/g, "").replace(/\s+/g, " ").trim()} show`.trim();
        return `${a}${cls}${b}`;
      },
    );
    return next;
  }

  next = next.replace(
    /(<section[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/gi,
    (full, a: string, classes: string, b: string) => {
      const sid = attrValue(full, "id");
      let cls = classes.replace(/\bactive\b/g, "").replace(/\s+/g, " ").trim();
      if (sid === id) cls = `${cls} active`.trim();
      return `${a}${cls}${b}`;
    },
  );
  return next;
}

/**
 * 把源项目完整原型打成库内可预览文档：保留样式 + 脚本 + 全部屏/弹窗，
 * 打开时定位到指定 surface，从而保留切屏/弹窗等原交互。
 */
export function packageSurfaceAsDocument(
  fullHtml: string,
  surfaceId: string,
  kind: "screen" | "modal" | "drawer" = "screen",
): string {
  const raw = String(fullHtml || "").trim();
  if (!raw) return "";
  // 至少要能定位到目标页，否则不入库空壳
  if (!extractSurfaceHtml(raw, surfaceId).trim()) return "";

  let src = raw;
  if (!/<html[\s>]/i.test(src)) {
    const styles = extractDocumentStyleAssets(src);
    const bodyClass = extractBodyClass(src);
    const bodyAttr = bodyClass
      ? ` class="${bodyClass.replace(/"/g, "")}"`
      : "";
    src = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"/>${styles}</head><body${bodyAttr}>${src}</body></html>`;
  }

  // 去掉旧版「只强显单页」的注入，避免挡住切屏
  src = src
    .replace(/<style id="pm-library-force-visible">[\s\S]*?<\/style>/gi, "")
    .replace(/<style id="pm-library-frame">[\s\S]*?<\/style>/gi, "")
    .replace(/<script id="pm-library-interactive">[\s\S]*?<\/script>/gi, "");

  // 仅调整 builder 固定定位，不改 display，以免破坏 switchScreen / openModal
  const frameCss = `<style id="pm-library-frame">
html,body{margin:0;min-height:100%;background:#f0f2f5;}
.screen[data-pm-builder="1"].active{
  position:relative!important;
  inset:auto!important;
  top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;
  width:100%!important;
  height:auto!important;
  min-height:100vh!important;
  max-width:none!important;
  overflow:visible!important;
}
</style>`;

  // 静态激活目标页：iframe 里即便脚本晚执行 / 失败，也不会整页空白（看起来像「没样式」）
  src = markLibrarySurfaceActive(src, surfaceId, kind);

  const boot = `<script id="pm-library-interactive">
(function(){
  var id = ${JSON.stringify(String(surfaceId || ""))};
  var kind = ${JSON.stringify(kind)};
  function activate(){
    var el = document.getElementById(id);
    if (!el) return;
    try {
      if (kind === "modal" || kind === "drawer" || /\\b(modal|drawer)\\b/.test(el.className || "")) {
        if (typeof openModal === "function") openModal(id);
        else {
          el.classList.add("show");
          var ov = document.getElementById(id + "Overlay");
          if (ov) ov.classList.add("show");
        }
        return;
      }
      if (typeof switchScreen === "function") switchScreen(id);
      else {
        document.querySelectorAll(".screen").forEach(function(s){
          s.classList.toggle("active", s.id === id);
        });
      }
    } catch (e) {}
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", activate);
  } else {
    activate();
  }
  setTimeout(activate, 0);
  setTimeout(activate, 50);
})();
</script>`;

  if (/<\/head>/i.test(src)) {
    src = src.replace(/<\/head>/i, `${frameCss}</head>`);
  } else if (/<head\b[^>]*>/i.test(src)) {
    src = src.replace(/<head\b[^>]*>/i, (m) => `${m}${frameCss}`);
  } else {
    src = frameCss + src;
  }

  if (/<\/body>/i.test(src)) {
    src = src.replace(/<\/body>/i, `${boot}</body>`);
  } else {
    src = `${src}${boot}`;
  }
  return src;
}

function attrValue(tag: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    tag.match(
      new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*["']([^"']*)["']`, "i"),
    )?.[1] || ""
  );
}

/** 列出项目原型里可导入的表面（排除内嵌页） */
export function listImportSurfaces(html: string): ImportSurfaceCandidate[] {
  const src = String(html || "");
  if (!src.trim()) return [];
  const out: ImportSurfaceCandidate[] = [];
  const seen = new Set<string>();

  const push = (
    kind: ImportSurfaceCandidate["kind"],
    id: string,
    title: string,
  ) => {
    const sid = String(id || "").trim();
    if (!sid || seen.has(sid)) return;
    seen.add(sid);
    const t = String(title || sid).trim() || sid;
    out.push({
      surfaceId: sid,
      title: t,
      kind,
      aliases: [t, sid].filter(Boolean),
    });
  };

  const sectionRe =
    /<(?:section|div|main|article)[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = sectionRe.exec(src))) {
    const tag = sm[0];
    if (attrValue(tag, "data-pm-embedded") === "1") continue;
    const id = attrValue(tag, "id");
    const scope =
      attrValue(tag, "data-scope") || attrValue(tag, "data-title") || id;
    if (id) push("screen", id, scope);
  }

  const overlayRe =
    /<(?:div|aside|section)([^>]*\bclass=["'][^"']*\b(?:modal|drawer)\b[^"']*["'][^>]*)>/gi;
  let om: RegExpExecArray | null;
  while ((om = overlayRe.exec(src))) {
    const tag = om[0];
    const cls = tag.match(/\bclass=["']([^"']+)["']/i)?.[1] || "";
    if (
      /\b(?:modal-header|modal-body|modal-footer|modal-close|drawer-header|drawer-body|drawer-footer|drawer-close|modal-overlay|drawer-overlay)\b/i.test(
        cls,
      )
    ) {
      continue;
    }
    if (attrValue(tag, "data-pm-embedded") === "1") continue;
    const id = attrValue(tag, "id");
    if (!id) continue;
    const kind: ImportSurfaceCandidate["kind"] = /\bdrawer\b/i.test(cls)
      ? "drawer"
      : "modal";
    const scope = attrValue(tag, "data-scope") || id;
    push(kind, id, scope);
  }

  return out;
}

function projectName(projectId: string): string {
  const row = getDb()
    .prepare(`SELECT name FROM projects WHERE id = ?`)
    .get(projectId) as { name?: string } | undefined;
  return row?.name || projectId;
}

function projectPrototypeHtml(projectId: string): string {
  const row = getDb()
    .prepare(
      `SELECT content FROM documents WHERE project_id = ? AND type = 'prototype'`,
    )
    .get(projectId) as { content?: string } | undefined;
  return row?.content || "";
}

function libraryPlatform(row: DbRow): "web" | "mobile" {
  try {
    const metadata = JSON.parse(row.scope_metadata_json || "{}");
    const platform = metadata.platform || metadata.binding?.platform;
    if (platform === "mobile" || platform === "web") return platform;
  } catch { /* Legacy records may have no metadata. */ }
  const surface = extractSurfaceHtml(row.html || "", row.source_surface_id);
  return /data-pm-platform=["']mobile["']/i.test(surface.split(">")[0] || "") ? "mobile" : "web";
}

function mapRow(
  row: DbRow,
  opts?: { sourceName?: string; hasUpdate?: boolean },
): PrototypeLibraryItem {
  return {
    id: row.id,
    title: row.title,
    aliases: parseAliases(row.aliases_json, row.title),
    kind:
      row.kind === "modal" || row.kind === "drawer" ? row.kind : "screen",
    html: row.html || "",
    prototypeMode: row.prototype_mode || inferLibraryMode(row.html, row.source_surface_id),
    platform: libraryPlatform(row),
    sourceScopeId: row.source_scope_id || null,
    surfaceIds: row.surface_ids_json ? JSON.parse(row.surface_ids_json) : [row.source_surface_id],
    folderId: row.folder_id?.trim() || null,
    sourceProjectId: row.source_project_id,
    sourceProjectName: opts?.sourceName || projectName(row.source_project_id),
    sourceSurfaceId: row.source_surface_id,
    contentHash: row.content_hash,
    hasUpdate: Boolean(opts?.hasUpdate),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFolder(row: FolderDbRow): PrototypeLibraryFolder {
  return {
    id: row.id,
    parentId: row.parent_id?.trim() || null,
    name: row.name,
    sortOrder: Number(row.sort_order) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertFolderInTeam(userId: string, folderId: string | null | undefined) {
  if (!folderId) return null;
  const tid = getActiveTeamId(userId);
  const row = getDb()
    .prepare(
      `SELECT id FROM prototype_library_folders WHERE id = ? AND team_id = ?`,
    )
    .get(folderId, tid) as { id?: string } | undefined;
  if (!row?.id) throw new Error("目标目录不存在或不属于当前团队");
  return folderId;
}

export function listPrototypeLibraryFolders(
  userId: string,
): PrototypeLibraryFolder[] {
  const tid = getActiveTeamId(userId);
  const rows = getDb()
    .prepare(
      `SELECT id, parent_id, name, sort_order, created_at, updated_at
       FROM prototype_library_folders
       WHERE team_id = ?
       ORDER BY sort_order ASC, name ASC`,
    )
    .all(tid) as FolderDbRow[];
  return rows.map(mapFolder);
}

export function createPrototypeLibraryFolder(
  userId: string,
  name: string,
  parentId?: string | null,
): PrototypeLibraryFolder {
  const n = String(name || "").trim();
  if (n.length < 1) throw new Error("请填写目录名称");
  if (n.length > 80) throw new Error("目录名称过长");
  const tid = getActiveTeamId(userId);
  const parent = assertFolderInTeam(userId, parentId || null);
  const id = nanoid();
  const t = nowIso();
  const maxSort = getDb()
    .prepare(
      `SELECT COALESCE(MAX(sort_order), 0) as m
       FROM prototype_library_folders
       WHERE team_id = ? AND IFNULL(parent_id, '') = IFNULL(?, '')`,
    )
    .get(tid, parent) as { m: number };
  getDb()
    .prepare(
      `INSERT INTO prototype_library_folders
        (id, team_id, parent_id, name, sort_order, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, tid, parent, n, (maxSort?.m || 0) + 1, userId, t, t);
  return listPrototypeLibraryFolders(userId).find((f) => f.id === id)!;
}

export function renamePrototypeLibraryFolder(
  userId: string,
  folderId: string,
  name: string,
): PrototypeLibraryFolder {
  const n = String(name || "").trim();
  if (n.length < 1) throw new Error("请填写目录名称");
  assertFolderInTeam(userId, folderId);
  const tid = getActiveTeamId(userId);
  const t = nowIso();
  const r = getDb()
    .prepare(
      `UPDATE prototype_library_folders SET name = ?, updated_at = ?
       WHERE id = ? AND team_id = ?`,
    )
    .run(n, t, folderId, tid);
  if (!r.changes) throw new Error("目录不存在");
  return listPrototypeLibraryFolders(userId).find((f) => f.id === folderId)!;
}

/** 删除目录：子目录一并删除；其下原型页移到未分类 */
export function deletePrototypeLibraryFolder(userId: string, folderId: string) {
  assertFolderInTeam(userId, folderId);
  const tid = getActiveTeamId(userId);
  const db = getDb();
  const all = listPrototypeLibraryFolders(userId);
  const toDelete = new Set<string>();
  const walk = (id: string) => {
    toDelete.add(id);
    for (const f of all) {
      if (f.parentId === id) walk(f.id);
    }
  };
  walk(folderId);
  const tx = db.transaction(() => {
    for (const id of toDelete) {
      db.prepare(
        `UPDATE prototype_library SET folder_id = NULL
         WHERE team_id = ? AND folder_id = ?`,
      ).run(tid, id);
    }
    for (const id of toDelete) {
      db.prepare(
        `DELETE FROM prototype_library_folders WHERE id = ? AND team_id = ?`,
      ).run(id, tid);
    }
  });
  tx();
}

export function movePrototypeLibraryItem(
  userId: string,
  itemId: string,
  folderId: string | null,
): PrototypeLibraryItem {
  const tid = getActiveTeamId(userId);
  const folder = assertFolderInTeam(userId, folderId);
  const t = nowIso();
  const r = getDb()
    .prepare(
      `UPDATE prototype_library SET folder_id = ?, updated_at = ?
       WHERE id = ? AND team_id = ?`,
    )
    .run(folder, t, itemId, tid);
  if (!r.changes) throw new Error("找不到该原型库条目");
  const item = getPrototypeLibraryItem(userId, itemId);
  if (!item) throw new Error("移动失败");
  return item;
}

function computeHasUpdate(row: DbRow): boolean {
  if (!row.source_project_id) return false;
  // A source timestamp is enough for the "source project updated" badge.
  // Never repackage every scope while serving a list or a stored preview.
  const source = getDb().prepare(`SELECT MAX(updated_at) AS updated_at FROM (
    SELECT updated_at FROM documents WHERE project_id=?
    UNION ALL SELECT updated_at FROM scope_bindings WHERE project_id=?
  )`).get(row.source_project_id,row.source_project_id) as {updated_at:string|null};
  return Boolean(source.updated_at && source.updated_at > row.updated_at);
}

export function listPrototypeLibrary(userId: string, metadataOnly = false): PrototypeLibraryItem[] {
  const tid=getActiveTeamId(userId);
  const rows=getDb().prepare(`SELECT l.id,l.title,l.aliases_json,l.kind,
    ${metadataOnly ? "CASE WHEN l.prototype_mode IS NULL OR l.scope_metadata_json IS NULL THEN l.html ELSE '' END" : "l.html"} AS html,
    l.folder_id,l.prototype_mode,l.source_scope_id,l.surface_ids_json,l.scope_metadata_json,
    l.source_project_id,l.source_surface_id,l.content_hash,l.created_at,l.updated_at,
    p.name AS source_name
    FROM prototype_library l LEFT JOIN projects p ON p.id=l.source_project_id
    WHERE l.team_id=? ORDER BY l.updated_at DESC`).all(tid) as (DbRow & {source_name:string|null})[];
  const updates=new Map<string,string>();
  const projects=getDb().prepare(`SELECT project_id,MAX(updated_at) updated_at FROM (
    SELECT d.project_id,d.updated_at FROM documents d JOIN projects p ON p.id=d.project_id WHERE p.team_id=?
    UNION ALL SELECT s.project_id,s.updated_at FROM scope_bindings s JOIN projects p ON p.id=s.project_id WHERE p.team_id=?
  ) GROUP BY project_id`).all(tid,tid) as {project_id:string;updated_at:string}[];
  for(const p of projects)updates.set(p.project_id,p.updated_at);
  return rows.map(row=>{
    const item=mapRow(row,{sourceName:row.source_name || row.source_project_id,hasUpdate:(updates.get(row.source_project_id)||"")>row.updated_at});
    if(metadataOnly)item.html="";
    return item;
  });
}

/** 是否已打成可交互完整原型（须含脚本，不能只是单页样式壳） */
function libraryHtmlLooksPackaged(html: string): boolean {
  const s = String(html || "");
  if (!/<html[\s>]/i.test(s) && !/<!DOCTYPE/i.test(s)) return false;
  if (!/<script\b/i.test(s)) return false;
  if (/pm-library-interactive/i.test(s)) return true;
  return /switchScreen|openModal|pmOpenBoundSurface/i.test(s);
}

/** 目标屏/弹窗是否已带可见 class（否则预览会空白） */
function surfaceHasVisibilityClass(
  html: string,
  surfaceId: string,
  kind: "screen" | "modal" | "drawer",
): boolean {
  const id = String(surfaceId || "").trim();
  if (!id || !html.trim()) return false;
  const need = kind === "screen" ? "active" : "show";
  const re = new RegExp(
    `<[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*\\bclass=["'][^"']*\\b${need}\\b`,
    "i",
  );
  if (re.test(html)) return true;
  // class 在 id 前面
  const re2 = new RegExp(
    `<[^>]*\\bclass=["'][^"']*\\b${need}\\b[^"']*["'][^>]*\\bid=["']${escapeRegExp(id)}["']`,
    "i",
  );
  return re2.test(html);
}

/**
 * 旧数据可能只存了无样式片段，或完整文档但未激活目标页：
 * 若源项目还在，补成带样式且可见的完整文档并写回。
 */
function repairLibraryHtmlIfNeeded(row: DbRow): DbRow {
  // Reading an AI library record must not regenerate its HTML or force classes.
  if((row.prototype_mode||inferLibraryMode(row.html,row.source_surface_id))==='ai')return row;
  if (row.source_scope_id) return row;
  const stored = String(row.html || "").trim();
  const kind =
    row.kind === "modal" || row.kind === "drawer" ? row.kind : "screen";
  const packagedOk = libraryHtmlLooksPackaged(stored);
  const activeOk =
    !row.source_surface_id ||
    surfaceHasVisibilityClass(stored, row.source_surface_id, kind);
  if (packagedOk && activeOk) return row;

  if (row.source_project_id && row.source_surface_id) {
    const full = projectPrototypeHtml(row.source_project_id);
    if (full.trim()) {
      const packaged = packageSurfaceAsDocument(
        full,
        row.source_surface_id,
        kind,
      );
      if (packaged.trim() && libraryHtmlLooksPackaged(packaged)) {
        getDb()
          .prepare(
            `UPDATE prototype_library SET html = ?, updated_at = ? WHERE id = ?`,
          )
          .run(packaged, nowIso(), row.id);
        return { ...row, html: packaged };
      }
    }
  }

  // 无源项目时：至少把已有 HTML 标成可见
  if (stored && row.source_surface_id && !activeOk) {
    const fixed = markLibrarySurfaceActive(stored, row.source_surface_id, kind);
    if (fixed !== stored) {
      getDb()
        .prepare(
          `UPDATE prototype_library SET html = ?, updated_at = ? WHERE id = ?`,
        )
        .run(fixed, nowIso(), row.id);
      return { ...row, html: fixed };
    }
  }
  return row;
}

/** 列出时批量修补（避免只点开才有样式） */
export function repairAllPrototypeLibraryHtml(userId: string): number {
  const tid = getActiveTeamId(userId);
  const rows = getDb()
    .prepare(
      `SELECT id, title, aliases_json, kind, html, folder_id, prototype_mode, source_scope_id, surface_ids_json, scope_metadata_json, source_project_id, source_surface_id,
              content_hash, created_at, updated_at
       FROM prototype_library WHERE team_id = ?`,
    )
    .all(tid) as DbRow[];
  let n = 0;
  for (const row of rows) {
    const before = row.html;
    const after = repairLibraryHtmlIfNeeded(row).html;
    if (after !== before) n += 1;
  }
  return n;
}

export function getPrototypeLibraryItem(
  userId: string,
  id: string,
): PrototypeLibraryItem | null {
  const tid = getActiveTeamId(userId);
  const row = getDb()
    .prepare(
      `SELECT id, title, aliases_json, kind, html, folder_id, prototype_mode, source_scope_id, surface_ids_json, scope_metadata_json, source_project_id, source_surface_id,
              content_hash, created_at, updated_at
       FROM prototype_library
       WHERE id = ? AND team_id = ?`,
    )
    .get(id, tid) as DbRow | undefined;
  if (!row) return null;
  return mapRow(repairLibraryHtmlIfNeeded(row), {
    hasUpdate: computeHasUpdate(row),
  });
}

export function listImportCandidatesForProject(
  userId: string,
  projectId: string,
): { projectName: string; surfaces: ImportSurfaceCandidate[] } {
  assertSameTeamProject(userId, projectId);
  const html = projectPrototypeHtml(projectId);
  return {
    projectName: projectName(projectId),
    surfaces: buildLibraryScopePackages(readLibraryScopeSource(projectId,html)).map(p=>({surfaceId:p.scopeId,title:p.title,kind:p.kind,aliases:[p.title]})),
  };
}

export function readLibraryScopeSource(projectId: string, html?: string): LibraryScopeSource {
  const docs = getDb().prepare("SELECT type,content FROM documents WHERE project_id=?").all(projectId) as {type:string;content:string}[];
  const binding = getDb().prepare("SELECT bindings_json FROM scope_bindings WHERE project_id=?").get(projectId) as {bindings_json:string}|undefined;
  const parsed = parseBindingsJson(binding?.bindings_json || "[]");
  return { html:html ?? (docs.find(d=>d.type==="prototype")?.content || ""), requirements:docs.find(d=>d.type==="requirements")?.content || "", prd:docs.find(d=>d.type==="prd")?.content || "", bindings:parsed.bindings, navOrder:parsed.navOrder };
}

export function importPrototypeLibrarySurfaces(userId:string, projectId:string, scopeIds:string[], folderId?:string|null, snapshotHtml?:string): PrototypeLibraryItem[] {
  assertSameTeamProject(userId,projectId);
  const db=getDb(), tid=getActiveTeamId(userId);
  const targetFolder=assertFolderInTeam(userId,folderId || null);
  const packages=buildLibraryScopePackages(readLibraryScopeSource(projectId,snapshotHtml));
  const picked=scopeIds.length ? packages.filter(p=>scopeIds.includes(p.scopeId)) : packages;
  if(!picked.length) throw new Error("没有可入库的影响范围原型");
  return db.transaction(()=>picked.map(p=>{
    const old=db.prepare("SELECT id,folder_id FROM prototype_library WHERE team_id=? AND source_project_id=? AND source_scope_id=?").get(tid,projectId,p.scopeId) as {id:string;folder_id:string|null}|undefined;
    const id=old?.id || nanoid(), now=nowIso();
    const mode=p.mode, hash=hashContent(p.html);
    if(old) db.prepare(`UPDATE prototype_library SET title=?,aliases_json=?,kind=?,html=?,source_surface_id=?,content_hash=?,prototype_mode=?,surface_ids_json=?,scope_metadata_json=?,folder_id=?,updated_at=? WHERE id=?`).run(p.title,JSON.stringify([p.title]),p.kind,p.html,p.surfaceId,hash,mode,JSON.stringify(p.surfaceIds),JSON.stringify({binding:p.binding,platform:p.platform}),folderId===undefined?old.folder_id:targetFolder,now,id);
    else db.prepare(`INSERT INTO prototype_library (id,created_by,title,aliases_json,kind,html,source_project_id,source_surface_id,source_scope_id,content_hash,prototype_mode,surface_ids_json,scope_metadata_json,team_id,folder_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,userId,p.title,JSON.stringify([p.title]),p.kind,p.html,projectId,p.surfaceId,p.scopeId,hash,mode,JSON.stringify(p.surfaceIds),JSON.stringify({binding:p.binding,platform:p.platform}),tid,targetFolder,now,now);
    const saved=db.prepare("SELECT * FROM prototype_library WHERE id=?").get(id) as DbRow;
    return mapRow(saved,{hasUpdate:false});
  }))();
}

/** 从源项目刷新库条目（手动） */
export function refreshPrototypeLibraryItem(
  userId: string,
  id: string,
): PrototypeLibraryItem {
  const tid = getActiveTeamId(userId);
  const row = getDb()
    .prepare(
      `SELECT id, title, aliases_json, kind, html, folder_id, prototype_mode, source_scope_id, surface_ids_json, scope_metadata_json, source_project_id, source_surface_id,
              content_hash, created_at, updated_at
       FROM prototype_library
       WHERE id = ? AND team_id = ?`,
    )
    .get(id, tid) as DbRow | undefined;
  if (!row) throw new Error("找不到该原型库条目");
  assertProjectAccess(userId, row.source_project_id);
  if (row.source_scope_id) return importPrototypeLibrarySurfaces(userId,row.source_project_id,[row.source_scope_id])[0]!;
  const html = projectPrototypeHtml(row.source_project_id);
  const section = extractSurfaceHtml(html, row.source_surface_id);
  if (!section.trim()) {
    throw new Error("源项目中已找不到对应页面，请重新导入或删除本条");
  }
  const candidates = listImportSurfaces(html);
  const hit = candidates.find((c) => c.surfaceId === row.source_surface_id);
  const title = hit?.title || row.title;
  const aliases = hit?.aliases || parseAliases(row.aliases_json, title);
  const kind =
    hit?.kind ||
    (row.kind === "modal" || row.kind === "drawer" ? row.kind : "screen");
  const packaged = packageSurfaceAsDocument(html, row.source_surface_id, kind);
  if (!packaged.trim()) {
    throw new Error("打包页面样式失败，请重试");
  }
  const contentHash = hashContent(section);
  const t = nowIso();
  getDb()
    .prepare(
      `UPDATE prototype_library
       SET title = ?, aliases_json = ?, kind = ?, html = ?, content_hash = ?, updated_at = ?
       WHERE id = ? AND team_id = ?`,
    )
    .run(
      title,
      JSON.stringify(aliases),
      kind,
      packaged,
      contentHash,
      t,
      id,
      tid,
    );
  getDb().prepare("UPDATE prototype_library SET prototype_mode = ? WHERE id = ?").run(inferLibraryMode(html, row.source_surface_id), id);
  const item = getPrototypeLibraryItem(userId, id);
  if (!item) throw new Error("刷新失败");
  return item;
}

export function deletePrototypeLibraryItem(userId: string, id: string) {
  const tid = getActiveTeamId(userId);
  const r = getDb()
    .prepare(`DELETE FROM prototype_library WHERE id = ? AND team_id = ?`)
    .run(id, tid);
  if (!r.changes) throw new Error("找不到该原型库条目");
}

/**
 * 在需求描述 / PRD / 影响范围名中匹配原型库条目。
 * 规则：库条目的 title 或 aliases 作为子串出现在文本中（归一化后）。
 */
export function matchPrototypeLibraryItems(
  items: PrototypeLibraryItem[],
  texts: string[],
): PrototypeLibraryItem[] {
  const hay = normalizeLibraryTitle(texts.filter(Boolean).join("\n"));
  if (!hay || !items.length) return [];
  const matched: PrototypeLibraryItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const names = [item.title, ...item.aliases];
    const hit = names.some((n) => {
      const key = normalizeLibraryTitle(n);
      return key.length >= 2 && hay.includes(key);
    });
    if (hit && !seen.has(item.id)) {
      seen.add(item.id);
      matched.push(item);
    }
  }
  matched.sort(
    (a, b) =>
      normalizeLibraryTitle(b.title).length -
      normalizeLibraryTitle(a.title).length,
  );
  return matched;
}

export type LibraryGenerationResolve = {
  matched: PrototypeLibraryItem[];
  /** 实际交给提示词的模式：有匹配用 library，否则降级 components */
  effectiveMode: "library" | "components";
  note: string;
};

export function resolveLibraryGeneration(
  userId: string,
  texts: string[],
): LibraryGenerationResolve {
  const items = listPrototypeLibrary(userId);
  if (!items.length) {
    return {
      matched: [],
      effectiveMode: "components",
      note: "（生成模式原选「原型库」，但库为空，已降级为系统组件）",
    };
  }
  const matched = matchPrototypeLibraryItems(items, texts);
  if (!matched.length) {
    return {
      matched: [],
      effectiveMode: "components",
      note: "（生成模式原选「原型库」，但需求描述未匹配到库内菜单/页面名，已降级为系统组件）",
    };
  }
  return {
    matched,
    effectiveMode: "library",
    note: `（生成模式：原型库；已匹配 ${matched.map((m) => m.title).join("、")}）`,
  };
}

/** 写入 Agent 提示：基于匹配到的库 HTML 改造，且不得改库 */
export function formatLibraryBasePromptBlock(
  matched: PrototypeLibraryItem[],
): string {
  if (!matched.length) return "";
  const parts = matched.slice(0, 8).map((m) => {
    // 库内存的是完整可交互文档；提示词取「样式 + 对应屏」，避免整项目灌进上下文又丢 CSS
    const styles = extractDocumentStyleAssets(m.html).slice(0, 8000);
    const surface =
      extractSurfaceHtml(m.html, m.sourceSurfaceId).trim() || m.html;
    const body = surface.slice(0, 12000);
    const html = styles
      ? `${styles}\n<!-- surface:${m.sourceSurfaceId} -->\n${body}`
      : body;
    return `### 库条目「${m.title}」（${m.kind}，仅作底稿）
\`\`\`html
${html.slice(0, 16000)}
\`\`\``;
  });
  return `【原型库底稿 — 用已有原型库生成】
- 下列 HTML 来自账号「原型库」，请**在此基础上改造**以贴合当前需求/PRD（改文案、字段、交互、增删必要区块均可）。
- 输出写入**当前项目**的 <artifact type="prototype">；**不要**声称已更新原型库；库内基础数据保持不变。
- 尽量保留 data-scope / data-pm-block-id 等结构，便于工作室继续编辑；**保留并合并上方 style**，不要输出无样式白页。
- 匹配到的库条目：

${parts.join("\n\n")}`;
}

export function inferLibraryMode(html: string, surfaceId: string): "ai" | "manual" {
  const surface = extractSurfaceHtml(html, surfaceId);
  return /\bdata-pm-builder\s*=\s*["']?1["']?/i.test(surface) ? "manual" : "ai";
}

/** Upsert by source identity; new entries are uncategorized, existing folders survive. */
export function syncSharedPrototypeLibrary(userId: string, projectId: string, html?: string) {
  assertSameTeamProject(userId, projectId);
  const source = html ?? projectPrototypeHtml(projectId);
  const surfaces = buildLibraryScopePackages(readLibraryScopeSource(projectId,source));
  if (!surfaces.length) return [];
  return getDb().transaction(() => importPrototypeLibrarySurfaces(
    userId, projectId, surfaces.map(s => s.scopeId), undefined, source,
  ))();
}
