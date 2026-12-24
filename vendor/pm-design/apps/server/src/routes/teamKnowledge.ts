/**
 * 团队级知识库 API（按当前活跃团队隔离，不强制绑定需求项目）。
 * 旧路径 /api/projects/:id/knowledge 仍可用，内部同样按团队过滤。
 */
import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  deleteKnowledgeDocByTeam,
  ensureTeamKnowledgeAnchor,
  getKnowledgeDocContentByTeam,
  getKnowledgeGroupedByTeam,
  importDevBundle,
  importKnowledgeText,
  listKnowledgeDocsByTeam,
  searchKnowledge,
} from "../knowledge.js";
import {
  clearTeamKnowledgeRootPath,
  getStoredTeamKnowledgeRootRaw,
  isKnowledgeRootAvailable,
  normalizeKnowledgeRootPath,
  pickKnowledgeFolderNative,
  setTeamKnowledgeRootPath,
} from "../knowledgeRoot.js";
import { getActiveTeamId, getTeamRole } from "../teams.js";

export const teamKnowledgeRouter = Router();
teamKnowledgeRouter.use(authMiddleware);

function requireActiveTeamMember(
  req: Parameters<typeof authMiddleware>[0],
  res: Parameters<typeof authMiddleware>[1],
  next: () => void,
) {
  try {
    const teamId = getActiveTeamId(req.user!.id);
    if (!getTeamRole(teamId, req.user!.id)) {
      res.status(403).json({ error: "你不在当前团队中" });
      return;
    }
    (req as typeof req & { activeTeamId?: string }).activeTeamId = teamId;
    next();
  } catch (e) {
    res.status(400).json({
      error: e instanceof Error ? e.message : "无法确定当前团队",
    });
  }
}

teamKnowledgeRouter.use(requireActiveTeamMember);

function teamIdOf(req: { activeTeamId?: string; user?: { id: string } }) {
  return req.activeTeamId || getActiveTeamId(req.user!.id);
}

teamKnowledgeRouter.get("/", (req, res) => {
  const teamId = teamIdOf(req);
  const grouped = String(req.query.grouped || "") === "1";
  if (grouped) {
    res.json(getKnowledgeGroupedByTeam(teamId, req.user!.id));
    return;
  }
  res.json({ docs: listKnowledgeDocsByTeam(teamId), teamId });
});

teamKnowledgeRouter.get("/docs/:docId", (req, res) => {
  const doc = getKnowledgeDocContentByTeam(teamIdOf(req), req.params.docId);
  if (!doc) return res.status(404).json({ error: "文档不存在" });
  res.json({ doc });
});

teamKnowledgeRouter.get("/search", (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.status(400).json({ error: "请输入检索关键词" });
  const teamId = teamIdOf(req);
  const anchor = ensureTeamKnowledgeAnchor(teamId, req.user!.id);
  const hits = searchKnowledge(anchor, q, 10, req.user!.id);
  res.json({ hits, query: q, teamId });
});

teamKnowledgeRouter.get("/root", (req, res) => {
  const teamId = teamIdOf(req);
  const stored = getStoredTeamKnowledgeRootRaw(teamId, req.user!.id);
  const ok = isKnowledgeRootAvailable(stored);
  res.json({
    rootPath: stored,
    ok,
    canPickNative: process.platform === "darwin",
    teamId,
  });
});

teamKnowledgeRouter.put("/root", (req, res) => {
  try {
    const pathInput = String(req.body?.path || req.body?.rootPath || "").trim();
    if (!pathInput) {
      return res.status(400).json({ error: "请填写文件夹路径" });
    }
    const { rootPath } = setTeamKnowledgeRootPath(
      teamIdOf(req),
      req.user!.id,
      pathInput,
    );
    res.json({ ok: true, rootPath });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "保存失败",
    });
  }
});

teamKnowledgeRouter.delete("/root", (req, res) => {
  clearTeamKnowledgeRootPath(teamIdOf(req), req.user!.id);
  res.json({ ok: true });
});

teamKnowledgeRouter.post("/root/pick", async (req, res) => {
  const picked = await pickKnowledgeFolderNative();
  if (!picked) {
    return res.status(400).json({
      error:
        process.platform === "darwin"
          ? "未选择文件夹或已取消"
          : "当前系统请手动填写文件夹路径",
      canPickNative: process.platform === "darwin",
    });
  }
  try {
    const { rootPath } = setTeamKnowledgeRootPath(
      teamIdOf(req),
      req.user!.id,
      picked,
    );
    res.json({ ok: true, picked, rootPath });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "路径无效",
      picked,
      normalized: normalizeKnowledgeRootPath(picked),
    });
  }
});

teamKnowledgeRouter.post("/import", (req, res) => {
  try {
    const teamId = teamIdOf(req);
    const projectId = ensureTeamKnowledgeAnchor(teamId, req.user!.id);
    const filename = String(req.body?.filename || "").trim();
    const content = String(req.body?.content || "");
    const title = req.body?.title ? String(req.body.title) : undefined;
    if (!filename) return res.status(400).json({ error: "请提供文件名" });
    const kind = req.body?.kind ? String(req.body.kind) : undefined;
    const moduleName = req.body?.moduleName
      ? String(req.body.moduleName)
      : undefined;
    const doc = importKnowledgeText({
      projectId,
      userId: req.user!.id,
      filename,
      content,
      title,
      kind,
      moduleName,
    });
    res.status(201).json({ doc });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "导入失败",
    });
  }
});

teamKnowledgeRouter.post("/import-bundle", (req, res) => {
  try {
    const teamId = teamIdOf(req);
    const projectId = ensureTeamKnowledgeAnchor(teamId, req.user!.id);
    const folderName = String(req.body?.folderName || "").trim();
    const files = Array.isArray(req.body?.files) ? req.body.files : [];
    const mode = req.body?.mode === "append" ? "append" : "replace";
    const normalized = files
      .map((f: { relativePath?: unknown; content?: unknown }) => ({
        relativePath: String(f?.relativePath || "").trim(),
        content: String(f?.content ?? ""),
      }))
      .filter((f: { relativePath: string }) => f.relativePath);
    const result = importDevBundle({
      projectId,
      userId: req.user!.id,
      folderName,
      files: normalized,
      mode,
    });
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "导入失败",
    });
  }
});

teamKnowledgeRouter.delete("/:docId", (req, res) => {
  const ok = deleteKnowledgeDocByTeam(teamIdOf(req), req.params.docId);
  if (!ok) return res.status(404).json({ error: "文档不存在" });
  res.json({ ok: true });
});
