"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var strict_1 = require("node:assert/strict");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var better_sqlite3_1 = require("better-sqlite3");
var projectId = 'DRmxNgXy-z4G3o1mCy6Qf';
var dbPath = '/Users/apple/Library/Application Support/PM-Design/data/pm-design.sqlite';
var backupDir = '/Users/apple/Library/Application Support/PM-Design/data/backups';
var backupPath = node_path_1.default.join(backupDir, "pm-design-before-refund-detail-trigger-".concat(Date.now(), ".sqlite"));
node_fs_1.default.mkdirSync(backupDir, { recursive: true });
var db = new better_sqlite3_1.default(dbPath);
var doc = db.prepare("select revision,content from documents where project_id=? and type='prototype'").get(projectId);
strict_1.default.ok(doc === null || doc === void 0 ? void 0 : doc.content, 'prototype not found');
var changed = 0;
var content = doc.content.replace(/<button\b(?=[^>]*\brefund-detail-btn\b)[^>]*>/g, function (tag) {
    changed += 1;
    var next = tag.replace(/\s+onclick="[^"]*"/, " onclick=\"openModal('refundDetailModal')\"");
    if (!/\bdata-pm-target=/.test(next)) {
        next = next.replace(/>$/, " data-pm-target=\"refundDetailModal\">");
    }
    return next;
});
strict_1.default.equal(changed, 2, 'expected exactly two refund detail buttons');
strict_1.default.equal((content.match(/onclick="openModal\('refundDetailModal'\)"/g) || []).length, 2);
await db.backup(backupPath);
var result = db.prepare("update documents\n  set content=?, revision=revision+1, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')\n  where project_id=? and type='prototype' and revision=?").run(content, projectId, doc.revision);
strict_1.default.equal(result.changes, 1, 'prototype revision changed during repair');
db.prepare("update projects set updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') where id=?").run(projectId);
console.log(JSON.stringify({ projectId: projectId, fromRevision: doc.revision, toRevision: doc.revision + 1, changed: changed, backupPath: backupPath }));
db.close();
