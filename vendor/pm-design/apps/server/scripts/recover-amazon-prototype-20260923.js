"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var strict_1 = require("node:assert/strict");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
var better_sqlite3_1 = require("better-sqlite3");
var config_js_1 = require("../src/config.js");
var db_js_1 = require("../src/db.js");
var documents_js_1 = require("../src/documents.js");
var prototypeSanitize_js_1 = require("../src/prototypeSanitize.js");
var prototypeSafety_js_1 = require("../src/prototypeSafety.js");
var projectId = 'QB672nq3bAmJZUHz9CP5-';
var archive = node_path_1.default.join(config_js_1.ROOT, 'artifacts/prototype-recovery-20260923');
var source = node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId, '.prototype-source/r107-20260914061530968-996b9d7f.html');
var html = node_fs_1.default.readFileSync(source, 'utf8');
strict_1.default.equal((0, node_crypto_1.createHash)('sha256').update(html).digest('hex'), '996b9d7f98b49d77905dd0dbf2ddc588c789efb1b9fc38ec6c94d1997de973cb');
var expected = ['dashboard', 'pm-邮件识别规则-7u4x', 'pm-指标详情页-yec5'];
var clean = (0, prototypeSanitize_js_1.sanitizePrototypeContent)(html);
var ids = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(clean).map(function (s) { return s.id; });
for (var _i = 0, expected_1 = expected; _i < expected_1.length; _i++) {
    var id = expected_1[_i];
    (0, strict_1.default)(ids.includes(id), "Missing ".concat(id));
}
(0, strict_1.default)(!clean.includes('tiktokOrders'));
node_fs_1.default.mkdirSync(archive, { recursive: true });
node_fs_1.default.writeFileSync(node_path_1.default.join(archive, 'recovered-preview.html'), clean);
console.log(JSON.stringify({ mode: process.argv.includes('--apply') ? 'apply' : 'preview', ids: ids, length: clean.length }));
if (process.argv.includes('--apply')) {
    var backup = node_path_1.default.join(archive, 'before-recovery.sqlite');
    (0, strict_1.default)(!node_fs_1.default.existsSync(backup), 'Backup already exists: refuse to overwrite');
    var db = new better_sqlite3_1.default(config_js_1.DB_PATH, { readonly: true });
    var before = db.prepare("select revision,content from documents where project_id=? and type='prototype'").get(projectId);
    await db.backup(backup);
    db.close();
    node_fs_1.default.cpSync(node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId, '.prototype-source'), node_path_1.default.join(archive, 'source-history-before'), { recursive: true });
    node_fs_1.default.copyFileSync(node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId, 'prototype.html'), node_path_1.default.join(archive, 'source-before.html'));
    (0, db_js_1.initDb)();
    var owner = (0, db_js_1.getDb)().prepare('select created_by from projects where id=?').get(projectId);
    var saved = (0, documents_js_1.saveDocumentContent)(projectId, 'prototype', html, owner.created_by, { expectedRevision: before.revision, allowPrototypeRollback: true });
    for (var i = 0; i < 2; i++) {
        var read = (0, documents_js_1.getDocument)(projectId, 'prototype');
        var readIds = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(read.content).map(function (s) { return s.id; });
        for (var _a = 0, expected_2 = expected; _a < expected_2.length; _a++) {
            var id = expected_2[_a];
            (0, strict_1.default)(readIds.includes(id));
        }
        (0, strict_1.default)(!read.content.includes('tiktokOrders'));
    }
    (0, db_js_1.getDb)().prepare('insert into activities(id,project_id,user_id,action,detail,created_at) values(?,?,?,?,?,?)').run('recovery-amazon-20260923-' + Date.now(), projectId, owner.created_by, '恢复原型源码', '从 2026-09-14 revision 107 完整源码恢复三个页面；原数据库和源码已备份。', new Date().toISOString());
    console.log(JSON.stringify({ restored: true, revision: saved.revision, backup: backup }));
    (0, db_js_1.getDb)().close();
}
