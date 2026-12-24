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
exports.collectOwnedPrototypeSurfaceIds = collectOwnedPrototypeSurfaceIds;
exports.collectOwnedPrototypeScopes = collectOwnedPrototypeScopes;
exports.isOwnedPrototypeSurfaceForDeletion = isOwnedPrototypeSurfaceForDeletion;
exports.isPrototypeSurfacePreserved = isPrototypeSurfacePreserved;
exports.findBoundPrototypeSurfaceConflicts = findBoundPrototypeSurfaceConflicts;
exports.findUnrelatedPrototypeSurfaceLoss = findUnrelatedPrototypeSurfaceLoss;
exports.commitLocalDocumentMutation = commitLocalDocumentMutation;
var prototypeHostPlatform_1 = require("./prototypeHostPlatform");
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var db_js_1 = require("./db.js");
var documents_js_1 = require("./documents.js");
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
/** Surface deletion authorization is limited to one bound root and its owned descendants. */
function collectOwnedPrototypeSurfaceIds(html, rootIds) {
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
    var owned = new Set(rootIds.map(String).map(function (id) { return id.trim(); }).filter(Boolean));
    var changed = true;
    while (changed) {
        changed = false;
        var _loop_1 = function (surface) {
            if (!surface.id || owned.has(surface.id))
                return "continue";
            var parentOwned = Boolean(surface.parentScreenId && owned.has(surface.parentScreenId));
            var nestedInOwned = surfaces.some(function (parent) {
                return Boolean(parent.id && owned.has(parent.id) && parent.html.includes(surface.html));
            });
            if (parentOwned || nestedInOwned) {
                owned.add(surface.id);
                changed = true;
            }
        };
        for (var _i = 0, surfaces_1 = surfaces; _i < surfaces_1.length; _i++) {
            var surface = surfaces_1[_i];
            _loop_1(surface);
        }
    }
    return __spreadArray([], owned, true);
}
/** data-scope names of roots authorized for this deletion (used for id-less same-scope overlays). */
function collectOwnedPrototypeScopes(html, ownedSurfaceIds) {
    var owned = new Set(ownedSurfaceIds.map(String).map(function (id) { return id.trim(); }).filter(Boolean));
    return __spreadArray([], new Set((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html)
        .filter(function (surface) { return surface.id && owned.has(surface.id) && surface.scope; })
        .map(function (surface) { return String(surface.scope || "").trim(); })
        .filter(Boolean)), true);
}
function surfaceRootNodeId(html) {
    var _a, _b;
    var open = ((_a = String(html || "").match(/^<[^>]+>/)) === null || _a === void 0 ? void 0 : _a[0]) || "";
    return ((_b = open.match(/\bdata-pm-node-id=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) || "";
}
/** Id-less overlays still count as owned when they share the deleted page's data-scope. */
function isOwnedPrototypeSurfaceForDeletion(surface, ownedSurfaceIds, ownedScopes) {
    var id = String(surface.id || "").trim();
    if (id && ownedSurfaceIds.has(id))
        return true;
    if (surface.parentScreenId && ownedSurfaceIds.has(surface.parentScreenId))
        return true;
    var scope = String(surface.scope || "").trim();
    if (scope && ownedScopes.has(scope) && (!id || !surface.parentScreenId))
        return true;
    return false;
}
/**
 * After deleting a screen, normalizePrototypeNodeIds may renumber nested data-pm-node-id
 * paths. Id-less surfaces must not be compared by exact HTML.
 */
function isPrototypeSurfacePreserved(before, afterSurfaces, remainingIds) {
    var id = String(before.id || "").trim();
    if (id)
        return remainingIds.has(id);
    var nodeId = surfaceRootNodeId(before.html);
    return afterSurfaces.some(function (item) {
        if (item.kind !== before.kind)
            return false;
        if (String(item.scope || "") !== String(before.scope || ""))
            return false;
        if (nodeId) {
            var afterNodeId = surfaceRootNodeId(item.html);
            if (afterNodeId && afterNodeId === nodeId)
                return true;
        }
        return item.html === before.html;
    });
}
/** Finds remaining impact scopes whose bound page/modal would be removed with a scope. */
function findBoundPrototypeSurfaceConflicts(ownedSurfaceIds, bindings, deletedScopeId) {
    if (deletedScopeId === void 0) { deletedScopeId = ""; }
    var owned = new Set(ownedSurfaceIds.map(String).map(function (id) { return id.trim(); }).filter(Boolean));
    var seen = new Set();
    return bindings.filter(function (binding) {
        var scopeId = String(binding.scopeId || "").trim();
        var surfaceId = String(binding.surfaceId || "").trim();
        if (!surfaceId || scopeId === deletedScopeId || !owned.has(surfaceId))
            return false;
        var identity = scopeId || "".concat(String(binding.title || "").trim(), "\0").concat(surfaceId);
        if (seen.has(identity))
            return false;
        seen.add(identity);
        return true;
    });
}
/** A scope deletion must not remove a surface that is outside that scope's owned tree. */
function findUnrelatedPrototypeSurfaceLoss(beforeHtml, afterHtml, ownedSurfaceIds) {
    var owned = new Set(ownedSurfaceIds.map(String).map(function (id) { return id.trim(); }).filter(Boolean));
    var ownedScopes = new Set(collectOwnedPrototypeScopes(beforeHtml, __spreadArray([], owned, true)));
    var after = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(afterHtml);
    var remainingIds = new Set(after.map(function (surface) { return surface.id; }).filter(function (id) { return Boolean(id); }));
    return (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(beforeHtml)
        .filter(function (surface) { return !isOwnedPrototypeSurfaceForDeletion(surface, owned, ownedScopes); })
        .filter(function (surface) { return !isPrototypeSurfacePreserved(surface, after, remainingIds); })
        .map(function (surface) { return surface.scope || surface.id || "未命名"; });
}
/**
 * 本地唯一正式提交入口：所有文档和 scope_bindings 共享一个 SQLite 事务。
 * 校验、版本 CAS、正文和绑定要么全部成功，要么全部不变；镜像文件仅在提交后
 * 在事务后原子提交受管源码文件与逐次版本；SQLite 负责 revision/CAS 和云端索引。
 */
function commitLocalDocumentMutation(input) {
    if ((0, cloudDataBridge_js_1.getCloudBridge)()) {
        throw new Error("云端数据不能使用本地文档事务");
    }
    var db = input.database || (0, db_js_1.getDb)();
    var at = (0, db_js_1.nowIso)();
    var normalizedWrites = input.writes.map(function (write) { return (__assign(__assign({}, write), { acceptedPrototypeDigest: write.acceptedPrototypeDigest || (write.type === 'prototype' && (0, prototypeAcceptedContent_js_1.hasAcceptedPrototypeSeal)(write.content) ? (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(write.content) : undefined) })); }).map(function (write) { return (__assign(__assign({}, write), { content: write.type === "prototype" && !write.acceptedPrototypeDigest
            ? (0, prototypeNodeIdentity_js_1.stampPrototypeNodeIds)(input.allowPrototypeSurfaceDeletion ? write.content : (0, prototypeSanitize_js_1.sanitizePrototypeContent)(write.content)).html
            : write.content })); });
    var result = db.transaction(function () {
        var _a, _b;
        var bindingJson = ((_a = input.binding) === null || _a === void 0 ? void 0 : _a.bindingsJson) || (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='scope_bindings'").get()
            ? (_b = db.prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(input.projectId)) === null || _b === void 0 ? void 0 : _b.bindings_json : '') || '[]';
        var hostPlatforms = (0, prototypeHostPlatform_1.platformBindingsFromJson)(bindingJson);
        var documents = [];
        for (var _i = 0, normalizedWrites_1 = normalizedWrites; _i < normalizedWrites_1.length; _i++) {
            var write = normalizedWrites_1[_i];
            if (write.type === 'prototype')
                Object.assign(write, (0, prototypeHostPlatform_1.prepareHostPlatformWrite)(write.content, write.acceptedPrototypeDigest, hostPlatforms));
            var current = db
                .prepare("SELECT content, revision, updated_at as updatedAt\n           FROM documents WHERE project_id = ? AND type = ?")
                .get(input.projectId, write.type);
            if (!current)
                throw new Error("\u6587\u6863\u4E0D\u5B58\u5728\uFF1A".concat(write.type));
            if (current.revision !== write.expectedRevision) {
                throw new Error("\u751F\u6210\u671F\u95F4\u6587\u6863\u5DF2\u66F4\u65B0\uFF08".concat(write.type, " \u57FA\u7840\u7248\u672C ").concat(write.expectedRevision, "\uFF0C\u5F53\u524D\u7248\u672C ").concat(current.revision, "\uFF09\uFF0C\u5DF2\u963B\u6B62\u65E7\u7ED3\u679C\u8986\u76D6\u3002\u8BF7\u57FA\u4E8E\u6700\u65B0\u7248\u672C\u91CD\u65B0\u751F\u6210\u3002"));
            }
            if (write.type === "prototype" &&
                !input.allowPrototypeSurfaceDeletion) {
                if (!write.acceptedPrototypeDigest)
                    (0, documents_js_1.assertNoCatastrophicPrototypeSurfaceLoss)(current.content, write.content);
                write.content = (0, prototypeAcceptedContent_js_1.preparePrototypeForPersistence)(current.content, write.content, write.acceptedPrototypeDigest);
            }
            if (write.type === "prototype" && input.allowPrototypeSurfaceDeletion) {
                var allowed = new Set((input.allowedDeletedSurfaceIds || [])
                    .map(function (id) { return String(id || "").trim(); })
                    .filter(Boolean));
                var allowedScopes = new Set(collectOwnedPrototypeScopes(current.content, __spreadArray([], allowed, true)));
                var after = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(write.content);
                var remaining = new Set(after.map(function (surface) { return surface.id; }).filter(function (id) { return Boolean(id); }));
                for (var _c = 0, _d = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(current.content); _c < _d.length; _c++) {
                    var surface = _d[_c];
                    if (isOwnedPrototypeSurfaceForDeletion(surface, allowed, allowedScopes))
                        continue;
                    if (!isPrototypeSurfacePreserved(surface, after, remaining)) {
                        throw new Error("\u5220\u9664\u5F71\u54CD\u8303\u56F4\u88AB\u963B\u6B62\uFF1A\u5176\u5B83\u539F\u578B\u9875\u9762\u6216\u5F39\u7A97\u4E22\u5931\uFF08".concat(surface.scope || surface.id || "未命名", "\uFF09"));
                    }
                }
            }
            var unchanged = current.content === write.content;
            var revision = unchanged ? current.revision : current.revision + 1;
            if (!unchanged) {
                var updated = db
                    .prepare("UPDATE documents SET content = ?, updated_by = ?, updated_at = ?, revision = ?\n             WHERE project_id = ? AND type = ? AND revision = ?")
                    .run(write.content, input.userId, at, revision, input.projectId, write.type, current.revision);
                if (updated.changes !== 1) {
                    throw new Error("".concat(write.type, " \u63D0\u4EA4\u65F6\u7248\u672C\u5DF2\u53D8\u5316\uFF0C\u5DF2\u963B\u6B62\u8FC7\u671F\u7ED3\u679C\u8986\u76D6"));
                }
            }
            documents.push({
                type: write.type,
                content: write.content,
                revision: revision,
                updatedAt: unchanged ? current.updatedAt : at,
                unchanged: unchanged,
            });
        }
        var bindingRevision = null;
        var bindingChanged = false;
        if (input.binding) {
            var current = db
                .prepare("SELECT bindings_json as bindingsJson, revision\n           FROM scope_bindings WHERE project_id = ?")
                .get(input.projectId);
            var revision = (current === null || current === void 0 ? void 0 : current.revision) || 0;
            if (revision !== input.binding.expectedRevision) {
                throw new Error("\u751F\u6210\u671F\u95F4\u5F71\u54CD\u8303\u56F4\u7ED1\u5B9A\u5DF2\u66F4\u65B0\uFF08\u57FA\u7840\u7248\u672C ".concat(input.binding.expectedRevision, "\uFF0C\u5F53\u524D\u7248\u672C ").concat(revision, "\uFF09\uFF0C\u5DF2\u963B\u6B62\u65E7\u7ED1\u5B9A\u8986\u76D6\u3002"));
            }
            bindingChanged = ((current === null || current === void 0 ? void 0 : current.bindingsJson) || "") !== input.binding.bindingsJson;
            bindingRevision = bindingChanged ? revision + 1 : revision;
            if (bindingChanged) {
                db.prepare("INSERT INTO scope_bindings (project_id, bindings_json, revision, updated_at)\n           VALUES (?, ?, ?, ?)\n           ON CONFLICT(project_id) DO UPDATE SET\n             bindings_json = excluded.bindings_json,\n             revision = excluded.revision,\n             updated_at = excluded.updated_at").run(input.projectId, input.binding.bindingsJson, bindingRevision, at);
            }
        }
        if (documents.some(function (document) { return !document.unchanged; }) || bindingChanged) {
            db.prepare("UPDATE projects SET updated_at = ? WHERE id = ?").run(at, input.projectId);
        }
        return { documents: documents, bindingRevision: bindingRevision, bindingChanged: bindingChanged };
    })();
    for (var _i = 0, _a = result.documents; _i < _a.length; _i++) {
        var document_1 = _a[_i];
        if (document_1.unchanged)
            continue;
        if (input.writeMirrors === false)
            continue;
        try {
            (0, documents_js_1.writeProjectDocumentMirror)(input.projectId, document_1.type, document_1.content, {
                revision: document_1.revision,
                actorId: input.userId,
                reason: "atomic-source-write",
            });
        }
        catch (error) {
            console.warn("[document-mutation] mirror write failed", error);
        }
    }
    return __assign(__assign({}, result), { updatedAt: at });
}
