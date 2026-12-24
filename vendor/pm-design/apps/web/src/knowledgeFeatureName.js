"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CATALOG_FEATURE = void 0;
exports.isCatalogFeatureName = isCatalogFeatureName;
exports.isQuestionLike = isQuestionLike;
exports.isOrientationLogic = isOrientationLogic;
exports.isQuestionOnlyLogic = isQuestionOnlyLogic;
exports.isUsableFeatureName = isUsableFeatureName;
exports.deriveFeatureName = deriveFeatureName;
exports.logicStatementFrom = logicStatementFrom;
/** 文档目录 / 写作口径，不能当功能点 */
exports.CATALOG_FEATURE = /^(文档口径|核心结论|结论|口径|背景|目标|概述|摘要|导读|引言|前言|适用范围|写作目的|文档说明|使用说明|阅读说明|关键链路|可回答的问题|关联页面|参考|导航|封面|更新日志|修订记录)$/i;
var ACTION_FEATURES = [
    [/人工分仓/, "人工分仓"],
    [/转成?ERP|转单/, "转单"],
    [/待审核|审核失败|审核/, "审核"],
    [/合单策略/, "合单策略"],
    [/合发货|合并发货|合发货单履约/, "合发货单履约"],
    [/合订单|合单|合并订单/, "合单"],
    [/分仓/, "分仓"],
    [/待发货|发货成功|发货中|发货/, "发货"],
    [/推送/, "推送"],
    [/拦截|作废/, "拦截"],
    [/登录/, "登录"],
    [/退款/, "退款"],
    [/售后/, "售后"],
];
function isCatalogFeatureName(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    return !t || exports.CATALOG_FEATURE.test(t) || exports.CATALOG_FEATURE.test(t.replace(/\s+/g, ""));
}
function isQuestionLike(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t)
        return false;
    if (/[？?]/.test(t))
        return true;
    if (/为什么|如何|怎么|怎样|为何|是否|什么原因/.test(t))
        return true;
    return /[吗呢]$/.test(t);
}
function isOrientationLogic(text) {
    var compact = String(text || "").replace(/\s+/g, "");
    if (/^(本文|该文|本篇|该文档)用于/.test(compact))
        return true;
    if (/用于AI知识库回答/.test(compact))
        return true;
    return /分为.{0,8}类能力/.test(compact) && compact.length < 24;
}
/** 只有问句、没有规则，不能当「涉及内容」 */
function isQuestionOnlyLogic(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (!isQuestionLike(t))
        return false;
    return !/(当|若|如果|则|会|需|应|必须|不得|禁止|校验|跳转|返回|生成|停在|不会|才能)/.test(t);
}
function isUsableFeatureName(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t || isCatalogFeatureName(t) || isQuestionLike(t))
        return false;
    var compact = t.replace(/\s+/g, "");
    if (/^(该来源|本文|该文档|本笔记|该文件|本资料|文档口径|核心结论|关键链路|可回答的问题)/.test(compact)) {
        return false;
    }
    return t.length <= 24;
}
function featureFromAction(text) {
    var t = String(text || "").replace(/\s+/g, "");
    for (var _i = 0, ACTION_FEATURES_1 = ACTION_FEATURES; _i < ACTION_FEATURES_1.length; _i++) {
        var _a = ACTION_FEATURES_1[_i], re = _a[0], name_1 = _a[1];
        if (re.test(t))
            return name_1;
    }
    return "";
}
/** 从规则句或 FAQ 问句整理出功能名：转单 / 审核，不要「为什么…」 */
function deriveFeatureName(logic) {
    var _a;
    var raw = String(logic || "")
        .replace(/来源[：:][\s\S]*$/g, "")
        .replace(/[`|]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^\d+[\.、．)]\s*/, "");
    if (!raw)
        return "";
    var fromAction = featureFromAction(raw);
    if (fromAction)
        return fromAction;
    var stripped = raw
        .replace(/^(文档口径|核心结论|结论|口径|背景|目标|概述|摘要|导读|引言|前言)\s+/, "")
        .trim();
    if (stripped && stripped !== raw) {
        var fromStripped = deriveFeatureName(stripped);
        if (fromStripped)
            return fromStripped;
    }
    if (isQuestionLike(raw))
        return "";
    var titled = raw.match(/^([\u4e00-\u9fffA-Za-z0-9]{2,16}?)[：:]/);
    if ((titled === null || titled === void 0 ? void 0 : titled[1]) && isUsableFeatureName(titled[1])) {
        var first = ((_a = titled[1].split(/和|与|、/)[0]) === null || _a === void 0 ? void 0 : _a.trim()) || "";
        if (isUsableFeatureName(first))
            return first;
    }
    var link = raw.match(/([\u4e00-\u9fffA-Za-z0-9]{2,16}主链路)/);
    if ((link === null || link === void 0 ? void 0 : link[1]) && isUsableFeatureName(link[1]))
        return link[1];
    var subject = raw.match(/^([\u4e00-\u9fffA-Za-z0-9]{2,12})(?:不是|不能|不会|并非|禁止)/);
    if ((subject === null || subject === void 0 ? void 0 : subject[1]) && isUsableFeatureName(subject[1]))
        return subject[1];
    var afterMeta = raw
        .replace(/^(?:该来源|本文|该文档|本笔记|该文件|本资料)[^，。；]{0,80}[，。；]/, "")
        .trim();
    var source = afterMeta || raw;
    var named = source.match(/^(.{2,16}?)(?:时|后|会|需|应|负责|支持|可以)/);
    var fallback = ((named === null || named === void 0 ? void 0 : named[1]) || source.slice(0, 16))
        .replace(/[，。；、].*$/, "")
        .trim();
    return isUsableFeatureName(fallback) ? fallback : "";
}
/** 问句后面若还跟着规则，只留规则 */
function logicStatementFrom(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t)
        return "";
    if (isOrientationLogic(t) || isQuestionOnlyLogic(t))
        return "";
    if (isQuestionLike(t)) {
        var after = t.replace(/^[\s\S]{0,80}?[？?]\s*/, "").trim();
        if (after && !isQuestionLike(after) && !isOrientationLogic(after))
            return after;
        return "";
    }
    return t;
}
