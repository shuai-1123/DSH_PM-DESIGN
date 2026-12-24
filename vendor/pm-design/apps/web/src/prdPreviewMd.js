"use strict";
/**
 * PRD 预览：对齐团队 PRD Skill +「样机申请流程」观感——
 * 升标题层级、把「字段名: 值」伪表转成 GFM 表格、补 mermaid。
 * 不写回数据库。
 */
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
exports.promotePrdPreviewHeadings = promotePrdPreviewHeadings;
exports.explodeInlinePrdFieldLines = explodeInlinePrdFieldLines;
exports.promotePrdFieldBlocksToTables = promotePrdFieldBlocksToTables;
exports.alignPrdImpactModulesToPageTitles = alignPrdImpactModulesToPageTitles;
exports.normalizePrdPreviewMd = normalizePrdPreviewMd;
var requirementsPreviewMd_1 = require("./requirementsPreviewMd");
/** 顶层大纲章（升为 ##） */
var PRD_H2_NAMES = [
    "业务背景",
    "需求背景",
    "背景与目标",
    "用户与场景",
    "影响范围",
    "需求流程",
    "需求清单",
    "产品解决方案",
    "功能说明",
    "数据需求",
    "全局规则与非功能",
    "全局规则",
    "风险与待决事项",
    "风险与待决",
    "方案取舍",
    "流程说明",
    "单据说明",
];
/** 页面内小节（升为 ### n、）——对齐样机申请 / 新 PRD Skill */
var PRD_H4_NAMES = [
    "功能入口",
    "功能列表",
    "查询条件",
    "操作说明",
    "数据状态说明",
    "表单说明",
    "规则说明",
    "异常处理",
    "异常说明",
    "状态流转",
    "验收标准",
    "权限说明",
    "弹窗",
    "弹窗 & 表单说明",
    "弹窗&表单说明",
];
/** 绝不能当成「影响范围页面名」的行 */
var NOT_PAGE_TITLE = /^(备注|列表字段|字段说明|字段名称|操作按钮|操作前|操作中|操作后|规则名称|规则说明|备注信息|异常校验|校验逻辑|端口|影响功能|影响点|补充影响|查询字段|组件类型|枚举值|查询规则|数据状态|类型|是否必填|输入规则|交互说明|形态|宿主|说明|入口|列表|详见|如下|数据对象|关键字段|事项|建议)/u;
function stripNumPrefix(title) {
    return title
        .replace(/^#{1,6}\s*/, "")
        // 先去掉 4.1 / 5.1、 这类点号序号（勿把「5.」误当成「5、」）
        .replace(/^\d+(?:\.\d+)+[、.．]?\s*/u, "")
        .replace(/^(?:[一二三四五六七八九十]+|\d+)[、．]\s*/u, "")
        .trim();
}
function isH2Name(title) {
    var t = stripNumPrefix(title);
    return PRD_H2_NAMES.some(function (n) { return t === n || t.startsWith(n + "：") || t === n; });
}
function isH4Name(title) {
    var t = stripNumPrefix(title)
        .replace(/（[^）]*）\s*$/u, "")
        .replace(/\([^)]*\)\s*$/u, "")
        .trim();
    return PRD_H4_NAMES.some(function (n) { return t === n || t.startsWith(n); });
}
function hasColon(s) {
    return /[：:]/.test(s);
}
function looksLikeBodyLine(trimmed) {
    if (!trimmed)
        return true;
    if (hasColon(trimmed) && NOT_PAGE_TITLE.test(trimmed))
        return true;
    if (NOT_PAGE_TITLE.test(trimmed))
        return true;
    if (/[。！？；…]/.test(trimmed))
        return true;
    if (/[,，]$/.test(trimmed))
        return true;
    if (/^\|/.test(trimmed) || /^[-*+]/.test(trimmed))
        return true;
    if (/^```/.test(trimmed))
        return true;
    return false;
}
function splitKv(line) {
    var m = line.match(/^([^：:]{1,24})\s*[：:]\s*(.*)$/u);
    if (!m)
        return null;
    return { key: m[1].trim(), value: m[2].trim() };
}
function hasSectionNumber(title) {
    // 1、功能入口 / 4.1 功能入口 / 5.1、采购单列表 / 4.1.1 表单
    return /^(?:\d+[、．]|\d+\.\d+(?:\.\d+)?[、．]?\s*)/u.test(String(title || "").trim());
}
/**
 * 预览用：把「1、业务背景」等升成 ## / ###（样机申请观感），
 * 并把错误的 #### 4.1.1 收成 ###；已是 ### 4.1 / ### 1、 的标题原样保留。
 */
function promotePrdPreviewHeadings(md) {
    var lines = String(md || "").split("\n");
    var out = [];
    var inFence = false;
    var sectionCounter = 0;
    var prevWasBlank = true;
    var pushHeading = function (level, title) {
        if (out.length && out[out.length - 1] !== "")
            out.push("");
        out.push("".concat("#".repeat(level), " ").concat(title));
        out.push("");
        prevWasBlank = true;
    };
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var trimmed = line.trim();
        if (/^```/.test(trimmed)) {
            inFence = !inFence;
            out.push(line);
            prevWasBlank = false;
            continue;
        }
        if (inFence) {
            out.push(line);
            prevWasBlank = false;
            continue;
        }
        if (!trimmed) {
            if (!prevWasBlank)
                out.push("");
            prevWasBlank = true;
            continue;
        }
        // 文首「PRD：产品名」
        if (out.length === 0 ||
            (out.every(function (l) { return !l.trim(); }) && !trimmed.startsWith("#"))) {
            var titleHit = trimmed.match(/^PRD\s*[：:]\s*(.+)$/i);
            if (titleHit) {
                pushHeading(1, titleHit[1].trim());
                continue;
            }
        }
        var atx = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (atx) {
            var level = atx[1].length;
            var title = atx[2].trim();
            var bare = stripNumPrefix(title);
            if (level <= 2) {
                sectionCounter = 0;
                pushHeading(level, title);
                continue;
            }
            // ### ：已有 1、 / 4.1 / 5.2、 等序号 → 原样保留（样机申请认可）
            if (level === 3) {
                if (hasSectionNumber(title)) {
                    pushHeading(3, title);
                    var one = title.match(/^(\d+)[、．]/u);
                    if (one)
                        sectionCounter = Number(one[1]);
                    continue;
                }
                if (isH4Name(title) || isH4Name(bare)) {
                    sectionCounter += 1;
                    pushHeading(3, "".concat(sectionCounter, "\u3001").concat(bare));
                    continue;
                }
                pushHeading(3, title);
                continue;
            }
            // #### / ##### ：页面小节名误用四级 → 升 ###；弹窗子节保留为 ####
            if (level >= 4) {
                if (isH4Name(title) || isH4Name(bare)) {
                    sectionCounter += 1;
                    pushHeading(3, "".concat(sectionCounter, "\u3001").concat(bare));
                    continue;
                }
                pushHeading(4, title);
                continue;
            }
            pushHeading(level, title);
            continue;
        }
        // 「3.1 设计规则」/「2.2、单据流程图」/「4.1 功能入口」→ ###
        var dotted = trimmed.match(/^(\d+)\.(\d+)[、.．]?\s*(.+)$/u);
        if (dotted && dotted[3].trim().length <= 40) {
            var body = dotted[3].trim();
            if (!looksLikeBodyLine(body) || isH4Name(body)) {
                // 保留点号序号，对齐样机 ### 4.1
                pushHeading(3, "".concat(dotted[1], ".").concat(dotted[2], " ").concat(stripNumPrefix(body)));
                continue;
            }
        }
        // 「1、业务背景」/「二、影响范围」/「7、规则说明」/「四、排期看板总览」
        var numLine = trimmed.match(/^(?:([一二三四五六七八九十]+)|(\d+))[、.．]\s*(.+)$/u);
        if (numLine) {
            var body = numLine[3].trim();
            if (isH2Name(body) || isH2Name(trimmed)) {
                sectionCounter = 0;
                pushHeading(2, stripNumPrefix(body));
                continue;
            }
            if (isH4Name(body)) {
                // 纯文本「3、查询条件」：沿用原数字，避免跟已有 ### 2、错位
                var n = numLine[2] ? Number(numLine[2]) : NaN;
                if (Number.isFinite(n) && n > 0) {
                    sectionCounter = n;
                    pushHeading(3, "".concat(n, "\u3001").concat(stripNumPrefix(body)));
                }
                else {
                    sectionCounter += 1;
                    pushHeading(3, "".concat(sectionCounter, "\u3001").concat(stripNumPrefix(body)));
                }
                continue;
            }
            // 影响范围页面章：四、排期看板总览（下一行是形态 / 功能入口）
            var k_1 = i + 1;
            while (k_1 < lines.length && !lines[k_1].trim())
                k_1++;
            var nextNonEmpty = k_1 < lines.length ? lines[k_1].trim() : "";
            var nextIsPageBody = /^形态\s*[：:]/.test(nextNonEmpty) ||
                /^(?:#{1,6}\s*)?(?:\d+[、.．]|\d+\.\d+)\s*(?:功能入口|功能列表|查询条件|操作说明|表单说明|数据状态|规则说明|异常处理|弹窗)/.test(nextNonEmpty) ||
                (isH4Name(nextNonEmpty) && !hasColon(nextNonEmpty));
            if (nextIsPageBody &&
                !looksLikeBodyLine(body) &&
                body.length >= 2 &&
                body.length <= 40) {
                sectionCounter = 0;
                // 保留「四、页面名」以对齐样机申请
                pushHeading(2, trimmed);
                continue;
            }
        }
        // 纯「业务背景」「影响范围」一行
        if (isH2Name(trimmed) && trimmed.length <= 24 && !hasColon(trimmed)) {
            sectionCounter = 0;
            pushHeading(2, stripNumPrefix(trimmed));
            continue;
        }
        // 纯「功能入口」一行 → ###
        if (isH4Name(trimmed) && trimmed.length <= 24 && !hasColon(trimmed)) {
            sectionCounter += 1;
            pushHeading(3, "".concat(sectionCounter, "\u3001").concat(stripNumPrefix(trimmed)));
            continue;
        }
        // 疑似影响范围页面名：下一行是「形态：」或「1、功能入口」
        var k = i + 1;
        while (k < lines.length && !lines[k].trim())
            k++;
        var next = k < lines.length ? lines[k].trim() : "";
        var nextLooksSection = /^形态\s*[：:]/.test(next) ||
            /^(?:#{1,6}\s*)?(?:\d+[、.．]|\d+\.\d+)\s*(?:功能入口|功能列表|查询条件|操作说明|表单说明|数据状态|规则说明|异常处理|弹窗)/.test(next) ||
            (isH4Name(next) && !hasColon(next));
        if (nextLooksSection &&
            !looksLikeBodyLine(trimmed) &&
            !hasColon(trimmed) &&
            trimmed.length >= 2 &&
            trimmed.length <= 40 &&
            !isH2Name(trimmed) &&
            !isH4Name(trimmed)) {
            sectionCounter = 0;
            pushHeading(2, trimmed);
            continue;
        }
        out.push(line);
        prevWasBlank = false;
    }
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
var FIELD_SCHEMAS = [
    {
        startKeys: ["列表字段名称"],
        columns: ["列表字段名称", "字段说明", "备注"],
    },
    {
        startKeys: ["操作按钮名称"],
        columns: ["操作按钮名称", "操作前", "操作中", "操作后", "备注"],
    },
    {
        startKeys: ["规则名称"],
        columns: ["规则名称", "规则说明", "备注信息"],
    },
    {
        startKeys: ["异常校验"],
        columns: ["异常校验", "校验逻辑", "备注"],
    },
    {
        startKeys: ["字段名称"],
        columns: ["字段名称", "类型", "是否必填", "输入规则", "交互说明"],
    },
    {
        startKeys: ["查询字段名称"],
        columns: ["查询字段名称", "组件类型", "枚举值", "查询规则"],
    },
    {
        // 仅「端口」起新行；「影响功能模块」是同行字段（否则会拆成空行）
        startKeys: ["端口"],
        columns: ["端口", "影响功能模块", "影响点"],
    },
    {
        startKeys: ["看板区域"],
        columns: ["看板区域", "字段说明", "备注"],
    },
    {
        startKeys: ["数据对象"],
        columns: ["数据对象", "关键字段", "说明", "备注"],
    },
    {
        startKeys: ["事项"],
        columns: ["事项", "类型", "说明", "建议"],
    },
];
function allSchemaKeys() {
    var keys = new Set();
    for (var _i = 0, FIELD_SCHEMAS_1 = FIELD_SCHEMAS; _i < FIELD_SCHEMAS_1.length; _i++) {
        var schema = FIELD_SCHEMAS_1[_i];
        for (var _a = 0, _b = schema.startKeys; _a < _b.length; _a++) {
            var key = _b[_a];
            keys.add(key);
        }
        for (var _c = 0, _d = schema.columns; _c < _d.length; _c++) {
            var col = _d[_c];
            keys.add(col);
        }
    }
    return __spreadArray([], keys, true).sort(function (a, b) { return b.length - a.length; });
}
/** 一行里挤了多个「字段: 值」时，拆成多行再交给表格还原。 */
function explodeInlinePrdFieldLines(md) {
    var keys = allSchemaKeys();
    var keyAlt = keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|");
    var kvRe = new RegExp("(?:^|[\\s\u3001,\uFF0C])(".concat(keyAlt, ")\\s*[\uFF1A:]\\s*"), "gu");
    var prefixRe = new RegExp("^(?:#{1,6}\\s*)?(?:\\d+[\u3001.\uFF0E]\\s*)?[^\\s\uFF1A:#]{1,20}\\s+(?=(?:".concat(keyAlt, ")\\s*[\uFF1A:])"), "u");
    return String(md || "")
        .split("\n")
        .flatMap(function (line) {
        var trimmed = line.trim();
        if (!trimmed ||
            trimmed.startsWith("|") ||
            trimmed.startsWith("```") ||
            trimmed.startsWith("#")) {
            return [line];
        }
        var rest = trimmed.replace(prefixRe, "");
        var matches = __spreadArray([], rest.matchAll(kvRe), true);
        if (matches.length < 2)
            return [line];
        return matches.map(function (m, i) {
            var _a, _b;
            var key = m[1] || "";
            var start = ((_a = m.index) !== null && _a !== void 0 ? _a : 0) + m[0].length;
            var end = i + 1 < matches.length
                ? ((_b = matches[i + 1].index) !== null && _b !== void 0 ? _b : rest.length)
                : rest.length;
            return "".concat(key, ": ").concat(rest.slice(start, end).trim());
        });
    })
        .join("\n");
}
function escapeCell(s) {
    return String(s || "")
        .replace(/\s*\n\s*/g, "<br />")
        .replace(/\|/g, "\\|")
        .trim();
}
function renderTable(columns, rows) {
    if (!rows.length)
        return "";
    var head = "| ".concat(columns.join(" | "), " |");
    var sep = "| ".concat(columns.map(function () { return "---"; }).join(" | "), " |");
    var body = rows.map(function (r) { return "| ".concat(columns.map(function (c) { return escapeCell(r[c] || ""); }).join(" | "), " |"); });
    return __spreadArray([head, sep], body, true).join("\n");
}
/** 章节/形态行：不可并进表格单元格续写 */
function looksLikeChapterOrMetaLine(t) {
    var s = String(t || "").trim();
    if (!s)
        return false;
    if (/^#{1,6}\s/.test(s))
        return true;
    if (/^形态\s*[：:]/.test(s))
        return true;
    if (/^宿主\s*[：:]/.test(s))
        return true;
    if (/^(?:[一二三四五六七八九十]+|\d+)[、.．]\s*\S/u.test(s))
        return true;
    if (isH2Name(s) && !hasColon(s))
        return true;
    if (isH4Name(s) && !hasColon(s))
        return true;
    return false;
}
/**
 * 把 Skill 表格被写成「字段名: 值」的伪表，还原成 GFM 表格（对齐样机申请）。
 */
function promotePrdFieldBlocksToTables(md) {
    var lines = String(md || "").split("\n");
    var out = [];
    var inFence = false;
    var i = 0;
    var trySchema = function (schema, from) {
        var rows = [];
        var j = from;
        var current = null;
        var lastKey = null;
        var colSet = new Set(schema.columns);
        var startSet = new Set(schema.startKeys);
        var isImpactScope = schema.columns[0] === "端口" && schema.columns.includes("影响功能模块");
        var emptyRow = function () {
            var r = {};
            for (var _i = 0, _a = schema.columns; _i < _a.length; _i++) {
                var c = _a[_i];
                r[c] = "";
            }
            return r;
        };
        while (j < lines.length) {
            var t = lines[j].trim();
            if (!t) {
                var k = j + 1;
                while (k < lines.length && !lines[k].trim())
                    k++;
                var nxt = k < lines.length ? lines[k].trim() : "";
                var kv_1 = nxt ? splitKv(nxt) : null;
                if (!nxt ||
                    looksLikeChapterOrMetaLine(nxt) ||
                    nxt.startsWith("|") ||
                    nxt.startsWith("```") ||
                    (kv_1 && !colSet.has(kv_1.key) && !startSet.has(kv_1.key))) {
                    break;
                }
                j++;
                continue;
            }
            if (t.startsWith("#") || t.startsWith("|") || t.startsWith("```"))
                break;
            if (looksLikeChapterOrMetaLine(t) && !splitKv(t))
                break;
            var kv = splitKv(t);
            if (!kv) {
                if (looksLikeChapterOrMetaLine(t))
                    break;
                if (current && lastKey) {
                    current[lastKey] = "".concat(current[lastKey] || "", " ").concat(t).trim();
                    j++;
                    continue;
                }
                break;
            }
            if (startSet.has(kv.key)) {
                if (current)
                    rows.push(current);
                current = emptyRow();
                current[kv.key] = kv.value;
                lastKey = kv.key;
                j++;
                continue;
            }
            // 影响范围：同行已有「影响功能模块」时再出现同名字段 → 新行（继承端口）
            if (isImpactScope &&
                current &&
                kv.key === "影响功能模块" &&
                (current["影响功能模块"] || "").trim()) {
                var port = current["端口"] || "";
                rows.push(current);
                current = emptyRow();
                current["端口"] = port;
                current[kv.key] = kv.value;
                lastKey = kv.key;
                j++;
                continue;
            }
            if (colSet.has(kv.key) && current) {
                current[kv.key] = kv.value;
                lastKey = kv.key;
                j++;
                continue;
            }
            // 影响范围缺「端口」行头时，允许用「影响功能模块」起行
            if (isImpactScope && kv.key === "影响功能模块" && !current) {
                current = emptyRow();
                current[kv.key] = kv.value;
                lastKey = kv.key;
                j++;
                continue;
            }
            break;
        }
        if (current)
            rows.push(current);
        if (rows.length < 1)
            return null;
        var meaningful = rows.filter(function (r) {
            if (isImpactScope) {
                return (Boolean((r["影响功能模块"] || "").trim()) ||
                    Boolean((r["影响点"] || "").trim()));
            }
            return schema.startKeys.some(function (k) { return (r[k] || "").trim(); });
        });
        if (!meaningful.length)
            return null;
        return { end: j, table: renderTable(schema.columns, meaningful) };
    };
    while (i < lines.length) {
        var line = lines[i];
        var trimmed = line.trim();
        if (/^```/.test(trimmed)) {
            inFence = !inFence;
            out.push(line);
            i++;
            continue;
        }
        if (inFence) {
            out.push(line);
            i++;
            continue;
        }
        var kv = splitKv(trimmed);
        if (kv) {
            var matched = null;
            for (var _i = 0, FIELD_SCHEMAS_2 = FIELD_SCHEMAS; _i < FIELD_SCHEMAS_2.length; _i++) {
                var schema = FIELD_SCHEMAS_2[_i];
                if (!schema.startKeys.includes(kv.key) &&
                    !(schema.columns[0] === "端口" &&
                        kv.key === "影响功能模块")) {
                    continue;
                }
                matched = trySchema(schema, i);
                if (matched)
                    break;
            }
            if (matched) {
                if (out.length && out[out.length - 1] !== "")
                    out.push("");
                out.push(matched.table);
                out.push("");
                i = matched.end;
                continue;
            }
        }
        out.push(line);
        i++;
    }
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function prdTitleKey(s) {
    return String(s || "")
        .replace(/[#*_`]/g, "")
        .replace(/^[一二三四五六七八九十]+[、,.．]\s*/u, "")
        .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/u, "")
        .replace(/\s+/g, "")
        .toLowerCase();
}
function isMetaPrdPageTitle(title) {
    var t = prdTitleKey(title);
    return /^(背景|目标|影响范围|产品解决方案|功能说明|数据需求|数据统计|风险|待决|需求背景|需求清单|需求流程|方案评估|业务背景|用户与场景|全局规则|流程说明|单据说明|方案取舍|一句话|补充说明|修订记录|版本说明|目录|概述|摘要|验收标准|非功能|术语|附录)/.test(t);
}
/** 页面章展示名（去掉「四、」序号，保留「…页」等正文） */
function pageDisplayTitle(raw) {
    return String(raw || "")
        .replace(/^[一二三四五六七八九十]+[、,.．]\s*/u, "")
        .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/u, "")
        .trim();
}
/**
 * 落库对齐（仍保持运行时精准匹配）：
 * 影响范围模块名若比页面章只差「页/页面/主页」，改成与页面章完全同名。
 * 例：表内「需求排期看板」→「需求排期看板页」（对应 ## 四、需求排期看板页）
 * 只改「影响范围」段，不做 includes 模糊。
 */
function alignPrdImpactModulesToPageTitles(prd) {
    var _a, _b;
    var text = String(prd || "");
    if (!text.trim())
        return text;
    var pageTitles = [];
    var seen = new Set();
    for (var _i = 0, _c = text.matchAll(/^##\s+(.+?)\s*$/gm); _i < _c.length; _i++) {
        var m = _c[_i];
        var display = pageDisplayTitle(m[1] || "");
        var key = prdTitleKey(display);
        if (!key || isMetaPrdPageTitle(display) || seen.has(key))
            continue;
        seen.add(key);
        pageTitles.push(display);
    }
    if (!pageTitles.length)
        return text;
    var resolveExactPageTitle = function (module) {
        var mod = String(module || "").trim();
        if (!mod)
            return null;
        var mk = prdTitleKey(mod);
        var exact = pageTitles.find(function (p) { return prdTitleKey(p) === mk; });
        if (exact)
            return exact;
        var suffixes = ["页", "页面", "主页"];
        var hits = pageTitles.filter(function (p) {
            var pk = prdTitleKey(p);
            return suffixes.some(function (suf) { return pk === mk + suf; });
        });
        // 仅当唯一命中才改名，避免误伤
        return hits.length === 1 ? hits[0] : null;
    };
    var lines = text.split("\n");
    var impactStart = -1;
    var impactEnd = lines.length;
    var impactLevel = 2;
    for (var i = 0; i < lines.length; i++) {
        var hm = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
        if (!hm)
            continue;
        if (!/^影响范围/.test(prdTitleKey(hm[2])))
            continue;
        impactStart = i + 1;
        impactLevel = hm[1].length;
        for (var j = i + 1; j < lines.length; j++) {
            var lvl = lines[j].match(/^(#{1,6})\s+/);
            if (lvl && lvl[1].length <= impactLevel) {
                impactEnd = j;
                break;
            }
        }
        break;
    }
    if (impactStart < 0)
        return text;
    for (var i = impactStart; i < impactEnd; i++) {
        var line = lines[i];
        // 影响功能模块: xxx
        var kv = line.match(/^(\s*影响功能模块\s*[:：]\s*)(.+?)(\s*)$/);
        if (kv) {
            var next = resolveExactPageTitle(kv[2]);
            if (next && next !== kv[2].trim()) {
                lines[i] = "".concat(kv[1]).concat(next).concat(kv[3]);
            }
            continue;
        }
        // 列表：- 需求排期看板
        var list = line.match(/^(\s*[-*+]|\s*\d+[.)])\s+(.+?)\s*$/);
        if (list && !/\|/.test(line)) {
            var next = resolveExactPageTitle(list[2]);
            if (next && next !== list[2].trim()) {
                lines[i] = "".concat(list[1], " ").concat(next);
            }
            continue;
        }
        // Markdown 表行：只改「影响功能模块」列（第 2 列，常见三列表）
        if (/^\s*\|/.test(line) && !/^\s*\|?\s*:?-{3,}/.test(line)) {
            var cells = line.split("|");
            // cells[0] 前导空，cells[1]=端口, cells[2]=模块, cells[3]=影响点
            if (cells.length >= 4) {
                var mod = cells[2].trim();
                // 跳过表头
                if (mod && mod !== "影响功能模块" && !/^[-:]+$/.test(mod)) {
                    var next = resolveExactPageTitle(mod);
                    if (next && next !== mod) {
                        var padL = ((_a = cells[2].match(/^\s*/)) === null || _a === void 0 ? void 0 : _a[0]) || " ";
                        var padR = ((_b = cells[2].match(/\s*$/)) === null || _b === void 0 ? void 0 : _b[0]) || " ";
                        cells[2] = "".concat(padL).concat(next).concat(padR);
                        lines[i] = cells.join("|");
                    }
                }
            }
        }
    }
    return lines.join("\n");
}
/**
 * 预览用规范化：升标题 + 伪表转表格 + mermaid + GFM。
 * 不改写「影响范围」模块名（与样机申请一致：匹配在读取时做，避免绑名被改掉）。
 */
function normalizePrdPreviewMd(raw) {
    var text = String(raw || "").replace(/\r\n/g, "\n").trim();
    if (!text || text === "（空）" || text === "（暂无 PRD）")
        return text;
    text = (0, requirementsPreviewMd_1.fenceBareMermaidBlocks)(text);
    text = explodeInlinePrdFieldLines(text);
    text = promotePrdPreviewHeadings(text);
    text = promotePrdFieldBlocksToTables(text);
    text = (0, requirementsPreviewMd_1.normalizeGfmTables)(text);
    return text.replace(/\n{3,}/g, "\n\n").trim();
}
