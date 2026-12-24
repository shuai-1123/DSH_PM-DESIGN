"use strict";
/**
 * 前端：原型生成模式（与服务端 prototypeGenerationMode 对齐）
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROTOTYPE_GENERATION_MODE_OPTIONS = exports.DEFAULT_PROTOTYPE_GENERATION_MODE = void 0;
exports.generationModeLabel = generationModeLabel;
exports.formatGenerationModeBlock = formatGenerationModeBlock;
exports.normalizePrototypeGenerationMode = normalizePrototypeGenerationMode;
exports.DEFAULT_PROTOTYPE_GENERATION_MODE = "free";
exports.PROTOTYPE_GENERATION_MODE_OPTIONS = [
    {
        value: "components",
        label: "用系统组件生成",
        help: "优先用查询/列表/表单等已有组件；没有对应组件时自动改用 AI 自由生成",
    },
    {
        value: "free",
        label: "AI自由生成",
        help: "由 AI 直接画 HTML；在工作室里会覆盖当前选中的影响范围并刷新左侧预览",
    },
];
function generationModeLabel(mode) {
    if (mode === "free")
        return "AI自由生成";
    if (mode === "library")
        return "用已有原型库生成";
    return "用系统组件生成";
}
function formatGenerationModeBlock(mode) {
    return "\u3010\u751F\u6210\u6A21\u5F0F\u3011generationMode=".concat(mode, "\uFF08").concat(generationModeLabel(mode), "\uFF09");
}
function normalizePrototypeGenerationMode(raw) {
    var s = String(raw || "")
        .trim()
        .toLowerCase();
    if (s === "free" || /自由/.test(String(raw || "")))
        return "free";
    if (s === "library" || /原型库|已有原型/.test(String(raw || ""))) {
        return "library";
    }
    return "components";
}
