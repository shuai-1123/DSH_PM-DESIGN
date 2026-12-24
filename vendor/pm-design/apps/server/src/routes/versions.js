"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.versionsRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var db_js_1 = require("../db.js");
var documents_js_1 = require("../documents.js");
var prototypeSource_js_1 = require("../prototypeSource.js");
var versions_js_1 = require("../versions.js");
exports.versionsRouter = (0, express_1.Router)({ mergeParams: true });
exports.versionsRouter.use(auth_js_1.authMiddleware);
/** 分享上传成功后冻结当前文档快照（替代「原型生成完成」自动记版本） */
exports.versionsRouter.post("/from-share", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    try {
        var created = (0, versions_js_1.recordVersionAfterShareUpload)(req.params.projectId, req.user.id);
        if (!created) {
            return res.json({ ok: true, recorded: false });
        }
        return res.status(201).json({
            ok: true,
            recorded: true,
            id: created.id,
            label: created.label,
            createdAt: created.createdAt,
        });
    }
    catch (err) {
        var msg = err instanceof Error ? err.message : "记录版本失败";
        return res.status(500).json({ error: msg });
    }
});
exports.versionsRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    try {
        var versions = (0, db_js_1.getDb)()
            .prepare("SELECT v.id, v.label, v.note, v.created_at as createdAt,\n                  u.display_name as createdByName\n           FROM versions v\n           JOIN users u ON u.id = v.created_by\n           WHERE v.project_id = ?\n           ORDER BY v.created_at DESC")
            .all(req.params.projectId);
        res.json({ versions: versions });
    }
    catch (err) {
        console.error("[versions] list failed", err);
        // 库偶发损坏时不拖垮整页：返回空列表
        res.json({
            versions: [],
            warning: err instanceof Error ? err.message : "版本列表暂时不可用",
        });
    }
});
/** 用于 PRD 标红变更的上一版 PRD。不要把几十 MB 的原型快照带回前端。 */
exports.versionsRouter.get("/compare/latest", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var _a;
    try {
        var currentPrd = ((_a = (0, documents_js_1.getDocument)(req.params.projectId, "prd")) === null || _a === void 0 ? void 0 : _a.content) || "";
        var rows = (0, db_js_1.getDb)()
            .prepare("SELECT id, label, created_at as createdAt,\n                  COALESCE(json_extract(snapshot_json, '$.prd'), '') as prd\n           FROM versions\n           WHERE project_id = ?\n           ORDER BY created_at DESC\n           LIMIT 5")
            .all(req.params.projectId);
        var previous = null;
        for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
            var row = rows_1[_i];
            // 标红只比较 PRD；SQL 只抽取 PRD，避免解析和返回完整 prototype。
            if (row.prd !== currentPrd) {
                previous = {
                    id: row.id,
                    label: row.label,
                    createdAt: row.createdAt,
                    snapshot: { prd: row.prd || "" },
                };
                break;
            }
        }
        res.json({ previous: previous });
    }
    catch (err) {
        console.error("[versions] compare/latest failed", err);
        try {
            res.json({
                previous: null,
                warning: err instanceof Error ? err.message : "版本对比暂时不可用",
            });
        }
        catch (inner) {
            res.status(500).json({
                error: inner instanceof Error ? inner.message : "读取文档失败",
            });
        }
    }
});
exports.versionsRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b;
    var label = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.label) || "").trim();
    var note = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.note) || "").trim();
    if (!label)
        return res.status(400).json({ error: "请填写版本名称" });
    var created = (0, versions_js_1.createVersion)(req.params.projectId, req.user.id, label, note);
    res.status(201).json({
        id: created.id,
        label: created.label,
        note: created.note,
        createdAt: created.createdAt,
    });
});
/** 每次原型源码写入形成的细粒度文件版本，独立于对外发布版本。 */
exports.versionsRouter.get("/source/history", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    res.json({ versions: (0, prototypeSource_js_1.listPrototypeSourceVersions)(req.params.projectId) });
});
exports.versionsRouter.get("/source/history/:sourceVersionId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var html = (0, prototypeSource_js_1.readPrototypeSourceVersion)(req.params.projectId, req.params.sourceVersionId);
    if (html == null)
        return res.status(404).json({ error: "原型源码版本不存在" });
    res.json({ id: req.params.sourceVersionId, html: html });
});
exports.versionsRouter.post("/source/history/:sourceVersionId/restore", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var html = (0, prototypeSource_js_1.readPrototypeSourceVersion)(req.params.projectId, req.params.sourceVersionId);
    if (html == null)
        return res.status(404).json({ error: "原型源码版本不存在" });
    var restored = (0, documents_js_1.saveDocumentContent)(req.params.projectId, "prototype", html, req.user.id, { allowPrototypeRollback: true });
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "恢复原型源码", req.params.sourceVersionId);
    res.json({ ok: true, document: restored });
});
exports.versionsRouter.get("/:versionId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, label, note, created_at as createdAt, snapshot_json as snapshotJson\n         FROM versions WHERE id = ? AND project_id = ?")
        .get(req.params.versionId, req.params.projectId);
    if (!row)
        return res.status(404).json({ error: "版本不存在" });
    var snapshot = JSON.parse(row.snapshotJson);
    var olderRows = (0, db_js_1.getDb)()
        .prepare("SELECT id, label, created_at as createdAt, snapshot_json as snapshotJson\n         FROM versions\n         WHERE project_id = ? AND created_at < ?\n         ORDER BY created_at DESC\n         LIMIT 30")
        .all(req.params.projectId, row.createdAt);
    var previous = null;
    // 跳过「仅原型变更、PRD 相同」的中间快照，否则历史 PRD 对比会看不到标红
    for (var _i = 0, olderRows_1 = olderRows; _i < olderRows_1.length; _i++) {
        var older = olderRows_1[_i];
        var olderSnap = JSON.parse(older.snapshotJson);
        if (olderSnap.prd !== snapshot.prd) {
            previous = {
                id: older.id,
                label: older.label,
                createdAt: older.createdAt,
                snapshot: olderSnap,
            };
            break;
        }
    }
    res.json({
        version: {
            id: row.id,
            label: row.label,
            note: row.note,
            createdAt: row.createdAt,
            snapshot: snapshot,
            previous: previous,
        },
    });
});
exports.versionsRouter.post("/:versionId/restore", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT label, snapshot_json FROM versions WHERE id = ? AND project_id = ?")
        .get(req.params.versionId, req.params.projectId);
    if (!row)
        return res.status(404).json({ error: "版本不存在" });
    var snapshot = JSON.parse(row.snapshot_json);
    for (var _i = 0, _b = ["requirements", "prd", "prototype"]; _i < _b.length; _i++) {
        var type = _b[_i];
        var content = type === "requirements"
            ? ((_a = snapshot.requirements) !== null && _a !== void 0 ? _a : "")
            : type === "prd"
                ? snapshot.prd
                : snapshot.prototype;
        (0, documents_js_1.saveDocumentContent)(req.params.projectId, type, content !== null && content !== void 0 ? content : "", req.user.id, {
            autoVersion: false,
            allowPrototypeRollback: true,
        });
    }
    (0, versions_js_1.createVersion)(req.params.projectId, req.user.id, "\u56DE\u6EDA\u540E \u00B7 ".concat(row.label), "\u4ECE\u7248\u672C\u300C".concat(row.label, "\u300D\u6062\u590D"), { logActivity: false });
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "回滚版本", row.label);
    var documents = (0, db_js_1.getDb)()
        .prepare("SELECT type, content, revision, updated_at as updatedAt FROM documents WHERE project_id = ?")
        .all(req.params.projectId);
    res.json({ ok: true, documents: documents });
});
