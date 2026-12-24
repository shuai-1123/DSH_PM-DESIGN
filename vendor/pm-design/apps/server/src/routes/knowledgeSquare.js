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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminKnowledgeSquareRouter = exports.knowledgeSquareRouter = void 0;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("../config.js");
var knowledgeImages_js_1 = require("../knowledgeImages.js");
var notionImages_js_1 = require("../notionImages.js");
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var dbBackup_js_1 = require("../dbBackup.js");
function mapArticle(row, includeContent) {
    if (includeContent === void 0) { includeContent = true; }
    var content = String(row.content || "");
    return __assign(__assign({ id: String(row.id), title: String(row.title), category: String(row.category), summary: String(row.summary || ""), coverImage: String(row.cover_image || "") }, (includeContent ? { content: content } : {})), { status: String(row.status), isFeatured: Number(row.is_featured || 0) === 1, readingMinutes: Math.max(1, Math.ceil(content.replace(/[#>*_`\[\]()!-]/g, "").length / 500)), createdBy: String(row.created_by || ""), authorName: String(row.author_name || "PM Design"), createdAt: String(row.created_at), updatedAt: String(row.updated_at), publishedAt: row.published_at ? String(row.published_at) : null });
}
function validateInput(body) {
    var title = String(body.title || "").trim();
    var category = String(body.category || "").trim();
    var summary = String(body.summary || "").trim();
    var coverImage = String(body.coverImage || "").trim();
    var content = String(body.content || "").trim();
    var status = String(body.status || "draft");
    if (!title)
        throw new Error("请填写文章标题");
    if (title.length > 120)
        throw new Error("文章标题不能超过 120 字");
    if (!category)
        throw new Error("请填写文章分类");
    if (category.length > 30)
        throw new Error("分类不能超过 30 字");
    if (summary.length > 300)
        throw new Error("摘要不能超过 300 字");
    if (!content)
        throw new Error("请填写文章正文");
    if (content.length > 300000)
        throw new Error("文章正文过长");
    if (coverImage.length > 6000000)
        throw new Error("封面图片不能超过 6MB");
    if (!coverImage || /^(https?:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(coverImage)) {
        // valid
    }
    else {
        throw new Error("封面仅支持图片网址或上传图片");
    }
    if (status !== "draft" && status !== "published")
        throw new Error("发布状态无效");
    return { title: title, category: category, summary: summary, coverImage: coverImage, content: content, status: status, isFeatured: Boolean(body.isFeatured) };
}
var SELECT = "SELECT a.*, u.display_name AS author_name\n  FROM knowledge_square_articles a\n  LEFT JOIN users u ON u.id = a.created_by";
exports.knowledgeSquareRouter = (0, express_1.Router)();
exports.knowledgeSquareRouter.use(auth_js_1.authMiddleware);
exports.knowledgeSquareRouter.get("/images/:filename", function (req, res) {
    if (!/^[A-Za-z0-9_-]+\.(png|jpg|gif|webp)$/.test(req.params.filename))
        return res.sendStatus(404);
    res.set("Cache-Control", "private, max-age=86400");
    res.set("X-Content-Type-Options", "nosniff");
    res.sendFile(node_path_1.default.join(config_js_1.DATA_DIR, "knowledge-images", req.params.filename), function (error) {
        if (error && !res.headersSent)
            res.sendStatus(404);
    });
});
exports.knowledgeSquareRouter.get("/", function (req, res) {
    var _a;
    var category = String(req.query.category || "").trim();
    var query = String(req.query.q || "").trim();
    var params = [];
    var where = "WHERE a.status='published'";
    if (category) {
        where += " AND a.category=?";
        params.push(category);
    }
    if (query) {
        where += " AND (a.title LIKE ? OR a.summary LIKE ? OR a.content LIKE ?)";
        var like = "%".concat(query, "%");
        params.push(like, like, like);
    }
    var rows = (_a = (0, db_js_1.getDb)().prepare("".concat(SELECT, " ").concat(where, " ORDER BY a.is_featured DESC, a.published_at DESC, a.updated_at DESC"))).all.apply(_a, params);
    var categories = (0, db_js_1.getDb)().prepare("SELECT category, COUNT(*) AS count FROM knowledge_square_articles WHERE status='published' GROUP BY category ORDER BY MIN(published_at) DESC").all();
    res.set("Cache-Control", "no-store");
    res.json({ articles: rows.map(function (row) { return mapArticle(row, false); }), categories: categories.map(function (row) { return ({ name: String(row.category), count: Number(row.count) }); }) });
});
exports.knowledgeSquareRouter.get("/:articleId", function (req, res) {
    var row = (0, db_js_1.getDb)().prepare("".concat(SELECT, " WHERE a.id=? AND a.status='published'")).get(req.params.articleId);
    if (!row)
        return res.status(404).json({ error: "文章不存在或尚未发布" });
    res.set("Cache-Control", "no-store");
    res.json({ article: mapArticle(row) });
});
exports.adminKnowledgeSquareRouter = (0, express_1.Router)();
exports.adminKnowledgeSquareRouter.use(auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin);
exports.adminKnowledgeSquareRouter.post("/images", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var _a, bytes, extension, _b, filename, directory, error_1;
    var _c, _d;
    return __generator(this, function (_e) {
        switch (_e.label) {
            case 0:
                _e.trys.push([0, 4, , 5]);
                if (!((_c = req.body) === null || _c === void 0 ? void 0 : _c.url)) return [3 /*break*/, 2];
                return [4 /*yield*/, (0, notionImages_js_1.downloadNotionImage)(req.body.url)];
            case 1:
                _b = _e.sent();
                return [3 /*break*/, 3];
            case 2:
                _b = (0, knowledgeImages_js_1.decodeKnowledgeImage)((_d = req.body) === null || _d === void 0 ? void 0 : _d.data);
                _e.label = 3;
            case 3:
                _a = _b, bytes = _a.bytes, extension = _a.extension;
                filename = "".concat((0, nanoid_1.nanoid)(), ".").concat(extension);
                directory = node_path_1.default.join(config_js_1.DATA_DIR, "knowledge-images");
                node_fs_1.default.mkdirSync(directory, { recursive: true });
                node_fs_1.default.writeFileSync(node_path_1.default.join(directory, filename), bytes, { flag: "wx" });
                res.status(201).json({ url: "/api/knowledge-square/images/".concat(filename) });
                return [3 /*break*/, 5];
            case 4:
                error_1 = _e.sent();
                res.status(400).json({ error: error_1 instanceof Error ? error_1.message : "图片上传失败" });
                return [3 /*break*/, 5];
            case 5: return [2 /*return*/];
        }
    });
}); });
exports.adminKnowledgeSquareRouter.get("/", function (_req, res) {
    var rows = (0, db_js_1.getDb)().prepare("".concat(SELECT, " ORDER BY a.updated_at DESC")).all();
    res.json({ articles: rows.map(function (row) { return mapArticle(row); }) });
});
exports.adminKnowledgeSquareRouter.post("/", function (req, res) {
    try {
        var value = validateInput(req.body || {});
        var id = (0, nanoid_1.nanoid)();
        var time = (0, db_js_1.nowIso)();
        var publishedAt = value.status === "published" ? time : null;
        (0, db_js_1.getDb)().prepare("INSERT INTO knowledge_square_articles\n      (id,title,category,summary,cover_image,content,status,is_featured,created_by,created_at,updated_at,published_at)\n      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").run(id, value.title, value.category, value.summary, value.coverImage, value.content, value.status, value.isFeatured ? 1 : 0, req.user.id, time, time, publishedAt);
        (0, dbBackup_js_1.backupDatabase)("knowledge-square-create");
        var row = (0, db_js_1.getDb)().prepare("".concat(SELECT, " WHERE a.id=?")).get(id);
        res.status(201).json({ article: mapArticle(row) });
    }
    catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : "新增文章失败" });
    }
});
exports.adminKnowledgeSquareRouter.put("/:articleId", function (req, res) {
    try {
        var value = validateInput(req.body || {});
        var current = (0, db_js_1.getDb)().prepare("SELECT status,published_at FROM knowledge_square_articles WHERE id=?").get(req.params.articleId);
        if (!current)
            return res.status(404).json({ error: "文章不存在" });
        var publishedAt = value.status === "published" ? String(current.published_at || (0, db_js_1.nowIso)()) : null;
        (0, db_js_1.getDb)().prepare("UPDATE knowledge_square_articles SET title=?,category=?,summary=?,cover_image=?,content=?,status=?,is_featured=?,updated_at=?,published_at=? WHERE id=?").run(value.title, value.category, value.summary, value.coverImage, value.content, value.status, value.isFeatured ? 1 : 0, (0, db_js_1.nowIso)(), publishedAt, req.params.articleId);
        (0, dbBackup_js_1.backupDatabase)("knowledge-square-update");
        var row = (0, db_js_1.getDb)().prepare("".concat(SELECT, " WHERE a.id=?")).get(req.params.articleId);
        res.json({ article: mapArticle(row) });
    }
    catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : "保存文章失败" });
    }
});
exports.adminKnowledgeSquareRouter.delete("/:articleId", function (req, res) {
    var result = (0, db_js_1.getDb)().prepare("DELETE FROM knowledge_square_articles WHERE id=?").run(req.params.articleId);
    if (!result.changes)
        return res.status(404).json({ error: "文章不存在" });
    (0, dbBackup_js_1.backupDatabase)("knowledge-square-delete");
    res.json({ ok: true });
});
