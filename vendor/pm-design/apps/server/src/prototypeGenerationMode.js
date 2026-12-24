"use strict";
/**
 * 原型「生成模式」：原型库 / 系统组件优先 / AI 自由 HTML。
 * 选原型库但匹配不到 → 降级系统组件；选组件但系统没有 → 降级自由生成。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYSTEM_BUILDER_COMPONENT_CATALOG = exports.DEFAULT_PROTOTYPE_GENERATION_MODE = void 0;
exports.normalizePrototypeGenerationMode = normalizePrototypeGenerationMode;
exports.generationModeLabel = generationModeLabel;
exports.parseGenerationModeFromText = parseGenerationModeFromText;
exports.formatGenerationModeBlock = formatGenerationModeBlock;
exports.parsePrototypeFocusScopes = parsePrototypeFocusScopes;
exports.looksLikePrototypeHtmlSurface = looksLikePrototypeHtmlSurface;
exports.formatGenerationModeAgentRules = formatGenerationModeAgentRules;
exports.resolveGenerationModeForPrompt = resolveGenerationModeForPrompt;
exports.countBuilderBlocksInHtml = countBuilderBlocksInHtml;
exports.describeComponentsModeOutcome = describeComponentsModeOutcome;
var prototypeLibrary_js_1 = require("./prototypeLibrary.js");
var systemSkillContracts_js_1 = require("./systemSkillContracts.js");
exports.DEFAULT_PROTOTYPE_GENERATION_MODE = "free";
/** 系统已有、可优先使用的搭建组件（与前端 BuilderBlockType 对齐） */
exports.SYSTEM_BUILDER_COMPONENT_CATALOG = [
    { type: "query", label: "查询条件", platforms: "web/mobile" },
    { type: "table", label: "列表", platforms: "web/mobile" },
    { type: "action", label: "操作项/按钮行", platforms: "web/mobile" },
    { type: "modal", label: "弹窗", platforms: "web/mobile" },
    { type: "menu", label: "菜单/底栏导航", platforms: "web/mobile" },
    { type: "detail", label: "表单/详情（整页或弹窗）", platforms: "web/mobile" },
    { type: "back", label: "返回", platforms: "mobile" },
    { type: "pageTitle", label: "页面标题", platforms: "mobile" },
    { type: "shortcut", label: "快捷卡片", platforms: "mobile" },
    { type: "cardList", label: "卡片列表", platforms: "mobile" },
];
function normalizePrototypeGenerationMode(raw) {
    var s = String(raw || "")
        .trim()
        .toLowerCase();
    if (s === "free" ||
        s === "ai_free" ||
        s === "html" ||
        /自由/.test(String(raw || ""))) {
        return "free";
    }
    if (s === "library" ||
        s === "proto_library" ||
        s === "prototype_library" ||
        /原型库|已有原型/.test(String(raw || ""))) {
        return "library";
    }
    if (s === "components" ||
        s === "component" ||
        s === "builder" ||
        /组件|系统组件/.test(String(raw || ""))) {
        return "components";
    }
    return exports.DEFAULT_PROTOTYPE_GENERATION_MODE;
}
function generationModeLabel(mode) {
    if (mode === "free")
        return "AI自由生成";
    if (mode === "library")
        return "用已有原型库生成";
    return "用系统组件生成";
}
/** 从用户消息 / 表单答案里解析生成模式 */
function parseGenerationModeFromText(text) {
    var t = String(text || "");
    if (!t.trim())
        return null;
    var tagged = t.match(/【生成模式】\s*(?:generationMode\s*=\s*)?(library|components|free|component|html|proto_library)/i);
    if (tagged === null || tagged === void 0 ? void 0 : tagged[1])
        return normalizePrototypeGenerationMode(tagged[1]);
    var line = t.match(/生成模式[：:]\s*(library|components|free|用已有原型库生成|用系统组件生成|AI自由生成|系统组件|自由生成|原型库)/i);
    if (line === null || line === void 0 ? void 0 : line[1])
        return normalizePrototypeGenerationMode(line[1]);
    var formLine = t.match(/^\s*-\s*(?:生成模式|generationMode)\s*[:：]\s*(.+)\s*$/im);
    if (formLine === null || formLine === void 0 ? void 0 : formLine[1]) {
        var vm = formLine[1].match(/\[value:\s*([^\]]+)\]/);
        return normalizePrototypeGenerationMode((vm === null || vm === void 0 ? void 0 : vm[1]) || formLine[1]);
    }
    return null;
}
function formatGenerationModeBlock(mode) {
    return "\u3010\u751F\u6210\u6A21\u5F0F\u3011generationMode=".concat(mode, "\uFF08").concat(generationModeLabel(mode), "\uFF09");
}
/** 从 [next — generate_prototype] 消息解析「仅覆盖」影响范围 */
function parsePrototypeFocusScopes(message) {
    var text = String(message || "");
    var m = text.match(/【仅覆盖影响范围】\s*([^\n【]+)/);
    if (!(m === null || m === void 0 ? void 0 : m[1]))
        return [];
    return m[1]
        .split(/[,，、]/)
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
}
/** 是否像可合并的原型 HTML（含 screen/modal/drawer 或整页文档） */
function looksLikePrototypeHtmlSurface(content) {
    var c = String(content || "");
    if (/<(section|div)\b[^>]*\b(screen|modal|drawer)\b/i.test(c))
        return true;
    if (/<!DOCTYPE\s+html|<html[\s>]/i.test(c) && /class\s*=\s*["'][^"']*\bscreen\b/i.test(c)) {
        return true;
    }
    return false;
}
function catalogLines() {
    return exports.SYSTEM_BUILDER_COMPONENT_CATALOG.map(function (c) { return "- `".concat(c.type, "` ").concat(c.label, "\uFF08").concat(c.platforms, "\uFF09"); }).join("\n");
}
function formatComponentsRules(opts) {
    var selectedNote = (opts === null || opts === void 0 ? void 0 : opts.hasSelectedBuilderBlock) === false
        ? "\n- **\u672C\u6B21\u70B9\u9009\u533A\u57DF\u4E0D\u662F\u7CFB\u7EDF\u7EC4\u4EF6**\uFF08\u65E0 data-pm-block-id\uFF09\uFF1A\u5BF9\u672C\u5904\u6539\u52A8\u8BF7\u6309\u300CAI\u81EA\u7531\u751F\u6210\u300D\u6539 HTML \u7247\u6BB5\uFF1B\u4E0D\u8981\u5047\u88C5\u6539\u7EC4\u4EF6\u914D\u7F6E\u3002"
        : (opts === null || opts === void 0 ? void 0 : opts.hasSelectedBuilderBlock) === true
            ? "\n- **\u672C\u6B21\u70B9\u9009\u843D\u5728\u7CFB\u7EDF\u7EC4\u4EF6\u4E0A**\uFF1A\u5C3D\u91CF\u4FDD\u6301 data-pm-block-id / data-pm-block-type\uFF0C\u53EA\u6539\u8BE5\u7EC4\u4EF6\u5185\u5916\u5FC5\u8981\u7ED3\u6784\uFF1B\u4E0D\u8981\u62C6\u6389\u7EC4\u4EF6\u6807\u8BB0\u3002"
            : "";
    var head = (opts === null || opts === void 0 ? void 0 : opts.preamble)
        ? "\u3010\u751F\u6210\u6A21\u5F0F\uFF1A".concat(opts.preamble, "\u3011")
        : "【生成模式：用系统组件生成】";
    // 点选改组件：仍改 HTML 片段；整页生成：只输出结构化 JSON，由本机渲染器编译（与手建同款）
    if ((opts === null || opts === void 0 ? void 0 : opts.hasSelectedBuilderBlock) === true ||
        (opts === null || opts === void 0 ? void 0 : opts.hasSelectedBuilderBlock) === false) {
        return "".concat(head, "\n- ").concat(systemSkillContracts_js_1.SIMPLE_PROTOTYPE_PRESENTATION_RULE, "\n- \u70B9\u9009\u6539\u7A3F\uFF1A\u4FDD\u6301\u7CFB\u7EDF\u7EC4\u4EF6\u6807\u8BB0\uFF08data-pm-block-id / type\uFF09\uFF1B\u65E0\u7EC4\u4EF6\u533A\u53EF\u6539\u81EA\u7531 HTML\u3002\u80FD\u770B\u89C1\u7684\u5185\u5BB9\u76F4\u63A5\u5199\u5728\u9875\u9762\u4E0A\uFF0C\u4E0D\u8981\u7528\u811A\u672C\u628A\u5217\u8868\u753B\u51FA\u6765\u3002\n- **\u7CFB\u7EDF\u7EC4\u4EF6\u76EE\u5F55**\uFF1A\n").concat(catalogLines(), "\n- \u5217\u8868\u9875\u987A\u5E8F\u5FC5\u987B\u662F\uFF1A\u67E5\u8BE2\u6761\u4EF6 \u2192 \u64CD\u4F5C\u9879 \u2192 \u5217\u8868\u3002\n- \u64CD\u4F5C\u6253\u5F00\u8868\u5355\u987B\u7528 `pmOpenBoundSurface('\u8868\u9762id')`\u3002").concat(selectedNote);
    }
    return "".concat(head, "\n- ").concat(systemSkillContracts_js_1.SIMPLE_PROTOTYPE_PRESENTATION_RULE, "\n- **\u7981\u6B62\u76F4\u63A5\u8F93\u51FA\u5B8C\u6574 HTML \u6587\u6863**\u3002\u53EA\u8F93\u51FA `<artifact type=\"prototype\">` \u5185\u7684 **JSON**\uFF08\u4E0D\u8981 markdown \u56F4\u680F\u3001\u4E0D\u8981\u89E3\u91CA\uFF09\u3002\n- \u7CFB\u7EDF\u7F16\u8BD1\u5217\u8868\u65F6\u76F4\u63A5\u5199\u51FA\u793A\u4F8B\u884C\u548C\u70B9\u51FB\u6309\u94AE\uFF0C\u4E0D\u8981\u518D\u914D\u4E00\u6BB5\u811A\u672C\u628A\u8868\u683C\u753B\u51FA\u6765\u3002freeHtml \u4E5F\u53EA\u5199\u5DF2\u7ECF\u80FD\u770B\u89C1\u7684 HTML\uFF1B\u6253\u5F00\u3001\u5173\u95ED\u3001\u5207\u6362\u7528\u70B9\u51FB\u4E8B\u4EF6\u3002\u4E0D\u8981\u5728 freeHtml \u91CC\u7528 innerHTML \u62FC\u63A5\u5217\u8868\u6216\u4E34\u65F6\u751F\u6210\u5F39\u7A97\u3002\n- \u672C\u673A\u5C06\u7528\u4E0E\u624B\u5EFA**\u540C\u4E00\u5957\u7EC4\u4EF6\u6E32\u67D3\u5668**\u7F16\u8BD1\u6210\u53EF\u4EA4\u4E92\u9AD8\u4FDD\u771F\u539F\u578B\uFF1B\u4F60\u8D1F\u8D23\u6620\u5C04\u7EC4\u4EF6\u4E0E\u5B57\u6BB5\uFF0C\u4E0D\u8D1F\u8D23\u624B\u5199 class\u3002\n- **\u7CFB\u7EDF\u7EC4\u4EF6\u76EE\u5F55\uFF08\u4EC5\u8FD9\u4E9B\u7B97\u300C\u5DF2\u6709\u300D\uFF09**\uFF1A\n").concat(catalogLines(), "\n- JSON \u683C\u5F0F\uFF1A\n```\n{\n  \"pages\": [\n    {\n      \"title\": \"\u4E0E\u5F71\u54CD\u8303\u56F4/PRD ## \u6807\u9898\u5B8C\u5168\u4E00\u81F4\",\n      \"platform\": \"web\",\n      \"kind\": \"screen\",\n      \"blocks\": [ /* \u7CFB\u7EDF\u7EC4\u4EF6 */ ],\n      \"freeHtml\": \"\u4EC5\u76EE\u5F55\u6CA1\u6709\u7684\u80FD\u529B\u624D\u5199\uFF1B\u53EF\u5D4C\u4E3B\u533A\u7684 HTML \u7247\u6BB5\uFF0C\u4E0D\u8981\u6574\u9875\u58F3\",\n      \"freeHtmlPlace\": \"auto|start|afterQuery|beforeTable|afterTable|end\"\n    },\n    {\n      \"title\": \"\u65B0\u5EFAxxx\",\n      \"platform\": \"web\",\n      \"kind\": \"screen\",\n      \"embedded\": true,\n      \"parentTitle\": \"\u5217\u8868\u9875\u6807\u9898\",\n      \"blocks\": [{ \"id\":\"d1\",\"type\":\"detail\",\"title\":\"\u65B0\u5EFAxxx\",\"interactType\":\"page\",\"fields\":[...],\"actions\":[\"\u8FD4\u56DE\",\"\u4FDD\u5B58\"] }]\n    }\n  ]\n}\n```\n- platform \u53EA\u80FD\u662F `web` \u6216 `mobile`\uFF0C\u5FC5\u987B\u670D\u4ECE\u9700\u6C42\u8986\u76D6\u7AEF\u53E3\u53CA scope_bindings\uFF1B\u79FB\u52A8\u7AEF\u8303\u56F4\u5FC5\u987B\u8F93\u51FA `\"platform\":\"mobile\"`\uFF0C\u7981\u6B62\u56E0\u4E3A\u793A\u4F8B\u662F web \u800C\u9ED8\u8BA4\u6210 web\u3002\n- \u79FB\u52A8\u7AEF\u5BBF\u4E3B\u9875\u4E0B\u81EA\u52A8\u8865\u9F50\u7684\u65B0\u5EFA\u3001\u7F16\u8F91\u3001\u8BE6\u60C5\u3001\u5F39\u7A97\u4E5F\u5FC5\u987B\u7EE7\u627F `mobile`\uFF1BWeb \u4E0E\u79FB\u52A8\u7AEF\u540C\u540D\u65F6\u4ECD\u6309 platform \u5206\u5F00\u751F\u6210\uFF0C\u4E0D\u5F97\u5171\u7528\u8868\u9762\u3002\n- blocks \u7C7B\u578B\u793A\u4F8B\uFF1A\n  - query: `{\"id\":\"q1\",\"type\":\"query\",\"title\":\"\u67E5\u8BE2\u6761\u4EF6\",\"fields\":[{\"id\":\"f1\",\"label\":\"\u5355\u53F7\",\"control\":\"input|select|date|daterange\"}]}`\n  - action: `{\"id\":\"a1\",\"type\":\"action\",\"title\":\"\u65B0\u5EFA\",\"style\":\"primary|default\",\"modalSurfaceId\":null}`\uFF08\u67E5\u8BE2/\u91CD\u7F6E\u52FF\u518D\u5199 action\uFF09\n  - table: `{\"id\":\"t1\",\"type\":\"table\",\"title\":\"\u5217\u8868\",\"columns\":[{\"id\":\"c1\",\"label\":\"\u5217\u540D\"}],\"actions\":[\"\u8BE6\u60C5\",\"\u7F16\u8F91\"],\"actionModals\":{}}`\n  - detail: `{\"id\":\"d1\",\"type\":\"detail\",\"title\":\"\u8868\u5355\",\"interactType\":\"page|modal\",\"fields\":[...],\"actions\":[\"\u4FDD\u5B58\"]}`\n  - menu / modal / \u79FB\u52A8\u7AEF back\u00B7pageTitle\u00B7shortcut\u00B7cardList \u6309\u76EE\u5F55\u4F7F\u7528\n- **\u80FD\u529B\u5339\u914D**\uFF1A\u6709\u5BF9\u5E94\u7EC4\u4EF6\u7C7B\u578B\u5C31\u5FC5\u987B\u8FDB blocks\uFF1B\u53EA\u6709\u76EE\u5F55\u6CA1\u6709\u7684\u80FD\u529B\u624D\u8FDB freeHtml\u3002\u7981\u6B62\u628A\u5217\u8868/\u8868\u5355\u6574\u9875\u53EA\u5199\u8FDB freeHtml\u3002\n- **\u5217\u8868\u9875**\uFF1A\u6BCF\u9875 blocks \u987A\u5E8F\u8BED\u4E49\u4E3A \u67E5\u8BE2 \u2192 \u64CD\u4F5C\u9879 \u2192 \u5217\u8868\uFF1B\u4E0D\u8981\u5E73\u94FA\u8BE6\u60C5/\u7F16\u8F91\u3002\n- **\u8868\u5355\u7ED1\u5B9A\uFF08\u5FC5\u987B\uFF09**\uFF1A\n  - \u5DE5\u5177\u680F\u300C\u65B0\u5EFA/\u65B0\u589E/\u521B\u5EFA\u300D\u2192 \u53E6\u5EFA embedded \u6574\u9875\u8868\u5355\uFF08interactType=page\uFF09\uFF0CparentTitle=\u5217\u8868\u6807\u9898\uFF1Baction.modalSurfaceId \u53EF\u5148 null\uFF08\u670D\u52A1\u7AEF\u4F1A\u81EA\u52A8\u7ED1\u5B9A\uFF09\u3002\n  - \u884C\u5185\u300C\u7F16\u8F91\u300D\u2192 \u5F39\u7A97\u6216\u6574\u9875\u8868\u5355\uFF08\u6309 PRD\uFF1B\u9ED8\u8BA4 modal\uFF09\uFF1B\u300C\u8BE6\u60C5/\u66F4\u591A\u300D\u2192 \u9ED8\u8BA4\u6574\u9875\uFF1B\u5199\u5165 table.actions\uFF0CactionModals \u53EF\u5148\u7A7A\u3002\n- freeHtml \u4E0D\u8981\u5199\u5206\u9875\u5668\u3001\u4E0D\u8981 html/body/\u6574\u9875\u58F3\uFF1B\u7CFB\u7EDF\u4F1A\u6807\u8BB0\u4E3A\u300CAI\u751F\u6210\u300D\u4E14\u9ED8\u8BA4\u4E0D\u53EF\u5220\u9664\u3002\n- freeHtmlPlace\uFF1A\u7EDF\u8BA1/\u6307\u6807\u5361\u7528 afterQuery\uFF1B\u8BF4\u660E/\u63D0\u793A\u7528 afterTable\uFF1B\u5217\u8868\u9875\u4E0D\u786E\u5B9A\u65F6\u7528 beforeTable \u6216 auto\uFF08\u52FF\u4E00\u5F8B\u653E\u672B\u5C3E\uFF09\u3002\n- \u6BCF\u4E2A\u5217\u8868\u9875\u53EA\u4FDD\u7559 **\u4E00\u4EFD** query + **\u4E00\u4EFD** table\uFF1B\u4E0D\u8981\u91CD\u590D\u8F93\u51FA\u3002\n- \u6BCF\u4E2A\u5BBF\u4E3B\u9875 title \u5FC5\u987B\u4E0E PRD \u5F71\u54CD\u8303\u56F4\u7AE0\u8282\u540D\u4E00\u81F4\uFF1B\u5185\u5D4C\u8868\u5355 title \u7528\u300C\u65B0\u5EFA/\u7F16\u8F91/\u8BE6\u60C5+\u4E1A\u52A1\u540D\u300D\u3002\n- \u7F16\u7801\uFF1AUTF-8 \u7B80\u4F53\u4E2D\u6587\u3002").concat(selectedNote);
}
/** 写入 Agent 提示：组件优先 + 无组件则自由降级；库模式见 resolve */
function formatGenerationModeAgentRules(mode, opts) {
    if (mode === "free") {
        return "\u3010\u751F\u6210\u6A21\u5F0F\uFF1AAI\u81EA\u7531\u751F\u6210\u3011\n- ".concat(systemSkillContracts_js_1.SIMPLE_PROTOTYPE_PRESENTATION_RULE, "\n- **\u6D41\u7A0B\u4E0D\u53D8**\uFF1A\u7528\u6237\u5DF2\u5728\u7ED3\u6784\u5316\u8868\u5355\u91CC\u9009\u597D\u5F71\u54CD\u8303\u56F4 / \u6539\u52A8\u76EE\u6807\uFF1B\u4F60\u53EA\u8D1F\u8D23\u6309\u8868\u5355\u753B HTML\uFF0C\u4E0D\u8981\u518D\u53D1\u786E\u8BA4\u8868\u5355\u3002\n- \u76F4\u63A5\u8F93\u51FA\u53EF\u4EA4\u4E92 HTML \u8868\u9762\uFF08.screen / .modal / .drawer\uFF09\uFF0C**\u4E0D\u5FC5**\u5957\u7CFB\u7EDF\u7EC4\u4EF6\uFF0C\u4E5F**\u4E0D\u8981**\u8F93\u51FA pages/blocks JSON\u3002\n- \u6BCF\u4E2A\u8868\u9762\u5FC5\u987B\u5E26 `data-scope`\uFF0C\u6587\u5B57\u4E0E\u8868\u5355\u52FE\u9009\u7684\u5F71\u54CD\u8303\u56F4\u540D\u4E00\u81F4\uFF1B\u753B\u5B8C\u540E\u9884\u89C8\u4F1A\u843D\u5728\u8FD9\u4E9B\u5F71\u54CD\u8303\u56F4\u4E0A\u3002\n- \u5E73\u53F0\u5FC5\u987B\u670D\u4ECE\u9700\u6C42\u8986\u76D6\u7AEF\u53E3\u53CA scope_bindings\uFF1A\u79FB\u52A8\u7AEF\u6839\u8868\u9762\u5FC5\u987B\u5E26 `data-pm-platform=\"mobile\"`\uFF0CWeb \u6839\u8868\u9762\u5E26 `data-pm-platform=\"web\"`\uFF1B\u5DF2\u6709\u8868\u9762\u7684\u5E73\u53F0\u5C5E\u6027\u5FC5\u987B\u539F\u6837\u4FDD\u7559\u3002\n- \u79FB\u52A8\u7AEF\u4F7F\u7528\u5BF9\u5E94\u7AEF\u7684 Skill \u548C\u7528\u6237\u8981\u6C42\u5B9E\u73B0\u5E03\u5C40\u4E0E\u5BFC\u822A\uFF1B\u4FDD\u7559 mobile \u5E73\u53F0\u6807\u8BC6\u548C\u771F\u5B9E\u4EA4\u4E92\uFF0C\u5176\u5F39\u7A97\u548C\u62BD\u5C49\u7EE7\u627F\u5BBF\u4E3B\u9875\u7684 mobile \u5E73\u53F0\uFF0C\u4E0D\u5957\u7528\u684C\u9762\u7CFB\u7EDF\u7EC4\u4EF6\u3002\u9884\u89C8\u5668\u63D0\u4F9B\u8BBE\u5907\u89C6\u53E3\uFF0C\u4E0D\u8981\u91CD\u590D\u5D4C\u5957\u8BBE\u5907\u5916\u58F3\u3002\n- \u5DF2\u6709\u6574\u7AD9\u539F\u578B\u65F6\uFF1A\u53EA\u8F93\u51FA\u672C\u6B21\u8981\u6539\u7684\u8868\u9762\u5373\u53EF\uFF08\u53EF\u5E26\u6216\u4E0D\u5E26\u5B8C\u6574 <!DOCTYPE>\uFF09\uFF1B\u670D\u52A1\u7AEF\u4F1A\u6309\u5F71\u54CD\u8303\u56F4\u5916\u79D1\u5408\u5E76\uFF0C\u5176\u5B83\u5C4F\u539F\u6837\u4FDD\u7559\u3002\n- \u7981\u6B62\u91CD\u5199\u672A\u52FE\u9009\u8303\u56F4\u7684\u5C4F\u3001\u7981\u6B62\u5220\u914D\u5BF9\u9875\u3001\u7981\u6B62\u65B0\u589E\u5168\u5C40 style / \u6539\u5199 switchScreen\u3002\n- **\u7ED3\u6784\u4E0E\u89C6\u89C9**\uFF1A\u5E03\u5C40\u3001CSS \u7C7B\u540D\u3001\u63A7\u4EF6\u7ED3\u6784\u3001\u5C3A\u5BF8\u548C\u6EDA\u52A8\u65B9\u5F0F\u670D\u4ECE\u5F53\u524D Skill \u4E0E\u7528\u6237\u8981\u6C42\uFF0C\u4E0D\u8981\u6C42 .filter-item\u3001pm-block \u6216\u4EFB\u4F55\u7CFB\u7EDF\u7EC4\u4EF6\u9AA8\u67B6\u3002\u53EA\u4FDD\u7559\u9884\u89C8\u548C\u8303\u56F4\u5B9A\u4F4D\u5FC5\u9700\u7684 surface \u6807\u8BC6\uFF1B\u4EA4\u4E92\u771F\u5B9E\u53EF\u7528\uFF0C\u5185\u5BB9\u548C\u64CD\u4F5C\u4E0D\u5F97\u56E0\u88C1\u5207\u800C\u4E0D\u53EF\u8BBF\u95EE\u3002");
    }
    if (mode === "library") {
        var matched = (opts === null || opts === void 0 ? void 0 : opts.libraryMatched) || [];
        if (matched.length) {
            return "".concat((0, prototypeLibrary_js_1.formatLibraryBasePromptBlock)(matched), "\n").concat((opts === null || opts === void 0 ? void 0 : opts.libraryNote) ? "\n".concat(opts.libraryNote) : "");
        }
        // 未匹配：降级组件规则
        return formatComponentsRules({
            hasSelectedBuilderBlock: opts === null || opts === void 0 ? void 0 : opts.hasSelectedBuilderBlock,
            preamble: "用已有原型库生成 → 未匹配到库条目，已降级为系统组件（无组件再降级自由 HTML）",
        });
    }
    return formatComponentsRules({
        hasSelectedBuilderBlock: opts === null || opts === void 0 ? void 0 : opts.hasSelectedBuilderBlock,
    });
}
/**
 * 解析用户所选模式；若为 library 则做名称匹配并可能降级。
 * 供 chat / skills 注入提示词。
 */
function resolveGenerationModeForPrompt(opts) {
    var mode = opts.mode || exports.DEFAULT_PROTOTYPE_GENERATION_MODE;
    if (mode !== "library") {
        return {
            rules: formatGenerationModeAgentRules(mode, {
                hasSelectedBuilderBlock: opts.hasSelectedBuilderBlock,
            }),
            note: "",
            effectiveMode: mode,
        };
    }
    var resolved = (0, prototypeLibrary_js_1.resolveLibraryGeneration)(opts.userId, opts.matchTexts);
    if (resolved.effectiveMode === "library") {
        return {
            rules: formatGenerationModeAgentRules("library", {
                libraryMatched: resolved.matched,
                libraryNote: resolved.note,
                hasSelectedBuilderBlock: opts.hasSelectedBuilderBlock,
            }),
            note: resolved.note,
            effectiveMode: "library",
        };
    }
    return {
        rules: formatGenerationModeAgentRules("library", {
            libraryMatched: [],
            hasSelectedBuilderBlock: opts.hasSelectedBuilderBlock,
        }),
        note: resolved.note,
        effectiveMode: "components",
    };
}
/** 统计 HTML 里可编辑的系统组件节点数（排除 action-row 外壳等） */
function countBuilderBlocksInHtml(html) {
    return (String(html || "").match(/data-pm-block-type\s*=\s*["'](?:query|table|action|detail|menu|modal|cardList|shortcut|back|pageTitle)["']/gi) || []).length;
}
/**
 * 组件模式结果说明：若几乎没有组件标记，视为已按规则降级为自由生成。
 */
function describeComponentsModeOutcome(mode, html, libraryNote) {
    if (mode === "library" && libraryNote) {
        return { usedFallback: /降级/.test(libraryNote), note: libraryNote };
    }
    if (mode !== "components") {
        return { usedFallback: false, note: mode === "library" ? "" : "" };
    }
    var n = countBuilderBlocksInHtml(html);
    if (n > 0) {
        return {
            usedFallback: false,
            note: "\uFF08\u751F\u6210\u6A21\u5F0F\uFF1A\u7CFB\u7EDF\u7EC4\u4EF6\uFF1B\u672C\u7A3F\u542B\u7EA6 ".concat(n, " \u4E2A\u7EC4\u4EF6\u8282\u70B9\uFF09"),
        };
    }
    return {
        usedFallback: true,
        note: "（生成模式原选「系统组件」，但本稿未映射到已有组件，已按规则降级为 AI 自由生成）",
    };
}
