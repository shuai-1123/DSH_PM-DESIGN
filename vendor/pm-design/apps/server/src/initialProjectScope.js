"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedMiniProjectScope = seedMiniProjectScope;
var initialScope_js_1 = require("./team-storage/initialScope.js");
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var scopeBindings_js_1 = require("./scopeBindings.js");
/** 与编辑器手动新增范围一致：先建立目录，原型与 PRD 保持待编辑。 */
function seedMiniProjectScope(projectId, name, db) {
    if (db === void 0) { db = (0, db_js_1.getDb)(); }
    var surfaceId = "scope-".concat((0, nanoid_1.nanoid)());
    var initial = (0, initialScope_js_1.buildInitialScope)(name, surfaceId);
    var bindingsJson = (0, scopeBindings_js_1.serializeBindingsJson)(initial.bindings, initial.navOrder);
    db.prepare("INSERT INTO scope_bindings(project_id, bindings_json, revision, updated_at)\n    VALUES (?, ?, 1, ?) ON CONFLICT(project_id) DO NOTHING")
        .run(projectId, bindingsJson, (0, db_js_1.nowIso)());
}
