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
exports.shareProjectRouter = exports.sharePublicRouter = void 0;
var sharePreflight_js_1 = require("../../../share-server/src/sharePreflight.js");
var shareAssets_js_1 = require("../../../share-server/src/shareAssets.js");
var shareAccess_js_1 = require("../../../share-server/src/shareAccess.js");
var shareTransport_js_1 = require("../../../share-server/src/shareTransport.js");
var publishAuth_js_1 = require("../../../share-server/src/publishAuth.js");
var prdChangeLog_js_1 = require("../../../share-server/src/prdChangeLog.js");
var prototypeLibrary_js_1 = require("../prototypeLibrary.js");
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var attachments_js_1 = require("../attachments.js");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var config_js_1 = require("../config.js");
var db_js_1 = require("../db.js");
var documentLibrary_js_1 = require("../documentLibrary.js");
var documents_js_1 = require("../documents.js");
var scopeBindings_js_1 = require("../scopeBindings.js");
/** 仅当链接不是本机地址时，才写入文档库（对外可访问的分享链接） */
function registerPublicShareInLibrary(opts) {
    if ((0, documentLibrary_js_1.isLocalShareUrl)(opts.url))
        return;
    (0, documentLibrary_js_1.upsertDocumentShare)(opts);
}
function emptyDoc() {
    return { content: "", revision: 1 };
}
function normalizeProjectFiles(raw) {
    if (!Array.isArray(raw))
        return [];
    var out = [];
    var seen = new Set();
    for (var _i = 0, raw_1 = raw; _i < raw_1.length; _i++) {
        var item = raw_1[_i];
        if (!item || typeof item !== "object")
            continue;
        var o = item;
        var id = String(o.id || "").trim();
        if (!id || seen.has(id) || id === "__pm_project_files__")
            continue;
        seen.add(id);
        out.push({
            id: id,
            filename: String(o.filename || id).slice(0, 200),
            mime: String(o.mime || "application/octet-stream").slice(0, 120),
            size: Math.max(0, Number(o.size) || 0),
        });
    }
    return out;
}
var PM_PROJECT_FILES_META_ID = "__pm_project_files__";
function isLikelyMediaAttachment(blob) {
    if (/^image\//i.test(String(blob.mime || "")))
        return true;
    return /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(String(blob.filename || ""));
}
function deriveProjectFiles(payload) {
    var _a;
    var listed = normalizeProjectFiles(payload.projectFiles);
    if (listed.length)
        return listed;
    var meta = (_a = payload.attachments) === null || _a === void 0 ? void 0 : _a[PM_PROJECT_FILES_META_ID];
    if (meta === null || meta === void 0 ? void 0 : meta.contentBase64) {
        try {
            var json = Buffer.from(meta.contentBase64, "base64").toString("utf8");
            var fromMeta = normalizeProjectFiles(JSON.parse(json));
            if (fromMeta.length)
                return fromMeta;
        }
        catch (_b) {
            /* ignore */
        }
    }
    var out = [];
    for (var _i = 0, _c = Object.entries(payload.attachments || {}); _i < _c.length; _i++) {
        var _d = _c[_i], id = _d[0], blob = _d[1];
        if (!id || id === PM_PROJECT_FILES_META_ID)
            continue;
        if (!(blob === null || blob === void 0 ? void 0 : blob.contentBase64))
            continue;
        if (blob.kind === "media")
            continue;
        if (blob.kind !== "file" && isLikelyMediaAttachment(blob))
            continue;
        out.push({
            id: id,
            filename: String(blob.filename || id).slice(0, 200),
            mime: String(blob.mime || "application/octet-stream").slice(0, 120),
            size: Math.max(0, Math.floor((blob.contentBase64.length * 3) / 4)),
        });
    }
    return out;
}
function normalizeDoc(raw) {
    var _a;
    if (!raw || typeof raw !== "object")
        return emptyDoc();
    var o = raw;
    return {
        content: String((_a = o.content) !== null && _a !== void 0 ? _a : ""),
        revision: Number(o.revision) > 0 ? Number(o.revision) : 1,
    };
}
function readPublishKey(req) {
    var fromHeader = req.header("x-share-publish-key") ||
        req.header("X-Share-Publish-Key") ||
        "";
    if (fromHeader.trim())
        return fromHeader.trim();
    var body = req.body;
    return String((body === null || body === void 0 ? void 0 : body.publishKey) || "").trim();
}
function assertPublishKey(req) {
    if (!config_js_1.SHARE_PUBLISH_SECRET) {
        return "服务器未配置 SHARE_PUBLISH_SECRET，无法接收远程分享。请在服务器环境变量中设置后再试。";
    }
    var key = readPublishKey(req);
    if (!(0, shareTransport_js_1.publishKeyMatches)(key, config_js_1.SHARE_PUBLISH_SECRET)) {
        return "发布密钥不正确";
    }
    return null;
}
function publicBaseFromRequest(req) {
    if (config_js_1.PUBLIC_SHARE_BASE_URL)
        return config_js_1.PUBLIC_SHARE_BASE_URL;
    var host = req.get("x-forwarded-host") || req.get("host") || "localhost";
    var proto = req.get("x-forwarded-proto") ||
        (String(host).includes("localhost") ? "http" : "https");
    return "".concat(proto, "://").concat(host).replace(/\/$/, "");
}
function snapshotResponse(token, createdAt, baseUrl) {
    return {
        share: {
            token: token,
            createdAt: createdAt,
            path: "/share/".concat(token),
            url: "".concat(baseUrl, "/share/").concat(token),
            mode: "snapshot",
        },
    };
}
function mintUniqueSnapshotToken() {
    var db = (0, db_js_1.getDb)();
    for (var i = 0; i < 12; i += 1) {
        var token = (0, nanoid_1.nanoid)(22);
        var hit = db
            .prepare("SELECT 1 as ok FROM share_snapshots WHERE token = ?")
            .get(token);
        if (!hit)
            return token;
    }
    throw new Error("无法生成唯一分享链接，请重试");
}
function rewriteDocPayload(doc, token) {
    return {
        content: (0, attachments_js_1.rewriteAttachmentUrlsForShare)(doc.content, token),
        revision: doc.revision,
    };
}
function rewriteScopesForShare(scopes, token) {
    return scopes.map(function (item) {
        if (!item || typeof item !== "object")
            return item;
        var o = item;
        var next = __assign({}, o);
        if (typeof o.prdMarkdown === "string") {
            next.prdMarkdown = (0, attachments_js_1.rewriteAttachmentUrlsForShare)((0, prdChangeLog_js_1.stripPrdChangeLog)(o.prdMarkdown), token);
        }
        return next;
    });
}
function parseSnapshotPayload(raw) {
    var _a, _b, _c;
    var empty = {
        documents: {
            requirements: emptyDoc(),
            prd: emptyDoc(),
            prototype: emptyDoc(),
        },
        bindings: [],
        scopes: [],
        attachments: {},
        projectFiles: [],
    };
    try {
        var parsed = JSON.parse(raw || "{}");
        return {
            documents: {
                requirements: normalizeDoc((_a = parsed.documents) === null || _a === void 0 ? void 0 : _a.requirements),
                prd: normalizeDoc((_b = parsed.documents) === null || _b === void 0 ? void 0 : _b.prd),
                prototype: normalizeDoc((_c = parsed.documents) === null || _c === void 0 ? void 0 : _c.prototype),
            },
            bindings: Array.isArray(parsed.bindings) ? parsed.bindings : [],
            navOrder: Array.isArray(parsed.navOrder)
                ? parsed.navOrder.map(function (x) { return String(x || "").trim(); }).filter(Boolean)
                : [],
            scopes: Array.isArray(parsed.scopes) ? parsed.scopes : [],
            attachments: (0, attachments_js_1.normalizeShareAttachments)(parsed.attachments),
            projectFiles: normalizeProjectFiles(parsed.projectFiles),
        };
    }
    catch (_d) {
        return empty;
    }
}
/** 公开分享：/api/share/:token ；远程发布：POST /api/share/publish */
exports.sharePublicRouter = (0, express_1.Router)();
(0, shareAssets_js_1.registerShareAssets)(exports.sharePublicRouter, db_js_1.getDb, assertPublishKey);
(0, shareAccess_js_1.registerShareAccess)(exports.sharePublicRouter, db_js_1.getDb, assertPublishKey);
/** 远程/桌面端：上传只读快照到本服务器（按账号归属隔离） */
exports.sharePublicRouter.post("/publish", publishAuth_js_1.requireShareOwner, function (req, res) {
    var _a, _b, _c, _d, _e;
    var authErr = assertPublishKey(req);
    if (authErr)
        return res.status(401).json({ error: authErr });
    var body = (req.body || {});
    var ownerUserId = String(res.locals.shareOwner);
    if (!ownerUserId) {
        return res.status(400).json({
            error: "缺少账号标识 ownerUserId，无法按账号隔离分享链接",
        });
    }
    var projectName = String(body.projectName || "").trim() || "未命名项目";
    var projectDescription = String(body.projectDescription || "").trim();
    var projectId = String(body.projectId || "").trim();
    var payload = {
        documents: {
            requirements: normalizeDoc((_a = body.documents) === null || _a === void 0 ? void 0 : _a.requirements),
            prd: normalizeDoc((_b = body.documents) === null || _b === void 0 ? void 0 : _b.prd),
            prototype: normalizeDoc((_c = body.documents) === null || _c === void 0 ? void 0 : _c.prototype),
        },
        bindings: Array.isArray(body.bindings) ? body.bindings : [],
        navOrder: Array.isArray(body.navOrder)
            ? body.navOrder.map(function (x) { return String(x || "").trim(); }).filter(Boolean)
            : [],
        scopes: Array.isArray(body.scopes) ? body.scopes : [],
        attachments: (0, attachments_js_1.normalizeShareAttachments)(body.attachments),
        projectFiles: normalizeProjectFiles(body.projectFiles),
    };
    var assetError = (0, shareAssets_js_1.validateShareAssets)((0, db_js_1.getDb)(), ownerUserId, payload.attachments || {});
    if (assetError)
        return res.status(400).json({ error: assetError });
    var db = (0, db_js_1.getDb)();
    var t = (0, db_js_1.nowIso)();
    var token = String(body.token || "").trim();
    // 同账号 + 同项目：永远复用最早那条链接
    if (ownerUserId && projectId) {
        var canonical = db
            .prepare("SELECT token FROM share_snapshots\n         WHERE owner_user_id = ? AND source_project_id = ?\n           AND enabled = 1\n         ORDER BY created_at ASC\n         LIMIT 1")
            .get(ownerUserId, projectId);
        if (canonical === null || canonical === void 0 ? void 0 : canonical.token) {
            token = canonical.token;
        }
    }
    if (token) {
        var row = db
            .prepare("SELECT token, owner_user_id as ownerUserId,\n                source_project_id as sourceProjectId, payload_json as payloadJson\n         FROM share_snapshots WHERE token = ?")
            .get(token);
        if (row) {
            var ownerOk = row.ownerUserId === ownerUserId;
            var projectOk = !row.sourceProjectId ||
                !projectId ||
                row.sourceProjectId === projectId;
            if (ownerOk && projectOk) {
                // Channel-generated previews update the canonical link without wiping
                // PRD, requirement text or attachments previously shared from the editor.
                if (body.prototypeOnly === true) {
                    var previous = JSON.parse(row.payloadJson);
                    payload.documents.requirements = normalizeDoc((_d = previous.documents) === null || _d === void 0 ? void 0 : _d.requirements);
                    payload.documents.prd = normalizeDoc((_e = previous.documents) === null || _e === void 0 ? void 0 : _e.prd);
                    payload.attachments = __assign(__assign({}, (0, attachments_js_1.normalizeShareAttachments)(previous.attachments)), payload.attachments);
                    payload.projectFiles = normalizeProjectFiles(previous.projectFiles);
                }
                payload.documents.prd.content = (0, prdChangeLog_js_1.stripPrdChangeLog)(payload.documents.prd.content);
                var preflightError_1 = (0, sharePreflight_js_1.sharePublicationError)(payload, function (key) { var _a; return (_a = (0, shareAssets_js_1.readShareAsset)((0, db_js_1.getDb)(), ownerUserId, key)) === null || _a === void 0 ? void 0 : _a.bytes; });
                if (preflightError_1)
                    return res.status(400).json({ error: preflightError_1 });
                var payloadJson_1 = JSON.stringify(payload);
                var updated = db.prepare("UPDATE share_snapshots\n           SET project_name = ?, project_description = ?,\n               baseline_payload_json = CASE\n                 WHEN TRIM(baseline_payload_json) = '' THEN\n                   CASE WHEN TRIM(previous_payload_json) <> ''\n                     THEN previous_payload_json ELSE payload_json END\n                 ELSE baseline_payload_json END,\n               baseline_created_at = CASE\n                 WHEN TRIM(baseline_created_at) = '' THEN\n                   CASE WHEN TRIM(previous_updated_at) <> ''\n                     THEN previous_updated_at ELSE created_at END\n                 ELSE baseline_created_at END,\n               previous_payload_json = payload_json,\n               previous_updated_at = updated_at,\n               payload_json = ?,\n               updated_at = ?, enabled = 1,\n               owner_user_id = ?, source_project_id = ?\n           WHERE token = ? AND payload_json = ?").run(projectName, projectDescription, payloadJson_1, t, ownerUserId, projectId || row.sourceProjectId || "", token, row.payloadJson);
                if (!updated.changes)
                    return res.status(409).json({ error: "分享已被另一请求更新，请重新上传以汇总最新修改" });
                var created = db
                    .prepare("SELECT created_at as createdAt FROM share_snapshots WHERE token = ?")
                    .get(token);
                return res.json(snapshotResponse(token, created.createdAt, publicBaseFromRequest(req)));
            }
            token = "";
        }
    }
    try {
        token = mintUniqueSnapshotToken();
    }
    catch (err) {
        return res.status(500).json({
            error: err instanceof Error ? err.message : "生成链接失败",
        });
    }
    payload.documents.prd.content = (0, prdChangeLog_js_1.stripPrdChangeLog)(payload.documents.prd.content);
    var preflightError = (0, sharePreflight_js_1.sharePublicationError)(payload, function (key) { var _a; return (_a = (0, shareAssets_js_1.readShareAsset)((0, db_js_1.getDb)(), ownerUserId, key)) === null || _a === void 0 ? void 0 : _a.bytes; });
    if (preflightError)
        return res.status(400).json({ error: preflightError });
    var payloadJson = JSON.stringify(payload);
    db.prepare("INSERT INTO share_snapshots\n      (token, project_name, project_description, payload_json, created_at, updated_at, enabled,\n       owner_user_id, source_project_id, baseline_payload_json, baseline_created_at)\n     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)").run(token, projectName, projectDescription, payloadJson, t, t, ownerUserId, projectId, payloadJson, t);
    res.status(201).json(snapshotResponse(token, t, publicBaseFromRequest(req)));
});
/** 用发布密钥关闭远程快照分享 */
exports.sharePublicRouter.delete("/:token", publishAuth_js_1.requireShareOwner, function (req, res) {
    var authErr = assertPublishKey(req);
    if (authErr)
        return res.status(401).json({ error: authErr });
    var token = String(req.params.token || "").trim();
    if (!token)
        return res.status(400).json({ error: "无效链接" });
    var result = (0, db_js_1.getDb)()
        .prepare("UPDATE share_snapshots SET enabled = 0, updated_at = ? WHERE token = ? AND enabled = 1 AND owner_user_id = ?")
        .run((0, db_js_1.nowIso)(), token, res.locals.shareOwner);
    if (result.changes === 0) {
        return res.status(404).json({ error: "分享不存在或已关闭" });
    }
    res.json({ ok: true });
});
/** 分享页图片 / 需求附件下载：快照内嵌附件，或本机项目附件 */
function sendLocalShareFile(res, file, asDownload, token) {
    if ((0, shareAccess_js_1.shareFileDenied)((0, db_js_1.getDb)(), token, file, asDownload))
        return res.status(403).json({ error: "分享者已关闭附件下载" });
    return (0, shareTransport_js_1.sendShareFile)(res, file, asDownload);
}
function handleShareAttachmentGet(req, res) {
    var _a;
    var token = String(req.params.token || "").trim();
    var attachmentId = String(req.params.attachmentId || "").trim();
    if (!token || !attachmentId) {
        return res.status(400).json({ error: "无效链接" });
    }
    var asDownload = String(req.query.download || "") === "1";
    var db = (0, db_js_1.getDb)();
    var snap = db
        .prepare("SELECT payload_json as payloadJson, enabled,\n              source_project_id as sourceProjectId, owner_user_id as ownerUserId\n       FROM share_snapshots WHERE token = ?")
        .get(token);
    if (snap) {
        if (!snap.enabled)
            return res.status(404).json({ error: "分享不存在或已关闭" });
        var payload = parseSnapshotPayload(snap.payloadJson);
        var blob = (_a = payload.attachments) === null || _a === void 0 ? void 0 : _a[attachmentId];
        if (blob === null || blob === void 0 ? void 0 : blob.assetKey) {
            var asset = (0, shareAssets_js_1.readShareAsset)(db, snap.ownerUserId, blob.assetKey);
            if (asset)
                return sendLocalShareFile(res, asset, asDownload, token);
            return res.status(404).json({ error: "附件资源不存在" });
        }
        if (blob === null || blob === void 0 ? void 0 : blob.contentBase64) {
            try {
                var bytes = Buffer.from(blob.contentBase64, "base64");
                return sendLocalShareFile(res, {
                    filename: blob.filename || attachmentId,
                    mime: blob.mime || "application/octet-stream",
                    bytes: bytes,
                }, asDownload, token);
            }
            catch (_b) {
                /* fall through */
            }
        }
        if (snap.sourceProjectId && (0, shareTransport_js_1.snapshotReferencesAttachment)(__assign(__assign({}, payload), { projectFiles: deriveProjectFiles(payload) }), snap.sourceProjectId, token, attachmentId)) {
            var file = (0, attachments_js_1.readAttachmentFile)(snap.sourceProjectId, attachmentId);
            if (file) {
                return sendLocalShareFile(res, file, asDownload, token);
            }
        }
        return res.status(404).json({ error: "附件不在此分享快照中" });
    }
    var live = db
        .prepare("SELECT project_id as projectId, enabled FROM project_shares WHERE token = ?")
        .get(token);
    if (live === null || live === void 0 ? void 0 : live.enabled) {
        var file = (0, attachments_js_1.readAttachmentFile)(live.projectId, attachmentId);
        if (file) {
            return sendLocalShareFile(res, file, asDownload, token);
        }
    }
    return res.status(404).json({ error: "附件不存在" });
}
exports.sharePublicRouter.get("/:token/attachments/:attachmentId", handleShareAttachmentGet);
exports.sharePublicRouter.get("/:token/attachments/:attachmentId/file", handleShareAttachmentGet);
exports.sharePublicRouter.get("/:token", function (req, res) {
    var token = String(req.params.token || "").trim();
    if (!token)
        return res.status(400).json({ error: "无效链接" });
    var db = (0, db_js_1.getDb)();
    // 1) 远程上传的快照（不依赖本机项目）
    var snap = db
        .prepare("SELECT token, project_name as projectName, project_description as projectDescription,\n              payload_json as payloadJson,\n              created_at as createdAt, enabled\n       FROM share_snapshots WHERE token = ?")
        .get(token);
    if (snap) {
        if (!snap.enabled) {
            return res.status(404).json({ error: "分享不存在或已关闭" });
        }
        var payload = parseSnapshotPayload(snap.payloadJson);
        return (0, shareTransport_js_1.sendShareJson)(req, res, {
            share: { token: snap.token, createdAt: snap.createdAt, mode: "snapshot", passwordProtected: (0, shareAccess_js_1.shareHasPassword)((0, db_js_1.getDb)(), snap.token), allowDownloads: (0, shareAccess_js_1.shareDownloadAllowed)((0, db_js_1.getDb)(), snap.token) },
            project: {
                id: "snap-".concat(snap.token),
                name: snap.projectName,
                description: snap.projectDescription,
            },
            documents: {
                requirements: rewriteDocPayload(payload.documents.requirements, token),
                prd: rewriteDocPayload(__assign(__assign({}, payload.documents.prd), { content: (0, prdChangeLog_js_1.stripPrdChangeLog)(payload.documents.prd.content) }), token),
                prototype: rewriteDocPayload(payload.documents.prototype, token),
            },
            bindings: payload.bindings,
            navOrder: payload.navOrder || [],
            scopes: rewriteScopesForShare(payload.scopes, token),
            projectFiles: (0, shareAccess_js_1.shareDownloadAllowed)((0, db_js_1.getDb)(), snap.token) ? deriveProjectFiles(payload) : [],
        });
    }
    // 2) 本机项目分享（原逻辑）
    var share = db
        .prepare("SELECT s.token, s.project_id as projectId, s.created_at as createdAt, s.enabled,\n              p.name as projectName, p.description as projectDescription\n       FROM project_shares s\n       JOIN projects p ON p.id = s.project_id\n       WHERE s.token = ?")
        .get(token);
    if (!share || !share.enabled) {
        return res.status(404).json({ error: "分享不存在或已关闭" });
    }
    (0, documents_js_1.ensureProjectDocuments)(share.projectId);
    var requirements = (0, documents_js_1.getDocument)(share.projectId, "requirements");
    var prd = (0, documents_js_1.getDocument)(share.projectId, "prd");
    var prototype = (0, documents_js_1.getDocument)(share.projectId, "prototype");
    var bindingRow = db
        .prepare("SELECT bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?")
        .get(share.projectId);
    var bindings = [];
    var navOrder = [];
    try {
        var parsed = (0, scopeBindings_js_1.parseBindingsJson)((bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.bindingsJson) || "[]");
        bindings = parsed.bindings;
        navOrder = parsed.navOrder;
    }
    catch (_a) {
        bindings = [];
        navOrder = [];
    }
    (0, shareTransport_js_1.sendShareJson)(req, res, {
        share: {
            token: share.token,
            createdAt: share.createdAt,
            mode: "project",
        },
        project: {
            id: share.projectId,
            name: share.projectName,
            description: share.projectDescription,
        },
        documents: {
            requirements: requirements
                ? {
                    content: (0, attachments_js_1.rewriteAttachmentUrlsForShare)(requirements.content, token),
                    revision: requirements.revision,
                }
                : emptyDoc(),
            prd: prd
                ? {
                    content: (0, attachments_js_1.rewriteAttachmentUrlsForShare)((0, prdChangeLog_js_1.stripPrdChangeLog)(prd.content), token),
                    revision: prd.revision,
                }
                : emptyDoc(),
            prototype: prototype
                ? {
                    content: (0, attachments_js_1.rewriteAttachmentUrlsForShare)(prototype.content, token),
                    revision: prototype.revision,
                }
                : emptyDoc(),
        },
        bindings: bindings,
        navOrder: navOrder,
        projectFiles: (0, attachments_js_1.listProjectFileAttachments)(share.projectId).map(function (a) { return ({
            id: a.id,
            filename: a.filename,
            mime: a.mime,
            size: a.size,
        }); }),
    });
});
/** 项目内分享管理：挂在 /api/projects/:projectId/share */
exports.shareProjectRouter = (0, express_1.Router)({ mergeParams: true });
exports.shareProjectRouter.use(auth_js_1.authMiddleware);
exports.shareProjectRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var projectId = req.params.projectId;
    var db = (0, db_js_1.getDb)();
    var row = db
        .prepare("SELECT token, created_at as createdAt, created_by as createdBy, enabled\n         FROM project_shares WHERE project_id = ?")
        .get(projectId);
    if (!row || !row.enabled) {
        return res.json({ share: null });
    }
    var projectRow = db
        .prepare("SELECT name FROM projects WHERE id = ?")
        .get(projectId);
    var path = "/share/".concat(row.token);
    var base = publicBaseFromRequest(req);
    var url = "".concat(base).concat(path);
    registerPublicShareInLibrary({
        projectId: projectId,
        projectName: (projectRow === null || projectRow === void 0 ? void 0 : projectRow.name) || "未命名项目",
        token: row.token,
        url: url,
        path: path,
        mode: "project",
        createdBy: row.createdBy || req.user.id,
    });
    res.json({
        share: {
            token: row.token,
            createdAt: row.createdAt,
            path: path,
            url: url,
            mode: "project",
        },
    });
});
exports.shareProjectRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var projectId = req.params.projectId;
    var db = (0, db_js_1.getDb)();
    var existing = db
        .prepare("SELECT token, created_at as createdAt, enabled\n         FROM project_shares WHERE project_id = ?")
        .get(projectId);
    var projectRow = db
        .prepare("SELECT name FROM projects WHERE id = ?")
        .get(projectId);
    var projectName = (projectRow === null || projectRow === void 0 ? void 0 : projectRow.name) || "未命名项目";
    var base = publicBaseFromRequest(req);
    (0, prototypeLibrary_js_1.syncSharedPrototypeLibrary)(req.user.id, projectId);
    if (existing) {
        var createdAt = existing.createdAt;
        if (!existing.enabled) {
            createdAt = (0, db_js_1.nowIso)();
            db.prepare("UPDATE project_shares SET enabled = 1, created_by = ?, created_at = ? WHERE project_id = ?").run(req.user.id, createdAt, projectId);
        }
        var token_1 = existing.token;
        var path_1 = "/share/".concat(token_1);
        registerPublicShareInLibrary({
            projectId: projectId,
            projectName: projectName,
            token: token_1,
            url: "".concat(base).concat(path_1),
            path: path_1,
            mode: "project",
            createdBy: req.user.id,
            bumpCreatedAt: !existing.enabled,
        });
        (0, activity_js_1.addActivity)(projectId, req.user.id, "开启分享", token_1.slice(0, 8));
        return res.json({
            share: {
                token: token_1,
                createdAt: createdAt,
                path: path_1,
                url: "".concat(base).concat(path_1),
                mode: "project",
            },
        });
    }
    var t = (0, db_js_1.nowIso)();
    var token = (0, nanoid_1.nanoid)(22);
    // 主键保证唯一；若极端碰撞则重试
    var inserted = false;
    var finalToken = token;
    for (var i = 0; i < 8 && !inserted; i += 1) {
        finalToken = i === 0 ? token : (0, nanoid_1.nanoid)(22);
        try {
            db.prepare("INSERT INTO project_shares (token, project_id, created_by, created_at, enabled)\n           VALUES (?, ?, ?, ?, 1)").run(finalToken, projectId, req.user.id, t);
            inserted = true;
        }
        catch (_a) {
            inserted = false;
        }
    }
    if (!inserted) {
        return res.status(500).json({ error: "无法生成唯一分享链接，请重试" });
    }
    var path = "/share/".concat(finalToken);
    registerPublicShareInLibrary({
        projectId: projectId,
        projectName: projectName,
        token: finalToken,
        url: "".concat(base).concat(path),
        path: path,
        mode: "project",
        createdBy: req.user.id,
    });
    (0, activity_js_1.addActivity)(projectId, req.user.id, "创建分享", finalToken.slice(0, 8));
    res.status(201).json({
        share: {
            token: finalToken,
            createdAt: t,
            path: path,
            url: "".concat(base).concat(path),
            mode: "project",
        },
    });
});
exports.shareProjectRouter.delete("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var result = (0, db_js_1.getDb)()
        .prepare("UPDATE project_shares SET enabled = 0 WHERE project_id = ? AND enabled = 1")
        .run(req.params.projectId);
    if (result.changes > 0) {
        (0, documentLibrary_js_1.disableDocumentShareByProject)(req.params.projectId, "project");
        (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "关闭分享", "");
    }
    res.json({ ok: true });
});
