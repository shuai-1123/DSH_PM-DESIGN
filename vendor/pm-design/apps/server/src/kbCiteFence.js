"use strict";
/**
 * 与前端 kbCite.ts 对齐的 pm-kb-cite 围栏（服务端落库用）。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.toPmKbCiteFence = toPmKbCiteFence;
exports.stripRequirementsKbSection = stripRequirementsKbSection;
exports.extractRequirementsKbSection = extractRequirementsKbSection;
exports.appendRequirementsKbSection = appendRequirementsKbSection;
exports.preserveRequirementsKbSection = preserveRequirementsKbSection;
exports.syncRequirementsArtifactInAssistantText = syncRequirementsArtifactInAssistantText;
function fenceTicksFor(body) {
    var longest = 2;
    var matches = String(body || "").match(/`+/g);
    if (matches) {
        for (var _i = 0, matches_1 = matches; _i < matches_1.length; _i++) {
            var m = matches_1[_i];
            longest = Math.max(longest, m.length);
        }
    }
    return "`".repeat(longest + 1);
}
/** 生成可写入需求分析 / PRD 的 Markdown 围栏 */
function toPmKbCiteFence(payload) {
    var query = String(payload.query || "").trim();
    var answer = String(payload.answer || "").trim();
    var head = query ? "query: ".concat(query, "\n\n") : "";
    var body = "".concat(head).concat(answer).replace(/\s+$/, "");
    var ticks = fenceTicksFor(body);
    return "".concat(ticks, "pm-kb-cite\n").concat(body, "\n").concat(ticks);
}
var KB_SECTION_RE = /\n*##\s*知识库引用\s*\n[\s\S]*$/i;
/** 去掉文末「## 知识库引用」整节（含围栏） */
function stripRequirementsKbSection(md) {
    return String(md || "")
        .replace(KB_SECTION_RE, "")
        .replace(/\s+$/, "");
}
/** 取出已有「## 知识库引用」节（含标题） */
function extractRequirementsKbSection(md) {
    var m = String(md || "").match(KB_SECTION_RE);
    return m ? m[0].replace(/^\n+/, "") : "";
}
/** 在需求分析末尾写入 / 替换「## 知识库引用」目录与引用围栏 */
function appendRequirementsKbSection(requirementsMd, cites, opts) {
    if (!cites.length)
        return String(requirementsMd || "");
    var base = stripRequirementsKbSection(requirementsMd);
    var fences = cites.map(function (c) { return toPmKbCiteFence(c); }).join("\n\n");
    var kind = (opts === null || opts === void 0 ? void 0 : opts.kind) || "impact_points";
    var intro = kind === "manual"
        ? "以下为用户确认引用的知识库内容；预览中点击蓝色「知识库引用」可查看全文。"
        : "以下为知识库中**可能涉及的影响点**（仅列示参考，正文需求分析未强制引用知识库）。预览中点击蓝色「知识库引用」可查看详情。";
    return "".concat(base, "\n\n## \u77E5\u8BC6\u5E93\u5F15\u7528\n\n").concat(intro, "\n\n").concat(fences, "\n");
}
/**
 * 更新需求分析时：若新稿没有「知识库引用」节、旧稿有，则保留旧节，
 * 避免 req_clarify 回写冲掉自动引用。
 */
function preserveRequirementsKbSection(nextMd, prevMd) {
    var next = String(nextMd || "");
    if (/##\s*知识库引用\s*$/m.test(next) || /##\s*知识库引用\s*\n/i.test(next)) {
        return next;
    }
    var prevSection = extractRequirementsKbSection(prevMd);
    if (!prevSection)
        return next;
    return "".concat(next.replace(/\s+$/, ""), "\n\n").concat(prevSection.replace(/^\n+/, ""));
}
/**
 * 把已落库的需求分析（含「知识库引用」）写回助手消息里的 artifact，
 * 否则右侧预览只显示模型原文、看不到自动引用。
 */
function syncRequirementsArtifactInAssistantText(assistantText, requirementsMd) {
    var md = String(requirementsMd || "").trim();
    var text = String(assistantText || "");
    if (!md || !text)
        return text;
    var re = /<artifact\s+type=["']requirements["']\s*>[\s\S]*?<\/artifact>/i;
    if (!re.test(text))
        return text;
    return text.replace(re, "<artifact type=\"requirements\">\n".concat(md, "\n</artifact>"));
}
