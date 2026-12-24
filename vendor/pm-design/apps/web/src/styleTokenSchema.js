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
exports.ALL_STYLE_SECTIONS = exports.STYLE_COMPONENTS = exports.STYLE_SECTIONS = void 0;
exports.styleComponent = styleComponent;
exports.componentSections = componentSections;
exports.effectiveStyleTokens = effectiveStyleTokens;
exports.emptyStyleTokens = emptyStyleTokens;
exports.normalizeStyleTokens = normalizeStyleTokens;
exports.tokensToPrompt = tokensToPrompt;
exports.stylePreviewPrompt = stylePreviewPrompt;
var selectControlStyle_js_1 = require("../../shared/selectControlStyle.js");
var styleModules_js_1 = require("../../shared/styleModules.js");
/** 样式类型穷举（与前端表单一致） */
exports.STYLE_SECTIONS = [
    {
        id: "layout", label: "布局与排版", fields: [
            { key: "structure", label: "页面结构", type: "text" },
            { key: "spacing", label: "间距规律", type: "text" },
            { key: "fontSize", label: "字号层级", type: "text" },
            { key: "lineHeight", label: "行高", type: "text" },
            { key: "textColor", label: "正文颜色", type: "color" },
            { key: "mutedColor", label: "辅助文字色", type: "color" },
        ],
    },
    {
        id: "mobile", label: "移动端规范", fields: [
            { key: "navigation", label: "导航形式", type: "text" },
            { key: "tabBar", label: "底部导航", type: "text" },
            { key: "safeArea", label: "安全区", type: "text" },
            { key: "touchTarget", label: "触控区域", type: "text" },
        ],
    },
    {
        id: "base",
        label: "基础",
        fields: [
            { key: "platform", label: "适用端", type: "select", options: [{ value: "web", label: "Web 端" }, { value: "mobile", label: "移动端" }] },
            { key: "primary", label: "主色", type: "color", placeholder: "#1677ff" },
            { key: "success", label: "成功色", type: "color", placeholder: "#52c41a" },
            { key: "danger", label: "危险色", type: "color", placeholder: "#ff4d4f" },
            { key: "pageBg", label: "页面背景", type: "color", placeholder: "#f0f2f5" },
            {
                key: "contentBg",
                label: "内容区背景",
                type: "color",
                placeholder: "#ffffff",
            },
            {
                key: "font",
                label: "字体",
                type: "text",
                placeholder: "PingFang SC, Microsoft YaHei, sans-serif",
            },
            {
                key: "radius",
                label: "圆角",
                type: "number",
                placeholder: "6",
                unit: "px",
            },
            {
                key: "shadow",
                label: "阴影",
                type: "select",
                options: [
                    { value: "none", label: "无" },
                    { value: "light", label: "轻" },
                    { value: "medium", label: "中" },
                ],
            },
        ],
    },
    {
        id: "sidebar",
        label: "侧栏",
        fields: [
            { key: "icons", label: "菜单图标", type: "select", options: [{ value: "none", label: "不显示（默认）" }, { value: "semantic", label: "显示语义图标" }] },
            { key: "bg", label: "背景色", type: "color", placeholder: "#001529" },
            { key: "text", label: "文字色", type: "color", placeholder: "#ffffff" },
            {
                key: "active",
                label: "选中高亮色",
                type: "color",
                placeholder: "#1677ff",
            },
            {
                key: "width",
                label: "宽度",
                type: "number",
                placeholder: "200",
                unit: "px",
            },
        ],
    },
    {
        id: "topbar",
        label: "顶栏",
        fields: [
            { key: "bg", label: "背景色", type: "color", placeholder: "#ffffff" },
            { key: "text", label: "文字色", type: "color", placeholder: "#000000" },
            { key: "border", label: "边框色", type: "color", placeholder: "#f0f0f0" },
        ],
    },
    {
        id: "button",
        label: "按钮",
        fields: [
            {
                key: "primaryBg",
                label: "主按钮底色",
                type: "color",
                placeholder: "#1677ff",
            },
            {
                key: "primaryText",
                label: "主按钮文字",
                type: "color",
                placeholder: "#ffffff",
            },
            {
                key: "secondaryBorder",
                label: "次按钮边框",
                type: "color",
                placeholder: "#d9d9d9",
            },
            {
                key: "secondaryText",
                label: "次按钮文字",
                type: "color",
                placeholder: "rgba(0,0,0,0.88)",
            },
            {
                key: "dangerBg",
                label: "危险按钮色",
                type: "color",
                placeholder: "#ff4d4f",
            },
            {
                key: "radius",
                label: "圆角",
                type: "number",
                placeholder: "6",
                unit: "px",
            },
            {
                key: "height",
                label: "高度",
                type: "number",
                placeholder: "32",
                unit: "px",
            },
        ],
    },
    {
        id: "form",
        label: "表单",
        fields: [
            { key: "selectArrowInset", label: "下拉箭头右侧间距", type: "number", unit: "px", placeholder: "28" },
            { key: "selectArrowSize", label: "下拉箭头尺寸", type: "number", unit: "px", placeholder: "16" },
            { key: "selectTextGap", label: "文字与下拉箭头间距", type: "number", unit: "px", placeholder: "8" },
            { key: "border", label: "边框色", type: "color", placeholder: "#d9d9d9" },
            { key: "focus", label: "聚焦色", type: "color", placeholder: "#1677ff" },
            {
                key: "placeholder",
                label: "占位符色",
                type: "color",
                placeholder: "rgba(0,0,0,0.25)",
            },
            {
                key: "height",
                label: "高度",
                type: "number",
                placeholder: "32",
                unit: "px",
            },
            {
                key: "radius",
                label: "圆角",
                type: "number",
                placeholder: "6",
                unit: "px",
            },
        ],
    },
    {
        id: "table",
        label: "数据表",
        fields: [
            {
                key: "headerBg",
                label: "表头背景",
                type: "color",
                placeholder: "#e6f4ff",
            },
            {
                key: "headerText",
                label: "表头文字",
                type: "color",
                placeholder: "rgba(0,0,0,0.88)",
            },
            {
                key: "rowBorder",
                label: "行边框",
                type: "color",
                placeholder: "#f0f0f0",
            },
            { key: "link", label: "链接色", type: "color", placeholder: "#1677ff" },
        ],
    },
    {
        id: "tabs",
        label: "页签",
        fields: [
            {
                key: "default",
                label: "默认文字色",
                type: "color",
                placeholder: "rgba(0,0,0,0.65)",
            },
            { key: "active", label: "选中文字色", type: "color", placeholder: "#1677ff" },
            {
                key: "underline",
                label: "下划线色",
                type: "color",
                placeholder: "#1677ff",
            },
        ],
    },
    {
        id: "modal",
        label: "弹窗",
        fields: [
            {
                key: "maskOpacity",
                label: "遮罩透明度",
                type: "text",
                placeholder: "0.45",
            },
            {
                key: "radius",
                label: "圆角",
                type: "number",
                placeholder: "8",
                unit: "px",
            },
            {
                key: "titleWeight",
                label: "标题字重",
                type: "select",
                options: [
                    { value: "500", label: "中等 500" },
                    { value: "600", label: "半粗 600" },
                    { value: "700", label: "粗体 700" },
                ],
            },
        ],
    },
    {
        id: "card",
        label: "卡片",
        fields: [
            { key: "bg", label: "背景", type: "color", placeholder: "#ffffff" },
            { key: "border", label: "边框", type: "color", placeholder: "#f0f0f0" },
            {
                key: "radius",
                label: "圆角",
                type: "number",
                placeholder: "8",
                unit: "px",
            },
            {
                key: "padding",
                label: "内边距",
                type: "number",
                placeholder: "16",
                unit: "px",
            },
        ],
    },
];
// Page-shell rules belong to the foundation, independently of business components.
exports.STYLE_SECTIONS.push({ id: "pageTabs", label: "页面页签", fields: [
        { key: "visible", label: "显示页面页签", type: "select", options: [{ value: "true", label: "显示" }, { value: "false", label: "隐藏" }] },
        { key: "variant", label: "页签形式", type: "select", options: [{ value: "card", label: "卡片式" }, { value: "line", label: "下划线式" }] },
        { key: "labels", label: "页签名称（逗号分隔）", type: "text", placeholder: "首页,ERP订单" },
        { key: "barBg", label: "页签栏背景", type: "color" },
        { key: "bg", label: "默认页签背景", type: "color" },
        { key: "text", label: "默认文字色", type: "color" },
        { key: "activeBg", label: "选中页签背景", type: "color" },
        { key: "activeText", label: "选中文字色", type: "color" },
        { key: "border", label: "边框色", type: "color" },
        { key: "indicator", label: "选中下划线色", type: "color" },
        { key: "radius", label: "页签圆角", type: "number", unit: "px" },
        { key: "height", label: "页签高度", type: "number", unit: "px" },
        { key: "closable", label: "显示关闭图标", type: "select", options: [{ value: "true", label: "显示" }, { value: "false", label: "隐藏" }] },
    ] }, { id: "page", label: "页面", fields: [{ key: "contentWidth", label: "内容区最大宽度", type: "number", unit: "px" }, { key: "padding", label: "页面内边距", type: "number", unit: "px" }, { key: "titleSize", label: "页面标题字号", type: "number", unit: "px" }, { key: "breadcrumb", label: "面包屑与页面层级", type: "text" }] }, { id: "pagination", label: "分页", fields: [{ key: "position", label: "对齐方式", type: "select", options: [{ value: "left", label: "左对齐" }, { value: "center", label: "居中" }, { value: "right", label: "右对齐" }] }, { key: "activeBg", label: "当前页背景", type: "color" }, { key: "activeText", label: "当前页文字", type: "color" }, { key: "border", label: "页码边框", type: "color" }, { key: "radius", label: "页码圆角", type: "number", unit: "px" }, { key: "size", label: "页码尺寸", type: "number", unit: "px" }, { key: "description", label: "总数、每页条数与跳页规则", type: "text" }] });
exports.STYLE_COMPONENTS = [
    { id: "foundation", label: "基础风格", sections: ["base", "layout", "mobile", "sidebar", "topbar", "pageTabs", "page", "pagination"], fields: [] },
    { id: "list", label: "列表", sections: ["base", "layout", "table", "button", "tabs", "pagination", "form"], fields: ["列布局与行高", "分页与批量操作", "空状态与加载状态"] },
    { id: "detail", label: "详情", sections: ["base", "layout", "card", "tabs", "button", "form"], fields: ["信息分组与字段排列", "页签与分区", "操作区位置"] },
    { id: "notice", label: "提示弹窗", sections: ["base", "layout", "modal", "button"], fields: ["弹窗宽度与位置", "图标与提示层级", "确认与取消操作"] },
    { id: "formDialog", label: "表单弹窗", sections: ["base", "layout", "modal", "form", "button"], fields: ["弹窗宽度与字段布局", "校验与错误提示", "底部操作与滚动"] },
    { id: "query", label: "查询条件", sections: ["base", "layout", "form", "button"], fields: ["查询项排列与宽度", "展开收起", "查询与重置操作"] },
    { id: "action", label: "按钮", sections: ["base", "button"], fields: ["按钮尺寸与图标", "主次与危险状态", "悬停、禁用与加载状态"] },
];
function styleComponent(value) {
    if (value == null)
        return "foundation";
    if (!exports.STYLE_COMPONENTS.some(function (item) { return item.id === value; }))
        throw new Error("请选择有效的组件类型");
    return value;
}
var listStructureFields = __spreadArray(__spreadArray([], [["selection", "选择列"], ["index", "序号列"], ["pagination", "分页"], ["actions", "操作列"]].map(function (_a) {
    var key = _a[0], label = _a[1];
    return ({ key: key, label: label, type: "select", options: [{ value: "true", label: "显示" }, { value: "false", label: "隐藏" }] });
}), true), [
    { key: "columns", label: "数据列名称（按顺序，用逗号分隔）", type: "text" },
    { key: "rowHeight", label: "行高", type: "number", unit: "px" },
], false);
function componentSections(component, platform) {
    if (platform === void 0) { platform = "web"; }
    var definition = exports.STYLE_COMPONENTS.find(function (item) { return item.id === component; });
    var sections = exports.STYLE_SECTIONS.filter(function (section) { return definition.sections.includes(section.id) && (section.id !== "mobile" || platform === "mobile") && (section.id !== "pageTabs" || platform !== "mobile"); });
    if (component === "foundation")
        return sections;
    return __spreadArray([
        { id: "component.".concat(component, ".spec"), label: "".concat(definition.label, "\u7ED3\u6784\u4E0E\u72B6\u6001"), fields: __spreadArray(__spreadArray(__spreadArray([], (component === "list" ? listStructureFields : []), true), definition.fields.map(function (label, index) { return ({ key: "rule".concat(index), label: label, type: "text" }); }), true), [{ key: "notes", label: "观测依据与补充说明", type: "text" }], false) }
    ], sections.map(function (section) { return (__assign(__assign({}, section), { id: "component.".concat(component, ".").concat(section.id), fields: section.fields.filter(function (field) { return field.key !== "platform"; }) })); }), true);
}
exports.ALL_STYLE_SECTIONS = __spreadArray(__spreadArray([], exports.STYLE_SECTIONS, true), exports.STYLE_COMPONENTS.filter(function (item) { return item.id !== "foundation"; }).flatMap(function (item) { return componentSections(item.id); }), true);
function effectiveStyleTokens(tokens, component) {
    var result = Object.fromEntries(exports.STYLE_SECTIONS.map(function (section) { return [section.id, __assign({}, tokens[section.id])]; }));
    if (component !== "foundation")
        for (var _i = 0, STYLE_SECTIONS_1 = exports.STYLE_SECTIONS; _i < STYLE_SECTIONS_1.length; _i++) {
            var section = STYLE_SECTIONS_1[_i];
            var overrides = tokens["component.".concat(component, ".").concat(section.id)] || {};
            for (var _a = 0, _b = Object.entries(overrides); _a < _b.length; _a++) {
                var _c = _b[_a], key = _c[0], value = _c[1];
                if (value.trim())
                    result[section.id][key] = value;
            }
        }
    if (component !== "foundation")
        result["component.".concat(component, ".spec")] = __assign({}, tokens["component.".concat(component, ".spec")]);
    return result;
}
function emptyStyleTokens() {
    var out = {};
    for (var _i = 0, ALL_STYLE_SECTIONS_1 = exports.ALL_STYLE_SECTIONS; _i < ALL_STYLE_SECTIONS_1.length; _i++) {
        var section = ALL_STYLE_SECTIONS_1[_i];
        out[section.id] = {};
    }
    return out;
}
function normalizeStyleTokens(raw) {
    var base = emptyStyleTokens();
    if (!raw || typeof raw !== "object")
        return base;
    var obj = raw;
    for (var _i = 0, ALL_STYLE_SECTIONS_2 = exports.ALL_STYLE_SECTIONS; _i < ALL_STYLE_SECTIONS_2.length; _i++) {
        var section = ALL_STYLE_SECTIONS_2[_i];
        var sectionRaw = obj[section.id];
        if (!sectionRaw || typeof sectionRaw !== "object")
            continue;
        var map = sectionRaw;
        for (var _a = 0, _b = section.fields; _a < _b.length; _a++) {
            var field = _b[_a];
            var v = map[field.key];
            if (v == null)
                continue;
            var s = String(v).trim();
            if (s)
                base[section.id][field.key] = s;
        }
    }
    return base;
}
/** 把已填字段拼成注入 Agent 的视觉规范 */
function tokensToPrompt(name, tokens, extraCode) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    if (extraCode === void 0) { extraCode = ""; }
    var lines = [
        "\u3010\u89C6\u89C9\u6837\u5F0F\u6A21\u7248\uFF1A".concat(name, "\uFF08\u89C6\u89C9\u89C4\u8303\u5FC5\u987B\u9075\u5FAA\uFF0C\u793A\u4F8B\u4E1A\u52A1\u6587\u6848\u4E0D\u4F5C\u4E3A\u9700\u6C42\uFF09\u3011"),
        ((_a = tokens.base) === null || _a === void 0 ? void 0 : _a.platform) === "mobile"
            ? "适用端：移动端。按以下视觉规范生成中文触屏界面，遵循移动端布局、导航与安全区规则。"
            : "适用端：Web 端。按以下视觉规范生成中文界面，遵循桌面布局与信息密度。",
        "",
    ];
    var _loop_1 = function (section) {
        if (section.id === "mobile" && ((_b = tokens.base) === null || _b === void 0 ? void 0 : _b.platform) !== "mobile")
            return "continue";
        if (section.id === "pageTabs" && ((_c = tokens.base) === null || _c === void 0 ? void 0 : _c.platform) === "mobile")
            return "continue";
        var values = tokens[section.id] || {};
        var filled = section.fields.filter(function (f) { var _a; return (_a = values[f.key]) === null || _a === void 0 ? void 0 : _a.trim(); });
        if (!filled.length)
            return "continue";
        lines.push("## ".concat(section.label, " [style:").concat(section.id, "]"));
        for (var _k = 0, filled_1 = filled; _k < filled_1.length; _k++) {
            var field = filled_1[_k];
            var val = values[field.key].trim();
            var unit = field.unit && !val.endsWith(field.unit) ? field.unit : "";
            lines.push("- ".concat(field.label, "\uFF1A").concat(val).concat(unit));
        }
        if (section.id === "form") {
            var rule = (0, selectControlStyle_js_1.selectControlPrompt)(values);
            if (rule)
                lines.push(rule);
        }
        lines.push("");
    };
    for (var _i = 0, STYLE_SECTIONS_2 = exports.STYLE_SECTIONS; _i < STYLE_SECTIONS_2.length; _i++) {
        var section = STYLE_SECTIONS_2[_i];
        _loop_1(section);
    }
    lines.push("## 组件样式应用规则", "用户本次明确的视觉要求优先；所有组件先继承基础风格，以下专属规则只覆盖对应组件，未填写的字段继续继承基础风格。补充说明仅在其声明的范围内生效，不将基础风格截图中未观察到的组件视为禁止生成。不得把某个组件的专属配色或布局扩散到其他组件；默认 Skill 的尺寸、配色和列数建议不得覆盖当前模板。");
    var _loop_2 = function (component) {
        if (component.id === "foundation")
            return "continue";
        var sections = componentSections(component.id, (_d = tokens.base) === null || _d === void 0 ? void 0 : _d.platform);
        if (!sections.some(function (section) { return Object.values(tokens[section.id] || {}).some(function (value) { return value.trim(); }); }))
            return "continue";
        lines.push("### ".concat(component.label, "\u4E13\u5C5E\u6837\u5F0F [component:").concat(component.id, "]\uFF08\u4EC5\u5E94\u7528\u4E8E").concat(component.label, "\uFF09"));
        for (var _l = 0, sections_1 = sections; _l < sections_1.length; _l++) {
            var section = sections_1[_l];
            for (var _m = 0, _o = section.fields; _m < _o.length; _m++) {
                var field = _o[_m];
                var value = (_f = (_e = tokens[section.id]) === null || _e === void 0 ? void 0 : _e[field.key]) === null || _f === void 0 ? void 0 : _f.trim();
                if (value)
                    lines.push("- ".concat(section.label, " / ").concat(field.label, "\uFF1A").concat(value).concat(field.unit && !value.endsWith(field.unit) ? field.unit : ""));
            }
        }
        // Component-specific geometry overrides the inherited form-control contract only here.
        var controlOverrides = tokens["component.".concat(component.id, ".form")] || {};
        if (["selectArrowInset", "selectArrowSize", "selectTextGap"].some(function (key) { var _a; return (_a = controlOverrides[key]) === null || _a === void 0 ? void 0 : _a.trim(); })) {
            var rule = (0, selectControlStyle_js_1.selectControlPrompt)(__assign(__assign({}, tokens.form), controlOverrides));
            if (rule)
                lines.push(rule);
        }
    };
    for (var _j = 0, STYLE_COMPONENTS_1 = exports.STYLE_COMPONENTS; _j < STYLE_COMPONENTS_1.length; _j++) {
        var component = STYLE_COMPONENTS_1[_j];
        _loop_2(component);
    }
    var code = extraCode.trim();
    if (code) {
        lines.push("## 补充代码 / 额外说明（优先遵守）");
        lines.push(code);
        lines.push("");
    }
    if (((_g = tokens.base) === null || _g === void 0 ? void 0 : _g.platform) !== "mobile" && Object.values(tokens.sidebar || {}).some(function (value) { return value.trim(); })) {
        lines.push("菜单导航规范：侧栏使用 .sidebar 和语义 nav；菜单按钮显式设置 appearance:none、border:0、background:transparent、color:inherit、font:inherit、width:100%、text-align:left、box-sizing:border-box，消除浏览器默认灰底与立体边框。菜单行铺满侧栏可用宽度，设置统一内边距与行高；当前项单独设置背景和文字高亮，保留 :focus-visible 键盘焦点。导航菜单不使用复选框、单选框或空方框占位。点击整行切换页面；此限制仅用于导航菜单，不影响业务列表中的选择列。", ((_h = tokens.sidebar) === null || _h === void 0 ? void 0 : _h.icons) === "semantic"
            ? "菜单图标：使用与菜单含义对应的内联 SVG 图标；不可用时直接省略，禁止用空心方框代替。"
            : "菜单图标：默认仅显示菜单名称，不显示图标或任何图标占位；不为不存在的图标预留位置。");
    }
    lines.push("业务与样式边界：业务主题、页面、字段、菜单和页签名称以本次 Brief、用户确认的需求及当前生成范围为准。模板中的截图页签名称、示例表格列名、示例数据、适用场景和补充说明中的业务名仅用于说明视觉效果，不是新增业务功能的要求。复用布局、颜色、状态和组件结构，将示例文案映射为当前业务；不得为了还原样式示例新增页面、影响范围或 PRD 章节。若用户只要求订单管理，不得因模板示例包含销售计划就生成销售计划。独立样式预览没有业务 Brief 时才可使用模板示例。默认激活本次请求的业务页，不能激活模板示例页。");
    lines.push("交互与结构：单文件 HTML，内联 CSS/JS；列表/表单弹窗保持独立 .screen / .modal / .drawer。");
    return lines.join("\n").trim();
}
function stylePreviewPrompt(input) {
    var _a;
    var component = styleComponent(input.component);
    var tokens = normalizeStyleTokens(input.tokens);
    var fallback = (0, styleModules_js_1.officialStyleTokens)(((_a = tokens.base) === null || _a === void 0 ? void 0 : _a.platform) === 'mobile' ? 'mobile' : 'web').form;
    for (var _i = 0, _b = ['selectArrowInset', 'selectArrowSize', 'selectTextGap']; _i < _b.length; _i++) {
        var key = _b[_i];
        if (!tokens.form[key])
            tokens.form[key] = fallback[key];
    }
    var platform = tokens.base.platform || 'web';
    var allowed = new Set(componentSections(component, platform).map(function (section) { return section.id; }));
    // Include inherited values used by this component, but never another component's overrides.
    if (component !== 'foundation')
        for (var _c = 0, _d = componentSections(component, platform); _c < _d.length; _c++) {
            var section = _d[_c];
            if (!section.id.endsWith('.spec'))
                allowed.add(section.id.replace("component.".concat(component, "."), ''));
        }
    allowed.add('base');
    var scoped = Object.fromEntries(Object.entries(tokens).filter(function (_a) {
        var key = _a[0];
        return allowed.has(key);
    }));
    var rules = tokensToPrompt(String(input.name || '样式预览').slice(0, 100), scoped, String(input.extraCode || '').slice(0, 6000));
    var label = exports.STYLE_COMPONENTS.find(function (item) { return item.id === component; }).label;
    return "\u6839\u636E\u4EE5\u4E0B\u89C6\u89C9\u89C4\u8303\u751F\u6210\u53EF\u76F4\u63A5\u8FD0\u884C\u7684".concat(label, "\u9884\u89C8\uFF0C\u8F93\u51FA\u5B8C\u6574\u5355\u6587\u4EF6 HTML\uFF0C\u5185\u8054 CSS \u548C JS\u3002\u4E0D\u8981\u5199\u6587\u4EF6\uFF0C\u4E0D\u8981\u4F7F\u7528\u5DE5\u5177\uFF0C\u4E0D\u8981\u8F93\u51FA\u89E3\u91CA\u6216 Markdown\u3002\n\u8303\u56F4\uFF1A").concat(component === 'foundation' ? '只生成页面框架、菜单、顶栏、页面页签、页面容器和分页；业务内容区用中性占位，禁止加入列表、表单或弹窗等业务组件。' : "\u53EA\u5C55\u793A".concat(label, "\u672C\u8EAB\uFF0C\u7981\u6B62\u6DFB\u52A0\u5E94\u7528\u4FA7\u680F\u3001\u9876\u680F\u6216\u5176\u4ED6\u4E1A\u52A1\u7EC4\u4EF6\u3002"), "\n\u9010\u6761\u843D\u5B9E\u5F53\u524D\u8303\u56F4\u5185\u6240\u6709\u5DF2\u586B\u5199\u7684\u5B57\u6BB5\u3001\u7ED3\u6784\u63CF\u8FF0\u3001\u8865\u5145\u8BF4\u660E\u4E0E\u72B6\u6001\uFF0C\u4E0D\u80FD\u4F7F\u7528\u56FA\u5B9A\u7684\u7B80\u5316\u4E8C\u5217\u8868\u683C\u6216\u7701\u7565\u9009\u62E9\u5217\u3001\u5E8F\u53F7\u3001\u9875\u7B7E\u3001\u64CD\u4F5C\u3001\u5206\u9875\u7B49\u5DF2\u8981\u6C42\u7684\u5143\u7D20\u3002\u9ED8\u8BA4\u5C55\u793A\u6B63\u5E38\u4E1A\u52A1\u72B6\u6001\u3002\u6837\u5F0F\u89C4\u5219\u63CF\u8FF0\u9009\u4E2D\u3001\u805A\u7126\u3001\u7981\u7528\u3001\u52A0\u8F7D\u3001\u7A7A\u72B6\u6001\u65F6\uFF0C\u5E94\u5B9E\u73B0\u5BF9\u5E94\u4EA4\u4E92\u6216\u63D0\u4F9B\u72B6\u6001\u5207\u6362\u5165\u53E3\uFF0C\u4E0D\u8981\u4E3A\u4E86\u5C55\u793A\u6240\u6709\u72B6\u6001\u800C\u5728\u540C\u4E00\u5F20\u8868\u4E2D\u4EBA\u4E3A\u5B89\u6392\u9009\u4E2D\u884C\u3001\u805A\u7126\u884C\u3001\u7981\u7528\u884C\uFF1B\u53EA\u6709\u89C4\u5219\u660E\u786E\u8981\u6C42\u521D\u59CB\u9009\u4E2D\u6216\u521D\u59CB\u7981\u7528\u65F6\u624D\u8BBE\u7F6E\u8FD9\u4E9B\u521D\u59CB\u72B6\u6001\u3002\u805A\u7126\u8FB9\u6846\u53EA\u5728\u5B9E\u9645\u83B7\u5F97\u952E\u76D8\u7126\u70B9\u7684\u53EF\u4EA4\u4E92\u5143\u7D20\u4E0A\u901A\u8FC7 :focus-visible \u663E\u793A\uFF0C\u4FDD\u7559\u952E\u76D8\u53EF\u8BBF\u95EE\u6027\uFF1B\u4E0D\u8981\u7ED9\u4E00\u6574\u884C\u7684\u6BCF\u4E2A\u5355\u5143\u683C\u9759\u6001\u6DFB\u52A0\u84DD\u8272 outline\u3001\u8C03\u8BD5\u8FB9\u6846\u6216\u81EA\u52A8\u805A\u7126\u3002\u9009\u4E2D\u80CC\u666F\u5E94\u968F\u590D\u9009\u6846\u771F\u5B9E\u5207\u6362\uFF0C\u53D6\u6D88\u9009\u62E9\u540E\u6062\u590D\u6B63\u5E38\u80CC\u666F\u3002\u6587\u5B57\u89C4\u5219\u540C\u6837\u5FC5\u987B\u843D\u5B9E\u3002\u672A\u6307\u5B9A\u7684\u4E1A\u52A1\u6570\u636E\u4F7F\u7528\u660E\u786E\u7684\u793A\u4F8B\u6570\u636E\uFF0C\u4E0D\u8981\u628A\u89C4\u5219\u539F\u6587\u5F53\u4E1A\u52A1\u5185\u5BB9\u3002\n").concat(component === 'formDialog' ? '按适用端保持真实尺寸；表单遵循当前 Skill 的宽度和响应式减列规则，空间不足时减列，不压缩控件或隐藏字段；明细表仅在自身容器内横向滚动。' : '按适用端保持真实尺寸，允许横向滚动，不要缩减列或隐藏内容来适配预览窗口。', "\u7981\u6B62\u5916\u90E8\u8D44\u6E90\u3001\u7F51\u7EDC\u8BF7\u6C42\u3001\u8868\u5355\u63D0\u4EA4\u3001\u8DF3\u8F6C\u6216\u8BBF\u95EE\u7236\u7A97\u53E3\u3002\n").concat(rules);
}
