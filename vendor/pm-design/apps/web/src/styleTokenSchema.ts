import {selectControlPrompt} from '../../shared/selectControlStyle.js';
import {officialStyleTokens} from '../../shared/styleModules.js';
/** 自定义样式模版：分区字段定义 + 拼成生成用 prompt */

export type StyleFieldType = "color" | "text" | "number" | "select";

export type StyleFieldDef = {
  key: string;
  label: string;
  type: StyleFieldType;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  unit?: string;
};

export type StyleSectionDef = {
  id: string;
  label: string;
  fields: StyleFieldDef[];
};

/** 样式类型穷举（与前端表单一致） */
export const STYLE_SECTIONS: StyleSectionDef[] = [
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
      { key: "icons", label: "菜单图标", type: "select", options: [{value:"none",label:"不显示（默认）"},{value:"semantic",label:"显示语义图标"}] },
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
STYLE_SECTIONS.push(
  { id: "pageTabs", label: "页面页签", fields: [
    { key: "visible", label: "显示页面页签", type: "select", options: [{value:"true",label:"显示"},{value:"false",label:"隐藏"}] },
    { key: "variant", label: "页签形式", type: "select", options: [{value:"card",label:"卡片式"},{value:"line",label:"下划线式"}] },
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
    { key: "closable", label: "显示关闭图标", type: "select", options: [{value:"true",label:"显示"},{value:"false",label:"隐藏"}] },
  ] },
  {id:"page",label:"页面",fields:[{key:"contentWidth",label:"内容区最大宽度",type:"number",unit:"px"},{key:"padding",label:"页面内边距",type:"number",unit:"px"},{key:"titleSize",label:"页面标题字号",type:"number",unit:"px"},{key:"breadcrumb",label:"面包屑与页面层级",type:"text"}]},
  {id:"pagination",label:"分页",fields:[{key:"position",label:"对齐方式",type:"select",options:[{value:"left",label:"左对齐"},{value:"center",label:"居中"},{value:"right",label:"右对齐"}]},{key:"activeBg",label:"当前页背景",type:"color"},{key:"activeText",label:"当前页文字",type:"color"},{key:"border",label:"页码边框",type:"color"},{key:"radius",label:"页码圆角",type:"number",unit:"px"},{key:"size",label:"页码尺寸",type:"number",unit:"px"},{key:"description",label:"总数、每页条数与跳页规则",type:"text"}]},
);

export const STYLE_COMPONENTS = [
  { id: "foundation", label: "基础风格", sections: ["base", "layout", "mobile", "sidebar", "topbar", "pageTabs", "page", "pagination"], fields: [] },
  { id: "list", label: "列表", sections: ["base", "layout", "table", "button", "tabs", "pagination", "form"], fields: ["列布局与行高", "分页与批量操作", "空状态与加载状态"] },
  { id: "detail", label: "详情", sections: ["base", "layout", "card", "tabs", "button", "form"], fields: ["信息分组与字段排列", "页签与分区", "操作区位置"] },
  { id: "notice", label: "提示弹窗", sections: ["base", "layout", "modal", "button"], fields: ["弹窗宽度与位置", "图标与提示层级", "确认与取消操作"] },
  { id: "formDialog", label: "表单弹窗", sections: ["base", "layout", "modal", "form", "button"], fields: ["弹窗宽度与字段布局", "校验与错误提示", "底部操作与滚动"] },
  { id: "query", label: "查询条件", sections: ["base", "layout", "form", "button"], fields: ["查询项排列与宽度", "展开收起", "查询与重置操作"] },
  { id: "action", label: "按钮", sections: ["base", "button"], fields: ["按钮尺寸与图标", "主次与危险状态", "悬停、禁用与加载状态"] },
] as const;
export type StyleComponent = typeof STYLE_COMPONENTS[number]["id"];
export function styleComponent(value: unknown): StyleComponent {
  if (value == null) return "foundation";
  if (!STYLE_COMPONENTS.some(item => item.id === value)) throw new Error("请选择有效的组件类型");
  return value as StyleComponent;
}
const listStructureFields: StyleFieldDef[] = [
  ...[ ["selection", "选择列"], ["index", "序号列"], ["pagination", "分页"], ["actions", "操作列"] ].map(([key,label]) => ({key,label,type:"select" as const,options:[{value:"true",label:"显示"},{value:"false",label:"隐藏"}]})),
  {key:"columns",label:"数据列名称（按顺序，用逗号分隔）",type:"text"},
  {key:"rowHeight",label:"行高",type:"number",unit:"px"},
];
export function componentSections(component: StyleComponent, platform = "web"): StyleSectionDef[] {
  const definition = STYLE_COMPONENTS.find(item => item.id === component)!;
  const sections = STYLE_SECTIONS.filter(section => (definition.sections as readonly string[]).includes(section.id) && (section.id !== "mobile" || platform === "mobile") && (section.id !== "pageTabs" || platform !== "mobile"));
  if (component === "foundation") return sections;
  return [
    { id: `component.${component}.spec`, label: `${definition.label}结构与状态`, fields: [...(component === "list" ? listStructureFields : []), ...definition.fields.map((label, index) => ({ key: `rule${index}`, label, type: "text" as const })), {key:"notes", label:"观测依据与补充说明", type:"text"}] },
    ...sections.map(section => ({ ...section, id: `component.${component}.${section.id}`, fields: section.fields.filter(field => field.key !== "platform") })),
  ];
}
export const ALL_STYLE_SECTIONS = [...STYLE_SECTIONS, ...STYLE_COMPONENTS.filter(item => item.id !== "foundation").flatMap(item => componentSections(item.id))];
export function effectiveStyleTokens(tokens: StyleTokens, component: StyleComponent): StyleTokens {
  const result = Object.fromEntries(STYLE_SECTIONS.map(section => [section.id, { ...tokens[section.id] }]));
  if (component !== "foundation") for (const section of STYLE_SECTIONS) {
    const overrides = tokens[`component.${component}.${section.id}`] || {};
    for (const [key, value] of Object.entries(overrides)) if (value.trim()) result[section.id][key] = value;
  }
  if (component !== "foundation") result[`component.${component}.spec`] = {...tokens[`component.${component}.spec`]};
  return result;
}

export type StyleTokens = Record<string, Record<string, string>>;

export function emptyStyleTokens(): StyleTokens {
  const out: StyleTokens = {};
  for (const section of ALL_STYLE_SECTIONS) {
    out[section.id] = {};
  }
  return out;
}

export function normalizeStyleTokens(raw: unknown): StyleTokens {
  const base = emptyStyleTokens();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  for (const section of ALL_STYLE_SECTIONS) {
    const sectionRaw = obj[section.id];
    if (!sectionRaw || typeof sectionRaw !== "object") continue;
    const map = sectionRaw as Record<string, unknown>;
    for (const field of section.fields) {
      const v = map[field.key];
      if (v == null) continue;
      const s = String(v).trim();
      if (s) base[section.id][field.key] = s;
    }
  }
  return base;
}

/** 把已填字段拼成注入 Agent 的视觉规范 */
export function tokensToPrompt(
  name: string,
  tokens: StyleTokens,
  extraCode = "",
): string {
  const lines: string[] = [
    `【视觉样式模版：${name}（视觉规范必须遵循，示例业务文案不作为需求）】`,
    tokens.base?.platform === "mobile"
      ? "适用端：移动端。按以下视觉规范生成中文触屏界面，遵循移动端布局、导航与安全区规则。"
      : "适用端：Web 端。按以下视觉规范生成中文界面，遵循桌面布局与信息密度。",
    "",
  ];

  for (const section of STYLE_SECTIONS) {
    if (section.id === "mobile" && tokens.base?.platform !== "mobile") continue;
    if (section.id === "pageTabs" && tokens.base?.platform === "mobile") continue;
    const values = tokens[section.id] || {};
    const filled = section.fields.filter((f) => values[f.key]?.trim());
    if (!filled.length) continue;
    lines.push(`## ${section.label} [style:${section.id}]`);
    for (const field of filled) {
      const val = values[field.key].trim();
      const unit =
        field.unit && !val.endsWith(field.unit) ? field.unit : "";
      lines.push(`- ${field.label}：${val}${unit}`);
    }
    if(section.id === "form") { const rule=selectControlPrompt(values); if(rule)lines.push(rule); }
    lines.push("");
  }

  lines.push("## 组件样式应用规则", "用户本次明确的视觉要求优先；所有组件先继承基础风格，以下专属规则只覆盖对应组件，未填写的字段继续继承基础风格。补充说明仅在其声明的范围内生效，不将基础风格截图中未观察到的组件视为禁止生成。不得把某个组件的专属配色或布局扩散到其他组件；默认 Skill 的尺寸、配色和列数建议不得覆盖当前模板。");
  for (const component of STYLE_COMPONENTS) {
    if (component.id === "foundation") continue;
    const sections = componentSections(component.id, tokens.base?.platform);
    if (!sections.some(section => Object.values(tokens[section.id] || {}).some(value => value.trim()))) continue;
    lines.push(`### ${component.label}专属样式 [component:${component.id}]（仅应用于${component.label}）`);
    for (const section of sections) for (const field of section.fields) {
      const value = tokens[section.id]?.[field.key]?.trim();
      if (value) lines.push(`- ${section.label} / ${field.label}：${value}${field.unit && !value.endsWith(field.unit) ? field.unit : ""}`);
    }
    // Component-specific geometry overrides the inherited form-control contract only here.
    const controlOverrides=tokens[`component.${component.id}.form`] || {};
    if(["selectArrowInset","selectArrowSize","selectTextGap"].some(key=>controlOverrides[key]?.trim())){
      const rule=selectControlPrompt({...tokens.form,...controlOverrides});if(rule)lines.push(rule);
    }
  }

  const code = extraCode.trim();
  if (code) {
    lines.push("## 补充代码 / 额外说明（优先遵守）");
    lines.push(code);
    lines.push("");
  }

  if (tokens.base?.platform !== "mobile" && Object.values(tokens.sidebar || {}).some(value => value.trim())) {
    lines.push("菜单导航规范：侧栏使用 .sidebar 和语义 nav；菜单按钮显式设置 appearance:none、border:0、background:transparent、color:inherit、font:inherit、width:100%、text-align:left、box-sizing:border-box，消除浏览器默认灰底与立体边框。菜单行铺满侧栏可用宽度，设置统一内边距与行高；当前项单独设置背景和文字高亮，保留 :focus-visible 键盘焦点。导航菜单不使用复选框、单选框或空方框占位。点击整行切换页面；此限制仅用于导航菜单，不影响业务列表中的选择列。",
      tokens.sidebar?.icons === "semantic"
        ? "菜单图标：使用与菜单含义对应的内联 SVG 图标；不可用时直接省略，禁止用空心方框代替。"
        : "菜单图标：默认仅显示菜单名称，不显示图标或任何图标占位；不为不存在的图标预留位置。");
  }

  lines.push("业务与样式边界：业务主题、页面、字段、菜单和页签名称以本次 Brief、用户确认的需求及当前生成范围为准。模板中的截图页签名称、示例表格列名、示例数据、适用场景和补充说明中的业务名仅用于说明视觉效果，不是新增业务功能的要求。复用布局、颜色、状态和组件结构，将示例文案映射为当前业务；不得为了还原样式示例新增页面、影响范围或 PRD 章节。若用户只要求订单管理，不得因模板示例包含销售计划就生成销售计划。独立样式预览没有业务 Brief 时才可使用模板示例。默认激活本次请求的业务页，不能激活模板示例页。");
  lines.push(
    "交互与结构：单文件 HTML，内联 CSS/JS；列表/表单弹窗保持独立 .screen / .modal / .drawer。",
  );

  return lines.join("\n").trim();
}

export function stylePreviewPrompt(input: {tokens?:unknown;component?:unknown;name?:unknown;extraCode?:unknown}) {
  const component=styleComponent(input.component);
  const tokens=normalizeStyleTokens(input.tokens);
  const fallback=officialStyleTokens(tokens.base?.platform==='mobile'?'mobile':'web').form;
  for(const key of ['selectArrowInset','selectArrowSize','selectTextGap'])if(!tokens.form[key])tokens.form[key]=fallback[key];
  const platform=tokens.base.platform || 'web';
  const allowed=new Set(componentSections(component,platform).map(section=>section.id));
  // Include inherited values used by this component, but never another component's overrides.
  if(component!=='foundation') for(const section of componentSections(component,platform)) {
    if(!section.id.endsWith('.spec')) allowed.add(section.id.replace(`component.${component}.`,''));
  }
  allowed.add('base');
  const scoped=Object.fromEntries(Object.entries(tokens).filter(([key])=>allowed.has(key)));
  const rules=tokensToPrompt(String(input.name || '样式预览').slice(0,100),scoped,String(input.extraCode || '').slice(0,6000));
  const label=STYLE_COMPONENTS.find(item=>item.id===component)!.label;
  return `根据以下视觉规范生成可直接运行的${label}预览，输出完整单文件 HTML，内联 CSS 和 JS。不要写文件，不要使用工具，不要输出解释或 Markdown。\n范围：${component==='foundation'?'只生成页面框架、菜单、顶栏、页面页签、页面容器和分页；业务内容区用中性占位，禁止加入列表、表单或弹窗等业务组件。':`只展示${label}本身，禁止添加应用侧栏、顶栏或其他业务组件。`}\n逐条落实当前范围内所有已填写的字段、结构描述、补充说明与状态，不能使用固定的简化二列表格或省略选择列、序号、页签、操作、分页等已要求的元素。默认展示正常业务状态。样式规则描述选中、聚焦、禁用、加载、空状态时，应实现对应交互或提供状态切换入口，不要为了展示所有状态而在同一张表中人为安排选中行、聚焦行、禁用行；只有规则明确要求初始选中或初始禁用时才设置这些初始状态。聚焦边框只在实际获得键盘焦点的可交互元素上通过 :focus-visible 显示，保留键盘可访问性；不要给一整行的每个单元格静态添加蓝色 outline、调试边框或自动聚焦。选中背景应随复选框真实切换，取消选择后恢复正常背景。文字规则同样必须落实。未指定的业务数据使用明确的示例数据，不要把规则原文当业务内容。\n${component==='formDialog'?'按适用端保持真实尺寸；表单遵循当前 Skill 的宽度和响应式减列规则，空间不足时减列，不压缩控件或隐藏字段；明细表仅在自身容器内横向滚动。':'按适用端保持真实尺寸，允许横向滚动，不要缩减列或隐藏内容来适配预览窗口。'}禁止外部资源、网络请求、表单提交、跳转或访问父窗口。\n${rules}`;
}
