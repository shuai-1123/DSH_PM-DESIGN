"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAGE_KINDS = exports.PAGE_PLAN_END = exports.PAGE_PLAN_BEGIN = void 0;
exports.validatePrototypePagePlan = validatePrototypePagePlan;
exports.parseConfirmedPrototypePagePlan = parseConfirmedPrototypePagePlan;
exports.formatPrototypePagePlan = formatPrototypePagePlan;
exports.prototypePlanningBrief = prototypePlanningBrief;
/** User-confirmed creation scope; never inferred from old conversation turns. */
exports.PAGE_PLAN_BEGIN = "【已确认原型页面清单】";
exports.PAGE_PLAN_END = "【原型页面清单结束】";
exports.PAGE_KINDS = ["list", "form", "detail", "dashboard", "other"];
function validatePrototypePagePlan(raw) {
    var value = raw;
    if (!value || value.version !== 1 || (value.platform !== undefined && !["web", "mobile"].includes(value.platform)) || !["reference", "strict"].includes(value.screenshotRole))
        throw new Error("页面清单格式不正确");
    if (!Array.isArray(value.pages) || !value.pages.length || value.pages.length > 30)
        throw new Error("请确认 1–30 个主页面；弹窗、抽屉和关联详情写在所属页面的交互中");
    var ids = new Set(), titles = new Set();
    var pages = value.pages.map(function (page) {
        if (!page || typeof page.id !== "string" || !/^page_[a-zA-Z0-9_-]{1,80}$/.test(page.id))
            throw new Error("页面标识不正确，请重新确认");
        if (typeof page.title !== "string" || !page.title.trim() || page.title.length > 100)
            throw new Error("请填写页面名称（最多 100 字）");
        if (!exports.PAGE_KINDS.includes(page.kind) || typeof page.interactions !== "string" || page.interactions.length > 4000)
            throw new Error("页面类型或关联交互不正确");
        if (page.platform !== undefined && !["web", "mobile"].includes(page.platform))
            throw new Error("页面端口不正确");
        var platform = page.platform || value.platform || "web";
        var title = page.title.trim(), key = title.replace(/\s/g, "").toLowerCase();
        if (ids.has(page.id) || titles.has(key))
            throw new Error("页面名称和标识不能重复");
        ids.add(page.id);
        titles.add(key);
        for (var _i = 0, _a = ['surfaceId', 'scopeId']; _i < _a.length; _i++) {
            var key_1 = _a[_i];
            if (page[key_1] !== undefined && (typeof page[key_1] !== 'string' || !page[key_1] || page[key_1].length > 200))
                throw new Error('已有页面绑定标识无效，请重新确认');
        }
        return __assign(__assign(__assign({ id: page.id }, (page.surfaceId ? { surfaceId: page.surfaceId } : {})), (page.scopeId ? { scopeId: page.scopeId } : {})), { title: title, platform: platform, kind: page.kind, interactions: page.interactions.trim() });
    });
    return __assign(__assign({ version: 1 }, (value.platform ? { platform: value.platform } : {})), { screenshotRole: value.screenshotRole, pages: pages });
}
function parseConfirmedPrototypePagePlan(message) {
    var start = message.indexOf(exports.PAGE_PLAN_BEGIN);
    if (start < 0)
        return undefined;
    var end = message.indexOf(exports.PAGE_PLAN_END, start);
    if (end < 0 || message.indexOf(exports.PAGE_PLAN_BEGIN, start + exports.PAGE_PLAN_BEGIN.length) >= 0)
        throw new Error("已确认页面清单不完整，请重新确认");
    var raw;
    try {
        raw = JSON.parse(message.slice(start + exports.PAGE_PLAN_BEGIN.length, end).trim());
    }
    catch (_a) {
        throw new Error("已确认页面清单无法读取，请重新确认");
    }
    return validatePrototypePagePlan(raw);
}
function formatPrototypePagePlan(plan, generationMode) {
    if (generationMode === void 0) { generationMode = "free"; }
    var p = validatePrototypePagePlan(plan);
    return [
        exports.PAGE_PLAN_BEGIN, JSON.stringify(p).replace(/【/g, "\\u3010"), exports.PAGE_PLAN_END,
        "【页面交付要求】",
        "- 已确认 " + p.pages.length + " 个主页面，逐页按已确认端口和清单顺序交付。弹窗、抽屉和关联详情不占主页面数量。完整业务要求仍以原始 Brief 和确认答案为准，清单不是业务摘要。",
        "- 每个主页面使用独立 section.screen，id 严格使用清单 id，data-scope 严格使用清单 title，data-pm-platform 必须使用该页 platform（web/mobile），不同端的布局分别实现，不能用全局端口覆盖页面选择。默认只显示第一个，其余隐藏。",
        "- 每页须有实际业务内容和所属交互，不能只交付菜单、标题、空壳或流程图。",
        "- 页面清单仅定义交付范围，不定义产品导航关系。同端页面仅按实际业务关系提供菜单或跳转，不要求所有页面互通；需要跳转的真实业务入口使用 data-pm-target=\"目标页面id\" 并实现切换。默认禁止移动端内嵌 Web 后台入口，也禁止 Web 后台内嵌移动端入口；只有用户业务需求明确要求跨端跳转时例外。跨端预览由 PM Design 外层页面选择承担，不得在业务页面中添加用于演示切页的跨端 Tab、按钮或菜单。每次只展示一个主页面。",
        "- 弹窗、抽屉、关联详情有独立 id 和 data-parent-screen，完成打开、关闭和返回等交互。主页面不能相互嵌套。",
        generationMode === "components" ? "- 组件模式按本轮协议交付 pages/blocks JSON（不是 HTML）：主页面 title 必须与清单一致，平台一致，宿主会映射为上述稳定 id；关联交互以 embedded/parentTitle 表达。pages/blocks 须包含全部主页面；产品导航仅按业务关系配置同端目标，不得为覆盖清单添加跨端入口，用户明确要求的跨端业务跳转除外。上述 screen 要求指编译后的最终页面。" : "- 交付同一份完整 HTML，复用公共样式和脚本；保存前走通用验收与自动修复流程。"
    ].join("\n");
}
function prototypePlanningBrief(messages, formId) {
    var index = messages.findIndex(function (m) { return m.id === formId; }), prior = index < 0 ? messages : messages.slice(0, index);
    var start = 0;
    for (var i = prior.length - 1; i >= 0; i--) {
        if (prior[i].role === "user" && /^\s*\[(?:form answers|next|change|patch)\s*[—–\-−]/i.test(prior[i].content)) {
            start = i + 1;
            break;
        }
    }
    return prior.slice(start).filter(function (m) { return m.role === "user"; }).map(function (m) { return m.content; }).join("\n\n");
}
