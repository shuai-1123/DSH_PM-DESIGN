"use strict";
/**
 * 文档预览统一格式化：需求分析 / PRD / 原型
 * - 文本文档按原始 Markdown 渲染，预览不得推断或改写作者的格式
 * - 不替代落库原文的最终形态（服务端可另做落库修补）
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeDocContentForPreview = sanitizeDocContentForPreview;
exports.formatDocContentForPreview = formatDocContentForPreview;
exports.shouldSkipLivePreviewContent = shouldSkipLivePreviewContent;
var compileComponentsPrototype_1 = require("./compileComponentsPrototype");
var prototypeSanitize_1 = require("./prototypeSanitize");
var artifactTypeInfer_1 = require("./artifactTypeInfer");
var artifactStreamParse_1 = require("./artifactStreamParse");
var DOC_START_MARKERS = {
    requirements: [
        /^#{1,6}\s+\S/u,
        /^(?:需求清单|需求分析)\s*[：:]/u,
        /^(?:需求本质|一句话目标|用户与场景|需求全貌|影响范围|需求清单|功能流程|待补充问题)\s*$/u,
    ],
    prd: [
        /^#{1,6}\s+\S/u,
        /^PRD\s*[：:]/iu,
        /^(?:\d+|[一二三四五六七八九十]+)[、.．]\s*(?:业务背景|需求背景|背景与目标|用户与场景|影响范围|需求流程|产品解决方案|功能说明|数据需求|全局规则|风险与待决)/u,
        /^(?:业务背景|需求背景|背景与目标|用户与场景|影响范围|需求流程|产品解决方案|功能说明|数据需求|全局规则|风险与待决)\s*$/u,
    ],
};
function looksLikeThinkingPrefix(text) {
    var s = String(text || "").trim();
    if (!s)
        return false;
    return (/<think\b|\[thinking\]|reasoning|思考过程|正在思考|让我|我先|我会|接下来|首先(?:需要|我会)|下面(?:开始|我将)|基于(?:以上|当前)|为了(?:确保|生成)/iu.test(s) ||
        /(?:preparing|search_files|resume this session|tool call|let me|i(?:'ll| will| need to)|we need to)/iu.test(s));
}
/**
 * 接收 AI 产物时移除 reasoning 标签、工具过程和正文标题前的思考说明。
 * 不用于手写文档预览，不推断标题或改写视觉格式。
 */
function sanitizeDocContentForPreview(type, content) {
    var text = String(content || "")
        .replace(/<think\b[^>]*>[\s\S]*?<\/think\s*>/gi, "")
        .replace(/^[ \t]*\[thinking\][^\n]*\n?/gim, "")
        .replace(/^[ \t]*(?:🔎|📖|🛠️)?\s*(?:preparing\s+search_files|search_files|resume this session|tool call)[^\n]*\n?/gim, "")
        .trimStart();
    if (!text.trim())
        return text;
    var lines = text.split("\n");
    var markers = DOC_START_MARKERS[type];
    var start = lines.findIndex(function (line) {
        return markers.some(function (re) { return re.test(line.trim()); });
    });
    if (start > 0) {
        var prefix = lines.slice(0, start).join("\n");
        if (looksLikeThinkingPrefix(prefix)) {
            text = lines.slice(start).join("\n");
        }
    }
    return text.trimStart();
}
/**
 * 准备文档预览内容。
 * - requirements / prd：保留原文；AI 过程文本在接收产物时单独清理
 * - prototype：组件 JSON 不进预览（返回空，等 document_saved 的 HTML）；
 *   HTML 会切掉思考文前缀，避免 iframe 刷英文说明
 */
function formatDocContentForPreview(type, content) {
    var raw = String(content || "");
    if (!raw.trim())
        return raw;
    // Saved documents can contain manual edits. Rendering must not infer headings,
    // renumber sections, convert prose to tables, or strip author-written content.
    if (type === "requirements" || type === "prd")
        return raw;
    if (type === "prototype") {
        // 未编译的组件 JSON 不是可预览页
        if ((0, compileComponentsPrototype_1.looksLikeComponentsPrototypeJson)(raw))
            return "";
        var cleaned = (0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(raw);
        if ((0, prototypeSanitize_1.isPrototypeProseWithoutHtml)(cleaned))
            return "";
        if ((0, artifactStreamParse_1.validateHtmlArtifact)(cleaned, { partial: true }).ok ||
            (0, artifactTypeInfer_1.looksLikePrototypeHtmlSurface)(cleaned) ||
            /<!DOCTYPE\s+html|<html[\s>]/i.test(cleaned)) {
            return (0, artifactStreamParse_1.wrapPrototypePreviewDocument)(cleaned);
        }
        return "";
    }
    return raw;
}
/** 流式回写时是否应跳过该产物（等服务端落库/编译） */
function shouldSkipLivePreviewContent(type, content) {
    if (type !== "prototype")
        return false;
    var raw = String(content || "").trim();
    if (!raw)
        return true;
    if ((0, compileComponentsPrototype_1.looksLikeComponentsPrototypeJson)(raw))
        return true;
    var cleaned = (0, prototypeSanitize_1.cleanPrototypeHtmlForPreview)(raw);
    if ((0, prototypeSanitize_1.isPrototypeProseWithoutHtml)(cleaned))
        return true;
    if ((0, artifactStreamParse_1.validateHtmlArtifact)(cleaned, { partial: true }).ok)
        return false;
    if (!(0, artifactTypeInfer_1.looksLikePrototypeHtmlSurface)(cleaned) &&
        !/<!DOCTYPE\s+html|<html[\s>]/i.test(cleaned)) {
        return true;
    }
    return false;
}
