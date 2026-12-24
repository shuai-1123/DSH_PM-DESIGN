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
exports.createMultiTeamStorageApp = createMultiTeamStorageApp;
var contentLimits_cjs_1 = require("../../../desktop/src/contentLimits.cjs");
var express_1 = require("express");
var cors_1 = require("cors");
var jsonwebtoken_1 = require("jsonwebtoken");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
var server_js_1 = require("./server.js");
var validId = function (id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id); };
var equal = function (a, b) { var x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && (0, node_crypto_1.timingSafeEqual)(x, y); };
/** One listener, separate complete data planes. Unverified JWT claims select a
 * plane only; that plane still verifies the signature and live team membership. */
function createMultiTeamStorageApp(options) {
    if (options.pairingKey.length < 32)
        throw new Error('部署配对密钥至少需要 32 位');
    var platform = new URL(options.platformBase);
    if (platform.protocol !== 'https:' || platform.username || platform.password || platform.pathname !== '/' || platform.search || platform.hash)
        throw new Error('平台地址必须是 HTTPS 根地址');
    var root = node_path_1.default.resolve(options.dataDir), tenantRoot = node_path_1.default.join(root, 'team-tenants');
    node_fs_1.default.mkdirSync(root, { recursive: true, mode: 448 });
    var tenants = new Map();
    var legacy;
    var close = function () { for (var _i = 0, _a = new Set(__spreadArray([legacy], tenants.values(), true)); _i < _a.length; _i++) {
        var tenant = _a[_i];
        tenant === null || tenant === void 0 ? void 0 : tenant.close();
    } };
    try {
        // Never move or re-key an existing deployment. Its tokens, files and OSS
        // prefixes remain valid while additional teams use their own directories.
        if (node_fs_1.default.existsSync(node_path_1.default.join(root, 'pm-design.sqlite'))) {
            legacy = (0, server_js_1.createStorageApp)(__assign(__assign({}, options), { sharedDeployment: true }));
            var b = legacy.bindingInfo();
            if (b)
                tenants.set(b.teamId, legacy);
        }
        if (node_fs_1.default.existsSync(tenantRoot)) {
            if (node_fs_1.default.lstatSync(tenantRoot).isSymbolicLink())
                throw new Error('团队数据根目录不能是符号链接');
            for (var _i = 0, _a = node_fs_1.default.readdirSync(tenantRoot); _i < _a.length; _i++) {
                var name_1 = _a[_i];
                var dir = node_path_1.default.join(tenantRoot, name_1);
                if (!validId(name_1) || !node_fs_1.default.existsSync(node_path_1.default.join(dir, 'pm-design.sqlite')))
                    continue;
                if (node_fs_1.default.lstatSync(dir).isSymbolicLink() || !node_fs_1.default.statSync(dir).isDirectory())
                    throw new Error('团队数据目录无效');
                var tenant = (0, server_js_1.createStorageApp)(__assign(__assign({}, options), { dataDir: dir, sharedDeployment: true })), b = tenant.bindingInfo();
                if (!b) {
                    tenant.close();
                    continue;
                }
                if (b.teamId !== name_1 || tenants.has(name_1)) {
                    tenant.close();
                    throw new Error('团队存储配对目录冲突，请检查备份');
                }
                tenants.set(name_1, tenant);
            }
        }
    }
    catch (error) {
        close();
        throw error;
    }
    var app = (0, express_1.default)();
    app.disable('x-powered-by');
    app.use((0, cors_1.default)({ exposedHeaders: ['X-PM-Storage-Sync'] }));
    app.use(express_1.default.json({ limit: contentLimits_cjs_1.MAX_DOCUMENT_REQUEST_BYTES }));
    app.use(function (_req, res, next) { res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff'); next(); });
    app.get('/api/health', function (_req, res) { return res.json({ ok: true, name: 'PM Design Team Storage', version: process.env.PM_DESIGN_RELEASE_VERSION || '1.6.0', releaseSequence: Number(process.env.PM_DESIGN_RELEASE_SEQUENCE || 0), updateTrial: process.env.PM_DESIGN_UPDATE_TRIAL === '1', multiTeam: true, capabilities: ['multi-team', 'documents', 'attachments', 'revisions', 'team-auth', 'prototype-library', 'storage-config-management', 'aliyun-oss', 'tencent-cos'] }); });
    if (options.viewerDir) {
        app.use('/viewer-assets', express_1.default.static(node_path_1.default.join(options.viewerDir, 'viewer-assets'), { dotfiles: 'deny', index: false }));
        app.get(['/', '/index.html', '/view/:projectId'], function (_req, res) { return res.sendFile(node_path_1.default.join(options.viewerDir, 'index.html')); });
    }
    app.use(function (req, res, next) {
        var _a, _b, _c, _d;
        try {
            var tenant = void 0;
            if (req.path === '/api/team-server/pair' && req.method === 'POST') {
                if (process.env.PM_DESIGN_UPDATE_TRIAL === '1')
                    return res.status(503).json({ error: '团队服务正在更新，请稍后重试' });
                var b_1 = req.body;
                if (typeof (b_1 === null || b_1 === void 0 ? void 0 : b_1.pairingKey) !== 'string' || !equal(options.pairingKey, b_1.pairingKey))
                    return res.status(403).json({ error: '部署配对密钥无效' });
                if (!validId(b_1.teamId) || !validId(b_1.ownerId) || typeof b_1.teamName !== 'string' || !b_1.teamName.trim() || b_1.platformBase !== platform.origin)
                    return res.status(400).json({ error: '配对信息或平台地址无效' });
                tenant = tenants.get(b_1.teamId);
                if (!tenant) {
                    if (legacy && !legacy.bindingInfo())
                        tenant = legacy;
                    else {
                        node_fs_1.default.mkdirSync(tenantRoot, { recursive: true, mode: 448 });
                        var dir = node_path_1.default.join(tenantRoot, b_1.teamId);
                        if (node_fs_1.default.existsSync(dir) && node_fs_1.default.lstatSync(dir).isSymbolicLink())
                            throw new Error('团队数据目录无效');
                        tenant = (0, server_js_1.createStorageApp)(__assign(__assign({}, options), { dataDir: dir, sharedDeployment: true }));
                    }
                    var created_1 = tenant;
                    res.once('finish', function () { var _a; if (((_a = created_1.bindingInfo()) === null || _a === void 0 ? void 0 : _a.teamId) === b_1.teamId)
                        tenants.set(b_1.teamId, created_1);
                    else {
                        if (tenants.get(b_1.teamId) === created_1)
                            tenants.delete(b_1.teamId);
                        if (created_1 !== legacy)
                            created_1.close();
                    } });
                    // Register synchronously so another pair cannot open this database twice.
                    tenants.set(b_1.teamId, created_1);
                }
            }
            else if (req.path === '/api/team-server/status' && req.method === 'POST') {
                var matches = __spreadArray([], new Set(tenants.values()), true).filter(function (item) { return item.matchesStatus(req.body); });
                if (matches.length === 1)
                    tenant = matches[0];
            }
            else if (req.path === '/api/team-server/storage-config' && req.method === 'POST') {
                if (validId((_a = req.body) === null || _a === void 0 ? void 0 : _a.teamId))
                    tenant = tenants.get(req.body.teamId);
            }
            else {
                var token = ((_b = /^Bearer (.+)$/i.exec(req.headers.authorization || '')) === null || _b === void 0 ? void 0 : _b[1]) || (typeof req.query.token === 'string' ? req.query.token : '');
                if (token) {
                    var claims = null;
                    try {
                        claims = jsonwebtoken_1.default.decode(token);
                    }
                    catch (_e) { }
                    if (claims && typeof claims === 'object' && validId(claims.tid)) {
                        var selected = tenants.get(claims.tid);
                        if (((_c = selected === null || selected === void 0 ? void 0 : selected.bindingInfo()) === null || _c === void 0 ? void 0 : _c.serverId) === claims.sid)
                            tenant = selected;
                    }
                }
                else if (req.path.startsWith('/api/viewer/') || req.path.startsWith('/view/') || req.path === '/' || req.path === '/index.html' || req.path.startsWith('/viewer-assets/')) {
                    var project_1 = ((_d = /^\/(?:api\/viewer\/projects|view)\/([A-Za-z0-9_-]+)(?:\/|$)/.exec(req.path)) === null || _d === void 0 ? void 0 : _d[1]) || (validId(req.query.contextProject) ? req.query.contextProject : undefined);
                    if (validId(req.query.teamId))
                        tenant = tenants.get(req.query.teamId);
                    else if (project_1) {
                        var matches = __spreadArray([], new Set(tenants.values()), true).filter(function (item) { return item.hasViewerProject(project_1); });
                        if (matches.length === 1)
                            tenant = matches[0];
                    }
                    else if (tenants.size === 1)
                        tenant = tenants.values().next().value;
                    if (!tenant)
                        return res.status(400).json({ error: '请通过具体团队的项目链接访问；多个团队时需指定 teamId' });
                }
            }
            if (!tenant)
                return res.status(401).json({ error: '团队授权无效或该团队尚未配对' });
            if (tenants.size > 1 && req.path.startsWith('/api/storage/updates') && req.method !== 'GET')
                return res.status(409).json({ error: '共享实例更新影响所有团队，请由服务器管理员统一操作' });
            tenant.app(req, res, next);
        }
        catch (error) {
            next(error);
        }
    });
    app.use(function (error, _req, res, _next) { return res.status(error.type === 'entity.too.large' ? 413 : 500).json({ error: error.type === 'entity.too.large' ? '请求内容过大' : '团队存储路由失败，请检查服务器日志' }); });
    return { app: app, close: close };
}
