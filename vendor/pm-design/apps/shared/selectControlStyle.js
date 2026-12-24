"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.selectControlGeometry = selectControlGeometry;
exports.selectControlCss = selectControlCss;
exports.selectControlPrompt = selectControlPrompt;
/** Geometry comes from the chosen style tokens; there is no unconditional preview override. */
function selectControlGeometry(values) {
    if (values === void 0) { values = {}; }
    var number = function (key) { return /^\d+(?:\.\d+)?$/.test(values[key] || '') ? Number(values[key]) : NaN; };
    var inset = number('selectArrowInset'), size = number('selectArrowSize'), gap = number('selectTextGap');
    if (!Number.isFinite(inset) || !Number.isFinite(size) || !Number.isFinite(gap) || size <= 0)
        return null;
    return { inset: inset, size: size, gap: gap, paddingRight: inset + size + gap };
}
function selectControlCss(values) {
    var g = selectControlGeometry(values);
    if (!g)
        return '';
    var arrow = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m3 6 5 5 5-5' fill='none' stroke='%23909399' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";
    return "appearance:none;-webkit-appearance:none;box-sizing:border-box;background-image:".concat(arrow, ";background-repeat:no-repeat;background-position:right ").concat(g.inset, "px center;background-size:").concat(g.size, "px ").concat(g.size, "px;padding-right:").concat(g.paddingRight, "px;");
}
function selectControlPrompt(values) {
    var g = selectControlGeometry(values);
    if (!g)
        return '';
    return "\u4E0B\u62C9\u63A7\u4EF6\u89C4\u8303\uFF08\u4EC5\u4F5C\u7528\u4E8E\u672C\u7EC4\u4EF6\u5B9E\u9645\u5B58\u5728\u7684\u4E0B\u62C9\u6846\uFF09\uFF1A\u7BAD\u5934\u53F3\u8FB9\u7F18\u8DDD\u63A7\u4EF6\u53F3\u8FB9\u6846 ".concat(g.inset, "px\uFF0C\u5C3A\u5BF8 ").concat(g.size, "\u00D7").concat(g.size, "px\uFF0C\u5782\u76F4\u5C45\u4E2D\uFF1B\u6587\u5B57\u4E0E\u7BAD\u5934\u81F3\u5C11\u95F4\u9694 ").concat(g.gap, "px\uFF0C\u6587\u5B57\u53F3\u4FA7\u7559\u767D\u81F3\u5C11 ").concat(g.paddingRight, "px\u3002\u539F\u751F select \u4F7F\u7528\u4EE5\u4E0B\u5C40\u90E8 CSS\uFF0C\u79FB\u9664\u7CFB\u7EDF\u7BAD\u5934\u540E\u53EA\u663E\u793A\u4E00\u679A\u56FE\u6807\uFF1A").concat(selectControlCss(values), " \u81EA\u7ED8\u4E0B\u62C9\u6846\u4EE5\u672C\u63A7\u4EF6\u4E3A\u5B9A\u4F4D\u5BB9\u5668\uFF0C\u56FE\u6807 right:").concat(g.inset, "px\u3001width/height:").concat(g.size, "px\u3001top:50%\u3001transform:translateY(-50%)\u3001pointer-events:none\u3002\u957F\u9009\u4E2D\u503C\u5728\u63A7\u4EF6\u5185\u7701\u7565\uFF0C\u7A84\u5C4F\u4E0D\u80FD\u6324\u538B\u6216\u653E\u5927\u7BAD\u5934\u3002\u6E05\u7A7A\u56FE\u6807\u53E6\u7559\u4F4D\u7F6E\uFF0C\u4E0D\u4E0E\u7BAD\u5934\u6216\u6587\u5B57\u91CD\u53E0\u3002\u53EA\u8BFB\u8BE6\u60C5\u4ECD\u4E3A\u53EA\u8BFB\u6587\u672C\uFF0C\u4E0D\u4E3A\u5E94\u7528\u6B64\u89C4\u8303\u65B0\u589E\u4E0B\u62C9\u6846\u3002");
}
