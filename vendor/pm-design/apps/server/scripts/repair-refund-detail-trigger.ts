import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const projectId = 'DRmxNgXy-z4G3o1mCy6Qf';
const dbPath = '/Users/apple/Library/Application Support/PM-Design/data/pm-design.sqlite';
const backupDir = '/Users/apple/Library/Application Support/PM-Design/data/backups';
const backupPath = path.join(backupDir, `pm-design-before-refund-detail-trigger-${Date.now()}.sqlite`);
fs.mkdirSync(backupDir, { recursive: true });

const db = new Database(dbPath);
const doc = db.prepare("select revision,content from documents where project_id=? and type='prototype'").get(projectId) as { revision: number; content: string };
assert.ok(doc?.content, 'prototype not found');

let changed = 0;
const content = doc.content.replace(/<button\b(?=[^>]*\brefund-detail-btn\b)[^>]*>/g, (tag) => {
  changed += 1;
  let next = tag.replace(/\s+onclick="[^"]*"/, ` onclick="openModal('refundDetailModal')"`);
  if (!/\bdata-pm-target=/.test(next)) {
    next = next.replace(/>$/, ` data-pm-target="refundDetailModal">`);
  }
  return next;
});
assert.equal(changed, 2, 'expected exactly two refund detail buttons');
assert.equal((content.match(/onclick="openModal\('refundDetailModal'\)"/g) || []).length, 2);

await db.backup(backupPath);
const result = db.prepare(`update documents
  set content=?, revision=revision+1, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  where project_id=? and type='prototype' and revision=?`).run(content, projectId, doc.revision);
assert.equal(result.changes, 1, 'prototype revision changed during repair');
db.prepare("update projects set updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') where id=?").run(projectId);
console.log(JSON.stringify({ projectId, fromRevision: doc.revision, toRevision: doc.revision + 1, changed, backupPath }));
db.close();
