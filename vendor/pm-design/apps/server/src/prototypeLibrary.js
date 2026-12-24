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
exports.normalizeLibraryTitle = normalizeLibraryTitle;
exports.extractSurfaceHtml = extractSurfaceHtml;
exports.extractDocumentStyleAssets = extractDocumentStyleAssets;
exports.packageSurfaceAsDocument = packageSurfaceAsDocument;
exports.listImportSurfaces = listImportSurfaces;
exports.listPrototypeLibraryFolders = listPrototypeLibraryFolders;
exports.createPrototypeLibraryFolder = createPrototypeLibraryFolder;
exports.renamePrototypeLibraryFolder = renamePrototypeLibraryFolder;
exports.deletePrototypeLibraryFolder = deletePrototypeLibraryFolder;
exports.movePrototypeLibraryItem = movePrototypeLibraryItem;
exports.listPrototypeLibrary = listPrototypeLibrary;
exports.repairAllPrototypeLibraryHtml = repairAllPrototypeLibraryHtml;
exports.getPrototypeLibraryItem = getPrototypeLibraryItem;
exports.listImportCandidatesForProject = listImportCandidatesForProject;
exports.readLibraryScopeSource = readLibraryScopeSource;
exports.importPrototypeLibrarySurfaces = importPrototypeLibrarySurfaces;
exports.refreshPrototypeLibraryItem = refreshPrototypeLibraryItem;
exports.deletePrototypeLibraryItem = deletePrototypeLibraryItem;
exports.matchPrototypeLibraryItems = matchPrototypeLibraryItems;
exports.resolveLibraryGeneration = resolveLibraryGeneration;
exports.formatLibraryBasePromptBlock = formatLibraryBasePromptBlock;
exports.inferLibraryMode = inferLibraryMode;
exports.syncSharedPrototypeLibrary = syncSharedPrototypeLibrary;
var prototypeLibraryScopes_js_1 = require("./prototypeLibraryScopes.js");
var scopeBindings_js_1 = require("./scopeBindings.js");
/**
 * 团队级原型库：从已有项目导入屏/弹窗作为基础模版。
 * 生成时按名称匹配；分享时同步对应条目，其他编辑仍可手动刷新。
 */
var node_crypto_1 = require("node:crypto");
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var auth_js_1 = require("./auth.js");
var teams_js_1 = require("./teams.js");
function assertProjectAccess(userId, projectId) {
    if (!(0, auth_js_1.getMemberRole)(projectId, userId)) {
        throw new Error("无权访问该项目");
    }
}
function assertSameTeamProject(userId, projectId) {
    assertProjectAccess(userId, projectId);
    var active = (0, teams_js_1.getActiveTeamId)(userId);
    var projectTeam = (0, teams_js_1.getProjectTeamId)(projectId);
    if (!projectTeam || projectTeam !== active) {
        throw new Error("只能从当前团队的项目导入到原型库");
    }
}
function hashContent(html) {
    return (0, node_crypto_1.createHash)("sha256")
        .update(String(html || "").trim())
        .digest("hex");
}
function escapeRegExp(s) {
    return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function normalizeLibraryTitle(raw) {
    return String(raw || "")
        .replace(/[#*_`]/g, "")
        .replace(/^[一二三四五六七八九十]+[、,.．]\s*/, "")
        .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "");
}
function parseAliases(json, title) {
    var out = [];
    var seen = new Set();
    var push = function (s) {
        var t = String(s || "").trim();
        if (!t)
            return;
        var key = normalizeLibraryTitle(t);
        if (!key || seen.has(key))
            return;
        seen.add(key);
        out.push(t);
    };
    push(title);
    try {
        var arr = JSON.parse(json || "[]");
        if (Array.isArray(arr)) {
            for (var _i = 0, arr_1 = arr; _i < arr_1.length; _i++) {
                var x = arr_1[_i];
                push(String(x || ""));
            }
        }
    }
    catch (_a) {
        /* ignore */
    }
    return out;
}
function findTaggedBlockRange(html, tag, id) {
    var openRe = new RegExp("<".concat(tag, "\\b[^>]*\\bid=[\"']").concat(escapeRegExp(id), "[\"'][^>]*>"), "i");
    var m = openRe.exec(html);
    if (!m || m.index == null)
        return null;
    var start = m.index;
    var openEnd = start + m[0].length;
    var lower = html.toLowerCase();
    var openTok = "<".concat(tag.toLowerCase());
    var closeTok = "</".concat(tag.toLowerCase(), ">");
    var depth = 1;
    var i = openEnd;
    while (i < html.length && depth > 0) {
        var nextOpen = lower.indexOf(openTok, i);
        var nextClose = lower.indexOf(closeTok, i);
        if (nextClose < 0)
            return null;
        if (nextOpen >= 0 && nextOpen < nextClose) {
            var after = lower[nextOpen + openTok.length];
            if (after === ">" ||
                after === " " ||
                after === "\n" ||
                after === "\t" ||
                after === "/") {
                depth += 1;
                i = nextOpen + openTok.length;
                continue;
            }
            i = nextOpen + openTok.length;
            continue;
        }
        depth -= 1;
        i = nextClose + closeTok.length;
    }
    if (depth !== 0)
        return null;
    return { start: start, end: i };
}
/** 按 id 取出屏 / 弹窗 / 抽屉整块 HTML */
function extractSurfaceHtml(html, surfaceId) {
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return "";
    for (var _i = 0, _a = ["section", "div", "aside", "main", "article"]; _i < _a.length; _i++) {
        var tag = _a[_i];
        var range = findTaggedBlockRange(html, tag, id);
        if (range)
            return html.slice(range.start, range.end);
    }
    return "";
}
/** 取出源原型里的样式资源（style + stylesheet link），供库条目单独预览 */
function extractDocumentStyleAssets(fullHtml) {
    var src = String(fullHtml || "");
    if (!src.trim())
        return "";
    var parts = [];
    var seen = new Set();
    var push = function (chunk) {
        var t = String(chunk || "").trim();
        if (!t || seen.has(t))
            return;
        seen.add(t);
        parts.push(t);
    };
    var linkRe = /<link\b[^>]*\brel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi;
    var lm;
    while ((lm = linkRe.exec(src)))
        push(lm[0]);
    // 少数写法：rel 在 href 之后
    var linkRe2 = /<link\b(?![^>]*\brel=)[^>]*\bhref=["'][^"']+\.css[^"']*["'][^>]*>/gi;
    while ((lm = linkRe2.exec(src)))
        push(lm[0]);
    var styleRe = /<style\b[^>]*>[\s\S]*?<\/style>/gi;
    var sm;
    while ((sm = styleRe.exec(src)))
        push(sm[0]);
    return parts.join("\n");
}
function extractBodyClass(fullHtml) {
    var m = String(fullHtml || "").match(/<body\b([^>]*)>/i);
    if (!m)
        return "";
    return attrValue("<body".concat(m[1], ">"), "class");
}
/** 单页入库时强制可见（源文档里常用 .screen 默认隐藏） */
function ensureSurfaceVisibleForLibrary(fragment, kind) {
    var html = String(fragment || "").trim();
    if (!html)
        return "";
    var need = kind === "screen"
        ? "active"
        : "show";
    var openEnd = html.indexOf(">");
    if (openEnd < 0)
        return html;
    var open = html.slice(0, openEnd + 1);
    var rest = html.slice(openEnd + 1);
    if (new RegExp("\\bclass=[\"'][^\"']*\\b".concat(need, "\\b"), "i").test(open)) {
        return html;
    }
    if (/\bclass=["']/i.test(open)) {
        var nextOpen_1 = open.replace(/\bclass=["']([^"']*)["']/i, function (_m, cls) { return "class=\"".concat(cls, " ").concat(need, "\""); });
        return nextOpen_1 + rest;
    }
    var nextOpen = open.replace(/>$/, " class=\"".concat(need, "\">"));
    return nextOpen + rest;
}
/**
 * 在完整文档里静态加上 active/show，避免预览依赖脚本才显示
 *（脚本失败时整页 display:none，常被误报成「没样式」）。
 */
function markLibrarySurfaceActive(fullHtml, surfaceId, kind) {
    var id = String(surfaceId || "").trim();
    if (!id || !fullHtml.trim())
        return fullHtml;
    var next = fullHtml;
    if (kind === "modal" || kind === "drawer") {
        next = next.replace(new RegExp("(<(?:div|section|aside)[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*\\bclass=[\"'])([^\"']*)([\"'])"), "i"), function (_m, a, classes, b) {
            var cls = "".concat(classes.replace(/\bshow\b/g, "").replace(/\s+/g, " ").trim(), " show").trim();
            return "".concat(a).concat(cls).concat(b);
        });
        next = next.replace(new RegExp("(<(?:div|section)[^>]*\\bid=[\"']".concat(escapeRegExp(id), "Overlay[\"'][^>]*\\bclass=[\"'])([^\"']*)([\"'])"), "i"), function (_m, a, classes, b) {
            var cls = "".concat(classes.replace(/\bshow\b/g, "").replace(/\s+/g, " ").trim(), " show").trim();
            return "".concat(a).concat(cls).concat(b);
        });
        return next;
    }
    next = next.replace(/(<section[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/gi, function (full, a, classes, b) {
        var sid = attrValue(full, "id");
        var cls = classes.replace(/\bactive\b/g, "").replace(/\s+/g, " ").trim();
        if (sid === id)
            cls = "".concat(cls, " active").trim();
        return "".concat(a).concat(cls).concat(b);
    });
    return next;
}
/**
 * 把源项目完整原型打成库内可预览文档：保留样式 + 脚本 + 全部屏/弹窗，
 * 打开时定位到指定 surface，从而保留切屏/弹窗等原交互。
 */
function packageSurfaceAsDocument(fullHtml, surfaceId, kind) {
    if (kind === void 0) { kind = "screen"; }
    var raw = String(fullHtml || "").trim();
    if (!raw)
        return "";
    // 至少要能定位到目标页，否则不入库空壳
    if (!extractSurfaceHtml(raw, surfaceId).trim())
        return "";
    var src = raw;
    if (!/<html[\s>]/i.test(src)) {
        var styles = extractDocumentStyleAssets(src);
        var bodyClass = extractBodyClass(src);
        var bodyAttr = bodyClass
            ? " class=\"".concat(bodyClass.replace(/"/g, ""), "\"")
            : "";
        src = "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\"/>".concat(styles, "</head><body").concat(bodyAttr, ">").concat(src, "</body></html>");
    }
    // 去掉旧版「只强显单页」的注入，避免挡住切屏
    src = src
        .replace(/<style id="pm-library-force-visible">[\s\S]*?<\/style>/gi, "")
        .replace(/<style id="pm-library-frame">[\s\S]*?<\/style>/gi, "")
        .replace(/<script id="pm-library-interactive">[\s\S]*?<\/script>/gi, "");
    // 仅调整 builder 固定定位，不改 display，以免破坏 switchScreen / openModal
    var frameCss = "<style id=\"pm-library-frame\">\nhtml,body{margin:0;min-height:100%;background:#f0f2f5;}\n.screen[data-pm-builder=\"1\"].active{\n  position:relative!important;\n  inset:auto!important;\n  top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;\n  width:100%!important;\n  height:auto!important;\n  min-height:100vh!important;\n  max-width:none!important;\n  overflow:visible!important;\n}\n</style>";
    // 静态激活目标页：iframe 里即便脚本晚执行 / 失败，也不会整页空白（看起来像「没样式」）
    src = markLibrarySurfaceActive(src, surfaceId, kind);
    var boot = "<script id=\"pm-library-interactive\">\n(function(){\n  var id = ".concat(JSON.stringify(String(surfaceId || "")), ";\n  var kind = ").concat(JSON.stringify(kind), ";\n  function activate(){\n    var el = document.getElementById(id);\n    if (!el) return;\n    try {\n      if (kind === \"modal\" || kind === \"drawer\" || /\\b(modal|drawer)\\b/.test(el.className || \"\")) {\n        if (typeof openModal === \"function\") openModal(id);\n        else {\n          el.classList.add(\"show\");\n          var ov = document.getElementById(id + \"Overlay\");\n          if (ov) ov.classList.add(\"show\");\n        }\n        return;\n      }\n      if (typeof switchScreen === \"function\") switchScreen(id);\n      else {\n        document.querySelectorAll(\".screen\").forEach(function(s){\n          s.classList.toggle(\"active\", s.id === id);\n        });\n      }\n    } catch (e) {}\n  }\n  if (document.readyState === \"loading\") {\n    document.addEventListener(\"DOMContentLoaded\", activate);\n  } else {\n    activate();\n  }\n  setTimeout(activate, 0);\n  setTimeout(activate, 50);\n})();\n</script>");
    if (/<\/head>/i.test(src)) {
        src = src.replace(/<\/head>/i, "".concat(frameCss, "</head>"));
    }
    else if (/<head\b[^>]*>/i.test(src)) {
        src = src.replace(/<head\b[^>]*>/i, function (m) { return "".concat(m).concat(frameCss); });
    }
    else {
        src = frameCss + src;
    }
    if (/<\/body>/i.test(src)) {
        src = src.replace(/<\/body>/i, "".concat(boot, "</body>"));
    }
    else {
        src = "".concat(src).concat(boot);
    }
    return src;
}
function attrValue(tag, name) {
    var _a;
    var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return (((_a = tag.match(new RegExp("(?:^|\\s)".concat(escaped, "\\s*=\\s*[\"']([^\"']*)[\"']"), "i"))) === null || _a === void 0 ? void 0 : _a[1]) || "");
}
/** 列出项目原型里可导入的表面（排除内嵌页） */
function listImportSurfaces(html) {
    var _a;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var out = [];
    var seen = new Set();
    var push = function (kind, id, title) {
        var sid = String(id || "").trim();
        if (!sid || seen.has(sid))
            return;
        seen.add(sid);
        var t = String(title || sid).trim() || sid;
        out.push({
            surfaceId: sid,
            title: t,
            kind: kind,
            aliases: [t, sid].filter(Boolean),
        });
    };
    var sectionRe = /<(?:section|div|main|article)[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi;
    var sm;
    while ((sm = sectionRe.exec(src))) {
        var tag = sm[0];
        if (attrValue(tag, "data-pm-embedded") === "1")
            continue;
        var id = attrValue(tag, "id");
        var scope = attrValue(tag, "data-scope") || attrValue(tag, "data-title") || id;
        if (id)
            push("screen", id, scope);
    }
    var overlayRe = /<(?:div|aside|section)([^>]*\bclass=["'][^"']*\b(?:modal|drawer)\b[^"']*["'][^>]*)>/gi;
    var om;
    while ((om = overlayRe.exec(src))) {
        var tag = om[0];
        var cls = ((_a = tag.match(/\bclass=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (/\b(?:modal-header|modal-body|modal-footer|modal-close|drawer-header|drawer-body|drawer-footer|drawer-close|modal-overlay|drawer-overlay)\b/i.test(cls)) {
            continue;
        }
        if (attrValue(tag, "data-pm-embedded") === "1")
            continue;
        var id = attrValue(tag, "id");
        if (!id)
            continue;
        var kind = /\bdrawer\b/i.test(cls)
            ? "drawer"
            : "modal";
        var scope = attrValue(tag, "data-scope") || id;
        push(kind, id, scope);
    }
    return out;
}
function projectName(projectId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT name FROM projects WHERE id = ?")
        .get(projectId);
    return (row === null || row === void 0 ? void 0 : row.name) || projectId;
}
function projectPrototypeHtml(projectId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT content FROM documents WHERE project_id = ? AND type = 'prototype'")
        .get(projectId);
    return (row === null || row === void 0 ? void 0 : row.content) || "";
}
function libraryPlatform(row) {
    var _a;
    try {
        var metadata = JSON.parse(row.scope_metadata_json || "{}");
        var platform = metadata.platform || ((_a = metadata.binding) === null || _a === void 0 ? void 0 : _a.platform);
        if (platform === "mobile" || platform === "web")
            return platform;
    }
    catch ( /* Legacy records may have no metadata. */_b) { /* Legacy records may have no metadata. */ }
    var surface = extractSurfaceHtml(row.html || "", row.source_surface_id);
    return /data-pm-platform=["']mobile["']/i.test(surface.split(">")[0] || "") ? "mobile" : "web";
}
function mapRow(row, opts) {
    var _a;
    return {
        id: row.id,
        title: row.title,
        aliases: parseAliases(row.aliases_json, row.title),
        kind: row.kind === "modal" || row.kind === "drawer" ? row.kind : "screen",
        html: row.html || "",
        prototypeMode: row.prototype_mode || inferLibraryMode(row.html, row.source_surface_id),
        platform: libraryPlatform(row),
        sourceScopeId: row.source_scope_id || null,
        surfaceIds: row.surface_ids_json ? JSON.parse(row.surface_ids_json) : [row.source_surface_id],
        folderId: ((_a = row.folder_id) === null || _a === void 0 ? void 0 : _a.trim()) || null,
        sourceProjectId: row.source_project_id,
        sourceProjectName: (opts === null || opts === void 0 ? void 0 : opts.sourceName) || projectName(row.source_project_id),
        sourceSurfaceId: row.source_surface_id,
        contentHash: row.content_hash,
        hasUpdate: Boolean(opts === null || opts === void 0 ? void 0 : opts.hasUpdate),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
function mapFolder(row) {
    var _a;
    return {
        id: row.id,
        parentId: ((_a = row.parent_id) === null || _a === void 0 ? void 0 : _a.trim()) || null,
        name: row.name,
        sortOrder: Number(row.sort_order) || 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
function assertFolderInTeam(userId, folderId) {
    if (!folderId)
        return null;
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id FROM prototype_library_folders WHERE id = ? AND team_id = ?")
        .get(folderId, tid);
    if (!(row === null || row === void 0 ? void 0 : row.id))
        throw new Error("目标目录不存在或不属于当前团队");
    return folderId;
}
function listPrototypeLibraryFolders(userId) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT id, parent_id, name, sort_order, created_at, updated_at\n       FROM prototype_library_folders\n       WHERE team_id = ?\n       ORDER BY sort_order ASC, name ASC")
        .all(tid);
    return rows.map(mapFolder);
}
function createPrototypeLibraryFolder(userId, name, parentId) {
    var n = String(name || "").trim();
    if (n.length < 1)
        throw new Error("请填写目录名称");
    if (n.length > 80)
        throw new Error("目录名称过长");
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var parent = assertFolderInTeam(userId, parentId || null);
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    var maxSort = (0, db_js_1.getDb)()
        .prepare("SELECT COALESCE(MAX(sort_order), 0) as m\n       FROM prototype_library_folders\n       WHERE team_id = ? AND IFNULL(parent_id, '') = IFNULL(?, '')")
        .get(tid, parent);
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO prototype_library_folders\n        (id, team_id, parent_id, name, sort_order, created_by, created_at, updated_at)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, tid, parent, n, ((maxSort === null || maxSort === void 0 ? void 0 : maxSort.m) || 0) + 1, userId, t, t);
    return listPrototypeLibraryFolders(userId).find(function (f) { return f.id === id; });
}
function renamePrototypeLibraryFolder(userId, folderId, name) {
    var n = String(name || "").trim();
    if (n.length < 1)
        throw new Error("请填写目录名称");
    assertFolderInTeam(userId, folderId);
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var t = (0, db_js_1.nowIso)();
    var r = (0, db_js_1.getDb)()
        .prepare("UPDATE prototype_library_folders SET name = ?, updated_at = ?\n       WHERE id = ? AND team_id = ?")
        .run(n, t, folderId, tid);
    if (!r.changes)
        throw new Error("目录不存在");
    return listPrototypeLibraryFolders(userId).find(function (f) { return f.id === folderId; });
}
/** 删除目录：子目录一并删除；其下原型页移到未分类 */
function deletePrototypeLibraryFolder(userId, folderId) {
    assertFolderInTeam(userId, folderId);
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var db = (0, db_js_1.getDb)();
    var all = listPrototypeLibraryFolders(userId);
    var toDelete = new Set();
    var walk = function (id) {
        toDelete.add(id);
        for (var _i = 0, all_1 = all; _i < all_1.length; _i++) {
            var f = all_1[_i];
            if (f.parentId === id)
                walk(f.id);
        }
    };
    walk(folderId);
    var tx = db.transaction(function () {
        for (var _i = 0, toDelete_1 = toDelete; _i < toDelete_1.length; _i++) {
            var id = toDelete_1[_i];
            db.prepare("UPDATE prototype_library SET folder_id = NULL\n         WHERE team_id = ? AND folder_id = ?").run(tid, id);
        }
        for (var _a = 0, toDelete_2 = toDelete; _a < toDelete_2.length; _a++) {
            var id = toDelete_2[_a];
            db.prepare("DELETE FROM prototype_library_folders WHERE id = ? AND team_id = ?").run(id, tid);
        }
    });
    tx();
}
function movePrototypeLibraryItem(userId, itemId, folderId) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var folder = assertFolderInTeam(userId, folderId);
    var t = (0, db_js_1.nowIso)();
    var r = (0, db_js_1.getDb)()
        .prepare("UPDATE prototype_library SET folder_id = ?, updated_at = ?\n       WHERE id = ? AND team_id = ?")
        .run(folder, t, itemId, tid);
    if (!r.changes)
        throw new Error("找不到该原型库条目");
    var item = getPrototypeLibraryItem(userId, itemId);
    if (!item)
        throw new Error("移动失败");
    return item;
}
function computeHasUpdate(row) {
    if (!row.source_project_id)
        return false;
    // A source timestamp is enough for the "source project updated" badge.
    // Never repackage every scope while serving a list or a stored preview.
    var source = (0, db_js_1.getDb)().prepare("SELECT MAX(updated_at) AS updated_at FROM (\n    SELECT updated_at FROM documents WHERE project_id=?\n    UNION ALL SELECT updated_at FROM scope_bindings WHERE project_id=?\n  )").get(row.source_project_id, row.source_project_id);
    return Boolean(source.updated_at && source.updated_at > row.updated_at);
}
function listPrototypeLibrary(userId, metadataOnly) {
    if (metadataOnly === void 0) { metadataOnly = false; }
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var rows = (0, db_js_1.getDb)().prepare("SELECT l.id,l.title,l.aliases_json,l.kind,\n    ".concat(metadataOnly ? "CASE WHEN l.prototype_mode IS NULL OR l.scope_metadata_json IS NULL THEN l.html ELSE '' END" : "l.html", " AS html,\n    l.folder_id,l.prototype_mode,l.source_scope_id,l.surface_ids_json,l.scope_metadata_json,\n    l.source_project_id,l.source_surface_id,l.content_hash,l.created_at,l.updated_at,\n    p.name AS source_name\n    FROM prototype_library l LEFT JOIN projects p ON p.id=l.source_project_id\n    WHERE l.team_id=? ORDER BY l.updated_at DESC")).all(tid);
    var updates = new Map();
    var projects = (0, db_js_1.getDb)().prepare("SELECT project_id,MAX(updated_at) updated_at FROM (\n    SELECT d.project_id,d.updated_at FROM documents d JOIN projects p ON p.id=d.project_id WHERE p.team_id=?\n    UNION ALL SELECT s.project_id,s.updated_at FROM scope_bindings s JOIN projects p ON p.id=s.project_id WHERE p.team_id=?\n  ) GROUP BY project_id").all(tid, tid);
    for (var _i = 0, projects_1 = projects; _i < projects_1.length; _i++) {
        var p = projects_1[_i];
        updates.set(p.project_id, p.updated_at);
    }
    return rows.map(function (row) {
        var item = mapRow(row, { sourceName: row.source_name || row.source_project_id, hasUpdate: (updates.get(row.source_project_id) || "") > row.updated_at });
        if (metadataOnly)
            item.html = "";
        return item;
    });
}
/** 是否已打成可交互完整原型（须含脚本，不能只是单页样式壳） */
function libraryHtmlLooksPackaged(html) {
    var s = String(html || "");
    if (!/<html[\s>]/i.test(s) && !/<!DOCTYPE/i.test(s))
        return false;
    if (!/<script\b/i.test(s))
        return false;
    if (/pm-library-interactive/i.test(s))
        return true;
    return /switchScreen|openModal|pmOpenBoundSurface/i.test(s);
}
/** 目标屏/弹窗是否已带可见 class（否则预览会空白） */
function surfaceHasVisibilityClass(html, surfaceId, kind) {
    var id = String(surfaceId || "").trim();
    if (!id || !html.trim())
        return false;
    var need = kind === "screen" ? "active" : "show";
    var re = new RegExp("<[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*\\bclass=[\"'][^\"']*\\b").concat(need, "\\b"), "i");
    if (re.test(html))
        return true;
    // class 在 id 前面
    var re2 = new RegExp("<[^>]*\\bclass=[\"'][^\"']*\\b".concat(need, "\\b[^\"']*[\"'][^>]*\\bid=[\"']").concat(escapeRegExp(id), "[\"']"), "i");
    return re2.test(html);
}
/**
 * 旧数据可能只存了无样式片段，或完整文档但未激活目标页：
 * 若源项目还在，补成带样式且可见的完整文档并写回。
 */
function repairLibraryHtmlIfNeeded(row) {
    if (row.source_scope_id)
        return row;
    var stored = String(row.html || "").trim();
    var kind = row.kind === "modal" || row.kind === "drawer" ? row.kind : "screen";
    var packagedOk = libraryHtmlLooksPackaged(stored);
    var activeOk = !row.source_surface_id ||
        surfaceHasVisibilityClass(stored, row.source_surface_id, kind);
    if (packagedOk && activeOk)
        return row;
    if (row.source_project_id && row.source_surface_id) {
        var full = projectPrototypeHtml(row.source_project_id);
        if (full.trim()) {
            var packaged = packageSurfaceAsDocument(full, row.source_surface_id, kind);
            if (packaged.trim() && libraryHtmlLooksPackaged(packaged)) {
                (0, db_js_1.getDb)()
                    .prepare("UPDATE prototype_library SET html = ?, updated_at = ? WHERE id = ?")
                    .run(packaged, (0, db_js_1.nowIso)(), row.id);
                return __assign(__assign({}, row), { html: packaged });
            }
        }
    }
    // 无源项目时：至少把已有 HTML 标成可见
    if (stored && row.source_surface_id && !activeOk) {
        var fixed = markLibrarySurfaceActive(stored, row.source_surface_id, kind);
        if (fixed !== stored) {
            (0, db_js_1.getDb)()
                .prepare("UPDATE prototype_library SET html = ?, updated_at = ? WHERE id = ?")
                .run(fixed, (0, db_js_1.nowIso)(), row.id);
            return __assign(__assign({}, row), { html: fixed });
        }
    }
    return row;
}
/** 列出时批量修补（避免只点开才有样式） */
function repairAllPrototypeLibraryHtml(userId) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT id, title, aliases_json, kind, html, folder_id, prototype_mode, source_scope_id, surface_ids_json, scope_metadata_json, source_project_id, source_surface_id,\n              content_hash, created_at, updated_at\n       FROM prototype_library WHERE team_id = ?")
        .all(tid);
    var n = 0;
    for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
        var row = rows_1[_i];
        var before = row.html;
        var after = repairLibraryHtmlIfNeeded(row).html;
        if (after !== before)
            n += 1;
    }
    return n;
}
function getPrototypeLibraryItem(userId, id) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, title, aliases_json, kind, html, folder_id, prototype_mode, source_scope_id, surface_ids_json, scope_metadata_json, source_project_id, source_surface_id,\n              content_hash, created_at, updated_at\n       FROM prototype_library\n       WHERE id = ? AND team_id = ?")
        .get(id, tid);
    if (!row)
        return null;
    return mapRow(repairLibraryHtmlIfNeeded(row), {
        hasUpdate: computeHasUpdate(row),
    });
}
function listImportCandidatesForProject(userId, projectId) {
    assertSameTeamProject(userId, projectId);
    var html = projectPrototypeHtml(projectId);
    return {
        projectName: projectName(projectId),
        surfaces: (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)(readLibraryScopeSource(projectId, html)).map(function (p) { return ({ surfaceId: p.scopeId, title: p.title, kind: p.kind, aliases: [p.title] }); }),
    };
}
function readLibraryScopeSource(projectId, html) {
    var _a, _b, _c;
    var docs = (0, db_js_1.getDb)().prepare("SELECT type,content FROM documents WHERE project_id=?").all(projectId);
    var binding = (0, db_js_1.getDb)().prepare("SELECT bindings_json FROM scope_bindings WHERE project_id=?").get(projectId);
    var parsed = (0, scopeBindings_js_1.parseBindingsJson)((binding === null || binding === void 0 ? void 0 : binding.bindings_json) || "[]");
    return { html: html !== null && html !== void 0 ? html : (((_a = docs.find(function (d) { return d.type === "prototype"; })) === null || _a === void 0 ? void 0 : _a.content) || ""), requirements: ((_b = docs.find(function (d) { return d.type === "requirements"; })) === null || _b === void 0 ? void 0 : _b.content) || "", prd: ((_c = docs.find(function (d) { return d.type === "prd"; })) === null || _c === void 0 ? void 0 : _c.content) || "", bindings: parsed.bindings, navOrder: parsed.navOrder };
}
function importPrototypeLibrarySurfaces(userId, projectId, scopeIds, folderId, snapshotHtml) {
    assertSameTeamProject(userId, projectId);
    var db = (0, db_js_1.getDb)(), tid = (0, teams_js_1.getActiveTeamId)(userId);
    var targetFolder = assertFolderInTeam(userId, folderId || null);
    var packages = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)(readLibraryScopeSource(projectId, snapshotHtml));
    var picked = scopeIds.length ? packages.filter(function (p) { return scopeIds.includes(p.scopeId); }) : packages;
    if (!picked.length)
        throw new Error("没有可入库的影响范围原型");
    return db.transaction(function () { return picked.map(function (p) {
        var old = db.prepare("SELECT id,folder_id FROM prototype_library WHERE team_id=? AND source_project_id=? AND source_scope_id=?").get(tid, projectId, p.scopeId);
        var id = (old === null || old === void 0 ? void 0 : old.id) || (0, nanoid_1.nanoid)(), now = (0, db_js_1.nowIso)();
        var mode = p.mode, hash = hashContent(p.html);
        if (old)
            db.prepare("UPDATE prototype_library SET title=?,aliases_json=?,kind=?,html=?,source_surface_id=?,content_hash=?,prototype_mode=?,surface_ids_json=?,scope_metadata_json=?,folder_id=?,updated_at=? WHERE id=?").run(p.title, JSON.stringify([p.title]), p.kind, p.html, p.surfaceId, hash, mode, JSON.stringify(p.surfaceIds), JSON.stringify({ binding: p.binding, platform: p.platform }), folderId === undefined ? old.folder_id : targetFolder, now, id);
        else
            db.prepare("INSERT INTO prototype_library (id,created_by,title,aliases_json,kind,html,source_project_id,source_surface_id,source_scope_id,content_hash,prototype_mode,surface_ids_json,scope_metadata_json,team_id,folder_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(id, userId, p.title, JSON.stringify([p.title]), p.kind, p.html, projectId, p.surfaceId, p.scopeId, hash, mode, JSON.stringify(p.surfaceIds), JSON.stringify({ binding: p.binding, platform: p.platform }), tid, targetFolder, now, now);
        var saved = db.prepare("SELECT * FROM prototype_library WHERE id=?").get(id);
        return mapRow(saved, { hasUpdate: false });
    }); })();
}
/** 从源项目刷新库条目（手动） */
function refreshPrototypeLibraryItem(userId, id) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, title, aliases_json, kind, html, folder_id, prototype_mode, source_scope_id, surface_ids_json, scope_metadata_json, source_project_id, source_surface_id,\n              content_hash, created_at, updated_at\n       FROM prototype_library\n       WHERE id = ? AND team_id = ?")
        .get(id, tid);
    if (!row)
        throw new Error("找不到该原型库条目");
    assertProjectAccess(userId, row.source_project_id);
    if (row.source_scope_id)
        return importPrototypeLibrarySurfaces(userId, row.source_project_id, [row.source_scope_id])[0];
    var html = projectPrototypeHtml(row.source_project_id);
    var section = extractSurfaceHtml(html, row.source_surface_id);
    if (!section.trim()) {
        throw new Error("源项目中已找不到对应页面，请重新导入或删除本条");
    }
    var candidates = listImportSurfaces(html);
    var hit = candidates.find(function (c) { return c.surfaceId === row.source_surface_id; });
    var title = (hit === null || hit === void 0 ? void 0 : hit.title) || row.title;
    var aliases = (hit === null || hit === void 0 ? void 0 : hit.aliases) || parseAliases(row.aliases_json, title);
    var kind = (hit === null || hit === void 0 ? void 0 : hit.kind) ||
        (row.kind === "modal" || row.kind === "drawer" ? row.kind : "screen");
    var packaged = packageSurfaceAsDocument(html, row.source_surface_id, kind);
    if (!packaged.trim()) {
        throw new Error("打包页面样式失败，请重试");
    }
    var contentHash = hashContent(section);
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("UPDATE prototype_library\n       SET title = ?, aliases_json = ?, kind = ?, html = ?, content_hash = ?, updated_at = ?\n       WHERE id = ? AND team_id = ?")
        .run(title, JSON.stringify(aliases), kind, packaged, contentHash, t, id, tid);
    (0, db_js_1.getDb)().prepare("UPDATE prototype_library SET prototype_mode = ? WHERE id = ?").run(inferLibraryMode(html, row.source_surface_id), id);
    var item = getPrototypeLibraryItem(userId, id);
    if (!item)
        throw new Error("刷新失败");
    return item;
}
function deletePrototypeLibraryItem(userId, id) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var r = (0, db_js_1.getDb)()
        .prepare("DELETE FROM prototype_library WHERE id = ? AND team_id = ?")
        .run(id, tid);
    if (!r.changes)
        throw new Error("找不到该原型库条目");
}
/**
 * 在需求描述 / PRD / 影响范围名中匹配原型库条目。
 * 规则：库条目的 title 或 aliases 作为子串出现在文本中（归一化后）。
 */
function matchPrototypeLibraryItems(items, texts) {
    var hay = normalizeLibraryTitle(texts.filter(Boolean).join("\n"));
    if (!hay || !items.length)
        return [];
    var matched = [];
    var seen = new Set();
    for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
        var item = items_1[_i];
        var names = __spreadArray([item.title], item.aliases, true);
        var hit = names.some(function (n) {
            var key = normalizeLibraryTitle(n);
            return key.length >= 2 && hay.includes(key);
        });
        if (hit && !seen.has(item.id)) {
            seen.add(item.id);
            matched.push(item);
        }
    }
    matched.sort(function (a, b) {
        return normalizeLibraryTitle(b.title).length -
            normalizeLibraryTitle(a.title).length;
    });
    return matched;
}
function resolveLibraryGeneration(userId, texts) {
    var items = listPrototypeLibrary(userId);
    if (!items.length) {
        return {
            matched: [],
            effectiveMode: "components",
            note: "（生成模式原选「原型库」，但库为空，已降级为系统组件）",
        };
    }
    var matched = matchPrototypeLibraryItems(items, texts);
    if (!matched.length) {
        return {
            matched: [],
            effectiveMode: "components",
            note: "（生成模式原选「原型库」，但需求描述未匹配到库内菜单/页面名，已降级为系统组件）",
        };
    }
    return {
        matched: matched,
        effectiveMode: "library",
        note: "\uFF08\u751F\u6210\u6A21\u5F0F\uFF1A\u539F\u578B\u5E93\uFF1B\u5DF2\u5339\u914D ".concat(matched.map(function (m) { return m.title; }).join("、"), "\uFF09"),
    };
}
/** 写入 Agent 提示：基于匹配到的库 HTML 改造，且不得改库 */
function formatLibraryBasePromptBlock(matched) {
    if (!matched.length)
        return "";
    var parts = matched.slice(0, 8).map(function (m) {
        // 库内存的是完整可交互文档；提示词取「样式 + 对应屏」，避免整项目灌进上下文又丢 CSS
        var styles = extractDocumentStyleAssets(m.html).slice(0, 8000);
        var surface = extractSurfaceHtml(m.html, m.sourceSurfaceId).trim() || m.html;
        var body = surface.slice(0, 12000);
        var html = styles
            ? "".concat(styles, "\n<!-- surface:").concat(m.sourceSurfaceId, " -->\n").concat(body)
            : body;
        return "### \u5E93\u6761\u76EE\u300C".concat(m.title, "\u300D\uFF08").concat(m.kind, "\uFF0C\u4EC5\u4F5C\u5E95\u7A3F\uFF09\n```html\n").concat(html.slice(0, 16000), "\n```");
    });
    return "\u3010\u539F\u578B\u5E93\u5E95\u7A3F \u2014 \u7528\u5DF2\u6709\u539F\u578B\u5E93\u751F\u6210\u3011\n- \u4E0B\u5217 HTML \u6765\u81EA\u8D26\u53F7\u300C\u539F\u578B\u5E93\u300D\uFF0C\u8BF7**\u5728\u6B64\u57FA\u7840\u4E0A\u6539\u9020**\u4EE5\u8D34\u5408\u5F53\u524D\u9700\u6C42/PRD\uFF08\u6539\u6587\u6848\u3001\u5B57\u6BB5\u3001\u4EA4\u4E92\u3001\u589E\u5220\u5FC5\u8981\u533A\u5757\u5747\u53EF\uFF09\u3002\n- \u8F93\u51FA\u5199\u5165**\u5F53\u524D\u9879\u76EE**\u7684 <artifact type=\"prototype\">\uFF1B**\u4E0D\u8981**\u58F0\u79F0\u5DF2\u66F4\u65B0\u539F\u578B\u5E93\uFF1B\u5E93\u5185\u57FA\u7840\u6570\u636E\u4FDD\u6301\u4E0D\u53D8\u3002\n- \u5C3D\u91CF\u4FDD\u7559 data-scope / data-pm-block-id \u7B49\u7ED3\u6784\uFF0C\u4FBF\u4E8E\u5DE5\u4F5C\u5BA4\u7EE7\u7EED\u7F16\u8F91\uFF1B**\u4FDD\u7559\u5E76\u5408\u5E76\u4E0A\u65B9 style**\uFF0C\u4E0D\u8981\u8F93\u51FA\u65E0\u6837\u5F0F\u767D\u9875\u3002\n- \u5339\u914D\u5230\u7684\u5E93\u6761\u76EE\uFF1A\n\n".concat(parts.join("\n\n"));
}
function inferLibraryMode(html, surfaceId) {
    var surface = extractSurfaceHtml(html, surfaceId);
    return /\bdata-pm-builder\s*=\s*["']?1["']?/i.test(surface) ? "manual" : "ai";
}
/** Upsert by source identity; new entries are uncategorized, existing folders survive. */
function syncSharedPrototypeLibrary(userId, projectId, html) {
    assertSameTeamProject(userId, projectId);
    var source = html !== null && html !== void 0 ? html : projectPrototypeHtml(projectId);
    var surfaces = (0, prototypeLibraryScopes_js_1.buildLibraryScopePackages)(readLibraryScopeSource(projectId, source));
    if (!surfaces.length)
        return [];
    return (0, db_js_1.getDb)().transaction(function () { return importPrototypeLibrarySurfaces(userId, projectId, surfaces.map(function (s) { return s.scopeId; }), undefined, source); })();
}
