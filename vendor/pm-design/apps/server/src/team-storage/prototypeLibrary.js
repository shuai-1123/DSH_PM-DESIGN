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
exports.registerStorageLibrary = registerStorageLibrary;
var pagination_js_1 = require("./pagination.js");
var node_crypto_1 = require("node:crypto");
var prototypeLibraryScopes_js_1 = require("../prototypeLibraryScopes.js");
var prototypeLibraryApply_js_1 = require("../prototypeLibraryApply.js");
function registerStorageLibrary(app, db, h) {
    db.exec("CREATE TABLE IF NOT EXISTS library_folders(id TEXT PRIMARY KEY,parent_id TEXT REFERENCES library_folders(id) ON DELETE CASCADE,name TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);\n CREATE TABLE IF NOT EXISTS library_items(id TEXT PRIMARY KEY,source_project_id TEXT NOT NULL,source_scope_id TEXT NOT NULL,folder_id TEXT REFERENCES library_folders(id) ON DELETE SET NULL,payload TEXT NOT NULL,created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(source_project_id,source_scope_id));");
    db.exec('CREATE INDEX IF NOT EXISTS library_items_updated_idx ON library_items(updated_at DESC,id); CREATE INDEX IF NOT EXISTS library_items_folder_idx ON library_items(folder_id,updated_at DESC); CREATE INDEX IF NOT EXISTS library_folders_parent_idx ON library_folders(parent_id);');
    var packageCache = new Map();
    var cacheBytes = 0;
    var now = function () { return new Date().toISOString(); }, id = function () { return (0, node_crypto_1.randomUUID)().replaceAll('-', ''); };
    var fail = function (status, message) { throw Object.assign(new Error(message), { status: status }); };
    var one = function (sql) {
        var _a;
        var args = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            args[_i - 1] = arguments[_i];
        }
        return (_a = db.prepare(sql)).get.apply(_a, args);
    };
    var all = function (sql) {
        var _a;
        var args = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            args[_i - 1] = arguments[_i];
        }
        return (_a = db.prepare(sql)).all.apply(_a, args);
    };
    var run = function (sql) {
        var _a;
        var args = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            args[_i - 1] = arguments[_i];
        }
        return (_a = db.prepare(sql)).run.apply(_a, args);
    };
    var transaction = function (operation) { db.exec('BEGIN IMMEDIATE'); try {
        var result = operation();
        db.exec('COMMIT');
        return result;
    }
    catch (error) {
        db.exec('ROLLBACK');
        throw error;
    } };
    function project(req, projectId, edit) {
        if (edit === void 0) { edit = false; }
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(projectId))
            fail(400, '请选择有效需求');
        var value = one('SELECT id,name FROM projects WHERE id=?', projectId);
        if (!value)
            fail(404, '源需求不存在');
        var role = h.projectRole(req, projectId);
        if (!role || (edit && !['owner', 'editor'].includes(role)))
            fail(403, '无权操作该需求');
        return value;
    }
    var sourceRevision = function (projectId) { var _a; return JSON.stringify(all('SELECT type,revision FROM documents WHERE project_id=? ORDER BY type', projectId)) + ':' + (((_a = one('SELECT revision FROM scope_bindings WHERE project_id=?', projectId)) === null || _a === void 0 ? void 0 : _a.revision) || 0); };
    function packages(req, projectId) {
        var _a, _b, _c;
        var source = project(req, projectId), binding = h.bindings(projectId);
        var revision = sourceRevision(projectId) + ':' + source.name;
        var cached = packageCache.get(projectId);
        if ((cached === null || cached === void 0 ? void 0 : cached.revision) === revision) {
            packageCache.delete(projectId);
            packageCache.set(projectId, cached);
            return cached.value;
        }
        if (cached) {
            cacheBytes -= cached.bytes;
            packageCache.delete(projectId);
        }
        var result = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)({ html: ((_a = h.document(projectId, 'prototype')) === null || _a === void 0 ? void 0 : _a.content) || '', prd: ((_b = h.document(projectId, 'prd')) === null || _b === void 0 ? void 0 : _b.content) || '', requirements: ((_c = h.document(projectId, 'requirements')) === null || _c === void 0 ? void 0 : _c.content) || '', bindings: binding.bindings || [], navOrder: binding.navOrder || [] });
        var value = { source: source, items: result }, bytes = Buffer.byteLength(JSON.stringify(value));
        if (bytes <= 16 * 1024 * 1024) {
            while (packageCache.size >= 128 || cacheBytes + bytes > 32 * 1024 * 1024) {
                var oldest = packageCache.keys().next().value;
                cacheBytes -= packageCache.get(oldest).bytes;
                packageCache.delete(oldest);
            }
            packageCache.set(projectId, { revision: revision, value: value, bytes: bytes });
            cacheBytes += bytes;
        }
        return value;
    }
    var folder = function (folderId) { if (folderId == null || folderId === '')
        return null; if (typeof folderId !== 'string' || !one('SELECT id FROM library_folders WHERE id=?', folderId))
        fail(400, '目录不存在'); return folderId; };
    function mapped(row, full, updates) {
        var _a;
        if (full === void 0) { full = false; }
        var value = JSON.parse(row.payload);
        var hasUpdate = false;
        if (updates) {
            var source = (_a = updates.get(row.source_project_id)) === null || _a === void 0 ? void 0 : _a.items.find(function (item) { return item.scopeId === row.source_scope_id; });
            hasUpdate = Boolean(source && (0, node_crypto_1.createHash)('sha256').update(source.html).digest('hex') !== value.contentHash);
        }
        var item = __assign(__assign({}, value), { id: row.id, folderId: row.folder_id, createdAt: row.created_at, updatedAt: row.updated_at, hasUpdate: hasUpdate });
        delete item.sourceRevision;
        if (!full) {
            item.htmlPreview = String(item.html || '').slice(0, 400);
            delete item.html;
        }
        return item;
    }
    function save(req, projectId, picked, folderId, keepFolder) {
        if (keepFolder === void 0) { keepFolder = false; }
        var target = folder(folderId), _a = packages(req, projectId), source = _a.source, items = _a.items;
        var selected = picked.length ? items.filter(function (item) { return picked.includes(item.scopeId); }) : items;
        if (!selected.length)
            fail(400, '没有可入库的影响范围原型，请先保存原型');
        if (picked.some(function (value) { return !items.some(function (item) { return item.scopeId === value; }); }))
            fail(400, '所选影响范围已不存在，请刷新重试');
        return transaction(function () { return selected.map(function (item) {
            var previous = one('SELECT * FROM library_items WHERE source_project_id=? AND source_scope_id=?', projectId, item.scopeId), key = (previous === null || previous === void 0 ? void 0 : previous.id) || id(), time = now();
            var payload = { sourceRevision: sourceRevision(projectId), title: item.title, aliases: [item.title], kind: item.kind, html: item.html, prototypeMode: item.mode, platform: item.platform, sourceScopeId: item.scopeId, surfaceIds: item.surfaceIds, sourceProjectId: projectId, sourceProjectName: source.name, sourceSurfaceId: item.surfaceId, contentHash: (0, node_crypto_1.createHash)('sha256').update(item.html).digest('hex') };
            if (previous)
                run('UPDATE library_items SET payload=?,folder_id=?,updated_at=? WHERE id=?', JSON.stringify(payload), keepFolder ? previous.folder_id : target, time, key);
            else
                run('INSERT INTO library_items VALUES(?,?,?,?,?,?,?,?)', key, projectId, item.scopeId, target, JSON.stringify(payload), h.identity(req).user.id, time, time);
            return mapped(one('SELECT * FROM library_items WHERE id=?', key));
        }); });
    }
    var base = '/api/prototype-library';
    var folders = function () { return all('SELECT id,parent_id AS parentId,name,0 AS sortOrder,created_at AS createdAt,updated_at AS updatedAt FROM library_folders ORDER BY created_at,id'); };
    app.get(base, function (req, res) {
        var p = (0, pagination_js_1.pagination)(req.query), filter = p.q ? " WHERE (json_extract(payload,'$.title') LIKE ? ESCAPE '\\' OR json_extract(payload,'$.aliases') LIKE ? ESCAPE '\\' OR folder_id IN (WITH RECURSIVE matched(id) AS (SELECT id FROM library_folders WHERE name LIKE ? ESCAPE '\\' UNION SELECT f.id FROM library_folders f JOIN matched m ON f.parent_id=m.id) SELECT id FROM matched))" : '', args = p.q ? [(0, pagination_js_1.likeValue)(p.q), (0, pagination_js_1.likeValue)(p.q), (0, pagination_js_1.likeValue)(p.q)] : [];
        var extra = '';
        var _loop_1 = function (key, allowed) {
            var value = req.query[key];
            if (value !== undefined) {
                if (typeof value !== 'string' || !allowed.some(function (option) { return option === value; }))
                    fail(400, '原型筛选参数无效');
                extra += (filter || extra ? ' AND ' : ' WHERE ') + "json_extract(payload,'$.".concat(key, "')=?");
                args.push(value);
            }
        };
        for (var _i = 0, _a = [['kind', ['screen', 'modal', 'drawer']], ['platform', ['web', 'mobile']]]; _i < _a.length; _i++) {
            var _b = _a[_i], key = _b[0], allowed = _b[1];
            _loop_1(key, allowed);
        }
        var total = one.apply(void 0, __spreadArray(['SELECT COUNT(*) AS n FROM library_items' + filter + extra], args, false)).n;
        var rows = all.apply(void 0, __spreadArray(__spreadArray(["SELECT id,source_project_id,source_scope_id,folder_id,json_remove(payload,'$.html') AS payload,created_at,updated_at FROM library_items" + filter + extra + ' ORDER BY updated_at DESC,id LIMIT ? OFFSET ?'], args, false), [p.pageSize, p.offset], false)), updates = new Map();
        for (var _c = 0, rows_1 = rows; _c < rows_1.length; _c++) {
            var row = rows_1[_c];
            if (JSON.parse(row.payload).sourceRevision !== sourceRevision(row.source_project_id) && !updates.has(row.source_project_id)) {
                try {
                    updates.set(row.source_project_id, packages(req, row.source_project_id));
                }
                catch (_d) {
                    updates.set(row.source_project_id, { items: [] });
                }
            }
        }
        res.json({ folders: folders(), items: rows.map(function (row) { return mapped(row, false, updates); }), pagination: (0, pagination_js_1.pageInfo)(p.page, p.pageSize, total) });
    });
    app.get(base + '/folders', function (_req, res) { return res.json({ folders: folders() }); });
    app.post(base + '/folders', function (req, res) { var _a, _b; var name = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || '').trim(); if (!name || name.length > 120)
        fail(400, '请输入有效目录名称'); var parent = folder((_b = req.body) === null || _b === void 0 ? void 0 : _b.parentId), key = id(), time = now(); run('INSERT INTO library_folders VALUES(?,?,?,?,?)', key, parent, name, time, time); res.status(201).json({ folder: folders().find(function (value) { return value.id === key; }) }); });
    app.patch(base + '/folders/:folderId', function (req, res) { var _a; var key = folder(req.params.folderId), name = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || '').trim(); if (!name || name.length > 120)
        fail(400, '请输入有效目录名称'); run('UPDATE library_folders SET name=?,updated_at=? WHERE id=?', name, now(), key); res.json({ folder: folders().find(function (value) { return value.id === key; }) }); });
    app.delete(base + '/folders/:folderId', function (req, res) { var key = folder(req.params.folderId); run('DELETE FROM library_folders WHERE id=?', key); res.json({ ok: true }); });
    app.get(base + '/import/candidates', function (req, res) { var projectId = String(req.query.projectId || ''), result = packages(req, projectId); res.json({ project: result.source, surfaces: result.items.map(function (item) { return ({ surfaceId: item.scopeId, title: item.title, kind: item.kind, aliases: [item.title] }); }) }); });
    app.get(base + '/import/preview', function (req, res) { var result = packages(req, String(req.query.projectId || '')), item = result.items.find(function (value) { return value.scopeId === req.query.surfaceId; }); if (!item)
        fail(404, '找不到所选原型'); res.json({ html: item.html, surfaceId: item.surfaceId, kind: item.kind }); });
    app.post(base + '/import', function (req, res) { var _a; if (!Array.isArray((_a = req.body) === null || _a === void 0 ? void 0 : _a.surfaceIds) || req.body.surfaceIds.some(function (value) { return typeof value !== 'string'; }))
        fail(400, '请选择有效原型'); var items = save(req, String(req.body.projectId || ''), req.body.surfaceIds, req.body.folderId); res.json({ items: items, message: "\u5DF2\u5BFC\u5165 ".concat(items.length, " \u4E2A\u9875\u9762\u5230\u539F\u578B\u5E93") }); });
    app.post(base + '/sync-share', function (req, res) { var _a; var projectId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.projectId) || ''); project(req, projectId, true); var items = save(req, projectId, [], null, true); res.json({ count: items.length }); });
    app.get(base + '/:itemId', function (req, res) { var row = one('SELECT * FROM library_items WHERE id=?', req.params.itemId); if (!row)
        fail(404, '原型库条目不存在'); res.json({ item: mapped(row, true) }); });
    app.patch(base + '/:itemId', function (req, res) { var row = one('SELECT * FROM library_items WHERE id=?', req.params.itemId); if (!row)
        fail(404, '原型库条目不存在'); if (!Object.hasOwn(req.body || {}, 'folderId'))
        fail(400, '请指定目录'); run('UPDATE library_items SET folder_id=?,updated_at=? WHERE id=?', folder(req.body.folderId), now(), row.id); res.json({ item: mapped(one('SELECT * FROM library_items WHERE id=?', row.id)) }); });
    app.delete(base + '/:itemId', function (req, res) { if (!run('DELETE FROM library_items WHERE id=?', req.params.itemId).changes)
        fail(404, '原型库条目不存在'); res.json({ ok: true }); });
    app.post(base + '/:itemId/refresh', function (req, res) { var row = one('SELECT * FROM library_items WHERE id=?', req.params.itemId); if (!row)
        fail(404, '原型库条目不存在'); var items = save(req, row.source_project_id, [row.source_scope_id], null, true); res.json({ item: items[0], message: '已更新原型库' }); });
    app.post(base + '/:itemId/apply', function (req, res) {
        var _a, _b, _c;
        var projectId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.projectId) || '');
        project(req, projectId, true);
        var row = one('SELECT * FROM library_items WHERE id=?', req.params.itemId);
        if (!row)
            fail(404, '原型库条目不存在');
        var item = mapped(row, true);
        var current = h.document(projectId, 'prototype'), parsed = h.bindings(projectId);
        if ((current === null || current === void 0 ? void 0 : current.revision) !== req.body.revision || parsed.revision !== req.body.bindingRevision)
            fail(409, '原型或影响范围已更新，请刷新重试');
        var binding = parsed.bindings.find(function (value) { return value.scopeId === req.body.scopeId; });
        if (!(binding === null || binding === void 0 ? void 0 : binding.surfaceId))
            fail(400, '请先创建影响范围');
        if ((binding.surfaceKind || 'screen') !== item.kind || (binding.platform || 'web') !== item.platform)
            fail(400, '原型类型或平台不匹配');
        var existing = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)({ html: current.content, requirements: ((_b = h.document(projectId, 'requirements')) === null || _b === void 0 ? void 0 : _b.content) || '', prd: ((_c = h.document(projectId, 'prd')) === null || _c === void 0 ? void 0 : _c.content) || '', bindings: parsed.bindings, navOrder: parsed.navOrder });
        if (existing.some(function (value) { return value.scopeId === binding.scopeId; }))
            fail(409, '当前影响范围已有原型，已阻止覆盖');
        var content = (0, prototypeLibraryApply_js_1.prepareLibraryInsertion)({ currentHtml: current.content, libraryHtml: item.html, sourceSurfaceId: item.sourceSurfaceId, sourceSurfaceIds: item.surfaceIds, targetSurfaceId: binding.surfaceId, scopeId: binding.scopeId, title: binding.title, kind: item.kind, parentScreenId: binding.parentScreenId, prototypeMode: item.prototypeMode });
        binding.prototypeMode = item.prototypeMode;
        binding.blocks = [];
        var previous = req.params.projectId;
        req.params.projectId = projectId;
        try {
            var result = h.commit(req, [{ type: 'prototype', content: content, revision: current.revision }], { bindings: parsed.bindings, navOrder: parsed.navOrder, revision: parsed.revision });
            res.json({ document: result.documents[0], bindings: parsed.bindings, bindingRevision: result.bindingRevision, prototypeMode: item.prototypeMode });
        }
        finally {
            if (previous === undefined)
                delete req.params.projectId;
            else
                req.params.projectId = previous;
        }
    });
}
