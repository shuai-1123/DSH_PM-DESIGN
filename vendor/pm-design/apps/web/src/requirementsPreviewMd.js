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
exports.fenceBareMermaidBlocks = fenceBareMermaidBlocks;
exports.normalizeGfmTables = normalizeGfmTables;
exports.normalizeRequirementsPreviewMd = normalizeRequirementsPreviewMd;
exports.normalizePendingQuestionsTable = normalizePendingQuestionsTable;
exports.promotePlainFlowSectionToMermaid = promotePlainFlowSectionToMermaid;
var markdownTables_js_1 = require("../../shared/markdownTables.js");
/**
 * 需求分析预览：把常见「非 Skill 标题写法」整理成可读 Markdown，
 * 并补流程图围栏 / GFM 表格——与「样机申请」同款章节观感。
 * 不改落库原文（仅用于预览渲染）；不做圆角标签等额外皮肤。
 */
var H2_ALIASES = [
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*一句话目标\s*$/u,
        title: "一句话目标",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*用户与场景\s*$/u,
        title: "用户与场景",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*影响范围\s*$/u,
        title: "影响范围",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*需求清单\s*$/u,
        title: "需求清单",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*功能流程\s*$/u,
        title: "功能流程",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*(?:不做范围|Out\s*of\s*Scope)\s*$/iu,
        title: "不做范围",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*(?:需求问题(?:\s*[／/]\s*待决问题)?|待补充问题)\s*$/u,
        title: "待补充问题",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*待决问题\s*$/u,
        title: "待补充问题",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*需求本质\s*$/u,
        title: "需求本质",
    },
    {
        re: /^(?:#{1,3}\s*)?(?:[一二三四五六七八九十]+[、.．]|[0-9]+[、.．])?\s*需求全貌\s*$/u,
        title: "需求全貌",
    },
];
var H3_ALIASES = [
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*功能清单(?:\s*[（(].*[）)])?\s*$/u, title: "功能清单" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*影响范围\s*$/u, title: "影响范围" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*功能流程\s*$/u, title: "功能流程" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*真伪判定\s*$/u, title: "真伪判定" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*价值判定\s*$/u, title: "价值判定" },
    {
        re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*需求本质(?:\s*[（(].*[）)])?\s*$/u,
        title: "需求本质",
    },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*问题\s*$/u, title: "问题" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*根因\s*$/u, title: "根因" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*现状\s*$/u, title: "现状" },
    { re: /^(?:#{1,4}\s*)?(?:[0-9]+[、.．])?\s*期望\s*$/u, title: "期望" },
];
/** 「需求全貌」下的编号小节：即使用了影响范围/功能流程等大章名，预览也升为 ### */
var NUMBERED_SUB_UNDER_OVERVIEW = new Set([
    "功能清单",
    "影响范围",
    "功能流程",
]);
function matchAlias(line, table) {
    var t = line.trim();
    if (!t)
        return null;
    for (var _i = 0, table_1 = table; _i < table_1.length; _i++) {
        var row = table_1[_i];
        if (row.re.test(t))
            return row.title;
    }
    return null;
}
/** 去掉行首 #、包裹的 **、以及用于匹配的装饰 */
function unwrapHeadingDecor(line) {
    var t = line.trim();
    var fromList = false;
    var list = t.match(/^[-*+]\s+(.*)$/);
    if (list) {
        fromList = true;
        t = list[1].trim();
    }
    var hashes = t.match(/^(#{1,6})\s+(.*)$/);
    var level = 0;
    if (hashes) {
        level = hashes[1].length;
        t = hashes[2].trim();
    }
    // **标题** 或 **1、标题**（后缀说明）
    var bold = t.match(/^\*\*(.+?)\*\*(.*)$/);
    if (bold) {
        t = "".concat(bold[1]).concat(bold[2] || "").trim();
    }
    var numbered = /^(?:[一二三四五六七八九十]+|\d+)[、.．]/.test(t);
    return { level: level, plain: t, numbered: numbered, fromList: fromList };
}
function pushHeading(out, level, title, prevHeading) {
    if (prevHeading.current === title)
        return;
    if (out.length && out[out.length - 1] !== "")
        out.push("");
    out.push("".concat("#".repeat(level), " ").concat(title));
    out.push("");
    prevHeading.current = title;
}
/** 把裸 mermaid / flowchart 包进 ```mermaid 围栏 */
function fenceBareMermaidBlocks(md) {
    var _a;
    var lines = String(md || "").split(/\r?\n/);
    var out = [];
    var i = 0;
    var inFence = false;
    while (i < lines.length) {
        var line = lines[i];
        var trimmed = line.trim();
        if (/^```/.test(trimmed)) {
            inFence = !inFence;
            out.push(line);
            i += 1;
            continue;
        }
        if (!inFence &&
            (/^mermaid$/i.test(trimmed) ||
                /^(flowchart|graph)\s+(TD|TB|BT|RL|LR)\b/i.test(trimmed))) {
            var start = /^mermaid$/i.test(trimmed) ? i + 1 : i;
            if (start >= lines.length) {
                out.push(line);
                i += 1;
                continue;
            }
            var bodyStart = ((_a = lines[start]) === null || _a === void 0 ? void 0 : _a.trim()) || "";
            if (!/^(flowchart|graph|sequenceDiagram|stateDiagram)\b/i.test(bodyStart) &&
                !/^(flowchart|graph)\s+(TD|TB|BT|RL|LR)\b/i.test(trimmed)) {
                out.push(line);
                i += 1;
                continue;
            }
            var body = [];
            var j = start;
            if (!/^mermaid$/i.test(trimmed)) {
                body.push(trimmed);
                j = i + 1;
            }
            while (j < lines.length) {
                var L = lines[j];
                var t = L.trim();
                if (!t)
                    break;
                if (/^```/.test(t))
                    break;
                if (matchAlias(t, H2_ALIASES) || matchAlias(t, H3_ALIASES))
                    break;
                if (/^(?:#{1,3}\s|[一二三四五六七八九十]+[、.．])/.test(t) && !/-->/.test(t)) {
                    break;
                }
                if (body.length > 0 &&
                    !/-->|---|==>|[\[\]{}|]|^\s*[A-Za-z0-9_]+\s*(\[|\(|\{)/.test(L) &&
                    !/^(flowchart|graph|subgraph|end|style|classDef|linkStyle)\b/i.test(t)) {
                    break;
                }
                body.push(L);
                j += 1;
            }
            if (body.length) {
                out.push("```mermaid");
                out.push.apply(out, body);
                out.push("```");
                i = j;
                continue;
            }
        }
        out.push(line);
        i += 1;
    }
    return out.join("\n");
}
/**
 * 预览：整理 GFM 表格（全角竖线表头、缺分隔行、表前空行）。
 * 不写回数据库。
 */
function normalizeGfmTables(md) {
    var lines = (0, markdownTables_js_1.repairListWrappedTables)(String(md || "")).split("\n");
    var out = [];
    var inFence = false;
    var isSep = function (t) {
        return /^[\s|:\-]+$/.test(t) && t.includes("|") && /-|:/.test(t);
    };
    var isRow = function (t) {
        if (!t.includes("|") && !t.includes("｜"))
            return false;
        if (isSep(t))
            return true;
        return ((t.startsWith("|") && t.includes("|", 1)) ||
            (t.startsWith("｜") && t.includes("｜", 1)));
    };
    var toAsciiPipes = function (line) {
        var t = line.trim();
        if (/^｜/.test(t) && (t.match(/｜/g) || []).length >= 2) {
            return line.replace(/｜/g, "|");
        }
        return line;
    };
    var colCount = function (row) {
        var t = row.trim().replace(/^\|/, "").replace(/\|$/, "");
        return t.split("|").length;
    };
    var makeSep = function (n) {
        return "| ".concat(Array.from({ length: Math.max(n, 1) }, function () { return "---"; }).join(" | "), " |");
    };
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var trimmed0 = line.trim();
        if (/^```/.test(trimmed0)) {
            inFence = !inFence;
            out.push(line);
            continue;
        }
        if (inFence) {
            out.push(line);
            continue;
        }
        line = toAsciiPipes(line);
        var trimmed = line.trim();
        if (isRow(trimmed) && !isSep(trimmed)) {
            var prev = out.length ? out[out.length - 1].trim() : "";
            if (prev && !isRow(prev) && prev !== "") {
                out.push("");
            }
            out.push(line);
            var nextRaw = i + 1 < lines.length ? toAsciiPipes(lines[i + 1]) : "";
            var next = nextRaw.trim();
            if (next && isRow(next) && !isSep(next) && !(prev && isRow(prev))) {
                out.push(makeSep(colCount(trimmed)));
            }
            continue;
        }
        if (isRow(trimmed) && isSep(trimmed)) {
            out.push(makeSep(colCount(trimmed)));
            continue;
        }
        out.push(line);
    }
    return out.join("\n");
}
/**
 * 预览用规范化：升章节标题、补 mermaid 围栏与表格（对齐样机申请观感）。
 * 不写回数据库。
 */
function normalizeRequirementsPreviewMd(raw) {
    var text = String(raw || "").replace(/\r\n/g, "\n").trim();
    if (!text || text === "（暂无需求分析）" || text === "（空）")
        return text;
    text = fenceBareMermaidBlocks(text);
    var lines = text.split("\n");
    var out = [];
    var prevHeading = { current: "" };
    var inFence = false;
    var underOverview = false;
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var trimmed = line.trim();
        if (/^```/.test(trimmed)) {
            inFence = !inFence;
            out.push(line);
            continue;
        }
        if (inFence) {
            out.push(line);
            continue;
        }
        // 空 checkbox / 空 bullet
        if (/^[-*+]\s*$/.test(trimmed) || /^[-*+]\s+\[[ xX]?\]\s*$/.test(trimmed)) {
            continue;
        }
        var _a = unwrapHeadingDecor(trimmed), level = _a.level, plain = _a.plain, numbered = _a.numbered, fromList = _a.fromList;
        // 文首 / 一级标题：「需求清单：产品名」→ # 产品名；纯「# 需求清单」保持一级，勿降成 ##
        if (level === 1 || (out.length === 0 && !trimmed.startsWith("#") && !fromList)) {
            var titleHit = plain.match(/^需求清单\s*[：:]\s*(.+)$/);
            if (titleHit) {
                var name_1 = titleHit[1].trim();
                out.push("# ".concat(name_1));
                out.push("");
                prevHeading.current = name_1;
                underOverview = false;
                continue;
            }
            if (level === 1) {
                out.push("# ".concat(plain));
                out.push("");
                prevHeading.current = plain;
                underOverview = false;
                continue;
            }
        }
        var h2 = matchAlias(plain, H2_ALIASES);
        var h3 = matchAlias(plain, H3_ALIASES);
        // 样机申请：需求全貌下「1、功能清单 / **2、影响范围**」→ ###
        var overviewName = (h3 && NUMBERED_SUB_UNDER_OVERVIEW.has(h3) && h3) ||
            (h2 && NUMBERED_SUB_UNDER_OVERVIEW.has(h2) && h2) ||
            null;
        if (overviewName &&
            (numbered || fromList || level >= 3 || underOverview)) {
            pushHeading(out, 3, overviewName, prevHeading);
            continue;
        }
        // 大章：需求本质 / 需求全貌 / Skill 扁平 ## 影响范围 等（列表行不当大章）
        if (h2 && !fromList) {
            pushHeading(out, 2, h2, prevHeading);
            underOverview = h2 === "需求全貌";
            continue;
        }
        // 小节：真伪判定 / 价值判定 / 功能清单 等
        if (h3) {
            pushHeading(out, 3, h3, prevHeading);
            continue;
        }
        // 中文编号小节「三、xxx」未命中别名 → 仍升为 ##
        var numSec = plain.match(/^([一二三四五六七八九十]+)[、.．]\s*(.+)$/u);
        if (numSec && level !== 1 && numSec[2].length <= 24) {
            var title = numSec[2].trim().replace(/\*\*/g, "");
            // 去掉可能的后缀说明「功能清单（均为新增）」
            var bare = title.replace(/\s*[（(].*$/u, "").trim();
            var asH3 = matchAlias(bare, H3_ALIASES) || matchAlias(title, H3_ALIASES);
            if (asH3) {
                pushHeading(out, 3, asH3, prevHeading);
                continue;
            }
            pushHeading(out, 2, bare || title, prevHeading);
            underOverview = (bare || title) === "需求全貌";
            continue;
        }
        // 阿拉伯编号「1、xxx」（仅顿号/全角点，不含英文有序列表 1. ）→ ###
        var arabSec = plain.match(/^(\d+)[、．]\s*(.+)$/u);
        if (arabSec && level !== 1 && !fromList) {
            var title = arabSec[2].trim().replace(/\*\*/g, "");
            var bare = title.replace(/\s*[（(].*$/u, "").trim();
            if (bare.length > 0 && bare.length <= 24 && !/[。！？?]/.test(bare)) {
                var asH3 = matchAlias(bare, H3_ALIASES);
                pushHeading(out, 3, asH3 || bare, prevHeading);
                continue;
            }
        }
        if (trimmed.startsWith("#")) {
            prevHeading.current = plain;
            if (/^##\s+需求全貌/.test(trimmed) || plain === "需求全貌") {
                underOverview = true;
            }
            else if (/^##\s+/.test(trimmed)) {
                underOverview = false;
            }
        }
        else if (trimmed) {
            prevHeading.current = "";
        }
        out.push(line);
    }
    text = out.join("\n");
    text = normalizeGfmTables(text);
    text = promoteLabelLines(text);
    text = bulletizeSectionBodies(text);
    text = normalizePendingQuestionsTable(text);
    text = promotePlainFlowSectionToMermaid(text);
    return text.replace(/\n{3,}/g, "\n\n").trim();
}
var ESSENCE_LABELS = ["问题", "根因", "现状", "期望"];
var TRUTH_LABELS = ["行为一致性", "以偏概全", "过于理想化"];
var VALUE_LABELS = ["用户价值", "产品价值", "企业价值"];
var ALL_LABELS = __spreadArray(__spreadArray(__spreadArray([], ESSENCE_LABELS, true), TRUTH_LABELS, true), VALUE_LABELS, true);
/** 「问题：…」「真伪判定」下「行为一致性：…」→ 列表项，便于预览层次 */
function promoteLabelLines(md) {
    var lines = String(md || "").split("\n");
    var out = [];
    var inFence = false;
    for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
        var line = lines_1[_i];
        var t = line.trim();
        if (/^```/.test(t)) {
            inFence = !inFence;
            out.push(line);
            continue;
        }
        if (inFence) {
            out.push(line);
            continue;
        }
        if (/^#{1,6}\s|^[-*+]\s/.test(t)) {
            out.push(line);
            continue;
        }
        var hit = t.match(new RegExp("^(".concat(ALL_LABELS.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), ")\\s*[\uFF1A:]\\s*(.*)$"), "u"));
        if (hit) {
            var label = hit[1];
            var rest = hit[2].trim();
            if (ESSENCE_LABELS.includes(label)) {
                if (out.length && out[out.length - 1] !== "")
                    out.push("");
                out.push("### ".concat(label));
                out.push("");
                if (rest)
                    out.push(rest);
                continue;
            }
            out.push(rest ? "- **".concat(label, "**\uFF1A").concat(rest) : "- **".concat(label, "**"));
            continue;
        }
        out.push(line);
    }
    return out.join("\n");
}
/** 影响范围 / 功能清单 / 需求问题 下非列表正文 → 列表项 */
function bulletizeSectionBodies(md) {
    var lines = String(md || "").split("\n");
    var out = [];
    var inFence = false;
    var mode = "none";
    for (var _i = 0, lines_2 = lines; _i < lines_2.length; _i++) {
        var line = lines_2[_i];
        var t = line.trim();
        if (/^```/.test(t)) {
            inFence = !inFence;
            out.push(line);
            continue;
        }
        if (inFence) {
            out.push(line);
            continue;
        }
        if (/^#{1,6}\s/.test(t)) {
            var title = t.replace(/^#{1,6}\s*/, "").trim();
            if (/^影响范围/.test(title))
                mode = "scopes";
            else if (/^功能清单/.test(title))
                mode = "features";
            else if (/^待补充问题|^需求问题|^待决问题/.test(title))
                mode = "questions";
            else
                mode = "none";
            out.push(line);
            continue;
        }
        if (!t || mode === "none") {
            out.push(line);
            continue;
        }
        if (/^[-*+]\s|^\d+\.\s/.test(t)) {
            out.push(line);
            continue;
        }
        // GFM rows and separators are structural syntax, never feature list items.
        if (/^[|｜]/.test(t)) {
            out.push(line);
            continue;
        }
        // 说明性短句保留（「仅列出」「按 6 项」）
        if (/^(仅列出|按\s*\d|以下为|说明[：:])/.test(t)) {
            out.push(line);
            continue;
        }
        if (mode === "scopes") {
            // 「需求排期看板 （若后续…）」→ 列表；括号说明可留在同行
            var name_2 = t.replace(/\s*[（(].*$/u, "").trim();
            if (name_2 && name_2.length <= 40 && !/[。！？]/.test(name_2)) {
                out.push("- ".concat(t));
                continue;
            }
        }
        if (mode === "features" && (/🆕|→|->/.test(t) || t.length <= 60)) {
            out.push("- ".concat(t));
            continue;
        }
        if (mode === "questions" &&
            /^(端口确认|场景确认|流程确认|角色确认|边界确认|模糊确认|已确认|待确认)/.test(t)) {
            out.push("- ".concat(t));
            continue;
        }
        out.push(line);
    }
    return out.join("\n");
}
function escapeQuestionCell(value) {
    return value
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+[、.．)]\s*/, "")
        .replace(/^\[[ xX]\]\s*/, "")
        .replace(/\|/g, "\\|")
        .trim();
}
/** Repair legacy question/answer-label blocks without discarding filled answers. */
function compactQuestionRows(rows) {
    var label = function (text) { return text.replace(/\*\*/g, "").match(/^用户填写\s*[：:]\s*(.*)$/u); };
    if (!rows.some(function (_a) {
        var question = _a[0];
        return label(question);
    }))
        return rows;
    var result = [];
    var pending = [];
    var flush = function (answer) {
        if (answer === void 0) { answer = ""; }
        if (!pending.length)
            return;
        var blockStart = result.length;
        // A nonempty answer or explicit new list item is always an independent question.
        for (var _i = 0, pending_1 = pending; _i < pending_1.length; _i++) {
            var _a = pending_1[_i], question = _a[0], filled = _a[1];
            var previous = result.at(-1);
            if (result.length > blockStart && previous && !previous[1] && !filled && !/^[0-9]+[、.．)]|^[-*+]\s/.test(question) && !/[？?。]$/.test(previous[0]))
                previous[0] += " " + question;
            else
                result.push([question, filled]);
        }
        if (answer && result.length) {
            var last = result[result.length - 1];
            last[1] = [last[1], answer].filter(Boolean).join("<br>");
        }
        pending = [];
    };
    for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
        var _a = rows_1[_i], question = _a[0], answer = _a[1];
        var match = label(question);
        if (match) {
            flush([match[1], answer].filter(Boolean).join("<br>"));
        }
        else
            pending.push([question, answer]);
    }
    flush();
    return result;
}
/**
 * 待补充问题统一为两列表格，第二列留给用户填写。
 * 兼容旧稿的“需求问题 / 待决问题”、编号列表和“检查清单结果”小节。
 */
function normalizePendingQuestionsTable(md) {
    var lines = String(md || "").split("\n");
    var out = [];
    var i = 0;
    var pendingHeading = /^##\s+(?:待补充问题|需求问题(?:\s*[／/]\s*待决问题)?|待决问题)\s*$/u;
    while (i < lines.length) {
        if (!pendingHeading.test(lines[i].trim())) {
            out.push(lines[i]);
            i += 1;
            continue;
        }
        out.push("## 待补充问题", "");
        i += 1;
        var body = [];
        while (i < lines.length && !/^##\s+/.test(lines[i].trim())) {
            body.push(lines[i]);
            i += 1;
        }
        var existingTable = body.filter(function (line) { return /^\s*\|.*\|\s*$/.test(line); });
        if (existingTable.length >= 2) {
            out.push("| 问题 | 用户填写 |", "| --- | --- |");
            var rows = existingTable.slice(2).map(function (row) {
                var cells = row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(function (cell) { return cell.trim(); });
                return [cells[0] || "", cells[1] || ""];
            });
            for (var _i = 0, _a = compactQuestionRows(rows.filter(function (_a) {
                var q = _a[0];
                return Boolean(q) && !/^[-: ]+$/.test(q);
            })); _i < _a.length; _i++) {
                var _b = _a[_i], question = _b[0], answer = _b[1];
                out.push("| ".concat(question, " | ").concat(answer, " |"));
            }
            out.push("");
            continue;
        }
        var questions = body
            .map(function (line) { return line.trim(); })
            .filter(function (line) {
            return Boolean(line) &&
                !/^###?\s+/.test(line) &&
                !/^(?:检查清单结果|说明)[：:]?$/u.test(line);
        })
            .filter(Boolean);
        if (questions.length) {
            out.push("| 问题 | 用户填写 |", "| --- | --- |");
            for (var _c = 0, _d = compactQuestionRows(questions.map(function (q) { return [q, ""]; })); _c < _d.length; _c++) {
                var _e = _d[_c], question = _e[0], answer = _e[1];
                out.push("| ".concat(escapeQuestionCell(question), " | ").concat(escapeQuestionCell(answer), " |"));
            }
            out.push("");
        }
        else {
            out.push("暂无待补充问题。", "");
        }
    }
    return out.join("\n");
}
/**
 * 「功能流程」下连续纯文本步骤（无箭头、无 mermaid）→ flowchart TD。
 * 不改已有 ```mermaid 围栏。
 */
function promotePlainFlowSectionToMermaid(md) {
    var lines = String(md || "").split("\n");
    var out = [];
    var inFence = false;
    var i = 0;
    while (i < lines.length) {
        var line = lines[i];
        var t = line.trim();
        if (/^```/.test(t)) {
            inFence = !inFence;
            out.push(line);
            i += 1;
            continue;
        }
        if (inFence) {
            out.push(line);
            i += 1;
            continue;
        }
        var isFlowHead = /^###?\s+功能流程\s*$/.test(t) || /^功能流程\s*$/.test(t);
        if (!isFlowHead) {
            out.push(line);
            i += 1;
            continue;
        }
        out.push(line.startsWith("#") ? line : "### ".concat(t));
        i += 1;
        // 跳过空行
        while (i < lines.length && !lines[i].trim()) {
            out.push(lines[i]);
            i += 1;
        }
        // 已是 mermaid / 代码块 → 原样
        if (i < lines.length && /^```/.test(lines[i].trim())) {
            continue;
        }
        var steps = [];
        var start = i;
        while (i < lines.length) {
            var L = lines[i].trim();
            if (!L)
                break;
            if (/^#{1,6}\s/.test(L))
                break;
            if (/^```/.test(L))
                break;
            if (matchAlias(L, H2_ALIASES) || matchAlias(L, H3_ALIASES))
                break;
            // 已是列表箭头流，留给 MarkdownView / 其它逻辑
            if (/→|->|⇒/.test(L) && steps.length === 0 && i === start) {
                break;
            }
            if (/^[-*+]\s/.test(L) && /→|->/.test(L))
                break;
            steps.push(L.replace(/^[-*+\d.．、]+\s*/, "").trim());
            i += 1;
        }
        if (steps.length >= 2) {
            out.push("");
            out.push("```mermaid");
            out.push("flowchart TD");
            for (var s = 0; s < steps.length; s++) {
                var id = "S".concat(s + 1);
                var label = steps[s]
                    .replace(/"/g, "'")
                    .replace(/[\[\]]/g, "")
                    .slice(0, 80);
                out.push("  ".concat(id, "[\"").concat(label, "\"]"));
                if (s > 0)
                    out.push("  S".concat(s, " --> ").concat(id));
            }
            out.push("```");
            out.push("");
            continue;
        }
        // 不够成流程：退回原行
        for (var j = start; j < i; j++)
            out.push(lines[j]);
    }
    return out.join("\n");
}
