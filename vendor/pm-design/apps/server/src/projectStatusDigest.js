"use strict";
/**
 * 聊天前自动汇总：需求清单 / PRD / 原型完成情况 + 最近改动。
 * 注入提示词，避免 AI 只靠会话记忆、看不到用户已保存的编辑。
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
exports.parsePrdScopeHeadings = parsePrdScopeHeadings;
exports.parsePrototypeScopes = parsePrototypeScopes;
exports.isDocSubstantive = isDocSubstantive;
exports.buildProjectStatusDigest = buildProjectStatusDigest;
exports.formatProjectStatusDigestBlock = formatProjectStatusDigestBlock;
var impactScopes_js_1 = require("./impactScopes.js");
var DOC_LABEL = {
    requirements: "需求分析",
    prd: "PRD",
    prototype: "原型",
};
function normalizeTitle(s) {
    // 保留括号内文字以区分「样机出库单」与「样机出库单（小程序）」；仅去掉括号符号本身
    return String(s || "")
        .replace(/[#*_`\[\]]/g, "")
        .replace(/[（(]/g, "")
        .replace(/[）)]/g, "")
        .replace(/\s+/g, "")
        .toLowerCase();
}
function isGenericPrdHeading(title) {
    var t = String(title || "")
        .replace(/[*_`]/g, "")
        .trim();
    return /^(背景|目标|背景与目标|影响范围|产品解决方案|功能说明|功能需求|数据需求|风险|待决|验收|非功能|附录|概述|目录)/.test(t);
}
/** 从 PRD 抽出可作为影响范围对齐的 ## / ### 标题 */
function parsePrdScopeHeadings(prd) {
    var titles = [];
    var seen = new Set();
    for (var _i = 0, _a = String(prd || "").split(/\r?\n/); _i < _a.length; _i++) {
        var line = _a[_i];
        var m = line.match(/^(#{2,3})\s+(.+?)\s*$/);
        if (!m)
            continue;
        var raw = m[2].replace(/[*_`]/g, "").trim();
        if (!raw || isGenericPrdHeading(raw))
            continue;
        var key = normalizeTitle(raw);
        if (!key || seen.has(key))
            continue;
        seen.add(key);
        titles.push(raw);
    }
    return titles;
}
/** 从原型 HTML 抽出 data-scope */
function parsePrototypeScopes(html) {
    var titles = [];
    var seen = new Set();
    var re = /data-scope\s*=\s*["']([^"']+)["']/gi;
    var m;
    while ((m = re.exec(String(html || "")))) {
        var raw = String(m[1] || "").trim();
        if (!raw)
            continue;
        var key = normalizeTitle(raw);
        if (!key || seen.has(key))
            continue;
        seen.add(key);
        titles.push(raw);
    }
    return titles;
}
function findMatch(haystack, needle) {
    var n = normalizeTitle(needle);
    if (!n)
        return false;
    return haystack.some(function (h) {
        var x = normalizeTitle(h);
        return x === n || x.includes(n) || n.includes(x);
    });
}
/** 是否已有实质内容（排除空白与「在此编辑」占位） */
function isDocSubstantive(kind, content) {
    var t = String(content || "").trim();
    if (!t)
        return false;
    if (kind === "prototype") {
        return /<html[\s>]|class=["'][^"']*screen|data-scope=/i.test(t) && t.length > 80;
    }
    if (/（在此编辑/.test(t) && t.length < 160)
        return false;
    if (kind === "requirements") {
        if (/^#\s*需求清单\s*$/m.test(t) && t.replace(/\s+/g, "").length < 20)
            return false;
        // 简短但已经列出明确影响范围的需求清单不是占位内容。
        if ((0, impactScopes_js_1.parseImpactScopeTitles)(t).length > 0)
            return true;
        return t.length >= 40;
    }
    if (/^#\s*PRD\s*$/m.test(t) && t.replace(/\s+/g, "").length < 30)
        return false;
    return t.length >= 40;
}
function contentPreview(kind, content, max) {
    if (max === void 0) { max = 360; }
    var t = String(content || "").trim();
    if (!t)
        return "（空）";
    if (kind === "prototype") {
        t = t
            .replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }
    else {
        t = t.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
    }
    if (t.length <= max)
        return t;
    return "".concat(t.slice(0, max), "\u2026");
}
function formatTime(iso) {
    var s = String(iso || "").trim();
    if (!s)
        return "未知时间";
    // 已是 ISO；展示时去掉毫秒，便于阅读
    return s.replace(/\.\d{3}Z$/, "Z").replace("T", " ").replace(/Z$/, " UTC");
}
function docStatusLine(kind, doc) {
    var label = DOC_LABEL[kind];
    var content = (doc === null || doc === void 0 ? void 0 : doc.content) || "";
    if (!isDocSubstantive(kind, content)) {
        return "- ".concat(label, "\uFF1A\u672A\u5B8C\u6210\uFF08\u7A7A\u767D\u6216\u4ECD\u662F\u5360\u4F4D\u6587\u6848\uFF09");
    }
    var rev = (doc === null || doc === void 0 ? void 0 : doc.revision) != null ? "\u4FEE\u8BA2 ".concat(doc.revision) : "";
    var at = (doc === null || doc === void 0 ? void 0 : doc.updatedAt) ? "\u66F4\u65B0\u4E8E ".concat(formatTime(doc.updatedAt)) : "";
    var meta = [rev, at].filter(Boolean).join(" · ");
    return "- ".concat(label, "\uFF1A\u5DF2\u6709\u5B9E\u8D28\u5185\u5BB9").concat(meta ? "\uFF08".concat(meta, "\uFF09") : "");
}
/**
 * 生成写入提示词的「项目完成情况摘要」正文（不含外层标题）。
 */
function buildProjectStatusDigest(input) {
    var req = input.requirements || null;
    var prd = input.prd || null;
    var proto = input.prototype || null;
    var lines = [];
    lines.push("【三件套状态】");
    lines.push(docStatusLine("requirements", req));
    lines.push(docStatusLine("prd", prd));
    lines.push(docStatusLine("prototype", proto));
    var scopeTitles = __spreadArray(__spreadArray([], (0, impactScopes_js_1.parseImpactScopeTitles)((req === null || req === void 0 ? void 0 : req.content) || ""), true), (input.extraScopeTitles || []).map(function (s) { return String(s || "").trim(); }).filter(Boolean), true);
    // 去重
    var scopes = [];
    var seenScope = new Set();
    for (var _i = 0, scopeTitles_1 = scopeTitles; _i < scopeTitles_1.length; _i++) {
        var t = scopeTitles_1[_i];
        var k = normalizeTitle(t);
        if (!k || seenScope.has(k))
            continue;
        seenScope.add(k);
        scopes.push(t);
    }
    var prdHeads = parsePrdScopeHeadings((prd === null || prd === void 0 ? void 0 : prd.content) || "");
    var protoScopes = parsePrototypeScopes((proto === null || proto === void 0 ? void 0 : proto.content) || "");
    if (scopes.length) {
        var okBoth = 0;
        var okPrd = 0;
        var okProto = 0;
        lines.push("");
        lines.push("\u3010\u5F71\u54CD\u8303\u56F4\u5B8C\u6210\u5EA6\u3011\u5171 ".concat(scopes.length, " \u9879\uFF08\u4EE5\u9700\u6C42\u6E05\u5355\u5F71\u54CD\u8303\u56F4\u4E3A\u51C6\uFF09"));
        for (var _a = 0, _b = scopes.slice(0, 40); _a < _b.length; _a++) {
            var title = _b[_a];
            var hasPrd = findMatch(prdHeads, title);
            var hasProto = findMatch(protoScopes, title);
            if (hasPrd)
                okPrd += 1;
            if (hasProto)
                okProto += 1;
            if (hasPrd && hasProto)
                okBoth += 1;
            var prdMark = hasPrd ? "PRD✓" : "PRD缺";
            var protoMark = hasProto ? "原型✓" : "原型缺";
            lines.push("- ".concat(title, "\uFF1A").concat(prdMark, " ").concat(protoMark));
        }
        if (scopes.length > 40) {
            lines.push("- \u2026\u53E6\u6709 ".concat(scopes.length - 40, " \u9879\u672A\u9010\u6761\u5217\u51FA"));
        }
        lines.push("\u6C47\u603B\uFF1APRD \u5BF9\u9F50 ".concat(okPrd, "/").concat(scopes.length, "\uFF1B\u539F\u578B\u5BF9\u9F50 ").concat(okProto, "/").concat(scopes.length, "\uFF1B\u53CC\u9F50 ").concat(okBoth, "/").concat(scopes.length));
    }
    else if (isDocSubstantive("requirements", req === null || req === void 0 ? void 0 : req.content)) {
        lines.push("");
        lines.push("【影响范围完成度】需求清单里尚未解析到「影响范围」条目；请以清单全文为准，勿臆造页面清单。");
    }
    else {
        lines.push("");
        lines.push("【影响范围完成度】尚无可用需求清单，暂无法按页面统计完成度。");
    }
    // 最近改动：按文档更新时间排序
    var touched = [
        ["requirements", req],
        ["prd", prd],
        ["prototype", proto],
    ]
        .filter(function (_a) {
        var d = _a[1];
        return d && String(d.content || "").trim();
    })
        .map(function (_a) {
        var _b;
        var kind = _a[0], d = _a[1];
        return ({
            kind: kind,
            updatedAt: String((d === null || d === void 0 ? void 0 : d.updatedAt) || ""),
            revision: (_b = d === null || d === void 0 ? void 0 : d.revision) !== null && _b !== void 0 ? _b : 0,
            content: String((d === null || d === void 0 ? void 0 : d.content) || ""),
        });
    })
        .sort(function (a, b) {
        if (a.updatedAt === b.updatedAt)
            return (b.revision || 0) - (a.revision || 0);
        return a.updatedAt < b.updatedAt ? 1 : -1;
    });
    lines.push("");
    lines.push("【最近改动（以已保存文档为准）】");
    if (!touched.length) {
        lines.push("- 三件套均无内容。用户若只在聊天里说过、尚未生成/保存文档，则库中仍为空。");
    }
    else {
        var newest = touched[0];
        lines.push("- \u6700\u8FD1\u4FDD\u5B58\u7684\u662F\u300C".concat(DOC_LABEL[newest.kind], "\u300D\uFF08\u4FEE\u8BA2 ").concat(newest.revision || "?", "\uFF0C").concat(formatTime(newest.updatedAt), "\uFF09"));
        lines.push("- \u8BE5\u6587\u6863\u6458\u5F55\uFF1A".concat(contentPreview(newest.kind, newest.content)));
        for (var _c = 0, _d = touched.slice(1, 3); _c < _d.length; _c++) {
            var row = _d[_c];
            lines.push("- \u53E6\u6709\u300C".concat(DOC_LABEL[row.kind], "\u300D\u8F83\u65E7\uFF08\u4FEE\u8BA2 ").concat(row.revision || "?", "\uFF0C").concat(formatTime(row.updatedAt), "\uFF09"));
        }
    }
    var acts = (input.activities || []).slice(0, 5);
    if (acts.length) {
        lines.push("");
        lines.push("【近期操作记录】");
        for (var _e = 0, acts_1 = acts; _e < acts_1.length; _e++) {
            var a = acts_1[_e];
            var who = a.displayName || a.username || "用户";
            var detail = String(a.detail || "").trim();
            lines.push("- ".concat(formatTime(a.createdAt), " \u00B7 ").concat(who, " \u00B7 ").concat(a.action).concat(detail ? "\uFF1A".concat(detail.slice(0, 80)) : ""));
        }
    }
    lines.push("");
    lines.push("【使用要求】以上摘要与下方文档均为已保存最新版；若与会话记忆冲突，以摘要和文档为准。", "摘要只供对照，**不得据此擅自改换本轮任务**：", "- 用户本轮若是 [next — generate_prd]：必须输出完整 <artifact type=\"prd\">，即使摘要写「PRD 已有/修订 N」也要重写输出；禁止改去画原型。", "- 用户本轮若是 [next — generate_prototype]：只能写原型。", "- 「PRD缺 / 原型缺」只是状态标记，不是让你跳步换任务。");
    return lines.join("\n");
}
/** 带外层标题，可直接拼进提示词 */
function formatProjectStatusDigestBlock(digestBody) {
    var body = String(digestBody || "").trim();
    if (!body)
        return "";
    return "--- \u9879\u76EE\u5B8C\u6210\u60C5\u51B5\u6458\u8981\uFF08\u670D\u52A1\u7AEF\u81EA\u52A8\u6C47\u603B\uFF0C\u8BF7\u5148\u9605\u8BFB\uFF09 ---\n".concat(body);
}
