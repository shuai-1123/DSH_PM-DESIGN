"use strict";
/** 从需求清单 / PRD 解析「影响范围」条目标题（与前端左侧目录同源） */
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
exports.removePrdImpactScopeModules = removePrdImpactScopeModules;
exports.removePrdScopeSection = removePrdScopeSection;
exports.parseImpactScopeTitles = parseImpactScopeTitles;
exports.migrateLegacyPrdImpactScopeSection = migrateLegacyPrdImpactScopeSection;
exports.validatePrdImpactScopeStructure = validatePrdImpactScopeStructure;
exports.validateScopedPrdImpactScopeUpdate = validateScopedPrdImpactScopeUpdate;
exports.formatPrdScopeInstruction = formatPrdScopeInstruction;
var impactScope_ts_1 = require("../../web/src/impactScope.ts");
function stripScopeTitle(s) {
    return s
        .replace(/[#*_`]/g, "")
        .replace(/^[一二三四五六七八九十百零]+[、,.．]\s*/, "")
        .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
        .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
        .trim();
}
function headingLevel(line) {
    var m = line.match(/^(#{1,6})\s+/);
    return m ? m[1].length : 0;
}
/** 支持 ## / **粗体** / 纯文本「三、影响范围」 */
function findImpactScopeBounds(lines) {
    for (var i = 0; i < lines.length; i++) {
        var m = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
        if (!m)
            continue;
        var title = stripScopeTitle(m[2]);
        if (!/^影响范围/.test(title))
            continue;
        var sectionLevel = m[1].length;
        var end = lines.length;
        for (var j = i + 1; j < lines.length; j++) {
            var lvl = headingLevel(lines[j]);
            if (lvl > 0 && lvl <= sectionLevel) {
                end = j;
                break;
            }
        }
        return { start: i + 1, end: end, sectionLevel: sectionLevel };
    }
    for (var i = 0; i < lines.length; i++) {
        var bm = lines[i].match(/^\*\*(.+?)\*\*\s*$/);
        if (!bm)
            continue;
        var title = stripScopeTitle(bm[1]);
        if (!/^影响范围/.test(title))
            continue;
        var end = lines.length;
        for (var j = i + 1; j < lines.length; j++) {
            var line = lines[j].trim();
            var hm = line.match(/^(#{1,6})\s+/);
            if (hm && hm[1].length <= 2) {
                end = j;
                break;
            }
            var nextBold = line.match(/^\*\*(.+?)\*\*\s*$/);
            if (nextBold && !/^影响范围/.test(stripScopeTitle(nextBold[1]))) {
                end = j;
                break;
            }
        }
        return { start: i + 1, end: end, sectionLevel: 3 };
    }
    for (var i = 0; i < lines.length; i++) {
        var t = lines[i].trim();
        var m = t.match(/^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*(影响范围.*)$/);
        if (!m)
            continue;
        var end = lines.length;
        for (var j = i + 1; j < lines.length; j++) {
            var next = lines[j].trim();
            if (/^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*\S/.test(next) ||
                /^#{1,2}\s+\S/.test(next)) {
                end = j;
                break;
            }
        }
        return { start: i + 1, end: end, sectionLevel: 2 };
    }
    return null;
}
function scopeModuleKey(value) {
    return stripScopeTitle(String(value || ""))
        .replace(/\s+/g, "")
        .replace(/(?:主页|页面|页)$/u, "")
        .toLowerCase();
}
/**
 * 用户显式删除影响范围时，同步从 PRD 的“影响功能模块”目录移除对应项。
 */
function removePrdImpactScopeModules(prd, titles) {
    var _a;
    var source = String(prd || "");
    var lines = source.split(/\r?\n/);
    var bounds = findImpactScopeBounds(lines);
    var targetKeys = new Set(titles.map(scopeModuleKey).filter(Boolean));
    if (!bounds || !targetKeys.size)
        return { content: source, removed: false };
    var splitRow = function (row) {
        var cells = row.split("|").map(function (cell) { return cell.trim(); });
        return cells[0] === "" && cells.at(-1) === ""
            ? cells.slice(1, -1)
            : cells.filter(Boolean);
    };
    var removedIndexes = new Set();
    var body = lines.slice(bounds.start, bounds.end);
    var tableHeader = body.findIndex(function (line) {
        if (!/^\s*\|/.test(line))
            return false;
        return splitRow(line).some(function (cell) {
            return /影响功能模块|影响模块|功能模块/.test(cell);
        });
    });
    if (tableHeader >= 0) {
        var header = splitRow(body[tableHeader]);
        var moduleIndex = header.findIndex(function (cell) {
            return /影响功能模块|影响模块|功能模块/.test(cell);
        });
        for (var index = tableHeader + 1; index < body.length; index++) {
            var raw = body[index] || "";
            if (!/^\s*\|/.test(raw))
                continue;
            if (/^\s*\|?\s*:?-{2,}/.test(raw))
                continue;
            var module_1 = splitRow(raw)[moduleIndex] || "";
            if (targetKeys.has(scopeModuleKey(module_1))) {
                removedIndexes.add(bounds.start + index);
            }
        }
    }
    else {
        for (var index = bounds.start; index < bounds.end; index++) {
            var match = (_a = lines[index]) === null || _a === void 0 ? void 0 : _a.match(/影响功能模块\s*[:：]\s*(.*?)\s*$/);
            if (!match || !targetKeys.has(scopeModuleKey(match[1])))
                continue;
            removedIndexes.add(index);
            // 清理该记录相邻的端口/影响点字段，但不触碰其它模块或详细章节。
            var previous = index - 1;
            if (previous >= bounds.start && /^\s*端口\s*[:：]/.test(lines[previous] || "")) {
                removedIndexes.add(previous);
            }
            for (var cursor = index + 1; cursor < bounds.end; cursor++) {
                var text = (lines[cursor] || "").trim();
                if (!text)
                    continue;
                if (/影响功能模块\s*[:：]/.test(text))
                    break;
                if (/^影响点\s*[:：]/.test(text))
                    removedIndexes.add(cursor);
                break;
            }
        }
    }
    if (!removedIndexes.size)
        return { content: source, removed: false };
    var content = lines
        .filter(function (_, index) { return !removedIndexes.has(index); })
        .join("\n")
        .replace(/\n{3,}/g, "\n\n");
    return { content: content, removed: content !== source };
}
/** Remove only the detailed PRD section belonging to the deleted scope. */
function removePrdScopeSection(prd, scopeId, titles) {
    var source = String(prd || "");
    var lines = source.split(/\r?\n/);
    var targetKeys = new Set(titles.map(scopeModuleKey).filter(Boolean));
    var scopeMarker = scopeId.trim();
    var directoryBounds = findImpactScopeBounds(lines);
    var start = -1;
    var level = 0;
    var _loop_1 = function (i) {
        var match = lines[i].match(/^(#{2,6})\s+(.+?)\s*$/);
        if (!match)
            return "continue";
        if (directoryBounds && i >= directoryBounds.start && i < directoryBounds.end)
            return "continue";
        var nextHeading = lines.slice(i + 1).findIndex(function (line) { return headingLevel(line) > 0 && headingLevel(line) <= match[1].length; });
        var end_1 = nextHeading < 0 ? lines.length : i + 1 + nextHeading;
        var hasMarker = Boolean(scopeMarker && lines.slice(i + 1, end_1).some(function (line) { var _a; return ((_a = line.match(/<!--\s*scope_id:\s*([^\s>]+)\s*-->/)) === null || _a === void 0 ? void 0 : _a[1]) === scopeMarker; }));
        if (!hasMarker && !targetKeys.has(scopeModuleKey(match[2])))
            return "continue";
        start = i;
        level = match[1].length;
        return "break";
    };
    for (var i = 0; i < lines.length; i++) {
        var state_1 = _loop_1(i);
        if (state_1 === "break")
            break;
    }
    if (start < 0)
        return { content: source, removed: false };
    var end = lines.length;
    for (var i = start + 1; i < lines.length; i++) {
        var nextLevel = headingLevel(lines[i]);
        if (nextLevel > 0 && nextLevel <= level) {
            end = i;
            break;
        }
    }
    var content = __spreadArray(__spreadArray([], lines.slice(0, start), true), lines.slice(end), true).join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trimEnd();
    return { content: content, removed: content !== source };
}
/**
 * 从文档「影响范围」区块解析条目标题。
 * 支持：影响功能模块: xxx / Markdown 表 / 列表 / ### 子标题。
 */
function parseImpactScopeTitles(doc, _options) {
    var text = (doc || "").trim();
    if (!text)
        return [];
    var lines = text.split(/\r?\n/);
    var bounds = findImpactScopeBounds(lines);
    if (!bounds)
        return [];
    var start = bounds.start, end = bounds.end, sectionLevel = bounds.sectionLevel;
    var body = lines.slice(start, end);
    var titles = [];
    var seen = new Set();
    var push = function (raw) {
        var clean = stripScopeTitle(raw
            .replace(/^\[(?: |x|X)\]\s*/, "")
            .replace(/^[*\-+]\s*/, "")
            .replace(/^\d+[.)]\s*/, "")
            .trim());
        if (!clean ||
            /^(不做|out\s*of\s*scope|备注|说明|端口|影响点)/i.test(clean)) {
            return;
        }
        var trimmed = clean
            .replace(/^(?:WEB|Web|web|移动|APP|小程序)\s*端?\s*[\/|｜]\s*/i, "")
            .trim();
        if (!trimmed || trimmed.length > 60)
            return;
        var key = trimmed.replace(/\s+/g, "").toLowerCase();
        if (!key || seen.has(key))
            return;
        seen.add(key);
        titles.push(trimmed);
    };
    // PRD 与前端目录共用同一个模块解析器；传入 options 表示 PRD 严格模式，
    // 即使模块为空也不再降级到小标题或列表。
    var moduleTitles = (0, impactScope_ts_1.parsePrdImpactScopes)(doc).map(function (item) { return item.title; });
    if (moduleTitles.length || _options)
        return moduleTitles;
    // 3) ### 子标题
    var hasSub = false;
    for (var _i = 0, body_1 = body; _i < body_1.length; _i++) {
        var line = body_1[_i];
        var hm = line.match(/^(#{3,6})\s+(.+?)\s*$/);
        if (hm && hm[1].length > sectionLevel) {
            hasSub = true;
            push(hm[2]);
        }
    }
    if (hasSub)
        return titles;
    // 4) 列表
    for (var _a = 0, body_2 = body; _a < body_2.length; _a++) {
        var line = body_2[_a];
        var lm = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/);
        if (lm) {
            if (/^引用/.test(lm[1].trim()))
                continue;
            push(lm[1]);
        }
    }
    return titles;
}
/**
 * 旧 PRD 一次性迁移：仅在完全缺少“影响范围”章节时，根据已固化绑定补目录表。
 * 不解析原型、不猜第一屏，也不改任何现有页面章节正文。
 */
function migrateLegacyPrdImpactScopeSection(prd, boundScopeTitles) {
    var source = String(prd || "").trim();
    if (!source)
        return source;
    var lines = source.split(/\r?\n/);
    if (findImpactScopeBounds(lines))
        return source;
    var titles = __spreadArray([], new Set(boundScopeTitles.map(function (title) { return stripScopeTitle(String(title || "")); }).filter(Boolean)), true);
    if (!titles.length)
        return source;
    var rows = titles
        .map(function (title) { return "| Web | ".concat(title, " | ").concat(title, "\u529F\u80FD |"); })
        .join("\n");
    var section = [
        "## 三、影响范围",
        "",
        "| 端口 | 影响功能模块 | 影响点 |",
        "| --- | --- | --- |",
        rows,
    ].join("\n");
    var firstHeadingEnd = lines.findIndex(function (line, index) { return index > 0 && /^#{1,2}\s+/.test(line); });
    if (firstHeadingEnd > 0) {
        return __spreadArray(__spreadArray(__spreadArray([], lines.slice(0, firstHeadingEnd), true), [
            "",
            section,
            ""
        ], false), lines.slice(firstHeadingEnd), true).join("\n").replace(/\n{3,}/g, "\n\n");
    }
    return "".concat(source, "\n\n").concat(section);
}
/**
 * 严格校验 PRD 影响范围：目录来自模块，但每行仍必须有非空、唯一的影响点，
 * 且每个模块必须存在同名页面章节。失败时禁止静默降级到影响点/第一屏。
 */
function validatePrdImpactScopeStructure(prd) {
    var lines = String(prd || "").split(/\r?\n/);
    var bounds = findImpactScopeBounds(lines);
    if (!bounds) {
        // 允许“页面型 PRD”不写影响范围章节：首次绑定时由页面标题建立
        // scope_id。只要确实能解析出页面章节，就不要求虚构影响点表。
        var pageTitles = (0, impactScope_ts_1.parsePrdPageScopes)(prd)
            .map(function (page) { return page.title; })
            .filter(Boolean);
        if (pageTitles.length) {
            return { ok: true, modules: __spreadArray([], new Set(pageTitles), true), errors: [] };
        }
        return { ok: false, modules: [], errors: ["缺少 PRD「影响范围」章节"] };
    }
    var body = lines.slice(bounds.start, bounds.end);
    var rows = [];
    var splitRow = function (row) {
        var cells = row.split("|").map(function (cell) { return cell.trim(); });
        return cells[0] === "" && cells.at(-1) === ""
            ? cells.slice(1, -1)
            : cells.filter(Boolean);
    };
    var tableHeader = body.findIndex(function (line) {
        if (!/^\s*\|/.test(line))
            return false;
        return splitRow(line).some(function (cell) { return /影响功能模块|影响模块|功能模块/.test(cell); });
    });
    if (tableHeader >= 0) {
        var header = splitRow(body[tableHeader]);
        var moduleIdx = header.findIndex(function (cell) { return /影响功能模块|影响模块|功能模块/.test(cell); });
        var pointIdx = header.findIndex(function (cell) { return /^影响点$/.test(cell); });
        for (var index = tableHeader + 1; index < body.length; index++) {
            var raw = body[index].trim();
            if (!/^\|/.test(raw)) {
                if (rows.length)
                    break;
                continue;
            }
            if (/^\|?\s*:?-{2,}/.test(raw))
                continue;
            var cells = splitRow(raw);
            var module_2 = stripScopeTitle(cells[moduleIdx] || "");
            var point = pointIdx >= 0 ? stripScopeTitle(cells[pointIdx] || "") : "";
            if (module_2 || point)
                rows.push({ module: module_2, point: point, row: bounds.start + index + 1 });
        }
    }
    else {
        var current = null;
        for (var index = 0; index < body.length; index++) {
            var raw = body[index].trim();
            var moduleMatch = raw.match(/影响功能模块\s*[:：]\s*(.*?)\s*$/);
            if (moduleMatch) {
                if (current)
                    rows.push(current);
                current = {
                    module: stripScopeTitle(moduleMatch[1]),
                    point: "",
                    row: bounds.start + index + 1,
                };
                continue;
            }
            var pointMatch = raw.match(/影响点\s*[:：]\s*(.*?)\s*$/);
            if (pointMatch && current)
                current.point = stripScopeTitle(pointMatch[1]);
        }
        if (current)
            rows.push(current);
    }
    var errors = [];
    if (!rows.length)
        errors.push("影响范围内未找到「影响功能模块」");
    var pointSeen = new Set();
    for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
        var row = rows_1[_i];
        if (!row.module)
            errors.push("\u7B2C ".concat(row.row, " \u884C\u5F71\u54CD\u529F\u80FD\u6A21\u5757\u4E3A\u7A7A"));
        if (!row.point) {
            errors.push("\u300C".concat(row.module || "\u7B2C ".concat(row.row, " \u884C"), "\u300D\u7684\u5F71\u54CD\u70B9\u4E3A\u7A7A"));
            continue;
        }
        var pointKey = row.point.replace(/\s+/g, "").toLowerCase();
        if (pointSeen.has(pointKey))
            errors.push("\u5F71\u54CD\u70B9\u300C".concat(row.point, "\u300D\u91CD\u590D"));
        pointSeen.add(pointKey);
    }
    var modules = __spreadArray([], new Set(rows.map(function (row) { return row.module; }).filter(Boolean)), true);
    var chapterTitles = lines
        .map(function (line) {
        var md = line.match(/^#{2}\s+(.+?)\s*$/);
        if (md)
            return stripScopeTitle(md[1]);
        var plain = line.trim().match(/^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*(\S.+)$/);
        return plain ? stripScopeTitle(plain[1]) : "";
    })
        .filter(Boolean);
    var compatible = function (a, b) {
        var norm = function (value) {
            return value.replace(/\s+/g, "").replace(/(?:主页|页面|页)$/u, "").toLowerCase();
        };
        return Boolean(norm(a)) && norm(a) === norm(b);
    };
    var _loop_2 = function (module_3) {
        if (!chapterTitles.some(function (title) { return compatible(title, module_3); })) {
            errors.push("\u5F71\u54CD\u529F\u80FD\u6A21\u5757\u300C".concat(module_3, "\u300D\u627E\u4E0D\u5230\u540C\u540D PRD \u7AE0\u8282"));
        }
    };
    for (var _a = 0, modules_1 = modules; _a < modules_1.length; _a++) {
        var module_3 = modules_1[_a];
        _loop_2(module_3);
    }
    return { ok: errors.length === 0, modules: modules, errors: errors };
}
/**
 * 当页原型生成 PRD 时，只改当前影响范围章节。旧 PRD 的其它范围可能已有
 * 结构欠账；只要本轮没有产生新的结构错误，就不能让这些历史问题阻断当前页。
 * “全部原型”生成不使用此宽容入口，仍由 validatePrdImpactScopeStructure 全量验收。
 */
function validateScopedPrdImpactScopeUpdate(existingPrd, nextPrd) {
    var next = validatePrdImpactScopeStructure(nextPrd);
    if (next.ok)
        return __assign(__assign({}, next), { inheritedErrors: [] });
    var existing = validatePrdImpactScopeStructure(existingPrd);
    if (existing.ok)
        return __assign(__assign({}, next), { inheritedErrors: [] });
    var existingErrors = new Set(existing.errors);
    var introducedErrors = next.errors.filter(function (error) { return !existingErrors.has(error); });
    if (introducedErrors.length) {
        return {
            ok: false,
            modules: next.modules,
            errors: introducedErrors,
            inheritedErrors: next.errors.filter(function (error) { return existingErrors.has(error); }),
        };
    }
    return {
        ok: true,
        modules: next.modules,
        errors: [],
        inheritedErrors: next.errors,
    };
}
/** 生成写入 PRD Skill / 提示词的「必须按此拆章」说明 */
function formatPrdScopeInstruction(scopes) {
    if (!scopes.length) {
        return [
            "需求清单中尚未解析到「影响范围」条目。",
            "请先根据 Brief 推断 2～5 个页面/模块名，用 ## 精确作为二级标题拆章；",
            "并在文首用列表写出这些名称，便于后续原型 data-scope 对齐。",
        ].join("");
    }
    var list = scopes.map(function (s, i) { return "".concat(i + 1, ". ").concat(s); }).join("\n");
    return [
        "必须严格按下列「影响功能模块」生成目录与页面章节，且标题文字与下列名称完全一致（不要加「1、」编号前缀）：",
        list,
        "",
        "必须包含 `## 三、影响范围`，并使用表头 `| 端口 | 影响功能模块 | 影响点 |`；每个模块一行，影响点必填且不得重名。",
        "影响功能模块是目录唯一来源；禁止用影响点、其它章节或第一屏代替模块。",
        "",
        "拆章方式二选一：",
        "A. 推荐：每个影响范围单独一个二级标题 `## 条目原文`",
        "B. 亦可：在 `## 功能说明`（或同类章节）下，用三级标题 `### 条目原文`（文字仍须完全一致）",
        "",
        "禁止把它们合并进笼统的「功能需求」一大段而不出现同名标题；每一项都要有独立可验收描述。",
        "背景 / 方案评估等总述可以另写，但页面级章节标题必须能与影响范围逐字对齐。",
    ].join("\n");
}
