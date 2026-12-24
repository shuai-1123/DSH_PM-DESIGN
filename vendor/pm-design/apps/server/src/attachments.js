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
exports.getAttachmentAbsolutePath = getAttachmentAbsolutePath;
exports.isImageAttachment = isImageAttachment;
exports.resolveChatImagePaths = resolveChatImagePaths;
exports.saveAttachment = saveAttachment;
exports.listProjectFileAttachments = listProjectFileAttachments;
exports.deleteAttachment = deleteAttachment;
exports.getAttachmentsByIds = getAttachmentsByIds;
exports.readAttachmentFile = readAttachmentFile;
exports.normalizeShareAttachments = normalizeShareAttachments;
exports.rewriteAttachmentUrlsForShare = rewriteAttachmentUrlsForShare;
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var nanoid_1 = require("nanoid");
var config_js_1 = require("./config.js");
var db_js_1 = require("./db.js");
function attachmentsDir(projectId) {
    return node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId, "attachments");
}
function getAttachmentAbsolutePath(projectId, storagePath) {
    return node_path_1.default.join(attachmentsDir(projectId), storagePath);
}
/** 是否为图片附件（可走 CLI --image） */
function isImageAttachment(row) {
    if (/^image\//i.test(String(row.mime || "")))
        return true;
    return /\.(png|jpe?g|webp|gif|bmp|heic|tiff?)$/i.test(String(row.filename || ""));
}
/**
 * 解析本轮图片附件的本机绝对路径，供 Hermes/Codex --image 使用。
 * Hermes 再复制一份到 ~/.hermes/images，提高识图成功率。
 */
function resolveChatImagePaths(projectId, rows, opts) {
    var _a;
    var out = [];
    for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
        var row = rows_1[_i];
        if (!isImageAttachment(row))
            continue;
        var storage = row.storagePath ||
            ((_a = (0, db_js_1.getDb)()
                .prepare("SELECT storage_path as storagePath FROM attachments WHERE project_id = ? AND id = ?")
                .get(projectId, row.id)) === null || _a === void 0 ? void 0 : _a.storagePath);
        if (!storage)
            continue;
        var abs = getAttachmentAbsolutePath(projectId, storage);
        if (!node_fs_1.default.existsSync(abs))
            continue;
        if (opts === null || opts === void 0 ? void 0 : opts.forHermes) {
            try {
                var hermesDir = node_path_1.default.join(node_os_1.default.homedir(), ".hermes", "images");
                node_fs_1.default.mkdirSync(hermesDir, { recursive: true });
                var dest = node_path_1.default.join(hermesDir, "pm-chat-".concat(row.id, "_").concat(node_path_1.default.basename(row.filename)));
                node_fs_1.default.copyFileSync(abs, dest);
                out.push(dest);
                continue;
            }
            catch (_b) {
                /* 退回项目内路径 */
            }
        }
        out.push(abs);
    }
    return out;
}
function ensureAttachmentTables() {
    var db = (0, db_js_1.getDb)();
    db.exec("\n    CREATE TABLE IF NOT EXISTS attachments (\n      id TEXT PRIMARY KEY,\n      project_id TEXT NOT NULL,\n      filename TEXT NOT NULL,\n      mime TEXT NOT NULL DEFAULT 'application/octet-stream',\n      size INTEGER NOT NULL DEFAULT 0,\n      storage_path TEXT NOT NULL,\n      extracted_text TEXT NOT NULL DEFAULT '',\n      created_by TEXT,\n      created_at TEXT NOT NULL,\n      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE\n    );\n  ");
    var cols = db.prepare("PRAGMA table_info(attachments)").all();
    if (!cols.some(function (c) { return c.name === "kind"; })) {
        // media=聊天/正文插图；file=需求附件（可上传删除、分享下载）
        db.exec("ALTER TABLE attachments ADD COLUMN kind TEXT NOT NULL DEFAULT 'media'");
    }
}
function isTextish(filename, mime) {
    var lower = filename.toLowerCase();
    if (/\.(md|markdown|txt|text|csv|json|ts|tsx|js|jsx|css|html|xml|yml|yaml|log)$/.test(lower)) {
        return true;
    }
    return /^text\//.test(mime) || mime === "application/json";
}
function saveAttachment(opts) {
    ensureAttachmentTables();
    var filename = node_path_1.default
        .basename(opts.filename || "file")
        .replace(/[^\w.\u4e00-\u9fff()-]+/g, "_");
    var mime = (opts.mime || "application/octet-stream").slice(0, 120);
    var kind = opts.kind === "file" ? "file" : "media";
    var dir = attachmentsDir(opts.projectId);
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    var bytes;
    if (opts.binaryBase64) {
        bytes = Buffer.from(opts.content.replace(/^data:[^;]+;base64,/, ""), "base64");
    }
    else {
        bytes = Buffer.from(opts.content, "utf8");
    }
    if (bytes.length > 8 * 1024 * 1024) {
        throw new Error("附件请控制在 8MB 以内");
    }
    var id = (0, nanoid_1.nanoid)();
    var storagePath = "".concat(id, "_").concat(filename);
    node_fs_1.default.writeFileSync(node_path_1.default.join(dir, storagePath), bytes);
    var extracted = "";
    if (isTextish(filename, mime) && !opts.binaryBase64) {
        extracted = opts.content.slice(0, 100000);
    }
    else if (isTextish(filename, mime) && opts.binaryBase64) {
        try {
            extracted = bytes.toString("utf8").slice(0, 100000);
        }
        catch (_a) {
            extracted = "";
        }
    }
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO attachments\n       (id, project_id, filename, mime, size, storage_path, extracted_text, created_by, created_at, kind)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, opts.projectId, filename, mime, bytes.length, storagePath, extracted, opts.userId, t, kind);
    return {
        id: id,
        projectId: opts.projectId,
        filename: filename,
        mime: mime,
        size: bytes.length,
        extractedText: extracted,
        createdAt: t,
        kind: kind,
    };
}
/** 列出项目需求附件（kind=file） */
function listProjectFileAttachments(projectId) {
    ensureAttachmentTables();
    return (0, db_js_1.getDb)()
        .prepare("SELECT id, project_id as projectId, filename, mime, size,\n              storage_path as storagePath,\n              extracted_text as extractedText, created_at as createdAt, kind\n       FROM attachments\n       WHERE project_id = ? AND kind = 'file'\n       ORDER BY created_at DESC")
        .all(projectId);
}
/** 删除附件（含磁盘文件） */
function deleteAttachment(projectId, attachmentId) {
    ensureAttachmentTables();
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT storage_path as storagePath FROM attachments\n       WHERE project_id = ? AND id = ?")
        .get(projectId, attachmentId);
    if (!row)
        return false;
    (0, db_js_1.getDb)()
        .prepare("DELETE FROM attachments WHERE project_id = ? AND id = ?")
        .run(projectId, attachmentId);
    if (row.storagePath) {
        try {
            var abs = getAttachmentAbsolutePath(projectId, row.storagePath);
            if (node_fs_1.default.existsSync(abs))
                node_fs_1.default.unlinkSync(abs);
        }
        catch (_a) {
            /* ignore */
        }
    }
    return true;
}
function getAttachmentsByIds(projectId, ids) {
    ensureAttachmentTables();
    if (!ids.length)
        return [];
    var db = (0, db_js_1.getDb)();
    var stmt = db.prepare("SELECT id, project_id as projectId, filename, mime, size,\n            storage_path as storagePath,\n            extracted_text as extractedText, created_at as createdAt\n     FROM attachments WHERE project_id = ? AND id = ?");
    var out = [];
    for (var _i = 0, ids_1 = ids; _i < ids_1.length; _i++) {
        var id = ids_1[_i];
        var row = stmt.get(projectId, id);
        if (row)
            out.push(row);
    }
    return out;
}
/** 读取附件文件字节，供 HTTP 下载 / 分享页展示 */
function readAttachmentFile(projectId, attachmentId) {
    ensureAttachmentTables();
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT filename, mime, storage_path as storagePath\n       FROM attachments WHERE project_id = ? AND id = ?")
        .get(projectId, attachmentId);
    if (!(row === null || row === void 0 ? void 0 : row.storagePath))
        return null;
    var abs = getAttachmentAbsolutePath(projectId, row.storagePath);
    if (!node_fs_1.default.existsSync(abs))
        return null;
    return {
        filename: row.filename,
        mime: row.mime || "application/octet-stream",
        bytes: node_fs_1.default.readFileSync(abs),
    };
}
/** 规范化分享快照里的附件表 */
function normalizeShareAttachments(raw) {
    if (!raw || typeof raw !== "object")
        return {};
    var out = {};
    for (var _i = 0, _a = Object.entries(raw); _i < _a.length; _i++) {
        var _b = _a[_i], id = _b[0], val = _b[1];
        var key = String(id || "").trim();
        if (!key || !val || typeof val !== "object")
            continue;
        var o = val;
        var contentBase64 = String(o.contentBase64 || o.content || "").trim();
        var assetKey = typeof o.assetKey === 'string' && /^[a-f0-9]{64}$/.test(o.assetKey) ? o.assetKey : undefined;
        if (!contentBase64 && !assetKey)
            continue;
        var kind = o.kind === "file" || o.kind === "media" ? o.kind : undefined;
        out[key] = __assign(__assign(__assign({ filename: String(o.filename || key).slice(0, 200), mime: String(o.mime || "application/octet-stream").slice(0, 120) }, (assetKey ? { assetKey: assetKey } : {})), { contentBase64: contentBase64.replace(/^data:[^;]+;base64,/, "") }), (kind ? { kind: kind } : {}));
    }
    return out;
}
/** 文档里的项目附件链接 → 公开分享链接 */
function rewriteAttachmentUrlsForShare(text, shareToken) {
    if (!text || !shareToken)
        return text;
    return text.replace(/\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file(?:\?[^)\s"']*)?/g, "/api/share/".concat(encodeURIComponent(shareToken), "/attachments/$1"));
}
