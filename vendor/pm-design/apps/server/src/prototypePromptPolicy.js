"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROTOTYPE_EXECUTION_DISCIPLINE = exports.MULTI_PLATFORM_PROTOTYPE_CONTRACT = void 0;
exports.hasSelectedVisualStyle = hasSelectedVisualStyle;
exports.prototypeBusinessText = prototypeBusinessText;
exports.prototypeRuleSelection = prototypeRuleSelection;
exports.buildPrototypeTaskRules = buildPrototypeTaskRules;
exports.prototypeSkillContent = prototypeSkillContent;
var prototypeInteractionPlan_js_1 = require("./prototypeInteractionPlan.js");
var styleModules_js_1 = require("../../shared/styleModules.js");
var officialSkills_generated_js_1 = require("./team-storage/officialSkills.generated.js");
function hasSelectedVisualStyle() {
    var sources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
    }
    return sources.some(function (source) {
        var _a;
        var text = source || '';
        if (/【视觉样式模[版板](?:\s*[：:][^\n】]+)?】/.test(text))
            return true;
        if (/本轮明确要求[^\n]*所选样式 Skill/.test(text))
            return true;
        var name = (_a = text.match(/【样式模[版板]】([^\n]*)/)) === null || _a === void 0 ? void 0 : _a[1].trim();
        return Boolean(name && !/^(?:无|不使用|未选(?:择)?|none)(?:[（(\s]|$)/i.test(name));
    });
}
/** Do not let a style example saying 'list/dialog/detail' select business rules. */
function prototypeBusinessText(task) {
    return task.replace(/【视觉样式模[版板](?:[：:][^\n】]*)?】[\s\S]*?【(?:视觉)?样式模[版板]结束】/g, '')
        .replace(/【样式模[版板]】[^\n]*/g, '');
}
function prototypeRuleSelection(context) {
    var _a;
    var targets = context.targetKinds || [];
    var overlayOnly = targets.length > 0 && targets.every(function (k) { return k === 'modal' || k === 'drawer'; });
    return { page: !overlayOnly, list: true, detail: true, overlay: true, mobile: context.mobile,
        selectedStyle: (_a = context.selectedStyle) !== null && _a !== void 0 ? _a : hasSelectedVisualStyle(context.task), defaults: false };
}
exports.MULTI_PLATFORM_PROTOTYPE_CONTRACT = '【多端原型】同一份 Skill 同时支持 Web 与移动端。按完整 PRD 和已确认页面清单生成全部授权页面，Skill 示例端不构成范围过滤；每页使用其平台对应规范，根节点保留 data-pm-platform=web/mobile。Web 与移动端页面使用独立稳定 id。页面清单仅表示交付范围，不代表同一产品内的导航清单；同端导航按实际业务关系生成，不强制全部页面互通。默认禁止在移动端业务页面内嵌 Web 后台入口，也禁止在 Web 后台内嵌移动端入口；只有用户业务需求明确要求跨端跳转时例外。跨端预览由 PM Design 外层页面选择承担，不得在业务 HTML 中另造演示切页 Tab、按钮或菜单。自动附加的页面交付文案、页面名称和多端同文件本身不构成跨端跳转授权；弹窗、抽屉继承宿主平台。共用业务规则两端均需落实；禁止整体缩小 Web 作为移动端。用户明确只生成某端或指定页面时服从授权范围，不强制补画其它端。';
function buildPrototypeTaskRules(context) {
    var p = prototypeRuleSelection(context);
    var lines = [
        '【原型公共约束】',
        exports.MULTI_PLATFORM_PROTOTYPE_CONTRACT,
        '【影响范围菜单】导航可展示当前项目已确认的同端其它影响范围，默认选中并高亮当前影响范围；已有真实目标的菜单正常跳转，没有目标的仅展示并明确不可点击。菜单展示不授权新增或修改其它范围页面，不虚构空壳页面，不混入其它端入口。',
        '以下组件规则为条件契约，由你根据本轮完整业务要求、组件标记和授权源码判断适用项。出现某项规则不代表要求新增或改写该组件；未要求的内容保持原样。端类型以用户选定平台或已有 data-pm-platform 为准，不从样式示例猜测。',
        styleModules_js_1.COMPONENT_MARKER_CONTRACT,
        '业务主题、字段、菜单及示例数据以本轮需求和授权 PRD 为准；样式示例只说明视觉。保留完整业务要求与授权范围，禁止因篇幅省略字段、流程或 PRD 尾部规则。仅修改授权表面，保留其它范围、稳定 id、data-scope-id、data-scope、data-parent-screen、平台属性与公共函数。',
        '【页面呈现硬性规则】可见列表、示例行、表单和交互表面先写成真实 HTML；打开/关闭/切换使用点击事件操作现有节点。禁止靠绘制函数或 innerHTML 生成初始页面；确需添加行或回填数据时，最小脚本放在 script 中，避免内联属性引号冲突。每个 .screen/.modal/.drawer 有唯一稳定 id、清晰 data-title；data-scope 只标面板、不标遮罩，子表面用 data-parent-screen 绑定宿主，同一业务操作复用节点。',
        '交互范围以本轮交互计划为准；未提供计划时沿用原规则：有操作必有交互，入口 data-pm-target 必须指向真实目标；不允许空处理、虚假成功或点击时临时拼弹窗。删掉控件后初始化须跳过缺失节点；DOM 更新幂等，避免监听器互相触发。视觉修改必须同时写 CSS，样式与脚本自包含，授权表面的 CSS 使用 scope-local 作用域，每个 class 有真实样式；不改公共函数或其它页面。',
        '【截图还原优先规则】用户要求按截图还原时，必须保留截图可辨认的完整菜单、顺序、层级、图标及选中状态。保留菜单不代表新增页面或影响范围；没有对应页面的入口仅展示，不添加跳转。只有用户明确要求精简菜单时才可删减。该规则优先于默认业务菜单精简规则；仅参考截图风格时，仍按当前业务生成菜单。',
        '【视觉优先级】用户本次明确要求 > 组件专属样式 > 基础风格。selectedSkill 中的视觉默认值不得覆盖当前样式模板。未点名的已有样式沿用原稿；参考图只影响授权范围。Flex/Grid 可收缩，内容在所属容器滚动，不用整体缩小、隐藏字段或裁切掩盖溢出。',
    ];
    if (p.page && p.mobile !== true && (context.creating !== false || context.pageChrome))
        lines.push('【整页规则】独立 Web 页的菜单和顶部栏必须放在本页 section.screen 内，横向外壳由该根节点实际布局，侧栏拉满高度；不能写在这个 section 外面或不存在的 .app 上。轻量推理同样必须完整生成本页框架。未要求按截图还原时，本页菜单可展示项目已确认的同端其它影响范围，并默认高亮当前影响范围；按截图还原时遵循截图还原优先规则，不得因入口无目标删减可见菜单。真实跳转必须有目标，不为补导航创建未授权页面。明确要求无导航时用 data-pm-navigation="none"；弹窗、抽屉、嵌入详情和移动页不套 Web 导航。');
    if (p.list)
        lines.push('【列表规则】按需求保留查询、操作、表格和分页。查询条件充分利用容器横向空间，保持可读并尽量减少行数，不固定两列或两行；查询与重置整组紧跟条件，放不下整组换行，不用空列或自动外边距把按钮推远。新增字段同时更新表头、每条示例记录与 colspan，列与数据对齐；列多仅表格区域横向滚动，末列、末行、分页可访问。同轴只保留必要滚动容器，不用隐藏滚动条冒充修复。');
    if (p.detail)
        lines.push('【详情规则】只读详情完整呈现授权业务字段、分组及返回入口；独立详情页带本页框架，嵌入详情不增加导航。详情可以是 screen、modal 或 drawer，按本轮需求确定。');
    if (p.overlay)
        lines.push('【弹层规则】弹窗和抽屉默认隐藏；遮罩盖住整个预览区且位于面板下方，禁止遮罩只盖住弹窗本身。弹窗相对预览区居中，抽屉贴边。header/body/footer 纵向排列，不限制 body 内的字段列数；标题和按钮保持横排且不可压缩，正文滚动，底部操作可达。保留作者配对的遮罩/面板结构及开关方式，不叠套另一层布局。');
    if (p.mobile !== false)
        lines.push('【移动端】仅当本轮选定移动端时使用对应端布局、触控与安全区，根表面保留 data-pm-platform="mobile"；弹层继承宿主平台，不加入桌面侧栏或设备外壳。');
    if (context.interactionPlan)
        lines.push((0, prototypeInteractionPlan_js_1.interactionPlanPrompt)(context.interactionPlan));
    return lines.join('\n');
}
exports.PROTOTYPE_EXECUTION_DISCIPLINE = "\u3010\u8BFB\u53D6\u4E0E\u9A8C\u8BC1\u8282\u594F\u3011\n\u5148\u6309\u6E90\u7801\u7D22\u5F15\u5B9A\u4F4D\u6388\u6743\u8282\u70B9\uFF0C\u8BB0\u5F55\u5DF2\u8BFB\u6587\u4EF6\u3001\u884C\u6BB5\u4E0E\u672C\u8F6E\u4FEE\u6539\u4F4D\u7F6E\u3002TASK.md \u662F\u672C\u6761\u4EFB\u52A1\u5907\u4EFD\uFF0C\u65E0\u9700\u91CD\u590D\u8BFB\u53D6\uFF1BPRD.md \u7684\u6388\u6743\u4E1A\u52A1\u7AE0\u8282\u5FC5\u987B\u5B8C\u6574\u8BFB\u53D6\uFF0C\u957F\u6587\u5206\u6BB5\u81F3\u672B\u5C3E\uFF0C\u4E0D\u80FD\u4EE5\u8282\u7701\u4E0A\u4E0B\u6587\u4E3A\u7531\u6F0F\u8BFB\u3002\u672A\u53D1\u751F\u53D8\u5316\u7684\u76F8\u540C\u6587\u4EF6\u7247\u6BB5\u4E0D\u91CD\u590D\u8BFB\u53D6\uFF1B\u5199\u5165\u540E\u53EA\u590D\u8BFB\u4FEE\u6539\u6BB5\u53CA\u5FC5\u8981\u4F9D\u8D56\u3002\u4E0D\u8981\u901A\u8BFB\u7ED8\u5236\u811A\u672C\u3001\u53CD\u590D\u626B\u63CF\u4ED3\u5E93\u6216\u628A\u5B8C\u6574\u6E90\u7801\u8F93\u51FA\u5230\u7EC8\u7AEF\uFF1B\u68C0\u67E5\u8F93\u51FA\u53EA\u4FDD\u7559\u7ED3\u8BBA\u3001\u9519\u8BEF\u4F4D\u7F6E\u548C\u5FC5\u8981\u7247\u6BB5\u3002\n\u5B8C\u6210\u5B9E\u73B0\u540E\u53EA\u505A\u4E00\u8F6E\u8BED\u6CD5\u3001\u7ED3\u6784\u548C\u5173\u952E\u70B9\u51FB\u68C0\u67E5\uFF1B\u4EC5\u5BF9\u5177\u4F53\u5931\u8D25\u9879\u4FEE\u6539\u5E76\u590D\u6D4B\u3002\u622A\u56FE\u9650\u7528\u6237\u6307\u5B9A\u5E73\u53F0\u548C\u672C\u8F6E\u53D8\u66F4\u8868\u9762\uFF0C\u53D1\u73B0\u5E03\u5C40\u7F3A\u9677\u624D\u8865\u62CD\uFF1B\u4E0D\u8981\u91CD\u590D\u622A\u56FE\u5DF2\u901A\u8FC7\u72B6\u6001\uFF0C\u4E0D\u989D\u5916\u5B89\u88C5\u5DE5\u5177\u6216\u5F00\u5C55\u65E0\u5173\u624B\u673A/\u5E73\u677F\u9002\u914D\u3002\u6240\u6709\u963B\u585E\u95EE\u9898\u5904\u7406\u540E\u7ACB\u5373\u4EA4\u4ED8\uFF1BHost \u8D1F\u8D23\u5B8C\u6574\u6E90\u7801\u3001\u7248\u672C\u548C\u8303\u56F4\u9A8C\u6536\uFF0C\u4E0D\u8DF3\u8FC7\u5DF2\u77E5\u9519\u8BEF\u3002";
/** Only an exact official seed is compacted. Any personal/team edit is kept verbatim. */
function prototypeSkillContent(content) {
    var _a, _b;
    var official = (_a = officialSkills_generated_js_1.officialSkills.find(function (skill) { return skill.kind === 'prototype'; })) === null || _a === void 0 ? void 0 : _a.content;
    var legacy = (_b = officialSkills_generated_js_1.officialSkills.find(function (skill) { return skill.kind === 'prototype'; })) === null || _b === void 0 ? void 0 : _b.legacyContent;
    // Packaged official Skills contain real visual files; preserve every byte for the agent.
    if (content.trim() === (official === null || official === void 0 ? void 0 : official.trim()))
        return content;
    if (content.trim() !== (official === null || official === void 0 ? void 0 : official.trim()) && content.trim() !== (legacy === null || legacy === void 0 ? void 0 : legacy.trim()))
        return content;
    return exports.MULTI_PLATFORM_PROTOTYPE_CONTRACT + '\n你是产品原型设计师。按本轮完整 Brief/PRD 设计中文、自包含的单文件原型；层级清楚、主操作明确，业务名称来自当前需求。示例数据只作演示，不把生成工具名或模板示例业务写入产品。公共结构、交互、视觉优先级与目标表面规则以本轮统一原型契约为准；不重复加载通用示例代码或其它表面的布局指南。';
}
