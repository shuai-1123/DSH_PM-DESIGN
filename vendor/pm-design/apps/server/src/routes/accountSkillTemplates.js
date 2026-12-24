"use strict";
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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.accountSkillTemplatesRouter = void 0;
var generationTimeout_js_1 = require("../generationTimeout.js");
var skillPermissions_js_1 = require("../skillPermissions.js");
var officialSkillUpdates_js_1 = require("../officialSkillUpdates.js");
var db_js_1 = require("../db.js");
var workflowSkillImport_js_1 = require("../workflowSkillImport.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var dbBackup_js_1 = require("../dbBackup.js");
var skillTemplates_js_1 = require("../skillTemplates.js");
var systemSkillContracts_js_1 = require("../systemSkillContracts.js");
var runner_js_1 = require("../agents/runner.js");
var settings_js_1 = require("../agents/settings.js");
var skills_js_1 = require("../skills.js");
var externalSkills_js_1 = require("../externalSkills.js");
/** 账号级 Skill（无需先有项目） */
exports.accountSkillTemplatesRouter = (0, express_1.Router)();
exports.accountSkillTemplatesRouter.use(auth_js_1.authMiddleware);
exports.accountSkillTemplatesRouter.get('/official', function (req, res) { try {
    res.set('Cache-Control', 'no-store');
    res.json({ skill: (0, officialSkillUpdates_js_1.latestOfficialSkill)(String(req.query.kind || '')) });
}
catch (_a) {
    res.status(400).json({ error: 'Skill 类型无效' });
} });
exports.accountSkillTemplatesRouter.post('/official/:kind/copy', skillPermissions_js_1.requireSkillEditor, function (req, res) { var _a; try {
    var seed_1 = (0, officialSkillUpdates_js_1.latestOfficialSkill)(req.params.kind);
    if (((_a = req.body) === null || _a === void 0 ? void 0 : _a.version) !== seed_1.version)
        return void res.status(409).json({ error: '官方 Skill 已更新，请重新打开对比' });
    var template = (0, db_js_1.getDb)().transaction(function () { var t = (0, skillTemplates_js_1.createSkillTemplate)(undefined, req.user.id, { kind: seed_1.kind, name: seed_1.name + '（官方新版）', description: '由用户另存的官方版本', content: seed_1.content, packageFiles: seed_1.packageFiles }); (0, officialSkillUpdates_js_1.markOfficialSkill)((0, db_js_1.getDb)(), t.id, 'official'); return (0, skillTemplates_js_1.getSkillTemplate)(undefined, t.id, req.user.id); })();
    (0, dbBackup_js_1.backupDatabase)('official-skill-copy');
    res.status(201).json({ template: template });
}
catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '另存失败' });
} });
exports.accountSkillTemplatesRouter.post('/:templateId/official-rollback', skillPermissions_js_1.requireSkillEditor, function (req, res) { try {
    var t_1 = (0, skillTemplates_js_1.getSkillTemplate)(undefined, req.params.templateId, req.user.id);
    if (!t_1)
        return void res.status(404).json({ error: 'Skill 不存在' });
    (0, db_js_1.getDb)().transaction(function () { var _a; var row = (0, db_js_1.getDb)().prepare('SELECT * FROM skill_templates WHERE id=?').get(t_1.id); (0, officialSkillUpdates_js_1.rollbackOfficialSkill)((0, db_js_1.getDb)(), row, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.digest) || '')); })();
    (0, dbBackup_js_1.backupDatabase)('official-skill-rollback');
    res.json({ template: (0, skillTemplates_js_1.getSkillTemplate)(undefined, t_1.id, req.user.id) });
}
catch (e) {
    res.status((e === null || e === void 0 ? void 0 : e.status) || 400).json({ error: e instanceof Error ? e.message : '恢复失败' });
} });
// Generation needs only the selected default ID, never the Skill source.
exports.accountSkillTemplatesRouter.get("/selection", function (req, res) {
    var kind = String(req.query.kind || "");
    if (!["requirements", "prd", "prototype", "prd_review"].includes(kind)) {
        return res.status(400).json({ error: "kind 无效" });
    }
    var templates = (0, skillTemplates_js_1.listSkillTemplates)(undefined, req.user.id, kind);
    var selected = templates.find(function (t) { return t.isDefault === 1; }) || templates[0];
    res.set("Cache-Control", "no-store");
    res.json({ templateId: (selected === null || selected === void 0 ? void 0 : selected.id) || "" });
});
exports.accountSkillTemplatesRouter.get("/options", function (req, res) {
    var kind = String(req.query.kind || "");
    if (!["requirements", "prd", "prototype", "prd_review"].includes(kind))
        return res.status(400).json({ error: "kind 无效" });
    var templates = (0, skillTemplates_js_1.listSkillTemplates)(undefined, req.user.id, kind);
    res.set("Cache-Control", "no-store");
    res.json({ templates: templates.map(function (_a) {
            var id = _a.id, name = _a.name, description = _a.description, isDefault = _a.isDefault, isBuiltin = _a.isBuiltin;
            return ({ id: id, name: name, description: description, isDefault: isDefault, isBuiltin: isBuiltin });
        }) });
});
// Read-only execution source for authenticated generators; writes remain admin-only.
exports.accountSkillTemplatesRouter.get('/execution', function (req, res) {
    var kind = String(req.query.kind || ''), id = String(req.query.templateId || '');
    if (!['requirements', 'prd', 'prototype', 'prd_review'].includes(kind) || !id)
        return void res.status(400).json({ error: '缺少有效 kind 或 templateId' });
    var template = (0, skillTemplates_js_1.getSkillTemplate)(undefined, id, req.user.id);
    if (!template || template.kind !== kind)
        return void res.status(404).json({ error: '所选 Skill 不存在或用途不匹配，请重新选择' });
    res.set('Cache-Control', 'no-store');
    res.json({ skill: { id: template.id, name: template.name, kind: kind, content: template.content, packageFiles: template.packageFiles }, systemContract: (0, systemSkillContracts_js_1.getSystemSkillContract)(kind) });
});
var requireSkillTestEditor = function (req, res, next) { if (req.cloudDataBase) {
    next();
    return;
} return (0, skillPermissions_js_1.requireSkillEditor)(req, res, next); };
exports.accountSkillTemplatesRouter.get("/system-rules", requireSkillTestEditor, function (_req, res) {
    res.json({ rules: ["requirements", "prd", "prototype", "prd_review"].map(function (kind) { return ({ kind: kind, content: (0, systemSkillContracts_js_1.getSystemSkillContract)(kind) }); }) });
});
/**
 * 使用尚未保存的 Skill 草稿跑一次真实生成。该接口只返回流式结果，绝不写入
 * documents / snapshots，方便管理员先验证输出再决定是否保存 Skill。
 */
exports.accountSkillTemplatesRouter.post("/test", requireSkillTestEditor, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var kind, skillContent, input, agent, model, related, brief, full, send, _a, _b, _c, event_1, e_1_1, err_1;
    var _d, e_1, _e, _f;
    var _g, _h, _j, _k, _l, _m;
    return __generator(this, function (_o) {
        switch (_o.label) {
            case 0:
                kind = String(((_g = req.body) === null || _g === void 0 ? void 0 : _g.kind) || "");
                skillContent = String(((_h = req.body) === null || _h === void 0 ? void 0 : _h.skillContent) || "").trim();
                input = String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.input) || "").trim();
                agent = String(((_k = req.body) === null || _k === void 0 ? void 0 : _k.agent) || (0, settings_js_1.loadAgentSettings)().defaultAgent || "demo");
                model = String(((_l = req.body) === null || _l === void 0 ? void 0 : _l.model) || "").trim();
                if (!["requirements", "prd", "prototype", "prd_review"].includes(kind)) {
                    return [2 /*return*/, res.status(400).json({ error: "kind 无效" })];
                }
                if (!skillContent)
                    return [2 /*return*/, res.status(400).json({ error: "Skill 内容不能为空" })];
                if (!input)
                    return [2 /*return*/, res.status(400).json({ error: "请填写测试输入" })];
                if (!["hermes", "deepseek", "kimi", "glm", "qwen", "codex", "cursor", "harness", "openclaw", "demo"].includes(agent)) {
                    return [2 /*return*/, res.status(400).json({ error: "不支持的 Agent" })];
                }
                related = {};
                brief = input;
                if (kind === "prd") {
                    related.requirements = input;
                    brief = "请根据测试需求生成 PRD";
                }
                else if (kind === "prototype") {
                    related.prd = input;
                    brief = "请根据测试 PRD 生成交互原型";
                }
                else if (kind === "prd_review") {
                    related.prd = input;
                    brief = "请评审这份测试 PRD";
                }
                full = (0, skills_js_1.composePrompt)(kind, brief, undefined, undefined, skillContent, related, req.user.id).full;
                res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
                res.setHeader("Cache-Control", "no-cache, no-transform");
                res.setHeader("Connection", "keep-alive");
                (_m = res.flushHeaders) === null || _m === void 0 ? void 0 : _m.call(res);
                send = function (payload) {
                    if (!res.writableEnded)
                        res.write("data: ".concat(JSON.stringify(payload), "\n\n"));
                };
                _o.label = 1;
            case 1:
                _o.trys.push([1, 14, 15, 16]);
                _o.label = 2;
            case 2:
                _o.trys.push([2, 7, 8, 13]);
                _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({
                    agent: agent,
                    model: model || undefined,
                    kind: kind,
                    prompt: full,
                    brief: brief,
                    related: related,
                    timeoutMs: generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS,
                }));
                _o.label = 3;
            case 3: return [4 /*yield*/, _b.next()];
            case 4:
                if (!(_c = _o.sent(), _d = _c.done, !_d)) return [3 /*break*/, 6];
                _f = _c.value;
                _a = false;
                event_1 = _f;
                send(event_1);
                _o.label = 5;
            case 5:
                _a = true;
                return [3 /*break*/, 3];
            case 6: return [3 /*break*/, 13];
            case 7:
                e_1_1 = _o.sent();
                e_1 = { error: e_1_1 };
                return [3 /*break*/, 13];
            case 8:
                _o.trys.push([8, , 11, 12]);
                if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 10];
                return [4 /*yield*/, _e.call(_b)];
            case 9:
                _o.sent();
                _o.label = 10;
            case 10: return [3 /*break*/, 12];
            case 11:
                if (e_1) throw e_1.error;
                return [7 /*endfinally*/];
            case 12: return [7 /*endfinally*/];
            case 13: return [3 /*break*/, 16];
            case 14:
                err_1 = _o.sent();
                send({ type: "error", message: err_1 instanceof Error ? err_1.message : "Skill 测试失败" });
                return [3 /*break*/, 16];
            case 15:
                if (!res.writableEnded)
                    res.end();
                return [7 /*endfinally*/];
            case 16: return [2 /*return*/];
        }
    });
}); });
exports.accountSkillTemplatesRouter.get("/external", function (req, res) {
    res.json({ skills: (0, externalSkills_js_1.listExternalSkills)(req.user.id) });
});
exports.accountSkillTemplatesRouter.get("/external/:skillId", function (req, res) {
    var skill = (0, externalSkills_js_1.getExternalSkill)(req.user.id, req.params.skillId);
    if (!skill)
        return res.status(404).json({ error: "外部 Skill 不存在" });
    res.json({ skill: skill });
});
exports.accountSkillTemplatesRouter.post("/external", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    var _a, _b, _c, _d;
    try {
        var skill = (0, externalSkills_js_1.createExternalSkill)(req.user.id, {
            name: String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || ""),
            description: String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) || ""),
            entryContent: String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.entryContent) || ""),
            packageFiles: (_d = req.body) === null || _d === void 0 ? void 0 : _d.packageFiles,
        });
        (0, dbBackup_js_1.backupDatabase)("external-skill-create");
        res.status(201).json({ skill: skill });
    }
    catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : "新增失败" });
    }
});
exports.accountSkillTemplatesRouter.post("/external/import", skillPermissions_js_1.requireSkillEditor, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var skill, err_2;
    var _a;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                _b.trys.push([0, 2, , 3]);
                return [4 /*yield*/, (0, externalSkills_js_1.importExternalSkillFromGithub)(req.user.id, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.repository) || ""))];
            case 1:
                skill = _b.sent();
                (0, dbBackup_js_1.backupDatabase)("external-skill-import");
                res.status(201).json({ skill: skill });
                return [3 /*break*/, 3];
            case 2:
                err_2 = _b.sent();
                res.status(400).json({ error: err_2 instanceof Error ? err_2.message : "导入失败" });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.accountSkillTemplatesRouter.post("/external/import-zip", skillPermissions_js_1.requireSkillEditor, express_1.default.raw({ type: "application/zip", limit: "12mb" }), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var fileName, skill, err_3;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                fileName = decodeURIComponent(String(req.header("x-skill-file-name") || "skill.zip"));
                return [4 /*yield*/, (0, externalSkills_js_1.importExternalSkillFromZip)(req.user.id, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), fileName)];
            case 1:
                skill = _a.sent();
                (0, dbBackup_js_1.backupDatabase)("external-skill-import-zip");
                res.status(201).json({ skill: skill });
                return [3 /*break*/, 3];
            case 2:
                err_3 = _a.sent();
                res.status(400).json({ error: err_3 instanceof Error ? err_3.message : "压缩包导入失败" });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.accountSkillTemplatesRouter.put("/external/:skillId", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    var _a, _b, _c, _d;
    try {
        var skill = (0, externalSkills_js_1.updateExternalSkill)(req.user.id, req.params.skillId, {
            name: ((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) != null ? String(req.body.name) : undefined,
            description: ((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) != null ? String(req.body.description) : undefined,
            packageFiles: (_c = req.body) === null || _c === void 0 ? void 0 : _c.packageFiles,
            entryContent: ((_d = req.body) === null || _d === void 0 ? void 0 : _d.entryContent) != null ? String(req.body.entryContent) : undefined,
        });
        (0, dbBackup_js_1.backupDatabase)("external-skill-update");
        res.json({ skill: skill });
    }
    catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : "更新失败" });
    }
});
exports.accountSkillTemplatesRouter.delete("/external/:skillId", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    try {
        (0, externalSkills_js_1.deleteExternalSkill)(req.user.id, req.params.skillId);
        (0, dbBackup_js_1.backupDatabase)("external-skill-delete");
        res.json({ ok: true });
    }
    catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : "删除失败" });
    }
});
// 已登录成员可查看团队的四类 Skill；只有管理员可以执行下方写操作。
exports.accountSkillTemplatesRouter.get("/", function (req, res) {
    var kind = req.query.kind
        ? String(req.query.kind)
        : undefined;
    if (kind && kind !== "requirements" && kind !== "prd" && kind !== "prototype" && kind !== "prd_review") {
        return res.status(400).json({ error: "kind 无效" });
    }
    var templates = (0, skillTemplates_js_1.listSkillTemplates)(undefined, req.user.id, kind);
    res.json({ templates: templates });
});
// 显式导入创建同类型的可选 Skill，不覆盖现有或默认 Skill。
exports.accountSkillTemplatesRouter.post("/import", skillPermissions_js_1.requireSkillEditor, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var input, template, err_4;
    var _a;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                _b.trys.push([0, 2, , 3]);
                return [4 /*yield*/, (0, workflowSkillImport_js_1.readWorkflowSkillImport)((_a = req.body) === null || _a === void 0 ? void 0 : _a.kind, req.body || {})];
            case 1:
                input = _b.sent();
                template = (0, skillTemplates_js_1.createSkillTemplate)(undefined, req.user.id, input);
                (0, dbBackup_js_1.backupDatabase)("workflow-skill-import");
                res.status(201).json({ template: template });
                return [3 /*break*/, 3];
            case 2:
                err_4 = _b.sent();
                res.status(400).json({ error: err_4 instanceof Error ? err_4.message : "导入失败" });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.accountSkillTemplatesRouter.post("/import-zip", skillPermissions_js_1.requireSkillEditor, express_1.default.raw({ type: "application/zip", limit: "12mb" }), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var input, template, err_5;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, (0, workflowSkillImport_js_1.readWorkflowSkillImport)(req.query.kind, { fileName: decodeURIComponent(String(req.header("x-skill-file-name") || "skill.zip")) }, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0))];
            case 1:
                input = _a.sent();
                template = (0, skillTemplates_js_1.createSkillTemplate)(undefined, req.user.id, input);
                (0, dbBackup_js_1.backupDatabase)("workflow-skill-import");
                res.status(201).json({ template: template });
                return [3 /*break*/, 3];
            case 2:
                err_5 = _a.sent();
                res.status(400).json({ error: err_5 instanceof Error ? err_5.message : "导入失败" });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.accountSkillTemplatesRouter.get("/:templateId", function (req, res) {
    var template = (0, skillTemplates_js_1.getSkillTemplate)(undefined, req.params.templateId, req.user.id);
    if (!template)
        return res.status(404).json({ error: "模版不存在" });
    res.json({ template: template });
});
exports.accountSkillTemplatesRouter.post("/", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    void req;
    res.status(403).json({ error: "四类系统 Skill 不允许新增，请在外部扩展 Skill 中新增或导入" });
});
exports.accountSkillTemplatesRouter.put("/:templateId", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    var _a, _b, _c, _d, _e, _f;
    try {
        var template = (0, skillTemplates_js_1.updateSkillTemplate)(undefined, req.params.templateId, req.user.id, {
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
        (0, dbBackup_js_1.backupDatabase)("skill-update");
        res.json({ template: template });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "更新失败",
        });
    }
});
exports.accountSkillTemplatesRouter.post("/:templateId/duplicate", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    void req;
    res.status(403).json({ error: "四类系统 Skill 不允许复制新增" });
});
exports.accountSkillTemplatesRouter.delete("/:templateId", skillPermissions_js_1.requireSkillEditor, function (req, res) {
    try {
        (0, skillTemplates_js_1.deleteSkillTemplate)(undefined, req.params.templateId, req.user.id);
        res.json({ ok: true });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "删除失败",
        });
    }
});
