"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prototypeLibraryRouter = void 0;
var prototypeAcceptedContent_js_1 = require("../prototypeAcceptedContent.js");
var prototypeLibraryScopes_js_1 = require("../prototypeLibraryScopes.js");
var prototypeLibraryApply_js_1 = require("../prototypeLibraryApply.js");
var documentMutation_js_1 = require("../documentMutation.js");
var scopeBindings_js_1 = require("../scopeBindings.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var prototypeLibrary_js_1 = require("../prototypeLibrary.js");
var db_js_1 = require("../db.js");
var teams_js_1 = require("../teams.js");
exports.prototypeLibraryRouter = (0, express_1.Router)();
exports.prototypeLibraryRouter.use(auth_js_1.authMiddleware);
function itemSummary(it) {
    return {
        id: it.id,
        title: it.title,
        aliases: it.aliases,
        kind: it.kind,
        prototypeMode: it.prototypeMode,
        platform: it.platform,
        sourceScopeId: it.sourceScopeId,
        surfaceIds: it.surfaceIds,
        folderId: it.folderId,
        sourceProjectId: it.sourceProjectId,
        sourceProjectName: it.sourceProjectName,
        sourceSurfaceId: it.sourceSurfaceId,
        contentHash: it.contentHash,
        hasUpdate: it.hasUpdate,
        createdAt: it.createdAt,
        updatedAt: it.updatedAt,
        htmlPreview: it.html.slice(0, 400),
    };
}
/** 目录 + 条目一次拉取，供左侧树 */
exports.prototypeLibraryRouter.get("/", function (req, res) {
    var folders = (0, prototypeLibrary_js_1.listPrototypeLibraryFolders)(req.user.id);
    var items = (0, prototypeLibrary_js_1.listPrototypeLibrary)(req.user.id, true);
    res.json({
        folders: folders,
        items: items.map(itemSummary),
    });
});
exports.prototypeLibraryRouter.get("/folders", function (req, res) {
    res.json({ folders: (0, prototypeLibrary_js_1.listPrototypeLibraryFolders)(req.user.id) });
});
exports.prototypeLibraryRouter.post("/folders", function (req, res) {
    var _a, _b;
    try {
        var folder = (0, prototypeLibrary_js_1.createPrototypeLibraryFolder)(req.user.id, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || ""), ((_b = req.body) === null || _b === void 0 ? void 0 : _b.parentId) ? String(req.body.parentId) : null);
        res.status(201).json({ folder: folder });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "创建失败",
        });
    }
});
exports.prototypeLibraryRouter.patch("/folders/:folderId", function (req, res) {
    var _a;
    try {
        var folder = (0, prototypeLibrary_js_1.renamePrototypeLibraryFolder)(req.user.id, req.params.folderId, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || ""));
        res.json({ folder: folder });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "更新失败",
        });
    }
});
exports.prototypeLibraryRouter.delete("/folders/:folderId", function (req, res) {
    try {
        (0, prototypeLibrary_js_1.deletePrototypeLibraryFolder)(req.user.id, req.params.folderId);
        res.json({ ok: true });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "删除失败",
        });
    }
});
/** 选择项目后列出可导入的屏（须放在 /:itemId 之前） */
exports.prototypeLibraryRouter.get("/import/candidates", function (req, res) {
    try {
        var projectId = String(req.query.projectId || "").trim();
        if (!projectId)
            return res.status(400).json({ error: "请指定项目" });
        var r = (0, prototypeLibrary_js_1.listImportCandidatesForProject)(req.user.id, projectId);
        res.json(r);
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "加载失败",
        });
    }
});
/** 导入弹窗右侧预览某一页（不入库） */
exports.prototypeLibraryRouter.get("/import/preview", function (req, res) {
    try {
        var projectId = String(req.query.projectId || "").trim();
        var surfaceId_1 = String(req.query.surfaceId || "").trim();
        if (!projectId || !surfaceId_1) {
            return res.status(400).json({ error: "请指定项目与页面" });
        }
        if (!(0, auth_js_1.getMemberRole)(projectId, req.user.id)) {
            return res.status(403).json({ error: "无权访问该项目" });
        }
        var active = (0, teams_js_1.getActiveTeamId)(req.user.id);
        var projectTeam = (0, teams_js_1.getProjectTeamId)(projectId);
        if (!projectTeam || projectTeam !== active) {
            return res.status(400).json({ error: "只能预览当前团队的项目" });
        }
        var row = (0, db_js_1.getDb)()
            .prepare("SELECT content FROM documents WHERE project_id = ? AND type = 'prototype'")
            .get(projectId);
        var full = (row === null || row === void 0 ? void 0 : row.content) || "";
        var candidate = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)((0, prototypeLibrary_js_1.readLibraryScopeSource)(projectId, full)).find(function (p) { return p.scopeId === surfaceId_1; });
        var html = (candidate === null || candidate === void 0 ? void 0 : candidate.html) || "";
        if (!html.trim()) {
            return res.status(404).json({ error: "找不到该页面" });
        }
        res.json({ html: html, surfaceId: candidate === null || candidate === void 0 ? void 0 : candidate.surfaceId, kind: candidate === null || candidate === void 0 ? void 0 : candidate.kind });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "预览失败",
        });
    }
});
exports.prototypeLibraryRouter.post("/import", function (req, res) {
    var _a, _b, _c, _d, _e;
    try {
        var projectId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.projectId) || "").trim();
        var surfaceIds = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.surfaceIds)
            ? req.body.surfaceIds.map(function (s) { return String(s || "").trim(); })
            : [];
        var folderId = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.folderId) === null || ((_d = req.body) === null || _d === void 0 ? void 0 : _d.folderId) === ""
            ? null
            : ((_e = req.body) === null || _e === void 0 ? void 0 : _e.folderId)
                ? String(req.body.folderId)
                : null;
        if (!projectId)
            return res.status(400).json({ error: "请选择项目" });
        var items = (0, prototypeLibrary_js_1.importPrototypeLibrarySurfaces)(req.user.id, projectId, surfaceIds, folderId);
        res.json({
            items: items.map(itemSummary),
            message: "\u5DF2\u5BFC\u5165 ".concat(items.length, " \u4E2A\u9875\u9762\u5230\u539F\u578B\u5E93"),
        });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "导入失败",
        });
    }
});
exports.prototypeLibraryRouter.get("/:itemId", function (req, res) {
    var item = (0, prototypeLibrary_js_1.getPrototypeLibraryItem)(req.user.id, req.params.itemId);
    if (!item)
        return res.status(404).json({ error: "找不到该原型库条目" });
    res.json({ item: item });
});
exports.prototypeLibraryRouter.patch("/:itemId", function (req, res) {
    var _a;
    try {
        var folderId = ((_a = req.body) === null || _a === void 0 ? void 0 : _a.folderId) === undefined
            ? undefined
            : req.body.folderId === null || req.body.folderId === ""
                ? null
                : String(req.body.folderId);
        if (folderId === undefined) {
            return res.status(400).json({ error: "请指定 folderId" });
        }
        var item = (0, prototypeLibrary_js_1.movePrototypeLibraryItem)(req.user.id, req.params.itemId, folderId);
        res.json({ item: itemSummary(item) });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "移动失败",
        });
    }
});
exports.prototypeLibraryRouter.post("/:itemId/refresh", function (req, res) {
    try {
        var item = (0, prototypeLibrary_js_1.refreshPrototypeLibraryItem)(req.user.id, req.params.itemId);
        res.json({
            item: itemSummary(item),
            message: "\u5DF2\u4ECE\u6E90\u9879\u76EE\u5237\u65B0\u300C".concat(item.title, "\u300D"),
        });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "刷新失败",
        });
    }
});
exports.prototypeLibraryRouter.delete("/:itemId", function (req, res) {
    try {
        (0, prototypeLibrary_js_1.deletePrototypeLibraryItem)(req.user.id, req.params.itemId);
        res.json({ ok: true });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "删除失败",
        });
    }
});
exports.prototypeLibraryRouter.post("/sync-share", function (req, res) {
    var _a, _b;
    var projectId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.projectId) || "");
    if (!["owner", "editor"].includes((0, auth_js_1.getMemberRole)(projectId, req.user.id) || "")) {
        return res.status(403).json({ error: "无权同步该项目原型" });
    }
    try {
        var html = typeof ((_b = req.body) === null || _b === void 0 ? void 0 : _b.prototypeHtml) === "string" ? req.body.prototypeHtml : undefined;
        var items = (0, prototypeLibrary_js_1.syncSharedPrototypeLibrary)(req.user.id, projectId, html);
        res.json({ count: items.length });
    }
    catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : "原型库同步失败" });
    }
});
exports.prototypeLibraryRouter.post("/:id/apply", function (req, res) {
    var _a;
    var projectId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.projectId) || "");
    if (!["owner", "editor"].includes((0, auth_js_1.getMemberRole)(projectId, req.user.id) || "")) {
        return res.status(403).json({ error: "无权编辑该项目" });
    }
    try {
        if ((0, teams_js_1.getProjectTeamId)(projectId) !== (0, teams_js_1.getActiveTeamId)(req.user.id))
            throw new Error("只能导入到当前团队项目");
        var item = (0, prototypeLibrary_js_1.getPrototypeLibraryItem)(req.user.id, req.params.id);
        if (!item)
            throw new Error("原型库条目不存在");
        var row = (0, db_js_1.getDb)().prepare("SELECT content, revision FROM documents WHERE project_id = ? AND type = 'prototype'").get(projectId);
        var bindingRow = (0, db_js_1.getDb)().prepare("SELECT bindings_json, revision FROM scope_bindings WHERE project_id = ?").get(projectId);
        if (!row || !bindingRow)
            throw new Error("请先创建影响范围");
        if (row.revision !== Number(req.body.revision) || bindingRow.revision !== Number(req.body.bindingRevision))
            return res.status(409).json({ error: "原型或影响范围已更新，请刷新后重新选择" });
        var parsed = (0, scopeBindings_js_1.parseBindingsJson)(bindingRow.bindings_json);
        var binding = parsed.bindings.find(function (b) { return b.scopeId === req.body.scopeId; });
        if (!(binding === null || binding === void 0 ? void 0 : binding.surfaceId))
            throw new Error("影响范围不存在或尚未绑定页面");
        if ((0, prototypeLibrary_js_1.extractSurfaceHtml)(row.content, binding.surfaceId).trim())
            throw new Error("当前影响范围已有原型，已阻止覆盖");
        if ((binding.surfaceKind || "screen") !== item.kind)
            throw new Error("请选择与当前影响范围类型一致的原型");
        if ((binding.platform || "web") !== item.platform)
            throw new Error("请选择与当前影响范围端类型一致的原型");
        // Bindings can lag behind historical HTML. Importing one scope does not
        // authorize removing other pages merely because they lack a binding.
        var currentHtml = row.content;
        var inserted = (0, prototypeLibraryApply_js_1.prepareLibraryInsertion)({ currentHtml: currentHtml, libraryHtml: item.html,
            sourceSurfaceId: item.sourceSurfaceId, sourceSurfaceIds: item.surfaceIds, targetSurfaceId: binding.surfaceId, scopeId: binding.scopeId,
            title: binding.title, kind: item.kind, parentScreenId: binding.parentScreenId, prototypeMode: item.prototypeMode });
        // This is an existing user-approved library snapshot, not new AI output.
        // Preserve the compiled source; semantic AI sanitizers must not disable its controls.
        var content = (0, prototypeAcceptedContent_js_1.sealPrototypeSource)(inserted);
        binding.prototypeMode = item.prototypeMode;
        binding.blocks = [];
        var committed = (0, documentMutation_js_1.commitLocalDocumentMutation)({ projectId: projectId, userId: req.user.id,
            writes: [{ type: "prototype", content: content, expectedRevision: row.revision, acceptedPrototypeDigest: (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(content) }],
            binding: { bindingsJson: (0, scopeBindings_js_1.serializeBindingsJson)(parsed.bindings, parsed.navOrder), expectedRevision: bindingRow.revision } });
        res.json({ document: committed.documents[0], bindings: parsed.bindings, bindingRevision: committed.bindingRevision, prototypeMode: item.prototypeMode });
    }
    catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : "导入失败" });
    }
});
