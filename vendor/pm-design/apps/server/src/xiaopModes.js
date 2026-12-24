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
exports.MODE_KINDS = void 0;
exports.modeOptions = modeOptions;
exports.createModeSkill = createModeSkill;
exports.resolveMode = resolveMode;
var prototypeFreeDesign_js_1 = require("../../shared/prototypeFreeDesign.js");
var nativeSkills_js_1 = require("./nativeSkills.js");
var nativeSkillUses_js_1 = require("./nativeSkillUses.js");
var prototypePromptPolicy_js_1 = require("./prototypePromptPolicy.js");
var xiaopData_js_1 = require("./xiaopData.js");
var db_js_1 = require("./db.js");
var nanoid_1 = require("nanoid");
var skills_js_1 = require("./skills.js");
var skillTemplates_js_1 = require("./skillTemplates.js");
var styleTemplates_js_1 = require("./styleTemplates.js");
var prototypeStyles_js_1 = require("../../web/src/prototypeStyles.js");
exports.MODE_KINDS = { analysis: 'requirements', prototype: 'prototype', document: 'prd', review: 'prd_review' };
function table() { (0, db_js_1.getDb)().exec('CREATE TABLE IF NOT EXISTS xiaop_skills(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,kind TEXT NOT NULL,name TEXT NOT NULL,content TEXT NOT NULL,created_at TEXT NOT NULL)'); }
function modeOptions(userId, cloudStyles, cloudSkills) {
    var _a;
    table();
    var personal = (0, db_js_1.getDb)().prepare('SELECT id,kind,name FROM xiaop_skills WHERE user_id=? ORDER BY created_at DESC').all(userId);
    var skills = Object.entries(exports.MODE_KINDS).flatMap(function (_a) {
        var mode = _a[0], kind = _a[1];
        var templates = (cloudSkills ? cloudSkills.filter(function (s) { return s.kind === kind; }) : (0, skillTemplates_js_1.listSkillTemplates)(undefined, userId, kind)).filter(function (t) { return !t.isBuiltin; });
        var own = (cloudSkills ? [] : personal).filter(function (t) { return t.kind === kind; });
        return __spreadArray(__spreadArray(__spreadArray([], templates.map(function (t) { return ({ id: 'template:' + t.id, mode: mode, kind: kind, name: t.name, builtin: false }); }), true), own.map(function (t) { return (__assign(__assign({}, t), { id: 'personal:' + t.id, mode: mode, builtin: false })); }), true), (!templates.length && !own.length ? [{ id: 'system', mode: mode, kind: kind, name: '系统内置 Skill', builtin: true }] : []), true);
    });
    var uses = (0, nativeSkillUses_js_1.nativeSkillUsesForUser)(userId);
    for (var _i = 0, _b = (0, nativeSkills_js_1.listNativeSkills)(); _i < _b.length; _i++) {
        var native = _b[_i];
        var _loop_1 = function (mode, kind) {
            if ((_a = uses.get(native.id)) === null || _a === void 0 ? void 0 : _a.some(function (use) { return use === kind; }))
                skills.push({ id: native.id, mode: mode, kind: kind, name: native.name, builtin: false, source: native.source });
        };
        for (var _c = 0, _d = Object.entries(exports.MODE_KINDS); _c < _d.length; _c++) {
            var _e = _d[_c], mode = _e[0], kind = _e[1];
            _loop_1(mode, kind);
        }
    }
    skills.push({ id: prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_ID, mode: 'prototype', kind: 'prototype', name: prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_NAME, builtin: true });
    var styles = __spreadArray(__spreadArray([], prototypeStyles_js_1.PROTOTYPE_STYLES.map(function (s) { var _a; return ({ id: s.id, name: s.name, platform: ((_a = s.tokens.base) === null || _a === void 0 ? void 0 : _a.platform) || 'web', builtin: true }); }), true), (cloudStyles !== null && cloudStyles !== void 0 ? cloudStyles : (0, styleTemplates_js_1.listStyleTemplates)(userId)).map(function (s) { var _a; return ({ id: 'user:' + s.id, name: s.name, platform: ((_a = s.tokens.base) === null || _a === void 0 ? void 0 : _a.platform) || 'web', builtin: false }); }), true);
    skills.push({ id: 'system', mode: 'data', kind: 'data_analysis', name: 'PM Design 数据分析', builtin: true });
    skills.push({ id: 'system', mode: 'news', kind: 'news', name: '文章新闻简报', builtin: true });
    return { skills: skills, styles: styles };
}
function createModeSkill(userId, mode, name, content) {
    var kind = exports.MODE_KINDS[mode];
    if (!kind || kind === 'prototype' || typeof name !== 'string' || !name.trim() || name.length > 100 || typeof content !== 'string' || !content.trim() || content.length > 50000)
        throw new Error('请填写有效的模式、Skill 名称和规则（最多 50000 字）');
    table();
    var id = (0, nanoid_1.nanoid)();
    (0, db_js_1.getDb)().prepare('INSERT INTO xiaop_skills VALUES(?,?,?,?,?,?)').run(id, userId, kind, name.trim(), content.trim(), (0, db_js_1.nowIso)());
    return { id: 'personal:' + id, name: name.trim(), mode: mode, kind: kind, builtin: false };
}
function resolveMode(userId, selection, cloudStyles, cloudSkills) {
    var _a;
    if (!selection || selection.mode === 'chat')
        return null;
    if (selection.mode === 'data') {
        if (selection.skillId && selection.skillId !== 'system')
            throw new Error('数据分析 Skill 无效');
        return { kind: 'data_analysis', content: xiaopData_js_1.DATA_ANALYSIS_SKILL };
    }
    var kind = exports.MODE_KINDS[selection.mode];
    if (!kind)
        throw new Error('请选择有效模式');
    if (selection.skillId === prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_ID) {
        if (kind !== 'prototype')
            throw new Error('自由设计仅适用于原型');
        return { kind: kind, content: prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_PROMPT };
    }
    var cloudDefault = (cloudSkills === null || cloudSkills === void 0 ? void 0 : cloudSkills.find(function (t) { return t.kind === kind && t.isDefault === 1; })) || (cloudSkills === null || cloudSkills === void 0 ? void 0 : cloudSkills.find(function (t) { return t.kind === kind; }));
    if (cloudSkills && !cloudDefault && !(0, nativeSkills_js_1.isNativeSkillId)(String(selection.skillId || '')))
        throw new Error('团队 Skill 缺失，请更新团队部署包');
    var available = modeOptions(userId, cloudStyles, cloudSkills).skills.filter(function (s) { return s.mode === selection.mode; });
    var content = (cloudDefault === null || cloudDefault === void 0 ? void 0 : cloudDefault.content) || ((_a = (0, skillTemplates_js_1.listSkillTemplates)(undefined, userId, kind).find(function (t) { return t.isDefault; })) === null || _a === void 0 ? void 0 : _a.content) || (0, skills_js_1.loadSkill)(kind);
    var id = String(selection.skillId || 'system');
    if (id === 'system' && !selection.styleId) {
        if (available.length > 1)
            throw new Error('当前有多个 Skill，请选择本次生成使用的 Skill');
        if (available.length === 1)
            id = available[0].id;
    }
    if (id !== 'system') {
        if ((0, nativeSkills_js_1.isNativeSkillId)(id)) {
            (0, nativeSkillUses_js_1.assertNativeSkillUse)(userId, id, kind);
            content = (0, nativeSkills_js_1.readNativeSkill)(id).content;
        }
        else if (id.startsWith('template:')) {
            var row = cloudSkills ? cloudSkills.find(function (t) { return t.id === id.slice(9); }) : (0, skillTemplates_js_1.getSkillTemplate)(undefined, id.slice(9), userId);
            if (!row || row.kind !== kind)
                throw new Error('Skill 不存在或与模式不匹配');
            content = row.content;
        }
        else if (id.startsWith('personal:')) {
            if (cloudSkills)
                throw new Error('团队版不能使用个人 Skill');
            table();
            var row = (0, db_js_1.getDb)().prepare('SELECT content FROM xiaop_skills WHERE id=? AND user_id=? AND kind=?').get(id.slice(9), userId, kind);
            if (!row)
                throw new Error('Skill 不存在或与模式不匹配');
            content = row.content;
        }
        else
            throw new Error('Skill 无效');
    }
    if (kind === 'prototype')
        content = (0, prototypePromptPolicy_js_1.prototypeSkillContent)(content);
    var style = '';
    if (kind === 'prototype' && selection.styleId) {
        var styleId_1 = String(selection.styleId || '');
        var chosen = styleId_1.startsWith('user:') ? (cloudStyles ? cloudStyles.find(function (s) { return s.id === styleId_1.slice(5); }) : (0, styleTemplates_js_1.getStyleTemplate)(userId, styleId_1.slice(5))) : prototypeStyles_js_1.PROTOTYPE_STYLES.find(function (s) { return s.id === styleId_1; });
        if (!chosen)
            throw new Error('请先选择原型样式');
        style = '\n【本次选择的样式规则】\n' + chosen.prompt + '\n【样式规则结束】只继承视觉与组件规则，示例菜单、字段、业务名称不是需求，不得据此增加业务范围。';
    }
    return { kind: kind, content: content + style };
}
