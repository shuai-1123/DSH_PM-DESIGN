"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var better_sqlite3_1 = require("better-sqlite3");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var prototypeLibraryScopes_js_1 = require("../src/prototypeLibraryScopes.js");
var scopeBindings_js_1 = require("../src/scopeBindings.js");
var path = process.argv[2];
if (!path)
    throw new Error("DB path required");
var apply = process.argv.includes("--apply");
var db = new better_sqlite3_1.default(path, { readonly: !apply, fileMustExist: true });
db.pragma("busy_timeout=8000");
var projects = db.prepare("SELECT p.id,p.name,p.team_id,p.created_by FROM projects p WHERE p.id IN (SELECT project_id FROM document_library WHERE enabled=1 UNION SELECT project_id FROM project_shares WHERE enabled=1)").all();
var plans = projects.map(function (project) {
    var _a, _b, _c;
    var docs = db.prepare("SELECT type,content,revision FROM documents WHERE project_id=?").all(project.id);
    var row = db.prepare("SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?").get(project.id);
    var parsed = (0, scopeBindings_js_1.parseBindingsJson)((row === null || row === void 0 ? void 0 : row.bindings_json) || "[]");
    var packages = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)({ html: ((_a = docs.find(function (d) { return d.type === 'prototype'; })) === null || _a === void 0 ? void 0 : _a.content) || '', requirements: ((_b = docs.find(function (d) { return d.type === 'requirements'; })) === null || _b === void 0 ? void 0 : _b.content) || '', prd: ((_c = docs.find(function (d) { return d.type === 'prd'; })) === null || _c === void 0 ? void 0 : _c.content) || '', bindings: parsed.bindings, navOrder: parsed.navOrder });
    return { project: project, docs: docs, row: row, packages: packages };
});
console.log(JSON.stringify(plans.map(function (p) { return ({ project: p.project.name, scopes: p.packages.map(function (s) { return ({ title: s.title, scopeId: s.scopeId, root: s.surfaceId, parts: s.surfaceIds.length }); }) }); })));
if (apply) {
    var dir = (0, node_path_1.join)((0, node_path_1.dirname)(path), 'backups');
    (0, node_fs_1.mkdirSync)(dir, { recursive: true });
    var backup = (0, node_path_1.join)(dir, "pm-before-scope-library-reconcile-".concat(Date.now(), ".sqlite"));
    await db.backup(backup);
    var inserted_1 = 0, updated_1 = 0, removed_1 = 0;
    db.transaction(function () {
        var columns = db.prepare('PRAGMA table_info(prototype_library)').all();
        var _loop_1 = function (name_1) {
            if (!columns.some(function (c) { return c.name === name_1; }))
                db.exec("ALTER TABLE prototype_library ADD COLUMN ".concat(name_1, " TEXT"));
        };
        for (var _i = 0, _a = ['source_scope_id', 'surface_ids_json', 'scope_metadata_json']; _i < _a.length; _i++) {
            var name_1 = _a[_i];
            _loop_1(name_1);
        }
        for (var _b = 0, plans_1 = plans; _b < plans_1.length; _b++) {
            var _c = plans_1[_b], project = _c.project, docs = _c.docs, row = _c.row, packages = _c.packages;
            if (!packages.length)
                continue;
            for (var _d = 0, docs_1 = docs; _d < docs_1.length; _d++) {
                var d = docs_1[_d];
                var latest_1 = db.prepare('SELECT content,revision FROM documents WHERE project_id=? AND type=?').get(project.id, d.type);
                if (latest_1.content !== d.content || latest_1.revision !== d.revision)
                    throw new Error('Document changed; retry');
            }
            var latest = db.prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(project.id);
            if (JSON.stringify(latest) !== JSON.stringify(row))
                throw new Error('Bindings changed; retry');
            var old = db.prepare('SELECT id,source_surface_id,source_scope_id,folder_id FROM prototype_library WHERE source_project_id=? AND team_id=?').all(project.id, project.team_id);
            var keep = new Set();
            var _loop_2 = function (s) {
                var existing = old.find(function (o) { return o.source_scope_id === s.scopeId; }) || old.find(function (o) { return !o.source_scope_id && o.source_surface_id === s.surfaceId; });
                var id = (existing === null || existing === void 0 ? void 0 : existing.id) || (0, node_crypto_1.randomUUID)();
                keep.add(id);
                var now = new Date().toISOString();
                var hash = (0, node_crypto_1.createHash)('sha256').update(s.html.trim()).digest('hex');
                if (existing) {
                    db.prepare('UPDATE prototype_library SET title=?,aliases_json=?,kind=?,html=?,source_surface_id=?,source_scope_id=?,surface_ids_json=?,scope_metadata_json=?,prototype_mode=?,content_hash=?,updated_at=? WHERE id=?').run(s.title, JSON.stringify([s.title]), s.kind, s.html, s.surfaceId, s.scopeId, JSON.stringify(s.surfaceIds), JSON.stringify({ binding: s.binding, platform: s.platform }), s.mode, hash, now, id);
                    updated_1++;
                }
                else {
                    db.prepare('INSERT INTO prototype_library (id,created_by,title,aliases_json,kind,html,source_project_id,source_surface_id,source_scope_id,surface_ids_json,scope_metadata_json,prototype_mode,content_hash,team_id,folder_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?,?)').run(id, project.created_by, s.title, JSON.stringify([s.title]), s.kind, s.html, project.id, s.surfaceId, s.scopeId, JSON.stringify(s.surfaceIds), JSON.stringify({ binding: s.binding, platform: s.platform }), s.mode, hash, project.team_id, now, now);
                    inserted_1++;
                }
            };
            for (var _e = 0, packages_1 = packages; _e < packages_1.length; _e++) {
                var s = packages_1[_e];
                _loop_2(s);
            }
            for (var _f = 0, old_1 = old; _f < old_1.length; _f++) {
                var o = old_1[_f];
                if (!keep.has(o.id)) {
                    db.prepare('DELETE FROM prototype_library WHERE id=?').run(o.id);
                    removed_1++;
                }
            }
        }
    })();
    console.log(JSON.stringify({ backup: backup, inserted: inserted_1, updated: updated_1, removed: removed_1, scopes: plans.reduce(function (n, p) { return n + p.packages.length; }, 0) }));
}
db.close();
