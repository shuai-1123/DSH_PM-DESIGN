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
exports.classifyActionLabel = classifyActionLabel;
exports.repairMisplacedAutoActionOverlays = repairMisplacedAutoActionOverlays;
exports.listBrokenActionInteractions = listBrokenActionInteractions;
exports.ensureActionOverlayInteractions = ensureActionOverlayInteractions;
exports.dedupeSemanticPrototypeOverlays = dedupeSemanticPrototypeOverlays;
var prototypeAutoActionRepair_js_1 = require("../../web/src/prototypeAutoActionRepair.js");
/**
 * 「有操作必有交互」保存期校验与自动补全：
 * - 详情/删除/新增/导入/编辑/导出按钮必须能打开真实存在的弹窗或详情
 * - 缺弹窗就补一个；缺绑定或绑到不存在的 id，就改到可用目标
 */
var node_crypto_1 = require("node:crypto");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var ACTION_TITLE = {
    detail: "详情",
    delete: "删除确认",
    add: "新增",
    import: "导入",
    edit: "编辑",
    export: "导出",
};
function escapeAttr(value) {
    return String(value || "").replace(/[&"<>]/g, function (char) {
        return ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[char];
    });
}
function stripTags(html) {
    return String(html || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
function classifyActionLabel(label) {
    var text = String(label || "").replace(/\s+/g, "").trim();
    if (!text)
        return null;
    if (/^(详情|查看详情|查看)$/.test(text))
        return "detail";
    if (/^(删除|移除)$/.test(text))
        return "delete";
    if (/^(新增|新建|添加)/.test(text))
        return "add";
    if (/^导入/.test(text))
        return "import";
    if (/^导出/.test(text))
        return "export";
    if (/^(编辑|修改)/.test(text))
        return "edit";
    return null;
}
function extractOverlayTarget(buttonHtml) {
    var _a, _b, _c;
    var source = String(buttonHtml || "");
    return (((_a = source.match(/\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer|pmOpenBoundSurface)\s*\(\s*['"]([^'"]+)['"]/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
        ((_b = source.match(/\bdata-pm-target=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
        ((_c = source.match(/\bhref=["']#([^"']+)["']/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
        "");
}
function isInsideScriptOrStyle(source, index) {
    var before = String(source || "")
        .slice(0, Math.max(0, index))
        .toLowerCase();
    var scriptOpen = before.lastIndexOf("<script");
    var scriptClose = before.lastIndexOf("</script");
    if (scriptOpen > scriptClose)
        return true;
    var styleOpen = before.lastIndexOf("<style");
    var styleClose = before.lastIndexOf("</style");
    return styleOpen > styleClose;
}
/** 列表页里嵌套的弹窗/抽屉底部「删除」等按钮，不是再开一层弹窗的入口。 */
function isInsideNestedOverlay(source, index) {
    var before = String(source || "").slice(0, Math.max(0, index));
    var openModal = Math.max(before.toLowerCase().lastIndexOf('class="modal'), before.toLowerCase().lastIndexOf("class='modal"), before.toLowerCase().lastIndexOf(" class=modal"));
    var openDrawer = Math.max(before.toLowerCase().lastIndexOf('class="drawer'), before.toLowerCase().lastIndexOf("class='drawer"));
    var open = Math.max(openModal, openDrawer);
    if (open < 0)
        return false;
    var afterOpen = before.slice(open);
    // 粗略：从该 class 起到当前位置，modal/drawer 开标签多于闭标签则仍在内部
    var opens = (afterOpen.match(/<(?:div|section|aside)\b[^>]*\b(?:modal|drawer)\b/gi) || [])
        .length;
    var closes = (afterOpen.match(/<\/(?:div|section|aside)\s*>/gi) || []).length;
    return opens > closes;
}
function listActionButtons(screenHtml) {
    var source = String(screenHtml || "");
    var out = [];
    var re = /<(button|a)\b[^>]*>[\s\S]*?<\/\1>/gi;
    var match;
    while ((match = re.exec(source))) {
        // 脚本字符串里拼出来的「详情/删除」不是真按钮，不能拿来补弹窗。
        if (isInsideScriptOrStyle(source, match.index))
            continue;
        if (isInsideNestedOverlay(source, match.index))
            continue;
        var full = match[0];
        var label = stripTags(full);
        var kind = classifyActionLabel(label);
        if (!kind)
            continue;
        if (/上一页|下一页|关闭|取消|确定|保存|提交|查询|重置|搜索/.test(label))
            continue;
        out.push({
            full: full,
            index: match.index,
            label: label,
            kind: kind,
            target: extractOverlayTarget(full),
        });
    }
    return out;
}
function lastIndexOutsideScript(haystack, needle, start, end) {
    var from = end;
    while (from > start) {
        var at = haystack.lastIndexOf(needle, from - 1);
        if (at < 0 || at < start)
            return -1;
        if (!isInsideScriptOrStyle(haystack, at))
            return at;
        from = at;
    }
    return -1;
}
/** 插入点必须在完整标签之外，绝不能插进 `<span <div class="modal"` 这种半截开标签。 */
function isSafeHtmlInsertPoint(html, at) {
    var pos = Math.max(0, Math.min(Number(at) || 0, html.length));
    var before = html.slice(Math.max(0, pos - 400), pos);
    var lastLt = before.lastIndexOf("<");
    var lastGt = before.lastIndexOf(">");
    if (lastLt > lastGt)
        return false;
    // 紧跟在未写完的属性残片后也不安全。
    if (/<(?:[a-z][\w:-]*)\s+$/i.test(before))
        return false;
    return true;
}
function insertBeforeBodyClose(html, block) {
    if (/<\/body>/i.test(html)) {
        return html.replace(/<\/body>/i, "".concat(block, "\n</body>"));
    }
    return "".concat(html, "\n").concat(block, "\n");
}
function insertAfterSurface(html, surface, block) {
    var at = surface.start + surface.html.length;
    if (isInsideScriptOrStyle(html, at) || !isSafeHtmlInsertPoint(html, at)) {
        var close_1 = html.toLowerCase().indexOf("</script>", at);
        if (isInsideScriptOrStyle(html, at) && close_1 >= 0) {
            at = close_1 + "</script>".length;
            if (isSafeHtmlInsertPoint(html, at)) {
                return "".concat(html.slice(0, at), "\n").concat(block, "\n").concat(html.slice(at));
            }
        }
        return insertBeforeBodyClose(html, block);
    }
    return "".concat(html.slice(0, at), "\n").concat(block, "\n").concat(html.slice(at));
}
function extractBalancedDiv(source, start) {
    if (!/^<div\b/i.test(source.slice(start)))
        return null;
    var depth = 0;
    var re = /<\/?div\b[^>]*>/gi;
    re.lastIndex = start;
    var match;
    while ((match = re.exec(source))) {
        if (/^<\//.test(match[0])) {
            depth -= 1;
            if (depth === 0) {
                var end = match.index + match[0].length;
                return { end: end, html: source.slice(start, end) };
            }
            continue;
        }
        if (!/\/>$/.test(match[0]))
            depth += 1;
    }
    return null;
}
/**
 * 自动补的操作弹窗若被插进其它标签中间（会露出 class="…" 原文、多层弹窗叠在一起），
 * 整段抽出并挂回宿主屏后面。
 */
function repairMisplacedAutoActionOverlays(html) {
    var _a;
    var next = String(html || "");
    if (!/\bdata-pm-auto-action=/.test(next))
        return next;
    var extracted = [];
    var takeBlock = function (start, cutFrom) {
        var _a, _b;
        var block = extractBalancedDiv(next, start);
        if (!block)
            return false;
        var parent = ((_b = (_a = block.html.match(/\bdata-parent-screen=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim()) ||
            "";
        extracted.push({ html: block.html.trim(), parentScreenId: parent });
        next = "".concat(next.slice(0, cutFrom)).concat(next.slice(block.end));
        return true;
    };
    var openRe = /<div\b[^>]*\bdata-pm-auto-action=["'][^"']+["'][^>]*>/gi;
    var guard = 0;
    while (guard < 40) {
        guard += 1;
        openRe.lastIndex = 0;
        var moved = false;
        var hit = void 0;
        while ((hit = openRe.exec(next))) {
            var start = hit.index;
            var before = next.slice(Math.max(0, start - 240), start);
            var lastLt = before.lastIndexOf("<");
            var lastGt = before.lastIndexOf(">");
            var insideOpenTag = lastLt > lastGt;
            var brokenPartialTag = /<[a-z][\w:-]*\s+$/i.test(before);
            var brokenAttrBleed = /<(?:span|div|p|td|th|label)\b[^>]*$/i.test(before);
            if (!insideOpenTag && !brokenPartialTag && !brokenAttrBleed)
                continue;
            var cutFrom = start;
            var partial = before.match(/<[a-z][\w:-]*(?:\s+[^<>]*)?$/i);
            if (partial)
                cutFrom = start - partial[0].length;
            if (!takeBlock(start, cutFrom))
                continue;
            moved = true;
            break;
        }
        if (!moved)
            break;
    }
    // 半截标签修好后，同一段里连续的自动弹窗仍夹在正文中：
    // 一直抽到「属性漏成可见文字」之前。
    var bleedAt = next.search(/(^|>)\s*class="[^"]+"\s+id="[^"]+"/m);
    if (bleedAt >= 0) {
        var windowHtml = next.slice(Math.max(0, bleedAt - 12000), bleedAt);
        var localOpens = __spreadArray([], windowHtml.matchAll(/<div\b[^>]*\bdata-pm-auto-action=["'][^"']+["'][^>]*>/gi), true);
        for (var _i = 0, _b = localOpens.reverse(); _i < _b.length; _i++) {
            var local = _b[_i];
            var start = Math.max(0, bleedAt - 12000) + (local.index || 0);
            takeBlock(start, start);
        }
    }
    // 属性漏成可见文字：`class="om-desc__v" id="x" ...&gt;—</div>`
    next = next.replace(/(^|>)\s*class="([^"]+)"\s+id="([^"]+)"([^<]*?)(?:&gt;|>)([^<]*)<\/(?:div|span)>/gm, function (_all, lead, cls, id, rest, text) {
        var tag = /\bom-desc__v\b|\bdetail-value\b/i.test(cls) ? "span" : "div";
        var attrs = rest.replace(/&quot;/g, '"').trim();
        return "".concat(lead, "<").concat(tag, " class=\"").concat(cls, "\" id=\"").concat(id, "\"").concat(attrs ? " ".concat(attrs) : "", ">").concat(text, "</").concat(tag, ">");
    });
    // 清掉抽出弹窗后残留的 `</span></div>` 错配闭合
    next = next.replace(/(<span\b[^>]*>\s*<\/span>)\s*<\/span>\s*<\/div>/gi, "$1");
    if (!extracted.length)
        return next;
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(next);
    var knownIds = existingIds(next);
    var placed = new Set();
    var _loop_1 = function (item) {
        var id = ((_a = item.html.match(/\bid=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
        if (id && (placed.has(id) || knownIds.has(id)))
            return "continue";
        if (id) {
            placed.add(id);
            knownIds.add(id);
        }
        var host = surfaces.find(function (surface) {
            return surface.kind === "screen" &&
                surface.id &&
                surface.id === item.parentScreenId;
        });
        if (host) {
            next = insertAfterSurface(next, host, item.html);
        }
        else {
            next = insertBeforeBodyClose(next, item.html);
        }
    };
    for (var _c = 0, extracted_1 = extracted; _c < extracted_1.length; _c++) {
        var item = extracted_1[_c];
        _loop_1(item);
    }
    return next;
}
function existingIds(html) {
    var ids = new Set();
    for (var _i = 0, _a = String(html || "").matchAll(/(?:^|\s)id=["']([^"']+)["']/gi); _i < _a.length; _i++) {
        var match = _a[_i];
        if (match[1])
            ids.add(match[1]);
    }
    return ids;
}
function modalMatchesKind(surface, kind) {
    var _a;
    var title = String(surface.title || "").trim();
    // 开标签里常有很长 style，前 500 字可能还没到标题；单独抽 modal-title。
    var titled = stripTags(((_a = surface.html.match(/<(?:div|h[1-6]|span)\b[^>]*\b(?:modal-title|drawer-title|dialog-title)\b[^>]*>([\s\S]*?)<\//i)) === null || _a === void 0 ? void 0 : _a[1]) || "");
    var head = stripTags(surface.html.slice(0, 1200));
    var id = String(surface.id || "");
    var blob = "".concat(title, " ").concat(titled, " ").concat(head, " ").concat(id);
    if (kind === "detail")
        return /详情|查看|(^|[-_])detail($|[-_])/i.test(blob);
    if (kind === "delete")
        return /删除|确认删除|移除|(^|[-_])delete($|[-_])/i.test(blob);
    if (kind === "add")
        return /新增|新建|添加|创建|(^|[-_])(add|create|new)($|[-_])/i.test(blob);
    if (kind === "import")
        return /导入|(^|[-_])import($|[-_])/i.test(blob);
    if (kind === "export")
        return /导出|(^|[-_])export($|[-_])/i.test(blob);
    if (kind === "edit")
        return /编辑|修改|(^|[-_])edit($|[-_])/i.test(blob);
    return false;
}
function pickModalForKind(surfaces, scope, screenId, kind) {
    var sameScope = surfaces.filter(function (surface) {
        return (surface.kind === "modal" || surface.kind === "drawer") &&
            surface.id &&
            String(surface.scope || "").trim() === scope;
    });
    var owned = sameScope.filter(function (surface) {
        return !surface.parentScreenId || surface.parentScreenId === screenId;
    });
    var preferredId = "".concat(screenId, "-").concat(kind);
    var byPreferred = owned.find(function (surface) { return surface.id === preferredId; }) ||
        sameScope.find(function (surface) { return surface.id === preferredId; });
    if (byPreferred)
        return byPreferred;
    // 只按标题/种类匹配复用；不要「同屏只剩一个弹窗就全塞进去」，
    // 否则删除会误绑到详情弹窗。
    return (owned.find(function (surface) { return modalMatchesKind(surface, kind); }) ||
        sameScope.find(function (surface) { return modalMatchesKind(surface, kind); }));
}
function buildModalHtml(input) {
    var title = ACTION_TITLE[input.kind];
    var body = input.kind === "delete"
        ? "<p>\u786E\u8BA4\u5220\u9664\u8BE5\u6761\u8BB0\u5F55\u5417\uFF1F\u6B64\u64CD\u4F5C\u4EC5\u7528\u4E8E\u539F\u578B\u6F14\u793A\u3002</p>"
        : input.kind === "import"
            ? "<p>\u6309\u6A21\u677F\u6574\u7406\u540E\u4E0A\u4F20\u3002\u652F\u6301 .xlsx / .xls\u3002</p><label class=\"file-upload\">\u70B9\u51FB\u9009\u62E9\u6587\u4EF6\uFF0C\u6216\u5C06\u6587\u4EF6\u62D6\u5230\u6B64\u5904</label>"
            : input.kind === "export"
                ? "<p>\u786E\u8BA4\u5BFC\u51FA\u5F53\u524D\u5217\u8868\u6570\u636E\uFF1F</p>"
                : "<div class=\"detail-grid\"><div class=\"detail-item\"><div class=\"detail-label\">\u793A\u4F8B\u5B57\u6BB5</div><div class=\"detail-value\">\u793A\u4F8B\u503C</div></div></div>";
    var footer = input.kind === "delete"
        ? "<button type=\"button\" class=\"btn secondary\" onclick=\"closeModal('".concat(escapeAttr(input.id), "')\">\u53D6\u6D88</button><button type=\"button\" class=\"btn primary\" onclick=\"closeModal('").concat(escapeAttr(input.id), "')\">\u5220\u9664</button>")
        : "<button type=\"button\" class=\"btn primary\" onclick=\"closeModal('".concat(escapeAttr(input.id), "')\">\u5173\u95ED</button>");
    // 遮罩(.modal) + 白底面板(.modal-dialog)：避免千问把 .modal 写成全屏遮罩后，
    // 标题/按钮直接铺在遮罩上散落全屏。
    return "<div class=\"modal\" id=\"".concat(escapeAttr(input.id), "\" data-scope=\"").concat(escapeAttr(input.scope), "\" data-parent-screen=\"").concat(escapeAttr(input.parentScreenId), "\" data-title=\"").concat(escapeAttr(title), "\" data-pm-auto-action=\"").concat(escapeAttr(input.kind), "\">\n  <div class=\"modal-dialog\">\n    <div class=\"modal-header\"><div class=\"modal-title\">").concat(escapeAttr(title), "</div><button type=\"button\" class=\"close-btn\" onclick=\"closeModal('").concat(escapeAttr(input.id), "')\">\u00D7</button></div>\n    <div class=\"modal-body\">").concat(body, "</div>\n    <div class=\"modal-footer\">").concat(footer, "</div>\n  </div>\n</div>");
}
function wireButton(buttonHtml, modalId) {
    var openCall = "openModal('".concat(modalId, "')");
    if (/\bonclick\s*=/i.test(buttonHtml)) {
        return buttonHtml.replace(/\bonclick\s*=\s*(["'])([\s\S]*?)\1/i, function (_full, quote, code) {
            var nextCode = /\b[\w$]*(?:openModal|showModal|openDrawer|pmOpenBoundSurface)\s*\(/i.test(code)
                ? code.replace(/\b[\w$]*(?:openModal|showModal|openDrawer|pmOpenBoundSurface)\s*\(\s*['"][^'"]*['"]\s*\)/i, openCall)
                : "".concat(openCall, ";").concat(code);
            return "onclick=".concat(quote).concat(nextCode).concat(quote);
        });
    }
    return buttonHtml.replace(/^<(button|a)\b/i, "<$1 onclick=\"".concat(openCall, "\""));
}
function allocateModalId(screenId, kind, used, existingModalIds) {
    var base = "".concat(screenId, "-").concat(kind).replace(/\s+/g, "-");
    // 已有同名弹窗时必须复用，禁止再造 -hash 副本（会触发「同一业务弹窗重复定义」）。
    if (existingModalIds.has(base) || !used.has(base)) {
        used.add(base);
        return base;
    }
    var hash = (0, node_crypto_1.createHash)("sha256")
        .update("".concat(base, ":").concat(used.size))
        .digest("hex")
        .slice(0, 8);
    var next = "".concat(base, "-").concat(hash);
    used.add(next);
    return next;
}
/** 列出仍无法点开真实弹窗/详情的操作按钮（校验用）。 */
function listBrokenActionInteractions(html) {
    var source = String(html || "");
    var ids = existingIds(source);
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(source);
    var broken = [];
    for (var _i = 0, surfaces_1 = surfaces; _i < surfaces_1.length; _i++) {
        var screen_1 = surfaces_1[_i];
        if (screen_1.kind !== "screen" || !screen_1.id)
            continue;
        for (var _a = 0, _b = listActionButtons(screen_1.html); _a < _b.length; _a++) {
            var button = _b[_a];
            if (button.target && ids.has(button.target))
                continue;
            broken.push({
                label: button.label,
                kind: button.kind,
                screenId: screen_1.id,
                scope: String(screen_1.scope || "").trim(),
                reason: button.target
                    ? "\u6253\u5F00\u76EE\u6807\u4E0D\u5B58\u5728\uFF1A".concat(button.target)
                    : "缺少点击打开弹窗/详情",
            });
        }
    }
    return broken;
}
function retargetDanglingOverlayCalls(html) {
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
    var ids = existingIds(html);
    var next = html;
    var dangling = new Set();
    for (var _i = 0, _a = next.matchAll(/\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer)\s*\(\s*['"]([^'"]+)['"]/gi); _i < _a.length; _i++) {
        var match = _a[_i];
        var id = String(match[1] || "").trim();
        if (id && !ids.has(id))
            dangling.add(id);
    }
    var _loop_2 = function (missing) {
        var owner = surfaces.find(function (surface) {
            return (surface.kind === "modal" || surface.kind === "drawer") &&
                surface.id &&
                (surface.html.includes("'".concat(missing, "'")) ||
                    surface.html.includes("\"".concat(missing, "\"")));
        }) ||
            surfaces.find(function (surface) {
                return (surface.kind === "modal" || surface.kind === "drawer") &&
                    surface.id &&
                    /detail|详情/i.test(missing) &&
                    modalMatchesKind(surface, "detail");
            });
        if (!(owner === null || owner === void 0 ? void 0 : owner.id))
            return "continue";
        var escaped = missing.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        next = next.replace(new RegExp("(\\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer)\\s*\\(\\s*['\"])".concat(escaped, "(['\"])"), "gi"), "$1".concat(owner.id, "$2"));
    };
    for (var _b = 0, dangling_1 = dangling; _b < dangling_1.length; _b++) {
        var missing = dangling_1[_b];
        _loop_2(missing);
    }
    return next;
}
/**
 * 自动补全操作交互：缺弹窗就建，缺绑定或绑错就改到可用目标。
 * 不要求固定函数名；统一落到预览层已提供的 openModal/closeModal。
 */
function ensureActionOverlayInteractions(html) {
    var next = (0, prototypeAutoActionRepair_js_1.repairDuplicateAutoActionBindings)(String(html || ""));
    if (!next.trim())
        return next;
    var _loop_3 = function (round) {
        var before = next;
        var ids = existingIds(next);
        var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(next);
        var existingModalIds = new Set(surfaces
            .filter(function (surface) {
            return (surface.kind === "modal" || surface.kind === "drawer") &&
                surface.id;
        })
            .map(function (surface) { return surface.id; }));
        var plannedModals = [];
        var plannedIds = new Set();
        var buttonEdits = [];
        var _loop_4 = function (screen_2) {
            if (screen_2.kind !== "screen" || !screen_2.id)
                return "continue";
            var scope = String(screen_2.scope || "").trim() || screen_2.id;
            var buttons = listActionButtons(screen_2.html);
            if (!buttons.length)
                return "continue";
            var modalIdByKind = new Map();
            var ensureKind = function (kind) {
                var cached = modalIdByKind.get(kind);
                if (cached)
                    return cached;
                var existing = pickModalForKind(surfaces, scope, screen_2.id, kind);
                if (existing === null || existing === void 0 ? void 0 : existing.id) {
                    modalIdByKind.set(kind, existing.id);
                    return existing.id;
                }
                var planned = plannedModals.find(function (item) { return item.parentScreenId === screen_2.id && item.kind === kind; });
                if (planned) {
                    modalIdByKind.set(kind, planned.id);
                    return planned.id;
                }
                var id = allocateModalId(screen_2.id, kind, ids, existingModalIds);
                // 已有同名弹窗：只改绑定，不再插入第二份 HTML。
                if (!existingModalIds.has(id)) {
                    plannedIds.add(id);
                    plannedModals.push({
                        id: id,
                        scope: scope,
                        parentScreenId: screen_2.id,
                        kind: kind,
                    });
                    existingModalIds.add(id);
                }
                modalIdByKind.set(kind, id);
                return id;
            };
            for (var _d = 0, buttons_1 = buttons; _d < buttons_1.length; _d++) {
                var button = buttons_1[_d];
                // An authored handler can open a drawer indirectly, navigate, download
                // or use a delegated listener. Never manufacture a second modal from
                // its label, particularly when this is only a partial page delivery.
                if (/\bonclick\s*=\s*(["'])\s*\S[\s\S]*?\1/i.test(button.full) ||
                    /\bdisabled(?:\s|=|>)/i.test(button.full) ||
                    /\baddEventListener\s*\(|\.onclick\s*=/.test(next))
                    continue;
                var targetOk = Boolean(button.target && ids.has(button.target));
                if (targetOk)
                    continue;
                var modalId = ensureKind(button.kind);
                // 行内已是自定义打开函数（如 t2120OpenDelete），且删除/详情弹窗已存在：
                // 只复用弹窗，不改写 onclick，避免误造第二份「删除确认」。
                if (/\bonclick\s*=/i.test(button.full) &&
                    !button.target &&
                    existingModalIds.has(modalId)) {
                    continue;
                }
                var wired = wireButton(button.full, modalId);
                if (wired !== button.full) {
                    buttonEdits.push({
                        from: button.full,
                        to: wired,
                        screenStart: screen_2.start,
                        screenEnd: screen_2.start + screen_2.html.length,
                    });
                }
            }
        };
        for (var _i = 0, surfaces_2 = surfaces; _i < surfaces_2.length; _i++) {
            var screen_2 = surfaces_2[_i];
            _loop_4(screen_2);
        }
        // 只在真实 DOM 区间替换，且从后往前，避免脚本字符串里的同名按钮被改到。
        for (var _a = 0, _b = buttonEdits.reverse(); _a < _b.length; _a++) {
            var edit = _b[_a];
            var at = lastIndexOutsideScript(next, edit.from, edit.screenStart, edit.screenEnd);
            if (at < 0)
                continue;
            next = "".concat(next.slice(0, at)).concat(edit.to).concat(next.slice(at + edit.from.length));
        }
        if (plannedModals.length) {
            var latest = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(next);
            var latestIds = existingIds(next);
            var _loop_5 = function (plan) {
                if (latestIds.has(plan.id))
                    return "continue";
                var host = latest.find(function (surface) {
                    return surface.kind === "screen" && surface.id === plan.parentScreenId;
                });
                var block = buildModalHtml(plan);
                if (host) {
                    next = insertAfterSurface(next, host, block);
                }
                else if (/<\/body>/i.test(next)) {
                    next = next.replace(/<\/body>/i, "".concat(block, "\n</body>"));
                }
                else {
                    next += "\n".concat(block, "\n");
                }
                latestIds.add(plan.id);
            };
            for (var _c = 0, plannedModals_1 = plannedModals; _c < plannedModals_1.length; _c++) {
                var plan = plannedModals_1[_c];
                _loop_5(plan);
            }
        }
        next = retargetDanglingOverlayCalls(next);
        if (next === before)
            return "break";
    };
    for (var round = 0; round < 3; round += 1) {
        var state_1 = _loop_3(round);
        if (state_1 === "break")
            break;
    }
    return next;
}
function overlaySemanticKey(surface) {
    var _a;
    var titled = stripTags(((_a = surface.html.match(/<(?:div|h[1-6]|span)\b[^>]*\b(?:modal-title|drawer-title|dialog-title)\b[^>]*>([\s\S]*?)<\//i)) === null || _a === void 0 ? void 0 : _a[1]) || "") ||
        String(surface.title || "").trim() ||
        stripTags(surface.html.slice(0, 800));
    var title = titled.replace(/\s+/g, "").toLowerCase();
    if (!title)
        return "";
    return [
        surface.kind,
        String(surface.parentScreenId || "").trim().toLowerCase(),
        String(surface.scope || "").replace(/\s+/g, "").toLowerCase(),
        title.slice(0, 40),
    ].join("\u0000");
}
function overlayKeepScore(surface, html) {
    var id = String(surface.id || "");
    var score = 0;
    if (id && (html.includes("'".concat(id, "'")) || html.includes("\"".concat(id, "\""))))
        score += 100;
    if (id && !/-[a-f0-9]{6,8}$/i.test(id))
        score += 40;
    if (!/\bdata-pm-auto-action=/.test(surface.html))
        score += 20;
    if (/\bmodal-dialog\b/.test(surface.html))
        score += 5;
    score += Math.min(surface.html.length, 4000) / 4000;
    return score;
}
/**
 * 同一宿主、同一范围、同一标题的弹窗只保留一个。
 * 生成或自动补全偶发造出两份「删除确认」时，保存前静默合并，避免甩技术报错给用户。
 */
function dedupeSemanticPrototypeOverlays(html) {
    var next = String(html || "");
    if (!next.trim())
        return next;
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(next).filter(function (surface) { return surface.kind === "modal" || surface.kind === "drawer"; });
    var groups = new Map();
    for (var _i = 0, surfaces_3 = surfaces; _i < surfaces_3.length; _i++) {
        var surface = surfaces_3[_i];
        var key = overlaySemanticKey(surface);
        if (!key || !surface.id)
            continue;
        var list = groups.get(key) || [];
        list.push(surface);
        groups.set(key, list);
    }
    var removals = [];
    for (var _a = 0, _b = groups.values(); _a < _b.length; _a++) {
        var group = _b[_a];
        if (group.length < 2)
            continue;
        var ranked = __spreadArray([], group, true).sort(function (a, b) { return overlayKeepScore(b, next) - overlayKeepScore(a, next); });
        var keep = ranked[0];
        for (var _c = 0, _d = ranked.slice(1); _c < _d.length; _c++) {
            var drop = _d[_c];
            if (!drop.id || drop.id === keep.id)
                continue;
            removals.push({
                start: drop.start,
                end: drop.start + drop.html.length,
                fromId: drop.id,
                toId: keep.id,
            });
        }
    }
    if (!removals.length)
        return next;
    for (var _e = 0, _f = removals.sort(function (a, b) { return b.start - a.start; }); _e < _f.length; _e++) {
        var removal = _f[_e];
        next = "".concat(next.slice(0, removal.start)).concat(next.slice(removal.end));
        var escaped = removal.fromId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        next = next.replace(new RegExp("(\\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer|pmOpenBoundSurface)\\s*\\(\\s*['\"])".concat(escaped, "(['\"])"), "gi"), "$1".concat(removal.toId, "$2"));
    }
    return next;
}
