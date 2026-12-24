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
exports.DEFAULT_DATERANGE_TYPE_OPTIONS = void 0;
exports.createDefaultBlock = createDefaultBlock;
exports.listActionBindOptions = listActionBindOptions;
exports.canonicalizeQueryFields = canonicalizeQueryFields;
exports.applyQueryFieldCanonicalization = applyQueryFieldCanonicalization;
exports.fieldPreviewSample = fieldPreviewSample;
exports.describeScopePrototypeForPrd = describeScopePrototypeForPrd;
exports.listParentMenuOptions = listParentMenuOptions;
exports.flattenMenusForMobile = flattenMenusForMobile;
exports.extractMenuBlocksFromHtml = extractMenuBlocksFromHtml;
exports.mergeMenuBlocksFromHtml = mergeMenuBlocksFromHtml;
exports.extractBackBlocksFromHtml = extractBackBlocksFromHtml;
exports.mergeBackBlocksFromHtml = mergeBackBlocksFromHtml;
exports.extractPageTitleBlocksFromHtml = extractPageTitleBlocksFromHtml;
exports.mergePageTitleBlocksFromHtml = mergePageTitleBlocksFromHtml;
exports.extractActionBlocksFromHtml = extractActionBlocksFromHtml;
exports.stripRedundantQueryActionButtonsFromHtml = stripRedundantQueryActionButtonsFromHtml;
exports.extractBoundSurfaceIdFromAttrs = extractBoundSurfaceIdFromAttrs;
exports.sanitizeDetailBlock = sanitizeDetailBlock;
exports.extractDetailBlocksFromHtml = extractDetailBlocksFromHtml;
exports.mergeDetailBlocksFromHtml = mergeDetailBlocksFromHtml;
exports.extractModalBlocksFromHtml = extractModalBlocksFromHtml;
exports.mergeModalBlocksFromHtml = mergeModalBlocksFromHtml;
exports.mergeLinkedDetailBlocksFromHtml = mergeLinkedDetailBlocksFromHtml;
exports.isStandaloneHtmlIdAttr = isStandaloneHtmlIdAttr;
exports.htmlHasElementId = htmlHasElementId;
exports.findSurfaceParentHostId = findSurfaceParentHostId;
exports.resolveScopePreviewSurfaceTargets = resolveScopePreviewSurfaceTargets;
exports.listEmbeddedSurfacesOwnedBy = listEmbeddedSurfacesOwnedBy;
exports.dropForeignLinkedSurfaces = dropForeignLinkedSurfaces;
exports.mergeActionModals = mergeActionModals;
exports.normalizeTableBlock = normalizeTableBlock;
exports.extractTableBlocksFromHtml = extractTableBlocksFromHtml;
exports.extractCardListBlocksFromHtml = extractCardListBlocksFromHtml;
exports.mergeActionBindSourcesFromHtml = mergeActionBindSourcesFromHtml;
exports.mergeBlocksFromHtml = mergeBlocksFromHtml;
exports.mergeContentBlocksFromHtml = mergeContentBlocksFromHtml;
exports.mergeScopeBlocksFromHtml = mergeScopeBlocksFromHtml;
exports.extractQueryBlocksFromHtml = extractQueryBlocksFromHtml;
exports.mergeQueryBlocksFromHtml = mergeQueryBlocksFromHtml;
exports.refreshBlockFromHtml = refreshBlockFromHtml;
exports.repairPrototypeOpenTagBleed = repairPrototypeOpenTagBleed;
exports.extractScreenSectionHtml = extractScreenSectionHtml;
exports.extractScreenSectionByDataScope = extractScreenSectionByDataScope;
exports.extractScreenSectionContainingBlockId = extractScreenSectionContainingBlockId;
exports.normalizePrototypeShellLayout = normalizePrototypeShellLayout;
exports.markBuilderSectionsFromBlocks = markBuilderSectionsFromBlocks;
exports.stripSpuriousBuilderFlags = stripSpuriousBuilderFlags;
exports.repairEscapedPrototypeHtml = repairEscapedPrototypeHtml;
exports.repairUtf8Mojibake = repairUtf8Mojibake;
exports.extractPmPageMainInner = extractPmPageMainInner;
exports.looksLikePaginationText = looksLikePaginationText;
exports.sanitizeInjectedFreeHtml = sanitizeInjectedFreeHtml;
exports.markAiFreeHtml = markAiFreeHtml;
exports.repairOrphanSurfaceClosures = repairOrphanSurfaceClosures;
exports.repairImpliedSiblingDivClosures = repairImpliedSiblingDivClosures;
exports.repairBareChartLabelSeries = repairBareChartLabelSeries;
exports.repairEmptyDonutCharts = repairEmptyDonutCharts;
exports.repairEmptyInfoItems = repairEmptyInfoItems;
exports.repairQueryActionsOutsideGrid = repairQueryActionsOutsideGrid;
exports.normalizeQueryBlockActions = normalizeQueryBlockActions;
exports.normalizeQueryBlockActionsInSurface = normalizeQueryBlockActionsInSurface;
exports.repairAiComponentStructure = repairAiComponentStructure;
exports.repairScreenInnerDivBalance = repairScreenInnerDivBalance;
exports.neutralizeAiScreenDisplayRules = neutralizeAiScreenDisplayRules;
exports.purgePrototypeChromeNoise = purgePrototypeChromeNoise;
exports.isAiFullPageSurface = isAiFullPageSurface;
exports.repairBuilderPrototypeSurfaceHtml = repairBuilderPrototypeSurfaceHtml;
exports.repairPrototypeSurfaceLayout = repairPrototypeSurfaceLayout;
exports.clearPrototypeSurfaceMain = clearPrototypeSurfaceMain;
exports.inferFreeHtmlSlot = inferFreeHtmlSlot;
exports.appendUnmarkedHtmlToSurfaceMain = appendUnmarkedHtmlToSurfaceMain;
exports.injectUnmarkedHtmlIntoSurfaceMain = injectUnmarkedHtmlIntoSurfaceMain;
exports.repairNestedBlocksInsideQueryCards = repairNestedBlocksInsideQueryCards;
exports.findElementByDataPmBlockId = findElementByDataPmBlockId;
exports.removeElementByDataPmBlockId = removeElementByDataPmBlockId;
exports.extractScreenBodyForMerge = extractScreenBodyForMerge;
exports.hasUnmarkedPrototypeContent = hasUnmarkedPrototypeContent;
exports.prototypeSurfaceHasSubstance = prototypeSurfaceHasSubstance;
exports.ensureCanonicalListPageOrder = ensureCanonicalListPageOrder;
exports.mergeBuilderBlocksIntoMain = mergeBuilderBlocksIntoMain;
exports.extractRewritableMainBlocksFromHtml = extractRewritableMainBlocksFromHtml;
exports.builderBlocksLookCanonical = builderBlocksLookCanonical;
exports.canonicalizePrototypeBuilderBlocks = canonicalizePrototypeBuilderBlocks;
exports.ensureSingleActiveScreen = ensureSingleActiveScreen;
exports.hasCatastrophicPrototypeSurfaceLoss = hasCatastrophicPrototypeSurfaceLoss;
exports.shouldRejectPrototypePreviewUpdate = shouldRejectPrototypePreviewUpdate;
exports.detailActionKeys = detailActionKeys;
exports.bindModalToHostBlocks = bindModalToHostBlocks;
exports.unbindModalFromHostBlocks = unbindModalFromHostBlocks;
exports.modalBlockSurfaceId = modalBlockSurfaceId;
exports.normalizeActionButtonStyle = normalizeActionButtonStyle;
exports.stripRedundantQueryActionBlocks = stripRedundantQueryActionBlocks;
exports.normalizeBlocks = normalizeBlocks;
exports.columnPreviewSample = columnPreviewSample;
exports.detailBlockSurfaceId = detailBlockSurfaceId;
exports.detailPageTitleBlockId = detailPageTitleBlockId;
exports.detailPageBackBlockId = detailPageBackBlockId;
exports.parseDetailShellBlockId = parseDetailShellBlockId;
exports.sortBlocksForScreen = sortBlocksForScreen;
exports.defaultShortcutLinkPageBlocks = defaultShortcutLinkPageBlocks;
exports.prepareShortcutItemsWithLinks = prepareShortcutItemsWithLinks;
exports.listShortcutLinkedPages = listShortcutLinkedPages;
exports.collectShortcutLinkSurfaceIds = collectShortcutLinkSurfaceIds;
exports.syncShortcutLinkPagesInHtml = syncShortcutLinkPagesInHtml;
exports.resolveMobilePageTitle = resolveMobilePageTitle;
exports.ensureMobilePageTitleBlock = ensureMobilePageTitleBlock;
exports.compileMenuSiderHtml = compileMenuSiderHtml;
exports.compileMenuTabbarHtml = compileMenuTabbarHtml;
exports.compileMobileTopbarHtml = compileMobileTopbarHtml;
exports.compileBlocksToInnerHtml = compileBlocksToInnerHtml;
exports.patchBuilderScreenSider = patchBuilderScreenSider;
exports.stableScopeId = stableScopeId;
exports.slugifyScopeId = slugifyScopeId;
exports.findBlockTypeRanges = findBlockTypeRanges;
exports.dedupeListPageBuilderBlocks = dedupeListPageBuilderBlocks;
exports.dedupeDuplicateQueryTableInMain = dedupeDuplicateQueryTableInMain;
exports.repairComponentsPrototypeHtml = repairComponentsPrototypeHtml;
exports.repairMissingBoundSurfaceTargets = repairMissingBoundSurfaceTargets;
exports.clearPrototypeBlockMarks = clearPrototypeBlockMarks;
exports.extractPrototypeMarks = extractPrototypeMarks;
exports.applyPrototypeMarks = applyPrototypeMarks;
exports.setPrototypeMarkByIndexPath = setPrototypeMarkByIndexPath;
exports.extractMarkedBlockIds = extractMarkedBlockIds;
exports.applyMarkedBlockIds = applyMarkedBlockIds;
exports.documentHasSharedAiChrome = documentHasSharedAiChrome;
exports.compileBlankAiChromeScreenHtml = compileBlankAiChromeScreenHtml;
exports.insertScreenIntoSharedAiContent = insertScreenIntoSharedAiContent;
exports.inferNamedSurfaceHandlers = inferNamedSurfaceHandlers;
exports.ensureNamedSurfaceHandlerBridge = ensureNamedSurfaceHandlerBridge;
exports.ensureBuilderShellAssets = ensureBuilderShellAssets;
exports.ensureBuilderAssets = ensureBuilderAssets;
exports.detectSurfacePlatform = detectSurfacePlatform;
exports.mergePreservedFormCardHeaderButtons = mergePreservedFormCardHeaderButtons;
exports.upsertPrototypeSurface = upsertPrototypeSurface;
exports.syncEmbeddedModalsInHtml = syncEmbeddedModalsInHtml;
exports.syncEmbeddedDetailsInHtml = syncEmbeddedDetailsInHtml;
exports.patchPrototypeSurfaceMeta = patchPrototypeSurfaceMeta;
exports.removePrototypeSurface = removePrototypeSurface;
exports.moveBlock = moveBlock;
exports.duplicateBlock = duplicateBlock;
var prototypePlatform_1 = require("../../shared/prototypePlatform");
var prototypePages_1 = require("../../shared/prototypePages");
var prototypeColumnMarks_1 = require("./prototypeColumnMarks");
var prototypeStyleOwnership_1 = require("./prototypeStyleOwnership");
var prototypeDynamicMarks_1 = require("./prototypeDynamicMarks");
var prototypeResponsive_1 = require("./prototypeResponsive");
/**
 * 影响范围搭建器：区块模型 ↔ 原型 HTML
 * 查询条件 / 列表 / 操作项 / 弹窗 / 菜单 / 详情 / 返回 / 页面标题 / 快捷卡片 / 卡片列表
 */
var scopeBuilderWeui_1 = require("./scopeBuilderWeui");
var impactScope_1 = require("./impactScope");
var prototypeSanitize_1 = require("./prototypeSanitize");
/** 时间区间左侧「时间类型」下拉的默认选项 */
exports.DEFAULT_DATERANGE_TYPE_OPTIONS = [
    "创建时间",
    "更新时间",
    "完成时间",
];
var CONTROL_LABEL = {
    input: "输入框",
    select: "下拉",
    radio: "单选",
    date: "日期",
    daterange: "时间区间",
    disabled: "置灰",
    attachment: "附件",
};
function uid(prefix) {
    return "".concat(prefix, "-").concat(Math.random().toString(36).slice(2, 9));
}
function createDefaultBlock(type) {
    if (type === "query") {
        return {
            id: uid("q"),
            type: "query",
            title: "查询条件",
            fields: [
                { id: uid("f"), label: "关键词", control: "input" },
                {
                    id: uid("f"),
                    label: "状态",
                    control: "select",
                    options: ["待处理", "已完成"],
                },
                {
                    id: uid("f"),
                    label: "时间",
                    control: "daterange",
                    options: __spreadArray([], exports.DEFAULT_DATERANGE_TYPE_OPTIONS, true),
                },
            ],
        };
    }
    if (type === "table") {
        return {
            id: uid("t"),
            type: "table",
            title: "数据列表",
            columns: [
                { id: uid("c"), label: "编号", sample: "" },
                { id: uid("c"), label: "名称", sample: "" },
                { id: uid("c"), label: "状态", sample: "" },
                { id: uid("c"), label: "操作", sample: "" },
            ],
            actions: ["详情", "编辑"],
            actionModals: {},
            showSelectColumn: false,
        };
    }
    if (type === "action") {
        return {
            id: uid("a"),
            type: "action",
            title: "新增",
            style: "primary",
            modalSurfaceId: null,
        };
    }
    if (type === "menu") {
        return {
            id: uid("menu"),
            type: "menu",
            title: "菜单",
            menuLevel: "1",
            parentMenuId: null,
        };
    }
    if (type === "detail") {
        return {
            id: uid("d"),
            type: "detail",
            title: "表单",
            fieldsPerRow: 2,
            interactType: "modal",
            useSections: false,
            fields: [
                { id: uid("f"), label: "编号", control: "disabled" },
                { id: uid("f"), label: "名称", control: "input" },
                {
                    id: uid("f"),
                    label: "状态",
                    control: "select",
                    options: ["待处理", "已完成"],
                },
                { id: uid("f"), label: "备注", control: "input" },
            ],
            lists: [],
            sections: [],
            blockActions: [],
            blockActionModals: {},
            actions: ["返回", "编辑"],
            bindActionKey: null,
            surfaceId: null,
        };
    }
    if (type === "back") {
        return {
            id: uid("back"),
            type: "back",
            title: "返回",
        };
    }
    if (type === "pageTitle") {
        return {
            id: uid("pt"),
            type: "pageTitle",
            title: "页面标题",
        };
    }
    if (type === "shortcut") {
        return {
            id: uid("sc"),
            type: "shortcut",
            title: "生产",
            itemsPerRow: 3,
            items: [
                {
                    id: uid("si"),
                    label: "排产计划",
                    badge: "2",
                    icon: "default",
                    linkPageTitle: "",
                    linkSurfaceId: null,
                },
                {
                    id: uid("si"),
                    label: "返工单",
                    badge: "",
                    icon: "default",
                    linkPageTitle: "",
                    linkSurfaceId: null,
                },
                {
                    id: uid("si"),
                    label: "任务分配",
                    badge: "2",
                    icon: "default",
                    linkPageTitle: "",
                    linkSurfaceId: null,
                },
            ],
        };
    }
    if (type === "cardList") {
        return {
            id: uid("cl"),
            type: "cardList",
            title: "卡片列表",
            fields: [
                {
                    id: uid("cf"),
                    label: "销售出库单号",
                    sample: "XSCK-20260416-00001",
                    highlight: true,
                },
                {
                    id: uid("cf"),
                    label: "出库仓库",
                    sample: "yxh中国工厂仓开启SN码",
                },
                { id: uid("cf"), label: "申请出库数", sample: "21" },
                { id: uid("cf"), label: "实际出库数", sample: "10" },
            ],
            timeSample: "2026-04-16 15:44:33",
            showTimeDot: true,
            actions: ["确认出库", "编辑"],
            actionModals: {},
            previewCount: 2,
        };
    }
    return {
        id: uid("m"),
        type: "modal",
        title: "确认弹窗",
        modalVariant: "tip",
        bodyText: "确认执行该操作吗？",
        fields: [
            { id: uid("f"), label: "名称", control: "input" },
            { id: uid("f"), label: "备注", control: "input" },
        ],
        primaryBtn: "确认",
        cancelBtn: "取消",
        bindActionKey: null,
        surfaceId: null,
    };
}
/** 从一组区块收集可绑定操作（不含快捷链接内嵌页） */
function collectActionBindOptionsFromBlocks(blocks, labelPrefix) {
    if (labelPrefix === void 0) { labelPrefix = ""; }
    var out = [];
    var prefix = labelPrefix ? "".concat(labelPrefix, " \u00B7 ") : "";
    for (var _i = 0, blocks_1 = blocks; _i < blocks_1.length; _i++) {
        var b = blocks_1[_i];
        if (b.type === "action") {
            out.push({
                key: "action:".concat(b.id),
                label: "".concat(prefix, "\u5355\u72EC\u64CD\u4F5C \u00B7 ").concat(b.title),
            });
        }
        if (b.type === "table") {
            for (var _a = 0, _b = b.actions; _a < _b.length; _a++) {
                var name_1 = _b[_a];
                var actionName = String(name_1 || "").trim();
                if (!actionName)
                    continue;
                out.push({
                    key: "table:".concat(b.id, ":").concat(actionName),
                    label: "".concat(prefix, "\u5217\u8868\u300C").concat(b.title, "\u300D\u00B7 ").concat(actionName),
                });
            }
        }
        if (b.type === "cardList") {
            for (var _c = 0, _d = b.actions; _c < _d.length; _c++) {
                var name_2 = _d[_c];
                var actionName = String(name_2 || "").trim();
                if (!actionName)
                    continue;
                out.push({
                    key: "cardList:".concat(b.id, ":").concat(actionName),
                    label: "".concat(prefix, "\u5361\u7247\u5217\u8868\u300C").concat(b.title, "\u300D\u00B7 ").concat(actionName),
                });
            }
        }
        if (b.type === "detail") {
            var formTitle = String(b.title || "表单").trim() || "表单";
            if (b.useSections) {
                for (var _e = 0, _f = b.sections || []; _e < _f.length; _e++) {
                    var s = _f[_e];
                    var secTitle = String(s.title || "信息块").trim() || "信息块";
                    for (var _g = 0, _h = s.actions || []; _g < _h.length; _g++) {
                        var name_3 = _h[_g];
                        var actionName = String(name_3 || "").trim();
                        if (!actionName)
                            continue;
                        out.push({
                            key: "detailSec:".concat(b.id, ":").concat(s.id, ":").concat(actionName),
                            label: "".concat(prefix, "\u8868\u5355\u300C").concat(formTitle, "\u300D\u00B7 \u5757\u300C").concat(secTitle, "\u300D\u00B7 ").concat(actionName),
                        });
                    }
                }
            }
            else {
                for (var _j = 0, _k = b.blockActions || []; _j < _k.length; _j++) {
                    var name_4 = _k[_j];
                    var actionName = String(name_4 || "").trim();
                    if (!actionName)
                        continue;
                    out.push({
                        key: "detailBlock:".concat(b.id, ":").concat(actionName),
                        label: "".concat(prefix, "\u8868\u5355\u300C").concat(formTitle, "\u300D\u00B7 \u5757\u64CD\u4F5C \u00B7 ").concat(actionName),
                    });
                }
            }
        }
    }
    return out;
}
/**
 * 从当前页区块收集可绑定的操作项（单独操作 + 列表 / 卡片列表 / 表单块操作）。
 * 含快捷入口「链接页面」内嵌的列表与卡片列表操作。
 */
function listActionBindOptions(blocks) {
    var out = collectActionBindOptionsFromBlocks(blocks);
    var seen = new Set(out.map(function (o) { return o.key; }));
    for (var _i = 0, blocks_2 = blocks; _i < blocks_2.length; _i++) {
        var b = blocks_2[_i];
        if (b.type !== "shortcut")
            continue;
        for (var _a = 0, _b = b.items || []; _a < _b.length; _a++) {
            var it = _b[_a];
            var pageBlocks = normalizeBlocks(it.linkPageBlocks);
            if (!pageBlocks.length)
                continue;
            var pageName = String(it.linkPageTitle || "").trim() ||
                String(it.label || "").trim() ||
                "链接页";
            for (var _c = 0, _d = collectActionBindOptionsFromBlocks(pageBlocks, "\u94FE\u63A5\u9875\u300C".concat(pageName, "\u300D")); _c < _d.length; _c++) {
                var opt = _d[_c];
                if (seen.has(opt.key))
                    continue;
                seen.add(opt.key);
                out.push(opt);
            }
        }
    }
    return out;
}
function describeFieldForPrd(f) {
    var _a;
    var req = f.required ? "必填" : "";
    var base = "".concat(f.label, "\uFF08").concat(CONTROL_LABEL[f.control] || f.control).concat(req ? "\u00B7".concat(req) : "", "\uFF09");
    if ((f.control === "select" ||
        f.control === "radio" ||
        f.control === "daterange") &&
        ((_a = f.options) === null || _a === void 0 ? void 0 : _a.length)) {
        return "".concat(base, "[").concat(f.options.join("/"), "]");
    }
    return base;
}
function normalizeFieldControl(raw) {
    if (raw === "select" ||
        raw === "radio" ||
        raw === "date" ||
        raw === "daterange" ||
        raw === "disabled" ||
        raw === "attachment") {
        return raw;
    }
    return "input";
}
/** 下拉枚举值：去空白、去空串 */
function normalizeFieldOptions(raw) {
    if (!Array.isArray(raw))
        return undefined;
    var opts = raw.map(function (x) { return String(x !== null && x !== void 0 ? x : "").trim(); }).filter(Boolean);
    return opts.length ? opts : undefined;
}
function parseBuilderQueryField(raw) {
    if (!raw || typeof raw !== "object")
        return null;
    var x = raw;
    var control = normalizeFieldControl(x.control);
    var field = {
        id: String(x.id || uid("f")),
        label: String(x.label || "字段"),
        control: control,
        required: Boolean(x.required),
        sample: x.sample == null ? "" : String(x.sample),
    };
    if (control === "select" || control === "radio") {
        field.options = normalizeFieldOptions(x.options) || ["选项1", "选项2"];
    }
    else if (control === "daterange") {
        field.options =
            normalizeFieldOptions(x.options) || __spreadArray([], exports.DEFAULT_DATERANGE_TYPE_OPTIONS, true);
    }
    return field;
}
/** 去掉标签尾部说明（如「需求名称（模糊）」→「需求名称」），贴近手建短标签 */
function shortenQueryFieldLabel(label) {
    return String(label || "")
        .trim()
        .replace(/[:：]\s*$/, "")
        .replace(/[（(][^）)]*[）)]\s*$/g, "")
        .trim();
}
/** 像「创建时间 / 更新日期」这类应并入手建「时间」区间控件的标签 */
var QUERY_TIME_TYPE_LABEL_RE = /^(创建|更新|完成|修改|申请|下单|提交|审核|生效|截止|开始|结束|注册|登录)?(时间|日期)$/;
function isQueryTimeTypeLabel(label) {
    var t = shortenQueryFieldLabel(label);
    return QUERY_TIME_TYPE_LABEL_RE.test(t) || /^(时间|日期)$/.test(t);
}
/**
 * 查询字段对齐手建排版：
 * - 多个时间/日期筛选项合并为一个 daterange，外层标签固定「时间」，类型进左侧下拉
 * - 去掉标签尾部（模糊）等括注，避免 72px 标签位被撑乱
 * - 时间区间与前两个筛选项凑满一行（4 列网格里区间占 2 列，同手建默认）
 */
function canonicalizeQueryFields(fields) {
    var list = Array.isArray(fields) ? fields : [];
    if (!list.length)
        return list;
    var nonTime = [];
    var typeOpts = [];
    var timeSeed = null;
    var pushType = function (name) {
        var t = shortenQueryFieldLabel(name);
        if (!t || /^(时间|日期)$/.test(t))
            return;
        if (!typeOpts.includes(t))
            typeOpts.push(t);
    };
    for (var _i = 0, list_1 = list; _i < list_1.length; _i++) {
        var f = list_1[_i];
        var label = shortenQueryFieldLabel(f.label);
        var isTimeControl = f.control === "date" || f.control === "daterange";
        var isTimeLabel = isQueryTimeTypeLabel(label);
        if (isTimeControl || isTimeLabel) {
            if (!timeSeed)
                timeSeed = f;
            if (label)
                pushType(label);
            for (var _a = 0, _b = f.options || []; _a < _b.length; _a++) {
                var o = _b[_a];
                pushType(String(o || ""));
            }
            var sample_1 = String(f.sample || "").trim();
            if (sample_1)
                pushType(sample_1);
            continue;
        }
        nonTime.push(__assign(__assign({}, f), { label: label || f.label }));
    }
    if (!timeSeed && !typeOpts.length)
        return nonTime;
    var options = typeOpts.length > 0
        ? __spreadArray(__spreadArray([], typeOpts, true), exports.DEFAULT_DATERANGE_TYPE_OPTIONS.filter(function (o) { return !typeOpts.includes(o); }), true) : __spreadArray([], exports.DEFAULT_DATERANGE_TYPE_OPTIONS, true);
    var sampleRaw = String((timeSeed === null || timeSeed === void 0 ? void 0 : timeSeed.sample) || "").trim();
    var sample = (sampleRaw && options.includes(sampleRaw) && sampleRaw) ||
        (typeOpts[0] && options.includes(typeOpts[0]) && typeOpts[0]) ||
        options[0] ||
        "";
    var timeField = {
        id: (timeSeed === null || timeSeed === void 0 ? void 0 : timeSeed.id) || uid("f"),
        label: "时间",
        control: "daterange",
        options: options,
        required: Boolean(timeSeed === null || timeSeed === void 0 ? void 0 : timeSeed.required),
        sample: sample,
    };
    // 4 列网格里 daterange 占 2 列：前两个普通项 + 时间 = 刚好一行（同手建）
    if (nonTime.length <= 2)
        return __spreadArray(__spreadArray([], nonTime, true), [timeField], false);
    return __spreadArray(__spreadArray(__spreadArray([], nonTime.slice(0, 2), true), [timeField], false), nonTime.slice(2), true);
}
/** 仅图片转原型 / 系统组件生成时调用：规范化查询字段，不要在打开已有原型时跑 */
function applyQueryFieldCanonicalization(blocks) {
    return (Array.isArray(blocks) ? blocks : []).map(function (b) {
        if (b.type !== "query")
            return b;
        return __assign(__assign({}, b), { fields: canonicalizeQueryFields(b.fields) });
    });
}
/** 字段预览示例：优先配置的 sample */
function fieldPreviewSample(f, fallback) {
    if (fallback === void 0) { fallback = ""; }
    var s = String(f.sample || "").trim();
    return s || fallback;
}
/** 字段标签 HTML（必填时红色 *） */
function renderFieldLabelHtml(f) {
    var star = f.required
        ? "<span class=\"pm-required\" aria-hidden=\"true\">*</span>"
        : "";
    return "<label>".concat(star).concat(esc(f.label), "</label>");
}
/** 下拉 HTML：有自定义枚举用自定义，否则占位 */
function renderSelectControlHtml(f, emptyLabel) {
    if (emptyLabel === void 0) { emptyLabel = "请选择"; }
    var opts = (f.options || []).map(function (o) { return String(o).trim(); }).filter(Boolean);
    var use = opts.length ? opts : ["选项1", "选项2"];
    var sample = String(f.sample || "").trim();
    var selected = sample && use.includes(sample) ? sample : "";
    return "<select><option value=\"\">".concat(esc(emptyLabel), "</option>").concat(use
        .map(function (o) {
        var sel = o === selected ? " selected" : "";
        return "<option value=\"".concat(esc(o), "\"").concat(sel, ">").concat(esc(o), "</option>");
    })
        .join(""), "</select>");
}
/** 单选 HTML：平铺选项，示例值匹配则勾选 */
function renderRadioControlHtml(f) {
    var opts = (f.options || []).map(function (o) { return String(o).trim(); }).filter(Boolean);
    var use = opts.length ? opts : ["选项1", "选项2"];
    var sample = String(f.sample || "").trim();
    var checked = sample && use.includes(sample) ? sample : use[0] || "";
    var name = "pm-radio-".concat(esc(f.id || "f"));
    return "<div class=\"pm-radio-group\" role=\"radiogroup\" aria-label=\"".concat(esc(f.label), "\">").concat(use
        .map(function (o, i) {
        var id = "".concat(name, "-").concat(i);
        var isOn = o === checked;
        return "<label class=\"pm-radio-option\" for=\"".concat(id, "\"><input id=\"").concat(id, "\" type=\"radio\" name=\"").concat(name, "\" value=\"").concat(esc(o), "\"").concat(isOn ? " checked" : "", " /><span>").concat(esc(o), "</span></label>");
    })
        .join(""), "</div>");
}
/** 附件：上传图片的正方形占位（原型示意，不可真实上传） */
function renderAttachmentControlHtml() {
    return "<div class=\"pm-upload-square\" data-pm-control=\"attachment\" role=\"img\" aria-label=\"\u4E0A\u4F20\u56FE\u7247\" title=\"\u4E0A\u4F20\u56FE\u7247\">\n  <span class=\"pm-upload-plus\" aria-hidden=\"true\">+</span>\n  <span class=\"pm-upload-hint\">\u4E0A\u4F20\u56FE\u7247</span>\n</div>";
}
/**
 * 识别手建原型结构，供「根据原型生成 PRD」写入 Brief / 表单上下文
 */
function describeScopePrototypeForPrd(input) {
    var title = String(input.scopeTitle || "未命名").trim() || "未命名";
    var kind = input.surfaceKind === "modal"
        ? "弹窗"
        : input.surfaceKind === "drawer"
            ? "抽屉"
            : "页面";
    var platform = input.platform === "mobile" ? "mobile" : "web";
    var blocks = input.blocks || [];
    var lines = [
        "\u5F71\u54CD\u8303\u56F4\uFF1A".concat(title),
        "\u5F62\u6001\uFF1A".concat(kind),
        "\u7AEF\uFF1A".concat(platform === "mobile" ? "移动端" : "Web端"),
    ];
    var menus = blocks.filter(function (b) { return b.type === "menu"; });
    if (menus.length) {
        if (platform === "mobile") {
            lines.push("\u5E95\u90E8\u83DC\u5355\uFF1A".concat(menus.map(function (m) { return m.title || "未命名"; }).join("、")));
        }
        else {
            lines.push("菜单：");
            var l1_2 = menus.filter(function (m) { return m.menuLevel !== "2"; });
            var l2 = menus.filter(function (m) { return m.menuLevel === "2"; });
            var _loop_1 = function (p) {
                lines.push("- \u4E00\u7EA7\uFF1A".concat(p.title));
                for (var _j = 0, _k = l2.filter(function (x) { return x.parentMenuId === p.id; }); _j < _k.length; _j++) {
                    var c = _k[_j];
                    lines.push("  - \u4E8C\u7EA7\uFF1A".concat(c.title));
                }
            };
            for (var _i = 0, l1_1 = l1_2; _i < l1_1.length; _i++) {
                var p = l1_1[_i];
                _loop_1(p);
            }
            for (var _a = 0, _b = l2.filter(function (x) { return !l1_2.some(function (p) { return p.id === x.parentMenuId; }); }); _a < _b.length; _a++) {
                var c = _b[_a];
                lines.push("- \u4E8C\u7EA7\uFF08\u672A\u6302\u7236\u7EA7\uFF09\uFF1A".concat(c.title));
            }
        }
    }
    var queries = blocks.filter(function (b) { return b.type === "query"; });
    for (var _c = 0, queries_1 = queries; _c < queries_1.length; _c++) {
        var q = queries_1[_c];
        var fields = q.fields
            .map(function (f) { return describeFieldForPrd(f); })
            .join("、");
        lines.push("\u67E5\u8BE2\u6761\u4EF6\uFF1A".concat(fields || "（未配置字段）"));
    }
    var actions = blocks.filter(function (b) { return b.type === "action"; });
    if (actions.length) {
        lines.push("\u64CD\u4F5C\u9879\uFF1A".concat(actions
            .map(function (a) {
            var open = a.modalSurfaceId
                ? "\uFF08\u6253\u5F00\u5F39\u7A97 ".concat(a.modalSurfaceId, "\uFF09")
                : "";
            return "".concat(a.title).concat(open);
        })
            .join("、")));
    }
    var tables = blocks.filter(function (b) { return b.type === "table"; });
    for (var _d = 0, tables_1 = tables; _d < tables_1.length; _d++) {
        var t = tables_1[_d];
        var cols = t.columns.map(function (c) { return c.label; }).join("、");
        var ops = t.actions.length ? t.actions.join("、") : "无";
        var binds = Object.entries(t.actionModals || {})
            .map(function (_a) {
            var k = _a[0], v = _a[1];
            return "".concat(k, "\u2192\u5F39\u7A97").concat(v);
        })
            .join("；");
        lines.push("\u5217\u8868\u300C".concat(t.title, "\u300D\uFF1A\u5217 ").concat(cols || "无", "\uFF1B\u884C\u64CD\u4F5C ").concat(ops).concat(binds ? "\uFF1B\u5F39\u7A97\u7ED1\u5B9A ".concat(binds) : ""));
    }
    var modals = blocks.filter(function (b) { return b.type === "modal"; });
    for (var _e = 0, modals_1 = modals; _e < modals_1.length; _e++) {
        var m = modals_1[_e];
        var variant = m.modalVariant === "form" ? "表单弹窗" : "提示弹窗";
        var bind = m.bindActionKey ? "\uFF1B\u7531\u64CD\u4F5C ".concat(m.bindActionKey, " \u6253\u5F00") : "";
        if (m.modalVariant === "form") {
            var fields = (m.fields || [])
                .map(function (f) { return describeFieldForPrd(f); })
                .join("、");
            lines.push("\u5F39\u7A97\u300C".concat(m.title, "\u300D\uFF1A").concat(variant, "\uFF1B\u5B57\u6BB5 ").concat(fields || "无").concat(bind));
        }
        else {
            var body = (m.bodyText || "").trim().slice(0, 80);
            lines.push("\u5F39\u7A97\u300C".concat(m.title, "\u300D\uFF1A").concat(variant, "\uFF1B\u63D0\u793A\u300C").concat(body || "（空）", "\u300D").concat(bind));
        }
    }
    var details = blocks.filter(function (b) { return b.type === "detail"; });
    for (var _f = 0, details_1 = details; _f < details_1.length; _f++) {
        var d = details_1[_f];
        var ops = (d.actions || []).join("、") || "无";
        var bindKeys = detailActionKeys(d);
        var bind = bindKeys.length ? "\uFF1B\u7531\u64CD\u4F5C ".concat(bindKeys.join("、"), " \u6253\u5F00") : "";
        if (d.useSections && (d.sections || []).length) {
            var secText = (d.sections || [])
                .map(function (s) {
                var fields = (s.fields || [])
                    .map(function (f) { return describeFieldForPrd(f); })
                    .join("、");
                var lists = (s.lists || [])
                    .map(function (l) {
                    var cols = (l.columns || [])
                        .map(function (c) { return describeListColumnForPrd(c); })
                        .join("、");
                    return "\u5217\u8868\u300C".concat(l.title, "\u300D\u5217:").concat(cols || "无", "\uFF1B\u9876\u680F\u64CD\u4F5C ").concat((l.toolbarActions || ["新增"]).join("/") || "无", "\uFF1B\u884C\u5185 ").concat((l.rowActions || ["编辑", "删除"]).join("/") || "无");
                })
                    .join("；");
                var body = [fields ? "\u5B57\u6BB5 ".concat(fields) : "", lists]
                    .filter(Boolean)
                    .join("；");
                var blockOps = (s.actions || [])
                    .map(function (a) { return String(a).trim(); })
                    .filter(Boolean)
                    .join("/");
                return "\u3010".concat(s.title || "未命名块", "\u3011").concat(body || "空").concat(blockOps ? "\uFF1B\u5757\u64CD\u4F5C ".concat(blockOps) : "");
            })
                .join("；");
            lines.push("\u8868\u5355\u300C".concat(d.title, "\u300D\uFF1A").concat((d.interactType || "modal") === "page" ? "整页" : "弹窗", "\uFF1B\u5206\u5757\uFF1B\u4E00\u884C ").concat(d.fieldsPerRow || 2, " \u5217\uFF1B").concat(secText, "\uFF1B\u64CD\u4F5C ").concat(ops).concat(bind));
        }
        else {
            var fields = (d.fields || [])
                .map(function (f) { return describeFieldForPrd(f); })
                .join("、");
            var lists = (d.lists || [])
                .map(function (l) {
                var cols = (l.columns || [])
                    .map(function (c) { return describeListColumnForPrd(c); })
                    .join("、");
                return "\u5217\u8868\u300C".concat(l.title, "\u300D\u5217:").concat(cols || "无", "\uFF1B\u9876\u680F\u64CD\u4F5C ").concat((l.toolbarActions || ["新增"]).join("/") || "无", "\uFF1B\u884C\u5185 ").concat((l.rowActions || ["编辑", "删除"]).join("/") || "无");
            })
                .join("；");
            var blockOps = (d.blockActions || [])
                .map(function (a) { return String(a).trim(); })
                .filter(Boolean)
                .join("/");
            lines.push("\u8868\u5355\u300C".concat(d.title, "\u300D\uFF1A").concat((d.interactType || "modal") === "page" ? "整页" : "弹窗", "\uFF1B\u4E00\u884C ").concat(d.fieldsPerRow || 2, " \u5217\uFF1B\u5B57\u6BB5 ").concat(fields || "无").concat(lists ? "\uFF1B".concat(lists) : "").concat(blockOps ? "\uFF1B\u5757\u64CD\u4F5C ".concat(blockOps) : "", "\uFF1B\u64CD\u4F5C ").concat(ops).concat(bind));
        }
    }
    if (blocks.some(function (b) { return b.type === "back"; })) {
        lines.push("顶部导航：左侧返回");
    }
    var pageTitleBlock = blocks.find(function (b) {
        return b.type === "pageTitle";
    });
    if (pageTitleBlock) {
        lines.push("\u9875\u9762\u6807\u9898\uFF1A".concat(pageTitleBlock.title || "（空）"));
    }
    var shortcuts = blocks.filter(function (b) {
        return b.type === "shortcut";
    });
    for (var _g = 0, shortcuts_1 = shortcuts; _g < shortcuts_1.length; _g++) {
        var s = shortcuts_1[_g];
        var items = (s.items || [])
            .map(function (it) {
            var badge = String(it.badge || "").trim();
            var link = String(it.linkPageTitle || "").trim();
            var base = badge ? "".concat(it.label, "(\u89D2\u6807").concat(badge, ")") : it.label;
            return link ? "".concat(base, "\u2192").concat(link) : base;
        })
            .filter(Boolean)
            .join("、");
        lines.push("\u5FEB\u6377\u5361\u7247\u300C".concat(s.title || "未命名", "\u300D\uFF1A").concat(items || "无入口"));
    }
    var cardLists = blocks.filter(function (b) {
        return b.type === "cardList";
    });
    for (var _h = 0, cardLists_1 = cardLists; _h < cardLists_1.length; _h++) {
        var c = cardLists_1[_h];
        var fields = (c.fields || [])
            .map(function (f) { return (f.highlight ? "".concat(f.label, "(\u9AD8\u4EAE)") : f.label); })
            .filter(Boolean)
            .join("、");
        var ops = (c.actions || []).filter(Boolean).join("/") || "无";
        lines.push("\u5361\u7247\u5217\u8868\u300C".concat(c.title || "未命名", "\u300D\uFF1A\u5B57\u6BB5 ").concat(fields || "无", "\uFF1B\u65F6\u95F4 ").concat(c.timeSample || "无", "\uFF1B\u64CD\u4F5C ").concat(ops));
    }
    if (!menus.length &&
        !queries.length &&
        !actions.length &&
        !tables.length &&
        !modals.length &&
        !details.length &&
        !blocks.some(function (b) { return b.type === "back"; }) &&
        !pageTitleBlock &&
        !shortcuts.length &&
        !cardLists.length) {
        lines.push("（当前页尚未识别到菜单/查询/操作/列表/弹窗/详情组件）");
    }
    return lines.join("\n");
}
/** 当前页已有的一级菜单（供二级菜单选择父级） */
function listParentMenuOptions(blocks, 
/** 编辑时排除自身，避免把自己设成父级 */
excludeId) {
    return blocks
        .filter(function (b) {
        return b.type === "menu" &&
            String(b.menuLevel) !== "2" &&
            (!excludeId || b.id !== excludeId);
    })
        .map(function (b) { return ({ id: b.id, label: b.title || "未命名菜单" }); });
}
/**
 * 移动端菜单一律拍平为底栏项（无一级/二级）
 */
function flattenMenusForMobile(blocks) {
    return blocks.map(function (b) {
        return b.type === "menu"
            ? __assign(__assign({}, b), { menuLevel: "1", parentMenuId: null }) : b;
    });
}
/**
 * 从原型 HTML 解析菜单区块：
 * - Web：侧栏 is-l1 / is-l2
 * - 移动端：底栏 pm-tab-item
 */
function extractMenuBlocksFromHtml(html) {
    var _a, _b;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var out = [];
    var seen = new Set();
    // 移动端底栏：扁平菜单
    var tabRe = /<(?:span|div)\b([^>]*\bpm-tab-item\b[^>]*\bdata-pm-block-type=["']menu["'][^>]*)>([\s\S]*?)<\/(?:span|div)>/gi;
    var tm;
    while ((tm = tabRe.exec(src))) {
        var attrs = tm[1] || "";
        var id = (_a = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id || seen.has(id))
            continue;
        var title = String(tm[2] || "")
            .replace(/<[^>]+>/g, "")
            .trim();
        seen.add(id);
        out.push({
            id: id,
            type: "menu",
            title: title || "菜单",
            menuLevel: "1",
            parentMenuId: null,
        });
    }
    if (out.length)
        return out;
    // Web 侧栏：逐个 menu 节点；二级在后续再根据邻近一级补 parent
    var itemRe = /<div\b([^>]*\bdata-pm-block-type=["']menu["'][^>]*)>([\s\S]*?)<\/div>/gi;
    var hits = [];
    var m;
    while ((m = itemRe.exec(src))) {
        var attrs = m[1] || "";
        var id = (_b = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1];
        if (!id || seen.has(id))
            continue;
        var level = /\bis-l2\b/i.test(attrs) ? "2" : "1";
        // 仅认带 is-l1 / is-l2 的项，避免误伤
        if (!/\bis-l1\b/i.test(attrs) && !/\bis-l2\b/i.test(attrs))
            continue;
        var title = String(m[2] || "")
            .replace(/<[^>]+>/g, "")
            .trim();
        seen.add(id);
        hits.push({ id: id, title: title || "菜单", level: level, index: m.index });
    }
    // 每个二级挂到它前面最近的一个一级
    var lastL1 = null;
    for (var _i = 0, hits_1 = hits; _i < hits_1.length; _i++) {
        var h = hits_1[_i];
        if (h.level === "1") {
            lastL1 = h.id;
            out.push({
                id: h.id,
                type: "menu",
                title: h.title,
                menuLevel: "1",
                parentMenuId: null,
            });
        }
        else {
            out.push({
                id: h.id,
                type: "menu",
                title: h.title,
                menuLevel: "2",
                parentMenuId: lastL1,
            });
        }
    }
    return out;
}
/** 草稿缺菜单时，用原型 HTML 补齐（不覆盖已有同 id） */
function mergeMenuBlocksFromHtml(blocks, html) {
    var fromHtml = extractMenuBlocksFromHtml(html);
    if (!fromHtml.length)
        return blocks;
    var have = new Set(blocks.filter(function (b) { return b.type === "menu"; }).map(function (b) { return b.id; }));
    var missing = fromHtml.filter(function (m) { return !have.has(m.id); });
    if (!missing.length)
        return blocks;
    return sortBlocksForScreen(__spreadArray(__spreadArray([], blocks, true), missing, true));
}
/** 从顶栏解析「返回」组件 */
function extractBackBlocksFromHtml(html) {
    var _a, _b;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var out = [];
    var seen = new Set();
    var re = /<span\b([^>]*\bdata-pm-block-type=["']back["'][^>]*)>([\s\S]*?)<\/span>/gi;
    var m;
    while ((m = re.exec(src))) {
        var attrs = m[1] || "";
        var id = (_a = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        var title = ((_b = attrs.match(/\b(?:aria-label|title)=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) || "返回";
        out.push({ id: id, type: "back", title: String(title) });
    }
    return out;
}
function mergeBackBlocksFromHtml(blocks, html) {
    if (blocks.some(function (b) { return b.type === "back"; }))
        return blocks;
    var fromHtml = extractBackBlocksFromHtml(html);
    if (!fromHtml.length)
        return blocks;
    // 顶栏只保留一个返回
    return sortBlocksForScreen(__spreadArray(__spreadArray([], blocks, true), [fromHtml[0]], false));
}
/** 从顶栏解析「页面标题」组件 */
function extractPageTitleBlocksFromHtml(html) {
    var _a;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var out = [];
    var seen = new Set();
    var re = /<span\b([^>]*\bdata-pm-block-type=["']pageTitle["'][^>]*)>([\s\S]*?)<\/span>/gi;
    var m;
    while ((m = re.exec(src))) {
        var attrs = m[1] || "";
        var id = (_a = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        var title = String(m[2] || "")
            .replace(/<[^>]+>/g, "")
            .trim();
        out.push({ id: id, type: "pageTitle", title: title || "页面标题" });
    }
    return out;
}
function mergePageTitleBlocksFromHtml(blocks, html) {
    if (blocks.some(function (b) { return b.type === "pageTitle"; }))
        return blocks;
    var fromHtml = extractPageTitleBlocksFromHtml(html);
    if (!fromHtml.length)
        return blocks;
    return sortBlocksForScreen(__spreadArray(__spreadArray([], blocks, true), [fromHtml[0]], false));
}
/**
 * 从原型 HTML 解析单独操作按钮（绑定草稿丢失时仍能绑弹窗）
 */
function extractActionBlocksFromHtml(html) {
    var _a;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var out = [];
    var seen = new Set();
    var hasQuery = /\bdata-pm-block-type=["']query["']/i.test(src);
    var re = /<button\b([^>]*\bdata-pm-block-type=["']action["'][^>]*)>([\s\S]*?)<\/button>/gi;
    var m;
    while ((m = re.exec(src))) {
        var attrs = m[1] || "";
        var id = (_a = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        var title = String(m[2] || "")
            .replace(/<[^>]+>/g, "")
            .replace(/^[＋+]\s*/, "")
            .trim();
        // 查询组件自带查询/重置：勿把同名工具栏按钮再解析成操作项（会触发回填死循环）
        if (hasQuery && /^(查询|重置|搜索)$/.test(title))
            continue;
        var style = /\bbtn-primary\b/i.test(attrs) ? "primary" : "default";
        var modalSurfaceId = extractBoundSurfaceIdFromAttrs(attrs);
        out.push({
            id: id,
            type: "action",
            title: title || "操作",
            style: style,
            modalSurfaceId: modalSurfaceId,
        });
    }
    return out;
}
/**
 * 从原型 HTML 去掉与查询组件重复的「查询/重置/搜索」操作按钮，
 * 避免回填绑定 ↔ 页面按钮互相喂养导致疯狂保存、界面闪烁。
 */
function stripRedundantQueryActionButtonsFromHtml(html) {
    var s = String(html || "");
    if (!s.trim())
        return s;
    if (!/\bdata-pm-block-type=["']query["']/i.test(s))
        return s;
    return s.replace(/<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>\s*(?:查询|重置|搜索)\s*<\/button>/gi, "");
}
/** 从按钮 attrs/onclick 解析绑定表面 id（整页表单 / 弹窗） */
function extractBoundSurfaceIdFromAttrs(attrs) {
    var _a, _b, _c, _d;
    var src = String(attrs || "");
    if (!src.trim())
        return null;
    return (((_a = src.match(/pmOpenBoundSurface\(\s*['"]([^'"]+)['"]\s*\)/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
        ((_b = src.match(/openPmSurface\(\s*['"]([^'"]+)['"]\s*\)/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
        ((_c = src.match(/openModal\(\s*['"]([^'"]+)['"]\s*\)/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
        ((_d = src.match(/switchScreen\(\s*['"]([^'"]+)['"]\s*\)/i)) === null || _d === void 0 ? void 0 : _d[1]) ||
        null);
}
function stripHtmlText(html) {
    return String(html || "")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
}
/** 还原 HTML 属性里的转义（data-tip / data-pm-col-help） */
function unescapeHtmlAttr(s) {
    return String(s || "")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&");
}
/** 从表头单元格解析列名、必填与问号提示 */
function parseColumnLabelAndHelp(thAttrs, thInner) {
    var _a, _b, _c, _d;
    var attrs = String(thAttrs || "");
    var inner = String(thInner || "");
    var required = /\bdata-pm-col-required=["'](?:1|true)["']/i.test(attrs) ||
        /\bpm-required\b/i.test(inner);
    var helpAttr = (_a = attrs.match(/\bdata-pm-col-help=["']([^"']*)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
    var helpSpan = ((_b = inner.match(/<span\b[^>]*\bpm-col-help\b[^>]*\bdata-tip=["']([^"']*)["'][^>]*>/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
        ((_c = inner.match(/<span\b[^>]*\bdata-tip=["']([^"']*)["'][^>]*\bpm-col-help\b[^>]*>/i)) === null || _c === void 0 ? void 0 : _c[1]);
    var helpText = unescapeHtmlAttr(helpAttr || helpSpan || "").trim();
    var labelSpan = (_d = inner.match(/<span\b[^>]*\bpm-col-label-text\b[^>]*>([\s\S]*?)<\/span>/i)) === null || _d === void 0 ? void 0 : _d[1];
    var label = stripHtmlText(labelSpan !== null && labelSpan !== void 0 ? labelSpan : inner)
        .replace(/^\*\s*/, "")
        .replace(/\s*\?\s*$/, "")
        .trim();
    var out = { label: label || "列" };
    if (required)
        out.required = true;
    if (helpText) {
        out.helpTip = true;
        out.helpText = helpText;
    }
    return out;
}
function classTokensOfOpenTag(openTag) {
    var _a;
    var cls = ((_a = String(openTag || "").match(/\bclass\s*=\s*["']([^"']*)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
    return cls.split(/\s+/).filter(Boolean);
}
function openTagHasClass(openTag, name) {
    return classTokensOfOpenTag(openTag).includes(name);
}
function parseDetailItemsFromHtml(body) {
    var _a, _b, _c, _d, _e;
    var src = String(body || "");
    var out = [];
    // 系统：pm-detail-item；AI 自由表单：form-item
    var itemRe = /<div\b[^>]*>/gi;
    var m;
    while ((m = itemRe.exec(src))) {
        var open_1 = m[0];
        var isSystem = openTagHasClass(open_1, "pm-detail-item");
        var isAiForm = openTagHasClass(open_1, "form-item") ||
            openTagHasClass(open_1, "modal-form-item");
        if (!isSystem && !isAiForm)
            continue;
        var range = findBalancedElementAt(src, "div", m.index);
        if (!range)
            continue;
        var item = src.slice(range.start, range.end);
        var controlRaw = ((_a = item.match(/\bdata-pm-control=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (!controlRaw) {
            if (/<select\b/i.test(item))
                controlRaw = "select";
            else if (/type=["']date["']/i.test(item))
                controlRaw = "date";
            else if (/\breadonly\b|\bdisabled\b/i.test(item))
                controlRaw = "disabled";
            else
                controlRaw = "input";
        }
        var allowed = [
            "input",
            "select",
            "disabled",
            "date",
            "daterange",
            "radio",
            "attachment",
        ];
        var control = (allowed.includes(controlRaw)
            ? controlRaw
            : "input");
        var label = stripHtmlText(((_b = item.match(/<label\b[^>]*>([\s\S]*?)<\/label>/i)) === null || _b === void 0 ? void 0 : _b[1]) || "")
            .replace(/^\*\s*/, "")
            .replace(/\*$/, "")
            .trim();
        if (!label) {
            itemRe.lastIndex = range.end;
            continue;
        }
        var required = /\bpm-required\b/i.test(item) ||
            /\breq\b/i.test(item) ||
            /\*/.test(((_c = item.match(/<label\b[^>]*>([\s\S]*?)<\/label>/i)) === null || _c === void 0 ? void 0 : _c[1]) || "");
        var options = __spreadArray([], item.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi), true).map(function (x) { return stripHtmlText(x[1]); })
            .filter(function (t) { return t && t !== "请选择" && !/^请选择/.test(t); });
        var sample = ((_d = item.match(/<input\b[^>]*\bvalue=["']([^"']*)["']/i)) === null || _d === void 0 ? void 0 : _d[1]) ||
            ((_e = item.match(/<option\b[^>]*\bselected\b[^>]*>([\s\S]*?)<\/option>/i)) === null || _e === void 0 ? void 0 : _e[1]) ||
            "";
        out.push({
            id: uid("f"),
            label: label,
            control: control,
            required: required,
            options: control === "select" || control === "radio" ? options : undefined,
            sample: stripHtmlText(sample),
        });
        itemRe.lastIndex = range.end;
    }
    return out;
}
/**
 * 是否详情内嵌列表根节点。
 * 不能用 `\bpm-detail-list\b`：JS 里 `-` 也算词界，会误匹配
 * `pm-detail-list-toolbar` / `pm-detail-list-toolbar-actions`，
 * 每次编辑回填都会凭空多出「名称/状态」列表。
 */
function isDetailListRootOpenTag(openTag) {
    var tag = String(openTag || "");
    if (/\bdata-pm-detail-list\s*=/i.test(tag))
        return true;
    // 系统列表根；AI 表单里常见裸 pm-table-scroll 包表格；移动端 WeUI 为 pm-mp-form-list
    return (openTagHasClass(tag, "pm-detail-list") ||
        openTagHasClass(tag, "pm-mp-form-list") ||
        openTagHasClass(tag, "pm-table-scroll"));
}
/** 表头「操作」是渲染出来的行内操作列，不应再当数据列回填（否则会越存越多） */
function detailListHeadersToColumns(headers) {
    var labels = headers
        .map(function (h) { return ({
        label: String(h.label || "").trim(),
        required: Boolean(h.required),
        helpTip: Boolean(h.helpTip),
        helpText: String(h.helpText || "").trim(),
    }); })
        .filter(function (h) { return h.label && h.label !== "操作"; });
    if (!labels.length) {
        return [
            { id: uid("c"), label: "名称", mode: "input" },
            { id: uid("c"), label: "状态", mode: "readonly" },
        ];
    }
    return labels.map(function (h) { return (__assign(__assign({ id: uid("c"), label: h.label || "列", mode: "readonly" }, (h.required ? { required: true } : {})), (h.helpTip && h.helpText
        ? { helpTip: true, helpText: h.helpText }
        : {}))); });
}
/** 移动端 WeUI 表单列表：无 table，从首行 label / data-pm-list-col 回填列 */
function parseWeuiDetailListFromHtml(listHtml) {
    var _a, _b, _c, _d, _e, _f;
    var src = String(listHtml || "");
    if (!/\bpm-mp-form-list\b/i.test(src) && !/\bdata-pm-detail-list\s*=/i.test(src)) {
        return null;
    }
    // 已是 Web 表格列表则走 table 路径
    if (/<table\b[^>]*>[\s\S]*?<thead\b/i.test(src))
        return null;
    var firstItem = ((_a = src.match(/<div\b[^>]*\bpm-mp-form-list-item\b[^>]*>([\s\S]*?)<\/div>/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
    var labelRows = __spreadArray([], firstItem.matchAll(/<div\b([^>]*\bdata-pm-list-col=["']([^"']+)["'][^>]*)>[\s\S]*?<span\b[^>]*\bpm-mp-form-label\b[^>]*>([\s\S]*?)<\/span>/gi), true);
    var columns = [];
    var seen = new Set();
    for (var _i = 0, labelRows_1 = labelRows; _i < labelRows_1.length; _i++) {
        var m = labelRows_1[_i];
        var modeRaw = String(m[2] || "readonly").toLowerCase();
        var mode = modeRaw === "input"
            ? "input"
            : modeRaw === "select"
                ? "select"
                : modeRaw === "pick"
                    ? "pick"
                    : "readonly";
        var rowAttrs = String(m[1] || "");
        var labelHtml = String(m[3] || "");
        var helpText = unescapeHtmlAttr(((_b = rowAttrs.match(/\bdata-pm-col-help=["']([^"']*)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
            ((_c = labelHtml.match(/\bdata-tip=["']([^"']*)["']/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
            "").trim();
        var required = /\bdata-pm-col-required=["'](?:1|true)["']/i.test(rowAttrs) ||
            /\bpm-required\b/i.test(labelHtml);
        var label = stripHtmlText(labelHtml)
            .replace(/[：:]\s*$/, "")
            .replace(/^\*\s*/, "")
            .replace(/\s*\?\s*$/, "")
            .trim();
        if (!label || label === "操作" || seen.has(label))
            continue;
        seen.add(label);
        columns.push(__assign(__assign({ id: uid("c"), label: label, mode: mode }, (required ? { required: true } : {})), (helpText ? { helpTip: true, helpText: helpText } : {})));
    }
    // 兜底：无 data-pm-list-col 时只抽 label 文案
    if (!columns.length) {
        for (var _g = 0, _h = firstItem.matchAll(/<span\b[^>]*\bpm-mp-form-label\b[^>]*>([\s\S]*?)<\/span>/gi); _g < _h.length; _g++) {
            var m = _h[_g];
            var label = stripHtmlText(m[1] || "")
                .replace(/[：:]\s*$/, "")
                .replace(/^\*\s*/, "")
                .trim();
            if (!label || label === "操作" || seen.has(label))
                continue;
            seen.add(label);
            columns.push({ id: uid("c"), label: label, mode: "readonly" });
        }
    }
    if (!columns.length)
        return null;
    var title = stripHtmlText(((_d = src.match(/<div\b[^>]*\bpm-mp-form-list-hd\b[^>]*>[\s\S]*?<span\b[^>]*>([\s\S]*?)<\/span>/i)) === null || _d === void 0 ? void 0 : _d[1]) || "") || "列表信息";
    var toolbarChunk = (_e = src.match(/pm-mp-form-list-hd[\s\S]*?<\/div>/i)) === null || _e === void 0 ? void 0 : _e[0];
    var toolbarActions = toolbarChunk
        ? __spreadArray([], toolbarChunk.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (b) { return stripHtmlText(b[1]); })
            .filter(Boolean)
        : [];
    var opsChunk = (_f = firstItem.match(/pm-mp-form-row-actions[\s\S]*?<\/div>/i)) === null || _f === void 0 ? void 0 : _f[0];
    var rowActions = opsChunk
        ? __spreadArray([], opsChunk.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (b) { return stripHtmlText(b[1]); })
            .filter(Boolean)
        : [];
    return {
        id: uid("dl"),
        title: title,
        columns: columns,
        toolbarActions: toolbarActions,
        rowActions: rowActions,
    };
}
function parseDetailListsFromHtml(body) {
    var _a, _b, _c, _d, _e, _f;
    var src = String(body || "");
    var out = [];
    var listRe = /<div\b[^>]*>/gi;
    var m;
    var _loop_2 = function () {
        if (!isDetailListRootOpenTag(m[0]))
            return "continue";
        var range = findBalancedElementAt(src, "div", m.index);
        if (!range)
            return "continue";
        var listHtml = src.slice(range.start, range.end);
        // pm-table-scroll 内若又包了 pm-detail-list，只认外层 detail-list，避免双份
        if (openTagHasClass(m[0], "pm-table-scroll") &&
            /data-pm-detail-list\s*=|class=["'][^"']*\bpm-detail-list(?:\s|["'])/i.test(listHtml.slice(m[0].length))) {
            listRe.lastIndex = range.end;
            return "continue";
        }
        // 移动端 WeUI：无 table，按卡片行回填
        var weui = parseWeuiDetailListFromHtml(listHtml);
        if (weui) {
            out.push(weui);
            listRe.lastIndex = range.end;
            return "continue";
        }
        // 只认带表头的真实列表；空壳 / 误嵌套节点跳过
        var tableHead = (_a = listHtml.match(/<table\b[^>]*>[\s\S]*?<thead\b[^>]*>([\s\S]*?)<\/thead>/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!tableHead) {
            listRe.lastIndex = range.end;
            return "continue";
        }
        var headers = __spreadArray([], tableHead.matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi), true).map(function (x) { return parseColumnLabelAndHelp(x[1] || "", x[2] || ""); });
        var columns = detailListHeadersToColumns(headers);
        // Web 渲染会在单元格写 data-pm-list-col=input|select|pick|readonly，回填时保留列类型
        var firstDataRow = ((_b = listHtml.match(/<tbody\b[^>]*>[\s\S]*?<tr\b[^>]*>([\s\S]*?)<\/tr>/i)) === null || _b === void 0 ? void 0 : _b[1]) || "";
        var dataCells = __spreadArray([], firstDataRow.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi), true);
        for (var i = 0; i < columns.length; i++) {
            var cell = dataCells[i];
            if (!cell)
                break;
            var modeRaw = String(((_c = cell[1].match(/\bdata-pm-list-col=["']([^"']+)["']/i)) === null || _c === void 0 ? void 0 : _c[1]) || "").toLowerCase();
            var mode = modeRaw === "input"
                ? "input"
                : modeRaw === "select"
                    ? "select"
                    : modeRaw === "pick"
                        ? "pick"
                        : modeRaw === "readonly"
                            ? "readonly"
                            : null;
            if (mode)
                columns[i] = __assign(__assign({}, columns[i]), { mode: mode });
            if (mode === "select") {
                var opts = __spreadArray([], cell[2].matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi), true).map(function (o) { return stripHtmlText(o[1]); })
                    .filter(Boolean);
                if (opts.length) {
                    columns[i] = __assign(__assign({}, columns[i]), { options: opts });
                }
            }
        }
        var listTitle = stripHtmlText(((_d = listHtml.match(/<span\b[^>]*\bpm-detail-list-title\b[^>]*>([\s\S]*?)<\/span>/i)) === null || _d === void 0 ? void 0 : _d[1]) || "") || "列表信息";
        var toolbarChunk = (_e = listHtml.match(/pm-detail-list-toolbar-actions[\s\S]*?<\/div>/i)) === null || _e === void 0 ? void 0 : _e[0];
        var toolbar_1 = toolbarChunk
            ? __spreadArray([], toolbarChunk.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (b) { return stripHtmlText(b[1]); })
                .filter(Boolean)
            : [];
        // 行内操作：只认首行「操作」列里的按钮；没有就保持空数组。
        // 禁止默认回填「编辑/删除」「新增」——否则用户删掉保存后再打开/规范化会被加回来。
        var lastTd = ((_f = __spreadArray([], firstDataRow.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), true).pop()) === null || _f === void 0 ? void 0 : _f[1]) ||
            "";
        var hasOpsHeader = headers.some(function (h) { return String(h.label || "").trim() === "操作"; });
        var opsCellHtml = hasOpsHeader ? lastTd : "";
        var lastRowBtns = __spreadArray([], opsCellHtml.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (b) { return stripHtmlText(b[1]); })
            .filter(Boolean);
        var rowActions = lastRowBtns.filter(function (t) { return !toolbar_1.includes(t); });
        out.push({
            id: uid("dl"),
            title: listTitle,
            columns: columns,
            toolbarActions: toolbar_1,
            rowActions: rowActions,
        });
        // 跳过已解析的整块，避免在内部再扫到子 div
        listRe.lastIndex = range.end;
    };
    while ((m = listRe.exec(src))) {
        _loop_2();
    }
    return out;
}
/** 分块根：勿把 pm-detail-section-ft / section-title 当成分块 */
function isDetailSectionRootOpenTag(openTag) {
    var _a;
    var tag = String(openTag || "");
    if (/\bdata-pm-detail-section\s*=/i.test(tag))
        return true;
    var cls = ((_a = tag.match(/\bclass\s*=\s*["']([^"']*)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
    return cls.split(/\s+/).some(function (c) { return c === "pm-detail-section"; });
}
function isDefaultStubDetailList(cols) {
    if (cols.length !== 2)
        return false;
    var labels = cols.map(function (c) { return String(c.label || "").trim(); });
    return labels[0] === "名称" && labels[1] === "状态";
}
/** 回填结果是否是「空壳默认表单」（不应覆盖页面上已有的丰富内容） */
function isDetailExtractStub(block) {
    var _a;
    var sections = block.sections || [];
    var lists = block.lists || [];
    var fields = block.fields || [];
    if (sections.length) {
        var fieldCount = sections.reduce(function (n, s) { return n + (s.fields || []).length + (s.lists || []).length; }, 0);
        return fieldCount === 0;
    }
    if (lists.length)
        return false;
    if (fields.length === 1 && ((_a = fields[0]) === null || _a === void 0 ? void 0 : _a.label) === "名称")
        return true;
    return fields.length === 0;
}
function detailListRichness(lists) {
    return (lists || []).reduce(function (n, l) {
        var cols = l.columns || [];
        var colScore = cols.reduce(function (s, c) {
            return s +
                1 +
                (c.required ? 2 : 0) +
                (c.helpTip && String(c.helpText || "").trim() ? 1 : 0) +
                (c.mode && c.mode !== "readonly" ? 1 : 0) +
                ((c.options || []).length ? 1 : 0);
        }, 0);
        return (n +
            1 +
            colScore +
            (l.toolbarActions || []).length +
            (l.rowActions || []).length);
    }, 0);
}
/** 合并列元数据：必填 / 问号提示 / 类型 任一侧有则保留，避免回填冲掉 */
function mergeDetailListColumns(primary, secondary) {
    var a = Array.isArray(primary) ? primary : [];
    var b = Array.isArray(secondary) ? secondary : [];
    if (!a.length)
        return b;
    if (!b.length)
        return a;
    return a.map(function (fc, i) {
        var oc = b.find(function (x) {
            return String(x.label || "").trim() === String(fc.label || "").trim();
        }) || b[i];
        if (!oc)
            return fc;
        var helpText = String(fc.helpText || "").trim() || String(oc.helpText || "").trim();
        var helpTip = Boolean(fc.helpTip || oc.helpTip) && Boolean(helpText);
        return __assign(__assign(__assign({}, oc), fc), { id: fc.id || oc.id, label: String(fc.label || oc.label || "").trim() || "列", mode: fc.mode || oc.mode, required: Boolean(fc.required || oc.required), sample: String(fc.sample || "").trim() || String(oc.sample || "").trim() || "", options: fc.mode === "select" || oc.mode === "select"
                ? (fc.options || []).length
                    ? fc.options
                    : oc.options
                : undefined, helpTip: helpTip, helpText: helpTip ? helpText : "" });
    });
}
function mergeDetailEmbeddedLists(primary, secondary) {
    var a = Array.isArray(primary) ? primary : [];
    var b = Array.isArray(secondary) ? secondary : [];
    if (!a.length)
        return b;
    if (!b.length)
        return a;
    return a.map(function (fl, i) {
        var ol = b.find(function (x) {
            return String(x.title || "").trim() === String(fl.title || "").trim();
        }) || b[i];
        if (!ol)
            return fl;
        return __assign(__assign(__assign({}, ol), fl), { id: fl.id || ol.id, columns: mergeDetailListColumns(fl.columns, ol.columns), toolbarActions: (fl.toolbarActions || []).length
                ? fl.toolbarActions
                : ol.toolbarActions, rowActions: (fl.rowActions || []).length
                ? fl.rowActions
                : ol.rowActions });
    });
}
/**
 * HTML 回填的分块若缺列表/字段，保留绑定里更完整的那份。
 * 典型：Web 表单刚保存后某次解析失败，不能把「商品明细」列表盖成空。
 */
function preferRicherDetailSections(from, old) {
    var next = Array.isArray(from) ? from : [];
    var prev = Array.isArray(old) ? old : [];
    if (!next.length)
        return prev;
    if (!prev.length)
        return next;
    var usedOld = new Set();
    var merged = next.map(function (fs) {
        var title = String(fs.title || "").trim();
        var oi = prev.findIndex(function (p, idx) { return !usedOld.has(idx) && String(p.title || "").trim() === title; });
        if (oi < 0) {
            oi = prev.findIndex(function (_p, idx) { return !usedOld.has(idx); });
        }
        if (oi < 0)
            return fs;
        usedOld.add(oi);
        var os = prev[oi];
        var fromLists = fs.lists || [];
        var oldLists = os.lists || [];
        var fromFields = fs.fields || [];
        var oldFields = os.fields || [];
        return __assign(__assign({}, fs), { id: os.id || fs.id, fields: fromFields.length ? fromFields : oldFields, 
            // 解析结果没有列表、或明显更瘦时，保留绑定里的列表（含 input/select 列类型）
            lists: detailListRichness(fromLists) >= detailListRichness(oldLists) &&
                (fromLists.length > 0 || oldLists.length === 0)
                ? mergeDetailEmbeddedLists(fromLists, oldLists)
                : mergeDetailEmbeddedLists(oldLists, fromLists), actions: (fs.actions || []).length ? fs.actions : os.actions, actionModals: __assign(__assign({}, (os.actionModals || {})), (fs.actionModals || {})), headerActions: (fs.headerActions || []).length
                ? fs.headerActions
                : os.headerActions });
    });
    // 绑定里多出来的分块（例如列表块被 HTML 解析跳过）补回去
    for (var i = 0; i < prev.length; i++) {
        if (usedOld.has(i))
            continue;
        var leftover = prev[i];
        if ((leftover.lists || []).length > 0 ||
            (leftover.fields || []).length > 0) {
            merged.push(leftover);
        }
    }
    return merged;
}
function preferRicherDetailLists(from, old) {
    var a = Array.isArray(from) ? from : [];
    var b = Array.isArray(old) ? old : [];
    if (detailListRichness(a) >= detailListRichness(b) && (a.length || !b.length)) {
        return mergeDetailEmbeddedLists(a, b);
    }
    return mergeDetailEmbeddedLists(b, a);
}
/** 清洗误解析堆积的空壳列表（无有效列或纯默认「名称/状态」重复） */
function sanitizeDetailBlock(block) {
    var cleanLists = function (lists) {
        var src = Array.isArray(lists) ? lists : [];
        var normalized = [];
        var seen = new Set();
        for (var _i = 0, src_1 = src; _i < src_1.length; _i++) {
            var raw = src_1[_i];
            var cols = (raw.columns || [])
                .map(function (c) { return (__assign(__assign({}, c), { label: String(c.label || "").trim() })); })
                .filter(function (c) { return c.label && c.label !== "操作"; });
            if (!cols.length)
                continue;
            var key = [
                cols.map(function (c) { return "".concat(c.label, ":").concat(c.mode || "readonly"); }).join("|"),
                (raw.toolbarActions || []).join("/"),
                (raw.rowActions || []).join("/"),
            ].join("::");
            if (seen.has(key))
                continue;
            seen.add(key);
            normalized.push(__assign(__assign({}, raw), { columns: cols, toolbarActions: (raw.toolbarActions || []).filter(Boolean), rowActions: (raw.rowActions || []).filter(Boolean) }));
        }
        // 同块里已有真实列表时，丢掉误解析产生的默认「名称/状态」空壳
        var hasReal = normalized.some(function (l) { return !isDefaultStubDetailList(l.columns); });
        var out = hasReal
            ? normalized.filter(function (l) { return !isDefaultStubDetailList(l.columns); })
            : normalized;
        return out;
    };
    var useSections = Boolean(block.useSections) && (block.sections || []).length > 0;
    if (useSections) {
        var sections = (block.sections || []).map(function (s) { return (__assign(__assign({}, s), { fields: s.fields || [], lists: cleanLists(s.lists) })); });
        return __assign(__assign({}, block), { useSections: true, sections: sections, 
            // 分块模式下顶层 lists 不应再参与渲染；清掉历史误累积
            lists: [], fields: block.fields || [] });
    }
    return __assign(__assign({}, block), { lists: cleanLists(block.lists) });
}
/**
 * 从原型 HTML 回填表单/详情组件（含底栏操作文字）。
 * 绑定丢失时也能右键编辑「更多」打开的嵌入表单。
 */
function extractDetailBlocksFromHtml(html) {
    var _a, _b, _c, _d, _e;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var nodes = extractPmBlockDivs(src, "detail");
    var out = [];
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var node = nodes_1[_i];
        var body = node.body || "";
        var attrs = node.attrs || "";
        var isPage = /\bpm-form-page\b/i.test(attrs) ||
            /\bpm-form-page\b/i.test(body) ||
            /data-pm-interact=["']page["']/i.test(attrs);
        var title = stripHtmlText(((_a = body.match(/<div\b[^>]*\bpm-form-page-head\b[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
            ((_b = body.match(/<div\b[^>]*\bmodal-header\b[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
            "") || "表单";
        var footerMatch = body.match(/<div\b[^>]*\bpm-form-page-footer\b[^>]*>([\s\S]*?)<\/div>/i) ||
            body.match(/<div\b[^>]*\bmodal-footer\b[^>]*>([\s\S]*?)<\/div>/i);
        var actions = footerMatch
            ? __spreadArray([], footerMatch[1].matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (x) { return stripHtmlText(x[1]); })
                .filter(Boolean)
            : [];
        var sections = [];
        var secRe = /<div\b[^>]*>/gi;
        var sm = void 0;
        while ((sm = secRe.exec(body))) {
            if (!isDetailSectionRootOpenTag(sm[0]))
                continue;
            var range = findBalancedElementAt(body, "div", sm.index);
            if (!range)
                continue;
            var secHtml = body.slice(range.start, range.end);
            var secTitle = stripHtmlText(((_c = secHtml.match(/<h4\b[^>]*\bpm-detail-section-title\b[^>]*>([\s\S]*?)<\/h4>/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
                ((_d = secHtml.match(/<h4\b[^>]*>([\s\S]*?)<\/h4>/i)) === null || _d === void 0 ? void 0 : _d[1]) ||
                "") || "信息块";
            var fields = parseDetailItemsFromHtml(secHtml);
            var lists = parseDetailListsFromHtml(secHtml);
            var headerActions = __spreadArray([], secHtml.matchAll(/<button\b[^>]*\bpm-mp-form-outline-btn\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (x) { return stripHtmlText(x[1]); })
                .filter(Boolean);
            var secFt = (_e = secHtml.match(/<div\b[^>]*\bpm-detail-section-ft\b[^>]*>([\s\S]*?)<\/div>/i)) === null || _e === void 0 ? void 0 : _e[1];
            var secActions = secFt
                ? __spreadArray([], secFt.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (x) { return stripHtmlText(x[1]); })
                    .filter(Boolean)
                : [];
            if (!fields.length && !lists.length)
                continue;
            sections.push({
                id: uid("sec"),
                title: secTitle,
                fields: fields,
                lists: lists,
                headerActions: headerActions,
                actions: secActions,
                actionModals: {},
            });
            secRe.lastIndex = range.end;
        }
        var flatFields = sections.length ? [] : parseDetailItemsFromHtml(body);
        var flatLists = sections.length ? [] : parseDetailListsFromHtml(body);
        out.push(sanitizeDetailBlock({
            id: node.id,
            type: "detail",
            title: title,
            fieldsPerRow: 3,
            interactType: isPage ? "page" : "modal",
            useSections: sections.length > 0,
            fields: flatFields.length
                ? flatFields
                : [{ id: uid("f"), label: "名称", control: "input" }],
            lists: flatLists,
            sections: sections,
            blockActions: [],
            blockActionModals: {},
            actions: actions.length ? actions : isPage ? ["关闭"] : ["返回"],
            surfaceId: null,
        }));
    }
    return out;
}
/** 把 HTML 里的表单组件合并进绑定（按 id；底栏操作等以页面为准） */
function mergeDetailBlocksFromHtml(blocks, html) {
    var _a, _b, _c, _d;
    var fromHtml = extractDetailBlocksFromHtml(html);
    if (!fromHtml.length)
        return blocks;
    var list = __spreadArray([], blocks, true);
    var _loop_3 = function (d) {
        var idx = list.findIndex(function (b) { return b.id === d.id; });
        if (idx < 0) {
            list.push(d);
            return "continue";
        }
        var old = list[idx];
        if (old.type !== "detail")
            return "continue";
        if (isDetailExtractStub(d) && !isDetailExtractStub(old)) {
            list[idx] = sanitizeDetailBlock(__assign(__assign({}, old), { title: d.title || old.title, interactType: d.interactType || old.interactType, actions: ((_a = d.actions) === null || _a === void 0 ? void 0 : _a.length) ? d.actions : old.actions, surfaceId: old.surfaceId || d.surfaceId }));
            return "continue";
        }
        var useSections = d.useSections ||
            Boolean((_b = d.sections) === null || _b === void 0 ? void 0 : _b.length) ||
            Boolean(old.useSections);
        list[idx] = sanitizeDetailBlock(__assign(__assign({}, old), { title: d.title || old.title, interactType: d.interactType || old.interactType, useSections: useSections, fields: ((_c = d.fields) === null || _c === void 0 ? void 0 : _c.length) && !useSections ? d.fields : old.fields, 
            // 分块表单以 sections 为准；顶层 lists 仅在非分块时保留更完整的一份
            lists: useSections
                ? []
                : preferRicherDetailLists(d.lists, old.lists), sections: preferRicherDetailSections(d.sections, old.sections), actions: ((_d = d.actions) === null || _d === void 0 ? void 0 : _d.length) ? d.actions : old.actions, surfaceId: old.surfaceId || d.surfaceId }));
    };
    for (var _i = 0, fromHtml_1 = fromHtml; _i < fromHtml_1.length; _i++) {
        var d = fromHtml_1[_i];
        _loop_3(d);
    }
    return list;
}
/**
 * 从旧版弹窗 HTML 回填 modal 组件。
 * 早期原型只有 data-pm-block-type="modal"，绑定中未保存 modal block；
 * 若不回填，右键表单会提示“找不到该组件”。
 */
function extractModalBlocksFromHtml(html) {
    var src = String(html || "");
    if (!src.trim())
        return [];
    var nodes = extractPmBlockDivs(src, "modal");
    return nodes.map(function (node) {
        var _a, _b, _c, _d;
        var body = node.body || "";
        var attrs = node.attrs || "";
        var fields = parseDetailItemsFromHtml(body);
        var title = stripHtmlText(((_a = body.match(/<div\b[^>]*\bmodal-header\b[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/i)) === null || _a === void 0 ? void 0 : _a[1]) || "") || "弹窗";
        var footer = ((_b = body.match(/<div\b[^>]*\bmodal-footer\b[^>]*>([\s\S]*?)<\/div>/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
            "";
        var actions = __spreadArray([], footer.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (x) { return stripHtmlText(x[1]); })
            .filter(Boolean);
        var modalBody = ((_c = body.match(/<div\b[^>]*\bmodal-body\b[^>]*>([\s\S]*?)<\/div>/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
            "";
        var bodyText = fields.length ? "" : stripHtmlText(modalBody);
        return {
            id: node.id,
            type: "modal",
            title: title,
            modalVariant: fields.length ? "form" : "tip",
            bodyText: bodyText,
            fields: fields,
            primaryBtn: actions.at(-1) || "确认",
            cancelBtn: actions[0] || "取消",
            bindActionKey: null,
            surfaceId: ((_d = attrs.match(/\bid=["']([^"']+)["']/i)) === null || _d === void 0 ? void 0 : _d[1]) || null,
        };
    });
}
function mergeModalBlocksFromHtml(blocks, html) {
    var _a;
    var fromHtml = extractModalBlocksFromHtml(html);
    if (!fromHtml.length)
        return blocks;
    var next = __spreadArray([], blocks, true);
    var _loop_4 = function (modal) {
        var idx = next.findIndex(function (b) { return b.id === modal.id; });
        if (idx < 0)
            next.push(modal);
        else if (((_a = next[idx]) === null || _a === void 0 ? void 0 : _a.type) === "modal") {
            var old = next[idx];
            next[idx] = __assign(__assign({}, modal), { bindActionKey: old.bindActionKey || modal.bindActionKey, surfaceId: old.surfaceId || modal.surfaceId });
        }
    };
    for (var _i = 0, fromHtml_2 = fromHtml; _i < fromHtml_2.length; _i++) {
        var modal = fromHtml_2[_i];
        _loop_4(modal);
    }
    return sortBlocksForScreen(next);
}
/**
 * 从宿主页的列表/操作绑定目标，回填对应嵌入表单组件
 *（「更多」打开的整页表单常不在宿主 section 内）
 */
function mergeLinkedDetailBlocksFromHtml(blocks, fullHtml, hostSurfaceId) {
    var src = String(fullHtml || "");
    if (!src.trim())
        return blocks;
    var host = String(hostSurfaceId || "").trim();
    var targets = new Set();
    for (var _i = 0, blocks_3 = blocks; _i < blocks_3.length; _i++) {
        var b = blocks_3[_i];
        if (b.type === "table" || b.type === "cardList") {
            for (var _a = 0, _b = Object.values(b.actionModals || {}); _a < _b.length; _a++) {
                var v = _b[_a];
                var id = String(v || "").trim();
                if (id)
                    targets.add(id);
            }
        }
        if (b.type === "action") {
            var id = String(b.modalSurfaceId || "").trim();
            if (id)
                targets.add(id);
        }
        if (b.type === "detail") {
            var id = detailBlockSurfaceId(b);
            if (id)
                targets.add(id);
        }
    }
    var next = blocks;
    var _loop_5 = function (sid) {
        if (host && !surfaceOwnedByHost(src, sid, host))
            return "continue";
        var section = extractScreenSectionHtml(src, sid);
        var modalRange = findTaggedBlockRange(src, "div", sid);
        var chunk = section.trim() ||
            (modalRange ? src.slice(modalRange.start, modalRange.end) : "");
        if (!chunk.trim())
            return "continue";
        var details = extractDetailBlocksFromHtml(chunk).map(function (d) { return (__assign(__assign({}, d), { surfaceId: d.surfaceId || sid })); });
        if (!details.length)
            return "continue";
        next = mergeDetailBlocksFromHtml(next, chunk);
        next = next.map(function (b) {
            if (b.type !== "detail")
                return b;
            var hit = details.find(function (d) { return d.id === b.id; });
            if (!hit)
                return b;
            return __assign(__assign({}, b), { surfaceId: b.surfaceId || hit.surfaceId || sid });
        });
    };
    for (var _c = 0, targets_1 = targets; _c < targets_1.length; _c++) {
        var sid = targets_1[_c];
        _loop_5(sid);
    }
    if (!host)
        return next;
    next = dropForeignLinkedSurfaces(next, src, host);
    var recovered = [];
    for (var _d = 0, next_1 = next; _d < next_1.length; _d++) {
        var b = next_1[_d];
        if (b.type !== "table" && b.type !== "cardList")
            continue;
        for (var _e = 0, _f = Object.values(b.actionModals || {}); _e < _f.length; _e++) {
            var v = _f[_e];
            var id = String(v || "").trim();
            if (id && !targets.has(id))
                recovered.push(id);
        }
    }
    var _loop_6 = function (sid) {
        if (!surfaceOwnedByHost(src, sid, host))
            return "continue";
        var section = extractScreenSectionHtml(src, sid);
        var modalRange = findTaggedBlockRange(src, "div", sid);
        var chunk = section.trim() ||
            (modalRange ? src.slice(modalRange.start, modalRange.end) : "");
        if (!chunk.trim())
            return "continue";
        var details = extractDetailBlocksFromHtml(chunk).map(function (d) { return (__assign(__assign({}, d), { surfaceId: d.surfaceId || sid })); });
        if (!details.length)
            return "continue";
        next = mergeDetailBlocksFromHtml(next, chunk);
        next = next.map(function (b) {
            if (b.type !== "detail")
                return b;
            var hit = details.find(function (d) { return d.id === b.id; });
            if (!hit)
                return b;
            return __assign(__assign({}, b), { surfaceId: b.surfaceId || hit.surfaceId || sid });
        });
    };
    for (var _g = 0, recovered_1 = recovered; _g < recovered_1.length; _g++) {
        var sid = recovered_1[_g];
        _loop_6(sid);
    }
    return next;
}
/** 真正的元素 id="…"，不会命中 data-pm-block-id */
function isStandaloneHtmlIdAttr(html, idEqIndex) {
    if (idEqIndex <= 0)
        return true;
    return !/[A-Za-z0-9_-]/.test(html[idEqIndex - 1] || "");
}
function htmlHasElementId(html, id) {
    var want = String(id || "").trim();
    if (!want || !html)
        return false;
    var re = new RegExp("id=[\"']".concat(escapeRegExp(want), "[\"']"), "gi");
    var m;
    while ((m = re.exec(html))) {
        if (isStandaloneHtmlIdAttr(html, m.index))
            return true;
    }
    return false;
}
/** 打开标签上的 data-parent-screen（表单挂在哪一页） */
function findSurfaceParentHostId(html, surfaceId) {
    var _a;
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return "";
    var range = findTaggedBlockRange(html, "section", id) ||
        findTaggedBlockRange(html, "div", id) ||
        findTaggedBlockRange(html, "aside", id);
    if (!range)
        return "";
    var openLen = matchOpenTagLength(html, range.start);
    if (openLen < 0)
        return "";
    return (((_a = html
        .slice(range.start, range.start + openLen)
        .match(/\bdata-parent-screen=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "");
}
/**
 * Resolve the iframe navigation targets for an impact-scope surface.
 * A modal/drawer must open on its host screen; using the overlay id as the
 * screen id leaves the iframe on whichever scope happened to be active before.
 */
function resolveScopePreviewSurfaceTargets(input) {
    var surfaceId = String(input.surfaceId || "").trim();
    var kind = String(input.surfaceKind || "screen").trim().toLowerCase();
    var isOverlay = kind === "modal" || kind === "drawer";
    if (!isOverlay)
        return { screenId: surfaceId, overlayId: "" };
    var screenId = String(input.parentScreenId || "").trim() ||
        findSurfaceParentHostId(input.html, surfaceId);
    return { screenId: screenId, overlayId: surfaceId };
}
function surfaceOwnedByHost(html, surfaceId, hostId) {
    var sid = String(surfaceId || "").trim();
    var host = String(hostId || "").trim();
    if (!sid || !host)
        return true;
    if (sid === host)
        return true;
    if (!htmlHasElementId(html, sid))
        return false;
    var parent = findSurfaceParentHostId(html, sid);
    if (parent)
        return parent === host;
    return true;
}
var GENERIC_SURFACE_TITLES = new Set([
    "表单",
    "详情",
    "新增",
    "新建",
    "编辑",
    "删除",
    "更多",
    "弹窗",
    "确认",
    "确认弹窗",
    "是否删除",
]);
var ACTION_SCOPE_ALIASES = {
    更多: ["更多", "详情"],
    详情: ["详情", "更多"],
    新增: ["新增", "新建"],
    新建: ["新建", "新增"],
    编辑: ["编辑"],
    删除: ["删除", "是否删除", "确认弹窗"],
};
/** 当前页挂着的嵌入表单/弹窗（data-parent-screen = 宿主） */
function listEmbeddedSurfacesOwnedBy(html, hostId) {
    var _a, _b, _c, _d;
    var host = String(hostId || "").trim();
    var src = String(html || "");
    if (!host || !src)
        return [];
    var out = [];
    var seen = new Set();
    var re = /<(section|div|aside|main|article|form|dialog)\b([^>]*)>/gi;
    var m;
    while ((m = re.exec(src))) {
        var tag = m[0];
        var parent_1 = ((_a = tag.match(/\bdata-parent-screen=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (parent_1 !== host)
            continue;
        var id = ((_b = tag.match(/(?:^|\s)id=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) || "";
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        var scope = ((_d = (_c = tag.match(/\bdata-scope=["']([^"']+)["']/i)) === null || _c === void 0 ? void 0 : _c[1]) === null || _d === void 0 ? void 0 : _d.trim()) || "";
        out.push({ id: id, scope: scope });
    }
    return out;
}
function recoverOwnedActionBinds(blocks, html, hostId) {
    var host = String(hostId || "").trim();
    var src = String(html || "");
    if (!host || !src.trim())
        return blocks;
    var owned = listEmbeddedSurfacesOwnedBy(src, host);
    if (!owned.length)
        return blocks;
    var patchModals = function (actions, modals) {
        var next = __assign({}, (modals || {}));
        var changed = false;
        var _loop_7 = function (name_5) {
            var action = String(name_5 || "").trim();
            if (!action)
                return "continue";
            var cur = String(next[action] || "").trim();
            if (cur && surfaceOwnedByHost(src, cur, host))
                return "continue";
            var aliases = ACTION_SCOPE_ALIASES[action] || [action];
            var hits = owned.filter(function (s) { return aliases.includes(s.scope); });
            if (hits.length !== 1)
                return "continue";
            next[action] = hits[0].id;
            changed = true;
        };
        for (var _i = 0, _a = actions || []; _i < _a.length; _i++) {
            var name_5 = _a[_i];
            _loop_7(name_5);
        }
        return changed ? next : modals;
    };
    return blocks.map(function (b) {
        if (b.type === "table" || b.type === "cardList") {
            var actionModals = patchModals(b.actions, b.actionModals);
            return actionModals === b.actionModals ? b : __assign(__assign({}, b), { actionModals: actionModals });
        }
        if (b.type === "action") {
            var cur = String(b.modalSurfaceId || "").trim();
            if (cur && surfaceOwnedByHost(src, cur, host))
                return b;
            var aliases_1 = ACTION_SCOPE_ALIASES[b.title] || [b.title];
            var hits = owned.filter(function (s) { return aliases_1.includes(s.scope); });
            if (hits.length !== 1)
                return b;
            return __assign(__assign({}, b), { modalSurfaceId: hits[0].id });
        }
        return b;
    });
}
/**
 * 丢掉挂在其它宿主页上的表单 / 操作绑定（样机申请：采购单「更多」不得绑「确认采购类型」）。
 */
function dropForeignLinkedSurfaces(blocks, fullHtml, hostSurfaceId) {
    var host = String(hostSurfaceId || "").trim();
    var src = String(fullHtml || "");
    if (!host || !src.trim())
        return blocks;
    var owned = function (id) { return surfaceOwnedByHost(src, id, host); };
    var next = blocks
        .map(function (b) {
        if (b.type === "table" || b.type === "cardList") {
            var nextModals = {};
            for (var _i = 0, _a = Object.entries(b.actionModals || {}); _i < _a.length; _i++) {
                var _b = _a[_i], k = _b[0], v = _b[1];
                var id = String(v || "").trim();
                if (id && owned(id))
                    nextModals[k] = id;
            }
            return __assign(__assign({}, b), { actionModals: nextModals });
        }
        if (b.type === "action") {
            var id = String(b.modalSurfaceId || "").trim();
            if (id && !owned(id))
                return __assign(__assign({}, b), { modalSurfaceId: undefined });
        }
        return b;
    })
        .filter(function (b) {
        if (b.type !== "detail")
            return true;
        var id = detailBlockSurfaceId(b);
        if (!id)
            return true;
        return owned(id);
    });
    return recoverOwnedActionBinds(next, src, host);
}
/** 合并操作绑定：保留已有非空绑定，用 HTML 解析结果补缺 */
function mergeActionModals(prefer, fallback) {
    var out = __assign({}, (fallback || {}));
    for (var _i = 0, _a = Object.entries(prefer || {}); _i < _a.length; _i++) {
        var _b = _a[_i], k = _b[0], v = _b[1];
        var id = String(v || "").trim();
        if (id)
            out[k] = id;
    }
    return out;
}
/**
 * 从原型 HTML 解析列表及行内操作（供弹窗绑定 / 右键编辑）
 */
/** 「操作」是行内按钮列，编辑时只出现在「操作按钮」，不进「列」列表 */
function normalizeTableBlock(block) {
    var columns = (block.columns || []).filter(function (c) { return String(c.label || "").trim() !== "操作"; });
    var actions = (block.actions || [])
        .map(function (a) { return String(a || "").trim(); })
        .filter(Boolean);
    return __assign(__assign({}, block), { columns: columns, actions: actions });
}
function extractTableBlocksFromHtml(html) {
    var _a, _b, _c, _d, _e, _f;
    var out = [];
    for (var _i = 0, _g = extractPmBlockDivs(html, "table"); _i < _g.length; _i++) {
        var hit = _g[_i];
        var columns = [];
        var thRe = /<th\b([^>]*)>([\s\S]*?)<\/th>/gi;
        var thm = void 0;
        while ((thm = thRe.exec(hit.body))) {
            var thAttrs = thm[1] || "";
            if (/\bpm-col-select\b/i.test(thAttrs))
                continue;
            var parsed = parseColumnLabelAndHelp(thAttrs, thm[2] || "");
            if (!parsed.label || parsed.label === "操作")
                continue;
            columns.push(__assign(__assign({ id: uid("c"), label: parsed.label }, (parsed.required ? { required: true } : {})), (parsed.helpTip && parsed.helpText
                ? { helpTip: true, helpText: parsed.helpText }
                : {})));
        }
        // AI 常见：无 thead，首行 td/th 当表头
        if (!columns.length) {
            var headRow = ((_a = hit.body.match(/<thead\b[^>]*>\s*<tr\b[^>]*>([\s\S]*?)<\/tr>/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
                ((_b = hit.body.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
                "";
            if (headRow) {
                var cellRe = /<t[hd]\b([^>]*)>([\s\S]*?)<\/t[hd]>/gi;
                var cm = void 0;
                while ((cm = cellRe.exec(headRow))) {
                    if (/\bpm-col-select\b/i.test(cm[1] || ""))
                        continue;
                    var parsed = parseColumnLabelAndHelp(cm[1] || "", cm[2] || "");
                    if (!parsed.label ||
                        parsed.label === "操作" ||
                        /示例\d*/.test(parsed.label)) {
                        continue;
                    }
                    columns.push(__assign(__assign({ id: uid("c"), label: parsed.label }, (parsed.required ? { required: true } : {})), (parsed.helpTip && parsed.helpText
                        ? { helpTip: true, helpText: parsed.helpText }
                        : {})));
                }
            }
        }
        var actions = [];
        var actionModals = {};
        var btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
        var bm = void 0;
        while ((bm = btnRe.exec(hit.body))) {
            var bAttrs = bm[1] || "";
            // PC：btn-link；小程序 WeUI：pm-weui-link；AI 常见：操作列里的文字按钮
            var isRowAction = /\bbtn-link\b/i.test(bAttrs) ||
                /\bpm-weui-link\b/i.test(bAttrs) ||
                /\bbtn-text\b/i.test(bAttrs) ||
                /\blink\b/i.test(bAttrs);
            if (!isRowAction)
                continue;
            var name_6 = String(bm[2] || "")
                .replace(/<[^>]+>/g, "")
                .trim();
            if (!name_6 || actions.includes(name_6))
                continue;
            actions.push(name_6);
            var mid = extractBoundSurfaceIdFromAttrs(bAttrs);
            if (mid)
                actionModals[name_6] = mid;
        }
        // 操作列里的 <a> 链接
        if (!actions.length) {
            var aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
            var am = void 0;
            while ((am = aRe.exec(hit.body))) {
                var name_7 = String(am[2] || "")
                    .replace(/<[^>]+>/g, "")
                    .trim();
                if (!name_7 || name_7.length > 12 || actions.includes(name_7))
                    continue;
                if (/详情|编辑|删除|查看|通过|驳回|启用|停用/.test(name_7)) {
                    actions.push(name_7);
                }
            }
        }
        // 「操作」列不进 columns（编辑弹窗的列清单与预览数据列一致）
        // 至少要有列或行内操作，才算可编辑列表组件
        if (!columns.length && !actions.length)
            continue;
        // 从首个数据行尽量回填示例值（跳过选择列与操作列）
        var dataRow = ((_c = hit.body.match(/<tbody\b[^>]*>\s*<tr\b[^>]*>([\s\S]*?)<\/tr>/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
            (((_d = hit.body.match(/<tr\b[^>]*>[\s\S]*?<\/tr>\s*<tr\b[^>]*>([\s\S]*?)<\/tr>/i)) === null || _d === void 0 ? void 0 : _d[1]) ||
                "");
        if (dataRow && columns.length) {
            var tds = [];
            var tdRe = /<td\b([^>]*)>([\s\S]*?)<\/td>/gi;
            var tdm = void 0;
            while ((tdm = tdRe.exec(dataRow))) {
                if (/\bpm-col-select\b/i.test(tdm[1] || ""))
                    continue;
                tds.push(String(tdm[2] || "")
                    .replace(/<[^>]+>/g, "")
                    .trim());
            }
            var ti = 0;
            for (var _h = 0, columns_1 = columns; _h < columns_1.length; _h++) {
                var col = columns_1[_h];
                if (/操作/.test(col.label))
                    continue;
                var sample = tds[ti++];
                if (sample)
                    col.sample = sample;
            }
        }
        var titleHint = ((_f = (_e = hit.body
            .match(/<(?:h[1-6]|div|span)\b[^>]*\b(?:card-title|pm-table-title|title)\b[^>]*>([\s\S]*?)<\//i)) === null || _e === void 0 ? void 0 : _e[1]) === null || _f === void 0 ? void 0 : _f.replace(/<[^>]+>/g, "").trim()) || "数据列表";
        out.push(normalizeTableBlock({
            id: hit.id,
            type: "table",
            title: titleHint || "数据列表",
            columns: columns.length
                ? columns
                : actions.length
                    ? []
                    : [{ id: uid("c"), label: "名称" }],
            actions: actions.length ? actions : [],
            actionModals: actionModals,
            showSelectColumn: /\bpm-col-select\b/i.test(hit.body) ||
                /data-pm-table-select\s*=\s*["']?1/i.test(hit.attrs),
        }));
    }
    return out;
}
/**
 * 从原型 HTML 解析卡片列表底部操作（供弹窗/表单绑定）
 */
function extractCardListBlocksFromHtml(html) {
    var out = [];
    for (var _i = 0, _a = extractPmBlockDivs(html, "cardList"); _i < _a.length; _i++) {
        var hit = _a[_i];
        var actions = [];
        var actionModals = {};
        var btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
        var bm = void 0;
        while ((bm = btnRe.exec(hit.body))) {
            var bAttrs = bm[1] || "";
            if (!/\bpm-cardlist-btn\b/i.test(bAttrs))
                continue;
            var name_8 = String(bm[2] || "")
                .replace(/<[^>]+>/g, "")
                .trim();
            if (!name_8 || actions.includes(name_8))
                continue;
            actions.push(name_8);
            var mid = extractBoundSurfaceIdFromAttrs(bAttrs);
            if (mid)
                actionModals[name_8] = mid;
        }
        if (!actions.length)
            continue;
        out.push({
            id: hit.id,
            type: "cardList",
            title: "卡片列表",
            fields: [],
            timeSample: "",
            showTimeDot: true,
            actions: actions,
            actionModals: actionModals,
            previewCount: 2,
        });
    }
    return out;
}
/**
 * 草稿缺操作/列表/卡片列表时，用原型 HTML 补齐（不覆盖已有同 id；已有会合并缺失的操作名）
 */
function mergeActionBindSourcesFromHtml(blocks, html) {
    var fromActions = extractActionBlocksFromHtml(html);
    var fromTables = extractTableBlocksFromHtml(html);
    var fromCardLists = extractCardListBlocksFromHtml(html);
    if (!fromActions.length && !fromTables.length && !fromCardLists.length) {
        return blocks;
    }
    var byId = new Map(blocks.map(function (b) { return [b.id, b]; }));
    var changed = false;
    var next = __spreadArray([], blocks, true);
    for (var _i = 0, fromActions_1 = fromActions; _i < fromActions_1.length; _i++) {
        var a = fromActions_1[_i];
        if (byId.has(a.id))
            continue;
        next.push(a);
        byId.set(a.id, a);
        changed = true;
    }
    var _loop_8 = function (t) {
        var existing = byId.get(t.id);
        if (!existing) {
            next.push(t);
            byId.set(t.id, t);
            changed = true;
            return "continue";
        }
        if (existing.type !== "table")
            return "continue";
        var have = new Set(existing.actions);
        var missingNames = t.actions.filter(function (n) { return !have.has(n); });
        var existingCols = Array.isArray(existing.columns) ? existing.columns : [];
        var htmlCols = Array.isArray(t.columns) ? t.columns : [];
        // 绑定里只有残缺列（空/仅「操作」）时，用 HTML 表头补全
        var colsIncomplete = htmlCols.length > existingCols.length ||
            (htmlCols.length > 1 &&
                existingCols.length <= 1 &&
                existingCols.every(function (c) { return /操作/.test(String(c.label || "")); }));
        var mergedModals = mergeActionModals(existing.actionModals, t.actionModals);
        var modalsNeedMerge = Object.keys(mergedModals).length >
            Object.keys(existing.actionModals || {}).filter(function (k) {
                return String((existing.actionModals || {})[k] || "").trim();
            }).length;
        if (!missingNames.length && !colsIncomplete && !modalsNeedMerge)
            return "continue";
        var merged = __assign(__assign({}, existing), { columns: colsIncomplete ? htmlCols : existingCols, actions: missingNames.length
                ? __spreadArray(__spreadArray([], existing.actions, true), missingNames, true) : existing.actions, actionModals: mergedModals, showSelectColumn: existing.showSelectColumn || t.showSelectColumn || false });
        var idx = next.findIndex(function (b) { return b.id === t.id; });
        if (idx >= 0)
            next[idx] = merged;
        byId.set(t.id, merged);
        changed = true;
    };
    for (var _a = 0, fromTables_1 = fromTables; _a < fromTables_1.length; _a++) {
        var t = fromTables_1[_a];
        _loop_8(t);
    }
    var _loop_9 = function (c) {
        var existing = byId.get(c.id);
        if (!existing) {
            next.push(c);
            byId.set(c.id, c);
            changed = true;
            return "continue";
        }
        if (existing.type !== "cardList")
            return "continue";
        var have = new Set(existing.actions);
        var missingNames = c.actions.filter(function (n) { return !have.has(n); });
        var mergedModals = mergeActionModals(existing.actionModals, c.actionModals);
        var modalsNeedMerge = Object.keys(mergedModals).length >
            Object.keys(existing.actionModals || {}).filter(function (k) {
                return String((existing.actionModals || {})[k] || "").trim();
            }).length;
        if (!missingNames.length && !modalsNeedMerge)
            return "continue";
        var merged = __assign(__assign({}, existing), { actions: missingNames.length
                ? __spreadArray(__spreadArray([], existing.actions, true), missingNames, true) : existing.actions, actionModals: mergedModals });
        var idx = next.findIndex(function (b) { return b.id === c.id; });
        if (idx >= 0)
            next[idx] = merged;
        byId.set(c.id, merged);
        changed = true;
    };
    for (var _b = 0, fromCardLists_1 = fromCardLists; _b < fromCardLists_1.length; _b++) {
        var c = fromCardLists_1[_b];
        _loop_9(c);
    }
    return changed ? sortBlocksForScreen(next) : blocks;
}
/** 草稿缺菜单/查询/操作/列表时，统一从原型 HTML 回填 */
function mergeBlocksFromHtml(blocks, html) {
    return stripRedundantQueryActionBlocks(mergeActionBindSourcesFromHtml(mergeQueryBlocksFromHtml(mergeMenuBlocksFromHtml(blocks, html), html), html));
}
/** 只回填查询/操作/列表，不回填菜单（菜单按影响范围隔离，以绑定为准） */
function mergeContentBlocksFromHtml(blocks, html) {
    return stripRedundantQueryActionBlocks(mergeActionBindSourcesFromHtml(mergeQueryBlocksFromHtml(blocks, html), html));
}
/**
 * 按「当前整页」回填：内容型区块可从 HTML 补；
 * 若绑定里已有菜单则不再从 HTML 合菜单，避免串其他影响范围
 */
function mergeScopeBlocksFromHtml(blocks, sectionHtml) {
    if (!sectionHtml.trim())
        return blocks;
    var next = mergeContentBlocksFromHtml(blocks, sectionHtml);
    next = mergeDetailBlocksFromHtml(next, sectionHtml);
    next = mergeModalBlocksFromHtml(next, sectionHtml);
    var hasMenu = blocks.some(function (b) { return b.type === "menu"; });
    if (!hasMenu) {
        next = mergeMenuBlocksFromHtml(next, sectionHtml);
    }
    if (!blocks.some(function (b) { return b.type === "back"; })) {
        next = mergeBackBlocksFromHtml(next, sectionHtml);
    }
    if (!blocks.some(function (b) { return b.type === "pageTitle"; })) {
        next = mergePageTitleBlocksFromHtml(next, sectionHtml);
    }
    // 再扫一次：detail 合并后也可能变成整页表单，需丢掉查询类操作
    return stripRedundantQueryActionBlocks(next);
}
/**
 * 按 data-pm-block-type 取出成对的外层 div（支持内部嵌套 div）
 */
function extractPmBlockDivs(html, blockType) {
    var _a;
    var src = String(html || "");
    if (!src.trim())
        return [];
    var openRe = new RegExp("<div\\b([^>]*\\bdata-pm-block-type=[\"']".concat(blockType, "[\"'][^>]*)>"), "gi");
    var out = [];
    var seen = new Set();
    var m;
    while ((m = openRe.exec(src))) {
        var attrs = m[1] || "";
        var id = (_a = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id || seen.has(id))
            continue;
        var startBody = m.index + m[0].length;
        var depth = 1;
        var i = startBody;
        while (i < src.length && depth > 0) {
            var nextOpen = src.toLowerCase().indexOf("<div", i);
            var nextClose = src.toLowerCase().indexOf("</div>", i);
            if (nextClose < 0)
                break;
            if (nextOpen >= 0 && nextOpen < nextClose) {
                depth += 1;
                i = nextOpen + 4;
            }
            else {
                depth -= 1;
                if (depth === 0) {
                    var body = src.slice(startBody, nextClose);
                    seen.add(id);
                    out.push({ id: id, attrs: attrs, body: body });
                    openRe.lastIndex = nextClose + 6;
                    break;
                }
                i = nextClose + 6;
            }
        }
    }
    return out;
}
/**
 * 从查询区块 HTML 正文解析字段（兼容手建 filter-item、移动端 WeUI、AI 自由结构）
 */
function extractQueryFieldsFromBody(body) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _o, _q, _r;
    var src = String(body || "");
    if (!src.trim())
        return [];
    var fields = [];
    var seenLabels = new Set();
    var pushField = function (f) {
        var label = String(f.label || "").trim();
        if (!label || seenLabels.has(label))
            return;
        seenLabels.add(label);
        fields.push(__assign(__assign({}, f), { label: label, id: f.id || uid("f") }));
    };
    // 1) 手建 Web：.filter-item
    var itemRe = /<div\b[^>]*\bclass=["'][^"']*\bfilter-item\b[^"']*["'][^>]*>/gi;
    var im;
    while ((im = itemRe.exec(src))) {
        var openStart = im.index;
        var range = findBalancedElementAt(src, "div", openStart);
        if (!range)
            continue;
        var full = src.slice(range.start, range.end);
        var openEnd = full.indexOf(">") + 1;
        var item = full.slice(openEnd, full.length - 6);
        if (/\bfilter-item-daterange\b|\bdata-pm-control=["']daterange["']/i.test(full) ||
            (/\bdata-pm-control=["']date["']/i.test(full) &&
                /\bpm-daterange\b/i.test(item)) ||
            /\bpm-daterange\b/i.test(item)) {
            var outerLabel = (_b = (_a = item
                .match(/<label[^>]*>([\s\S]*?)<\/label>/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.replace(/<[^>]+>/g, "").replace(/^\s*\*\s*/, "").trim();
            var fromAttr = (_d = (_c = full
                .match(/data-pm-date-label=["']([^"']+)["']/i)) === null || _c === void 0 ? void 0 : _c[1]) === null || _d === void 0 ? void 0 : _d.trim();
            var typeLabel = fromAttr ||
                ((_f = (_e = item
                    .match(/<select[^>]*>[\s\S]*?<option[^>]*selected[^>]*>([\s\S]*?)<\/option>/i)) === null || _e === void 0 ? void 0 : _e[1]) === null || _f === void 0 ? void 0 : _f.replace(/<[^>]+>/g, "").trim()) ||
                ((_h = (_g = item
                    .match(/<option[^>]*>([\s\S]*?)<\/option>/i)) === null || _g === void 0 ? void 0 : _g[1]) === null || _h === void 0 ? void 0 : _h.replace(/<[^>]+>/g, "").trim()) ||
                "创建时间";
            var typeOpts = [];
            var optRe_1 = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
            var om_1 = void 0;
            while ((om_1 = optRe_1.exec(item))) {
                var name_9 = String(om_1[1] || "")
                    .replace(/<[^>]+>/g, "")
                    .trim();
                if (name_9 && !typeOpts.includes(name_9))
                    typeOpts.push(name_9);
            }
            // 手建外层是「时间」，类型在左侧下拉；勿把选中类型写回外层标签
            var label_1 = outerLabel && /^(时间|日期)$/.test(outerLabel)
                ? outerLabel
                : outerLabel && !isQueryTimeTypeLabel(outerLabel)
                    ? outerLabel
                    : "时间";
            pushField({
                id: uid("f"),
                label: label_1,
                control: "daterange",
                options: typeOpts.length
                    ? typeOpts
                    : __spreadArray([], exports.DEFAULT_DATERANGE_TYPE_OPTIONS, true),
                sample: typeLabel || typeOpts[0] || "",
            });
            continue;
        }
        var label = (_k = (_j = item
            .match(/<label[^>]*>([\s\S]*?)<\/label>/i)) === null || _j === void 0 ? void 0 : _j[1]) === null || _k === void 0 ? void 0 : _k.replace(/<[^>]+>/g, "").trim();
        if (!label)
            continue;
        var control = "input";
        if (/<select\b/i.test(item))
            control = "select";
        else if (/data-pm-control=["']date["']|\btype=["']date["']/i.test(item))
            control = "date";
        else if (/data-pm-control=["']daterange["']/i.test(item))
            control = "daterange";
        var options = [];
        if (control === "select") {
            var optRe_2 = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
            var om_2 = void 0;
            while ((om_2 = optRe_2.exec(item))) {
                var name_10 = String(om_2[1] || "")
                    .replace(/<[^>]+>/g, "")
                    .trim();
                if (name_10 && name_10 !== "全部" && !options.includes(name_10)) {
                    options.push(name_10);
                }
            }
        }
        pushField(__assign({ id: uid("f"), label: label, control: control }, (options.length ? { options: options } : {})));
    }
    if (fields.length)
        return fields;
    // 2) 移动端 WeUI 查询条
    var searchPh = (_o = (_l = src
        .match(/<input\b[^>]*\bpm-mq-search-input\b[^>]*placeholder=["']([^"']+)["']/i)) === null || _l === void 0 ? void 0 : _l[1]) === null || _o === void 0 ? void 0 : _o.trim();
    if (searchPh) {
        pushField({ id: uid("f"), label: searchPh, control: "input" });
    }
    var statusOpts = [];
    var optRe = /data-pm-mq-opt=["']([^"']+)["']/gi;
    var om;
    while ((om = optRe.exec(src))) {
        var name_11 = String(om[1] || "").trim();
        if (name_11 && !statusOpts.includes(name_11))
            statusOpts.push(name_11);
    }
    if (statusOpts.length) {
        var statusLabel = ((_r = (_q = src
            .match(/pm-mq-status-panel[^>]*aria-label=["']([^"']+)["']/i)) === null || _q === void 0 ? void 0 : _q[1]) === null || _r === void 0 ? void 0 : _r.trim()) || "状态";
        pushField({
            id: uid("f"),
            label: statusLabel,
            control: "select",
            options: statusOpts,
        });
    }
    // 筛选面板里的额外字段
    var extraRe = /<div\b[^>]*\bpm-mq-extra-item\b[^>]*>[\s\S]*?<label[^>]*>([\s\S]*?)<\/label>/gi;
    var em;
    while ((em = extraRe.exec(src))) {
        var label = String(em[1] || "")
            .replace(/<[^>]+>/g, "")
            .trim();
        if (label)
            pushField({ id: uid("f"), label: label, control: "input" });
    }
    if (fields.length)
        return fields;
    // 3) AI 常见结构：label + input/select 成对（允许中间夹 span/div）
    var pairRe = /<label\b[^>]*>([\s\S]*?)<\/label>[\s\S]{0,120}?(<(?:input|select)\b[\s\S]*?>)/gi;
    var pm;
    while ((pm = pairRe.exec(src))) {
        var label = String(pm[1] || "")
            .replace(/<[^>]+>/g, "")
            .trim()
            .replace(/[：:]\s*$/, "");
        if (!label || /查询|重置|搜索/.test(label))
            continue;
        var ctrl = String(pm[2] || "");
        var control = "input";
        if (/^<select\b/i.test(ctrl))
            control = "select";
        else if (/\btype=["']date["']/i.test(ctrl))
            control = "date";
        var options = [];
        if (control === "select") {
            var optRe_3 = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
            var om2 = void 0;
            // 用完整 body 再扫该 select 附近选项成本高；从后续片段不够时跳过
            var selectChunk = src.slice(pm.index, pm.index + 800);
            while ((om2 = optRe_3.exec(selectChunk))) {
                var name_12 = String(om2[1] || "")
                    .replace(/<[^>]+>/g, "")
                    .trim();
                if (name_12 && name_12 !== "全部" && !options.includes(name_12))
                    options.push(name_12);
            }
        }
        pushField(__assign({ id: uid("f"), label: label, control: control }, (options.length ? { options: options } : {})));
    }
    if (fields.length)
        return fields;
    // 4) span/div 标签文案 + 紧随其后的控件（无 label 标签）
    var softPairRe = /<(?:span|div)\b[^>]*\b(?:label|filter-label|form-label|name)\b[^>]*>([\s\S]*?)<\/(?:span|div)>[\s\S]{0,80}?(<(?:input|select)\b[\s\S]*?>)/gi;
    var sm;
    while ((sm = softPairRe.exec(src))) {
        var label = String(sm[1] || "")
            .replace(/<[^>]+>/g, "")
            .trim()
            .replace(/[：:]\s*$/, "");
        if (!label)
            continue;
        var ctrl = String(sm[2] || "");
        var control = "input";
        if (/^<select\b/i.test(ctrl))
            control = "select";
        else if (/\btype=["']date["']/i.test(ctrl))
            control = "date";
        pushField({ id: uid("f"), label: label, control: control });
    }
    if (fields.length)
        return fields;
    // 5) 仅有 placeholder 的 input
    var phRe = /<input\b(?![^>]*\btype=["'](?:hidden|submit|button|checkbox|radio)["'])[^>]*placeholder=["']([^"']+)["'][^>]*>/gi;
    var phm;
    while ((phm = phRe.exec(src))) {
        var label = String(phm[1] || "")
            .replace(/^请输入/, "")
            .replace(/^请选择/, "")
            .trim();
        if (label)
            pushField({ id: uid("f"), label: label, control: "input" });
    }
    // 6) 裸 select：用首个非「全部」option 或附近文案作字段名
    if (!fields.length) {
        var selRe = /<select\b[^>]*>[\s\S]*?<\/select>/gi;
        var selm = void 0;
        var idx = 0;
        while ((selm = selRe.exec(src))) {
            var chunk = selm[0];
            var options = [];
            var optRe_4 = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
            var om2 = void 0;
            while ((om2 = optRe_4.exec(chunk))) {
                var name_13 = String(om2[1] || "")
                    .replace(/<[^>]+>/g, "")
                    .trim();
                if (name_13 && name_13 !== "全部" && !options.includes(name_13))
                    options.push(name_13);
            }
            if (!options.length)
                continue;
            idx += 1;
            pushField({
                id: uid("f"),
                label: options[0].length <= 8 ? options[0] : "\u7B5B\u9009\u9879".concat(idx),
                control: "select",
                options: options,
            });
        }
    }
    return fields;
}
/**
 * 从原型 HTML 解析查询条件区块
 */
function extractQueryBlocksFromHtml(html) {
    var out = [];
    for (var _i = 0, _a = extractPmBlockDivs(html, "query"); _i < _a.length; _i++) {
        var hit = _a[_i];
        out.push({
            id: hit.id,
            type: "query",
            title: "查询条件",
            // 保持页面原文标签，避免打开任意原型时被「规范化」改掉
            fields: extractQueryFieldsFromBody(hit.body),
        });
    }
    return out;
}
/** 草稿缺查询时，用原型 HTML 补齐；已有但字段更少时也用 HTML 补全 */
function mergeQueryBlocksFromHtml(blocks, html) {
    var fromHtml = extractQueryBlocksFromHtml(html);
    if (!fromHtml.length)
        return blocks;
    var byId = new Map(blocks.filter(function (b) { return b.type === "query"; }).map(function (b) { return [b.id, b]; }));
    var changed = false;
    var next = __spreadArray([], blocks, true);
    var _loop_10 = function (q) {
        var existing = byId.get(q.id);
        if (!existing) {
            next.push(q);
            byId.set(q.id, q);
            changed = true;
            return "continue";
        }
        if (existing.type !== "query")
            return "continue";
        var fields = Array.isArray(existing.fields) ? existing.fields : [];
        var htmlFields = Array.isArray(q.fields) ? q.fields : [];
        if (!htmlFields.length)
            return "continue";
        if (fields.length >= htmlFields.length)
            return "continue";
        var idx = next.findIndex(function (b) { return b.id === q.id; });
        if (idx < 0)
            return "continue";
        var merged = __assign(__assign({}, existing), { fields: htmlFields });
        next[idx] = merged;
        byId.set(q.id, merged);
        changed = true;
    };
    for (var _i = 0, fromHtml_3 = fromHtml; _i < fromHtml_3.length; _i++) {
        var q = fromHtml_3[_i];
        _loop_10(q);
    }
    return changed ? sortBlocksForScreen(next) : blocks;
}
/**
 * 打开编辑前：用当前页 HTML 回填同一 id 的组件内容（字段/列/操作等）
 * 「系统组件生成」后 bindings 常为空壳，必须以页面 HTML 为准回显
 */
function refreshBlockFromHtml(block, html) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    var src = String(html || "");
    if (!src.trim() || !(block === null || block === void 0 ? void 0 : block.id))
        return block;
    if (block.type === "query") {
        var from = extractQueryBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return block;
        var cur = Array.isArray(block.fields) ? block.fields : [];
        var next = Array.isArray(from.fields) ? from.fields : [];
        // 页面上能解析出字段时，编辑弹窗优先展示页面内容
        if (next.length) {
            return __assign(__assign({}, block), { title: block.title || from.title, fields: next });
        }
        return cur.length ? block : __assign(__assign({}, block), { title: block.title || from.title });
    }
    if (block.type === "table") {
        var from = extractTableBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return normalizeTableBlock(block);
        var curCols = Array.isArray(block.columns) ? block.columns : [];
        var nextCols = Array.isArray(from.columns) ? from.columns : [];
        var curActs = Array.isArray(block.actions) ? block.actions : [];
        var nextActs = Array.isArray(from.actions) ? from.actions : [];
        var useCols = nextCols.length ? nextCols : curCols;
        var useActs = nextActs.length ? nextActs : curActs;
        return normalizeTableBlock(__assign(__assign({}, block), { title: block.title || from.title, columns: useCols, actions: useActs, actionModals: __assign(__assign({}, (block.actionModals || {})), (from.actionModals || {})), showSelectColumn: block.showSelectColumn || from.showSelectColumn }));
    }
    if (block.type === "action") {
        var from = extractActionBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return block;
        return __assign(__assign({}, block), { title: ((_a = from.title) === null || _a === void 0 ? void 0 : _a.trim()) ? from.title : block.title, style: from.style || block.style, modalSurfaceId: from.modalSurfaceId !== undefined && from.modalSurfaceId !== null
                ? from.modalSurfaceId
                : block.modalSurfaceId });
    }
    if (block.type === "modal") {
        var from = extractModalBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return block;
        return __assign(__assign({}, block), { title: from.title || block.title, modalVariant: from.modalVariant, bodyText: from.bodyText, fields: from.fields.length ? from.fields : block.fields, primaryBtn: from.primaryBtn || block.primaryBtn, cancelBtn: from.cancelBtn || block.cancelBtn, bindActionKey: block.bindActionKey || from.bindActionKey, surfaceId: block.surfaceId || from.surfaceId });
    }
    if (block.type === "cardList") {
        var from = extractCardListBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return block;
        var curActs = Array.isArray(block.actions) ? block.actions : [];
        var nextActs = Array.isArray(from.actions) ? from.actions : [];
        return __assign(__assign({}, block), { title: block.title || from.title, actions: nextActs.length ? nextActs : curActs, actionModals: __assign(__assign({}, (block.actionModals || {})), (from.actionModals || {})), fields: Array.isArray(from.fields) && from.fields.length
                ? from.fields
                : block.fields });
    }
    if (block.type === "menu") {
        var from = extractMenuBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return block;
        return __assign(__assign({}, block), { title: ((_b = from.title) === null || _b === void 0 ? void 0 : _b.trim()) ? from.title : block.title, menuLevel: block.menuLevel || from.menuLevel, parentMenuId: block.parentMenuId !== undefined ? block.parentMenuId : from.parentMenuId });
    }
    if (block.type === "pageTitle") {
        var from = extractPageTitleBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return block;
        return __assign(__assign({}, block), { title: ((_c = from.title) === null || _c === void 0 ? void 0 : _c.trim()) ? from.title : block.title });
    }
    if (block.type === "detail") {
        var from = extractDetailBlocksFromHtml(src).find(function (x) { return x.id === block.id; });
        if (!from)
            return sanitizeDetailBlock(block);
        // 页面是 AI 自由表单、回填成空壳时：保留已有绑定，避免编辑后冲掉字段/列表
        if (isDetailExtractStub(from) && !isDetailExtractStub(block)) {
            return sanitizeDetailBlock(__assign(__assign({}, block), { title: ((_d = from.title) === null || _d === void 0 ? void 0 : _d.trim()) ? from.title : block.title, interactType: from.interactType || block.interactType, actions: ((_e = from.actions) === null || _e === void 0 ? void 0 : _e.length) ? from.actions : block.actions, surfaceId: block.surfaceId || from.surfaceId }));
        }
        var useSections = from.useSections ||
            Boolean((_f = from.sections) === null || _f === void 0 ? void 0 : _f.length) ||
            Boolean(block.useSections);
        return sanitizeDetailBlock(__assign(__assign({}, block), { title: ((_g = from.title) === null || _g === void 0 ? void 0 : _g.trim()) ? from.title : block.title, interactType: from.interactType || block.interactType, useSections: useSections, fields: ((_h = from.fields) === null || _h === void 0 ? void 0 : _h.length) && !useSections ? from.fields : block.fields, lists: useSections
                ? []
                : preferRicherDetailLists(from.lists, block.lists), sections: preferRicherDetailSections(from.sections, block.sections), actions: ((_j = from.actions) === null || _j === void 0 ? void 0 : _j.length) ? from.actions : block.actions, surfaceId: block.surfaceId || from.surfaceId }));
    }
    return block;
}
/**
 * 从 start（指向 `<`）解析开标签长度，正确处理引号内的字符。
 * 若属性值里出现裸 `<`（常见于 data-bc 被冲坏），在 `<` 前强制收口，避免把正文吞进开标签。
 */
function matchOpenTagLength(html, start) {
    if (start < 0 || start >= html.length || html[start] !== "<")
        return -1;
    var i = start + 1;
    var quote = null;
    while (i < html.length) {
        var ch = html[i];
        if (quote) {
            // 属性值里不该出现标签起头；出现则视为属性被冲坏，在此收口
            if (ch === "<") {
                return i - start;
            }
            if (ch === quote)
                quote = null;
            i += 1;
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            i += 1;
            continue;
        }
        if (ch === ">")
            return i - start + 1;
        i += 1;
    }
    return -1;
}
/**
 * 修复「属性值吞进后续 HTML」的破损开标签（如 data-bc="xxx<div ...>）。
 * 编辑保存 / 预览加载时通用修复，避免详情页与其它屏样式整页错乱。
 * 覆盖常见块级开标签：section / div / form / article / main / header / aside / nav。
 */
function repairPrototypeOpenTagBleed(html) {
    var src = String(html || "");
    if (!src.trim())
        return src;
    var tagRe = /<(section|div|form|article|main|header|aside|nav)\b/gi;
    var out = "";
    var i = 0;
    var m;
    while ((m = tagRe.exec(src))) {
        var idx = m.index;
        if (idx < i)
            continue;
        out += src.slice(i, idx);
        var tagName = m[1];
        var j = idx + 1 + tagName.length;
        var quote = null;
        var fixed = false;
        while (j < src.length) {
            var ch = src[j];
            if (quote) {
                if (ch === "<") {
                    // data-bc="面包屑<div → data-bc="面包屑"><div
                    out += "".concat(src.slice(idx, j)).concat(quote, ">");
                    fixed = true;
                    i = j;
                    break;
                }
                if (ch === quote)
                    quote = null;
                j += 1;
                continue;
            }
            if (ch === '"' || ch === "'") {
                quote = ch;
                j += 1;
                continue;
            }
            if (ch === ">") {
                out += src.slice(idx, j + 1);
                j += 1;
                fixed = true;
                i = j;
                break;
            }
            j += 1;
        }
        if (!fixed) {
            out += src.slice(idx);
            return out;
        }
        tagRe.lastIndex = i;
    }
    out += src.slice(i);
    return out;
}
/**
 * 按 id 查找成对标签块起止（按嵌套深度，避免内层同名标签截断）
 * 例：整页表单内有 `<section class="pm-mp-form-card">` 时，不能用非贪婪 `</section>` 匹配外层屏
 */
function findTaggedBlockRange(html, tag, id) {
    var src = String(html || "");
    var idRe = new RegExp("id=[\"']".concat(escapeRegExp(id), "[\"']"), "i");
    var tagRe = new RegExp("^<".concat(tag, "\\b"), "i");
    var searchFrom = 0;
    while (searchFrom < src.length) {
        idRe.lastIndex = 0;
        var slice = src.slice(searchFrom);
        var idMatch = idRe.exec(slice);
        if (!idMatch || idMatch.index == null)
            return null;
        var idPos = searchFrom + idMatch.index;
        if (!isStandaloneHtmlIdAttr(src, idPos)) {
            searchFrom = idPos + 1;
            continue;
        }
        var start = src.lastIndexOf("<", idPos);
        if (start < 0) {
            searchFrom = idPos + 1;
            continue;
        }
        if (!tagRe.test(src.slice(start))) {
            searchFrom = idPos + 1;
            continue;
        }
        var openLen = matchOpenTagLength(src, start);
        if (openLen < 0) {
            searchFrom = idPos + 1;
            continue;
        }
        // id 必须落在这个开标签内
        if (idPos >= start + openLen) {
            searchFrom = idPos + 1;
            continue;
        }
        var openEnd = start + openLen;
        // 若开标签因属性出血被截断（未以 > 结束），补上 > 再平衡无意义——交由 repair 先修
        var lower = src.toLowerCase();
        var openTok = "<".concat(tag.toLowerCase());
        var closeTok = "</".concat(tag.toLowerCase(), ">");
        var depth = 1;
        var i = openEnd;
        // 截断开标签时 openEnd 指向 `<`，正文从这里开始，depth 仍从 1 找闭合
        var startsInsideBleed = src[openEnd - 1] !== ">";
        if (startsInsideBleed) {
            // 开标签未正常结束：无法可靠配平，交给上层 repair
            return null;
        }
        while (i < src.length && depth > 0) {
            var nextOpen = lower.indexOf(openTok, i);
            var nextClose = lower.indexOf(closeTok, i);
            if (nextClose < 0)
                return null;
            if (nextOpen >= 0 && nextOpen < nextClose) {
                var after = lower[nextOpen + openTok.length];
                if (after === ">" || after === " " || after === "\n" || after === "\t") {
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
        var end = i;
        while (end < src.length && /\s/.test(src[end]))
            end += 1;
        return { start: start, end: end };
    }
    return null;
}
/** 取出某屏 section 的完整 HTML */
function extractScreenSectionHtml(html, surfaceId) {
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return "";
    var range = findTaggedBlockRange(html, "section", id);
    return range ? html.slice(range.start, range.end) : "";
}
/** 按 data-scope 标题取整页（样机申请同款：同名，或仅差页/页面/主页且唯一） */
function extractScreenSectionByDataScope(html, scopeTitle) {
    var title = String(scopeTitle || "").trim();
    if (!title || !html)
        return "";
    var src = String(html || "");
    var findByScopeValue = function (want) {
        var scopeRe = new RegExp("\\bdata-scope=[\"']".concat(escapeRegExp(want), "[\"']"), "i");
        var searchFrom = 0;
        while (searchFrom < src.length) {
            var slice = src.slice(searchFrom);
            var m = scopeRe.exec(slice);
            if (!m || m.index == null)
                return "";
            var attrPos = searchFrom + m.index;
            var start = src.lastIndexOf("<", attrPos);
            if (start < 0 || !/^<section\b/i.test(src.slice(start))) {
                searchFrom = attrPos + 1;
                continue;
            }
            var openLen = matchOpenTagLength(src, start);
            if (openLen < 0 || attrPos >= start + openLen) {
                searchFrom = attrPos + 1;
                continue;
            }
            // 内嵌整页表单不占用宿主影响范围
            var openTag = src.slice(start, start + openLen);
            if (/\bdata-pm-embedded=["']1["']/i.test(openTag) ||
                /\bdata-parent-screen=/i.test(openTag)) {
                searchFrom = attrPos + 1;
                continue;
            }
            var range = findBalancedElementAt(src, "section", start);
            return range ? src.slice(range.start, range.end) : "";
        }
        return "";
    };
    var exact = findByScopeValue(title);
    if (exact)
        return exact;
    var allScopes = __spreadArray([], src.matchAll(/\bdata-scope=["']([^"']+)["']/gi), true).map(function (m) { return m[1]; });
    var unique = __spreadArray([], new Set(allScopes.filter(Boolean)), true);
    var hits = unique.filter(function (s) { return (0, impactScope_1.titlesCompatibleForScope)(s, title); });
    if (hits.length === 1)
        return findByScopeValue(hits[0]);
    if (hits.length > 1) {
        var longest = __spreadArray([], hits, true).sort(function (a, b) { return b.length - a.length; })[0];
        return findByScopeValue(longest);
    }
    return "";
}
/** 找到包含某组件 id 的最近一层 section HTML */
function extractScreenSectionContainingBlockId(html, blockId) {
    var found = findElementByDataPmBlockId(html, blockId);
    if (!found)
        return "";
    var before = html.slice(0, found.start);
    var openIdx = before.toLowerCase().lastIndexOf("<section");
    if (openIdx < 0)
        return "";
    var range = findBalancedElementAt(html, "section", openIdx);
    return range ? html.slice(range.start, range.end) : "";
}
/**
 * 压掉 AI 常写的虚高高度（min-height:800px / height:100vh），
 * 避免查询条件与列表之间被撑出大块空白。
 */
function normalizePrototypeShellLayout(html) {
    var next = String(html || "");
    if (!next.trim())
        return next;
    // .app / .layout 等外壳：过大 min-height → 随内容
    next = next.replace(/(\.(?:app|layout|wrapper|page-wrap)\s*\{[^}]*?)min-height\s*:\s*(?:800|900|1000)px/gi, "$1min-height:100%");
    // 主内容区：固定 100vh / 超大 min-height 会在缩放预览里留下空隙
    next = next.replace(/(\.(?:content|main-content|page-body|page-content)\s*\{)([^}]*)\}/gi, function (_all, open, body) {
        var b = body
            .replace(/height\s*:\s*calc\(\s*100vh[^)]*\)\s*;?/gi, "height:auto;")
            .replace(/height\s*:\s*100vh\s*;?/gi, "height:auto;")
            .replace(/min-height\s*:\s*(?:[6-9]\d{2}|1\d{3})px\s*;?/gi, "min-height:0;");
        return "".concat(open).concat(b, "}");
    });
    return next;
}
/** 是否为手拖标准壳（侧栏+主区 / 手机壳），而非 AI 自带 chrome */
function sectionHasHandBuiltShell(sectionHtml) {
    return /\bpm-page-main\b|\bpm-mobile-main\b|\bpm-page-shell\b|\bpm-mobile-shell\b/i.test(sectionHtml || "");
}
/**
 * 仅对手拖标准壳（含 pm-page-main / 手机壳）补 data-pm-builder=1。
 * AI 自带侧栏/顶栏的页面不要打标：预览会进 pm-builder-mode 藏掉壳子，看起来「样式全不对」。
 */
function markBuilderSectionsFromBlocks(html) {
    var src = String(html || "");
    if (!/data-pm-block-(?:id|type)\s*=/i.test(src))
        return src;
    return src.replace(/<section\b([^>]*)>/gi, function (full, attrs) {
        var _a;
        if (!/\bscreen\b/i.test(attrs))
            return full;
        if (/\bdata-pm-builder=/i.test(attrs))
            return full;
        var id = (_a = attrs.match(/\bid=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id)
            return full;
        var section = extractScreenSectionHtml(src, id);
        if (!/data-pm-block-(?:id|type)\s*=/i.test(section))
            return full;
        if (!sectionHasHandBuiltShell(section))
            return full;
        return "<section".concat(attrs, " data-pm-builder=\"1\">");
    });
}
/**
 * 去掉误标在 AI 页面上的 data-pm-builder=1（常见于旧提示词强制打标）。
 * 保留手拖标准壳上的标记。
 */
function stripSpuriousBuilderFlags(html) {
    var src = String(html || "");
    if (!/\bdata-pm-builder\s*=/i.test(src))
        return src;
    return src.replace(/<section\b([^>]*)>/gi, function (full, attrs) {
        var _a;
        if (!/\bscreen\b/i.test(attrs))
            return full;
        if (!/\bdata-pm-builder\s*=\s*["']1["']/i.test(attrs))
            return full;
        var id = (_a = attrs.match(/\bid=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (!id)
            return full;
        var section = extractScreenSectionHtml(src, id);
        // 标准 pm-page-shell 也可能只是 AI 沿用手建空屏后的整页产物，不能再
        // 单凭壳 class 保留 builder 标记；统一按 block 归属和实质正文判定。
        if (sectionHasHandBuiltShell(section) &&
            !isAiFullPageSurface(section)) {
            return full;
        }
        var cleaned = String(attrs).replace(/\s*data-pm-builder\s*=\s*["'][^"']*["']/i, "");
        return "<section".concat(cleaned, ">");
    });
}
/**
 * 从疑似「整份快照 JSON 被误写入原型」的内容里抽出 prototype 字段（JSON 字符串值）。
 */
function extractPrototypeFromEmbeddedJson(src) {
    var marker = '"prototype":"';
    var at = src.indexOf(marker);
    if (at < 0)
        return null;
    var i = at + marker.length;
    var out = "";
    while (i < src.length) {
        var ch = src[i];
        if (ch === "\\") {
            var n = src[i + 1];
            if (n === undefined)
                break;
            if (n === "n")
                out += "\n";
            else if (n === "r")
                out += "\r";
            else if (n === "t")
                out += "\t";
            else if (n === '"' || n === "\\" || n === "/")
                out += n;
            else if (n === "u" && /^[0-9a-fA-F]{4}/.test(src.slice(i + 2, i + 6))) {
                out += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16));
                i += 6;
                continue;
            }
            else
                out += n;
            i += 2;
            continue;
        }
        if (ch === '"')
            break;
        out += ch;
        i += 1;
    }
    if (!/<!DOCTYPE html|<html[\s>]|class=["']screen\b/i.test(out))
        return null;
    // 至少要有若干可解析属性，避免把偶然片段当整页
    if ((out.match(/\b(?:class|id)=["']/g) || []).length < 3)
        return null;
    return out;
}
/**
 * 把 JSON 风格过转义的 HTML（字面量 \"、\n）还原成可解析的标签属性。
 * 常见于库损坏/误把 snapshot JSON 写进原型字段后，属性变成 class=\"screen\"，
 * 导致 id/class 匹配失败、样式与影响范围全部错乱。
 */
function repairEscapedPrototypeHtml(html) {
    var src = String(html || "");
    if (!src)
        return src;
    var fromJson = extractPrototypeFromEmbeddedJson(src);
    if (fromJson)
        return fromJson;
    var escAttr = (src.match(/=\s*\\"/g) || []).length;
    var normalAttr = (src.match(/=\s*"/g) || []).length;
    if (escAttr < 8 || escAttr <= normalAttr)
        return src;
    var unescaped = "";
    try {
        // 内容本身已是 JSON 字符串体（含 \" \n），包一层引号再 parse
        unescaped = JSON.parse("\"".concat(src.replace(/\u2028|\u2029/g, ""), "\""));
    }
    catch (_a) {
        unescaped = src
            .replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) {
            return String.fromCharCode(parseInt(h, 16));
        })
            .replace(/\\n/g, "\n")
            .replace(/\\r/g, "\r")
            .replace(/\\t/g, "\t")
            .replace(/\\"/g, '"')
            .replace(/\\\//g, "/")
            .replace(/\\\\/g, "\\");
    }
    var nextClass = (unescaped.match(/class="/g) || []).length;
    var prevClass = normalAttr;
    if (nextClass >= 8 && nextClass > prevClass)
        return unescaped;
    return src;
}
/**
 * 纠正「UTF-8 被当成 Latin-1」类乱码（Ã/Â/å 等），仅在修复后中文明显变多时启用。
 */
function repairUtf8Mojibake(html) {
    var src = String(html || "");
    if (!src || !/[ÃÂåæçéèäøñ]/.test(src))
        return src;
    var zhBefore = (src.match(/[\u4e00-\u9fff]/g) || []).length;
    try {
        // eslint-disable-next-line no-undef
        var bytes = Uint8Array.from(src, function (ch) { return ch.charCodeAt(0) & 0xff; });
        var fixed = new TextDecoder("utf-8").decode(bytes);
        var zhAfter = (fixed.match(/[\u4e00-\u9fff]/g) || []).length;
        if (zhAfter >= zhBefore + 8 && !/�/.test(fixed))
            return fixed;
    }
    catch (_a) {
        /* ignore */
    }
    return src;
}
/** 取出手建整页右侧主内容区内 HTML */
function extractPmPageMainInner(sectionHtml) {
    var _a;
    var src = String(sectionHtml || "");
    if (!src.trim())
        return "";
    var m = src.match(/<main\b[^>]*\bdata-pm-content=["']1["'][^>]*>([\s\S]*?)<\/main>/i) ||
        src.match(/<main\b[^>]*\bclass=["'][^"']*\bpm-page-main\b[^"']*["'][^>]*>([\s\S]*?)<\/main>/i) ||
        src.match(/<main\b[^>]*\bclass=["'][^"']*\bpm-mobile-main\b[^"']*["'][^>]*>([\s\S]*?)<\/main>/i);
    // 主区绝不该含底栏；历史脏数据会把 tabbar 叠进 main，保存一次就多一个「首页」
    return stripMobileTabbars((_a = m === null || m === void 0 ? void 0 : m[1]) !== null && _a !== void 0 ? _a : "");
}
/** 去掉移动端底栏（可有多份残留） */
function stripMobileTabbars(html) {
    return removeElementsByOpenPattern(String(html || ""), /<(nav)\b([^>]*\bpm-mobile-tabbar\b[^>]*)>/gi);
}
/**
 * 判断纯文本是否像列表底部分页器
 */
function looksLikePaginationText(raw) {
    var t = String(raw || "")
        .replace(/<[^>]+>/g, "")
        .replace(/[\s\u00a0]+/g, "")
        .replace(/&nbsp;/gi, "");
    if (!t)
        return false;
    // “共 N 条订单/记录”常是列表工具栏里的业务总数，不能单独视作分页器。
    // 至少还要出现页容量、跳页或翻页信号，才允许按分页文案删除。
    var hasTotal = /共\d+条/.test(t);
    var hasPageSize = /\d+条\/?页|每页\d+条/.test(t);
    var hasJump = /前往\d*页|跳至\d*页/.test(t);
    var hasTurn = /(上一页|下一页|尾页)/.test(t) && /\d/.test(t);
    if (hasTotal && (hasPageSize || hasJump || hasTurn))
        return true;
    if (/\d+条\/?页/.test(t))
        return true;
    if (/每页\d+条/.test(t))
        return true;
    if (/前往\d*页|跳至\d*页/.test(t))
        return true;
    // 不要单凭「首页」判断：小程序底栏也常写「首页」，会误删整页
    if (/(上一页|下一页|尾页)/.test(t) && /\d/.test(t))
        return true;
    if (/首页/.test(t) &&
        /(上一页|下一页|尾页|共\d+条|\d+条\/?页|前往\d*页)/.test(t)) {
        return true;
    }
    if (t.length >= 4 &&
        t.length <= 40 &&
        /^[\d.<….\-<>&lt;&gt;]+$/i.test(t) &&
        (t.match(/\d/g) || []).length >= 3) {
        return true;
    }
    var keys = (t.match(/共\d*条|条\/?页|每页|前往|上一页|下一页/g) || []).length;
    return keys >= 2 && t.length < 100;
}
/**
 * 按 HTML 平衡边界删除“文本像分页器”的节点。
 * 必须从内向外处理：先删真正的 pagination，父级工具栏随后不再包含分页文案，
 * 避免旧版非贪婪正则从父 div 开始、在第一个子 div 处结束而留下孤儿闭合标签。
 */
function removeElementsMatchingPaginationText(html) {
    var s = String(html || "");
    var openRe = /<(div|nav|ul|ol|p|span|li|aside)\b[^>]*>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index == null || /\/\s*>$/.test(m[0]))
            continue;
        opens.push({ tag: m[1] || "div", index: m.index });
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var item = opens[i];
        var range = findBalancedElementAt(s, item.tag, item.index);
        if (!range)
            continue;
        var block = s.slice(range.start, range.end);
        var openEnd = block.indexOf(">");
        var closeStart = block.toLowerCase().lastIndexOf("</".concat(item.tag.toLowerCase(), ">"));
        if (openEnd < 0 || closeStart <= openEnd)
            continue;
        var body = block.slice(openEnd + 1, closeStart);
        // 文案兜底只能处理小型、无业务结构的叶子壳。包含整屏、主区、表格或表单的
        // 父容器即使内部出现分页文字，也绝不能整块删除。
        if (block.length > 1600 ||
            /<(?:section|main|table|thead|tbody|tr|form)\b/i.test(body)) {
            continue;
        }
        if (!looksLikePaginationText(body))
            continue;
        s = s.slice(0, range.start) + s.slice(range.end);
    }
    return s;
}
/** 按打开标签正则删除成对元素（找不到闭合则跳过该处，避免死循环） */
function removeElementsByOpenPattern(html, openRe) {
    var s = String(html || "");
    var guard = 0;
    while (guard++ < 80) {
        openRe.lastIndex = 0;
        var m = openRe.exec(s);
        if (!m || m.index == null)
            break;
        var tag = m[1] || "div";
        var range = findBalancedElementAt(s, tag, m.index);
        if (!range) {
            // 破损节点：至少删掉开标签，避免卡死
            s = s.slice(0, m.index) + s.slice(m.index + m[0].length);
            continue;
        }
        s = s.slice(0, range.start) + s.slice(range.end);
    }
    return s;
}
/**
 * 写入主区前清洗 freeHtml / 主区噪声：分页底栏、整页壳、截坏标签。
 */
function sanitizeInjectedFreeHtml(raw) {
    var s = String(raw || "").trim();
    if (!s)
        return "";
    // 误带的整页壳
    s = s.replace(/<!DOCTYPE[^>]*>/gi, "");
    s = s.replace(/<\/?(?:html|head|body|main|section)\b[^>]*>/gi, "");
    s = s.replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "");
    s = purgePrototypeChromeNoise(s);
    s = s.replace(/<(div|p|span|nav|ul|ol|li)\b[^>]*>\s*<\/\1>/gi, "");
    s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    // 去壳后若只剩空洞闭合标签
    s = s.replace(/^(?:\s*<\/div>\s*)+|(?:\s*<\/div>\s*)+$/gi, "").trim();
    if (!s || !/[0-9A-Za-z\u4e00-\u9fff]/.test(s))
        return "";
    if (looksLikePaginationText(s))
        return "";
    return s;
}
/** 写入主区的 AI 自由 HTML：清洗并打上不可删标记 */
function markAiFreeHtml(raw) {
    var inner = sanitizeInjectedFreeHtml(raw);
    if (!inner)
        return "";
    if (/\bdata-pm-ai=["']1["']/i.test(inner) || /\bpm-ai-free\b/i.test(inner)) {
        return inner;
    }
    return "<div class=\"pm-ai-free\" data-pm-ai=\"1\" data-pm-ai-label=\"AI\u751F\u6210\" title=\"AI\u751F\u6210\uFF08\u4E0D\u53EF\u5220\u9664\uFF09\">".concat(inner, "</div>");
}
/**
 * 修复会提前关掉外层 .content（常带 flex:1）的「孤儿 </div>」。
 * 典型：tab 按钮丢了 `<div class="tabs">` 却留着闭合标签 → 查询条件上方被撑出大块空白；
 * 操作行后多一个 </div> → 按钮与列表之间大空隙。
 */
function repairOrphanSurfaceClosures(html) {
    var s = String(html || "");
    if (!s)
        return s;
    // screen 正文以 tab-btn 开头、却只有 </div>：补回 <div class="tabs">
    s = s.replace(/(<section\b[^>]*>)\s*((?:<button\b[^>]*\btab-btn\b[^>]*>[\s\S]*?<\/button>\s*)+)(<\/div>)/gi, "$1\n<div class=\"tabs\">\n$2</div>");
    // 任意位置：tab-btn 串 + </div> + 查询卡，且向前看不到未闭合的 .tabs → 补包装
    s = s.replace(/((?:<button\b[^>]*\btab-btn\b[^>]*>[\s\S]*?<\/button>\s*)+)<\/div>(\s*<div\b[^>]*(?:\bcard\b[^>]*data-pm-block-type=["']query["']|data-pm-block-type=["']query["']))/gi, function (full, buttons, after, offset, src) {
        var before = src.slice(Math.max(0, offset - 160), offset);
        var tabsAt = before.toLowerCase().lastIndexOf("tabs");
        if (tabsAt >= 0) {
            var fromTabs = before.slice(Math.max(0, before.toLowerCase().lastIndexOf("<div", tabsAt)));
            if (/<div\b[^>]*\btabs\b/i.test(fromTabs) && !/<\/div>/i.test(fromTabs)) {
                return full; // 已在 .tabs 内，这个 </div> 是正常闭合
            }
        }
        return "<div class=\"tabs\">\n".concat(buttons, "</div>").concat(after);
    });
    // 已有 tabs 后再多一个 </div>（只认查询卡；tabs 内不允许嵌套 div，防止跨页回溯）
    s = s.replace(/(<div\b[^>]*\btabs\b[^>]*>(?:(?!<\/div>)[\s\S])*<\/div>)\s*<\/div>(\s*<div\b[^>]*\bdata-pm-block-type=["']query["'])/gi, "$1$2");
    // 操作行后多余 </div>（列表前）。
    // 操作行内不允许再套 div，否则 [\s\S]*? 会跨页回溯，把后面某页查询卡的 </div> 误删，
    // 列表嵌进查询卡 → 规范化反复改 HTML → 原型区一直闪。
    s = s.replace(/(<div\b[^>]*\bpm-action-row\b[^>]*>(?:(?!<\/div>)[\s\S])*<\/div>)\s*<\/div>(\s*<div\b[^>]*\bdata-pm-block-type=["'](?:table|query)["'])/gi, function (full, row, after, offset, src) {
        if (isClosingParentQueryCard(src, offset))
            return full;
        return "".concat(row, "\n").concat(after);
    });
    return s;
}
/** action-row 仍位于未闭合的 query 卡内时，其后 </div> 是宿主卡闭合 */
function isClosingParentQueryCard(html, actionRowOffset) {
    var _a;
    var before = String(html || "").slice(0, Math.max(0, actionRowOffset));
    var markers = __spreadArray([], before.matchAll(/\bdata-pm-block-type=["']query["']/gi), true);
    if (!markers.length)
        return false;
    var last = markers[markers.length - 1];
    var attrAt = (_a = last.index) !== null && _a !== void 0 ? _a : -1;
    if (attrAt < 0)
        return false;
    var openStart = before.lastIndexOf("<div", attrAt);
    if (openStart < 0)
        return false;
    var slice = before.slice(openStart);
    var depth = 0;
    var tokRe = /<\/?div\b[^>]*>/gi;
    var tm;
    while ((tm = tokRe.exec(slice))) {
        var tok = tm[0];
        if (/^<\//.test(tok))
            depth -= 1;
        else if (!/\/\s*>$/.test(tok))
            depth += 1;
    }
    return depth > 0;
}
/** AI 常见「应并列却漏写闭合」的条目 class（同 class 连续出现时先合上一个） */
var IMPLIED_SIBLING_DIV_CLASSES = new Set([
    "metric-card",
    "stat-card",
    "kpi-card",
    "info-item",
    "filter-item",
    "form-item",
    "rank-row",
    "lg-row",
    "bar-col",
    "step-item",
    "timeline-item",
    "summary-item",
]);
function classListFromOpenTag(tag) {
    var m = String(tag || "").match(/\bclass\s*=\s*["']([^"']*)["']/i);
    if (!m)
        return [];
    return m[1]
        .split(/\s+/)
        .map(function (c) { return c.trim(); })
        .filter(Boolean);
}
function siblingClassOf(classes) {
    for (var _i = 0, classes_1 = classes; _i < classes_1.length; _i++) {
        var c = classes_1[_i];
        if (IMPLIED_SIBLING_DIV_CLASSES.has(c))
            return c;
    }
    return null;
}
/**
 * 补上「同级条目」漏写的 </div>。
 * 典型：看板 metric-card / 详情 info-item 未闭合就开下一个 → 卡片互相嵌套、栅格塌掉。
 * 须在 repairScreenInnerDivBalance 之前执行（否则会先删掉本用于合卡的 </div>）。
 */
function repairImpliedSiblingDivClosures(html) {
    var src = String(html || "");
    if (!src.trim())
        return src;
    var out = "";
    var last = 0;
    var stack = [];
    var re = /<\/?div\b[^>]*>/gi;
    var m;
    while ((m = re.exec(src))) {
        out += src.slice(last, m.index);
        var tok = m[0];
        var isClose = /^<\//.test(tok);
        var selfClose = /\/\s*>$/.test(tok);
        if (isClose) {
            if (stack.length)
                stack.pop();
            out += tok;
        }
        else if (selfClose) {
            out += tok;
        }
        else {
            var classes = classListFromOpenTag(tok);
            var sib = siblingClassOf(classes);
            while (sib && stack.length) {
                var top_1 = stack[stack.length - 1];
                if (!top_1.includes(sib))
                    break;
                out += "</div>";
                stack.pop();
            }
            stack.push(classes);
            out += tok;
        }
        last = m.index + tok.length;
    }
    out += src.slice(last);
    return out;
}
/**
 * 重建「只剩月份标签」的残缺柱状图（AI 常丢掉 .bar-chart/.bar-col/.bar，只留 b-label + 孤儿 </div>）。
 */
function repairBareChartLabelSeries(html) {
    var s = String(html || "");
    if (!s.trim() || !/\bb-label\b/i.test(s))
        return s;
    return s.replace(/(<div\b[^>]*\bchart-title\b[^>]*>[\s\S]*?<\/div>)\s*((?:<div\b[^>]*\bb-label\b[^>]*>[\s\S]*?<\/div>\s*(?:<\/div>\s*)*){2,})/gi, function (full, title, labelsBlock) {
        if (/\bbar-chart\b|\bbar-col\b/i.test(labelsBlock))
            return full;
        var labels = __spreadArray([], labelsBlock.matchAll(/<div\b[^>]*\bb-label\b[^>]*>([\s\S]*?)<\/div>/gi), true);
        if (labels.length < 2)
            return full;
        var cols = labels
            .map(function (lm, i) {
            var text = String(lm[1] || "")
                .replace(/<[^>]+>/g, "")
                .trim();
            var h = 32 + ((i * 19) % 58);
            return "<div class=\"bar-col\"><div class=\"bar\" style=\"height:".concat(h, "%\"></div><div class=\"b-label\">").concat(text, "</div></div>");
        })
            .join("\n");
        return "".concat(title, "\n<div class=\"bar-chart\">\n").concat(cols, "\n</div>");
    });
}
/**
 * donut-wrap 有图例却没有 .donut 时补一枚（用页面已有 conic-gradient 样式）。
 */
function repairEmptyDonutCharts(html) {
    var _a;
    var s = String(html || "");
    if (!/\bdonut-wrap\b/i.test(s))
        return s;
    var openRe = /<div\b[^>]*\bdonut-wrap\b[^>]*>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index != null)
            opens.push(m.index);
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var range = findBalancedElementAt(s, "div", opens[i]);
        if (!range)
            continue;
        var block = s.slice(range.start, range.end);
        var openTag = ((_a = block.match(/^<div\b[^>]*>/i)) === null || _a === void 0 ? void 0 : _a[0]) || "";
        var closeIdx = block.toLowerCase().lastIndexOf("</div>");
        if (!openTag || closeIdx < 0)
            continue;
        var inner = block.slice(openTag.length, closeIdx);
        // 注意：donut-legend 含 "donut" 子串，必须按 class token 精确判断
        if (/class=["'](?:[^"']*\s)?donut(?:\s[^"']*)?["']/i.test(inner))
            continue;
        if (!/\bdonut-legend\b|\blg-row\b/i.test(inner))
            continue;
        var next = "".concat(openTag, "\n<div class=\"donut\" aria-hidden=\"true\"></div>\n").concat(inner, "</div>");
        s = s.slice(0, range.start) + next + s.slice(range.end);
    }
    return s;
}
/**
 * 详情 info-item 只有标签没有值时补占位，避免栅格出现空洞。
 */
function repairEmptyInfoItems(html) {
    var s = String(html || "");
    if (!/\binfo-item\b/i.test(s))
        return s;
    var openRe = /<div\b[^>]*\binfo-item\b[^>]*>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index != null)
            opens.push(m.index);
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var range = findBalancedElementAt(s, "div", opens[i]);
        if (!range)
            continue;
        var block = s.slice(range.start, range.end);
        if (/\bi-value\b/i.test(block))
            continue;
        if (!/\bi-label\b/i.test(block))
            continue;
        var closeIdx = block.toLowerCase().lastIndexOf("</div>");
        if (closeIdx < 0)
            continue;
        var next = block.slice(0, closeIdx) + "<div class=\"i-value\">\u2014</div>" + block.slice(closeIdx);
        s = s.slice(0, range.start) + next + s.slice(range.end);
    }
    return s;
}
/** 判断某位置是否落在手建整页（data-pm-builder=1）内——手建页禁止被全页 AI 结构修复改写 */
function isInsideHandBuiltScreen(html, index) {
    var before = String(html || "").slice(0, Math.max(0, index));
    var lastSection = before.toLowerCase().lastIndexOf("<section");
    if (lastSection < 0)
        return false;
    var openEnd = before.indexOf(">", lastSection);
    if (openEnd < 0)
        return false;
    var openTag = before.slice(lastSection, openEnd + 1);
    return (/\bscreen\b/i.test(openTag) && /\bdata-pm-builder=["']1["']/i.test(openTag));
}
/**
 * 查询按钮若误写在 filter-grid 内，挪到网格外（与手拖标准一致，避免和 4 列网格抢格）。
 * 必须用成对定位：旧版正则会把「已在网格外的 filter-actions」误当成在网格内，
 * 多插一层 </div> 并拆散卡片，保存后再合并就会留下两组「查询/重置」。
 * 手建整页（data-pm-builder=1）跳过，避免保存其它影响范围时被连带改写。
 */
function repairQueryActionsOutsideGrid(html) {
    var s = String(html || "");
    if (!/\bfilter-grid\b/i.test(s) || !/\bfilter-actions\b/i.test(s))
        return s;
    var openRe = /<div\b[^>]*\bfilter-grid\b[^>]*>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index != null)
            opens.push(m.index);
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var gridStart = opens[i];
        if (isInsideHandBuiltScreen(s, gridStart))
            continue;
        var gridRange = findBalancedElementAt(s, "div", gridStart);
        if (!gridRange)
            continue;
        var gridHtml = s.slice(gridRange.start, gridRange.end);
        var actionsOpen = /<div\b[^>]*\bfilter-actions\b[^>]*>/i.exec(gridHtml);
        if (!actionsOpen || actionsOpen.index == null)
            continue;
        var actionsAbs = gridRange.start + actionsOpen.index;
        var actionsRange = findBalancedElementAt(s, "div", actionsAbs);
        if (!actionsRange)
            continue;
        // 必须整块落在 filter-grid 内部；已在网格外的不要动
        if (actionsRange.start < gridRange.start ||
            actionsRange.end > gridRange.end) {
            continue;
        }
        var actionsHtml = s.slice(actionsRange.start, actionsRange.end);
        var next = s.slice(0, actionsRange.start) + s.slice(actionsRange.end);
        var newGrid = findBalancedElementAt(next, "div", gridStart);
        if (!newGrid)
            continue;
        next =
            next.slice(0, newGrid.end) + actionsHtml + next.slice(newGrid.end);
        s = next;
    }
    return s;
}
var DEFAULT_QUERY_FILTER_ACTIONS_HTML = "<div class=\"filter-actions\"><button type=\"button\" class=\"btn btn-primary\">\u67E5\u8BE2</button><button type=\"button\" class=\"btn\">\u91CD\u7F6E</button></div>";
/** 查询卡片后是否紧跟孤儿筛选项/按钮 */
function measureTrailingQueryOrphans(html, blockEnd) {
    var _a;
    var consumed = 0;
    var after = html.slice(blockEnd);
    while (true) {
        var rest = after.slice(consumed);
        var lead = ((_a = rest.match(/^\s*/)) === null || _a === void 0 ? void 0 : _a[0]) || "";
        var at = blockEnd + consumed + lead.length;
        if (at >= html.length)
            break;
        if (/^<(?:section|main|aside|nav|header)\b/i.test(html.slice(at)) ||
            /^<div\b[^>]*\b(?:pm-block|pm-action-row|data-pm-block-|filter-grid)\b/i.test(html.slice(at, at + 220)) ||
            /^<div\b[^>]*\bclass=["'][^"']*\bcard\b[^"']*["'][^>]*\bdata-pm-block-/i.test(html.slice(at, at + 280))) {
            break;
        }
        var open_2 = html.slice(at).match(/^<div\b[^>]*>/i);
        if (!open_2)
            break;
        var isActions = /\bfilter-actions\b/i.test(open_2[0]);
        var isItem = /\bfilter-item\b/i.test(open_2[0]);
        if (!isActions && !isItem)
            break;
        var ar = findBalancedElementAt(html, "div", at);
        if (!ar)
            break;
        if (isActions) {
            var orphanHtml = html.slice(ar.start, ar.end);
            if (!/>(?:查询|重置|搜索)\s*</.test(orphanHtml))
                break;
        }
        consumed = ar.end - blockEnd;
    }
    return consumed;
}
/**
 * 每个查询组件只保留一组「查询/重置」：
 * - 已规范（仅一组、无卡片外残留）则不动——避免保存 A 屏时重写全文档
 * - 去掉卡片内多余的 filter-actions / 卡片后孤儿按钮
 */
function normalizeQueryBlockActions(html) {
    var s = String(html || "");
    if (!/\bdata-pm-block-type=["']query["']/i.test(s))
        return s;
    var openRe = /<div\b[^>]*\bdata-pm-block-type=["']query["'][^>]*>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index != null)
            opens.push(m.index);
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var range = findBalancedElementAt(s, "div", opens[i]);
        if (!range)
            continue;
        var block = s.slice(range.start, range.end);
        // 移动端 WeUI 查询条自带搜索钮，不注入 Web 的 filter-actions
        if (/\bpm-mq\b/i.test(block)) {
            continue;
        }
        var consumed = measureTrailingQueryOrphans(s, range.end);
        var faCount = (block.match(/\bfilter-actions\b/gi) || []).length;
        // 已健康：恰好一组、无孤儿。即使按钮仍在 grid 内也不在保存链路里整页挪动
        if (faCount === 1 && consumed === 0) {
            continue;
        }
        // 无 grid、无按钮、无孤儿：不是 Web 标准查询卡，别注入
        if (faCount === 0 && consumed === 0 && !/\bfilter-grid\b/i.test(block)) {
            continue;
        }
        // 去掉卡片内已有 filter-actions
        var innerOpens = [];
        var innerRe = /<div\b[^>]*\bfilter-actions\b[^>]*>/gi;
        var im = void 0;
        while ((im = innerRe.exec(block))) {
            if (im.index != null)
                innerOpens.push(im.index);
        }
        for (var j = innerOpens.length - 1; j >= 0; j--) {
            var ir = findBalancedElementAt(block, "div", innerOpens[j]);
            if (!ir)
                continue;
            block = block.slice(0, ir.start) + block.slice(ir.end);
        }
        if (/\bfilter-grid\b/i.test(block) || consumed > 0 || innerOpens.length > 0) {
            var closeIdx = block.toLowerCase().lastIndexOf("</div>");
            if (closeIdx >= 0) {
                block =
                    block.slice(0, closeIdx) +
                        DEFAULT_QUERY_FILTER_ACTIONS_HTML +
                        block.slice(closeIdx);
            }
        }
        s = s.slice(0, range.start) + block + s.slice(range.end + consumed);
    }
    return s;
}
/** 只对指定屏/节点做查询按钮归一，避免改写其它影响范围 */
function normalizeQueryBlockActionsInSurface(html, surfaceId) {
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return html;
    var range = findTaggedBlockRange(html, "section", id) ||
        findTaggedBlockRange(html, "div", id);
    if (!range)
        return html;
    var chunk = html.slice(range.start, range.end);
    var nextChunk = normalizeQueryBlockActions(chunk);
    if (nextChunk === chunk)
        return html;
    return html.slice(0, range.start) + nextChunk + html.slice(range.end);
}
/** AI 壳 + 组件混排时的结构修复流水线（顺序固定） */
function repairAiComponentStructure(html) {
    var s = String(html || "");
    if (!s.trim())
        return s;
    s = repairImpliedSiblingDivClosures(s);
    s = repairBareChartLabelSeries(s);
    s = repairEmptyDonutCharts(s);
    s = repairEmptyInfoItems(s);
    s = repairQueryActionsOutsideGrid(s);
    s = normalizeQueryBlockActions(s);
    s = repairScreenInnerDivBalance(s);
    return s;
}
/**
 * 平衡每个 `.screen` 内部的 div。
 * AI 按组件生成看板/图表时常见「多写 </div>」：孤儿闭合会按 HTML5 规则提前关掉外层
 * `.content` / `.main` / `.app`，把统计卡甩到 `.screen` 外 → 每页都看得见统计且版式乱掉。
 * 策略：屏内深度为 0 时丢弃多余 `</div>`；结束时补齐未闭合的 `</div>`。
 */
function repairScreenInnerDivBalance(html) {
    var s = String(html || "");
    if (!s.trim())
        return s;
    var openRe = /<section\b([^>]*)>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index == null)
            continue;
        if (!/\bclass\s*=\s*["'][^"']*\bscreen\b/i.test(m[1] || ""))
            continue;
        opens.push(m.index);
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var range = findBalancedElementAt(s, "section", opens[i]);
        if (!range)
            continue;
        var section = s.slice(range.start, range.end);
        var fixed = balanceDivsInsideScreenSection(section);
        if (fixed !== section) {
            s = s.slice(0, range.start) + fixed + s.slice(range.end);
        }
    }
    return s;
}
function balanceDivsInsideScreenSection(sectionHtml) {
    var openMatch = String(sectionHtml || "").match(/^<section\b[^>]*>/i);
    if (!openMatch)
        return sectionHtml;
    var closeIdx = sectionHtml.toLowerCase().lastIndexOf("</section>");
    if (closeIdx < 0)
        return sectionHtml;
    var openTag = openMatch[0];
    var inner = sectionHtml.slice(openTag.length, closeIdx);
    var tail = sectionHtml.slice(closeIdx);
    var out = "";
    var depth = 0;
    var tokenRe = /<\/?div\b[^>]*>/gi;
    var last = 0;
    var tm;
    while ((tm = tokenRe.exec(inner))) {
        out += inner.slice(last, tm.index);
        var tok = tm[0];
        var isClose = /^<\//.test(tok);
        var selfClose = /\/\s*>$/.test(tok);
        if (isClose) {
            if (depth <= 0) {
                // 孤儿闭合：丢掉，避免逃出本屏关掉外层壳
                last = tm.index + tok.length;
                continue;
            }
            depth -= 1;
            out += tok;
        }
        else if (selfClose) {
            out += tok;
        }
        else {
            depth += 1;
            out += tok;
        }
        last = tm.index + tok.length;
    }
    out += inner.slice(last);
    if (depth > 0)
        out += "\n".concat("</div>".repeat(depth));
    return openTag + out + tail;
}
/**
 * 中和 AI 自写 `<style>` 里与组件/预览壳冲突的 `.screen` display 规则。
 * 显隐由 `data-pm-builder-css` / sanitize 统一负责；AI 的 `display:block|none` 会冲掉 flex 布局。
 */
function neutralizeAiScreenDisplayRules(html) {
    var s = String(html || "");
    if (!s.trim())
        return s;
    return s.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, function (full, attrs, css) {
        var a = String(attrs || "");
        if (/\bdata-pm-builder-css\b/i.test(a))
            return full;
        if (/\bdata-pm-sanitize-overlays/i.test(a))
            return full;
        if (/\bdata-pm-ai-screen-neutralized\b/i.test(a))
            return full;
        if (!/\.screen\b/i.test(css))
            return full;
        var touched = false;
        var next = String(css).replace(/\.screen(?:\.active(?:[^{]*))?\s*\{([^}]*)\}/gi, function (rule, body) {
            touched = true;
            var brace = rule.indexOf("{");
            var sel = brace >= 0 ? rule.slice(0, brace).trim() : rule;
            // 保留 .screen.active 的 display（flex 布局页）；只剥离裸 .screen 的 display
            if (/\.screen\.active\b/i.test(sel))
                return rule;
            var cleaned = String(body)
                .replace(/display\s*:\s*[^;]+;?/gi, "")
                .replace(/;\s*;/g, ";")
                .trim()
                .replace(/^;|;$/g, "");
            if (!cleaned)
                return "/* pm:neutralized ".concat(sel.trim(), " display */");
            return "".concat(sel, "{").concat(cleaned, "}");
        });
        if (!touched)
            return full;
        var attrsOut = /\bdata-pm-ai-screen-neutralized\b/i.test(a)
            ? a
            : "".concat(a, " data-pm-ai-screen-neutralized=\"1\"");
        return "<style".concat(attrsOut, ">").concat(next, "</style>");
    });
}
/**
 * 从整份原型 HTML 彻底清除分页器 / 破损标签 / 主区内误嵌套的 page-shell。
 * 不依赖 main 成对（旧稿常有 `ain>` 截断），可安全对已落库原型反复调用。
 */
function purgePrototypeChromeNoise(html) {
    var s = String(html || "");
    if (!s)
        return s;
    // 0) 组件外科合并后残留：破碎标签、操作行后多余 </div>（会造成按钮与列表大空隙）
    s = s.replace(/\/\s*<\/em>[^<\n]*">\s*/gi, "");
    s = s.replace(/<\/?em>/gi, "");
    s = repairOrphanSurfaceClosures(s);
    s = repairAiComponentStructure(s);
    // 1) class 含 pagination / pager 的整块节点
    s = removeElementsByOpenPattern(s, /<(div|nav|ul|ol)\b([^>]*\b(?:pagination|ant-pagination|el-pagination|pm-pagination|pager|page-bar|pagebar)\b[^>]*)>/gi);
    // 2) 文案像分页的块（含嵌套 span）；用平衡边界删除，禁止破坏父工具栏。
    // 故意不含 section：整页（尤其移动端底栏含「首页」）绝不能当分页删掉。
    s = removeElementsMatchingPaginationText(s);
    // 3) 残留纯文本分页串（需同时像「共N条 + 条/页 / 前往」组合，避免误伤「共 0 条」状态文案）
    s = s.replace(/共\s*[\d,]+\s*条[\s\S]{0,100}?(?:\d+\s*条\s*\/\s*页|每\s*页[\s\S]{0,20}?\d+\s*条)/gi, "");
    s = s.replace(/\d+\s*条\s*\/\s*页/gi, "");
    s = s.replace(/每\s*页\s*(显示)?\s*\d+\s*条/gi, "");
    s = s.replace(/前往\s*\d*\s*页/gi, "");
    s = s.replace(/跳至\s*\d*\s*页/gi, "");
    // 「前往」与「页」被拆成多个 span 时
    s = s.replace(/<span\b[^>]*>\s*前往\s*<\/span>\s*<span\b[^>]*>\s*\d*\s*<\/span>\s*<span\b[^>]*>\s*页\s*<\/span>/gi, "");
    // 分页页码 span；绝不能误伤快捷角标 / 状态徽标等业务数字
    s = s.replace(/<span\b([^>]*)>\s*(?:&lt;|&gt;|[<>]|…|\.\.\.|\d+)\s*<\/span>/gi, function (full, attrs) {
        var a = String(attrs || "");
        if (/\bpm-shortcut-badge\b/i.test(a) ||
            /\bpm-mp-form-badge\b/i.test(a) ||
            /\bpm-badge\b/i.test(a) ||
            /\bdata-pm-/i.test(a)) {
            return full;
        }
        var t = full.replace(/<[^>]+>/g, "").trim();
        if (/^(\d+|<|>|…|\.\.\.|&lt;|&gt;)$/i.test(t))
            return "";
        return full;
    });
    // 4) 截坏的 </main> → ain>（勿误伤真正的 </main>）
    s = s.replace(/(?:^|[\s"'>;])\/?ain\s*>/gi, " ");
    s = s.replace(/(^|[^A-Za-z/])ain\s*>/gi, "$1");
    // 5) 主区内误嵌套的第二层 pm-page-shell（成对剥壳；破损时启发式）
    for (var pass = 0; pass < 4; pass++) {
        var before = s;
        s = s.replace(/(<main\b[^>]*(?:\bpm-page-main\b|data-pm-content)[^>]*>)([\s\S]*?)(<\/main>)/gi, function (_full, open, inner, close) {
            if (!/\bpm-page-shell\b/i.test(inner) && !/<main\b/i.test(inner)) {
                return open + inner + close;
            }
            var body = inner;
            var shellOpen = /<div\b[^>]*\bpm-page-shell\b[^>]*>/i.exec(body);
            if (shellOpen && shellOpen.index != null) {
                var shellRange = findBalancedElementAt(body, "div", shellOpen.index);
                if (shellRange) {
                    var openLen = shellOpen[0].length;
                    var kids = body
                        .slice(shellRange.start + openLen, shellRange.end)
                        .replace(/\s*<\/div>\s*$/i, "");
                    kids = kids.replace(/<\/?main\b[^>]*>/gi, "");
                    body =
                        body.slice(0, shellRange.start) +
                            kids +
                            body.slice(shellRange.end);
                }
                else {
                    body = body.replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "");
                    body = body.replace(/<\/?main\b[^>]*>/gi, "");
                    body = dropExcessClosingDivs(body);
                }
            }
            else {
                body = body.replace(/<\/?main\b[^>]*>/gi, "");
            }
            return open + body + close;
        });
        if (s === before)
            break;
    }
    s = s.replace(/<(div|p|span|nav|ul|ol|li)\b[^>]*>\s*<\/\1>/gi, "");
    // 删除噪声发生在首轮结构修复之后；末尾再平衡一次，防止历史脏节点留下孤儿闭合。
    s = repairScreenInnerDivBalance(s);
    return repairPrototypeSurfaceLayout(s);
}
/** AI HTML 独占整页时，系统组件清理不得重编译页面壳。 */
function isAiFullPageSurface(surfaceHtml) {
    var _a;
    var source = String(surfaceHtml || "").trimStart();
    var open = source.slice(0, source.indexOf(">") + 1);
    if (/\bdata-pm-ai-page\s*=\s*["']?1["']?/i.test(open))
        return true;
    var hasBuilderMarker = /\bdata-pm-builder\s*=\s*["']?1["']?/i.test(open);
    var hasOwnedBlocks = /\bdata-pm-block-id\s*=/i.test(source);
    if (hasOwnedBlocks)
        return false;
    if (hasBuilderMarker) {
        // 历史的自由生成链路会沿用手建空屏的 section 开标签，因此可能同时
        // 带 data-pm-builder=1，但正文已经被 AI 整页源码替换。真正的手拖页
        // 只要有内容就一定有 data-pm-block-id；没有归属 block、主区却存在
        // 实质内容时必须按 AI 整页处理，避免空 bindings 把 AI 侧栏重编译为空。
        var looksLikeRewrittenFullPage = /\bdata-pm-node-id\s*=/i.test(source) ||
            (/\bpm-page-shell\b/i.test(source) &&
                /\b(?:pm-page-main|data-pm-content)\b/i.test(source));
        // 旧系统组件 fixture/历史稿可能只有 data-pm-builder，没有标准壳和
        // block 归属；继续交给原组件修复链路，不能仅凭 table/button 误判。
        if (!looksLikeRewrittenFullPage)
            return false;
        var main = ((_a = source.match(/<main\b[^>]*\b(?:data-pm-content\s*=|class\s*=\s*["'][^"']*\bpm-page-main\b)[^>]*>([\s\S]*?)<\/main>/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        var content = main || source;
        var withoutAssets = content
            .replace(/<style\b[\s\S]*?<\/style>/gi, "")
            .replace(/<script\b[\s\S]*?<\/script>/gi, "");
        var visibleText = withoutAssets
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;|&#160;/gi, " ")
            .replace(/\s+/g, "")
            .trim();
        var hasRichContent = /<(?:header|article|table|form|button|input|select|textarea|h[1-6])\b/i.test(withoutAssets);
        return visibleText.length > 0 || hasRichContent;
    }
    // 兼容首次 AI 自由生成的历史稿：旧链路未补 data-pm-ai-page，但整屏没有
    // 任何系统组件归属标记。此类页面也必须按 AI 整页保护，不能自动清洗。
    return true;
}
function mapScreenSurfaceHtml(html, surfaceId, transform) {
    var id = String(surfaceId || "").trim();
    if (!id)
        return html;
    var range = findTaggedBlockRange(String(html || ""), "section", id);
    if (!range)
        return html;
    var before = String(html || "");
    var surface = before.slice(range.start, range.end);
    var nextSurface = transform(surface);
    if (nextSurface === surface)
        return before;
    return before.slice(0, range.start) + nextSurface + before.slice(range.end);
}
/** 只清理指定 screen，确保系统组件编辑不会改写其它影响范围。 */
function repairBuilderPrototypeSurfaceHtml(html, surfaceId) {
    return mapScreenSurfaceHtml(html, surfaceId, function (surface) {
        if (isAiFullPageSurface(surface))
            return surface;
        return repairComponentsPrototypeHtml(stripRedundantQueryActionButtonsFromHtml(purgePrototypeChromeNoise(surface)));
    });
}
/** 去掉因剥壳多出来的 </div>（从末尾删到开闭数量平衡） */
function dropExcessClosingDivs(html) {
    var s = String(html || "");
    for (var guard = 0; guard < 20; guard++) {
        var opens = (s.match(/<div\b/gi) || []).length;
        var closes = (s.match(/<\/div>/gi) || []).length;
        if (closes <= opens)
            break;
        var idx = s.toLowerCase().lastIndexOf("</div>");
        if (idx < 0)
            break;
        s = s.slice(0, idx) + s.slice(idx + "</div>".length);
    }
    return s;
}
/**
 * 修复「组件跑到 main 外面 / 嵌套空壳」的错乱结构。
 * 常见于旧版 hybrid：空主区被当成 AI 正文后，upsert 把查询/列表拼到壳外。
 */
function repairPrototypeSurfaceLayout(html) {
    var s = String(html || "");
    if (!s.trim())
        return s;
    var re = /<section\b[^>]*>/gi;
    var opens = [];
    var m;
    while ((m = re.exec(s))) {
        if (m.index == null)
            continue;
        opens.push({ index: m.index, tag: m[0] });
    }
    // 从后往前替换，避免偏移
    for (var i = opens.length - 1; i >= 0; i--) {
        var start = opens[i].index;
        var range = findBalancedElementAt(s, "section", start);
        if (!range)
            continue;
        var section = s.slice(range.start, range.end);
        var fixed = repairOneScreenSectionLayout(section);
        if (fixed !== section) {
            s = s.slice(0, range.start) + fixed + s.slice(range.end);
        }
    }
    return s;
}
/**
 * 主区 </main> 之后的合法壳（移动端底栏/顶栏/状态栏），不算「组件泄漏」。
 * 旧逻辑把底栏 menu 的 data-pm-block-* 当成泄漏，每次 purge 都会重排并往 main 里堆空行，
 * 再叠加「打开即清洗」→ 保存组件后原型区无限刷新。
 */
function stripLegitimateAfterMainChrome(after) {
    return String(after || "")
        .replace(/<nav\b[^>]*\bpm-mobile-tabbar\b[^>]*>[\s\S]*?<\/nav>/gi, "")
        .replace(/<header\b[^>]*\bpm-mobile-topbar\b[^>]*>[\s\S]*?<\/header>/gi, "")
        .replace(/<div\b[^>]*\bpm-mobile-status\b[^>]*>[\s\S]*?<\/div>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "");
}
/** 主区外是否真有跑出来的内容组件（查询/列表等）；底栏菜单不算 */
function afterMainHasLeakedContent(after) {
    var rest = stripLegitimateAfterMainChrome(after);
    return /data-pm-block-type=["'](?:query|table|action|cardList|detail|shortcut|action-row)["']/i.test(rest);
}
function collapseRunawayMainBlankLines(mainInner) {
    return String(mainInner || "").replace(/(?:\n[ \t]*){3,}/g, "\n\n");
}
function repairOneScreenSectionLayout(sectionHtml) {
    var _a, _b, _c, _d;
    var src = String(sectionHtml || "");
    var sectionOpen = (_a = src.match(/^<section\b[^>]*>/i)) === null || _a === void 0 ? void 0 : _a[0];
    if (!sectionOpen)
        return src;
    if (!/\bpm-page-main\b|\bpm-mobile-main\b|data-pm-content/i.test(src)) {
        return src;
    }
    var closeIdx = src.toLowerCase().lastIndexOf("</section>");
    if (closeIdx < 0)
        return src;
    var inner = src.slice(sectionOpen.length, closeIdx);
    var mainOpenRe = /<main\b[^>]*(?:\bpm-page-main\b|data-pm-content|\bpm-mobile-main\b)[^>]*>/i;
    var mo = mainOpenRe.exec(inner);
    if (!mo || mo.index == null)
        return src;
    var firstClose = inner.toLowerCase().indexOf("</main>", mo.index);
    if (firstClose < 0)
        return src;
    var openEnd = mo.index + mo[0].length;
    var mainInner = inner.slice(openEnd, firstClose);
    var after = inner.slice(firstClose + "</main>".length);
    var hasLeak = afterMainHasLeakedContent(after);
    var nestedShell = /<div\b[^>]*\bpm-page-shell\b/i.test(mainInner) ||
        /<div\b[^>]*\bpm-mobile-shell\b/i.test(mainInner) ||
        /<main\b/i.test(mainInner);
    if (!hasLeak && !nestedShell) {
        // 治愈历史误修留下的空白行膨胀（幂等）
        var cleaned = collapseRunawayMainBlankLines(mainInner);
        if (cleaned === mainInner)
            return src;
        return (sectionOpen +
            inner.slice(0, openEnd) +
            cleaned +
            inner.slice(firstClose) +
            src.slice(closeIdx));
    }
    var sider = ((_b = inner.match(/<aside\b[^>]*\bpm-page-sider\b[^>]*>[\s\S]*?<\/aside>/i)) === null || _b === void 0 ? void 0 : _b[0]) || "<aside class=\"pm-page-sider\" aria-label=\"\u83DC\u5355\"></aside>";
    var content = "".concat(mainInner, "\n").concat(after)
        .replace(/<\/?main\b[^>]*>/gi, "")
        .replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "")
        .replace(/<div\b[^>]*\bpm-mobile-shell\b[^>]*>/gi, "")
        .replace(/<aside\b[^>]*\bpm-page-sider\b[^>]*>[\s\S]*?<\/aside>/gi, "");
    content = dropExcessClosingDivs(content)
        .replace(/^\s*<\/div>\s*/gi, "")
        .replace(/(?:\s*<\/div>\s*)+$/gi, "")
        .trim();
    // 主区里的底栏一律清掉，只保留壳外那一份
    content = stripMobileTabbars(content);
    content = collapseRunawayMainBlankLines(content);
    var mobile = /\bdata-pm-platform=["']mobile["']/i.test(sectionOpen);
    if (mobile) {
        var topbar = ((_c = inner.match(/<header\b[^>]*\bpm-mobile-topbar\b[^>]*>[\s\S]*?<\/header>/i)) === null || _c === void 0 ? void 0 : _c[0]) || "<header class=\"pm-mobile-topbar\"></header>";
        // 从整段 inner 取底栏（可能在 main 内或外），再统一挂到 main 后
        var tabbar = ((_d = inner.match(/<nav\b[^>]*\bpm-mobile-tabbar\b[^>]*>[\s\S]*?<\/nav>/i)) === null || _d === void 0 ? void 0 : _d[0]) || "";
        return "".concat(sectionOpen, "\n  <div class=\"pm-mobile-shell\">\n    ").concat(topbar, "\n    <main class=\"pm-mobile-main pm-page-main\" data-pm-content=\"1\">\n").concat(content, "\n    </main>\n    ").concat(tabbar, "\n  </div>\n</section>");
    }
    return "".concat(sectionOpen, "\n  <div class=\"pm-page-shell\">\n    ").concat(sider, "\n    <main class=\"pm-page-main\" data-pm-content=\"1\">\n").concat(content, "\n    </main>\n  </div>\n</section>");
}
/** 清空指定屏主区正文（图片转原型重建时避免旧分页被 hybrid 保留） */
function clearPrototypeSurfaceMain(html, surfaceId) {
    var _a, _b;
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return html;
    var range = findTaggedBlockRange(html, "section", id);
    if (!range)
        return html;
    var section = html.slice(range.start, range.end);
    // 优先：整段替换为干净壳（不怕嵌套 main / ain> 破损）
    var sectionOpen = (_a = section.match(/^<section\b[^>]*>/i)) === null || _a === void 0 ? void 0 : _a[0];
    var sider = ((_b = section.match(/<aside\b[^>]*\bpm-page-sider\b[^>]*>[\s\S]*?<\/aside>/i)) === null || _b === void 0 ? void 0 : _b[0]) ||
        "<aside class=\"pm-page-sider\" aria-label=\"\u83DC\u5355\"></aside>";
    var platform = /\bdata-pm-platform=["']mobile["']/i.test(sectionOpen || "")
        ? "mobile"
        : "web";
    if (sectionOpen) {
        var cleanSection = platform === "mobile"
            ? "".concat(sectionOpen, "\n  <div class=\"pm-mobile-shell\">\n    <header class=\"pm-mobile-topbar\"></header>\n    <main class=\"pm-mobile-main pm-page-main\" data-pm-content=\"1\">\n    </main>\n  </div>\n</section>")
            : "".concat(sectionOpen, "\n  <div class=\"pm-page-shell\">\n    ").concat(sider, "\n    <main class=\"pm-page-main\" data-pm-content=\"1\">\n    </main>\n  </div>\n</section>");
        return html.slice(0, range.start) + cleanSection + html.slice(range.end);
    }
    // 兜底：尽力清空第一个 main
    var mainOpenRe = /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
    var openMatch = section.match(mainOpenRe);
    if (!openMatch || openMatch.index == null)
        return html;
    var mainRange = findBalancedElementAt(section, "main", openMatch.index);
    if (!mainRange) {
        // 破损 main：从开标签切到 section 末尾前，重写一个空 main
        var openEnd_1 = openMatch.index + openMatch[0].length;
        var closeSection = section.toLowerCase().lastIndexOf("</section>");
        if (closeSection < 0)
            return html;
        section =
            section.slice(0, openMatch.index) +
                "<main class=\"pm-page-main\" data-pm-content=\"1\">\n</main>\n" +
                section.slice(closeSection);
        return html.slice(0, range.start) + section + html.slice(range.end);
    }
    var openEnd = openMatch.index + openMatch[0].length;
    var closeStart = closingTagStart(section, "main", mainRange.end);
    if (closeStart < openEnd)
        return html;
    var newSection = section.slice(0, openEnd) + "\n" + section.slice(closeStart);
    return html.slice(0, range.start) + newSection + html.slice(range.end);
}
/** 根据文案与主区结构，推断 AI 自由区应插入的位置（不要无脑贴末尾） */
function inferFreeHtmlSlot(freeHtml, mainHtml) {
    var free = String(freeHtml || "");
    var main = String(mainHtml || "");
    var hasQuery = /\bdata-pm-block-type=["']query["']/i.test(main);
    var hasTable = /\bdata-pm-block-type=["'](?:table|cardList)["']/i.test(main);
    if (/统计|看板|指标|KPI|概览|汇总|卡片墙|数据卡片/i.test(free)) {
        if (hasQuery)
            return "afterQuery";
        return "start";
    }
    if (/步骤|流程|向导|wizard/i.test(free))
        return "start";
    if (/说明|提示|注意|帮助|tip|备注|规则/i.test(free)) {
        return hasTable ? "afterTable" : "end";
    }
    // 列表页默认插在列表前（查询/操作之后），更符合业务阅读顺序
    if (hasTable)
        return "beforeTable";
    if (hasQuery)
        return "afterQuery";
    return "end";
}
function insertIntoMainHtmlAtSlot(mainInner, free, slot) {
    var html = String(mainInner || "");
    var chunk = String(free || "").trim();
    if (!chunk)
        return html;
    if (!html.trim())
        return chunk;
    if (slot === "start") {
        return "".concat(chunk, "\n").concat(html);
    }
    if (slot === "end") {
        return "".concat(html, "\n").concat(chunk);
    }
    if (slot === "afterQuery") {
        var after = lastBlockTypeEnd(html, "query");
        if (after >= 0) {
            return html.slice(0, after) + "\n".concat(chunk, "\n") + html.slice(after);
        }
        var before = firstActionOrTableStart(html);
        if (before >= 0) {
            return html.slice(0, before) + "".concat(chunk, "\n") + html.slice(before);
        }
        return "".concat(chunk, "\n").concat(html);
    }
    if (slot === "beforeTable") {
        var before = firstTableOrCardListStart(html);
        if (before >= 0) {
            return html.slice(0, before) + "".concat(chunk, "\n") + html.slice(before);
        }
        return "".concat(html, "\n").concat(chunk);
    }
    if (slot === "afterTable") {
        var ranges = __spreadArray(__spreadArray([], findBlockTypeRanges(html, "table"), true), findBlockTypeRanges(html, "cardList"), true).sort(function (a, b) { return a.end - b.end; });
        var last = ranges[ranges.length - 1];
        if (last) {
            return html.slice(0, last.end) + "\n".concat(chunk, "\n") + html.slice(last.end);
        }
        return "".concat(html, "\n").concat(chunk);
    }
    return "".concat(html, "\n").concat(chunk);
}
/**
 * 把自由 HTML 按逻辑槽位插入主区（默认推断；可指定 slot）。
 */
function appendUnmarkedHtmlToSurfaceMain(html, surfaceId, freeHtml, slot) {
    var free = markAiFreeHtml(freeHtml);
    var id = String(surfaceId || "").trim();
    if (!free || !id || !html)
        return html;
    var useRange = findTaggedBlockRange(html, "section", id) ||
        findTaggedBlockRange(html, "div", id);
    if (!useRange)
        return html;
    var section = html.slice(useRange.start, useRange.end);
    var mainOpenRe = /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
    var openMatch = section.match(mainOpenRe);
    if (!openMatch || openMatch.index == null) {
        return injectUnmarkedHtmlIntoSurfaceMain(html, id, free);
    }
    var mainRange = findBalancedElementAt(section, "main", openMatch.index);
    if (!mainRange)
        return html;
    var openEnd = openMatch.index + openMatch[0].length;
    var closeStart = closingTagStart(section, "main", mainRange.end);
    if (closeStart < openEnd)
        return html;
    var inner = section.slice(openEnd, closeStart);
    var resolved = !slot || slot === "auto" ? inferFreeHtmlSlot(free, inner) : slot;
    var nextInner = insertIntoMainHtmlAtSlot(inner, free, resolved);
    var newSection = section.slice(0, openEnd) + nextInner + section.slice(closeStart);
    return html.slice(0, useRange.start) + newSection + html.slice(useRange.end);
}
/**
 * 把 AI 自由 HTML 写入指定屏主区（作为非组件正文）。
 * 随后 upsert 系统组件时会走 hybrid 合并，保留这段 HTML。
 */
function injectUnmarkedHtmlIntoSurfaceMain(html, surfaceId, freeHtml) {
    // 调用方若已 mark 过，markAiFreeHtml 会原样返回
    var free = markAiFreeHtml(freeHtml);
    var id = String(surfaceId || "").trim();
    if (!free || !id || !html)
        return html;
    var range = findTaggedBlockRange(html, "section", id);
    if (!range)
        return html;
    var section = html.slice(range.start, range.end);
    var mainOpenRe = /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
    var openMatch = section.match(mainOpenRe);
    if (!openMatch || openMatch.index == null) {
        var closeIdx = section.toLowerCase().lastIndexOf("</section>");
        if (closeIdx < 0)
            return html;
        var injected = section.slice(0, closeIdx) +
            "<main class=\"pm-page-main\" data-pm-content=\"1\">\n".concat(free, "\n</main>\n") +
            section.slice(closeIdx);
        return html.slice(0, range.start) + injected + html.slice(range.end);
    }
    var openStart = openMatch.index;
    var mainRange = findBalancedElementAt(section, "main", openStart);
    if (!mainRange)
        return html;
    var openEnd = openStart + openMatch[0].length;
    var closeStart = closingTagStart(section, "main", mainRange.end);
    if (closeStart < openEnd)
        return html;
    var newSection = section.slice(0, openEnd) + "\n".concat(free, "\n") + section.slice(closeStart);
    return html.slice(0, range.start) + newSection + html.slice(range.end);
}
/** 主内容区里的「可拖拽组件」类型（带 data-pm-block-id，可被增删改） */
var MAIN_CONTENT_BLOCK_TYPES = new Set([
    "query",
    "table",
    "action",
    "shortcut",
    "cardList",
]);
var VOID_HTML_TAGS = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
]);
/**
 * 在 rangeEnd（可含闭合标签后空白）之前，找回真正的 `</tag>` 起点。
 * 切勿用 `range.end - "</tag>".length`：findBalancedElementAt 的 end 会吞掉尾随空白，
 * 减法会把插入点算进闭合标签内部，撕开成可见字母（如 “div”“ain>”）。
 */
function closingTagStart(html, tag, rangeEnd) {
    var closeTok = "</".concat(String(tag || "div").toLowerCase(), ">");
    var at = String(html || "")
        .toLowerCase()
        .lastIndexOf(closeTok, Math.max(0, rangeEnd - 1));
    return at;
}
/**
 * 从打开标签起点按嵌套深度找到成对结束位置（支持任意标签名）
 * end：闭合标签之后，并吞掉紧随的空白（便于整段删除）
 */
function findBalancedElementAt(html, tag, start) {
    var openRe = new RegExp("^<".concat(escapeRegExp(tag), "\\b([^>]*)>"), "i");
    var openMatch = html.slice(start).match(openRe);
    if (!openMatch)
        return null;
    var openFull = openMatch[0];
    var openEnd = start + openFull.length;
    if (VOID_HTML_TAGS.has(tag.toLowerCase()) || /\/\s*>$/.test(openFull)) {
        return { start: start, end: openEnd };
    }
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
            if (after === ">" || after === " " || after === "\n" || after === "\t" || after === "/") {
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
    var end = i;
    while (end < html.length && /\s/.test(html[end]))
        end += 1;
    return { start: start, end: end };
}
/**
 * 查询卡片破损（缺闭合）时：估一个「安全结束点」——
 * 第一个误嵌套的其它系统组件开标签处，或 filter-actions 之后。
 *
 * 重要：查询卡若已正确成对闭合，必须返回 -1。
 * 若在 filter-actions 后仍返回位置，会把后面的「兄弟列表」误判成嵌套，
 * 导致手动追加列表插进查询卡内部、删除时截断错位。
 */
function softEndForUnclosedQuery(html, queryOpenStart) {
    var openMatch = html.slice(queryOpenStart).match(/^<div\b[^>]*>/i);
    if (!openMatch)
        return -1;
    var i = queryOpenStart + openMatch[0].length;
    var depth = 1;
    var lower = html.toLowerCase();
    var afterActions = -1;
    while (i < html.length && depth > 0) {
        var nextOpen = lower.indexOf("<div", i);
        var nextClose = lower.indexOf("</div>", i);
        if (nextClose < 0)
            break;
        if (nextOpen >= 0 && nextOpen < nextClose) {
            var openTagEnd = html.indexOf(">", nextOpen);
            if (openTagEnd < 0)
                break;
            var openTag = html.slice(nextOpen, openTagEnd + 1);
            if (depth === 1 && /\bdata-pm-block-type=["'](?!query)[^"']+["']/i.test(openTag)) {
                // 其它组件被嵌进查询卡：在此截断
                return nextOpen;
            }
            depth += 1;
            i = openTagEnd + 1;
            continue;
        }
        depth -= 1;
        i = nextClose + 6;
        if (depth === 1) {
            // 刚回到查询卡一层：可能是 filter-grid / filter-actions 结束
            afterActions = i;
            while (afterActions < html.length && /\s/.test(html[afterActions])) {
                afterActions += 1;
            }
        }
    }
    // 已正确闭合：不要把「查询卡外的兄弟组件」当成 soft end
    if (depth === 0)
        return -1;
    return afterActions > 0 ? afterActions : -1;
}
/** soft 位置是否真的开着嵌套系统组件（跳过空白与多余的 </div>） */
function hasNestedSystemBlockAt(html, pos) {
    var i = Math.max(0, pos);
    while (i < html.length && /\s/.test(html[i]))
        i += 1;
    // 跳过查询卡自身尚未吃掉的闭合标签，避免把兄弟列表误判成嵌套
    while (/^<\/div>/i.test(html.slice(i, i + 6))) {
        i += 6;
        while (i < html.length && /\s/.test(html[i]))
            i += 1;
    }
    return /^<(?:div|section|article)\b[^>]*\bdata-pm-block-type=["']/i.test(html.slice(i, i + 220));
}
/**
 * 修复：列表/操作等被嵌进查询卡片（缺 </div> 或包住后续组件）→ 拆成兄弟节点。
 * 这是「查询和列表像在同一块白卡片里、且删不掉」的根因。
 */
function repairNestedBlocksInsideQueryCards(html) {
    var s = String(html || "");
    if (!/\bdata-pm-block-type=["']query["']/i.test(s))
        return s;
    var openRe = /<div\b[^>]*\bdata-pm-block-type=["']query["'][^>]*>/gi;
    var opens = [];
    var m;
    while ((m = openRe.exec(s))) {
        if (m.index != null)
            opens.push(m.index);
    }
    for (var i = opens.length - 1; i >= 0; i--) {
        var qStart = opens[i];
        var soft = softEndForUnclosedQuery(s, qStart);
        if (soft < 0 || soft <= qStart)
            continue;
        var hasNestedSibling = hasNestedSystemBlockAt(s, soft);
        var balanced = findBalancedElementAt(s, "div", qStart);
        if (!hasNestedSibling) {
            // 仅缺闭合：在 soft（filter-actions 后）补上
            if (balanced)
                continue;
            s = s.slice(0, soft) + "</div>\n" + s.slice(soft);
            continue;
        }
        if (balanced) {
            // query> … nested … </query> → query> … </query> nested …
            var before = s.slice(qStart, soft);
            var nestedAndRest = s.slice(soft, balanced.end);
            var closeIdx = nestedAndRest.toLowerCase().lastIndexOf("</div>");
            if (closeIdx < 0)
                continue;
            var nestedOnly = nestedAndRest.slice(0, closeIdx);
            var afterClose = nestedAndRest.slice(closeIdx + 6);
            var rebuilt = "".concat(before, "</div>\n").concat(nestedOnly).concat(afterClose);
            s = s.slice(0, qStart) + rebuilt + s.slice(balanced.end);
        }
        else {
            s = s.slice(0, soft) + "</div>\n" + s.slice(soft);
        }
    }
    return s;
}
/** 按 data-pm-block-id 定位成对元素（成对失败时用非贪婪兜底，避免删改残留） */
function findElementByDataPmBlockId(html, blockId) {
    var id = String(blockId || "").trim();
    if (!id || !html)
        return null;
    var openRe = new RegExp("<([a-zA-Z][\\w-]*)\\b[^>]*\\bdata-pm-block-id=[\"']".concat(escapeRegExp(id), "[\"'][^>]*>"), "i");
    var m = openRe.exec(html);
    if (!m || m.index == null)
        return null;
    var tag = m[1];
    var range = findBalancedElementAt(html, tag, m.index);
    if (range) {
        // 成对成功但仍可能「查询包着列表」：查询卡若含其它 block，截到嵌套块之前
        var openTag_1 = html.slice(m.index, m.index + m[0].length);
        if (/\bdata-pm-block-type=["']query["']/i.test(openTag_1)) {
            var soft = softEndForUnclosedQuery(html, m.index);
            if (soft > m.index && soft < range.end && hasNestedSystemBlockAt(html, soft)) {
                return { start: m.index, end: soft, tag: tag };
            }
        }
        return { start: range.start, end: range.end, tag: tag };
    }
    // 破损嵌套：查询卡优先用 soft end（不要只吃到第一个 </div>）
    var openTag = m[0];
    if (/\bdata-pm-block-type=["']query["']/i.test(openTag)) {
        var soft = softEndForUnclosedQuery(html, m.index);
        if (soft > m.index) {
            return { start: m.index, end: soft, tag: tag };
        }
    }
    // 其它类型：非贪婪匹配到第一个闭合标签
    var loose = new RegExp("^<[\\s\\S]*?<\\/".concat(escapeRegExp(tag), ">"), "i").exec(html.slice(m.index));
    if (loose) {
        return { start: m.index, end: m.index + loose[0].length, tag: tag };
    }
    // 实在不成对：至少去掉开标签，避免后续再追加一份造成「双份组件」
    return { start: m.index, end: m.index + m[0].length, tag: tag };
}
/** 强制删除指定 data-pm-block-id 节点（删改组件时用） */
function removeElementByDataPmBlockId(html, blockId) {
    var out = String(html || "");
    for (var guard = 0; guard < 20; guard++) {
        var found = findElementByDataPmBlockId(out, blockId);
        if (!found)
            break;
        out = out.slice(0, found.start) + out.slice(found.end);
    }
    return out;
}
/**
 * 去掉侧栏/底栏/顶栏等壳，只留正文（AI 写的屏往往没有 pm-page-main）
 */
function stripBuilderChromeFromSectionInner(inner) {
    var _a;
    var s = String(inner || "");
    var chrome = [
        { tag: "aside", className: "pm-page-sider" },
        { tag: "nav", className: "pm-mobile-tabbar" },
        { tag: "div", className: "pm-mobile-status" },
        { tag: "header", className: "pm-mobile-topbar" },
    ];
    for (var _i = 0, chrome_1 = chrome; _i < chrome_1.length; _i++) {
        var c = chrome_1[_i];
        var re = new RegExp("<".concat(c.tag, "\\b[^>]*\\bclass=[\"'][^\"']*\\b").concat(c.className, "\\b[^\"']*[\"'][^>]*>"), "i");
        var m = re.exec(s);
        if (!m || m.index == null)
            continue;
        var range = findBalancedElementAt(s, c.tag, m.index);
        if (range)
            s = s.slice(0, range.start) + s.slice(range.end);
    }
    var shellOpen = s.match(/^\s*<div\b[^>]*\bclass=["'][^"']*\b(pm-page-shell|pm-mobile-shell)\b[^"']*["'][^>]*>/i);
    if (shellOpen) {
        var range = findBalancedElementAt(s, "div", (_a = shellOpen.index) !== null && _a !== void 0 ? _a : 0);
        if (range) {
            var openLen = shellOpen[0].length;
            s = s.slice(range.start + openLen, range.end).replace(/<\/div>\s*$/i, "");
            // 壳内若已有 main，只取 main 内（空主区也必须返回空串，绝不能把空 <main> 标签当正文）
            if (/<main\b[^>]*(?:\bpm-page-main\b|data-pm-content|\bpm-mobile-main\b)/i.test(s)) {
                return extractPmPageMainInner("<section>".concat(s, "</section>"));
            }
            var main = extractPmPageMainInner("<section>".concat(s, "</section>"));
            if (main.trim())
                return main;
        }
    }
    return s.trim();
}
/**
 * 读取某屏可用于「组件合并」的正文：
 * 优先 pm-page-main / pm-mobile-main；否则取 AI 屏 section 内正文（去掉壳）
 *
 * 关键：只要 section 里已有主区 main（哪怕为空），就只取 main 内。
 * 空主区切勿回退到整段 section——否则会把 page-shell / 空 main 标签当成「AI 正文」，
 * hybrid 合并把组件拼到壳外面，分页等噪声也清不干净。
 */
function extractScreenBodyForMerge(sectionHtml) {
    var _a, _b;
    var src = String(sectionHtml || "").trim();
    if (!src)
        return "";
    var fromMain = extractPmPageMainInner(src);
    if (/<main\b[^>]*(?:\bpm-page-main\b|data-pm-content|\bpm-mobile-main\b)/i.test(src)) {
        return fromMain;
    }
    // 自由 HTML 的 screen 可使用语义化 main/article；仅认可明确的 screen 根。
    var rootTag = (_b = (_a = src.match(/^<(section|main|article|div)\b/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.toLowerCase();
    if (!rootTag || (rootTag !== 'section' && !/^<[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["']/i.test(src)))
        return "";
    var openLen = matchOpenTagLength(src, 0);
    if (openLen < 0 || src[openLen - 1] !== ">")
        return "";
    var closeIdx = src.toLowerCase().lastIndexOf("</".concat(rootTag, ">"));
    if (closeIdx < 0)
        return "";
    var inner = src.slice(openLen, closeIdx);
    return stripBuilderChromeFromSectionInner(inner);
}
/**
 * 去掉主区里的手建内容组件后，是否还剩 AI/其它非组件 HTML
 * （有则组件增删改必须外科合并，不能整页重编译）
 */
function hasUnmarkedPrototypeContent(mainHtml) {
    var _a;
    var html = String(mainHtml || "");
    if (!html.trim())
        return false;
    for (var guard = 0; guard < 80; guard++) {
        var openRe = /<(div|button|span|a|section|article)\b[^>]*\bdata-pm-block-id=["']([^"']+)["'][^>]*>/gi;
        var hitId = null;
        var m = void 0;
        while ((m = openRe.exec(html))) {
            var type = (_a = m[0].match(/data-pm-block-type=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
            if (type && MAIN_CONTENT_BLOCK_TYPES.has(type)) {
                hitId = m[2];
                break;
            }
        }
        if (!hitId)
            break;
        var next = removeElementByDataPmBlockId(html, hitId);
        if (next === html) {
            // 去不掉则至少删开标签，避免误判成「有未标记正文」永远走 hybrid
            html = html.replace(new RegExp("<[a-zA-Z][\\w-]*\\b[^>]*\\bdata-pm-block-id=[\"']".concat(escapeRegExp(hitId), "[\"'][^>]*>"), "i"), "");
            continue;
        }
        html = next;
    }
    html = html
        .replace(/<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi, "")
        .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, "")
        // 壳/空标签不能算「未标记正文」，否则 clear 后空主区会误走 hybrid
        .replace(/<\/?(?:main|aside|nav|header|section)\b[^>]*>/gi, "")
        .replace(/<div\b[^>]*\b(?:pm-page-shell|pm-mobile-shell)\b[^>]*>/gi, "")
        .replace(/<\/div>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script\b[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[\s\S]*?<\/style>/gi, "")
        .trim();
    return html.replace(/\s+/g, "").length > 0;
}
/** 判断单个 .screen / 表面片段是否含实质 UI（非空壳/仅占位） */
function prototypeSurfaceHasSubstance(sectionHtml) {
    var src = String(sectionHtml || "").trim();
    var body = extractScreenBodyForMerge(src);
    // 弹窗/抽屉通常以 div 为根；screen 专用正文提取器会返回空。
    // listPrototypeSurfaces 已传入平衡后的完整表面，因此最后一个 </div>
    // 就是根闭合标签，可安全取其内部做同一套实质内容判断。
    if (!body.trim() &&
        /^<div\b[^>]*\bclass=["'][^"']*\b(?:modal|drawer)\b/i.test(src)) {
        var openLen = matchOpenTagLength(src, 0);
        var closeIdx = src.toLowerCase().lastIndexOf("</div>");
        if (openLen > 0 && closeIdx > openLen) {
            body = src.slice(openLen, closeIdx);
        }
    }
    if (!body.trim())
        return false;
    if (/pm-empty-scope/i.test(body) && !hasUnmarkedPrototypeContent(body)) {
        return false;
    }
    if (/data-pm-block-id/i.test(body)) {
        if (hasUnmarkedPrototypeContent(body))
            return true;
        return /data-pm-block-type=["'](?:query|table|cardList|detail|modal|action|shortcut|card|chart|menu|pageTitle)/i.test(body);
    }
    if (hasUnmarkedPrototypeContent(body))
        return true;
    var withoutComments = body
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script\b[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[\s\S]*?<\/style>/gi, "");
    var visibleText = withoutComments
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    var hasControls = /<(button|input|select|textarea|table|tbody|tr|td|th)\b/i.test(withoutComments);
    var hasDataBlocks = /(?:person-group|filter-card|board-card|bar-|table-card|query-card|filter-grid|groups\b|kb-group|kb-filter|kb-bar|group-body|kb-page|data-pm-block)/i.test(withoutComments);
    if (!hasControls && !hasDataBlocks && visibleText.length < 40)
        return false;
    var text = body
        .replace(/<script\b[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[\s\S]*?<\/style>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return text.length >= 12;
}
/** 删除主区中不在 keepIds 里的内容组件节点 */
function removeContentBlocksNotIn(html, keepIds) {
    var _a;
    var out = String(html || "");
    for (var guard = 0; guard < 80; guard++) {
        var openRe = /<(div|button|span|a)\b[^>]*\bdata-pm-block-id=["']([^"']+)["'][^>]*>/gi;
        var hitId = null;
        var m = void 0;
        while ((m = openRe.exec(out))) {
            var id = m[2];
            var type = (_a = m[0].match(/data-pm-block-type=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
            if (!type || !MAIN_CONTENT_BLOCK_TYPES.has(type))
                continue;
            if (keepIds.has(id))
                continue;
            hitId = id;
            break;
        }
        if (!hitId)
            break;
        var next = removeElementByDataPmBlockId(out, hitId);
        if (next === out)
            break;
        out = next;
    }
    return out
        .replace(/<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi, "")
        .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, "");
}
/** 编译单个主区内容组件（操作项为按钮本身，不含 action-row 外壳） */
function compileOneMainContentBlock(block, allBlocks, platform) {
    // 整页表单：手拖渲染器单独出卡，不走 screen 主区过滤（detail 会被 compileBlocks 去掉）
    if (block.type === "detail") {
        var d = block;
        if ((d.interactType || "modal") !== "page")
            return "";
        if (platform === "mobile") {
            return (0, scopeBuilderWeui_1.renderDetailPageMainWeui)(d);
        }
        return renderDetailPageMain(d);
    }
    var helpers = allBlocks.filter(function (b) { return b.type === "detail" || b.type === "modal"; });
    var full = compileBlocksToInnerHtml(__spreadArray(__spreadArray([], helpers, true), [block], false), "screen", undefined, platform).trim();
    if (block.type === "action") {
        var row = full.match(/<div\b[^>]*\bpm-action-row\b[^>]*>([\s\S]*)<\/div>\s*$/i);
        if (row)
            return row[1].trim();
    }
    return full;
}
function appendMainHtml(existing, chunk) {
    var base = String(existing || "").replace(/\s+$/, "");
    var add = String(chunk || "").trim();
    if (!add)
        return base;
    if (!base.trim())
        return add;
    return "".concat(base, "\n").concat(add);
}
/** 主区里最后一个指定 block-type 节点的结束位置；没有则 -1 */
function lastBlockTypeEnd(html, type) {
    var openRe = new RegExp("<(div|section|article)\\b[^>]*\\bdata-pm-block-type=[\"']".concat(escapeRegExp(type), "[\"'][^>]*>"), "gi");
    var lastEnd = -1;
    var m;
    while ((m = openRe.exec(html))) {
        var range = findBalancedElementAt(html, m[1], m.index);
        if (range) {
            // 查询卡若误包了后续组件，结束点取嵌套块之前并视作需先闭合
            if (type === "query") {
                var soft = softEndForUnclosedQuery(html, m.index);
                if (soft > m.index &&
                    soft < range.end &&
                    hasNestedSystemBlockAt(html, soft)) {
                    lastEnd = soft;
                    continue;
                }
            }
            lastEnd = range.end;
            continue;
        }
        if (type === "query") {
            var soft = softEndForUnclosedQuery(html, m.index);
            if (soft > m.index)
                lastEnd = soft;
        }
    }
    return lastEnd;
}
/** 主区里最早出现的操作行 / 列表起点；没有则 -1 */
function firstActionOrTableStart(html) {
    var patterns = [
        /<div\b[^>]*\bpm-action-row\b[^>]*>/i,
        /<(div|section|article)\b[^>]*\bdata-pm-block-type=["'](?:action-row|table|cardList)["'][^>]*>/i,
    ];
    var earliest = -1;
    for (var _i = 0, patterns_1 = patterns; _i < patterns_1.length; _i++) {
        var re = patterns_1[_i];
        var m = re.exec(html);
        if (m && m.index != null && (earliest < 0 || m.index < earliest)) {
            earliest = m.index;
        }
    }
    return earliest;
}
/**
 * 新查询条件：插到其它查询后；否则插到操作行/列表前；保证顺序为 查询 → 操作 → 列表
 */
function insertQueryAtCanonicalPosition(mainHtml, chunk) {
    var html = String(mainHtml || "");
    var add = String(chunk || "").trim();
    if (!add)
        return html;
    if (!html.trim())
        return add;
    var afterQuery = lastBlockTypeEnd(html, "query");
    if (afterQuery >= 0) {
        return html.slice(0, afterQuery) + "\n".concat(add, "\n") + html.slice(afterQuery);
    }
    var before = firstActionOrTableStart(html);
    if (before >= 0) {
        return html.slice(0, before) + "".concat(add, "\n") + html.slice(before);
    }
    // 尚无操作/列表：仍追加，避免盖住上方 AI 自由正文
    return appendMainHtml(html, add);
}
/**
 * 新列表：插到操作行后；否则查询后；否则末尾
 */
function insertTableAtCanonicalPosition(mainHtml, chunk) {
    // 先拆开「查询包着列表」的破损结构，再按规范位置插入
    var html = repairNestedBlocksInsideQueryCards(String(mainHtml || ""));
    var add = String(chunk || "").trim();
    if (!add)
        return html;
    if (!html.trim())
        return add;
    var rowOpenRe = /<div\b[^>]*\bpm-action-row\b[^>]*>/gi;
    var lastRowEnd = -1;
    var rm;
    while ((rm = rowOpenRe.exec(html))) {
        var range = findBalancedElementAt(html, "div", rm.index);
        if (range)
            lastRowEnd = range.end;
    }
    if (lastRowEnd >= 0) {
        return html.slice(0, lastRowEnd) + "\n".concat(add, "\n") + html.slice(lastRowEnd);
    }
    var afterQuery = lastBlockTypeEnd(html, "query");
    if (afterQuery >= 0) {
        return html.slice(0, afterQuery) + "\n".concat(add, "\n") + html.slice(afterQuery);
    }
    return appendMainHtml(html, add);
}
/**
 * 把新的操作行插到规范位置：最后一个查询组件之后；若无查询则第一个列表之前；否则末尾。
 */
function insertActionRowAtCanonicalPosition(mainHtml, rowHtml) {
    var html = String(mainHtml || "");
    var row = String(rowHtml || "").trim();
    if (!row)
        return html;
    if (!html.trim())
        return row;
    var lastQueryEnd = lastBlockTypeEnd(html, "query");
    if (lastQueryEnd >= 0) {
        return (html.slice(0, lastQueryEnd) + "\n".concat(row, "\n") + html.slice(lastQueryEnd));
    }
    var beforeRe = /<(div|section|article)\b[^>]*\bdata-pm-block-type=["'](?:table|cardList)["'][^>]*>/i;
    var before = beforeRe.exec(html);
    if (before && before.index != null) {
        return html.slice(0, before.index) + "".concat(row, "\n") + html.slice(before.index);
    }
    return appendMainHtml(html, row);
}
/** 主区里第一个列表/卡片列表的起点；没有则 -1 */
function firstTableOrCardListStart(html) {
    var re = /<(div|section|article)\b[^>]*\bdata-pm-block-type=["'](?:table|cardList)["'][^>]*>/i;
    var m = re.exec(String(html || ""));
    return m && m.index != null ? m.index : -1;
}
/**
 * 数据列表页主区强制顺序：查询条件 → 操作项 → 列表。
 * 手建 / 系统组件生成 / 后加操作项都走这里，避免按钮掉到列表后面。
 */
function ensureCanonicalListPageOrder(mainHtml) {
    var html = String(mainHtml || "");
    if (!html.trim())
        return html;
    var hasQuery = /\bdata-pm-block-type=["']query["']/i.test(html);
    var hasTable = /\bdata-pm-block-type=["'](?:table|cardList)["']/i.test(html);
    var hasAction = /\bdata-pm-block-type=["']action["']/i.test(html) ||
        /\bpm-action-row\b/i.test(html);
    if (!hasAction || (!hasQuery && !hasTable))
        return html;
    var rowRanges = [];
    var rowOpenRe = /<div\b[^>]*\bpm-action-row\b[^>]*>/gi;
    var rm;
    while ((rm = rowOpenRe.exec(html))) {
        var range = findBalancedElementAt(html, "div", rm.index);
        if (range)
            rowRanges.push(range);
    }
    var inAnyRow = function (index) {
        return rowRanges.some(function (r) { return index >= r.start && index < r.end; });
    };
    var buttonHtmls = [];
    var seenBtnIds = new Set();
    var collectButton = function (btn) {
        var _a;
        var id = ((_a = btn.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (id) {
            if (seenBtnIds.has(id))
                return;
            seenBtnIds.add(id);
        }
        var t = btn.trim();
        if (t)
            buttonHtmls.push(t);
    };
    for (var _i = 0, rowRanges_1 = rowRanges; _i < rowRanges_1.length; _i++) {
        var r = rowRanges_1[_i];
        var inner = html.slice(r.start, r.end);
        var btnRe = /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>[\s\S]*?<\/button>/gi;
        var bm_1 = void 0;
        while ((bm_1 = btnRe.exec(inner)))
            collectButton(bm_1[0]);
    }
    var looseBtnRe = /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>[\s\S]*?<\/button>/gi;
    var bm;
    var looseRanges = [];
    while ((bm = looseBtnRe.exec(html))) {
        if (inAnyRow(bm.index))
            continue;
        collectButton(bm[0]);
        looseRanges.push({ start: bm.index, end: bm.index + bm[0].length });
    }
    if (!buttonHtmls.length)
        return html;
    // 从后往前删，避免偏移
    var removeRanges = __spreadArray(__spreadArray([], rowRanges, true), looseRanges, true).sort(function (a, b) { return b.start - a.start; });
    for (var _a = 0, removeRanges_1 = removeRanges; _a < removeRanges_1.length; _a++) {
        var r = removeRanges_1[_a];
        html = html.slice(0, r.start) + html.slice(r.end);
    }
    html = html
        .replace(/\n{3,}/g, "\n\n")
        .replace(/<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi, "")
        .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, "");
    var rowHtml = "<div class=\"pm-action-row\" data-pm-block-type=\"action-row\">".concat(buttonHtmls.join(""), "</div>");
    return insertActionRowAtCanonicalPosition(html, rowHtml);
}
/**
 * 把拖拽组件外科合并进已有主区 HTML：
 * - 只增删改带 data-pm-block-id 的组件节点
 * - AI 写的非组件 HTML 原样保留
 */
function mergeBuilderBlocksIntoMain(existingMain, blocks, platform) {
    // 先拆开「查询包着列表」的破损结构，避免增删改再插进查询卡内部
    var html = repairNestedBlocksInsideQueryCards(String(existingMain || ""));
    // 列表页先按类型去重，避免绑定里堆了两份查询/列表导致保存再插一份
    var contentBlocks = sortBlocksForScreen(dedupeListPageBuilderBlocks(blocks)).filter(function (b) { return MAIN_CONTENT_BLOCK_TYPES.has(b.type); });
    var keepIds = new Set(contentBlocks.map(function (b) { return b.id; }));
    html = removeContentBlocksNotIn(html, keepIds);
    var typeIndex = new Map();
    var _loop_11 = function (b) {
        // 先清掉同 id 旧节点再写入，避免「保存变双份」
        var found = findElementByDataPmBlockId(html, b.id);
        var blockToCompile = b;
        // 查询下拉若草稿只剩「选项1/2」占位，而页面上还有真实枚举，保留页面上的，避免保存后变乱
        if (b.type === "query" && found) {
            var prevFields_1 = extractQueryFieldsFromBody(html.slice(found.start, found.end));
            var mergedFields = b.fields.map(function (f) {
                if (f.control !== "select" && f.control !== "radio")
                    return f;
                var opts = (f.options || [])
                    .map(function (o) { return String(o || "").trim(); })
                    .filter(Boolean);
                var placeholder = !opts.length || opts.every(function (o) { return /^选项\d+$/.test(o); });
                if (!placeholder)
                    return f;
                var prev = prevFields_1.find(function (p) { return p.label === f.label; });
                var prevOpts = ((prev === null || prev === void 0 ? void 0 : prev.options) || [])
                    .map(function (o) { return String(o || "").trim(); })
                    .filter(Boolean);
                if (prevOpts.length &&
                    !prevOpts.every(function (o) { return /^选项\d+$/.test(o); })) {
                    return __assign(__assign({}, f), { options: prevOpts });
                }
                return f;
            });
            blockToCompile = __assign(__assign({}, b), { fields: mergedFields });
        }
        var chunk = compileOneMainContentBlock(blockToCompile, blocks, platform);
        // Web 端 shortcut/cardList 编译为空：必须删掉旧节点，否则小程序组件会永久粘在 Web 主区
        if (!chunk.trim()) {
            if (platform !== "mobile" &&
                (b.type === "shortcut" || b.type === "cardList")) {
                html = removeElementByDataPmBlockId(html, b.id);
            }
            return "continue";
        }
        // id 对不上时：按同类型序号替换已有节点，禁止再插入第二份查询/列表
        if (!found &&
            (b.type === "query" || b.type === "table" || b.type === "cardList")) {
            var idx = typeIndex.get(b.type) || 0;
            typeIndex.set(b.type, idx + 1);
            var ranges = findBlockTypeRanges(html, b.type);
            if (ranges[idx]) {
                found = {
                    start: ranges[idx].start,
                    end: ranges[idx].end,
                    tag: ranges[idx].tag,
                };
            }
            else if (ranges.length === 1 && idx === 0) {
                found = {
                    start: ranges[0].start,
                    end: ranges[0].end,
                    tag: ranges[0].tag,
                };
            }
        }
        else if (b.type === "query" || b.type === "table" || b.type === "cardList") {
            typeIndex.set(b.type, (typeIndex.get(b.type) || 0) + 1);
        }
        if (found) {
            html = html.slice(0, found.start) + chunk + html.slice(found.end);
            return "continue";
        }
        html = removeElementByDataPmBlockId(html, b.id);
        if (b.type === "action") {
            // 新操作项：只塞进「列表之前」的操作行；列表后的旧行忽略（否则按钮会掉到表下）
            var tableStart = firstTableOrCardListStart(html);
            var rowOpenRe = /<div\b[^>]*\bpm-action-row\b[^>]*>/gi;
            var lastRow = null;
            var rm = void 0;
            while ((rm = rowOpenRe.exec(html))) {
                if (tableStart >= 0 && rm.index >= tableStart)
                    continue;
                var range = findBalancedElementAt(html, "div", rm.index);
                if (!range)
                    continue;
                var closeStart = closingTagStart(html, "div", range.end);
                if (closeStart < rm.index + rm[0].length)
                    continue;
                lastRow = {
                    openEnd: rm.index + rm[0].length,
                    closeStart: closeStart,
                };
            }
            if (lastRow) {
                html =
                    html.slice(0, lastRow.closeStart) +
                        chunk +
                        html.slice(lastRow.closeStart);
            }
            else {
                // 无规范位置操作行：插到「查询后 / 列表前」
                var rowHtml = compileBlocksToInnerHtml([b], "screen", undefined, platform);
                html = insertActionRowAtCanonicalPosition(html, rowHtml);
            }
        }
        else if (b.type === "query") {
            // 已有查询却找不到可替换节点时，不再盲插（防双份）
            if (findBlockTypeRanges(html, "query").length)
                return "continue";
            html = insertQueryAtCanonicalPosition(html, chunk);
        }
        else if (b.type === "table" || b.type === "cardList") {
            if (findBlockTypeRanges(html, b.type).length)
                return "continue";
            html = insertTableAtCanonicalPosition(html, chunk);
        }
        else {
            html = appendMainHtml(html, compileBlocksToInnerHtml(__spreadArray(__spreadArray([], blocks.filter(function (x) { return x.type === "detail" || x.type === "modal"; }), true), [
                b,
            ], false), "screen", undefined, platform));
        }
    };
    for (var _i = 0, contentBlocks_1 = contentBlocks; _i < contentBlocks_1.length; _i++) {
        var b = contentBlocks_1[_i];
        _loop_11(b);
    }
    return ensureCanonicalListPageOrder(dedupeDuplicateQueryTableInMain(normalizeQueryBlockActions(html
        .replace(/<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi, "")
        .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, ""))));
}
/**
 * 从 HTML 抽出主区可重渲染组件（查询/列表/操作/整页表单）。
 * 不含 shortcut/cardList：字段解析尚不完整，重渲染会冲掉 AI 卡片正文。
 * 弹窗表单（modal detail）暂不整段重写，避免冲掉外层 .modal 壳。
 */
function extractRewritableMainBlocksFromHtml(html) {
    var details = extractDetailBlocksFromHtml(html).filter(function (d) { return (d.interactType || "modal") === "page"; });
    return sortBlocksForScreen(__spreadArray(__spreadArray(__spreadArray(__spreadArray([], extractQueryBlocksFromHtml(html), true), extractTableBlocksFromHtml(html), true), extractActionBlocksFromHtml(html), true), details, true));
}
/**
 * 判断系统组件 HTML 是否已是手拖标准结构（filter-grid / data-table / btn / 表单）
 */
function builderBlocksLookCanonical(html) {
    // 忽略注入的 builder CSS（里面也有 data-pm-block-type=… 选择器，会误判）
    var src = String(html || "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
    if (!/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(src)) {
        return true;
    }
    var hasCardPmBlock = /class=["'][^"']*\bcard\b[^"']*\bpm-block\b/i.test(src) ||
        /class=["'][^"']*\bpm-block\b[^"']*\bcard\b/i.test(src);
    if (/data-pm-block-type=["']query["']/i.test(src)) {
        // Web：filter-grid + card；移动端 WeUI：pm-mq
        var mobileOk = /\bpm-mq\b/i.test(src);
        var webOk = /\bfilter-grid\b/i.test(src) && hasCardPmBlock;
        if (!mobileOk && !webOk)
            return false;
        // 查询卡内又开了 table/action 等系统组件 → 结构破损，需拆开
        if (/data-pm-block-type=["']query["'][\s\S]{0,8000}?data-pm-block-type=["'](?:table|action|cardList|action-row)["']/i.test(src)) {
            // 若中间没有闭合查询卡就嵌了列表，判为非规范
            // 粗检：query 开标签后、其独立闭合前出现 table 开标签
            var qRe = /<div\b[^>]*\bdata-pm-block-type=["']query["'][^>]*>/gi;
            var qm = void 0;
            while ((qm = qRe.exec(src))) {
                var soft = softEndForUnclosedQuery(src, qm.index);
                if (soft > qm.index && hasNestedSystemBlockAt(src, soft)) {
                    return false;
                }
            }
        }
    }
    if (/data-pm-block-type=["']table["']/i.test(src)) {
        var mobileOk = /\bpm-weui-panel\b/i.test(src);
        var webOk = /\bdata-table\b/i.test(src) &&
            /\bpm-table-scroll\b/i.test(src) &&
            hasCardPmBlock;
        if (!mobileOk && !webOk)
            return false;
    }
    if (/data-pm-block-type=["']action["']/i.test(src)) {
        // 标准操作钮带 class="btn" 或 btn-primary
        var actionBtn = /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>/gi;
        var m = void 0;
        var found = false;
        while ((m = actionBtn.exec(src))) {
            found = true;
            if (!/\bbtn\b/i.test(m[0]))
                return false;
        }
        if (!found)
            return false;
    }
    // 整页表单须有手拖标准壳；弹窗 detail 有 modal-header/body 即可
    if (/data-pm-block-type=["']detail["']/i.test(src)) {
        var hasPageDetail = /\bpm-form-page\b/i.test(src) ||
            /data-pm-interact=["']page["']/i.test(src);
        if (hasPageDetail) {
            var pageOk = /\bpm-form-page\b/i.test(src) &&
                /\bpm-form-page-head\b/i.test(src) &&
                /\bpm-form-page-body\b/i.test(src) &&
                /\bpm-form-page-footer\b/i.test(src) &&
                (/\bpm-detail-item\b/i.test(src) ||
                    /\bpm-detail-section\b/i.test(src) ||
                    /\bpm-detail-list\b/i.test(src) ||
                    /\bpm-mp-form-list\b/i.test(src));
            if (!pageOk)
                return false;
        }
    }
    return true;
}
/**
 * 把 AI 手写的系统组件节点，按手拖渲染器重写成同一套 HTML/CSS 结构。
 * 只替换已识别的 query/table/action，不删其它节点（含自由 HTML、卡片列表）。
 */
function canonicalizePrototypeBuilderBlocks(html) {
    var _a;
    // 只用壳资源：全量 ensureBuilderAssets 会结构修复所有屏，误伤手建影响范围
    var out = stripRedundantQueryActionButtonsFromHtml(ensureBuilderShellAssets(String(html || "")));
    // 全局安全修复：查询卡误包列表（手建/AI 都会中招）
    out = repairNestedBlocksInsideQueryCards(out);
    if (!/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(out)) {
        return out;
    }
    var sectionIds = [];
    var secRe = /<section\b[^>]*\bid=["']([^"']+)["'][^>]*>/gi;
    var sm;
    while ((sm = secRe.exec(out))) {
        var id = String(sm[1] || "").trim();
        if (id && !sectionIds.includes(id))
            sectionIds.push(id);
    }
    var rewriteChunk = function (chunk, platform) {
        var blocks = extractRewritableMainBlocksFromHtml(chunk);
        if (!blocks.length)
            return ensureCanonicalListPageOrder(chunk);
        var next = chunk;
        for (var _i = 0, blocks_4 = blocks; _i < blocks_4.length; _i++) {
            var b = blocks_4[_i];
            var compiled = compileOneMainContentBlock(b, blocks, platform);
            if (!compiled.trim())
                continue;
            var found = findElementByDataPmBlockId(next, b.id);
            if (!found)
                continue;
            next = next.slice(0, found.start) + compiled + next.slice(found.end);
        }
        // 系统组件生成页也统一：查询 → 操作项 → 列表
        return ensureCanonicalListPageOrder(next);
    };
    for (var _i = 0, sectionIds_1 = sectionIds; _i < sectionIds_1.length; _i++) {
        var sid = sectionIds_1[_i];
        var range = findTaggedBlockRange(out, "section", sid);
        if (!range)
            continue;
        var section = out.slice(range.start, range.end);
        // 手建整页禁止被自动 canonicalize 重写（含查询字段），避免打开任意需求时改掉全站原型
        if (/\bdata-pm-builder=["']1["']/i.test(((_a = section.match(/^<section\b[^>]*>/i)) === null || _a === void 0 ? void 0 : _a[0]) || "")) {
            continue;
        }
        var platform = detectSurfacePlatform(out, sid) === "mobile" ? "mobile" : "web";
        var nextSection = rewriteChunk(section, platform);
        if (nextSection !== section) {
            out = out.slice(0, range.start) + nextSection + out.slice(range.end);
        }
    }
    // 弹层（.modal）内也可能有操作/表单区按钮
    var modalRe = /<div\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*\bid=["']([^"']+)["'][^>]*>/gi;
    var modalIds = [];
    var mm;
    while ((mm = modalRe.exec(out))) {
        var id = String(mm[1] || "").trim();
        if (id && !modalIds.includes(id))
            modalIds.push(id);
    }
    for (var _b = 0, modalIds_1 = modalIds; _b < modalIds_1.length; _b++) {
        var mid = modalIds_1[_b];
        var range = findTaggedBlockRange(out, "div", mid);
        if (!range)
            continue;
        var block = out.slice(range.start, range.end);
        if (!/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(block)) {
            continue;
        }
        // 弹层跟随宿主端：写在移动端壳内的弹窗不要被洗成 Web 中后台样式
        var hostMobile = /data-pm-platform=["']mobile["']/i.test(block) ||
            /\bpm-mobile-shell\b/i.test(out.slice(Math.max(0, range.start - 800), range.start));
        var nextBlock = rewriteChunk(block, hostMobile ? "mobile" : "web");
        if (nextBlock !== block) {
            out = out.slice(0, range.start) + nextBlock + out.slice(range.end);
        }
    }
    return out;
}
/**
 * 保证至少有一个 .screen.active；若多个 active，只保留第一个。
 * 避免 AI 漏写 active 或全写 active 导致多屏平铺。
 */
function ensureSingleActiveScreen(html) {
    var src = String(html || "");
    if (!/\bclass=["'][^"']*\bscreen\b/i.test(src))
        return src;
    var openRe = /<section\b[^>]*\bclass=["']([^"']*\bscreen\b[^"']*)["'][^>]*>/gi;
    var matches = [];
    var m;
    while ((m = openRe.exec(src))) {
        var classes = m[1] || "";
        matches.push({
            full: m[0],
            classes: classes,
            index: m.index,
            hasActive: /\bactive\b/i.test(classes),
        });
    }
    if (!matches.length)
        return src;
    var activeCount = matches.filter(function (x) { return x.hasActive; }).length;
    if (activeCount === 1)
        return src;
    // 无 active → 激活第一个；多个 active → 保留第一个已带 active 的
    var keepIndex = activeCount === 0
        ? 0
        : Math.max(0, matches.findIndex(function (x) { return x.hasActive; }));
    var out = src;
    // 从后往前改，避免偏移
    for (var i = matches.length - 1; i >= 0; i--) {
        var item = matches[i];
        var keepActive = i === keepIndex;
        var nextCls = item.classes
            .replace(/\bactive\b/gi, "")
            .replace(/\s+/g, " ")
            .trim();
        if (keepActive)
            nextCls = "".concat(nextCls, " active").trim();
        var nextFull = item.full.replace(/class=["'][^"']*["']/, "class=\"".concat(nextCls, "\""));
        out =
            out.slice(0, item.index) +
                nextFull +
                out.slice(item.index + item.full.length);
    }
    return out;
}
/** 流式生成/旧标签页不得用丢失大部分弹窗的整稿覆盖稳定原型。 */
function hasCatastrophicPrototypeSurfaceLoss(currentHtml, nextHtml) {
    var count = function (html) {
        return (String(html || "").match(/<(?:div|section|aside)\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*>/gi) || []).length;
    };
    var before = count(currentHtml);
    var after = count(nextHtml);
    return before >= 4 && after * 2 < before;
}
/**
 * 流式预览可用旧稳定稿兜底；服务端已落库并抬高 revision 的正式稿必须生效。
 */
function shouldRejectPrototypePreviewUpdate(currentHtml, nextHtml, committedSave) {
    return (!committedSave &&
        hasCatastrophicPrototypeSurfaceLoss(currentHtml, nextHtml));
}
/** 在单层区块上写入弹窗绑定（不含快捷链接内嵌页） */
function bindModalToBlocksFlat(blocks, key, modalSurfaceId) {
    if (key.startsWith("action:")) {
        var actionId_1 = key.slice("action:".length);
        var hit_1 = false;
        var next = blocks.map(function (b) {
            if (b.type === "action" && b.id === actionId_1) {
                hit_1 = true;
                return __assign(__assign({}, b), { modalSurfaceId: modalSurfaceId });
            }
            return b;
        });
        return { blocks: next, hit: hit_1 };
    }
    if (key.startsWith("table:")) {
        var rest = key.slice("table:".length);
        var sep = rest.indexOf(":");
        if (sep < 0)
            return { blocks: blocks, hit: false };
        var tableId_1 = rest.slice(0, sep);
        var actionName_1 = rest.slice(sep + 1);
        var hit_2 = false;
        var next = blocks.map(function (b) {
            var _a;
            if (b.type !== "table" || b.id !== tableId_1)
                return b;
            hit_2 = true;
            return __assign(__assign({}, b), { actionModals: __assign(__assign({}, (b.actionModals || {})), (_a = {}, _a[actionName_1] = modalSurfaceId, _a)) });
        });
        return { blocks: next, hit: hit_2 };
    }
    if (key.startsWith("cardList:")) {
        var rest = key.slice("cardList:".length);
        var sep = rest.indexOf(":");
        if (sep < 0)
            return { blocks: blocks, hit: false };
        var listId_1 = rest.slice(0, sep);
        var actionName_2 = rest.slice(sep + 1);
        var hit_3 = false;
        var next = blocks.map(function (b) {
            var _a;
            if (b.type !== "cardList" || b.id !== listId_1)
                return b;
            hit_3 = true;
            return __assign(__assign({}, b), { actionModals: __assign(__assign({}, (b.actionModals || {})), (_a = {}, _a[actionName_2] = modalSurfaceId, _a)) });
        });
        return { blocks: next, hit: hit_3 };
    }
    if (key.startsWith("detailSec:")) {
        // detailSec:detailId:sectionId:actionName
        var rest = key.slice("detailSec:".length);
        var parts = rest.split(":");
        if (parts.length < 3)
            return { blocks: blocks, hit: false };
        var detailId_1 = parts[0];
        var sectionId_1 = parts[1];
        var actionName_3 = parts.slice(2).join(":");
        var hit_4 = false;
        var next = blocks.map(function (b) {
            if (b.type !== "detail" || b.id !== detailId_1)
                return b;
            var sections = (b.sections || []).map(function (s) {
                var _a;
                if (s.id !== sectionId_1)
                    return s;
                hit_4 = true;
                return __assign(__assign({}, s), { actionModals: __assign(__assign({}, (s.actionModals || {})), (_a = {}, _a[actionName_3] = modalSurfaceId, _a)) });
            });
            return __assign(__assign({}, b), { sections: sections });
        });
        return { blocks: next, hit: hit_4 };
    }
    if (key.startsWith("detailBlock:")) {
        // detailBlock:detailId:actionName
        var rest = key.slice("detailBlock:".length);
        var sep = rest.indexOf(":");
        if (sep < 0)
            return { blocks: blocks, hit: false };
        var detailId_2 = rest.slice(0, sep);
        var actionName_4 = rest.slice(sep + 1);
        var hit_5 = false;
        var next = blocks.map(function (b) {
            var _a;
            if (b.type !== "detail" || b.id !== detailId_2)
                return b;
            hit_5 = true;
            return __assign(__assign({}, b), { blockActionModals: __assign(__assign({}, (b.blockActionModals || {})), (_a = {}, _a[actionName_4] = modalSurfaceId, _a)) });
        });
        return { blocks: next, hit: hit_5 };
    }
    return { blocks: blocks, hit: false };
}
/** 把弹窗绑定写回宿主页的操作项 / 列表 / 卡片列表（含快捷链接内嵌页） */
function detailActionKeys(block) {
    var raw = Array.isArray(block.bindActionKeys) ? block.bindActionKeys : [block.bindActionKey || ''];
    return __spreadArray([], new Set(raw.map(function (key) { return String(key).trim(); }).filter(Boolean)), true);
}
function bindModalToHostBlocks(blocks, bindActionKey, modalSurfaceId) {
    var key = String(bindActionKey || "").trim();
    if (!key || !modalSurfaceId)
        return blocks;
    var flat = bindModalToBlocksFlat(blocks, key, modalSurfaceId);
    if (flat.hit)
        return flat.blocks;
    var changed = false;
    var next = flat.blocks.map(function (b) {
        if (b.type !== "shortcut")
            return b;
        var shortcutChanged = false;
        var items = (b.items || []).map(function (it) {
            var pageBlocks = normalizeBlocks(it.linkPageBlocks);
            if (!pageBlocks.length)
                return it;
            var nested = bindModalToBlocksFlat(pageBlocks, key, modalSurfaceId);
            if (!nested.hit)
                return it;
            shortcutChanged = true;
            changed = true;
            return __assign(__assign({}, it), { linkPageBlocks: nested.blocks });
        });
        return shortcutChanged ? __assign(__assign({}, b), { items: items }) : b;
    });
    return changed ? next : blocks;
}
/** 清除宿主页上指向某弹窗的操作绑定（含快捷链接内嵌页） */
function unbindModalFromHostBlocks(blocks, modalSurfaceId) {
    var sid = String(modalSurfaceId || "").trim();
    if (!sid)
        return blocks;
    var clearFlat = function (list) {
        return list.map(function (b) {
            var _a;
            if (b.type === "action" && b.modalSurfaceId === sid) {
                return __assign(__assign({}, b), { modalSurfaceId: null });
            }
            if (b.type === "table" && b.actionModals) {
                var next = {};
                for (var _i = 0, _b = Object.entries(b.actionModals); _i < _b.length; _i++) {
                    var _c = _b[_i], k = _c[0], v = _c[1];
                    if (v !== sid)
                        next[k] = v;
                }
                return __assign(__assign({}, b), { actionModals: next });
            }
            if (b.type === "cardList" && b.actionModals) {
                var next = {};
                for (var _d = 0, _e = Object.entries(b.actionModals); _d < _e.length; _d++) {
                    var _f = _e[_d], k = _f[0], v = _f[1];
                    if (v !== sid)
                        next[k] = v;
                }
                return __assign(__assign({}, b), { actionModals: next });
            }
            if (b.type === "detail") {
                var nextBlock = b;
                if (b.blockActionModals) {
                    var next = {};
                    for (var _g = 0, _h = Object.entries(b.blockActionModals); _g < _h.length; _g++) {
                        var _j = _h[_g], k = _j[0], v = _j[1];
                        if (v !== sid)
                            next[k] = v;
                    }
                    nextBlock = __assign(__assign({}, nextBlock), { blockActionModals: next });
                }
                if ((_a = b.sections) === null || _a === void 0 ? void 0 : _a.length) {
                    nextBlock = __assign(__assign({}, nextBlock), { sections: b.sections.map(function (s) {
                            if (!s.actionModals)
                                return s;
                            var next = {};
                            for (var _i = 0, _a = Object.entries(s.actionModals); _i < _a.length; _i++) {
                                var _b = _a[_i], k = _b[0], v = _b[1];
                                if (v !== sid)
                                    next[k] = v;
                            }
                            return __assign(__assign({}, s), { actionModals: next });
                        }) });
                }
                return nextBlock;
            }
            return b;
        });
    };
    return clearFlat(blocks).map(function (b) {
        if (b.type !== "shortcut")
            return b;
        return __assign(__assign({}, b), { items: (b.items || []).map(function (it) {
                var pageBlocks = normalizeBlocks(it.linkPageBlocks);
                if (!pageBlocks.length)
                    return it;
                return __assign(__assign({}, it), { linkPageBlocks: clearFlat(pageBlocks) });
            }) });
    });
}
/** 弹窗在原型里的 surfaceId */
function modalBlockSurfaceId(b) {
    var fromField = String(b.surfaceId || "").trim();
    if (fromField)
        return fromField;
    return stableScopeId(b.title || b.id);
}
/**
 * 解析工具栏按钮主/次样式。
 * 缺省时按文案兜底，避免「未写 style 就一律主按钮」。
 */
function normalizeActionButtonStyle(style, title) {
    var s = String(style || "").trim().toLowerCase();
    if (s === "primary" ||
        s === "main" ||
        s === "primarybtn" ||
        s === "主" ||
        s === "主按钮" ||
        s === "强调") {
        return "primary";
    }
    if (s === "default" ||
        s === "secondary" ||
        s === "ghost" ||
        s === "outline" ||
        s === "次" ||
        s === "次按钮" ||
        s === "普通") {
        return "default";
    }
    var t = String(title || "").trim();
    if (/^(搜索|查询|新增|新建|创建|保存|确定|确认|提交|发布|立即)/.test(t)) {
        return "primary";
    }
    if (/重置|取消|导出|返回|关闭|批量解除|刷新|下载|清空/.test(t)) {
        return "default";
    }
    return "default";
}
/**
 * 查询组件已自带「查询/重置」：若同页再挂同名操作按钮会重复。
 * 整页表单也不应带查询类操作。
 */
function stripRedundantQueryActionBlocks(blocks) {
    var list = Array.isArray(blocks) ? blocks : [];
    if (!list.length)
        return list;
    var hasQuery = list.some(function (b) { return b.type === "query"; });
    var isFormPage = list.some(function (b) { return b.type === "detail" && (b.interactType || "modal") === "page"; });
    if (!hasQuery && !isFormPage)
        return list;
    return list.filter(function (b) {
        if (b.type !== "action")
            return true;
        var title = String(b.title || "")
            .replace(/^[＋+]\s*/, "")
            .trim();
        return !/^(查询|重置|搜索)$/.test(title);
    });
}
function normalizeBlocks(raw) {
    if (!Array.isArray(raw))
        return [];
    var out = [];
    var _loop_12 = function (item) {
        if (!item || typeof item !== "object")
            return "continue";
        var o = item;
        var type = o.type;
        var id = String(o.id || uid("b"));
        if (type === "query") {
            var fields = Array.isArray(o.fields)
                ? o.fields
                    .map(function (f) { return parseBuilderQueryField(f); })
                    .filter(Boolean)
                    .map(function (f) {
                    // 兼容旧数据：查询里的 date 曾表示时间区间
                    var field = f;
                    if (field.control === "date") {
                        return __assign(__assign({}, field), { control: "daterange" });
                    }
                    return field;
                })
                : [];
            // 同标签只留一份，避免识图把筛选项抄两遍
            var seenLabels_1 = new Set();
            var dedupedFields = fields.filter(function (f) {
                var key = String(f.label || "")
                    .trim()
                    .replace(/[:：]\s*$/, "")
                    .toLowerCase();
                if (!key || seenLabels_1.has(key))
                    return false;
                seenLabels_1.add(key);
                return true;
            });
            out.push({
                id: id,
                type: "query",
                title: String(o.title || "查询条件"),
                fields: dedupedFields,
            });
        }
        else if (type === "table") {
            var columns = Array.isArray(o.columns)
                ? o.columns
                    .map(function (c) { return parseBuilderTableColumn(c); })
                    .filter(Boolean)
                : [];
            var actions = Array.isArray(o.actions)
                ? o.actions.map(function (a) { return String(a); })
                : ["详情"];
            var actionModals = {};
            if (o.actionModals && typeof o.actionModals === "object") {
                for (var _a = 0, _b = Object.entries(o.actionModals); _a < _b.length; _a++) {
                    var _c = _b[_a], k = _c[0], v = _c[1];
                    if (k && v)
                        actionModals[k] = String(v);
                }
            }
            out.push({
                id: id,
                type: "table",
                title: String(o.title || "数据列表"),
                columns: columns.length
                    ? columns
                    : [
                        { id: uid("c"), label: "编号", sample: "" },
                        { id: uid("c"), label: "名称", sample: "" },
                        { id: uid("c"), label: "状态", sample: "" },
                        { id: uid("c"), label: "操作", sample: "" },
                    ],
                actions: actions,
                actionModals: actionModals,
                showSelectColumn: Boolean(o.showSelectColumn),
            });
        }
        else if (type === "action") {
            out.push({
                id: id,
                type: "action",
                title: String(o.title || "操作"),
                style: normalizeActionButtonStyle(o.style, o.title),
                modalSurfaceId: o.modalSurfaceId == null || o.modalSurfaceId === ""
                    ? null
                    : String(o.modalSurfaceId),
            });
        }
        else if (type === "modal") {
            var fields = Array.isArray(o.fields)
                ? o.fields.map(function (f) { return parseBuilderQueryField(f); }).filter(Boolean)
                : [
                    { id: uid("f"), label: "名称", control: "input" },
                    { id: uid("f"), label: "备注", control: "input" },
                ];
            out.push({
                id: id,
                type: "modal",
                title: String(o.title || "弹窗"),
                modalVariant: o.modalVariant === "form" ? "form" : "tip",
                bodyText: String(o.bodyText || ""),
                fields: fields,
                primaryBtn: String(o.primaryBtn || "确认"),
                cancelBtn: String(o.cancelBtn || "取消"),
                bindActionKey: o.bindActionKey == null || o.bindActionKey === ""
                    ? null
                    : String(o.bindActionKey),
                surfaceId: o.surfaceId == null || o.surfaceId === ""
                    ? null
                    : String(o.surfaceId),
            });
        }
        else if (type === "menu") {
            out.push({
                id: id,
                type: "menu",
                title: String(o.title || "菜单"),
                menuLevel: o.menuLevel === "2" ? "2" : "1",
                parentMenuId: o.parentMenuId == null || o.parentMenuId === ""
                    ? null
                    : String(o.parentMenuId),
            });
        }
        else if (type === "detail") {
            var parseDetailLists_1 = function (raw) {
                if (!Array.isArray(raw))
                    return [];
                return raw
                    .map(function (item) {
                    if (!item || typeof item !== "object")
                        return null;
                    var x = item;
                    var columns = Array.isArray(x.columns)
                        ? x.columns
                            .map(function (c) { return parseBuilderTableColumn(c); })
                            .filter(Boolean)
                        : [];
                    return {
                        id: String(x.id || uid("dl")),
                        title: x.title == null ? "列表信息" : String(x.title).trim(),
                        columns: columns.length
                            ? columns
                            : [
                                { id: uid("c"), label: "名称", mode: "input" },
                                { id: uid("c"), label: "状态", mode: "readonly" },
                            ],
                        toolbarActions: Array.isArray(x.toolbarActions)
                            ? x.toolbarActions.map(function (a) { return String(a); }).filter(Boolean)
                            : ["新增"],
                        rowActions: Array.isArray(x.rowActions)
                            ? x.rowActions.map(function (a) { return String(a); }).filter(Boolean)
                            : ["编辑", "删除"],
                    };
                })
                    .filter(Boolean);
            };
            var fields = Array.isArray(o.fields)
                ? o.fields.map(function (f) { return parseBuilderQueryField(f); }).filter(Boolean)
                : [
                    { id: uid("f"), label: "编号", control: "disabled" },
                    { id: uid("f"), label: "名称", control: "input" },
                ];
            var perRaw = Number(o.fieldsPerRow);
            var fieldsPerRow = perRaw === 1 || perRaw === 3 ? perRaw : 2;
            var actions = Array.isArray(o.actions)
                ? o.actions.map(function (a) { return String(a); }).filter(Boolean)
                : ["返回", "编辑"];
            var sections = Array.isArray(o.sections)
                ? o.sections
                    .map(function (s) {
                    if (!s || typeof s !== "object")
                        return null;
                    var x = s;
                    var secFields = Array.isArray(x.fields)
                        ? x.fields.map(function (f) { return parseBuilderQueryField(f); }).filter(Boolean)
                        : [];
                    return {
                        id: String(x.id || uid("sec")),
                        title: String(x.title || "信息块"),
                        fields: secFields,
                        lists: parseDetailLists_1(x.lists),
                        headerActions: Array.isArray(x.headerActions)
                            ? x.headerActions
                                .map(function (a) { return String(a || "").trim(); })
                                .filter(Boolean)
                            : [],
                        actions: Array.isArray(x.actions)
                            ? x.actions.map(function (a) { return String(a || "").trim(); }).filter(Boolean)
                            : [],
                        actionModals: x.actionModals &&
                            typeof x.actionModals === "object" &&
                            !Array.isArray(x.actionModals)
                            ? Object.fromEntries(Object.entries(x.actionModals)
                                .map(function (_a) {
                                var k = _a[0], v = _a[1];
                                return [
                                    String(k || "").trim(),
                                    String(v || "").trim(),
                                ];
                            })
                                .filter(function (_a) {
                                var k = _a[0], v = _a[1];
                                return k && v;
                            }))
                            : {},
                    };
                })
                    .filter(function (s) { return Boolean(s); })
                : [];
            var blockActions = Array.isArray(o.blockActions)
                ? o.blockActions.map(function (a) { return String(a || "").trim(); }).filter(Boolean)
                : [];
            var blockActionModals = o.blockActionModals &&
                typeof o.blockActionModals === "object" &&
                !Array.isArray(o.blockActionModals)
                ? Object.fromEntries(Object.entries(o.blockActionModals)
                    .map(function (_a) {
                    var k = _a[0], v = _a[1];
                    return [
                        String(k || "").trim(),
                        String(v || "").trim(),
                    ];
                })
                    .filter(function (_a) {
                    var k = _a[0], v = _a[1];
                    return k && v;
                }))
                : {};
            out.push({
                id: id,
                type: "detail",
                title: String(o.title || "表单"),
                fieldsPerRow: fieldsPerRow,
                interactType: o.interactType === "page" ? "page" : "modal",
                useSections: Boolean(o.useSections),
                fields: fields,
                lists: parseDetailLists_1(o.lists),
                sections: sections,
                blockActions: blockActions,
                blockActionModals: blockActionModals,
                actions: actions.length ? actions : ["返回"],
                bindActionKeys: Array.isArray(o.bindActionKeys)
                    ? __spreadArray([], new Set(o.bindActionKeys.map(function (key) { return String(key).trim(); }).filter(Boolean)), true)
                    : undefined,
                bindActionKey: o.bindActionKey == null || o.bindActionKey === ""
                    ? null
                    : String(o.bindActionKey),
                surfaceId: o.surfaceId == null || o.surfaceId === ""
                    ? null
                    : String(o.surfaceId),
            });
        }
        else if (type === "back") {
            out.push({
                id: id,
                type: "back",
                title: String(o.title || "返回"),
            });
        }
        else if (type === "pageTitle") {
            out.push({
                id: id,
                type: "pageTitle",
                title: String(o.title || "页面标题"),
            });
        }
        else if (type === "shortcut") {
            var rawItems = Array.isArray(o.items) ? o.items : [];
            var items = rawItems
                .map(function (it, idx) {
                var row = it && typeof it === "object"
                    ? it
                    : {};
                var item = {
                    id: String(row.id || "si-".concat(idx)),
                    label: String(row.label || "").trim() || "\u5165\u53E3".concat(idx + 1),
                    badge: row.badge == null ? "" : String(row.badge),
                    icon: "default",
                    linkPageTitle: row.linkPageTitle == null ? "" : String(row.linkPageTitle),
                    linkSurfaceId: row.linkSurfaceId == null || row.linkSurfaceId === ""
                        ? null
                        : String(row.linkSurfaceId),
                    linkPageBlocks: Array.isArray(row.linkPageBlocks)
                        ? normalizeBlocks(row.linkPageBlocks)
                        : undefined,
                };
                return item;
            })
                .filter(function (it) { return it.label; });
            var perRaw = Number(o.itemsPerRow);
            var itemsPerRow = perRaw === 2 || perRaw === 4 ? perRaw : 3;
            out.push({
                id: id,
                type: "shortcut",
                title: String(o.title || "快捷入口"),
                itemsPerRow: itemsPerRow,
                items: items,
            });
        }
        else if (type === "cardList") {
            var rawFields = Array.isArray(o.fields) ? o.fields : [];
            var fields = rawFields
                .map(function (it, idx) {
                var row = it && typeof it === "object"
                    ? it
                    : {};
                var item = {
                    id: String(row.id || "cf-".concat(idx)),
                    label: String(row.label || "").trim() || "\u5B57\u6BB5".concat(idx + 1),
                    sample: row.sample == null ? "" : String(row.sample),
                    highlight: Boolean(row.highlight),
                };
                return item;
            })
                .filter(function (f) { return f.label; });
            var actions = Array.isArray(o.actions)
                ? o.actions.map(function (a) { return String(a || "").trim(); }).filter(Boolean)
                : [];
            var actionModals = {};
            if (o.actionModals && typeof o.actionModals === "object") {
                for (var _d = 0, _e = Object.entries(o.actionModals); _d < _e.length; _d++) {
                    var _f = _e[_d], k = _f[0], v = _f[1];
                    if (k && v)
                        actionModals[String(k)] = String(v);
                }
            }
            var previewRaw = Number(o.previewCount);
            var previewCount = Number.isFinite(previewRaw) && previewRaw > 0
                ? Math.min(5, Math.floor(previewRaw))
                : 2;
            out.push({
                id: id,
                type: "cardList",
                title: String(o.title || "卡片列表"),
                fields: fields,
                timeSample: o.timeSample == null ? "" : String(o.timeSample),
                showTimeDot: o.showTimeDot !== false,
                actions: actions,
                actionModals: actionModals,
                previewCount: previewCount,
            });
        }
    };
    for (var _i = 0, raw_1 = raw; _i < raw_1.length; _i++) {
        var item = raw_1[_i];
        _loop_12(item);
    }
    return stripRedundantQueryActionBlocks(out);
}
function parseTableColumnMode(raw) {
    if (raw === "input" || raw === "select" || raw === "pick")
        return raw;
    return "readonly";
}
function parseBuilderTableColumn(raw) {
    var _a, _b;
    if (!raw || typeof raw !== "object")
        return null;
    var y = raw;
    var mode = parseTableColumnMode(y.mode);
    var options = mode === "select" && Array.isArray(y.options)
        ? y.options.map(function (o) { return String(o !== null && o !== void 0 ? o : "").trim(); }).filter(Boolean)
        : mode === "select"
            ? ["选项1", "选项2"]
            : undefined;
    var helpText = String((_b = (_a = y.helpText) !== null && _a !== void 0 ? _a : y.helpTipText) !== null && _b !== void 0 ? _b : "").trim();
    var helpTip = Boolean(y.helpTip) && Boolean(helpText);
    return {
        id: String(y.id || uid("c")),
        label: String(y.label || "列").trim() || "列",
        mode: mode,
        required: Boolean(y.required),
        options: options,
        sample: y.sample == null ? "" : String(y.sample),
        helpTip: helpTip,
        helpText: helpTip ? helpText : "",
    };
}
/** 列预览示例：优先用配置的 sample，空则「示例N」 */
function columnPreviewSample(c, row) {
    if (row === void 0) { row = 1; }
    var sample = String(c.sample || "").trim();
    if (!sample)
        return "\u793A\u4F8B".concat(row);
    if (row > 1 && /00001/.test(sample)) {
        return sample.replace(/00001/, "0000".concat(row));
    }
    if (row > 1 && /^\d+$/.test(sample)) {
        return String(Number(sample) + (row - 1));
    }
    return sample;
}
function describeListColumnForPrd(c) {
    var req = c.required ? "必填" : "非必填";
    var tip = c.helpTip && String(c.helpText || "").trim()
        ? "/\u63D0\u793A:".concat(String(c.helpText).trim())
        : "";
    if (c.mode === "select") {
        var opts = (c.options || []).filter(Boolean).join("/");
        return "".concat(c.label, "(\u4E0B\u62C9/").concat(req).concat(opts ? ":".concat(opts) : "").concat(tip, ")");
    }
    if (c.mode === "pick")
        return "".concat(c.label, "(\u9009\u62E9/").concat(req).concat(tip, ")");
    if (c.mode === "input")
        return "".concat(c.label, "(\u53EF\u8F93\u5165/").concat(req).concat(tip, ")");
    return "".concat(c.label, "(\u4E0D\u53EF\u8F93\u5165/").concat(req).concat(tip, ")");
}
function listColumnLabelHtml(c) {
    var star = c.required
        ? "<span class=\"pm-required\" aria-hidden=\"true\">*</span>"
        : "";
    var tip = String(c.helpText || "").trim();
    var help = c.helpTip && tip
        ? "<span class=\"pm-col-help\" tabindex=\"0\" role=\"img\" aria-label=\"".concat(esc(tip), "\" data-tip=\"").concat(esc(tip), "\">?</span>")
        : "";
    return "".concat(star, "<span class=\"pm-col-label-text\">").concat(esc(c.label), "</span>").concat(help);
}
function listColumnThHtml(c) {
    var tip = String(c.helpText || "").trim();
    var helpAttr = c.helpTip && tip ? " data-pm-col-help=\"".concat(esc(tip), "\"") : "";
    var reqAttr = c.required ? " data-pm-col-required=\"1\"" : "";
    return "<th".concat(reqAttr).concat(helpAttr, ">").concat(listColumnLabelHtml(c), "</th>");
}
function renderListColumnSelectHtml(c) {
    var opts = (c.options || []).map(function (o) { return String(o).trim(); }).filter(Boolean);
    var useOpts = opts.length ? opts : ["请选择"];
    var sample = String(c.sample || "").trim();
    var selected = sample && useOpts.includes(sample) ? sample : useOpts[0] || "";
    return "<select class=\"pm-list-cell-select\" aria-label=\"".concat(esc(c.label), "\">").concat(useOpts
        .map(function (o) {
        return "<option value=\"".concat(esc(o), "\"").concat(o === selected ? " selected" : "", ">").concat(esc(o), "</option>");
    })
        .join(""), "</select>");
}
/** 列表「选择」列：蓝色两字示意 */
function renderListColumnPickHtml() {
    return "<button type=\"button\" class=\"pm-list-cell-pick\">\u9009\u62E9</button>";
}
function esc(s) {
    return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
function renderQueryBlock(b) {
    var fields = b.fields
        .map(function (f) {
        var _a;
        if (f.control === "select") {
            return "<div class=\"filter-item\">".concat(renderFieldLabelHtml(f)).concat(renderSelectControlHtml(f, "全部"), "</div>");
        }
        if (f.control === "daterange") {
            // 参考图：左「时间类型」下拉 + 右「开始日期 至 结束日期」
            var typeOpts = (((_a = f.options) === null || _a === void 0 ? void 0 : _a.length) ? f.options : exports.DEFAULT_DATERANGE_TYPE_OPTIONS)
                .map(function (o) { return String(o || "").trim(); })
                .filter(Boolean);
            var opts = typeOpts.length > 0 ? typeOpts : __spreadArray([], exports.DEFAULT_DATERANGE_TYPE_OPTIONS, true);
            var sample = String(f.sample || "").trim();
            var selected_1 = (sample && opts.includes(sample) && sample) ||
                (f.label && opts.includes(f.label) && f.label) ||
                opts[0];
            var typeAttr = esc(selected_1);
            var optionHtml = opts
                .map(function (o) {
                var t = esc(o);
                return "<option".concat(o === selected_1 ? " selected" : "", ">").concat(t, "</option>");
            })
                .join("");
            return "<div class=\"filter-item filter-item-daterange\" data-pm-control=\"daterange\" data-pm-date-label=\"".concat(typeAttr, "\">\n  ").concat(renderFieldLabelHtml(f), "\n  <div class=\"pm-daterange\" title=\"").concat(typeAttr, "\">\n    <div class=\"pm-daterange-type\">\n      <select aria-label=\"\u65F6\u95F4\u7C7B\u578B\">\n        ").concat(optionHtml, "\n      </select>\n    </div>\n    <div class=\"pm-daterange-picker\">\n      <span class=\"pm-daterange-icon\" aria-hidden=\"true\"><svg width=\"14\" height=\"14\" viewBox=\"0 0 16 16\" fill=\"none\"><circle cx=\"8\" cy=\"8\" r=\"6.25\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M8 4.5V8l2.2 1.6\" stroke=\"currentColor\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>\n      <span class=\"pm-daterange-ph\">\u5F00\u59CB\u65E5\u671F</span>\n      <span class=\"pm-daterange-sep\">\u81F3</span>\n      <span class=\"pm-daterange-ph\">\u7ED3\u675F\u65E5\u671F</span>\n    </div>\n  </div>\n</div>");
        }
        if (f.control === "date") {
            return "<div class=\"filter-item\" data-pm-control=\"date\">".concat(renderFieldLabelHtml(f), "<input type=\"date\" /></div>");
        }
        return "<div class=\"filter-item\">".concat(renderFieldLabelHtml(f), "<input type=\"text\" placeholder=\"\u8BF7\u8F93\u5165\" /></div>");
    })
        .join("\n");
    // 查询/重置与筛选项同一流式布局：一行放得下就同行，放不下再换行
    return "<div class=\"card pm-block\" data-pm-block-id=\"".concat(esc(b.id), "\" data-pm-block-type=\"query\">\n  <div class=\"filter-grid\">\n").concat(fields, "\n  </div>\n  <div class=\"filter-actions\"><button type=\"button\" class=\"btn btn-primary\">\u67E5\u8BE2</button><button type=\"button\" class=\"btn\">\u91CD\u7F6E</button></div>\n</div>");
}
/** 表单组件里交互类型为「整页」的 surfaceId 集合 */
function collectDetailPageSurfaceIds(blocks) {
    var ids = new Set();
    for (var _i = 0, blocks_5 = blocks; _i < blocks_5.length; _i++) {
        var b = blocks_5[_i];
        if (b.type === "detail" && (b.interactType || "modal") === "page") {
            ids.add(detailBlockSurfaceId(b));
        }
    }
    return ids;
}
/** 打开绑定表面：运行时判断目标是整页还是弹窗（块操作常绑到其它整页表单） */
function surfaceOpenOnclick(surfaceId, _pageSurfaceIds) {
    var id = String(surfaceId || "").trim();
    if (!id)
        return "";
    return " onclick=\"pmOpenBoundSurface('".concat(esc(id), "')\"");
}
/** 单个操作按钮（多个会并入同一行 .pm-action-row，放不下再换行） */
function renderActionButton(b, pageSurfaceIds) {
    if (pageSurfaceIds === void 0) { pageSurfaceIds = new Set(); }
    var cls = b.style === "primary" ? "btn btn-primary" : "btn";
    var onclick = surfaceOpenOnclick(b.modalSurfaceId, pageSurfaceIds);
    return "<button type=\"button\" class=\"".concat(cls, " pm-block\" data-pm-block-id=\"").concat(esc(b.id), "\" data-pm-block-type=\"action\"").concat(onclick, ">").concat(esc(b.title), "</button>");
}
function renderTableBlock(b, pageSurfaceIds) {
    if (pageSurfaceIds === void 0) { pageSurfaceIds = new Set(); }
    var normalized = normalizeTableBlock(b);
    var showSelect = Boolean(normalized.showSelectColumn);
    var selectTh = showSelect
        ? "<th class=\"pm-col-select\" aria-label=\"\u9009\u62E9\"><input type=\"checkbox\" disabled aria-hidden=\"true\" /></th>"
        : "";
    var selectTd = showSelect
        ? "<td class=\"pm-col-select\"><input type=\"checkbox\" disabled aria-hidden=\"true\" /></td>"
        : "";
    var dataCols = normalized.columns;
    var rowActions = normalized.actions;
    var binds = normalized.actionModals || {};
    var opTh = rowActions.length ? "<th>操作</th>" : "";
    var th = selectTh + dataCols.map(function (c) { return listColumnThHtml(c); }).join("") + opTh;
    var opTd = rowActions.length
        ? "<td>".concat(rowActions
            .map(function (a) {
            var mid = binds[a];
            var onclick = surfaceOpenOnclick(mid, pageSurfaceIds);
            return "<button type=\"button\" class=\"btn-link\"".concat(onclick, ">").concat(esc(a), "</button>");
        })
            .join(" "), "</td>")
        : "";
    var sampleRow = function (row) {
        return selectTd +
            dataCols.map(function (c) { return "<td>".concat(esc(columnPreviewSample(c, row)), "</td>"); }).join("") +
            opTd;
    };
    // 表头/单元格不换行；列多时由 pm-table-scroll 横向滚动
    return "<div class=\"card pm-block\" data-pm-block-id=\"".concat(esc(normalized.id), "\" data-pm-block-type=\"table\"").concat(showSelect ? ' data-pm-table-select="1"' : "", ">\n  <div class=\"pm-table-scroll\">\n  <table class=\"data-table\"><thead><tr>").concat(th, "</tr></thead><tbody>\n    <tr>").concat(sampleRow(1), "</tr>\n    <tr>").concat(sampleRow(2), "</tr>\n  </tbody></table>\n  </div>\n</div>");
}
function renderModalFormFields(fields) {
    if (!fields.length) {
        return "<p class=\"modal-hint\">\u8BF7\u5148\u914D\u7F6E\u8868\u5355\u5B57\u6BB5</p>";
    }
    return "<div class=\"modal-form\">".concat(fields
        .map(function (f) {
        var sample = fieldPreviewSample(f);
        if (f.control === "disabled") {
            return "<div class=\"modal-form-item is-disabled\" data-pm-control=\"disabled\">".concat(renderFieldLabelHtml(f), "<input type=\"text\" disabled readonly value=\"").concat(esc(sample || "示例值"), "\" placeholder=\"\u4E0D\u53EF\u7F16\u8F91\" /></div>");
        }
        if (f.control === "select") {
            return "<div class=\"modal-form-item\" data-pm-control=\"select\">".concat(renderFieldLabelHtml(f)).concat(renderSelectControlHtml(f), "</div>");
        }
        if (f.control === "radio") {
            return "<div class=\"modal-form-item\" data-pm-control=\"radio\">".concat(renderFieldLabelHtml(f)).concat(renderRadioControlHtml(f), "</div>");
        }
        if (f.control === "date") {
            return "<div class=\"modal-form-item\" data-pm-control=\"date\">".concat(renderFieldLabelHtml(f), "<input type=\"date\"").concat(sample ? " value=\"".concat(esc(sample), "\"") : "", " /></div>");
        }
        if (f.control === "daterange") {
            var parts = sample.split(/\s*至\s*|\s*-\s*|\s*~\s*/).map(function (s) { return s.trim(); });
            var start = parts[0] || "";
            var end = parts[1] || "";
            return "<div class=\"modal-form-item\" data-pm-control=\"daterange\">".concat(renderFieldLabelHtml(f), "<div class=\"pm-form-daterange\"><input type=\"date\" aria-label=\"\u5F00\u59CB\u65E5\u671F\"").concat(start ? " value=\"".concat(esc(start), "\"") : "", " /><span class=\"pm-daterange-sep\">\u81F3</span><input type=\"date\" aria-label=\"\u7ED3\u675F\u65E5\u671F\"").concat(end ? " value=\"".concat(esc(end), "\"") : "", " /></div></div>");
        }
        if (f.control === "attachment") {
            return "<div class=\"modal-form-item\" data-pm-control=\"attachment\">".concat(renderFieldLabelHtml(f)).concat(renderAttachmentControlHtml(), "</div>");
        }
        return "<div class=\"modal-form-item\" data-pm-control=\"input\">".concat(renderFieldLabelHtml(f), "<input type=\"text\" placeholder=\"\u8BF7\u8F93\u5165").concat(esc(f.label), "\"").concat(sample ? " value=\"".concat(esc(sample), "\"") : "", " /></div>");
    })
        .join("\n"), "</div>");
}
function renderModalInner(b, surfaceId) {
    var closeId = surfaceId || b.id;
    var isForm = b.modalVariant === "form";
    var body = isForm
        ? "".concat(b.bodyText.trim() ? "<p class=\"modal-hint\">".concat(esc(b.bodyText), "</p>") : "").concat(renderModalFormFields(b.fields || []))
        : "<p>".concat(esc(b.bodyText || "确认执行该操作吗？"), "</p>");
    return "<div class=\"modal-header\"><h3>".concat(esc(b.title), "</h3><span class=\"modal-close\" onclick=\"closeModal('").concat(esc(closeId), "')\">&times;</span></div>\n<div class=\"modal-body\">").concat(body, "</div>\n<div class=\"modal-footer\">\n  <button type=\"button\" class=\"btn\" onclick=\"closeModal('").concat(esc(closeId), "')\">").concat(esc(b.cancelBtn), "</button>\n  <button type=\"button\" class=\"btn btn-primary\" onclick=\"closeModal('").concat(esc(closeId), "')\">").concat(esc(b.primaryBtn), "</button>\n</div>");
}
function renderDetailFormFields(fields, fieldsPerRow) {
    if (!fields.length) {
        return "";
    }
    var cols = fieldsPerRow === 1 || fieldsPerRow === 3 ? fieldsPerRow : 2;
    return "<div class=\"pm-detail-form\" style=\"--pm-detail-cols:".concat(cols, "\">").concat(fields
        .map(function (f) {
        var sample = fieldPreviewSample(f);
        var control = "";
        if (f.control === "disabled") {
            control = "<input type=\"text\" disabled readonly value=\"".concat(esc(sample || "示例值"), "\" placeholder=\"\u4E0D\u53EF\u7F16\u8F91\" />");
        }
        else if (f.control === "select") {
            control = renderSelectControlHtml(f);
        }
        else if (f.control === "radio") {
            control = renderRadioControlHtml(f);
        }
        else if (f.control === "date") {
            control = "<input type=\"date\"".concat(sample ? " value=\"".concat(esc(sample), "\"") : "", " />");
        }
        else if (f.control === "daterange") {
            var parts = sample
                .split(/\s*至\s*|\s*-\s*|\s*~\s*/)
                .map(function (s) { return s.trim(); });
            var start = parts[0] || "";
            var end = parts[1] || "";
            control = "<div class=\"pm-form-daterange\"><input type=\"date\" aria-label=\"\u5F00\u59CB\u65E5\u671F\"".concat(start ? " value=\"".concat(esc(start), "\"") : "", " /><span class=\"pm-daterange-sep\">\u81F3</span><input type=\"date\" aria-label=\"\u7ED3\u675F\u65E5\u671F\"").concat(end ? " value=\"".concat(esc(end), "\"") : "", " /></div>");
        }
        else if (f.control === "attachment") {
            control = renderAttachmentControlHtml();
        }
        else {
            control = "<input type=\"text\" placeholder=\"\u8BF7\u8F93\u5165".concat(esc(f.label), "\"").concat(sample ? " value=\"".concat(esc(sample), "\"") : "", " />");
        }
        var disabledCls = f.control === "disabled" ? " is-disabled" : "";
        return "<div class=\"pm-detail-item".concat(disabledCls, "\" data-pm-control=\"").concat(esc(f.control), "\">").concat(renderFieldLabelHtml(f), "<div class=\"pm-detail-control\">").concat(control, "</div></div>");
    })
        .join("\n"), "</div>");
}
/** 详情内列表信息：顶部操作 + 行内操作（均可配置） */
function renderDetailEmbeddedList(list, opts) {
    var cols = (list.columns || []).filter(function (c) { return String(c.label || "").trim(); });
    var useCols = cols.length
        ? cols
        : [
            { id: "c1", label: "名称", mode: "readonly" },
            { id: "c2", label: "状态", mode: "readonly" },
        ];
    var toolbarActions = (list.toolbarActions || [])
        .map(function (a) { return String(a).trim(); })
        .filter(Boolean);
    var rowActions = (list.rowActions || [])
        .map(function (a) { return String(a).trim(); })
        .filter(Boolean);
    var th = useCols
        .map(function (c) { return listColumnThHtml(c); })
        .join("") + (rowActions.length ? "<th>操作</th>" : "");
    var colCount = useCols.length + (rowActions.length ? 1 : 0);
    var toolbarBtns = toolbarActions
        .map(function (a, i) {
        var cls = i === 0 ? "btn btn-primary" : "btn";
        return "<button type=\"button\" class=\"".concat(cls, "\">").concat(esc(a), "</button>");
    })
        .join("");
    var listTitle = String(list.title || "").trim();
    var titleHtml = (opts === null || opts === void 0 ? void 0 : opts.hideTitle)
        ? ""
        : listTitle
            ? "<span class=\"pm-detail-list-title\">".concat(esc(listTitle), "</span>")
            : "";
    var toolbar = titleHtml || toolbarBtns
        ? "<div class=\"pm-detail-list-toolbar\">".concat(titleHtml, "<div class=\"pm-detail-list-toolbar-actions\">").concat(toolbarBtns, "</div></div>")
        : "";
    var tbody = "";
    if (opts === null || opts === void 0 ? void 0 : opts.empty) {
        tbody = "<tr class=\"pm-detail-list-empty\"><td colspan=\"".concat(colCount, "\">\u6682\u65E0\u6570\u636E</td></tr>");
    }
    else {
        var buildSampleCells = function (row) {
            return useCols
                .map(function (c) {
                if (c.mode === "select") {
                    return "<td data-pm-list-col=\"select\">".concat(renderListColumnSelectHtml(c), "</td>");
                }
                if (c.mode === "pick") {
                    return "<td data-pm-list-col=\"pick\">".concat(renderListColumnPickHtml(), "</td>");
                }
                if (c.mode === "input") {
                    var v = columnPreviewSample(c, row);
                    var shown = String(c.sample || "").trim() ? v : "";
                    return "<td data-pm-list-col=\"input\"><input type=\"text\" class=\"pm-list-cell-input\" placeholder=\"\u8BF7\u8F93\u5165\" value=\"".concat(esc(shown), "\" /></td>");
                }
                return "<td data-pm-list-col=\"readonly\">".concat(esc(columnPreviewSample(c, row)), "</td>");
            })
                .join("");
        };
        var opsCell = rowActions.length
            ? "<td>".concat(rowActions
                .map(function (a) {
                return "<button type=\"button\" class=\"btn-link\">".concat(esc(a), "</button>");
            })
                .join(" "), "</td>")
            : "";
        tbody = "<tr>".concat(buildSampleCells(1)).concat(opsCell, "</tr>\n    <tr>").concat(buildSampleCells(2)).concat(opsCell, "</tr>");
    }
    return "<div class=\"pm-detail-list".concat((opts === null || opts === void 0 ? void 0 : opts.empty) ? " is-empty" : "", "\" data-pm-detail-list=\"1\">\n  ").concat(toolbar, "\n  <div class=\"pm-table-scroll\">\n  <table class=\"data-table\"><thead><tr>").concat(th, "</tr></thead>\n  <tbody>\n    ").concat(tbody, "\n  </tbody></table>\n  </div>\n</div>");
}
function renderDetailLists(lists, opts) {
    if (!(lists === null || lists === void 0 ? void 0 : lists.length))
        return "";
    return lists.map(function (l) { return renderDetailEmbeddedList(l, opts); }).join("\n");
}
function renderDetailBody(b, opts) {
    var page = Boolean(opts === null || opts === void 0 ? void 0 : opts.pageLayout);
    var openFn = (opts === null || opts === void 0 ? void 0 : opts.surfaceOpenOnclick) || (function () { return ""; });
    var perRow = b.fieldsPerRow || (page ? 3 : 2);
    if (b.useSections && (b.sections || []).length) {
        var parts = (b.sections || [])
            .filter(function (s) {
            return String(s.title || "").trim() ||
                (s.fields || []).length ||
                (s.lists || []).length;
        })
            .map(function (s) {
            var title = String(s.title || "").trim() || "信息块";
            var fieldsHtml = renderDetailFormFields(s.fields || [], perRow);
            var listsHtml = renderDetailLists(s.lists, {
                empty: false,
                hideTitle: page,
            });
            var body = fieldsHtml || listsHtml
                ? "".concat(fieldsHtml).concat(listsHtml)
                : "<p class=\"modal-hint\">\u8BF7\u5148\u914D\u7F6E\u5B57\u6BB5\u6216\u5217\u8868\u4FE1\u606F</p>";
            var blockOps = (s.actions || [])
                .map(function (a) { return String(a).trim(); })
                .filter(Boolean);
            var binds = s.actionModals || {};
            var ft = blockOps.length
                ? "<div class=\"pm-detail-section-ft\">".concat(blockOps
                    .map(function (a) {
                    var oc = openFn(binds[a]);
                    return "<button type=\"button\" class=\"btn\"".concat(oc, ">").concat(esc(a), "</button>");
                })
                    .join(""), "</div>")
                : "";
            return "<div class=\"pm-detail-section\" data-pm-detail-section=\"1\">\n  <h4 class=\"pm-detail-section-title\">".concat(esc(title), "</h4>\n  ").concat(body, "\n  ").concat(ft, "\n</div>");
        });
        if (!parts.length) {
            return "<p class=\"modal-hint\">\u8BF7\u5148\u914D\u7F6E\u8BE6\u60C5\u5206\u5757\u4E0E\u5B57\u6BB5</p>";
        }
        return "<div class=\"pm-detail-sections\">".concat(parts.join("\n"), "</div>");
    }
    var fieldsHtml = renderDetailFormFields(b.fields || [], perRow);
    var listsHtml = renderDetailLists(b.lists, {
        empty: false,
        hideTitle: false,
    });
    if (!fieldsHtml && !listsHtml) {
        return "<p class=\"modal-hint\">\u8BF7\u5148\u914D\u7F6E\u8BE6\u60C5\u5B57\u6BB5\u6216\u5217\u8868\u4FE1\u606F</p>";
    }
    var blockOps = (b.blockActions || [])
        .map(function (a) { return String(a).trim(); })
        .filter(Boolean);
    var binds = b.blockActionModals || {};
    var ft = blockOps.length
        ? "<div class=\"pm-detail-section-ft\">".concat(blockOps
            .map(function (a) {
            var oc = openFn(binds[a]);
            return "<button type=\"button\" class=\"btn\"".concat(oc, ">").concat(esc(a), "</button>");
        })
            .join(""), "</div>")
        : "";
    return "".concat(fieldsHtml).concat(listsHtml).concat(ft);
}
function renderDetailInner(b, surfaceId) {
    var closeId = surfaceId || b.id;
    var actions = (b.actions || []).length ? b.actions : ["返回"];
    var footer = actions
        .map(function (name, i) {
        var isBack = /返回|关闭|取消/.test(name);
        var cls = isBack
            ? "btn"
            : i === actions.length - 1
                ? "btn btn-primary"
                : "btn";
        var onclick = isBack
            ? " onclick=\"closeModal('".concat(esc(closeId), "')\"")
            : " onclick=\"closeModal('".concat(esc(closeId), "')\"");
        return "<button type=\"button\" class=\"".concat(cls, "\"").concat(onclick, ">").concat(esc(name), "</button>");
    })
        .join("\n  ");
    return "<div class=\"modal-header\"><h3>".concat(esc(b.title), "</h3><span class=\"modal-close\" onclick=\"closeModal('").concat(esc(closeId), "')\">&times;</span></div>\n<div class=\"modal-body\">").concat(renderDetailBody(b), "</div>\n<div class=\"modal-footer\">\n  ").concat(footer, "\n</div>");
}
/** 整页表单：主内容区（带标题头 + 字段 + 底栏操作） */
function renderDetailPageMain(b, parentScreenId, surfaceOpenOnclickFn) {
    if (surfaceOpenOnclickFn === void 0) { surfaceOpenOnclickFn = function () { return ""; }; }
    var parent = String(parentScreenId || "").trim();
    var actions = (b.actions || []).length ? b.actions : ["返回"];
    var footer = actions
        .map(function (name, i) {
        var isBack = /返回|关闭|取消/.test(name);
        var cls = isBack
            ? "btn"
            : i === actions.length - 1
                ? "btn btn-primary"
                : "btn";
        var onclick = parent
            ? " onclick=\"switchScreen('".concat(esc(parent), "')\"")
            : "";
        return "<button type=\"button\" class=\"".concat(cls, "\"").concat(onclick, ">").concat(esc(name), "</button>");
    })
        .join("\n  ");
    return "<div class=\"card pm-form-page pm-block\" data-pm-block-id=\"".concat(esc(b.id), "\" data-pm-block-type=\"detail\" data-pm-interact=\"page\">\n  <div class=\"pm-form-page-head\"><h3>").concat(esc(b.title || "表单"), "</h3></div>\n  <div class=\"pm-form-page-body\">").concat(renderDetailBody(b, {
        pageLayout: true,
        surfaceOpenOnclick: surfaceOpenOnclickFn,
    }), "</div>\n  <div class=\"pm-form-page-footer\">\n  ").concat(footer, "\n  </div>\n</div>");
}
/** 详情在原型里的 surfaceId */
function detailBlockSurfaceId(b) {
    var fromField = String(b.surfaceId || "").trim();
    if (fromField)
        return fromField;
    return stableScopeId(b.title || b.id);
}
/** 整页表单顶栏「页面标题」稳定 id（避免每次 upsert 换 id 导致右键找不到） */
function detailPageTitleBlockId(detailId) {
    return "".concat(String(detailId || "").trim(), "__pt");
}
/** 整页表单顶栏「返回」稳定 id */
function detailPageBackBlockId(detailId) {
    return "".concat(String(detailId || "").trim(), "__back");
}
/** 解析整页表单壳组件 id → 所属表单组件 id */
function parseDetailShellBlockId(blockId) {
    var id = String(blockId || "").trim();
    var m = /^(.*)__(pt|back)$/.exec(id);
    if (!(m === null || m === void 0 ? void 0 : m[1]) || !m[2])
        return null;
    return { detailId: m[1], kind: m[2] };
}
/** 整页组件顺序：页面标题/返回/菜单进壳，查询 → 操作项 → 列表（弹窗/详情单独表面） */
function sortBlocksForScreen(blocks) {
    var rank = {
        pageTitle: -3,
        back: -2,
        menu: -1,
        shortcut: 0,
        query: 1,
        action: 2,
        cardList: 3,
        table: 4,
        modal: 5,
        detail: 6,
    };
    return __spreadArray([], blocks, true).sort(function (a, b) { var _a, _b; return ((_a = rank[a.type]) !== null && _a !== void 0 ? _a : 9) - ((_b = rank[b.type]) !== null && _b !== void 0 ? _b : 9); });
}
/**
 * 根据「链接页面」标题生成/保留 surfaceId，并初始化/保留内嵌页组件。
 * 标题清空则取消链接；标题不变则保留原 surfaceId 与页内组件。
 */
function defaultShortcutLinkPageBlocks(title) {
    var t = String(title || "").trim() || "页面";
    return sortBlocksForScreen([
        __assign(__assign({}, createDefaultBlock("pageTitle")), { title: t }),
        createDefaultBlock("back"),
    ]);
}
function prepareShortcutItemsWithLinks(items, prevItems) {
    var prevById = new Map((prevItems || []).map(function (it) { return [it.id, it]; }));
    return (items || []).map(function (it) {
        var title = String(it.linkPageTitle || "").trim();
        if (!title) {
            return __assign(__assign({}, it), { linkPageTitle: "", linkSurfaceId: null, linkPageBlocks: undefined });
        }
        var prev = prevById.get(it.id);
        var prevTitle = String((prev === null || prev === void 0 ? void 0 : prev.linkPageTitle) || "").trim();
        var keepId = (prev === null || prev === void 0 ? void 0 : prev.linkSurfaceId) &&
            prevTitle === title &&
            String(prev.linkSurfaceId).trim()
            ? String(prev.linkSurfaceId).trim()
            : "";
        // 稳定 id：同一入口多次保存不要换 random，否则切屏上报对不上 linkSurfaceId
        var linkSurfaceId = keepId || "pm-link-".concat(it.id);
        var prevBlocks = normalizeBlocks(keepId ? prev === null || prev === void 0 ? void 0 : prev.linkPageBlocks : it.linkPageBlocks);
        var linkPageBlocks = prevBlocks.length
            ? prevBlocks
            : defaultShortcutLinkPageBlocks(title);
        return __assign(__assign({}, it), { linkPageTitle: title, linkSurfaceId: linkSurfaceId, linkPageBlocks: linkPageBlocks });
    });
}
/** 快捷卡片里已填写链接的页面（去重） */
function listShortcutLinkedPages(items) {
    var out = [];
    var seen = new Set();
    for (var _i = 0, _a = items || []; _i < _a.length; _i++) {
        var it = _a[_i];
        var title = String(it.linkPageTitle || "").trim();
        var sid = String(it.linkSurfaceId || "").trim();
        if (!title || !sid || seen.has(sid))
            continue;
        seen.add(sid);
        var blocks = normalizeBlocks(it.linkPageBlocks);
        out.push({
            surfaceId: sid,
            title: title,
            blocks: blocks.length ? blocks : defaultShortcutLinkPageBlocks(title),
        });
    }
    return out;
}
/** 从整页 blocks 收集所有快捷链接页 surfaceId */
function collectShortcutLinkSurfaceIds(blocks) {
    var ids = new Set();
    for (var _i = 0, blocks_6 = blocks; _i < blocks_6.length; _i++) {
        var b = blocks_6[_i];
        if (b.type !== "shortcut")
            continue;
        for (var _a = 0, _b = b.items || []; _a < _b.length; _a++) {
            var it = _b[_a];
            var sid = String(it.linkSurfaceId || "").trim();
            if (sid)
                ids.add(sid);
        }
    }
    return ids;
}
/** 从宿主 blocks 收集快捷链接页的上一版 blocks（按 linkSurfaceId） */
function collectPrevShortcutLinkPageBlocks(prevBlocks) {
    var map = new Map();
    for (var _i = 0, prevBlocks_1 = prevBlocks; _i < prevBlocks_1.length; _i++) {
        var b = prevBlocks_1[_i];
        if (b.type !== "shortcut")
            continue;
        for (var _a = 0, _b = b.items || []; _a < _b.length; _a++) {
            var it = _b[_a];
            var sid = String(it.linkSurfaceId || "").trim();
            if (!sid || map.has(sid))
                continue;
            map.set(sid, normalizeBlocks(it.linkPageBlocks));
        }
    }
    return map;
}
/**
 * 快捷卡片链接页：写入/更新/删除内嵌整页（data-pm-embedded，不进影响范围）
 * 链接页内的弹窗/表单也要同步成独立表面，否则卡片「编辑」等只会 switchScreen 到不存在的 id
 */
function syncShortcutLinkPagesInHtml(html, hostScreenId, prevBlocks, nextBlocks, platform) {
    var next = html || "";
    var prevPages = new Map();
    for (var _i = 0, prevBlocks_2 = prevBlocks; _i < prevBlocks_2.length; _i++) {
        var b = prevBlocks_2[_i];
        if (b.type !== "shortcut")
            continue;
        for (var _a = 0, _b = b.items || []; _a < _b.length; _a++) {
            var it = _b[_a];
            var sid = String(it.linkSurfaceId || "").trim();
            if (sid)
                prevPages.set(sid, String(it.linkPageTitle || it.label || sid));
        }
    }
    var prevLinkBlocksById = collectPrevShortcutLinkPageBlocks(prevBlocks);
    var nextPages = listShortcutLinkedPages(nextBlocks
        .filter(function (b) {
        return b.type === "shortcut";
    })
        .flatMap(function (b) { return b.items || []; }));
    var nextIds = new Set(nextPages.map(function (p) { return p.surfaceId; }));
    for (var _c = 0, prevPages_1 = prevPages; _c < prevPages_1.length; _c++) {
        var _d = prevPages_1[_c], sid = _d[0], title = _d[1];
        if (nextIds.has(sid))
            continue;
        var prevLinkBlocks = prevLinkBlocksById.get(sid) || [];
        // 先清掉链接页上的内嵌弹窗/表单，再删链接页本身
        next = syncEmbeddedModalsInHtml(next, sid, prevLinkBlocks, [], platform);
        next = syncEmbeddedDetailsInHtml(next, sid, prevLinkBlocks, [], platform);
        next = removePrototypeSurface(next, sid, "screen", title);
    }
    for (var _e = 0, nextPages_1 = nextPages; _e < nextPages_1.length; _e++) {
        var page = nextPages_1[_e];
        var pageBlocks = platform === "mobile"
            ? flattenMenusForMobile(page.blocks)
            : page.blocks.filter(function (b) { return b.type !== "back" && b.type !== "pageTitle"; });
        if (platform === "mobile") {
            pageBlocks = ensureMobilePageTitleBlock(pageBlocks, page.title);
        }
        var prevLinkBlocks = prevLinkBlocksById.get(page.surfaceId) || [];
        next = upsertPrototypeSurface(next, {
            surfaceId: page.surfaceId,
            title: page.title,
            kind: "screen",
            parentScreenId: hostScreenId,
            blocks: pageBlocks,
            makeActive: false,
            embedded: true,
            platform: platform === "mobile" ? "mobile" : "web",
        });
        // 链接页内的弹窗/表单：parent 指向链接页，才能正确返回
        next = syncEmbeddedModalsInHtml(next, page.surfaceId, prevLinkBlocks, pageBlocks, platform);
        next = syncEmbeddedDetailsInHtml(next, page.surfaceId, prevLinkBlocks, pageBlocks, platform);
    }
    return next;
}
/** 解析顶栏页面标题文案：优先 pageTitle 组件，否则用影响范围名 */
function resolveMobilePageTitle(blocks, fallbackTitle) {
    var pt = blocks.find(function (b) {
        return b.type === "pageTitle";
    });
    var t = String((pt === null || pt === void 0 ? void 0 : pt.title) || "").trim();
    return t || String(fallbackTitle || "").trim() || "页面";
}
/**
 * 移动端整页保证有且仅有一个「页面标题」组件（默认用影响范围名）
 */
function ensureMobilePageTitleBlock(blocks, fallbackTitle) {
    var list = __spreadArray([], blocks, true);
    var existing = list.filter(function (b) { return b.type === "pageTitle"; });
    if (existing.length === 0) {
        list.push({
            id: uid("pt"),
            type: "pageTitle",
            title: String(fallbackTitle || "").trim() || "页面标题",
        });
        return sortBlocksForScreen(list);
    }
    if (existing.length === 1)
        return sortBlocksForScreen(list);
    // 多余的去掉，只留第一个
    var keepId = existing[0].id;
    return sortBlocksForScreen(list.filter(function (b) { return b.type !== "pageTitle" || b.id === keepId; }));
}
/** 编译 Web 左侧菜单栏 HTML（一级 / 二级） */
function compileMenuSiderHtml(blocks) {
    var menus = blocks.filter(function (b) { return b.type === "menu"; });
    if (!menus.length)
        return "";
    var l1 = menus.filter(function (m) { return m.menuLevel !== "2"; });
    var l2 = menus.filter(function (m) { return m.menuLevel === "2"; });
    var usedL2 = new Set();
    var groups = l1
        .map(function (p) {
        var children = l2.filter(function (c) { return c.parentMenuId === p.id; });
        for (var _i = 0, children_1 = children; _i < children_1.length; _i++) {
            var c = children_1[_i];
            usedL2.add(c.id);
        }
        var kids = children
            .map(function (c) {
            return "<div class=\"pm-menu-item is-l2 pm-block\" data-pm-block-id=\"".concat(esc(c.id), "\" data-pm-block-type=\"menu\">").concat(esc(c.title), "</div>");
        })
            .join("\n");
        return "<div class=\"pm-menu-group\">\n  <div class=\"pm-menu-item is-l1 pm-block\" data-pm-block-id=\"".concat(esc(p.id), "\" data-pm-block-type=\"menu\">").concat(esc(p.title), "</div>\n  ").concat(kids ? "<div class=\"pm-menu-sub\">".concat(kids, "</div>") : "", "\n</div>");
    })
        .join("\n");
    var orphans = l2
        .filter(function (c) { return !usedL2.has(c.id); })
        .map(function (c) {
        return "<div class=\"pm-menu-item is-l2 is-orphan pm-block\" data-pm-block-id=\"".concat(esc(c.id), "\" data-pm-block-type=\"menu\">").concat(esc(c.title), "</div>");
    })
        .join("\n");
    return "<nav class=\"pm-menu\" aria-label=\"\u4FA7\u680F\u83DC\u5355\">".concat(groups).concat(orphans ? "\n".concat(orphans) : "", "</nav>");
}
/** 编译移动端 / 小程序底部菜单 HTML（扁平，无一二级） */
function compileMenuTabbarHtml(blocks) {
    var menus = blocks.filter(function (b) { return b.type === "menu"; });
    if (!menus.length) {
        return "<nav class=\"pm-mobile-tabbar\" aria-label=\"\u5E95\u680F\"></nav>";
    }
    var items = menus
        .map(function (m, i) {
        return "<span class=\"pm-tab-item pm-block".concat(i === 0 ? " is-active" : "", "\" data-pm-block-id=\"").concat(esc(m.id), "\" data-pm-block-type=\"menu\"><i class=\"pm-tab-icon\" aria-hidden=\"true\"></i><span class=\"pm-tab-text\">").concat(esc(m.title || "菜单"), "</span></span>");
    })
        .join("");
    return "<nav class=\"pm-mobile-tabbar\" aria-label=\"\u5E95\u680F\">".concat(items, "</nav>");
}
var MOBILE_BACK_ICON_SVG = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** 移动端顶栏：左侧可放返回，标题居中（可右键编辑） */
function compileMobileTopbarHtml(blocks, fallbackTitle, parentScreenId) {
    var back = blocks.find(function (b) { return b.type === "back"; });
    var pt = blocks.find(function (b) {
        return b.type === "pageTitle";
    });
    var titleText = resolveMobilePageTitle(blocks, fallbackTitle);
    var parent = String(parentScreenId || "").trim();
    var backOnclick = parent
        ? " onclick=\"switchScreen('".concat(esc(parent), "')\"")
        : "";
    var left = back
        ? "<span class=\"pm-mobile-back pm-block\" data-pm-block-id=\"".concat(esc(back.id), "\" data-pm-block-type=\"back\" title=\"").concat(esc(back.title || "返回"), "\" aria-label=\"").concat(esc(back.title || "返回"), "\"").concat(backOnclick, ">").concat(MOBILE_BACK_ICON_SVG, "</span>")
        : "<span class=\"pm-mobile-back-slot\" aria-hidden=\"true\"></span>";
    var titleHtml = pt
        ? "<span class=\"pm-mobile-title pm-block\" data-pm-block-id=\"".concat(esc(pt.id), "\" data-pm-block-type=\"pageTitle\" title=\"\u53F3\u952E\u53EF\u4FEE\u6539\u9875\u9762\u6807\u9898\">").concat(esc(titleText), "</span>")
        : "<span class=\"pm-mobile-title\">".concat(esc(titleText), "</span>");
    return "<header class=\"pm-mobile-topbar\">".concat(left).concat(titleHtml, "<span class=\"pm-mobile-topbar-trail\" aria-hidden=\"true\"></span></header>");
}
/** 将区块编译为 screen / modal 表面 HTML 片段（不含整页壳） */
function compileBlocksToInnerHtml(blocks, kind, surfaceId, platform) {
    var mobile = platform === "mobile";
    if (kind === "modal" || kind === "drawer") {
        var modalBlock = blocks.find(function (b) { return b.type === "modal"; });
        if (modalBlock) {
            return mobile
                ? (0, scopeBuilderWeui_1.renderModalInnerWeui)(modalBlock, surfaceId || "")
                : renderModalInner(modalBlock, surfaceId || "");
        }
        return "<div class=\"modal-header\"><h3>\u5F39\u7A97</h3></div><div class=\"modal-body\"><p>\u8BF7\u6DFB\u52A0\u5F39\u7A97\u5185\u5BB9</p></div>";
    }
    var sorted = sortBlocksForScreen(blocks).filter(function (b) {
        return b.type !== "modal" &&
            b.type !== "menu" &&
            b.type !== "detail" &&
            b.type !== "back" &&
            b.type !== "pageTitle";
    });
    var pageSurfaceIds = collectDetailPageSurfaceIds(blocks);
    var parts = [];
    var actionBuf = [];
    var flushActions = function () {
        if (!actionBuf.length)
            return;
        if (mobile) {
            parts.push((0, scopeBuilderWeui_1.renderActionRowWeui)(actionBuf.join("\n")));
        }
        else {
            parts.push("<div class=\"pm-action-row\" data-pm-block-type=\"action-row\">".concat(actionBuf.join("\n"), "</div>"));
        }
        actionBuf.length = 0;
    };
    for (var _i = 0, sorted_1 = sorted; _i < sorted_1.length; _i++) {
        var b = sorted_1[_i];
        if (b.type === "action") {
            if (mobile) {
                actionBuf.push((0, scopeBuilderWeui_1.renderActionButtonWeui)(b, surfaceOpenOnclick(b.modalSurfaceId, pageSurfaceIds)));
            }
            else {
                actionBuf.push(renderActionButton(b, pageSurfaceIds));
            }
            continue;
        }
        flushActions();
        if (b.type === "query") {
            parts.push(mobile ? (0, scopeBuilderWeui_1.renderQueryBlockWeui)(b) : renderQueryBlock(b));
        }
        else if (b.type === "table") {
            parts.push(mobile
                ? (0, scopeBuilderWeui_1.renderTableBlockWeui)(b, function (id) {
                    return surfaceOpenOnclick(id, pageSurfaceIds);
                })
                : renderTableBlock(b, pageSurfaceIds));
        }
        else if (b.type === "shortcut") {
            // 快捷卡片仅小程序；Web 端忽略，避免误加后撑破中后台布局
            if (mobile)
                parts.push((0, scopeBuilderWeui_1.renderShortcutBlockWeui)(b));
        }
        else if (b.type === "cardList") {
            if (mobile) {
                parts.push((0, scopeBuilderWeui_1.renderCardListBlockWeui)(b, function (id) {
                    return surfaceOpenOnclick(id, pageSurfaceIds);
                }));
            }
        }
    }
    flushActions();
    return parts.join("\n");
}
/**
 * AI 自带侧栏/顶栏的页面：只替换 section 内正文，不套手拖壳、不打 data-pm-builder。
 * 组件与自由 HTML 共存时靠这一层保住页面样式。
 */
function compileAiChromeScreenHtml(opts) {
    var _a;
    var platform = opts.platform === "mobile" ? "mobile" : "web";
    var wantActive = Boolean(opts.makeActive);
    var existing = String(opts.existingOpenTag || "");
    var cls = ((_a = existing.match(/\bclass=["']([^"']*)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
        "screen".concat(wantActive ? " active" : "");
    if (!/\bscreen\b/i.test(cls))
        cls = "screen ".concat(cls).trim();
    cls = cls
        .replace(/\bactive\b/gi, "")
        .replace(/\s+/g, " ")
        .trim();
    if (wantActive)
        cls = "".concat(cls, " active").trim();
    var attrs = [
        "class=\"".concat(esc(cls), "\""),
        "id=\"".concat(esc(opts.surfaceId), "\""),
        "data-scope=\"".concat(esc(opts.title), "\""),
        "data-pm-platform=\"".concat(platform, "\""),
    ];
    // 保留 AI 面包屑等安全 data-*（不含 builder / 破损值）
    var keepData = __spreadArray([], (existing.matchAll(/\b(data-(?:bc|parent-screen|pm-embedded|pm-platform))=["']([^"']*)["']/gi) || []), true);
    var seen = new Set(attrs.map(function (a) { return a.split("=")[0]; }));
    for (var _i = 0, keepData_1 = keepData; _i < keepData_1.length; _i++) {
        var m = keepData_1[_i];
        var key = m[1].toLowerCase();
        var val = String(m[2] || "");
        if (seen.has(key))
            continue;
        if (!val || /[<>]/.test(val))
            continue;
        if (key === "data-pm-platform")
            continue; // 已按 platform 写入
        if (key === "data-parent-screen" && opts.parentScreenId)
            continue;
        if (key === "data-pm-embedded" && opts.embedded)
            continue;
        attrs.push("".concat(key, "=\"").concat(esc(val), "\""));
        seen.add(key);
    }
    if (opts.embedded)
        attrs.push("data-pm-embedded=\"1\"");
    if (opts.parentScreenId) {
        attrs.push("data-parent-screen=\"".concat(esc(opts.parentScreenId), "\""));
    }
    // 故意不写 data-pm-builder：避免 pm-builder-mode 藏掉 AI 侧栏/顶栏
    return "<section ".concat(attrs.join(" "), ">\n").concat(opts.bodyHtml, "\n</section>");
}
/** 手建整页：Web 侧栏壳 / 移动端手机壳 */
function compileBuilderScreenHtml(opts) {
    var content = opts.mainInnerHtml != null
        ? opts.mainInnerHtml
        : compileBlocksToInnerHtml(opts.blocks, "screen", undefined, opts.platform);
    var platform = opts.platform === "mobile" ? "mobile" : "web";
    var active = opts.makeActive ? " active" : "";
    var platAttr = " data-pm-platform=\"".concat(platform, "\"");
    var embeddedAttr = opts.embedded ? " data-pm-embedded=\"1\"" : "";
    var parentAttr = opts.parentScreenId
        ? " data-parent-screen=\"".concat(esc(opts.parentScreenId), "\"")
        : "";
    if (platform === "mobile") {
        var tabbar = compileMenuTabbarHtml(opts.blocks);
        var topbar = compileMobileTopbarHtml(opts.blocks, opts.title, opts.parentScreenId);
        // 传入的 mainInnerHtml 若已含底栏，必须剥掉，否则会与下方 tabbar 叠出多个「首页」
        var mainContent = stripMobileTabbars(content);
        return "<section class=\"screen".concat(active, "\" id=\"").concat(esc(opts.surfaceId), "\" data-scope=\"").concat(esc(opts.title), "\" data-pm-builder=\"1\"").concat(platAttr).concat(embeddedAttr).concat(parentAttr, ">\n  <div class=\"pm-mobile-shell\">\n    <div class=\"pm-mobile-status\" aria-hidden=\"true\"><span>9:41</span><span>LTE</span></div>\n    ").concat(topbar, "\n    <main class=\"pm-mobile-main\" data-pm-content=\"1\">\n").concat(mainContent, "\n    </main>\n    ").concat(tabbar, "\n  </div>\n</section>");
    }
    var sider = compileMenuSiderHtml(opts.blocks);
    return "<section class=\"screen".concat(active, "\" id=\"").concat(esc(opts.surfaceId), "\" data-scope=\"").concat(esc(opts.title), "\" data-pm-builder=\"1\"").concat(platAttr).concat(embeddedAttr).concat(parentAttr, ">\n  <div class=\"pm-page-shell\">\n    <aside class=\"pm-page-sider\" aria-label=\"\u83DC\u5355\">").concat(sider, "</aside>\n    <main class=\"pm-page-main\" data-pm-content=\"1\">\n").concat(content, "\n    </main>\n  </div>\n</section>");
}
/**
 * 仅替换某整页导航菜单：
 * - Web：左侧栏
 * - 移动端：底部栏 + 顶栏
 * （预览时按当前影响范围草稿显示，避免串其他范围的菜单）
 */
function patchBuilderScreenSider(html, surfaceId, blocks) {
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return html;
    var ownedSurface = extractScreenSectionHtml(html, id);
    if (isAiFullPageSurface(ownedSurface))
        return html;
    var next = html;
    var platform = detectSurfacePlatform(next, id);
    if (platform !== "mobile") {
        // Web：只改侧栏；绝不能塞小程序底栏/顶栏
        var siderInner = compileMenuSiderHtml(blocks);
        var siderRe = new RegExp("(<section[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*>[\\s\\S]*?<aside\\b[^>]*\\bpm-page-sider\\b[^>]*>)([\\s\\S]*?)(<\\/aside>)"), "i");
        if (siderRe.test(next)) {
            next = next.replace(siderRe, "$1".concat(siderInner, "$3"));
        }
        // 清掉误混入 Web 页的移动端底栏
        var secRange_1 = findTaggedBlockRange(next, "section", id);
        if (secRange_1) {
            var section = next.slice(secRange_1.start, secRange_1.end);
            var cleaned = stripMobileTabbars(section);
            if (cleaned !== section) {
                next =
                    next.slice(0, secRange_1.start) + cleaned + next.slice(secRange_1.end);
            }
        }
        return next;
    }
    // Mobile：底栏 + 顶栏
    var tabbar = compileMenuTabbarHtml(blocks);
    var secRange = findTaggedBlockRange(next, "section", id);
    if (secRange) {
        var section = next.slice(secRange.start, secRange.end);
        section = stripMobileTabbars(section);
        if (/<\/main>/i.test(section)) {
            section = section.replace(/<\/main>/i, "</main>\n    ".concat(tabbar));
        }
        else if (/<\/div>\s*<\/section>\s*$/i.test(section)) {
            section = section.replace(/<\/div>\s*<\/section>\s*$/i, "    ".concat(tabbar, "\n  </div>\n</section>"));
        }
        else {
            section = section.replace(/<\/section>\s*$/i, "".concat(tabbar, "\n</section>"));
        }
        next = next.slice(0, secRange.start) + section + next.slice(secRange.end);
    }
    var titleMatch = next.match(new RegExp("<section[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*\\bdata-scope=[\"']([^\"']*)[\"']"), "i"));
    var pageTitle = resolveMobilePageTitle(blocks, (titleMatch === null || titleMatch === void 0 ? void 0 : titleMatch[1]) ? String(titleMatch[1]) : "页面");
    var topbar = compileMobileTopbarHtml(blocks, pageTitle);
    var topRe = new RegExp("(<section[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*>[\\s\\S]*?)(<header\\b[^>]*\\bpm-mobile-topbar\\b[^>]*>[\\s\\S]*?<\\/header>)"), "i");
    if (topRe.test(next)) {
        next = next.replace(topRe, "$1".concat(topbar));
    }
    return next;
}
/**
 * 稳定表面 id（同一标题永远相同）。
 * 系统组件编译 / 操作→表单绑定时必须用这个，禁止带随机后缀，否则按钮打不开。
 */
function stableScopeId(title) {
    var base = String(title || "scope")
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\w\u4e00-\u9fff-]+/g, "")
        .slice(0, 40);
    return "pm-".concat(base || "scope");
}
/**
 * 手建「新增影响范围」等需要防重名时用：稳定前缀 + 短随机后缀。
 * 编译/自动绑表单请用 {@link stableScopeId}，不要用本函数。
 */
function slugifyScopeId(title) {
    return "".concat(stableScopeId(title), "-").concat(Math.random().toString(36).slice(2, 6));
}
/** 主区里某一 data-pm-block-type 的全部节点范围（从前到后） */
function findBlockTypeRanges(html, blockType) {
    var _a;
    var type = String(blockType || "").trim();
    var src = String(html || "");
    if (!type || !src)
        return [];
    var openRe = new RegExp("<([a-zA-Z][\\w-]*)\\b[^>]*\\bdata-pm-block-type=[\"']".concat(escapeRegExp(type), "[\"'][^>]*>"), "gi");
    var out = [];
    var m;
    while ((m = openRe.exec(src))) {
        var tag = m[1];
        var open_3 = m[0];
        var id = ((_a = open_3.match(/\bdata-pm-block-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        var range = findBalancedElementAt(src, tag, m.index);
        if (range) {
            out.push({ start: range.start, end: range.end, id: id, tag: tag });
            openRe.lastIndex = range.end;
        }
        else {
            out.push({
                start: m.index,
                end: m.index + open_3.length,
                id: id,
                tag: tag,
            });
        }
    }
    return out;
}
/**
 * 列表页去重：同屏只保留 1 个查询、1 个列表；操作按钮按 id/标题去重。
 * 避免编辑保存或 hydrate 把第二份查询/列表又写进去。
 */
function dedupeListPageBuilderBlocks(blocks) {
    var list = normalizeBlocks(blocks);
    var out = [];
    var sawQuery = false;
    var sawTable = false;
    var actionKeys = new Set();
    for (var _i = 0, list_2 = list; _i < list_2.length; _i++) {
        var b = list_2[_i];
        if (b.type === "query") {
            if (sawQuery)
                continue;
            sawQuery = true;
            out.push(b);
            continue;
        }
        if (b.type === "table" || b.type === "cardList") {
            if (sawTable)
                continue;
            sawTable = true;
            out.push(b);
            continue;
        }
        if (b.type === "action") {
            var key = "".concat(b.id, "::").concat(String(b.title || "").trim());
            var titleKey = "title::".concat(String(b.title || "").trim());
            if (actionKeys.has(key) || (b.title && actionKeys.has(titleKey))) {
                continue;
            }
            actionKeys.add(key);
            if (b.title)
                actionKeys.add(titleKey);
            out.push(b);
            continue;
        }
        out.push(b);
    }
    return sortBlocksForScreen(out);
}
/**
 * 主区 HTML：多余的查询/列表卡片删掉（保留第一份），避免「合到一起」或双份样式。
 */
function dedupeDuplicateQueryTableInMain(mainHtml) {
    var html = String(mainHtml || "");
    for (var _i = 0, _a = ["query", "table", "cardList"]; _i < _a.length; _i++) {
        var type = _a[_i];
        var ranges = findBlockTypeRanges(html, type);
        if (ranges.length <= 1)
            continue;
        // 从后往前删，保留第一份
        for (var i = ranges.length - 1; i >= 1; i--) {
            var r = ranges[i];
            html = html.slice(0, r.start) + html.slice(r.end);
        }
    }
    return html;
}
/**
 * 整份原型自愈：去重每屏多余查询/列表 + 修复打不开的操作绑定 + 把 AI 自由区挪到更合理位置。
 */
function repairComponentsPrototypeHtml(html) {
    var out = String(html || "");
    if (!out.trim())
        return out;
    // 逐个 section 处理主区
    var sectionOpenRe = /<section\b[^>]*\bid=["']([^"']+)["'][^>]*>/gi;
    var replacements = [];
    var sm;
    while ((sm = sectionOpenRe.exec(out))) {
        var sid = sm[1];
        var range = findTaggedBlockRange(out, "section", sid);
        if (!range)
            continue;
        var section = out.slice(range.start, range.end);
        var mainOpenRe = /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
        var openMatch = section.match(mainOpenRe);
        if (!openMatch || openMatch.index == null)
            continue;
        var mainRange = findBalancedElementAt(section, "main", openMatch.index);
        if (!mainRange)
            continue;
        var openEnd = openMatch.index + openMatch[0].length;
        var closeStart = closingTagStart(section, "main", mainRange.end);
        if (closeStart < openEnd)
            continue;
        var inner = section.slice(openEnd, closeStart);
        // 抽出 AI 自由区，去重组件后再按逻辑插回
        var freeChunks = [];
        for (var guard = 0; guard < 30; guard++) {
            var openRe = /<div\b[^>]*(?:\bdata-pm-ai=["']1["']|\bpm-ai-free\b)[^>]*>/i;
            var m = openRe.exec(inner);
            if (!m || m.index == null)
                break;
            var range_1 = findBalancedElementAt(inner, "div", m.index);
            if (!range_1) {
                inner =
                    inner.slice(0, m.index) + inner.slice(m.index + m[0].length);
                continue;
            }
            freeChunks.push(inner.slice(range_1.start, range_1.end).trim());
            inner = inner.slice(0, range_1.start) + inner.slice(range_1.end);
        }
        inner = dedupeDuplicateQueryTableInMain(inner);
        inner = ensureCanonicalListPageOrder(normalizeQueryBlockActions(inner));
        for (var _i = 0, freeChunks_1 = freeChunks; _i < freeChunks_1.length; _i++) {
            var free = freeChunks_1[_i];
            var slot = inferFreeHtmlSlot(free, inner);
            inner = insertIntoMainHtmlAtSlot(inner, free, slot);
        }
        var newSection = section.slice(0, openEnd) + inner + section.slice(closeStart);
        replacements.push({ start: range.start, end: range.end, next: newSection });
        sectionOpenRe.lastIndex = range.end;
    }
    for (var i = replacements.length - 1; i >= 0; i--) {
        var r = replacements[i];
        out = out.slice(0, r.start) + r.next + out.slice(r.end);
    }
    return repairMissingBoundSurfaceTargets(out);
}
function stripPmSurfaceTitle(id) {
    return String(id || "")
        .replace(/^pm-/, "")
        .replace(/-[a-z0-9]{4}$/i, "");
}
function findEnclosingHostScreenId(html, pos) {
    var _a;
    var before = html.slice(0, Math.max(0, pos));
    var lastHost = "";
    var re = /<section\b([^>]*)>/gi;
    var m;
    while ((m = re.exec(before))) {
        var tag = m[0];
        if (/\bdata-pm-embedded=["']1["']/i.test(tag))
            continue;
        if (/\bdata-parent-screen=/i.test(tag))
            continue;
        var id = ((_a = tag.match(/(?:^|\s)id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (id)
            lastHost = id;
    }
    return lastHost;
}
function collectSurfaceMeta(html) {
    var _a, _b, _c, _d;
    var out = [];
    var seen = new Set();
    var re = /<(section|div|aside|main|article|form|dialog)\b([^>]*)>/gi;
    var m;
    while ((m = re.exec(html))) {
        var tag = m[0];
        var id = ((_a = tag.match(/(?:^|\s)id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        out.push({
            id: id,
            scope: ((_c = (_b = tag.match(/\bdata-scope=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) === null || _c === void 0 ? void 0 : _c.trim()) || "",
            parent: ((_d = tag.match(/\bdata-parent-screen=["']([^"']+)["']/i)) === null || _d === void 0 ? void 0 : _d[1]) || "",
        });
    }
    return out;
}
/**
 * 修复按钮绑定：仅当旧 id 不存在、且能唯一对上「同名标题」时才改。
 * 禁止把 pm-表单-oevn 改成另一页的 pm-表单-fw6e，也禁止按「编辑」两字误绑到「编辑排产计划」。
 */
function repairMissingBoundSurfaceTargets(html) {
    var out = String(html || "");
    if (!out)
        return out;
    var existingIds = new Set();
    var idRe = /id=["']([^"']+)["']/gi;
    var im;
    while ((im = idRe.exec(out))) {
        if (isStandaloneHtmlIdAttr(out, im.index))
            existingIds.add(im[1]);
    }
    var surfaces = collectSurfaceMeta(out);
    var resolve = function (rawId, hostId) {
        var id = String(rawId || "").trim();
        if (!id)
            return null;
        if (existingIds.has(id))
            return id;
        var title = stripPmSurfaceTitle(id);
        var prefix = id.replace(/-[a-z0-9]{4}$/i, "");
        var generic = GENERIC_SURFACE_TITLES.has(title);
        var sameTitle = function (s) {
            return Boolean(title) &&
                (s.scope === title ||
                    s.id === prefix ||
                    stableScopeId(s.scope) === stableScopeId(title) ||
                    stableScopeId(s.scope) === id);
        };
        if (generic) {
            if (!hostId)
                return null;
            var hits = surfaces.filter(function (s) { return sameTitle(s) && (!s.parent || s.parent === hostId); });
            return hits.length === 1 ? hits[0].id : null;
        }
        var titled = surfaces.filter(sameTitle);
        if (titled.length === 1)
            return titled[0].id;
        if (hostId) {
            var owned = titled.filter(function (s) { return !s.parent || s.parent === hostId; });
            if (owned.length === 1)
                return owned[0].id;
        }
        if (existingIds.has(prefix) && prefix !== id)
            return prefix;
        return null;
    };
    out = out.replace(/pmOpenBoundSurface\(['"]([^'"]+)['"]\)/g, function (full, target, offset) {
        var hostId = findEnclosingHostScreenId(out, offset);
        var next = resolve(target, hostId);
        if (!next || next === target)
            return full;
        if (hostId && !surfaceOwnedByHost(out, next, hostId))
            return full;
        return "pmOpenBoundSurface('".concat(next, "')");
    });
    return out;
}
var BUILDER_CSS = "\n/* pm-builder injected */\n/* \u672A\u6FC0\u6D3B\u6574\u9875\u9690\u85CF\uFF1B\u6FC0\u6D3B\u65F6\u515C\u5E95 display\uFF0C\u907F\u514D AI \u9057\u7559 .screen{display:none} \u628A active \u5C4F\u4E5F\u85CF\u6389 */\n.screen:not(.active){display:none!important;visibility:hidden!important;pointer-events:none!important}\n.screen.active:not([data-pm-builder=\"1\"]){visibility:visible!important;pointer-events:auto!important}\n.screen.active[data-pm-builder=\"1\"]{visibility:visible!important;pointer-events:auto!important}\n.screen[data-pm-builder=\"1\"]{padding:0 !important;margin:0 !important;max-width:none !important;background:transparent}\n.screen[data-pm-builder=\"1\"].active{\n  display:flex !important;\n  position:fixed !important;\n  inset:0 !important;\n  z-index:50 !important;\n  overflow:hidden !important;\n  padding:0 !important;\n  margin:0 !important;\n  max-width:none !important;\n  width:100% !important;\n  height:100% !important;\n  box-sizing:border-box !important;\n  background:#f0f2f5 !important;\n}\n.pm-page-shell{display:flex;width:100%;height:100%;min-height:100%;align-items:stretch}\n.pm-page-sider{\n  width:200px;flex-shrink:0;background:#001529;color:rgba(255,255,255,.65);\n  box-sizing:border-box;border-right:1px solid rgba(255,255,255,.08);\n  overflow:auto;padding:12px 0;\n}\n.pm-menu{display:flex;flex-direction:column;gap:2px;padding:0 8px}\n.pm-menu-group{display:flex;flex-direction:column;gap:2px;margin-bottom:4px}\n.pm-menu-item{\n  padding:10px 12px;border-radius:4px;font-size:13px;line-height:1.4;\n  color:rgba(255,255,255,.75);cursor:default;user-select:none;\n}\n.pm-menu-item.is-l1{color:rgba(255,255,255,.95);font-weight:600}\n.pm-menu-item.is-l2{padding-left:24px;color:rgba(255,255,255,.65);font-weight:400}\n.pm-menu-item.is-orphan{opacity:.7}\n.pm-menu-sub{display:flex;flex-direction:column;gap:2px}\n.pm-page-main{\n  flex:1;min-width:0;overflow-x:hidden;overflow-y:auto;padding:24px;background:#f0f2f5;box-sizing:border-box;\n}\n/* AI \u8BE6\u60C5/\u8868\u5355\u9875\uFF08\u65E0\u624B\u62D6\u58F3\uFF09\uFF1A\u5361\u7247\u4E0E\u5B57\u6BB5\u7F51\u683C\u5BF9\u9F50\u624B\u62D6 */\n.screen:not([data-pm-builder]) .pm-form-page.pm-block,\n.screen:not([data-pm-builder]) .pm-block[data-pm-block-type=\"detail\"].pm-form-page{\n  background:#fff;border-radius:8px;box-shadow:0 1px 2px rgba(0,0,0,.06);padding:0;margin:0 0 16px;box-sizing:border-box;max-width:100%;\n}\n.pm-form-page .pm-detail-section{margin:0 0 20px}\n.pm-form-page .pm-detail-section > h4{margin:0 0 12px;font-size:14px;font-weight:600;color:#333}\n.pm-form-page .form-grid,\n.pm-block[data-pm-block-type=\"detail\"] .form-grid{\n  display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 16px;align-items:start;max-width:100%;box-sizing:border-box;\n}\n.pm-form-page .form-item,\n.pm-block[data-pm-block-type=\"detail\"] .form-item{\n  display:flex!important;flex-direction:column!important;gap:6px!important;min-width:0!important;box-sizing:border-box!important;\n}\n.pm-form-page .form-item > label,\n.pm-block[data-pm-block-type=\"detail\"] .form-item > label{font-size:13px;color:#666;margin:0}\n.pm-form-page .form-item input,\n.pm-form-page .form-item select,\n.pm-form-page .form-item textarea,\n.pm-block[data-pm-block-type=\"detail\"] .form-item input,\n.pm-block[data-pm-block-type=\"detail\"] .form-item select,\n.pm-block[data-pm-block-type=\"detail\"] .form-item textarea{\n  width:100%!important;max-width:100%!important;box-sizing:border-box!important;padding:6px 10px;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;\n}\n.modal.pm-detail:not([data-pm-builder]){\n  display:none;flex-direction:column;min-width:360px;width:min(720px,94vw);max-width:92vw;max-height:80vh;\n  background:#fff;border-radius:8px;overflow:hidden;box-sizing:border-box;\n  position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1001;\n}\n.modal.pm-detail:not([data-pm-builder]).show{display:flex!important}\n/* \u64CD\u4F5C\u9879\u540C\u4E00\u884C\u6392\u5217\uFF0C\u653E\u4E0D\u4E0B\u81EA\u52A8\u6362\u884C\uFF08\u7981\u6B62\u6574\u884C\u6A2A\u6ED1\uFF09 */\n.pm-action-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center;max-width:100%;overflow-x:hidden;box-sizing:border-box}\n.pm-action-bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center;max-width:100%;overflow-x:hidden;box-sizing:border-box}\n.pm-action-row > .btn,.pm-action-bar > .btn{flex:0 0 auto}\n/* \u624B\u5EFA\u5F39\u7A97\uFF1A\u4E2D\u95F4\u5185\u5BB9\uFF0C\u53F3\u4E0B\u89D2\u64CD\u4F5C */\n.modal[data-pm-builder=\"1\"]{\n  display:none;flex-direction:column;min-width:360px;width:480px;max-width:92vw;max-height:80vh;\n  background:#fff;border-radius:8px;overflow:hidden;box-sizing:border-box;\n  position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1001;\n}\n.modal-overlay:has(+ .modal[data-pm-builder=\"1\"]){display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1000}\n.modal-overlay:has(+ .modal[data-pm-builder=\"1\"]).show{display:block}\n.modal[data-pm-builder=\"1\"].show{display:flex !important}\n.modal[data-pm-builder=\"1\"] .modal-header{\n  flex-shrink:0;padding:16px 20px;border-bottom:1px solid #f0f0f0;\n  display:flex;justify-content:space-between;align-items:center;\n}\n.modal[data-pm-builder=\"1\"] .modal-header h3{margin:0;font-size:16px;font-weight:600}\n.modal[data-pm-builder=\"1\"] .modal-close{cursor:pointer;font-size:20px;line-height:1;color:#999}\n.modal[data-pm-builder=\"1\"] .modal-body{\n  flex:1;min-height:80px;overflow:auto;padding:24px 20px;font-size:14px;color:#333;line-height:1.7;\n}\n.modal[data-pm-builder=\"1\"] .modal-footer{\n  flex-shrink:0;display:flex;justify-content:flex-end;align-items:center;gap:8px;\n  padding:12px 20px;border-top:1px solid #f0f0f0;background:#fff;\n}\n.modal[data-pm-builder=\"1\"] .modal-hint{margin:0 0 14px;color:#666;font-size:13px;line-height:1.6}\n.modal[data-pm-builder=\"1\"] .modal-form{display:flex;flex-direction:column;gap:14px}\n.modal[data-pm-builder=\"1\"] .modal-form-item{display:flex;flex-direction:column;gap:6px}\n.modal[data-pm-builder=\"1\"] .modal-form-item label{font-size:13px;color:#666}\n.modal[data-pm-builder=\"1\"] .modal-form-item input,\n.modal[data-pm-builder=\"1\"] .modal-form-item select{\n  padding:8px 10px;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;\n}\n.modal[data-pm-builder=\"1\"] .modal-form-item.is-disabled label{color:#bbb}\n.modal[data-pm-builder=\"1\"] .modal-form-item.is-disabled input,\n.modal[data-pm-builder=\"1\"] .modal-form-item.is-disabled select{\n  background:#f5f5f5;color:#bbb;border-color:#e8e8e8;cursor:not-allowed;\n}\n/* \u9644\u4EF6\u300C+\u300D\u4E0A\u4F20\u683C\uFF1AWeb \u6574\u9875\u8868\u5355 / \u5F39\u7A97 / \u8BE6\u60C5\u5171\u7528\uFF08\u52FF\u53EA\u6302\u5728 modal \u4E0B\uFF09 */\n.pm-upload-square{\n  width:88px;height:88px;box-sizing:border-box;\n  display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;\n  border:1px dashed #d9d9d9;border-radius:6px;background:#fafafa;color:#999;cursor:default;user-select:none;\n  vertical-align:top;\n}\n.pm-upload-plus{\n  display:block;font-size:28px;line-height:1;font-weight:300;color:#bfbfbf;\n  margin:0;padding:0;text-align:center;\n}\n.pm-upload-hint{display:block;font-size:12px;line-height:1.2;color:#999;text-align:center}\n.pm-form-page .pm-detail-control:has(.pm-upload-square){\n  display:flex;align-items:flex-start;\n}\n.modal[data-pm-builder=\"1\"] .pm-form-daterange,\n.modal.pm-detail .pm-form-daterange{\n  display:flex;align-items:center;gap:8px;flex-wrap:wrap;\n}\n.modal[data-pm-builder=\"1\"] .pm-form-daterange input[type=\"date\"],\n.modal.pm-detail .pm-form-daterange input[type=\"date\"]{flex:1;min-width:120px}\n.modal[data-pm-builder=\"1\"] .pm-form-daterange .pm-daterange-sep,\n.modal.pm-detail .pm-form-daterange .pm-daterange-sep{color:#999;font-size:13px;flex:0 0 auto}\n.modal[data-pm-builder=\"1\"] .btn{padding:6px 16px;border-radius:4px;font-size:13px;cursor:pointer;border:1px solid #d9d9d9;background:#fff}\n.modal[data-pm-builder=\"1\"] .btn-primary{background:#1677ff;border-color:#1677ff;color:#fff}\n\n/* \u8BE6\u60C5\u9762\u677F\uFF08\u590D\u7528 modal \u58F3 + \u7F51\u683C\u5B57\u6BB5\uFF09 */\n.modal.pm-detail[data-pm-builder=\"1\"]{width:min(720px,94vw);min-width:320px}\n.modal.pm-detail .pm-detail-form{display:grid;grid-template-columns:repeat(var(--pm-detail-cols,2),minmax(0,1fr));gap:14px 16px}\n.modal.pm-detail .pm-detail-item{display:flex;flex-direction:column;gap:6px;min-width:0}\n.modal.pm-detail .pm-detail-control{width:100%;min-width:0}\n.modal.pm-detail .pm-detail-item label{font-size:13px;color:#666}\n.modal.pm-detail .pm-detail-item input,\n.modal.pm-detail .pm-detail-item select{\n  padding:8px 10px;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;width:100%;box-sizing:border-box;\n}\n.modal.pm-detail .pm-detail-item .pm-radio-group,\n.modal[data-pm-builder=\"1\"] .pm-radio-group,\n.pm-form-page .pm-radio-group{\n  display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;min-height:32px;\n}\n.modal.pm-detail .pm-detail-item .pm-radio-option,\n.modal[data-pm-builder=\"1\"] .pm-radio-option,\n.pm-form-page .pm-radio-option{\n  display:inline-flex;align-items:center;gap:6px;margin:0;font-size:13px;color:#333;cursor:pointer;user-select:none;\n}\n.modal.pm-detail .pm-detail-item .pm-radio-option input,\n.modal[data-pm-builder=\"1\"] .pm-radio-option input,\n.pm-form-page .pm-radio-option input{\n  width:auto;margin:0;padding:0;accent-color:#1677ff;cursor:pointer;\n}\n.modal.pm-detail .pm-detail-item[data-pm-control=\"radio\"],\n.pm-form-page .pm-detail-item[data-pm-control=\"radio\"]{align-items:flex-start}\n.modal.pm-detail .pm-detail-item[data-pm-control=\"radio\"] label:not(.pm-radio-option),\n.pm-form-page .pm-detail-item[data-pm-control=\"radio\"] > label{padding-top:6px}\n.modal.pm-detail .pm-detail-item.is-disabled label{color:#bbb}\n.modal.pm-detail .pm-detail-item.is-disabled input{background:#f5f5f5;color:#999;border-color:#e8e8e8;cursor:not-allowed}\n.modal.pm-detail .pm-detail-sections{display:flex;flex-direction:column;gap:20px}\n.modal.pm-detail .pm-detail-section{margin:0}\n.modal.pm-detail .pm-detail-section-title{\n  margin:0 0 12px;padding:0 0 8px;font-size:14px;font-weight:600;color:#111;\n  border-bottom:1px solid #f0f0f0;\n}\n\n/* \u8868\u5355\u5185\u5217\u8868\uFF1A\u5F39\u7A97\u4E0E\u6574\u9875\u5171\u7528\u6D45\u84DD\u8868\u5934\u8868\u683C */\n.modal.pm-detail .pm-detail-list,\n.pm-form-page .pm-detail-list{margin-top:4px;padding:0;border:none;border-radius:0;background:transparent}\n.modal.pm-detail .pm-detail-list-toolbar,\n.pm-form-page .pm-detail-list-toolbar{\n  display:flex;align-items:center;justify-content:flex-start;gap:10px;\n  margin:0 0 10px;flex-wrap:wrap;\n}\n.modal.pm-detail .pm-detail-list-title,\n.pm-form-page .pm-detail-list-title{font-size:13px;font-weight:600;color:#333;margin-right:4px}\n.modal.pm-detail .pm-detail-section .pm-detail-list-toolbar,\n.pm-form-page .pm-detail-section .pm-detail-list-toolbar{margin-top:2px}\n.modal.pm-detail .pm-detail-list-toolbar-actions,\n.pm-form-page .pm-detail-list-toolbar-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.modal.pm-detail .pm-detail-list .btn,\n.pm-form-page .pm-detail-list .btn{\n  padding:5px 14px;font-size:13px;border-radius:6px;height:auto;line-height:1.4;\n}\n.modal.pm-detail .pm-detail-list .btn-primary,\n.pm-form-page .pm-detail-list .btn-primary{\n  background:#1677ff;border-color:#1677ff;color:#fff;\n}\n.modal.pm-detail .pm-detail-list .btn-link,\n.pm-form-page .pm-detail-list .btn-link{\n  background:transparent;border:none;color:#1677ff;cursor:pointer;margin-right:8px;padding:0;font-size:13px;\n}\n.modal.pm-detail .pm-detail-list .pm-list-cell-pick,\n.pm-form-page .pm-detail-list .pm-list-cell-pick{\n  appearance:none;background:transparent;border:none;padding:0;margin:0;\n  color:#1677ff;font-size:13px;line-height:1.4;cursor:default;\n}\n.modal.pm-detail .pm-detail-list .data-table,\n.pm-form-page .pm-detail-list .data-table{\n  width:100%;border-collapse:collapse;background:#fff;border:1px solid #e8e8e8;\n}\n.modal.pm-detail .pm-detail-list .data-table th,\n.modal.pm-detail .pm-detail-list .data-table td,\n.pm-form-page .pm-detail-list .data-table th,\n.pm-form-page .pm-detail-list .data-table td{\n  padding:10px 12px;border:1px solid #e8e8e8;text-align:left;font-size:13px;white-space:nowrap;\n}\n.modal.pm-detail .pm-detail-list .data-table th,\n.pm-form-page .pm-detail-list .data-table th{\n  background:#e6f4ff;color:rgba(0,0,0,.75);font-weight:600;\n}\n.modal.pm-detail .pm-detail-list .pm-detail-list-empty td,\n.pm-form-page .pm-detail-list .pm-detail-list-empty td{\n  text-align:center;color:rgba(0,0,0,.25);padding:36px 12px;font-size:13px;\n  white-space:normal;\n}\n.modal.pm-detail .pm-detail-list .pm-list-cell-input,\n.modal.pm-detail .pm-detail-list .pm-list-cell-select,\n.pm-form-page .pm-detail-list .pm-list-cell-input,\n.pm-form-page .pm-detail-list .pm-list-cell-select{\n  width:100%;min-width:88px;box-sizing:border-box;padding:4px 8px;height:28px;\n  border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;color:#333;\n}\n.modal.pm-detail .pm-detail-list .pm-list-cell-select,\n.pm-form-page .pm-detail-list .pm-list-cell-select{\n  appearance:none;-webkit-appearance:none;padding-right:22px;\n  background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\");\n  background-repeat:no-repeat;background-position:right 8px center;\n}\n\n/* \u8868\u5355\u6574\u9875\uFF1A\u5BF9\u9F50\u4E2D\u540E\u53F0\u53C2\u8003\u56FE\uFF08\u5206\u533A\u6807\u9898 + \u4E09\u5217\u6A2A\u6392\u5B57\u6BB5 + \u5217\u8868\u7A7A\u6001\uFF09 */\n.pm-form-page{\n  padding:0;overflow:hidden;max-width:none;margin:0;\n  background:#fff;border:none;border-radius:0;\n  box-shadow:none;\n}\n.pm-form-page-head{\n  padding:16px 24px 12px;border-bottom:none;background:#fff;\n}\n.pm-form-page-head h3{margin:0;font-size:16px;font-weight:600;color:#1f1f1f;letter-spacing:.01em}\n.pm-form-page-body{padding:8px 24px 20px;background:#fff}\n.pm-form-page-footer{\n  display:flex;justify-content:flex-end;align-items:center;gap:10px;\n  padding:12px 24px 16px;border-top:1px solid #f0f0f0;background:#fff;\n  position:sticky;bottom:0;z-index:2;\n}\n/* \u5173\u95ED\u7D27\u6328\u4FDD\u5B58\u5DE6\u4FA7\uFF08\u53F3\u4E0B\u89D2\u6210\u7EC4\uFF09\uFF1B\u6309\u94AE\u6587\u5B57\u5F3A\u5236\u53EF\u89C1 */\n.pm-form-page-footer .btn{\n  color:rgba(0,0,0,.88)!important;background:#fff!important;border:1px solid #d9d9d9!important;\n  font-size:14px!important;line-height:1.4!important;min-width:64px;padding:6px 16px!important;\n}\n.pm-form-page-footer .btn-primary{\n  color:#fff!important;background:#1677ff!important;border-color:#1677ff!important;\n}\n.pm-form-page .pm-detail-sections{display:flex;flex-direction:column;gap:28px}\n.pm-form-page .pm-detail-section{margin:0}\n.pm-form-page .pm-detail-section-title{\n  margin:0 0 14px;padding:0;font-size:15px;font-weight:700;color:#1f1f1f;\n  border:none;line-height:1.4;\n}\n.pm-form-page .pm-detail-section-ft,\n.modal.pm-detail .pm-detail-section-ft{\n  display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;\n  margin-top:12px;padding-top:4px;\n}\n.pm-form-page .pm-detail-form{\n  display:grid;grid-template-columns:repeat(var(--pm-detail-cols,3),minmax(0,1fr));\n  gap:14px 28px;align-items:start;\n}\n.pm-form-page .pm-detail-item{\n  display:flex;flex-direction:row;align-items:center;gap:10px;min-width:0;\n}\n.pm-form-page .pm-detail-item[data-pm-control=\"attachment\"],\n.pm-form-page .pm-detail-item[data-pm-control=\"daterange\"],\n.pm-form-page .pm-detail-item[data-pm-control=\"radio\"]{align-items:flex-start}\n.pm-form-page .pm-detail-item[data-pm-control=\"attachment\"] label,\n.pm-form-page .pm-detail-item[data-pm-control=\"daterange\"] label,\n.pm-form-page .pm-detail-item[data-pm-control=\"radio\"] > label{padding-top:8px}\n.pm-form-page .pm-detail-item label{\n  flex:0 0 88px;width:88px;max-width:40%;margin:0;\n  font-size:13px;color:rgba(0,0,0,.65);text-align:right;line-height:1.4;\n  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\n}\n.pm-form-page .pm-detail-control{flex:1;min-width:0}\n.pm-form-page .pm-detail-item input,\n.pm-form-page .pm-detail-item select{\n  display:block;width:100%;box-sizing:border-box;height:32px;\n  padding:4px 11px;border:1px solid #d9d9d9;border-radius:6px;font-size:13px;\n  background:#fff;color:rgba(0,0,0,.88);outline:none;\n}\n.pm-form-page .pm-detail-item select{\n  appearance:none;-webkit-appearance:none;\n  background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\");\n  background-repeat:no-repeat;background-position:right 10px center;padding-right:28px;\n}\n.pm-form-page .pm-detail-item.is-disabled label{color:#bbb}\n.pm-form-page .pm-detail-item.is-disabled input{\n  background:#f5f5f5;color:#999;border-color:#e8e8e8;cursor:not-allowed;\n}\n.pm-form-page .pm-form-daterange{display:flex;align-items:center;gap:6px;width:100%}\n.pm-form-page .pm-form-daterange input[type=\"date\"]{flex:1;min-width:0}\n.pm-page-main:has(.pm-form-page){padding:16px 20px 24px;background:#f5f6f8}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page{\n  max-width:none;margin:0;border:none;border-radius:0;box-shadow:none;background:transparent;\n}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page-head{display:none}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page-body{padding:4px 0 12px;background:transparent}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page-footer{\n  position:sticky;bottom:0;padding:12px;border-top:1px solid #eee;background:#fff;border-radius:0;\n}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page .pm-detail-form{grid-template-columns:1fr}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page .pm-detail-item{flex-direction:column;align-items:stretch;gap:6px}\n.screen[data-pm-platform=\"mobile\"] .pm-form-page .pm-detail-item label{\n  width:auto;max-width:none;text-align:left;flex:none;\n}\n.screen[data-pm-platform=\"mobile\"] .modal.pm-detail[data-pm-builder=\"1\"]{\n  position:fixed;inset:0;width:100% !important;max-width:100% !important;min-width:0;max-height:100%;border-radius:0;z-index:80;\n}\n.screen[data-pm-platform=\"mobile\"] .modal.pm-detail .pm-detail-form{grid-template-columns:1fr}\n\n/* \u79FB\u52A8\u7AEF\u5E95\u5C42\u58F3\uFF1A\u9884\u89C8\u5E27\u5DF2\u662F\u624B\u673A\u5BBD\u65F6\u94FA\u6EE1\uFF1B\u52FF\u518D\u5957\u4E00\u5C42\u300C\u684C\u4E0A\u624B\u673A\u300D\u7559\u767D */\n.screen[data-pm-builder=\"1\"][data-pm-platform=\"mobile\"].active{\n  display:flex !important;flex-direction:column;background:#f5f5f7 !important;\n  align-items:stretch;justify-content:stretch;padding:0 !important;\n}\n.pm-mobile-shell{\n  width:100%;max-width:100%;height:100%;max-height:100%;flex:1;min-height:0;\n  display:flex;flex-direction:column;background:#f5f5f7;border-radius:0;overflow:hidden;\n  box-shadow:none;border:0;box-sizing:border-box;\n}\n.pm-mobile-status{\n  flex-shrink:0;display:flex;justify-content:space-between;padding:8px 18px 4px;font-size:11px;color:#111;font-weight:600;\n  background:#fff;\n}\n.pm-mobile-topbar{\n  flex-shrink:0;display:grid;grid-template-columns:44px 1fr 44px;align-items:center;\n  min-height:44px;padding:0 8px;background:#fff;border-bottom:1px solid #eee;\n  font-size:16px;font-weight:600;color:#111;box-sizing:border-box;\n}\n.pm-mobile-back,.pm-mobile-back-slot,.pm-mobile-topbar-trail{\n  display:flex;align-items:center;justify-content:center;width:44px;height:44px;box-sizing:border-box;\n}\n.pm-mobile-back{\n  color:#111;cursor:default;user-select:none;border-radius:8px;\n}\n.pm-mobile-back svg{display:block}\n.pm-mobile-title{\n  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;\n  text-align:center;justify-self:stretch;cursor:default;user-select:none;\n  padding:4px 6px;border-radius:6px;box-sizing:border-box;\n}\n.pm-mobile-title.pm-block{min-width:0}\n.pm-mobile-main{\n  flex:1;min-height:0;overflow:auto;padding:12px;box-sizing:border-box;background:#f5f5f7;\n}\n.pm-mobile-tabbar{\n  flex-shrink:0;display:flex;border-top:1px solid #e8e8e8;background:#fff;min-height:52px;\n}\n.pm-mobile-tabbar .pm-tab-item,\n.pm-mobile-tabbar > span{\n  flex:1;display:flex;align-items:center;justify-content:center;font-size:12px;color:#888;padding:8px 4px;\n  box-sizing:border-box;cursor:default;user-select:none;min-width:0;\n  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\n}\n.pm-mobile-tabbar .pm-tab-item.is-active,\n.pm-mobile-tabbar > span.is-active{color:#1677ff;font-weight:600}\n.screen[data-pm-platform=\"mobile\"] .pm-block.card{margin-bottom:10px;padding:12px;border-radius:10px}\n.screen[data-pm-platform=\"mobile\"] .pm-action-row{gap:10px}\n.screen[data-pm-platform=\"mobile\"] .pm-block .btn,\n.screen[data-pm-platform=\"mobile\"] .pm-page-main .btn{min-height:36px;padding:8px 14px}\n.screen[data-pm-platform=\"mobile\"] .pm-block[data-pm-block-type=\"query\"] .filter-item{flex:1 1 100%}\n\nbody.pm-builder-mode .sidebar,\nbody.pm-builder-mode .sider,\nbody.pm-builder-mode .side-menu,\nbody.pm-builder-mode .layout-sider,\nbody.pm-builder-mode aside.ant-layout-sider,\nbody.pm-builder-mode .topbar,\nbody.pm-builder-mode .top-bar,\nbody.pm-builder-mode .app-header,\nbody.pm-builder-mode .layout-header,\nbody.pm-builder-mode .page-header,\nbody.pm-builder-mode .tabs,\nbody.pm-builder-mode nav.menu{\n  display:none !important;\n  visibility:hidden !important;\n}\n/*\n * \u7EC4\u4EF6\u6837\u5F0F\u517C\u5BB9\u7B56\u7565\uFF08\u91CD\u8981\uFF09\uFF1A\n * - \u624B\u62D6\u6807\u51C6\u58F3\uFF1A\u4EC5 [data-pm-builder=\"1\"] \u4E0B\u751F\u6548\n * - AI \u81EA\u5E26\u4FA7\u680F\u9876\u680F\uFF1A\u53EA\u7EA6\u675F .pm-block[data-pm-block-type=\u2026] \u7EC4\u4EF6\u5C9B\uFF0C\u7EDD\u4E0D\u6539 .app/.sidebar/.content/.btn \u7B49\u9875\u9762\u58F3\n * - \u672C\u6BB5 CSS \u653E\u5728\u72EC\u7ACB <style data-pm-builder-css>\uFF0C\u7981\u6B62\u62FC\u8FDB AI \u9875\u9762\u81EA\u5DF1\u7684 style\n * - AI \u7684 .screen{display} \u7531 neutralizeAiScreenDisplayRules \u5265\u79BB\uFF0C\u663E\u9690\u53EA\u8BA4\u672C\u6BB5\n */\n/*\n * \u5BBD\u5EA6\u7EA6\u675F\uFF08\u624B\u62D6 + AI \u7EC4\u4EF6\u5C9B\u5171\u7528\uFF0C\u5FC5\u987B\u9075\u5B88\uFF09\uFF1A\n * - \u4EC5\u5217\u8868\u53EF\u5DE6\u53F3\u6ED1\u52A8\u67E5\u770B\n * - \u67E5\u8BE2\u6761\u4EF6\u3001\u64CD\u4F5C\u6309\u94AE\uFF1A\u56FA\u5B9A\u5728\u5185\u5BB9\u5BBD\u5185\uFF0C\u653E\u4E0D\u4E0B\u6362\u884C\uFF0C\u7981\u6B62\u6A2A\u5411\u6EDA\u52A8\u6761\n */\n.screen .content,\n.screen .main-col,\n.screen .page-body,\n.screen .page-content,\n.pm-page-main,\n.pm-mobile-main{\n  overflow-x:hidden!important;max-width:100%;box-sizing:border-box;\n}\n/* \u7EC4\u4EF6\u5C9B\u9694\u79BB\uFF1A\u964D\u4F4E AI \u5168\u5C40 .card/.filter-grid \u5BF9\u5C9B\u5185\u5E03\u5C40\u7684\u7275\u8FDE */\n.pm-block[data-pm-block-type]{\n  position:relative;isolation:isolate;max-width:100%;box-sizing:border-box;\n}\n/* \u7ED3\u6784\u7834\u635F\u53CC\u4FDD\u9669\uFF1A\u7EDF\u8BA1/\u56FE\u8868\u5361\u82E5\u843D\u5230\u58F3\u5916\uFF08\u975E .screen \u5185\uFF09\uFF0C\u5F3A\u5236\u9690\u85CF */\n.app ~ .metric-card,\n.main ~ .metric-card,\n.content ~ .metric-card,\n.app ~ .chart-row,\n.main ~ .chart-row,\n.content ~ .chart-row,\n.app ~ .dash-foot,\n.main ~ .dash-foot,\nbody > .metric-card{\n  display:none!important;visibility:hidden!important;pointer-events:none!important;\n}\n/* \u67E5\u8BE2\u7EC4\u4EF6\u5C9B\uFF1A\u4E0A\u6807\u7B7E\u4E0B\u63A7\u4EF6 + \u7B5B\u9009\u9879\u4E0E\u67E5\u8BE2/\u91CD\u7F6E\u540C\u4E00\u884C\uFF08\u5BF9\u9F50\u5386\u53F2\u624B\u5EFA\u6837\u5F0F\uFF09 */\n.pm-block[data-pm-block-type=\"query\"]{\n  display:flex!important;flex-wrap:wrap!important;align-items:flex-end!important;gap:12px 16px!important;\n  box-sizing:border-box;max-width:100%;width:100%;overflow-x:hidden!important;\n  background:#fff;border-radius:6px;padding:16px;margin-bottom:12px;\n  box-shadow:0 1px 2px rgba(0,0,0,.06);\n}\n/* display:contents \u8BA9\u7B5B\u9009\u9879\u4E0E\u6309\u94AE\u540C\u5C5E\u4E00\u884C\u6D41\u5F0F\u5E03\u5C40 */\n.pm-block[data-pm-block-type=\"query\"] .filter-grid{\n  display:contents!important;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-item,\n.pm-block[data-pm-block-type=\"query\"] .filter-item.span2,\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange{\n  display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-end!important;\n  gap:6px!important;min-width:160px!important;max-width:280px!important;width:200px!important;flex:0 1 200px!important;\n  box-sizing:border-box!important;margin:0!important;grid-column:auto!important;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange{\n  min-width:280px!important;max-width:420px!important;width:360px!important;flex:1 1 320px!important;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-item label,\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange > label{\n  width:auto!important;max-width:100%!important;flex:none!important;\n  text-align:left!important;font-size:13px!important;color:#595959!important;margin:0!important;padding:0!important;\n  white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;line-height:1.4!important;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-item input,\n.pm-block[data-pm-block-type=\"query\"] .filter-item select{\n  flex:none!important;width:100%!important;min-width:0!important;max-width:100%!important;\n  height:32px!important;padding:0 8px!important;border:1px solid #d9d9d9!important;border-radius:4px!important;\n  font-size:13px!important;background:#fff!important;box-sizing:border-box!important;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange .pm-daterange{\n  flex:none!important;display:flex!important;width:100%!important;min-width:0!important;max-width:100%!important;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange .pm-daterange-type{flex:0 0 auto;min-width:96px}\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange .pm-daterange-type select{min-width:96px}\n.pm-block[data-pm-block-type=\"query\"] .filter-item-daterange .pm-daterange-picker{\n  flex:1 1 auto!important;min-width:0!important;overflow:hidden;\n}\n.pm-block[data-pm-block-type=\"query\"] .filter-actions{\n  display:flex!important;flex-wrap:nowrap!important;gap:8px!important;\n  align-items:center!important;justify-content:flex-start!important;\n  margin:0!important;padding:0!important;max-width:100%!important;\n  flex:0 0 auto!important;height:32px!important;\n}\n@media (max-width:640px){\n  .pm-block[data-pm-block-type=\"query\"] .filter-item,\n  .pm-block[data-pm-block-type=\"query\"] .filter-item.span2,\n  .pm-block[data-pm-block-type=\"query\"] .filter-item-daterange{\n    width:100%!important;max-width:100%!important;flex:1 1 100%!important;\n  }\n}\n.pm-block .pm-required{color:#ff4d4f;margin-right:2px;font-weight:600}\n.pm-block .pm-col-help,.pm-form-page .pm-col-help,.pm-detail-list .pm-col-help{\n  display:inline-flex;align-items:center;justify-content:center;\n  width:14px;height:14px;margin-left:4px;border-radius:50%;\n  border:1px solid #bfbfbf;color:#8c8c8c;font-size:10px;font-weight:600;\n  line-height:1;cursor:help;position:relative;vertical-align:middle;\n  box-sizing:border-box;user-select:none;background:#fff;\n}\n.pm-block .pm-col-help:hover,.pm-block .pm-col-help:focus,\n.pm-form-page .pm-col-help:hover,.pm-form-page .pm-col-help:focus,\n.pm-detail-list .pm-col-help:hover,.pm-detail-list .pm-col-help:focus{\n  color:#1677ff;border-color:#1677ff;outline:none;\n}\n/* \u5217\u8868\u6A2A\u5411\u6EDA\u52A8\u4F1A\u88C1\u5207 ::after\uFF0C\u6539\u7531 body \u4E0A fixed \u6D6E\u5C42\u5C55\u793A */\n.pm-block .pm-col-help::after,.pm-form-page .pm-col-help::after,.pm-detail-list .pm-col-help::after{\n  content:none!important;display:none!important;\n}\n.pm-col-help-float{\n  position:fixed;left:0;top:0;z-index:10050;min-width:120px;max-width:260px;\n  padding:6px 10px;border-radius:6px;background:rgba(0,0,0,.82);color:#fff;\n  font-size:12px;font-weight:400;line-height:1.45;white-space:pre-wrap;text-align:left;\n  box-shadow:0 6px 18px rgba(0,0,0,.22);opacity:0;visibility:hidden;pointer-events:none;\n  transform:translateZ(0);transition:opacity .12s ease;\n}\n.pm-col-help-float.is-show{opacity:1;visibility:visible}\n.pm-block .pm-daterange{display:inline-flex;align-items:stretch;height:32px;border:1px solid #d9d9d9;border-radius:6px;background:#fff;overflow:hidden;box-sizing:border-box;max-width:100%}\n.pm-block .pm-daterange-type{flex:0 0 auto;display:flex;align-items:center;border-right:1px solid #d9d9d9;background:#fff;min-width:108px}\n.pm-block .pm-daterange-type select{appearance:none;-webkit-appearance:none;border:0;background:transparent url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\") no-repeat right 10px center;padding:0 26px 0 12px;height:100%;font-size:13px;color:rgba(0,0,0,.88);cursor:pointer;outline:none;min-width:108px}\n.pm-block .pm-daterange-picker{flex:1 1 auto;display:inline-flex;align-items:center;gap:8px;padding:0 12px;min-width:200px;color:rgba(0,0,0,.45);font-size:13px;white-space:nowrap}\n.pm-block .pm-daterange-icon{display:inline-flex;align-items:center;color:rgba(0,0,0,.45);flex:0 0 auto}\n.pm-block .pm-daterange-ph{color:rgba(0,0,0,.25)}\n.pm-block .pm-daterange-sep{color:rgba(0,0,0,.45);padding:0 2px}\n/* \u5361\u7247\uFF1A\u624B\u62D6\u58F3 + \u5E26 type \u7684\u7EC4\u4EF6\u5C9B */\n[data-pm-builder=\"1\"] .pm-block.card{background:#fff;border-radius:6px;padding:16px;margin-bottom:16px;box-shadow:0 1px 2px rgba(0,0,0,.06)}\n[data-pm-builder=\"1\"] .pm-block .card-title{font-size:15px;font-weight:600;margin-bottom:12px}\n.pm-block[data-pm-block-type=\"query\"].card,\n.pm-block[data-pm-block-type=\"table\"].card{background:#fff;border-radius:6px;padding:16px;margin-bottom:12px;box-shadow:0 1px 2px rgba(0,0,0,.06);box-sizing:border-box}\n/* \u65B0\u589E\u5F71\u54CD\u8303\u56F4\u7684\u7A7A\u767D\u5360\u4F4D\uFF08AI \u5171\u4EAB\u58F3\u5185\uFF09 */\n.pm-empty-scope{\n  background:#fff;border-radius:8px;padding:48px 24px;text-align:center;\n  border:1px dashed #d9d9d9;color:#8c8c8c;box-sizing:border-box;max-width:100%;\n}\n.pm-empty-scope-title{font-size:16px;font-weight:600;color:#262626;margin-bottom:8px}\n.pm-empty-scope-hint{font-size:13px;line-height:1.6}\n/* AI \u81EA\u7531\u53E3\u888B\uFF1A\u53EF\u8BC6\u522B\u3001\u9ED8\u8BA4\u4E0D\u53EF\u5220 */\n.pm-ai-free,[data-pm-ai=\"1\"]{position:relative;outline:1px dashed rgba(245,158,11,.45);outline-offset:2px;border-radius:4px;margin:12px 0}\n.pm-ai-free .pm-ai-chart,.pm-ai-chart{font-family:inherit}\n.pm-ai-free table{width:100%;border-collapse:collapse;font-size:13px}\n.pm-ai-free th,.pm-ai-free td{border:1px solid #e5e7eb;padding:6px 8px;text-align:left}\n.pm-ai-free th{background:#f8fafc;font-weight:600;color:#334155}\n.pm-ai-free::before,[data-pm-ai=\"1\"]::before{\n  content:attr(data-pm-ai-label);position:absolute;top:-9px;right:8px;z-index:2;\n  font-size:10px;line-height:1;padding:2px 6px;border-radius:4px;\n  background:#fff7ed;color:#c2410c;border:1px solid #fdba74;pointer-events:none\n}\n.pm-ai-free:not([data-pm-ai-label])::before,[data-pm-ai=\"1\"]:not([data-pm-ai-label])::before{content:\"AI\u751F\u6210\"}\n/* \u64CD\u4F5C\u884C\u7D27\u8D34\u4E0B\u65B9\u5217\u8868\uFF0C\u53BB\u6389\u8FC7\u5927\u7A7A\u9699 */\n.pm-action-row:has(> [data-pm-block-type=\"action\"]),\n.pm-block + .pm-action-row,\n[data-pm-builder=\"1\"] .pm-action-row{margin-bottom:8px!important}\n.pm-action-row + .pm-block[data-pm-block-type=\"table\"],\n.pm-action-row + .card.pm-block[data-pm-block-type=\"table\"]{margin-top:0!important}\n/* \u5217\u8868\u7EC4\u4EF6\u5C9B + \u8868\u5355\u5185\u5D4C\u8868\u683C\uFF1A\u5141\u8BB8\u6A2A\u5411\u6EDA\u52A8 */\n.pm-block[data-pm-block-type=\"table\"]{max-width:100%;overflow-x:auto!important;box-sizing:border-box}\n/* AI \u8BE6\u60C5\u9875\u5BBD\u8868\uFF1A\u7956\u5148\u5148\u9650\u5BBD\uFF0C\u6EDA\u52A8\u53D1\u751F\u5728 pm-table-scroll \u5185\uFF0C\u907F\u514D\u6574\u9875\u88AB\u6491\u7834 */\n.pm-block[data-pm-block-type=\"detail\"],\n.pm-block[data-pm-block-type=\"detail\"] .card,\n.screen:not([data-pm-builder]) .card{\n  max-width:100%;min-width:0;box-sizing:border-box;\n}\n.pm-block[data-pm-block-type=\"detail\"] .card,\n.screen:not([data-pm-builder]) .card{\n  background:#fff;border-radius:6px;padding:16px;margin-bottom:16px;\n  box-shadow:0 1px 2px rgba(0,0,0,.06);\n}\n.pm-block[data-pm-block-type=\"detail\"] .sub-title,\n.screen:not([data-pm-builder]) .card > .sub-title{\n  font-size:15px;font-weight:600;margin:0 0 12px;color:#1f1f1f;\n}\n.pm-block[data-pm-block-type=\"detail\"] .info-grid{\n  display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;\n  gap:12px 16px!important;max-width:100%;\n}\n@media (max-width:1100px){\n  .pm-block[data-pm-block-type=\"detail\"] .info-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}\n}\n.pm-block[data-pm-block-type=\"table\"] .pm-table-scroll,\n.pm-block[data-pm-block-type=\"detail\"] .pm-table-scroll,\n.pm-form-page .pm-table-scroll,\n.pm-detail-list .pm-table-scroll,\n.pm-detail-section .pm-table-scroll,\n.screen:not([data-pm-builder]) .card > .pm-table-scroll{\n  display:block!important;width:100%!important;max-width:100%!important;\n  overflow-x:auto!important;-webkit-overflow-scrolling:touch;box-sizing:border-box;\n}\n.pm-block[data-pm-block-type=\"table\"] .data-table,\n.pm-block[data-pm-block-type=\"detail\"] .pm-table-scroll .data-table,\n.pm-form-page .pm-table-scroll .data-table,\n.pm-detail-list .data-table,\n.pm-detail-section .pm-table-scroll .data-table,\n.screen:not([data-pm-builder]) .card > .pm-table-scroll .data-table{\n  width:max-content;min-width:100%;border-collapse:collapse;font-size:13px;table-layout:auto;border:1px solid #e8e8e8\n}\n.pm-block[data-pm-block-type=\"table\"] .data-table th,\n.pm-block[data-pm-block-type=\"detail\"] .pm-table-scroll .data-table th,\n.pm-form-page .pm-table-scroll .data-table th,\n.pm-detail-section .pm-table-scroll .data-table th,\n.screen:not([data-pm-builder]) .card > .pm-table-scroll .data-table th{\n  background:#e6f4ff;text-align:left;padding:10px 12px;font-weight:600;white-space:nowrap;border:1px solid #e8e8e8;color:rgba(0,0,0,.75)\n}\n.pm-block[data-pm-block-type=\"table\"] .data-table td,\n.pm-block[data-pm-block-type=\"detail\"] .pm-table-scroll .data-table td,\n.pm-form-page .pm-table-scroll .data-table td,\n.pm-detail-section .pm-table-scroll .data-table td,\n.screen:not([data-pm-builder]) .card > .pm-table-scroll .data-table td{\n  padding:10px 12px;border:1px solid #e8e8e8;white-space:nowrap\n}\n.pm-block[data-pm-block-type=\"detail\"] .summary-box,\n.screen:not([data-pm-builder]) .summary-box{\n  display:flex!important;flex-wrap:wrap!important;justify-content:flex-end;align-items:center;gap:20px 28px;\n  margin-top:12px;padding:12px 16px;background:#fafafa;border-radius:4px;max-width:100%;box-sizing:border-box;font-size:13px;\n}\n/* AI \u7EDF\u8BA1\u770B\u677F\u5E03\u5C40\u515C\u5E95\uFF08\u4E0D\u4F9D\u8D56\u6B8B\u7F3A HTML \u81EA\u5DF1\u7684 grid \u662F\u5426\u751F\u6548\uFF09 */\n.screen .metric-grid{\n  display:grid!important;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))!important;\n  gap:16px!important;margin-bottom:16px!important;max-width:100%;box-sizing:border-box;\n}\n.screen .metric-card{\n  background:#fff;border-radius:6px;padding:16px;box-sizing:border-box;min-width:0;\n}\n/* \u6B63\u5F0F\u7A3F\u5185\u540C\u4E00\u6307\u6807\u884C\u7684\u540E\u7EED\u5361\u7247\u5FC5\u987B\u53EF\u89C1\uFF1B\u5386\u53F2\u5168\u5C40 sibling \u89C4\u5219\u4E0D\u5F97\u8BEF\u4F24\u3002 */\n.screen .metrics-row > .metric-card{\n  display:block!important;visibility:visible!important;pointer-events:auto!important;\n}\n.screen .metric-card .m-label{color:#8c8c8c;font-size:13px}\n.screen .metric-card .m-value{font-size:22px;font-weight:600;margin:8px 0 6px;letter-spacing:-0.3px;word-break:break-all}\n.screen .chart-row{\n  display:grid!important;grid-template-columns:minmax(0,2fr) minmax(0,1fr)!important;\n  gap:16px!important;margin-bottom:16px!important;max-width:100%;\n}\n.screen .chart-row-eq{\n  display:grid!important;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))!important;\n  gap:16px!important;margin-bottom:16px!important;max-width:100%;\n}\n.screen .bar-chart{\n  display:flex!important;align-items:flex-end!important;gap:8px!important;\n  height:170px!important;padding:22px 4px 0!important;max-width:100%;box-sizing:border-box;\n}\n.screen .bar-col{\n  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0;\n}\n.screen .bar-col .bar{\n  width:100%;max-width:34px;background:#1677ff;border-radius:3px 3px 0 0;min-height:2px;\n}\n.screen .bar-col .b-label{font-size:11px;color:#8c8c8c;margin-top:6px;white-space:nowrap}\n.screen .donut-wrap{display:flex;align-items:center;gap:20px;flex-wrap:wrap}\n.screen .donut{\n  width:140px;height:140px;border-radius:50%;flex:0 0 auto;\n  background:conic-gradient(#1677ff 0 32%,#13c2c2 32% 42%,#2f54eb 42% 60%,#52c41a 60% 84%,#fa8c16 84% 90%,#f5222d 90% 94%,#8c8c8c 94% 100%);\n}\n.pm-block[data-pm-block-type=\"table\"] .data-table th.pm-col-select,\n.pm-block[data-pm-block-type=\"table\"] .data-table td.pm-col-select{\n  width:40px;min-width:40px;max-width:44px;padding:8px 10px;text-align:center;vertical-align:middle\n}\n.pm-block[data-pm-block-type=\"table\"] .data-table .pm-col-select input[type=\"checkbox\"]{\n  width:14px;height:14px;margin:0;vertical-align:middle;accent-color:#1677ff;pointer-events:none\n}\n/* \u6309\u94AE\uFF1A\u53EA\u6539\u7EC4\u4EF6\u5C9B / \u624B\u62D6\u58F3\uFF08\u542B\u8868\u5355\u5E95\u680F\uFF0C\u5BF9\u9F50\u624B\u62D6\uFF09 */\n[data-pm-builder=\"1\"] .pm-block .btn,\n[data-pm-builder=\"1\"] .pm-block.btn,\n[data-pm-builder=\"1\"] .pm-action-row .btn,\n.pm-block[data-pm-block-type=\"action\"].btn,\n.pm-block[data-pm-block-type=\"query\"] .btn,\n.pm-block[data-pm-block-type=\"table\"] .btn,\n.pm-block[data-pm-block-type=\"detail\"] .btn,\n.pm-form-page .btn{padding:6px 16px;border-radius:4px;font-size:13px;cursor:pointer;border:1px solid #d9d9d9;background:#fff;line-height:1.4;box-sizing:border-box}\n[data-pm-builder=\"1\"] .btn-primary,\n.pm-block[data-pm-block-type=\"action\"].btn-primary,\n.pm-block[data-pm-block-type=\"query\"] .btn-primary,\n.pm-block[data-pm-block-type=\"detail\"] .btn-primary,\n.pm-form-page .btn-primary{background:#1677ff;border-color:#1677ff;color:#fff}\n[data-pm-builder=\"1\"] .btn-link,\n.pm-block[data-pm-block-type=\"table\"] .btn-link{background:transparent;border:none;color:#1677ff;cursor:pointer;margin-right:8px}\n[data-pm-builder=\"1\"] .pm-action-row,\n.pm-block + .pm-action-row,\n.pm-action-row:has(> [data-pm-block-type=\"action\"]),\n.pm-block[data-pm-block-type=\"action\"]{\n  max-width:100%;box-sizing:border-box;\n}\n[data-pm-builder=\"1\"] .pm-action-row,\n.pm-block + .pm-action-row,\n.pm-action-row:has(> [data-pm-block-type=\"action\"]){\n  display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center;\n  overflow-x:hidden!important;\n}\n/* \u6253\u6807\u8BB0\uFF1A\u5C0F\u7EC4\u4EF6\u5916\u7EA2\u6846\uFF08\u6301\u4E45\u5199\u5728 data-pm-mark\uFF09 */\n[data-pm-mark=\"1\"]{outline:2px solid #e11d48 !important;outline-offset:3px !important;box-shadow:0 0 0 1px rgba(225,29,72,.2) !important;position:relative}\nhtml.pm-mark-mode .pm-mark-hover{outline:2px dashed rgba(225,29,72,.55) !important;outline-offset:3px !important}\n".concat(scopeBuilderWeui_1.WEUI_BUILDER_CSS, "\n");
function escapeRegExp(s) {
    return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripMarkAttrsOnElement(el) {
    el.removeAttribute("data-pm-dynamic-marks");
    el.querySelectorAll("[data-pm-dynamic-marks]").forEach(function (node) { return node.removeAttribute("data-pm-dynamic-marks"); });
    el.removeAttribute("data-pm-mark");
    el.removeAttribute("data-pm-mark-id");
    el.querySelectorAll("[data-pm-mark], [data-pm-mark-id]").forEach(function (node) {
        node.removeAttribute("data-pm-mark");
        node.removeAttribute("data-pm-mark-id");
    });
}
function elementHasMarks(el) {
    return (el.hasAttribute("data-pm-dynamic-marks") ||
        !!el.querySelector("[data-pm-dynamic-marks]") ||
        el.hasAttribute("data-pm-mark") ||
        el.hasAttribute("data-pm-mark-id") ||
        !!el.querySelector("[data-pm-mark], [data-pm-mark-id]"));
}
/**
 * 去掉打标记属性。
 * - 不传 surfaceId：整份原型全清（兼容旧调用）
 * - 传 surfaceId：只清该屏/弹窗/抽屉，以及挂在它下面的内嵌页（data-pm-embedded）
 */
function clearPrototypeBlockMarks(html, opts) {
    var src = String(html || "");
    var surfaceId = String((opts === null || opts === void 0 ? void 0 : opts.surfaceId) || "").trim();
    if (!surfaceId) {
        return src
            .replace(/\s*data-pm-dynamic-marks=["'][^"']*["']/gi, "")
            .replace(/\s*data-pm-mark=["'][^"']*["']/gi, "")
            .replace(/\s*data-pm-mark-id=["'][^"']*["']/gi, "");
    }
    if (!src.trim() || typeof DOMParser === "undefined")
        return src;
    var doc = new DOMParser().parseFromString(src, "text/html");
    var roots = [];
    var primary = doc.getElementById(surfaceId);
    if (primary)
        roots.push(primary);
    // 快捷链接等内嵌页：不占影响范围，但标记写在独立 section/modal 上
    doc.querySelectorAll("[data-pm-embedded='1']").forEach(function (el) {
        if (el.getAttribute("data-parent-screen") === surfaceId) {
            roots.push(el);
        }
    });
    if (!roots.length)
        return src;
    var toClear = roots.filter(elementHasMarks);
    if (!toClear.length)
        return src;
    for (var _i = 0, toClear_1 = toClear; _i < toClear_1.length; _i++) {
        var root = toClear_1[_i];
        stripMarkAttrsOnElement(root);
    }
    var out = doc.documentElement.outerHTML;
    if (/<!DOCTYPE/i.test(src)) {
        return "<!DOCTYPE html>\n".concat(out);
    }
    return out;
}
function elementChildren(el) {
    return Array.from(el.children).filter(function (n) {
        var tag = n.tagName;
        return tag !== "SCRIPT" && tag !== "STYLE" && tag !== "LINK";
    });
}
function indexPathFromAncestor(root, target) {
    var segments = [];
    var cur = target;
    while (cur && cur !== root) {
        var parent_2 = cur.parentElement;
        if (!parent_2)
            return null;
        var kids = elementChildren(parent_2);
        var idx = kids.indexOf(cur);
        if (idx < 0)
            return null;
        segments.unshift(idx);
        cur = parent_2;
    }
    if (cur !== root)
        return null;
    return segments.join("/");
}
function elementByIndexPath(root, indexPath) {
    var path = String(indexPath || "")
        .split("/")
        .map(function (x) { return Number(x); })
        .filter(function (n) { return Number.isFinite(n) && n >= 0; });
    if (!path.length)
        return root;
    var el = root;
    for (var _i = 0, path_1 = path; _i < path_1.length; _i++) {
        var idx = path_1[_i];
        if (!el)
            return null;
        var kids = elementChildren(el);
        if (!kids[idx])
            return null;
        el = kids[idx];
    }
    return el;
}
/** 从原型 HTML 抽出全部打标记位置（供改组件重编译后迁移） */
function extractPrototypeMarks(html) {
    var src = String(html || "");
    if (!src.trim() || typeof DOMParser === "undefined")
        return [];
    var doc = new DOMParser().parseFromString(src, "text/html");
    var body = doc.body;
    if (!body)
        return [];
    var out = [];
    body.querySelectorAll("[data-pm-mark='1']").forEach(function (el) {
        var block = el.closest("[data-pm-block-id]");
        var root = block || body;
        var relativePath = indexPathFromAncestor(root, el);
        if (!relativePath && el !== root)
            return;
        out.push({
            blockId: (block === null || block === void 0 ? void 0 : block.getAttribute("data-pm-block-id")) || null,
            relativePath: relativePath || "",
            markId: el.getAttribute("data-pm-mark-id") || "",
            tagName: el.tagName.toLowerCase(),
        });
    });
    return out;
}
/** 把抽出的标记写回 HTML（按 blockId + 相对路径尽量还原） */
function applyPrototypeMarks(html, marks) {
    var src = String(html || "");
    if (!marks.length || !src.trim() || typeof DOMParser === "undefined") {
        return src;
    }
    var doc = new DOMParser().parseFromString(src, "text/html");
    var body = doc.body;
    if (!body)
        return src;
    for (var _i = 0, marks_1 = marks; _i < marks_1.length; _i++) {
        var mark = marks_1[_i];
        var root = body;
        if (mark.blockId) {
            root = null;
            var nodes = doc.querySelectorAll("[data-pm-block-id]");
            for (var _a = 0, nodes_2 = nodes; _a < nodes_2.length; _a++) {
                var n = nodes_2[_a];
                if (n.getAttribute("data-pm-block-id") === mark.blockId) {
                    root = n;
                    break;
                }
            }
        }
        if (!root)
            continue;
        var el = mark.relativePath === ""
            ? root
            : elementByIndexPath(root, mark.relativePath);
        // 路径对不上时：同 block 内按标签名兜底（仅当唯一匹配）
        if ((!el ||
            (mark.tagName && el.tagName.toLowerCase() !== mark.tagName)) &&
            mark.tagName) {
            var candidates = Array.from(root.querySelectorAll(mark.tagName)).filter(function (n) { return n.getAttribute("data-pm-mark") !== "1"; });
            if (candidates.length === 1)
                el = candidates[0];
        }
        if (!el)
            continue;
        el.setAttribute("data-pm-mark", "1");
        if (mark.markId)
            el.setAttribute("data-pm-mark-id", mark.markId);
    }
    var out = doc.documentElement.outerHTML;
    if (/<!DOCTYPE/i.test(src)) {
        return "<!DOCTYPE html>\n".concat(out);
    }
    return out;
}
/**
 * 按 body 子节点下标路径给小组件打/取消标记。
 * indexPath 形如 "0/2/1"（相对 body.children）。
 */
function setPrototypeMarkByIndexPath(html, indexPath, marked, markId, locator) {
    var src = String(html || "");
    if (typeof DOMParser === "undefined")
        return src;
    var doc = new DOMParser().parseFromString(src, "text/html");
    if (locator === null || locator === void 0 ? void 0 : locator.dynamicMark) {
        if (!(0, prototypeDynamicMarks_1.setDynamicPrototypeMark)(doc, locator.dynamicMark, marked, markId || "", locator.surfaceId))
            return src;
        var out_1 = doc.documentElement.outerHTML;
        return /<!DOCTYPE/i.test(src) ? "<!DOCTYPE html>\n".concat(out_1) : out_1;
    }
    var el = null;
    // AI 自由生成原型经过预览增强后 body 层级可能变化，优先使用稳定属性。
    if (locator === null || locator === void 0 ? void 0 : locator.elementId) {
        el = doc.getElementById(locator.elementId);
    }
    if (!el && (locator === null || locator === void 0 ? void 0 : locator.nodeId)) {
        el = Array.from(doc.querySelectorAll("[data-pm-node-id]")).find(function (node) { return node.getAttribute("data-pm-node-id") === locator.nodeId; }) || null;
    }
    if (!el && (locator === null || locator === void 0 ? void 0 : locator.surfaceId)) {
        var surface = doc.getElementById(locator.surfaceId) ||
            Array.from(doc.querySelectorAll("[data-screen]")).find(function (node) { return node.getAttribute("data-screen") === locator.surfaceId; }) ||
            null;
        if (surface && locator.relativePath != null) {
            el = elementByIndexPath(surface, locator.relativePath);
        }
    }
    // 兼容旧消息和没有页面容器的自由 HTML。
    if (!el) {
        var path = String(indexPath || "")
            .split("/")
            .map(function (x) { return Number(x); })
            .filter(function (n) { return Number.isFinite(n) && n >= 0; });
        if (!path.length)
            return src;
        el = doc.body;
        for (var _i = 0, path_2 = path; _i < path_2.length; _i++) {
            var idx = path_2[_i];
            if (!el)
                return src;
            var kids = elementChildren(el);
            if (!kids[idx])
                return src;
            el = kids[idx];
        }
    }
    if (!el)
        return src;
    if (marked && el.tagName === "TH")
        (0, prototypeColumnMarks_1.ensureColumnMarkRuntime)(doc);
    if (marked) {
        el.setAttribute("data-pm-mark", "1");
        if (markId)
            el.setAttribute("data-pm-mark-id", markId);
    }
    else {
        el.removeAttribute("data-pm-mark");
        el.removeAttribute("data-pm-mark-id");
    }
    var out = doc.documentElement.outerHTML;
    if (/<!DOCTYPE/i.test(src)) {
        return "<!DOCTYPE html>\n".concat(out);
    }
    return out;
}
/** @deprecated 整块标记已改为小组件路径标记；保留空实现兼容旧调用 */
function extractMarkedBlockIds(_html) {
    return [];
}
/** @deprecated */
function applyMarkedBlockIds(html, _markedIds) {
    return html;
}
/** 把手建 screen 插到文档末尾（自身带左右布局，固定铺满） */
function insertBuilderScreen(html, section) {
    if (/<\/body>/i.test(html)) {
        return html.replace(/<\/body>/i, "".concat(section, "\n</body>"));
    }
    return html + section;
}
/**
 * 文档是否为「共享 AI 壳」：侧栏/顶栏在 .screen 外，多屏共用。
 * 此类文档新增影响范围应插入空白屏到 .content，禁止套手拖壳或复制当前屏正文。
 */
function documentHasSharedAiChrome(html) {
    var src = String(html || "");
    if (!src.trim())
        return false;
    var hasShell = /\bclass=["'][^"']*\b(?:app|layout)\b/i.test(src) &&
        /\bclass=["'][^"']*\b(?:sidebar|sider|side-menu)\b/i.test(src) &&
        /\bclass=["'][^"']*\bcontent\b/i.test(src);
    if (!hasShell)
        return false;
    // 至少已有一屏，且存在不带手拖壳的 AI 屏
    var hasAiScreen = /<section\b[^>]*\bclass=["'][^"']*\bscreen\b/i.test(src) &&
        !/<section\b[^>]*\bdata-pm-builder=["']1["'][^>]*\bclass=["'][^"']*\bscreen\b/i.test(src);
    // 也允许已有混排：只要 content 里已有 screen
    return (hasAiScreen ||
        /<div\b[^>]*\bclass=["'][^"']*\bcontent\b[^"']*["'][^>]*>[\s\S]*?<section\b[^>]*\bscreen\b/i.test(src));
}
/** 新建空白 AI 壳屏（不带 data-pm-builder，不复制其它屏内容） */
function compileBlankAiChromeScreenHtml(opts) {
    var platform = opts.platform === "mobile" ? "mobile" : "web";
    var active = opts.makeActive ? " active" : "";
    return "<section class=\"screen".concat(active, "\" id=\"").concat(esc(opts.surfaceId), "\" data-scope=\"").concat(esc(opts.title), "\" data-pm-platform=\"").concat(platform, "\">\n  <div class=\"card pm-empty-scope\" data-pm-empty-scope=\"1\">\n    <div class=\"pm-empty-scope-title\">").concat(esc(opts.title || "新页面"), "</div>\n    <div class=\"pm-empty-scope-hint\">\u4ECE\u4E0A\u65B9\u7EC4\u4EF6\u6761\u6DFB\u52A0\u67E5\u8BE2\u3001\u5217\u8868\u3001\u8868\u5355\u7B49\uFF0C\u4E0D\u4F1A\u5E26\u5165\u5176\u5B83\u5F71\u54CD\u8303\u56F4\u7684\u5185\u5BB9</div>\n  </div>\n</section>");
}
/**
 * 把新屏插到最后一个顶层 .screen 之后；无现有屏时才回退共享壳或 </body>。
 */
function insertScreenIntoSharedAiContent(html, section) {
    var src = String(html || "");
    var sec = String(section || "").trim();
    if (!sec)
        return src;
    // 新 screen 必须成为既有顶层 screen 的兄弟节点。旧实现优先命中第一个
    // `.content`，而 AI 页面经常在 screen 内也使用 `.content`，结果会把新页
    // 插进旧页正文，形成嵌套 screen，后续按范围编辑便无法从顶层目录定位。
    var screenRanges = [];
    var screenOpenRe = /<section\b(?=[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["'])[^>]*>/gi;
    var screenOpen;
    while ((screenOpen = screenOpenRe.exec(src))) {
        var range = findBalancedElementAt(src, "section", screenOpen.index);
        if (range)
            screenRanges.push({ start: screenOpen.index, end: range.end });
    }
    var topLevelScreens = screenRanges.filter(function (candidate) {
        return !screenRanges.some(function (parent) {
            return parent !== candidate &&
                parent.start < candidate.start &&
                candidate.end <= parent.end;
        });
    });
    var lastTopLevelScreen = topLevelScreens.sort(function (a, b) { return a.end - b.end; }).at(-1);
    if (lastTopLevelScreen) {
        return "".concat(src.slice(0, lastTopLevelScreen.end), "\n").concat(sec, "\n").concat(src.slice(lastTopLevelScreen.end));
    }
    // 优先：插在 .content 内最后一个 </section> 之后
    var contentOpenRe = /<div\b[^>]*\bclass=["'][^"']*\bcontent\b[^"']*["'][^>]*>/i;
    var open = contentOpenRe.exec(src);
    if (open && open.index != null) {
        var range = findBalancedElementAt(src, "div", open.index);
        if (range) {
            var inner = src.slice(open.index, range.end);
            var closeContent = inner.toLowerCase().lastIndexOf("</div>");
            if (closeContent > 0) {
                var absClose = open.index + closeContent;
                // 在 content 闭合前找最后一个 </section>
                var beforeClose = src.slice(open.index, absClose);
                var lastSec = beforeClose.toLowerCase().lastIndexOf("</section>");
                if (lastSec >= 0) {
                    var at = open.index + lastSec + "</section>".length;
                    return "".concat(src.slice(0, at), "\n").concat(sec, "\n").concat(src.slice(at));
                }
                return "".concat(src.slice(0, absClose)).concat(sec, "\n").concat(src.slice(absClose));
            }
        }
    }
    return insertBuilderScreen(src, sec);
}
/**
 * AI 原型常保留 onclick="openXxxModal()"，却在局部改写时丢掉对应函数。
 * 根据同文档里的稳定 surface id 补一层通用桥接，兼容弹窗、抽屉和整页切换。
 */
function inferNamedSurfaceHandlers(html) {
    var src = String(html || "");
    var ids = __spreadArray([], src.matchAll(/\bid=["']([^"']+)["']/gi), true).map(function (match) { return match[1]; });
    var byLower = new Map(ids.map(function (id) { return [id.toLowerCase(), id]; }));
    var resolveSurfaceId = function (candidate) {
        var lower = candidate.toLowerCase();
        var exact = byLower.get(lower);
        if (exact)
            return exact;
        // Imported library surfaces are namespaced as lib-<target>-<source-id>,
        // while legacy onclick handlers keep names such as openEmailModal().
        var suffixMatches = ids.filter(function (id) { return id.toLowerCase().endsWith("-".concat(lower)); });
        return suffixMatches.length === 1 ? suffixMatches[0] : "";
    };
    var specs = new Map();
    var callRe = /\b((?:pm)?(?:open|show|close|hide|goTo|switchTo))([A-Z][A-Za-z0-9_$]*)\s*\(\s*\)/gi;
    for (var _i = 0, _a = src.matchAll(callRe); _i < _a.length; _i++) {
        var match = _a[_i];
        var verb = match[1];
        var stem = match[2];
        var lowerFirst = function (value) {
            return value ? value[0].toLowerCase() + value.slice(1) : value;
        };
        var stripped = stem.replace(/(?:Page|Screen)$/i, "");
        var candidates = [lowerFirst(stem), lowerFirst(stripped)];
        var id = candidates
            .map(resolveSurfaceId)
            .find(Boolean);
        if (!id)
            continue;
        var name_14 = "".concat(verb).concat(stem);
        specs.set(name_14, {
            name: name_14,
            action: /^(?:pm)?(?:close|hide)$/i.test(verb) ? "close" : "open",
            id: id,
        });
    }
    return __spreadArray([], specs.values(), true);
}
function ensureNamedSurfaceHandlerBridge(html) {
    var next = String(html || "").replace(/<script[^>]*data-pm-named-surface-bridge[^>]*>[\s\S]*?<\/script>\s*/gi, "");
    var specs = inferNamedSurfaceHandlers(next);
    if (!specs.length)
        return next;
    var script = "<script data-pm-named-surface-bridge=\"1\">\n(function(){\n  var specs=".concat(JSON.stringify(specs), ";\n  function isScreen(el){return !!(el&&/\\bscreen\\b/.test(el.className||''));}\n  specs.forEach(function(spec){\n    if(typeof window[spec.name]==='function')return;\n    window[spec.name]=function(){\n      var el=document.getElementById(spec.id);\n      if(spec.action==='close'){\n        if(typeof window.closeModal==='function'){window.closeModal(spec.id);return;}\n        var mask=document.getElementById(spec.id+'Overlay');\n        if(mask){mask.classList.remove('show');mask.style.setProperty('display','none','important');}\n        if(el){el.classList.remove('show');el.classList.remove('active');el.style.setProperty('display','none','important');}\n        return;\n      }\n      if(isScreen(el)&&typeof window.switchScreen==='function'){window.switchScreen(spec.id);return;}\n      if(typeof window.openModal==='function'){window.openModal(spec.id);return;}\n      var overlay=document.getElementById(spec.id+'Overlay');\n      if(overlay){overlay.classList.add('show');overlay.style.setProperty('display','block','important');}\n      if(el){el.classList.add(isScreen(el)?'active':'show');el.style.setProperty('display',isScreen(el)?'block':'flex','important');}\n    };\n  });\n})();\n</script>");
    if (/<\/body>/i.test(next)) {
        return next.replace(/<\/body>/i, "".concat(script, "</body>"));
    }
    return "".concat(next).concat(script);
}
function builderCssStyleTag() {
    var css = BUILDER_CSS.replace(/^\n+/, "").replace(/\n+$/, "");
    return "<style data-pm-builder-css=\"1\">\n".concat(css, "\n").concat(prototypeResponsive_1.PROTOTYPE_RESPONSIVE_CSS, "\n</style>");
}
/**
 * 仅保证壳层资源（转义还原 / charset / builder CSS / 公共脚本）。
 * 保存单页时必须用这个，禁止跑全文档结构修复（否则会改写其它影响范围）。
 */
function ensureBuilderShellAssets(html) {
    var next = repairEscapedPrototypeHtml(String(html || ""));
    next = repairUtf8Mojibake(next);
    next = repairPrototypeOpenTagBleed(next);
    if (!/<meta[^>]+charset=/i.test(next)) {
        if (/<head[\s>]/i.test(next)) {
            next = next.replace(/<head([^>]*)>/i, "<head$1><meta charset=\"UTF-8\" />");
        }
    }
    if (!/<html[\s>]/i.test(next)) {
        next = "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"UTF-8\"><title>\u539F\u578B</title><style>\n*{box-sizing:border-box;margin:0;padding:0;font-family:PingFang SC,Microsoft YaHei,sans-serif}\nbody{background:#f0f2f5;color:#333;min-height:100vh}\n.screen{display:none}.screen.active{display:block;visibility:visible;pointer-events:auto}\n.modal-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1000}\n.modal-overlay.show{display:block}\n.modal{display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;border-radius:8px;z-index:1001;width:480px;max-width:92vw;flex-direction:column}\n.modal.show{display:flex}\n.modal-header{padding:16px 20px;border-bottom:1px solid #f0f0f0;display:flex;justify-content:space-between;align-items:center}\n.modal-body{padding:20px}.modal-footer{padding:12px 20px;border-top:1px solid #f0f0f0;display:flex;justify-content:flex-end;gap:8px}\n</style>\n".concat(builderCssStyleTag(), "\n</head><body>\n<script>\nfunction switchScreen(id){var el=document.getElementById(id);if(!el||!/\\bscreen\\b/.test(el.className||''))return;document.querySelectorAll('.screen').forEach(function(s){s.classList.remove('active')});el.classList.add('active');document.body.classList.toggle('pm-builder-mode', !!(el&&el.getAttribute('data-pm-builder')==='1'));try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'pm-prototype-screen',screenId:id||''},'*');}catch(e){}}\nfunction openModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.add('show');if(m)m.classList.add('show');}\nfunction closeModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.remove('show');if(m)m.classList.remove('show');}\nfunction pmOpenBoundSurface(id){var el=document.getElementById(id);if(el&&/\\bscreen\\b/.test(el.className||'')){switchScreen(id);return;}openModal(id);}\n</script>\n</body></html>");
    }
    next = (0, prototypeStyleOwnership_1.preserveMergedPageCssOnBuilderRefresh)(next);
    var styleTag = builderCssStyleTag();
    if (/<\/head>/i.test(next)) {
        next = next.replace(/<\/head>/i, "".concat(styleTag, "\n</head>"));
    }
    else if (/<\/style>/i.test(next)) {
        next = next.replace(/(<\/style>)(?![\s\S]*<\/style>)/i, "$1\n".concat(styleTag));
    }
    else {
        next = "".concat(styleTag, "\n").concat(next);
    }
    if (!/function\s+openModal\s*\(/.test(next) && /<\/body>/i.test(next)) {
        next = next.replace(/<\/body>/i, "<script>\nfunction openModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.add('show');if(m)m.classList.add('show');}\nfunction closeModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.remove('show');if(m)m.classList.remove('show');}\nfunction pmOpenBoundSurface(id){var el=document.getElementById(id);if(el&&/\\bscreen\\b/.test(el.className||'')){switchScreen(id);return;}openModal(id);}\n</script></body>");
    }
    if (/<\/body>/i.test(next)) {
        next = next.replace(/<script[^>]*data-pm-bound-surface[^>]*>[\s\S]*?<\/script>/gi, "");
        next = next.replace(/<\/body>/i, "<script data-pm-bound-surface=\"1\">\n/* pm-bound-surface */\n(function(){\n  function isScreenEl(el){\n    return !!(el && /\\bscreen\\b/.test(el.className || ''));\n  }\n  window.pmOpenBoundSurface = function(id){\n    var el = document.getElementById(id);\n    if (isScreenEl(el) && typeof switchScreen === 'function') {\n      switchScreen(id);\n      return;\n    }\n    if (typeof openModal === 'function') openModal(id);\n  };\n  var _om = window.openModal;\n  window.openModal = function(id){\n    var el = document.getElementById(id);\n    if (isScreenEl(el) && typeof switchScreen === 'function') {\n      switchScreen(id);\n      return;\n    }\n    if (typeof _om === 'function') {\n      try { _om(id); } catch (e) {}\n      return;\n    }\n    var o = document.getElementById(id + 'Overlay');\n    var m = document.getElementById(id);\n    if (o) o.classList.add('show');\n    if (m) m.classList.add('show');\n  };\n})();\n</script></body>");
    }
    if (/<\/body>/i.test(next)) {
        next = next.replace(/<script[^>]*data-pm-screen-bridge[^>]*>[\s\S]*?<\/script>/gi, "");
        next = next.replace(/<\/body>/i, "<script data-pm-screen-bridge=\"1\">\n/* pm-screen-bridge */\n(function(){\n  function notify(id){\n    try{\n      if(window.parent&&window.parent!==window){\n        window.parent.postMessage({type:'pm-prototype-screen',screenId:String(id||'')},'*');\n      }\n    }catch(e){}\n  }\n  var _sw = window.switchScreen;\n  window.switchScreen = function(id){\n    if (typeof _sw === 'function') {\n      try { _sw(id); } catch (e) {}\n    } else {\n      document.querySelectorAll('.screen').forEach(function(s){s.classList.remove('active')});\n      var el = document.getElementById(id);\n      if (el) el.classList.add('active');\n      document.body.classList.toggle('pm-builder-mode', !!(el&&el.getAttribute('data-pm-builder')==='1'));\n    }\n    notify(id);\n  };\n  function reportActive(){\n    var a = document.querySelector('.screen.active');\n    var sid = a && (a.id || a.getAttribute('data-screen') || '');\n    if (sid) notify(sid);\n  }\n  if (document.readyState === 'loading') {\n    document.addEventListener('DOMContentLoaded', reportActive);\n  } else {\n    reportActive();\n  }\n})();\n</script></body>");
    }
    if (/<\/body>/i.test(next)) {
        next = next.replace(/<script[^>]*data-pm-col-help-tip[^>]*>[\s\S]*?<\/script>/gi, "");
        next = next.replace(/<\/body>/i, "<script data-pm-col-help-tip=\"1\">\n/* pm-col-help-tip\uFF1Afixed \u6D6E\u5C42\uFF0C\u907F\u514D\u88AB\u5217\u8868 overflow \u88C1\u5207 */\n(function(){\n  var tipEl = null;\n  var active = null;\n  function ensureTip(){\n    if (tipEl && tipEl.parentNode) return tipEl;\n    tipEl = document.createElement('div');\n    tipEl.className = 'pm-col-help-float';\n    tipEl.setAttribute('role', 'tooltip');\n    document.body.appendChild(tipEl);\n    return tipEl;\n  }\n  function hide(){\n    active = null;\n    if (!tipEl) return;\n    tipEl.classList.remove('is-show');\n    tipEl.textContent = '';\n  }\n  function place(anchor){\n    var text = String(anchor.getAttribute('data-tip') || '').trim();\n    if (!text) { hide(); return; }\n    active = anchor;\n    var el = ensureTip();\n    el.textContent = text;\n    el.classList.add('is-show');\n    var r = anchor.getBoundingClientRect();\n    var gap = 8;\n    var tw = el.offsetWidth || 160;\n    var th = el.offsetHeight || 32;\n    var left = r.left + r.width / 2 - tw / 2;\n    var top = r.bottom + gap;\n    var maxL = Math.max(8, window.innerWidth - tw - 8);\n    left = Math.max(8, Math.min(left, maxL));\n    if (top + th > window.innerHeight - 8) {\n      top = Math.max(8, r.top - th - gap);\n    }\n    el.style.left = Math.round(left) + 'px';\n    el.style.top = Math.round(top) + 'px';\n  }\n  function fromEvent(e){\n    var t = e && e.target;\n    if (!t || !t.closest) return null;\n    return t.closest('.pm-col-help');\n  }\n  document.addEventListener('mouseover', function(e){\n    var node = fromEvent(e);\n    if (node) place(node);\n  });\n  document.addEventListener('mouseout', function(e){\n    var node = fromEvent(e);\n    if (!node) return;\n    var rel = e.relatedTarget;\n    if (rel && node.contains(rel)) return;\n    if (active === node) hide();\n  });\n  document.addEventListener('focusin', function(e){\n    var node = fromEvent(e);\n    if (node) place(node);\n  });\n  document.addEventListener('focusout', function(e){\n    var node = fromEvent(e);\n    if (node && active === node) hide();\n  });\n  window.addEventListener('scroll', function(){ if (active) hide(); }, true);\n  window.addEventListener('resize', hide);\n})();\n</script></body>");
    }
    // AI 局部改写可能只留下 onclick，删掉自定义 openXxx/closeXxx 函数；
    // 保存和预览都统一补桥，保证下一轮生成页面/弹窗仍保留交互。
    next = ensureNamedSurfaceHandlerBridge(next);
    // 保存壳层也必须保留唯一激活页。否则单页保存/自动规范化会把预览阶段
    // 补上的 active 再写掉，下一次从原始 HTML 加载时所有 .screen 都会隐藏。
    return ensureSingleActiveScreen(next);
}
function ensureBuilderAssets(html) {
    // 预览/加载：壳资源 + 结构修复；保存单页请用 ensureBuilderShellAssets
    var next = ensureBuilderShellAssets(html);
    // 再修孤儿 </div>（否则会提前关掉 .content，查询区上方出现大空白）
    next = repairOrphanSurfaceClosures(next);
    // 查询卡误包列表/操作 → 拆成兄弟（手建页也会中招，必须修）
    next = repairNestedBlocksInsideQueryCards(next);
    // AI 壳+组件：兄弟条目补闭合 → 残缺图表重建 → 屏内 div 平衡
    next = repairAiComponentStructure(next);
    // 去掉 AI style 里与组件壳冲突的 .screen{display:…}
    next = neutralizeAiScreenDisplayRules(next);
    next = normalizePrototypeShellLayout(next);
    next = markBuilderSectionsFromBlocks(next);
    next = stripSpuriousBuilderFlags(next);
    next = ensureSingleActiveScreen(next);
    // 流式合并常只换屏内 HTML，底部旧 person-* 脚本仍会引用不存在的节点
    next = (0, prototypeSanitize_1.repairStaleKanbanPrototypeScript)(next);
    return next;
}
/** 从原型 HTML 某整页标签读取端类型 */
function detectSurfacePlatform(html, surfaceId) {
    var _a;
    var id = String(surfaceId || "").trim();
    if (!id || !html)
        return null;
    var re = new RegExp("<(?:section|main|div|article|aside)[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*>"), "i");
    var tag = ((_a = html.match(re)) === null || _a === void 0 ? void 0 : _a[0]) || "";
    if (!tag)
        return null;
    var platform = (0, prototypePlatform_1.resolvePrototypePlatform)(Object.fromEntries(__spreadArray([], tag.matchAll(/(data-(?:pm-)?platform)=["']([^"']+)["']/gi), true).map(function (m) { return [m[1].toLowerCase(), m[2]]; })));
    if (platform)
        return platform;
    // 无属性时看壳结构（兼容旧稿）
    var section = extractScreenSectionHtml(html, id);
    if (/\bpm-mobile-shell\b/i.test(section))
        return "mobile";
    if (/\bpm-page-shell\b/i.test(section))
        return "web";
    return null;
}
/**
 * 表单整页按 blocks 重编译后，把旧稿里 AI 写在卡片标题旁的描边按钮拼回去。
 * （这些按钮往往不在组件模型里，否则每次 syncEmbeddedDetails 都会冲掉）
 */
function mergePreservedFormCardHeaderButtons(prevHtml, nextHtml) {
    var _a, _b;
    var prev = String(prevHtml || "");
    var next = String(nextHtml || "");
    if (!prev.trim() || !next.trim())
        return next;
    var buttonsByTitle = new Map();
    var cardOpenRe = /<div\b[^>]*\bpm-mp-form-card\b[^>]*>/gi;
    var cm;
    while ((cm = cardOpenRe.exec(prev))) {
        var range = findBalancedElementAt(prev, "div", cm.index);
        if (!range)
            continue;
        var card = prev.slice(range.start, range.end);
        var title = (((_a = card.match(/<h4\b[^>]*\bpm-mp-form-card-title\b[^>]*>([\s\S]*?)<\/h4>/i)) === null || _a === void 0 ? void 0 : _a[1]) || "")
            .replace(/<[^>]+>/g, "")
            .trim();
        if (!title)
            continue;
        var hdOpen = card.match(/<div\b[^>]*\bpm-mp-form-card-hd\b[^>]*>/i);
        if (!hdOpen || hdOpen.index == null)
            continue;
        var hdRange = findBalancedElementAt(card, "div", hdOpen.index);
        if (!hdRange)
            continue;
        var hd = card.slice(hdRange.start, hdRange.end);
        var btns = __spreadArray([], hd.matchAll(/<button\b[^>]*\bpm-mp-form-outline-btn\b[^>]*>[\s\S]*?<\/button>/gi), true).map(function (x) { return x[0]; });
        if (btns.length)
            buttonsByTitle.set(title, btns);
    }
    if (!buttonsByTitle.size)
        return next;
    var out = next;
    var nextCardRe = /<div\b[^>]*\bpm-mp-form-card\b[^>]*>/gi;
    var replaces = [];
    var nm;
    var _loop_13 = function () {
        var range = findBalancedElementAt(out, "div", nm.index);
        if (!range)
            return "continue";
        var card = out.slice(range.start, range.end);
        var title = (((_b = card.match(/<h4\b[^>]*\bpm-mp-form-card-title\b[^>]*>([\s\S]*?)<\/h4>/i)) === null || _b === void 0 ? void 0 : _b[1]) || "")
            .replace(/<[^>]+>/g, "")
            .trim();
        var want = title ? buttonsByTitle.get(title) : null;
        if (!(want === null || want === void 0 ? void 0 : want.length))
            return "continue";
        var hdOpen = card.match(/<div\b[^>]*\bpm-mp-form-card-hd\b[^>]*>/i);
        if (!hdOpen || hdOpen.index == null)
            return "continue";
        var hdRange = findBalancedElementAt(card, "div", hdOpen.index);
        if (!hdRange)
            return "continue";
        var hd = card.slice(hdRange.start, hdRange.end);
        var existingNames = new Set(__spreadArray([], hd.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi), true).map(function (x) {
            return x[1].replace(/<[^>]+>/g, "").trim();
        }));
        var missing = want.filter(function (btn) {
            var name = btn
                .replace(/<[^>]+>/g, "")
                .replace(/\s+/g, " ")
                .trim();
            return name && !existingNames.has(name);
        });
        if (!missing.length)
            return "continue";
        var patchedHd = hd.replace(/<\/div>\s*$/i, "".concat(missing.join(""), "</div>"));
        var patchedCard = card.slice(0, hdRange.start) + patchedHd + card.slice(hdRange.end);
        replaces.push({ start: range.start, end: range.end, html: patchedCard });
    };
    while ((nm = nextCardRe.exec(out))) {
        _loop_13();
    }
    for (var i = replaces.length - 1; i >= 0; i--) {
        var r = replaces[i];
        out = out.slice(0, r.start) + r.html + out.slice(r.end);
    }
    return out;
}
function expandOwnedSurfaceFragment(html, id) {
    var range = findTaggedBlockRange(html, "section", id) ||
        findTaggedBlockRange(html, "div", id);
    if (!range)
        return null;
    var start = range.start;
    var end = range.end;
    var overlay = findTaggedBlockRange(html, "div", "".concat(id, "Overlay"));
    if (overlay && overlay.end <= start && start - overlay.end < 120) {
        start = overlay.start;
    }
    var prefix = html.slice(Math.max(0, start - 120), start);
    var comment = prefix.match(/<!--\s*pm-builder[^>]*-->\s*$/);
    if (comment)
        start -= comment[0].length;
    return { start: start, end: end };
}
/**
 * 保存宿主页时，把挂在这一页上的嵌入表单/弹窗补回去，避免整页重编译把它们吃掉。
 */
function preserveHostOwnedEmbeddedSurfaces(before, after, hostId) {
    var host = String(hostId || "").trim();
    if (!host || !before)
        return after;
    var owned = listEmbeddedSurfacesOwnedBy(before, host);
    if (!owned.length)
        return after;
    var next = after;
    for (var _i = 0, owned_1 = owned; _i < owned_1.length; _i++) {
        var item = owned_1[_i];
        if (item.id === host)
            continue;
        if (htmlHasElementId(next, item.id))
            continue;
        var frag = expandOwnedSurfaceFragment(before, item.id);
        if (!frag)
            continue;
        var html = before.slice(frag.start, frag.end);
        if (!html.trim())
            continue;
        var hostRange = findTaggedBlockRange(next, "section", host);
        if (hostRange) {
            next =
                next.slice(0, hostRange.end) + html + next.slice(hostRange.end);
        }
        else if (/<\/body>/i.test(next)) {
            next = next.replace(/<\/body>/i, "".concat(html, "\n</body>"));
        }
        else {
            next += html;
        }
    }
    return next;
}
/** 生成空白 / 带区块的表面 HTML，并写入整份原型 */
function upsertPrototypeSurface(html, opts) {
    // 保存单页：只补壳资源，禁止全文档 AI 结构修复（否则会改写其它影响范围）
    var next = ensureBuilderShellAssets(html || "");
    var sourceHtml = next;
    var id = opts.surfaceId;
    var title = opts.title;
    // 挂在其它整页下的子页（编辑/详情）必须标内嵌，否则会多出一条「影响范围」
    if (opts.kind === "screen" &&
        opts.embedded !== false &&
        String(opts.parentScreenId || "").trim()) {
        opts = __assign(__assign({}, opts), { embedded: true });
        if (!opts.embeddedKind) {
            opts = __assign(__assign({}, opts), { embeddedKind: "detail" });
        }
    }
    // 未显式传端类型时，沿用已有整页的端，避免移动端被误改成 Web 侧栏壳
    var platform = opts.platform === "mobile" || opts.platform === "web"
        ? opts.platform
        : detectSurfacePlatform(next, id) === "mobile"
            ? "mobile"
            : "web";
    if (opts.kind === "screen" && opts.makeActive) {
        // 写入前清掉其它屏的 active，避免多层整页叠在一起（Web 侧栏盖住移动端）
        next = next.replace(/(<section[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/gi, function (_full, a, classes, b) {
            var cls = String(classes)
                .replace(/\bactive\b/g, "")
                .replace(/\s+/g, " ")
                .trim();
            return "".concat(a).concat(cls).concat(b);
        });
    }
    if (opts.kind === "screen") {
        var existingRange = findTaggedBlockRange(next, "section", id);
        var existingSection = existingRange
            ? next.slice(existingRange.start, existingRange.end)
            : "";
        var blocks = opts.blocks;
        var existingMain = existingSection
            ? purgePrototypeChromeNoise(extractPmPageMainInner(existingSection))
            : "";
        // AI 屏往往没有 pm-page-main：取 section 正文，以便首次加组件时仍能保留 AI HTML
        var existingBody = existingSection
            ? purgePrototypeChromeNoise(extractScreenBodyForMerge(existingSection))
            : "";
        var detailBlock = opts.embeddedKind === "detail"
            ? blocks.find(function (b) { return b.type === "detail"; })
            : undefined;
        var mainInnerHtml = null;
        if (detailBlock && (detailBlock.interactType || "modal") === "page") {
            var pageSurfaceIds_1 = collectDetailPageSurfaceIds(blocks);
            var openFn = function (sid) {
                return surfaceOpenOnclick(sid, pageSurfaceIds_1);
            };
            var compiled = platform === "mobile"
                ? (0, scopeBuilderWeui_1.renderDetailPageMainWeui)(detailBlock, opts.parentScreenId, openFn)
                : renderDetailPageMain(detailBlock, opts.parentScreenId, openFn);
            // AI 写在卡片标题旁的描边按钮不在 blocks 模型里时，重编译仍要保留
            var prevForm = existingMain.trim() || existingBody.trim();
            if (prevForm) {
                compiled = mergePreservedFormCardHeaderButtons(prevForm, compiled);
            }
            // AI 壳屏：只替换 detail 节点，保留同屏其它自由 HTML（勿整页只剩一张表单卡）
            var keepChrome = Boolean(existingSection) && !sectionHasHandBuiltShell(existingSection);
            if (keepChrome && existingBody.trim()) {
                var found = findElementByDataPmBlockId(existingBody, detailBlock.id);
                if (found) {
                    mainInnerHtml =
                        existingBody.slice(0, found.start) +
                            compiled +
                            existingBody.slice(found.end);
                }
                else {
                    mainInnerHtml = compiled;
                }
            }
            else {
                mainInnerHtml = compiled;
            }
        }
        else {
            var compiledMain = compileBlocksToInnerHtml(blocks, "screen", undefined, platform);
            var shellOnly_1 = new Set([
                "menu",
                "modal",
                "detail",
                "back",
                "pageTitle",
            ]);
            var hasContentBlocks = blocks.some(function (b) { return !shellOnly_1.has(b.type); });
            // AI HTML 与拖拽组件混排：原主区非空时一律外科合并（增/改/删都走同一路径）
            // 删光内容组件时 merge([], …) 会去掉组件节点并保留 AI 自由正文；纯组件页则主区变空
            var existingForMerge = existingBody.trim() || existingMain.trim();
            if (existingForMerge && (hasContentBlocks || !compiledMain.trim())) {
                mainInnerHtml = mergeBuilderBlocksIntoMain(existingForMerge, blocks, platform);
            }
            else {
                mainInnerHtml = null;
            }
        }
        var pageBlocks = detailBlock && (detailBlock.interactType || "modal") === "page"
            ? __spreadArray([
                {
                    id: detailPageBackBlockId(detailBlock.id),
                    type: "back",
                    title: "返回",
                },
                {
                    id: detailPageTitleBlockId(detailBlock.id),
                    type: "pageTitle",
                    title: detailBlock.title || "表单",
                }
            ], blocks.filter(function (b) { return b.type === "menu"; }), true) : blocks;
        // 已有 AI 自带壳（无 pm-page-shell）的屏：外科合并正文，禁止强制换成手拖壳
        var keepAiChrome = Boolean(existingSection) && !sectionHasHandBuiltShell(existingSection);
        var existingOpenLen = existingSection
            ? matchOpenTagLength(existingSection, 0)
            : -1;
        var existingOpenTag = existingOpenLen > 0 && existingSection[existingOpenLen - 1] === ">"
            ? existingSection.slice(0, existingOpenLen)
            : "";
        var bodyForAi = mainInnerHtml != null
            ? mainInnerHtml
            : compileBlocksToInnerHtml(pageBlocks, "screen", undefined, platform);
        // 新建空白屏：若文档是共享 AI 壳，插入空 section，绝不复制当前屏、也不套手拖全屏壳
        var creatingNew = !existingSection;
        var sharedAi = documentHasSharedAiChrome(next);
        var blankNewAiScreen = creatingNew &&
            sharedAi &&
            !opts.embedded &&
            !bodyForAi.trim() &&
            !pageBlocks.some(function (b) {
                return b.type !== "menu" &&
                    b.type !== "back" &&
                    b.type !== "pageTitle";
            });
        var section = void 0;
        if (blankNewAiScreen) {
            section = compileBlankAiChromeScreenHtml({
                surfaceId: id,
                title: title,
                makeActive: opts.makeActive,
                platform: platform,
            });
        }
        else if (keepAiChrome) {
            section = compileAiChromeScreenHtml({
                surfaceId: id,
                title: title,
                bodyHtml: bodyForAi,
                makeActive: opts.makeActive,
                platform: platform,
                embedded: opts.embedded,
                parentScreenId: opts.parentScreenId,
                existingOpenTag: existingOpenTag,
            });
        }
        else if (creatingNew && sharedAi && !opts.embedded) {
            // 新建但已有组件：仍走 AI 壳屏（正文仅组件，不带其它屏 HTML）
            section = compileAiChromeScreenHtml({
                surfaceId: id,
                title: title,
                bodyHtml: bodyForAi,
                makeActive: opts.makeActive,
                platform: platform,
                embedded: opts.embedded,
                parentScreenId: opts.parentScreenId,
            });
        }
        else {
            section = compileBuilderScreenHtml({
                surfaceId: id,
                title: title,
                blocks: pageBlocks,
                makeActive: opts.makeActive,
                mainInnerHtml: mainInnerHtml,
                platform: platform,
                embedded: opts.embedded,
                parentScreenId: opts.parentScreenId,
            });
        }
        // 必须按嵌套深度替换：分块表单内还有 <section>，非贪婪正则会截断并留下残片
        var replaceRange = findTaggedBlockRange(next, "section", id);
        if (replaceRange) {
            next =
                next.slice(0, replaceRange.start) +
                    section +
                    next.slice(replaceRange.end);
        }
        else {
            next = removePrototypeSurface(next, id, "screen");
            next =
                sharedAi && !opts.embedded
                    ? insertScreenIntoSharedAiContent(next, section)
                    : insertBuilderScreen(next, section);
        }
    }
    else {
        var isDetail = opts.embeddedKind === "detail";
        var detailBlock = opts.blocks.find(function (b) { return b.type === "detail"; });
        var modalBlock = opts.blocks.find(function (b) { return b.type === "modal"; });
        var mobile = platform === "mobile";
        var inner = isDetail && detailBlock
            ? mobile
                ? (0, scopeBuilderWeui_1.renderDetailInnerWeui)(detailBlock, id)
                : renderDetailInner(detailBlock, id)
            : compileBlocksToInnerHtml(opts.blocks, opts.kind, id, platform);
        var overlayId = "".concat(id, "Overlay");
        var parentAttr = opts.parentScreenId
            ? " data-parent-screen=\"".concat(esc(opts.parentScreenId), "\"")
            : "";
        var embeddedAttr = opts.embedded ? " data-pm-embedded=\"1\"" : "";
        var platAttr = mobile ? " data-pm-platform=\"mobile\"" : "";
        var blockAttrs = isDetail && detailBlock
            ? " data-pm-block-id=\"".concat(esc(detailBlock.id), "\" data-pm-block-type=\"detail\"")
            : modalBlock
                ? " data-pm-block-id=\"".concat(esc(modalBlock.id), "\" data-pm-block-type=\"modal\"")
                : "";
        var detailClass = isDetail ? " pm-detail" : "";
        var weuiClass = mobile ? " pm-weui-surface" : "";
        var chunk = "<!-- pm-builder ".concat(isDetail ? "detail" : "modal", " ").concat(esc(id), " -->\n<div class=\"modal-overlay\" id=\"").concat(esc(overlayId), "\" onclick=\"closeModal('").concat(esc(id), "')\"").concat(platAttr, "></div>\n<div class=\"modal").concat(detailClass).concat(weuiClass, "\" id=\"").concat(esc(id), "\" data-scope=\"").concat(esc(title), "\" data-pm-builder=\"1\"").concat(embeddedAttr).concat(parentAttr).concat(blockAttrs).concat(platAttr, ">\n").concat(inner, "\n</div>");
        if (new RegExp("\\bid=[\"']".concat(escapeRegExp(id), "[\"']"), "i").test(next)) {
            next = removePrototypeSurface(next, id, "modal");
        }
        if (/<\/body>/i.test(next)) {
            next = next.replace(/<\/body>/i, "".concat(chunk, "\n</body>"));
        }
        else {
            next += chunk;
        }
    }
    // 只归一当前写入的表面，绝不扫整份原型
    next = normalizeQueryBlockActionsInSurface(next, id);
    // 防止本页查询卡再次包住列表
    var range = findTaggedBlockRange(next, "section", id) ||
        findTaggedBlockRange(next, "div", id);
    if (range) {
        var chunk = next.slice(range.start, range.end);
        var fixed = repairNestedBlocksInsideQueryCards(chunk);
        if (fixed !== chunk) {
            next = next.slice(0, range.start) + fixed + next.slice(range.end);
        }
    }
    if (opts.kind === "screen" && !opts.embedded) {
        next = preserveHostOwnedEmbeddedSurfaces(sourceHtml, next, id);
    }
    return next;
}
/**
 * 整页上的弹窗组件：写入/更新/删除对应 modal HTML（不单独占影响范围）
 */
function syncEmbeddedModalsInHtml(html, hostScreenId, prevBlocks, nextBlocks, platform) {
    var next = html || "";
    var prevModals = prevBlocks.filter(function (b) { return b.type === "modal"; });
    var nextModals = nextBlocks.filter(function (b) { return b.type === "modal"; });
    var nextIds = new Set(nextModals.map(function (b) { return modalBlockSurfaceId(b); }));
    for (var _i = 0, prevModals_1 = prevModals; _i < prevModals_1.length; _i++) {
        var m = prevModals_1[_i];
        var sid = modalBlockSurfaceId(m);
        if (nextIds.has(sid))
            continue;
        var parent_3 = findSurfaceParentHostId(next, sid);
        if (parent_3 && parent_3 !== hostScreenId)
            continue;
        next = removePrototypeSurface(next, sid, "modal", m.title);
    }
    for (var _a = 0, nextModals_1 = nextModals; _a < nextModals_1.length; _a++) {
        var m = nextModals_1[_a];
        var sid = modalBlockSurfaceId(m);
        var withId = __assign(__assign({}, m), { surfaceId: sid });
        next = upsertPrototypeSurface(next, {
            surfaceId: sid,
            title: m.title,
            kind: "modal",
            parentScreenId: hostScreenId,
            blocks: [withId],
            makeActive: false,
            embedded: true,
            platform: platform === "mobile" ? "mobile" : "web",
        });
    }
    return next;
}
/**
 * 整页上的表单组件：写入/更新/删除对应弹窗或整页表面（不单独占影响范围）
 */
function syncEmbeddedDetailsInHtml(html, hostScreenId, prevBlocks, nextBlocks, platform) {
    var next = html || "";
    var prevDetails = prevBlocks.filter(function (b) { return b.type === "detail"; });
    var nextDetails = nextBlocks.filter(function (b) { return b.type === "detail"; });
    var nextBySid = new Map(nextDetails.map(function (b) { return [detailBlockSurfaceId(b), b]; }));
    for (var _i = 0, prevDetails_1 = prevDetails; _i < prevDetails_1.length; _i++) {
        var d = prevDetails_1[_i];
        var sid = detailBlockSurfaceId(d);
        var prevIsPage = (d.interactType || "modal") === "page";
        var nextD = nextBySid.get(sid);
        if (!nextD) {
            var parent_4 = findSurfaceParentHostId(next, sid);
            if (parent_4 && parent_4 !== hostScreenId)
                continue;
            next = removePrototypeSurface(next, sid, prevIsPage ? "screen" : "modal", d.title);
            continue;
        }
        var nextIsPage = (nextD.interactType || "modal") === "page";
        // 交互类型从弹窗↔整页切换时，先删掉旧表面
        if (prevIsPage !== nextIsPage) {
            next = removePrototypeSurface(next, sid, prevIsPage ? "screen" : "modal", d.title);
        }
    }
    var _loop_14 = function (d) {
        var sid = detailBlockSurfaceId(d);
        var withId = __assign(__assign({}, sanitizeDetailBlock(d)), { surfaceId: sid });
        var isPage = (d.interactType || "modal") === "page";
        var prevD = prevDetails.find(function (x) { return detailBlockSurfaceId(x) === sid; });
        // 模型未变且表面仍在：跳过重写，避免宿主页保存时冲掉详情/其它屏样式
        if (prevD &&
            JSON.stringify(sanitizeDetailBlock(prevD)) ===
                JSON.stringify(sanitizeDetailBlock(d))) {
            var stillThere = Boolean(findElementByDataPmBlockId(next, d.id)) ||
                Boolean(findTaggedBlockRange(next, isPage ? "section" : "div", sid));
            if (stillThere)
                return "continue";
        }
        if (isPage) {
            // 优先按 data-pm-block-id 外科替换表单卡，保留 AI 屏其它内容
            var plat = platform === "mobile" ? "mobile" : "web";
            var pageSurfaceIds_2 = collectDetailPageSurfaceIds([withId]);
            var openFn = function (target) {
                return surfaceOpenOnclick(target, pageSurfaceIds_2);
            };
            var compiled = plat === "mobile"
                ? (0, scopeBuilderWeui_1.renderDetailPageMainWeui)(withId, hostScreenId, openFn)
                : renderDetailPageMain(withId, hostScreenId, openFn);
            var found = findElementByDataPmBlockId(next, d.id);
            if (found) {
                next =
                    next.slice(0, found.start) + compiled + next.slice(found.end);
                return "continue";
            }
            // 清掉同 id 的旧弹窗残留
            next = removePrototypeSurface(next, sid, "modal", d.title);
            next = upsertPrototypeSurface(next, {
                surfaceId: sid,
                title: d.title,
                kind: "screen",
                parentScreenId: hostScreenId,
                blocks: [withId],
                makeActive: false,
                embedded: true,
                embeddedKind: "detail",
                platform: plat,
            });
        }
        else {
            next = removePrototypeSurface(next, sid, "screen", d.title);
            next = upsertPrototypeSurface(next, {
                surfaceId: sid,
                title: d.title,
                kind: "modal",
                parentScreenId: hostScreenId,
                blocks: [withId],
                makeActive: false,
                embedded: true,
                embeddedKind: "detail",
            });
        }
    };
    for (var _a = 0, nextDetails_1 = nextDetails; _a < nextDetails_1.length; _a++) {
        var d = nextDetails_1[_a];
        _loop_14(d);
    }
    return next;
}
/** 只改表面标题 / 宿主，不重写内部内容（编辑影响范围名称用） */
function patchPrototypeSurfaceMeta(html, opts) {
    var next = html || "";
    var id = opts.surfaceId;
    if (!id)
        return next;
    if (opts.kind === "screen") {
        var re_1 = new RegExp("(<section[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*)>"), "i");
        next = next.replace(re_1, function (_m, open) {
            var tag = open.replace(/\sdata-scope=(["'])[\s\S]*?\1/i, "");
            tag += " data-scope=\"".concat(esc(opts.title), "\"");
            return "".concat(tag, ">");
        });
        return next;
    }
    var re = new RegExp("(<div[^>]*\\bclass=[\"'][^\"']*\\bmodal\\b[^\"']*[\"'][^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*)>"), "i");
    var reAlt = new RegExp("(<div[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*\\bclass=[\"'][^\"']*\\bmodal\\b[^\"']*[\"'][^>]*)>"), "i");
    var patchModalOpen = function (_m, open) {
        var tag = open
            .replace(/\sdata-scope=(["'])[\s\S]*?\1/i, "")
            .replace(/\sdata-parent-screen=(["'])[\s\S]*?\1/i, "");
        tag += " data-scope=\"".concat(esc(opts.title), "\"");
        if (opts.parentScreenId) {
            tag += " data-parent-screen=\"".concat(esc(opts.parentScreenId), "\"");
        }
        return "".concat(tag, ">");
    };
    if (re.test(next))
        next = next.replace(re, patchModalOpen);
    else if (reAlt.test(next))
        next = next.replace(reAlt, patchModalOpen);
    return next;
}
/** 从原型 HTML 删除整页或弹窗表面 */
function removePrototypeSurface(html, surfaceId, kind, title) {
    var _a, _b, _c, _d, _e;
    if (surfaceId && (0, prototypePages_1.parsePrototypePages)(html).pages.some(function (page) { return page.id === surfaceId; }))
        return (0, prototypePages_1.removeOwnedPrototypePageCode)(html, surfaceId).content;
    var next = html || "";
    var id = String(surfaceId || "").trim();
    var wantTitle = String(title || "").trim();
    // Imported pages keep their detail screens/dialogs as sibling nodes linked
    // by data-parent-screen. Delete only the ownership closure of this surface;
    // otherwise those children become stale and can later be mistaken for a
    // different impact scope.
    if (id) {
        var pending = [id];
        var ownedIds = [];
        var seen = new Set(pending);
        while (pending.length) {
            var parentId = pending.shift();
            for (var _i = 0, _f = listEmbeddedSurfacesOwnedBy(next, parentId); _i < _f.length; _i++) {
                var child = _f[_i];
                if (seen.has(child.id))
                    continue;
                seen.add(child.id);
                ownedIds.push(child.id);
                pending.push(child.id);
            }
        }
        for (var _g = 0, _h = ownedIds.reverse(); _g < _h.length; _g++) {
            var childId = _h[_g];
            var escaped = escapeRegExp(childId);
            var opening = ((_a = next.match(new RegExp("<(?:section|div|aside)\\b[^>]*\\bid=[\"']".concat(escaped, "[\"'][^>]*>"), "i"))) === null || _a === void 0 ? void 0 : _a[0]) || "";
            next = removePrototypeSurface(next, childId, /(?:^|\s)screen(?:\s|$)/i.test(((_b = opening.match(/\bclass=["']([^"']*)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) || "")
                ? "screen"
                : "modal");
        }
    }
    if (kind === "screen") {
        var deletedScope = "";
        if (id) {
            var opening = ((_c = next.match(new RegExp("<section\\b[^>]*\\bid=[\"']".concat(escapeRegExp(id), "[\"'][^>]*>"), "i"))) === null || _c === void 0 ? void 0 : _c[0]) || "";
            deletedScope =
                ((_e = (_d = opening.match(/\bdata-scope=["']([^"']+)["']/i)) === null || _d === void 0 ? void 0 : _d[1]) === null || _e === void 0 ? void 0 : _e.trim()) || "";
            for (var _j = 0, _k = ['section', 'div', 'aside', 'main', 'article', 'form', 'dialog']; _j < _k.length; _j++) {
                var tag = _k[_j];
                next = removeTaggedBlock(next, tag, id);
            }
        }
        else if (wantTitle && !GENERIC_SURFACE_TITLES.has(wantTitle)) {
            deletedScope = wantTitle;
            next = removeBuilderScreensByTitle(next, wantTitle);
        }
        // AI 自由生成的弹窗常只有 data-scope、没有 id / data-parent-screen。
        // 删整页时一并清掉同名范围的无主弹窗，避免孤儿节点挡删除校验。
        if (deletedScope) {
            next = removeSameScopeOrphanOverlays(next, deletedScope, id);
        }
        return next;
    }
    if (id) {
        var overlayId = "".concat(id, "Overlay");
        next = next.replace(new RegExp("<!--\\s*pm-builder (?:modal|detail) ".concat(escapeRegExp(id), "\\s*-->\\s*"), "i"), "");
        next = removeTaggedBlock(next, "div", overlayId);
        for (var _l = 0, _o = ['div', 'section', 'aside', 'main', 'article', 'form', 'dialog']; _l < _o.length; _l++) {
            var tag = _o[_l];
            next = removeTaggedBlock(next, tag, id);
        }
    }
    else if (wantTitle && !GENERIC_SURFACE_TITLES.has(wantTitle)) {
        next = removeBuilderModalsByTitle(next, wantTitle);
    }
    return next;
}
/**
 * 删除与已删页面同 data-scope、且没有挂到其它宿主页的弹窗/抽屉。
 * 覆盖「有 id 但无 parent」和「完全无 id」两种 AI 自由生成常见稿。
 */
function removeSameScopeOrphanOverlays(html, scopeTitle, deletedScreenId) {
    var _a, _b, _c, _d, _e, _f;
    if (deletedScreenId === void 0) { deletedScreenId = ""; }
    var scope = String(scopeTitle || "").trim();
    if (!scope)
        return html;
    var next = String(html || "");
    var re = /<(div|aside|section|main|article|form|dialog)\b([^>]*)>/gi;
    var victims = [];
    var match;
    while ((match = re.exec(next))) {
        var tag = match[0];
        var attrs = match[2] || "";
        var className = ((_a = attrs.match(/\bclass=["']([^"']*)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (!/(?:^|\s)(?:modal|drawer|overlay|mask)(?:\s|$)/i.test(className))
            continue;
        var dataScope = ((_c = (_b = attrs.match(/\bdata-scope=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) === null || _c === void 0 ? void 0 : _c.trim()) || "";
        if (dataScope !== scope)
            continue;
        var parent_5 = ((_e = (_d = attrs.match(/\bdata-parent-screen=["']([^"']+)["']/i)) === null || _d === void 0 ? void 0 : _d[1]) === null || _e === void 0 ? void 0 : _e.trim()) || "";
        if (parent_5 && parent_5 !== deletedScreenId)
            continue;
        var id = ((_f = attrs.match(/(?:^|\s)id=["']([^"']+)["']/i)) === null || _f === void 0 ? void 0 : _f[1]) || "";
        victims.push({ index: match.index, tagName: match[1], id: id });
    }
    for (var _i = 0, _g = victims.reverse(); _i < _g.length; _i++) {
        var victim = _g[_i];
        if (victim.id) {
            next = removeTaggedBlock(next, victim.tagName, victim.id);
            continue;
        }
        // 无稳定 id：按开标签位置做平衡删除。
        var openMatch = next
            .slice(victim.index)
            .match(new RegExp("^<".concat(victim.tagName, "\\b[^>]*>"), "i"));
        if (!openMatch)
            continue;
        var block = extractBalancedHtmlBlock(next, victim.index, victim.tagName);
        if (block)
            next = "".concat(next.slice(0, victim.index)).concat(next.slice(victim.index + block.length));
    }
    return next;
}
function extractBalancedHtmlBlock(html, start, tagName) {
    var source = String(html || "");
    var open = source.slice(start).match(new RegExp("^<".concat(tagName, "\\b[^>]*>"), "i"));
    if (!open)
        return null;
    var openTag = open[0];
    if (/\/>$/.test(openTag))
        return openTag;
    var lower = tagName.toLowerCase();
    var re = new RegExp("</?".concat(lower, "\\b[^>]*>"), "gi");
    re.lastIndex = start + openTag.length;
    var depth = 1;
    var match;
    while ((match = re.exec(source))) {
        if (match[0].startsWith("</")) {
            depth -= 1;
            if (depth === 0)
                return source.slice(start, match.index + match[0].length);
        }
        else if (!/\/>$/.test(match[0])) {
            depth += 1;
        }
    }
    return null;
}
/** 删除 data-pm-builder 且 data-scope 匹配的整页 */
function removeBuilderScreensByTitle(html, title) {
    var _a, _b;
    var next = html;
    var re = /<section\b[^>]*\bdata-pm-builder=["']1["'][^>]*>/gi;
    var opens = [];
    var m;
    while ((m = re.exec(html))) {
        opens.push({ index: m.index, tag: m[0] });
    }
    // 从后往前删，避免偏移
    for (var i = opens.length - 1; i >= 0; i--) {
        var _c = opens[i], index = _c.index, tag = _c.tag;
        var scope = ((_a = tag.match(/\bdata-scope=(["'])([\s\S]*?)\1/i)) === null || _a === void 0 ? void 0 : _a[2]) || "";
        var sid = ((_b = tag.match(/\bid=(["'])([\s\S]*?)\1/i)) === null || _b === void 0 ? void 0 : _b[2]) || "";
        if (scope !== title && sid !== title)
            continue;
        // 按标题兜底时跳过内嵌页：表单/快捷链接页常与宿主同名，误删会冲掉 AI 内容
        if (/\bdata-pm-embedded=["']1["']/i.test(tag))
            continue;
        // 用已有深度删除：先取 id
        if (sid) {
            next = removeTaggedBlock(next, "section", sid);
        }
    }
    return next;
}
function removeBuilderModalsByTitle(html, title) {
    var _a, _b;
    var next = html;
    var re = /<div\b[^>]*\bdata-pm-builder=["']1["'][^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*>|<div\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*\bdata-pm-builder=["']1["'][^>]*>/gi;
    var opens = [];
    var m;
    while ((m = re.exec(html))) {
        opens.push({ tag: m[0] });
    }
    for (var _i = 0, opens_1 = opens; _i < opens_1.length; _i++) {
        var tag = opens_1[_i].tag;
        var scope = ((_a = tag.match(/\bdata-scope=(["'])([\s\S]*?)\1/i)) === null || _a === void 0 ? void 0 : _a[2]) || "";
        var sid = ((_b = tag.match(/\bid=(["'])([\s\S]*?)\1/i)) === null || _b === void 0 ? void 0 : _b[2]) || "";
        if (scope !== title)
            continue;
        if (sid)
            next = removePrototypeSurface(next, sid, "modal");
    }
    return next;
}
/** 按 id 删除成对标签块（按嵌套深度匹配，避免截断内部子节点） */
function removeTaggedBlock(html, tag, id) {
    var range = findTaggedBlockRange(html, tag, id);
    if (!range)
        return html;
    return html.slice(0, range.start) + html.slice(range.end);
}
function moveBlock(blocks, id, dir) {
    var i = blocks.findIndex(function (b) { return b.id === id; });
    if (i < 0)
        return blocks;
    var j = i + dir;
    if (j < 0 || j >= blocks.length)
        return blocks;
    var next = __spreadArray([], blocks, true);
    var tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    return next;
}
function duplicateBlock(blocks, id) {
    var i = blocks.findIndex(function (b) { return b.id === id; });
    if (i < 0)
        return blocks;
    var src = blocks[i];
    var copy = JSON.parse(JSON.stringify(src));
    copy.id = uid(src.type[0] || "b");
    if (copy.type === "query") {
        copy.fields = copy.fields.map(function (f) { return (__assign(__assign({}, f), { id: uid("f") })); });
    }
    if (copy.type === "table") {
        copy.columns = copy.columns.map(function (c) { return (__assign(__assign({}, c), { id: uid("c") })); });
    }
    if (copy.type === "shortcut") {
        copy.items = copy.items.map(function (it) { return (__assign(__assign({}, it), { id: uid("si") })); });
    }
    if (copy.type === "cardList") {
        copy.fields = copy.fields.map(function (f) { return (__assign(__assign({}, f), { id: uid("cf") })); });
    }
    var next = __spreadArray([], blocks, true);
    next.splice(i + 1, 0, copy);
    return next;
}
