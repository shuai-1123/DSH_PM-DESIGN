import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { DB_PATH, PROJECTS_DIR, ROOT } from '../src/config.js';
import { initDb, getDb } from '../src/db.js';
import { getDocument, saveDocumentContent } from '../src/documents.js';
import { sanitizePrototypeContent } from '../src/prototypeSanitize.js';
import { listPrototypeSurfacesDeep } from '../src/prototypeSafety.js';

const projectId = 'QB672nq3bAmJZUHz9CP5-';
const archive = path.join(ROOT, 'artifacts/prototype-recovery-20260923');
const source = path.join(PROJECTS_DIR, projectId, '.prototype-source/r107-20260914061530968-996b9d7f.html');
const html = fs.readFileSync(source, 'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'), '996b9d7f98b49d77905dd0dbf2ddc588c789efb1b9fc38ec6c94d1997de973cb');
const expected = ['dashboard', 'pm-邮件识别规则-7u4x', 'pm-指标详情页-yec5'];
const clean = sanitizePrototypeContent(html);
const ids = listPrototypeSurfacesDeep(clean).map(s => s.id);
for (const id of expected) assert(ids.includes(id), `Missing ${id}`);
assert(!clean.includes('tiktokOrders'));
fs.mkdirSync(archive, {recursive: true});
fs.writeFileSync(path.join(archive, 'recovered-preview.html'), clean);
console.log(JSON.stringify({mode: process.argv.includes('--apply') ? 'apply' : 'preview', ids, length: clean.length}));
if (process.argv.includes('--apply')) {
  const backup = path.join(archive, 'before-recovery.sqlite');
  assert(!fs.existsSync(backup), 'Backup already exists: refuse to overwrite');
  const db = new Database(DB_PATH, {readonly: true});
  const before = db.prepare("select revision,content from documents where project_id=? and type='prototype'").get(projectId) as {revision: number; content: string};
  await db.backup(backup);
  db.close();
  fs.cpSync(path.join(PROJECTS_DIR, projectId, '.prototype-source'), path.join(archive, 'source-history-before'), {recursive: true});
  fs.copyFileSync(path.join(PROJECTS_DIR, projectId, 'prototype.html'), path.join(archive, 'source-before.html'));
  initDb();
  const owner = getDb().prepare('select created_by from projects where id=?').get(projectId) as {created_by: string};
  const saved = saveDocumentContent(projectId, 'prototype', html, owner.created_by, {expectedRevision: before.revision, allowPrototypeRollback: true});
  for (let i = 0; i < 2; i++) {
    const read = getDocument(projectId, 'prototype')!;
    const readIds = listPrototypeSurfacesDeep(read.content).map(s => s.id);
    for (const id of expected) assert(readIds.includes(id));
    assert(!read.content.includes('tiktokOrders'));
  }
  getDb().prepare('insert into activities(id,project_id,user_id,action,detail,created_at) values(?,?,?,?,?,?)').run(
    'recovery-amazon-20260923-' + Date.now(), projectId, owner.created_by, '恢复原型源码',
    '从 2026-09-14 revision 107 完整源码恢复三个页面；原数据库和源码已备份。', new Date().toISOString());
  console.log(JSON.stringify({restored: true, revision: saved.revision, backup}));
  getDb().close();
}
