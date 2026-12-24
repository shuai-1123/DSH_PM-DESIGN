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
exports.createStorageApp = createStorageApp;
var chatContinuationContext_js_1 = require("../../../shared/chatContinuationContext.js");
var contentLimits_cjs_1 = require("../../../desktop/src/contentLimits.cjs");
var snapshotPayload_js_1 = require("../snapshotPayload.js");
var updateControl_js_1 = require("./updateControl.js");
var initialScope_js_1 = require("./initialScope.js");
var managementAuth_js_1 = require("./managementAuth.js");
var ossStorage_js_1 = require("./ossStorage.js");
var skillTemplates_js_1 = require("./skillTemplates.js");
var styleTemplates_js_1 = require("./styleTemplates.js");
var operations_js_1 = require("./operations.js");
var pagination_js_1 = require("./pagination.js");
var authorization_js_1 = require("./authorization.js");
var prototypeLibrary_js_1 = require("./prototypeLibrary.js");
/** Independent data plane. No imports from the PM Design application or skills. */
var express_1 = require("express");
var cors_1 = require("cors");
var jsonwebtoken_1 = require("jsonwebtoken");
var node_sqlite_1 = require("node:sqlite");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var now = function () { return new Date().toISOString(); };
var id = function () { return (0, node_crypto_1.randomUUID)().replaceAll('-', ''); };
var validId = function (value) { return typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value); };
var equal = function (a, b) { var x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && (0, node_crypto_1.timingSafeEqual)(x, y); };
var hmac = function (secret, value) { return (0, node_crypto_1.createHmac)('sha256', secret).update(value).digest('hex'); };
var fail = function (status, message) { throw Object.assign(new Error(message), { status: status }); };
var docTypes = ['requirements', 'prd', 'prototype'];
function createStorageApp(options) {
    var _this = this;
    var _a;
    if (options.pairingKey.length < 32)
        throw new Error('部署配对密钥至少需要 32 位');
    var platform = new URL(options.platformBase);
    if (platform.protocol !== 'https:' || platform.username || platform.password || platform.pathname !== '/' || platform.search || platform.hash)
        throw new Error('平台地址必须是 HTTPS 根地址');
    var platformBase = platform.origin;
    node_fs_1.default.mkdirSync(options.dataDir, { recursive: true, mode: 448 });
    var db = new node_sqlite_1.DatabaseSync(node_path_1.default.join(options.dataDir, 'pm-design.sqlite'));
    db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL; PRAGMA busy_timeout=8000;');
    if (db.prepare("SELECT name FROM sqlite_master WHERE name='projects'").get() && !db.prepare("SELECT name FROM sqlite_master WHERE name='storage_meta'").get()) {
        db.close();
        throw new Error('检测到旧版完整服务数据库，请先备份并迁移到独立存储服务，不能直接覆盖旧目录');
    }
    db.exec("\n CREATE TABLE IF NOT EXISTS storage_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,username TEXT NOT NULL,display_name TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,project_kind TEXT NOT NULL DEFAULT 'project');\n CREATE TABLE IF NOT EXISTS project_members(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,user_id TEXT NOT NULL,role TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(project_id,user_id));\n CREATE TABLE IF NOT EXISTS documents(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,type TEXT NOT NULL,content TEXT NOT NULL DEFAULT '',revision INTEGER NOT NULL DEFAULT 0,updated_by TEXT,updated_at TEXT NOT NULL,PRIMARY KEY(project_id,type));\n CREATE TABLE IF NOT EXISTS document_origins(project_id TEXT NOT NULL,type TEXT NOT NULL,origin TEXT NOT NULL,PRIMARY KEY(project_id,type),FOREIGN KEY(project_id,type) REFERENCES documents(project_id,type) ON DELETE CASCADE);\n CREATE TABLE IF NOT EXISTS scope_bindings(project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,bindings_json TEXT NOT NULL DEFAULT '{}',revision INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS attachments(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,filename TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,storage_path TEXT NOT NULL,extracted_text TEXT NOT NULL DEFAULT '',kind TEXT NOT NULL DEFAULT 'file',created_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS activities(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,user_id TEXT NOT NULL,action TEXT NOT NULL,detail TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS chat_threads(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,scope_id TEXT NOT NULL DEFAULT '',scope_title TEXT NOT NULL DEFAULT '',title TEXT NOT NULL,agent TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS chat_messages(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,thread_id TEXT NOT NULL DEFAULT '',role TEXT NOT NULL,content TEXT NOT NULL,created_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS versions(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,label TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_at TEXT NOT NULL,snapshot_json TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS project_snapshots(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,created_at TEXT NOT NULL,reason TEXT NOT NULL,snapshot_json TEXT NOT NULL,content_hash TEXT NOT NULL DEFAULT '');\n CREATE TABLE IF NOT EXISTS presence(project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,user_id TEXT NOT NULL,last_seen_at TEXT NOT NULL,current_view TEXT NOT NULL,PRIMARY KEY(project_id,user_id));\n CREATE TABLE IF NOT EXISTS requirement_pool(id TEXT PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,created_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS project_state(project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,has_prototype INTEGER NOT NULL DEFAULT 0);\n CREATE TABLE IF NOT EXISTS snapshot_state(project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,revision_key TEXT NOT NULL);\n INSERT OR IGNORE INTO project_state(project_id,has_prototype) SELECT p.id,EXISTS(SELECT 1 FROM documents d WHERE d.project_id=p.id AND d.type='prototype' AND length(trim(d.content))>0) FROM projects p WHERE NOT EXISTS(SELECT 1 FROM project_state s WHERE s.project_id=p.id);\n CREATE INDEX IF NOT EXISTS projects_updated_idx ON projects(updated_at DESC,id);\n CREATE INDEX IF NOT EXISTS versions_project_time_idx ON versions(project_id,created_at DESC);\n CREATE INDEX IF NOT EXISTS snapshots_project_idx ON project_snapshots(project_id);\n CREATE INDEX IF NOT EXISTS attachments_project_idx ON attachments(project_id,kind,created_at DESC);\n CREATE INDEX IF NOT EXISTS messages_project_thread_idx ON chat_messages(project_id,thread_id,created_at);\n CREATE INDEX IF NOT EXISTS threads_project_scope_idx ON chat_threads(project_id,scope_id,created_at);\n CREATE INDEX IF NOT EXISTS activities_project_time_idx ON activities(project_id,created_at DESC);\n\n ");
    (0, snapshotPayload_js_1.installSnapshotWriteGuard)(db);
    var operations = new operations_js_1.StorageOperations(options.dataDir, db, { includeRuntimeConfig: !options.sharedDeployment });
    var query = function (sql) {
        var _a;
        var params = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            params[_i - 1] = arguments[_i];
        }
        return (_a = db.prepare(sql)).get.apply(_a, params);
    };
    var rows = function (sql) {
        var _a;
        var params = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            params[_i - 1] = arguments[_i];
        }
        return (_a = db.prepare(sql)).all.apply(_a, params);
    };
    var run = function (sql) {
        var _a;
        var params = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            params[_i - 1] = arguments[_i];
        }
        return (_a = db.prepare(sql)).run.apply(_a, params);
    };
    var tx = function (fn) { db.exec('BEGIN IMMEDIATE'); try {
        var result = fn();
        db.exec('COMMIT');
        return result;
    }
    catch (e) {
        db.exec('ROLLBACK');
        throw e;
    } };
    var keyFile = node_path_1.default.join(options.dataDir, 'storage-signing.key');
    if (!node_fs_1.default.existsSync(keyFile))
        node_fs_1.default.writeFileSync(keyFile, (0, node_crypto_1.randomBytes)(32), { mode: 384, flag: 'wx' });
    var key = node_fs_1.default.readFileSync(keyFile);
    if (key.length !== 32)
        throw new Error('存储签名密钥文件无效');
    function seal(value) { var iv = (0, node_crypto_1.randomBytes)(12), c = (0, node_crypto_1.createCipheriv)('aes-256-gcm', key, iv); return Buffer.concat([iv, c.update(JSON.stringify(value)), c.final(), c.getAuthTag()]).toString('base64'); }
    function binding() { var row = query("SELECT value FROM storage_meta WHERE key='binding'"); if (!row)
        return null; var b = Buffer.from(row.value, 'base64'), d = (0, node_crypto_1.createDecipheriv)('aes-256-gcm', key, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return JSON.parse(Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString()); }
    if (process.env.PM_DESIGN_UPDATE_TRIAL === '1') {
        if (((_a = query('PRAGMA quick_check(1)')) === null || _a === void 0 ? void 0 : _a.quick_check) !== 'ok')
            throw new Error('升级后的数据库完整性检查失败');
        var probe = node_path_1.default.join(options.dataDir, '.update-probe');
        try {
            node_fs_1.default.writeFileSync(probe, 'ready', { mode: 384 });
            if (node_fs_1.default.readFileSync(probe, 'utf8') !== 'ready')
                throw new Error('升级后数据目录不可读写');
        }
        finally {
            node_fs_1.default.rmSync(probe, { force: true });
        }
    }
    var oss = new ossStorage_js_1.OssStorage(db, options.dataDir, key, binding, options.ossTransport);
    var app = (0, express_1.default)();
    app.use(function (_req, res, next) { var started = performance.now(); res.once('finish', function () { return operations.record(performance.now() - started); }); next(); });
    app.disable('x-powered-by');
    app.use((0, cors_1.default)({ exposedHeaders: ['X-PM-Storage-Sync'] }));
    app.use(express_1.default.json({ limit: contentLimits_cjs_1.MAX_DOCUMENT_REQUEST_BYTES }));
    app.use(function (_req, res, next) { if (oss.enabled)
        res.set('X-PM-Storage-Sync', oss.hasPending ? 'pending' : 'synced'); next(); });
    app.use(function (_req, res, next) { res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff'); next(); });
    app.get('/api/health', function (_req, res) { return res.json({ ok: true, name: 'PM Design Team Storage', version: process.env.PM_DESIGN_RELEASE_VERSION || '1.6.0', releaseSequence: Number(process.env.PM_DESIGN_RELEASE_SEQUENCE || 0), updateTrial: process.env.PM_DESIGN_UPDATE_TRIAL === '1', deploymentMode: oss.enabled ? oss.status().provider : 'local', capabilities: ['documents', 'attachments', 'revisions', 'team-auth', 'prototype-library', 'pagination', 'storage-policy', 'automatic-backup', 'style-templates', 'skill-templates', 'aliyun-oss', 'tencent-cos', 'storage-config-management'] }); });
    app.use(function (_req, res, next) { if (process.env.PM_DESIGN_UPDATE_TRIAL === '1') {
        res.set('Retry-After', '15');
        res.status(503).json({ error: '团队服务正在更新，请稍后重试' });
        return;
    } next(); });
    app.post('/api/team-server/pair', function (req, res) {
        var _a;
        if (typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.pairingKey) !== 'string' || !equal(options.pairingKey, req.body.pairingKey))
            fail(403, '部署配对密钥无效');
        var b = req.body;
        if (b.platformBase !== platformBase || !validId(b.teamId) || !validId(b.ownerId) || typeof b.teamName !== 'string' || !b.teamName.trim())
            fail(400, '配对信息或平台地址无效');
        var value = tx(function () {
            var old = binding();
            if (old) {
                if (old.teamId !== b.teamId || old.ownerId !== b.ownerId || old.platformBase !== b.platformBase)
                    fail(409, '该服务器已绑定其他团队');
                return old;
            }
            if (query('SELECT id FROM projects LIMIT 1'))
                fail(409, '首次配对需要空白数据库');
            var result = { teamId: b.teamId, teamName: b.teamName.slice(0, 200), ownerId: b.ownerId, platformBase: platformBase, serverId: (0, node_crypto_1.randomBytes)(24).toString('hex'), secret: (0, node_crypto_1.randomBytes)(48).toString('hex') };
            run("INSERT INTO storage_meta(key,value) VALUES('binding',?)", seal(result));
            return result;
        });
        res.json(value);
    });
    app.post('/api/team-server/status', function (req, res, next) {
        var _a, _b;
        var b = binding(), challenge = (_a = req.body) === null || _a === void 0 ? void 0 : _a.challenge;
        if (!b || typeof challenge !== 'string' || challenge.length > 128 || !equal(hmac(b.secret, 'status:' + challenge), String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.proof) || '')))
            fail(403, '团队服务器验证失败');
        // Verify both SQLite and the mounted filesystem, rather than reporting only process liveness.
        tx(function () { run("INSERT OR REPLACE INTO storage_meta(key,value) VALUES('probe',?)", challenge); if (query("SELECT value FROM storage_meta WHERE key='probe'").value !== challenge)
            throw new Error('数据库读写检测失败'); run("DELETE FROM storage_meta WHERE key='probe'"); });
        var probe = node_path_1.default.join(options.dataDir, '.probe-' + id());
        try {
            node_fs_1.default.writeFileSync(probe, challenge, { mode: 384 });
            if (node_fs_1.default.readFileSync(probe, 'utf8') !== challenge)
                throw new Error('文件读写检测失败');
        }
        finally {
            node_fs_1.default.rmSync(probe, { force: true });
        }
        var ready = function () { return res.json({ teamId: b.teamId, serverId: b.serverId, ready: true, signature: hmac(b.secret, 'ready:' + challenge) }); };
        if (oss.enabled) {
            void oss.checkConnection().then(ready).catch(function () { return next(Object.assign(new Error('OSS 读写检测失败，请团长检查存储配置与服务器网络'), { status: 503 })); });
            return;
        }
        ready();
    });
    var verifyStorageCommand = (0, managementAuth_js_1.createStorageCommandVerifier)();
    app.post('/api/team-server/storage-config', function (req, res, next) { return __awaiter(_this, void 0, void 0, function () {
        var command, b, _a, _b, error_1, e;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    try {
                        b = binding();
                        if (!b)
                            throw new Error('服务器尚未配对');
                        command = verifyStorageCommand(b, req.body);
                    }
                    catch (_d) {
                        res.status(403).json({ error: '存储配置授权无效或已过期' });
                        return [2 /*return*/];
                    }
                    _c.label = 1;
                case 1:
                    _c.trys.push([1, 8, , 9]);
                    if (!(command.action === 'status')) return [3 /*break*/, 2];
                    res.json(oss.status());
                    return [3 /*break*/, 7];
                case 2:
                    if (!(command.action === 'test')) return [3 /*break*/, 4];
                    return [4 /*yield*/, oss.probe(command.body)];
                case 3:
                    _c.sent();
                    res.json({ ok: true });
                    return [3 /*break*/, 7];
                case 4:
                    if (!(command.action === 'configure')) return [3 /*break*/, 6];
                    _b = (_a = res.status(202)).json;
                    return [4 /*yield*/, oss.configure(command.body)];
                case 5:
                    _b.apply(_a, [_c.sent()]);
                    return [3 /*break*/, 7];
                case 6:
                    if (!oss.enabled)
                        throw Object.assign(new Error('请先配置 OSS'), { status: 400 });
                    void oss.flush().catch(function () { });
                    res.status(202).json(oss.status());
                    _c.label = 7;
                case 7: return [3 /*break*/, 9];
                case 8:
                    error_1 = _c.sent();
                    e = error_1;
                    console.error('[team-storage] storage management failure', JSON.stringify({ action: command.action, name: e === null || e === void 0 ? void 0 : e.name, code: e === null || e === void 0 ? void 0 : e.code, status: e === null || e === void 0 ? void 0 : e.status, location: String((e === null || e === void 0 ? void 0 : e.stack) || '').split('\n').slice(1, 3).join(' ') }));
                    next(error_1);
                    return [3 /*break*/, 9];
                case 9: return [2 /*return*/];
            }
        });
    }); });
    // Direct domain viewer: holder of a project URL may read its latest data; no publish/copy step.
    var viewerProject = function (projectId) { if (!validId(projectId))
        fail(404, '需求不存在'); var project = query('SELECT id,name,description FROM projects WHERE id=?', projectId); if (!project)
        fail(404, '需求不存在或已删除'); return project; };
    app.get('/api/viewer/projects', function (req, res) { var p = (0, pagination_js_1.pagination)(req.query), filter = p.q ? " WHERE name LIKE ? ESCAPE '\\'" : '', params = p.q ? [(0, pagination_js_1.likeValue)(p.q)] : []; var total = query.apply(void 0, __spreadArray(['SELECT COUNT(*) AS n FROM projects' + filter], params, false)).n; res.json({ projects: rows.apply(void 0, __spreadArray(__spreadArray(['SELECT id,name FROM projects' + filter + ' ORDER BY created_at ASC,id ASC LIMIT ? OFFSET ?'], params, false), [p.pageSize, p.offset], false)), pagination: (0, pagination_js_1.pageInfo)(p.page, p.pageSize, total) }); });
    app.get('/api/viewer/projects/:projectId', function (req, res) {
        var project = viewerProject(req.params.projectId);
        var rewrite = function (content) { return content.replace(/(?:https?:\/\/[^/\s)"']+)?\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file(?:\?[^\s)"'<>]*)?/gi, function (_whole, attachmentId) { return "/api/viewer/projects/".concat(project.id, "/attachments/").concat(attachmentId, "/file?teamId=").concat(encodeURIComponent(binding().teamId)); }); };
        var documents = Object.fromEntries(rows('SELECT type,content,revision,updated_at AS updatedAt FROM documents WHERE project_id=?', project.id).filter(function (d) { return docTypes.includes(d.type); }).map(function (d) { return [d.type, { content: rewrite(d.content), revision: d.revision, updatedAt: d.updatedAt }]; }));
        for (var _i = 0, docTypes_1 = docTypes; _i < docTypes_1.length; _i++) {
            var type = docTypes_1[_i];
            if (!documents[type])
                documents[type] = { content: '', revision: 0 };
        }
        var row = query('SELECT bindings_json FROM scope_bindings WHERE project_id=?', project.id), scope = row ? JSON.parse(row.bindings_json) : {};
        res.json({ project: project, documents: documents, bindings: Array.isArray(scope) ? scope : scope.bindings || [], navOrder: scope.navOrder || [], projectFiles: rows("SELECT id,filename,mime,size,kind,created_at AS createdAt FROM attachments WHERE project_id=? AND kind='file' ORDER BY created_at DESC", project.id) });
    });
    app.get('/api/viewer/projects/:projectId/attachments/:attachmentId/file', function (req, res, next) {
        var project = viewerProject(req.params.projectId);
        var row = query('SELECT filename,mime,storage_path FROM attachments WHERE project_id=? AND id=?', project.id, req.params.attachmentId);
        if (!row)
            fail(404, '附件不存在');
        var file = node_path_1.default.join(options.dataDir, 'projects', project.id, 'attachments', node_path_1.default.basename(row.storage_path));
        var send = function (cached) { var inline = req.query.download !== '1' && /^image\/(png|jpeg|gif|webp|avif)$/.test(row.mime); res.set('Content-Type', inline ? row.mime : 'application/octet-stream'); res.set('Content-Disposition', "".concat(inline ? 'inline' : 'attachment', "; filename*=UTF-8''").concat(encodeURIComponent(row.filename))); res.sendFile(cached); };
        if (!node_fs_1.default.existsSync(file)) {
            void oss.cachedAttachment(project.id, node_path_1.default.basename(row.storage_path)).then(send).catch(next);
            return;
        }
        send(file);
    });
    if (options.viewerDir) {
        app.use('/viewer-assets', express_1.default.static(node_path_1.default.join(options.viewerDir, 'viewer-assets'), { dotfiles: 'deny', index: false }));
        app.get(['/', '/index.html', '/view/:projectId'], function (_req, res) { return res.sendFile(node_path_1.default.join(options.viewerDir, 'index.html')); });
    }
    // No account registration, skill execution, code generation or application administration exists here.
    app.use(['/api/auth/register', '/api/auth/login', '/api/admin', '/api/teams', '/api/team-invites', '/api/system-skills', '/api/agents'], function (_req, _res) { return fail(403, '此服务仅存储团队数据，账号和 AI 操作请通过 PM Design'); });
    var validateMembership = (0, authorization_js_1.coalesceAuthorization)(function (token, includeMembers) { return __awaiter(_this, void 0, void 0, function () {
        var response;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (options.platformFetch || fetch)(platformBase + '/api/team-server/authorize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token, includeMembers: includeMembers }), redirect: 'error', signal: AbortSignal.timeout(10000) })];
                case 1:
                    response = _a.sent();
                    if (!response.ok)
                        fail(401, '团队成员资格已失效');
                    return [4 /*yield*/, response.json()];
                case 2: return [2 /*return*/, _a.sent()];
            }
        });
    }); });
    app.use(function (req, res, next) { return __awaiter(_this, void 0, void 0, function () {
        var token, b, claims, identity_1, changed_1, _a;
        var _b, _c, _d, _e;
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    _f.trys.push([0, 2, , 3]);
                    token = ((_b = req.headers.authorization) === null || _b === void 0 ? void 0 : _b.startsWith('Bearer ')) ? req.headers.authorization.slice(7) : typeof req.query.token === 'string' ? req.query.token : '';
                    b = binding();
                    if (!b || !token)
                        fail(401, '请先登录团队账号');
                    claims = jsonwebtoken_1.default.verify(token, b.secret, { algorithms: ['HS256'], issuer: b.platformBase, audience: b.serverId });
                    if (claims.purpose !== 'team-data' || claims.sid !== b.serverId || claims.tid !== b.teamId || !validId(claims.sub))
                        fail(401, '无效的团队会话');
                    return [4 /*yield*/, validateMembership(token, req.path.includes('/members'))];
                case 1:
                    identity_1 = _f.sent();
                    if (((_c = identity_1.team) === null || _c === void 0 ? void 0 : _c.id) !== b.teamId || identity_1.team.ownerId !== b.ownerId || ((_d = identity_1.user) === null || _d === void 0 ? void 0 : _d.id) !== claims.sub || identity_1.user.edition !== 'team' || ((_e = identity_1.server) === null || _e === void 0 ? void 0 : _e.serverId) !== b.serverId || !['owner', 'admin', 'member'].includes(identity_1.role))
                        fail(401, '团队成员资格已失效');
                    changed_1 = __spreadArray(__spreadArray([], (identity_1.members || []), true), [identity_1.user], false).filter(function (u) { if (!validId(u.id))
                        return false; var previous = query('SELECT username,display_name FROM users WHERE id=?', u.id); return !previous || previous.username !== u.username || previous.display_name !== u.displayName; });
                    if (changed_1.length)
                        tx(function () { for (var _i = 0, changed_2 = changed_1; _i < changed_2.length; _i++) {
                            var u = changed_2[_i];
                            run('INSERT INTO users(id,username,display_name) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name', u.id, u.username, u.displayName);
                        } });
                    req.identity = identity_1;
                    next();
                    return [3 /*break*/, 3];
                case 2:
                    _a = _f.sent();
                    res.status(401).json({ error: '团队会话已过期、成员资格被移除或账号服务不可用' });
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
    app.get('/api/auth/me', function (req, res) { return res.json({ user: __assign(__assign({}, req.identity.user), { accountRole: 'user' }) }); });
    var identity = function (req) { return req.identity; };
    var projectRole = function (req, projectId) {
        var _a;
        if (!validId(projectId) || !query('SELECT id FROM projects WHERE id=?', projectId))
            fail(404, '项目不存在');
        return ((_a = query('SELECT role FROM project_members WHERE project_id=? AND user_id=?', projectId, identity(req).user.id)) === null || _a === void 0 ? void 0 : _a.role) || 'editor';
    };
    var requireProject = function () {
        var allowed = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            allowed[_i] = arguments[_i];
        }
        return function (req, _res, next) { var role = projectRole(req, req.params.projectId); if (!allowed.includes(role))
            fail(403, '没有操作此项目的权限'); req.projectRole = role; next(); };
    };
    var read = requireProject('owner', 'editor', 'viewer'), write = requireProject('owner', 'editor');
    app.use(oss.middleware);
    app.use(function (req, res, next) {
        if (!['POST', 'PUT', 'PATCH'].includes(req.method) || req.path.startsWith('/api/storage/')) {
            if (req.method === 'DELETE')
                res.once('finish', function () { return operations.invalidate(); });
            next();
            return;
        }
        void operations.checkWrite(Number(req.headers['content-length']) || 0).then(function () { res.once('finish', function () { if (res.statusCode >= 400)
            operations.invalidate(); }); next(); }).catch(next);
    });
    var requireOwner = function (req, _res, next) { if (identity(req).role !== 'owner')
        return next(Object.assign(new Error('仅团长可管理存储和备份'), { status: 403 })); next(); };
    oss.register(app, requireOwner);
    app.get('/api/storage/updates', requireOwner, function (_req, res, next) { void (0, updateControl_js_1.updateControl)('status').then(function (value) { return res.json(value); }).catch(next); });
    app.patch('/api/storage/updates/policy', requireOwner, function (req, res, next) { void (0, updateControl_js_1.updateControl)('policy', req.body).then(function (value) { return res.json(value); }).catch(next); });
    app.post('/api/storage/updates/check', requireOwner, function (_req, res, next) { void (0, updateControl_js_1.updateControl)('check').then(function (value) { return res.status(202).json(value); }).catch(next); });
    app.get('/api/storage/status', requireOwner, function (_req, res, next) { void operations.status().then(function (value) { return res.json(value); }).catch(next); });
    app.patch('/api/storage/policy', requireOwner, function (req, res) { return res.json({ policy: operations.updatePolicy(req.body) }); });
    app.post('/api/storage/backup', requireOwner, function (_req, res) { void operations.backup().catch(function () { }); res.status(202).json({ backup: { running: true } }); });
    var directory = function (projectId) { return node_path_1.default.join(options.dataDir, 'projects', projectId); };
    var document = function (projectId, type) { var doc = query('SELECT project_id AS projectId,type,content,revision,updated_by AS updatedBy,updated_at AS updatedAt FROM documents WHERE project_id=? AND type=?', projectId, type); if (doc && type === 'requirements' && query("SELECT 1 FROM document_origins WHERE project_id=? AND type=? AND origin='xiaop'", projectId, type))
        doc.origin = 'xiaop'; return doc; };
    var bindings = function (projectId) { var row = query('SELECT * FROM scope_bindings WHERE project_id=?', projectId), value = row ? JSON.parse(row.bindings_json) : {}; return { revision: (row === null || row === void 0 ? void 0 : row.revision) || 0, bindings: Array.isArray(value) ? value : value.bindings || [], navOrder: value.navOrder || [], updatedAt: (row === null || row === void 0 ? void 0 : row.updated_at) || null }; };
    function bindingInput(raw) { var _a; if (!raw || !Array.isArray(raw.bindings) || !Array.isArray((_a = raw.navOrder) !== null && _a !== void 0 ? _a : []))
        fail(400, '影响范围格式无效'); return { bindings: raw.bindings, navOrder: raw.navOrder || [] }; }
    var activity = function (projectId, userId, action, detail) {
        if (detail === void 0) { detail = ''; }
        return run('INSERT INTO activities VALUES(?,?,?,?,?,?)', id(), projectId, userId, action, detail, now());
    };
    function thread(projectId, userId, input) {
        if (input === void 0) { input = {}; }
        var t = now(), threadId = id();
        run('INSERT INTO chat_threads VALUES(?,?,?,?,?,?,?,?,?)', threadId, projectId, String(input.scopeId || ''), String(input.scopeTitle || ''), String(input.title || '需求对话'), String(input.agent || ''), userId, t, t);
        return query('SELECT id,project_id AS projectId,scope_id AS scopeId,scope_title AS scopeTitle,title,agent,created_by AS createdBy,created_at AS createdAt,updated_at AS updatedAt FROM chat_threads WHERE id=?', threadId);
    }
    function createProject(req, input) {
        var name = String(input.name || '').trim(), description = String(input.description || '').trim(), kind = (input.projectKind || input.kind) === 'mini' ? 'mini' : 'project';
        if (!name || name.length > 200 || (kind === 'project' && !description))
            fail(400, '请填写有效项目名称和需求描述');
        var projectId = id(), t = now(), userId = identity(req).user.id;
        run('INSERT INTO projects VALUES(?,?,?,?,?,?,?)', projectId, name, description, userId, t, t, kind);
        run('INSERT INTO project_members VALUES(?,?,?,?)', projectId, userId, 'owner', t);
        for (var _i = 0, _a = __spreadArray(__spreadArray([], docTypes, true), ['prd_review'], false); _i < _a.length; _i++) {
            var type = _a[_i];
            run('INSERT INTO documents VALUES(?,?,?,?,?,?)', projectId, type, '', 0, userId, t);
        }
        if (kind === 'mini') {
            if (input.seedInitialScope !== false)
                (0, initialScope_js_1.seedStorageInitialScope)(db, projectId, name, t);
            else
                run('INSERT INTO scope_bindings VALUES(?,?,0,?)', projectId, JSON.stringify({ bindings: [], navOrder: [] }), t);
        }
        run('INSERT INTO project_state VALUES(?,0)', projectId);
        var initialThread = kind === 'project' ? thread(projectId, userId) : null;
        activity(projectId, userId, '创建项目', name);
        return { id: projectId, name: name, description: description, projectKind: kind, initialThread: initialThread };
    }
    function commit(req, writes, binding, dryRun) {
        if (dryRun === void 0) { dryRun = false; }
        var projectId = req.params.projectId;
        if (!Array.isArray(writes) || (!writes.length && !binding) || writes.length > 3 || new Set(writes.map(function (w) { return w.type; })).size !== writes.length)
            fail(400, '待保存文档无效');
        return tx(function () {
            for (var _i = 0, writes_1 = writes; _i < writes_1.length; _i++) {
                var w = writes_1[_i];
                if (!docTypes.includes(w.type) || typeof w.content !== 'string' || !Number.isInteger(w.revision))
                    fail(400, '文档类型、内容或 revision 无效');
                var current = document(projectId, w.type);
                if (!current || current.revision !== w.revision)
                    fail(409, '文档已被其他成员更新，请刷新后重试');
            }
            var bindingValue;
            if (binding) {
                bindingValue = bindingInput(binding);
                if (!Number.isInteger(binding.revision) || binding.revision !== bindings(projectId).revision)
                    fail(409, '影响范围已更新，请刷新后重试');
            }
            if (dryRun)
                return { ok: true, dryRun: true, documents: writes, bindingRevision: binding ? bindings(projectId).revision : null };
            saveSnapshot(projectId, 'before-save');
            var t = now(), userId = identity(req).user.id;
            var documents = writes.map(function (w) { var current = document(projectId, w.type); if (current.content !== w.content)
                run('UPDATE documents SET content=?,revision=revision+1,updated_by=?,updated_at=? WHERE project_id=? AND type=?', w.content, userId, t, projectId, w.type); if (w.type === 'requirements' && w.origin === 'xiaop')
                run("INSERT OR REPLACE INTO document_origins VALUES(?,?,'xiaop')", projectId, w.type); return __assign(__assign({}, document(projectId, w.type)), { unchanged: current.content === w.content }); });
            var prototypeWrite = writes.find(function (w) { return w.type === 'prototype'; });
            if (prototypeWrite)
                run('INSERT INTO project_state VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET has_prototype=excluded.has_prototype', projectId, prototypeWrite.content.trim() ? 1 : 0);
            if (binding)
                run('INSERT INTO scope_bindings VALUES(?,?,?,?) ON CONFLICT(project_id) DO UPDATE SET bindings_json=excluded.bindings_json,revision=excluded.revision,updated_at=excluded.updated_at', projectId, JSON.stringify(bindingValue), binding.revision + 1, t);
            run('UPDATE projects SET updated_at=? WHERE id=?', t, projectId);
            saveSnapshot(projectId, 'save');
            activity(projectId, userId, '保存文档');
            return { ok: true, documents: documents, bindingRevision: binding ? binding.revision + 1 : null };
        });
    }
    (0, skillTemplates_js_1.registerStorageSkills)(app, db, identity, projectRole);
    (0, styleTemplates_js_1.registerStorageStyles)(app, db);
    (0, prototypeLibrary_js_1.registerStorageLibrary)(app, db, { projectRole: projectRole, document: document, bindings: bindings, commit: commit, identity: identity });
    app.get('/api/projects', function (req, res) {
        var p = (0, pagination_js_1.pagination)(req.query), filter = p.q ? " WHERE (p.name LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\')" : '', params = p.q ? [(0, pagination_js_1.likeValue)(p.q), (0, pagination_js_1.likeValue)(p.q), (0, pagination_js_1.likeValue)(p.q)] : [];
        var total = query.apply(void 0, __spreadArray(['SELECT COUNT(*) AS n FROM projects p LEFT JOIN users u ON u.id=p.created_by' + filter], params, false)).n;
        var projects = rows.apply(void 0, __spreadArray(__spreadArray(["SELECT p.id,p.name,p.description,p.project_kind AS projectKind,p.created_at AS createdAt,p.updated_at AS updatedAt,p.created_by AS createdById,u.display_name AS createdByName,(SELECT COUNT(*) FROM versions WHERE project_id=p.id) AS versionCount,(SELECT COUNT(*) FROM project_members WHERE project_id=p.id) AS memberCount,COALESCE((SELECT role FROM project_members WHERE project_id=p.id AND user_id=?),'editor') AS role,COALESCE((SELECT has_prototype FROM project_state s WHERE s.project_id=p.id),0) AS hasPrototype FROM projects p LEFT JOIN users u ON u.id=p.created_by" + filter + " ORDER BY p.updated_at DESC,p.id LIMIT ? OFFSET ?", identity(req).user.id], params, false), [p.pageSize, p.offset], false)).map(function (value) { return (__assign(__assign({}, value), { hasPrototype: Boolean(value.hasPrototype), members: rows('SELECT u.id,u.display_name AS displayName FROM project_members m JOIN users u ON u.id=m.user_id WHERE m.project_id=? LIMIT 6', value.id) })); });
        var stats = query("SELECT COUNT(*) AS total,SUM(updated_at>=?) AS active,SUM(project_kind='mini') AS mini,SUM(COALESCE((SELECT has_prototype FROM project_state s WHERE s.project_id=projects.id),0)) AS prototypes FROM projects", new Date(Date.now() - 7 * 86400000).toISOString());
        res.json({ projects: projects, pagination: (0, pagination_js_1.pageInfo)(p.page, p.pageSize, total), stats: stats });
    });
    app.post('/api/projects', function (req, res) { return res.status(201).json(tx(function () { return createProject(req, req.body || {}); })); });
    app.get('/api/projects/:projectId', read, function (req, res) { var _a; var project = query('SELECT id,name,description,project_kind AS projectKind,created_at AS createdAt,updated_at AS updatedAt FROM projects WHERE id=?', req.params.projectId); res.json({ project: project, projectKind: project.projectKind, role: req.projectRole, hasPrototype: Boolean((_a = document(project.id, 'prototype')) === null || _a === void 0 ? void 0 : _a.content.trim()) }); });
    app.patch('/api/projects/:projectId', write, function (req, res) { var _a; var name = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || '').trim(); if (!name || name.length > 200)
        fail(400, '项目名称无效'); run('UPDATE projects SET name=?,updated_at=? WHERE id=?', name, now(), req.params.projectId); res.json({ project: { id: req.params.projectId, name: name } }); });
    app.delete('/api/projects/:projectId', requireProject('owner'), function (req, res) { run('DELETE FROM projects WHERE id=?', req.params.projectId); node_fs_1.default.rmSync(directory(req.params.projectId), { recursive: true, force: true }); res.json({ ok: true }); });
    app.get('/api/projects/:projectId/documents/:type', read, function (req, res) { if (!docTypes.includes(req.params.type))
        fail(400, '文档类型无效'); res.json({ document: document(req.params.projectId, req.params.type) }); });
    app.put('/api/projects/:projectId/documents/:type', write, function (req, res) { return res.json({ document: commit(req, [__assign(__assign({}, req.body), { type: req.params.type })], null).documents[0] }); });
    app.post('/api/projects/:projectId/documents/mutation', write, function (req, res) { var _a, _b, _c; return res.json(commit(req, (_a = req.body) === null || _a === void 0 ? void 0 : _a.writes, (_b = req.body) === null || _b === void 0 ? void 0 : _b.binding, ((_c = req.body) === null || _c === void 0 ? void 0 : _c.dryRun) === true)); });
    app.get('/api/projects/:projectId/prd-review', read, function (req, res) { return res.json({ document: document(req.params.projectId, 'prd_review') }); });
    app.put('/api/projects/:projectId/prd-review', write, function (req, res) { var _a; if (typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.content) !== 'string')
        fail(400, '评审内容无效'); var current = document(req.params.projectId, 'prd_review'); if (req.body.revision !== undefined && req.body.revision !== current.revision)
        fail(409, '评审已更新，请刷新后重试'); run("UPDATE documents SET content=?,revision=revision+1,updated_by=?,updated_at=? WHERE project_id=? AND type='prd_review'", req.body.content, identity(req).user.id, now(), req.params.projectId); res.json({ document: document(req.params.projectId, 'prd_review') }); });
    app.get('/api/projects/:projectId/scope-bindings', read, function (req, res) { return res.json(bindings(req.params.projectId)); });
    app.put('/api/projects/:projectId/scope-bindings', write, function (req, res) { commit(req, [], req.body); res.json(bindings(req.params.projectId)); });
    app.put('/api/projects/:projectId/scope-bindings/reorder', write, function (req, res) { var b = req.body || {}; var result = commit(req, [{ type: 'requirements', content: b.requirementsContent, revision: b.requirementsRevision }, { type: 'prd', content: b.prdContent, revision: b.prdRevision }], { bindings: b.bindings, navOrder: b.navOrder, revision: b.bindingsRevision }); res.json(__assign(__assign({}, bindings(req.params.projectId)), { documents: Object.fromEntries(result.documents.map(function (d) { return [d.type, d]; })) })); });
    app.get('/api/projects/:projectId/activities', read, function (req, res) { return res.json({ activities: rows('SELECT a.id,a.action,a.detail,a.created_at AS createdAt,u.display_name AS userName FROM activities a LEFT JOIN users u ON u.id=a.user_id WHERE project_id=? ORDER BY created_at DESC LIMIT 200', req.params.projectId) }); });
    app.get('/api/projects/:projectId/members', read, function (req, res) { return res.json({ members: rows('SELECT u.id,u.username,u.display_name AS displayName,m.role,m.created_at AS joinedAt FROM project_members m JOIN users u ON u.id=m.user_id WHERE project_id=?', req.params.projectId) }); });
    function assignMember(req, userId) { var _a, _b; if (!(identity(req).members || []).some(function (u) { return u.id === userId; }))
        fail(400, '请先邀请该用户加入团队'); var role = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.role) || 'viewer'); if (!['editor', 'viewer'].includes(role))
        fail(400, '角色无效'); if (((_b = query("SELECT role FROM project_members WHERE project_id=? AND user_id=?", req.params.projectId, userId)) === null || _b === void 0 ? void 0 : _b.role) === 'owner')
        fail(403, '不能更改项目所有者'); run('INSERT INTO project_members VALUES(?,?,?,?) ON CONFLICT(project_id,user_id) DO UPDATE SET role=excluded.role', req.params.projectId, userId, role, now()); }
    app.post('/api/projects/:projectId/members', requireProject('owner'), function (req, res) { var u = (identity(req).members || []).find(function (u) { var _a, _b; return u.username === ((_a = req.body) === null || _a === void 0 ? void 0 : _a.username) || u.id === ((_b = req.body) === null || _b === void 0 ? void 0 : _b.userId); }); if (!u)
        fail(400, '该用户尚未加入团队'); assignMember(req, u.id); res.status(201).json({ ok: true }); });
    app.patch('/api/projects/:projectId/members/:userId', requireProject('owner'), function (req, res) { assignMember(req, req.params.userId); res.json({ ok: true }); });
    app.delete('/api/projects/:projectId/members/:userId', requireProject('owner'), function (req, res) { var _a; if (((_a = query('SELECT role FROM project_members WHERE project_id=? AND user_id=?', req.params.projectId, req.params.userId)) === null || _a === void 0 ? void 0 : _a.role) === 'owner')
        fail(403, '不能移除项目所有者'); run('DELETE FROM project_members WHERE project_id=? AND user_id=?', req.params.projectId, req.params.userId); res.json({ ok: true }); });
    app.get('/api/projects/:projectId/attachments', read, function (req, res) { return res.json({ attachments: rows("SELECT id,filename,mime,size,kind,created_at AS createdAt,length(extracted_text)>0 AS hasText FROM attachments WHERE project_id=? AND kind='file' ORDER BY created_at DESC", req.params.projectId) }); });
    app.post('/api/projects/:projectId/attachments', write, function (req, res) {
        var body = req.body || {};
        if (typeof body.filename !== 'string' || typeof body.content !== 'string')
            fail(400, '文件内容无效');
        var filename = node_path_1.default.basename(body.filename).replace(/[^\w.\u4e00-\u9fff()-]+/g, '_').slice(0, 200) || 'file';
        var bytes = body.binaryBase64 ? Buffer.from(body.content.replace(/^data:[^;]+;base64,/, ''), 'base64') : Buffer.from(body.content);
        if (bytes.length > 8 * 1024 * 1024)
            fail(400, '附件请控制在 8MB 以内');
        var attachmentId = id(), storagePath = attachmentId + '_' + filename, dir = node_path_1.default.join(directory(req.params.projectId), 'attachments'), mime = String(body.mime || 'application/octet-stream').slice(0, 120), kind = body.kind === 'file' ? 'file' : 'media';
        node_fs_1.default.mkdirSync(dir, { recursive: true });
        node_fs_1.default.writeFileSync(node_path_1.default.join(dir, storagePath), bytes, { mode: 384 });
        try {
            run('INSERT INTO attachments VALUES(?,?,?,?,?,?,?,?,?)', attachmentId, req.params.projectId, filename, mime, bytes.length, storagePath, /^text\/|application\/json/.test(mime) ? bytes.toString('utf8').slice(0, 100000) : '', kind, now());
        }
        catch (e) {
            node_fs_1.default.rmSync(node_path_1.default.join(dir, storagePath), { force: true });
            throw e;
        }
        res.status(201).json({ attachment: { id: attachmentId, filename: filename, mime: mime, size: bytes.length, kind: kind, createdAt: now() } });
    });
    app.get('/api/projects/:projectId/attachments/:attachmentId/file', read, function (req, res, next) { var row = query('SELECT * FROM attachments WHERE project_id=? AND id=?', req.params.projectId, req.params.attachmentId); if (!row)
        fail(404, '附件不存在'); var file = node_path_1.default.join(directory(req.params.projectId), 'attachments', node_path_1.default.basename(row.storage_path)); if (!node_fs_1.default.existsSync(file)) {
        void oss.cachedAttachment(req.params.projectId, node_path_1.default.basename(row.storage_path)).then(function (cached) { res.set('Content-Type', row.mime); res.set('Content-Disposition', "attachment; filename*=UTF-8''".concat(encodeURIComponent(row.filename))); res.sendFile(cached); }).catch(next);
        return;
    } res.set('Content-Type', row.mime); res.set('Content-Disposition', "attachment; filename*=UTF-8''".concat(encodeURIComponent(row.filename))); res.sendFile(file); });
    app.delete('/api/projects/:projectId/attachments/:attachmentId', write, function (req, res) { var row = query('SELECT storage_path FROM attachments WHERE project_id=? AND id=?', req.params.projectId, req.params.attachmentId); if (!row)
        fail(404, '附件不存在'); run('DELETE FROM attachments WHERE id=?', req.params.attachmentId); node_fs_1.default.rmSync(node_path_1.default.join(directory(req.params.projectId), 'attachments', node_path_1.default.basename(row.storage_path)), { force: true }); res.json({ ok: true }); });
    app.get('/api/projects/:projectId/chat/threads', read, function (req, res) { return res.json({ threads: rows("SELECT id,project_id AS projectId,scope_id AS scopeId,scope_title AS scopeTitle,title,agent,created_by AS createdBy,created_at AS createdAt,updated_at AS updatedAt FROM chat_threads WHERE project_id=? AND (scope_id='' OR scope_id=?) ORDER BY created_at", req.params.projectId, String(req.query.scopeId || '')), hasLegacy: Boolean(query("SELECT id FROM chat_messages WHERE project_id=? AND thread_id='' LIMIT 1", req.params.projectId)) }); });
    app.post('/api/projects/:projectId/chat/threads', write, function (req, res) {
        var _a, _b, _c, _d;
        if (((_a = req.body) === null || _a === void 0 ? void 0 : _a.freeChatContinuation) === true) {
            var projectId_1 = req.params.projectId, sourceId_1 = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.sourceThreadId) || ''), key_1 = String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.continuationKey) || '').slice(0, 200);
            if (!key_1)
                fail(400, '缺少续接请求标识');
            var source_1 = sourceId_1 === 'legacy' ? null : query('SELECT * FROM chat_threads WHERE project_id=? AND id=?', projectId_1, sourceId_1);
            if (!source_1 && sourceId_1 !== 'legacy')
                fail(404, '续接来源对话不存在');
            var existing = (0, chatContinuationContext_js_1.existingChatContinuation)(db, projectId_1, sourceId_1, key_1);
            if (existing)
                return void res.json({ thread: query('SELECT id,project_id AS projectId,scope_id AS scopeId,scope_title AS scopeTitle,title,agent FROM chat_threads WHERE id=?', existing) });
            var result = tx(function () { var _a, _b; var result = thread(projectId_1, identity(req).user.id, { scopeId: (source_1 === null || source_1 === void 0 ? void 0 : source_1.scope_id) || '', scopeTitle: (source_1 === null || source_1 === void 0 ? void 0 : source_1.scope_title) || '', agent: ((_a = req.body) === null || _a === void 0 ? void 0 : _a.agent) || (source_1 === null || source_1 === void 0 ? void 0 : source_1.agent) || '', title: '续接对话' }); (0, chatContinuationContext_js_1.recordChatContinuation)(db, projectId_1, result.id, sourceId_1, key_1, String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.pendingMessage) || '')); return result; });
            return void res.json({ thread: result });
        }
        if (!((_d = req.body) === null || _d === void 0 ? void 0 : _d.projectLevel) && !bindings(req.params.projectId).bindings.some(function (b) { var _a; return b.scopeId === ((_a = req.body) === null || _a === void 0 ? void 0 : _a.scopeId); }))
            fail(400, '请先选择有效影响范围');
        res.json({ thread: thread(req.params.projectId, identity(req).user.id, req.body) });
    });
    function threadId(req, raw) { var value = raw === 'legacy' ? '' : String(raw || ''); if (value && !query('SELECT id FROM chat_threads WHERE project_id=? AND id=?', req.params.projectId, value))
        fail(404, '对话不存在'); return value; }
    app.get('/api/projects/:projectId/chat/messages', read, function (req, res) { return res.json(__assign(__assign({}, (req.query.includeContinuation === '1' ? { contextHistory: (0, chatContinuationContext_js_1.readChatContinuationHistory)(db, req.params.projectId, threadId(req, req.query.threadId)) } : {})), { messages: rows('SELECT id,role,content,created_at AS createdAt FROM chat_messages WHERE project_id=? AND thread_id=? ORDER BY created_at,rowid', req.params.projectId, threadId(req, req.query.threadId)), documents: Object.fromEntries(docTypes.map(function (type) { return [type, document(req.params.projectId, type)]; })), agent: '' })); });
    app.post('/api/projects/:projectId/chat/messages', write, function (req, res) { var _a, _b; var tid = threadId(req, (_a = req.body) === null || _a === void 0 ? void 0 : _a.threadId), items = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.messages) ? req.body.messages : [req.body]; if (items.length > 100)
        fail(400, '单次消息过多'); var inserted = tx(function () { return items.map(function (m) { if (!['user', 'assistant'].includes(m === null || m === void 0 ? void 0 : m.role) || typeof m.content !== 'string')
        fail(400, '消息格式无效'); var message = { id: id(), role: m.role, createdAt: now() }; run('INSERT INTO chat_messages VALUES(?,?,?,?,?,?)', message.id, req.params.projectId, tid, m.role, m.content, message.createdAt); return message; }); }); res.json({ ok: true, inserted: inserted }); });
    app.get('/api/projects/:projectId/chat/runs/active', read, function (_req, res) { return res.json({ run: null }); });
    var snapshot = function (projectId) {
        // A savepoint works both inside commit() and for standalone version recording.
        db.exec('SAVEPOINT snapshot_read');
        try {
            var docs_1 = rows('SELECT type,content,revision FROM documents WHERE project_id=?', projectId);
            var row = query('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?', projectId);
            var captured = (0, snapshotPayload_js_1.readSnapshotBindings)((row === null || row === void 0 ? void 0 : row.bindings_json) || '[]');
            var result = __assign(__assign(__assign(__assign({}, Object.fromEntries(docTypes.map(function (type) { var _a; return [type, ((_a = docs_1.find(function (d) { return d.type === type; })) === null || _a === void 0 ? void 0 : _a.content) || '']; }))), { revisions: Object.fromEntries(docTypes.map(function (type) { var _a; return [type, ((_a = docs_1.find(function (d) { return d.type === type; })) === null || _a === void 0 ? void 0 : _a.revision) || 0]; })) }), captured), { bindingsRevision: (row === null || row === void 0 ? void 0 : row.revision) || 0 });
            db.exec('RELEASE snapshot_read');
            return result;
        }
        catch (error) {
            db.exec('ROLLBACK TO snapshot_read');
            db.exec('RELEASE snapshot_read');
            throw error;
        }
    };
    var hashSnapshot = function (value) { return (0, node_crypto_1.createHash)('sha256').update(JSON.stringify([value.requirements, value.prd, value.prototype, value.bindings, value.navOrder])).digest('hex').slice(0, 32); };
    function saveSnapshot(projectId, reason) {
        var _a, _b;
        var revisionKey = JSON.stringify(rows('SELECT type,revision FROM documents WHERE project_id=? ORDER BY type', projectId)) + ':' + (((_a = query('SELECT revision FROM scope_bindings WHERE project_id=?', projectId)) === null || _a === void 0 ? void 0 : _a.revision) || 0);
        if (((_b = query('SELECT revision_key FROM snapshot_state WHERE project_id=?', projectId)) === null || _b === void 0 ? void 0 : _b.revision_key) === revisionKey)
            return;
        var value = snapshot(projectId), hash = hashSnapshot(value), last = query('SELECT content_hash FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT 1', projectId);
        if ((last === null || last === void 0 ? void 0 : last.content_hash) !== hash) {
            run('INSERT INTO project_snapshots VALUES(?,?,?,?,?,?)', id(), projectId, now(), reason, JSON.stringify(value), hash);
            run('DELETE FROM project_snapshots WHERE project_id=? AND id NOT IN (SELECT id FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT ?)', projectId, projectId, operations.policy.snapshotRetention);
        }
        run('INSERT INTO snapshot_state VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET revision_key=excluded.revision_key', projectId, revisionKey);
    }
    app.get('/api/projects/:projectId/versions', read, function (req, res) { return res.json({ versions: rows('SELECT v.id,v.label,v.note,v.created_at AS createdAt,u.display_name AS createdByName FROM versions v LEFT JOIN users u ON u.id=v.created_by WHERE project_id=? ORDER BY created_at DESC', req.params.projectId) }); });
    function pruneVersions(projectId) { var limit = operations.policy.versionRetention; if (limit)
        run('DELETE FROM versions WHERE project_id=? AND id NOT IN (SELECT id FROM versions WHERE project_id=? ORDER BY created_at DESC,rowid DESC LIMIT ?)', projectId, projectId, limit); }
    app.get('/api/projects/:projectId/versions/compare/latest', read, function (req, res) { var row = query('SELECT snapshot_json FROM versions WHERE project_id=? ORDER BY created_at DESC LIMIT 1', req.params.projectId); res.json({ previous: row ? { snapshot: JSON.parse(row.snapshot_json) } : null }); });
    app.post('/api/projects/:projectId/versions/from-share', write, function (req, res) { var versionId = id(); run('INSERT INTO versions VALUES(?,?,?,?,?,?,?)', versionId, req.params.projectId, '版本 ' + now(), ' ', identity(req).user.id, now(), JSON.stringify(snapshot(req.params.projectId))); pruneVersions(req.params.projectId); res.status(201).json({ ok: true, recorded: true, id: versionId }); });
    app.get('/api/projects/:projectId/versions/source/history', read, function (req, res) { return res.json({ versions: rows('SELECT id,created_at AS createdAt FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT 100', req.params.projectId) }); });
    app.get('/api/projects/:projectId/versions/:versionId', read, function (req, res) { var row = query('SELECT id,label,note,created_at AS createdAt,snapshot_json FROM versions WHERE project_id=? AND id=?', req.params.projectId, req.params.versionId); if (!row)
        fail(404, '版本不存在'); var snapshot_json = row.snapshot_json, version = __rest(row, ["snapshot_json"]); res.json({ version: __assign(__assign({}, version), { snapshot: JSON.parse(snapshot_json), previous: null }) }); });
    app.get('/api/projects/:projectId/snapshots', read, function (req, res) { return res.json({ snapshots: rows('SELECT id,created_at AS createdAt,reason,content_hash AS contentHash FROM project_snapshots WHERE project_id=? ORDER BY rowid DESC LIMIT 80', req.params.projectId), currentContentHash: hashSnapshot(snapshot(req.params.projectId)), intervalMinutes: 10 }); });
    app.post('/api/projects/:projectId/versions', write, function (req, res) { var _a, _b; var label = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.label) || '').trim(); if (!label)
        fail(400, '请填写版本名称'); var version = { id: id(), label: label, note: String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.note) || ''), createdAt: now() }; run('INSERT INTO versions VALUES(?,?,?,?,?,?,?)', version.id, req.params.projectId, label, version.note, identity(req).user.id, version.createdAt, JSON.stringify(snapshot(req.params.projectId))); pruneVersions(req.params.projectId); res.status(201).json(version); });
    app.get('/api/projects/:projectId/snapshots/:snapshotId', read, function (req, res) { var _a, _b, _c; var row = query('SELECT id,created_at AS createdAt,reason,content_hash AS contentHash,snapshot_json FROM project_snapshots WHERE project_id=? AND id=?', req.params.projectId, req.params.snapshotId); if (!row)
        fail(404, '快照不存在'); var snapshot_json = row.snapshot_json, metadata = __rest(row, ["snapshot_json"]), value = JSON.parse(snapshot_json); if (req.query.preview === '1') {
        res.json(__assign(__assign({}, metadata), { summary: { requirements: ((_a = value.requirements) === null || _a === void 0 ? void 0 : _a.length) || 0, prd: ((_b = value.prd) === null || _b === void 0 ? void 0 : _b.length) || 0, prototype: ((_c = value.prototype) === null || _c === void 0 ? void 0 : _c.length) || 0 } }));
        return;
    } res.json({ snapshot: __assign(__assign({}, metadata), { snapshot: value }) }); });
    app.post('/api/projects/:projectId/snapshots/:snapshotId/restore', write, function (req, res) { var row = query('SELECT snapshot_json FROM project_snapshots WHERE project_id=? AND id=?', req.params.projectId, req.params.snapshotId); if (!row)
        fail(404, '快照不存在'); var value = JSON.parse(row.snapshot_json), result = commit(req, docTypes.map(function (type) { return ({ type: type, content: String(value[type] || ''), revision: document(req.params.projectId, type).revision }); }), __assign(__assign({}, value), { revision: bindings(req.params.projectId).revision })); res.json(__assign(__assign({}, result), { bindingsRevision: result.bindingRevision, bindings: value.bindings || [], navOrder: value.navOrder || [] })); });
    var presence = function (projectId) { return rows('SELECT u.id,u.username,u.display_name AS displayName,p.current_view AS currentView,p.last_seen_at AS lastSeenAt FROM presence p JOIN users u ON u.id=p.user_id WHERE project_id=? AND last_seen_at>=?', projectId, new Date(Date.now() - 120000).toISOString()); };
    app.post('/api/projects/:projectId/presence/heartbeat', read, function (req, res) { var _a; run('INSERT INTO presence VALUES(?,?,?,?) ON CONFLICT(project_id,user_id) DO UPDATE SET last_seen_at=excluded.last_seen_at,current_view=excluded.current_view', req.params.projectId, identity(req).user.id, now(), String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.currentView) || '')); res.json({ ok: true }); });
    app.get('/api/projects/:projectId/presence', read, function (req, res) { return res.json({ presence: presence(req.params.projectId) }); });
    app.get('/api/projects/:projectId/presence/stream', read, function (req, res) { res.set('Content-Type', 'text/event-stream'); res.set('Connection', 'keep-alive'); res.flushHeaders(); res.write("data: ".concat(JSON.stringify({ presence: presence(req.params.projectId) }), "\n\n")); res.end(); });
    // Persist the requirement queue as user data; never run generation or proprietary transformations.
    var poolItem = function (row) { return (__assign(__assign({}, JSON.parse(row.payload)), { id: row.id, revision: row.revision, createdAt: row.created_at })); };
    function poolInput(raw) { if (typeof (raw === null || raw === void 0 ? void 0 : raw.name) !== 'string' || !raw.name.trim() || raw.name.length > 200 || typeof raw.description !== 'string')
        fail(400, '需求名称或描述无效'); var result = __assign({}, raw); delete result.id; delete result.revision; delete result.createdAt; delete result.projectId; return result; }
    app.get('/api/requirement-pool', function (_req, res) { return res.json({ items: rows('SELECT * FROM requirement_pool ORDER BY created_at DESC').map(function (row) { var _a = poolItem(row), screenshots = _a.screenshots, item = __rest(_a, ["screenshots"]); return __assign(__assign({}, item), { screenshotCount: Array.isArray(screenshots) ? screenshots.length : 0, canOpenProject: Boolean(item.projectId) }); }) }); });
    app.get('/api/requirement-pool/:id/screenshots', function (req, res) { var row = query('SELECT * FROM requirement_pool WHERE id=?', req.params.id); if (!row)
        fail(404, '需求不存在'); res.json({ screenshots: poolItem(row).screenshots || [], revision: row.revision }); });
    app.post('/api/requirement-pool', function (req, res) { var itemId = id(); run('INSERT INTO requirement_pool VALUES(?,?,1,?,?)', itemId, JSON.stringify(poolInput(req.body)), identity(req).user.id, now()); res.status(201).json({ id: itemId }); });
    app.put('/api/requirement-pool/:id', function (req, res) { var _a; var row = query('SELECT * FROM requirement_pool WHERE id=?', req.params.id); if (!row || row.revision !== ((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision))
        fail(409, '需求已更新或不存在'); var previous = JSON.parse(row.payload), value = __assign(__assign({}, previous), poolInput(req.body)); run('UPDATE requirement_pool SET payload=?,revision=revision+1 WHERE id=?', JSON.stringify(value), row.id); res.json({ ok: true }); });
    app.patch('/api/requirement-pool/:id/:field', function (req, res) {
        var _a, _b;
        var _c, _d;
        var fields = { 'priority': 'priority', 'status': 'status', 'planned-at': 'plannedAt' }, field = fields[req.params.field];
        if (!field || typeof ((_c = req.body) === null || _c === void 0 ? void 0 : _c[field]) !== 'string')
            fail(400, '字段无效');
        var row = query('SELECT * FROM requirement_pool WHERE id=?', req.params.id);
        if (!row || row.revision !== ((_d = req.body) === null || _d === void 0 ? void 0 : _d.revision))
            fail(409, '需求已更新或不存在');
        run('UPDATE requirement_pool SET payload=?,revision=revision+1 WHERE id=?', JSON.stringify(__assign(__assign({}, JSON.parse(row.payload)), (_a = {}, _a[field] = req.body[field], _a))), row.id);
        res.json((_b = {}, _b[field] = req.body[field], _b.revision = row.revision + 1, _b));
    });
    app.delete('/api/requirement-pool/:id', function (req, res) { var _a; if (!run('DELETE FROM requirement_pool WHERE id=? AND revision=?', req.params.id, ((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision) || 0).changes)
        fail(409, '需求已更新或不存在'); res.json({ ok: true }); });
    app.post('/api/requirement-pool/:id/create-project', function (req, res) { var result = tx(function () { var _a; var row = query('SELECT * FROM requirement_pool WHERE id=?', req.params.id); if (!row)
        fail(404, '需求不存在'); var value = JSON.parse(row.payload); if (value.projectId) {
        projectRole(req, value.projectId);
        return { id: value.projectId, created: false };
    } if (row.revision !== ((_a = req.body) === null || _a === void 0 ? void 0 : _a.revision))
        fail(409, '需求已更新'); var project = createProject(req, __assign(__assign({}, value), req.body)); run('UPDATE requirement_pool SET payload=?,revision=revision+1 WHERE id=?', JSON.stringify(__assign(__assign({}, value), { projectId: project.id })), row.id); return __assign(__assign({}, project), { created: true }); }); res.status(result.created ? 201 : 200).json(result); });
    (0, initialScope_js_1.repairBlankMiniScopes)(db);
    oss.installTriggers();
    app.use(function (_req, res) { return res.status(404).json({ error: '此独立服务仅提供数据读写接口；生成和高级编辑需由成员本机处理' }); });
    app.use(function (error, _req, res, _next) { return res.status(error.status || (error.type === 'entity.too.large' ? 413 : 500)).json({ error: error.status || error.type === 'entity.too.large' ? error.message : '存储操作失败，请检查服务器日志' }); });
    var closed = false, snapshotScan = false;
    var snapshotTimer = setInterval(function () { if (snapshotScan || closed || process.env.PM_DESIGN_UPDATE_TRIAL === '1')
        return; snapshotScan = true; void (function () { return __awaiter(_this, void 0, void 0, function () { var after, batch, _i, batch_1, row; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                after = '';
                _a.label = 1;
            case 1:
                if (!!closed) return [3 /*break*/, 6];
                batch = rows('SELECT id FROM projects WHERE id>? ORDER BY id LIMIT 25', after);
                if (!batch.length)
                    return [3 /*break*/, 6];
                _i = 0, batch_1 = batch;
                _a.label = 2;
            case 2:
                if (!(_i < batch_1.length)) return [3 /*break*/, 5];
                row = batch_1[_i];
                if (closed)
                    return [2 /*return*/];
                saveSnapshot(row.id, 'interval');
                return [4 /*yield*/, new Promise(function (resolve) { return setImmediate(resolve); })];
            case 3:
                _a.sent();
                _a.label = 4;
            case 4:
                _i++;
                return [3 /*break*/, 2];
            case 5:
                after = batch.at(-1).id;
                return [3 /*break*/, 1];
            case 6: return [2 /*return*/];
        }
    }); }); })().catch(function () { return console.error('[team-storage] snapshot failed'); }).finally(function () { snapshotScan = false; }); }, 10 * 60 * 1000);
    snapshotTimer.unref();
    return { app: app, bindingInfo: function () { var b = binding(); return b ? { teamId: b.teamId, serverId: b.serverId } : null; },
        matchesStatus: function (input) { var b = binding(); return Boolean(b && typeof (input === null || input === void 0 ? void 0 : input.challenge) === 'string' && input.challenge.length <= 128 && equal(hmac(b.secret, 'status:' + input.challenge), String(input.proof || ''))); },
        hasViewerProject: function (projectId) { return validId(projectId) && Boolean(query('SELECT id FROM projects WHERE id=?', projectId)); },
        close: function () { closed = true; clearInterval(snapshotTimer); operations.close(); oss.close(); db.close(); } };
}
