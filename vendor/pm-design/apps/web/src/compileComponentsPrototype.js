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
exports.createSurfaceIdAllocator = createSurfaceIdAllocator;
exports.looksLikeComponentsPrototypeJson = looksLikeComponentsPrototypeJson;
exports.parseComponentsPrototypeSpec = parseComponentsPrototypeSpec;
exports.wrapAiFreeHtml = wrapAiFreeHtml;
exports.autoWireListActionsToForms = autoWireListActionsToForms;
exports.compileComponentsPrototype = compileComponentsPrototype;
var scopeBuilder_1 = require("./scopeBuilder");
function uid(prefix) {
    return "".concat(prefix, "-").concat(Math.random().toString(36).slice(2, 9));
}
/** 同一编译过程内：标题 → 稳定表面 id（可防重名） */
function createSurfaceIdAllocator(pages) {
    if (pages === void 0) { pages = []; }
    var byTitle = new Map(pages.map(function (p) { return [p.title, p.id]; }));
    var used = new Set(pages.map(function (p) { return p.id; }));
    return {
        idForTitle: function (title) {
            var key = String(title || "").trim();
            if (!key)
                return (0, scopeBuilder_1.stableScopeId)("scope");
            var hit = byTitle.get(key);
            if (hit)
                return hit;
            var id = (0, scopeBuilder_1.stableScopeId)(key);
            if (used.has(id)) {
                var n = 2;
                while (used.has("".concat(id, "-").concat(n)))
                    n += 1;
                id = "".concat(id, "-").concat(n);
            }
            used.add(id);
            byTitle.set(key, id);
            return id;
        },
        map: byTitle,
    };
}
/** 识别组件模式 JSON（非完整 HTML） */
function looksLikeComponentsPrototypeJson(raw) {
    var t = String(raw || "").trim();
    if (!t || /<!DOCTYPE html|<html[\s>]/i.test(t))
        return false;
    // 去掉可能的 markdown 围栏
    var body = t
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
    if (!body.startsWith("{") && !body.startsWith("["))
        return false;
    try {
        var j = JSON.parse(body);
        if (Array.isArray(j))
            return j.some(function (p) { return p && typeof p === "object"; });
        if (j && typeof j === "object") {
            var o = j;
            return Array.isArray(o.pages) || Array.isArray(o.scopes);
        }
    }
    catch (_a) {
        return false;
    }
    return false;
}
function parseComponentsPrototypeSpec(raw) {
    var t = String(raw || "")
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
    if (!t)
        return null;
    var j;
    try {
        j = JSON.parse(t);
    }
    catch (_a) {
        return null;
    }
    var pages = [];
    if (Array.isArray(j))
        pages = j;
    else if (j && typeof j === "object") {
        var o = j;
        if (Array.isArray(o.pages))
            pages = o.pages;
        else if (Array.isArray(o.scopes))
            pages = o.scopes;
    }
    var out = [];
    for (var _i = 0, pages_1 = pages; _i < pages_1.length; _i++) {
        var item = pages_1[_i];
        if (!item || typeof item !== "object")
            continue;
        var p = item;
        var title = String(p.title || p.name || "").trim();
        if (!title)
            continue;
        var place = String(p.freeHtmlPlace || p.freePlace || "").trim();
        var freeHtmlPlace = [
            "start",
            "afterQuery",
            "beforeTable",
            "afterTable",
            "end",
            "auto",
        ].includes(place)
            ? place
            : "auto";
        out.push({
            title: title,
            platform: p.platform === "mobile" ? "mobile" : "web",
            kind: p.kind === "modal" ? "modal" : "screen",
            embedded: Boolean(p.embedded),
            parentTitle: p.parentTitle == null || p.parentTitle === ""
                ? null
                : String(p.parentTitle).trim(),
            blocks: Array.isArray(p.blocks) ? p.blocks : [],
            freeHtml: p.freeHtml == null ? "" : String(p.freeHtml),
            freeHtmlPlace: freeHtmlPlace,
        });
    }
    return out.length ? { pages: out } : null;
}
/** 把 AI 自由口袋包成不可删标记区 */
function wrapAiFreeHtml(freeHtml) {
    var inner = String(freeHtml || "").trim();
    if (!inner)
        return "";
    if (/\bdata-pm-ai=["']1["']/i.test(inner))
        return inner;
    return "<div class=\"pm-ai-free\" data-pm-ai=\"1\" data-pm-ai-label=\"AI\u751F\u6210\" title=\"AI\u751F\u6210\uFF08\u4E0D\u53EF\u5220\u9664\uFF09\">".concat(inner, "</div>");
}
function isCreateActionTitle(t) {
    return /^(新增|新建|创建|添加)/.test(String(t || "").trim());
}
function isEditActionTitle(t) {
    return /编辑|修改/.test(String(t || "").trim());
}
function isDetailActionTitle(t) {
    return /详情|查看|更多|预览/.test(String(t || "").trim());
}
/** 按 PRD 粗判编辑/详情用弹窗还是整页；默认真：编辑=弹窗，详情=整页 */
function preferInteractType(actionLabel, prd, pageTitle) {
    var chunk = String(prd || "");
    var title = String(pageTitle || "");
    var nearby = (function () {
        var idx = chunk.indexOf(title);
        if (idx < 0)
            return chunk.slice(0, 4000);
        return chunk.slice(Math.max(0, idx - 200), idx + 2500);
    })();
    if (isCreateActionTitle(actionLabel))
        return "page";
    if (/弹窗|对话框|浮层/.test(nearby) && isEditActionTitle(actionLabel)) {
        return "modal";
    }
    if (/整页|独立页|跳转/.test(nearby) && isEditActionTitle(actionLabel)) {
        return "page";
    }
    if (isEditActionTitle(actionLabel))
        return "modal";
    if (isDetailActionTitle(actionLabel))
        return "page";
    return "page";
}
function defaultDetailFieldsFromTable(table) {
    var cols = ((table === null || table === void 0 ? void 0 : table.columns) || []).filter(function (c) { return c.label && !/操作/.test(c.label); });
    if (!cols.length) {
        var d = (0, scopeBuilder_1.createDefaultBlock)("detail");
        return d.type === "detail" ? d.fields : [];
    }
    return cols.slice(0, 8).map(function (c, i) { return ({
        id: "f-".concat(i),
        label: c.label,
        control: i === 0 ? "disabled" : "input",
        required: false,
    }); });
}
function makeDetailBlock(input) {
    var base = (0, scopeBuilder_1.createDefaultBlock)("detail");
    if (base.type !== "detail") {
        throw new Error("createDefaultBlock(detail) failed");
    }
    return __assign(__assign({}, base), { id: uid("d"), title: input.title, interactType: input.interactType, fields: defaultDetailFieldsFromTable(input.table), actions: input.interactType === "page"
            ? ["返回", "保存"]
            : ["取消", "保存"], bindActionKey: input.bindActionKey || null, surfaceId: input.surfaceId || null });
}
/**
 * 自动补齐并绑定：新建→整页表单；编辑/详情→按 PRD 弹窗或整页。
 * 表面 id 必须经 allocator 分配，保证与后续 upsert 一致。
 */
function autoWireListActionsToForms(pages, prd, allocator) {
    if (prd === void 0) { prd = ""; }
    if (allocator === void 0) { allocator = createSurfaceIdAllocator(); }
    var list = pages.map(function (p) { return (__assign(__assign({}, p), { blocks: (0, scopeBuilder_1.dedupeListPageBuilderBlocks)((0, scopeBuilder_1.normalizeBlocks)(p.blocks)) })); });
    var byTitle = new Map(list.map(function (p) { return [p.title, p]; }));
    var ensureFormPage = function (input) {
        var surfaceId = allocator.idForTitle(input.title);
        var existing = byTitle.get(input.title);
        if (existing) {
            var blocks = (0, scopeBuilder_1.normalizeBlocks)(existing.blocks);
            var hasDetail = blocks.some(function (b) { return b.type === "detail"; });
            if (!hasDetail) {
                blocks.push(makeDetailBlock({
                    title: input.title,
                    interactType: input.interactType,
                    table: input.table,
                    bindActionKey: input.bindActionKey,
                    surfaceId: surfaceId,
                }));
            }
            else {
                blocks = blocks.map(function (b) {
                    return b.type === "detail" ? __assign(__assign({}, b), { surfaceId: surfaceId }) : b;
                });
            }
            existing.blocks = blocks;
            existing.embedded = true;
            existing.parentTitle = input.parentTitle;
            existing.platform = input.platform;
            existing.kind = input.interactType === "modal" ? "modal" : "screen";
            return { surfaceId: surfaceId, page: existing };
        }
        var detail = makeDetailBlock({
            title: input.title,
            interactType: input.interactType,
            table: input.table,
            bindActionKey: input.bindActionKey,
            surfaceId: surfaceId,
        });
        var page = {
            title: input.title,
            platform: input.platform,
            kind: input.interactType === "modal" ? "modal" : "screen",
            embedded: true,
            parentTitle: input.parentTitle,
            blocks: [detail],
            freeHtml: "",
        };
        list.push(page);
        byTitle.set(page.title, page);
        return { surfaceId: surfaceId, page: page };
    };
    for (var _i = 0, _a = __spreadArray([], list, true); _i < _a.length; _i++) {
        var page = _a[_i];
        if (page.embedded)
            continue;
        // 宿主页也预先占住稳定 id
        allocator.idForTitle(page.title);
        var blocks = (0, scopeBuilder_1.dedupeListPageBuilderBlocks)((0, scopeBuilder_1.normalizeBlocks)(page.blocks));
        var table = blocks.find(function (b) { return b.type === "table"; });
        var isListPage = Boolean(table || blocks.some(function (b) { return b.type === "query"; }));
        if (!isListPage) {
            page.blocks = blocks;
            continue;
        }
        // 工具栏「新建」→ 整页
        for (var _b = 0, blocks_1 = blocks; _b < blocks_1.length; _b++) {
            var b = blocks_1[_b];
            if (b.type !== "action")
                continue;
            if (!isCreateActionTitle(b.title))
                continue;
            var formTitle = "".concat(page.title.replace(/列表$/, ""), "\u65B0\u5EFA").replace(/新建新建/, "新建");
            var title = /新建|新增/.test(formTitle) && formTitle.length > 2
                ? formTitle
                : "\u65B0\u5EFA".concat(page.title.replace(/列表$/, ""));
            var surfaceId = ensureFormPage({
                title: title,
                parentTitle: page.title,
                platform: page.platform === "mobile" ? "mobile" : "web",
                interactType: "page",
                table: table,
                bindActionKey: "action:".concat(b.id),
            }).surfaceId;
            // 即使 AI 已写了错误 modalSurfaceId，也强制改成稳定 id
            b.modalSurfaceId = surfaceId;
        }
        // 列表行内 编辑/详情
        if (table) {
            var actions = __spreadArray([], (table.actions || []), true);
            var modals = __assign({}, (table.actionModals || {}));
            for (var _c = 0, actions_1 = actions; _c < actions_1.length; _c++) {
                var name_1 = actions_1[_c];
                if (!isCreateActionTitle(name_1) &&
                    !isEditActionTitle(name_1) &&
                    !isDetailActionTitle(name_1)) {
                    continue;
                }
                var interact = preferInteractType(name_1, prd, page.title);
                var base = page.title.replace(/列表$/, "");
                var formTitle = "".concat(base).concat(name_1);
                if (isCreateActionTitle(name_1))
                    formTitle = "\u65B0\u5EFA".concat(base);
                if (isEditActionTitle(name_1))
                    formTitle = "\u7F16\u8F91".concat(base);
                if (isDetailActionTitle(name_1))
                    formTitle = "".concat(base, "\u8BE6\u60C5");
                var surfaceId = ensureFormPage({
                    title: formTitle,
                    parentTitle: page.title,
                    platform: page.platform === "mobile" ? "mobile" : "web",
                    interactType: isCreateActionTitle(name_1) ? "page" : interact,
                    table: table,
                    bindActionKey: "table:".concat(table.id, ":").concat(name_1),
                }).surfaceId;
                modals[name_1] = surfaceId;
            }
            table.actionModals = modals;
            table.actions = actions;
        }
        page.blocks = (0, scopeBuilder_1.sortBlocksForScreen)(blocks);
    }
    return list.map(function (p) { return (__assign(__assign({}, p), { blocks: (0, scopeBuilder_1.dedupeListPageBuilderBlocks)((0, scopeBuilder_1.normalizeBlocks)(p.blocks)) })); });
}
function emptyShellHtml() {
    return "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\" />\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n<title>\u539F\u578B</title>\n</head>\n<body>\n</body>\n</html>";
}
/**
 * 将组件 JSON 编译为手建同款 HTML + 影响范围绑定。
 */
function compileComponentsPrototype(raw, opts) {
    var _a, _b, _c, _d, _e;
    var spec = typeof raw === "string" ? parseComponentsPrototypeSpec(raw) : raw;
    if (!((_a = spec === null || spec === void 0 ? void 0 : spec.pages) === null || _a === void 0 ? void 0 : _a.length)) {
        throw new Error("组件原型 JSON 无效：缺少 pages");
    }
    var allocator = createSurfaceIdAllocator((_b = opts === null || opts === void 0 ? void 0 : opts.confirmedPagePlan) === null || _b === void 0 ? void 0 : _b.pages);
    // 先占位宿主标题，保证顺序稳定
    for (var _i = 0, _f = spec.pages; _i < _f.length; _i++) {
        var p = _f[_i];
        allocator.idForTitle(p.title);
    }
    var wired = autoWireListActionsToForms(spec.pages, (opts === null || opts === void 0 ? void 0 : opts.prd) || "", allocator);
    var html = (0, scopeBuilder_1.ensureBuilderShellAssets)(emptyShellHtml());
    var bindings = [];
    var navOrder = [];
    var freeRegionCount = 0;
    // 先宿主屏，再内嵌
    var hosts = wired.filter(function (p) { return !p.embedded; });
    var embeds = wired.filter(function (p) { return p.embedded; });
    var ordered = __spreadArray(__spreadArray([], hosts, true), embeds, true);
    var firstHost = true;
    var _loop_1 = function (p) {
        var platform = (((_d = (_c = opts === null || opts === void 0 ? void 0 : opts.confirmedPagePlan) === null || _c === void 0 ? void 0 : _c.pages.find(function (page) { return page.title === (p.parentTitle || p.title); })) === null || _d === void 0 ? void 0 : _d.platform) || ((_e = opts === null || opts === void 0 ? void 0 : opts.confirmedPagePlan) === null || _e === void 0 ? void 0 : _e.platform) || p.platform) === "mobile" ? "mobile" : "web";
        var surfaceId = allocator.idForTitle(p.title);
        var parentTitle = String(p.parentTitle || "").trim();
        var parentScreenId = parentTitle
            ? allocator.idForTitle(parentTitle)
            : null;
        // 弹窗表单：modal 表面；整页表单：screen + embedded
        var blocksNorm = (0, scopeBuilder_1.applyQueryFieldCanonicalization)((0, scopeBuilder_1.dedupeListPageBuilderBlocks)((0, scopeBuilder_1.normalizeBlocks)(p.blocks)));
        // 表单块带上稳定 surfaceId，避免编辑时再随机生成
        blocksNorm = blocksNorm.map(function (b) {
            return b.type === "detail" || b.type === "modal"
                ? __assign(__assign({}, b), { surfaceId: surfaceId }) : b;
        });
        var detail = blocksNorm.find(function (b) { return b.type === "detail"; });
        var detailIsPage = (detail === null || detail === void 0 ? void 0 : detail.type) === "detail" &&
            (detail.interactType || "modal") === "page";
        var useKind = p.embedded && detail && !detailIsPage
            ? "modal"
            : p.kind === "modal"
                ? "modal"
                : "screen";
        var blocks = (0, scopeBuilder_1.sortBlocksForScreen)(blocksNorm);
        if (platform === "mobile" && useKind === "screen" && !p.embedded) {
            if (!blocks.some(function (b) { return b.type === "pageTitle"; })) {
                blocks = __spreadArray([
                    __assign(__assign({}, (0, scopeBuilder_1.createDefaultBlock)("pageTitle")), { title: p.title })
                ], blocks, true);
            }
        }
        html = (0, scopeBuilder_1.upsertPrototypeSurface)(html, {
            surfaceId: surfaceId,
            title: p.title,
            kind: useKind,
            parentScreenId: p.embedded ? parentScreenId : null,
            blocks: blocks,
            makeActive: !p.embedded && useKind === "screen" && firstHost,
            platform: platform,
            embedded: Boolean(p.embedded),
            embeddedKind: p.embedded && (detail === null || detail === void 0 ? void 0 : detail.type) === "detail" ? "detail" : undefined,
        });
        if (!p.embedded && useKind === "screen")
            firstHost = false;
        var free = wrapAiFreeHtml(p.freeHtml || "");
        if (free) {
            freeRegionCount += 1;
            html = (0, scopeBuilder_1.appendUnmarkedHtmlToSurfaceMain)(html, surfaceId, free, p.freeHtmlPlace || "auto");
        }
        // 内嵌表单不进左侧影响范围目录
        if (p.embedded)
            return "continue";
        var scopeId = "screen-".concat(surfaceId);
        navOrder.push(scopeId);
        bindings.push({
            scopeId: scopeId,
            title: p.title,
            manual: false,
            source: "requirements",
            surfaceKind: "screen",
            surfaceId: surfaceId,
            parentScreenId: null,
            blocks: blocks,
            brief: null,
            prdTitle: p.title,
            platform: platform,
        });
    };
    for (var _g = 0, ordered_1 = ordered; _g < ordered_1.length; _g++) {
        var p = ordered_1[_g];
        _loop_1(p);
    }
    html = (0, scopeBuilder_1.repairMissingBoundSurfaceTargets)(html);
    var hostPages = ordered.filter(function (p) { return !p.embedded; });
    var emptyHosts = hostPages.filter(function (p) {
        var blocksNorm = (0, scopeBuilder_1.dedupeListPageBuilderBlocks)((0, scopeBuilder_1.normalizeBlocks)(p.blocks));
        var hasBlock = blocksNorm.some(function (b) {
            return ["query", "table", "cardList", "detail", "action", "shortcut", "card", "chart"].includes(b.type);
        });
        var hasFree = String(p.freeHtml || "").trim().length > 0;
        return !hasBlock && !hasFree;
    });
    if (emptyHosts.length === hostPages.length && hostPages.length > 0) {
        var names = emptyHosts.map(function (p) { return p.title; }).join("、");
        throw new Error("\u7EC4\u4EF6 JSON \u672A\u751F\u6210\u6709\u6548\u5185\u5BB9\uFF08".concat(names, " \u7684 blocks \u4E3A\u7A7A\u4E14\u65E0 freeHtml\uFF09\u3002\u8BF7\u91CD\u8BD5\u6216\u6539\u7528\u300CAI \u81EA\u7531\u751F\u6210\u300D\u3002"));
    }
    return {
        html: html,
        bindings: bindings,
        navOrder: navOrder,
        pageCount: ordered.length,
        freeRegionCount: freeRegionCount,
    };
}
