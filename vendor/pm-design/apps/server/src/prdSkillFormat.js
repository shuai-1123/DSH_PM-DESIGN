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
exports.validateGeneratedPrdSkillFormat = validateGeneratedPrdSkillFormat;
var prdMerge_js_1 = require("./prdMerge.js");
/** 只校验系统保留的章节契约，不把默认 Skill 的小节名称或表格写死。 */
function validateGeneratedPrdSkillFormat(prd, scopeTitles, _prototypeDigest, _selectedSkillContent) {
    if (_prototypeDigest === void 0) { _prototypeDigest = ""; }
    if (_selectedSkillContent === void 0) { _selectedSkillContent = ""; }
    var errors = [];
    // 代码示例里的标题不参与章节校验。
    var markdown = String(prd || "").replace(/^( {0,3})(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\2[ \t]*$/gm, "");
    for (var _i = 0, _a = scopeTitles.map(function (value) { return String(value || "").trim(); }).filter(Boolean); _i < _a.length; _i++) {
        var title = _a[_i];
        var chapter = (0, prdMerge_js_1.extractGeneratedScopeChapter)(markdown, title);
        if (!chapter || !/^##\s+/.test(chapter) || !/^##\s+/m.test(markdown)) {
            errors.push("\u7F3A\u5C11\u5F71\u54CD\u8303\u56F4\u300C".concat(title, "\u300D\u7684\u540C\u540D\u4E8C\u7EA7\u7AE0\u8282"));
            continue;
        }
        var headings = __spreadArray([], chapter.matchAll(/^###\s+(.+?)\s*$/gm), true);
        if (!headings.length)
            errors.push("\u300C".concat(title, "\u300D\u7F3A\u5C11\u5E26\u7F16\u53F7\u7684\u4E09\u7EA7\u9875\u9762\u5C0F\u8282"));
        for (var _b = 0, headings_1 = headings; _b < headings_1.length; _b++) {
            var heading = headings_1[_b];
            if (!/^\d+(?:[.．]\d+)*(?:[、.．]\s*|\s+)\S/.test(heading[1])) {
                errors.push("\u300C".concat(title, "\u300D\u7684\u9875\u9762\u5C0F\u8282\u300C").concat(heading[1], "\u300D\u5FC5\u987B\u4F7F\u7528\u5E26\u7F16\u53F7\u7684\u4E09\u7EA7\u6807\u9898"));
            }
        }
    }
    return { ok: errors.length === 0, errors: errors };
}
