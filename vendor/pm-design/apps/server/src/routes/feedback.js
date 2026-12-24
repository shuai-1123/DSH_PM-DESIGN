"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminFeedbackRouter = exports.feedbackRouter = void 0;
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var dbBackup_js_1 = require("../dbBackup.js");
var MAX_IMAGES = 3, MAX_IMAGE_BYTES = 4 * 1024 * 1024, MAX_TOTAL_BYTES = 10 * 1024 * 1024;
var IMAGE_RE = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/;
function validateImages(value) {
    if (!Array.isArray(value))
        return [];
    if (value.length > MAX_IMAGES)
        throw new Error("\u6700\u591A\u4E0A\u4F20 ".concat(MAX_IMAGES, " \u5F20\u56FE\u7247"));
    var total = 0;
    return value.map(function (raw, index) { var image = String(raw || ""); var match = image.match(IMAGE_RE); if (!match)
        throw new Error("\u7B2C ".concat(index + 1, " \u5F20\u56FE\u7247\u683C\u5F0F\u4E0D\u652F\u6301")); var bytes = Buffer.from(match[2], "base64").length; if (!bytes || bytes > MAX_IMAGE_BYTES)
        throw new Error("\u7B2C ".concat(index + 1, " \u5F20\u56FE\u7247\u4E0D\u80FD\u8D85\u8FC7 4MB")); total += bytes; if (total > MAX_TOTAL_BYTES)
        throw new Error("反馈图片总大小不能超过 10MB"); return image; });
}
function mapRow(row) { var images = []; try {
    images = JSON.parse(String(row.images_json || "[]"));
}
catch ( /* empty */_a) { /* empty */ } return { id: String(row.id), userId: String(row.user_id), username: String(row.username || ""), displayName: String(row.display_name || ""), content: String(row.content), images: images, status: String(row.status), adminNote: String(row.admin_note || ""), createdAt: String(row.created_at), updatedAt: String(row.updated_at) }; }
exports.feedbackRouter = (0, express_1.Router)();
exports.feedbackRouter.use(auth_js_1.authMiddleware);
exports.feedbackRouter.get("/", function (req, res) { var rows = (0, db_js_1.getDb)().prepare("SELECT * FROM user_feedback WHERE user_id=? ORDER BY created_at DESC").all(req.user.id); res.json({ items: rows.map(mapRow) }); });
exports.feedbackRouter.post("/", function (req, res) { var _a, _b; try {
    var content = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.content) || "").trim();
    if (content.length < 2)
        throw new Error("请填写反馈意见");
    if (content.length > 3000)
        throw new Error("反馈意见不能超过 3000 字");
    var images = validateImages((_b = req.body) === null || _b === void 0 ? void 0 : _b.images);
    var id = (0, nanoid_1.nanoid)(), time = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)().prepare("INSERT INTO user_feedback (id,user_id,content,images_json,status,created_at,updated_at) VALUES (?,?,?,?,'new',?,?)").run(id, req.user.id, content, JSON.stringify(images), time, time);
    (0, dbBackup_js_1.backupDatabase)("user-feedback-create");
    var row = (0, db_js_1.getDb)().prepare("SELECT * FROM user_feedback WHERE id=?").get(id);
    res.status(201).json({ item: mapRow(row) });
}
catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "提交失败" });
} });
exports.adminFeedbackRouter = (0, express_1.Router)();
exports.adminFeedbackRouter.use(auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin);
exports.adminFeedbackRouter.get("/", function (req, res) {
    var _a;
    var status = String(req.query.status || "");
    var params = [];
    var where = "";
    if (["new", "processing", "resolved"].includes(status)) {
        where = "WHERE f.status=?";
        params.push(status);
    }
    var rows = (_a = (0, db_js_1.getDb)().prepare("SELECT f.*,u.username,u.display_name FROM user_feedback f JOIN users u ON u.id=f.user_id ".concat(where, " ORDER BY CASE f.status WHEN 'new' THEN 0 WHEN 'processing' THEN 1 ELSE 2 END,f.created_at DESC"))).all.apply(_a, params);
    res.json({ items: rows.map(mapRow) });
});
exports.adminFeedbackRouter.put("/:feedbackId", function (req, res) { var _a, _b; var status = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.status) || ""); if (!["new", "processing", "resolved"].includes(status))
    return res.status(400).json({ error: "处理状态无效" }); var note = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.adminNote) || "").trim().slice(0, 2000); var result = (0, db_js_1.getDb)().prepare("UPDATE user_feedback SET status=?,admin_note=?,updated_at=? WHERE id=?").run(status, note, (0, db_js_1.nowIso)(), req.params.feedbackId); if (!result.changes)
    return res.status(404).json({ error: "反馈不存在" }); (0, dbBackup_js_1.backupDatabase)("user-feedback-update"); res.json({ ok: true }); });
