"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prototypeRequestDisplayText = prototypeRequestDisplayText;
var prototypePagePlan_1 = require("../../shared/prototypePagePlan");
/** Presentation only. The original message remains intact for execution and recovery. */
function prototypeRequestDisplayText(content) {
    var normalized = content.replace(/\\\r?\n/g, '\n'), start = normalized.indexOf(prototypePagePlan_1.PAGE_PLAN_BEGIN), end = normalized.indexOf(prototypePagePlan_1.PAGE_PLAN_END, start);
    if (start < 0 || end < 0)
        return content;
    var plan;
    try {
        plan = (0, prototypePagePlan_1.parseConfirmedPrototypePagePlan)(normalized);
    }
    catch (_a) {
        return content;
    }
    if (!plan)
        return content;
    var before = normalized.slice(0, start).trim();
    var after = normalized.slice(end + prototypePagePlan_1.PAGE_PLAN_END.length).trim();
    if (after.startsWith('【页面交付要求】')) {
        var lines = after.slice('【页面交付要求】'.length).split('\n');
        var index = 0;
        while (index < lines.length && (!lines[index].trim() || /^\s*\\?-\s/.test(lines[index])))
            index++;
        after = lines.slice(index).join('\n').trim();
    }
    var summary = '已确认 ' + plan.pages.length + ' 个影响范围：' + plan.pages.map(function (page) { return page.title; }).join('、');
    return [before, summary, after].filter(Boolean).join('\n\n');
}
