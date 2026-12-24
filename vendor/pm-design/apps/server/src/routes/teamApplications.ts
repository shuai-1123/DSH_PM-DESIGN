import { Router } from "express";
import { nanoid } from "nanoid";
import { authMiddleware, requireAccountAdmin } from "../auth.js";
import { getDb, nowIso } from "../db.js";
import { backupDatabase } from "../dbBackup.js";

const statuses = ["new", "contacted", "completed", "closed"];
const sizes = ["2–5人", "6–20人", "21–50人", "51–100人", "100人以上"];
function field(body: Record<string, unknown>, key: string, label: string, max: number, required = true) {
  const value = body[key];
  if (typeof value !== "string" || (required && !value.trim()) || value.trim().length > max) {
    throw new Error(`请填写${label}（最多 ${max} 字）`);
  }
  return value.trim();
}
function mapRow(row: Record<string, unknown>) {
  return {id: row.id, organization: row.organization, contactName: row.contact_name,
    contact: row.contact, teamSize: row.team_size, requirements: row.requirements,
    status: row.status, adminNote: row.admin_note, username: row.username,
    displayName: row.display_name, createdAt: row.created_at, updatedAt: row.updated_at};
}
export const teamApplicationsRouter = Router();
teamApplicationsRouter.use(authMiddleware);
teamApplicationsRouter.post("/", (req, res, next) => {
  let values: string[];
  try {
    const body = req.body || {};
    values = [field(body, "organization", "公司／团队名称", 100), field(body, "contactName", "联系人", 50),
      field(body, "contact", "联系方式", 150), field(body, "teamSize", "团队规模", 20),
      field(body, "requirements", "需求说明", 2000, false)];
    if (!sizes.includes(values[3])) throw new Error("请选择有效的团队规模");
  } catch (error) { return res.status(400).json({error: error instanceof Error ? error.message : "申请信息无效"}); }
  try {
    const db = getDb(), time = nowIso();
    const result = db.transaction(() => {
      // 网络重试不会重复创建同一份申请。
      const existing = db.prepare(`SELECT id FROM team_applications WHERE user_id=? AND organization=? AND contact_name=? AND contact=? AND team_size=? AND requirements=? AND status IN ('new','contacted') LIMIT 1`).get(req.user!.id, ...values) as {id: string} | undefined;
      if (existing) return {id: existing.id, duplicate: true};
      const recent = db.prepare("SELECT count(*) AS n FROM team_applications WHERE user_id=? AND created_at>?").get(req.user!.id, new Date(Date.now()-3600000).toISOString()) as {n:number};
      if (recent.n >= 5) return null;
      const id = nanoid();
      db.prepare(`INSERT INTO team_applications (id,user_id,organization,contact_name,contact,team_size,requirements,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`).run(id,req.user!.id,...values,time,time);
      return {id, duplicate: false};
    })();
    if (!result) return res.status(429).json({error:"提交过于频繁，请稍后再试"});
    if (!result.duplicate) backupDatabase("team-application-create");
    res.status(result.duplicate ? 200 : 201).json(result);
  } catch (error) { next(error); }
});
export const adminTeamApplicationsRouter = Router();
adminTeamApplicationsRouter.use(authMiddleware, requireAccountAdmin);
adminTeamApplicationsRouter.get("/", (req, res) => {
  res.set("Cache-Control", "no-store");
  const status = String(req.query.status || "");
  if (status && !statuses.includes(status)) return res.status(400).json({error:"处理状态无效"});
  const rows = getDb().prepare(`SELECT a.*,u.username,u.display_name FROM team_applications a JOIN users u ON u.id=a.user_id ${status ? "WHERE a.status=?" : ""} ORDER BY a.created_at DESC`).all(...(status ? [status] : [])) as Record<string,unknown>[];
  res.json({items: rows.map(mapRow)});
});
adminTeamApplicationsRouter.put("/:id", (req,res) => {
  const status = req.body?.status, note = req.body?.adminNote;
  if (!statuses.includes(status) || typeof note !== "string" || note.length > 2000) return res.status(400).json({error:"处理状态或备注无效"});
  const result = getDb().prepare("UPDATE team_applications SET status=?,admin_note=?,updated_at=? WHERE id=?").run(status,note.trim(),nowIso(),req.params.id);
  if (!result.changes) return res.status(404).json({error:"团队申请不存在"});
  backupDatabase("team-application-update");
  res.json({ok:true});
});
