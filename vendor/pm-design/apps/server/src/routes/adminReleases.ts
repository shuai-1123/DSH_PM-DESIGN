import {parseReleaseProgress} from "../../../shared/releaseProgress.js";
import { Router } from "express";
import { nanoid } from "nanoid";
import { authMiddleware, requireAccountAdmin } from "../auth.js";
import {
  assertLocalPackAllowed,
  getAppRelease,
  parseSemver,
  startPublishPipeline,
  type AppReleaseRow,
} from "../appReleasePublish.js";
import { releaseItemsToNotes, validateReleaseItems } from "../releaseItems.js";
import { getDb, nowIso } from "../db.js";

export const adminReleasesRouter = Router();

adminReleasesRouter.use(authMiddleware, requireAccountAdmin);

function listReleases(): AppReleaseRow[] {
  return getDb()
    .prepare(
      `SELECT id, version, notes, status,
              created_by as createdBy, created_at as createdAt,
              published_at as publishedAt, error_message as errorMessage,
              progress_stage as progressStage,
              progress_message as progressMessage,
              started_at as startedAt,progress_json as progressJson
       FROM app_releases
       ORDER BY created_at DESC
       LIMIT 100`,
    )
    .all().map((raw: unknown) => {
      const {progressJson,...row}=raw as AppReleaseRow & {progressJson?:string};
      return { ...row, items: [],progress:parseReleaseProgress(progressJson) };
    });
}

adminReleasesRouter.get("/", (_req, res) => {
  res.json({ releases: listReleases() });
});

adminReleasesRouter.get("/:id", (req, res) => {
  const row = getAppRelease(String(req.params.id || ""));
  if (!row) return res.status(404).json({ error: "发版记录不存在" });
  res.json({ release: row });
});

adminReleasesRouter.post("/", (req, res) => {
  const version = String(req.body?.version || "").trim();
  let items;
  try { items = req.body?.items === undefined ? [] : validateReleaseItems(req.body.items); }
  catch (error) { return res.status(400).json({ error: (error as Error).message }); }
  const notes = items.length ? releaseItemsToNotes(items) : String(req.body?.notes || "").trim();
  if (!parseSemver(version)) {
    return res.status(400).json({ error: "版本号须为 x.y.z（如 0.1.1）" });
  }
  if (!notes) {
    return res.status(400).json({ error: "请填写更新内容" });
  }
  const id = nanoid();
  const createdAt = nowIso();
  getDb()
    .prepare(
      `INSERT INTO app_releases
        (id, version, notes, items_json, status, created_by, created_at, published_at, error_message)
       VALUES (?, ?, ?, ?, 'draft', ?, ?, NULL, '')`,
    )
    .run(id, version, notes, JSON.stringify(items), req.user!.id, createdAt);
  res.status(201).json({ release: getAppRelease(id) });
});

adminReleasesRouter.patch("/:id", (req, res) => {
  const id = String(req.params.id || "");
  const row = getAppRelease(id);
  if (!row) return res.status(404).json({ error: "发版记录不存在" });
  if (row.status !== "draft" && row.status !== "failed") return res.status(409).json({ error: "发布中或已发布的版本不能编辑" });
  const version = String(req.body?.version || "").trim();
  if (!parseSemver(version)) return res.status(400).json({ error: "版本号须为 x.y.z" });
  try {
    const items = validateReleaseItems(req.body?.items);
    const result = getDb().prepare(`UPDATE app_releases SET version = ?, notes = ?, items_json = ?
      WHERE id = ? AND status IN ('draft', 'failed')`).run(version, releaseItemsToNotes(items), JSON.stringify(items), id);
    if (!result.changes) return res.status(409).json({ error: "版本状态已改变，请刷新后重试" });
    res.json({ release: getAppRelease(id) });
  } catch (error) { res.status(400).json({ error: (error as Error).message }); }
});

adminReleasesRouter.post("/:id/publish", (req, res) => {
  const id = String(req.params.id || "");
  const row = getAppRelease(id);
  if (!row) return res.status(404).json({ error: "发版记录不存在" });
  if (row.status === "publishing") {
    return res.status(409).json({ error: "该版本正在发布中，请稍候" });
  }
  if (row.status === "published") {
    return res.status(400).json({ error: "该版本已发布成功" });
  }
  const active = getDb()
    .prepare(
      `SELECT version FROM app_releases
       WHERE status = 'publishing' AND id <> ? LIMIT 1`,
    )
    .get(id) as { version: string } | undefined;
  if (active) {
    return res.status(409).json({
      error: `v${active.version} 正在发布中，同一时间只能发布一个桌面版本`,
    });
  }

  try {
    assertLocalPackAllowed();
  } catch (err) {
    const message = err instanceof Error ? err.message : "无法本机打包";
    return res.status(403).json({ error: message });
  }

  const claimed=getDb().transaction(()=>{
    if(getDb().prepare("SELECT id FROM app_releases WHERE status='publishing' LIMIT 1").get())return false;
    return getDb().prepare("UPDATE app_releases SET status='publishing',progress_stage='queued',progress_message='已进入发布队列',progress_json=CASE WHEN status='failed' THEN progress_json ELSE '{}' END,started_at=? WHERE id=? AND status IN ('draft','failed')").run(nowIso(),id).changes===1;
  }).immediate();
  if(!claimed)return res.status(409).json({error:"已有发布任务或版本状态已改变，请刷新后重试"});

  startPublishPipeline(id);
  res.json({ release: getAppRelease(id) });
});
