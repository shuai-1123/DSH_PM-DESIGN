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
exports.buildPrototypeSuccessReceipt = buildPrototypeSuccessReceipt;
exports.buildPrototypeFailureReceipt = buildPrototypeFailureReceipt;
exports.missingPrototypeOperationsReason = missingPrototypeOperationsReason;
var prototypeDiagnostics_js_1 = require("./prototypeDiagnostics.js");
var prototypePreviewAvailability_js_1 = require("./prototypePreviewAvailability.js");
function cleanFailureReason(value) {
    return String(value || "")
        .replace(/^\s*[（(]?原型未保存[：:]\s*/u, "")
        .replace(/[。.]?\s*正式原型保持不变[。.]?[）)]?\s*$/u, "")
        .replace(/[）)]\s*$/u, "")
        .trim();
}
/**
 * 最终成功文案只能由 Host 在验收与事务提交后生成，不能复用 Agent 的自述。
 */
function buildPrototypeSuccessReceipt(input) {
    if (!input.changed) {
        return "\u672C\u8F6E\u539F\u578B\u5185\u5BB9\u4E0E\u6B63\u5F0F\u7248\u672C\u4E00\u81F4\uFF0C\u672A\u91CD\u590D\u5199\u5165\u3002\u9875\u9762\u6548\u679C\u4E0E\u4EA4\u4E92\u4ECD\u9700\u5728\u9884\u89C8\u4E2D\u6838\u5BF9\u3002\n\n<document-ready type=\"prototype\"></document-ready>";
    }
    if (input.browserVerificationSkipped)
        return "\u539F\u578B\u5DF2\u5199\u5165\u6B63\u5F0F\u7248\u672C\u3002\n\u6E90\u7801\u68C0\u67E5\uFF1A\u901A\u8FC7\u3002\n\u6D4F\u89C8\u5668\u4EA4\u4E92\u9A8C\u8BC1\uFF1A\u672A\u5B8C\u6210\u3002\n".concat(prototypePreviewAvailability_js_1.UNVERIFIED_PREVIEW_NOTICE, "\n\n<document-ready type=\"prototype\"></document-ready>");
    if (input.deliveryVerified)
        return '原型已写入正式版本。\n\n交付源码与原有交互保护：通过；预览完整性检查：通过；正式保存：完成。\n业务交互：本次未取得可核验测试结果，请以智能体自检和实际使用结果为准。\n\n<document-ready type="prototype"></document-ready>';
    if (input.interactionPlanUnavailable)
        return '原型已通过源码检查并写入正式版本。本轮交互识别降级：已有交互已按保护规则检查，新增交互尚未完成计划验收，请在预览中确认。\n\n<document-ready type="prototype"></document-ready>';
    var subject = input.path === "source_workspace"
        ? "原型源码"
        : input.path === "structured_operations"
            ? "原型结构化操作"
            : "原型产物";
    if (input.interactionPlanVerified)
        return "".concat(subject, "\u5DF2\u5199\u5165\u6B63\u5F0F\u7248\u672C\u3002\n\n\u6E90\u7801\u68C0\u67E5\uFF1A\u901A\u8FC7\uFF1B\u5DF2\u6709\u4EA4\u4E92\u4FDD\u62A4\uFF1A\u901A\u8FC7\uFF1B\u672C\u8F6E\u4EA4\u4E92\uFF1A").concat(input.requiredInteractionCount ? "\u5DF2\u9A8C\u8BC1 ".concat(input.requiredInteractionCount, " \u9879") : '未要求新增交互', "\uFF1B\u6B63\u5F0F\u4FDD\u5B58\uFF1A\u5B8C\u6210\u3002\n\n<document-ready type=\"prototype\"></document-ready>");
    return "".concat(subject, "\u5DF2\u901A\u8FC7\u6E90\u7801\u68C0\u67E5\uFF0C\u5E76\u5DF2\u5199\u5165\u6B63\u5F0F\u7248\u672C\u3002\u9875\u9762\u6548\u679C\u4E0E\u4EA4\u4E92\u4ECD\u9700\u5728\u9884\u89C8\u4E2D\u6838\u5BF9\u3002\n\n<document-ready type=\"prototype\"></document-ready>");
}
/**
 * 失败回执同样由 Host 统一生成，避免出现“Agent 说完成 + 服务端说未保存”的矛盾消息。
 */
function buildPrototypeFailureReceipt(reason) {
    var detail = cleanFailureReason(reason);
    var diagnosis = (0, prototypeDiagnostics_js_1.prototypeFailureDiagnosis)(detail);
    return "\u672C\u6B21\u4FEE\u6539\u5C1A\u672A\u5168\u90E8\u5B8C\u6210\uFF0C\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\u5DF2\u4FDD\u7559\u672C\u8F6E\u8981\u6C42\uFF0C\u53EF\u7EE7\u7EED\u5904\u7406\u3002\n\n\u539F\u56E0\uFF1A".concat(diagnosis.summary, "\u3002").concat(diagnosis.action);
}
/** Retain an explicit model refusal as a diagnosis, never as a successful write. */
function missingPrototypeOperationsReason(response, context) {
    var text = String(response || "");
    if (context && /(?:授权表面|所选页面|选中页面).{0,120}(?:没有|不含|找不到|不存在)/s.test(text)) {
        var scripts_1 = __spreadArray([], String(context.prototypeHtml || "").matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), true).map(function (match) { return match[1]; })
            .join("\n");
        var dynamicLabels = __spreadArray([], text.matchAll(/「([^」]{2,60})」/g), true).map(function (match) { return match[1].trim(); })
            .filter(function (label) { return scripts_1.includes(label) && !context.authorizedTargetHtml.includes(label); });
        if (dynamicLabels.length) {
            return "\u76EE\u6807\u300C".concat(__spreadArray([], new Set(dynamicLabels), true).slice(0, 2).join("、"), "\u300D\u4F4D\u4E8E\u539F\u578B\u52A8\u6001\u811A\u672C\uFF0C\u4E0D\u5728\u6240\u9009\u9875\u9762\u7684\u9759\u6001\u8282\u70B9\u4E2D\uFF1B\u5F53\u524D\u7ED3\u6784\u5316\u64CD\u4F5C\u65E0\u6CD5\u4FEE\u6539\u8BE5\u811A\u672C\uFF0CAI \u672A\u63D0\u4EA4\u4FEE\u6539\u3002\u8BF7\u4F7F\u7528\u652F\u6301\u6E90\u7801\u7F16\u8F91\u7684 Agent");
        }
    }
    if (/(?:不提交|未输出|没有提交|无法.{0,20}(?:完成|修改))/.test(text)
        && /(?:授权|范围)/.test(text)
        && /(?:侧栏|左侧|导航|菜单)/.test(text)) {
        return "AI 认为菜单或侧栏修改超出本轮授权范围，因此未提交操作；请核对所选页面的布局与修改范围";
    }
    return "AI 未返回结构化 prototype-operations";
}
