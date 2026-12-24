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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminReleasesRouter = void 0;
var releaseProgress_js_1 = require("../../../shared/releaseProgress.js");
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var appReleasePublish_js_1 = require("../appReleasePublish.js");
var releaseItems_js_1 = require("../releaseItems.js");
var db_js_1 = require("../db.js");
exports.adminReleasesRouter = (0, express_1.Router)();
exports.adminReleasesRouter.use(auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin);
function listReleases() {
    return (0, db_js_1.getDb)()
        .prepare("SELECT id, version, notes, status,\n              created_by as createdBy, created_at as createdAt,\n              published_at as publishedAt, error_message as errorMessage,\n              progress_stage as progressStage,\n              progress_message as progressMessage,\n              started_at as startedAt,progress_json as progressJson\n       FROM app_releases\n       ORDER BY created_at DESC\n       LIMIT 100")
        .all().map(function (raw) {
        var _a = raw, progressJson = _a.progressJson, row = __rest(_a, ["progressJson"]);
        return __assign(__assign({}, row), { items: [], progress: (0, releaseProgress_js_1.parseReleaseProgress)(progressJson) });
    });
}
exports.adminReleasesRouter.get("/", function (_req, res) {
    res.json({ releases: listReleases() });
});
exports.adminReleasesRouter.get("/:id", function (req, res) {
    var row = (0, appReleasePublish_js_1.getAppRelease)(String(req.params.id || ""));
    if (!row)
        return res.status(404).json({ error: "发版记录不存在" });
    res.json({ release: row });
});
exports.adminReleasesRouter.post("/", function (req, res) {
    var _a, _b, _c;
    var version = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.version) || "").trim();
    var items;
    try {
        items = ((_b = req.body) === null || _b === void 0 ? void 0 : _b.items) === undefined ? [] : (0, releaseItems_js_1.validateReleaseItems)(req.body.items);
    }
    catch (error) {
        return res.status(400).json({ error: error.message });
    }
    var notes = items.length ? (0, releaseItems_js_1.releaseItemsToNotes)(items) : String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.notes) || "").trim();
    if (!(0, appReleasePublish_js_1.parseSemver)(version)) {
        return res.status(400).json({ error: "版本号须为 x.y.z（如 0.1.1）" });
    }
    if (!notes) {
        return res.status(400).json({ error: "请填写更新内容" });
    }
    var id = (0, nanoid_1.nanoid)();
    var createdAt = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO app_releases\n        (id, version, notes, items_json, status, created_by, created_at, published_at, error_message)\n       VALUES (?, ?, ?, ?, 'draft', ?, ?, NULL, '')")
        .run(id, version, notes, JSON.stringify(items), req.user.id, createdAt);
    res.status(201).json({ release: (0, appReleasePublish_js_1.getAppRelease)(id) });
});
exports.adminReleasesRouter.patch("/:id", function (req, res) {
    var _a, _b;
    var id = String(req.params.id || "");
    var row = (0, appReleasePublish_js_1.getAppRelease)(id);
    if (!row)
        return res.status(404).json({ error: "发版记录不存在" });
    if (row.status !== "draft" && row.status !== "failed")
        return res.status(409).json({ error: "发布中或已发布的版本不能编辑" });
    var version = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.version) || "").trim();
    if (!(0, appReleasePublish_js_1.parseSemver)(version))
        return res.status(400).json({ error: "版本号须为 x.y.z" });
    try {
        var items = (0, releaseItems_js_1.validateReleaseItems)((_b = req.body) === null || _b === void 0 ? void 0 : _b.items);
        var result = (0, db_js_1.getDb)().prepare("UPDATE app_releases SET version = ?, notes = ?, items_json = ?\n      WHERE id = ? AND status IN ('draft', 'failed')").run(version, (0, releaseItems_js_1.releaseItemsToNotes)(items), JSON.stringify(items), id);
        if (!result.changes)
            return res.status(409).json({ error: "版本状态已改变，请刷新后重试" });
        res.json({ release: (0, appReleasePublish_js_1.getAppRelease)(id) });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
exports.adminReleasesRouter.post("/:id/publish", function (req, res) {
    var id = String(req.params.id || "");
    var row = (0, appReleasePublish_js_1.getAppRelease)(id);
    if (!row)
        return res.status(404).json({ error: "发版记录不存在" });
    if (row.status === "publishing") {
        return res.status(409).json({ error: "该版本正在发布中，请稍候" });
    }
    if (row.status === "published") {
        return res.status(400).json({ error: "该版本已发布成功" });
    }
    var active = (0, db_js_1.getDb)()
        .prepare("SELECT version FROM app_releases\n       WHERE status = 'publishing' AND id <> ? LIMIT 1")
        .get(id);
    if (active) {
        return res.status(409).json({
            error: "v".concat(active.version, " \u6B63\u5728\u53D1\u5E03\u4E2D\uFF0C\u540C\u4E00\u65F6\u95F4\u53EA\u80FD\u53D1\u5E03\u4E00\u4E2A\u684C\u9762\u7248\u672C"),
        });
    }
    try {
        (0, appReleasePublish_js_1.assertLocalPackAllowed)();
    }
    catch (err) {
        var message = err instanceof Error ? err.message : "无法本机打包";
        return res.status(403).json({ error: message });
    }
    var claimed = (0, db_js_1.getDb)().transaction(function () {
        if ((0, db_js_1.getDb)().prepare("SELECT id FROM app_releases WHERE status='publishing' LIMIT 1").get())
            return false;
        return (0, db_js_1.getDb)().prepare("UPDATE app_releases SET status='publishing',progress_stage='queued',progress_message='已进入发布队列',progress_json=CASE WHEN status='failed' THEN progress_json ELSE '{}' END,started_at=? WHERE id=? AND status IN ('draft','failed')").run((0, db_js_1.nowIso)(), id).changes === 1;
    }).immediate();
    if (!claimed)
        return res.status(409).json({ error: "已有发布任务或版本状态已改变，请刷新后重试" });
    (0, appReleasePublish_js_1.startPublishPipeline)(id);
    res.json({ release: (0, appReleasePublish_js_1.getAppRelease)(id) });
});
