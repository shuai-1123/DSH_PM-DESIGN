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
exports.applyNavigationLabelEditsToBindings = applyNavigationLabelEditsToBindings;
exports.normalizeBindings = normalizeBindings;
exports.normalizeNavOrder = normalizeNavOrder;
exports.canonicalizeNavOrder = canonicalizeNavOrder;
exports.parseBindingsJson = parseBindingsJson;
exports.serializeBindingsJson = serializeBindingsJson;
exports.repairBindingsAgainstPrototype = repairBindingsAgainstPrototype;
exports.mergeNavOrderPreferExisting = mergeNavOrderPreferExisting;
exports.mergeCompiledBindingsPreferStableIds = mergeCompiledBindingsPreferStableIds;
exports.reorderNavOrderFromPrd = reorderNavOrderFromPrd;
exports.isAiOwnedPrototypeSurface = isAiOwnedPrototypeSurface;
exports.generatedPageIdentityContext = generatedPageIdentityContext;
exports.bindGeneratedPrototypeToCurrentPage = bindGeneratedPrototypeToCurrentPage;
exports.syncScopeBindingsFromPrototype = syncScopeBindingsFromPrototype;
exports.stampPrdScopeIds = stampPrdScopeIds;
exports.stampPrototypeScopeIds = stampPrototypeScopeIds;
exports.ensureConfirmedProjectScopeBindings = ensureConfirmedProjectScopeBindings;
exports.confirmPrototypeDirectory = confirmPrototypeDirectory;
exports.registerRequestedScopeBindings = registerRequestedScopeBindings;
var board_js_1 = require("../../shared/board.js");
var prdMerge_js_1 = require("./prdMerge.js");
/** 项目级：影响范围 ↔ PRD ↔ 原型 手动绑定 */
var impactScope_ts_1 = require("../../web/src/impactScope.ts");
var studioPages_ts_1 = require("../../web/src/studioPages.ts");
var node_crypto_1 = require("node:crypto");
var impactScopes_js_1 = require("./impactScopes.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
/**
 * 将已经在正式 HTML 中成功执行的导航改名同步到搭建器元数据。
 *
 * 系统组件页预览会用 bindings.blocks 重绘侧栏；若只改 HTML、不改 bindings，
 * 旧菜单会覆盖新源码，形成“数据库已保存、页面看起来没改”的假成功。
 * 这里只处理本轮授权 surface 下、标题精确命中的 menu block，不做模糊匹配。
 */
function applyNavigationLabelEditsToBindings(bindings, edits, targetSurfaceIds) {
    var targets = new Set(targetSurfaceIds.map(function (id) { return String(id || "").trim(); }).filter(Boolean));
    var normalizedEdits = edits
        .map(function (edit) { return ({
        from: String(edit.from || "").trim(),
        to: String(edit.to || "").trim(),
    }); })
        .filter(function (edit) { return edit.from && edit.to && edit.from !== edit.to; });
    if (!targets.size || !normalizedEdits.length) {
        return { bindings: bindings, changed: false, applied: [] };
    }
    var changed = false;
    var applied = [];
    var next = bindings.map(function (binding) {
        if (!targets.has(String(binding.surfaceId || "").trim()))
            return binding;
        var bindingChanged = false;
        var blocks = (binding.blocks || []).map(function (block) {
            if (!block || typeof block !== "object")
                return block;
            var item = block;
            if (item.type !== "menu")
                return block;
            var title = String(item.title || "").trim();
            var edit = normalizedEdits.find(function (candidate) { return candidate.from === title; });
            if (!edit)
                return block;
            bindingChanged = true;
            changed = true;
            if (!applied.some(function (hit) { return hit.from === edit.from && hit.to === edit.to; })) {
                applied.push(edit);
            }
            return __assign(__assign({}, item), { title: edit.to });
        });
        return bindingChanged ? __assign(__assign({}, binding), { blocks: blocks }) : binding;
    });
    return { bindings: next, changed: changed, applied: applied };
}
function isSurfaceKind(v) {
    return v === "screen" || v === "modal" || v === "drawer";
}
function normalizeBindings(raw) {
    if (!Array.isArray(raw))
        return [];
    var out = [];
    var seen = new Set();
    for (var _i = 0, raw_1 = raw; _i < raw_1.length; _i++) {
        var item = raw_1[_i];
        if (!item || typeof item !== "object")
            continue;
        var o = item;
        var scopeId = String(o.scopeId || "").trim();
        var title = String(o.title || "").trim();
        if (!scopeId || !title)
            continue;
        if (seen.has(scopeId))
            continue;
        seen.add(scopeId);
        var source = o.source === "manual" || o.source === "requirements"
            ? o.source
            : undefined;
        var pageKind = (0, studioPages_ts_1.isStudioPageKind)(o.pageKind) ? o.pageKind : null;
        // Older running servers preserved the payload but erased the new page kind.
        if (!pageKind && /^page-manual-board-/.test(scopeId) && typeof o.pageContent === 'string') {
            try {
                (0, board_js_1.parseBoard)(o.pageContent);
                pageKind = 'board';
            }
            catch ( /* Never infer a board from an unrelated or invalid payload. */_a) { /* Never infer a board from an unrelated or invalid payload. */ }
        }
        out.push(__assign(__assign({ scopeId: scopeId, title: title }, (o.directoryConfirmed === true ? { directoryConfirmed: true } : {})), { prdTitle: o.prdTitle == null || o.prdTitle === ""
                ? null
                : String(o.prdTitle).trim(), surfaceKind: isSurfaceKind(o.surfaceKind) ? o.surfaceKind : null, surfaceId: o.surfaceId == null || o.surfaceId === ""
                ? null
                : String(o.surfaceId).trim(), manual: Boolean(o.manual) || source === "manual", source: source, parentScreenId: o.parentScreenId == null || o.parentScreenId === ""
                ? null
                : String(o.parentScreenId).trim(), blocks: Array.isArray(o.blocks) ? o.blocks : undefined, brief: o.brief == null || o.brief === ""
                ? null
                : String(o.brief).trim(), platform: o.platform === "web" || o.platform === "mobile" ? o.platform : null, prototypeMode: o.prototypeMode === "ai" || o.prototypeMode === "manual"
                ? o.prototypeMode
                : null, pageKind: pageKind, pageContent: typeof o.pageContent === "string" ? o.pageContent : null, assetKey: o.assetKey == null || String(o.assetKey).trim() === ""
                ? null
                : String(o.assetKey).trim() }));
    }
    return out;
}
/** 规范化目录顺序：去空、去重，保持首次出现顺序 */
function normalizeNavOrder(raw) {
    if (!Array.isArray(raw))
        return [];
    var out = [];
    var seen = new Set();
    for (var _i = 0, raw_2 = raw; _i < raw_2.length; _i++) {
        var item = raw_2[_i];
        var id = String(item || "").trim();
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        out.push(id);
    }
    return out;
}
/**
 * 将旧版按原型表面生成的目录 id 迁移到稳定 scope_id。
 *
 * 旧版本曾把 `screen-${surfaceId}` / `modal-${surfaceId}` 直接写进
 * navOrder，而 bindings 已经使用 `scope-${hash}`。两套 id 同时存在时，
 * 前端按精确 scope_id 排序会把旧条目当成不存在，表现为拖拽顺序失效。
 * 这里只允许唯一表面或唯一标题匹配；多解直接丢弃旧 id，再按绑定顺序补齐，
 * 不做模糊的第一项回退。
 */
function canonicalizeNavOrder(bindings, raw) {
    var normalizedBindings = normalizeBindings(bindings);
    var bindingIds = normalizedBindings.map(function (binding) { return binding.scopeId; });
    var idSet = new Set(bindingIds);
    var out = [];
    var seen = new Set();
    var resolveLegacyId = function (rawId) {
        var id = String(rawId || "").trim();
        if (!id)
            return null;
        if (idSet.has(id))
            return id;
        var surfaceMatch = id.match(/^(?:screen|modal|drawer)-(.+)$/i);
        if (surfaceMatch) {
            var surfaceId_1 = surfaceMatch[1];
            var matches = normalizedBindings.filter(function (binding) { return String(binding.surfaceId || "").trim() === surfaceId_1; });
            if (matches.length === 1)
                return matches[0].scopeId;
        }
        var manualMatch = id.match(/^manual-(.+)$/i);
        if (manualMatch) {
            var surfaceId_2 = manualMatch[1];
            var matches = normalizedBindings.filter(function (binding) { return String(binding.surfaceId || "").trim() === surfaceId_2; });
            if (matches.length === 1)
                return matches[0].scopeId;
        }
        // 旧的 prd-impact-* / scope-title-* id 只允许唯一标题匹配。
        var titleCandidate = id
            .replace(/^(?:prd-impact|scope-title|impact)-/i, "")
            .trim();
        if (titleCandidate) {
            var key_1 = scopeTitleKey(titleCandidate);
            var matches = normalizedBindings.filter(function (binding) {
                return scopeTitleKey(binding.title) === key_1 ||
                    scopeTitleKey(String(binding.prdTitle || "")) === key_1;
            });
            if (matches.length === 1)
                return matches[0].scopeId;
        }
        return null;
    };
    for (var _i = 0, _a = normalizeNavOrder(raw); _i < _a.length; _i++) {
        var rawId = _a[_i];
        var resolved = resolveLegacyId(rawId);
        if (!resolved || seen.has(resolved))
            continue;
        seen.add(resolved);
        out.push(resolved);
    }
    for (var _b = 0, bindingIds_1 = bindingIds; _b < bindingIds_1.length; _b++) {
        var bindingId = bindingIds_1[_b];
        if (seen.has(bindingId))
            continue;
        seen.add(bindingId);
        out.push(bindingId);
    }
    return out;
}
/**
 * 兼容旧数据：bindings_json 曾是纯数组；
 * 新格式为 `{ bindings, navOrder }`。
 */
function parseBindingsJson(raw) {
    var parsed = raw;
    if (typeof raw === "string") {
        try {
            parsed = JSON.parse(raw || "[]");
        }
        catch (_a) {
            parsed = [];
        }
    }
    if (Array.isArray(parsed)) {
        var bindings = normalizeBindings(parsed);
        return { bindings: bindings, navOrder: canonicalizeNavOrder(bindings, []) };
    }
    if (parsed && typeof parsed === "object") {
        var o = parsed;
        var bindings = normalizeBindings(o.bindings);
        return {
            bindings: bindings,
            navOrder: canonicalizeNavOrder(bindings, o.navOrder),
        };
    }
    return { bindings: [], navOrder: [] };
}
function serializeBindingsJson(bindings, navOrder) {
    var normalizedBindings = normalizeBindings(bindings);
    return JSON.stringify({
        bindings: normalizedBindings,
        navOrder: canonicalizeNavOrder(normalizedBindings, navOrder),
    });
}
/**
 * 插件回填 / 分享前：把误绑到详情弹窗的整页范围纠正回一级 screen。
 */
function repairBindingsAgainstPrototype(prototypeHtml, bindings, navOrder) {
    var _a, _b, _c, _d;
    if (navOrder === void 0) { navOrder = []; }
    var repairedTitles = [];
    var _e = (0, impactScope_ts_1.repairScreenScopeBindings)(String(prototypeHtml || ""), normalizeBindings(bindings)), next = _e.bindings, changed = _e.changed;
    if (changed) {
        for (var i = 0; i < bindings.length; i += 1) {
            var before = String(((_a = bindings[i]) === null || _a === void 0 ? void 0 : _a.surfaceId) || "").trim();
            var after = String(((_b = next[i]) === null || _b === void 0 ? void 0 : _b.surfaceId) || "").trim();
            if (before && after && before !== after) {
                repairedTitles.push(String(((_c = next[i]) === null || _c === void 0 ? void 0 : _c.title) || ((_d = next[i]) === null || _d === void 0 ? void 0 : _d.scopeId) || after));
            }
        }
    }
    return {
        bindings: next,
        navOrder: canonicalizeNavOrder(next, navOrder),
        changed: changed,
        repaired: repairedTitles,
    };
}
/**
 * 合并目录顺序：优先保留用户已拖拽的 prevNav；
 * 新生成的 id 追加末尾；去掉已不存在的 id。
 * 禁止用「本次编译顺序」整表覆盖用户顺序。
 */
function mergeNavOrderPreferExisting(prevNav, bindingIds, compiledNav) {
    var ids = normalizeNavOrder(bindingIds);
    var idSet = new Set(ids);
    var prev = normalizeNavOrder(prevNav).filter(function (id) { return idSet.has(id); });
    if (prev.length) {
        var kept = new Set(prev);
        for (var _i = 0, _a = normalizeNavOrder(compiledNav); _i < _a.length; _i++) {
            var id = _a[_i];
            if (idSet.has(id) && !kept.has(id)) {
                prev.push(id);
                kept.add(id);
            }
        }
        for (var _b = 0, ids_1 = ids; _b < ids_1.length; _b++) {
            var id = ids_1[_b];
            if (!kept.has(id)) {
                prev.push(id);
                kept.add(id);
            }
        }
        return prev;
    }
    // 尚无用户顺序：优先用本次编译顺序，再补全缺失 id
    var fromCompiled = normalizeNavOrder(compiledNav).filter(function (id) {
        return idSet.has(id);
    });
    if (fromCompiled.length) {
        var kept = new Set(fromCompiled);
        for (var _c = 0, ids_2 = ids; _c < ids_2.length; _c++) {
            var id = ids_2[_c];
            if (!kept.has(id))
                fromCompiled.push(id);
        }
        return fromCompiled;
    }
    return ids;
}
/** 将系统组件编译器生成的 screen-* 绑定合并回已有稳定 scope_id。 */
function mergeCompiledBindingsPreferStableIds(previous, compiled) {
    var _a, _b;
    if (previous.some(function (binding) { return binding.directoryConfirmed; }))
        return normalizeBindings(previous);
    var byId = new Map(normalizeBindings(previous).map(function (b) { return [b.scopeId, b]; }));
    var existing = __spreadArray([], byId.values(), true);
    var _loop_1 = function (incoming) {
        var sameSurface = incoming.surfaceId
            ? existing.filter(function (binding) {
                return binding.surfaceId === incoming.surfaceId &&
                    (binding.surfaceKind || "screen") ===
                        (incoming.surfaceKind || "screen");
            })
            : [];
        var sameTitle = existing.filter(function (binding) {
            return !(0, studioPages_ts_1.isStudioDocumentPage)(binding) &&
                (scopeTitleKey(binding.title) === scopeTitleKey(incoming.title) ||
                    scopeTitleKey(String(binding.prdTitle || "")) ===
                        scopeTitleKey(String(incoming.prdTitle || incoming.title)));
        });
        var match = byId.get(incoming.scopeId) || (sameSurface.length === 1
            ? sameSurface[0]
            : sameSurface.length === 0 && sameTitle.length === 1
                ? sameTitle[0]
                : undefined);
        // 已有目录后，AI 编译结果只能续绑；新增范围由显式新增接口负责。
        if (!match && previous.length)
            return "continue";
        var scopeId = (match === null || match === void 0 ? void 0 : match.scopeId) || incoming.scopeId;
        byId.set(scopeId, __assign(__assign({}, incoming), { platform: (match === null || match === void 0 ? void 0 : match.platform) || incoming.platform, scopeId: scopeId, manual: (_a = match === null || match === void 0 ? void 0 : match.manual) !== null && _a !== void 0 ? _a : incoming.manual, source: (match === null || match === void 0 ? void 0 : match.source) || incoming.source, blocks: ((_b = incoming.blocks) === null || _b === void 0 ? void 0 : _b.length) ? incoming.blocks : match === null || match === void 0 ? void 0 : match.blocks, prototypeMode: incoming.prototypeMode || (match === null || match === void 0 ? void 0 : match.prototypeMode) || null }));
    };
    for (var _i = 0, _c = normalizeBindings(compiled); _i < _c.length; _i++) {
        var incoming = _c[_i];
        _loop_1(incoming);
    }
    return normalizeBindings(__spreadArray([], byId.values(), true));
}
/** PRD 只初始化尚无顺序的目录；普通文档保存不得覆盖已固化的用户顺序。 */
function reorderNavOrderFromPrd(prd, bindings, currentNav) {
    var bindingIdSet = new Set(bindings.map(function (binding) { return binding.scopeId; }));
    if (normalizeNavOrder(currentNav).some(function (id) { return bindingIdSet.has(id); })) {
        // Reordering is an explicit /scope-bindings/reorder operation. PRD text,
        // including a stale impact-module table, is not a new ordering request.
        return canonicalizeNavOrder(bindings, currentNav);
    }
    var titles = (0, impactScopes_js_1.parseImpactScopeTitles)(prd, {});
    // 无“影响范围”章节的手写 PRD，以页面级标题作为首次顺序来源。
    // 一旦章节存在但结构为空，保持现有顺序，交给严格校验/联动设置处理，
    // 不能把任意小标题静默提升为影响范围。
    var titleFallback = !(0, impactScope_ts_1.hasPrdImpactScopeSection)(prd)
        ? (0, impactScope_ts_1.parsePrdPageScopes)(prd).map(function (page) { return page.title; })
        : [];
    var orderedTitles = titles.length >= 2 ? titles : titleFallback;
    var bindingIds = bindings.map(function (binding) { return binding.scopeId; });
    if (orderedTitles.length < 2) {
        return mergeNavOrderPreferExisting(currentNav, bindingIds);
    }
    var compiled = [];
    var _loop_2 = function (title) {
        var key = scopeTitleKey(title);
        var matches = bindings.filter(function (binding) {
            return scopeTitleKey(binding.title) === key ||
                scopeTitleKey(String(binding.prdTitle || "")) === key;
        });
        if (matches.length !== 1) {
            return { value: mergeNavOrderPreferExisting(currentNav, bindingIds) };
        }
        compiled.push(matches[0].scopeId);
    };
    for (var _i = 0, orderedTitles_1 = orderedTitles; _i < orderedTitles_1.length; _i++) {
        var title = orderedTitles_1[_i];
        var state_1 = _loop_2(title);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    var compiledSet = new Set(compiled);
    var rest = bindingIds.filter(function (id) { return !compiledSet.has(id); });
    return normalizeNavOrder(__spreadArray(__spreadArray([], compiled, true), rest, true));
}
function scopeTitleKey(value) {
    return String(value || "")
        .replace(/[#*_`\s]/g, "")
        .replace(/^[一二三四五六七八九十百零\d]+[、,.．]\s*/, "")
        .replace(/(?:主页|页面|页)$/u, "")
        .toLowerCase();
}
function stableScopeId(title) {
    return "scope-".concat((0, node_crypto_1.createHash)("sha1").update(title.trim()).digest("hex").slice(0, 12));
}
/** AI 整页接管后，系统组件 blocks 不再拥有该表面。 */
function isAiOwnedPrototypeSurface(prototypeHtml, surfaceId) {
    var _a;
    var id = String(surfaceId || "").trim();
    if (!id)
        return false;
    var escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var open = (_a = String(prototypeHtml || "").match(new RegExp("<(?:section|div)\\b(?=[^>]*\\bid=[\"']".concat(escaped, "[\"'])[^>]*>"), "i"))) === null || _a === void 0 ? void 0 : _a[0];
    return Boolean(open && /\bdata-pm-ai-page\s*=\s*["']?1["']?/i.test(open));
}
/** 读取章节上的持久 ID；标题改名时，只要标记保留就继续复用原 ID。 */
function readPrdScopeMarkers(prd) {
    var markers = new Map();
    var lines = String(prd || "").split(/\r?\n/);
    for (var index = 0; index < lines.length; index++) {
        var heading = lines[index].match(/^#{2,6}\s+(.+?)\s*$/);
        if (!heading)
            continue;
        for (var cursor = index + 1; cursor < Math.min(index + 4, lines.length); cursor++) {
            var line = lines[cursor].trim();
            if (!line)
                continue;
            var marker = line.match(/^<!--\s*scope-id\s*:\s*([\w.-]+)\s*-->$/i);
            if (marker)
                markers.set(scopeTitleKey(heading[1]), marker[1]);
            break;
        }
    }
    return markers;
}
/** 原型落库后：按 PRD 影响范围 + HTML 表面自动回填 bindings（自由 HTML 也适用） */
/** Host-owned identity for an empty page, also retained by autonomous file tasks. */
function generatedPageIdentityContext(html, bindings, scopeId) {
    var current = bindings.find(function (binding) { return binding.scopeId === scopeId && !(0, studioPages_ts_1.isStudioDocumentPage)(binding); });
    if (!(current === null || current === void 0 ? void 0 : current.surfaceId))
        return "";
    var kind = current.surfaceKind || "screen";
    if ((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html).some(function (surface) { return surface.id === current.surfaceId && surface.kind === kind; }))
        return "";
    return "\u3010\u5F53\u524D\u7A7A\u767D\u9875\u9762\u7684\u5BBF\u4E3B\u8EAB\u4EFD\u3011".concat(JSON.stringify({ scopeId: current.scopeId, surfaceId: current.surfaceId, title: current.title, kind: kind, platform: current.platform || "web" }), "\n\u7528\u6237\u5F53\u524D\u9875\u9762\u5C1A\u65E0\u539F\u578B\u3002\u672C\u8F6E\u521B\u5EFA\u8BE5\u9875\u9762\u65F6\uFF0C\u5728\u5B8C\u6574 prototype.html \u4E2D\u65B0\u589E\u72EC\u7ACB\u6839\u8868\u9762\uFF0C\u4F7F\u7528\u4EE5\u4E0A surfaceId \u4F5C\u4E3A id\u3001scopeId \u4F5C\u4E3A data-scope-id\u3001title \u4F5C\u4E3A data-scope\uFF1B\u4FDD\u7559\u5176\u5B83\u9875\u9762\u53CA\u5176 ID\u3001\u4EA4\u4E92\u4E0E\u7ED1\u5B9A\uFF0C\u4E0D\u80FD\u628A\u5176\u5B83\u9875\u9762\u7684\u6839\u8868\u9762\u5F53\u6210\u672C\u9875\u3002\u9700\u8981\u5171\u7528\u4E1A\u52A1\u65F6\u81EA\u884C\u5904\u7406\u4F9D\u8D56\uFF0C\u6700\u7EC8\u4EA4\u4ED8\u5305\u542B\u539F\u6709\u9875\u9762\u53CA\u65B0\u589E\u9875\u9762\u7684\u5B8C\u6574\u6587\u4EF6\u3002");
}
/** Resolve the generated surface against the current directory identity before title sync.
 * This changes only host binding metadata, preserving complete-file delivery bytes. */
function bindGeneratedPrototypeToCurrentPage(prototypeHtml, previousPrototypeHtml, prev, target) {
    var pages = prev.bindings.filter(function (binding) { return !(0, studioPages_ts_1.isStudioDocumentPage)(binding); });
    var titleMatches = pages.filter(function (binding) { return binding.title === (target === null || target === void 0 ? void 0 : target.scopeTitle); });
    var current = (target === null || target === void 0 ? void 0 : target.scopeId)
        ? pages.find(function (binding) { return binding.scopeId === target.scopeId; })
        : titleMatches.length === 1 ? titleMatches[0] : pages.length === 1 ? pages[0] : undefined;
    if (!current)
        return prev;
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(prototypeHtml);
    var kind = current.surfaceKind || "screen";
    if (surfaces.some(function (surface) { return surface.id === current.surfaceId && surface.kind === kind; }))
        return prev;
    var claimed = new Set(pages.filter(function (binding) { return binding.scopeId !== current.scopeId; }).map(function (binding) { return binding.surfaceId; }));
    var candidates = surfaces.filter(function (surface) { return surface.id && surface.kind === kind && !claimed.has(surface.id); });
    var exact = candidates.filter(function (surface) { return surface.scope === current.title || surface.title === current.title; });
    var oldIds = new Set((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(previousPrototypeHtml).map(function (surface) { return surface.id; }));
    var added = candidates.filter(function (surface) { return !oldIds.has(surface.id); });
    var selected = exact.length === 1 ? exact[0] : added.length === 1 ? added[0] : candidates.length === 1 ? candidates[0] : undefined;
    if (!selected)
        throw new Error("\u5F53\u524D\u9875\u9762\u201C".concat(current.title, "\u201D\u7F3A\u5C11\u552F\u4E00\u7684\u751F\u6210\u8868\u9762\uFF0C\u672A\u63D0\u4EA4\u6E90\u7801\u4E0E\u7ED1\u5B9A"));
    return {
        bindings: prev.bindings.map(function (binding) { return binding.scopeId === current.scopeId
            ? __assign(__assign({}, binding), { surfaceId: selected.id, surfaceKind: selected.kind, parentScreenId: selected.parentScreenId || null, prototypeMode: "ai" }) : binding; }),
        navOrder: __spreadArray([], prev.navOrder, true),
    };
}
function syncScopeBindingsFromPrototype(requirements, prd, prototypeHtml, prev) {
    var _a, _b;
    if (prev.bindings.some(function (binding) { return binding.directoryConfirmed; })) {
        var surfaces_1 = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(prototypeHtml);
        return { bindings: normalizeBindings(prev.bindings.map(function (binding) {
                if (!binding.directoryConfirmed || binding.surfaceId)
                    return binding;
                var matches = surfaces_1.filter(function (surface) { return surface.kind === 'screen' && scopeTitleKey(surface.scope || '') === scopeTitleKey(binding.title); });
                return matches.length === 1 ? __assign(__assign({}, binding), { surfaceId: matches[0].id }) : binding;
            })), navOrder: __spreadArray([], prev.navOrder, true) };
    }
    // 首次没有绑定时，从 PRD 的影响功能模块编译候选模块；若 PRD 没有
    // 影响范围章节，则按页面级标题建立候选。随后始终复用已固化 binding
    // 的 scopeId，标题只用于首次/迁移匹配，不能在重命名后重建 id。
    var scopes = (0, impactScope_ts_1.buildImpactScopes)(requirements, prd, prototypeHtml, [], prev.navOrder);
    var prototypeSurfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(prototypeHtml);
    var exactPrototypeSurfaceForBinding = function (binding) {
        var surfaceId = String(binding.surfaceId || "").trim();
        var expectedKind = binding.surfaceKind || "screen";
        if (surfaceId) {
            var byStableId = prototypeSurfaces.filter(function (surface) {
                return surface.id === surfaceId && surface.kind === expectedKind;
            });
            if (byStableId.length === 1)
                return byStableId[0];
        }
        // 仅凭标题续绑时，旧 binding 标题本身也必须唯一；否则两个历史同名
        // binding 会同时认领同一页面，反而掩盖真正需要人工确认的多解。
        var sameBindingTitleCount = prev.bindings.filter(function (candidate) {
            return scopeTitleKey(candidate.title) === scopeTitleKey(binding.title);
        }).length;
        if (sameBindingTitleCount !== 1)
            return null;
        var byExactScope = prototypeSurfaces.filter(function (surface) {
            return surface.kind === expectedKind &&
                scopeTitleKey(String(surface.scope || "")) ===
                    scopeTitleKey(binding.title);
        });
        return byExactScope.length === 1 ? byExactScope[0] : null;
    };
    // 旧版本可能把“影响点/章节标题”误写成同名绑定。仅在同名组中，
    // 该绑定既没有原型表面、其 prdTitle 又无法对应当前范围时视为失效；
    // 两条都有效时仍阻断迁移并要求人工确认。
    var currentScopeKeys = new Set(scopes.flatMap(function (scope) { return [
        scopeTitleKey(scope.title),
        scopeTitleKey(scope.matchedPrdTitle || ""),
    ]; }));
    var prdMarkers = readPrdScopeMarkers(prd);
    var markerScopeIds = new Set(scopes
        .map(function (scope) {
        return prdMarkers.get(scopeTitleKey(scope.matchedPrdTitle || scope.title));
    })
        .filter(function (scopeId) { return Boolean(scopeId); }));
    var duplicateTitleCounts = new Map();
    for (var _i = 0, _c = prev.bindings; _i < _c.length; _i++) {
        var binding = _c[_i];
        if (binding.manual)
            continue;
        var key = scopeTitleKey(binding.title);
        duplicateTitleCounts.set(key, (duplicateTitleCounts.get(key) || 0) + 1);
    }
    var effectiveBindings = prev.bindings.filter(function (binding) {
        if (binding.manual)
            return true;
        // 明确存在“影响功能模块”目录时，弹窗/抽屉只是页面内可选修改表面，
        // 不能因为原型里存在同 ID overlay 就自动晋升为一级影响范围。自动
        // screen 仍兼容旧数据续绑；手动弹窗在上方 manual 分支中继续保留。
        var exactSurface = exactPrototypeSurfaceForBinding(binding);
        if (exactSurface &&
            (!(0, impactScope_ts_1.hasPrdImpactScopeSection)(prd) || exactSurface.kind === "screen")) {
            return true;
        }
        var titleKey = scopeTitleKey(binding.title);
        var prdKey = scopeTitleKey(String(binding.prdTitle || ""));
        // PRD 已明确提供“影响功能模块”时，它就是自动目录的唯一事实来源。
        // 用户从表中删除模块后，旧自动 binding 应同步退役，而不是被误报成
        // “无法唯一迁移”。标题改名仍通过章节内隐藏的 scope-id 延续旧身份。
        if ((0, impactScope_ts_1.hasPrdImpactScopeSection)(prd) &&
            !currentScopeKeys.has(titleKey) &&
            !currentScopeKeys.has(prdKey) &&
            !markerScopeIds.has(binding.scopeId)) {
            return false;
        }
        if ((duplicateTitleCounts.get(titleKey) || 0) < 2)
            return true;
        var hasPrdTitle = Boolean(prdKey);
        var hasResolvedPrdTitle = hasPrdTitle && currentScopeKeys.has(prdKey);
        var hasSurface = Boolean(String(binding.surfaceId || "").trim());
        // 没有 prdTitle 的更老数据无法自动判定，继续走人工确认；只有明确
        // 指向已不存在章节且没有原型表面的记录才视为可安全清理。
        return !hasPrdTitle || hasResolvedPrdTitle || hasSurface;
    });
    var effectivePrev = {
        bindings: effectiveBindings,
        navOrder: prev.navOrder.filter(function (id) {
            return effectiveBindings.some(function (binding) { return binding.scopeId === id; });
        }),
    };
    if (scopes.length && effectivePrev.bindings.length) {
        var _loop_3 = function (scope) {
            var markedScopeId = prdMarkers.get(scopeTitleKey(scope.matchedPrdTitle || scope.title));
            if (markedScopeId)
                return "continue";
            var legacyMatches = effectivePrev.bindings.filter(function (binding) {
                return !(0, studioPages_ts_1.isStudioDocumentPage)(binding) &&
                    !binding.manual &&
                    scopeTitleKey(binding.title) === scopeTitleKey(scope.title);
            });
            if (legacyMatches.length > 1) {
                throw new Error("\u65E7\u5F71\u54CD\u8303\u56F4\u201C".concat(scope.title, "\u201D\u5B58\u5728 ").concat(legacyMatches.length, " \u4E2A\u540C\u540D\u6216\u4EC5\u5DEE\u201C\u9875/\u9875\u9762\u201D\u540E\u7F00\u7684\u7ED1\u5B9A\uFF0C\u8BF7\u5728\u8054\u52A8\u8BBE\u7F6E\u4E2D\u4EBA\u5DE5\u786E\u8BA4\u3002"));
            }
        };
        for (var _d = 0, scopes_1 = scopes; _d < scopes_1.length; _d++) {
            var scope = scopes_1[_d];
            _loop_3(scope);
        }
        var unresolvedLegacy = effectivePrev.bindings.filter(function (binding) {
            return !(0, studioPages_ts_1.isStudioDocumentPage)(binding) &&
                !binding.manual &&
                !markerScopeIds.has(binding.scopeId) &&
                !exactPrototypeSurfaceForBinding(binding) &&
                !scopes.some(function (scope) { return scopeTitleKey(scope.title) === scopeTitleKey(binding.title); });
        });
        if (unresolvedLegacy.length) {
            throw new Error("\u65E7\u5F71\u54CD\u8303\u56F4\u65E0\u6CD5\u552F\u4E00\u8FC1\u79FB\u5230\u201C\u5F71\u54CD\u529F\u80FD\u6A21\u5757\u201D\uFF1A".concat(unresolvedLegacy
                .slice(0, 4)
                .map(function (binding) { return binding.title; })
                .join("、"), "\u3002\u8BF7\u5728\u8054\u52A8\u8BBE\u7F6E\u4E2D\u4EBA\u5DE5\u786E\u8BA4\u540E\u91CD\u8BD5\u3002"));
        }
    }
    var byId = new Map(effectivePrev.bindings.map(function (b) { return [b.scopeId, b]; }));
    var _loop_4 = function (s) {
        // 弹窗/抽屉必须绑定自身 overlayId；旧逻辑优先 screenId，导致多个弹层范围
        // 都绑定到同一个宿主页，切换目录时看起来原型完全没有变化。
        var sid = s.surfaceKind === "modal" || s.surfaceKind === "drawer"
            ? s.overlayId
            : s.screenId || s.overlayId;
        var markedScopeId = prdMarkers.get(scopeTitleKey(s.matchedPrdTitle || s.title));
        var generatedScopeId = stableScopeId(s.title);
        var existing = (markedScopeId ? byId.get(markedScopeId) : undefined) ||
            byId.get(s.id) ||
            // buildImpactScopes 的运行时 id 可能是 prd-impact-*；持久身份则是
            // stableScopeId(title)。必须同时按稳定 id 查找，否则同 key 的旧绑定
            // 会在下面被“新建”结果静默覆盖，连同已绑定 surface 一起清空。
            byId.get(generatedScopeId) ||
            (sid ? effectivePrev.bindings.find(function (binding) { return !(0, studioPages_ts_1.isStudioDocumentPage)(binding) &&
                binding.surfaceId === sid &&
                (binding.surfaceKind || "screen") === (s.surfaceKind || "screen"); }) : undefined) ||
            effectivePrev.bindings.find(function (binding) {
                return !(0, studioPages_ts_1.isStudioDocumentPage)(binding) &&
                    scopeTitleKey(binding.title) === scopeTitleKey(s.title);
            });
        // 用原始目录判断是否首次，不能因候选标题变化或过滤后为空而重新初始化。
        if (!existing && prev.bindings.length)
            return "continue";
        var scopeId = (existing === null || existing === void 0 ? void 0 : existing.scopeId) || generatedScopeId;
        var existingSurface = existing
            ? exactPrototypeSurfaceForBinding(existing)
            : null;
        // 目录标题可能已在左侧改名，但 PRD 的“影响功能模块”尚未同步改名。
        // 此时二者仍通过同一个稳定 scopeId 表示同一范围。若正式原型中存在
        // 与新目录标题精确对应的页面，而 PRD 候选没有自己的页面，必须保留
        // 已固化标题与 surface；否则一次后台重算就会把 surfaceId 清空，下一轮
        // 又误报“旧影响范围无法唯一迁移”。PRD 真正改名并生成了新页面时 sid
        // 有值，仍会正常采用 PRD 新标题和新表面。
        var candidateSurface = sid
            ? prototypeSurfaces.find(function (surface) { return surface.id === sid; })
            : null;
        var candidateOwnsSurface = Boolean(candidateSurface &&
            scopeTitleKey(String(candidateSurface.scope || "")) ===
                scopeTitleKey(s.title));
        var preserveExistingSurface = Boolean(existing &&
            (existingSurface === null || existingSurface === void 0 ? void 0 : existingSurface.id) &&
            !candidateOwnsSurface &&
            scopeTitleKey(existing.title) !== scopeTitleKey(s.title));
        if (existing === null || existing === void 0 ? void 0 : existing.manual) {
            byId.set(scopeId, __assign(__assign({}, existing), { title: preserveExistingSurface ? existing.title : s.title, prdTitle: s.matchedPrdTitle || s.title || existing.prdTitle, 
                // manual 只表示目录项由用户创建，不表示永远冻结页面绑定。首次
                // 生成该范围原型后必须把解析到的稳定 surface 写回来，否则页面
                // 已生成但下一轮仍会提示“尚未绑定原型页面”。
                surfaceId: preserveExistingSurface
                    ? existingSurface.id
                    : sid || (existingSurface === null || existingSurface === void 0 ? void 0 : existingSurface.id) || existing.surfaceId || null, surfaceKind: s.surfaceKind === "drawer"
                    ? "drawer"
                    : s.surfaceKind === "modal"
                        ? "modal"
                        : existing.surfaceKind || "screen", parentScreenId: s.parentScreenId || existing.parentScreenId || null, platform: existing.platform || (s.platform === "mobile"
                    ? "mobile"
                    : s.platform === "web"
                        ? "web"
                        : null) }));
            return "continue";
        }
        byId.set(scopeId, {
            scopeId: scopeId,
            title: preserveExistingSurface ? existing.title : s.title,
            prdTitle: s.matchedPrdTitle || s.title,
            surfaceKind: s.surfaceKind === "drawer"
                ? "drawer"
                : s.surfaceKind === "modal"
                    ? "modal"
                    : "screen",
            surfaceId: preserveExistingSurface
                ? existingSurface.id
                : sid || (existingSurface === null || existingSurface === void 0 ? void 0 : existingSurface.id) || (existing === null || existing === void 0 ? void 0 : existing.surfaceId) || null,
            manual: false,
            source: (existing === null || existing === void 0 ? void 0 : existing.source) || "requirements",
            parentScreenId: s.parentScreenId || null,
            blocks: Array.isArray(existing === null || existing === void 0 ? void 0 : existing.blocks) ? existing.blocks : [],
            brief: (_a = existing === null || existing === void 0 ? void 0 : existing.brief) !== null && _a !== void 0 ? _a : null,
            platform: (existing === null || existing === void 0 ? void 0 : existing.platform) || (s.platform === "mobile" ? "mobile" : s.platform === "web" ? "web" : null),
        });
    };
    for (var _e = 0, scopes_2 = scopes; _e < scopes_2.length; _e++) {
        var s = scopes_2[_e];
        _loop_4(s);
    }
    var _loop_5 = function (binding) {
        if ((0, studioPages_ts_1.isStudioDocumentPage)(binding))
            return "continue";
        var alreadyRepresented = scopes.some(function (scope) {
            return scope.id === binding.scopeId ||
                stableScopeId(scope.title) === binding.scopeId ||
                scopeTitleKey(scope.title) === scopeTitleKey(binding.title);
        });
        if (alreadyRepresented)
            return "continue";
        var surface = exactPrototypeSurfaceForBinding(binding);
        if (!(surface === null || surface === void 0 ? void 0 : surface.id))
            return "continue";
        var platform = (_b = surface.html.match(/\bdata-pm-platform\s*=\s*(["'])(web|mobile)\1/i)) === null || _b === void 0 ? void 0 : _b[2];
        byId.set(binding.scopeId, __assign(__assign({}, binding), { surfaceKind: surface.kind, surfaceId: surface.id, parentScreenId: surface.parentScreenId || null, manual: true, source: "manual", platform: binding.platform || platform || null }));
    };
    // PRD 影响功能模块之外的已有稳定范围，只能凭“唯一、精确同标题”的
    // prototype surface 续绑；绝不使用包含/后缀等模糊匹配。续绑后标为
    // manual，避免后续再次被当作待迁移的自动旧范围。
    for (var _f = 0, _g = __spreadArray([], byId.values(), true); _f < _g.length; _f++) {
        var binding = _g[_f];
        _loop_5(binding);
    }
    var nextBindings = normalizeBindings(__spreadArray([], byId.values(), true).map(function (binding) {
        return isAiOwnedPrototypeSurface(prototypeHtml, binding.surfaceId)
            ? __assign(__assign({}, binding), { blocks: [] }) : binding;
    }));
    var withDocumentPages = (0, studioPages_ts_1.ensureStudioDocumentPages)(requirements, {
        bindings: nextBindings,
        navOrder: mergeNavOrderPreferExisting(effectivePrev.navOrder, nextBindings.map(function (b) { return b.scopeId; }), scopes.map(function (s) {
            var markedScopeId = prdMarkers.get(scopeTitleKey(s.matchedPrdTitle || s.title));
            var existing = (markedScopeId ? byId.get(markedScopeId) : undefined) ||
                effectivePrev.bindings.find(function (binding) {
                    return !(0, studioPages_ts_1.isStudioDocumentPage)(binding) &&
                        scopeTitleKey(binding.title) === scopeTitleKey(s.title);
                });
            return (existing === null || existing === void 0 ? void 0 : existing.scopeId) || stableScopeId(s.title);
        })),
    });
    return {
        bindings: withDocumentPages.bindings,
        navOrder: withDocumentPages.navOrder,
    };
}
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/** 给 PRD 对应章节写入稳定 scope_id；标题可改名，ID 不变。 */
function stampPrdScopeIds(prd, bindings) {
    var next = String(prd || "").replace(/^\s*<!--\s*scope-id\s*:\s*[^>]+-->\s*$/gim, "");
    for (var _i = 0, bindings_1 = bindings; _i < bindings_1.length; _i++) {
        var binding = bindings_1[_i];
        if ((0, studioPages_ts_1.isStudioDocumentPage)(binding))
            continue;
        var candidates = [binding.prdTitle, binding.title]
            .map(function (value) { return String(value || "").trim(); })
            .filter(Boolean);
        for (var _a = 0, candidates_1 = candidates; _a < candidates_1.length; _a++) {
            var title = candidates_1[_a];
            var bare = title.replace(/^[一二三四五六七八九十百零\d]+[、,.．]\s*/, "");
            var re = new RegExp("^(#{2,6}\\s+(?:[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\u767E\u96F6\\d]+[\u3001,.\uFF0E]\\s*)?".concat(escapeRegExp(bare), "\\s*)$"), "mi");
            if (!re.test(next))
                continue;
            next = next.replace(re, "$1\n<!-- scope-id: ".concat(binding.scopeId, " -->"));
            break;
        }
    }
    return next.replace(/\n{3,}/g, "\n\n");
}
/** 给原型主表面写入同一个稳定 scope_id，不改 data-scope 展示标题。 */
function stampPrototypeScopeIds(html, bindings) {
    var next = String(html || "");
    var _loop_6 = function (binding) {
        if ((0, studioPages_ts_1.isStudioDocumentPage)(binding))
            return "continue";
        var surfaceId = String(binding.surfaceId || "").trim();
        if (!surfaceId)
            return "continue";
        var tagRe = new RegExp("(<(?:section|div)\\b(?=[^>]*\\bid=[\"']".concat(escapeRegExp(surfaceId), "[\"'])[^>]*)(>)"), "i");
        next = next.replace(tagRe, function (full, start, end) {
            var cleaned = start.replace(/\sdata-scope-id=["'][^"']*["']/i, "");
            return "".concat(cleaned, " data-scope-id=\"").concat(binding.scopeId, "\"").concat(end);
        });
    };
    for (var _i = 0, bindings_2 = bindings; _i < bindings_2.length; _i++) {
        var binding = bindings_2[_i];
        _loop_6(binding);
    }
    return next;
}
/** Register only user-confirmed new scopes after their requested artifacts exist.
 * Returned bindings join the same atomic document/binding commit. */
function ensureConfirmedProjectScopeBindings(previous, titles, prototype, prd, target, mode) {
    var _a;
    var bindings = __spreadArray([], previous.bindings, true), navOrder = __spreadArray([], previous.navOrder, true);
    var sections = (0, prdMerge_js_1.listPrdSections)(prd);
    var _loop_7 = function (title) {
        if (bindings.some(function (b) { return b.title === title; }))
            return "continue";
        var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(prototype).filter(function (s) { return s.kind === 'screen' && s.scope === title; });
        if (target !== 'prd_only' && surfaces.length !== 1)
            throw new Error("\u65B0\u589E\u5F71\u54CD\u8303\u56F4\u300C".concat(title, "\u300D\u5C1A\u672A\u751F\u6210\u552F\u4E00\u7684\u6B63\u5F0F\u539F\u578B\u9875\u9762"));
        var prdTitle = (_a = sections.find(function (section) { return scopeTitleKey(section.title) === scopeTitleKey(title); })) === null || _a === void 0 ? void 0 : _a.title;
        if (target !== 'prototype_only' && !prdTitle)
            throw new Error("\u65B0\u589E\u5F71\u54CD\u8303\u56F4\u300C".concat(title, "\u300D\u5C1A\u672A\u751F\u6210\u5BF9\u5E94 PRD \u7AE0\u8282"));
        var surface = surfaces[0];
        var scopeId = stableScopeId(title);
        if (bindings.some(function (b) { return b.scopeId === scopeId; }))
            throw new Error('新增影响范围身份冲突，请调整名称');
        bindings.push(__assign(__assign({ scopeId: scopeId, title: title, manual: true, source: 'manual' }, (prdTitle ? { prdTitle: prdTitle } : {})), ((surface === null || surface === void 0 ? void 0 : surface.id) ? { surfaceId: surface.id, surfaceKind: 'screen', platform: /data-pm-platform=["']mobile["']/.test(surface.html.slice(0, surface.html.indexOf('>'))) ? 'mobile' : 'web', prototypeMode: mode === 'components' ? 'manual' : 'ai' } : {})));
        navOrder.push(scopeId);
    };
    for (var _i = 0, titles_1 = titles; _i < titles_1.length; _i++) {
        var title = titles_1[_i];
        _loop_7(title);
    }
    return { bindings: bindings, navOrder: navOrder };
}
/** A confirmed directory is user-owned; generated HTML only supplies page content. */
function confirmPrototypeDirectory(previous, plan) {
    var _a;
    var ids = new Set(), titles = new Set();
    if (!((_a = plan.pages) === null || _a === void 0 ? void 0 : _a.length))
        throw new Error('请确认至少一个页面');
    var bindings = plan.pages.map(function (page) {
        var key = scopeTitleKey(page.title);
        if (!page.id || !key || ids.has(page.id) || titles.has(key))
            throw new Error('页面名称和标识不能重复');
        ids.add(page.id);
        titles.add(key);
        var prior = previous.bindings.find(function (binding) { return binding.surfaceId === page.id; }) || previous.bindings.find(function (binding) { return scopeTitleKey(binding.title) === key; });
        return __assign(__assign({}, prior), { scopeId: (prior === null || prior === void 0 ? void 0 : prior.scopeId) || stableScopeId(page.title), title: page.title, manual: true, source: 'manual', surfaceId: page.id, surfaceKind: 'screen', platform: page.platform || plan.platform || 'web', directoryConfirmed: true });
    });
    var selected = new Set(bindings.map(function (binding) { return binding.scopeId; }));
    var combined = __spreadArray(__spreadArray([], previous.bindings.filter(function (binding) { return !selected.has(binding.scopeId); }), true), bindings, true);
    return { bindings: normalizeBindings(combined), navOrder: __spreadArray(__spreadArray([], previous.navOrder, true), bindings.map(function (binding) { return binding.scopeId; }).filter(function (id) { return !previous.navOrder.includes(id); }), true) };
}
/** Only explicit AI-recognized directory requests enter here. Never promote all HTML screens. */
function registerRequestedScopeBindings(previous, requests, prototypeHtml) {
    var _a, _b, _c;
    var bindings = __spreadArray([], previous.bindings, true), navOrder = __spreadArray([], previous.navOrder, true);
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(prototypeHtml);
    var _loop_8 = function (request) {
        var title = request.title.trim(), key = scopeTitleKey(title);
        if (!key)
            throw Error('新增影响范围名称为空');
        var byId = request.surfaceId ? surfaces.filter(function (surface) { return surface.id === request.surfaceId; }) : [];
        var matches = byId.length ? byId : surfaces.filter(function (surface) { return surface.kind === 'screen' && (scopeTitleKey(surface.scope || '') === key || scopeTitleKey(surface.title || '') === key); });
        if (matches.length !== 1 || !matches[0].id)
            throw Error('新增影响范围「' + title + '」未找到唯一对应页面，请提供或生成可唯一定位的页面');
        var surface = matches[0];
        if (surfaces.filter(function (item) { return item.id === surface.id; }).length !== 1)
            throw Error('新增影响范围「' + title + '」的页面标识重复');
        var old = bindings.filter(function (binding) { return scopeTitleKey(binding.title) === key; });
        if (old.length > 1)
            throw Error('新增影响范围「' + title + '」与多个既有目录项同名');
        if (((_a = old[0]) === null || _a === void 0 ? void 0 : _a.surfaceId) && old[0].surfaceId !== surface.id)
            throw Error('影响范围「' + title + '」已绑定其它页面，不能作为新增项覆盖');
        var scopeId = ((_b = old[0]) === null || _b === void 0 ? void 0 : _b.scopeId) || stableScopeId(title);
        if (!old.length && bindings.some(function (binding) { return binding.scopeId === scopeId; }))
            throw Error('新增影响范围身份冲突');
        var platform = /data-pm-platform=["']mobile["']/.test(surface.html.slice(0, surface.html.indexOf('>'))) ? 'mobile' : 'web';
        var binding = __assign(__assign(__assign({}, old[0]), { scopeId: scopeId, title: title, manual: true, source: 'manual', directoryConfirmed: true, surfaceId: surface.id, surfaceKind: surface.kind, platform: platform, prototypeMode: ((_c = old[0]) === null || _c === void 0 ? void 0 : _c.prototypeMode) || 'ai' }), (surface.parentScreenId ? { parentScreenId: surface.parentScreenId } : {}));
        if (old.length)
            bindings[bindings.indexOf(old[0])] = binding;
        else
            bindings.push(binding);
        if (!navOrder.includes(scopeId))
            navOrder.push(scopeId);
    };
    for (var _i = 0, requests_1 = requests; _i < requests_1.length; _i++) {
        var request = requests_1[_i];
        _loop_8(request);
    }
    return { bindings: bindings, navOrder: navOrder };
}
