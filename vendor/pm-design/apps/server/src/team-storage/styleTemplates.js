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
exports.registerStorageStyles = registerStorageStyles;
var styleModules_js_1 = require("../../../shared/styleModules.js");
var node_crypto_1 = require("node:crypto");
var styleTokenSchema_js_1 = require("../styleTokenSchema.js");
/** One independently paired database belongs to one team. All validated members share styles. */
function registerStorageStyles(app, db) {
    db.exec("CREATE TABLE IF NOT EXISTS style_templates(id TEXT PRIMARY KEY,name TEXT NOT NULL,summary TEXT NOT NULL,suited_for TEXT NOT NULL,tokens_json TEXT NOT NULL,extra_code TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1);");
    var base = '/api/style-templates';
    var fail = function (status, message) { throw Object.assign(new Error(message), { status: status }); };
    var get = function (id) { return db.prepare('SELECT * FROM style_templates WHERE id=?').get(id); };
    function mapped(row) { var tokens = (0, styleTokenSchema_js_1.normalizeStyleTokens)(JSON.parse(row.tokens_json)); return { id: row.id, name: row.name, summary: row.summary, suitedFor: row.suited_for, tokens: tokens, extraCode: row.extra_code, prompt: (0, styleTokenSchema_js_1.tokensToPrompt)(row.name, tokens, row.extra_code), createdAt: row.created_at, updatedAt: row.updated_at, revision: row.revision }; }
    function text(value, max) { if (typeof value !== 'string' || value.length > max)
        fail(400, '样式字段格式或长度无效'); return value.trim(); }
    function payload(input, previous) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j;
        if (!input || typeof input !== 'object' || Array.isArray(input))
            fail(400, '样式数据无效');
        var name = text((_b = (_a = input.name) !== null && _a !== void 0 ? _a : previous === null || previous === void 0 ? void 0 : previous.name) !== null && _b !== void 0 ? _b : '', 200);
        if (!name)
            fail(400, '请填写样式名称');
        var tokens = (0, styleTokenSchema_js_1.normalizeStyleTokens)((_c = input.tokens) !== null && _c !== void 0 ? _c : (previous ? JSON.parse(previous.tokens_json) : {}));
        if (Buffer.byteLength(JSON.stringify(tokens)) > 1024 * 1024)
            fail(400, '样式规则过大');
        return [name, text((_e = (_d = input.summary) !== null && _d !== void 0 ? _d : previous === null || previous === void 0 ? void 0 : previous.summary) !== null && _e !== void 0 ? _e : '', 20000), text((_g = (_f = input.suitedFor) !== null && _f !== void 0 ? _f : previous === null || previous === void 0 ? void 0 : previous.suited_for) !== null && _g !== void 0 ? _g : '', 20000), JSON.stringify(tokens), text((_j = (_h = input.extraCode) !== null && _h !== void 0 ? _h : previous === null || previous === void 0 ? void 0 : previous.extra_code) !== null && _j !== void 0 ? _j : '', 1024 * 1024)];
    }
    app.get(base + '/schema', function (_req, res) { return res.json({ sections: styleTokenSchema_js_1.STYLE_SECTIONS, mappingVersion: styleModules_js_1.STYLE_MAPPING_VERSION, modules: styleModules_js_1.STYLE_MODULES }); });
    app.get(base, function (_req, res) { return res.json({ templates: db.prepare('SELECT * FROM style_templates ORDER BY updated_at DESC,id').all().map(mapped) }); });
    app.get(base + '/:templateId', function (req, res) { var row = get(req.params.templateId); if (!row)
        fail(404, '样式模版不存在'); res.json({ template: mapped(row) }); });
    app.post(base, function (req, res) {
        var _a;
        var values = payload(req.body), id = (0, node_crypto_1.randomUUID)().replaceAll('-', ''), time = new Date().toISOString();
        (_a = db.prepare('INSERT INTO style_templates VALUES(?,?,?,?,?,?,?,?,1)')).run.apply(_a, __spreadArray(__spreadArray([id], values, false), [time, time], false));
        res.status(201).json({ template: mapped(get(id)) });
    });
    app.put(base + '/:templateId', function (req, res) {
        var _a;
        var row = get(req.params.templateId);
        if (!row)
            fail(404, '样式模版不存在');
        var values = payload(req.body, row);
        if (!Number.isSafeInteger(req.body.revision) || req.body.revision !== row.revision)
            fail(409, '样式已更新，请刷新后重试');
        var result = (_a = db.prepare('UPDATE style_templates SET name=?,summary=?,suited_for=?,tokens_json=?,extra_code=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?')).run.apply(_a, __spreadArray(__spreadArray([], values, false), [new Date().toISOString(), row.id, row.revision], false));
        if (!result.changes)
            fail(409, '样式已更新，请刷新后重试');
        res.json({ template: mapped(get(row.id)) });
    });
    app.delete(base + '/:templateId', function (req, res) { if (!db.prepare('DELETE FROM style_templates WHERE id=?').run(req.params.templateId).changes)
        fail(404, '样式模版不存在'); res.json({ ok: true }); });
}
