"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var better_sqlite3_1 = require("better-sqlite3");
var config_js_1 = require("../config.js");
var repairNonappealMessage_js_1 = require("../repairNonappealMessage.js");
var prototypeCssReachability_js_1 = require("../prototypeCssReachability.js");
var documentMutation_js_1 = require("../documentMutation.js");
var projectId = process.argv[2];
if (!projectId)
    throw new Error("缺少项目 ID");
var commit = process.argv.includes("--commit");
var db = new better_sqlite3_1.default(config_js_1.DB_PATH, { readonly: !commit });
db.pragma("busy_timeout = 8000");
try {
    var row = db.prepare("SELECT content, revision, updated_by FROM documents WHERE project_id=? AND type='prototype'").get(projectId);
    if (!row)
        throw new Error("原型不存在");
    var patched = (0, repairNonappealMessage_js_1.repairNonappealMessage)(row.content);
    var next = (0, prototypeCssReachability_js_1.pruneImpossiblePrototypeCss)(patched);
    var report = { projectId: projectId, revision: row.revision, beforeBytes: Buffer.byteLength(row.content), afterBytes: Buffer.byteLength(next), scriptRepaired: patched !== row.content };
    node_fs_1.default.writeFileSync('/tmp/pm-nonappeal-repaired.html', next);
    if (commit && next !== row.content) {
        var backup = node_path_1.default.join(node_path_1.default.dirname(config_js_1.DB_PATH), 'backups', "pm-design-before-nonappeal-fix-".concat(Date.now(), ".sqlite"));
        await db.backup(backup);
        var result = (0, documentMutation_js_1.commitLocalDocumentMutation)({ database: db, projectId: projectId, userId: row.updated_by, writes: [{ type: 'prototype', content: next, expectedRevision: row.revision }] });
        var saved = result.documents[0];
        console.log(JSON.stringify(__assign(__assign({}, report), { backup: backup, savedRevision: saved.revision, savedBytes: Buffer.byteLength(saved.content) })));
    }
    else
        console.log(JSON.stringify(__assign(__assign({}, report), { dryRun: true })));
}
finally {
    db.close();
}
