"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addActivity = addActivity;
exports.listActivities = listActivities;
var nanoid_1 = require("nanoid");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var db_js_1 = require("./db.js");
function addActivity(projectId, userId, action, detail) {
    if (detail === void 0) { detail = ""; }
    // 混合模式：活动写在云端侧（本轮以文档同步为主），避免本机无项目行导致 FK 失败
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return "";
    var id = (0, nanoid_1.nanoid)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO activities (id, project_id, user_id, action, detail, created_at)\n       VALUES (?, ?, ?, ?, ?, ?)")
        .run(id, projectId, userId, action, detail, (0, db_js_1.nowIso)());
    return id;
}
function listActivities(projectId, limit) {
    if (limit === void 0) { limit = 50; }
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return [];
    return (0, db_js_1.getDb)()
        .prepare("SELECT a.id, a.action, a.detail, a.created_at as createdAt,\n              u.display_name as displayName, u.username\n       FROM activities a\n       JOIN users u ON u.id = a.user_id\n       WHERE a.project_id = ?\n       ORDER BY a.created_at DESC\n       LIMIT ?")
        .all(projectId, limit);
}
