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
exports.upsertDocumentShare = upsertDocumentShare;
exports.disableDocumentShareByToken = disableDocumentShareByToken;
exports.getDocumentShareByProject = getDocumentShareByProject;
exports.disableDocumentShareByProject = disableDocumentShareByProject;
exports.isLocalShareUrl = isLocalShareUrl;
exports.disableLocalDocumentShares = disableLocalDocumentShares;
exports.listDocumentLibrary = listDocumentLibrary;
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
function upsertDocumentShare(opts) {
    var db = (0, db_js_1.getDb)();
    var t = (0, db_js_1.nowIso)();
    var byToken = db
        .prepare("SELECT id, created_at as createdAt, token, url, path FROM document_library\n       WHERE token = ?")
        .get(opts.token);
    if (byToken) {
        db.prepare("UPDATE document_library\n       SET project_id = ?, project_name = ?, token = ?, url = ?, path = ?,\n           mode = ?, created_by = ?, updated_at = ?, enabled = 1,\n           created_at = ?\n       WHERE id = ?").run(opts.projectId, opts.projectName, opts.token, opts.url, opts.path, opts.mode, opts.createdBy, t, opts.bumpCreatedAt ? t : byToken.createdAt, byToken.id);
        return byToken.id;
    }
    // 同项目已有对外链接：保持原 token，不登记成新链接
    var byProject = db
        .prepare("SELECT id, created_at as createdAt, token, url, path FROM document_library\n       WHERE project_id = ? AND mode = ? AND enabled = 1\n       ORDER BY created_at ASC\n       LIMIT 1")
        .get(opts.projectId, opts.mode);
    if (byProject) {
        db.prepare("UPDATE document_library\n       SET project_name = ?, created_by = ?, updated_at = ?, enabled = 1\n       WHERE id = ?").run(opts.projectName, opts.createdBy, t, byProject.id);
        return byProject.id;
    }
    var id = (0, nanoid_1.nanoid)();
    db.prepare("INSERT INTO document_library\n      (id, project_id, project_name, token, url, path, mode, created_by, created_at, updated_at, enabled)\n     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)").run(id, opts.projectId, opts.projectName, opts.token, opts.url, opts.path, opts.mode, opts.createdBy, t, t);
    return id;
}
function disableDocumentShareByToken(token) {
    (0, db_js_1.getDb)()
        .prepare("UPDATE document_library SET enabled = 0, updated_at = ? WHERE token = ? AND enabled = 1")
        .run((0, db_js_1.nowIso)(), token);
}
/** 按项目取当前账号可见的对外分享链接（用于复用旧 token） */
function getDocumentShareByProject(userId, projectId) {
    var pid = String(projectId || "").trim();
    if (!pid || !userId)
        return null;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT d.id, d.project_id as projectId, d.project_name as projectName,\n              d.token, d.url, d.path, d.mode, d.created_by as createdBy,\n              COALESCE(u.display_name, '') as createdByName,\n              d.created_at as createdAt, d.updated_at as updatedAt, d.enabled\n       FROM document_library d\n       LEFT JOIN users u ON u.id = d.created_by\n       WHERE d.project_id = ? AND d.enabled = 1\n         AND (\n           d.created_by = ?\n           OR EXISTS (\n             SELECT 1 FROM project_members pm\n             WHERE pm.project_id = d.project_id AND pm.user_id = ?\n           )\n         )\n       ORDER BY d.updated_at DESC\n       LIMIT 1")
        .get(pid, userId, userId);
    if (!(row === null || row === void 0 ? void 0 : row.token) || isLocalShareUrl(row.url))
        return null;
    return {
        id: row.id,
        projectId: row.projectId,
        projectName: row.projectName,
        token: row.token,
        url: row.url,
        path: row.path || "/share/".concat(row.token),
        mode: row.mode === "project" ? "project" : "snapshot",
        createdBy: row.createdBy,
        createdByName: row.createdByName || "",
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        enabled: Boolean(row.enabled),
    };
}
function disableDocumentShareByProject(projectId, mode) {
    if (mode) {
        (0, db_js_1.getDb)()
            .prepare("UPDATE document_library SET enabled = 0, updated_at = ?\n         WHERE project_id = ? AND mode = ? AND enabled = 1")
            .run((0, db_js_1.nowIso)(), projectId, mode);
        return;
    }
    (0, db_js_1.getDb)()
        .prepare("UPDATE document_library SET enabled = 0, updated_at = ?\n       WHERE project_id = ? AND enabled = 1")
        .run((0, db_js_1.nowIso)(), projectId);
}
/** 本机地址不算对外分享链接，文档库不展示 */
function isLocalShareUrl(url) {
    try {
        var u = new URL(String(url || "").trim());
        var host = u.hostname.toLowerCase();
        return (host === "localhost" ||
            host === "127.0.0.1" ||
            host === "0.0.0.0" ||
            host === "::1" ||
            host.endsWith(".local"));
    }
    catch (_a) {
        return true;
    }
}
/** 关掉历史上误登记的本机链接 */
function disableLocalDocumentShares() {
    var db = (0, db_js_1.getDb)();
    var rows = db
        .prepare("SELECT id, url FROM document_library WHERE enabled = 1")
        .all();
    var t = (0, db_js_1.nowIso)();
    for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
        var r = rows_1[_i];
        if (isLocalShareUrl(r.url)) {
            db.prepare("UPDATE document_library SET enabled = 0, updated_at = ? WHERE id = ?").run(t, r.id);
        }
    }
}
function listDocumentLibrary(opts) {
    var _a, _b;
    var page = Math.max(1, Number(opts.page) || 1);
    var pageSize = Math.min(500, Math.max(1, Number(opts.pageSize) || 12));
    var offset = (page - 1) * pageSize;
    var q = String(opts.q || "").trim();
    var like = q ? "%".concat(q.replace(/[%_]/g, ""), "%") : "";
    var db = (0, db_js_1.getDb)();
    // 只列对外分享链接：远程快照，或带公网地址的条目（排除 localhost）
    var where = "\n    d.enabled = 1\n    AND d.url NOT LIKE '%://localhost%'\n    AND d.url NOT LIKE '%://127.0.0.1%'\n    AND d.url NOT LIKE '%://0.0.0.0%'\n    AND d.url NOT LIKE '%://[::1]%'\n    AND (\n      d.created_by = ?\n      OR d.project_id IN (\n        SELECT project_id FROM project_members WHERE user_id = ?\n      )\n    )\n    ".concat(like ? "AND d.project_name LIKE ?" : "", "\n  ");
    var params = like
        ? [opts.userId, opts.userId, like]
        : [opts.userId, opts.userId];
    var totalRow = (_a = db
        .prepare("SELECT COUNT(*) as c FROM document_library d WHERE ".concat(where)))
        .get.apply(_a, params);
    var rows = (_b = db
        .prepare("SELECT d.id, d.project_id as projectId, d.project_name as projectName,\n              d.token, d.url, d.path, d.mode, d.created_by as createdBy,\n              d.created_at as createdAt, d.updated_at as updatedAt, d.enabled,\n              COALESCE(u.display_name, u.username, '') as createdByName\n       FROM document_library d\n       LEFT JOIN users u ON u.id = d.created_by\n       WHERE ".concat(where, "\n       ORDER BY d.created_at DESC\n       LIMIT ? OFFSET ?")))
        .all.apply(_b, __spreadArray(__spreadArray([], params, false), [pageSize, offset], false));
    return {
        items: rows.map(function (r) { return ({
            id: r.id,
            projectId: r.projectId,
            projectName: r.projectName,
            token: r.token,
            url: r.url,
            path: r.path,
            mode: r.mode,
            createdBy: r.createdBy,
            createdByName: r.createdByName || "未知",
            createdAt: r.createdAt,
            updatedAt: r.updatedAt,
            enabled: Boolean(r.enabled),
        }); }),
        total: Number(totalRow === null || totalRow === void 0 ? void 0 : totalRow.c) || 0,
        page: page,
        pageSize: pageSize,
    };
}
