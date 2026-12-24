"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.accountFlowFormsRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var userFlowForms_js_1 = require("../userFlowForms.js");
/** 账号级流程表单（无需先有项目） */
exports.accountFlowFormsRouter = (0, express_1.Router)();
exports.accountFlowFormsRouter.use(auth_js_1.authMiddleware);
exports.accountFlowFormsRouter.get("/nodes", function (_req, res) {
    res.json({ nodes: (0, userFlowForms_js_1.listFlowNodes)() });
});
exports.accountFlowFormsRouter.get("/forms", function (req, res) {
    res.json({ forms: (0, userFlowForms_js_1.listUserFlowForms)(req.user.id) });
});
exports.accountFlowFormsRouter.post("/forms", function (req, res) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    try {
        var form = (0, userFlowForms_js_1.createUserFlowForm)(req.user.id, {
            title: String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.title) || "").trim(),
            description: String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) || "").trim(),
            attachNodeId: String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.attachNodeId) || ""),
            position: String(((_d = req.body) === null || _d === void 0 ? void 0 : _d.position) || "before"),
            enabled: ((_e = req.body) === null || _e === void 0 ? void 0 : _e.enabled) !== false,
            sortOrder: Number((_g = (_f = req.body) === null || _f === void 0 ? void 0 : _f.sortOrder) !== null && _g !== void 0 ? _g : 0),
            questions: (((_h = req.body) === null || _h === void 0 ? void 0 : _h.questions) || []),
        });
        res.status(201).json({ form: form });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "创建失败",
        });
    }
});
exports.accountFlowFormsRouter.put("/forms/:formId", function (req, res) {
    var _a, _b, _c, _d, _e, _f, _g;
    try {
        var form = (0, userFlowForms_js_1.updateUserFlowForm)(req.user.id, req.params.formId, {
            title: ((_a = req.body) === null || _a === void 0 ? void 0 : _a.title) != null ? String(req.body.title) : undefined,
            description: ((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) != null
                ? String(req.body.description)
                : undefined,
            attachNodeId: ((_c = req.body) === null || _c === void 0 ? void 0 : _c.attachNodeId) != null
                ? String(req.body.attachNodeId)
                : undefined,
            position: ((_d = req.body) === null || _d === void 0 ? void 0 : _d.position) != null
                ? String(req.body.position)
                : undefined,
            enabled: ((_e = req.body) === null || _e === void 0 ? void 0 : _e.enabled) != null ? Boolean(req.body.enabled) : undefined,
            sortOrder: ((_f = req.body) === null || _f === void 0 ? void 0 : _f.sortOrder) != null ? Number(req.body.sortOrder) : undefined,
            questions: (_g = req.body) === null || _g === void 0 ? void 0 : _g.questions,
        });
        res.json({ form: form });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "更新失败",
        });
    }
});
exports.accountFlowFormsRouter.delete("/forms/:formId", function (req, res) {
    try {
        (0, userFlowForms_js_1.deleteUserFlowForm)(req.user.id, req.params.formId);
        res.json({ ok: true });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "删除失败",
        });
    }
});
