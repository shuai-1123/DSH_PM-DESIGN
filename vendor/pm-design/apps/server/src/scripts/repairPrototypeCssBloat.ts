import { getDb, initDb } from "../db.js";
import { getDocument } from "../documents.js";

const projectId = process.argv[2] || "";
if (!projectId) throw new Error("缺少 projectId");

initDb();
const before = getDb()
  .prepare(`SELECT length(content) as bytes, revision FROM documents WHERE project_id = ? AND type = 'prototype'`)
  .get(projectId) as { bytes: number; revision: number } | undefined;
if (!before) throw new Error("原型不存在");

const repaired = getDocument(projectId, "prototype");
const after = getDb()
  .prepare(`SELECT length(content) as bytes, revision FROM documents WHERE project_id = ? AND type = 'prototype'`)
  .get(projectId) as { bytes: number; revision: number } | undefined;

console.log(
  JSON.stringify({
    projectId,
    before,
    after,
    returnedBytes: repaired?.content.length || 0,
  }),
);
