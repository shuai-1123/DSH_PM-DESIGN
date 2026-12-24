"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listStyleTemplates = listStyleTemplates;
exports.getStyleTemplate = getStyleTemplate;
exports.createStyleTemplate = createStyleTemplate;
exports.updateStyleTemplate = updateStyleTemplate;
exports.deleteStyleTemplate = deleteStyleTemplate;
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var styleTokenSchema_js_1 = require("./styleTokenSchema.js");
var teams_js_1 = require("./teams.js");
function mapRow(row) {
    var tokens = (0, styleTokenSchema_js_1.normalizeStyleTokens)({});
    try {
        tokens = (0, styleTokenSchema_js_1.normalizeStyleTokens)(JSON.parse(row.tokens_json || "{}"));
    }
    catch (_a) {
        tokens = (0, styleTokenSchema_js_1.normalizeStyleTokens)({});
    }
    var extraCode = row.extra_code || "";
    return {
        id: row.id,
        name: row.name,
        summary: row.summary || "",
        suitedFor: row.suited_for || "",
        tokens: tokens,
        extraCode: extraCode,
        prompt: (0, styleTokenSchema_js_1.tokensToPrompt)(row.name, tokens, extraCode),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
function listStyleTemplates(userId) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT id, name, summary, suited_for, tokens_json, extra_code, created_at, updated_at\n       FROM style_templates\n       WHERE team_id = ?\n       ORDER BY updated_at DESC")
        .all(tid);
    return rows.map(mapRow);
}
function getStyleTemplate(userId, id) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, name, summary, suited_for, tokens_json, extra_code, created_at, updated_at\n       FROM style_templates\n       WHERE id = ? AND team_id = ?")
        .get(id, tid);
    return row ? mapRow(row) : null;
}
function createStyleTemplate(userId, input) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var name = input.name.trim();
    if (!name)
        throw new Error("请填写样式名称");
    var tokens = (0, styleTokenSchema_js_1.normalizeStyleTokens)(input.tokens);
    var extraCode = String(input.extraCode || "");
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO style_templates\n        (id, created_by, name, summary, suited_for, tokens_json, extra_code, created_at, updated_at, team_id)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, userId, name, String(input.summary || "").trim(), String(input.suitedFor || "").trim(), JSON.stringify(tokens), extraCode, t, t, tid);
    var created = getStyleTemplate(userId, id);
    if (!created)
        throw new Error("创建失败");
    return created;
}
function updateStyleTemplate(userId, id, input) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var existing = getStyleTemplate(userId, id);
    if (!existing)
        throw new Error("样式模版不存在");
    var name = input.name != null ? String(input.name).trim() : existing.name;
    if (!name)
        throw new Error("请填写样式名称");
    var tokens = input.tokens != null
        ? (0, styleTokenSchema_js_1.normalizeStyleTokens)(input.tokens)
        : existing.tokens;
    var summary = input.summary != null
        ? String(input.summary).trim()
        : existing.summary;
    var suitedFor = input.suitedFor != null
        ? String(input.suitedFor).trim()
        : existing.suitedFor;
    var extraCode = input.extraCode != null ? String(input.extraCode) : existing.extraCode;
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("UPDATE style_templates\n       SET name = ?, summary = ?, suited_for = ?, tokens_json = ?, extra_code = ?, updated_at = ?\n       WHERE id = ? AND team_id = ?")
        .run(name, summary, suitedFor, JSON.stringify(tokens), extraCode, t, id, tid);
    var updated = getStyleTemplate(userId, id);
    if (!updated)
        throw new Error("更新失败");
    return updated;
}
function deleteStyleTemplate(userId, id) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var r = (0, db_js_1.getDb)()
        .prepare("DELETE FROM style_templates WHERE id = ? AND team_id = ?")
        .run(id, tid);
    return r.changes > 0;
}
