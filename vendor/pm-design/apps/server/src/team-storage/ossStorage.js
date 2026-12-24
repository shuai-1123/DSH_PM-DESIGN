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
exports.OssStorage = void 0;
var node_fs_1 = require("node:fs");
var promises_1 = require("node:fs/promises");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
var ossTransport_js_1 = require("./ossTransport.js");
var businessTables = new Set(['users', 'projects', 'project_members', 'documents', 'scope_bindings', 'attachments', 'activities', 'chat_threads', 'chat_messages', 'versions', 'project_snapshots', 'requirement_pool', 'library_folders', 'library_items', 'style_templates', 'skill_templates', 'external_skills']);
var fail = function (status, message) { throw Object.assign(new Error(message), { status: status }); };
/** SQLite remains the query index/cache. A durable outbox records every business mutation
 * in the same transaction, and a successful HTTP write waits for OSS persistence.
 * Credentials and server signing/binding secrets never enter the object export. */
var OssStorage = /** @class */ (function () {
    function OssStorage(db, dataDir, key, binding, transport) {
        if (transport === void 0) { transport = ossTransport_js_1.ossRequest; }
        var _this = this;
        this.db = db;
        this.dataDir = dataDir;
        this.key = key;
        this.binding = binding;
        this.transport = transport;
        this.config = null;
        this.tables = [];
        this.running = null;
        this.configuring = false;
        this.closed = false;
        this.middleware = function (req, res, next) {
            if (!_this.enabled || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) || req.path.startsWith('/api/storage/') || req.path.includes('/presence'))
                return next();
            if (_this.configuring || _this.get('initial') === '1')
                return next(Object.assign(new Error('对象存储首次同步或配置检测尚未完成，请稍后再保存'), { status: 503 }));
            var original = res.json.bind(res);
            var pending = false;
            res.json = (function (body) {
                if (pending || res.statusCode >= 400)
                    return original(body);
                pending = true;
                void _this.flush().then(function () { if (!res.destroyed) {
                    res.set("X-PM-Storage-Sync", "synced");
                    original(body);
                } }).catch(function () {
                    if (!res.destroyed) {
                        res.status(503);
                        original({ error: '已暂存到团队服务器，但对象存储同步尚未完成；请保留编辑内容，联系团长重试对象存储同步后刷新，勿重复提交', code: 'OSS_SYNC_PENDING', savedLocally: true });
                    }
                });
                return res;
            });
            next();
        };
        this.file = node_path_1.default.join(dataDir, 'oss-config.enc');
        if (node_fs_1.default.existsSync(this.file)) {
            var bytes = node_fs_1.default.readFileSync(this.file), cipher = (0, node_crypto_1.createDecipheriv)('aes-256-gcm', key, bytes.subarray(0, 12));
            cipher.setAuthTag(bytes.subarray(-16));
            this.config = (0, ossTransport_js_1.validateOssConfig)(JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]).toString()));
        }
        db.exec("CREATE TABLE IF NOT EXISTS oss_state(key TEXT PRIMARY KEY,value TEXT NOT NULL);\n   INSERT OR IGNORE INTO oss_state VALUES('sequence','0');\n   CREATE TABLE IF NOT EXISTS oss_outbox(table_name TEXT NOT NULL,row_key TEXT NOT NULL,payload TEXT NOT NULL,deleted INTEGER NOT NULL,sequence INTEGER NOT NULL,PRIMARY KEY(table_name,row_key));\n   CREATE INDEX IF NOT EXISTS oss_outbox_sequence ON oss_outbox(sequence);");
        this.timer = setInterval(function () { if (_this.enabled && !_this.configuring)
            void _this.flush().catch(function () { }); }, 15000);
        this.timer.unref();
    }
    OssStorage.prototype.get = function (name) { var _a; return ((_a = this.db.prepare('SELECT value FROM oss_state WHERE key=?').get(name)) === null || _a === void 0 ? void 0 : _a.value) || ''; };
    OssStorage.prototype.set = function (name, value) { this.db.prepare('INSERT INTO oss_state VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(name, value); };
    OssStorage.prototype.root = function (config) {
        if (config === void 0) { config = this.config; }
        var b = this.binding();
        if (!b)
            fail(409, '请先配对团队服务器');
        return "".concat(config.prefix, "/teams/").concat(b.teamId, "/servers/").concat(b.serverId);
    };
    OssStorage.prototype.encrypt = function (config) { var iv = (0, node_crypto_1.randomBytes)(12), cipher = (0, node_crypto_1.createCipheriv)('aes-256-gcm', this.key, iv); return Buffer.concat([iv, cipher.update(JSON.stringify(config)), cipher.final(), cipher.getAuthTag()]); };
    OssStorage.prototype.persist = function (config) { var temp = this.file + '.tmp'; node_fs_1.default.writeFileSync(temp, this.encrypt(config), { mode: 384 }); node_fs_1.default.renameSync(temp, this.file); };
    Object.defineProperty(OssStorage.prototype, "enabled", {
        get: function () { return Boolean(this.config && this.get("enabled") === "1"); },
        enumerable: false,
        configurable: true
    });
    Object.defineProperty(OssStorage.prototype, "hasPending", {
        get: function () { return Boolean(this.db.prepare("SELECT 1 FROM oss_outbox LIMIT 1").get() || this.get("lastError") || this.get("initial") == "1"); },
        enumerable: false,
        configurable: true
    });
    OssStorage.prototype.status = function () {
        var c = this.config;
        if (!c)
            return { provider: 'local', configured: false, pending: 0, supportedProviders: ['local', 'oss', 'cos'] };
        var accessKeySecret = c.accessKeySecret, safe = __rest(c, ["accessKeySecret"]);
        return __assign(__assign({}, safe), { provider: this.enabled ? (c.provider || 'oss') : 'local', storedProvider: c.provider || 'oss', supportedProviders: ['local', 'oss', 'cos'], configured: this.enabled, hasSecret: Boolean(accessKeySecret), pending: this.enabled ? this.db.prepare('SELECT COUNT(*) AS n FROM oss_outbox').get().n : 0, syncing: Boolean(this.running), initialSync: this.get('initial') === '1', lastSyncedAt: this.get('lastSyncedAt') || null, lastError: this.get('lastError') || '', objectPrefix: this.root() });
    };
    /** Attach after all business schemas are registered, including library/styles/skills. */
    OssStorage.prototype.installTriggers = function () {
        this.tables = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(function (row) { return row.name; }).filter(function (name) { return businessTables.has(name); });
        for (var _i = 0, _a = this.tables; _i < _a.length; _i++) {
            var table = _a[_i];
            var columns = this.db.prepare("PRAGMA table_info(\"".concat(table, "\")")).all(), primary = columns.filter(function (c) { return c.pk; }).sort(function (a, b) { return a.pk - b.pk; });
            if (!primary.length)
                throw new Error('OSS export needs a primary key: ' + table);
            var _loop_1 = function (operation) {
                var alias = operation === 'DELETE' ? 'OLD' : 'NEW', rowKey = "json_array(".concat(primary.map(function (c) { return "".concat(alias, ".\"").concat(c.name, "\""); }).join(','), ")"), payload = "json_object(".concat(columns.map(function (c) { return "'".concat(c.name, "',").concat(alias, ".\"").concat(c.name, "\""); }).join(','), ")");
                this_1.db.exec("DROP TRIGGER IF EXISTS \"oss_".concat(table, "_").concat(operation.toLowerCase(), "\"; CREATE TRIGGER \"oss_").concat(table, "_").concat(operation.toLowerCase(), "\" AFTER ").concat(operation, " ON \"").concat(table, "\" WHEN EXISTS(SELECT 1 FROM oss_state WHERE key='tracking' AND value='1') BEGIN\n     UPDATE oss_state SET value=CAST(value AS INTEGER)+1 WHERE key='sequence';\n     INSERT INTO oss_outbox VALUES('").concat(table, "',").concat(rowKey, ",").concat(payload, ",").concat(operation === 'DELETE' ? 1 : 0, ",(SELECT CAST(value AS INTEGER) FROM oss_state WHERE key='sequence'))\n     ON CONFLICT(table_name,row_key) DO UPDATE SET payload=excluded.payload,deleted=excluded.deleted,sequence=excluded.sequence;\n    END;"));
            };
            var this_1 = this;
            for (var _b = 0, _c = ['INSERT', 'UPDATE', 'DELETE']; _b < _c.length; _b++) {
                var operation = _c[_b];
                _loop_1(operation);
            }
        }
        if (this.config)
            this.set('tracking', '1');
        if (this.enabled)
            void this.flush().catch(function () { });
    };
    OssStorage.prototype.seed = function () {
        this.db.exec('BEGIN IMMEDIATE');
        try {
            this.set('enabled', '1');
            this.set('tracking', '1');
            this.set('initial', '1');
            for (var _i = 0, _a = this.tables; _i < _a.length; _i++) {
                var table = _a[_i];
                var columns = this.db.prepare("PRAGMA table_info(\"".concat(table, "\")")).all(), primary = columns.filter(function (c) { return c.pk; }).sort(function (a, b) { return a.pk - b.pk; });
                this.db.exec("UPDATE oss_state SET value=CAST(value AS INTEGER)+1 WHERE key='sequence'");
                this.db.exec("INSERT INTO oss_outbox SELECT '".concat(table, "',json_array(").concat(primary.map(function (c) { return "\"".concat(c.name, "\""); }).join(','), "),json_object(").concat(columns.map(function (c) { return "'".concat(c.name, "',\"").concat(c.name, "\""); }).join(','), "),0,(SELECT CAST(value AS INTEGER) FROM oss_state WHERE key='sequence') FROM \"").concat(table, "\" WHERE 1\n     ON CONFLICT(table_name,row_key) DO UPDATE SET payload=excluded.payload,deleted=0,sequence=excluded.sequence;"));
            }
            this.db.exec('COMMIT');
        }
        catch (error) {
            this.db.exec('ROLLBACK');
            throw error;
        }
    };
    OssStorage.prototype.probe = function (input) {
        return __awaiter(this, void 0, void 0, function () {
            var candidate, root, object, body, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        candidate = (0, ossTransport_js_1.validateOssConfig)(input, this.config);
                        root = this.root(candidate), object = root + '/connection-tests/' + (0, node_crypto_1.randomBytes)(16).toString('hex') + '.json', body = Buffer.from(JSON.stringify({ test: true, nonce: (0, node_crypto_1.randomBytes)(16).toString('hex') }));
                        return [4 /*yield*/, this.transport(candidate, object, 'PUT', body)];
                    case 1:
                        _a.sent();
                        _a.label = 2;
                    case 2:
                        _a.trys.push([2, 4, , 6]);
                        return [4 /*yield*/, this.transport(candidate, object, 'GET')];
                    case 3:
                        if (!(_a.sent()).equals(body))
                            throw Object.assign(new Error('对象存储读回校验失败'), { status: 502 });
                        return [3 /*break*/, 6];
                    case 4:
                        error_1 = _a.sent();
                        return [4 /*yield*/, this.transport(candidate, object, 'DELETE').catch(function () { })];
                    case 5:
                        _a.sent();
                        throw error_1;
                    case 6: return [4 /*yield*/, this.transport(candidate, object, 'DELETE')];
                    case 7:
                        _a.sent();
                        return [2 /*return*/, candidate];
                }
            });
        });
    };
    OssStorage.prototype.checkConnection = function () {
        return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!this.enabled) return [3 /*break*/, 2];
                    return [4 /*yield*/, this.probe(this.config)];
                case 1:
                    _a.sent();
                    _a.label = 2;
                case 2: return [2 /*return*/];
            }
        }); });
    };
    OssStorage.prototype.disable = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                if (this.configuring || this.running || this.enabled && this.hasPending)
                    fail(409, '对象存储尚有同步任务，请先完成同步再切换部署模式');
                this.set('enabled', '0');
                this.set('initial', '0');
                this.set('lastError', '');
                return [2 /*return*/, this.status()];
            });
        });
    };
    OssStorage.prototype.configure = function (input) {
        return __awaiter(this, void 0, void 0, function () {
            var candidate, _i, _a, row, old, previous;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        if ((input === null || input === void 0 ? void 0 : input.provider) === 'local')
                            return [2 /*return*/, this.disable()];
                        if ((input === null || input === void 0 ? void 0 : input.provider) !== undefined && !['oss', 'cos'].includes(input.provider))
                            fail(400, '请选择服务器本地存储、阿里云 OSS 或腾讯云 COS');
                        if (this.configuring || this.running)
                            fail(409, '对象存储正在检测或同步，请稍后再保存配置');
                        this.configuring = true;
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, , 7, 8]);
                        return [4 /*yield*/, this.probe(input)];
                    case 2:
                        candidate = _b.sent();
                        if (!this.config) return [3 /*break*/, 6];
                        _i = 0, _a = this.db.prepare("SELECT project_id,storage_path FROM attachments").all();
                        _b.label = 3;
                    case 3:
                        if (!(_i < _a.length)) return [3 /*break*/, 6];
                        row = _a[_i];
                        if (!!node_fs_1.default.existsSync(node_path_1.default.join(this.dataDir, "projects", row.project_id, "attachments", node_path_1.default.basename(row.storage_path)))) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.cachedAttachment(row.project_id, node_path_1.default.basename(row.storage_path))];
                    case 4:
                        _b.sent();
                        _b.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 3];
                    case 6:
                        old = this.config, previous = node_fs_1.default.existsSync(this.file) ? node_fs_1.default.readFileSync(this.file) : null;
                        try {
                            this.persist(candidate);
                            this.config = candidate;
                            this.seed();
                            this.set('lastError', '');
                        }
                        catch (error) {
                            this.config = old;
                            if (previous)
                                node_fs_1.default.writeFileSync(this.file, previous, { mode: 384 });
                            else
                                node_fs_1.default.rmSync(this.file, { force: true });
                            throw error;
                        }
                        // Initial migration can be large. Return progress immediately, then block new writes
                        // until the initial snapshot has reached OSS; reads continue from the index.
                        void this.flush().catch(function () { });
                        return [2 /*return*/, this.status()];
                    case 7:
                        this.configuring = false;
                        return [7 /*endfinally*/];
                    case 8: return [2 /*return*/];
                }
            });
        });
    };
    OssStorage.prototype.fileKey = function (row) { if (!/^[A-Za-z0-9_-]{1,128}$/.test(row.project_id) || typeof row.storage_path !== 'string' || node_path_1.default.basename(row.storage_path) !== row.storage_path)
        throw new Error('OSS 附件路径无效'); return "files/".concat(row.project_id, "/").concat(row.storage_path); };
    OssStorage.prototype.upload = function (row, config) {
        return __awaiter(this, void 0, void 0, function () {
            var root, record, object_1, _a, _b, object;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        root = this.root(config), record = JSON.parse(row.payload);
                        if (!(row.table_name === 'attachments')) return [3 /*break*/, 5];
                        object_1 = root + '/' + this.fileKey(record);
                        if (!row.deleted) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.transport(config, object_1, 'DELETE')];
                    case 1:
                        _c.sent();
                        return [3 /*break*/, 5];
                    case 2:
                        _a = this.transport;
                        _b = [config, object_1, 'PUT'];
                        return [4 /*yield*/, promises_1.default.readFile(node_path_1.default.join(this.dataDir, 'projects', record.project_id, 'attachments', record.storage_path))];
                    case 3: return [4 /*yield*/, _a.apply(this, _b.concat([_c.sent()]))];
                    case 4:
                        _c.sent();
                        _c.label = 5;
                    case 5:
                        object = "".concat(root, "/tables/").concat(row.table_name, "/").concat((0, node_crypto_1.createHash)('sha256').update(row.row_key).digest('hex'), ".json");
                        return [4 /*yield*/, this.transport(config, object, 'PUT', Buffer.from(JSON.stringify({ format: 'pm-team-oss-row-v1', table: row.table_name, primaryKey: JSON.parse(row.row_key), deleted: Boolean(row.deleted), record: row.deleted ? null : record, updatedAt: new Date().toISOString() })))];
                    case 6:
                        _c.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    OssStorage.prototype.flush = function () {
        var _this = this;
        if (this.closed || !this.enabled || process.env.PM_DESIGN_UPDATE_TRIAL === '1')
            return Promise.resolve();
        if (this.running)
            return this.running.then(function () { return _this.flush(); });
        if (!this.db.prepare("SELECT 1 FROM oss_outbox LIMIT 1").get() && this.get("initial") !== "1" && !this.get("lastError"))
            return Promise.resolve();
        var config = this.config, barrier = Number(this.get('sequence'));
        this.running = (function () { return __awaiter(_this, void 0, void 0, function () {
            var batch, results, failed, error_2;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 6, , 7]);
                        _a.label = 1;
                    case 1:
                        if (this.closed)
                            return [2 /*return*/];
                        batch = this.db.prepare('SELECT * FROM oss_outbox WHERE sequence<=? ORDER BY sequence LIMIT 2').all(barrier);
                        if (!batch.length)
                            return [3 /*break*/, 4];
                        return [4 /*yield*/, Promise.allSettled(batch.map(function (row) { return __awaiter(_this, void 0, void 0, function () {
                                var error_3, latest;
                                return __generator(this, function (_a) {
                                    switch (_a.label) {
                                        case 0:
                                            _a.trys.push([0, 2, , 3]);
                                            return [4 /*yield*/, this.upload(row, config)];
                                        case 1:
                                            _a.sent();
                                            return [3 /*break*/, 3];
                                        case 2:
                                            error_3 = _a.sent();
                                            if (this.closed)
                                                return [2 /*return*/];
                                            latest = this.db.prepare('SELECT sequence FROM oss_outbox WHERE table_name=? AND row_key=?').get(row.table_name, row.row_key);
                                            if (latest && latest.sequence !== row.sequence)
                                                return [2 /*return*/];
                                            throw error_3;
                                        case 3:
                                            if (this.closed)
                                                return [2 /*return*/];
                                            this.db.prepare('DELETE FROM oss_outbox WHERE table_name=? AND row_key=? AND sequence=?').run(row.table_name, row.row_key, row.sequence);
                                            return [2 /*return*/];
                                    }
                                });
                            }); }))];
                    case 2:
                        results = _a.sent();
                        failed = results.find(function (result) { return result.status === 'rejected'; });
                        if ((failed === null || failed === void 0 ? void 0 : failed.status) === 'rejected')
                            throw failed.reason;
                        _a.label = 3;
                    case 3: return [3 /*break*/, 1];
                    case 4:
                        if (this.closed)
                            return [2 /*return*/];
                        return [4 /*yield*/, this.transport(config, this.root(config) + '/workspace.json', 'PUT', Buffer.from(JSON.stringify({ format: 'pm-team-oss-v1', teamId: this.binding().teamId, serverId: this.binding().serverId, tables: this.tables, updatedAt: new Date().toISOString() })))];
                    case 5:
                        _a.sent();
                        if (this.closed)
                            return [2 /*return*/];
                        this.set('lastSyncedAt', new Date().toISOString());
                        this.set('lastError', '');
                        if (!(this.db.prepare('SELECT 1 FROM oss_outbox LIMIT 1').get()))
                            this.set('initial', '0');
                        return [3 /*break*/, 7];
                    case 6:
                        error_2 = _a.sent();
                        if (!this.closed)
                            this.set('lastError', error_2 instanceof Error ? error_2.message : '对象存储同步失败');
                        throw error_2;
                    case 7: return [2 /*return*/];
                }
            });
        }); })().finally(function () { _this.running = null; });
        return this.running;
    };
    /** Restore a missing cached attachment without exposing a public or presigned OSS URL. */
    OssStorage.prototype.cachedAttachment = function (projectId, storagePath) {
        return __awaiter(this, void 0, void 0, function () {
            var file, object, body, temporary;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        file = node_path_1.default.join(this.dataDir, 'projects', projectId, 'attachments', storagePath);
                        if (node_fs_1.default.existsSync(file))
                            return [2 /*return*/, file];
                        if (!this.enabled)
                            fail(404, '附件文件不存在');
                        object = this.root() + '/' + this.fileKey({ project_id: projectId, storage_path: storagePath });
                        return [4 /*yield*/, this.transport(this.config, object, 'GET')];
                    case 1:
                        body = _a.sent();
                        return [4 /*yield*/, promises_1.default.mkdir(node_path_1.default.dirname(file), { recursive: true })];
                    case 2:
                        _a.sent();
                        temporary = file + '.' + (0, node_crypto_1.randomBytes)(6).toString('hex') + '.tmp';
                        return [4 /*yield*/, promises_1.default.writeFile(temporary, body, { mode: 384 })];
                    case 3:
                        _a.sent();
                        return [4 /*yield*/, promises_1.default.rename(temporary, file)];
                    case 4:
                        _a.sent();
                        return [2 /*return*/, file];
                }
            });
        });
    };
    OssStorage.prototype.register = function (app, owner) {
        var _this = this;
        var route = '/api/storage/oss';
        app.get(route, owner, function (_req, res) { return res.json(_this.status()); });
        app.post(route + '/test', owner, function (req, res, next) { void _this.probe(req.body).then(function () { return res.json({ ok: true }); }).catch(function (error) { return next(Object.assign(error, { status: error.status || 502 })); }); });
        app.put(route, owner, function (req, res, next) { void _this.configure(req.body).then(function (value) { return res.status(202).json(value); }).catch(function (error) { return next(Object.assign(error, { status: error.status || 502 })); }); });
        app.post(route + '/sync', owner, function (_req, res, next) { if (!_this.enabled)
            return next(Object.assign(new Error('请先配置对象存储'), { status: 400 })); void _this.flush().catch(function () { }); res.status(202).json(_this.status()); });
    };
    OssStorage.prototype.close = function () { this.closed = true; clearInterval(this.timer); };
    return OssStorage;
}());
exports.OssStorage = OssStorage;
