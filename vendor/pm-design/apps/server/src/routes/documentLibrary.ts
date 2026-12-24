import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  disableDocumentShareByToken,
  getDocumentShareByProject,
  isLocalShareUrl,
  listDocumentLibrary,
  upsertDocumentShare,
} from "../documentLibrary.js";
import { getDb } from "../db.js";

/** 文档库：账号及项目成员可见的「对外分享链接」列表 */
export const documentLibraryRouter = Router();
documentLibraryRouter.use(authMiddleware);

documentLibraryRouter.get("/", (req, res) => {
  const q = String(req.query.q || "");
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 12;
  const result = listDocumentLibrary({
    userId: req.user!.id,
    q,
    page,
    pageSize,
  });
  res.json(result);
});

/** 按项目取已登记的对外分享链接（分享弹窗复用旧 token） */
documentLibraryRouter.get("/by-project/:projectId", (req, res) => {
  const item = getDocumentShareByProject(
    req.user!.id,
    String(req.params.projectId || ""),
  );
  res.json({ item });
});

/** 登记远程分享链接（本机点「上传到分享服务器」后调用） */
documentLibraryRouter.post("/register", (req, res) => {
  const body = (req.body || {}) as {
    projectId?: string;
    projectName?: string;
    token?: string;
    url?: string;
    path?: string;
    mode?: string;
  };
  const projectId = String(body.projectId || "").trim();
  const projectName = String(body.projectName || "").trim() || "未命名项目";
  const token = String(body.token || "").trim();
  const url = String(body.url || "").trim();
  const path = String(body.path || "").trim() || (token ? `/share/${token}` : "");
  const mode = body.mode === "project" ? "project" : "snapshot";

  if (!projectId || !token || !url) {
    return res.status(400).json({ error: "缺少 projectId / token / url" });
  }
  if (isLocalShareUrl(url)) {
    return res.status(400).json({
      error:
        "文档库只登记对外分享链接。请先在「设置」配置远程分享服务器，再点「分享」上传。",
    });
  }

  const id = upsertDocumentShare({
    projectId,
    projectName,
    token,
    url,
    path,
    mode,
    createdBy: req.user!.id,
  });
  res.status(201).json({ id, ok: true });
});

/** 浏览器历史分享批量补录：一次请求完成，避免文档库首屏的 N+1 请求。 */
documentLibraryRouter.post("/register-batch", (req, res) => {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (rawItems.length > 500) {
    return res.status(400).json({ error: "单次最多同步 500 条分享记录" });
  }

  const db = getDb();
  const syncBatch = db.transaction((items: typeof rawItems) => {
    let count = 0;
    const projectNameQuery = db.prepare(
      `SELECT p.name
       FROM projects p
       LEFT JOIN project_members pm
         ON pm.project_id = p.id AND pm.user_id = ?
       WHERE p.id = ? AND (p.created_by = ? OR pm.user_id IS NOT NULL)
       LIMIT 1`,
    );
    for (const raw of items) {
      const projectId = String(raw?.projectId || "").trim();
      const token = String(raw?.token || "").trim();
      const url = String(raw?.url || "").trim();
      if (!projectId || !token || !url || isLocalShareUrl(url)) continue;
      const path = String(raw?.path || "").trim() || `/share/${token}`;
      const project = projectNameQuery.get(
        req.user!.id,
        projectId,
        req.user!.id,
      ) as { name: string } | undefined;

      upsertDocumentShare({
        projectId,
        projectName: project?.name || "未命名项目",
        token,
        url,
        path,
        mode: raw?.mode === "project" ? "project" : "snapshot",
        createdBy: req.user!.id,
      });
      count += 1;
    }
    return count;
  });
  const synced = syncBatch(rawItems);
  res.json({ ok: true, synced });
});

documentLibraryRouter.delete("/:token", (req, res) => {
  const token = String(req.params.token || "").trim();
  if (!token) return res.status(400).json({ error: "无效链接" });
  disableDocumentShareByToken(token);
  res.json({ ok: true });
});
