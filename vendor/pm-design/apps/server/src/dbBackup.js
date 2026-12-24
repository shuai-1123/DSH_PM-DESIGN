"use strict";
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
exports.BACKUP_DIR = void 0;
exports.pruneOldBackups = pruneOldBackups;
exports.backupDatabase = backupDatabase;
/**
 * SQLite 数据库备份：启动与关键写入后落一份；只保留最近若干份，避免重复占盘。
 */
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var db_js_1 = require("./db.js");
var coalescedTask_js_1 = require("./coalescedTask.js");
exports.BACKUP_DIR = node_path_1.default.join(config_js_1.DATA_DIR, "backups");
/** 最多保留最近 N 份备份快照（仍受总容量上限约束） */
var KEEP_SNAPSHOTS = 5;
/** 至少保留两份可恢复备份，同时避免“大原型 × 5份”把磁盘占满。 */
var MIN_RECOVERY_SNAPSHOTS = 2;
var MAX_RECOVERY_BYTES = 2 * 1024 * 1024 * 1024;
var KEEP_LEGACY_SNAPSHOTS = 2;
var STALE_TEMP_MS = 60 * 60 * 1000;
function dayStamp(d) {
    if (d === void 0) { d = new Date(); }
    // 本地日期 YYYY-MM-DD，方便按「昨天/今天」查找
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return "".concat(y, "-").concat(m, "-").concat(day);
}
/** 删除多余备份及其 -shm / -wal 旁路文件 */
function unlinkBackupFamily(fullSqlitePath) {
    for (var _i = 0, _a = [
        fullSqlitePath,
        "".concat(fullSqlitePath, "-shm"),
        "".concat(fullSqlitePath, "-wal"),
    ]; _i < _a.length; _i++) {
        var p = _a[_i];
        try {
            if (node_fs_1.default.existsSync(p))
                node_fs_1.default.unlinkSync(p);
        }
        catch (_b) {
            /* ignore */
        }
    }
}
/**
 * 最多保留最近 KEEP_SNAPSHOTS 个 pm-design-*.sqlite，且尽量控制在容量上限内；其余删除。
 * 可在启动或手动清理时调用。
 */
function pruneOldBackups() {
    if (!node_fs_1.default.existsSync(exports.BACKUP_DIR))
        return;
    var files = node_fs_1.default
        .readdirSync(exports.BACKUP_DIR)
        .filter(function (name) { return /^pm-design-.+\.sqlite$/.test(name); })
        .map(function (name) {
        var full = node_path_1.default.join(exports.BACKUP_DIR, name);
        var mtimeMs = 0;
        try {
            mtimeMs = node_fs_1.default.statSync(full).mtimeMs;
        }
        catch (_a) {
            /* ignore */
        }
        return { name: name, full: full, mtimeMs: mtimeMs };
    })
        .sort(function (a, b) { return b.mtimeMs - a.mtimeMs; });
    var keep = files.slice(0, KEEP_SNAPSHOTS);
    var keptBytes = keep.reduce(function (sum, file) {
        try {
            return sum + node_fs_1.default.statSync(file.full).size;
        }
        catch (_a) {
            return sum;
        }
    }, 0);
    while (keep.length > MIN_RECOVERY_SNAPSHOTS && keptBytes > MAX_RECOVERY_BYTES) {
        var removed = keep.pop();
        try {
            keptBytes -= node_fs_1.default.statSync(removed.full).size;
        }
        catch ( /* ignore */_a) { /* ignore */ }
    }
    var toRemove = files.filter(function (file) { return !keep.some(function (kept) { return kept.full === file.full; }); });
    for (var _i = 0, toRemove_1 = toRemove; _i < toRemove_1.length; _i++) {
        var f = toRemove_1[_i];
        unlinkBackupFamily(f.full);
    }
    // 旧版本曾使用 pm-before-* 命名；它们不参与自动恢复，仅保留最新两份。
    var legacy = node_fs_1.default.readdirSync(exports.BACKUP_DIR)
        .filter(function (name) { return /^pm-before-.+\.sqlite$/.test(name); })
        .map(function (name) { return ({ name: name, full: node_path_1.default.join(exports.BACKUP_DIR, name) }); })
        .sort(function (a, b) {
        try {
            return node_fs_1.default.statSync(b.full).mtimeMs - node_fs_1.default.statSync(a.full).mtimeMs;
        }
        catch (_a) {
            return 0;
        }
    });
    for (var _b = 0, _c = legacy.slice(KEEP_LEGACY_SNAPSHOTS); _b < _c.length; _b++) {
        var file = _c[_b];
        unlinkBackupFamily(file.full);
    }
    // 中断的在线备份临时文件永远不能用于恢复，超过一小时即可安全清理。
    var now = Date.now();
    for (var _d = 0, _e = node_fs_1.default.readdirSync(exports.BACKUP_DIR); _d < _e.length; _d++) {
        var name_1 = _e[_d];
        if (!/\.sqlite\.tmp-/.test(name_1))
            continue;
        var full = node_path_1.default.join(exports.BACKUP_DIR, name_1);
        try {
            if (now - node_fs_1.default.statSync(full).mtimeMs > STALE_TEMP_MS)
                node_fs_1.default.unlinkSync(full);
        }
        catch ( /* ignore */_f) { /* ignore */ }
    }
    if (toRemove.length) {
        console.log("[pm-design] \u5DF2\u6E05\u7406\u65E7\u5907\u4EFD ".concat(toRemove.length, " \u4EFD\uFF0C\u5F53\u524D\u4FDD\u7559 ").concat(keep.length, " \u4EFD\u81EA\u52A8\u6062\u590D\u5907\u4EFD"));
    }
}
/**
 * 备份当前数据库到 data/backups/pm-design-YYYY-MM-DD.sqlite
 * 同一天多次调用会覆盖当日文件；关键操作另存一份带时分的快照，便于同日恢复。
 * 最终最多保留最近 5 份，并受 2 GB 总量软上限约束（至少保留 2 份）。
 */
function performDatabaseBackup(reason) {
    return __awaiter(this, void 0, void 0, function () {
        var day, daily, temp, t, hh, mm, timed, err_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 4, , 5]);
                    if (!node_fs_1.default.existsSync(config_js_1.DB_PATH))
                        return [2 /*return*/, null];
                    node_fs_1.default.mkdirSync(exports.BACKUP_DIR, { recursive: true });
                    day = dayStamp();
                    daily = node_path_1.default.join(exports.BACKUP_DIR, "pm-design-".concat(day, ".sqlite"));
                    temp = "".concat(daily, ".tmp-").concat(process.pid, "-").concat(Date.now());
                    // better-sqlite3 backup 使用 SQLite 在线备份 API，会把 WAL 中已提交事务
                    // 一并复制成一致快照；不能在 WAL 模式下直接 copy 主库文件。
                    return [4 /*yield*/, (0, db_js_1.getDb)().backup(temp)];
                case 1:
                    // better-sqlite3 backup 使用 SQLite 在线备份 API，会把 WAL 中已提交事务
                    // 一并复制成一致快照；不能在 WAL 模式下直接 copy 主库文件。
                    _a.sent();
                    node_fs_1.default.renameSync(temp, daily);
                    if (!(reason !== "startup")) return [3 /*break*/, 3];
                    t = new Date();
                    hh = String(t.getHours()).padStart(2, "0");
                    mm = String(t.getMinutes()).padStart(2, "0");
                    timed = node_path_1.default.join(exports.BACKUP_DIR, "pm-design-".concat(day, "-").concat(hh).concat(mm, "-").concat(reason, ".sqlite"));
                    // daily 已是在线备份 API 生成的一致快照，关键节点从它派生，不能重新
                    // 直接复制仍在写入的 WAL 主库。
                    return [4 /*yield*/, node_fs_1.default.promises.copyFile(daily, timed)];
                case 2:
                    // daily 已是在线备份 API 生成的一致快照，关键节点从它派生，不能重新
                    // 直接复制仍在写入的 WAL 主库。
                    _a.sent();
                    _a.label = 3;
                case 3:
                    pruneOldBackups();
                    console.log("[pm-design] \u6570\u636E\u5E93\u5DF2\u5907\u4EFD (".concat(reason, ") \u2192 ").concat(node_path_1.default.relative(config_js_1.DATA_DIR, daily)));
                    return [2 /*return*/, daily];
                case 4:
                    err_1 = _a.sent();
                    console.warn("[pm-design] 数据库备份失败：", err_1 instanceof Error ? err_1.message : err_1);
                    return [2 /*return*/, null];
                case 5: return [2 /*return*/];
            }
        });
    });
}
var queueBackup = (0, coalescedTask_js_1.coalescedTask)(performDatabaseBackup);
function backupDatabase(reason) {
    if (reason === void 0) { reason = "manual"; }
    return queueBackup(reason);
}
