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
exports.StorageOperations = void 0;
var node_fs_1 = require("node:fs");
var promises_1 = require("node:fs/promises");
var node_path_1 = require("node:path");
var node_child_process_1 = require("node:child_process");
var node_util_1 = require("node:util");
var node_crypto_1 = require("node:crypto");
var runFile = (0, node_util_1.promisify)(node_child_process_1.execFile);
var defaults = { quotaBytes: 20 * Math.pow(1024, 3), minFreeBytes: 256 * Math.pow(1024, 2), snapshotRetention: 100, versionRetention: 0, backupIntervalHours: 24, backupRetention: 7 };
var StorageOperations = /** @class */ (function () {
    function StorageOperations(dataDir, db, options) {
        if (options === void 0) { options = {}; }
        var _this = this;
        this.dataDir = dataDir;
        this.db = db;
        this.options = options;
        this.usage = { dataBytes: 0, freeBytes: 0, totalBytes: 0, sampledAt: 0 };
        this.sampling = null;
        this.backupPromise = null;
        this.lastBackup = null;
        this.lastError = '';
        this.closed = false;
        this.samples = [];
        this.requestCount = 0;
        this.policyPath = node_path_1.default.join(dataDir, 'storage-policy.json');
        var saved = node_fs_1.default.existsSync(this.policyPath) ? JSON.parse(node_fs_1.default.readFileSync(this.policyPath, 'utf8')) : {};
        this.policy = this.validate(__assign(__assign({}, defaults), saved));
        var state = node_path_1.default.join(dataDir, 'backup-state.json');
        if (node_fs_1.default.existsSync(state)) {
            try {
                var saved_1 = JSON.parse(node_fs_1.default.readFileSync(state, 'utf8'));
                var candidate = Object.hasOwn(saved_1, 'lastSuccess') ? saved_1.lastSuccess : saved_1;
                this.lastBackup = candidate && typeof candidate.at === 'string' && Number.isFinite(Date.parse(candidate.at)) && typeof candidate.name === 'string' ? candidate : null;
                this.lastError = typeof saved_1.lastError === 'string' ? saved_1.lastError : '';
            }
            catch (_a) { }
        }
        this.timer = setInterval(function () { void _this.maintain().catch(function () { }); }, 60000);
        this.timer.unref();
    }
    StorageOperations.prototype.validate = function (raw) {
        var limits = { quotaBytes: [0, Math.pow(1024, 5)], minFreeBytes: [0, Math.pow(1024, 5)], snapshotRetention: [1, 5000], versionRetention: [0, 5000], backupIntervalHours: [0, 8760], backupRetention: [1, 365] };
        for (var _i = 0, _a = Object.keys(raw); _i < _a.length; _i++) {
            var key = _a[_i];
            if (!Object.hasOwn(limits, key))
                throw Object.assign(new Error('未知存储策略字段'), { status: 400 });
        }
        for (var _b = 0, _c = Object.entries(limits); _b < _c.length; _b++) {
            var _d = _c[_b], key = _d[0], _e = _d[1], min = _e[0], max = _e[1];
            var value = raw[key];
            if (!Number.isSafeInteger(value) || value < min || value > max)
                throw Object.assign(new Error('存储策略参数无效：' + key), { status: 400 });
        }
        return raw;
    };
    StorageOperations.prototype.updatePolicy = function (input) { if (!input || typeof input !== 'object' || Array.isArray(input))
        throw Object.assign(new Error('存储策略无效'), { status: 400 }); var value = this.validate(__assign(__assign({}, this.policy), input)); var temp = this.policyPath + '.tmp'; node_fs_1.default.writeFileSync(temp, JSON.stringify(value, null, 2), { mode: 384 }); node_fs_1.default.renameSync(temp, this.policyPath); this.policy = value; return value; };
    StorageOperations.prototype.record = function (ms) { this.requestCount++; this.samples.push(ms); if (this.samples.length > 1024)
        this.samples.shift(); };
    StorageOperations.prototype.invalidate = function () { this.usage.sampledAt = 0; };
    StorageOperations.prototype.bytes = function (directory) {
        return __awaiter(this, void 0, void 0, function () { var total, _i, _a, entry, file, _b, _c, error_1; return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    total = 0;
                    _i = 0;
                    return [4 /*yield*/, promises_1.default.readdir(directory, { withFileTypes: true })];
                case 1:
                    _a = _d.sent();
                    _d.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 10];
                    entry = _a[_i];
                    if (directory === this.dataDir && ['backups', '.updates', 'team-tenants'].includes(entry.name))
                        return [3 /*break*/, 9];
                    file = node_path_1.default.join(directory, entry.name);
                    _d.label = 3;
                case 3:
                    _d.trys.push([3, 8, , 9]);
                    if (!entry.isDirectory()) return [3 /*break*/, 5];
                    _b = total;
                    return [4 /*yield*/, this.bytes(file)];
                case 4:
                    total = _b + _d.sent();
                    return [3 /*break*/, 7];
                case 5:
                    if (!entry.isFile()) return [3 /*break*/, 7];
                    _c = total;
                    return [4 /*yield*/, promises_1.default.stat(file)];
                case 6:
                    total = _c + (_d.sent()).size;
                    _d.label = 7;
                case 7: return [3 /*break*/, 9];
                case 8:
                    error_1 = _d.sent();
                    if (error_1.code !== 'ENOENT')
                        throw error_1;
                    return [3 /*break*/, 9];
                case 9:
                    _i++;
                    return [3 /*break*/, 2];
                case 10: return [2 /*return*/, total];
            }
        }); });
    };
    StorageOperations.prototype.sample = function () {
        return __awaiter(this, arguments, void 0, function (force) {
            var _this = this;
            if (force === void 0) { force = false; }
            return __generator(this, function (_a) {
                if (this.sampling)
                    return [2 /*return*/, this.sampling];
                if (!force && Date.now() - this.usage.sampledAt < 30000)
                    return [2 /*return*/];
                this.sampling = (function () { return __awaiter(_this, void 0, void 0, function () { var _a, dataBytes, disk; return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0: return [4 /*yield*/, Promise.all([this.bytes(this.dataDir), promises_1.default.statfs(this.dataDir)])];
                        case 1:
                            _a = _b.sent(), dataBytes = _a[0], disk = _a[1];
                            this.usage = { dataBytes: dataBytes, freeBytes: disk.bavail * disk.bsize, totalBytes: disk.blocks * disk.bsize, sampledAt: Date.now() };
                            return [2 /*return*/];
                    }
                }); }); })().finally(function () { _this.sampling = null; });
                return [2 /*return*/, this.sampling];
            });
        });
    };
    StorageOperations.prototype.checkWrite = function () {
        return __awaiter(this, arguments, void 0, function (incomingBytes) {
            var reserve;
            if (incomingBytes === void 0) { incomingBytes = 0; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.sample()];
                    case 1:
                        _a.sent();
                        reserve = Math.max(incomingBytes * 2, 65536);
                        if (this.policy.quotaBytes && this.usage.dataBytes + reserve > this.policy.quotaBytes)
                            throw Object.assign(new Error('团队存储空间已达配额，请联系团长清理数据或调整配额；未保存内容请保留在编辑器'), { status: 507 });
                        if (this.usage.freeBytes - reserve < this.policy.minFreeBytes)
                            throw Object.assign(new Error('服务器磁盘剩余空间不足，已暂停新增写入，请联系团长处理'), { status: 507 });
                        this.usage.dataBytes += reserve;
                        this.usage.freeBytes -= reserve;
                        return [2 /*return*/];
                }
            });
        });
    };
    StorageOperations.prototype.status = function () {
        return __awaiter(this, void 0, void 0, function () {
            var alerts, sorted;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.sample()];
                    case 1:
                        _a.sent();
                        alerts = [];
                        if (this.policy.quotaBytes && this.usage.dataBytes >= this.policy.quotaBytes * .8)
                            alerts.push('团队存储空间已使用超过配额的 80%');
                        if (this.usage.freeBytes < this.policy.minFreeBytes || this.usage.totalBytes && this.usage.freeBytes / this.usage.totalBytes < .1)
                            alerts.push('服务器磁盘剩余空间不足');
                        if (this.lastError)
                            alerts.push('最近一次自动备份失败，请检查服务器日志或重新备份');
                        sorted = __spreadArray([], this.samples, true).sort(function (a, b) { return a - b; });
                        return [2 /*return*/, { policy: this.policy, usage: this.usage, alerts: alerts, backup: { running: Boolean(this.backupPromise), lastSuccess: this.lastBackup, lastError: this.lastError }, metrics: { requests: this.requestCount, recentRequests: sorted.length, p95Ms: sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .95))]) : 0, rssBytes: process.memoryUsage().rss, uptimeSeconds: Math.floor(process.uptime()) } }];
                }
            });
        });
    };
    StorageOperations.prototype.maintain = function () {
        return __awaiter(this, void 0, void 0, function () {
            var status, last;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (this.closed || process.env.PM_DESIGN_UPDATE_TRIAL === '1')
                            return [2 /*return*/];
                        return [4 /*yield*/, this.status()];
                    case 1:
                        status = _a.sent();
                        if (status.alerts.length)
                            console.warn('[team-storage] storage-alert', JSON.stringify({ alerts: status.alerts, dataBytes: status.usage.dataBytes, freeBytes: status.usage.freeBytes }));
                        last = this.lastBackup ? Date.parse(this.lastBackup.at) : 0;
                        if (!(this.policy.backupIntervalHours && Date.now() - last >= this.policy.backupIntervalHours * 3600000)) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.backup()];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    StorageOperations.prototype.backup = function () {
        var _this = this;
        if (this.backupPromise)
            return this.backupPromise;
        this.backupPromise = this.createBackup().finally(function () { _this.backupPromise = null; });
        return this.backupPromise;
    };
    StorageOperations.prototype.createBackup = function () {
        return __awaiter(this, void 0, void 0, function () {
            var parent, name, temporary, destination, script, _i, _a, entry, config, verify, _b, _c, row, manifest, completed, _d, _e, entry, value, _f, _g, _h, _j, _k, old, error_2;
            var _this = this;
            var _l;
            return __generator(this, function (_m) {
                switch (_m.label) {
                    case 0:
                        parent = node_path_1.default.join(this.dataDir, 'backups'), name = 'backup-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + (0, node_crypto_1.randomUUID)().slice(0, 8), temporary = node_path_1.default.join(parent, '.' + name + '.tmp'), destination = node_path_1.default.join(parent, name);
                        _m.label = 1;
                    case 1:
                        _m.trys.push([1, 33, , 36]);
                        return [4 /*yield*/, this.sample(true)];
                    case 2:
                        _m.sent();
                        if (this.usage.freeBytes < this.usage.dataBytes + this.policy.minFreeBytes)
                            throw new Error('磁盘空间不足，无法创建完整备份');
                        return [4 /*yield*/, promises_1.default.mkdir(temporary, { recursive: true, mode: 448 })];
                    case 3:
                        _m.sent();
                        script = "const{DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(process.argv[1]);db.exec('PRAGMA busy_timeout=10000');db.exec(\"VACUUM INTO '\"+process.argv[2].replaceAll(\"'\",\"''\")+\"'\");db.close();";
                        return [4 /*yield*/, runFile(process.execPath, ['--no-warnings', '-e', script, node_path_1.default.join(this.dataDir, 'pm-design.sqlite'), node_path_1.default.join(temporary, 'pm-design.sqlite')], { timeout: 300000, maxBuffer: 65536 })];
                    case 4:
                        _m.sent();
                        _i = 0;
                        return [4 /*yield*/, promises_1.default.readdir(this.dataDir, { withFileTypes: true })];
                    case 5:
                        _a = _m.sent();
                        _m.label = 6;
                    case 6:
                        if (!(_i < _a.length)) return [3 /*break*/, 9];
                        entry = _a[_i];
                        if (['backups', '.updates', 'team-tenants'].includes(entry.name) || entry.name === 'backup-state.json' || entry.name.startsWith('pm-design.sqlite') || entry.isSymbolicLink())
                            return [3 /*break*/, 8];
                        return [4 /*yield*/, promises_1.default.cp(node_path_1.default.join(this.dataDir, entry.name), node_path_1.default.join(temporary, entry.name), { recursive: true, filter: function (source) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                                    switch (_a.label) {
                                        case 0: return [4 /*yield*/, promises_1.default.lstat(source)];
                                        case 1: return [2 /*return*/, !(_a.sent()).isSymbolicLink()];
                                    }
                                }); }); } })];
                    case 7:
                        _m.sent();
                        _m.label = 8;
                    case 8:
                        _i++;
                        return [3 /*break*/, 6];
                    case 9:
                        config = node_path_1.default.join(node_path_1.default.dirname(this.dataDir), '.runtime-config.json');
                        if (!(this.options.includeRuntimeConfig !== false && node_fs_1.default.existsSync(config))) return [3 /*break*/, 11];
                        return [4 /*yield*/, promises_1.default.copyFile(config, node_path_1.default.join(temporary, 'runtime-config.backup.json'))];
                    case 10:
                        _m.sent();
                        _m.label = 11;
                    case 11:
                        verify = new this.db.constructor(node_path_1.default.join(temporary, 'pm-design.sqlite'), { readOnly: true });
                        _m.label = 12;
                    case 12:
                        _m.trys.push([12, , 17, 18]);
                        if (((_l = verify.prepare('PRAGMA integrity_check').get()) === null || _l === void 0 ? void 0 : _l.integrity_check) !== 'ok')
                            throw new Error('备份数据库校验失败');
                        _b = 0, _c = verify.prepare('SELECT project_id,storage_path FROM attachments').all();
                        _m.label = 13;
                    case 13:
                        if (!(_b < _c.length)) return [3 /*break*/, 16];
                        row = _c[_b];
                        return [4 /*yield*/, promises_1.default.access(node_path_1.default.join(temporary, 'projects', row.project_id, 'attachments', node_path_1.default.basename(row.storage_path)))];
                    case 14:
                        _m.sent();
                        _m.label = 15;
                    case 15:
                        _b++;
                        return [3 /*break*/, 13];
                    case 16: return [3 /*break*/, 18];
                    case 17:
                        verify.close();
                        return [7 /*endfinally*/];
                    case 18:
                        manifest = { version: 1, complete: true, createdAt: new Date().toISOString() };
                        return [4 /*yield*/, promises_1.default.writeFile(node_path_1.default.join(temporary, 'manifest.json'), JSON.stringify(manifest), { mode: 384 })];
                    case 19:
                        _m.sent();
                        return [4 /*yield*/, promises_1.default.rename(temporary, destination)];
                    case 20:
                        _m.sent();
                        this.lastBackup = { at: manifest.createdAt, name: name };
                        this.lastError = '';
                        return [4 /*yield*/, promises_1.default.writeFile(node_path_1.default.join(this.dataDir, 'backup-state.json'), JSON.stringify({ lastSuccess: this.lastBackup, lastError: '' }), { mode: 384 })];
                    case 21:
                        _m.sent();
                        completed = [];
                        _d = 0;
                        return [4 /*yield*/, promises_1.default.readdir(parent, { withFileTypes: true })];
                    case 22:
                        _e = _m.sent();
                        _m.label = 23;
                    case 23:
                        if (!(_d < _e.length)) return [3 /*break*/, 28];
                        entry = _e[_d];
                        if (!entry.isDirectory() || !/^backup-[\w-]+$/.test(entry.name))
                            return [3 /*break*/, 27];
                        _m.label = 24;
                    case 24:
                        _m.trys.push([24, 26, , 27]);
                        _g = (_f = JSON).parse;
                        return [4 /*yield*/, promises_1.default.readFile(node_path_1.default.join(parent, entry.name, 'manifest.json'), 'utf8')];
                    case 25:
                        value = _g.apply(_f, [_m.sent()]);
                        if (value.complete === true && typeof value.createdAt === 'string')
                            completed.push({ name: entry.name, createdAt: value.createdAt });
                        return [3 /*break*/, 27];
                    case 26:
                        _h = _m.sent();
                        return [3 /*break*/, 27];
                    case 27:
                        _d++;
                        return [3 /*break*/, 23];
                    case 28:
                        completed.sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); });
                        _j = 0, _k = completed.slice(this.policy.backupRetention);
                        _m.label = 29;
                    case 29:
                        if (!(_j < _k.length)) return [3 /*break*/, 32];
                        old = _k[_j];
                        return [4 /*yield*/, promises_1.default.rm(node_path_1.default.join(parent, old.name), { recursive: true, force: true })];
                    case 30:
                        _m.sent();
                        _m.label = 31;
                    case 31:
                        _j++;
                        return [3 /*break*/, 29];
                    case 32: return [2 /*return*/, this.lastBackup];
                    case 33:
                        error_2 = _m.sent();
                        this.lastError = error_2 instanceof Error ? error_2.message : '备份失败';
                        console.error('[team-storage] backup-failed', this.lastError);
                        return [4 /*yield*/, promises_1.default.writeFile(node_path_1.default.join(this.dataDir, 'backup-state.json'), JSON.stringify({ lastSuccess: this.lastBackup, lastError: this.lastError }), { mode: 384 }).catch(function () { })];
                    case 34:
                        _m.sent();
                        return [4 /*yield*/, promises_1.default.rm(temporary, { recursive: true, force: true })];
                    case 35:
                        _m.sent();
                        throw error_2;
                    case 36: return [2 /*return*/];
                }
            });
        });
    };
    StorageOperations.prototype.close = function () { this.closed = true; clearInterval(this.timer); };
    return StorageOperations;
}());
exports.StorageOperations = StorageOperations;
