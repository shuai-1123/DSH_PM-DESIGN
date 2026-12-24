"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildInitialScope = buildInitialScope;
exports.seedStorageInitialScope = seedStorageInitialScope;
exports.repairBlankMiniScopes = repairBlankMiniScopes;
var node_crypto_1 = require("node:crypto");
/** Same stable directory identity for local and team manual creation. */
function buildInitialScope(name, surfaceId) {
    var scopeId = "screen-".concat(surfaceId);
    return { bindings: [{ scopeId: scopeId, title: name.trim(), manual: true, source: 'manual', surfaceKind: 'screen', surfaceId: surfaceId, parentScreenId: null, blocks: [], platform: 'web', prototypeMode: 'ai' }], navOrder: [scopeId] };
}
function seedStorageInitialScope(db, projectId, name, time) {
    var value = buildInitialScope(name, 'scope-' + (0, node_crypto_1.randomUUID)().replaceAll('-', ''));
    db.prepare('INSERT INTO scope_bindings VALUES(?,?,1,?) ON CONFLICT(project_id) DO NOTHING').run(projectId, JSON.stringify(value), time);
    return value;
}
/** Repair only legacy blank mini projects with no binding row at all. An explicit
 * empty row means initialization was skipped or the directory was intentionally cleared. */
function repairBlankMiniScopes(db) {
    var projects = db.prepare("SELECT id,name FROM projects p WHERE project_kind='mini' AND length(trim(name))>0\n  AND NOT EXISTS(SELECT 1 FROM scope_bindings s WHERE s.project_id=p.id)\n  AND NOT EXISTS(SELECT 1 FROM documents d WHERE d.project_id=p.id AND length(trim(content))>0)").all();
    if (!projects.length)
        return 0;
    db.exec('BEGIN IMMEDIATE');
    try {
        for (var _i = 0, projects_1 = projects; _i < projects_1.length; _i++) {
            var project = projects_1[_i];
            seedStorageInitialScope(db, project.id, project.name, new Date().toISOString());
        }
        db.exec('COMMIT');
    }
    catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
    return projects.length;
}
