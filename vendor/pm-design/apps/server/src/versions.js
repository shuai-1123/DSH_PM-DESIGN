"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildDocSnapshot = buildDocSnapshot;
exports.createVersion = createVersion;
exports.isMeaningfulPrototype = isMeaningfulPrototype;
exports.recordVersionAfterShareUpload = recordVersionAfterShareUpload;
exports.recordVersionAfterPrototypeComplete = recordVersionAfterPrototypeComplete;
var documentRevision_js_1 = require("./documentRevision.js");
var nanoid_1 = require("nanoid");
var activity_js_1 = require("./activity.js");
var db_js_1 = require("./db.js");
function buildDocSnapshot(projectId) {
    var _a, _b, _c;
    var docs = (0, db_js_1.getDb)()
        .prepare("SELECT type, content, revision FROM documents WHERE project_id = ?")
        .all(projectId);
    return {
        requirements: ((_a = docs.find(function (d) { return d.type === "requirements"; })) === null || _a === void 0 ? void 0 : _a.content) || "",
        prd: ((_b = docs.find(function (d) { return d.type === "prd"; })) === null || _b === void 0 ? void 0 : _b.content) || "",
        prototype: ((_c = docs.find(function (d) { return d.type === "prototype"; })) === null || _c === void 0 ? void 0 : _c.content) || "",
        revisions: {
            requirements: (0, documentRevision_js_1.documentBaseRevision)(docs.find(function (d) { return d.type === "requirements"; })),
            prd: (0, documentRevision_js_1.documentBaseRevision)(docs.find(function (d) { return d.type === "prd"; })),
            prototype: (0, documentRevision_js_1.documentBaseRevision)(docs.find(function (d) { return d.type === "prototype"; })),
        },
    };
}
function snapshotsEqual(a, b) {
    return (a.requirements === b.requirements &&
        a.prd === b.prd &&
        a.prototype === b.prototype);
}
function getLatestVersionRow(projectId) {
    return (0, db_js_1.getDb)()
        .prepare("SELECT id, label, created_at as createdAt, snapshot_json as snapshotJson\n       FROM versions\n       WHERE project_id = ?\n       ORDER BY created_at DESC\n       LIMIT 1")
        .get(projectId);
}
function createVersion(projectId, userId, label, note, options) {
    var _a;
    var snapshot = (_a = options === null || options === void 0 ? void 0 : options.snapshot) !== null && _a !== void 0 ? _a : buildDocSnapshot(projectId);
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO versions (id, project_id, label, note, created_by, created_at, snapshot_json)\n       VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(id, projectId, label, note, userId, t, JSON.stringify(snapshot));
    (0, db_js_1.getDb)().prepare("UPDATE projects SET updated_at = ? WHERE id = ?").run(t, projectId);
    if ((options === null || options === void 0 ? void 0 : options.logActivity) !== false) {
        (0, activity_js_1.addActivity)(projectId, userId, "打版本", label);
    }
    return { id: id, label: label, note: note, createdAt: t, snapshot: snapshot };
}
/** 判断原型是否已真正生成（空壳 / 默认占位不算） */
function isMeaningfulPrototype(content) {
    var t = (content || "").trim();
    if (t.length < 80)
        return false;
    return (/<!DOCTYPE html|<html[\s>]|\.screen|\.modal|\.drawer/i.test(t) ||
        t.length >= 500);
}
/**
 * 在「分享上传 / 重新上传最新内容」成功后调用：冻结当前需求清单 + PRD + 原型。
 * - 生成原型或单独保存文档时不再自动打版本
 * - 日常防丢靠 project_snapshots（约每 10 分钟），不要往 versions 里灌定时数据
 * - 若最新版本已与当前内容相同，则跳过
 */
function recordVersionAfterShareUpload(projectId, userId) {
    var current = buildDocSnapshot(projectId);
    var hasContent = Boolean(current.requirements.trim()) ||
        Boolean(current.prd.trim()) ||
        isMeaningfulPrototype(current.prototype);
    if (!hasContent)
        return null;
    var latest = getLatestVersionRow(projectId);
    if (latest) {
        var latestSnap = JSON.parse(latest.snapshotJson);
        if (snapshotsEqual(latestSnap, current))
            return null;
    }
    return createVersion(projectId, userId, "自动 · 分享上传", "分享上传当前内容后冻结的快照（需求清单 + PRD + 原型）", { logActivity: false, snapshot: current });
}
/** @deprecated 保留旧名，避免外部引用报错；请改用 recordVersionAfterShareUpload */
function recordVersionAfterPrototypeComplete(projectId, userId) {
    return recordVersionAfterShareUpload(projectId, userId);
}
