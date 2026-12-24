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
exports.SKILL_TEMPLATE_KINDS = void 0;
exports.normalizeSelectedSkillContent = normalizeSelectedSkillContent;
exports.seedBuiltinSkillTemplates = seedBuiltinSkillTemplates;
exports.ensureTeamSkillTemplates = ensureTeamSkillTemplates;
exports.ensureUserSkillTemplates = ensureUserSkillTemplates;
exports.ensureProjectSkillTemplates = ensureProjectSkillTemplates;
exports.listSkillTemplates = listSkillTemplates;
exports.getSkillTemplate = getSkillTemplate;
exports.resolveSkillContent = resolveSkillContent;
exports.createSkillTemplate = createSkillTemplate;
exports.updateSkillTemplate = updateSkillTemplate;
exports.deleteSkillTemplate = deleteSkillTemplate;
exports.duplicateSkillTemplate = duplicateSkillTemplate;
var prototypeScreenshotReconstruction_js_1 = require("../../shared/prototypeScreenshotReconstruction.js");
var prototypeFreeDesign_js_1 = require("../../shared/prototypeFreeDesign.js");
var officialSkillUpdates_js_1 = require("./officialSkillUpdates.js");
var legacySkillFileView_js_1 = require("../../shared/legacySkillFileView.js");
var skillPackageFiles_js_1 = require("../../shared/skillPackageFiles.js");
var unifiedPrototypeSkills_js_1 = require("./unifiedPrototypeSkills.js");
var nativeSkillUses_js_1 = require("./nativeSkillUses.js");
var nativeSkills_js_1 = require("./nativeSkills.js");
var nanoid_1 = require("nanoid");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var db_js_1 = require("./db.js");
var skills_js_1 = require("./skills.js");
var teams_js_1 = require("./teams.js");
exports.SKILL_TEMPLATE_KINDS = [
    "requirements",
    "prd",
    "prototype",
    "prd_review",
];
var KIND_LABELS = {
    requirements: "需求分析",
    prd: "PRD",
    prototype: "原型",
    prd_review: "需求评审",
};
/** Skill 保留分析逻辑和内容输出规则；系统保护层只兜底不可变协议。 */
function normalizeSelectedSkillContent(kind, content) {
    void kind;
    return String(content || "").trim();
}
function mapRow(r) {
    var row = __assign(__assign({ officialUpdate: (0, officialSkillUpdates_js_1.officialSkillUpdateInfo)(r), id: String(r.id), projectId: r.project_id != null ? String(r.project_id) : null, kind: r.kind, name: String(r.name), description: String(r.description || ""), content: String(r.content) }, (0, legacySkillFileView_js_1.editableSavedSkillPackage)(String(r.kind), r.package_files_json, String(r.content))), { isBuiltin: Number(r.is_builtin || 0), isDefault: Number(r.is_default || 0), createdBy: r.created_by != null ? String(r.created_by) : null, createdAt: String(r.created_at), updatedAt: String(r.updated_at) });
    return row;
}
/** 从 skills/*.md 读取默认内容（仅用于初始化用户模版，不共享给他人） */
function defaultSkillSeed(kind) { var packageFiles = (0, skills_js_1.loadSkillPackage)(kind); return { name: kind === 'prototype' ? 'PM Design 官方 Skill' : KIND_LABELS[kind], description: '官方 Skill，按文件维护规则与模板', content: (0, skillPackageFiles_js_1.compileSkillPackage)(packageFiles), packageFiles: packageFiles }; }
/**
 * 兼容旧数据：仍写入全局 builtin 行（不再展示给用户）。
 * 用户模版以 created_by + project_id IS NULL 为准。
 */
var officialCatalogMigrated = new WeakSet();
function seedBuiltinSkillTemplates() {
    var db = (0, db_js_1.getDb)();
    var t = (0, db_js_1.nowIso)();
    for (var _i = 0, SKILL_TEMPLATE_KINDS_1 = exports.SKILL_TEMPLATE_KINDS; _i < SKILL_TEMPLATE_KINDS_1.length; _i++) {
        var kind = SKILL_TEMPLATE_KINDS_1[_i];
        var id = "builtin-".concat(kind);
        var seed = defaultSkillSeed(kind);
        var exists = db
            .prepare("SELECT id FROM skill_templates WHERE id = ?")
            .get(id);
        if (exists) {
            db.prepare("UPDATE skill_templates SET content = ?, name = ?, updated_at = ?, package_files_json = ?\n         WHERE id = ? AND is_builtin = 1 AND created_by IS NULL").run(seed.content, seed.name, t, JSON.stringify(seed.packageFiles), id);
            continue;
        }
        db.prepare("INSERT INTO skill_templates\n       (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, package_files_json)\n       VALUES (?, NULL, ?, ?, ?, ?, 1, 0, NULL, ?, ?, ?)").run(id, kind, seed.name, "系统种子内容", seed.content, t, t, JSON.stringify(seed.packageFiles));
    }
    if (!officialCatalogMigrated.has(db)) {
        db.transaction(function () { return (0, officialSkillUpdates_js_1.migrateOfficialSkillCatalog)(db); })();
        officialCatalogMigrated.add(db);
    }
}
/**
 * 按团队初始化四种默认 Skill；用户新增的同类型 Skill 必须保留。
 */
function ensureTeamSkillTemplates(teamId, actorUserId) {
    var _a;
    if (!teamId)
        return;
    var db = (0, db_js_1.getDb)();
    (0, officialSkillUpdates_js_1.ensureOfficialSkillSchema)(db);
    seedBuiltinSkillTemplates();
    var t = (0, db_js_1.nowIso)();
    for (var _i = 0, SKILL_TEMPLATE_KINDS_2 = exports.SKILL_TEMPLATE_KINDS; _i < SKILL_TEMPLATE_KINDS_2.length; _i++) {
        var kind = SKILL_TEMPLATE_KINDS_2[_i];
        var seed = defaultSkillSeed(kind);
        var rows = db
            .prepare("SELECT id, project_id, is_default, updated_at, created_by\n         FROM skill_templates\n         WHERE team_id = ? AND is_builtin = 0 AND kind = ?\n         ORDER BY\n           CASE WHEN project_id IS NULL THEN 0 ELSE 1 END,\n           is_default DESC,\n           updated_at DESC")
            .all(teamId, kind);
        if (!rows.length) {
            var id = (0, nanoid_1.nanoid)();
            db.prepare("INSERT INTO skill_templates\n         (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id, package_files_json)\n         VALUES (?, NULL, ?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?)").run(id, kind, seed.name, seed.description, seed.content, actorUserId, t, t, teamId, JSON.stringify(seed.packageFiles));
            (0, officialSkillUpdates_js_1.markOfficialSkill)(db, id, 'official');
            continue;
        }
        var keepId = ((_a = rows.find(function (row) { return row.is_default === 1; })) === null || _a === void 0 ? void 0 : _a.id) || rows[0].id;
        db.prepare("UPDATE skill_templates SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE team_id = ? AND kind = ? AND is_builtin = 0").run(keepId, teamId, kind);
        db.prepare("UPDATE skill_templates\n       SET project_id = NULL,\n           is_default = 1,\n           team_id = ?,\n           name = CASE\n             WHEN name IS NULL OR trim(name) = '' THEN ?\n             WHEN trim(name) = '\u9700\u6C42\u6E05\u5355' THEN ?\n             ELSE name\n           END\n       WHERE id = ? AND is_builtin = 0").run(teamId, seed.name, seed.name, keepId);
    }
    (0, unifiedPrototypeSkills_js_1.ensureUnifiedPrototypeSkills)(teamId, actorUserId);
    db.transaction(function () { for (var _i = 0, _a = db.prepare("SELECT * FROM skill_templates WHERE team_id=? AND is_builtin=0").all(teamId); _i < _a.length; _i++) {
        var row = _a[_i];
        (0, officialSkillUpdates_js_1.migrateOfficialSkillRow)(db, row);
    } })();
}
/** 兼容：按用户当前活跃团队初始化 */
function ensureUserSkillTemplates(userId) {
    if (!userId)
        return;
    var teamId = (0, teams_js_1.getActiveTeamId)(userId);
    ensureTeamSkillTemplates(teamId, userId);
}
/** @deprecated 使用 ensureUserSkillTemplates(userId) */
function ensureProjectSkillTemplates(_projectId, userId) {
    if (userId)
        ensureUserSkillTemplates(userId);
    else
        seedBuiltinSkillTemplates();
}
/** 只返回当前团队的模版（不含全局内置） */
function listSkillTemplates(_projectId, userId, kind, teamId) {
    var _a;
    var tid = teamId || (0, teams_js_1.getActiveTeamId)(userId);
    ensureTeamSkillTemplates(tid, userId);
    var db = (0, db_js_1.getDb)();
    var sql = "\n    SELECT id, project_id, kind, name, description, content,\n           is_builtin, is_default, created_by, created_at, updated_at, package_files_json, official_state_json\n    FROM skill_templates\n    WHERE team_id = ? AND project_id IS NULL AND is_builtin = 0\n  ";
    var params = [tid];
    if (kind) {
        sql += " AND kind = ?";
        params.push(kind);
    }
    sql += " ORDER BY CASE kind\n    WHEN 'requirements' THEN 0\n    WHEN 'prd' THEN 1\n    WHEN 'prototype' THEN 2\n    WHEN 'prd_review' THEN 3\n    ELSE 4 END, updated_at DESC";
    var rows = (_a = db.prepare(sql)).all.apply(_a, params);
    return rows.map(mapRow);
}
function getSkillTemplate(_projectId, templateId, userId, teamId) {
    if (!userId)
        return null;
    (0, officialSkillUpdates_js_1.ensureOfficialSkillSchema)((0, db_js_1.getDb)());
    var tid = teamId || (0, teams_js_1.getActiveTeamId)(userId);
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, project_id, kind, name, description, content,\n              is_builtin, is_default, created_by, created_at, updated_at, package_files_json, official_state_json\n       FROM skill_templates\n       WHERE id = ? AND team_id = ? AND is_builtin = 0")
        .get(templateId, tid);
    return row ? mapRow(row) : null;
}
/** selectedSkill 只需提供有意义的分析方法或内容要求。 */
function skillContentUsable(kind, content) {
    var c = String(content || "").trim();
    void kind;
    return c.length >= 20;
}
function resolveSkillContent(_projectId, kind, templateId, userId, agent) {
    var _a;
    if (templateId === prototypeScreenshotReconstruction_js_1.SCREENSHOT_RECONSTRUCTION_ID) {
        if (kind !== "prototype")
            throw new Error("截图还原仅适用于原型");
        return prototypeScreenshotReconstruction_js_1.SCREENSHOT_RECONSTRUCTION_PROMPT;
    }
    if (templateId === prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_ID) {
        if (kind !== "prototype")
            throw new Error("自由设计仅适用于原型");
        return prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_PROMPT;
    }
    if ((0, nativeSkills_js_1.isNativeSkillId)(templateId)) {
        (0, nativeSkillUses_js_1.assertNativeSkillUse)(userId, templateId, kind);
        return (0, nativeSkills_js_1.readNativeSkill)(templateId, agent).content;
    }
    var builtin = function () { return normalizeSelectedSkillContent(kind, (0, skills_js_1.loadSkill)(kind)); };
    var bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
    if (bridge) {
        var templates = bridge.skillTemplates || [];
        var byId = templateId ? templates.find(function (t) { return t.id === templateId; }) : undefined;
        if (templateId && !byId)
            throw new Error("团队 Skill 不存在，不能使用个人模板");
        var selected = (byId === null || byId === void 0 ? void 0 : byId.kind) === kind ? byId : templates.find(function (t) { return t.kind === kind && t.isDefault === 1; }) || templates.find(function (t) { return t.kind === kind; });
        if (!((_a = selected === null || selected === void 0 ? void 0 : selected.content) === null || _a === void 0 ? void 0 : _a.trim()))
            throw new Error('团队 Skill 不存在或服务器版本过旧，请刷新 Skill 列表并更新团队部署包');
        return normalizeSelectedSkillContent(kind, selected.content);
    }
    if (!userId)
        return builtin();
    if (kind === "requirements" ||
        kind === "prd" ||
        kind === "prototype" ||
        kind === "prd_review") {
        var tid = (0, teams_js_1.getActiveTeamId)(userId);
        ensureTeamSkillTemplates(tid, userId);
        var db = (0, db_js_1.getDb)();
        var pick = function (content) {
            var c = String(content || "").trim();
            if (!c)
                return null;
            if (!skillContentUsable(kind, c)) {
                console.warn("[skill] team template unusable kind=".concat(kind, " chars=").concat(c.length, " \u2192 builtin SKILL.md"));
                return builtin();
            }
            return normalizeSelectedSkillContent(kind, c);
        };
        if (templateId) {
            var row = getSkillTemplate(undefined, templateId, userId, tid);
            if (!row)
                throw new Error('所选 Skill 已不存在，请刷新列表后重新选择');
            if (row.kind === kind) {
                if (!row.content.trim())
                    throw new Error('所选 Skill 内容为空，请完善后重试');
                return normalizeSelectedSkillContent(kind, row.content);
            }
        }
        var mine = db
            .prepare("SELECT content FROM skill_templates\n         WHERE kind = ? AND is_default = 1 AND team_id = ?\n           AND project_id IS NULL AND is_builtin = 0\n         LIMIT 1")
            .get(kind, tid);
        var fromMine = pick(mine === null || mine === void 0 ? void 0 : mine.content);
        if (fromMine)
            return fromMine;
        var any = db
            .prepare("SELECT content FROM skill_templates\n         WHERE kind = ? AND team_id = ?\n           AND project_id IS NULL AND is_builtin = 0\n         ORDER BY updated_at DESC\n         LIMIT 1")
            .get(kind, tid);
        var fromAny = pick(any === null || any === void 0 ? void 0 : any.content);
        if (fromAny)
            return fromAny;
    }
    return builtin();
}
function createSkillTemplate(_projectId, userId, input) {
    var packageFiles = input.packageFiles ? (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input.packageFiles) : undefined;
    var compiled = packageFiles ? (0, skillPackageFiles_js_1.compileSkillPackage)(packageFiles) : input.content;
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    ensureTeamSkillTemplates(tid, userId);
    var db = (0, db_js_1.getDb)();
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    db.prepare("INSERT INTO skill_templates\n     (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id, package_files_json)\n     VALUES (?, NULL, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)").run(id, input.kind, input.name.trim(), String(input.description || "").trim(), compiled.trim(), input.setDefault ? 1 : 0, userId, t, t, tid, JSON.stringify(packageFiles || {}));
    (0, officialSkillUpdates_js_1.markOfficialSkill)(db, id, 'imported');
    if (input.setDefault) {
        db.prepare("UPDATE skill_templates SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE team_id = ? AND kind = ? AND is_builtin = 0").run(id, tid, input.kind);
    }
    return getSkillTemplate(undefined, id, userId, tid);
}
function updateSkillTemplate(_projectId, templateId, userId, input) {
    var _a, _b, _c, _d, _e;
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var current = getSkillTemplate(undefined, templateId, userId, tid);
    if (!current)
        throw new Error("模版不存在");
    if (input.kind && input.kind !== current.kind) {
        throw new Error("模版类型不可更改");
    }
    var packageFiles = input.packageFiles ? (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input.packageFiles) : current.packageFilesDerived ? undefined : current.packageFiles;
    if (!input.packageFiles && packageFiles && input.content !== undefined) {
        packageFiles = (0, skillPackageFiles_js_1.validateSkillPackageFiles)(__assign(__assign({}, packageFiles), ((0, skillPackageFiles_js_1.recoverLegacySkillPackage)(input.content) || { 'SKILL.md': { encoding: 'utf8', content: input.content } })));
    }
    var compiled = packageFiles ? (0, skillPackageFiles_js_1.compileSkillPackage)(packageFiles) : input.content;
    var db = (0, db_js_1.getDb)();
    var t = (0, db_js_1.nowIso)();
    if (input.setDefault) {
        db.prepare("UPDATE skill_templates SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE team_id = ? AND kind = ? AND is_builtin = 0").run(templateId, tid, current.kind);
    }
    db.prepare("UPDATE skill_templates SET\n       name = COALESCE(?, name),\n       description = COALESCE(?, description),\n       content = COALESCE(?, content),\n       package_files_json = ?,\n       is_default = CASE WHEN ? THEN 1 ELSE is_default END,\n       updated_at = ?\n     WHERE id = ? AND team_id = ?").run((_b = (_a = input.name) === null || _a === void 0 ? void 0 : _a.trim()) !== null && _b !== void 0 ? _b : null, (_d = (_c = input.description) === null || _c === void 0 ? void 0 : _c.trim()) !== null && _d !== void 0 ? _d : null, (_e = compiled === null || compiled === void 0 ? void 0 : compiled.trim()) !== null && _e !== void 0 ? _e : null, JSON.stringify(packageFiles || {}), input.setDefault ? 1 : 0, t, templateId, tid);
    return getSkillTemplate(undefined, templateId, userId, tid);
}
function deleteSkillTemplate(_projectId, _templateId, _userId) {
    var tid = (0, teams_js_1.getActiveTeamId)(_userId);
    var current = getSkillTemplate(undefined, _templateId, _userId, tid);
    if (!current)
        throw new Error("Skill 不存在");
    var row = (0, db_js_1.getDb)().prepare("SELECT count(*) AS n FROM skill_templates WHERE team_id = ? AND kind = ? AND is_builtin = 0").get(tid, current.kind);
    if (Number(row.n) <= 1)
        throw new Error("每种类型至少保留一个默认 Skill");
    if (current.isDefault)
        throw new Error("默认 Skill 不能删除，请先切换默认 Skill");
    (0, db_js_1.getDb)().prepare("DELETE FROM skill_templates WHERE id = ? AND team_id = ? AND is_builtin = 0").run(_templateId, tid);
}
function duplicateSkillTemplate(_projectId, _userId, _templateId, _name) {
    var current = getSkillTemplate(undefined, _templateId, _userId);
    if (!current)
        throw new Error("Skill 不存在");
    return createSkillTemplate(undefined, _userId, {
        kind: current.kind,
        name: (_name === null || _name === void 0 ? void 0 : _name.trim()) || "".concat(current.name, " \u526F\u672C"),
        description: current.description,
        content: current.content,
        packageFiles: current.packageFilesDerived ? undefined : current.packageFiles,
        setDefault: false,
    });
}
