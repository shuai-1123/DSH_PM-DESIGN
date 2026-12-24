/**
 * 恢复「样机申请流程」到点选误覆盖之前的完整快照（本地 11:46）。
 * 跳过 12:06 那份已损坏的短 PRD 快照。
 */
import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DB_PATH = path.join(ROOT, "data/pm-design.sqlite");
const PID = "XmX7ybbe0ijPIJSMmJUAM";
/** 本地 11:46，点选覆盖前最后一份完整快照 */
const SNAP_ID = "J9gysxX2jiNYC-VreaTXi";

const db = new Database(DB_PATH);

const snap = db
  .prepare(
    `SELECT id, created_at as createdAt, snapshot_json as snapshotJson
     FROM project_snapshots
     WHERE id = ? AND project_id = ?`,
  )
  .get(SNAP_ID, PID);

if (!snap) {
  console.error("快照不存在", SNAP_ID);
  process.exit(1);
}

const payload = JSON.parse(snap.snapshotJson);
const now = new Date().toISOString();
const local = new Date(snap.createdAt).toLocaleString("zh-CN", { hour12: false });

console.log("恢复快照:", snap.id, snap.createdAt, `(本地 ${local})`);
console.log(
  "长度 requirements/prd/prototype:",
  (payload.requirements || "").length,
  (payload.prd || "").length,
  (payload.prototype || "").length,
);

if ((payload.prd || "").length < 20000) {
  console.error("这份快照 PRD 看起来也不完整，已中止");
  process.exit(1);
}

const upd = db.prepare(
  `UPDATE documents SET content = ?, revision = revision + 1, updated_at = ?
   WHERE project_id = ? AND type = ?`,
);

const tx = db.transaction(() => {
  for (const type of ["requirements", "prd", "prototype"]) {
    const content =
      type === "requirements"
        ? payload.requirements ?? ""
        : type === "prd"
          ? payload.prd ?? ""
          : payload.prototype ?? "";
    const row = db
      .prepare(`SELECT revision FROM documents WHERE project_id = ? AND type = ?`)
      .get(PID, type);
    if (row) upd.run(content, now, PID, type);
    else {
      db.prepare(
        `INSERT INTO documents (project_id, type, content, revision, updated_at, updated_by)
         VALUES (?, ?, ?, 1, ?, NULL)`,
      ).run(PID, type, content, now);
    }
  }

  const bindings = Array.isArray(payload.bindings) ? payload.bindings : [];
  const navOrder = Array.isArray(payload.navOrder) ? payload.navOrder : [];
  const bindingsJson = JSON.stringify({ bindings, navOrder });
  const nextRev = Math.max(1, Number(payload.bindingsRevision || 0) + 1);
  db.prepare(
    `INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(project_id) DO UPDATE SET
       bindings_json = excluded.bindings_json,
       revision = excluded.revision,
       updated_at = excluded.updated_at`,
  ).run(PID, bindingsJson, nextRev, now);

  db.prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`).run(now, PID);

  const owner = db
    .prepare(`SELECT created_by as uid FROM projects WHERE id = ?`)
    .get(PID);

  const uid = owner?.uid;
  if (uid) {
    db.prepare(
      `INSERT INTO activities (id, project_id, user_id, action, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      `restore_${Date.now()}`,
      PID,
      uid,
      "恢复自动快照",
      `恢复到 ${local}（跳过损坏短 PRD 快照；点选改原型曾误覆盖 PRD）`,
      now,
    );
  }
});

tx();

const after = db
  .prepare(
    `SELECT type, length(content) as n, revision FROM documents WHERE project_id = ? ORDER BY type`,
  )
  .all(PID);
console.log("恢复完成:", after);

// 删掉损坏的短 PRD 快照，避免界面「最近」又指向它
const bad = db
  .prepare(
    `SELECT id, created_at, length(json_extract(snapshot_json,'\$.prd')) as prd_len
     FROM project_snapshots WHERE project_id = ? ORDER BY created_at DESC LIMIT 3`,
  )
  .all(PID);
for (const row of bad) {
  if (row.prd_len > 0 && row.prd_len < 20000) {
    db.prepare(`DELETE FROM project_snapshots WHERE id = ?`).run(row.id);
    console.log("已删除损坏快照", row.id, row.created_at, "prd_len=", row.prd_len);
  }
}

db.close();
