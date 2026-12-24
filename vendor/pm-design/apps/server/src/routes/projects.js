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
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.projectsRouter = void 0;
var prototypePages_js_1 = require("../../../shared/prototypePages.js");
var prototypeOwnedDeletion_js_1 = require("../prototypeOwnedDeletion.js");
var pluginImportPreview_js_1 = require("../pluginImportPreview.js");
var prototypePreviewAvailability_js_1 = require("../prototypePreviewAvailability.js");
var prototypeNoChange_js_1 = require("../prototypeNoChange.js");
var prototypeScopeDeletion_js_1 = require("../prototypeScopeDeletion.js");
var prototypeAcceptedContent_js_1 = require("../prototypeAcceptedContent.js");
var prototypeSavePreparation_js_1 = require("../prototypeSavePreparation.js");
var cloudDataBridge_js_1 = require("../cloudDataBridge.js");
var prdMerge_js_1 = require("../prdMerge.js");
var impactScopes_js_1 = require("../impactScopes.js");
var node_crypto_1 = require("node:crypto");
var prototypeLibraryScopes_js_1 = require("../prototypeLibraryScopes.js");
var prototypeLibraryApply_js_1 = require("../prototypeLibraryApply.js");
var xiaopDraft_js_1 = require("../xiaopDraft.js");
var prototypeSafety_js_1 = require("../prototypeSafety.js");
var prototypeDomReferences_js_1 = require("../prototypeDomReferences.js");
var prototypeDependencyRepair_js_1 = require("../prototypeDependencyRepair.js");
var prototypeImport_js_1 = require("../prototypeImport.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var db_js_1 = require("../db.js");
var config_js_1 = require("../config.js");
var userFlowForms_js_1 = require("../userFlowForms.js");
var initialProjectScope_js_1 = require("../initialProjectScope.js");
var teams_js_1 = require("../teams.js");
var documents_js_1 = require("../documents.js");
var phone_js_1 = require("../phone.js");
var scopeBindings_js_1 = require("../scopeBindings.js");
var documentMutation_js_1 = require("../documentMutation.js");
var chatThreads_js_1 = require("../chatThreads.js");
var impactScopes_js_2 = require("../impactScopes.js");
var prototypeSource_js_1 = require("../prototypeSource.js");
exports.projectsRouter = (0, express_1.Router)();
exports.projectsRouter.use(auth_js_1.authMiddleware);
function prototypeMarkupWithoutStyleBodies(source) {
    return source.replace(/(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi, "$1__PM_DESIGN_STYLE_BODY__$2");
}
var VISUAL_EDIT_ATTRIBUTES = new Set([
    "placeholder",
    "value",
    "title",
    "aria-label",
    "src", "alt", "href", "checked", "selected", "disabled",
]);
function parseVisualPrototypeOperations(raw) {
    if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error("没有可保存的可视化修改");
    }
    if (raw.length > 80)
        throw new Error("单次可视化修改过多，请分批保存");
    return raw.map(function (item, index) {
        var _a, _b;
        if (!item || typeof item !== "object") {
            throw new Error("\u7B2C ".concat(index + 1, " \u4E2A\u53EF\u89C6\u5316\u64CD\u4F5C\u65E0\u6548"));
        }
        var input = item;
        var op = String(input.op || "").trim();
        var nodeId = String(input.nodeId || "").trim();
        if (!(0, prototypeSource_js_1.isValidPrototypeNodeId)(nodeId)) {
            throw new Error("\u7B2C ".concat(index + 1, " \u4E2A\u64CD\u4F5C\u7F3A\u5C11\u6709\u6548 nodeId"));
        }
        if (op === "set_dynamic_text") {
            var target = input.target;
            if (!target || !Array.isArray(target.path) || !target.path.length || target.path.length > 40 ||
                !target.path.every(function (i) { return Number.isInteger(i) && i >= 0 && i < 10000; }) ||
                typeof target.tag !== "string" || typeof target.originalText !== "string") {
                throw new Error("动态文字定位无效");
            }
            var text = String((_a = input.text) !== null && _a !== void 0 ? _a : "");
            if (text.length > 5000 || target.originalText.length > 5000)
                throw new Error("字段文字过长");
            if (target.textPath !== undefined && (!Array.isArray(target.textPath) || !target.textPath.length || target.textPath.length > 80 || !target.textPath.every(function (i) { return Number.isInteger(i) && i >= 0 && i < 10000; })))
                throw new Error("文字定位无效");
            return { op: op, nodeId: nodeId, text: text, target: __assign({ path: target.path, tag: target.tag, originalText: target.originalText }, (target.textPath ? { textPath: target.textPath } : {})) };
        }
        if (op === "set_text") {
            var text = String((_b = input.text) !== null && _b !== void 0 ? _b : "");
            if (text.length > 5000)
                throw new Error("字段文字过长");
            if (input.textTarget !== undefined) {
                var target = input.textTarget;
                if (!target || !Array.isArray(target.path) || !target.path.length || target.path.length > 80 ||
                    !target.path.every(function (i) { return Number.isInteger(i) && i >= 0 && i < 10000; }) || typeof target.originalText !== "string" || target.originalText.length > 5000)
                    throw new Error("文字定位无效");
                return { op: op, nodeId: nodeId, text: text, textTarget: { path: target.path, originalText: target.originalText } };
            }
            return { op: op, nodeId: nodeId, text: text };
        }
        if (op === "set_attributes") {
            if (!input.attributes || typeof input.attributes !== "object") {
                throw new Error("字段属性格式无效");
            }
            var attributes = {};
            for (var _i = 0, _c = Object.entries(input.attributes); _i < _c.length; _i++) {
                var _d = _c[_i], name_1 = _d[0], value = _d[1];
                var normalizedName = name_1.trim().toLowerCase();
                if (!VISUAL_EDIT_ATTRIBUTES.has(normalizedName)) {
                    throw new Error("\u53EF\u89C6\u5316\u7F16\u8F91\u4E0D\u5141\u8BB8\u4FEE\u6539\u5C5E\u6027 ".concat(name_1));
                }
                var normalizedValue = value == null ? null : String(value);
                if (normalizedValue != null && normalizedValue.length > (normalizedName === "src" ? 2000000 : 5000)) {
                    throw new Error("\u5C5E\u6027 ".concat(name_1, " \u5185\u5BB9\u8FC7\u957F"));
                }
                if (normalizedValue && ['src', 'href'].includes(normalizedName) && (/^\s*(?:javascript|vbscript):/i.test(normalizedValue) || (normalizedName === 'href' && /^\s*data:/i.test(normalizedValue))))
                    throw new Error('链接地址格式无效');
                attributes[normalizedName] = normalizedValue;
            }
            return { op: op, nodeId: nodeId, attributes: attributes };
        }
        if (op === 'set_style') {
            if (!input.style || typeof input.style !== 'object' || Array.isArray(input.style))
                throw new Error('样式格式无效');
            var style = {};
            var entries = Object.entries(input.style);
            if (entries.length > 200)
                throw new Error('样式属性过多');
            for (var _e = 0, entries_1 = entries; _e < entries_1.length; _e++) {
                var _f = entries_1[_e], name_2 = _f[0], value = _f[1];
                if (!/^(?:--)?[a-zA-Z][a-zA-Z0-9-]{0,100}$/.test(name_2) || value !== null && typeof value !== 'string')
                    throw new Error('样式属性无效');
                if (typeof value === 'string' && value.length > 2000)
                    throw new Error('样式内容过长');
                style[name_2] = value;
            }
            return { op: op, nodeId: nodeId, style: style };
        }
        if (op === 'set_outer_html') {
            var html = String(input.html || '').trim();
            if (!html || html.length > 500000)
                throw new Error('元素结构为空或过大');
            if (/<(?:script|style|link|meta|iframe|object|embed|html|head|body)\b/i.test(html) || /javascript\s*:/i.test(html))
                throw new Error('请通过编辑源码修改脚本和文档结构');
            return { op: op, nodeId: nodeId, html: html };
        }
        if (op === "remove_node")
            return { op: op, nodeId: nodeId };
        if (op === "insert_before" ||
            op === "insert_after" ||
            op === "append_child") {
            var html = String(input.html || "").trim();
            if (!html || html.length > 20000) {
                throw new Error("新增字段源码为空或过大");
            }
            if (/<(?:script|style|link|meta|iframe|object|embed|html|head|body)\b/i.test(html) ||
                /\son[a-z]+\s*=|javascript\s*:/i.test(html) ||
                /\bdata-scope(?:-id)?\s*=|\bclass\s*=\s*["'][^"']*\b(?:screen|modal|drawer)\b/i.test(html)) {
                throw new Error("新增字段包含不安全标签、事件脚本或受保护表面标记");
            }
            return { op: op, nodeId: nodeId, html: html };
        }
        throw new Error("\u4E0D\u652F\u6301\u7684\u53EF\u89C6\u5316\u64CD\u4F5C\uFF1A".concat(op || "空"));
    });
}
exports.projectsRouter.get("/", function (req, res) {
    var activeTeamId = (0, teams_js_1.getActiveTeamId)(req.user.id);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT p.id, p.name, p.description, p.updated_at as updatedAt, p.created_at as createdAt,\n              p.created_by as createdById,\n              COALESCE(p.project_kind, 'project') as projectKind,\n              COALESCE(u.display_name, u.username, '\u672A\u77E5') as createdByName,\n              COALESCE(pm.role, 'editor') as role,\n              (SELECT COUNT(*) FROM project_members m WHERE m.project_id = p.id) as memberCount,\n              (SELECT COUNT(*) FROM versions v WHERE v.project_id = p.id) as versionCount,\n              COALESCE(\n                (SELECT CASE WHEN length(trim(d.content)) > 0 THEN 1 ELSE 0 END\n                 FROM documents d\n                 WHERE d.project_id = p.id AND d.type = 'prototype'),\n                0\n              ) as hasPrototype\n       FROM projects p\n       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?\n       LEFT JOIN teams t ON t.id=p.team_id\n       LEFT JOIN team_members tm ON tm.team_id=p.team_id AND tm.user_id=?\n       LEFT JOIN users u ON u.id = p.created_by\n       WHERE p.team_id = ?\n         AND (pm.user_id IS NOT NULL OR (t.kind='org' AND tm.user_id IS NOT NULL))\n         AND COALESCE(p.description, '') != '__pm_team_kb_anchor__'\n       ORDER BY p.updated_at DESC")
        .all(req.user.id, req.user.id, activeTeamId);
    res.json({
        projects: rows.map(function (row) {
            var members = (0, db_js_1.getDb)()
                .prepare("SELECT u.id, u.display_name as displayName\n           FROM project_members pm\n           JOIN users u ON u.id = pm.user_id\n           WHERE pm.project_id = ?\n           ORDER BY CASE pm.role WHEN 'owner' THEN 0 WHEN 'editor' THEN 1 ELSE 2 END, u.display_name\n           LIMIT 6")
                .all(row.id);
            return __assign(__assign({}, row), { projectKind: row.projectKind === "mini" ? "mini" : "project", hasPrototype: Boolean(row.hasPrototype), members: members });
        }),
    });
});
exports.projectsRouter.post("/", function (req, res) {
    var _a, _b, _c, _d;
    var name = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || "").trim();
    var description = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) || "").trim();
    var projectKind = String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.projectKind) || ((_d = req.body) === null || _d === void 0 ? void 0 : _d.kind) || "project").trim() ===
        "mini"
        ? "mini"
        : "project";
    if (!name)
        return res.status(400).json({ error: "请填写项目名称" });
    if (projectKind === "project" && !description) {
        return res.status(400).json({ error: "项目需求请填写需求描述" });
    }
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    var teamId = (0, teams_js_1.getActiveTeamId)(req.user.id);
    var db = (0, db_js_1.getDb)();
    var initialThread = null;
    var tx = db.transaction(function () {
        var _a;
        db.prepare("INSERT INTO projects (id, name, description, created_by, created_at, updated_at, project_kind, team_id)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(id, name, description, req.user.id, t, t, projectKind, teamId);
        db.prepare("INSERT INTO project_members (project_id, user_id, role, created_at)\n       VALUES (?, ?, 'owner', ?)").run(id, req.user.id, t);
        if (projectKind === "mini" && ((_a = req.body) === null || _a === void 0 ? void 0 : _a.seedInitialScope) !== false)
            (0, initialProjectScope_js_1.seedMiniProjectScope)(id, name, db);
        if (projectKind === "project") {
            initialThread = (0, chatThreads_js_1.ensureProjectChatThread)({ projectId: id, createdBy: req.user.id }, db);
        }
    });
    tx();
    node_fs_1.default.mkdirSync(node_path_1.default.join(config_js_1.PROJECTS_DIR, id), { recursive: true });
    (0, documents_js_1.ensureProjectDocuments)(id, req.user.id, { projectKind: projectKind });
    (0, userFlowForms_js_1.seedProjectFormsFromUser)(id, req.user.id);
    (0, activity_js_1.addActivity)(id, req.user.id, "创建项目", "".concat(name, "\uFF08").concat(projectKind === "mini" ? "小需求" : "项目需求", "\uFF09"));
    res.status(201).json({ id: id, name: name, description: description, projectKind: projectKind, initialThread: initialThread });
});
exports.projectsRouter.get("/:projectId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var project = (0, db_js_1.getDb)()
        .prepare("SELECT id, name, description,\n                COALESCE(project_kind, 'project') as projectKind,\n                created_at as createdAt, updated_at as updatedAt\n         FROM projects WHERE id = ?")
        .get(req.params.projectId);
    if (!project)
        return res.status(404).json({ error: "项目不存在" });
    (0, documents_js_1.ensureProjectDocuments)(req.params.projectId);
    // 项目元信息不需要读取、清洗或迁移完整原型，尤其避免大 HTML 阻塞其它文档请求。
    var prototypePresence = (0, db_js_1.getDb)()
        .prepare("SELECT length(trim(content)) > 0 AS present FROM documents WHERE project_id = ? AND type = 'prototype'")
        .get(req.params.projectId);
    var hasPrototype = Boolean(prototypePresence === null || prototypePresence === void 0 ? void 0 : prototypePresence.present);
    var role = (0, auth_js_1.getMemberRole)(req.params.projectId, req.user.id);
    var projectKind = project.projectKind === "mini" ? "mini" : "project";
    res.json({
        project: __assign(__assign({}, project), { projectKind: projectKind }),
        role: role,
        hasPrototype: hasPrototype,
        projectKind: projectKind,
    });
});
exports.projectsRouter.patch("/:projectId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a;
    var name = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || "").trim();
    if (!name)
        return res.status(400).json({ error: "请填写项目名称" });
    if (name.length > 120) {
        return res.status(400).json({ error: "项目名称过长（最多 120 字）" });
    }
    var t = (0, db_js_1.nowIso)();
    var result = (0, db_js_1.getDb)()
        .prepare("UPDATE projects SET name = ?, updated_at = ? WHERE id = ?")
        .run(name, t, req.params.projectId);
    if (result.changes === 0) {
        return res.status(404).json({ error: "项目不存在" });
    }
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "重命名项目", name);
    res.json({
        project: {
            id: req.params.projectId,
            name: name,
            updatedAt: t,
        },
    });
});
/** 删除项目（仅所有者）：库表级联 + 磁盘目录 */
exports.projectsRouter.delete("/:projectId", (0, auth_js_1.requireProjectRole)("owner"), function (req, res) {
    var projectId = req.params.projectId;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, name FROM projects WHERE id = ?")
        .get(projectId);
    if (!row)
        return res.status(404).json({ error: "项目不存在" });
    (0, db_js_1.getDb)().prepare("DELETE FROM projects WHERE id = ?").run(projectId);
    var dir = node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId);
    try {
        node_fs_1.default.rmSync(dir, { recursive: true, force: true });
    }
    catch (_a) {
        // 磁盘目录缺失不影响删除成功
    }
    res.json({ ok: true, id: projectId, name: row.name });
});
exports.projectsRouter.get("/:projectId/documents/:type", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    if (!(0, documents_js_1.isDocType)(req.params.type)) {
        return res.status(400).json({ error: "文档类型无效" });
    }
    (0, documents_js_1.ensureProjectDocuments)(req.params.projectId);
    var doc = (0, documents_js_1.getDocument)(req.params.projectId, req.params.type);
    res.json({ document: doc });
});
/**
 * 原型画布可视化编辑：前端只提交稳定 nodeId 对应的确定性节点操作。
 * 服务端始终从数据库最新正式稿重放、校验影响范围并以 revision CAS 原子提交，
 * 不接收 iframe 运行时 outerHTML，避免选中框、脚本产物和弹窗状态污染正式稿。
 */
exports.projectsRouter.post("/:projectId/prototype-visual-edit", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var runEdit, store, error_1;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                runEdit = function () { return __awaiter(void 0, void 0, void 0, function () {
                    var expectedRevision, scopeId_1, operations, current, cloudStore, bindingRow, binding, applied, staleNode, repaired, content, abort_1, onClose, validationAbort_1, onValidationClose, acceptedPrototypeDigest, document_1, err_1, message, status_1;
                    var _a, _b, _c, _d;
                    return __generator(this, function (_e) {
                        switch (_e.label) {
                            case 0:
                                _e.trys.push([0, 12, , 13]);
                                expectedRevision = Number((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision);
                                scopeId_1 = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.scopeId) || "").trim();
                                if (!Number.isFinite(expectedRevision)) {
                                    return [2 /*return*/, res.status(400).json({ error: "缺少原型 revision" })];
                                }
                                if (!scopeId_1) {
                                    return [2 /*return*/, res.status(400).json({ error: "缺少当前影响范围 scope_id" })];
                                }
                                operations = parseVisualPrototypeOperations((_c = req.body) === null || _c === void 0 ? void 0 : _c.operations);
                                (0, documents_js_1.ensureProjectDocuments)(req.params.projectId, req.user.id);
                                current = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                                if (!current)
                                    return [2 /*return*/, res.status(404).json({ error: "原型文档不存在" })];
                                if (current.revision !== expectedRevision) {
                                    return [2 /*return*/, res.status(409).json({
                                            error: "原型已被其它对话更新，请刷新后重新编辑",
                                            document: current,
                                        })];
                                }
                                cloudStore = (0, cloudDataBridge_js_1.getCloudBridge)();
                                bindingRow = cloudStore ? { bindingsJson: cloudStore.scopeBindingsJson } : (0, db_js_1.getDb)()
                                    .prepare("SELECT bindings_json as bindingsJson\n           FROM scope_bindings WHERE project_id = ?")
                                    .get(req.params.projectId);
                                binding = (0, scopeBindings_js_1.parseBindingsJson)((bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.bindingsJson) || "[]").bindings.find(function (item) { return item.scopeId === scopeId_1; });
                                if (!binding) {
                                    return [2 /*return*/, res.status(400).json({ error: "当前影响范围绑定不存在，请刷新后重试" })];
                                }
                                applied = (0, prototypeSource_js_1.applyPrototypeNodeOperations)(current.content, operations, {
                                    // getDocument already supplies canonical IDs; address that exact version.
                                    normalizeBefore: false,
                                    allowedSurfaceIds: binding.surfaceId ? [binding.surfaceId] : [],
                                    allowedScopes: [binding.title],
                                });
                                if (!applied.ok) {
                                    if ((0, prototypeNoChange_js_1.isMissingPrototypeNode)(applied.reason))
                                        return [2 /*return*/, res.json({ document: current, unchanged: true, message: prototypeNoChange_js_1.PROTOTYPE_NO_CHANGE_MESSAGE })];
                                    staleNode = /节点 .+ 命中 \d+ 次，无法安全编辑/.test(applied.reason);
                                    return [2 /*return*/, res.status(staleNode ? 409 : 400).json(__assign({ error: staleNode
                                                ? "编辑节点已失效，或已被本次操作中的前一步移除。此次修改未保存，请退出编辑并重新选择节点后修改"
                                                : "本次修改尚未全部完成，原型保持不变，可继续处理。" }, (staleNode ? { code: "PROTOTYPE_EDIT_NODE_STALE" } : {})))];
                                }
                                if (!applied.changed) {
                                    return [2 /*return*/, res.json({ document: current, unchanged: true, message: prototypeNoChange_js_1.PROTOTYPE_NO_CHANGE_MESSAGE })];
                                }
                                repaired = (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(current.content, applied.html);
                                content = repaired.html;
                                if (!repaired.remainingReasons.length) return [3 /*break*/, 5];
                                if (((_d = req.body) === null || _d === void 0 ? void 0 : _d.repairDependencies) !== true)
                                    return [2 /*return*/, res.status(422).json({
                                            code: 'PROTOTYPE_DEPENDENCY_REPAIR_REQUIRED',
                                            error: '删除的控件仍被交互脚本引用，修改尚未保存。可以同步修改交互脚本后再保存。',
                                            dependencies: ["部分控件仍有关联交互，正在同步处理。"],
                                        })];
                                abort_1 = new AbortController();
                                onClose = function () { if (!res.writableEnded)
                                    abort_1.abort(); };
                                res.on('close', onClose);
                                _e.label = 1;
                            case 1:
                                _e.trys.push([1, , 3, 4]);
                                return [4 /*yield*/, (0, prototypeDependencyRepair_js_1.repairPrototypeDependenciesWithAgent)(current.content, content, abort_1.signal)];
                            case 2:
                                content = _e.sent();
                                return [3 /*break*/, 4];
                            case 3:
                                res.off('close', onClose);
                                return [7 /*endfinally*/];
                            case 4:
                                if (abort_1.signal.aborted)
                                    return [2 /*return*/];
                                _e.label = 5;
                            case 5:
                                // Node edits already replay against canonical source. Do not reapply AI
                                // baseline CSS at commit: that silently restyles untouched controls/pages.
                                content = (0, prototypeAcceptedContent_js_1.sealPrototypeSource)(content);
                                validationAbort_1 = new AbortController();
                                onValidationClose = function () { if (!res.writableEnded)
                                    validationAbort_1.abort(); };
                                res.on('close', onValidationClose);
                                _e.label = 6;
                            case 6:
                                _e.trys.push([6, , 8, 9]);
                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(content, {
                                        validationMode: "scope",
                                        surfaceIds: binding.surfaceId ? [binding.surfaceId] : undefined,
                                        scopes: [binding.title], preserveSource: true, signal: validationAbort_1.signal,
                                    })];
                            case 7:
                                _e.sent();
                                return [3 /*break*/, 9];
                            case 8:
                                res.off('close', onValidationClose);
                                return [7 /*endfinally*/];
                            case 9:
                                if (validationAbort_1.signal.aborted)
                                    return [2 /*return*/];
                                acceptedPrototypeDigest = (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(content);
                                document_1 = cloudStore ? (0, cloudDataBridge_js_1.bridgeSaveDocument)(req.params.projectId, "prototype", content, req.user.id) : (0, documentMutation_js_1.commitLocalDocumentMutation)({
                                    projectId: req.params.projectId,
                                    userId: req.user.id,
                                    writes: [
                                        {
                                            type: "prototype",
                                            content: content,
                                            expectedRevision: expectedRevision,
                                            acceptedPrototypeDigest: acceptedPrototypeDigest,
                                        },
                                    ],
                                }).documents[0];
                                if (!cloudStore) return [3 /*break*/, 11];
                                return [4 /*yield*/, (0, cloudDataBridge_js_1.flushCloudDocumentPuts)(cloudStore)];
                            case 10:
                                _e.sent();
                                document_1 = (0, cloudDataBridge_js_1.bridgeGetDocument)(req.params.projectId, "prototype");
                                _e.label = 11;
                            case 11:
                                (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "可视化编辑原型", "".concat(binding.title, "\uFF08").concat(operations.length, " \u9879\uFF09"));
                                res.json({ document: document_1 });
                                return [3 /*break*/, 13];
                            case 12:
                                err_1 = _e.sent();
                                message = err_1 instanceof Error ? err_1.message : "可视化编辑保存失败";
                                console.warn("[prototype-visual-edit]", { projectId: req.params.projectId, reason: message });
                                status_1 = /版本|revision|已更新|过期/.test(message) ? 409 : 400;
                                res.status(status_1).json({ error: status_1 === 409 ? "原型已有更新，正在同步最新版本，请确认后继续修改。" : "本次修改尚未全部完成，原型保持不变，可继续处理。" });
                                return [3 /*break*/, 13];
                            case 13: return [2 /*return*/];
                        }
                    });
                }); };
                if (!(req.cloudDataBase && req.cloudToken && req.user)) return [3 /*break*/, 6];
                _a.label = 1;
            case 1:
                _a.trys.push([1, 4, , 5]);
                return [4 /*yield*/, (0, cloudDataBridge_js_1.loadCloudBridgeStore)(req.cloudDataBase, req.cloudToken, req.user, req.params.projectId)];
            case 2:
                store = _a.sent();
                return [4 /*yield*/, (0, cloudDataBridge_js_1.runWithCloudBridge)(store, runEdit)];
            case 3:
                _a.sent();
                return [3 /*break*/, 5];
            case 4:
                error_1 = _a.sent();
                res.status(400).json({ error: error_1 instanceof Error ? error_1.message : '读取团队原型失败' });
                return [3 /*break*/, 5];
            case 5: return [3 /*break*/, 8];
            case 6: return [4 /*yield*/, runEdit()];
            case 7:
                _a.sent();
                _a.label = 8;
            case 8: return [2 /*return*/];
        }
    });
}); });
/**
 * 本机 AI 写回云端时的原子入口：多份文档和 scope_bindings 必须一次提交。
 * 任一 revision 过期时整批回滚，避免 PRD 已更新但原型/目录仍是旧版本。
 */
exports.projectsRouter.post("/:projectId/documents/mutation", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var rawWrites, writes, bindingBody, binding, mutationReason, importReports, completeImport, importWarning, importBrowserVerified, receiptId, verified, session, abort_2, onClose, _i, writes_1, write, current, receipts, current, receipt, _a, writes_2, write, current, bindingRow, importBindingsDoc, bindingSurfaceRepairs, _b, writes_3, write, current, prepared, interactionRepair, repairedBindings, repairedJson, deletedScopeId_1, allowPrototypeSurfaceDeletion, allowedDeletedSurfaceIds, prototypePreserved, currentBindingRow, currentBindings, currentDeletedBinding, nextBindings, currentIds, nextIds_1, removedIds, deletedPersistedBinding, validPersistedDelete, validBootstrapDelete, scopeTitle, prdRow, titles, withoutDirectory, nextPrd, prototypeRow, surfaces, boundId_1, bootstrapRootIds, ownedDeletion, write, index, blockingBindings, prototypeWriteIndex, unrelatedLoss, abort_3, onClose, prepared, committed, err_2, message, status_2;
    var _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w;
    return __generator(this, function (_x) {
        switch (_x.label) {
            case 0:
                _x.trys.push([0, 25, , 26]);
                if (((_c = req.body) === null || _c === void 0 ? void 0 : _c.dryRun) !== true)
                    (0, documents_js_1.ensureProjectDocuments)(req.params.projectId, req.user.id);
                rawWrites = Array.isArray((_d = req.body) === null || _d === void 0 ? void 0 : _d.writes) ? req.body.writes : [];
                if (!rawWrites.length && !((_e = req.body) === null || _e === void 0 ? void 0 : _e.binding)) {
                    return [2 /*return*/, res.status(400).json({ error: "缺少待提交文档" })];
                }
                writes = rawWrites.map(function (raw) {
                    var _a;
                    var type = String((raw === null || raw === void 0 ? void 0 : raw.type) || "");
                    var revision = Number(raw === null || raw === void 0 ? void 0 : raw.revision);
                    if (!(0, documents_js_1.isDocType)(type) || !Number.isFinite(revision)) {
                        throw new Error("文档类型或 revision 无效");
                    }
                    return {
                        type: type,
                        content: String((_a = raw === null || raw === void 0 ? void 0 : raw.content) !== null && _a !== void 0 ? _a : ""),
                        expectedRevision: revision,
                    };
                });
                bindingBody = (_f = req.body) === null || _f === void 0 ? void 0 : _f.binding;
                binding = bindingBody
                    ? {
                        bindingsJson: (0, scopeBindings_js_1.serializeBindingsJson)(bindingBody.bindings, bindingBody.navOrder),
                        expectedRevision: Number(bindingBody.revision),
                    }
                    : null;
                if (binding && !Number.isFinite(binding.expectedRevision)) {
                    return [2 /*return*/, res.status(400).json({ error: "影响范围 revision 无效" })];
                }
                mutationReason = String(((_g = req.body) === null || _g === void 0 ? void 0 : _g.reason) || "").trim();
                importReports = [];
                completeImport = ((_h = req.body) === null || _h === void 0 ? void 0 : _h.importProtocol) === 2;
                if (mutationReason === 'pm_design_plugin_import' && !completeImport)
                    throw new Error('插件回填协议已更新，请安装 PM Design 插件 0.4.6 或更新版本后重新预检');
                importWarning = void 0;
                importBrowserVerified = true;
                receiptId = String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.previewId) || '');
                if (!completeImport) return [3 /*break*/, 10];
                if (!['pm_design_plugin_import', 'message_channel', 'prototype_css_repair'].includes(mutationReason))
                    throw new Error('完整文件回填协议用途无效');
                if (!(((_k = req.body) === null || _k === void 0 ? void 0 : _k.dryRun) !== true)) return [3 /*break*/, 1];
                verified = pluginImportPreview_js_1.pluginImportPreviews.read(receiptId, req.user.id, req.params.projectId, req.body);
                writes.splice.apply(writes, __spreadArray([0, writes.length], verified.writes, false));
                binding = verified.binding;
                importWarning = verified.warning;
                importBrowserVerified = verified.browserVerified;
                return [3 /*break*/, 9];
            case 1:
                session = {};
                abort_2 = new AbortController();
                onClose = function () { if (!res.writableEnded)
                    abort_2.abort(); };
                res.on('close', onClose);
                _x.label = 2;
            case 2:
                _x.trys.push([2, , 8, 9]);
                _i = 0, writes_1 = writes;
                _x.label = 3;
            case 3:
                if (!(_i < writes_1.length)) return [3 /*break*/, 7];
                write = writes_1[_i];
                current = (0, db_js_1.getDb)().prepare('SELECT content, revision FROM documents WHERE project_id = ? AND type = ?').get(req.params.projectId, write.type);
                if (Number((current === null || current === void 0 ? void 0 : current.revision) || 0) !== write.expectedRevision)
                    throw new Error('文档版本已变化，请读取最新版本后重新生成和预检');
                if (!(write.type === 'prototype')) return [3 /*break*/, 5];
                if (mutationReason === 'prototype_css_repair' && (binding || writes.length !== 1 || prototypeMarkupWithoutStyleBodies((current === null || current === void 0 ? void 0 : current.content) || '') !== prototypeMarkupWithoutStyleBodies(write.content)))
                    throw new Error('CSS 修复包含非样式改动');
                write.content = (0, pluginImportPreview_js_1.prepareCompleteFileImport)((current === null || current === void 0 ? void 0 : current.content) || '', write.content, (_l = req.body) === null || _l === void 0 ? void 0 : _l.prototypeScope);
                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(write.content, { preserveSource: true, generatedSession: session, validationMode: 'scope', surfaceIds: (_o = (_m = req.body) === null || _m === void 0 ? void 0 : _m.prototypeScope) === null || _o === void 0 ? void 0 : _o.surfaceIds, scopes: (_q = (_p = req.body) === null || _p === void 0 ? void 0 : _p.prototypeScope) === null || _q === void 0 ? void 0 : _q.scopes, signal: abort_2.signal })];
            case 4:
                receipts = _x.sent();
                importBrowserVerified = receipts.every(function (r) { return r.browserVerified; });
                write.acceptedPrototypeDigest = (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(write.content);
                _x.label = 5;
            case 5:
                importReports.push({ type: write.type, characters: write.content.length });
                _x.label = 6;
            case 6:
                _i++;
                return [3 /*break*/, 3];
            case 7:
                if (binding) {
                    current = (0, db_js_1.getDb)().prepare('SELECT revision FROM scope_bindings WHERE project_id=?').get(req.params.projectId);
                    if (Number((current === null || current === void 0 ? void 0 : current.revision) || 0) !== binding.expectedRevision)
                        throw new Error('影响范围版本已变化，请重新预检');
                }
                if (session.unavailable)
                    importWarning = prototypePreviewAvailability_js_1.UNVERIFIED_PREVIEW_NOTICE;
                receipt = pluginImportPreview_js_1.pluginImportPreviews.issue(req.user.id, req.params.projectId, req.body, { writes: writes, binding: binding, reports: importReports, warning: importWarning, browserVerified: importBrowserVerified });
                return [2 /*return*/, res.json(__assign(__assign({ ok: true, dryRun: true, importProtocol: 2 }, receipt), { reports: importReports, warning: importWarning, browserVerified: importBrowserVerified }))];
            case 8:
                res.off('close', onClose);
                return [7 /*endfinally*/];
            case 9: return [3 /*break*/, 18];
            case 10:
                if (!(mutationReason === "prototype_css_repair")) return [3 /*break*/, 11];
                if (binding || writes.some(function (write) { return write.type !== "prototype"; })) {
                    throw new Error("CSS 修复只允许更新原型文档，不能修改影响范围或其它文档");
                }
                for (_a = 0, writes_2 = writes; _a < writes_2.length; _a++) {
                    write = writes_2[_a];
                    current = (0, db_js_1.getDb)().prepare('SELECT content, revision FROM documents WHERE project_id = ? AND type = ?').get(req.params.projectId, write.type);
                    if (!current || current.revision !== write.expectedRevision)
                        throw new Error('文档版本已变化，请重新预览导入');
                    if (prototypeMarkupWithoutStyleBodies(current.content) !== prototypeMarkupWithoutStyleBodies(write.content)) {
                        throw new Error("CSS 修复被阻止：候选稿包含样式以外的内容变化");
                    }
                    importReports.push({ type: write.type, characters: write.content.length });
                }
                if (((_r = req.body) === null || _r === void 0 ? void 0 : _r.dryRun) === true)
                    return [2 /*return*/, res.json({ ok: true, dryRun: true, reports: importReports })];
                return [3 /*break*/, 18];
            case 11:
                if (!(mutationReason === "pm_design_plugin_import" || mutationReason === "message_channel")) return [3 /*break*/, 17];
                bindingRow = (0, db_js_1.getDb)().prepare('SELECT bindings_json as bindingsJson, revision FROM scope_bindings WHERE project_id = ?').get(req.params.projectId);
                importBindingsDoc = (0, scopeBindings_js_1.parseBindingsJson)((binding === null || binding === void 0 ? void 0 : binding.bindingsJson) || (bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.bindingsJson) || '[]');
                bindingSurfaceRepairs = [];
                _b = 0, writes_3 = writes;
                _x.label = 12;
            case 12:
                if (!(_b < writes_3.length)) return [3 /*break*/, 16];
                write = writes_3[_b];
                current = (0, db_js_1.getDb)().prepare('SELECT content, revision FROM documents WHERE project_id = ? AND type = ?').get(req.params.projectId, write.type);
                if (!current || current.revision !== write.expectedRevision)
                    throw new Error('文档版本已变化，请重新预览导入');
                if (!(write.type === 'prototype')) return [3 /*break*/, 14];
                prepared = (0, prototypeImport_js_1.prepareImportedPrototype)(write.content, importBindingsDoc.bindings);
                write.content = prepared.content;
                (0, documents_js_1.assertNoCatastrophicPrototypeSurfaceLoss)(current.content, write.content);
                interactionRepair = (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(current.content, write.content);
                write.content = interactionRepair.html;
                if (interactionRepair.remainingReasons.length)
                    throw new Error(interactionRepair.remainingReasons.join("；"));
                write.content = (0, prototypeAcceptedContent_js_1.normalizePrototypeForAcceptance)(write.content, current.content);
                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(write.content)];
            case 13:
                _x.sent();
                write.acceptedPrototypeDigest = (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(write.content);
                repairedBindings = (0, scopeBindings_js_1.repairBindingsAgainstPrototype)(write.content, importBindingsDoc.bindings, importBindingsDoc.navOrder);
                if (repairedBindings.changed) {
                    importBindingsDoc = {
                        bindings: repairedBindings.bindings,
                        navOrder: repairedBindings.navOrder,
                    };
                    bindingSurfaceRepairs = repairedBindings.repaired;
                    repairedJson = (0, scopeBindings_js_1.serializeBindingsJson)(repairedBindings.bindings, repairedBindings.navOrder);
                    // 插件未带 binding 时也要落库：纠正不能只停在预检报告。
                    if (binding) {
                        binding.bindingsJson = repairedJson;
                    }
                    else {
                        binding = {
                            bindingsJson: repairedJson,
                            expectedRevision: Number((bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.revision) || 0),
                        };
                    }
                }
                importReports.push(__assign(__assign({ type: write.type, characters: write.content.length }, prepared.report), { interactionRepairs: interactionRepair.repairedIds, bindingSurfaceRepairs: bindingSurfaceRepairs }));
                return [3 /*break*/, 15];
            case 14:
                importReports.push({ type: write.type, characters: write.content.length });
                _x.label = 15;
            case 15:
                _b++;
                return [3 /*break*/, 12];
            case 16:
                if (((_s = req.body) === null || _s === void 0 ? void 0 : _s.dryRun) === true)
                    return [2 /*return*/, res.json({ ok: true, dryRun: true, reports: importReports })];
                return [3 /*break*/, 18];
            case 17:
                if (((_t = req.body) === null || _t === void 0 ? void 0 : _t.dryRun) === true) {
                    return [2 /*return*/, res.status(400).json({ error: '仅插件或消息渠道回填支持预检' })];
                }
                _x.label = 18;
            case 18:
                deletedScopeId_1 = String(((_u = req.body) === null || _u === void 0 ? void 0 : _u.scopeId) || "").trim();
                allowPrototypeSurfaceDeletion = false;
                allowedDeletedSurfaceIds = [];
                prototypePreserved = false;
                if (!(mutationReason === "delete_scope")) return [3 /*break*/, 24];
                if (!deletedScopeId_1 || !bindingBody) {
                    return [2 /*return*/, res.status(400).json({ error: "删除影响范围缺少 scope_id 或绑定数据" })];
                }
                currentBindingRow = (0, db_js_1.getDb)()
                    .prepare("SELECT bindings_json as bindingsJson\n             FROM scope_bindings WHERE project_id = ?")
                    .get(req.params.projectId);
                currentBindings = (0, scopeBindings_js_1.parseBindingsJson)((currentBindingRow === null || currentBindingRow === void 0 ? void 0 : currentBindingRow.bindingsJson) || "[]").bindings;
                currentDeletedBinding = currentBindings.find(function (item) { return item.scopeId === deletedScopeId_1; });
                nextBindings = (0, scopeBindings_js_1.parseBindingsJson)((0, scopeBindings_js_1.serializeBindingsJson)(bindingBody.bindings, bindingBody.navOrder)).bindings;
                currentIds = new Set(currentBindings.map(function (item) { return item.scopeId; }));
                nextIds_1 = new Set(nextBindings.map(function (item) { return item.scopeId; }));
                removedIds = __spreadArray([], currentIds, true).filter(function (id) { return !nextIds_1.has(id); });
                deletedPersistedBinding = currentIds.has(deletedScopeId_1);
                validPersistedDelete = deletedPersistedBinding &&
                    removedIds.length === 1 &&
                    removedIds[0] === deletedScopeId_1;
                validBootstrapDelete = !deletedPersistedBinding && removedIds.length === 0;
                if (nextIds_1.has(deletedScopeId_1) ||
                    (!validPersistedDelete && !validBootstrapDelete)) {
                    return [2 /*return*/, res.status(400).json({
                            error: "删除影响范围校验失败：本次只能删除指定的一个 scope_id",
                        })];
                }
                scopeTitle = String((currentDeletedBinding === null || currentDeletedBinding === void 0 ? void 0 : currentDeletedBinding.prdTitle) ||
                    (currentDeletedBinding === null || currentDeletedBinding === void 0 ? void 0 : currentDeletedBinding.title) ||
                    ((_v = req.body) === null || _v === void 0 ? void 0 : _v.scopeTitle) ||
                    "").trim();
                if (scopeTitle && ((_w = req.body) === null || _w === void 0 ? void 0 : _w.preservePrd) !== true) {
                    prdRow = (0, db_js_1.getDb)()
                        .prepare("SELECT content, revision FROM documents\n               WHERE project_id = ? AND type = 'prd'")
                        .get(req.params.projectId);
                    if (prdRow && !writes.some(function (write) { return write.type === "prd"; })) {
                        titles = [
                            scopeTitle,
                            (currentDeletedBinding === null || currentDeletedBinding === void 0 ? void 0 : currentDeletedBinding.title) || "",
                        ];
                        withoutDirectory = (0, impactScopes_js_2.removePrdImpactScopeModules)(prdRow.content, titles);
                        nextPrd = (0, impactScopes_js_2.removePrdScopeSection)(withoutDirectory.content, deletedScopeId_1, titles);
                        if (nextPrd.content !== prdRow.content) {
                            writes.push({
                                type: "prd",
                                content: nextPrd.content,
                                expectedRevision: prdRow.revision,
                            });
                        }
                    }
                }
                prototypeRow = (0, db_js_1.getDb)().prepare("SELECT content FROM documents WHERE project_id = ? AND type = 'prototype'").get(req.params.projectId);
                surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || "");
                boundId_1 = currentDeletedBinding === null || currentDeletedBinding === void 0 ? void 0 : currentDeletedBinding.surfaceId;
                if (boundId_1) {
                    allowedDeletedSurfaceIds = (0, documentMutation_js_1.collectOwnedPrototypeSurfaceIds)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || "", [boundId_1]);
                }
                else {
                    bootstrapRootIds = surfaces.filter(function (surface) {
                        var _a;
                        var opening = surface.html.slice(0, surface.html.indexOf(">") + 1);
                        var scopeId = (_a = opening.match(/\bdata-scope-id=["']([^"']+)["']/)) === null || _a === void 0 ? void 0 : _a[1];
                        return scopeId === deletedScopeId_1 || (surface.id && "".concat(surface.kind, "-").concat(surface.id) === deletedScopeId_1);
                    }).map(function (surface) { return surface.id; }).filter(function (id) { return Boolean(id); });
                    allowedDeletedSurfaceIds = (0, documentMutation_js_1.collectOwnedPrototypeSurfaceIds)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || "", bootstrapRootIds);
                }
                // Server derives deletion from persisted identity, never client tag heuristics.
                if (boundId_1 && (0, prototypePages_js_1.parsePrototypePages)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || '').pages.some(function (page) { return page.id === boundId_1; })) {
                    ownedDeletion = (0, prototypeOwnedDeletion_js_1.deleteOwnedPrototypeCode)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || '', boundId_1, deletedScopeId_1);
                    allowedDeletedSurfaceIds = __spreadArray([], new Set(__spreadArray(__spreadArray([], allowedDeletedSurfaceIds, true), ownedDeletion.ownedIds, true)), true);
                    write = writes.find(function (write) { return write.type === 'prototype'; });
                    if (write)
                        write.content = !(0, prototypePages_js_1.parsePrototypePages)(ownedDeletion.content).pages.some(function (page) { return page.kind === 'screen'; }) && (0, prototypePages_js_1.parsePrototypePages)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || '').pages.some(function (page) { return page.id === boundId_1 && page.kind === 'screen'; }) ? '' : ownedDeletion.content;
                }
                if (boundId_1 && !(0, prototypePages_js_1.parsePrototypePages)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || '').pages.some(function (page) { return page.id === boundId_1; })) {
                    index = writes.findIndex(function (write) { return write.type === 'prototype'; });
                    if (index >= 0)
                        writes.splice(index, 1);
                    allowedDeletedSurfaceIds = [];
                    prototypePreserved = true;
                }
                blockingBindings = (0, documentMutation_js_1.findBoundPrototypeSurfaceConflicts)(allowedDeletedSurfaceIds, nextBindings, deletedScopeId_1);
                prototypeWriteIndex = writes.findIndex(function (write) { return write.type === "prototype"; });
                unrelatedLoss = prototypeWriteIndex < 0 ? [] : (0, documentMutation_js_1.findUnrelatedPrototypeSurfaceLoss)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || "", writes[prototypeWriteIndex].content, allowedDeletedSurfaceIds);
                if (!(blockingBindings.length || unrelatedLoss.length)) return [3 /*break*/, 19];
                // The page is shared or its removal would delete other prototype
                // surfaces. Keep the existing HTML, but still delete this scope/PRD.
                if (prototypeWriteIndex >= 0)
                    writes.splice(prototypeWriteIndex, 1);
                allowedDeletedSurfaceIds = [];
                prototypePreserved = true;
                return [3 /*break*/, 24];
            case 19:
                allowPrototypeSurfaceDeletion = true;
                if (!(prototypeWriteIndex >= 0)) return [3 /*break*/, 24];
                abort_3 = new AbortController();
                onClose = function () { if (!res.writableEnded)
                    abort_3.abort(); };
                res.on('close', onClose);
                _x.label = 20;
            case 20:
                _x.trys.push([20, , 22, 23]);
                return [4 /*yield*/, (0, prototypeScopeDeletion_js_1.preparePrototypeScopeDeletion)((prototypeRow === null || prototypeRow === void 0 ? void 0 : prototypeRow.content) || '', writes[prototypeWriteIndex].content, { explicitScopeDeletion: true, signal: abort_3.signal, boundSurfaceIds: nextBindings.map(function (item) { return item.surfaceId || ''; }).filter(Boolean) })];
            case 21:
                prepared = _x.sent();
                Object.assign(writes[prototypeWriteIndex], prepared);
                return [3 /*break*/, 23];
            case 22:
                res.off('close', onClose);
                return [7 /*endfinally*/];
            case 23:
                if (abort_3.signal.aborted)
                    return [2 /*return*/];
                _x.label = 24;
            case 24:
                committed = (0, documentMutation_js_1.commitLocalDocumentMutation)({
                    projectId: req.params.projectId,
                    userId: req.user.id,
                    writes: writes,
                    binding: binding,
                    allowPrototypeSurfaceDeletion: allowPrototypeSurfaceDeletion,
                    allowedDeletedSurfaceIds: allowedDeletedSurfaceIds,
                });
                if (completeImport)
                    pluginImportPreview_js_1.pluginImportPreviews.consume(receiptId);
                (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, mutationReason === "delete_scope" ? "删除影响范围" : "AI 原子回填", mutationReason === "delete_scope"
                    ? deletedScopeId_1
                    : committed.documents.map(function (doc) { return doc.type; }).join("、"));
                res.json(__assign({ documents: committed.documents, bindingRevision: committed.bindingRevision, updatedAt: committed.updatedAt, prototypePreserved: prototypePreserved }, (completeImport ? { importProtocol: 2, warning: importWarning, browserVerified: importBrowserVerified } : {})));
                return [3 /*break*/, 26];
            case 25:
                err_2 = _x.sent();
                message = err_2 instanceof Error ? err_2.message : "原子回填失败";
                status_2 = /版本|revision|已更新|过期/.test(message) ? 409 : 400;
                res.status(status_2).json({ error: message });
                return [3 /*break*/, 26];
            case 26: return [2 /*return*/];
        }
    });
}); });
exports.projectsRouter.put("/:projectId/documents/:type", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c;
    try {
        if (!(0, documents_js_1.isDocType)(req.params.type)) {
            return res.status(400).json({ error: "文档类型无效" });
        }
        var content_1 = String((_b = (_a = req.body) === null || _a === void 0 ? void 0 : _a.content) !== null && _b !== void 0 ? _b : "");
        var expectedRevision_1 = Number((_c = req.body) === null || _c === void 0 ? void 0 : _c.revision);
        if (!Number.isFinite(expectedRevision_1)) {
            return res.status(400).json({ error: "缺少 revision" });
        }
        (0, documents_js_1.ensureProjectDocuments)(req.params.projectId, req.user.id);
        var current = (0, documents_js_1.getDocument)(req.params.projectId, req.params.type);
        if (!current)
            return res.status(404).json({ error: "文档不存在" });
        if (current.revision !== expectedRevision_1) {
            return res.status(409).json({
                error: "他人已更新，请先刷新后再保存",
                document: {
                    content: current.content,
                    revision: current.revision,
                },
            });
        }
        // 工作室组件编辑必须提交完整原型。曾有旧标签页/错误基线把单个
        // <section class="screen"> 当成整份文档保存，直接冲掉其它所有页面。
        if (req.params.type === "prototype") {
            var countScreens = function (html) {
                return (String(html || "").match(/<section\b[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi) || []).length;
            };
            var beforeScreens = countScreens(current.content);
            var nextScreens = countScreens(content_1);
            var nextIsDocument = /<!doctype\s+html|<html\b|<head\b/i.test(content_1);
            if (beforeScreens >= 2 && nextScreens <= 1 && !nextIsDocument) {
                return res.status(400).json({
                    error: "已阻止用单页片段覆盖完整原型，请刷新页面后重试。现有原型未被修改。",
                });
            }
        }
        // 手写 PRD 可能没有“影响范围”章节。首次保存时按 PRD 页面标题
        // 建立稳定 scope_id 并固化到 scope_bindings，后续所有入口只读绑定表。
        // 已有绑定时不重新扫描标题，避免改名/排序时重建 ID。
        var bindingWrite_1 = null;
        if (req.params.type === "prd") {
            var bindingRow = (0, db_js_1.getDb)()
                .prepare("SELECT bindings_json as bindingsJson, revision\n             FROM scope_bindings WHERE project_id = ?")
                .get(req.params.projectId);
            var parsed = (0, scopeBindings_js_1.parseBindingsJson)((bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.bindingsJson) || "[]");
            var nextBindings = parsed.bindings;
            var nextNavOrder = parsed.navOrder;
            if (!parsed.bindings.length) {
                var requirementsDoc = (0, documents_js_1.getDocument)(req.params.projectId, "requirements");
                var prototypeDoc = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                var synced = (0, scopeBindings_js_1.syncScopeBindingsFromPrototype)((requirementsDoc === null || requirementsDoc === void 0 ? void 0 : requirementsDoc.content) || "", content_1, (prototypeDoc === null || prototypeDoc === void 0 ? void 0 : prototypeDoc.content) || "", parsed);
                if (synced.bindings.length) {
                    content_1 = (0, scopeBindings_js_1.stampPrdScopeIds)(content_1, synced.bindings);
                    nextBindings = synced.bindings;
                    nextNavOrder = synced.navOrder;
                }
            }
            else {
                // 影响范围先建、PRD 后写时也把同一 scope_id 写回章节；
                // 绑定表已有数据时只补标记，不重新创建或改写 scope_id。
                content_1 = (0, scopeBindings_js_1.stampPrdScopeIds)(content_1, parsed.bindings);
            }
            if (nextBindings.length) {
                nextNavOrder = (0, scopeBindings_js_1.reorderNavOrderFromPrd)(content_1, nextBindings, nextNavOrder);
                var bindingsJson = (0, scopeBindings_js_1.serializeBindingsJson)(nextBindings, nextNavOrder);
                if (bindingsJson !== ((bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.bindingsJson) || "")) {
                    bindingWrite_1 = {
                        bindingsJson: bindingsJson,
                        expectedRevision: (bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.revision) || 0,
                    };
                }
            }
        }
        var documentType_1 = req.params.type;
        var document_2 = (0, db_js_1.getDb)().transaction(function () {
            var _a;
            var saved = (0, documentMutation_js_1.commitLocalDocumentMutation)({
                projectId: req.params.projectId,
                userId: req.user.id,
                writes: [
                    {
                        type: documentType_1,
                        content: content_1,
                        expectedRevision: expectedRevision_1,
                    },
                ],
                binding: bindingWrite_1,
            }).documents[0];
            if (req.params.type === 'requirements' && ((_a = req.body) === null || _a === void 0 ? void 0 : _a.origin) === 'xiaop')
                (0, db_js_1.getDb)().prepare("INSERT OR REPLACE INTO document_origins(project_id,type,origin) VALUES(?,?,'xiaop')").run(req.params.projectId, 'requirements');
            return (0, documents_js_1.getDocument)(req.params.projectId, documentType_1) || saved;
        })();
        var label = req.params.type === "requirements"
            ? "需求分析"
            : req.params.type === "prd"
                ? "PRD"
                : "原型";
        (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "保存文档", label);
        res.json({ document: document_2 });
    }
    catch (err) {
        var msg = err instanceof Error ? err.message : "保存失败";
        var code = err && typeof err === "object" && "code" in err
            ? String(err.code || "")
            : "";
        var status_3 = code === "SQLITE_CORRUPT" || /数据库已损坏|malformed/i.test(msg)
            ? 503
            : 500;
        console.error("[documents] save failed", err);
        res.status(status_3).json({ error: msg });
    }
});
exports.projectsRouter.get("/:projectId/members", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var members = (0, db_js_1.getDb)()
        .prepare("SELECT u.id, u.username, u.display_name as displayName, pm.role, pm.created_at as joinedAt\n         FROM project_members pm\n         JOIN users u ON u.id = pm.user_id\n         WHERE pm.project_id = ?\n         ORDER BY pm.created_at ASC")
        .all(req.params.projectId);
    res.json({ members: members });
});
exports.projectsRouter.post("/:projectId/members", (0, auth_js_1.requireProjectRole)("owner"), function (req, res) {
    var _a, _b;
    var username = (0, phone_js_1.normalizeChinaMobile)(String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.username) || ""));
    var role = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.role) || "editor");
    if (!["owner", "editor", "viewer"].includes(role)) {
        return res.status(400).json({ error: "角色无效" });
    }
    if (!(0, phone_js_1.isChinaMobile)(username)) {
        return res.status(400).json({ error: "请输入正确的中国大陆手机号" });
    }
    var user = (0, db_js_1.getDb)()
        .prepare("SELECT id, username, display_name as displayName FROM users WHERE username = ?")
        .get(username);
    if (!user)
        return res.status(404).json({ error: "找不到该用户，请对方先注册" });
    var exists = (0, auth_js_1.getMemberRole)(req.params.projectId, user.id);
    if (exists)
        return res.status(409).json({ error: "该用户已在项目中" });
    var teamId = (0, teams_js_1.getProjectTeamId)(req.params.projectId);
    if (!teamId) {
        return res.status(400).json({ error: "项目未绑定团队" });
    }
    try {
        (0, teams_js_1.assertSameTeamUser)(teamId, user.id);
    }
    catch (e) {
        return res.status(400).json({
            error: e instanceof Error ? e.message : "对方不在当前团队",
        });
    }
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO project_members (project_id, user_id, role, created_at) VALUES (?, ?, ?, ?)")
        .run(req.params.projectId, user.id, role, (0, db_js_1.nowIso)());
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "邀请成员", "".concat(user.displayName, "\uFF08").concat(role, "\uFF09"));
    res.status(201).json({ member: __assign(__assign({}, user), { role: role }) });
});
exports.projectsRouter.patch("/:projectId/members/:userId", (0, auth_js_1.requireProjectRole)("owner"), function (req, res) {
    var _a;
    var role = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.role) || "");
    if (!["owner", "editor", "viewer"].includes(role)) {
        return res.status(400).json({ error: "角色无效" });
    }
    var result = (0, db_js_1.getDb)()
        .prepare("UPDATE project_members SET role = ? WHERE project_id = ? AND user_id = ?")
        .run(role, req.params.projectId, req.params.userId);
    if (result.changes === 0)
        return res.status(404).json({ error: "成员不存在" });
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "修改角色", "".concat(req.params.userId, " \u2192 ").concat(role));
    res.json({ ok: true });
});
exports.projectsRouter.delete("/:projectId/members/:userId", (0, auth_js_1.requireProjectRole)("owner"), function (req, res) {
    if (req.params.userId === req.user.id) {
        return res.status(400).json({ error: "不能移除自己，请先转让所有者" });
    }
    (0, db_js_1.getDb)()
        .prepare("DELETE FROM project_members WHERE project_id = ? AND user_id = ?")
        .run(req.params.projectId, req.params.userId);
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "移除成员", req.params.userId);
    res.json({ ok: true });
});
exports.projectsRouter.get("/:projectId/activities", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    res.json({ activities: (0, activity_js_1.listActivities)(req.params.projectId) });
});
exports.projectsRouter.post('/:projectId/xiaop-prototype', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) {
    var _a, _b, _c, _d;
    try {
        var projectId = req.params.projectId, html = (_a = req.body) === null || _a === void 0 ? void 0 : _a.content, requestId = (_b = req.body) === null || _b === void 0 ? void 0 : _b.requestId;
        if (typeof requestId !== 'string' || requestId.length > 100 || !requestId)
            return res.status(400).json({ error: '保存标识无效' });
        var invalid = (0, xiaopDraft_js_1.validateXiaopDraft)('prototype', html, 'component');
        if (invalid)
            return res.status(400).json({ error: invalid });
        var current = (0, documents_js_1.getDocument)(projectId, 'prototype');
        if (!current)
            return res.status(404).json({ error: '需求不存在' });
        var row = (0, db_js_1.getDb)().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId);
        var parsed = (0, scopeBindings_js_1.parseBindingsJson)((row === null || row === void 0 ? void 0 : row.bindings_json) || '[]');
        if (!parsed.bindings.length)
            parsed = (0, scopeBindings_js_1.syncScopeBindingsFromPrototype)(((_c = (0, documents_js_1.getDocument)(projectId, 'requirements')) === null || _c === void 0 ? void 0 : _c.content) || '', ((_d = (0, documents_js_1.getDocument)(projectId, 'prd')) === null || _d === void 0 ? void 0 : _d.content) || '', current.content, parsed);
        var packages = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)({ html: html, requirements: '', prd: '', bindings: [], navOrder: [] });
        if (!packages.length)
            return res.status(400).json({ error: '原型缺少可识别的页面，请先生成带有独立 screen 和 id 的原型' });
        var prefix_1 = 'xiaop-' + (0, node_crypto_1.createHash)('sha256').update(projectId + requestId + html).digest('hex').slice(0, 20);
        var existing = parsed.bindings.filter(function (b) { return b.scopeId.startsWith(prefix_1 + '-'); });
        if (existing.length === packages.length)
            return res.json({ scopes: existing.map(function (b) { return ({ id: b.scopeId, title: b.title }); }), alreadySaved: true });
        var content = current.content;
        var scopes = [];
        var _loop_1 = function (i, item) {
            var scopeId = prefix_1 + '-' + i, surfaceId = scopeId + '-screen';
            var title = item.title || String(req.body.name || '新原型'), n = 2;
            var original = title;
            while (parsed.bindings.some(function (b) { return b.title === title; }))
                title = original + '（' + n++ + '）';
            content = (0, prototypeLibraryApply_js_1.prepareLibraryInsertion)({ currentHtml: content, libraryHtml: item.html, sourceSurfaceId: item.surfaceId, sourceSurfaceIds: item.surfaceIds, targetSurfaceId: surfaceId, scopeId: scopeId, title: title, kind: item.kind, prototypeMode: 'ai' });
            parsed.bindings.push({ scopeId: scopeId, title: title, surfaceId: surfaceId, surfaceKind: item.kind, manual: true, source: 'manual', platform: item.platform, prototypeMode: 'ai', blocks: [] });
            parsed.navOrder.push(scopeId);
            scopes.push({ id: scopeId, title: title });
        };
        for (var _i = 0, _e = packages.entries(); _i < _e.length; _i++) {
            var _f = _e[_i], i = _f[0], item = _f[1];
            _loop_1(i, item);
        }
        var committed = (0, documentMutation_js_1.commitLocalDocumentMutation)({ projectId: projectId, userId: req.user.id, writes: [{ type: 'prototype', content: content, expectedRevision: current.revision }], binding: { bindingsJson: (0, scopeBindings_js_1.serializeBindingsJson)(parsed.bindings, parsed.navOrder), expectedRevision: (row === null || row === void 0 ? void 0 : row.revision) || 0 } });
        res.json({ scopes: scopes, revision: committed.documents[0].revision });
    }
    catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : '保存失败' });
    }
});
exports.projectsRouter.post('/:projectId/xiaop-prd', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) {
    var _a, _b, _c;
    try {
        var projectId = req.params.projectId, draft = (_a = req.body) === null || _a === void 0 ? void 0 : _a.content;
        var invalid = (0, xiaopDraft_js_1.validateXiaopDraft)('prd', draft);
        if (invalid)
            return res.status(400).json({ error: invalid });
        var current = (0, documents_js_1.getDocument)(projectId, 'prd');
        if (!current)
            return res.status(404).json({ error: '需求不存在' });
        if (current.revision !== req.body.revision)
            return res.status(409).json({ error: 'PRD 已更新，请重新选择后保存' });
        var titles = (0, impactScopes_js_1.validatePrdImpactScopeStructure)(draft).modules;
        var content = !(0, impactScopes_js_1.validatePrdImpactScopeStructure)(current.content).ok ? current.content.trim().replace(/^#\s+[^\n]+$/, '') + '\n\n' + draft : (0, prdMerge_js_1.mergePrdByScopeTitles)(current.content, draft, titles);
        var row = (0, db_js_1.getDb)().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId);
        var parsed = (0, scopeBindings_js_1.parseBindingsJson)((row === null || row === void 0 ? void 0 : row.bindings_json) || '[]');
        if (!parsed.bindings.length)
            parsed = (0, scopeBindings_js_1.syncScopeBindingsFromPrototype)(((_b = (0, documents_js_1.getDocument)(projectId, 'requirements')) === null || _b === void 0 ? void 0 : _b.content) || '', current.content, ((_c = (0, documents_js_1.getDocument)(projectId, 'prototype')) === null || _c === void 0 ? void 0 : _c.content) || '', parsed);
        var added = (0, scopeBindings_js_1.syncScopeBindingsFromPrototype)('', draft, '', { bindings: [], navOrder: [] });
        var _loop_2 = function (binding) {
            if (!parsed.bindings.some(function (b) { return b.title === binding.title || b.prdTitle === binding.title; })) {
                parsed.bindings.push(binding);
                parsed.navOrder.push(binding.scopeId);
            }
        };
        for (var _i = 0, _d = added.bindings; _i < _d.length; _i++) {
            var binding = _d[_i];
            _loop_2(binding);
        }
        content = (0, scopeBindings_js_1.stampPrdScopeIds)(content, parsed.bindings);
        if (content === current.content)
            return res.json({ scopes: titles.map(function (title) { return ({ title: title }); }), alreadySaved: true });
        var committed = (0, documentMutation_js_1.commitLocalDocumentMutation)({ projectId: projectId, userId: req.user.id, writes: [{ type: 'prd', content: content, expectedRevision: current.revision }], binding: { bindingsJson: (0, scopeBindings_js_1.serializeBindingsJson)(parsed.bindings, parsed.navOrder), expectedRevision: (row === null || row === void 0 ? void 0 : row.revision) || 0 } });
        res.json({ scopes: titles.map(function (title) { return ({ title: title }); }), revision: committed.documents[0].revision });
    }
    catch (e) {
        res.status(400).json({ error: e instanceof Error ? e.message : '保存 PRD 失败' });
    }
});
