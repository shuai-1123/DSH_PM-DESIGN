import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "../config.js";
import { decodeKnowledgeImage } from "../knowledgeImages.js";
import { downloadNotionImage } from "../notionImages.js";
import { Router } from "express";
import { nanoid } from "nanoid";
import { authMiddleware, requireAccountAdmin } from "../auth.js";
import { getDb, nowIso } from "../db.js";
import { backupDatabase } from "../dbBackup.js";

type Row = Record<string, unknown>;

function mapArticle(row: Row, includeContent = true) {
  const content = String(row.content || "");
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category),
    summary: String(row.summary || ""),
    coverImage: String(row.cover_image || ""),
    ...(includeContent ? { content } : {}),
    status: String(row.status),
    isFeatured: Number(row.is_featured || 0) === 1,
    readingMinutes: Math.max(1, Math.ceil(content.replace(/[#>*_`\[\]()!-]/g, "").length / 500)),
    createdBy: String(row.created_by || ""),
    authorName: String(row.author_name || "PM Design"),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    publishedAt: row.published_at ? String(row.published_at) : null,
  };
}

function validateInput(body: Record<string, unknown>) {
  const title = String(body.title || "").trim();
  const category = String(body.category || "").trim();
  const summary = String(body.summary || "").trim();
  const coverImage = String(body.coverImage || "").trim();
  const content = String(body.content || "").trim();
  const status = String(body.status || "draft");
  if (!title) throw new Error("请填写文章标题");
  if (title.length > 120) throw new Error("文章标题不能超过 120 字");
  if (!category) throw new Error("请填写文章分类");
  if (category.length > 30) throw new Error("分类不能超过 30 字");
  if (summary.length > 300) throw new Error("摘要不能超过 300 字");
  if (!content) throw new Error("请填写文章正文");
  if (content.length > 300_000) throw new Error("文章正文过长");
  if (coverImage.length > 6_000_000) throw new Error("封面图片不能超过 6MB");
  if (!coverImage || /^(https?:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(coverImage)) {
    // valid
  } else {
    throw new Error("封面仅支持图片网址或上传图片");
  }
  if (status !== "draft" && status !== "published") throw new Error("发布状态无效");
  return { title, category, summary, coverImage, content, status, isFeatured: Boolean(body.isFeatured) };
}

const SELECT = `SELECT a.*, u.display_name AS author_name
  FROM knowledge_square_articles a
  LEFT JOIN users u ON u.id = a.created_by`;

export const knowledgeSquareRouter = Router();
knowledgeSquareRouter.use(authMiddleware);
knowledgeSquareRouter.get("/images/:filename", (req, res) => {
  if (!/^[A-Za-z0-9_-]+\.(png|jpg|gif|webp)$/.test(req.params.filename)) return res.sendStatus(404);
  res.set("Cache-Control", "private, max-age=86400");
  res.set("X-Content-Type-Options", "nosniff");
  res.sendFile(path.join(DATA_DIR, "knowledge-images", req.params.filename), error => {
    if (error && !res.headersSent) res.sendStatus(404);
  });
});
knowledgeSquareRouter.get("/", (req, res) => {
  const category = String(req.query.category || "").trim();
  const query = String(req.query.q || "").trim();
  const params: string[] = [];
  let where = "WHERE a.status='published'";
  if (category) { where += " AND a.category=?"; params.push(category); }
  if (query) { where += " AND (a.title LIKE ? OR a.summary LIKE ? OR a.content LIKE ?)"; const like = `%${query}%`; params.push(like, like, like); }
  const rows = getDb().prepare(`${SELECT} ${where} ORDER BY a.is_featured DESC, a.published_at DESC, a.updated_at DESC`).all(...params) as Row[];
  const categories = getDb().prepare(`SELECT category, COUNT(*) AS count FROM knowledge_square_articles WHERE status='published' GROUP BY category ORDER BY MIN(published_at) DESC`).all() as Row[];
  res.set("Cache-Control", "no-store");
  res.json({ articles: rows.map((row) => mapArticle(row, false)), categories: categories.map((row) => ({ name: String(row.category), count: Number(row.count) })) });
});
knowledgeSquareRouter.get("/:articleId", (req, res) => {
  const row = getDb().prepare(`${SELECT} WHERE a.id=? AND a.status='published'`).get(req.params.articleId) as Row | undefined;
  if (!row) return res.status(404).json({ error: "文章不存在或尚未发布" });
  res.set("Cache-Control", "no-store");
  res.json({ article: mapArticle(row) });
});

export const adminKnowledgeSquareRouter = Router();
adminKnowledgeSquareRouter.use(authMiddleware, requireAccountAdmin);
adminKnowledgeSquareRouter.post("/images", async (req, res) => {
  try {
    const { bytes, extension } = req.body?.url
      ? await downloadNotionImage(req.body.url)
      : decodeKnowledgeImage(req.body?.data);
    const filename = `${nanoid()}.${extension}`;
    const directory = path.join(DATA_DIR, "knowledge-images");
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, filename), bytes, { flag: "wx" });
    res.status(201).json({ url: `/api/knowledge-square/images/${filename}` });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "图片上传失败" });
  }
});
adminKnowledgeSquareRouter.get("/", (_req, res) => {
  const rows = getDb().prepare(`${SELECT} ORDER BY a.updated_at DESC`).all() as Row[];
  res.json({ articles: rows.map((row) => mapArticle(row)) });
});
adminKnowledgeSquareRouter.post("/", (req, res) => {
  try {
    const value = validateInput(req.body || {});
    const id = nanoid();
    const time = nowIso();
    const publishedAt = value.status === "published" ? time : null;
    getDb().prepare(`INSERT INTO knowledge_square_articles
      (id,title,category,summary,cover_image,content,status,is_featured,created_by,created_at,updated_at,published_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, value.title, value.category, value.summary, value.coverImage, value.content, value.status, value.isFeatured ? 1 : 0, req.user!.id, time, time, publishedAt);
    backupDatabase("knowledge-square-create");
    const row = getDb().prepare(`${SELECT} WHERE a.id=?`).get(id) as Row;
    res.status(201).json({ article: mapArticle(row) });
  } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : "新增文章失败" }); }
});
adminKnowledgeSquareRouter.put("/:articleId", (req, res) => {
  try {
    const value = validateInput(req.body || {});
    const current = getDb().prepare(`SELECT status,published_at FROM knowledge_square_articles WHERE id=?`).get(req.params.articleId) as Row | undefined;
    if (!current) return res.status(404).json({ error: "文章不存在" });
    const publishedAt = value.status === "published" ? String(current.published_at || nowIso()) : null;
    getDb().prepare(`UPDATE knowledge_square_articles SET title=?,category=?,summary=?,cover_image=?,content=?,status=?,is_featured=?,updated_at=?,published_at=? WHERE id=?`).run(value.title, value.category, value.summary, value.coverImage, value.content, value.status, value.isFeatured ? 1 : 0, nowIso(), publishedAt, req.params.articleId);
    backupDatabase("knowledge-square-update");
    const row = getDb().prepare(`${SELECT} WHERE a.id=?`).get(req.params.articleId) as Row;
    res.json({ article: mapArticle(row) });
  } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : "保存文章失败" }); }
});
adminKnowledgeSquareRouter.delete("/:articleId", (req, res) => {
  const result = getDb().prepare(`DELETE FROM knowledge_square_articles WHERE id=?`).run(req.params.articleId);
  if (!result.changes) return res.status(404).json({ error: "文章不存在" });
  backupDatabase("knowledge-square-delete");
  res.json({ ok: true });
});
