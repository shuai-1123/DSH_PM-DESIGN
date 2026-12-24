"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.skillTemplatesRouter = void 0;
var skillPermissions_js_1 = require("../skillPermissions.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var skillTemplates_js_1 = require("../skillTemplates.js");
var dbBackup_js_1 = require("../dbBackup.js");
exports.skillTemplatesRouter = (0, express_1.Router)({ mergeParams: true });
exports.skillTemplatesRouter.use(auth_js_1.authMiddleware, skillPermissions_js_1.requireSkillEditor);
exports.skillTemplatesRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var kind = req.query.kind
        ? String(req.query.kind)
        : undefined;
    if (kind && kind !== "requirements" && kind !== "prd" && kind !== "prototype" && kind !== "prd_review") {
        return res.status(400).json({ error: "kind 无效" });
    }
    var templates = (0, skillTemplates_js_1.listSkillTemplates)(req.params.projectId, req.user.id, kind);
    res.json({ templates: templates });
});
exports.skillTemplatesRouter.get("/:templateId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var template = (0, skillTemplates_js_1.getSkillTemplate)(req.params.projectId, req.params.templateId, req.user.id);
    if (!template)
        return res.status(404).json({ error: "模版不存在" });
    res.json({ template: template });
});
exports.skillTemplatesRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f;
    var kind = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.kind) || "");
    var name = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.name) || "").trim();
    var content = String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.content) || "");
    if (kind !== "requirements" && kind !== "prd" && kind !== "prototype" && kind !== "prd_review") {
        return res.status(400).json({ error: "kind 无效" });
    }
    if (!name)
        return res.status(400).json({ error: "请填写模版名称" });
    if (!content.trim())
        return res.status(400).json({ error: "模版内容不能为空" });
    var template = (0, skillTemplates_js_1.createSkillTemplate)(req.params.projectId, req.user.id, {
        kind: kind,
        name: name,
        description: String(((_d = req.body) === null || _d === void 0 ? void 0 : _d.description) || ""),
        content: content,
        packageFiles: (_e = req.body) === null || _e === void 0 ? void 0 : _e.packageFiles,
        setDefault: Boolean((_f = req.body) === null || _f === void 0 ? void 0 : _f.setDefault),
    });
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "新建 Skill 模版", name);
    (0, dbBackup_js_1.backupDatabase)("skill-create");
    res.status(201).json({ template: template });
});
exports.skillTemplatesRouter.put("/:templateId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f;
    try {
        var template = (0, skillTemplates_js_1.updateSkillTemplate)(req.params.projectId, req.params.templateId, req.user.id, {
            name: ((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) != null ? String(req.body.name) : undefined,
            description: ((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) != null
                ? String(req.body.description)
                : undefined,
            content: ((_c = req.body) === null || _c === void 0 ? void 0 : _c.content) != null ? String(req.body.content) : undefined,
            packageFiles: (_d = req.body) === null || _d === void 0 ? void 0 : _d.packageFiles,
            kind: ((_e = req.body) === null || _e === void 0 ? void 0 : _e.kind) != null
                ? String(req.body.kind)
                : undefined,
            setDefault: ((_f = req.body) === null || _f === void 0 ? void 0 : _f.setDefault) != null
                ? Boolean(req.body.setDefault)
                : undefined,
        });
        (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "更新 Skill 模版", template.name);
        (0, dbBackup_js_1.backupDatabase)("skill-update");
        res.json({ template: template });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "更新失败",
        });
    }
});
exports.skillTemplatesRouter.post("/:templateId/duplicate", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b;
    try {
        (0, skillTemplates_js_1.duplicateSkillTemplate)(req.params.projectId, req.user.id, req.params.templateId, ((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) ? String(req.body.name) : undefined);
        (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "复制 Skill 模版", String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.name) || req.params.templateId));
        res.status(201).json({ ok: true });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "复制失败",
        });
    }
});
exports.skillTemplatesRouter.delete("/:templateId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    try {
        var template = (0, skillTemplates_js_1.getSkillTemplate)(req.params.projectId, req.params.templateId, req.user.id);
        (0, skillTemplates_js_1.deleteSkillTemplate)(req.params.projectId, req.params.templateId, req.user.id);
        (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "删除 Skill 模版", (template === null || template === void 0 ? void 0 : template.name) || req.params.templateId);
        res.json({ ok: true });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "删除失败",
        });
    }
});
