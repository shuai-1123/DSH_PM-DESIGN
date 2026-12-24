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
Object.defineProperty(exports, "__esModule", { value: true });
exports.scopeBindingsRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var cloudDataBridge_js_1 = require("../cloudDataBridge.js");
var documents_js_1 = require("../documents.js");
var scopeBindings_js_1 = require("../scopeBindings.js");
exports.scopeBindingsRouter = (0, express_1.Router)({ mergeParams: true });
exports.scopeBindingsRouter.use(auth_js_1.authMiddleware);
function readDoc(projectId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT bindings_json as bindingsJson, revision, updated_at as updatedAt\n       FROM scope_bindings WHERE project_id = ?")
        .get(projectId);
    if (!row) {
        return { revision: 0, bindings: [], navOrder: [], updatedAt: "" };
    }
    var parsed = (0, scopeBindings_js_1.parseBindingsJson)(row.bindingsJson || "[]");
    return {
        revision: row.revision,
        bindings: parsed.bindings,
        navOrder: parsed.navOrder,
        updatedAt: row.updatedAt,
    };
}
exports.scopeBindingsRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var doc = readDoc(req.params.projectId);
    res.json({
        revision: doc.revision,
        bindings: doc.bindings,
        navOrder: doc.navOrder,
        updatedAt: doc.updatedAt || null,
    });
});
exports.scopeBindingsRouter.put("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d;
    var projectId = req.params.projectId;
    var expectedRevision = Number((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision);
    var bindings = (0, scopeBindings_js_1.normalizeBindings)((_b = req.body) === null || _b === void 0 ? void 0 : _b.bindings);
    var navOrder = (0, scopeBindings_js_1.canonicalizeNavOrder)(bindings, (_c = req.body) === null || _c === void 0 ? void 0 : _c.navOrder);
    var now = (0, db_js_1.nowIso)();
    var current = readDoc(projectId);
    // Background metadata hydration must never race the atomic canvas commit.
    if (((_d = req.body) === null || _d === void 0 ? void 0 : _d.automatic) === true && (0, db_js_1.getDb)().prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND agent='canvas' AND status IN ('running','queued') LIMIT 1").get(projectId))
        return res.status(409).json(__assign({ error: '页面生成中，自动目录补齐将在保存后执行', generationInProgress: true }, current));
    if (Number.isFinite(expectedRevision) &&
        current.revision > 0 &&
        expectedRevision !== current.revision) {
        return res.status(409).json({
            error: "绑定已被他人更新，请刷新后重试",
            revision: current.revision,
            bindings: current.bindings,
            navOrder: current.navOrder,
        });
    }
    // 自动回填只能补充/更新当前范围，不能把完整目录误缩成单条。
    // 曾有旧页面拿到被截断的单屏原型后，将 8 条绑定静默覆盖成 1 条。
    if (current.bindings.length >= 3 && bindings.length <= 1) {
        return res.status(400).json({
            error: "已阻止异常清空影响范围目录，请逐项删除或刷新页面后重试。现有绑定未被修改。",
            revision: current.revision,
            bindings: current.bindings,
            navOrder: current.navOrder,
        });
    }
    var nextRevision = current.revision + 1;
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)\n         VALUES (?, ?, ?, ?)\n         ON CONFLICT(project_id) DO UPDATE SET\n           bindings_json = excluded.bindings_json,\n           revision = excluded.revision,\n           updated_at = excluded.updated_at")
        .run(projectId, (0, scopeBindings_js_1.serializeBindingsJson)(bindings, navOrder), nextRevision, now);
    res.json({
        revision: nextRevision,
        bindings: bindings,
        navOrder: navOrder,
        updatedAt: now,
    });
});
/**
 * 原子保存影响范围顺序：绑定、需求清单和 PRD 使用同一组版本校验，
 * 任一文档被其他标签页更新时整次回滚，避免只落了 navOrder 而 PRD 没变。
 */
exports.scopeBindingsRouter.put("/reorder", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    var projectId = req.params.projectId;
    if ((0, cloudDataBridge_js_1.getCloudBridge)()) {
        return res.status(409).json({
            error: "当前数据源正在云端同步，请刷新后再调整影响范围顺序",
        });
    }
    var db = (0, db_js_1.getDb)();
    var currentBinding = readDoc(projectId);
    var expectedBindingRevision = Number((_a = req.body) === null || _a === void 0 ? void 0 : _a.bindingsRevision);
    if (Number.isFinite(expectedBindingRevision) &&
        currentBinding.revision !== expectedBindingRevision) {
        return res.status(409).json({
            error: "影响范围已被其他页面更新，请刷新后重试",
            revision: currentBinding.revision,
            bindings: currentBinding.bindings,
            navOrder: currentBinding.navOrder,
        });
    }
    var readDocumentRow = function (type) {
        return db
            .prepare("SELECT content, revision FROM documents WHERE project_id = ? AND type = ?")
            .get(projectId, type);
    };
    var currentRequirements = readDocumentRow("requirements");
    var currentPrd = readDocumentRow("prd");
    if (!currentRequirements || !currentPrd) {
        return res.status(404).json({ error: "项目文档不存在" });
    }
    var expectedRequirementsRevision = Number((_b = req.body) === null || _b === void 0 ? void 0 : _b.requirementsRevision);
    var expectedPrdRevision = Number((_c = req.body) === null || _c === void 0 ? void 0 : _c.prdRevision);
    if (Number.isFinite(expectedRequirementsRevision) &&
        currentRequirements.revision !== expectedRequirementsRevision) {
        return res.status(409).json({
            error: "需求清单已被其他页面更新，请刷新后重试",
            document: {
                type: "requirements",
                content: currentRequirements.content,
                revision: currentRequirements.revision,
            },
        });
    }
    if (Number.isFinite(expectedPrdRevision) &&
        currentPrd.revision !== expectedPrdRevision) {
        return res.status(409).json({
            error: "PRD 已被其他页面更新，请刷新后重试",
            document: {
                type: "prd",
                content: currentPrd.content,
                revision: currentPrd.revision,
            },
        });
    }
    var bindings = (0, scopeBindings_js_1.normalizeBindings)((_d = req.body) === null || _d === void 0 ? void 0 : _d.bindings);
    if (currentBinding.bindings.length >= 3 && bindings.length <= 1) {
        return res.status(400).json({
            error: "已阻止异常清空影响范围目录，请逐项删除或刷新页面后重试。现有绑定未被修改。",
        });
    }
    var navOrder = (0, scopeBindings_js_1.canonicalizeNavOrder)(bindings, (_e = req.body) === null || _e === void 0 ? void 0 : _e.navOrder);
    var requirementsContent = String((_g = (_f = req.body) === null || _f === void 0 ? void 0 : _f.requirementsContent) !== null && _g !== void 0 ? _g : currentRequirements.content);
    var prdContent = String((_j = (_h = req.body) === null || _h === void 0 ? void 0 : _h.prdContent) !== null && _j !== void 0 ? _j : currentPrd.content);
    var now = (0, db_js_1.nowIso)();
    var nextBindingRevision = currentBinding.revision + 1;
    var requirementsChanged = requirementsContent !== currentRequirements.content;
    var prdChanged = prdContent !== currentPrd.content;
    var nextRequirementsRevision = currentRequirements.revision +
        (requirementsChanged ? 1 : 0);
    var nextPrdRevision = currentPrd.revision + (prdChanged ? 1 : 0);
    try {
        db.transaction(function () {
            if (requirementsChanged) {
                var updated = db
                    .prepare("UPDATE documents\n               SET content = ?, updated_by = ?, updated_at = ?, revision = ?\n               WHERE project_id = ? AND type = 'requirements' AND revision = ?")
                    .run(requirementsContent, req.user.id, now, nextRequirementsRevision, projectId, currentRequirements.revision);
                if (updated.changes !== 1)
                    throw new Error("需求清单版本已变化");
            }
            if (prdChanged) {
                var updated = db
                    .prepare("UPDATE documents\n               SET content = ?, updated_by = ?, updated_at = ?, revision = ?\n               WHERE project_id = ? AND type = 'prd' AND revision = ?")
                    .run(prdContent, req.user.id, now, nextPrdRevision, projectId, currentPrd.revision);
                if (updated.changes !== 1)
                    throw new Error("PRD 版本已变化");
            }
            db.prepare("INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)\n           VALUES (?, ?, ?, ?)\n           ON CONFLICT(project_id) DO UPDATE SET\n             bindings_json = excluded.bindings_json,\n             revision = excluded.revision,\n             updated_at = excluded.updated_at").run(projectId, (0, scopeBindings_js_1.serializeBindingsJson)(bindings, navOrder), nextBindingRevision, now);
            db.prepare("UPDATE projects SET updated_at = ? WHERE id = ?").run(now, projectId);
        })();
        if (requirementsChanged) {
            (0, documents_js_1.writeProjectDocumentMirror)(projectId, "requirements", requirementsContent);
        }
        if (prdChanged) {
            (0, documents_js_1.writeProjectDocumentMirror)(projectId, "prd", prdContent);
        }
        res.json({
            revision: nextBindingRevision,
            bindings: bindings,
            navOrder: (0, scopeBindings_js_1.canonicalizeNavOrder)(bindings, navOrder),
            updatedAt: now,
            documents: {
                requirements: {
                    content: requirementsContent,
                    revision: nextRequirementsRevision,
                },
                prd: { content: prdContent, revision: nextPrdRevision },
            },
        });
    }
    catch (error) {
        var message = error instanceof Error ? error.message : "保存失败";
        res.status(409).json({ error: message });
    }
});
