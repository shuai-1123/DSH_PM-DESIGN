"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrdReview = getPrdReview;
exports.savePrdReview = savePrdReview;
exports.extractPrdReviewContent = extractPrdReviewContent;
var db_js_1 = require("./db.js");
function getPrdReview(projectId) {
    var row = (0, db_js_1.getDb)().prepare("SELECT content,revision,updated_at as updatedAt FROM prd_review_documents WHERE project_id=?").get(projectId);
    if (row)
        return row;
    // 兼容升级前只保存在对话中的评审报告：首次读取时迁移最近一份。
    var messages = (0, db_js_1.getDb)().prepare("SELECT content,created_at as createdAt FROM chat_messages WHERE project_id=? AND role='assistant' AND content LIKE '%prd_review%' ORDER BY created_at DESC LIMIT 30").all(projectId);
    for (var _i = 0, messages_1 = messages; _i < messages_1.length; _i++) {
        var message = messages_1[_i];
        var content = extractPrdReviewContent(message.content);
        if (!content)
            continue;
        var updatedAt = message.createdAt || (0, db_js_1.nowIso)();
        (0, db_js_1.getDb)().prepare("INSERT OR IGNORE INTO prd_review_documents (project_id,content,updated_by,updated_at,revision) VALUES (?,?,NULL,?,1)").run(projectId, content, updatedAt);
        return { content: content, revision: 1, updatedAt: updatedAt };
    }
    return { content: "", revision: 0, updatedAt: "" };
}
function savePrdReview(projectId, content, userId) {
    var value = String(content || "").trim();
    var current = getPrdReview(projectId);
    if (current.content === value)
        return current;
    var revision = Math.max(1, current.revision + 1), updatedAt = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)().prepare("INSERT INTO prd_review_documents (project_id,content,updated_by,updated_at,revision) VALUES (?,?,?,?,?) ON CONFLICT(project_id) DO UPDATE SET content=excluded.content,updated_by=excluded.updated_by,updated_at=excluded.updated_at,revision=excluded.revision").run(projectId, value, userId, updatedAt, revision);
    return { content: value, revision: revision, updatedAt: updatedAt };
}
function extractPrdReviewContent(text) {
    var _a;
    var match = String(text || "").match(/<artifact\s+type=["']prd[_-]review["']>([\s\S]*?)(?:<\/artifact>|$)/i);
    var content = ((_a = match === null || match === void 0 ? void 0 : match[1]) === null || _a === void 0 ? void 0 : _a.trim()) || "";
    return content || null;
}
