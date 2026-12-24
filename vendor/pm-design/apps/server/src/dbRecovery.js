"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureUsableDatabaseBeforeOpen = ensureUsableDatabaseBeforeOpen;
var better_sqlite3_1 = require("better-sqlite3");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
function isCorruption(error) {
    var message = error instanceof Error ? error.message : String(error || "");
    var code = error && typeof error === "object" && "code" in error
        ? String(error.code || "")
        : "";
    return code === "SQLITE_CORRUPT" || code === "SQLITE_NOTADB" || /malformed|not a database/i.test(message);
}
function probeBusinessReads(database) {
    var tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    var names = new Set(tables.map(function (row) { return row.name; }));
    if (!names.has("projects"))
        return;
    // 覆盖首页项目列表及最常写的大表。比每次启动跑完整 quick_check 快，
    // 同时能捕获“能打开数据库但业务查询命中坏页”的情况。
    database.prepare("\n    SELECT p.id,\n      (SELECT COUNT(*) FROM project_members m WHERE m.project_id=p.id),\n      (SELECT COUNT(*) FROM versions v WHERE v.project_id=p.id),\n      (SELECT length(content) FROM documents d WHERE d.project_id=p.id AND d.type='prototype')\n    FROM projects p ORDER BY p.updated_at DESC\n  ").all();
    for (var _i = 0, _a = ["project_snapshots", "chat_runs", "chat_run_events"]; _i < _a.length; _i++) {
        var table = _a[_i];
        if (names.has(table))
            database.prepare("SELECT COUNT(*) FROM ".concat(table)).get();
    }
}
function validateBackup(file) {
    var candidate = new better_sqlite3_1.default(file, { readonly: true, fileMustExist: true });
    try {
        var result = String(candidate.pragma("quick_check", { simple: true }) || "");
        if (result.toLowerCase() !== "ok")
            return false;
        probeBusinessReads(candidate);
        return true;
    }
    finally {
        candidate.close();
    }
}
function restoreNewestValidBackup() {
    var backupDir = node_path_1.default.join(config_js_1.DATA_DIR, "backups");
    if (!node_fs_1.default.existsSync(backupDir))
        return null;
    var candidates = node_fs_1.default.readdirSync(backupDir)
        .filter(function (name) { return /^pm-design-.+\.sqlite$/.test(name) && !/corrupt/i.test(name); })
        .map(function (name) { return node_path_1.default.join(backupDir, name); })
        .sort(function (a, b) { return node_fs_1.default.statSync(b).mtimeMs - node_fs_1.default.statSync(a).mtimeMs; });
    for (var _i = 0, candidates_1 = candidates; _i < candidates_1.length; _i++) {
        var candidate = candidates_1[_i];
        try {
            if (!validateBackup(candidate))
                continue;
            var stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
            var damaged = "".concat(config_js_1.DB_PATH, ".corrupt-").concat(stamp);
            for (var _a = 0, _b = ["", "-wal", "-shm"]; _a < _b.length; _a++) {
                var suffix = _b[_a];
                var source = "".concat(config_js_1.DB_PATH).concat(suffix);
                if (node_fs_1.default.existsSync(source))
                    node_fs_1.default.renameSync(source, "".concat(damaged).concat(suffix));
            }
            var temp = "".concat(config_js_1.DB_PATH, ".restore-").concat(process.pid);
            node_fs_1.default.copyFileSync(candidate, temp);
            node_fs_1.default.renameSync(temp, config_js_1.DB_PATH);
            console.warn("[pm-design] \u68C0\u6D4B\u5230\u6570\u636E\u5E93\u635F\u574F\uFF0C\u5DF2\u81EA\u52A8\u6062\u590D\uFF1A".concat(node_path_1.default.basename(candidate)));
            return candidate;
        }
        catch (error) {
            console.warn("[pm-design] \u5907\u4EFD\u4E0D\u53EF\u7528 ".concat(node_path_1.default.basename(candidate), ":"), error instanceof Error ? error.message : error);
        }
    }
    return null;
}
/** 启动前验证常用业务读取；损坏时自动选取最近一份完整备份。 */
function ensureUsableDatabaseBeforeOpen() {
    if (!node_fs_1.default.existsSync(config_js_1.DB_PATH) || node_fs_1.default.statSync(config_js_1.DB_PATH).size === 0)
        return;
    var database = null;
    try {
        database = new better_sqlite3_1.default(config_js_1.DB_PATH, { readonly: true, fileMustExist: true });
        probeBusinessReads(database);
    }
    catch (error) {
        if (!isCorruption(error))
            throw error;
        database === null || database === void 0 ? void 0 : database.close();
        database = null;
        if (!restoreNewestValidBackup()) {
            throw new Error("数据库已损坏，且未找到完整可用的自动备份");
        }
    }
    finally {
        database === null || database === void 0 ? void 0 : database.close();
    }
}
