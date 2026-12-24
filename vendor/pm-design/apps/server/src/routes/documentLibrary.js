"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.documentLibraryRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var documentLibrary_js_1 = require("../documentLibrary.js");
var db_js_1 = require("../db.js");
/** 文档库：账号及项目成员可见的「对外分享链接」列表 */
exports.documentLibraryRouter = (0, express_1.Router)();
exports.documentLibraryRouter.use(auth_js_1.authMiddleware);
exports.documentLibraryRouter.get("/", function (req, res) {
    var q = String(req.query.q || "");
    var page = Number(req.query.page) || 1;
    var pageSize = Number(req.query.pageSize) || 12;
    var result = (0, documentLibrary_js_1.listDocumentLibrary)({
        userId: req.user.id,
        q: q,
        page: page,
        pageSize: pageSize,
    });
    res.json(result);
});
/** 按项目取已登记的对外分享链接（分享弹窗复用旧 token） */
exports.documentLibraryRouter.get("/by-project/:projectId", function (req, res) {
    var item = (0, documentLibrary_js_1.getDocumentShareByProject)(req.user.id, String(req.params.projectId || ""));
    res.json({ item: item });
});
/** 登记远程分享链接（本机点「上传到分享服务器」后调用） */
exports.documentLibraryRouter.post("/register", function (req, res) {
    var body = (req.body || {});
    var projectId = String(body.projectId || "").trim();
    var projectName = String(body.projectName || "").trim() || "未命名项目";
    var token = String(body.token || "").trim();
    var url = String(body.url || "").trim();
    var path = String(body.path || "").trim() || (token ? "/share/".concat(token) : "");
    var mode = body.mode === "project" ? "project" : "snapshot";
    if (!projectId || !token || !url) {
        return res.status(400).json({ error: "缺少 projectId / token / url" });
    }
    if ((0, documentLibrary_js_1.isLocalShareUrl)(url)) {
        return res.status(400).json({
            error: "文档库只登记对外分享链接。请先在「设置」配置远程分享服务器，再点「分享」上传。",
        });
    }
    var id = (0, documentLibrary_js_1.upsertDocumentShare)({
        projectId: projectId,
        projectName: projectName,
        token: token,
        url: url,
        path: path,
        mode: mode,
        createdBy: req.user.id,
    });
    res.status(201).json({ id: id, ok: true });
});
/** 浏览器历史分享批量补录：一次请求完成，避免文档库首屏的 N+1 请求。 */
exports.documentLibraryRouter.post("/register-batch", function (req, res) {
    var _a;
    var rawItems = Array.isArray((_a = req.body) === null || _a === void 0 ? void 0 : _a.items) ? req.body.items : [];
    if (rawItems.length > 500) {
        return res.status(400).json({ error: "单次最多同步 500 条分享记录" });
    }
    var db = (0, db_js_1.getDb)();
    var syncBatch = db.transaction(function (items) {
        var count = 0;
        var projectNameQuery = db.prepare("SELECT p.name\n       FROM projects p\n       LEFT JOIN project_members pm\n         ON pm.project_id = p.id AND pm.user_id = ?\n       WHERE p.id = ? AND (p.created_by = ? OR pm.user_id IS NOT NULL)\n       LIMIT 1");
        for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
            var raw = items_1[_i];
            var projectId = String((raw === null || raw === void 0 ? void 0 : raw.projectId) || "").trim();
            var token = String((raw === null || raw === void 0 ? void 0 : raw.token) || "").trim();
            var url = String((raw === null || raw === void 0 ? void 0 : raw.url) || "").trim();
            if (!projectId || !token || !url || (0, documentLibrary_js_1.isLocalShareUrl)(url))
                continue;
            var path = String((raw === null || raw === void 0 ? void 0 : raw.path) || "").trim() || "/share/".concat(token);
            var project = projectNameQuery.get(req.user.id, projectId, req.user.id);
            (0, documentLibrary_js_1.upsertDocumentShare)({
                projectId: projectId,
                projectName: (project === null || project === void 0 ? void 0 : project.name) || "未命名项目",
                token: token,
                url: url,
                path: path,
                mode: (raw === null || raw === void 0 ? void 0 : raw.mode) === "project" ? "project" : "snapshot",
                createdBy: req.user.id,
            });
            count += 1;
        }
        return count;
    });
    var synced = syncBatch(rawItems);
    res.json({ ok: true, synced: synced });
});
exports.documentLibraryRouter.delete("/:token", function (req, res) {
    var token = String(req.params.token || "").trim();
    if (!token)
        return res.status(400).json({ error: "无效链接" });
    (0, documentLibrary_js_1.disableDocumentShareByToken)(token);
    res.json({ ok: true });
});
