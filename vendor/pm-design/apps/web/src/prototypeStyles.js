"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_STYLE_PICK_KEY = exports.DEFAULT_PROTOTYPE_STYLE_ID = exports.PROTOTYPE_STYLES = void 0;
exports.isBuiltinStyleId = isBuiltinStyleId;
exports.userStyleKey = userStyleKey;
exports.parseUserStyleKey = parseUserStyleKey;
exports.getPrototypeStyle = getPrototypeStyle;
exports.resolveBuiltinStyle = resolveBuiltinStyle;
var styleModules_1 = require("../../shared/styleModules");
var admin_json_1 = require("./stylePresets/admin.json");
var styleTokenSchema_1 = require("./styleTokenSchema");
function isBuiltinStyleId(id) {
    return id === "oms_admin" || id === "oms_mobile";
}
function userStyleKey(templateId) {
    return "user:".concat(templateId);
}
function parseUserStyleKey(key) {
    if (!key.startsWith("user:"))
        return null;
    var id = key.slice(5).trim();
    return id || null;
}
var officialTokens = (0, styleTokenSchema_1.normalizeStyleTokens)((0, styleModules_1.officialStyleTokens)("web"));
exports.PROTOTYPE_STYLES = [{
        // Preserve the default key used by existing projects.
        id: "oms_admin",
        name: "中后台样式风格",
        summary: admin_json_1.default.summary,
        suitedFor: admin_json_1.default.suitedFor,
        sourceTemplateId: admin_json_1.default.sourceTemplateId,
        tokens: officialTokens,
        extraCode: admin_json_1.default.extraCode,
        prompt: (0, styleTokenSchema_1.tokensToPrompt)("中后台样式风格", (0, styleModules_1.resolveStyleModules)(officialTokens, "web", null).tokens, admin_json_1.default.extraCode),
    }, { id: "oms_mobile", name: "移动端基础样式", summary: "移动端组件与触屏布局", suitedFor: "移动端", tokens: (0, styleTokenSchema_1.normalizeStyleTokens)((0, styleModules_1.officialStyleTokens)("mobile")), extraCode: "", sourceTemplateId: "official-mobile-v1", prompt: (0, styleTokenSchema_1.tokensToPrompt)("移动端基础样式", (0, styleTokenSchema_1.normalizeStyleTokens)((0, styleModules_1.officialStyleTokens)("mobile")), "") }];
function getPrototypeStyle(id) {
    return (exports.PROTOTYPE_STYLES.find(function (s) { return s.id === id; }) || exports.PROTOTYPE_STYLES[0]);
}
function resolveBuiltinStyle(key) {
    var style = getPrototypeStyle(key);
    return {
        id: style.id,
        name: style.name,
        prompt: style.prompt,
        summary: style.summary,
        suitedFor: style.suitedFor,
    };
}
exports.DEFAULT_PROTOTYPE_STYLE_ID = "oms_admin";
exports.DEFAULT_STYLE_PICK_KEY = exports.DEFAULT_PROTOTYPE_STYLE_ID;
