"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nativeSkillUsesForUser = nativeSkillUsesForUser;
exports.saveNativeSkillUses = saveNativeSkillUses;
exports.assertNativeSkillUse = assertNativeSkillUse;
exports.nativeSkillTemplateForUse = nativeSkillTemplateForUse;
var nativeSkills_js_1 = require("./nativeSkills.js");
var db_js_1 = require("./db.js");
var nativeSkillUses_js_1 = require("../../shared/nativeSkillUses.js");
function nativeSkillUsesForUser(userId) {
    var rows = (0, db_js_1.getDb)().prepare('SELECT skill_id,usages_json FROM native_skill_uses WHERE user_id=?').all(userId);
    return new Map(rows.map(function (row) { try {
        return [row.skill_id, (0, nativeSkillUses_js_1.parseNativeSkillUses)(JSON.parse(row.usages_json))];
    }
    catch (_a) {
        return [row.skill_id, []];
    } }));
}
function saveNativeSkillUses(userId, skillId, input) {
    var usages = (0, nativeSkillUses_js_1.parseNativeSkillUses)(input), db = (0, db_js_1.getDb)();
    if (!/^local-skill:(codex|hermes|openclaw|harness):[a-f0-9]{24}$/.test(skillId))
        throw new Error('本机 Skill ID 无效');
    if (!usages.length)
        db.prepare('DELETE FROM native_skill_uses WHERE user_id=? AND skill_id=?').run(userId, skillId);
    else
        db.prepare('INSERT INTO native_skill_uses(user_id,skill_id,usages_json,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,skill_id) DO UPDATE SET usages_json=excluded.usages_json,updated_at=excluded.updated_at').run(userId, skillId, JSON.stringify(usages), new Date().toISOString());
    return usages;
}
function assertNativeSkillUse(userId, skillId, kind) {
    var _a;
    if (!userId || !((_a = nativeSkillUsesForUser(userId).get(skillId)) === null || _a === void 0 ? void 0 : _a.includes(kind)))
        throw new Error('此外部 Skill 未标记用于当前任务，请到设置 → Skill → 外部智能体 Skill 配置用途');
}
/** A combined prototype+PRD task keeps PM Design's default for a companion
 * document when the selected native Skill was not classified for that document. */
function nativeSkillTemplateForUse(userId, skillId, kind) {
    var _a;
    if (!(0, nativeSkills_js_1.isNativeSkillId)(skillId))
        return skillId;
    return ((_a = nativeSkillUsesForUser(userId).get(skillId)) === null || _a === void 0 ? void 0 : _a.includes(kind)) ? skillId : undefined;
}
