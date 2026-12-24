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
exports.GenerationJobs = void 0;
exports.generationJobScope = generationJobScope;
exports.registerGenerationJobRoutes = registerGenerationJobRoutes;
var db_js_1 = require("./db.js");
var auth_js_1 = require("./auth.js");
var controllers = new Map();
var GenerationJobs = /** @class */ (function () {
    function GenerationJobs(db) {
        this.db = db;
        db.exec("CREATE TABLE IF NOT EXISTS generation_jobs(id TEXT PRIMARY KEY,owner TEXT NOT NULL,project TEXT NOT NULL,workspace TEXT NOT NULL,kind TEXT NOT NULL,status TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,sequence INTEGER NOT NULL DEFAULT 0);CREATE TABLE IF NOT EXISTS generation_job_events(job_id TEXT NOT NULL,sequence INTEGER NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(job_id,sequence));");
    }
    GenerationJobs.prototype.create = function (id, scope, kind, controller) { this.db.prepare('INSERT INTO generation_jobs VALUES(?,?,?,?,?,?,?,?,0)').run(id, scope.owner, scope.project, scope.workspace, kind, 'running', Date.now(), Date.now()); controllers.set(id, controller); };
    GenerationJobs.prototype.get = function (id, scope) { return this.db.prepare('SELECT id,kind,status,sequence,created_at AS createdAt,updated_at AS updatedAt FROM generation_jobs WHERE id=? AND owner=? AND project=? AND workspace=?').get(id, scope.owner, scope.project, scope.workspace); };
    GenerationJobs.prototype.append = function (id, event) {
        var _this = this;
        if (event.type === 'delta')
            return event;
        return this.db.transaction(function () {
            var _a;
            var row = _this.db.prepare('SELECT sequence,status FROM generation_jobs WHERE id=?').get(id);
            if (!row)
                return event;
            var sequence = row.sequence + 1, payload = __assign(__assign({}, event), { jobId: id, sequence: sequence });
            if (event.type === 'artifact')
                _this.db.prepare("DELETE FROM generation_job_events WHERE job_id=? AND json_extract(payload,'$.type')='artifact'").run(id);
            _this.db.prepare('INSERT INTO generation_job_events VALUES(?,?,?)').run(id, sequence, JSON.stringify(payload));
            var status = event.type === 'saved' ? 'succeeded' : event.type === 'error' ? (((_a = controllers.get(id)) === null || _a === void 0 ? void 0 : _a.signal.aborted) ? 'cancelled' : 'failed') : row.status;
            _this.db.prepare('UPDATE generation_jobs SET sequence=?,status=?,updated_at=? WHERE id=?').run(sequence, status, Date.now(), id);
            return payload;
        })();
    };
    GenerationJobs.prototype.events = function (id, after) {
        if (after === void 0) { after = 0; }
        return this.db.prepare('SELECT payload FROM generation_job_events WHERE job_id=? AND sequence>? ORDER BY sequence LIMIT 100').all(id, after).map(function (r) { return JSON.parse(r.payload); });
    };
    GenerationJobs.prototype.finish = function (id) { var row = this.db.prepare('SELECT status FROM generation_jobs WHERE id=?').get(id); if ((row === null || row === void 0 ? void 0 : row.status) === 'running')
        this.append(id, { type: 'error', message: '任务结束但未收到保存确认，请检查草稿后重试' }); controllers.delete(id); };
    GenerationJobs.prototype.recover = function (id) { var row = this.db.prepare('SELECT status FROM generation_jobs WHERE id=?').get(id); if ((row === null || row === void 0 ? void 0 : row.status) === 'running' && !controllers.has(id))
        this.append(id, { type: 'error', code: 'GENERATION_INTERRUPTED', message: '服务已重启，任务中断；已生成的草稿和页面检查点仍保留，请核对后重试' }); };
    GenerationJobs.prototype.cancel = function (id) { var row = this.db.prepare('SELECT status FROM generation_jobs WHERE id=?').get(id); if ((row === null || row === void 0 ? void 0 : row.status) !== 'running')
        return false; var controller = controllers.get(id); if (!controller) {
        this.recover(id);
        return false;
    } controller.abort(new DOMException('用户取消生成', 'AbortError')); return true; };
    return GenerationJobs;
}());
exports.GenerationJobs = GenerationJobs;
function generationJobScope(req) { return { owner: req.user.id, project: req.params.projectId, workspace: req.cloudDataBase || 'local' }; }
function registerGenerationJobRoutes(router) {
    router.get('/jobs/:jobId', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) { var jobs = new GenerationJobs((0, db_js_1.getDb)()), scope = generationJobScope(req); if (!jobs.get(req.params.jobId, scope))
        return res.status(404).json({ error: '任务不存在' }); jobs.recover(req.params.jobId); var after = Math.max(0, Number(req.query.after) || 0); res.setHeader('Cache-Control', 'no-store'); return res.json({ job: jobs.get(req.params.jobId, scope), events: jobs.events(req.params.jobId, after) }); });
    router.post('/jobs/:jobId/cancel', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) { var jobs = new GenerationJobs((0, db_js_1.getDb)()); if (!jobs.get(req.params.jobId, generationJobScope(req)))
        return res.status(404).json({ error: '任务不存在' }); return res.json({ cancelled: jobs.cancel(req.params.jobId) }); });
}
