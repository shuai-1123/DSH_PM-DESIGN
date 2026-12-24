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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requirementPoolRouter = void 0;
exports.createRequirementPoolItem = createRequirementPoolItem;
var requirementPoolScreenshots_js_1 = require("../../../shared/requirementPoolScreenshots.js");
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var teams_js_1 = require("../teams.js");
var documents_js_1 = require("../documents.js");
var chatThreads_js_1 = require("../chatThreads.js");
var userFlowForms_js_1 = require("../userFlowForms.js");
var initialProjectScope_js_1 = require("../initialProjectScope.js");
var activity_js_1 = require("../activity.js");
var config_js_1 = require("../config.js");
var requirementPool_js_1 = require("../../../shared/requirementPool.js");
exports.requirementPoolRouter = (0, express_1.Router)();
exports.requirementPoolRouter.use(auth_js_1.authMiddleware);
function table() {
    (0, db_js_1.getDb)().exec("CREATE TABLE IF NOT EXISTS requirement_pool (\n id TEXT PRIMARY KEY,team_id TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,\n requester TEXT NOT NULL,requestedAt TEXT NOT NULL,priority TEXT NOT NULL,plannedAt TEXT NOT NULL,\n sourceUrl TEXT NOT NULL,status TEXT NOT NULL,projectId TEXT REFERENCES projects(id) ON DELETE SET NULL,\n revision INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,created_at TEXT NOT NULL);\n CREATE INDEX IF NOT EXISTS idx_requirement_pool_team ON requirement_pool(team_id);");
    if (!(0, db_js_1.getDb)().prepare('PRAGMA table_info(requirement_pool)').all().some(function (c) { return c.name === 'screenshots'; }))
        (0, db_js_1.getDb)().exec("ALTER TABLE requirement_pool ADD COLUMN screenshots TEXT NOT NULL DEFAULT '[]'");
    if (!(0, db_js_1.getDb)().prepare('PRAGMA table_info(requirement_pool)').all().some(function (c) { return c.name === 'work_logs'; }))
        (0, db_js_1.getDb)().exec("ALTER TABLE requirement_pool ADD COLUMN work_logs TEXT NOT NULL DEFAULT '[]'");
}
function screenshotJson(value) {
    var images = (0, requirementPoolScreenshots_js_1.validatePoolScreenshots)(value);
    for (var _i = 0, images_1 = images; _i < images_1.length; _i++) {
        var image = images_1[_i];
        var _a = image.dataUrl.split(','), header = _a[0], base64 = _a[1], bytes = Buffer.from(base64, 'base64');
        var valid = header.includes('image/png') ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) : header.includes('image/jpeg') ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
        if (!valid)
            throw new Error('截图内容与图片格式不匹配');
    }
    return JSON.stringify(images);
}
exports.requirementPoolRouter.use(function (_req, _res, next) { table(); next(); });
exports.requirementPoolRouter.get('/', function (req, res) {
    var items = (0, db_js_1.getDb)().prepare("SELECT r.work_logs,r.id,r.name,r.description,r.requester,r.requestedAt,r.priority,r.plannedAt,r.sourceUrl,r.status,r.projectId,r.revision,json_array_length(r.screenshots) AS screenshotCount,r.created_at AS createdAt,(SELECT project_kind FROM projects p WHERE p.id=r.projectId) AS projectKind,EXISTS(SELECT 1 FROM documents d WHERE d.project_id=r.projectId AND d.type='prototype' AND length(trim(d.content))>0) AS hasPrototype,EXISTS(SELECT 1 FROM project_members m WHERE m.project_id=r.projectId AND m.user_id=?) AS canOpenProject FROM requirement_pool r WHERE team_id=? ORDER BY requestedAt DESC,id DESC").all(req.user.id, (0, teams_js_1.getActiveTeamId)(req.user.id));
    var sources = new Map();
    if ((0, db_js_1.getDb)().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='requirement_collection_items'").get()) {
        for (var _i = 0, _a = (0, db_js_1.getDb)().prepare('SELECT pool_id,id FROM requirement_collection_items WHERE user_id=? AND pool_id IS NOT NULL ORDER BY created_at DESC').all(req.user.id); _i < _a.length; _i++) {
            var source = _a[_i];
            if (!sources.has(source.pool_id))
                sources.set(source.pool_id, source.id);
        }
    }
    res.json({ items: items.map(function (row) { var _a = row, work_logs = _a.work_logs, item = __rest(_a, ["work_logs"]); return __assign(__assign({}, item), { collectionSourceId: sources.get(String(item.id)) || null, workLogs: JSON.parse(String(work_logs)) }); }) });
});
exports.requirementPoolRouter.get('/:id/screenshots', function (req, res) {
    var item = (0, db_js_1.getDb)().prepare('SELECT screenshots,revision FROM requirement_pool WHERE id=? AND team_id=?').get(req.params.id, (0, teams_js_1.getActiveTeamId)(req.user.id));
    if (!item)
        return res.status(404).json({ error: '需求池记录不存在' });
    res.set('Cache-Control', 'no-store').json({ screenshots: JSON.parse(item.screenshots), revision: item.revision });
});
function createRequirementPoolItem(userId, raw) {
    var _a, _b;
    table();
    var v = (0, requirementPool_js_1.validatePoolInput)(raw), screenshots = screenshotJson((_a = raw === null || raw === void 0 ? void 0 : raw.screenshots) !== null && _a !== void 0 ? _a : []), id = (0, nanoid_1.nanoid)();
    (0, db_js_1.getDb)().prepare("INSERT INTO requirement_pool(id,team_id,name,description,requester,requestedAt,priority,plannedAt,sourceUrl,status,created_by,created_at,screenshots,work_logs) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(id, (0, teams_js_1.getActiveTeamId)(userId), v.name, v.description, v.requester, v.requestedAt, v.priority, v.plannedAt, v.sourceUrl, v.status, userId, (0, db_js_1.nowIso)(), screenshots, JSON.stringify((_b = v.workLogs) !== null && _b !== void 0 ? _b : []));
    return id;
}
exports.requirementPoolRouter.post('/', function (req, res) {
    var _a, _b;
    try {
        var v = (0, requirementPool_js_1.validatePoolInput)(req.body), screenshots = screenshotJson((_a = req.body.screenshots) !== null && _a !== void 0 ? _a : []), id = (0, nanoid_1.nanoid)();
        (0, db_js_1.getDb)().prepare("INSERT INTO requirement_pool(id,team_id,name,description,requester,requestedAt,priority,plannedAt,sourceUrl,status,created_by,created_at,screenshots,work_logs) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(id, (0, teams_js_1.getActiveTeamId)(req.user.id), v.name, v.description, v.requester, v.requestedAt, v.priority, v.plannedAt, v.sourceUrl, v.status, req.user.id, (0, db_js_1.nowIso)(), screenshots, JSON.stringify((_b = v.workLogs) !== null && _b !== void 0 ? _b : []));
        res.status(201).json({ id: id });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
exports.requirementPoolRouter.put('/:id', function (req, res) {
    try {
        var v = (0, requirementPool_js_1.validatePoolInput)(req.body);
        var screenshots = req.body.screenshots === undefined ? null : screenshotJson(req.body.screenshots);
        var result = (0, db_js_1.getDb)().prepare("UPDATE requirement_pool SET name=?,description=?,requester=?,requestedAt=?,priority=?,plannedAt=?,sourceUrl=?,status=?,screenshots=COALESCE(?,screenshots),work_logs=COALESCE(?,work_logs),revision=revision+1 WHERE id=? AND team_id=? AND revision=?").run(v.name, v.description, v.requester, v.requestedAt, v.priority, v.plannedAt, v.sourceUrl, v.status, screenshots, v.workLogs === undefined ? null : JSON.stringify(v.workLogs), req.params.id, (0, teams_js_1.getActiveTeamId)(req.user.id), Number(req.body.revision) || 0);
        if (!result.changes)
            return res.status(409).json({ error: '需求已更新或不存在，请刷新后重试' });
        res.json({ ok: true });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
exports.requirementPoolRouter.patch('/:id/priority', function (req, res) {
    var _a;
    var _b = (_a = req.body) !== null && _a !== void 0 ? _a : {}, priority = _b.priority, revision = _b.revision;
    if (!requirementPool_js_1.poolPriorities.includes(priority) || !Number.isInteger(revision) || revision < 1)
        return res.status(400).json({ error: '优先级或版本无效' });
    var result = (0, db_js_1.getDb)().prepare('UPDATE requirement_pool SET priority=?,revision=revision+1 WHERE id=? AND team_id=? AND revision=?').run(priority, req.params.id, (0, teams_js_1.getActiveTeamId)(req.user.id), revision);
    if (!result.changes)
        return res.status(409).json({ error: '需求已更新或不存在，请刷新后重试' });
    res.json({ priority: priority, revision: revision + 1 });
});
exports.requirementPoolRouter.patch('/:id/planned-at', function (req, res) {
    var _a;
    var _b = (_a = req.body) !== null && _a !== void 0 ? _a : {}, plannedAt = _b.plannedAt, revision = _b.revision;
    if (typeof plannedAt !== 'string' || (plannedAt !== '' && !Number.isFinite(Date.parse(plannedAt))) || !Number.isInteger(revision) || revision < 1)
        return res.status(400).json({ error: '计划时间或版本无效' });
    var normalized = plannedAt ? new Date(plannedAt).toISOString() : '';
    var result = (0, db_js_1.getDb)().prepare('UPDATE requirement_pool SET plannedAt=?,revision=revision+1 WHERE id=? AND team_id=? AND revision=?').run(normalized, req.params.id, (0, teams_js_1.getActiveTeamId)(req.user.id), revision);
    if (!result.changes)
        return res.status(409).json({ error: '需求已更新或不存在，请刷新后重试' });
    res.json({ plannedAt: normalized, revision: revision + 1 });
});
exports.requirementPoolRouter.patch('/:id/status', function (req, res) {
    var _a;
    var _b = (_a = req.body) !== null && _a !== void 0 ? _a : {}, status = _b.status, revision = _b.revision;
    if (!requirementPool_js_1.poolStatuses.includes(status) || !Number.isInteger(revision) || revision < 1)
        return res.status(400).json({ error: '需求状态或版本无效' });
    var result = (0, db_js_1.getDb)().prepare('UPDATE requirement_pool SET status=?,revision=revision+1 WHERE id=? AND team_id=? AND revision=?').run(status, req.params.id, (0, teams_js_1.getActiveTeamId)(req.user.id), revision);
    if (!result.changes)
        return res.status(409).json({ error: '需求已更新或不存在，请刷新后重试' });
    res.json({ status: status, revision: revision + 1 });
});
exports.requirementPoolRouter.delete('/:id', function (req, res) {
    var _a;
    var result = (0, db_js_1.getDb)().prepare('DELETE FROM requirement_pool WHERE id=? AND team_id=? AND revision=?').run(req.params.id, (0, teams_js_1.getActiveTeamId)(req.user.id), Number((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision) || 0);
    if (!result.changes)
        return res.status(409).json({ error: '需求已更新或不存在，请刷新后重试' });
    res.json({ ok: true });
});
exports.requirementPoolRouter.post('/:id/create-project', function (req, res) {
    var db = (0, db_js_1.getDb)(), userId = req.user.id, teamId = (0, teams_js_1.getActiveTeamId)(userId);
    try {
        var result = db.transaction(function () {
            var _a, _b, _c, _d, _e, _f, _g;
            var item = db.prepare('SELECT * FROM requirement_pool WHERE id=? AND team_id=?').get(req.params.id, teamId);
            if (!item)
                throw new Error('需求池记录不存在');
            if (item.projectId) {
                var member = (0, auth_js_1.getMemberRole)(item.projectId, userId);
                if (!member)
                    throw new Error('需求已创建，请联系需求成员获取访问权限');
                var project = db.prepare("SELECT name,project_kind AS projectKind,EXISTS(SELECT 1 FROM documents d WHERE d.project_id=projects.id AND d.type='prototype' AND length(trim(d.content))>0) AS hasPrototype FROM projects WHERE id=?").get(item.projectId);
                return __assign({ id: item.projectId, created: false }, project);
            }
            if (item.revision !== ((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision))
                throw new Error('需求已更新，请刷新后创建');
            var projectKind = (_c = (_b = req.body) === null || _b === void 0 ? void 0 : _b.projectKind) !== null && _c !== void 0 ? _c : 'project';
            if (!['project', 'mini'].includes(projectKind))
                throw new Error('需求类型无效');
            var name = (_e = (_d = req.body) === null || _d === void 0 ? void 0 : _d.name) !== null && _e !== void 0 ? _e : item.name, description = (_g = (_f = req.body) === null || _f === void 0 ? void 0 : _f.description) !== null && _g !== void 0 ? _g : item.description;
            if (typeof name !== 'string' || !name.trim() || name.length > 200)
                throw new Error('请填写有效需求名称');
            if (typeof description !== 'string' || description.length > 20000 || (projectKind === 'project' && !description.trim()))
                throw new Error('请填写有效需求描述');
            var id = (0, nanoid_1.nanoid)(), t = (0, db_js_1.nowIso)();
            db.prepare("INSERT INTO projects(id,name,description,created_by,created_at,updated_at,project_kind,team_id) VALUES(?,?,?,?,?,?,?,?)").run(id, name.trim(), description.trim(), userId, t, t, projectKind, teamId);
            db.prepare("INSERT INTO project_members(project_id,user_id,role,created_at) VALUES(?,?,'owner',?)").run(id, userId, t);
            if (projectKind === 'project')
                (0, chatThreads_js_1.ensureProjectChatThread)({ projectId: id, createdBy: userId }, db);
            if (projectKind === 'mini')
                (0, initialProjectScope_js_1.seedMiniProjectScope)(id, name, db);
            (0, documents_js_1.ensureProjectDocuments)(id, userId, { projectKind: projectKind });
            (0, userFlowForms_js_1.seedProjectFormsFromUser)(id, userId);
            (0, activity_js_1.addActivity)(id, userId, '创建项目', "\u4ECE\u9700\u6C42\u6C60\u521B\u5EFA\uFF1A".concat(item.name));
            db.prepare("UPDATE requirement_pool SET projectId=?,revision=revision+1 WHERE id=? AND team_id=?").run(id, item.id, teamId);
            return { id: id, created: true, name: name.trim(), projectKind: projectKind };
        })();
        node_fs_1.default.mkdirSync(node_path_1.default.join(config_js_1.PROJECTS_DIR, result.id), { recursive: true });
        res.status(result.created ? 201 : 200).json(result);
    }
    catch (e) {
        res.status(409).json({ error: e.message });
    }
});
