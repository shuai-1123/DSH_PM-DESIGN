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
exports.isDocType = exports.MAX_READ_TIME_PROTOTYPE_REPAIR_CHARS = void 0;
exports.ensureProjectDocuments = ensureProjectDocuments;
exports.getDocument = getDocument;
exports.assertPrototypeCleanupPreservesSurfaces = assertPrototypeCleanupPreservesSurfaces;
exports.saveDocumentContent = saveDocumentContent;
exports.writeProjectDocumentMirror = writeProjectDocumentMirror;
exports.assertNoCatastrophicPrototypeSurfaceLoss = assertNoCatastrophicPrototypeSurfaceLoss;
exports.looksLikePrdMarkdown = looksLikePrdMarkdown;
exports.looksLikeRequirementsMarkdown = looksLikeRequirementsMarkdown;
exports.wrapBareDocumentArtifact = wrapBareDocumentArtifact;
exports.ensureExpectedDocumentArtifacts = ensureExpectedDocumentArtifacts;
exports.inferBareArtifactType = inferBareArtifactType;
exports.parseArtifactBlocks = parseArtifactBlocks;
exports.preferRenderablePrototypeBlocks = preferRenderablePrototypeBlocks;
exports.stripArtifactBlocksByType = stripArtifactBlocksByType;
var prototypeHostPlatform_1 = require("./prototypeHostPlatform");
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var db_js_1 = require("./db.js");
Object.defineProperty(exports, "isDocType", { enumerable: true, get: function () { return db_js_1.isDocType; } });
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeSource_js_1 = require("./prototypeSource.js");
var prototypeGenerationMode_js_1 = require("./prototypeGenerationMode.js");
var compileComponentsPrototype_ts_1 = require("../../web/src/compileComponentsPrototype.ts");
var scopeBuilder_ts_1 = require("../../web/src/scopeBuilder.ts");
// 大原型的读时迁移会同步占用 Node 主线程，令需求池、登录等无关请求一起超时。
// 保留已保存的正式稿；重型清理只能在显式编辑/保存流程中执行。
exports.MAX_READ_TIME_PROTOTYPE_REPAIR_CHARS = 2000000;
function ensureProjectDocuments(projectId, userId, opts) {
    // 混合模式：文档已在云端，跳过本机建表
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return;
    var db = (0, db_js_1.getDb)();
    var t = (0, db_js_1.nowIso)();
    var isMini = (opts === null || opts === void 0 ? void 0 : opts.projectKind) === "mini";
    // 小需求：空白文档，不预置「背景与目标」等引导文案
    var defaults = {
        requirements: isMini
            ? ""
            : "# \u9700\u6C42\u6E05\u5355\n\n\uFF08\u5728\u6B64\u7F16\u8F91\uFF0C\u6216\u7528\u5BF9\u8BDD\u751F\u6210\uFF09\n",
        prd: isMini
            ? ""
            : "# PRD\n\n## \u80CC\u666F\u4E0E\u76EE\u6807\n\n\uFF08\u5728\u6B64\u7F16\u8F91\uFF0C\u6216\u7528\u5BF9\u8BDD\u751F\u6210\uFF09\n",
        prototype: "",
    };
    for (var _i = 0, _a = Object.keys(defaults); _i < _a.length; _i++) {
        var type = _a[_i];
        var row = db
            .prepare("SELECT project_id FROM documents WHERE project_id = ? AND type = ?")
            .get(projectId, type);
        if (!row) {
            db.prepare("INSERT INTO documents (project_id, type, content, updated_by, updated_at, revision)\n         VALUES (?, ?, ?, ?, ?, 1)").run(projectId, type, defaults[type], userId || null, t);
        }
    }
}
function getDocument(projectId, type) {
    var bridged = (0, cloudDataBridge_js_1.bridgeGetDocument)(projectId, type);
    if (bridged)
        return bridged;
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return undefined;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT project_id as projectId, type, content, updated_by as updatedBy,\n              updated_at as updatedAt, revision\n       FROM documents WHERE project_id = ? AND type = ?")
        .get(projectId, type);
    if (!row)
        return undefined;
    if (row.type === "prototype") {
        // 文件级架构：受 manifest 校验的 prototype.html 是本机正式读取源；
        // SQLite 文档行保留 revision/CAS、云同步和检索能力。
        var managedSource = (0, prototypeSource_js_1.readCanonicalPrototypeSource)(projectId, row.revision);
        // GET must not migrate, reserialize or overwrite persisted source.
        // Legacy mirrors may have invalidated a seal by reserializing accepted HTML.
        if (managedSource != null && managedSource !== row.content &&
            !((0, prototypeAcceptedContent_js_1.hasAcceptedPrototypeSeal)(row.content) && !(0, prototypeAcceptedContent_js_1.hasAcceptedPrototypeSeal)(managedSource))) {
            row.content = managedSource;
        }
    }
    if (type === 'requirements' && (0, db_js_1.getDb)().prepare("SELECT 1 FROM document_origins WHERE project_id=? AND type=? AND origin='xiaop'").get(projectId, type))
        row.origin = 'xiaop';
    return row;
}
function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/** 清洗后仍以 id 属性留在文档里，即视为页面还在（解析边界收紧不算丢页）。 */
function prototypeSurfaceIdStillPresent(html, id) {
    var safe = String(id || "").trim();
    if (!safe)
        return false;
    return new RegExp("\\bid=[\"']".concat(escapeRegExp(safe), "[\"']"), "i").test(String(html || ""));
}
function assertPrototypeCleanupPreservesSurfaces(current, next) {
    var nextIds = new Set((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(next).map(function (surface) { return surface.id; }));
    var lost = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(current).filter(function (surface) {
        var id = String(surface.id || "").trim();
        if (!id)
            return false;
        if (nextIds.has(id))
            return false;
        // 半截标签修好后，表面边界常会从「吞掉后面多页」收成正常一页；
        // 解析列表里暂时认不出，但 id 还在文档里，不能当丢页拦读请求（否则 500）。
        if (prototypeSurfaceIdStillPresent(next, id))
            return false;
        return true;
    });
    if (lost.length) {
        throw new Error("原型自动修复会丢失已有页面，已阻止回写。请从完整源码历史恢复。");
    }
}
function saveDocumentContent(projectId, type, content, userId, options) {
    var _a;
    var _b, _c;
    var acceptedDigest = (options === null || options === void 0 ? void 0 : options.acceptedPrototypeDigest) || (type === 'prototype' && (0, prototypeAcceptedContent_js_1.hasAcceptedPrototypeSeal)(content) ? (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(content) : undefined);
    // 原型：落库前还原 JSON 过转义 / 误嵌的 snapshot 字段，避免脏数据扩散
    if (type === 'prototype')
        (0, prototypeAcceptedContent_js_1.assertAcceptedPrototype)(content, acceptedDigest);
    if (type === "prototype" && !acceptedDigest) {
        content = (0, prototypeNodeIdentity_js_1.stampPrototypeNodeIds)((0, prototypeSanitize_js_1.sanitizePrototypeContent)(content)).html;
    }
    if (type === 'prototype') {
        var bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
        var json = (bridge === null || bridge === void 0 ? void 0 : bridge.scopeBindingsJson) || (!bridge && (0, db_js_1.getDb)().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='scope_bindings'").get() ? (_b = (0, db_js_1.getDb)().prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(projectId)) === null || _b === void 0 ? void 0 : _b.bindings_json : '') || '[]';
        var prepared = (0, prototypeHostPlatform_1.prepareHostPlatformWrite)(content, acceptedDigest, (options === null || options === void 0 ? void 0 : options.platformBindings) || (0, prototypeHostPlatform_1.platformBindingsFromJson)(json));
        content = prepared.content;
        acceptedDigest = prepared.acceptedPrototypeDigest;
    }
    if ((0, cloudDataBridge_js_1.getCloudBridge)()) {
        var current_1 = (0, cloudDataBridge_js_1.bridgeGetDocument)(projectId, type);
        if ((options === null || options === void 0 ? void 0 : options.expectedRevision) != null &&
            (current_1 === null || current_1 === void 0 ? void 0 : current_1.revision) !== options.expectedRevision) {
            throw new Error("\u751F\u6210\u671F\u95F4\u4E91\u7AEF\u6587\u6863\u5DF2\u66F4\u65B0\uFF08\u57FA\u7840\u7248\u672C ".concat(options.expectedRevision, "\uFF0C\u5F53\u524D\u7248\u672C ").concat((_c = current_1 === null || current_1 === void 0 ? void 0 : current_1.revision) !== null && _c !== void 0 ? _c : "未知", "\uFF09\uFF0C\u5DF2\u963B\u6B62\u65E7\u7ED3\u679C\u8986\u76D6\u3002\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002"));
        }
        if (type === "prototype" && current_1 && !(options === null || options === void 0 ? void 0 : options.allowPrototypeRollback)) {
            content = (0, prototypeAcceptedContent_js_1.preparePrototypeForPersistence)(current_1.content, content, acceptedDigest);
        }
        return (0, cloudDataBridge_js_1.bridgeSaveDocument)(projectId, type, content, userId);
    }
    ensureProjectDocuments(projectId, userId);
    var t = (0, db_js_1.nowIso)();
    // 用库内原文比较，避免 getDocument 已内存消毒后误判「无变化」而不回写修复结果
    var current = (0, db_js_1.getDb)()
        .prepare("SELECT project_id as projectId, type, content, updated_by as updatedBy,\n              updated_at as updatedAt, revision\n       FROM documents WHERE project_id = ? AND type = ?")
        .get(projectId, type);
    if (!current)
        throw new Error("文档不存在");
    if ((options === null || options === void 0 ? void 0 : options.expectedRevision) != null &&
        current.revision !== options.expectedRevision) {
        throw new Error("\u751F\u6210\u671F\u95F4\u6587\u6863\u5DF2\u66F4\u65B0\uFF08\u57FA\u7840\u7248\u672C ".concat(options.expectedRevision, "\uFF0C\u5F53\u524D\u7248\u672C ").concat(current.revision, "\uFF09\uFF0C\u5DF2\u963B\u6B62\u65E7\u7ED3\u679C\u8986\u76D6\u3002\u8BF7\u57FA\u4E8E\u6700\u65B0\u7248\u672C\u91CD\u65B0\u751F\u6210\u3002"));
    }
    if (type === "prototype" && !(options === null || options === void 0 ? void 0 : options.allowPrototypeRollback)) {
        assertNoCatastrophicPrototypeSurfaceLoss(current.content, content);
        content = (0, prototypeAcceptedContent_js_1.preparePrototypeForPersistence)(current.content, content, acceptedDigest);
    }
    var unchanged = current.content === content;
    var nextRevision = unchanged ? current.revision : current.revision + 1;
    if (!unchanged) {
        try {
            var updated = (_a = (0, db_js_1.getDb)()
                .prepare("UPDATE documents SET content = ?, updated_by = ?, updated_at = ?, revision = ?\n           WHERE project_id = ? AND type = ?".concat((options === null || options === void 0 ? void 0 : options.expectedRevision) != null ? " AND revision = ?" : "")))
                .run.apply(_a, __spreadArray([content,
                userId,
                t,
                nextRevision,
                projectId,
                type], ((options === null || options === void 0 ? void 0 : options.expectedRevision) != null
                ? [options.expectedRevision]
                : []), false));
            if (updated.changes !== 1) {
                throw new Error("生成结果提交时文档版本已变化，已阻止过期结果覆盖。请刷新后重试。");
            }
            (0, db_js_1.getDb)()
                .prepare("UPDATE projects SET updated_at = ? WHERE id = ?")
                .run(t, projectId);
        }
        catch (err) {
            var code = err && typeof err === "object" && "code" in err
                ? String(err.code || "")
                : "";
            if (code === "SQLITE_CORRUPT" || /malformed/i.test(String(err))) {
                throw new Error("本地数据库已损坏，无法保存。请重启应用；若仍失败，从 data/backups 恢复备份库。项目若放在 iCloud 目录，建议把数据目录改到本机非同步路径（PM_DESIGN_DATA_DIR）。");
            }
            throw err;
        }
        // Markdown 仍写项目镜像；prototype.html 同时是受 manifest 管理的正式
        // 源码文件。文件写失败不能把已经成功提交的 CAS 事务伪装成“原型未保存”，
        // 下次读取会从数据库缓存重新构建受管源码。
        try {
            writeProjectDocumentMirror(projectId, type, content, {
                revision: nextRevision,
                actorId: userId,
                reason: (options === null || options === void 0 ? void 0 : options.allowPrototypeRollback) ? "source-restore" : "source-write",
            });
        }
        catch (mirrorErr) {
            console.warn("[documents] project mirror write failed", mirrorErr);
        }
        // 版本改为在「分享上传 / 重新上传」成功后记录，见 recordVersionAfterShareUpload
    }
    return __assign(__assign({}, current), { content: content, updatedBy: unchanged ? current.updatedBy : userId, updatedAt: unchanged ? current.updatedAt : t, revision: nextRevision });
}
/** 将文档表的最新正文同步到本地项目目录（原子排序保存也复用）。 */
function writeProjectDocumentMirror(projectId, type, content, metadata) {
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return;
    if (type === "prototype" && (metadata === null || metadata === void 0 ? void 0 : metadata.revision) != null) {
        (0, prototypeSource_js_1.commitPrototypeSourceFile)({
            projectId: projectId,
            html: content,
            revision: metadata.revision,
            actorId: metadata.actorId,
            reason: metadata.reason,
        });
        return;
    }
    node_fs_1.default.mkdirSync(node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId), { recursive: true });
    var filename = type === "requirements"
        ? "requirements.md"
        : type === "prd"
            ? "prd.md"
            : "prototype.html";
    var target = node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId, filename);
    var temporary = "".concat(target, ".tmp-").concat(process.pid);
    node_fs_1.default.writeFileSync(temporary, content);
    node_fs_1.default.renameSync(temporary, target);
}
function countPrototypeModalTags(html) {
    return (String(html || "").match(/<(?:div|section|aside)\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*>/gi) || []).length;
}
function missingBoundSurfaceIds(html) {
    var text = String(html || "");
    var ids = new Set(__spreadArray([], text.matchAll(/(?<![A-Za-z0-9_-])id=["']([^"']+)["']/gi), true).map(function (m) { return m[1]; }));
    var refs = new Set();
    for (var _i = 0, _a = text.matchAll(/\b(?:pmOpenBoundSurface|openModal)\s*\(\s*["']([^"']+)["']/gi); _i < _a.length; _i++) {
        var m = _a[_i];
        refs.add(m[1]);
    }
    return __spreadArray([], refs, true).filter(function (id) { return !ids.has(id); });
}
/** 阻止旧标签页/错误组件同步一次性删掉整份原型的大量弹窗。 */
function assertNoCatastrophicPrototypeSurfaceLoss(currentHtml, nextHtml) {
    var before = countPrototypeModalTags(currentHtml);
    var after = countPrototypeModalTags(nextHtml);
    if (before < 4 || after * 2 >= before)
        return;
    var missing = missingBoundSurfaceIds(nextHtml);
    if (missing.length < 2)
        return;
    throw new Error("\u5DF2\u963B\u6B62\u5F02\u5E38\u539F\u578B\u56DE\u5199\uFF1A\u5F39\u7A97\u4ECE ".concat(before, " \u4E2A\u9AA4\u964D\u5230 ").concat(after, " \u4E2A\uFF0C\u4E14\u4ECD\u6709 ").concat(missing.length, " \u4E2A\u64CD\u4F5C\u7ED1\u5B9A\u627E\u4E0D\u5230\u76EE\u6807\u3002\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u8BD5\uFF0C\u73B0\u6709\u539F\u578B\u672A\u88AB\u4FEE\u6539\u3002"));
}
function findClosedArtifactTags(text) {
    var _a, _b;
    var src = String(text || "");
    var skip = [];
    var fenceRe = /^```[^\n]*\n[\s\S]*?^```\s*$/gm;
    var range;
    while ((range = fenceRe.exec(src))) {
        skip.push([range.index, range.index + range[0].length]);
    }
    var inlineRe = /`[^`\n]*`/g;
    while ((range = inlineRe.exec(src))) {
        skip.push([range.index, range.index + range[0].length]);
    }
    var isSkipped = function (pos) {
        return skip.some(function (_a) {
            var start = _a[0], end = _a[1];
            return pos >= start && pos < end;
        });
    };
    var out = [];
    var openRe = /<artifact\b/gi;
    var closeRe = /<\/artifact\s*>/gi;
    var open;
    while ((open = openRe.exec(src))) {
        if (isSkipped(open.index))
            continue;
        var gt = src.indexOf(">", open.index + open[0].length);
        if (gt === -1)
            break;
        closeRe.lastIndex = gt + 1;
        var close_1 = null;
        while ((close_1 = closeRe.exec(src))) {
            if (!isSkipped(close_1.index))
                break;
        }
        if (!close_1)
            break;
        var attrs = {};
        var attrsRe = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        var openTag = src.slice(open.index, gt + 1);
        var attr = void 0;
        while ((attr = attrsRe.exec(openTag))) {
            attrs[attr[1]] = (_b = (_a = attr[2]) !== null && _a !== void 0 ? _a : attr[3]) !== null && _b !== void 0 ? _b : "";
        }
        out.push({ attrs: attrs, body: src.slice(gt + 1, close_1.index) });
        openRe.lastIndex = closeRe.lastIndex;
    }
    return out;
}
function looksLikePrdMarkdown(text) {
    var t = String(text || "").trim();
    if (t.length < 120)
        return false;
    if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(t) ||
        (0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(t) ||
        /<!DOCTYPE html|<html[\s>]/i.test(t)) {
        return false;
    }
    var headings = (t.match(/^#{1,3}\s+\S/gm) || []).length;
    var numbered = (t.match(/^(?:#{1,6}\s*)?(?:\d+|[一二三四五六七八九十]+)[、.．]\s*(?:业务背景|需求背景|背景与目标|用户与场景|影响范围|产品解决方案|功能说明|功能入口|功能列表|查询条件|数据需求|风险|操作说明|全局规则)/gm) || []).length;
    var sections = /背景与目标|影响范围|功能入口|功能列表|查询条件|数据需求|风险与待决|操作说明|产品解决方案|业务背景|需求背景/.test(t);
    var tables = /^\|.+\|/m.test(t);
    if (headings >= 2 && (sections || tables))
        return true;
    if (numbered >= 2 && sections)
        return true;
    if (headings >= 1 && sections && t.length >= 400)
        return true;
    if (tables && sections && t.length >= 400)
        return true;
    return false;
}
function looksLikeRequirementsMarkdown(text) {
    var t = String(text || "").trim();
    if (t.length < 80)
        return false;
    if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(t) ||
        (0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(t) ||
        /<!DOCTYPE html|<html[\s>]/i.test(t)) {
        return false;
    }
    return (/需求清单|需求本质|一句话目标|需求全貌|功能流程/.test(t) &&
        (/^#{1,3}\s+\S/m.test(t) || /^[-*]\s+\S/m.test(t)));
}
function hasTypedArtifact(text, type) {
    return new RegExp("<artifact\\b[^>]*\\btype=[\"']".concat(type, "[\"']"), "i").test(String(text || ""));
}
function closeUnclosedTypedArtifact(text, type) {
    var src = String(text || "");
    var open = src.match(new RegExp("<artifact\\b[^>]*\\btype=[\"']".concat(type, "[\"'][^>]*>"), "i"));
    if (!open)
        return src;
    var from = src.indexOf(open[0]) + open[0].length;
    if (/<\/artifact\s*>/i.test(src.slice(from)))
        return src;
    return "".concat(src.trim(), "\n</artifact>");
}
function extractFencedDocumentMarkdown(text) {
    var fences = __spreadArray([], String(text || "").matchAll(/```(?:markdown|md)?\s*\n([\s\S]*?)\n```/gi), true);
    var best = "";
    for (var _i = 0, fences_1 = fences; _i < fences_1.length; _i++) {
        var hit = fences_1[_i];
        var inner = String(hit[1] || "").trim();
        if ((looksLikePrdMarkdown(inner) || looksLikeRequirementsMarkdown(inner)) &&
            inner.length > best.length) {
            best = inner;
        }
    }
    return best;
}
function extractDocumentCandidate(text, type) {
    var fenced = extractFencedDocumentMarkdown(text);
    if (fenced)
        return fenced;
    var stripped = stripArtifactBlocksByType(text, [
        "prototype",
        "prd_review",
        type === "prd" ? "requirements" : "prd",
    ]).text.trim();
    var headingAt = stripped.search(/^#{1,3}\s+\S/m);
    if (headingAt > 0 && headingAt < stripped.length / 2) {
        return stripped.slice(headingAt).trim();
    }
    return stripped;
}
/** 模型漏写标签时，按 DeepSeek 一样把整份正文当成正式产物（仅限已像文档的回复）。 */
function wrapBareDocumentArtifact(text, type) {
    var value = String(text || "").trim();
    if (!value)
        return value;
    value = closeUnclosedTypedArtifact(value, type);
    if (hasTypedArtifact(value, type) && /<\/artifact\s*>/i.test(value)) {
        return value;
    }
    var candidate = extractDocumentCandidate(value, type);
    var looks = type === "prd"
        ? looksLikePrdMarkdown(candidate)
        : looksLikeRequirementsMarkdown(candidate);
    if (!looks)
        return value;
    if (candidate === value) {
        return "<artifact type=\"".concat(type, "\">\n").concat(value, "\n</artifact>");
    }
    return "".concat(value, "\n\n<artifact type=\"").concat(type, "\">\n").concat(candidate, "\n</artifact>");
}
function ensureExpectedDocumentArtifacts(text, expected) {
    var next = String(text || "");
    // Only recover an explicit expected delivery, never guess from an example
    // fragment. Acceptance/authorization still runs after artifact parsing.
    if (expected.includes("prototype") && !hasTypedArtifact(next, "prototype")) {
        var complete_1 = function (value) { return /^(?:<!doctype\s+html[^>]*>\s*)?<html\b/i.test(value.trim()) &&
            /<body\b[\s\S]*<\/body\s*>\s*<\/html\s*>$/i.test(value.trim()); };
        var fences = __spreadArray([], next.matchAll(/^(`{3,}|~{3,})(?:html)?[ \t]*\r?\n([\s\S]*?)^\1[ \t]*$/gim), true);
        var candidates = fences.filter(function (match) { return complete_1(match[2]); });
        if (candidates.length === 1 && fences.length === 1) {
            var match = candidates[0];
            next = next.slice(0, match.index) + "<artifact type=\"prototype\">\n".concat(match[2].trim(), "\n</artifact>") + next.slice(match.index + match[0].length);
        }
        else if (!fences.length && complete_1(next)) {
            next = "<artifact type=\"prototype\">\n".concat(next.trim(), "\n</artifact>");
        }
    }
    if (expected.includes("prd"))
        next = wrapBareDocumentArtifact(next, "prd");
    if (expected.includes("requirements")) {
        next = wrapBareDocumentArtifact(next, "requirements");
    }
    return next;
}
function inferBareArtifactType(inner) {
    var t = String(inner || "").trim();
    if (!t)
        return null;
    if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(t) ||
        (0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(t) ||
        /<!DOCTYPE html|<html[\s>]/i.test(t)) {
        return "prototype";
    }
    if (looksLikePrdMarkdown(t))
        return "prd";
    if (looksLikeRequirementsMarkdown(t))
        return "requirements";
    return null;
}
function parseArtifactBlocks(text) {
    var out = [];
    // 保存层采用严格门禁：只接受 Markdown 代码之外、已闭合且明确标注类型的
    // artifact。缺标签/缺闭合一律让交付校验重试，绝不再按正文猜类型。
    for (var _i = 0, _a = findClosedArtifactTags(text); _i < _a.length; _i++) {
        var hit = _a[_i];
        var rawType = String(hit.attrs.type || "").toLowerCase();
        if (rawType === "prototype-patch" ||
            rawType === "prototype_patch" ||
            rawType === "prd_review" ||
            rawType === "prd-review") {
            // 需求评审报告只进对话，不落库覆盖 PRD
            continue;
        }
        var type = (0, db_js_1.isDocType)(rawType) ? rawType : null;
        if (!type)
            continue;
        var content = hit.body.trim();
        if (!content)
            continue;
        var looksProto = (0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(content) ||
            (0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(content) ||
            /<!DOCTYPE html|<html[\s>]/i.test(content);
        if ((type === "prd" || type === "requirements") &&
            looksProto) {
            // 错标成文档、正文却是原型：纠正，避免污染需求分析/PRD
            type = "prototype";
        }
        out.push({ type: type, content: content });
    }
    return preferRenderablePrototypeBlocks(out);
}
/**
 * 同一回复里常有「提示词回显 / 占位 section / 真 HTML」多个 prototype。
 * 只保留最可渲染的一份，避免假稿先失败并挡住真稿落库提示。
 */
function preferRenderablePrototypeBlocks(blocks) {
    var protos = blocks.filter(function (b) { return b.type === "prototype"; });
    if (protos.length <= 1)
        return blocks;
    var score = function (raw) {
        var c = (0, prototypeSanitize_js_1.sanitizePrototypeContent)(raw);
        var t = c.trim();
        if (!t || /^<section\s+\.\.\.>/i.test(t))
            return 0;
        if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(c))
            return 2000000 + c.length;
        if (!(0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(c))
            return 0;
        var head = c.slice(0, 800);
        var hasId = /\bid\s*=\s*["'][^"']+["']/i.test(head);
        var hasScope = /\bdata-scope\s*=\s*["'][^"']+["']/i.test(head);
        // 说明文字里举例的 <section class="screen">… 不是可合并真屏
        var exampleProse = /markup with classes|presumably|Skill\s+template|Key\s+requirements|I(?:'ll| will| need)|可以只含这些表面|不必整站/i.test(c.slice(0, 2500));
        if (exampleProse && !(hasId && hasScope)) {
            return 1000 + Math.min(c.length, 500);
        }
        var s = 1000000 + c.length;
        if (hasId)
            s += 80000;
        if (hasScope)
            s += 80000;
        if (/<(button|table|input|select|form|aside|nav)\b/i.test(c))
            s += 40000;
        if ((0, scopeBuilder_ts_1.prototypeSurfaceHasSubstance)(c))
            s += 600000;
        else if ((0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(c))
            s -= 400000;
        return s;
    };
    // 同分时取更靠后的（真 HTML 通常在思考假稿之后）
    var best = protos[0];
    var bestScore = score(best.content);
    var bestIdx = 0;
    for (var i = 1; i < protos.length; i++) {
        var s = score(protos[i].content);
        if (s > bestScore || (s === bestScore && s > 0)) {
            best = protos[i];
            bestScore = s;
            bestIdx = i;
        }
    }
    void bestIdx;
    var out = [];
    var inserted = false;
    for (var _i = 0, blocks_1 = blocks; _i < blocks_1.length; _i++) {
        var b = blocks_1[_i];
        if (b.type !== "prototype") {
            out.push(b);
            continue;
        }
        if (!inserted) {
            out.push(best);
            inserted = true;
        }
    }
    return out;
}
/** 从助手回复中去掉指定 type 的 artifact（保留其它正文） */
function stripArtifactBlocksByType(text, types) {
    var want = new Set(types.map(function (t) { return t.toLowerCase(); }));
    var removed = [];
    var next = String(text || "").replace(/<artifact\b([^>]*)>([\s\S]*?)<\/artifact>/gi, function (full, attrsRaw) {
        var _a;
        var t = String(((_a = String(attrsRaw || "").match(/\btype\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
            "").toLowerCase();
        if (want.has(t)) {
            removed.push(t || "unknown");
            return "";
        }
        return full;
    });
    return {
        text: next.replace(/\n{3,}/g, "\n\n").trim(),
        removed: removed,
    };
}
