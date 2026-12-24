"use strict";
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
exports.ensureUnifiedPrototypeSkills = ensureUnifiedPrototypeSkills;
var officialSkillPackages_js_1 = require("./officialSkillPackages.js");
var skillPackageFiles_js_1 = require("../../shared/skillPackageFiles.js");
var prototypePromptPolicy_js_1 = require("./prototypePromptPolicy.js");
var unifiedPrototypeSkill_js_1 = require("../../shared/unifiedPrototypeSkill.js");
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var skills_js_1 = require("./skills.js");
var prototypeStyles_js_1 = require("../../web/src/prototypeStyles.js");
var styleTokenSchema_js_1 = require("./styleTokenSchema.js");
/** One-time, non-destructive migration. Legacy styles remain readable for old clients. */
function ensureUnifiedPrototypeSkills(teamId, actor) {
    var db = (0, db_js_1.getDb)();
    var base = db.prepare("SELECT content FROM skill_templates WHERE team_id=? AND kind='prototype' AND is_builtin=0 ORDER BY is_default DESC,updated_at DESC LIMIT 1").get(teamId);
    var styles = __spreadArray(__spreadArray([], prototypeStyles_js_1.PROTOTYPE_STYLES.map(function (s) { return ({ key: s.id, name: s.name, description: s.summary, prompt: s.prompt }); }), true), db.prepare('SELECT id,name,summary,tokens_json,extra_code FROM style_templates WHERE team_id=?').all(teamId).map(function (s) {
        var tokens = {};
        try {
            tokens = JSON.parse(s.tokens_json || '{}');
        }
        catch (_a) { }
        return { key: 'user:' + s.id, name: s.name, description: s.summary, prompt: (0, styleTokenSchema_js_1.tokensToPrompt)(s.name, (0, styleTokenSchema_js_1.normalizeStyleTokens)(tokens), s.extra_code || '') };
    }), true);
    db.transaction(function () {
        for (var _i = 0, styles_1 = styles; _i < styles_1.length; _i++) {
            var style = styles_1[_i];
            if (db.prepare('SELECT skill_id FROM prototype_skill_style_migrations WHERE team_id=? AND legacy_style_key=?').get(teamId, style.key))
                continue;
            var id = (0, nanoid_1.nanoid)(), time = (0, db_js_1.nowIso)();
            var legacy = (0, unifiedPrototypeSkill_js_1.completePrototypeSkill)(style.name, (0, prototypePromptPolicy_js_1.prototypeSkillContent)((base === null || base === void 0 ? void 0 : base.content) || (0, skills_js_1.loadSkill)('prototype')), style.prompt);
            var files = (0, officialSkillPackages_js_1.officialSkillPackageForContent)('prototype', legacy);
            db.prepare("INSERT INTO skill_templates(id,project_id,team_id,kind,name,description,content,is_builtin,is_default,created_by,created_at,updated_at,package_files_json) VALUES(?,NULL,?,'prototype',?,?,?,0,0,?,?,?,?)").run(id, teamId, style.name, style.description || '由旧样式整合的完整原型 Skill', files ? (0, skillPackageFiles_js_1.compileSkillPackage)(files) : legacy, actor, time, time, JSON.stringify(files || {}));
            db.prepare('INSERT INTO prototype_skill_style_migrations(team_id,legacy_style_key,skill_id) VALUES(?,?,?)').run(teamId, style.key, id);
        }
        if (!db.prepare('SELECT 1 FROM prototype_skill_style_migrations WHERE team_id=? AND legacy_style_key=?').get(teamId, '__default_v1__')) {
            var official = (0, officialSkillPackages_js_1.officialSkillContentMatches)('prototype', (base === null || base === void 0 ? void 0 : base.content) || '');
            var admin = db.prepare('SELECT skill_id FROM prototype_skill_style_migrations WHERE team_id=? AND legacy_style_key=?').get(teamId, 'oms_admin');
            // Keep the current default when adding compatibility variants.
            db.prepare('INSERT INTO prototype_skill_style_migrations(team_id,legacy_style_key,skill_id) VALUES(?,?,?)').run(teamId, '__default_v1__', official && admin ? admin.skill_id : 'kept-existing');
        }
    })();
}
