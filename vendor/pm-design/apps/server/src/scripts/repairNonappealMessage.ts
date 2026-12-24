import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { DB_PATH } from "../config.js";
import { repairNonappealMessage } from "../repairNonappealMessage.js";
import { pruneImpossiblePrototypeCss } from "../prototypeCssReachability.js";
import { commitLocalDocumentMutation } from "../documentMutation.js";

const projectId = process.argv[2];
if (!projectId) throw new Error("缺少项目 ID");
const commit = process.argv.includes("--commit");
const db = new Database(DB_PATH, { readonly: !commit });
db.pragma("busy_timeout = 8000");
try {
  const row = db.prepare("SELECT content, revision, updated_by FROM documents WHERE project_id=? AND type='prototype'").get(projectId) as { content: string; revision: number; updated_by: string };
  if (!row) throw new Error("原型不存在");
  const patched = repairNonappealMessage(row.content);
  const next = pruneImpossiblePrototypeCss(patched);
  const report = { projectId, revision: row.revision, beforeBytes: Buffer.byteLength(row.content), afterBytes: Buffer.byteLength(next), scriptRepaired: patched !== row.content };
  fs.writeFileSync('/tmp/pm-nonappeal-repaired.html', next);
  if (commit && next !== row.content) {
    const backup = path.join(path.dirname(DB_PATH), 'backups', `pm-design-before-nonappeal-fix-${Date.now()}.sqlite`);
    await db.backup(backup);
    const result = commitLocalDocumentMutation({ database: db, projectId, userId: row.updated_by, writes: [{ type: 'prototype', content: next, expectedRevision: row.revision }] });
    const saved = result.documents[0];
    console.log(JSON.stringify({ ...report, backup, savedRevision: saved.revision, savedBytes: Buffer.byteLength(saved.content) }));
  } else console.log(JSON.stringify({ ...report, dryRun: true }));
} finally { db.close(); }
