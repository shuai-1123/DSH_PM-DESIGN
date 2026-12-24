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
exports.shouldRunPrototypeArtifactPreflight = shouldRunPrototypeArtifactPreflight;
exports.shouldRunPrototypePreMergeSafety = shouldRunPrototypePreMergeSafety;
exports.validatePrototypeArtifactDelivery = validatePrototypeArtifactDelivery;
var compileComponentsPrototype_ts_1 = require("../../web/src/compileComponentsPrototype.ts");
var documents_js_1 = require("./documents.js");
var prototypeGenerationMode_js_1 = require("./prototypeGenerationMode.js");
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
/**
 * 文件源码已由 Host 完成编译、隔离预览和范围验收时，prototype.html 本身
 * 就是正式交付物，不得再套用“聊天回复里必须有 artifact”的旧预检。
 */
function shouldRunPrototypeArtifactPreflight(input) {
    return (input.expectedPrototype &&
        !input.requiresPrototypeOperations &&
        !input.sourceWorkspaceValidated);
}
/**
 * 统一源码工作区允许 Agent 只交付授权页，所以不能在它合回
 * 完整正式稿之前用“整稿体积”拦截。工作区验收会在外科合并后
 * 执行同等的范围和安全校验。
 */
function shouldRunPrototypePreMergeSafety(input) {
    return (!input.prototypeOperationsApplied &&
        !input.hasValidationWorkspace &&
        !input.isPatchMerged &&
        !input.isFullPrototypeRegen &&
        input.hasSubstantialBase);
}
/**
 * AI 回复进入通用“已交付”判断前，确认最后一份 prototype artifact 确实
 * 能生成页面。返回空串表示可继续；没有 artifact 仍由通用 missing gate 处理。
 */
function validatePrototypeArtifactDelivery(reply, options) {
    var _a;
    var prototypeBlock = __spreadArray([], (0, documents_js_1.parseArtifactBlocks)(reply), true).reverse()
        .find(function (block) { return block.type === "prototype"; });
    if (!prototypeBlock)
        return "";
    var candidate = (0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(prototypeBlock.content);
    if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(candidate)) {
        try {
            candidate = (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)(candidate, {
                prd: (options === null || options === void 0 ? void 0 : options.prd) || "",
            }).html;
        }
        catch (err) {
            return "\u7EC4\u4EF6 JSON \u65E0\u6CD5\u7F16\u8BD1\uFF1A".concat(err instanceof Error ? err.message : String(err));
        }
    }
    // Inspect actual markup, not JS object keys, CSS declarations or comments.
    // Business labels such as "Cards: 10" are content, not proof of a draft.
    var markup = candidate.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, "");
    if (/\bsame\s+shell\b[^<\n]{0,120}(?:\.{3,}|…+)|\b(?:header\s+row|cards?)\s*:\s*(?:\.{3,}|…+)|<(?:div|section|main|article|header|aside|nav|ul|ol|table|tbody|tr)\b[^>]*>\s*(?:\.{3,}|…+)\s*<\/(?:div|section|main|article|header|aside|nav|ul|ol|table|tbody|tr)>/i.test(markup)) {
        return "prototype artifact 仍含设计草稿或 HTML 占位内容，没有交付完整页面";
    }
    if (!(0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(candidate)) {
        return "prototype artifact 只有说明、占位符或伪代码，没有可预览的 HTML 屏";
    }
    var structureError = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(candidate, options === null || options === void 0 ? void 0 : options.allowedScopes);
    if (structureError)
        return structureError;
    var validated = (_a = options === null || options === void 0 ? void 0 : options.validateCandidate) === null || _a === void 0 ? void 0 : _a.call(options, candidate);
    return validated && !validated.ok ? validated.reason : "";
}
