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
exports.MAX_SNAPSHOTS_PER_PROJECT = exports.PROJECT_SNAPSHOT_INTERVAL_MS = void 0;
exports.currentProjectSnapshotHash = currentProjectSnapshotHash;
exports.buildProjectAutoSnapshot = buildProjectAutoSnapshot;
exports.recordProjectAutoSnapshot = recordProjectAutoSnapshot;
exports.tickProjectAutoSnapshots = tickProjectAutoSnapshots;
exports.startProjectSnapshotScheduler = startProjectSnapshotScheduler;
exports.listProjectSnapshots = listProjectSnapshots;
exports.summarizeProjectSnapshot = summarizeProjectSnapshot;
exports.getProjectSnapshot = getProjectSnapshot;
exports.restoreProjectAutoSnapshot = restoreProjectAutoSnapshot;
var snapshotPayload_js_1 = require("./snapshotPayload.js");
var snapshotBindingRestore_js_1 = require("./snapshotBindingRestore.js");
/**
 * 项目自动快照：约每 10 分钟落一份（需求清单 + PRD + 原型 + 影响范围绑定），
 * 与「版本 versions」（分享上传时记录）分开。
 */
var nanoid_1 = require("nanoid");
var node_crypto_1 = require("node:crypto");
var activity_js_1 = require("./activity.js");
var db_js_1 = require("./db.js");
var documents_js_1 = require("./documents.js");
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
var chatRuns_js_1 = require("./chatRuns.js");
var scopeBindings_js_1 = require("./scopeBindings.js");
var versions_js_1 = require("./versions.js");
/** 自动快照间隔（毫秒） */
exports.PROJECT_SNAPSHOT_INTERVAL_MS = 10 * 60 * 1000;
/** 每个项目最多保留多久（毫秒）；超时删除 */
var RETAIN_MS = 7 * 24 * 60 * 60 * 1000;
/** 高频编辑时限制单项目副本数，正式文档和 versions 不受影响。 */
exports.MAX_SNAPSHOTS_PER_PROJECT = 100;
function hashPayload(payload) {
    return (0, node_crypto_1.createHash)("sha256")
        .update(JSON.stringify({
        requirements: payload.requirements,
        prd: payload.prd,
        prototype: payload.prototype,
        bindings: payload.bindings,
        navOrder: payload.navOrder,
    }))
        .digest("hex")
        .slice(0, 32);
}
/** 当前正式数据的内容指纹，供前端把“回退一步”定位到真正的上一份快照。 */
function currentProjectSnapshotHash(projectId) {
    return hashPayload(buildProjectAutoSnapshot(projectId));
}
function buildProjectAutoSnapshot(projectId) {
    return (0, db_js_1.getDb)().transaction(function () {
        var _a;
        var docs = (0, versions_js_1.buildDocSnapshot)(projectId);
        var row = (0, db_js_1.getDb)()
            .prepare("SELECT bindings_json as bindingsJson, revision\n         FROM scope_bindings WHERE project_id = ?")
            .get(projectId);
        var parsed = (0, snapshotPayload_js_1.readSnapshotBindings)((row === null || row === void 0 ? void 0 : row.bindingsJson) || "[]");
        return __assign(__assign({}, docs), { bindings: parsed.bindings, navOrder: parsed.navOrder, bindingsRevision: (_a = row === null || row === void 0 ? void 0 : row.revision) !== null && _a !== void 0 ? _a : 0 });
    })();
}
function hasMeaningfulContent(payload) {
    return (Boolean(payload.requirements.trim()) ||
        Boolean(payload.prd.trim()) ||
        (0, versions_js_1.isMeaningfulPrototype)(payload.prototype) ||
        payload.bindings.length > 0);
}
function getLatestSnapshotHash(projectId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT content_hash as contentHash FROM project_snapshots\n       WHERE project_id = ?\n       ORDER BY created_at DESC LIMIT 1")
        .get(projectId);
    return (row === null || row === void 0 ? void 0 : row.contentHash) || null;
}
/** 为单个项目写快照；内容与上一份相同则跳过 */
function recordProjectAutoSnapshot(projectId, reason) {
    if (reason === void 0) { reason = "interval"; }
    var payload = buildProjectAutoSnapshot(projectId);
    if (!hasMeaningfulContent(payload))
        return null;
    var contentHash = hashPayload(payload);
    if (getLatestSnapshotHash(projectId) === contentHash)
        return null;
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO project_snapshots\n         (id, project_id, created_at, reason, snapshot_json, content_hash)\n       VALUES (?, ?, ?, ?, ?, ?)")
        .run(id, projectId, t, reason, JSON.stringify(payload), contentHash);
    return {
        id: id,
        projectId: projectId,
        createdAt: t,
        reason: reason,
        contentHash: contentHash,
    };
}
function pruneOldSnapshots() {
    var cutoff = new Date(Date.now() - RETAIN_MS).toISOString();
    (0, db_js_1.getDb)()
        .prepare("DELETE FROM project_snapshots WHERE created_at < ?")
        .run(cutoff);
    var projects = (0, db_js_1.getDb)().prepare("SELECT DISTINCT project_id as projectId FROM project_snapshots").all();
    var pruneOverflow = (0, db_js_1.getDb)().prepare("DELETE FROM project_snapshots\n     WHERE project_id = ? AND id NOT IN (\n       SELECT id FROM project_snapshots WHERE project_id = ?\n       ORDER BY created_at DESC LIMIT ?\n     )");
    var tx = (0, db_js_1.getDb)().transaction(function () {
        for (var _i = 0, projects_1 = projects; _i < projects_1.length; _i++) {
            var projectId = projects_1[_i].projectId;
            pruneOverflow.run(projectId, projectId, exports.MAX_SNAPSHOTS_PER_PROJECT);
        }
    });
    tx();
}
/**
 * 扫描所有项目：有变更则各落一份快照。
 * 由定时器每 10 分钟调用。
 */
function tickProjectAutoSnapshots() {
    var projects = (0, db_js_1.getDb)()
        .prepare("SELECT id FROM projects")
        .all();
    var recorded = 0;
    for (var _i = 0, projects_2 = projects; _i < projects_2.length; _i++) {
        var p = projects_2[_i];
        try {
            if (recordProjectAutoSnapshot(p.id, "interval"))
                recorded += 1;
        }
        catch (err) {
            console.warn("[pm-design] \u9879\u76EE\u5FEB\u7167\u5931\u8D25 ".concat(p.id, ":"), err instanceof Error ? err.message : err);
        }
    }
    try {
        pruneOldSnapshots();
    }
    catch (_a) {
        /* ignore */
    }
    try {
        var removed = (0, chatRuns_js_1.pruneChatRunHistory)();
        if (removed.events || removed.runs) {
            console.log("[pm-design] \u5DF2\u6E05\u7406\u8FC7\u671F\u4EFB\u52A1\uFF1A".concat(removed.events, " \u6761\u8FC7\u7A0B\u4E8B\u4EF6\uFF0C").concat(removed.runs, " \u4E2A\u4EFB\u52A1"));
        }
    }
    catch (_b) {
        /* ignore */
    }
    return { scanned: projects.length, recorded: recorded };
}
var timer = null;
/** 启动后延迟一会再开跑，避免拖慢冷启动 */
function startProjectSnapshotScheduler() {
    if (timer)
        return;
    var delay = 30000;
    setTimeout(function () {
        try {
            var r = tickProjectAutoSnapshots();
            if (r.recorded) {
                console.log("[pm-design] \u81EA\u52A8\u5FEB\u7167\uFF1A\u626B\u63CF ".concat(r.scanned, " \u4E2A\u9879\u76EE\uFF0C\u65B0\u5EFA ").concat(r.recorded, " \u4EFD"));
            }
        }
        catch (err) {
            console.warn("[pm-design] 首次自动快照失败：", err instanceof Error ? err.message : err);
        }
        timer = setInterval(function () {
            try {
                var r = tickProjectAutoSnapshots();
                if (r.recorded) {
                    console.log("[pm-design] \u81EA\u52A8\u5FEB\u7167\uFF1A\u626B\u63CF ".concat(r.scanned, " \u4E2A\u9879\u76EE\uFF0C\u65B0\u5EFA ").concat(r.recorded, " \u4EFD"));
                }
            }
            catch (err) {
                console.warn("[pm-design] 自动快照失败：", err instanceof Error ? err.message : err);
            }
        }, exports.PROJECT_SNAPSHOT_INTERVAL_MS);
        if (typeof timer.unref === "function")
            timer.unref();
    }, delay);
}
function listProjectSnapshots(projectId, limit) {
    if (limit === void 0) { limit = 80; }
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT id,\n              created_at as createdAt,\n              reason,\n              content_hash as contentHash,\n              snapshot_json as snapshotJson\n       FROM project_snapshots\n       WHERE project_id = ?\n       ORDER BY created_at DESC\n       LIMIT ?")
        .all(projectId, Math.min(200, Math.max(1, limit)));
    var out = [];
    for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
        var row = rows_1[_i];
        var requirementsLen = 0;
        var prdLen = 0;
        var prototypeLen = 0;
        try {
            var raw = String(row.snapshotJson || "");
            // 损坏的非 UTF-8 / 非 JSON 快照：跳过，避免整页 500
            if (!raw.trim() || !(raw.trimStart().startsWith("{") || raw.trimStart().startsWith("["))) {
                continue;
            }
            var snap = JSON.parse(raw);
            requirementsLen = String(snap.requirements || "").length;
            prdLen = String(snap.prd || "").length;
            prototypeLen = String(snap.prototype || "").length;
        }
        catch (_a) {
            // 单条坏快照不拖垮列表
            continue;
        }
        out.push({
            id: row.id,
            createdAt: row.createdAt,
            reason: row.reason,
            contentHash: row.contentHash,
            requirementsLen: requirementsLen,
            prdLen: prdLen,
            prototypeLen: prototypeLen,
        });
    }
    return out;
}
/** 快照预览摘要（不含整份原型 HTML，避免接口过大） */
function summarizeProjectSnapshot(snap) {
    var prd = String(snap.prd || "");
    var requirements = String(snap.requirements || "");
    var prototype = String(snap.prototype || "");
    var prdHeadings = [];
    var seen = new Set();
    for (var _i = 0, _a = prd.split(/\r?\n/); _i < _a.length; _i++) {
        var line = _a[_i];
        var m = line.match(/^##\s+(.+?)\s*$/);
        if (!m)
            continue;
        var t = m[1].replace(/[*_`]/g, "").trim();
        if (!t || seen.has(t))
            continue;
        seen.add(t);
        prdHeadings.push(t);
    }
    var scopeTitles = (snap.bindings || [])
        .map(function (b) { return String((b === null || b === void 0 ? void 0 : b.title) || "").trim(); })
        .filter(Boolean);
    return {
        requirementsLen: requirements.length,
        prdLen: prd.length,
        prototypeLen: prototype.length,
        prdHeadings: prdHeadings,
        scopeTitles: scopeTitles,
        requirementsPreview: requirements.slice(0, 4000),
        prdPreview: prd.slice(0, 8000),
        hasPrototype: prototype.length > 80,
    };
}
function getProjectSnapshot(projectId, snapshotId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, created_at as createdAt, reason, snapshot_json as snapshotJson,\n              content_hash as contentHash\n       FROM project_snapshots\n       WHERE id = ? AND project_id = ?")
        .get(snapshotId, projectId);
    if (!row)
        return null;
    try {
        var snapshot = JSON.parse(row.snapshotJson);
        return {
            id: row.id,
            createdAt: row.createdAt,
            reason: row.reason,
            contentHash: row.contentHash,
            snapshot: snapshot,
        };
    }
    catch (_a) {
        return null;
    }
}
/** 用自动快照恢复文档 + 影响范围绑定 */
function restoreProjectAutoSnapshot(projectId, snapshotId, userId) {
    var _a;
    var hit = getProjectSnapshot(projectId, snapshotId);
    if (!hit)
        throw new Error("快照不存在");
    var snap = hit.snapshot;
    var existingBinding = (0, db_js_1.getDb)().prepare('SELECT bindings_json as bindingsJson, revision FROM scope_bindings WHERE project_id = ?').get(projectId);
    // Resolve legacy omissions before any writes. Do not erase drawings/background
    // because a prior desktop version did not know those payload fields.
    var bindings = (0, snapshotBindingRestore_js_1.restoreSnapshotBindings)(Array.isArray(snap.bindings) ? snap.bindings : [], (0, scopeBindings_js_1.parseBindingsJson)((existingBinding === null || existingBinding === void 0 ? void 0 : existingBinding.bindingsJson) || '[]').bindings);
    // Validate before any document is changed; a damaged snapshot must not
    // partially restore requirements/PRD and then fail on the prototype.
    (0, prototypeSanitize_js_1.sanitizePrototypeContent)(snap.prototype || "");
    var documents = {};
    for (var _i = 0, _b = ["requirements", "prd", "prototype"]; _i < _b.length; _i++) {
        var type = _b[_i];
        var content = type === "requirements"
            ? (_a = snap.requirements) !== null && _a !== void 0 ? _a : ""
            : type === "prd"
                ? snap.prd
                : snap.prototype;
        documents[type] = (0, documents_js_1.saveDocumentContent)(projectId, type, content, userId, {
            autoVersion: false,
            allowPrototypeRollback: true,
        });
    }
    var t = (0, db_js_1.nowIso)();
    var navOrder = Array.isArray(snap.navOrder) ? snap.navOrder : [];
    var currentBinding = (0, db_js_1.getDb)()
        .prepare("SELECT revision FROM scope_bindings WHERE project_id = ?")
        .get(projectId);
    // 恢复是一次新的正式写入，revision 只能递增，不能退回快照当时的值。
    var nextRev = Math.max(Number((currentBinding === null || currentBinding === void 0 ? void 0 : currentBinding.revision) || 0), Number(snap.bindingsRevision || 0)) + 1;
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)\n       VALUES (?, ?, ?, ?)\n       ON CONFLICT(project_id) DO UPDATE SET\n         bindings_json = excluded.bindings_json,\n         revision = excluded.revision,\n         updated_at = excluded.updated_at")
        .run(projectId, JSON.stringify({ bindings: bindings, navOrder: navOrder }), nextRev, t);
    (0, activity_js_1.addActivity)(projectId, userId, "恢复自动快照", "\u6062\u590D\u5230 ".concat(new Date(hit.createdAt).toLocaleString(), " \u7684\u81EA\u52A8\u5FEB\u7167"));
    return {
        id: hit.id,
        createdAt: hit.createdAt,
        bindingsRevision: nextRev,
        documents: documents,
        bindings: bindings,
        navOrder: navOrder,
    };
}
