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
exports.drawingsRouter = void 0;
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var teams_js_1 = require("../teams.js");
var drawings_js_1 = require("../../../shared/drawings.js");
exports.drawingsRouter = (0, express_1.Router)();
exports.drawingsRouter.use(auth_js_1.authMiddleware);
exports.drawingsRouter.use(function (_req, _res, next) { (0, db_js_1.getDb)().exec("CREATE TABLE IF NOT EXISTS drawings(id TEXT PRIMARY KEY,team_id TEXT NOT NULL,created_by TEXT NOT NULL,name TEXT NOT NULL,kind TEXT NOT NULL,source TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS drawings_team_updated ON drawings(team_id,updated_at);"); next(); });
var fields = 'id,name,kind,source,revision,created_at AS createdAt,updated_at AS updatedAt';
exports.drawingsRouter.get('/', function (req, res) {
    var _a, _b;
    var db = (0, db_js_1.getDb)(), team = (0, teams_js_1.getActiveTeamId)(req.user.id), q = String(req.query.q || '').trim().slice(0, 100), kind = String(req.query.kind || '');
    var page = Math.max(1, Math.floor(Number(req.query.page) || 1)), size = 12;
    var where = "team_id=? AND (?='' OR instr(lower(name),lower(?))>0) AND (?='' OR kind=?)", args = [team, q, q, kind, kind];
    var total = (_a = db.prepare("SELECT count(*) AS n FROM drawings WHERE ".concat(where))).get.apply(_a, args).n;
    var stats = db.prepare('SELECT kind,count(*) AS count FROM drawings WHERE team_id=? GROUP BY kind').all(team);
    res.json({ items: (_b = db.prepare("SELECT ".concat(fields, " FROM drawings WHERE ").concat(where, " ORDER BY updated_at DESC,id DESC LIMIT ? OFFSET ?"))).all.apply(_b, __spreadArray(__spreadArray([], args, false), [size, (page - 1) * size], false)), total: total, stats: stats });
});
exports.drawingsRouter.post('/', function (req, res) {
    var _a, _b, _c, _d;
    try {
        var name_1 = (0, drawings_js_1.drawingName)((_a = req.body) === null || _a === void 0 ? void 0 : _a.name), kind = (0, drawings_js_1.drawingKind)((_b = req.body) === null || _b === void 0 ? void 0 : _b.kind), source = (0, drawings_js_1.validateDrawingSource)(kind, (_d = (_c = req.body) === null || _c === void 0 ? void 0 : _c.source) !== null && _d !== void 0 ? _d : (0, drawings_js_1.initialDrawing)(kind, name_1)), id = (0, nanoid_1.nanoid)(), at = (0, db_js_1.nowIso)();
        (0, db_js_1.getDb)().prepare('INSERT INTO drawings(id,team_id,created_by,name,kind,source,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id, (0, teams_js_1.getActiveTeamId)(req.user.id), req.user.id, name_1, kind, source, at, at);
        res.status(201).json({ item: (0, db_js_1.getDb)().prepare("SELECT ".concat(fields, " FROM drawings WHERE id=?")).get(id) });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
exports.drawingsRouter.patch('/:id', function (req, res) {
    var _a;
    var db = (0, db_js_1.getDb)(), team = (0, teams_js_1.getActiveTeamId)(req.user.id);
    var item = db.prepare('SELECT kind FROM drawings WHERE id=? AND team_id=?').get(req.params.id, team);
    if (!item)
        return res.status(404).json({ error: '图稿不存在或无权访问' });
    try {
        var revision = (_a = req.body) === null || _a === void 0 ? void 0 : _a.revision;
        if (!Number.isInteger(revision) || revision < 1)
            throw new Error('图稿版本无效');
        var name_2 = req.body.name === undefined ? null : (0, drawings_js_1.drawingName)(req.body.name), source = req.body.source === undefined ? null : (0, drawings_js_1.validateDrawingSource)(item.kind, req.body.source);
        if (name_2 === null && source === null)
            throw new Error('没有需要保存的修改');
        var result = db.prepare('UPDATE drawings SET name=COALESCE(?,name),source=COALESCE(?,source),revision=revision+1,updated_at=? WHERE id=? AND team_id=? AND revision=?').run(name_2, source, (0, db_js_1.nowIso)(), req.params.id, team, revision);
        if (!result.changes)
            return res.status(409).json({ error: '图稿已被更新，请重新打开后再修改' });
        res.json({ item: db.prepare("SELECT ".concat(fields, " FROM drawings WHERE id=? AND team_id=?")).get(req.params.id, team) });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
exports.drawingsRouter.delete('/:id', function (req, res) {
    var _a;
    var db = (0, db_js_1.getDb)(), team = (0, teams_js_1.getActiveTeamId)(req.user.id);
    if (!db.prepare('SELECT id FROM drawings WHERE id=? AND team_id=?').get(req.params.id, team))
        return res.status(404).json({ error: '图稿不存在或无权访问' });
    var result = db.prepare('DELETE FROM drawings WHERE id=? AND team_id=? AND revision=?').run(req.params.id, team, Number((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision) || 0);
    if (!result.changes)
        return res.status(409).json({ error: '图稿已被更新，请刷新后再删除' });
    res.json({ ok: true });
});
