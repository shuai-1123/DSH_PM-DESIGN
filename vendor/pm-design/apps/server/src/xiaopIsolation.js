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
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireXiaopContext = exports.isolationStore = exports.fingerprint = exports.XiaopIsolationStore = void 0;
exports.identifier = identifier;
exports.isolationOwner = isolationOwner;
exports.completeXiaopRequest = completeXiaopRequest;
var better_sqlite3_1 = require("better-sqlite3");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
var generationTimeout_js_1 = require("./generationTimeout.js");
var config_js_1 = require("./config.js");
var XiaopIsolationStore = /** @class */ (function () {
    function XiaopIsolationStore(file) {
        var _this = this;
        node_fs_1.default.mkdirSync(node_path_1.default.dirname(file), { recursive: true, mode: 448 });
        this.db = new better_sqlite3_1.default(file);
        node_fs_1.default.chmodSync(file, 384);
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('busy_timeout = 5000');
        this.db.exec("CREATE TABLE IF NOT EXISTS conversations(id TEXT PRIMARY KEY,owner TEXT NOT NULL,client_id TEXT NOT NULL,deleted INTEGER NOT NULL DEFAULT 0,UNIQUE(owner,client_id));\n   CREATE TABLE IF NOT EXISTS runs(owner TEXT NOT NULL,id TEXT NOT NULL,conversation TEXT NOT NULL,fingerprint TEXT NOT NULL,state TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(owner,id));\n   CREATE TABLE IF NOT EXISTS stream_runs(owner TEXT NOT NULL,run TEXT NOT NULL,conversation TEXT NOT NULL,metadata TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(owner,run));\n   CREATE TABLE IF NOT EXISTS stream_events(sequence INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT NOT NULL,run TEXT NOT NULL,event TEXT NOT NULL);\n   CREATE INDEX IF NOT EXISTS stream_events_run ON stream_events(owner,run,sequence);\n   CREATE TABLE IF NOT EXISTS writes(owner TEXT NOT NULL,run TEXT NOT NULL,key TEXT NOT NULL,state TEXT NOT NULL,result TEXT,PRIMARY KEY(owner,run,key));");
        if (!this.db.pragma('table_info(runs)').some(function (c) { return c.name === 'worker_pid'; }))
            this.db.exec('ALTER TABLE runs ADD COLUMN worker_pid INTEGER');
        this.db.transaction(function () { var cutoff = Date.now() - 7 * 86400000; _this.db.prepare('DELETE FROM stream_events WHERE (owner,run) IN (SELECT owner,id FROM runs WHERE expires<?)').run(cutoff); _this.db.prepare('DELETE FROM stream_runs WHERE (owner,run) IN (SELECT owner,id FROM runs WHERE expires<?)').run(cutoff); _this.db.prepare('DELETE FROM writes WHERE (owner,run) IN (SELECT owner,id FROM runs WHERE expires<?)').run(cutoff); _this.db.prepare('DELETE FROM runs WHERE expires<?').run(cutoff); })();
    }
    XiaopIsolationStore.prototype.register = function (owner, clientId) {
        this.db.prepare('INSERT OR IGNORE INTO conversations(id,owner,client_id) VALUES(?,?,?)').run((0, node_crypto_1.randomUUID)(), owner, identifier(clientId));
        var row = this.db.prepare('SELECT id,deleted FROM conversations WHERE owner=? AND client_id=?').get(owner, clientId);
        if (row.deleted)
            throw new Error('会话已删除，请新建对话');
        return row.id;
    };
    XiaopIsolationStore.prototype.assertOwner = function (owner, id) { if (!this.db.prepare('SELECT id FROM conversations WHERE id=? AND owner=? AND deleted=0').get(identifier(id), owner))
        throw new Error('会话不存在或不属于当前账号'); };
    XiaopIsolationStore.prototype.remove = function (owner, id) {
        var _this = this;
        this.db.transaction(function () { _this.assertOwner(owner, id); if (_this.db.prepare("SELECT id FROM runs WHERE owner=? AND conversation=? AND state='running' AND expires>?").get(owner, id, Date.now()))
            throw new Error('会话正在执行，请停止并等待结束后删除'); _this.db.prepare('UPDATE conversations SET deleted=1 WHERE id=? AND owner=?').run(id, owner); _this.db.prepare('DELETE FROM stream_events WHERE owner=? AND run IN (SELECT id FROM runs WHERE owner=? AND conversation=?)').run(owner, owner, id); _this.db.prepare('DELETE FROM stream_runs WHERE owner=? AND conversation=?').run(owner, id); _this.db.prepare('DELETE FROM writes WHERE owner=? AND run IN (SELECT id FROM runs WHERE owner=? AND conversation=?)').run(owner, owner, id); _this.db.prepare('DELETE FROM runs WHERE owner=? AND conversation=?').run(owner, id); }).immediate();
    };
    XiaopIsolationStore.prototype.recoverDeadWorkers = function () {
        var workers = this.db.prepare("SELECT DISTINCT worker_pid FROM runs WHERE state='running' AND worker_pid IS NOT NULL").all();
        for (var _i = 0, workers_1 = workers; _i < workers_1.length; _i++) {
            var pid = workers_1[_i].worker_pid;
            try {
                process.kill(pid, 0);
            }
            catch (e) {
                if (e.code === 'ESRCH')
                    this.db.prepare("UPDATE runs SET state='finished' WHERE state='running' AND worker_pid=?").run(pid);
            }
        }
    };
    XiaopIsolationStore.prototype.begin = function (owner, conversation, id, fingerprint) {
        var _this = this;
        this.recoverDeadWorkers();
        identifier(id);
        this.db.transaction(function () {
            _this.assertOwner(owner, conversation);
            if (_this.db.prepare('SELECT id FROM runs WHERE owner=? AND id=?').get(owner, id))
                throw new Error('此运行已执行或中断，请检查已有结果后发起新运行；不会自动重复写入');
            if (_this.db.prepare("SELECT id FROM runs WHERE owner=? AND conversation=? AND state='running' AND expires>?").get(owner, conversation, Date.now()))
                throw new Error('当前会话正在执行，请稍后再试');
            _this.db.prepare("INSERT INTO runs(owner,id,conversation,fingerprint,state,expires,worker_pid) VALUES(?,?,?,?,'running',?,?)").run(owner, id, conversation, fingerprint, Date.now() + generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS + 30000, process.pid);
        }).immediate();
    };
    XiaopIsolationStore.prototype.finish = function (owner, id) { this.db.prepare("UPDATE runs SET state='finished' WHERE owner=? AND id=?").run(owner, id); };
    XiaopIsolationStore.prototype.startStream = function (owner, conversation, run, metadata) {
        this.assertOwner(owner, conversation);
        this.db.prepare('INSERT INTO stream_runs VALUES(?,?,?,?,?)').run(owner, run, conversation, JSON.stringify(metadata), Date.now());
    };
    XiaopIsolationStore.prototype.streamEvent = function (owner, run, event) { this.db.prepare('INSERT INTO stream_events(owner,run,event) VALUES(?,?,?)').run(owner, run, JSON.stringify(event)); };
    XiaopIsolationStore.prototype.latestStream = function (owner, conversation) {
        this.assertOwner(owner, conversation);
        this.recoverDeadWorkers();
        var row = this.db.prepare("SELECT s.run,s.metadata,r.state,r.expires FROM stream_runs s JOIN runs r ON r.owner=s.owner AND r.id=s.run WHERE s.owner=? AND s.conversation=? ORDER BY s.created DESC,s.rowid DESC LIMIT 1").get(owner, conversation);
        return row ? __assign(__assign({}, row), { metadata: JSON.parse(row.metadata) }) : null;
    };
    XiaopIsolationStore.prototype.streamEvents = function (owner, conversation, run, after) {
        if (after === void 0) { after = 0; }
        this.assertOwner(owner, conversation);
        var state = this.db.prepare('SELECT state,expires FROM runs WHERE owner=? AND conversation=? AND id=?').get(owner, conversation, identifier(run));
        if (!state)
            throw new Error('任务不存在或不属于当前账号');
        var events = this.db.prepare('SELECT sequence,event FROM stream_events WHERE owner=? AND run=? AND sequence>? ORDER BY sequence').all(owner, run, after);
        return { state: state.state === 'running' && state.expires > Date.now() ? 'running' : 'finished', events: events };
    };
    XiaopIsolationStore.prototype.write = function (owner, run, key, execute) {
        return __awaiter(this, void 0, void 0, function () {
            var prior, result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prior = this.db.prepare('SELECT state,result FROM writes WHERE owner=? AND run=? AND key=?').get(owner, run, key);
                        if (prior) {
                            if (prior.state === 'done')
                                return [2 /*return*/, JSON.parse(prior.result)];
                            throw new Error('上次写入结果未确认，已阻止重复执行，请检查需求实际状态');
                        }
                        this.db.prepare("INSERT INTO writes VALUES(?,?,?,'pending',NULL)").run(owner, run, key);
                        return [4 /*yield*/, execute()];
                    case 1:
                        result = _a.sent();
                        this.db.prepare("UPDATE writes SET state='done',result=? WHERE owner=? AND run=? AND key=?").run(JSON.stringify(result), owner, run, key);
                        return [2 /*return*/, result];
                }
            });
        });
    };
    return XiaopIsolationStore;
}());
exports.XiaopIsolationStore = XiaopIsolationStore;
function identifier(value) { if (typeof value !== 'string' || !value || value.length > 128 || !/^[A-Za-z0-9_-]+$/.test(value))
    throw new Error('缺少有效的会话或运行标识，请刷新后重试'); return value; }
var fingerprint = function (value) { return (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(value)).digest('hex'); };
exports.fingerprint = fingerprint;
var store;
var isolationStore = function () { return store || (store = new XiaopIsolationStore(node_path_1.default.join(config_js_1.DATA_DIR, 'xiaop-isolation.sqlite'))); };
exports.isolationStore = isolationStore;
function isolationOwner(req) { var _a; if (!((_a = req.user) === null || _a === void 0 ? void 0 : _a.id))
    throw new Error('请先登录'); return (0, exports.fingerprint)([req.cloudDataBase || 'local', req.user.id]); }
var requireXiaopContext = function (req, res, next) {
    var _a, _b;
    try {
        var owner_1 = isolationOwner(req), conversationId = identifier((_a = req.body) === null || _a === void 0 ? void 0 : _a.conversationId), runId_1 = identifier((_b = req.body) === null || _b === void 0 ? void 0 : _b.runId);
        (0, exports.isolationStore)().begin(owner_1, conversationId, runId_1, (0, exports.fingerprint)(req.body));
        req.xiaopContext = { owner: owner_1, conversationId: conversationId, runId: runId_1 };
        var ended_1 = false;
        var finish = function () { if (!ended_1) {
            ended_1 = true;
            (0, exports.isolationStore)().finish(owner_1, runId_1);
        } };
        req.xiaopContext.finish = finish;
        res.on('finish', finish);
        next();
    }
    catch (e) {
        res.status(409).json({ error: e.message });
    }
};
exports.requireXiaopContext = requireXiaopContext;
/** A disconnected response may never emit finish. Release only after the async work settles. */
function completeXiaopRequest(handler) {
    var _this = this;
    return function (req, res, next) { return __awaiter(_this, void 0, void 0, function () { var error_1; var _a, _b; return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 2, 3, 4]);
                return [4 /*yield*/, handler(req, res, next)];
            case 1:
                _c.sent();
                return [3 /*break*/, 4];
            case 2:
                error_1 = _c.sent();
                next(error_1);
                return [3 /*break*/, 4];
            case 3:
                (_b = (_a = req.xiaopContext) === null || _a === void 0 ? void 0 : _a.finish) === null || _b === void 0 ? void 0 : _b.call(_a);
                return [7 /*endfinally*/];
            case 4: return [2 /*return*/];
        }
    }); }); };
}
