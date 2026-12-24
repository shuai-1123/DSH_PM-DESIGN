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
exports.normalizeInitialPrototypeCandidate = normalizeInitialPrototypeCandidate;
exports.stampAuthorizedOverlayScopes = stampAuthorizedOverlayScopes;
exports.requiredPrototypePageChromeError = requiredPrototypePageChromeError;
exports.draftPrototypeRepairInstruction = draftPrototypeRepairInstruction;
exports.webPageChromeRepairInstruction = webPageChromeRepairInstruction;
exports.stripStructuredPrototypeProtocol = stripStructuredPrototypeProtocol;
exports.prototypeScriptSyntaxError = prototypeScriptSyntaxError;
exports.missingPrototypeInteractionTargets = missingPrototypeInteractionTargets;
exports.normalizePrototypeSourceWorkspaceTask = normalizePrototypeSourceWorkspaceTask;
exports.preparePrototypeSourceWorkspace = preparePrototypeSourceWorkspace;
exports.prototypeWorkspaceSourceMap = prototypeWorkspaceSourceMap;
exports.buildPrototypeSourceWorkspacePrompt = buildPrototypeSourceWorkspacePrompt;
exports.validatePrototypeSourceWorkspacePrd = validatePrototypeSourceWorkspacePrd;
exports.resetPrototypeSourceWorkspace = resetPrototypeSourceWorkspace;
exports.stagePrototypeSourceWorkspaceCandidate = stagePrototypeSourceWorkspaceCandidate;
exports.validatePrototypeCandidate = validatePrototypeCandidate;
exports.validatePrototypeSourceWorkspace = validatePrototypeSourceWorkspace;
exports.agentSupportsPrototypeSourceWorkspace = agentSupportsPrototypeSourceWorkspace;
exports.shouldFallbackPrototypeWorkspaceToOperations = shouldFallbackPrototypeWorkspaceToOperations;
exports.preferPrototypeOperationsForLocalEdit = preferPrototypeOperationsForLocalEdit;
exports.deliverPrototypeAsFullHtml = deliverPrototypeAsFullHtml;
exports.shouldRequireStructuredPrototypeOperations = shouldRequireStructuredPrototypeOperations;
var prototypeProgressiveDelivery_js_1 = require("./prototypeProgressiveDelivery.js");
var freeChatExecutionPolicy_js_1 = require("./freeChatExecutionPolicy.js");
var prototypeSourceIndex_js_1 = require("./prototypeSourceIndex.js");
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var prototypeInteractionPlan_js_1 = require("./prototypeInteractionPlan.js");
var apiProviders_js_1 = require("../../shared/apiProviders.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var prototypeEditPlan_js_1 = require("./prototypeEditPlan.js");
var prototypePagePlanAcceptance_js_1 = require("./prototypePagePlanAcceptance.js");
var prototypeOverlayOwnership_js_1 = require("../../web/src/prototypeOverlayOwnership.js");
var prototypeAutoActionRepair_js_1 = require("../../web/src/prototypeAutoActionRepair.js");
var prototypeFinalInteractions_js_1 = require("./prototypeFinalInteractions.js");
var prototypeStyleMapping_js_1 = require("./prototypeStyleMapping.js");
var parse5_1 = require("parse5");
var prototypePromptPolicy_js_1 = require("./prototypePromptPolicy.js");
var prototypePromptCompaction_js_1 = require("./prototypePromptCompaction.js");
var prototypePreviewAcceptance_js_1 = require("./prototypePreviewAcceptance.js");
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
var node_vm_1 = require("node:vm");
var prototypeDialogTrigger_js_1 = require("./prototypeDialogTrigger.js");
var prototypeMobileAcceptance_js_1 = require("./prototypeMobileAcceptance.js");
var prototypeDomReferences_js_1 = require("./prototypeDomReferences.js");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var prototypeInteractionSafety_js_1 = require("./prototypeInteractionSafety.js");
var prototypeDynamicScript_js_1 = require("./prototypeDynamicScript.js");
var prototypeGenerationMode_js_1 = require("./prototypeGenerationMode.js");
var prototypeOperations_js_1 = require("./prototypeOperations.js");
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
var prototypeScriptQuoteRepair_js_1 = require("./prototypeScriptQuoteRepair.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeSource_js_1 = require("./prototypeSource.js");
function digest(value) {
    return (0, node_crypto_1.createHash)("sha256").update(value).digest("hex");
}
/** Initial creation has no existing target to edit. Normalize only a unique NEW
 * page; a candidate reusing an existing page id can never acquire that authority. */
function normalizeInitialPrototypeCandidate(workspace, base, candidate) {
    if (!workspace.allowMissingSurfaceCreation || workspace.allowedSurfaceIds.length || workspace.allowedScopes.length !== 1)
        return candidate;
    var normalize = function (value) { return String(value || '').replace(/\s+/g, '').replace(/(?:页面|页)$/u, '').toLowerCase(); };
    var scope = workspace.allowedScopes[0];
    var before = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(base);
    if (before.some(function (surface) { return normalize(surface.scope) === normalize(scope); }))
        return candidate;
    var baseIds = new Set(before.map(function (surface) { return surface.id; }).filter(Boolean));
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(candidate);
    var pages = surfaces.filter(function (surface) { return surface.kind === 'screen' && !surfaces.some(function (parent) { return parent !== surface && parent.start < surface.start && surface.start + surface.html.length <= parent.start + parent.html.length; }); });
    var matching = pages.filter(function (page) { return normalize(page.scope) === normalize(scope) && (!page.id || !baseIds.has(page.id)); });
    var fresh = pages.filter(function (page) { return !page.id || !baseIds.has(page.id); });
    if (matching.length > 1 || (!matching.length && fresh.length !== 1))
        return candidate;
    var page = matching[0] || fresh[0];
    var escaped = scope.replace(/[&"<>]/g, function (char) { return ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }[char]); });
    var fragment = page.html.replace(/^<[^>]+>/, function (opening) { return /\bdata-scope\s*=/.test(opening)
        ? opening.replace(/\bdata-scope\s*=\s*(["'])[\s\S]*?\1/, "data-scope=\"".concat(escaped, "\""))
        : opening.replace(/>$/, " data-scope=\"".concat(escaped, "\">")); });
    if (before.length && !/\bdata-pm-independent-page=/.test(fragment.slice(0, fragment.indexOf('>'))))
        fragment = fragment.replace(/^<[^>]+>/, function (opening) { return opening.replace(/>$/, ' data-pm-independent-page="1">'); });
    if (!page.id) {
        var id = 'pm-scope-' + (0, node_crypto_1.createHash)('sha256').update(scope).digest('hex').slice(0, 16);
        if (baseIds.has(id))
            return candidate;
        fragment = fragment.replace(/^<([a-z][\w:-]*)\b/i, "<$1 id=\"".concat(id, "\""));
    }
    return candidate.slice(0, page.start) + fragment + candidate.slice(page.start + page.html.length);
}
function escapeHtmlAttr(value) {
    return String(value || "").replace(/[&"<>]/g, function (char) {
        return ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[char];
    });
}
/**
 * DeepSeek 等模型常把 data-scope 写在遮罩层，或只给 class="modal" 面板、漏写
 * data-scope。验收认的是 .modal / .drawer 根节点。对嵌在已授权页面内、且
 * 缺少 data-scope 的新弹窗/抽屉，按宿主页范围自动补齐，避免无谓重试失败。
 */
function stampAuthorizedOverlayScopes(html, allowedScopes, allowedSurfaceIds) {
    if (allowedSurfaceIds === void 0) { allowedSurfaceIds = []; }
    var scopes = (allowedScopes || []).map(function (s) { return String(s || "").trim(); }).filter(Boolean);
    if (!scopes.length || !String(html || "").trim())
        return html;
    var normalize = function (value) {
        return String(value || "")
            .replace(/\s+/g, "")
            .replace(/(?:页面|页)$/u, "")
            .toLowerCase();
    };
    var allowedKeys = new Set(scopes.map(normalize));
    var allowedIds = new Set((allowedSurfaceIds || []).map(function (id) { return String(id || "").trim(); }).filter(Boolean));
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
    var screens = surfaces.filter(function (surface) { return surface.kind === "screen"; });
    var patches = [];
    var _loop_1 = function (surface) {
        if (surface.kind !== "modal" && surface.kind !== "drawer")
            return "continue";
        if (String(surface.scope || "").trim())
            return "continue";
        var host = screens.find(function (screen) {
            return screen.start < surface.start &&
                surface.start + surface.html.length <=
                    screen.start + screen.html.length;
        }) ||
            (surface.parentScreenId
                ? screens.find(function (screen) { return screen.id === surface.parentScreenId; })
                : undefined);
        var scopeName = "";
        if ((host === null || host === void 0 ? void 0 : host.scope) && allowedKeys.has(normalize(host.scope))) {
            scopeName = String(host.scope).trim();
        }
        else if (host &&
            ((host.id && allowedIds.has(host.id)) || scopes.length === 1)) {
            // 宿主已授权但展示名尚未写上，或本轮只有一个影响范围：用授权范围名。
            scopeName = scopes[0];
        }
        else if (!host && scopes.length === 1) {
            scopeName = scopes[0];
        }
        if (!scopeName)
            return "continue";
        var openEnd = surface.html.indexOf(">");
        if (openEnd < 0)
            return "continue";
        var opening = surface.html.slice(0, openEnd + 1);
        var escaped = escapeHtmlAttr(scopeName);
        if (/\bdata-scope\s*=/.test(opening)) {
            opening = opening.replace(/\bdata-scope\s*=\s*(["'])[\s\S]*?\1/i, "data-scope=\"".concat(escaped, "\""));
        }
        else {
            opening = opening.replace(/>$/, " data-scope=\"".concat(escaped, "\">"));
        }
        var parentId = String(surface.parentScreenId || (host === null || host === void 0 ? void 0 : host.id) || "").trim();
        if (parentId && !/\bdata-parent-screen\s*=/.test(opening)) {
            opening = opening.replace(/>$/, " data-parent-screen=\"".concat(escapeHtmlAttr(parentId), "\">"));
        }
        patches.push({
            start: surface.start,
            end: surface.start + openEnd + 1,
            next: opening,
        });
    };
    for (var _i = 0, surfaces_1 = surfaces; _i < surfaces_1.length; _i++) {
        var surface = surfaces_1[_i];
        _loop_1(surface);
    }
    if (!patches.length)
        return html;
    patches.sort(function (a, b) { return b.start - a.start; });
    var next = html;
    for (var _a = 0, patches_1 = patches; _a < patches_1.length; _a++) {
        var patch = patches_1[_a];
        next = "".concat(next.slice(0, patch.start)).concat(patch.next).concat(next.slice(patch.end));
    }
    return next;
}
/** Validate the selected page itself, never count another scope's app shell. */
function requiredPrototypePageChromeError(workspace, html) {
    if (!workspace.requiredPageChrome)
        return null;
    var normalize = function (value) { return String(value || '').replace(/\s+/g, '').replace(/(?:页面|页)$/u, ''); };
    var pages = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html).filter(function (page) { return page.kind === 'screen' &&
        (workspace.allowedSurfaceIds.length ? Boolean(page.id && workspace.allowedSurfaceIds.includes(page.id)) : !workspace.allowedScopes.length || workspace.allowedScopes.some(function (scope) { return normalize(page.scope) === normalize(scope); })); });
    var _loop_2 = function (page) {
        var opening = page.html.slice(0, page.html.indexOf('>') + 1);
        if (/data-pm-platform=["']mobile["']|data-pm-embedded=["']1["']/.test(opening))
            return "continue";
        if (!workspace.allowMissingSurfaceCreation && !/data-pm-independent-page=["']1["']/.test(opening))
            return "continue";
        // Presence check only: authors choose the container and item markup freely.
        // Menu semantics are evidence, never a required tag/class/item structure.
        var attr = function (node, name) { var _a, _b; return ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
        var hasContent = function (node) {
            var _a;
            if (['script', 'style', 'template'].includes(node.tagName))
                return false;
            if (node.nodeName === '#text')
                return !!((_a = node.value) === null || _a === void 0 ? void 0 : _a.trim());
            if (['svg', 'img'].includes(node.tagName))
                return true;
            return (node.childNodes || []).some(hasContent);
        };
        var findMenu = function (node) {
            var semantics = [attr(node, 'id'), attr(node, 'class'), attr(node, 'aria-label'), attr(node, 'data-region')].join(' ');
            var identified = ['aside', 'nav', 'menu'].includes(node.tagName) || ['navigation', 'menu', 'menubar', 'menuitem', 'tree', 'treeitem'].includes(attr(node, 'role')) || attr(node, 'aria-current') === 'page' || /menu|nav|sidebar|sider|侧栏|导航|菜单/i.test(semantics);
            if (identified && hasContent(node))
                return true;
            return (node.childNodes || []).some(findMenu);
        };
        var hasMenu = findMenu((0, parse5_1.parseFragment)(page.html));
        var hasHeader = /<header\b|\brole=["']tablist["']|\bclass=["'][^"']*\b(?:topbar|top-bar|header|page-tabs|page-tab-bar|tab-bar|tabs)\b/i.test(page.html);
        if (!hasMenu || !hasHeader)
            return { value: "\u5F53\u524D\u72EC\u7ACB\u9875\u9762\u300C".concat(page.scope || page.id, "\u300D\u672A\u5B8C\u6574\u5B9E\u73B0\u72EC\u7ACB Web \u9875\u9762\u89C4\u8303\uFF1A\u7F3A\u5C11").concat([!hasMenu ? '本页侧栏菜单' : '', !hasHeader ? '本页顶部页签栏' : ''].filter(Boolean).join('、'), "\u3002\u8BF7\u4FDD\u7559\u73B0\u6709\u4E1A\u52A1\u5185\u5BB9\uFF0C\u5728\u8BE5 screen \u6839\u8282\u70B9\u5185\u8865\u9F50\u4E00\u6B21\u5B8C\u6574\u5E03\u5C40\uFF1B\u5176\u5B83\u5F71\u54CD\u8303\u56F4\u6216\u6839\u8282\u70B9\u5916\u7684\u65E7\u83DC\u5355\u4E0D\u80FD\u590D\u7528\uFF0C\u4E0D\u5F97\u4FEE\u6539\u5B83\u4EEC\u3002") };
    };
    for (var _i = 0, pages_1 = pages; _i < pages_1.length; _i++) {
        var page = pages_1[_i];
        var state_1 = _loop_2(page);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    return null;
}
/** Chrome repairs need a full page, not node operations. Qwen invents update-content and drops version. */
function draftPrototypeRepairInstruction(reason) {
    if (!/设计草稿或 HTML 占位/u.test(String(reason || "")))
        return "";
    return "【页面重交】请返回一份完整的 <artifact type=\"prototype\"> HTML。页码里的 <span>...</span> 可以保留，不能用省略号代替整页。侧栏和页签写在 section.screen 里面。不要返回 prototype-operations，也不要自造 update-content 或 modify。";
}
function webPageChromeRepairInstruction(reason) {
    if (!/未完整实现独立 Web 页面规范/u.test(String(reason || "")))
        return "";
    return "【页面骨架自动修复】侧栏菜单和顶部页签必须写在报错里点名的那个 section.screen 根节点里面，不能写在 screen 外面的 body 或 .app 上。保留该页已有的查询、表格和按钮，其它页面不要改。本轮不要返回 prototype-operations，也不要自造 update-content。能改文件就直接改 prototype.html；不能改文件就只返回一份完整的 <artifact type=\"prototype\"> HTML。";
}
function stripStructuredPrototypeProtocol(message) {
    return String(message || "")
        .replace(/\n*【原型修改事务协议（最高优先级）】[\s\S]*$/u, "")
        .replace(/\n*【只调整样式，禁止删除和重画整页】[\s\S]*$/u, "")
        .trim();
}
function compactVisibleText(value) {
    return String(value || "")
        .replace(/<!--[^]*?-->/g, " ")
        .replace(/<(?:style|script)\b[^>]*>[^]*?<\/(?:style|script)\s*>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/\s+/g, "")
        .toLowerCase();
}
function semanticValues(value) {
    var source = String(value || "")
        .replace(/<!--[^]*?-->/g, " ")
        .replace(/<(?:style|script)\b[^>]*>[^]*?<\/(?:style|script)\s*>/gi, " ");
    var values = source
        .split(/<[^>]+>/g)
        .map(compactVisibleText)
        .filter(Boolean);
    for (var _i = 0, _a = source.matchAll(/\b(?:placeholder|title|aria-label|value|data-section|data-region|data-label)\s*=\s*(["'])([^"']*)\1/gi); _i < _a.length; _i++) {
        var match = _a[_i];
        var normalized = compactVisibleText(match[2] || "");
        if (normalized)
            values.push(normalized);
    }
    return values;
}
/**
 * “页眉”描述的是结构而不是必须展示在页面上的文字。文件源码模式里 Agent
 * 通常会写成 <header>、role="banner" 或 .page-header；若仍用可见文案
 * includes("页眉") 验收，会把正确产物误判为未完成。
 */
function countPageHeaderStructures(value) {
    var openingTags = String(value || "").match(/<[a-z][^>]*>/gi) || [];
    return openingTags.filter(function (tag) {
        if (/^<header\b/i.test(tag))
            return true;
        if (/\brole\s*=\s*(["'])banner\1/i.test(tag))
            return true;
        var identity = __spreadArray([], tag.matchAll(/\b(?:class|id)\s*=\s*(["'])([^"']+)\1/gi), true).map(function (match) { return match[2] || ""; })
            .join(" ")
            .toLowerCase();
        return /(?:^|[\s_-])(?:page[-_]?header|header|top[-_]?bar|top[-_]?nav|navbar|app[-_]?bar|masthead)(?:$|[\s_-])/.test(identity);
    }).length;
}
function isPageHeaderRequirement(label) {
    return /^(?:新增|增加|添加|加上)?(?:页面)?(?:页眉|顶部栏|顶栏|页面头部|header|topbar)$/i.test(compactVisibleText(label));
}
/** Authorize existing owned descendants from the trusted base, including details
 * migrated from drawers to screens. A selected child never authorizes its parent
 * or siblings; independent and other-scope screens are not inferred as owned. */
function withOwnedPageSurfaces(baseHtml, selectedIds) {
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(baseHtml);
    var ids = new Set(selectedIds);
    var changed = true;
    while (changed) {
        changed = false;
        var _loop_3 = function (surface) {
            if (!surface.id || ids.has(surface.id) || !surface.parentScreenId)
                return "continue";
            var parents = surfaces.filter(function (parent) { return parent.id === surface.parentScreenId; });
            if (parents.length !== 1 || !ids.has(surface.parentScreenId))
                return "continue";
            if (surface.kind === 'screen' && (!surface.scope || surface.scope !== parents[0].scope))
                return "continue";
            ids.add(surface.id);
            changed = true;
        };
        for (var _i = 0, surfaces_2 = surfaces; _i < surfaces_2.length; _i++) {
            var surface = surfaces_2[_i];
            _loop_3(surface);
        }
    }
    return __spreadArray([], ids, true);
}
function workspaceTargetSource(workspace, html) {
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html).sort(function (a, b) { return a.start - b.start; });
    var ids = new Set(workspace.allowedSurfaceIds);
    var normalizeScope = function (value) {
        return String(value || "")
            .replace(/\s+/g, "")
            .replace(/(?:页面|页)$/u, "")
            .toLowerCase();
    };
    var scopeKeys = new Set(workspace.allowedScopes.map(normalizeScope));
    var selected = surfaces.filter(function (surface) {
        return ids.size
            ? Boolean(surface.id && ids.has(surface.id))
            : scopeKeys.has(normalizeScope(surface.scope));
    });
    var nonOverlapping = selected.filter(function (surface, index) {
        return !selected.slice(0, index).some(function (parent) {
            return parent.start < surface.start &&
                surface.start + surface.html.length <= parent.start + parent.html.length;
        });
    });
    return nonOverlapping.map(function (surface) { return surface.html; }).join("\n");
}
function screenshotVisualStyleError(workspace, beforeTarget, afterTarget, candidateHtml) {
    if (!workspace.hasImageReference)
        return null;
    var classNames = function (html) {
        var names = new Set();
        for (var _i = 0, _a = String(html || "").matchAll(/\bclass\s*=\s*(["'])([^"']+)\1/gi); _i < _a.length; _i++) {
            var match = _a[_i];
            for (var _b = 0, _c = String(match[2] || "").split(/\s+/); _b < _c.length; _b++) {
                var name_1 = _c[_b];
                if (name_1)
                    names.add(name_1);
            }
        }
        return names;
    };
    var beforeClasses = classNames(beforeTarget);
    var ignored = new Set(["screen", "active", "show", "hidden", "selected", "disabled"]);
    var targetClasses = __spreadArray([], classNames(afterTarget), true).filter(function (name) { return !ignored.has(name); });
    var added = targetClasses.filter(function (name) { return !beforeClasses.has(name) && !ignored.has(name); });
    // 首次无样式回填后，重新生成可能复用同一批 class；因此不能只检查新增 class。
    // 有大量新增类时检查新增类，否则检查目标页全部类在候选文档中的实际 CSS 覆盖。
    var checked = added.length >= 5 ? added : targetClasses;
    if (checked.length < 5)
        return null;
    var availableCss = __spreadArray([], String(candidateHtml || "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true).map(function (match) { return String(match[1] || ""); })
        .join("\n");
    var covered = new Set();
    for (var _i = 0, checked_1 = checked; _i < checked_1.length; _i++) {
        var name_2 = checked_1[_i];
        var escaped = name_2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp("\\.".concat(escaped, "(?![\\w-])")).test(availableCss))
            covered.add(name_2);
        var inline = new RegExp("<[^>]*\\bclass=[\"'][^\"']*\\b".concat(escaped, "\\b[^\"']*[\"'][^>]*\\bstyle=[\"'][^\"']+"), "i");
        if (inline.test(afterTarget))
            covered.add(name_2);
    }
    if (covered.size / checked.length >= 0.6)
        return null;
    var missing = checked.filter(function (name) { return !covered.has(name); }).slice(0, 8);
    return "\u622A\u56FE\u9875\u9762\u5305\u542B ".concat(checked.length, " \u4E2A\u9700\u8981\u68C0\u67E5\u7684\u81EA\u5B9A\u4E49 class\uFF0C\u4F46\u53EA\u6709 ").concat(covered.size, " \u4E2A\u5177\u6709\u6709\u6548 CSS \u6216\u5185\u8054\u6837\u5F0F\u3002\u8BF7\u5728\u6388\u6743 .screen \u5185\u8865\u5145\u5B8C\u6574 <style>\uFF0C\u81F3\u5C11\u8986\u76D6\u5E03\u5C40\u3001\u95F4\u8DDD\u3001\u989C\u8272\u3001\u5361\u7247\u548C\u5206\u680F\uFF1B\u5F53\u524D\u7F3A\u5C11\uFF1A").concat(missing.join("、"));
}
function explicitInputAutofillInteractionError(workspace, targetHtml, candidateHtml) {
    var intent = String(workspace.userIntent || "");
    if (!/(?:点击|选择)[^。；;\n]{0,50}(?:自动)?(?:带入|填入|写入|回填)[^。；;\n]{0,30}输入框/.test(intent)) {
        return null;
    }
    var selectionButtons = __spreadArray([], String(targetHtml || "").matchAll(/<button\b([^>]*)>\s*(?:选择|选用|使用)\s*<\/button>/gi), true);
    if (!selectionButtons.length)
        return "自动带入输入框缺少“选择”操作按钮";
    if (!selectionButtons.every(function (match) { return /\bonclick\s*=/.test(match[1] || ""); })) {
        return "自动带入输入框的“选择”按钮缺少点击事件";
    }
    if (!/<(?:input|textarea)\b/i.test(targetHtml)) {
        return "自动带入输入框缺少目标 input/textarea 节点";
    }
    if (!/\.value\s*=|setAttribute\s*\(\s*["']value["']/i.test(candidateHtml)) {
        return "自动带入输入框的点击事件没有写入目标输入值";
    }
    return null;
}
function normalizeScopeKey(value) {
    return String(value || "")
        .replace(/\s+/g, "")
        .replace(/(?:页面|页)$/u, "")
        .toLowerCase();
}
function scriptBodies(html) {
    var _a, _b;
    var bodies = new Set();
    for (var _i = 0, _c = String(html || "").matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi); _i < _c.length; _i++) {
        var match = _c[_i];
        var type = (_b = (_a = match[1]
            .match(/\btype\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.toLowerCase();
        if (type && !["text/javascript", "application/javascript"].includes(type)) {
            continue;
        }
        var body = String(match[2] || "").trim();
        if (body)
            bodies.add(body);
    }
    return bodies;
}
/**
 * 脚本语法验收。
 * - 整页/无范围：检查全部脚本
 * - 按影响范围保存：只检查当前范围表面内的脚本、绑到当前表面的脚本、
 *   以及相对底稿有改动的新脚本；其它旧页脚本不拦本次保存
 */
function prototypeScriptSyntaxError(html, options) {
    var _a, _b;
    if (options === void 0) { options = {}; }
    var allowedIds = new Set((options.allowedSurfaceIds || [])
        .map(function (id) { return String(id || "").trim(); })
        .filter(Boolean));
    var allowedScopes = new Set((options.allowedScopes || [])
        .map(function (scope) { return normalizeScopeKey(scope); })
        .filter(Boolean));
    var scoped = allowedIds.size > 0 || allowedScopes.size > 0;
    var baseBodies = scoped && options.baseHtml
        ? scriptBodies(options.baseHtml)
        : null;
    var surfaces = scoped ? (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html) : [];
    var scriptBelongsToCurrentScope = function (attrs, body, bodyStart) {
        var _a, _b;
        if (!scoped)
            return true;
        var surfaceId = (_b = (_a = attrs
            .match(/\bdata-pm-surface-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim();
        if (surfaceId) {
            if (allowedIds.has(surfaceId))
                return true;
            var bound = surfaces.find(function (surface) { return surface.id === surfaceId; });
            if (bound &&
                allowedScopes.has(normalizeScopeKey(bound.scope))) {
                return true;
            }
            // 明确绑到其它表面的旧脚本：跳过
            return false;
        }
        var owner = surfaces.find(function (surface) {
            return surface.start <= bodyStart &&
                bodyStart < surface.start + surface.html.length;
        });
        if (owner) {
            if (owner.id && allowedIds.has(owner.id))
                return true;
            if (owner.parentScreenId &&
                allowedIds.has(owner.parentScreenId)) {
                return true;
            }
            if (allowedScopes.has(normalizeScopeKey(owner.scope)))
                return true;
            return false;
        }
        // 无归属的全局脚本：底稿里原样存在的旧脚本跳过；本轮新增/改过的仍要验。
        if (baseBodies)
            return !baseBodies.has(String(body || "").trim());
        return true;
    };
    var index = 0;
    for (var _i = 0, _c = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi); _i < _c.length; _i++) {
        var match = _c[_i];
        var type = (_b = (_a = match[1].match(/\btype\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.toLowerCase();
        if (type && !["text/javascript", "application/javascript"].includes(type))
            continue;
        if (!match[2].trim())
            continue;
        index++;
        var bodyStart = match.index + match[0].indexOf(">") + 1;
        if (!scriptBelongsToCurrentScope(match[1], match[2], bodyStart))
            continue;
        try {
            new node_vm_1.Script(match[2], { filename: "prototype-script-".concat(index, ".js") });
        }
        catch (error) {
            return "\u539F\u578B\u7B2C ".concat(index, " \u6BB5\u811A\u672C\u8BED\u6CD5\u9519\u8BEF\uFF1A").concat(error instanceof Error ? error.message : String(error), "\u3002\u8BF7\u4FEE\u590D\u8BED\u6CD5\u5E76\u4FDD\u7559\u539F\u6709\u4EA4\u4E92\uFF0C\u4E0D\u80FD\u5220\u9664\u811A\u672C\u89C4\u907F\u9A8C\u6536\u3002");
        }
    }
    return null;
}
/** Free generation may open overlays with any helper name/class. Do not reject
 * on openModal/showModal/openDrawer target lists — that was a fixed-API gate. */
function missingPrototypeInteractionTargets(_before, _target, _document, _checkExisting) {
    if (_checkExisting === void 0) { _checkExisting = false; }
    return null;
}
function attachNewBoundOverlaysToAuthorizedPages(baseHtml, candidateHtml, selected, allowedSurfaceIds, allowedScopes) {
    if (!allowedSurfaceIds.size)
        return selected;
    var baseIds = new Set((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(baseHtml)
        .map(function (surface) { return surface.id; })
        .filter(Boolean));
    var normalizeScope = function (value) {
        return String(value || "")
            .replace(/\s+/g, "")
            .replace(/(?:页面|页)$/u, "")
            .toLowerCase();
    };
    var scopeKeys = new Set(allowedScopes.map(normalizeScope));
    var newOverlays = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(candidateHtml).filter(function (surface) {
        return (surface.kind === "modal" || surface.kind === "drawer") &&
            Boolean(surface.id && !baseIds.has(surface.id)) &&
            !selected.some(function (parent) { return parent.start < surface.start && surface.start + surface.html.length <= parent.start + parent.html.length; }) &&
            Boolean(surface.parentScreenId && allowedSurfaceIds.has(surface.parentScreenId)) &&
            scopeKeys.has(normalizeScope(surface.scope));
    });
    if (!newOverlays.length)
        return selected;
    var scriptBodies = __spreadArray([], candidateHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), true).map(function (match) { return String(match[1] || ""); });
    return selected.map(function (surface) {
        var _a;
        if (surface.kind !== "screen" || !surface.id)
            return surface;
        var related = newOverlays.filter(function (overlay) { return overlay.parentScreenId === surface.id; });
        if (!related.length)
            return surface;
        var overlayBackdrops = related
            .map(function (overlay) {
            var _a;
            if (!overlay.id)
                return "";
            var escaped = overlay.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return (((_a = candidateHtml.match(new RegExp("<div\\b(?=[^>]*\\bid=[\"']".concat(escaped, "Overlay[\"'])[^>]*>[\\s\\S]*?<\\/div>"), "i"))) === null || _a === void 0 ? void 0 : _a[0]) || "");
        })
            .filter(Boolean);
        var relatedHtml = __spreadArray(__spreadArray([], overlayBackdrops, true), related.map(function (overlay) { return overlay.html; }), true).join("\n");
        var interactionScript = (0, prototypeSafety_js_1.filterScriptsForSurfaceMarkup)(scriptBodies, "".concat(surface.html, "\n").concat(relatedHtml));
        var additions = "".concat(relatedHtml).concat(interactionScript ? "\n<script>".concat(interactionScript, "</script>") : "");
        var rootTag = (_a = surface.html.match(/^\s*<([A-Za-z][\w:-]*)\b/)) === null || _a === void 0 ? void 0 : _a[1];
        var close = rootTag
            ? surface.html.toLowerCase().lastIndexOf("</".concat(rootTag.toLowerCase(), ">"))
            : -1;
        if (close < 0)
            return surface;
        return __assign(__assign({}, surface), { html: "".concat(surface.html.slice(0, close), "\n").concat(additions, "\n").concat(surface.html.slice(close)) });
    });
}
function chineseCount(value) {
    var raw = String(value || "").trim();
    if (/^\d+$/.test(raw))
        return Number(raw);
    var digits = {
        一: 1,
        二: 2,
        两: 2,
        三: 3,
        四: 4,
        五: 5,
        六: 6,
        七: 7,
        八: 8,
        九: 9,
        十: 10,
    };
    if (raw in digits)
        return digits[raw];
    var ten = raw.match(/^十([一二三四五六七八九])?$/);
    if (ten)
        return 10 + (digits[ten[1]] || 0);
    return null;
}
/**
 * 编译通过只说明 HTML 可运行，不代表用户要求真实落在授权表面。
 * 这里核对可确定的文案、表格列与行数，并阻止“只改了范围外源码，合并后
 * 正式稿完全没变”仍被当成成功。
 */
function validateWorkspaceIntentOutcome(workspace, beforeHtml, afterHtml) {
    var beforeTarget = workspaceTargetSource(workspace, beforeHtml);
    var afterTarget = workspaceTargetSource(workspace, afterHtml);
    var beforeText = compactVisibleText(beforeTarget);
    var afterText = compactVisibleText(afterTarget);
    var beforeValues = semanticValues(beforeTarget);
    var afterValues = semanticValues(afterTarget);
    var failures = [];
    var checkCount = 0;
    var visualReferenceIntent = Boolean(workspace.hasImageReference &&
        (0, prototypeOperations_js_1.isVisualReferencePrototypeIntent)(workspace.userIntent));
    var targetChanged = digest(afterTarget) !== digest(beforeTarget);
    if (visualReferenceIntent) {
        checkCount += 1;
        if (!targetChanged)
            failures.push("参考图对应的授权区域未发生变化");
    }
    var _loop_4 = function (assertion) {
        if (visualReferenceIntent &&
            assertion.kind === "add" &&
            (0, prototypeOperations_js_1.isNonLiteralVisualPrototypeLabel)(assertion.label)) {
            return "continue";
        }
        checkCount += 1;
        if (assertion.kind === "rename") {
            var from_1 = compactVisibleText(assertion.from);
            var to_1 = compactVisibleText(assertion.to);
            var controlKind = (0, prototypeOperations_js_1.prototypeIntentControlKind)(assertion.to);
            if (controlKind) {
                if (!targetChanged ||
                    !(0, prototypeOperations_js_1.prototypeControlRequirementSatisfied)(afterTarget, assertion.from, assertion.to)) {
                    failures.push("\u201C".concat(assertion.from, "\u201D\u6539\u4E3A\u201C").concat(assertion.to, "\u201D\u63A7\u4EF6"));
                }
                return "continue";
            }
            var beforeHadExact = beforeValues.some(function (value) { return value === from_1; });
            var afterHasExactOld = afterValues.some(function (value) { return value === from_1; });
            var afterHasNew = afterValues.some(function (value) { return value.includes(to_1); });
            if (!afterHasNew || (beforeHadExact && afterHasExactOld)) {
                failures.push("\u201C".concat(assertion.from, "\u201D\u6539\u4E3A\u201C").concat(assertion.to, "\u201D"));
            }
        }
        else if (assertion.kind === "remove") {
            var label = compactVisibleText(assertion.label);
            if (beforeText.includes(label) && afterText.includes(label)) {
                failures.push("\u5220\u9664\u201C".concat(assertion.label, "\u201D"));
            }
        }
        else {
            var label = compactVisibleText(assertion.label);
            if (/弹窗|对话框|弹层|浮层|模态框|抽屉/.test(assertion.label)) {
                var beforeKinds = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(beforeTarget).filter(function (surface) { return surface.kind === "modal" || surface.kind === "drawer"; }).length;
                var afterKinds = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(afterTarget).filter(function (surface) { return surface.kind === "modal" || surface.kind === "drawer"; }).length;
                var semantic = compactVisibleText(assertion.label.replace(/弹窗|对话框|弹层|浮层|模态框|抽屉/g, ""));
                if (afterKinds <= beforeKinds &&
                    (!semantic || !afterText.includes(semantic))) {
                    failures.push("\u65B0\u589E\u201C".concat(assertion.label, "\u201D"));
                }
            }
            else if (isPageHeaderRequirement(assertion.label)) {
                var beforeHeaders = countPageHeaderStructures(beforeTarget);
                var afterHeaders = countPageHeaderStructures(afterTarget);
                if (afterHeaders <= beforeHeaders) {
                    failures.push("\u65B0\u589E\u201C".concat(assertion.label, "\u201D"));
                }
            }
            else {
                // 文件级源码验收核对稳定业务锚点，而不是把自然语言组件类型当成
                // 必须展示的文案。“BM订单缺陷率的卡片”只要求新增节点精确包含
                // “BM订单缺陷率”；这样既不会误杀正确卡片，也不会让 FBM 冒充 BM。
                var semanticLabel = (0, prototypeOperations_js_1.prototypeIntentSemanticAnchor)(assertion.label);
                var semanticAnchor_1 = compactVisibleText(semanticLabel);
                var beforeMatches = beforeValues.filter(function (value) { return value === semanticAnchor_1; }).length;
                var afterMatches = afterValues.filter(function (value) { return value === semanticAnchor_1; }).length;
                if (afterMatches <= beforeMatches) {
                    failures.push(semanticAnchor_1 !== label
                        ? "\u65B0\u589E\u7EC4\u4EF6\u7F3A\u5C11\u4E1A\u52A1\u6807\u9898\u201C".concat(semanticLabel, "\u201D")
                        : "\u65B0\u589E\u201C".concat(assertion.label, "\u201D"));
                }
            }
        }
    };
    for (var _i = 0, _a = (0, prototypeOperations_js_1.extractPrototypeIntentAssertions)(workspace.userIntent); _i < _a.length; _i++) {
        var assertion = _a[_i];
        _loop_4(assertion);
    }
    var columnLabels = [];
    var columnPattern = /第[一二三四五六七八九十两\d]+列(?:为|是|展示|显示)\s*[「『“"']?([^，。；;\n」』”"']{1,40})/g;
    for (var _b = 0, _c = workspace.userIntent.matchAll(columnPattern); _b < _c.length; _b++) {
        var match = _c[_b];
        var label = String(match[1] || "").trim();
        if (label && !columnLabels.includes(label))
            columnLabels.push(label);
    }
    if (columnLabels.length) {
        checkCount += columnLabels.length;
        var modalSource = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(afterTarget)
            .filter(function (surface) { return surface.kind === "modal"; })
            .map(function (surface) { return surface.html; })
            .join("\n");
        var expectedSource = /弹窗|对话框|弹层|浮层|模态框/.test(workspace.userIntent)
            ? modalSource
            : afterTarget;
        var expectedText = compactVisibleText(expectedSource);
        for (var _d = 0, columnLabels_1 = columnLabels; _d < columnLabels_1.length; _d++) {
            var label = columnLabels_1[_d];
            if (!expectedText.includes(compactVisibleText(label))) {
                failures.push("\u8868\u683C\u5217\u201C".concat(label, "\u201D"));
            }
        }
        if (!/<table\b/i.test(expectedSource))
            failures.push("弹窗内表格");
    }
    var rowMatch = workspace.userIntent.match(/(?:一共|共|合计)\s*([一二三四五六七八九十两\d]+)\s*行/);
    var rowCount = chineseCount((rowMatch === null || rowMatch === void 0 ? void 0 : rowMatch[1]) || "");
    if (rowCount != null && rowCount > 0) {
        checkCount += 1;
        var modalSource = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(afterTarget)
            .filter(function (surface) { return surface.kind === "modal"; })
            .map(function (surface) { return surface.html; })
            .join("\n");
        var expectedSource = /弹窗|对话框|弹层|浮层|模态框/.test(workspace.userIntent)
            ? modalSource
            : afterTarget;
        var actualRows = (expectedSource.match(/<tr\b/gi) || []).length;
        if (actualRows < rowCount)
            failures.push("\u8868\u683C\u81F3\u5C11 ".concat(rowCount, " \u884C"));
    }
    if (failures.length) {
        return "\u6E90\u7801\u9884\u89C8\u672A\u8986\u76D6\u660E\u786E\u8981\u6C42\uFF1A".concat(__spreadArray([], new Set(failures), true).join("、"));
    }
    if (digest(afterHtml) === digest(beforeHtml) && checkCount === 0) {
        return "Agent 的改动未进入授权页面或弹窗，正式原型没有发生变化";
    }
    return null;
}
function safeSegment(value, fallback) {
    var next = String(value || "")
        .trim()
        .replace(/[^A-Za-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 96);
    return next || fallback;
}
function atomicWrite(target, content) {
    node_fs_1.default.mkdirSync(node_path_1.default.dirname(target), { recursive: true });
    var temporary = "".concat(target, ".tmp-").concat(process.pid, "-").concat(Date.now());
    node_fs_1.default.writeFileSync(temporary, content, "utf8");
    node_fs_1.default.renameSync(temporary, target);
}
/**
 * 文件级源码编辑不能继续携带旧 artifact / prototype-operations 交付协议。
 * 同一 Prompt 出现两种互斥交付方式时，Hermes 会偶发只回复文字而不写文件。
 */
function normalizePrototypeSourceWorkspaceTask(task, opts) {
    // 调用方与 prepare 都会做一次规范化；先移除已有尾部契约，保证幂等，
    // 避免 TASK.md 重复两份交付规则干扰 Agent 判断。
    var source = String(task || "").replace(/\n*【文件级源码交付契约】[\s\S]*$/u, "");
    var kept = source
        .split(/\r?\n/)
        .filter(function (line) {
        return !/prototype-operations/i.test(line) &&
            !/(?:输出|返回|粘贴).{0,24}(?:prototype\s*)?artifact/i.test(line) &&
            !/markdown.{0,20}artifact/i.test(line) &&
            !/先用一两句中文说明.{0,30}artifact/i.test(line);
    })
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    return [
        kept,
        "",
        "【文件级源码交付契约】",
        (opts === null || opts === void 0 ? void 0 : opts.requirePrdUpdate)
            ? "- 本轮正式产物是当前工作目录中的 prototype.html 与 PRD.md；禁止只完成其中一份。"
            : "- 唯一正式产物是当前工作目录中的 prototype.html。",
        (opts === null || opts === void 0 ? void 0 : opts.requirePrdUpdate)
            ? "- 必须使用文件工具实际修改并重新读取 prototype.html 与 PRD.md；只回复文字视为未完成。"
            : "- 必须使用文件工具实际修改并重新读取 prototype.html；只回复文字视为未完成。",
        "- 最终回复只写执行摘要，不得在回复中交付任何源码或结构化操作。",
    ]
        .filter(Boolean)
        .join("\n");
}
function writeManifest(workspace, patch) {
    var current = {};
    try {
        current = JSON.parse(node_fs_1.default.readFileSync(workspace.manifestPath, "utf8"));
    }
    catch (_a) {
        // prepare writes the first manifest; keep this defensive for interrupted runs.
    }
    atomicWrite(workspace.manifestPath, "".concat(JSON.stringify(__assign(__assign({}, current), patch), null, 2), "\n"));
}
/** 新建 Web 页默认要有菜单和顶部栏。改已有页面、手机页不因此重画整页。 */
function defaultRequireWebPageChrome(input) {
    if (input.generationMode !== "free")
        return false;
    var brief = "".concat(input.task || "", "\n").concat(input.userIntent || "");
    if (/移动端|手机端|小程序/.test(brief))
        return false;
    if ((0, prototypePromptPolicy_js_1.hasSelectedVisualStyle)(brief) && /Web 独立业务页面采用左侧固定深色侧栏/.test(brief))
        return true;
    return input.allowMissingSurfaceCreation === true || !String(input.currentHtml || "").trim();
}
/**
 * Materialise an isolated, run-scoped source tree. The Agent may only edit
 * prototype.html in this directory; the canonical project source and SQLite row
 * remain untouched until the normal document transaction commits.
 */
function preparePrototypeSourceWorkspace(input) {
    var _a, _b;
    var projectId = safeSegment(input.projectId, "project");
    var runId = safeSegment(input.runId, "run-".concat(Date.now()));
    var root = node_path_1.default.join(input.workspaceRoot || config_js_1.PROJECTS_DIR, projectId, ".prototype-workspaces", runId);
    node_fs_1.default.mkdirSync(root, { recursive: true });
    var currentHtml = input.omitProjectDocuments ? "" : String(input.currentHtml || "");
    var allowedScopes = __spreadArray([], new Set((input.allowedScopes || []).map(String).map(function (s) { return s.trim(); }).filter(Boolean)), true);
    var explicitSurfaceIds = __spreadArray([], new Set((input.allowedSurfaceIds || [])
        .map(String)
        .map(function (id) { return id.trim(); })
        .filter(Boolean)), true);
    var allowedSurfaceIds = withOwnedPageSurfaces(currentHtml, explicitSurfaceIds);
    var workspace = {
        root: root,
        autonomousEdit: input.autonomousEdit === true,
        completeFileDelivery: input.completeFileDelivery === true,
        omitProjectDocuments: input.omitProjectDocuments === true,
        sourcePath: node_path_1.default.join(root, "prototype.html"),
        previewPath: node_path_1.default.join(root, "preview.html"),
        taskPath: node_path_1.default.join(root, "TASK.md"),
        prdPath: node_path_1.default.join(root, "PRD.md"),
        manifestPath: node_path_1.default.join(root, "workspace.json"),
        baseRevision: input.baseRevision,
        baseDigest: digest(currentHtml),
        baseHtml: currentHtml,
        basePrd: input.omitProjectDocuments ? "" : String(input.prd || "").trim(),
        generationMode: input.generationMode,
        hadBaseSource: Boolean(currentHtml.trim()),
        allowedScopes: allowedScopes,
        allowedSurfaceIds: allowedSurfaceIds,
        explicitSurfaceIds: explicitSurfaceIds,
        userIntent: String(input.userIntent || input.task || "").trim(),
        selectedVisualStyle: (0, prototypePromptPolicy_js_1.hasSelectedVisualStyle)(input.task, input.userIntent),
        requiredPageChrome: (_a = input.requirePageChrome) !== null && _a !== void 0 ? _a : defaultRequireWebPageChrome(input),
        hasImageReference: input.hasImageReference === true,
        confirmedPagePlan: input.confirmedPagePlan,
        inheritExistingPageStyle: input.inheritExistingPageStyle === true,
        editPlan: input.editPlan,
        allowFullPageReplacement: input.allowFullPageReplacement === true,
        allowMissingSurfaceCreation: input.allowMissingSurfaceCreation === true,
        requirePrdUpdate: input.requirePrdUpdate === true,
    };
    if (workspace.autonomousEdit) {
        workspace.editPlan = { references: [], presentationChanges: [] };
        workspace.allowedScopes = [];
        workspace.allowedSurfaceIds = [];
        workspace.explicitSurfaceIds = [];
        workspace.confirmedPagePlan = undefined;
    }
    if (workspace.completeFileDelivery && ((_b = workspace.editPlan) === null || _b === void 0 ? void 0 : _b.interactions)) {
        var authorizedIds = allowedSurfaceIds.length ? allowedSurfaceIds : (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(currentHtml).filter(function (surface) { return allowedScopes.includes(surface.scope || ''); }).map(function (surface) { return surface.id; }).filter(function (id) { return Boolean(id); });
        workspace.editPlan.interactions = (0, prototypeInteractionPlan_js_1.aiManagedInteractionPlan)(workspace.editPlan.interactions, authorizedIds);
    }
    var existingScopes = new Set((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(currentHtml).map(function (surface) { return String(surface.scope || "").replace(/\s+/g, "").replace(/(?:页面|页)$/u, ""); }));
    workspace.isolatedNewPage = !workspace.completeFileDelivery && workspace.allowMissingSurfaceCreation && workspace.generationMode === "free" && !allowedSurfaceIds.length && allowedScopes.length > 0 && allowedScopes.every(function (scope) { return !existingScopes.has(scope.replace(/\s+/g, "").replace(/(?:页面|页)$/u, "")); });
    // Give a new scope only its own workfile. The trusted full base remains in
    // memory for the final authorized merge, never as a model editing template.
    atomicWrite(workspace.sourcePath, workspace.isolatedNewPage ? "" : currentHtml);
    var normalizedTask = workspace.autonomousEdit ? (0, freeChatExecutionPolicy_js_1.freeChatExecutionTask)(workspace.userIntent, workspace.requirePrdUpdate ? 'both' : 'prototype_only', true) : normalizePrototypeSourceWorkspaceTask((0, prototypePromptCompaction_js_1.compactPrototypeSystemText)(input.task), {
        requirePrdUpdate: workspace.requirePrdUpdate,
    });
    if (!workspace.autonomousEdit)
        normalizedTask += '\n' + prototypeProgressiveDelivery_js_1.PROGRESSIVE_PROTOTYPE_DELIVERY;
    if (!workspace.autonomousEdit && workspace.completeFileDelivery && !workspace.omitProjectDocuments)
        normalizedTask += '\n【完整文件交付】prototype.html 是正式全文的隔离副本。保留范围外内容；新页面也必须追加到本文件，不得用独立片段替换已有全文。Host 不对比修改前后的 HTML/CSS/脚本范围，也不提取或重新合并源码；直接检查完整候选页面与实际按钮交互，通过后保存。允许完成授权目标必要的样式、入口、遮罩、关闭和返回逻辑；公共函数保留其他目标的旧行为，新增目标专用分支。最终交付完整 HTML 文件。';
    var taskWithReplacementAuthority = !workspace.autonomousEdit && workspace.allowFullPageReplacement
        ? "".concat(normalizedTask, "\n\n\u3010\u6388\u6743\u6574\u9875\u751F\u6210 \u2014 \u6700\u9AD8\u4F18\u5148\u7EA7\u3011\n- \u672C\u8F6E\u5141\u8BB8\u5B8C\u6574\u91CD\u505A\u6388\u6743\u9875\u9762\u7684\u5185\u90E8\u5185\u5BB9\uFF1B\u8FD9\u4E0D\u662F\u53EA\u6539\u4E00\u4E2A\u8282\u70B9\u7684\u5C0F\u4FEE\u3002\n- \u5FC5\u987B\u4FDD\u7559\u6388\u6743\u6839\u8868\u9762\u7684 id\u3001data-scope-id\u3001data-scope\u3001data-pm-platform \u4E0E\u6839 class\u3002\n- \u53EF\u4EE5\u66FF\u6362\u8BE5\u6839\u8282\u70B9\u5185\u90E8\u539F\u6709\u6B63\u6587\u548C\u6837\u5F0F\uFF1B\u5141\u8BB8\u521B\u5EFA\u5B8C\u6210\u672C\u9875\u65B0\u589E\u3001\u7F16\u8F91\u3001\u5BFC\u5165\u3001\u5220\u9664\u6240\u5FC5\u9700\u7684 modal/drawer \u4E0E\u906E\u7F69\uFF0Cdata-scope \u5FC5\u987B\u4E0E\u672C\u9875\u76F8\u540C\uFF0Cdata-parent-screen \u5FC5\u987B\u6307\u5411\u672C\u9875\u7A33\u5B9A id\uFF1B\u8FD9\u4E9B\u662F\u540C\u4E00\u4E1A\u52A1\u8303\u56F4\u7684\u5173\u8054\u8868\u9762\uFF0C\u4E0D\u662F\u65B0\u7684\u5F71\u54CD\u8303\u56F4\u3002\u7981\u6B62\u4FEE\u6539\u5DF2\u6709\u672A\u9009\u8868\u9762\uFF1B\u516C\u5171\u811A\u672C\u53EA\u5141\u8BB8\u672C\u76EE\u6807\u5FC5\u8981\u7684\u4E13\u7528\u5206\u652F\uFF0C\u5176\u4ED6\u884C\u4E3A\u4FDD\u6301\u4E0D\u53D8\u3002")
        : normalizedTask;
    atomicWrite(workspace.taskPath, "".concat(taskWithReplacementAuthority, "\n"));
    if (!workspace.omitProjectDocuments)
        atomicWrite(workspace.prdPath, "".concat(workspace.basePrd, "\n"));
    var manifest = {
        format: 1,
        projectId: input.projectId,
        runId: input.runId,
        baseRevision: input.baseRevision,
        baseDigest: workspace.baseDigest,
        executionPolicy: workspace.autonomousEdit ? 'ai-autonomous' : 'scoped',
        allowedScopes: workspace.allowedScopes,
        allowedSurfaceIds: workspace.allowedSurfaceIds,
        createdAt: new Date().toISOString(),
        status: "editing",
    };
    atomicWrite(workspace.manifestPath, "".concat(JSON.stringify(manifest, null, 2), "\n"));
    return workspace;
}
function prototypeWorkspaceSourceMap(workspace) {
    var _a;
    if (workspace.omitProjectDocuments)
        return "从空白 prototype.html 创建本轮确认的页面；业务依据为当前需求、确认答案和页面清单，样式按本轮所选 Skill。工作区不提供旧需求分析、PRD 或原型。";
    if (workspace.isolatedNewPage)
        return "\u65B0\u5EFA\u72EC\u7ACB\u8303\u56F4\uFF1A".concat(workspace.allowedScopes.join("、"), "\u3002prototype.html \u662F\u672C\u8303\u56F4\u72EC\u7ACB\u5DE5\u4F5C\u7A3F\uFF1B\u4E0D\u8981\u641C\u7D22\u3001\u8BFB\u53D6\u6216\u590D\u5236\u5176\u5B83\u8303\u56F4\u3002\u5148\u5199\u53EF\u5C55\u793A\u7684\u5B8C\u6574\u6587\u6863\u9AA8\u67B6\uFF0C\u518D\u9010\u6B65\u8865\u9F50 HTML/CSS/JS\uFF0C\u4FEE\u590D\u65F6\u53EA\u8BFB\u53D6\u5F53\u524D\u5019\u9009\u6D89\u53CA\u7684\u7247\u6BB5\u3002");
    var html = workspace.baseHtml;
    var lineAt = function (offset) { return html.slice(0, offset).split("\n").length; };
    var targets = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html).filter(function (surface) {
        return workspace.allowedSurfaceIds.includes(surface.id || "");
    });
    var rows = targets.flatMap(function (surface) {
        var _a;
        var summary = ["surface ".concat(surface.id, ": lines ").concat(lineAt(surface.start), "-").concat(lineAt(surface.start + surface.html.length))];
        for (var _i = 0, _b = surface.html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table\s*>/gi); _i < _b.length; _i++) {
            var table = _b[_i];
            var headers = __spreadArray([], table[0].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th\s*>/gi), true).map(function (item) { return item[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80); });
            var body = table[0].match(/<tbody\b([^>]*)>([\s\S]*?)<\/tbody\s*>/i);
            var id = ((_a = body === null || body === void 0 ? void 0 : body[1].match(/\bid\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "(anonymous)";
            var rowCount = body ? __spreadArray([], body[2].matchAll(/<tr\b/gi), true).length : 0;
            summary.push("table tbody=".concat(id, "; initial rows=").concat(rowCount, "; columns=").concat(headers.length, ": ").concat(headers.join(" | ")));
        }
        return summary;
    });
    var re = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;
    var match;
    while ((match = re.exec(html))) {
        var tag = match[0].slice(0, match[0].indexOf(">") + 1);
        var generated = (_a = tag.match(/\bdata-pm-generated\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        rows.push("script lines ".concat(lineAt(match.index), "-").concat(lineAt(match.index + match[0].length)).concat(generated ? "; generated=".concat(generated) : "", ": see dependency index"));
    }
    var index = (0, prototypeSourceIndex_js_1.buildPrototypeSourceIndex)(html, workspace.allowedSurfaceIds, workspace.allowedScopes, workspace.baseRevision);
    return "[Target and dependency index; full file remains available]\n" + index + "\n" + rows.slice(0, 80).join("\n");
}
function buildPrototypeSourceWorkspacePrompt(workspace) {
    var _a, _b, _c;
    if (workspace.autonomousEdit)
        return (0, freeChatExecutionPolicy_js_1.freeChatExecutionTask)(workspace.userIntent, workspace.requirePrdUpdate ? 'both' : 'prototype_only', true) + '\n【文件参考】TASK.md 为原始要求；prototype.html 为当前项目完整候选；PRD.md 为当前完整业务参考。';
    var ids = ((_a = workspace.explicitSurfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? workspace.explicitSurfaceIds : workspace.allowedSurfaceIds;
    var targets = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(workspace.baseHtml).filter(function (surface) { return surface.id && ids.includes(surface.id); });
    var creating = !workspace.hadBaseSource || workspace.allowFullPageReplacement || workspace.allowMissingSurfaceCreation;
    var mobile = targets.length > 0 && targets.every(function (surface) { return /data-pm-platform=["']mobile["']/.test(surface.html.slice(0, surface.html.indexOf('>'))); });
    var rules = (0, prototypePromptPolicy_js_1.buildPrototypeTaskRules)({ task: workspace.userIntent, prd: workspace.basePrd, interactionPlan: (_b = workspace.editPlan) === null || _b === void 0 ? void 0 : _b.interactions, targetKinds: targets.map(function (surface) { return surface.kind; }), targetLabels: targets.length ? targets.map(function (surface) { return surface.title || surface.scope || ''; }) : workspace.allowedScopes, selectedStyle: (_c = workspace.selectedVisualStyle) !== null && _c !== void 0 ? _c : (0, prototypePromptPolicy_js_1.hasSelectedVisualStyle)(workspace.userIntent), inheritStyle: workspace.inheritExistingPageStyle, hasImageReference: workspace.hasImageReference, creating: creating, pageChrome: workspace.requiredPageChrome, mobile: mobile || undefined });
    return [(0, prototypeEditPlan_js_1.prototypeEditPlanPrompt)(workspace.editPlan),
        "【原型源码工作区 — 最高优先级】",
        prototypeWorkspaceSourceMap(workspace), "\u3010\u6388\u6743\u8303\u56F4\u3011".concat(JSON.stringify({ scopes: workspace.allowedScopes, surfaceIds: workspace.allowedSurfaceIds, baseRevision: workspace.baseRevision }), "\u3002\u53EA\u5728\u8FD9\u4E9B\u8303\u56F4\u5185\u6267\u884C\u672C\u8F6E\u8981\u6C42\uFF0C\u4E0D\u65B0\u589E\u672A\u6388\u6743\u4E1A\u52A1\u3002"), rules,
        prototypeProgressiveDelivery_js_1.PROGRESSIVE_PROTOTYPE_DELIVERY,
        workspace.requirePrdUpdate
            ? "【文件交付】同时编辑 prototype.html 与 PRD.md，只改授权范围，PRD 按同名章节合并；其它章节保留。聊天只回执行摘要，不输出源码、artifact 或 operations，不声称数据库已保存。"
            : "【文件交付】直接编辑当前目录 prototype.html，聊天只回执行摘要；不输出源码、artifact 或 operations，不声称数据库已保存。",
        workspace.omitProjectDocuments
            ? "当前文件为空，先写完整文档骨架，再按真实阶段补齐 HTML/CSS/JS；不读取项目文档，不继承旧原型。完成后使用同一候选验收和保存流程。"
            : workspace.completeFileDelivery
                ? '【完整文件交付】直接编辑隔离文件，系统不会再拆分合并。保留未授权 DOM、样式和脚本；允许修改目标专用交互及必要公共函数分支，但必须保留其他目标行为。新页面追加到已有全文，保留全部旧页面。完成后返回摘要，不再返回片段。'
                : workspace.isolatedNewPage
                    ? "当前文件是本范围独立空白工作稿；写完整自包含 HTML/CSS/JS。其它范围由 Host 保留并合回，无需读取或复制。"
                    : workspace.hadBaseSource
                        ? workspace.allowFullPageReplacement
                            ? "可完整重做授权根表面内部，但保留根 id、data-scope-id、data-scope、data-pm-platform 与根 class；未授权源码保持不变。"
                            : "仅修改源码索引中被点名的根节点和必要局部依赖。沿用既有框架；不得重画整页、改写 openModal/closeModal 等公共函数或扩大授权。"
                        : "当前文件为空，写完整、独立、可在 iframe 中运行的 HTML 原型。",
        workspace.basePrd.trim() ? "【业务事实来源】必须读取 PRD.md 的授权范围全部章节；长文分段读到末尾，不能用样式示例或页面标题替代业务。" : "",
        workspace.hasImageReference ? "参考图是视觉结构、布局和层级依据；视觉修改必须同时写 CSS，使用 scope-local 样式，不把截图描述写成业务文案。" : "",
        workspace.generationMode === 'free' ? "本轮选中 AI 自由生成，不套系统组件骨架，按所选样式与本轮规则实现。" : "生成模式保持不变，新增组件按当前组件或原型库协议实现，每个字段必须是独立子元素。",
        workspace.omitProjectDocuments ? "" : prototypePromptPolicy_js_1.PROTOTYPE_EXECUTION_DISCIPLINE,
        "【提交前检查】真实源码不得以省略号或 same shell 替代整段，分页省略号除外。核对授权表面、字段、点击入口与脚本语法；已通过项不重复验证。",].filter(Boolean).join("\n");
}
/** 联合修改的 PRD 文件验收；章节隔离仍由 chat 提交阶段统一合并校验。 */
function validatePrototypeSourceWorkspacePrd(workspace) {
    if (!workspace.requirePrdUpdate) {
        return { ok: true, content: workspace.basePrd };
    }
    try {
        var content = node_fs_1.default.readFileSync(workspace.prdPath, "utf8").trim();
        if (!content)
            return { ok: false, reason: "Agent 没有写入 PRD.md" };
        if (content === workspace.basePrd) {
            return { ok: false, reason: "Agent 没有修改 PRD.md" };
        }
        return { ok: true, content: content };
    }
    catch (_a) {
        return { ok: false, reason: "无法读取 Agent 生成的 PRD.md" };
    }
}
/** 切换 Agent 前恢复正式底稿，防止后一个 Agent 接着修改前一轮半成品。 */
function resetPrototypeSourceWorkspace(workspace) {
    successfulWorkspaceValidation.delete(workspace);
    atomicWrite(workspace.sourcePath, workspace.baseHtml);
    if (!workspace.omitProjectDocuments)
        atomicWrite(workspace.prdPath, "".concat(workspace.basePrd, "\n"));
    try {
        node_fs_1.default.rmSync(workspace.previewPath, { force: true });
    }
    catch (_a) {
        // preview 可能尚未生成。
    }
    writeManifest(workspace, {
        status: "editing",
        failureReason: undefined,
        advisoryReasons: undefined,
        candidateDigest: undefined,
    });
}
/**
 * 非文件交付兜底：把同一 Agent 返回的 prototype artifact 暂存为候选源码。
 * 后续仍必须经过 validatePrototypeSourceWorkspace，不能绕过范围和预览验收。
 */
function stagePrototypeSourceWorkspaceCandidate(workspace, candidateHtml) {
    successfulWorkspaceValidation.delete(workspace);
    var candidate = String(candidateHtml || "").trim();
    if (!candidate)
        throw new Error("非文件路径未返回原型 HTML");
    atomicWrite(workspace.sourcePath, candidate);
    writeManifest(workspace, {
        status: "editing",
        failureReason: undefined,
        advisoryReasons: undefined,
        candidateDigest: undefined,
    });
}
/**
 * Agent 无关的唯一候选源码验收器。
 *
 * 文件型 Agent 直接提交 prototype.html；DeepSeek/结构化操作、系统组件和
 * 兼容 artifact 先转换成完整 HTML。交付协议可以不同，但最终都在这里执行
 * 同一套授权范围、结构、隔离预览、业务断言与安全合并。
 */
function validatePrototypeCandidate(workspace, candidateSource, options) {
    if (options === void 0) { options = {}; }
    return (0, prototypeReadCache_js_1.withPrototypeReadCache)(function () { return validatePrototypeCandidateUncached(workspace, candidateSource, options); });
}
function validatePrototypeCandidateUncached(workspace, candidateSource, options) {
    var _a;
    if (options === void 0) { options = {}; }
    var advisories = [];
    try {
        var raw = String(candidateSource || "");
        if (!raw.trim())
            throw new Error("Agent 没有写入 prototype.html");
        var baseHtml = options.baseHtml === undefined
            ? workspace.baseHtml
            : String(options.baseHtml || "");
        // Also cover workspaces created before the ownership fix; never infer this
        // extension from candidate-provided data-parent-screen attributes.
        workspace = __assign(__assign({}, workspace), { allowedSurfaceIds: withOwnedPageSurfaces(baseHtml, workspace.allowedSurfaceIds) });
        var baseDigest = digest(baseHtml);
        var hadBaseSource = Boolean(baseHtml.trim());
        var candidateDigest = digest(raw);
        if (hadBaseSource && (candidateDigest === baseDigest || digest((0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(raw)) === digest((0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(baseHtml)))) {
            throw new Error("Agent 没有修改 prototype.html，请根据本轮需求完成授权修改后重新交付");
        }
        if (/\bsame\s+shell\b|<(?:div|section|main|table)[^>]*>\s*(?:\.{3,}|…+)\s*<\//i.test(raw)) {
            throw new Error("prototype.html 仍包含伪代码或占位内容");
        }
        if (workspace.completeFileDelivery) {
            if (options.baseHtml !== undefined && digest(baseHtml) !== workspace.baseDigest)
                throw new Error('正式原型已变化，完整文件不能合并覆盖最新版本，请基于最新版本重试');
            // User-selected delivery policy: check the complete candidate and its
            // browser interactions, without enforcing a before/after DOM/CSS/JS scope diff.
            // Baseline digest and atomic commit revisions still prevent lost updates.
            if (!/<html\b/i.test(raw) || !/<body\b/i.test(raw) || !/<\/body\s*>/i.test(raw) || !/<\/html\s*>/i.test(raw))
                throw new Error('请交付包含 html 和 body 的完整 HTML 文件，不能只交付页面片段');
            raw = (0, prototypeNodeIdentity_js_1.stampPrototypeNodeIds)((0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(raw)).html;
            if (!(0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(raw))
                throw new Error('完整文件中没有可预览的 HTML 屏');
            var structure = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(raw, !workspace.autonomousEdit && workspace.allowedScopes.length ? workspace.allowedScopes : undefined, { allowMinimalContent: hadBaseSource, allowRepeatedTitles: true });
            if (structure)
                throw new Error(structure);
            var existingHandlers_1 = new Set((0, prototypeFinalInteractions_js_1.missingFinalPrototypeHandlers)(baseHtml));
            var missing = (0, prototypeFinalInteractions_js_1.missingFinalPrototypeHandlers)(raw).filter(function (name) { return !existingHandlers_1.has(name); });
            if (missing.length)
                throw new Error('完整文件缺少交互函数：' + missing.join('、'));
            var oldInline_1 = new Set((0, prototypeSafety_js_1.validatePrototypeInlineInteractions)(baseHtml));
            var inline = (0, prototypeSafety_js_1.validatePrototypeInlineInteractions)(raw).filter(function (reason) { return !oldInline_1.has(reason); });
            if (inline.length)
                throw new Error(inline.join('；'));
            var syntax = prototypeScriptSyntaxError(raw, { baseHtml: hadBaseSource ? baseHtml : undefined });
            if (syntax)
                throw new Error(syntax);
            var planError = (0, prototypeEditPlan_js_1.validatePrototypeEditPlan)(raw, workspace.editPlan, true, false);
            if (planError)
                throw new Error(planError);
            if (workspace.confirmedPagePlan)
                (0, prototypePagePlanAcceptance_js_1.validateConfirmedPrototypePages)(raw, workspace.confirmedPagePlan, { scopeOnly: true });
            // Host node identities are stamped before validation. Business markup,
            // CSS and scripts are not reformatted or reconstructed; seal these exact bytes.
            var html_1 = (0, prototypeAcceptedContent_js_1.sealPrototypeSource)(raw);
            (0, prototypePreviewAcceptance_js_1.buildAcceptancePreviews)(html_1, { preserveSource: true, validationMode: 'scope', editPlan: workspace.editPlan, scopes: workspace.allowedScopes, surfaceIds: workspace.allowedSurfaceIds });
            if (options.writePreview !== false)
                atomicWrite(workspace.previewPath, html_1);
            writeManifest(workspace, { status: 'validated', candidateDigest: digest(html_1), failureReason: '', advisoryReasons: [] });
            return { ok: true, html: html_1, digest: digest(html_1), previewPath: workspace.previewPath, advisories: [] };
        }
        raw = normalizeInitialPrototypeCandidate(workspace, baseHtml, raw);
        var html = (0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(raw);
        if (!(0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(html)) {
            throw new Error("prototype.html 中没有可预览的 HTML 屏");
        }
        // 补齐嵌在授权页内却漏写 data-scope 的 .modal/.drawer（DeepSeek 常见写法）
        html = stampAuthorizedOverlayScopes(html, workspace.allowedScopes, workspace.allowedSurfaceIds);
        var pageChromeError = requiredPrototypePageChromeError(workspace, html);
        if (pageChromeError)
            advisories.push(pageChromeError);
        var structureError = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(html, workspace.allowedScopes.length ? workspace.allowedScopes : undefined, { allowMinimalContent: hadBaseSource, allowRepeatedTitles: true });
        if (structureError)
            throw new Error(structureError);
        html = (0, prototypeSource_js_1.normalizePrototypeNodeIds)(html).html;
        // 像 Open Design 一样以统一源码为事实源：候选先抽取授权表面，再外科
        // 合回当前正式底稿。若页面由全局命名函数动态渲染，只额外合并能绑定
        // 到授权 DOM id 的函数改动；范围外改动不会进入预览或数据库。
        if (hadBaseSource &&
            (workspace.allowedScopes.length || workspace.allowedSurfaceIds.length)) {
            var base = (0, prototypeSource_js_1.normalizePrototypeNodeIds)(baseHtml).html;
            var deepBaseSurfaces_1 = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(base);
            var shallowBaseIds_1 = new Set((0, prototypeSafety_js_1.listPrototypeSurfaces)(base)
                .map(function (surface) { return surface.id; })
                .filter(Boolean));
            // 历史手建空白页可能被错误嵌套在其它 screen 内。整页生成通常按 scope
            // 合并并允许候选改写临时 id；但对这类“深层存在、顶层不可见”的旧页面，
            // 必须保留稳定 surface_id 才能定位正式目标，不能误报目标表面不存在。
            var hasNestedAllowedSurface = workspace.allowedSurfaceIds.some(function (id) {
                return deepBaseSurfaces_1.some(function (surface) { return surface.id === id; }) &&
                    !shallowBaseIds_1.has(id);
            });
            var candidateSurfaces_1 = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
            var hasStableTargets = workspace.allowedSurfaceIds.some(function (id) { return deepBaseSurfaces_1.some(function (surface) { return surface.id === id; }) && candidateSurfaces_1.some(function (surface) { return surface.id === id; }); });
            var effectiveSurfaceIds = workspace.allowFullPageReplacement && !hasNestedAllowedSurface && !hasStableTargets
                ? []
                : workspace.allowedSurfaceIds;
            var allowedIds_1 = new Set(effectiveSurfaceIds);
            var normalizeScope_1 = function (value) {
                return String(value || "")
                    .replace(/\s+/g, "")
                    .replace(/(?:页面|页)$/u, "")
                    .toLowerCase();
            };
            var allowedScopeKeys_1 = new Set(workspace.allowedScopes.map(function (scope) { return normalizeScope_1(scope); }));
            var matchingSurfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html).filter(function (surface) {
                return allowedIds_1.size > 0
                    ? Boolean(surface.id && allowedIds_1.has(surface.id)) || Boolean(workspace.allowMissingSurfaceCreation && allowedScopeKeys_1.has(normalizeScope_1(surface.scope)) && !deepBaseSurfaces_1.some(function (old) { return normalizeScope_1(old.scope) === normalizeScope_1(surface.scope); }))
                    : allowedScopeKeys_1.has(normalizeScope_1(surface.scope));
            });
            var targetSurfaces_1 = matchingSurfaces
                .sort(function (a, b) { return a.start - b.start; })
                .filter(function (surface, index, all) {
                return !all.slice(0, index).some(function (parent) {
                    return parent.start < surface.start &&
                        surface.start + surface.html.length <=
                            parent.start + parent.html.length;
                });
            });
            targetSurfaces_1 = attachNewBoundOverlaysToAuthorizedPages(base, html, targetSurfaces_1, allowedIds_1, workspace.allowedScopes);
            if (!targetSurfaces_1.length) {
                throw new Error(workspace.allowMissingSurfaceCreation
                    ? "\u65B0\u589E\u5F71\u54CD\u8303\u56F4\u300C".concat(workspace.allowedScopes.join('、'), "\u300D\u5C1A\u65E0\u539F\u578B\uFF0CAI \u672C\u8F6E\u672A\u8FD4\u56DE\u8BE5\u8303\u56F4\u7684\u65B0\u9875\u9762\uFF1B\u4E0D\u80FD\u7528\u5DF2\u6709\u9875\u9762\u5192\u5145\u65B0\u9875\u9762\u3002\u8BF7\u4E3A\u65B0\u8303\u56F4\u751F\u6210\u72EC\u7ACB screen\uFF0C\u4F7F\u7528\u65B0\u7684\u552F\u4E00 id \u548C\u51C6\u786E\u7684 data-scope\u3002")
                    : "Agent 修改稿中没有授权的目标页面或弹窗");
            }
            var targetFragment = (0, prototypeOverlayOwnership_js_1.carryPrototypeBackdrops)(html, targetSurfaces_1
                .map(function (surface) { return surface.html; })
                .join("\n"));
            var autofillInteractionError = explicitInputAutofillInteractionError(workspace, targetFragment, html);
            if (autofillInteractionError)
                advisories.push(autofillInteractionError);
            var visualStyleError = screenshotVisualStyleError(workspace, workspaceTargetSource(workspace, base), targetFragment, html);
            if (visualStyleError)
                advisories.push(visualStyleError);
            var canonical = (0, prototypeSafety_js_1.validateCanonicalPrototypeEdit)(base, targetFragment, workspace.allowedScopes, workspace.userIntent, {
                allowAuthorizedTargetChanges: true,
                editPlan: workspace.editPlan,
                allowFullPageReplacement: workspace.allowFullPageReplacement,
                allowMissingSurfaceCreation: workspace.allowMissingSurfaceCreation,
                targetSurfaceIds: effectiveSurfaceIds,
                optionalSurfaceIds: new Set(workspace.explicitSurfaceIds || []).size
                    ? effectiveSurfaceIds.filter(function (id) { return !(workspace.explicitSurfaceIds || []).includes(id); })
                    : [],
            });
            if (!canonical.ok) {
                throw new Error(canonical.reasons.slice(0, 3).join("；"));
            }
            var merged = (0, prototypeSafety_js_1.mergePrototypeByAllowedScopes)(base, 
            // sanitizePrototypeContent 会把 screen 内的 <style> 规范化到 head。
            // 只传 targetFragment 会让 DOM 被合回、CSS 却在预览/落库时丢失；
            // 但传完整候选又会扩大同级页面/弹窗的 DOM 范围。因此只附加全局
            // style 标签，样式仍由合并器绑定到授权 surface，DOM 仍严格限于目标。
            "".concat(__spreadArray([], html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/gi), true).map(function (match) { return match[0]; })
                .join("\n"), "\n").concat(targetFragment), workspace.allowedScopes, {
                allowFullPageReplacement: workspace.allowFullPageReplacement,
                allowMissingSurfaceCreation: workspace.allowMissingSurfaceCreation,
                replacementSurfaceIds: effectiveSurfaceIds,
                allowPageChromeAddition: true,
                targetSurfaceIds: effectiveSurfaceIds,
                allowMoreStyles: true,
                deferDomReferenceRepair: true,
            });
            if (!merged.ok) {
                throw new Error(merged.reason || "未能将授权源码合回正式底稿");
            }
            // 页面改动以 HTML 为准。已有页面不再按绘制函数验收或合并；只有全新页面才隔离它自带的脚本。
            var baseHasSelectedSurface = deepBaseSurfaces_1.some(function (surface) {
                return targetSurfaces_1.some(function (target) { return target.id && target.id === surface.id; });
            });
            var dynamicScript = workspace.allowMissingSurfaceCreation && !baseHasSelectedSurface
                ? (0, prototypeDynamicScript_js_1.mergeAuthorizedDynamicScripts)({
                    allowNewSurfaceScripts: true,
                    baseHtml: base,
                    candidateHtml: raw,
                    mergedHtml: merged.html,
                    authorizedSurfaceHtml: targetFragment,
                    authorizedBaseSurfaceHtml: "",
                    otherSurfaceHtml: deepBaseSurfaces_1.map(function (surface) { return surface.html; }).join("\n"),
                })
                : { html: merged.html, changed: false };
            html = (0, prototypeSource_js_1.normalizePrototypeNodeIds)((0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(base, dynamicScript.html).html).html;
            // Business field selection belongs to the agent. Host never invents fields after its self-check.
            var identityError = (0, prototypeEditPlan_js_1.validatePrototypeEditPlan)(html, workspace.editPlan, true, false);
            if (identityError)
                throw new Error(identityError);
            var safety = (0, prototypeSafety_js_1.validatePrototypeSafeUpdate)(base, html, {
                allowedScopes: workspace.allowedScopes,
                // The merge above already isolated every incoming style to a selected ID.
                allowMoreStyles: true,
                allowSurfaceRemovalWithinScopes: workspace.allowFullPageReplacement,
                allowLargeRemovalWithinScopes: effectiveSurfaceIds.length > 0 || (0, prototypeSafety_js_1.isPrototypeContentRemovalIntent)(workspace.userIntent),
            });
            if (!safety.ok)
                throw new Error(safety.reasons.slice(0, 3).join("；"));
            // 合并器将局部 CSS 提升到 head，DOM 不变并不等于没有修改。
            // 只认可通过作用域过滤、隔离并实际合入的 CSS；不能按整份候选差异放行。
            // 是否真正修改授权表面是可确定的源码事实，继续作为硬校验。
            // 中文字段/文案是否覆盖需求属于语义推断，只记录诊断，不能阻断回填。
            var triggerRepair = (0, prototypeDialogTrigger_js_1.ensureRequestedDialogTrigger)(html, workspace.userIntent, workspace.allowedSurfaceIds, workspace.allowedScopes);
            html = triggerRepair.html;
            var beforeTarget = workspaceTargetSource(workspace, base);
            var afterTarget = workspaceTargetSource(workspace, html);
            var interactionError = (0, prototypeInteractionSafety_js_1.validateChangedPrototypeContainerWrites)(beforeTarget, afterTarget, html);
            if (interactionError)
                throw new Error(interactionError);
            if (digest(beforeTarget) === digest(afterTarget) && !merged.scopedStylesChanged && !triggerRepair.changed && !dynamicScript.changed) {
                throw new Error("Agent 的改动未进入授权页面或弹窗，正式原型没有发生变化");
            }
            var intentError = validateWorkspaceIntentOutcome(__assign(__assign({}, workspace), { baseHtml: baseHtml, baseDigest: baseDigest, hadBaseSource: hadBaseSource }), base, html);
            if (intentError)
                advisories.push(intentError);
        }
        // Retire legacy auto-dialog prefixes after the complete authored targets
        // are available, so partial delivery cannot manufacture a second action.
        html = (0, prototypeAutoActionRepair_js_1.repairDuplicateAutoActionBindings)(html);
        // The same repair also applies to full-document agents without scoped targets.
        var interactionRepair = (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(baseHtml, html);
        html = interactionRepair.html;
        if (interactionRepair.remainingReasons.length)
            throw new Error(interactionRepair.remainingReasons.slice(0, 3).join("；"));
        var interactionTargetsError = missingPrototypeInteractionTargets(workspaceTargetSource(workspace, baseHtml), workspaceTargetSource(workspace, html), html, workspace.allowMissingSurfaceCreation || workspace.allowFullPageReplacement || !hadBaseSource);
        if (interactionTargetsError)
            throw new Error(interactionTargetsError);
        // A scoped candidate can omit the unchanged shared script. Validate only
        // after authorized HTML has been merged with the current formal document:
        // checking the fragment rejects valid edits; checking the raw full candidate
        // could instead accept scripts that the scope merge intentionally discards.
        html = (0, prototypeSafety_js_1.repairMissingPrototypeSurfaceHandlers)(baseHtml, html);
        var interactionPlanError = (0, prototypeInteractionPlan_js_1.validateInteractionPlan)(html, (_a = workspace.editPlan) === null || _a === void 0 ? void 0 : _a.interactions, { deferControlResolution: true });
        if (interactionPlanError)
            throw new Error(interactionPlanError);
        var existingMissingHandlers_1 = new Set((0, prototypeFinalInteractions_js_1.missingFinalPrototypeHandlers)(baseHtml));
        var missingHandlers = (0, prototypeFinalInteractions_js_1.missingFinalPrototypeHandlers)(html, workspaceTargetSource(workspace, html))
            .filter(function (name) { return !existingMissingHandlers_1.has(name); });
        if (missingHandlers.length)
            throw new Error("\u6700\u7EC8\u4EA4\u4E92\u9A8C\u6536\u5931\u8D25\uFF1A\u7F3A\u5C11\u51FD\u6570 ".concat(missingHandlers.join("、"), " \u7684\u5B9E\u73B0\u3002\u8BF7\u4FDD\u7559\u5DF2\u5B8C\u6210\u6539\u52A8\u5E76\u8865\u5168\u4EA4\u4E92\u540E\u91CD\u65B0\u9A8C\u6536"));
        var existingMissingScripts_1 = new Set((0, prototypeSafety_js_1.validatePrototypeInlineInteractions)(baseHtml));
        var missingScripts = (0, prototypeSafety_js_1.validatePrototypeInlineInteractions)(html).filter(function (reason) { return !existingMissingScripts_1.has(reason); });
        if (missingScripts.length)
            throw new Error(missingScripts.slice(0, 3).join("；"));
        // 合并会带回底稿里旧脚本；先尽量自愈，再按「当前影响范围」做语法验收，
        // 其它旧页的坏脚本不拦本次保存。
        html = (0, prototypeScriptQuoteRepair_js_1.repairPrototypeScriptNestedQuotes)(html);
        var syntaxError = prototypeScriptSyntaxError(html, {
            allowedScopes: workspace.allowedScopes,
            allowedSurfaceIds: workspace.allowedSurfaceIds,
            baseHtml: hadBaseSource ? baseHtml : undefined,
        });
        if (syntaxError)
            throw new Error(syntaxError);
        var mobileError = (0, prototypeMobileAcceptance_js_1.validateMobilePrototypeAcceptance)(html, {
            beforeHtml: baseHtml,
            allowedSurfaceIds: workspace.allowedSurfaceIds,
            allowedScopes: workspace.allowedScopes,
            userIntent: workspace.userIntent,
        });
        if (mobileError)
            advisories.push(mobileError);
        html = (0, prototypeSource_js_1.normalizePrototypeNodeIds)((0, prototypeStyleMapping_js_1.annotatePrototypeStyleComponents)(html, { surfaceIds: workspace.allowedSurfaceIds, scopes: workspace.allowedScopes })).html;
        if (workspace.confirmedPagePlan) {
            (0, prototypePagePlanAcceptance_js_1.validateConfirmedPrototypePages)(html, workspace.confirmedPagePlan, { scopeOnly: true });
            try {
                (0, prototypePagePlanAcceptance_js_1.validateConfirmedPrototypePages)(html, workspace.confirmedPagePlan);
            }
            catch (error) {
                advisories.push(error instanceof Error ? error.message : String(error));
            }
        }
        (0, prototypePreviewAcceptance_js_1.buildAcceptancePreviews)(html, { validationMode: "scope", editPlan: workspace.editPlan, scopes: workspace.allowedScopes, surfaceIds: workspace.allowedSurfaceIds });
        if (options.writePreview !== false) {
            atomicWrite(workspace.previewPath, html);
        }
        writeManifest(workspace, {
            status: "validated",
            candidateDigest: digest(html),
            failureReason: "",
            advisoryReasons: advisories,
        });
        return {
            ok: true,
            html: html,
            digest: digest(html),
            previewPath: workspace.previewPath,
            advisories: advisories,
        };
    }
    catch (error) {
        var reason = error instanceof Error ? error.message : String(error);
        writeManifest(workspace, { status: "rejected", failureReason: reason });
        return { ok: false, reason: reason };
    }
}
var successfulWorkspaceValidation = new WeakMap();
/** Compile/sanitise the edited source into preview.html without touching formal data. */
function validatePrototypeSourceWorkspace(workspace) {
    try {
        var raw = node_fs_1.default.readFileSync(workspace.sourcePath, "utf8");
        var policy = JSON.stringify([workspace.autonomousEdit, workspace.completeFileDelivery, workspace.editPlan, workspace.baseHtml, workspace.baseDigest, workspace.baseRevision, workspace.allowedScopes, workspace.allowedSurfaceIds, workspace.userIntent, workspace.hasImageReference, workspace.requiredPageChrome, workspace.confirmedPagePlan, workspace.isolatedNewPage, workspace.allowFullPageReplacement, workspace.allowMissingSurfaceCreation, workspace.requirePrdUpdate, workspace.previewPath, workspace.manifestPath]);
        var cached = successfulWorkspaceValidation.get(workspace);
        if (cached && cached.source === raw && cached.policy === policy && node_fs_1.default.existsSync(workspace.previewPath) && node_fs_1.default.existsSync(workspace.manifestPath))
            return __assign({}, cached.result);
        var result = validatePrototypeCandidate(workspace, raw);
        if (result.ok && result.html !== raw) {
            atomicWrite(workspace.sourcePath, result.html);
        }
        if (result.ok)
            successfulWorkspaceValidation.set(workspace, { source: result.html, policy: policy, result: __assign({}, result) });
        else
            successfulWorkspaceValidation.delete(workspace);
        return result;
    }
    catch (error) {
        var reason = error instanceof Error ? error.message : String(error);
        writeManifest(workspace, { status: "rejected", failureReason: reason });
        return { ok: false, reason: reason };
    }
}
function agentSupportsPrototypeSourceWorkspace(agent) {
    if (process.env.PM_MOBILE_AI_EXECUTOR === '1')
        return false;
    return (0, apiProviders_js_1.isApiProvider)(agent) || agent === "harness" || agent === "codex" || agent === "hermes" || agent === "cursor" || agent === "openclaw";
}
/**
 * 文件型 Agent 已正常结束、但完全没有触碰 prototype.html 时，重复启动同一
 * 文件任务通常只会再次得到相同结果。已有正式表面可以安全切到结构化节点
 * 操作；首次创建没有可定位目标，仍必须留在文件/完整 HTML 路径。
 */
function shouldFallbackPrototypeWorkspaceToOperations(input) {
    var _a;
    return Boolean(((_a = input.workspace) === null || _a === void 0 ? void 0 : _a.hadBaseSource) &&
        !input.workspace.allowFullPageReplacement &&
        input.targetCount > 0 &&
        /Agent\s*没有修改\s*prototype\.html/u.test(String(input.failureReason || "")));
}
// Existing authorized surfaces use local operations regardless of scripts,
// screenshots, description length or a simultaneous PRD update.
function preferPrototypeOperationsForLocalEdit(input) {
    if (!input.prototypeOnly || input.allowFullPageReplacement || !input.html.trim())
        return false;
    var targets = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(input.html).filter(function (surface) {
        return input.surfaceIds.length ? input.surfaceIds.includes(surface.id || "") :
            input.scopes.includes(surface.scope || "");
    });
    return targets.length > 0;
}
/** Existing pages are edited locally; only creation and explicit redraw need full HTML. */
function deliverPrototypeAsFullHtml(input) {
    return !input.usesSourceWorkspace && (!input.hasExistingPrototype || input.redrawRequested);
}
function shouldRequireStructuredPrototypeOperations(input) {
    return input.targetCount > 0 && !input.usesSourceWorkspace && !input.fullHtmlArtifact;
}
