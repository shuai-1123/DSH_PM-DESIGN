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
exports.resolveCommittedPrototypePreview = resolveCommittedPrototypePreview;
exports.mergeLivePrototypePreview = mergeLivePrototypePreview;
exports.buildLivePrototypePreview = buildLivePrototypePreview;
/**
 * 流式原型预览：把 AI 增量 HTML 合并进现有原型（Open Design 式边生成边渲染）。
 */
var impactScope_1 = require("./impactScope");
var scopeBuilder_1 = require("./scopeBuilder");
var prototypeSanitize_1 = require("./prototypeSanitize");
var scopeBuilder_2 = require("./scopeBuilder");
var docPreviewFormat_1 = require("./docPreviewFormat");
var artifactStreamParse_1 = require("./artifactStreamParse");
/**
 * 正式版本与流式预览的仲裁规则。
 *
 * 流式 HTML 只能覆盖它开始时所基于的正式 revision。一旦服务端写入了更高
 * revision，数据库正式稿必须立即成为唯一预览来源，不能再被旧的内存稿遮住。
 */
function resolveCommittedPrototypePreview(formalHtml, formalRevision, liveHtml, liveBaseRevision, viewingHistory) {
    if (viewingHistory === void 0) { viewingHistory = false; }
    var formal = String(formalHtml || "");
    var live = String(liveHtml || "");
    if (viewingHistory || formal.trim() || !live.trim())
        return formal;
    return Number(formalRevision || 0) <= Number(liveBaseRevision || 0)
        ? live
        : formal;
}
function sectionOpenTag(html) {
    var m = html.match(/^<(section|div)\b[^>]*>/i);
    return (m === null || m === void 0 ? void 0 : m[0]) || "";
}
function sectionScope(html) {
    var _a;
    return ((_a = sectionOpenTag(html).match(/\bdata-scope=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
}
function sectionId(html) {
    var _a;
    return ((_a = sectionOpenTag(html).match(/\bid=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
}
function hasNestedPageChrome(surfaceHtml) {
    var html = String(surfaceHtml || "");
    var hasSidebar = /<(?:aside|div)\b[^>]*\bclass=["'][^"']*\b(?:sidebar|pm-page-sider)\b/i.test(html);
    var hasTopbar = /<(?:header|div)\b[^>]*\bclass=["'][^"']*\b(?:topbar|top-bar|pm-page-topbar)\b/i.test(html);
    var hasFullLayout = /<(?:div|main)\b[^>]*\bclass=["'][^"']*\b(?:main-layout|app|pm-page-shell)\b/i.test(html);
    return hasSidebar && (hasTopbar || hasFullLayout);
}
/** 从 incoming 取出可替换的屏/弹窗 HTML 片段 */
function extractIncomingSurfaces(incoming) {
    var cleaned = (0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(incoming).trim();
    if (!cleaned)
        return [];
    var docStart = (0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(cleaned);
    var body = docStart >= 0
        ? cleaned.slice(docStart)
        : cleaned;
    var surfaces = (0, impactScope_1.parsePrototypeSurfaces)(body).filter(function (s) { return s.kind === "screen" || s.kind === "modal" || s.kind === "drawer"; });
    if (surfaces.length) {
        return surfaces.map(function (s) {
            var byId = s.id ? (0, scopeBuilder_1.extractScreenSectionHtml)(body, s.id) : "";
            if (byId.trim())
                return byId;
            var scope = s.title || "";
            return scope ? (0, scopeBuilder_1.extractScreenSectionByDataScope)(body, scope) : "";
        }).filter(Boolean);
    }
    var frag = (0, scopeBuilder_1.extractScreenSectionByDataScope)(body, sectionScope(body) || "x");
    if (frag.trim())
        return [frag];
    if (/\<(?:section|div)\b[^>]*\b(?:screen|modal|drawer)\b/i.test(body)) {
        return [body];
    }
    return [];
}
function replaceSurfaceInBase(base, targetScope, targetId, nextSection) {
    if (!base.trim() || !nextSection.trim())
        return null;
    var existing = "";
    if (targetId)
        existing = (0, scopeBuilder_1.extractScreenSectionHtml)(base, targetId);
    if (!existing.trim() && targetScope) {
        existing = (0, scopeBuilder_1.extractScreenSectionByDataScope)(base, targetScope);
    }
    if (!existing.trim() && targetScope) {
        var scopes = __spreadArray([], base.matchAll(/\bdata-scope=["']([^"']+)["']/gi), true).map(function (m) { return m[1]; });
        var hit = scopes.find(function (s) { return (0, impactScope_1.titlesCompatibleForScope)(s, targetScope); });
        if (hit)
            existing = (0, scopeBuilder_1.extractScreenSectionByDataScope)(base, hit);
    }
    if (existing.trim()) {
        // 流式阶段先保护稳定预览：异常整页壳层不进入 iframe，等待服务端正式校验。
        if (!hasNestedPageChrome(existing) && hasNestedPageChrome(nextSection)) {
            return base;
        }
        return base.replace(existing, nextSection);
    }
    return null;
}
/**
 * 将 AI 流式/增量稿合并进当前原型 HTML，用于左侧预览（不落库）。
 */
function mergeLivePrototypePreview(baseHtml, incomingHtml, opts) {
    var _a, _b, _c;
    var base = String(baseHtml || "");
    var incoming = String(incomingHtml || "").trim();
    if (!incoming)
        return base;
    var cleaned = (0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(incoming);
    if (!cleaned.trim())
        return base;
    var fragments = extractIncomingSurfaces(cleaned);
    if (!fragments.length) {
        var wrapped = (0, artifactStreamParse_1.wrapPrototypePreviewDocument)(cleaned);
        if ((0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(wrapped) >= 0) {
            if (!base.trim())
                return wrapped;
            if (((_a = opts === null || opts === void 0 ? void 0 : opts.focusScopes) === null || _a === void 0 ? void 0 : _a.length) === 1)
                return wrapped;
        }
        return base;
    }
    if (!base.trim()) {
        if ((0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(cleaned) >= 0)
            return cleaned;
        return cleaned;
    }
    var html = base;
    var replaced = 0;
    var _loop_1 = function (frag) {
        var scope = sectionScope(frag);
        var id = sectionId(frag);
        var allowed = ((_b = opts === null || opts === void 0 ? void 0 : opts.focusScopes) === null || _b === void 0 ? void 0 : _b.length) ? opts.focusScopes : scope ? [scope] : [];
        var scopeOk = !allowed.length ||
            allowed.some(function (a) { return (0, impactScope_1.titlesCompatibleForScope)(scope || a, a); });
        if (!scopeOk && allowed.length)
            return "continue";
        var merged = replaceSurfaceInBase(html, scope, id, frag);
        if (merged) {
            html = merged;
            replaced += 1;
        }
    };
    for (var _i = 0, fragments_1 = fragments; _i < fragments_1.length; _i++) {
        var frag = fragments_1[_i];
        _loop_1(frag);
    }
    if (replaced > 0)
        return (0, prototypeSanitize_1.repairStaleKanbanPrototypeScript)(html);
    // 单范围自由生成：incoming 是整页但 base 空壳/无实质 → 边生成边用整页预览
    if ((0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(cleaned) >= 0) {
        if (!base.trim())
            return cleaned;
        if (((_c = opts === null || opts === void 0 ? void 0 : opts.focusScopes) === null || _c === void 0 ? void 0 : _c.length) === 1) {
            var scope = opts.focusScopes[0];
            var existing = (0, scopeBuilder_1.extractScreenSectionByDataScope)(base, scope);
            if (!existing.trim() || !(0, scopeBuilder_2.prototypeSurfaceHasSubstance)(existing)) {
                return cleaned;
            }
        }
    }
    return base;
}
/** 流式/增量 artifact → 可预览 HTML（合并进发送前基线，不把上一轮预览当基线） */
function buildLivePrototypePreview(baseHtml, incomingRaw, opts) {
    var raw = String(incomingRaw || "");
    if (!raw.trim())
        return String(baseHtml || "");
    var skip = (0, docPreviewFormat_1.shouldSkipLivePreviewContent)("prototype", raw);
    if (skip) {
        if (!(opts === null || opts === void 0 ? void 0 : opts.partial))
            return String(baseHtml || "");
        var cleaned = (0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(raw);
        if ((0, prototypeSanitize_1.findPrototypeHtmlDocumentStart)(cleaned) < 0 &&
            (0, prototypeSanitize_1.findPrototypeSurfaceFragmentStart)(cleaned) < 0) {
            return String(baseHtml || "");
        }
    }
    var formatted = (0, docPreviewFormat_1.formatDocContentForPreview)("prototype", raw);
    var incoming = formatted.trim() || (0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(raw).trim();
    if (!incoming) {
        incoming = (0, artifactStreamParse_1.recoverStreamingPrototypeHtml)(raw) || "";
    }
    if (incoming)
        incoming = (0, artifactStreamParse_1.wrapPrototypePreviewDocument)(incoming);
    if (!incoming)
        return String(baseHtml || "");
    var merged = mergeLivePrototypePreview(baseHtml, incoming, {
        focusScopes: opts === null || opts === void 0 ? void 0 : opts.focusScopes,
    });
    var out = merged.trim() || incoming;
    return (0, prototypeSanitize_1.repairStaleKanbanPrototypeScript)(out);
}
