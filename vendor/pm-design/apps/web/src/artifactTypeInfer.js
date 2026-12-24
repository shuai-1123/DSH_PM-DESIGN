"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.looksLikePrototypeHtmlSurface = looksLikePrototypeHtmlSurface;
exports.looksLikePrototypePayload = looksLikePrototypePayload;
exports.inferArtifactDocType = inferArtifactDocType;
var compileComponentsPrototype_1 = require("./compileComponentsPrototype");
/** 是否像可预览的原型 HTML 表面（整页或 .screen/.modal/.drawer 片段） */
function looksLikePrototypeHtmlSurface(content) {
    var c = String(content || "");
    if (/<(section|div)\b[^>]*\b(screen|modal|drawer)\b/i.test(c))
        return true;
    if (/<!DOCTYPE\s+html|<html[\s>]/i.test(c) &&
        /class\s*=\s*["'][^"']*\bscreen\b/i.test(c)) {
        return true;
    }
    if (/<!DOCTYPE\s+html|<html[\s>]/i.test(c))
        return true;
    return false;
}
/** 内容本身像原型（HTML 或组件 JSON），不该写进需求分析 / PRD */
function looksLikePrototypePayload(content) {
    var c = String(content || "").trim();
    if (!c)
        return false;
    if ((0, compileComponentsPrototype_1.looksLikeComponentsPrototypeJson)(c))
        return true;
    if (looksLikePrototypeHtmlSurface(c))
        return true;
    return false;
}
/**
 * 推断 artifact 文档类型。
 * - 有明确 type 时以标签为准，但「漏标/错标成 prd」且正文明显是原型时纠正为 prototype
 * - 无 type 时按 HTML / 组件 JSON / 需求关键词 / 期望类型推断
 */
function inferArtifactDocType(rawType, content, expectedType) {
    var raw = String(rawType || "").toLowerCase().trim();
    var body = String(content || "").trim();
    if (raw === "requirements" || raw === "prd" || raw === "prototype") {
        // 明确标了需求分析/PRD，但正文是原型 JSON/HTML：纠正，避免污染文档区
        if ((raw === "requirements" || raw === "prd") &&
            looksLikePrototypePayload(body)) {
            return "prototype";
        }
        return raw;
    }
    if (looksLikePrototypePayload(body))
        return "prototype";
    if (/需求清单|P0|待决|功能清单/m.test(body))
        return "requirements";
    if (expectedType === "requirements" ||
        expectedType === "prd" ||
        expectedType === "prototype") {
        return expectedType;
    }
    return "prd";
}
