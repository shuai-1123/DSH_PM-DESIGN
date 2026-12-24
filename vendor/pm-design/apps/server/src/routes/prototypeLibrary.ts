import {sealPrototypeSource,prototypeContentDigest} from '../prototypeAcceptedContent.js';
import { buildLibraryScopePackages } from "../prototypeLibraryScopes.js";
import { prepareLibraryInsertion } from "../prototypeLibraryApply.js";
import { commitLocalDocumentMutation } from "../documentMutation.js";
import { parseBindingsJson, serializeBindingsJson } from "../scopeBindings.js";
import { Router } from "express";
import { authMiddleware, getMemberRole } from "../auth.js";
import {
  readLibraryScopeSource,
  extractSurfaceHtml,
  syncSharedPrototypeLibrary,
  createPrototypeLibraryFolder,
  deletePrototypeLibraryFolder,
  deletePrototypeLibraryItem,
  getPrototypeLibraryItem,
  importPrototypeLibrarySurfaces,
  listImportCandidatesForProject,
  listImportSurfaces,
  listPrototypeLibrary,
  listPrototypeLibraryFolders,
  movePrototypeLibraryItem,
  packageSurfaceAsDocument,
  refreshPrototypeLibraryItem,
  renamePrototypeLibraryFolder,
} from "../prototypeLibrary.js";
import { getDb } from "../db.js";
import { getActiveTeamId, getProjectTeamId } from "../teams.js";

export const prototypeLibraryRouter = Router();
prototypeLibraryRouter.use(authMiddleware);

function itemSummary(it: {
  id: string;
  title: string;
  aliases: string[];
  kind: string;
  prototypeMode: "ai" | "manual";
  platform: "web" | "mobile";
  sourceScopeId: string|null;
  surfaceIds: string[];
  folderId: string | null;
  sourceProjectId: string;
  sourceProjectName: string;
  sourceSurfaceId: string;
  contentHash?: string;
  hasUpdate: boolean;
  createdAt: string;
  updatedAt: string;
  html: string;
}) {
  return {
    id: it.id,
    title: it.title,
    aliases: it.aliases,
    kind: it.kind,
    prototypeMode: it.prototypeMode,
    platform: it.platform,
    sourceScopeId: it.sourceScopeId,
    surfaceIds: it.surfaceIds,
    folderId: it.folderId,
    sourceProjectId: it.sourceProjectId,
    sourceProjectName: it.sourceProjectName,
    sourceSurfaceId: it.sourceSurfaceId,
    contentHash: it.contentHash,
    hasUpdate: it.hasUpdate,
    createdAt: it.createdAt,
    updatedAt: it.updatedAt,
    htmlPreview: it.html.slice(0, 400),
  };
}

/** 目录 + 条目一次拉取，供左侧树 */
prototypeLibraryRouter.get("/", (req, res) => {
  const folders = listPrototypeLibraryFolders(req.user!.id);
  const items = listPrototypeLibrary(req.user!.id, true);
  res.json({
    folders,
    items: items.map(itemSummary),
  });
});

prototypeLibraryRouter.get("/folders", (req, res) => {
  res.json({ folders: listPrototypeLibraryFolders(req.user!.id) });
});

prototypeLibraryRouter.post("/folders", (req, res) => {
  try {
    const folder = createPrototypeLibraryFolder(
      req.user!.id,
      String(req.body?.name || ""),
      req.body?.parentId ? String(req.body.parentId) : null,
    );
    res.status(201).json({ folder });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "创建失败",
    });
  }
});

prototypeLibraryRouter.patch("/folders/:folderId", (req, res) => {
  try {
    const folder = renamePrototypeLibraryFolder(
      req.user!.id,
      req.params.folderId,
      String(req.body?.name || ""),
    );
    res.json({ folder });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "更新失败",
    });
  }
});

prototypeLibraryRouter.delete("/folders/:folderId", (req, res) => {
  try {
    deletePrototypeLibraryFolder(req.user!.id, req.params.folderId);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "删除失败",
    });
  }
});

/** 选择项目后列出可导入的屏（须放在 /:itemId 之前） */
prototypeLibraryRouter.get("/import/candidates", (req, res) => {
  try {
    const projectId = String(req.query.projectId || "").trim();
    if (!projectId) return res.status(400).json({ error: "请指定项目" });
    const r = listImportCandidatesForProject(req.user!.id, projectId);
    res.json(r);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "加载失败",
    });
  }
});

/** 导入弹窗右侧预览某一页（不入库） */
prototypeLibraryRouter.get("/import/preview", (req, res) => {
  try {
    const projectId = String(req.query.projectId || "").trim();
    const surfaceId = String(req.query.surfaceId || "").trim();
    if (!projectId || !surfaceId) {
      return res.status(400).json({ error: "请指定项目与页面" });
    }
    if (!getMemberRole(projectId, req.user!.id)) {
      return res.status(403).json({ error: "无权访问该项目" });
    }
    const active = getActiveTeamId(req.user!.id);
    const projectTeam = getProjectTeamId(projectId);
    if (!projectTeam || projectTeam !== active) {
      return res.status(400).json({ error: "只能预览当前团队的项目" });
    }
    const row = getDb()
      .prepare(
        `SELECT content FROM documents WHERE project_id = ? AND type = 'prototype'`,
      )
      .get(projectId) as { content?: string } | undefined;
    const full = row?.content || "";
    const candidate = buildLibraryScopePackages(readLibraryScopeSource(projectId,full)).find(p=>p.scopeId===surfaceId);
    const html = candidate?.html || "";
    if (!html.trim()) {
      return res.status(404).json({ error: "找不到该页面" });
    }
    res.json({ html, surfaceId: candidate?.surfaceId, kind:candidate?.kind });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "预览失败",
    });
  }
});

prototypeLibraryRouter.post("/import", (req, res) => {
  try {
    const projectId = String(req.body?.projectId || "").trim();
    const surfaceIds = Array.isArray(req.body?.surfaceIds)
      ? (req.body.surfaceIds as unknown[]).map((s) => String(s || "").trim())
      : [];
    const folderId =
      req.body?.folderId === null || req.body?.folderId === ""
        ? null
        : req.body?.folderId
          ? String(req.body.folderId)
          : null;
    if (!projectId) return res.status(400).json({ error: "请选择项目" });
    const items = importPrototypeLibrarySurfaces(
      req.user!.id,
      projectId,
      surfaceIds,
      folderId,
    );
    res.json({
      items: items.map(itemSummary),
      message: `已导入 ${items.length} 个页面到原型库`,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "导入失败",
    });
  }
});

prototypeLibraryRouter.get("/:itemId", (req, res) => {
  const item = getPrototypeLibraryItem(req.user!.id, req.params.itemId);
  if (!item) return res.status(404).json({ error: "找不到该原型库条目" });
  res.json({ item });
});

prototypeLibraryRouter.patch("/:itemId", (req, res) => {
  try {
    const folderId =
      req.body?.folderId === undefined
        ? undefined
        : req.body.folderId === null || req.body.folderId === ""
          ? null
          : String(req.body.folderId);
    if (folderId === undefined) {
      return res.status(400).json({ error: "请指定 folderId" });
    }
    const item = movePrototypeLibraryItem(
      req.user!.id,
      req.params.itemId,
      folderId,
    );
    res.json({ item: itemSummary(item) });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "移动失败",
    });
  }
});

prototypeLibraryRouter.post("/:itemId/refresh", (req, res) => {
  try {
    const item = refreshPrototypeLibraryItem(req.user!.id, req.params.itemId);
    res.json({
      item: itemSummary(item),
      message: `已从源项目刷新「${item.title}」`,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "刷新失败",
    });
  }
});

prototypeLibraryRouter.delete("/:itemId", (req, res) => {
  try {
    deletePrototypeLibraryItem(req.user!.id, req.params.itemId);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "删除失败",
    });
  }
});

prototypeLibraryRouter.post("/sync-share", (req, res) => {
  const projectId = String(req.body?.projectId || "");
  if (!["owner", "editor"].includes(getMemberRole(projectId, req.user!.id) || "")) {
    return res.status(403).json({ error: "无权同步该项目原型" });
  }
  try {
    const html = typeof req.body?.prototypeHtml === "string" ? req.body.prototypeHtml : undefined;
    const items = syncSharedPrototypeLibrary(req.user!.id, projectId, html);
    res.json({ count: items.length });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "原型库同步失败" });
  }
});

prototypeLibraryRouter.post("/:id/apply", (req, res) => {
  const projectId = String(req.body?.projectId || "");
  if (!["owner", "editor"].includes(getMemberRole(projectId, req.user!.id) || "")) {
    return res.status(403).json({ error: "无权编辑该项目" });
  }
  try {
    if (getProjectTeamId(projectId) !== getActiveTeamId(req.user!.id)) throw new Error("只能导入到当前团队项目");
    const item = getPrototypeLibraryItem(req.user!.id, req.params.id);
    if (!item) throw new Error("原型库条目不存在");
    const row = getDb().prepare("SELECT content, revision FROM documents WHERE project_id = ? AND type = 'prototype'").get(projectId) as { content: string; revision: number };
    const bindingRow = getDb().prepare("SELECT bindings_json, revision FROM scope_bindings WHERE project_id = ?").get(projectId) as { bindings_json: string; revision: number };
    if (!row || !bindingRow) throw new Error("请先创建影响范围");
    if (row.revision !== Number(req.body.revision) || bindingRow.revision !== Number(req.body.bindingRevision)) return res.status(409).json({ error: "原型或影响范围已更新，请刷新后重新选择" });
    const parsed = parseBindingsJson(bindingRow.bindings_json);
    const binding = parsed.bindings.find(b => b.scopeId === req.body.scopeId);
    if (!binding?.surfaceId) throw new Error("影响范围不存在或尚未绑定页面");
    if (extractSurfaceHtml(row.content, binding.surfaceId).trim()) throw new Error("当前影响范围已有原型，已阻止覆盖");
    if ((binding.surfaceKind || "screen") !== item.kind) throw new Error("请选择与当前影响范围类型一致的原型");
    if ((binding.platform || "web") !== item.platform) throw new Error("请选择与当前影响范围端类型一致的原型");
    // Bindings can lag behind historical HTML. Importing one scope does not
    // authorize removing other pages merely because they lack a binding.
    const currentHtml = row.content;
    const inserted = prepareLibraryInsertion({ currentHtml, libraryHtml: item.html,
      sourceSurfaceId: item.sourceSurfaceId, sourceSurfaceIds: item.surfaceIds, targetSurfaceId: binding.surfaceId, scopeId: binding.scopeId,
      title: binding.title, kind: item.kind, parentScreenId: binding.parentScreenId, prototypeMode: item.prototypeMode });
    // This is an existing user-approved library snapshot, not new AI output.
    // Preserve the compiled source; semantic AI sanitizers must not disable its controls.
    const content = sealPrototypeSource(inserted);
    binding.prototypeMode = item.prototypeMode;
    binding.blocks = [];
    const committed = commitLocalDocumentMutation({ projectId, userId: req.user!.id,
      writes: [{ type: "prototype", content, expectedRevision: row.revision, acceptedPrototypeDigest: prototypeContentDigest(content) }],
      binding: { bindingsJson: serializeBindingsJson(parsed.bindings, parsed.navOrder), expectedRevision: bindingRow.revision } });
    res.json({ document: committed.documents[0], bindings: parsed.bindings, bindingRevision: committed.bindingRevision, prototypeMode: item.prototypeMode });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "导入失败" });
  }
});
