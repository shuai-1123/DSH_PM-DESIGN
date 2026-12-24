"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var db_js_1 = require("../db.js");
var documents_js_1 = require("../documents.js");
var projectId = process.argv[2] || "";
if (!projectId)
    throw new Error("缺少 projectId");
(0, db_js_1.initDb)();
var before = (0, db_js_1.getDb)()
    .prepare("SELECT length(content) as bytes, revision FROM documents WHERE project_id = ? AND type = 'prototype'")
    .get(projectId);
if (!before)
    throw new Error("原型不存在");
var repaired = (0, documents_js_1.getDocument)(projectId, "prototype");
var after = (0, db_js_1.getDb)()
    .prepare("SELECT length(content) as bytes, revision FROM documents WHERE project_id = ? AND type = 'prototype'")
    .get(projectId);
console.log(JSON.stringify({
    projectId: projectId,
    before: before,
    after: after,
    returnedBytes: (repaired === null || repaired === void 0 ? void 0 : repaired.content.length) || 0,
}));
