import {resolveHtmlDocument} from '../../shared/prototypeHtmlDocuments';
import {resolvePrototypePlatform} from '../../shared/prototypePlatform';
import {parsePrototypePages,removeOwnedPrototypePageCode} from '../../shared/prototypePages';
import { ensureColumnMarkRuntime } from "./prototypeColumnMarks";
import { preserveMergedPageCssOnBuilderRefresh } from "./prototypeStyleOwnership";
import { setDynamicPrototypeMark, type DynamicMarkTarget } from "./prototypeDynamicMarks";
import { PROTOTYPE_RESPONSIVE_CSS } from "./prototypeResponsive";
/**
 * 影响范围搭建器：区块模型 ↔ 原型 HTML
 * 查询条件 / 列表 / 操作项 / 弹窗 / 菜单 / 详情 / 返回 / 页面标题 / 快捷卡片 / 卡片列表
 */

import {
  renderActionButtonWeui,
  renderActionRowWeui,
  renderDetailInnerWeui,
  renderDetailPageMainWeui,
  renderModalInnerWeui,
  renderQueryBlockWeui,
  renderShortcutBlockWeui,
  renderCardListBlockWeui,
  renderTableBlockWeui,
  WEUI_BUILDER_CSS,
} from "./scopeBuilderWeui";
import { titlesCompatibleForScope } from "./impactScope";
import { repairStaleKanbanPrototypeScript } from "./prototypeSanitize";

export type BuilderBlockType =
  | "query"
  | "table"
  | "action"
  | "modal"
  | "menu"
  | "detail"
  | "back"
  | "pageTitle"
  /** 小程序首页快捷入口卡片 */
  | "shortcut"
  /** 小程序业务卡片列表（字段行 + 底部时间/操作） */
  | "cardList";

/** 快捷卡片内单个入口 */
export type BuilderShortcutItem = {
  id: string;
  label: string;
  /** 角标数字；空则不显示 */
  badge?: string;
  /** 图标样式：清单 / 返工 / 任务 / 默认 */
  icon?: "plan" | "rework" | "assign" | "default";
  /** 链接页面名称；填写后会新建对应整页（内嵌，不占影响范围） */
  linkPageTitle?: string;
  /** 链接页面 surfaceId（内部，由标题生成） */
  linkSurfaceId?: string | null;
  /** 链接页上的组件（内嵌页内容） */
  linkPageBlocks?: BuilderBlock[];
};

/** 卡片列表单行字段 */
export type BuilderCardListField = {
  id: string;
  label: string;
  /** 示例值；空则按序号生成 */
  sample?: string;
  /** 高亮（蓝字），通常用于单号 */
  highlight?: boolean;
};

export type BuilderFieldControl =
  | "input"
  | "select"
  /** 单选：多个选项平铺，单选其一 */
  | "radio"
  /** 单个日期 */
  | "date"
  /** 开始～结束时间区间（查询条件常用） */
  | "daterange"
  | "disabled"
  /** 附件：原型显示为上传图片的正方形 */
  | "attachment";

/** 时间区间左侧「时间类型」下拉的默认选项 */
export const DEFAULT_DATERANGE_TYPE_OPTIONS = [
  "创建时间",
  "更新时间",
  "完成时间",
];

export type BuilderQueryField = {
  id: string;
  label: string;
  /** disabled=置灰；attachment=附件；date=日期；daterange=时间区间；radio=单选；select=下拉 */
  control: BuilderFieldControl;
  /**
   * 枚举值（可多个）：
   * - select：下拉选项
   * - radio：单选选项
   * - daterange：左侧「时间类型」下拉选项
   */
  options?: string[];
  /** 是否必填：原型标签前显示红色 * */
  required?: boolean;
  /** 原型预览示例值；空则按控件类型用默认占位 */
  sample?: string;
};

const CONTROL_LABEL: Record<BuilderFieldControl, string> = {
  input: "输入框",
  select: "下拉",
  radio: "单选",
  date: "日期",
  daterange: "时间区间",
  disabled: "置灰",
  attachment: "附件",
};

export type BuilderTableColumn = {
  id: string;
  label: string;
  /**
   * 表单内列表列类型：
   * - input：可输入，单元格显示输入框
   * - readonly：不可输入，显示纯文本
   * - select：下拉，需配枚举值
   * - pick：显示蓝色「选择」二字（点选入口示意）
   * 主列表可忽略；缺省按不可输入
   */
  mode?: "input" | "readonly" | "select" | "pick";
  /** 是否必填：表头/标签前显示红色 * */
  required?: boolean;
  /** 下拉枚举（仅 mode=select） */
  options?: string[];
  /** 原型预览示例值；空则用「示例N」 */
  sample?: string;
  /** 表头是否显示问号提示 */
  helpTip?: boolean;
  /** 问号悬浮展示的说明文字（helpTip 为 true 时生效） */
  helpText?: string;
};

/** 弹窗类型：提示（正文说明）/ 表单（字段录入） */
export type BuilderModalVariant = "tip" | "form";

/** 菜单层级 */
export type BuilderMenuLevel = "1" | "2";

/** 详情表单一行几个字段 */
export type BuilderFieldsPerRow = 1 | 2 | 3;

/** 表单组件交互类型：弹窗内放表单 / 新整页放表单 */
export type BuilderDetailInteractType = "modal" | "page";

/** 影响范围端类型：决定底层原型壳 */
export type ScopePlatform = "web" | "mobile";

/** 详情内嵌列表信息（顶部操作 / 行内操作可配置） */
export type BuilderDetailEmbeddedList = {
  id: string;
  title: string;
  columns: BuilderTableColumn[];
  /** 列表顶部按钮，如 新增；可增删改 */
  toolbarActions?: string[];
  /** 行内操作，如 编辑、删除；可增删改 */
  rowActions?: string[];
};

/** 详情分块：块名 + 块内字段 / 列表 / 块操作 */
export type BuilderDetailSection = {
  id: string;
  title: string;
  fields: BuilderQueryField[];
  lists?: BuilderDetailEmbeddedList[];
  /**
   * 卡片标题旁描边按钮（如 AI 写的「出库回退」）。
   * 与 actions（卡片底部）分开，避免重编译时冲掉标题旁按钮。
   */
  headerActions?: string[];
  /**
   * 块操作（移动端整页卡片底部描边按钮，如「出库」）。
   * 可被其它表单/弹窗绑定打开。
   */
  actions?: string[];
  /** 块操作名 → 弹窗/整页表单 surfaceId */
  actionModals?: Record<string, string>;
};

export type BuilderBlock =
  | {
      id: string;
      type: "query";
      title: string;
      fields: BuilderQueryField[];
    }
  | {
      id: string;
      type: "table";
      title: string;
      columns: BuilderTableColumn[];
      actions: string[];
      /** 列表操作名 → 弹窗/详情 surfaceId */
      actionModals?: Record<string, string>;
      /** 是否显示左侧多选复选框列（原型示意） */
      showSelectColumn?: boolean;
    }
  | {
      id: string;
      type: "action";
      title: string;
      style: "primary" | "default";
      /** 点击打开的弹窗/详情 surfaceId */
      modalSurfaceId?: string | null;
    }
  | {
      id: string;
      type: "modal";
      title: string;
      /** tip=提示弹窗 form=表单弹窗 */
      modalVariant: BuilderModalVariant;
      bodyText: string;
      /** 表单弹窗字段 */
      fields: BuilderQueryField[];
      primaryBtn: string;
      cancelBtn: string;
      /** 绑定的操作项 key：action:id 或 table:tableId:操作名 */
      bindActionKey?: string | null;
      /** 原型里弹窗 DOM id（挂在宿主整页下，不单独占影响范围） */
      surfaceId?: string | null;
    }
  | {
      id: string;
      type: "menu";
      /** 菜单名称 */
      title: string;
      /** 1=一级菜单 2=二级菜单 */
      menuLevel: BuilderMenuLevel;
      /** 二级菜单所属的一级菜单 id */
      parentMenuId?: string | null;
    }
  | {
      id: string;
      type: "detail";
      title: string;
      /** 一行几个字段 */
      fieldsPerRow: BuilderFieldsPerRow;
      /** 交互类型：弹窗 / 整页（默认弹窗） */
      interactType?: BuilderDetailInteractType;
      /** 是否分块（是则用 sections，否则用 fields） */
      useSections?: boolean;
      /** 不分块时的表单字段 */
      fields: BuilderQueryField[];
      /** 不分块时的列表信息 */
      lists?: BuilderDetailEmbeddedList[];
      /** 分块时的块列表 */
      sections?: BuilderDetailSection[];
      /**
       * 不分块时的块操作（移动端整页单卡右下角；可被其它表单/弹窗绑定）。
       */
      blockActions?: string[];
      /** 不分块块操作名 → surfaceId */
      blockActionModals?: Record<string, string>;
      /** 表单内操作项，如 返回 / 编辑 */
      actions: string[];
      /** 多个宿主操作打开同一表单；保留单值兼容旧数据。 */
      bindActionKey?: string | null;
      bindActionKeys?: string[];
      /** 表单表面 DOM id（弹窗或整页） */
      surfaceId?: string | null;
    }
  | {
      id: string;
      type: "back";
      /** 无障碍 / 编辑时显示名称 */
      title: string;
    }
  | {
      id: string;
      type: "pageTitle";
      /** 小程序顶栏显示的页面标题 */
      title: string;
    }
  | {
      id: string;
      type: "shortcut";
      /** 卡片标题，如「生产」 */
      title: string;
      /** 一行几个入口（2～4） */
      itemsPerRow: 2 | 3 | 4;
      /** 入口项（文案 + 可选角标 + 可选链接页） */
      items: BuilderShortcutItem[];
    }
  | {
      id: string;
      type: "cardList";
      /** 编辑识别用名称，不强制画在卡片上 */
      title: string;
      /** 卡片正文字段（标签：值） */
      fields: BuilderCardListField[];
      /** 底部时间示例 */
      timeSample: string;
      /** 时间前是否显示状态蓝点 */
      showTimeDot: boolean;
      /** 底部右侧操作按钮 */
      actions: string[];
      /** 卡片操作名 → 弹窗/表单 surfaceId（小程序绑定用） */
      actionModals?: Record<string, string>;
      /** 预览显示几张示例卡 */
      previewCount: number;
    };

export type ActionBindOption = {
  key: string;
  label: string;
};

export type ParentMenuOption = {
  id: string;
  label: string;
};

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createDefaultBlock(type: BuilderBlockType): BuilderBlock {
  if (type === "query") {
    return {
      id: uid("q"),
      type: "query",
      title: "查询条件",
      fields: [
        { id: uid("f"), label: "关键词", control: "input" },
        {
          id: uid("f"),
          label: "状态",
          control: "select",
          options: ["待处理", "已完成"],
        },
        {
          id: uid("f"),
          label: "时间",
          control: "daterange",
          options: [...DEFAULT_DATERANGE_TYPE_OPTIONS],
        },
      ],
    };
  }
  if (type === "table") {
    return {
      id: uid("t"),
      type: "table",
      title: "数据列表",
      columns: [
        { id: uid("c"), label: "编号", sample: "" },
        { id: uid("c"), label: "名称", sample: "" },
        { id: uid("c"), label: "状态", sample: "" },
        { id: uid("c"), label: "操作", sample: "" },
      ],
      actions: ["详情", "编辑"],
      actionModals: {},
      showSelectColumn: false,
    };
  }
  if (type === "action") {
    return {
      id: uid("a"),
      type: "action",
      title: "新增",
      style: "primary",
      modalSurfaceId: null,
    };
  }
  if (type === "menu") {
    return {
      id: uid("menu"),
      type: "menu",
      title: "菜单",
      menuLevel: "1",
      parentMenuId: null,
    };
  }
  if (type === "detail") {
    return {
      id: uid("d"),
      type: "detail",
      title: "表单",
      fieldsPerRow: 2,
      interactType: "modal",
      useSections: false,
      fields: [
        { id: uid("f"), label: "编号", control: "disabled" },
        { id: uid("f"), label: "名称", control: "input" },
        {
          id: uid("f"),
          label: "状态",
          control: "select",
          options: ["待处理", "已完成"],
        },
        { id: uid("f"), label: "备注", control: "input" },
      ],
      lists: [],
      sections: [],
      blockActions: [],
      blockActionModals: {},
      actions: ["返回", "编辑"],
      bindActionKey: null,
      surfaceId: null,
    };
  }
  if (type === "back") {
    return {
      id: uid("back"),
      type: "back",
      title: "返回",
    };
  }
  if (type === "pageTitle") {
    return {
      id: uid("pt"),
      type: "pageTitle",
      title: "页面标题",
    };
  }
  if (type === "shortcut") {
    return {
      id: uid("sc"),
      type: "shortcut",
      title: "生产",
      itemsPerRow: 3,
      items: [
        {
          id: uid("si"),
          label: "排产计划",
          badge: "2",
          icon: "default",
          linkPageTitle: "",
          linkSurfaceId: null,
        },
        {
          id: uid("si"),
          label: "返工单",
          badge: "",
          icon: "default",
          linkPageTitle: "",
          linkSurfaceId: null,
        },
        {
          id: uid("si"),
          label: "任务分配",
          badge: "2",
          icon: "default",
          linkPageTitle: "",
          linkSurfaceId: null,
        },
      ],
    };
  }
  if (type === "cardList") {
    return {
      id: uid("cl"),
      type: "cardList",
      title: "卡片列表",
      fields: [
        {
          id: uid("cf"),
          label: "销售出库单号",
          sample: "XSCK-20260416-00001",
          highlight: true,
        },
        {
          id: uid("cf"),
          label: "出库仓库",
          sample: "yxh中国工厂仓开启SN码",
        },
        { id: uid("cf"), label: "申请出库数", sample: "21" },
        { id: uid("cf"), label: "实际出库数", sample: "10" },
      ],
      timeSample: "2026-04-16 15:44:33",
      showTimeDot: true,
      actions: ["确认出库", "编辑"],
      actionModals: {},
      previewCount: 2,
    };
  }
  return {
    id: uid("m"),
    type: "modal",
    title: "确认弹窗",
    modalVariant: "tip",
    bodyText: "确认执行该操作吗？",
    fields: [
      { id: uid("f"), label: "名称", control: "input" },
      { id: uid("f"), label: "备注", control: "input" },
    ],
    primaryBtn: "确认",
    cancelBtn: "取消",
    bindActionKey: null,
    surfaceId: null,
  };
}

/** 从一组区块收集可绑定操作（不含快捷链接内嵌页） */
function collectActionBindOptionsFromBlocks(
  blocks: BuilderBlock[],
  labelPrefix = "",
): ActionBindOption[] {
  const out: ActionBindOption[] = [];
  const prefix = labelPrefix ? `${labelPrefix} · ` : "";
  for (const b of blocks) {
    if (b.type === "action") {
      out.push({
        key: `action:${b.id}`,
        label: `${prefix}单独操作 · ${b.title}`,
      });
    }
    if (b.type === "table") {
      for (const name of b.actions) {
        const actionName = String(name || "").trim();
        if (!actionName) continue;
        out.push({
          key: `table:${b.id}:${actionName}`,
          label: `${prefix}列表「${b.title}」· ${actionName}`,
        });
      }
    }
    if (b.type === "cardList") {
      for (const name of b.actions) {
        const actionName = String(name || "").trim();
        if (!actionName) continue;
        out.push({
          key: `cardList:${b.id}:${actionName}`,
          label: `${prefix}卡片列表「${b.title}」· ${actionName}`,
        });
      }
    }
    if (b.type === "detail") {
      const formTitle = String(b.title || "表单").trim() || "表单";
      if (b.useSections) {
        for (const s of b.sections || []) {
          const secTitle = String(s.title || "信息块").trim() || "信息块";
          for (const name of s.actions || []) {
            const actionName = String(name || "").trim();
            if (!actionName) continue;
            out.push({
              key: `detailSec:${b.id}:${s.id}:${actionName}`,
              label: `${prefix}表单「${formTitle}」· 块「${secTitle}」· ${actionName}`,
            });
          }
        }
      } else {
        for (const name of b.blockActions || []) {
          const actionName = String(name || "").trim();
          if (!actionName) continue;
          out.push({
            key: `detailBlock:${b.id}:${actionName}`,
            label: `${prefix}表单「${formTitle}」· 块操作 · ${actionName}`,
          });
        }
      }
    }
  }
  return out;
}

/**
 * 从当前页区块收集可绑定的操作项（单独操作 + 列表 / 卡片列表 / 表单块操作）。
 * 含快捷入口「链接页面」内嵌的列表与卡片列表操作。
 */
export function listActionBindOptions(
  blocks: BuilderBlock[],
): ActionBindOption[] {
  const out = collectActionBindOptionsFromBlocks(blocks);
  const seen = new Set(out.map((o) => o.key));
  for (const b of blocks) {
    if (b.type !== "shortcut") continue;
    for (const it of b.items || []) {
      const pageBlocks = normalizeBlocks(it.linkPageBlocks);
      if (!pageBlocks.length) continue;
      const pageName =
        String(it.linkPageTitle || "").trim() ||
        String(it.label || "").trim() ||
        "链接页";
      for (const opt of collectActionBindOptionsFromBlocks(
        pageBlocks,
        `链接页「${pageName}」`,
      )) {
        if (seen.has(opt.key)) continue;
        seen.add(opt.key);
        out.push(opt);
      }
    }
  }
  return out;
}

function describeFieldForPrd(f: BuilderQueryField): string {
  const req = f.required ? "必填" : "";
  const base = `${f.label}（${CONTROL_LABEL[f.control] || f.control}${req ? `·${req}` : ""}）`;
  if (
    (f.control === "select" ||
      f.control === "radio" ||
      f.control === "daterange") &&
    f.options?.length
  ) {
    return `${base}[${f.options.join("/")}]`;
  }
  return base;
}

function normalizeFieldControl(raw: unknown): BuilderFieldControl {
  if (
    raw === "select" ||
    raw === "radio" ||
    raw === "date" ||
    raw === "daterange" ||
    raw === "disabled" ||
    raw === "attachment"
  ) {
    return raw;
  }
  return "input";
}

/** 下拉枚举值：去空白、去空串 */
function normalizeFieldOptions(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const opts = raw.map((x) => String(x ?? "").trim()).filter(Boolean);
  return opts.length ? opts : undefined;
}

function parseBuilderQueryField(raw: unknown): BuilderQueryField | null {
  if (!raw || typeof raw !== "object") return null;
  const x = raw as Record<string, unknown>;
  const control = normalizeFieldControl(x.control);
  const field: BuilderQueryField = {
    id: String(x.id || uid("f")),
    label: String(x.label || "字段"),
    control,
    required: Boolean(x.required),
    sample: x.sample == null ? "" : String(x.sample),
  };
  if (control === "select" || control === "radio") {
    field.options = normalizeFieldOptions(x.options) || ["选项1", "选项2"];
  } else if (control === "daterange") {
    field.options =
      normalizeFieldOptions(x.options) || [...DEFAULT_DATERANGE_TYPE_OPTIONS];
  }
  return field;
}

/** 去掉标签尾部说明（如「需求名称（模糊）」→「需求名称」），贴近手建短标签 */
function shortenQueryFieldLabel(label: string): string {
  return String(label || "")
    .trim()
    .replace(/[:：]\s*$/, "")
    .replace(/[（(][^）)]*[）)]\s*$/g, "")
    .trim();
}

/** 像「创建时间 / 更新日期」这类应并入手建「时间」区间控件的标签 */
const QUERY_TIME_TYPE_LABEL_RE =
  /^(创建|更新|完成|修改|申请|下单|提交|审核|生效|截止|开始|结束|注册|登录)?(时间|日期)$/;

function isQueryTimeTypeLabel(label: string): boolean {
  const t = shortenQueryFieldLabel(label);
  return QUERY_TIME_TYPE_LABEL_RE.test(t) || /^(时间|日期)$/.test(t);
}

/**
 * 查询字段对齐手建排版：
 * - 多个时间/日期筛选项合并为一个 daterange，外层标签固定「时间」，类型进左侧下拉
 * - 去掉标签尾部（模糊）等括注，避免 72px 标签位被撑乱
 * - 时间区间与前两个筛选项凑满一行（4 列网格里区间占 2 列，同手建默认）
 */
export function canonicalizeQueryFields(
  fields: BuilderQueryField[],
): BuilderQueryField[] {
  const list = Array.isArray(fields) ? fields : [];
  if (!list.length) return list;

  const nonTime: BuilderQueryField[] = [];
  const typeOpts: string[] = [];
  let timeSeed: BuilderQueryField | null = null;

  const pushType = (name: string) => {
    const t = shortenQueryFieldLabel(name);
    if (!t || /^(时间|日期)$/.test(t)) return;
    if (!typeOpts.includes(t)) typeOpts.push(t);
  };

  for (const f of list) {
    const label = shortenQueryFieldLabel(f.label);
    const isTimeControl =
      f.control === "date" || f.control === "daterange";
    const isTimeLabel = isQueryTimeTypeLabel(label);
    if (isTimeControl || isTimeLabel) {
      if (!timeSeed) timeSeed = f;
      if (label) pushType(label);
      for (const o of f.options || []) pushType(String(o || ""));
      const sample = String(f.sample || "").trim();
      if (sample) pushType(sample);
      continue;
    }
    nonTime.push({
      ...f,
      label: label || f.label,
    });
  }

  if (!timeSeed && !typeOpts.length) return nonTime;

  const options =
    typeOpts.length > 0
      ? [
          ...typeOpts,
          ...DEFAULT_DATERANGE_TYPE_OPTIONS.filter((o) => !typeOpts.includes(o)),
        ]
      : [...DEFAULT_DATERANGE_TYPE_OPTIONS];
  const sampleRaw = String(timeSeed?.sample || "").trim();
  const sample =
    (sampleRaw && options.includes(sampleRaw) && sampleRaw) ||
    (typeOpts[0] && options.includes(typeOpts[0]) && typeOpts[0]) ||
    options[0] ||
    "";

  const timeField: BuilderQueryField = {
    id: timeSeed?.id || uid("f"),
    label: "时间",
    control: "daterange",
    options,
    required: Boolean(timeSeed?.required),
    sample,
  };

  // 4 列网格里 daterange 占 2 列：前两个普通项 + 时间 = 刚好一行（同手建）
  if (nonTime.length <= 2) return [...nonTime, timeField];
  return [...nonTime.slice(0, 2), timeField, ...nonTime.slice(2)];
}

/** 仅图片转原型 / 系统组件生成时调用：规范化查询字段，不要在打开已有原型时跑 */
export function applyQueryFieldCanonicalization(
  blocks: BuilderBlock[],
): BuilderBlock[] {
  return (Array.isArray(blocks) ? blocks : []).map((b) => {
    if (b.type !== "query") return b;
    return { ...b, fields: canonicalizeQueryFields(b.fields) };
  });
}

/** 字段预览示例：优先配置的 sample */
export function fieldPreviewSample(
  f: BuilderQueryField,
  fallback = "",
): string {
  const s = String(f.sample || "").trim();
  return s || fallback;
}

/** 字段标签 HTML（必填时红色 *） */
function renderFieldLabelHtml(f: BuilderQueryField): string {
  const star = f.required
    ? `<span class="pm-required" aria-hidden="true">*</span>`
    : "";
  return `<label>${star}${esc(f.label)}</label>`;
}

/** 下拉 HTML：有自定义枚举用自定义，否则占位 */
function renderSelectControlHtml(
  f: BuilderQueryField,
  emptyLabel = "请选择",
): string {
  const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
  const use = opts.length ? opts : ["选项1", "选项2"];
  const sample = String(f.sample || "").trim();
  const selected = sample && use.includes(sample) ? sample : "";
  return `<select><option value="">${esc(emptyLabel)}</option>${use
    .map((o) => {
      const sel = o === selected ? " selected" : "";
      return `<option value="${esc(o)}"${sel}>${esc(o)}</option>`;
    })
    .join("")}</select>`;
}

/** 单选 HTML：平铺选项，示例值匹配则勾选 */
function renderRadioControlHtml(f: BuilderQueryField): string {
  const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
  const use = opts.length ? opts : ["选项1", "选项2"];
  const sample = String(f.sample || "").trim();
  const checked =
    sample && use.includes(sample) ? sample : use[0] || "";
  const name = `pm-radio-${esc(f.id || "f")}`;
  return `<div class="pm-radio-group" role="radiogroup" aria-label="${esc(f.label)}">${use
    .map((o, i) => {
      const id = `${name}-${i}`;
      const isOn = o === checked;
      return `<label class="pm-radio-option" for="${id}"><input id="${id}" type="radio" name="${name}" value="${esc(o)}"${isOn ? " checked" : ""} /><span>${esc(o)}</span></label>`;
    })
    .join("")}</div>`;
}

/** 附件：上传图片的正方形占位（原型示意，不可真实上传） */
function renderAttachmentControlHtml(): string {
  return `<div class="pm-upload-square" data-pm-control="attachment" role="img" aria-label="上传图片" title="上传图片">
  <span class="pm-upload-plus" aria-hidden="true">+</span>
  <span class="pm-upload-hint">上传图片</span>
</div>`;
}

/**
 * 识别手建原型结构，供「根据原型生成 PRD」写入 Brief / 表单上下文
 */
export function describeScopePrototypeForPrd(input: {
  scopeTitle: string;
  surfaceKind?: "screen" | "modal" | "drawer" | string;
  blocks: BuilderBlock[];
  platform?: ScopePlatform | null;
}): string {
  const title = String(input.scopeTitle || "未命名").trim() || "未命名";
  const kind =
    input.surfaceKind === "modal"
      ? "弹窗"
      : input.surfaceKind === "drawer"
        ? "抽屉"
        : "页面";
  const platform: ScopePlatform =
    input.platform === "mobile" ? "mobile" : "web";
  const blocks = input.blocks || [];
  const lines: string[] = [
    `影响范围：${title}`,
    `形态：${kind}`,
    `端：${platform === "mobile" ? "移动端" : "Web端"}`,
  ];

  const menus = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "menu" }> => b.type === "menu",
  );
  if (menus.length) {
    if (platform === "mobile") {
      lines.push(
        `底部菜单：${menus.map((m) => m.title || "未命名").join("、")}`,
      );
    } else {
      lines.push("菜单：");
      const l1 = menus.filter((m) => m.menuLevel !== "2");
      const l2 = menus.filter((m) => m.menuLevel === "2");
      for (const p of l1) {
        lines.push(`- 一级：${p.title}`);
        for (const c of l2.filter((x) => x.parentMenuId === p.id)) {
          lines.push(`  - 二级：${c.title}`);
        }
      }
      for (const c of l2.filter(
        (x) => !l1.some((p) => p.id === x.parentMenuId),
      )) {
        lines.push(`- 二级（未挂父级）：${c.title}`);
      }
    }
  }

  const queries = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "query" }> => b.type === "query",
  );
  for (const q of queries) {
    const fields = q.fields
      .map((f) => describeFieldForPrd(f))
      .join("、");
    lines.push(`查询条件：${fields || "（未配置字段）"}`);
  }

  const actions = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "action" }> => b.type === "action",
  );
  if (actions.length) {
    lines.push(
      `操作项：${actions
        .map((a) => {
          const open = a.modalSurfaceId
            ? `（打开弹窗 ${a.modalSurfaceId}）`
            : "";
          return `${a.title}${open}`;
        })
        .join("、")}`,
    );
  }

  const tables = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "table" }> => b.type === "table",
  );
  for (const t of tables) {
    const cols = t.columns.map((c) => c.label).join("、");
    const ops = t.actions.length ? t.actions.join("、") : "无";
    const binds = Object.entries(t.actionModals || {})
      .map(([k, v]) => `${k}→弹窗${v}`)
      .join("；");
    lines.push(
      `列表「${t.title}」：列 ${cols || "无"}；行操作 ${ops}${
        binds ? `；弹窗绑定 ${binds}` : ""
      }`,
    );
  }

  const modals = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "modal" }> => b.type === "modal",
  );
  for (const m of modals) {
    const variant = m.modalVariant === "form" ? "表单弹窗" : "提示弹窗";
    const bind = m.bindActionKey ? `；由操作 ${m.bindActionKey} 打开` : "";
    if (m.modalVariant === "form") {
      const fields = (m.fields || [])
        .map((f) => describeFieldForPrd(f))
        .join("、");
      lines.push(
        `弹窗「${m.title}」：${variant}；字段 ${fields || "无"}${bind}`,
      );
    } else {
      const body = (m.bodyText || "").trim().slice(0, 80);
      lines.push(
        `弹窗「${m.title}」：${variant}；提示「${body || "（空）"}」${bind}`,
      );
    }
  }

  const details = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "detail" }> => b.type === "detail",
  );
  for (const d of details) {
    const ops = (d.actions || []).join("、") || "无";
    const bindKeys = detailActionKeys(d);
    const bind = bindKeys.length ? `；由操作 ${bindKeys.join("、")} 打开` : "";
    if (d.useSections && (d.sections || []).length) {
      const secText = (d.sections || [])
        .map((s) => {
          const fields = (s.fields || [])
            .map((f) => describeFieldForPrd(f))
            .join("、");
          const lists = (s.lists || [])
            .map((l) => {
              const cols = (l.columns || [])
                .map((c) => describeListColumnForPrd(c))
                .join("、");
              return `列表「${l.title}」列:${cols || "无"}；顶栏操作 ${(l.toolbarActions || ["新增"]).join("/") || "无"}；行内 ${(l.rowActions || ["编辑", "删除"]).join("/") || "无"}`;
            })
            .join("；");
          const body = [fields ? `字段 ${fields}` : "", lists]
            .filter(Boolean)
            .join("；");
          const blockOps = (s.actions || [])
            .map((a) => String(a).trim())
            .filter(Boolean)
            .join("/");
          return `【${s.title || "未命名块"}】${body || "空"}${
            blockOps ? `；块操作 ${blockOps}` : ""
          }`;
        })
        .join("；");
      lines.push(
        `表单「${d.title}」：${(d.interactType || "modal") === "page" ? "整页" : "弹窗"}；分块；一行 ${d.fieldsPerRow || 2} 列；${secText}；操作 ${ops}${bind}`,
      );
    } else {
      const fields = (d.fields || [])
        .map((f) => describeFieldForPrd(f))
        .join("、");
      const lists = (d.lists || [])
        .map((l) => {
          const cols = (l.columns || [])
            .map((c) => describeListColumnForPrd(c))
            .join("、");
          return `列表「${l.title}」列:${cols || "无"}；顶栏操作 ${(l.toolbarActions || ["新增"]).join("/") || "无"}；行内 ${(l.rowActions || ["编辑", "删除"]).join("/") || "无"}`;
        })
        .join("；");
      const blockOps = (d.blockActions || [])
        .map((a) => String(a).trim())
        .filter(Boolean)
        .join("/");
      lines.push(
        `表单「${d.title}」：${(d.interactType || "modal") === "page" ? "整页" : "弹窗"}；一行 ${d.fieldsPerRow || 2} 列；字段 ${fields || "无"}${lists ? `；${lists}` : ""}${blockOps ? `；块操作 ${blockOps}` : ""}；操作 ${ops}${bind}`,
      );
    }
  }

  if (blocks.some((b) => b.type === "back")) {
    lines.push("顶部导航：左侧返回");
  }
  const pageTitleBlock = blocks.find(
    (b): b is Extract<BuilderBlock, { type: "pageTitle" }> =>
      b.type === "pageTitle",
  );
  if (pageTitleBlock) {
    lines.push(`页面标题：${pageTitleBlock.title || "（空）"}`);
  }

  const shortcuts = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "shortcut" }> =>
      b.type === "shortcut",
  );
  for (const s of shortcuts) {
    const items = (s.items || [])
      .map((it) => {
        const badge = String(it.badge || "").trim();
        const link = String(it.linkPageTitle || "").trim();
        const base = badge ? `${it.label}(角标${badge})` : it.label;
        return link ? `${base}→${link}` : base;
      })
      .filter(Boolean)
      .join("、");
    lines.push(`快捷卡片「${s.title || "未命名"}」：${items || "无入口"}`);
  }

  const cardLists = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "cardList" }> =>
      b.type === "cardList",
  );
  for (const c of cardLists) {
    const fields = (c.fields || [])
      .map((f) => (f.highlight ? `${f.label}(高亮)` : f.label))
      .filter(Boolean)
      .join("、");
    const ops = (c.actions || []).filter(Boolean).join("/") || "无";
    lines.push(
      `卡片列表「${c.title || "未命名"}」：字段 ${fields || "无"}；时间 ${c.timeSample || "无"}；操作 ${ops}`,
    );
  }

  if (
    !menus.length &&
    !queries.length &&
    !actions.length &&
    !tables.length &&
    !modals.length &&
    !details.length &&
    !blocks.some((b) => b.type === "back") &&
    !pageTitleBlock &&
    !shortcuts.length &&
    !cardLists.length
  ) {
    lines.push("（当前页尚未识别到菜单/查询/操作/列表/弹窗/详情组件）");
  }

  return lines.join("\n");
}

/** 当前页已有的一级菜单（供二级菜单选择父级） */
export function listParentMenuOptions(
  blocks: BuilderBlock[],
  /** 编辑时排除自身，避免把自己设成父级 */
  excludeId?: string,
): ParentMenuOption[] {
  return blocks
    .filter(
      (b): b is Extract<BuilderBlock, { type: "menu" }> =>
        b.type === "menu" &&
        String(b.menuLevel) !== "2" &&
        (!excludeId || b.id !== excludeId),
    )
    .map((b) => ({ id: b.id, label: b.title || "未命名菜单" }));
}

/**
 * 移动端菜单一律拍平为底栏项（无一级/二级）
 */
export function flattenMenusForMobile(blocks: BuilderBlock[]): BuilderBlock[] {
  return blocks.map((b) =>
    b.type === "menu"
      ? { ...b, menuLevel: "1" as const, parentMenuId: null }
      : b,
  );
}

/**
 * 从原型 HTML 解析菜单区块：
 * - Web：侧栏 is-l1 / is-l2
 * - 移动端：底栏 pm-tab-item
 */
export function extractMenuBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "menu" }>
> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const out: Array<Extract<BuilderBlock, { type: "menu" }>> = [];
  const seen = new Set<string>();

  // 移动端底栏：扁平菜单
  const tabRe =
    /<(?:span|div)\b([^>]*\bpm-tab-item\b[^>]*\bdata-pm-block-type=["']menu["'][^>]*)>([\s\S]*?)<\/(?:span|div)>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tabRe.exec(src))) {
    const attrs = tm[1] || "";
    const id = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1];
    if (!id || seen.has(id)) continue;
    const title = String(tm[2] || "")
      .replace(/<[^>]+>/g, "")
      .trim();
    seen.add(id);
    out.push({
      id,
      type: "menu",
      title: title || "菜单",
      menuLevel: "1",
      parentMenuId: null,
    });
  }
  if (out.length) return out;

  // Web 侧栏：逐个 menu 节点；二级在后续再根据邻近一级补 parent
  const itemRe =
    /<div\b([^>]*\bdata-pm-block-type=["']menu["'][^>]*)>([\s\S]*?)<\/div>/gi;
  type Hit = {
    id: string;
    title: string;
    level: "1" | "2";
    index: number;
  };
  const hits: Hit[] = [];
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(src))) {
    const attrs = m[1] || "";
    const id = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1];
    if (!id || seen.has(id)) continue;
    const level: "1" | "2" = /\bis-l2\b/i.test(attrs) ? "2" : "1";
    // 仅认带 is-l1 / is-l2 的项，避免误伤
    if (!/\bis-l1\b/i.test(attrs) && !/\bis-l2\b/i.test(attrs)) continue;
    const title = String(m[2] || "")
      .replace(/<[^>]+>/g, "")
      .trim();
    seen.add(id);
    hits.push({ id, title: title || "菜单", level, index: m.index });
  }

  // 每个二级挂到它前面最近的一个一级
  let lastL1: string | null = null;
  for (const h of hits) {
    if (h.level === "1") {
      lastL1 = h.id;
      out.push({
        id: h.id,
        type: "menu",
        title: h.title,
        menuLevel: "1",
        parentMenuId: null,
      });
    } else {
      out.push({
        id: h.id,
        type: "menu",
        title: h.title,
        menuLevel: "2",
        parentMenuId: lastL1,
      });
    }
  }
  return out;
}

/** 草稿缺菜单时，用原型 HTML 补齐（不覆盖已有同 id） */
export function mergeMenuBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  const fromHtml = extractMenuBlocksFromHtml(html);
  if (!fromHtml.length) return blocks;
  const have = new Set(
    blocks.filter((b) => b.type === "menu").map((b) => b.id),
  );
  const missing = fromHtml.filter((m) => !have.has(m.id));
  if (!missing.length) return blocks;
  return sortBlocksForScreen([...blocks, ...missing]);
}

/** 从顶栏解析「返回」组件 */
export function extractBackBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "back" }>
> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const out: Array<Extract<BuilderBlock, { type: "back" }>> = [];
  const seen = new Set<string>();
  const re =
    /<span\b([^>]*\bdata-pm-block-type=["']back["'][^>]*)>([\s\S]*?)<\/span>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const attrs = m[1] || "";
    const id = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1];
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const title =
      attrs.match(/\b(?:aria-label|title)=["']([^"']+)["']/i)?.[1] || "返回";
    out.push({ id, type: "back", title: String(title) });
  }
  return out;
}

export function mergeBackBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  if (blocks.some((b) => b.type === "back")) return blocks;
  const fromHtml = extractBackBlocksFromHtml(html);
  if (!fromHtml.length) return blocks;
  // 顶栏只保留一个返回
  return sortBlocksForScreen([...blocks, fromHtml[0]]);
}

/** 从顶栏解析「页面标题」组件 */
export function extractPageTitleBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "pageTitle" }>
> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const out: Array<Extract<BuilderBlock, { type: "pageTitle" }>> = [];
  const seen = new Set<string>();
  const re =
    /<span\b([^>]*\bdata-pm-block-type=["']pageTitle["'][^>]*)>([\s\S]*?)<\/span>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const attrs = m[1] || "";
    const id = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1];
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const title = String(m[2] || "")
      .replace(/<[^>]+>/g, "")
      .trim();
    out.push({ id, type: "pageTitle", title: title || "页面标题" });
  }
  return out;
}

export function mergePageTitleBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  if (blocks.some((b) => b.type === "pageTitle")) return blocks;
  const fromHtml = extractPageTitleBlocksFromHtml(html);
  if (!fromHtml.length) return blocks;
  return sortBlocksForScreen([...blocks, fromHtml[0]]);
}

/**
 * 从原型 HTML 解析单独操作按钮（绑定草稿丢失时仍能绑弹窗）
 */
export function extractActionBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "action" }>
> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const out: Array<Extract<BuilderBlock, { type: "action" }>> = [];
  const seen = new Set<string>();
  const hasQuery = /\bdata-pm-block-type=["']query["']/i.test(src);
  const re =
    /<button\b([^>]*\bdata-pm-block-type=["']action["'][^>]*)>([\s\S]*?)<\/button>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const attrs = m[1] || "";
    const id = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1];
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const title = String(m[2] || "")
      .replace(/<[^>]+>/g, "")
      .replace(/^[＋+]\s*/, "")
      .trim();
    // 查询组件自带查询/重置：勿把同名工具栏按钮再解析成操作项（会触发回填死循环）
    if (hasQuery && /^(查询|重置|搜索)$/.test(title)) continue;
    const style = /\bbtn-primary\b/i.test(attrs) ? "primary" : "default";
    const modalSurfaceId = extractBoundSurfaceIdFromAttrs(attrs);
    out.push({
      id,
      type: "action",
      title: title || "操作",
      style,
      modalSurfaceId,
    });
  }
  return out;
}

/**
 * 从原型 HTML 去掉与查询组件重复的「查询/重置/搜索」操作按钮，
 * 避免回填绑定 ↔ 页面按钮互相喂养导致疯狂保存、界面闪烁。
 */
export function stripRedundantQueryActionButtonsFromHtml(html: string): string {
  let s = String(html || "");
  if (!s.trim()) return s;
  if (!/\bdata-pm-block-type=["']query["']/i.test(s)) return s;
  return s.replace(
    /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>\s*(?:查询|重置|搜索)\s*<\/button>/gi,
    "",
  );
}

/** 从按钮 attrs/onclick 解析绑定表面 id（整页表单 / 弹窗） */
export function extractBoundSurfaceIdFromAttrs(
  attrs: string,
): string | null {
  const src = String(attrs || "");
  if (!src.trim()) return null;
  return (
    src.match(/pmOpenBoundSurface\(\s*['"]([^'"]+)['"]\s*\)/i)?.[1] ||
    src.match(/openPmSurface\(\s*['"]([^'"]+)['"]\s*\)/i)?.[1] ||
    src.match(/openModal\(\s*['"]([^'"]+)['"]\s*\)/i)?.[1] ||
    src.match(/switchScreen\(\s*['"]([^'"]+)['"]\s*\)/i)?.[1] ||
    null
  );
}

function stripHtmlText(html: string): string {
  return String(html || "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 还原 HTML 属性里的转义（data-tip / data-pm-col-help） */
function unescapeHtmlAttr(s: string): string {
  return String(s || "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** 从表头单元格解析列名、必填与问号提示 */
function parseColumnLabelAndHelp(
  thAttrs: string,
  thInner: string,
): {
  label: string;
  required?: boolean;
  helpTip?: boolean;
  helpText?: string;
} {
  const attrs = String(thAttrs || "");
  const inner = String(thInner || "");
  const required =
    /\bdata-pm-col-required=["'](?:1|true)["']/i.test(attrs) ||
    /\bpm-required\b/i.test(inner);
  const helpAttr = attrs.match(/\bdata-pm-col-help=["']([^"']*)["']/i)?.[1];
  const helpSpan =
    inner.match(
      /<span\b[^>]*\bpm-col-help\b[^>]*\bdata-tip=["']([^"']*)["'][^>]*>/i,
    )?.[1] ||
    inner.match(
      /<span\b[^>]*\bdata-tip=["']([^"']*)["'][^>]*\bpm-col-help\b[^>]*>/i,
    )?.[1];
  const helpText = unescapeHtmlAttr(helpAttr || helpSpan || "").trim();
  const labelSpan = inner.match(
    /<span\b[^>]*\bpm-col-label-text\b[^>]*>([\s\S]*?)<\/span>/i,
  )?.[1];
  const label = stripHtmlText(labelSpan ?? inner)
    .replace(/^\*\s*/, "")
    .replace(/\s*\?\s*$/, "")
    .trim();
  const out: {
    label: string;
    required?: boolean;
    helpTip?: boolean;
    helpText?: string;
  } = { label: label || "列" };
  if (required) out.required = true;
  if (helpText) {
    out.helpTip = true;
    out.helpText = helpText;
  }
  return out;
}

function classTokensOfOpenTag(openTag: string): string[] {
  const cls = String(openTag || "").match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1] || "";
  return cls.split(/\s+/).filter(Boolean);
}

function openTagHasClass(openTag: string, name: string): boolean {
  return classTokensOfOpenTag(openTag).includes(name);
}

function parseDetailItemsFromHtml(body: string): BuilderQueryField[] {
  const src = String(body || "");
  const out: BuilderQueryField[] = [];
  // 系统：pm-detail-item；AI 自由表单：form-item
  const itemRe = /<div\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(src))) {
    const open = m[0];
    const isSystem = openTagHasClass(open, "pm-detail-item");
    const isAiForm =
      openTagHasClass(open, "form-item") ||
      openTagHasClass(open, "modal-form-item");
    if (!isSystem && !isAiForm) continue;
    const range = findBalancedElementAt(src, "div", m.index);
    if (!range) continue;
    const item = src.slice(range.start, range.end);
    let controlRaw =
      item.match(/\bdata-pm-control=["']([^"']+)["']/i)?.[1] || "";
    if (!controlRaw) {
      if (/<select\b/i.test(item)) controlRaw = "select";
      else if (/type=["']date["']/i.test(item)) controlRaw = "date";
      else if (/\breadonly\b|\bdisabled\b/i.test(item)) controlRaw = "disabled";
      else controlRaw = "input";
    }
    const allowed = [
      "input",
      "select",
      "disabled",
      "date",
      "daterange",
      "radio",
      "attachment",
    ] as const;
    const control = (
      allowed.includes(controlRaw as (typeof allowed)[number])
        ? controlRaw
        : "input"
    ) as BuilderQueryField["control"];
    const label = stripHtmlText(
      item.match(/<label\b[^>]*>([\s\S]*?)<\/label>/i)?.[1] || "",
    )
      .replace(/^\*\s*/, "")
      .replace(/\*$/, "")
      .trim();
    if (!label) {
      itemRe.lastIndex = range.end;
      continue;
    }
    const required =
      /\bpm-required\b/i.test(item) ||
      /\breq\b/i.test(item) ||
      /\*/.test(
        item.match(/<label\b[^>]*>([\s\S]*?)<\/label>/i)?.[1] || "",
      );
    const options = [
      ...item.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi),
    ]
      .map((x) => stripHtmlText(x[1]))
      .filter((t) => t && t !== "请选择" && !/^请选择/.test(t));
    const sample =
      item.match(/<input\b[^>]*\bvalue=["']([^"']*)["']/i)?.[1] ||
      item.match(
        /<option\b[^>]*\bselected\b[^>]*>([\s\S]*?)<\/option>/i,
      )?.[1] ||
      "";
    out.push({
      id: uid("f"),
      label,
      control,
      required,
      options: control === "select" || control === "radio" ? options : undefined,
      sample: stripHtmlText(sample),
    });
    itemRe.lastIndex = range.end;
  }
  return out;
}

/**
 * 是否详情内嵌列表根节点。
 * 不能用 `\bpm-detail-list\b`：JS 里 `-` 也算词界，会误匹配
 * `pm-detail-list-toolbar` / `pm-detail-list-toolbar-actions`，
 * 每次编辑回填都会凭空多出「名称/状态」列表。
 */
function isDetailListRootOpenTag(openTag: string): boolean {
  const tag = String(openTag || "");
  if (/\bdata-pm-detail-list\s*=/i.test(tag)) return true;
  // 系统列表根；AI 表单里常见裸 pm-table-scroll 包表格；移动端 WeUI 为 pm-mp-form-list
  return (
    openTagHasClass(tag, "pm-detail-list") ||
    openTagHasClass(tag, "pm-mp-form-list") ||
    openTagHasClass(tag, "pm-table-scroll")
  );
}

/** 表头「操作」是渲染出来的行内操作列，不应再当数据列回填（否则会越存越多） */
function detailListHeadersToColumns(
  headers: Array<{
    label: string;
    required?: boolean;
    helpTip?: boolean;
    helpText?: string;
  }>,
): BuilderTableColumn[] {
  const labels = headers
    .map((h) => ({
      label: String(h.label || "").trim(),
      required: Boolean(h.required),
      helpTip: Boolean(h.helpTip),
      helpText: String(h.helpText || "").trim(),
    }))
    .filter((h) => h.label && h.label !== "操作");
  if (!labels.length) {
    return [
      { id: uid("c"), label: "名称", mode: "input" as const },
      { id: uid("c"), label: "状态", mode: "readonly" as const },
    ];
  }
  return labels.map((h) => ({
    id: uid("c"),
    label: h.label || "列",
    mode: "readonly" as const,
    ...(h.required ? { required: true } : {}),
    ...(h.helpTip && h.helpText
      ? { helpTip: true, helpText: h.helpText }
      : {}),
  }));
}

/** 移动端 WeUI 表单列表：无 table，从首行 label / data-pm-list-col 回填列 */
function parseWeuiDetailListFromHtml(
  listHtml: string,
): BuilderDetailEmbeddedList | null {
  const src = String(listHtml || "");
  if (!/\bpm-mp-form-list\b/i.test(src) && !/\bdata-pm-detail-list\s*=/i.test(src)) {
    return null;
  }
  // 已是 Web 表格列表则走 table 路径
  if (/<table\b[^>]*>[\s\S]*?<thead\b/i.test(src)) return null;

  const firstItem =
    src.match(
      /<div\b[^>]*\bpm-mp-form-list-item\b[^>]*>([\s\S]*?)<\/div>/i,
    )?.[1] || "";
  const labelRows = [
    ...firstItem.matchAll(
      /<div\b([^>]*\bdata-pm-list-col=["']([^"']+)["'][^>]*)>[\s\S]*?<span\b[^>]*\bpm-mp-form-label\b[^>]*>([\s\S]*?)<\/span>/gi,
    ),
  ];
  const columns: BuilderTableColumn[] = [];
  const seen = new Set<string>();
  for (const m of labelRows) {
    const modeRaw = String(m[2] || "readonly").toLowerCase();
    const mode =
      modeRaw === "input"
        ? ("input" as const)
        : modeRaw === "select"
          ? ("select" as const)
          : modeRaw === "pick"
            ? ("pick" as const)
            : ("readonly" as const);
    const rowAttrs = String(m[1] || "");
    const labelHtml = String(m[3] || "");
    const helpText = unescapeHtmlAttr(
      rowAttrs.match(/\bdata-pm-col-help=["']([^"']*)["']/i)?.[1] ||
        labelHtml.match(/\bdata-tip=["']([^"']*)["']/i)?.[1] ||
        "",
    ).trim();
    const required =
      /\bdata-pm-col-required=["'](?:1|true)["']/i.test(rowAttrs) ||
      /\bpm-required\b/i.test(labelHtml);
    const label = stripHtmlText(labelHtml)
      .replace(/[：:]\s*$/, "")
      .replace(/^\*\s*/, "")
      .replace(/\s*\?\s*$/, "")
      .trim();
    if (!label || label === "操作" || seen.has(label)) continue;
    seen.add(label);
    columns.push({
      id: uid("c"),
      label,
      mode,
      ...(required ? { required: true } : {}),
      ...(helpText ? { helpTip: true, helpText } : {}),
    });
  }
  // 兜底：无 data-pm-list-col 时只抽 label 文案
  if (!columns.length) {
    for (const m of firstItem.matchAll(
      /<span\b[^>]*\bpm-mp-form-label\b[^>]*>([\s\S]*?)<\/span>/gi,
    )) {
      const label = stripHtmlText(m[1] || "")
        .replace(/[：:]\s*$/, "")
        .replace(/^\*\s*/, "")
        .trim();
      if (!label || label === "操作" || seen.has(label)) continue;
      seen.add(label);
      columns.push({ id: uid("c"), label, mode: "readonly" });
    }
  }
  if (!columns.length) return null;

  const title =
    stripHtmlText(
      src.match(
        /<div\b[^>]*\bpm-mp-form-list-hd\b[^>]*>[\s\S]*?<span\b[^>]*>([\s\S]*?)<\/span>/i,
      )?.[1] || "",
    ) || "列表信息";
  const toolbarChunk = src.match(
    /pm-mp-form-list-hd[\s\S]*?<\/div>/i,
  )?.[0];
  const toolbarActions = toolbarChunk
    ? [...toolbarChunk.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
        .map((b) => stripHtmlText(b[1]))
        .filter(Boolean)
    : [];
  const opsChunk = firstItem.match(
    /pm-mp-form-row-actions[\s\S]*?<\/div>/i,
  )?.[0];
  const rowActions = opsChunk
    ? [...opsChunk.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
        .map((b) => stripHtmlText(b[1]))
        .filter(Boolean)
    : [];

  return {
    id: uid("dl"),
    title,
    columns,
    toolbarActions,
    rowActions,
  };
}

function parseDetailListsFromHtml(body: string): BuilderDetailEmbeddedList[] {
  const src = String(body || "");
  const out: BuilderDetailEmbeddedList[] = [];
  const listRe = /<div\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = listRe.exec(src))) {
    if (!isDetailListRootOpenTag(m[0])) continue;
    const range = findBalancedElementAt(src, "div", m.index);
    if (!range) continue;
    const listHtml = src.slice(range.start, range.end);
    // pm-table-scroll 内若又包了 pm-detail-list，只认外层 detail-list，避免双份
    if (
      openTagHasClass(m[0], "pm-table-scroll") &&
      /data-pm-detail-list\s*=|class=["'][^"']*\bpm-detail-list(?:\s|["'])/i.test(
        listHtml.slice(m[0].length),
      )
    ) {
      listRe.lastIndex = range.end;
      continue;
    }
    // 移动端 WeUI：无 table，按卡片行回填
    const weui = parseWeuiDetailListFromHtml(listHtml);
    if (weui) {
      out.push(weui);
      listRe.lastIndex = range.end;
      continue;
    }
    // 只认带表头的真实列表；空壳 / 误嵌套节点跳过
    const tableHead = listHtml.match(
      /<table\b[^>]*>[\s\S]*?<thead\b[^>]*>([\s\S]*?)<\/thead>/i,
    )?.[1];
    if (!tableHead) {
      listRe.lastIndex = range.end;
      continue;
    }
    const headers = [
      ...tableHead.matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi),
    ].map((x) => parseColumnLabelAndHelp(x[1] || "", x[2] || ""));
    const columns = detailListHeadersToColumns(headers);
    // Web 渲染会在单元格写 data-pm-list-col=input|select|pick|readonly，回填时保留列类型
    const firstDataRow =
      listHtml.match(
        /<tbody\b[^>]*>[\s\S]*?<tr\b[^>]*>([\s\S]*?)<\/tr>/i,
      )?.[1] || "";
    const dataCells = [
      ...firstDataRow.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi),
    ];
    for (let i = 0; i < columns.length; i++) {
      const cell = dataCells[i];
      if (!cell) break;
      const modeRaw = String(
        cell[1].match(/\bdata-pm-list-col=["']([^"']+)["']/i)?.[1] || "",
      ).toLowerCase();
      const mode =
        modeRaw === "input"
          ? ("input" as const)
          : modeRaw === "select"
            ? ("select" as const)
            : modeRaw === "pick"
              ? ("pick" as const)
              : modeRaw === "readonly"
                ? ("readonly" as const)
                : null;
      if (mode) columns[i] = { ...columns[i]!, mode };
      if (mode === "select") {
        const opts = [
          ...cell[2].matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi),
        ]
          .map((o) => stripHtmlText(o[1]))
          .filter(Boolean);
        if (opts.length) {
          columns[i] = { ...columns[i]!, options: opts };
        }
      }
    }
    const listTitle =
      stripHtmlText(
        listHtml.match(
          /<span\b[^>]*\bpm-detail-list-title\b[^>]*>([\s\S]*?)<\/span>/i,
        )?.[1] || "",
      ) || "列表信息";
    const toolbarChunk = listHtml.match(
      /pm-detail-list-toolbar-actions[\s\S]*?<\/div>/i,
    )?.[0];
    const toolbar = toolbarChunk
      ? [...toolbarChunk.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
          .map((b) => stripHtmlText(b[1]))
          .filter(Boolean)
      : [];
    // 行内操作：只认首行「操作」列里的按钮；没有就保持空数组。
    // 禁止默认回填「编辑/删除」「新增」——否则用户删掉保存后再打开/规范化会被加回来。
    const lastTd =
      [...firstDataRow.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].pop()?.[1] ||
      "";
    const hasOpsHeader = headers.some(
      (h) => String(h.label || "").trim() === "操作",
    );
    const opsCellHtml = hasOpsHeader ? lastTd : "";
    const lastRowBtns = [
      ...opsCellHtml.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi),
    ]
      .map((b) => stripHtmlText(b[1]))
      .filter(Boolean);
    const rowActions = lastRowBtns.filter((t) => !toolbar.includes(t));
    out.push({
      id: uid("dl"),
      title: listTitle,
      columns,
      toolbarActions: toolbar,
      rowActions,
    });
    // 跳过已解析的整块，避免在内部再扫到子 div
    listRe.lastIndex = range.end;
  }
  return out;
}

/** 分块根：勿把 pm-detail-section-ft / section-title 当成分块 */
function isDetailSectionRootOpenTag(openTag: string): boolean {
  const tag = String(openTag || "");
  if (/\bdata-pm-detail-section\s*=/i.test(tag)) return true;
  const cls = tag.match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1] || "";
  return cls.split(/\s+/).some((c) => c === "pm-detail-section");
}

function isDefaultStubDetailList(cols: BuilderTableColumn[]): boolean {
  if (cols.length !== 2) return false;
  const labels = cols.map((c) => String(c.label || "").trim());
  return labels[0] === "名称" && labels[1] === "状态";
}

/** 回填结果是否是「空壳默认表单」（不应覆盖页面上已有的丰富内容） */
function isDetailExtractStub(
  block: Extract<BuilderBlock, { type: "detail" }>,
): boolean {
  const sections = block.sections || [];
  const lists = block.lists || [];
  const fields = block.fields || [];
  if (sections.length) {
    const fieldCount = sections.reduce(
      (n, s) => n + (s.fields || []).length + (s.lists || []).length,
      0,
    );
    return fieldCount === 0;
  }
  if (lists.length) return false;
  if (fields.length === 1 && fields[0]?.label === "名称") return true;
  return fields.length === 0;
}

function detailListRichness(lists: BuilderDetailEmbeddedList[] | undefined): number {
  return (lists || []).reduce((n, l) => {
    const cols = l.columns || [];
    const colScore = cols.reduce(
      (s, c) =>
        s +
        1 +
        (c.required ? 2 : 0) +
        (c.helpTip && String(c.helpText || "").trim() ? 1 : 0) +
        (c.mode && c.mode !== "readonly" ? 1 : 0) +
        ((c.options || []).length ? 1 : 0),
      0,
    );
    return (
      n +
      1 +
      colScore +
      (l.toolbarActions || []).length +
      (l.rowActions || []).length
    );
  }, 0);
}

/** 合并列元数据：必填 / 问号提示 / 类型 任一侧有则保留，避免回填冲掉 */
function mergeDetailListColumns(
  primary: BuilderTableColumn[] | undefined,
  secondary: BuilderTableColumn[] | undefined,
): BuilderTableColumn[] {
  const a = Array.isArray(primary) ? primary : [];
  const b = Array.isArray(secondary) ? secondary : [];
  if (!a.length) return b;
  if (!b.length) return a;
  return a.map((fc, i) => {
    const oc =
      b.find(
        (x) =>
          String(x.label || "").trim() === String(fc.label || "").trim(),
      ) || b[i];
    if (!oc) return fc;
    const helpText =
      String(fc.helpText || "").trim() || String(oc.helpText || "").trim();
    const helpTip = Boolean(fc.helpTip || oc.helpTip) && Boolean(helpText);
    return {
      ...oc,
      ...fc,
      id: fc.id || oc.id,
      label: String(fc.label || oc.label || "").trim() || "列",
      mode: fc.mode || oc.mode,
      required: Boolean(fc.required || oc.required),
      sample:
        String(fc.sample || "").trim() || String(oc.sample || "").trim() || "",
      options:
        fc.mode === "select" || oc.mode === "select"
          ? (fc.options || []).length
            ? fc.options
            : oc.options
          : undefined,
      helpTip,
      helpText: helpTip ? helpText : "",
    };
  });
}

function mergeDetailEmbeddedLists(
  primary: BuilderDetailEmbeddedList[] | undefined,
  secondary: BuilderDetailEmbeddedList[] | undefined,
): BuilderDetailEmbeddedList[] {
  const a = Array.isArray(primary) ? primary : [];
  const b = Array.isArray(secondary) ? secondary : [];
  if (!a.length) return b;
  if (!b.length) return a;
  return a.map((fl, i) => {
    const ol =
      b.find(
        (x) =>
          String(x.title || "").trim() === String(fl.title || "").trim(),
      ) || b[i];
    if (!ol) return fl;
    return {
      ...ol,
      ...fl,
      id: fl.id || ol.id,
      columns: mergeDetailListColumns(fl.columns, ol.columns),
      toolbarActions: (fl.toolbarActions || []).length
        ? fl.toolbarActions
        : ol.toolbarActions,
      rowActions: (fl.rowActions || []).length
        ? fl.rowActions
        : ol.rowActions,
    };
  });
}

/**
 * HTML 回填的分块若缺列表/字段，保留绑定里更完整的那份。
 * 典型：Web 表单刚保存后某次解析失败，不能把「商品明细」列表盖成空。
 */
function preferRicherDetailSections(
  from: BuilderDetailSection[] | undefined,
  old: BuilderDetailSection[] | undefined,
): BuilderDetailSection[] {
  const next = Array.isArray(from) ? from : [];
  const prev = Array.isArray(old) ? old : [];
  if (!next.length) return prev;
  if (!prev.length) return next;

  const usedOld = new Set<number>();
  const merged = next.map((fs) => {
    const title = String(fs.title || "").trim();
    let oi = prev.findIndex(
      (p, idx) => !usedOld.has(idx) && String(p.title || "").trim() === title,
    );
    if (oi < 0) {
      oi = prev.findIndex((_p, idx) => !usedOld.has(idx));
    }
    if (oi < 0) return fs;
    usedOld.add(oi);
    const os = prev[oi]!;
    const fromLists = fs.lists || [];
    const oldLists = os.lists || [];
    const fromFields = fs.fields || [];
    const oldFields = os.fields || [];
    return {
      ...fs,
      id: os.id || fs.id,
      fields: fromFields.length ? fromFields : oldFields,
      // 解析结果没有列表、或明显更瘦时，保留绑定里的列表（含 input/select 列类型）
      lists:
        detailListRichness(fromLists) >= detailListRichness(oldLists) &&
        (fromLists.length > 0 || oldLists.length === 0)
          ? mergeDetailEmbeddedLists(fromLists, oldLists)
          : mergeDetailEmbeddedLists(oldLists, fromLists),
      actions: (fs.actions || []).length ? fs.actions : os.actions,
      actionModals: {
        ...(os.actionModals || {}),
        ...(fs.actionModals || {}),
      },
      headerActions: (fs.headerActions || []).length
        ? fs.headerActions
        : os.headerActions,
    };
  });

  // 绑定里多出来的分块（例如列表块被 HTML 解析跳过）补回去
  for (let i = 0; i < prev.length; i++) {
    if (usedOld.has(i)) continue;
    const leftover = prev[i]!;
    if (
      (leftover.lists || []).length > 0 ||
      (leftover.fields || []).length > 0
    ) {
      merged.push(leftover);
    }
  }
  return merged;
}

function preferRicherDetailLists(
  from: BuilderDetailEmbeddedList[] | undefined,
  old: BuilderDetailEmbeddedList[] | undefined,
): BuilderDetailEmbeddedList[] {
  const a = Array.isArray(from) ? from : [];
  const b = Array.isArray(old) ? old : [];
  if (detailListRichness(a) >= detailListRichness(b) && (a.length || !b.length)) {
    return mergeDetailEmbeddedLists(a, b);
  }
  return mergeDetailEmbeddedLists(b, a);
}

/** 清洗误解析堆积的空壳列表（无有效列或纯默认「名称/状态」重复） */
export function sanitizeDetailBlock(
  block: Extract<BuilderBlock, { type: "detail" }>,
): Extract<BuilderBlock, { type: "detail" }> {
  const cleanLists = (
    lists: BuilderDetailEmbeddedList[] | undefined,
  ): BuilderDetailEmbeddedList[] => {
    const src = Array.isArray(lists) ? lists : [];
    const normalized: BuilderDetailEmbeddedList[] = [];
    const seen = new Set<string>();
    for (const raw of src) {
      const cols = (raw.columns || [])
        .map((c) => ({
          ...c,
          label: String(c.label || "").trim(),
        }))
        .filter((c) => c.label && c.label !== "操作");
      if (!cols.length) continue;
      const key = [
        cols.map((c) => `${c.label}:${c.mode || "readonly"}`).join("|"),
        (raw.toolbarActions || []).join("/"),
        (raw.rowActions || []).join("/"),
      ].join("::");
      if (seen.has(key)) continue;
      seen.add(key);
      normalized.push({
        ...raw,
        columns: cols,
        toolbarActions: (raw.toolbarActions || []).filter(Boolean),
        rowActions: (raw.rowActions || []).filter(Boolean),
      });
    }
    // 同块里已有真实列表时，丢掉误解析产生的默认「名称/状态」空壳
    const hasReal = normalized.some((l) => !isDefaultStubDetailList(l.columns));
    const out = hasReal
      ? normalized.filter((l) => !isDefaultStubDetailList(l.columns))
      : normalized;
    return out;
  };

  const useSections =
    Boolean(block.useSections) && (block.sections || []).length > 0;
  if (useSections) {
    const sections = (block.sections || []).map((s) => ({
      ...s,
      fields: s.fields || [],
      lists: cleanLists(s.lists),
    }));
    return {
      ...block,
      useSections: true,
      sections,
      // 分块模式下顶层 lists 不应再参与渲染；清掉历史误累积
      lists: [],
      fields: block.fields || [],
    };
  }
  return {
    ...block,
    lists: cleanLists(block.lists),
  };
}

/**
 * 从原型 HTML 回填表单/详情组件（含底栏操作文字）。
 * 绑定丢失时也能右键编辑「更多」打开的嵌入表单。
 */
export function extractDetailBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "detail" }>
> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const nodes = extractPmBlockDivs(src, "detail");
  const out: Array<Extract<BuilderBlock, { type: "detail" }>> = [];
  for (const node of nodes) {
    const body = node.body || "";
    const attrs = node.attrs || "";
    const isPage =
      /\bpm-form-page\b/i.test(attrs) ||
      /\bpm-form-page\b/i.test(body) ||
      /data-pm-interact=["']page["']/i.test(attrs);
    const title =
      stripHtmlText(
        body.match(
          /<div\b[^>]*\bpm-form-page-head\b[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/i,
        )?.[1] ||
          body.match(
            /<div\b[^>]*\bmodal-header\b[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/i,
          )?.[1] ||
          "",
      ) || "表单";
    const footerMatch =
      body.match(
        /<div\b[^>]*\bpm-form-page-footer\b[^>]*>([\s\S]*?)<\/div>/i,
      ) ||
      body.match(/<div\b[^>]*\bmodal-footer\b[^>]*>([\s\S]*?)<\/div>/i);
    const actions = footerMatch
      ? [...footerMatch[1].matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
          .map((x) => stripHtmlText(x[1]))
          .filter(Boolean)
      : [];
    const sections: BuilderDetailSection[] = [];
    const secRe = /<div\b[^>]*>/gi;
    let sm: RegExpExecArray | null;
    while ((sm = secRe.exec(body))) {
      if (!isDetailSectionRootOpenTag(sm[0])) continue;
      const range = findBalancedElementAt(body, "div", sm.index);
      if (!range) continue;
      const secHtml = body.slice(range.start, range.end);
      const secTitle =
        stripHtmlText(
          secHtml.match(
            /<h4\b[^>]*\bpm-detail-section-title\b[^>]*>([\s\S]*?)<\/h4>/i,
          )?.[1] ||
            secHtml.match(/<h4\b[^>]*>([\s\S]*?)<\/h4>/i)?.[1] ||
            "",
        ) || "信息块";
      const fields = parseDetailItemsFromHtml(secHtml);
      const lists = parseDetailListsFromHtml(secHtml);
      const headerActions = [
        ...secHtml.matchAll(
          /<button\b[^>]*\bpm-mp-form-outline-btn\b[^>]*>([\s\S]*?)<\/button>/gi,
        ),
      ]
        .map((x) => stripHtmlText(x[1]))
        .filter(Boolean);
      const secFt = secHtml.match(
        /<div\b[^>]*\bpm-detail-section-ft\b[^>]*>([\s\S]*?)<\/div>/i,
      )?.[1];
      const secActions = secFt
        ? [...secFt.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
            .map((x) => stripHtmlText(x[1]))
            .filter(Boolean)
        : [];
      if (!fields.length && !lists.length) continue;
      sections.push({
        id: uid("sec"),
        title: secTitle,
        fields,
        lists,
        headerActions,
        actions: secActions,
        actionModals: {},
      });
      secRe.lastIndex = range.end;
    }
    const flatFields = sections.length ? [] : parseDetailItemsFromHtml(body);
    const flatLists = sections.length ? [] : parseDetailListsFromHtml(body);
    out.push(
      sanitizeDetailBlock({
        id: node.id,
        type: "detail",
        title,
        fieldsPerRow: 3,
        interactType: isPage ? "page" : "modal",
        useSections: sections.length > 0,
        fields: flatFields.length
          ? flatFields
          : [{ id: uid("f"), label: "名称", control: "input" }],
        lists: flatLists,
        sections,
        blockActions: [],
        blockActionModals: {},
        actions: actions.length ? actions : isPage ? ["关闭"] : ["返回"],
        surfaceId: null,
      }),
    );
  }
  return out;
}

/** 把 HTML 里的表单组件合并进绑定（按 id；底栏操作等以页面为准） */
export function mergeDetailBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  const fromHtml = extractDetailBlocksFromHtml(html);
  if (!fromHtml.length) return blocks;
  const list = [...blocks];
  for (const d of fromHtml) {
    const idx = list.findIndex((b) => b.id === d.id);
    if (idx < 0) {
      list.push(d);
      continue;
    }
    const old = list[idx];
    if (old.type !== "detail") continue;
    if (isDetailExtractStub(d) && !isDetailExtractStub(old)) {
      list[idx] = sanitizeDetailBlock({
        ...old,
        title: d.title || old.title,
        interactType: d.interactType || old.interactType,
        actions: d.actions?.length ? d.actions : old.actions,
        surfaceId: old.surfaceId || d.surfaceId,
      });
      continue;
    }
    const useSections =
      d.useSections ||
      Boolean(d.sections?.length) ||
      Boolean(old.useSections);
    list[idx] = sanitizeDetailBlock({
      ...old,
      title: d.title || old.title,
      interactType: d.interactType || old.interactType,
      useSections,
      fields: d.fields?.length && !useSections ? d.fields : old.fields,
      // 分块表单以 sections 为准；顶层 lists 仅在非分块时保留更完整的一份
      lists: useSections
        ? []
        : preferRicherDetailLists(d.lists, old.lists),
      sections: preferRicherDetailSections(d.sections, old.sections),
      actions: d.actions?.length ? d.actions : old.actions,
      surfaceId: old.surfaceId || d.surfaceId,
    });
  }
  return list;
}

/**
 * 从旧版弹窗 HTML 回填 modal 组件。
 * 早期原型只有 data-pm-block-type="modal"，绑定中未保存 modal block；
 * 若不回填，右键表单会提示“找不到该组件”。
 */
export function extractModalBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "modal" }>
> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const nodes = extractPmBlockDivs(src, "modal");
  return nodes.map((node) => {
    const body = node.body || "";
    const attrs = node.attrs || "";
    const fields = parseDetailItemsFromHtml(body);
    const title =
      stripHtmlText(
        body.match(
          /<div\b[^>]*\bmodal-header\b[^>]*>[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>/i,
        )?.[1] || "",
      ) || "弹窗";
    const footer =
      body.match(/<div\b[^>]*\bmodal-footer\b[^>]*>([\s\S]*?)<\/div>/i)?.[1] ||
      "";
    const actions = [
      ...footer.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi),
    ]
      .map((x) => stripHtmlText(x[1]))
      .filter(Boolean);
    const modalBody =
      body.match(/<div\b[^>]*\bmodal-body\b[^>]*>([\s\S]*?)<\/div>/i)?.[1] ||
      "";
    const bodyText = fields.length ? "" : stripHtmlText(modalBody);
    return {
      id: node.id,
      type: "modal" as const,
      title,
      modalVariant: fields.length ? ("form" as const) : ("tip" as const),
      bodyText,
      fields,
      primaryBtn: actions.at(-1) || "确认",
      cancelBtn: actions[0] || "取消",
      bindActionKey: null,
      surfaceId: attrs.match(/\bid=["']([^"']+)["']/i)?.[1] || null,
    };
  });
}

export function mergeModalBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  const fromHtml = extractModalBlocksFromHtml(html);
  if (!fromHtml.length) return blocks;
  const next = [...blocks];
  for (const modal of fromHtml) {
    const idx = next.findIndex((b) => b.id === modal.id);
    if (idx < 0) next.push(modal);
    else if (next[idx]?.type === "modal") {
      const old = next[idx] as Extract<BuilderBlock, { type: "modal" }>;
      next[idx] = {
        ...modal,
        bindActionKey: old.bindActionKey || modal.bindActionKey,
        surfaceId: old.surfaceId || modal.surfaceId,
      };
    }
  }
  return sortBlocksForScreen(next);
}

/**
 * 从宿主页的列表/操作绑定目标，回填对应嵌入表单组件
 *（「更多」打开的整页表单常不在宿主 section 内）
 */
export function mergeLinkedDetailBlocksFromHtml(
  blocks: BuilderBlock[],
  fullHtml: string,
  hostSurfaceId?: string,
): BuilderBlock[] {
  const src = String(fullHtml || "");
  if (!src.trim()) return blocks;
  const host = String(hostSurfaceId || "").trim();
  const targets = new Set<string>();
  for (const b of blocks) {
    if (b.type === "table" || b.type === "cardList") {
      for (const v of Object.values(b.actionModals || {})) {
        const id = String(v || "").trim();
        if (id) targets.add(id);
      }
    }
    if (b.type === "action") {
      const id = String(b.modalSurfaceId || "").trim();
      if (id) targets.add(id);
    }
    if (b.type === "detail") {
      const id = detailBlockSurfaceId(b);
      if (id) targets.add(id);
    }
  }
  let next = blocks;
  for (const sid of targets) {
    if (host && !surfaceOwnedByHost(src, sid, host)) continue;
    const section = extractScreenSectionHtml(src, sid);
    const modalRange = findTaggedBlockRange(src, "div", sid);
    const chunk =
      section.trim() ||
      (modalRange ? src.slice(modalRange.start, modalRange.end) : "");
    if (!chunk.trim()) continue;
    const details = extractDetailBlocksFromHtml(chunk).map((d) => ({
      ...d,
      surfaceId: d.surfaceId || sid,
    }));
    if (!details.length) continue;
    next = mergeDetailBlocksFromHtml(next, chunk);
    next = next.map((b) => {
      if (b.type !== "detail") return b;
      const hit = details.find((d) => d.id === b.id);
      if (!hit) return b;
      return { ...b, surfaceId: b.surfaceId || hit.surfaceId || sid };
    });
  }
  if (!host) return next;
  next = dropForeignLinkedSurfaces(next, src, host);
  const recovered: string[] = [];
  for (const b of next) {
    if (b.type !== "table" && b.type !== "cardList") continue;
    for (const v of Object.values(b.actionModals || {})) {
      const id = String(v || "").trim();
      if (id && !targets.has(id)) recovered.push(id);
    }
  }
  for (const sid of recovered) {
    if (!surfaceOwnedByHost(src, sid, host)) continue;
    const section = extractScreenSectionHtml(src, sid);
    const modalRange = findTaggedBlockRange(src, "div", sid);
    const chunk =
      section.trim() ||
      (modalRange ? src.slice(modalRange.start, modalRange.end) : "");
    if (!chunk.trim()) continue;
    const details = extractDetailBlocksFromHtml(chunk).map((d) => ({
      ...d,
      surfaceId: d.surfaceId || sid,
    }));
    if (!details.length) continue;
    next = mergeDetailBlocksFromHtml(next, chunk);
    next = next.map((b) => {
      if (b.type !== "detail") return b;
      const hit = details.find((d) => d.id === b.id);
      if (!hit) return b;
      return { ...b, surfaceId: b.surfaceId || hit.surfaceId || sid };
    });
  }
  return next;
}

/** 真正的元素 id="…"，不会命中 data-pm-block-id */
export function isStandaloneHtmlIdAttr(
  html: string,
  idEqIndex: number,
): boolean {
  if (idEqIndex <= 0) return true;
  return !/[A-Za-z0-9_-]/.test(html[idEqIndex - 1] || "");
}

export function htmlHasElementId(html: string, id: string): boolean {
  const want = String(id || "").trim();
  if (!want || !html) return false;
  const re = new RegExp(`id=["']${escapeRegExp(want)}["']`, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (isStandaloneHtmlIdAttr(html, m.index)) return true;
  }
  return false;
}

/** 打开标签上的 data-parent-screen（表单挂在哪一页） */
export function findSurfaceParentHostId(
  html: string,
  surfaceId: string,
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return "";
  const range =
    findTaggedBlockRange(html, "section", id) ||
    findTaggedBlockRange(html, "div", id) ||
    findTaggedBlockRange(html, "aside", id);
  if (!range) return "";
  const openLen = matchOpenTagLength(html, range.start);
  if (openLen < 0) return "";
  return (
    html
      .slice(range.start, range.start + openLen)
      .match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1] || ""
  );
}

/**
 * Resolve the iframe navigation targets for an impact-scope surface.
 * A modal/drawer must open on its host screen; using the overlay id as the
 * screen id leaves the iframe on whichever scope happened to be active before.
 */
export function resolveScopePreviewSurfaceTargets(input: {
  html: string;
  surfaceId: string;
  surfaceKind?: string | null;
  parentScreenId?: string | null;
}): { screenId: string; overlayId: string } {
  const surfaceId = String(input.surfaceId || "").trim();
  const kind = String(input.surfaceKind || "screen").trim().toLowerCase();
  const isOverlay = kind === "modal" || kind === "drawer";
  if (!isOverlay) return { screenId: surfaceId, overlayId: "" };
  const screenId =
    String(input.parentScreenId || "").trim() ||
    findSurfaceParentHostId(input.html, surfaceId);
  return { screenId, overlayId: surfaceId };
}

function surfaceOwnedByHost(
  html: string,
  surfaceId: string,
  hostId: string,
): boolean {
  const sid = String(surfaceId || "").trim();
  const host = String(hostId || "").trim();
  if (!sid || !host) return true;
  if (sid === host) return true;
  if (!htmlHasElementId(html, sid)) return false;
  const parent = findSurfaceParentHostId(html, sid);
  if (parent) return parent === host;
  return true;
}

const GENERIC_SURFACE_TITLES = new Set([
  "表单",
  "详情",
  "新增",
  "新建",
  "编辑",
  "删除",
  "更多",
  "弹窗",
  "确认",
  "确认弹窗",
  "是否删除",
]);

const ACTION_SCOPE_ALIASES: Record<string, string[]> = {
  更多: ["更多", "详情"],
  详情: ["详情", "更多"],
  新增: ["新增", "新建"],
  新建: ["新建", "新增"],
  编辑: ["编辑"],
  删除: ["删除", "是否删除", "确认弹窗"],
};

/** 当前页挂着的嵌入表单/弹窗（data-parent-screen = 宿主） */
export function listEmbeddedSurfacesOwnedBy(
  html: string,
  hostId: string,
): Array<{ id: string; scope: string }> {
  const host = String(hostId || "").trim();
  const src = String(html || "");
  if (!host || !src) return [];
  const out: Array<{ id: string; scope: string }> = [];
  const seen = new Set<string>();
  const re = /<(section|div|aside|main|article|form|dialog)\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const tag = m[0];
    const parent =
      tag.match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1] || "";
    if (parent !== host) continue;
    const id = tag.match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1] || "";
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const scope =
      tag.match(/\bdata-scope=["']([^"']+)["']/i)?.[1]?.trim() || "";
    out.push({ id, scope });
  }
  return out;
}

function recoverOwnedActionBinds(
  blocks: BuilderBlock[],
  html: string,
  hostId: string,
): BuilderBlock[] {
  const host = String(hostId || "").trim();
  const src = String(html || "");
  if (!host || !src.trim()) return blocks;
  const owned = listEmbeddedSurfacesOwnedBy(src, host);
  if (!owned.length) return blocks;
  const patchModals = (
    actions: string[] | undefined,
    modals: Record<string, string> | undefined,
  ): Record<string, string> | undefined => {
    const next: Record<string, string> = { ...(modals || {}) };
    let changed = false;
    for (const name of actions || []) {
      const action = String(name || "").trim();
      if (!action) continue;
      const cur = String(next[action] || "").trim();
      if (cur && surfaceOwnedByHost(src, cur, host)) continue;
      const aliases = ACTION_SCOPE_ALIASES[action] || [action];
      const hits = owned.filter((s) => aliases.includes(s.scope));
      if (hits.length !== 1) continue;
      next[action] = hits[0].id;
      changed = true;
    }
    return changed ? next : modals;
  };
  return blocks.map((b) => {
    if (b.type === "table" || b.type === "cardList") {
      const actionModals = patchModals(b.actions, b.actionModals);
      return actionModals === b.actionModals ? b : { ...b, actionModals };
    }
    if (b.type === "action") {
      const cur = String(b.modalSurfaceId || "").trim();
      if (cur && surfaceOwnedByHost(src, cur, host)) return b;
      const aliases = ACTION_SCOPE_ALIASES[b.title] || [b.title];
      const hits = owned.filter((s) => aliases.includes(s.scope));
      if (hits.length !== 1) return b;
      return { ...b, modalSurfaceId: hits[0].id };
    }
    return b;
  });
}

/**
 * 丢掉挂在其它宿主页上的表单 / 操作绑定（样机申请：采购单「更多」不得绑「确认采购类型」）。
 */
export function dropForeignLinkedSurfaces(
  blocks: BuilderBlock[],
  fullHtml: string,
  hostSurfaceId: string,
): BuilderBlock[] {
  const host = String(hostSurfaceId || "").trim();
  const src = String(fullHtml || "");
  if (!host || !src.trim()) return blocks;
  const owned = (id: string) => surfaceOwnedByHost(src, id, host);
  const next = blocks
    .map((b) => {
      if (b.type === "table" || b.type === "cardList") {
        const nextModals: Record<string, string> = {};
        for (const [k, v] of Object.entries(b.actionModals || {})) {
          const id = String(v || "").trim();
          if (id && owned(id)) nextModals[k] = id;
        }
        return { ...b, actionModals: nextModals };
      }
      if (b.type === "action") {
        const id = String(b.modalSurfaceId || "").trim();
        if (id && !owned(id)) return { ...b, modalSurfaceId: undefined };
      }
      return b;
    })
    .filter((b) => {
      if (b.type !== "detail") return true;
      const id = detailBlockSurfaceId(b);
      if (!id) return true;
      return owned(id);
    });
  return recoverOwnedActionBinds(next, src, host);
}

/** 合并操作绑定：保留已有非空绑定，用 HTML 解析结果补缺 */
export function mergeActionModals(
  prefer: Record<string, string> | null | undefined,
  fallback: Record<string, string> | null | undefined,
): Record<string, string> {
  const out: Record<string, string> = { ...(fallback || {}) };
  for (const [k, v] of Object.entries(prefer || {})) {
    const id = String(v || "").trim();
    if (id) out[k] = id;
  }
  return out;
}

/**
 * 从原型 HTML 解析列表及行内操作（供弹窗绑定 / 右键编辑）
 */
/** 「操作」是行内按钮列，编辑时只出现在「操作按钮」，不进「列」列表 */
export function normalizeTableBlock(
  block: Extract<BuilderBlock, { type: "table" }>,
): Extract<BuilderBlock, { type: "table" }> {
  const columns = (block.columns || []).filter(
    (c) => String(c.label || "").trim() !== "操作",
  );
  const actions = (block.actions || [])
    .map((a) => String(a || "").trim())
    .filter(Boolean);
  return { ...block, columns, actions };
}

export function extractTableBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "table" }>
> {
  const out: Array<Extract<BuilderBlock, { type: "table" }>> = [];
  for (const hit of extractPmBlockDivs(html, "table")) {
    const columns: BuilderTableColumn[] = [];
    const thRe = /<th\b([^>]*)>([\s\S]*?)<\/th>/gi;
    let thm: RegExpExecArray | null;
    while ((thm = thRe.exec(hit.body))) {
      const thAttrs = thm[1] || "";
      if (/\bpm-col-select\b/i.test(thAttrs)) continue;
      const parsed = parseColumnLabelAndHelp(thAttrs, thm[2] || "");
      if (!parsed.label || parsed.label === "操作") continue;
      columns.push({
        id: uid("c"),
        label: parsed.label,
        ...(parsed.required ? { required: true } : {}),
        ...(parsed.helpTip && parsed.helpText
          ? { helpTip: true, helpText: parsed.helpText }
          : {}),
      });
    }

    // AI 常见：无 thead，首行 td/th 当表头
    if (!columns.length) {
      const headRow =
        hit.body.match(/<thead\b[^>]*>\s*<tr\b[^>]*>([\s\S]*?)<\/tr>/i)?.[1] ||
        hit.body.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i)?.[1] ||
        "";
      if (headRow) {
        const cellRe = /<t[hd]\b([^>]*)>([\s\S]*?)<\/t[hd]>/gi;
        let cm: RegExpExecArray | null;
        while ((cm = cellRe.exec(headRow))) {
          if (/\bpm-col-select\b/i.test(cm[1] || "")) continue;
          const parsed = parseColumnLabelAndHelp(cm[1] || "", cm[2] || "");
          if (
            !parsed.label ||
            parsed.label === "操作" ||
            /示例\d*/.test(parsed.label)
          ) {
            continue;
          }
          columns.push({
            id: uid("c"),
            label: parsed.label,
            ...(parsed.required ? { required: true } : {}),
            ...(parsed.helpTip && parsed.helpText
              ? { helpTip: true, helpText: parsed.helpText }
              : {}),
          });
        }
      }
    }

    const actions: string[] = [];
    const actionModals: Record<string, string> = {};
    const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
    let bm: RegExpExecArray | null;
    while ((bm = btnRe.exec(hit.body))) {
      const bAttrs = bm[1] || "";
      // PC：btn-link；小程序 WeUI：pm-weui-link；AI 常见：操作列里的文字按钮
      const isRowAction =
        /\bbtn-link\b/i.test(bAttrs) ||
        /\bpm-weui-link\b/i.test(bAttrs) ||
        /\bbtn-text\b/i.test(bAttrs) ||
        /\blink\b/i.test(bAttrs);
      if (!isRowAction) continue;
      const name = String(bm[2] || "")
        .replace(/<[^>]+>/g, "")
        .trim();
      if (!name || actions.includes(name)) continue;
      actions.push(name);
      const mid = extractBoundSurfaceIdFromAttrs(bAttrs);
      if (mid) actionModals[name] = mid;
    }
    // 操作列里的 <a> 链接
    if (!actions.length) {
      const aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
      let am: RegExpExecArray | null;
      while ((am = aRe.exec(hit.body))) {
        const name = String(am[2] || "")
          .replace(/<[^>]+>/g, "")
          .trim();
        if (!name || name.length > 12 || actions.includes(name)) continue;
        if (/详情|编辑|删除|查看|通过|驳回|启用|停用/.test(name)) {
          actions.push(name);
        }
      }
    }

    // 「操作」列不进 columns（编辑弹窗的列清单与预览数据列一致）

    // 至少要有列或行内操作，才算可编辑列表组件
    if (!columns.length && !actions.length) continue;

    // 从首个数据行尽量回填示例值（跳过选择列与操作列）
    const dataRow =
      hit.body.match(
        /<tbody\b[^>]*>\s*<tr\b[^>]*>([\s\S]*?)<\/tr>/i,
      )?.[1] ||
      (hit.body.match(/<tr\b[^>]*>[\s\S]*?<\/tr>\s*<tr\b[^>]*>([\s\S]*?)<\/tr>/i)?.[1] ||
        "");
    if (dataRow && columns.length) {
      const tds: string[] = [];
      const tdRe = /<td\b([^>]*)>([\s\S]*?)<\/td>/gi;
      let tdm: RegExpExecArray | null;
      while ((tdm = tdRe.exec(dataRow))) {
        if (/\bpm-col-select\b/i.test(tdm[1] || "")) continue;
        tds.push(
          String(tdm[2] || "")
            .replace(/<[^>]+>/g, "")
            .trim(),
        );
      }
      let ti = 0;
      for (const col of columns) {
        if (/操作/.test(col.label)) continue;
        const sample = tds[ti++];
        if (sample) col.sample = sample;
      }
    }

    const titleHint =
      hit.body
        .match(
          /<(?:h[1-6]|div|span)\b[^>]*\b(?:card-title|pm-table-title|title)\b[^>]*>([\s\S]*?)<\//i,
        )?.[1]
        ?.replace(/<[^>]+>/g, "")
        .trim() || "数据列表";

    out.push(
      normalizeTableBlock({
        id: hit.id,
        type: "table",
        title: titleHint || "数据列表",
        columns: columns.length
          ? columns
          : actions.length
            ? []
            : [{ id: uid("c"), label: "名称" }],
        actions: actions.length ? actions : [],
        actionModals,
        showSelectColumn:
          /\bpm-col-select\b/i.test(hit.body) ||
          /data-pm-table-select\s*=\s*["']?1/i.test(hit.attrs),
      }),
    );
  }
  return out;
}

/**
 * 从原型 HTML 解析卡片列表底部操作（供弹窗/表单绑定）
 */
export function extractCardListBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "cardList" }>
> {
  const out: Array<Extract<BuilderBlock, { type: "cardList" }>> = [];
  for (const hit of extractPmBlockDivs(html, "cardList")) {
    const actions: string[] = [];
    const actionModals: Record<string, string> = {};
    const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
    let bm: RegExpExecArray | null;
    while ((bm = btnRe.exec(hit.body))) {
      const bAttrs = bm[1] || "";
      if (!/\bpm-cardlist-btn\b/i.test(bAttrs)) continue;
      const name = String(bm[2] || "")
        .replace(/<[^>]+>/g, "")
        .trim();
      if (!name || actions.includes(name)) continue;
      actions.push(name);
      const mid = extractBoundSurfaceIdFromAttrs(bAttrs);
      if (mid) actionModals[name] = mid;
    }
    if (!actions.length) continue;
    out.push({
      id: hit.id,
      type: "cardList",
      title: "卡片列表",
      fields: [],
      timeSample: "",
      showTimeDot: true,
      actions,
      actionModals,
      previewCount: 2,
    });
  }
  return out;
}

/**
 * 草稿缺操作/列表/卡片列表时，用原型 HTML 补齐（不覆盖已有同 id；已有会合并缺失的操作名）
 */
export function mergeActionBindSourcesFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  const fromActions = extractActionBlocksFromHtml(html);
  const fromTables = extractTableBlocksFromHtml(html);
  const fromCardLists = extractCardListBlocksFromHtml(html);
  if (!fromActions.length && !fromTables.length && !fromCardLists.length) {
    return blocks;
  }

  const byId = new Map(blocks.map((b) => [b.id, b]));
  let changed = false;
  const next = [...blocks];

  for (const a of fromActions) {
    if (byId.has(a.id)) continue;
    next.push(a);
    byId.set(a.id, a);
    changed = true;
  }

  for (const t of fromTables) {
    const existing = byId.get(t.id);
    if (!existing) {
      next.push(t);
      byId.set(t.id, t);
      changed = true;
      continue;
    }
    if (existing.type !== "table") continue;
    const have = new Set(existing.actions);
    const missingNames = t.actions.filter((n) => !have.has(n));
    const existingCols = Array.isArray(existing.columns) ? existing.columns : [];
    const htmlCols = Array.isArray(t.columns) ? t.columns : [];
    // 绑定里只有残缺列（空/仅「操作」）时，用 HTML 表头补全
    const colsIncomplete =
      htmlCols.length > existingCols.length ||
      (htmlCols.length > 1 &&
        existingCols.length <= 1 &&
        existingCols.every((c) => /操作/.test(String(c.label || ""))));
    const mergedModals = mergeActionModals(
      existing.actionModals,
      t.actionModals,
    );
    const modalsNeedMerge =
      Object.keys(mergedModals).length >
      Object.keys(existing.actionModals || {}).filter((k) =>
        String((existing.actionModals || {})[k] || "").trim(),
      ).length;
    if (!missingNames.length && !colsIncomplete && !modalsNeedMerge) continue;
    const merged: Extract<BuilderBlock, { type: "table" }> = {
      ...existing,
      columns: colsIncomplete ? htmlCols : existingCols,
      actions: missingNames.length
        ? [...existing.actions, ...missingNames]
        : existing.actions,
      actionModals: mergedModals,
      showSelectColumn:
        existing.showSelectColumn || t.showSelectColumn || false,
    };
    const idx = next.findIndex((b) => b.id === t.id);
    if (idx >= 0) next[idx] = merged;
    byId.set(t.id, merged);
    changed = true;
  }

  for (const c of fromCardLists) {
    const existing = byId.get(c.id);
    if (!existing) {
      next.push(c);
      byId.set(c.id, c);
      changed = true;
      continue;
    }
    if (existing.type !== "cardList") continue;
    const have = new Set(existing.actions);
    const missingNames = c.actions.filter((n) => !have.has(n));
    const mergedModals = mergeActionModals(
      existing.actionModals,
      c.actionModals,
    );
    const modalsNeedMerge =
      Object.keys(mergedModals).length >
      Object.keys(existing.actionModals || {}).filter((k) =>
        String((existing.actionModals || {})[k] || "").trim(),
      ).length;
    if (!missingNames.length && !modalsNeedMerge) continue;
    const merged: Extract<BuilderBlock, { type: "cardList" }> = {
      ...existing,
      actions: missingNames.length
        ? [...existing.actions, ...missingNames]
        : existing.actions,
      actionModals: mergedModals,
    };
    const idx = next.findIndex((b) => b.id === c.id);
    if (idx >= 0) next[idx] = merged;
    byId.set(c.id, merged);
    changed = true;
  }

  return changed ? sortBlocksForScreen(next) : blocks;
}

/** 草稿缺菜单/查询/操作/列表时，统一从原型 HTML 回填 */
export function mergeBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  return stripRedundantQueryActionBlocks(
    mergeActionBindSourcesFromHtml(
      mergeQueryBlocksFromHtml(mergeMenuBlocksFromHtml(blocks, html), html),
      html,
    ),
  );
}

/** 只回填查询/操作/列表，不回填菜单（菜单按影响范围隔离，以绑定为准） */
export function mergeContentBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  return stripRedundantQueryActionBlocks(
    mergeActionBindSourcesFromHtml(
      mergeQueryBlocksFromHtml(blocks, html),
      html,
    ),
  );
}

/**
 * 按「当前整页」回填：内容型区块可从 HTML 补；
 * 若绑定里已有菜单则不再从 HTML 合菜单，避免串其他影响范围
 */
export function mergeScopeBlocksFromHtml(
  blocks: BuilderBlock[],
  sectionHtml: string,
): BuilderBlock[] {
  if (!sectionHtml.trim()) return blocks;
  let next = mergeContentBlocksFromHtml(blocks, sectionHtml);
  next = mergeDetailBlocksFromHtml(next, sectionHtml);
  next = mergeModalBlocksFromHtml(next, sectionHtml);
  const hasMenu = blocks.some((b) => b.type === "menu");
  if (!hasMenu) {
    next = mergeMenuBlocksFromHtml(next, sectionHtml);
  }
  if (!blocks.some((b) => b.type === "back")) {
    next = mergeBackBlocksFromHtml(next, sectionHtml);
  }
  if (!blocks.some((b) => b.type === "pageTitle")) {
    next = mergePageTitleBlocksFromHtml(next, sectionHtml);
  }
  // 再扫一次：detail 合并后也可能变成整页表单，需丢掉查询类操作
  return stripRedundantQueryActionBlocks(next);
}

/**
 * 按 data-pm-block-type 取出成对的外层 div（支持内部嵌套 div）
 */
function extractPmBlockDivs(
  html: string,
  blockType: string,
): Array<{ id: string; attrs: string; body: string }> {
  const src = String(html || "");
  if (!src.trim()) return [];
  const openRe = new RegExp(
    `<div\\b([^>]*\\bdata-pm-block-type=["']${blockType}["'][^>]*)>`,
    "gi",
  );
  const out: Array<{ id: string; attrs: string; body: string }> = [];
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(src))) {
    const attrs = m[1] || "";
    const id = attrs.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1];
    if (!id || seen.has(id)) continue;
    const startBody = m.index + m[0].length;
    let depth = 1;
    let i = startBody;
    while (i < src.length && depth > 0) {
      const nextOpen = src.toLowerCase().indexOf("<div", i);
      const nextClose = src.toLowerCase().indexOf("</div>", i);
      if (nextClose < 0) break;
      if (nextOpen >= 0 && nextOpen < nextClose) {
        depth += 1;
        i = nextOpen + 4;
      } else {
        depth -= 1;
        if (depth === 0) {
          const body = src.slice(startBody, nextClose);
          seen.add(id);
          out.push({ id, attrs, body });
          openRe.lastIndex = nextClose + 6;
          break;
        }
        i = nextClose + 6;
      }
    }
  }
  return out;
}

/**
 * 从查询区块 HTML 正文解析字段（兼容手建 filter-item、移动端 WeUI、AI 自由结构）
 */
function extractQueryFieldsFromBody(body: string): BuilderQueryField[] {
  const src = String(body || "");
  if (!src.trim()) return [];
  const fields: BuilderQueryField[] = [];
  const seenLabels = new Set<string>();

  const pushField = (f: BuilderQueryField) => {
    const label = String(f.label || "").trim();
    if (!label || seenLabels.has(label)) return;
    seenLabels.add(label);
    fields.push({ ...f, label, id: f.id || uid("f") });
  };

  // 1) 手建 Web：.filter-item
  const itemRe =
    /<div\b[^>]*\bclass=["'][^"']*\bfilter-item\b[^"']*["'][^>]*>/gi;
  let im: RegExpExecArray | null;
  while ((im = itemRe.exec(src))) {
    const openStart = im.index;
    const range = findBalancedElementAt(src, "div", openStart);
    if (!range) continue;
    const full = src.slice(range.start, range.end);
    const openEnd = full.indexOf(">") + 1;
    const item = full.slice(openEnd, full.length - 6);
    if (
      /\bfilter-item-daterange\b|\bdata-pm-control=["']daterange["']/i.test(
        full,
      ) ||
      (/\bdata-pm-control=["']date["']/i.test(full) &&
        /\bpm-daterange\b/i.test(item)) ||
      /\bpm-daterange\b/i.test(item)
    ) {
      const outerLabel = item
        .match(/<label[^>]*>([\s\S]*?)<\/label>/i)?.[1]
        ?.replace(/<[^>]+>/g, "")
        .replace(/^\s*\*\s*/, "")
        .trim();
      const fromAttr = full
        .match(/data-pm-date-label=["']([^"']+)["']/i)?.[1]
        ?.trim();
      const typeLabel =
        fromAttr ||
        item
          .match(
            /<select[^>]*>[\s\S]*?<option[^>]*selected[^>]*>([\s\S]*?)<\/option>/i,
          )?.[1]
          ?.replace(/<[^>]+>/g, "")
          .trim() ||
        item
          .match(/<option[^>]*>([\s\S]*?)<\/option>/i)?.[1]
          ?.replace(/<[^>]+>/g, "")
          .trim() ||
        "创建时间";
      const typeOpts: string[] = [];
      const optRe = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
      let om: RegExpExecArray | null;
      while ((om = optRe.exec(item))) {
        const name = String(om[1] || "")
          .replace(/<[^>]+>/g, "")
          .trim();
        if (name && !typeOpts.includes(name)) typeOpts.push(name);
      }
      // 手建外层是「时间」，类型在左侧下拉；勿把选中类型写回外层标签
      const label =
        outerLabel && /^(时间|日期)$/.test(outerLabel)
          ? outerLabel
          : outerLabel && !isQueryTimeTypeLabel(outerLabel)
            ? outerLabel
            : "时间";
      pushField({
        id: uid("f"),
        label,
        control: "daterange",
        options: typeOpts.length
          ? typeOpts
          : [...DEFAULT_DATERANGE_TYPE_OPTIONS],
        sample: typeLabel || typeOpts[0] || "",
      });
      continue;
    }
    const label = item
      .match(/<label[^>]*>([\s\S]*?)<\/label>/i)?.[1]
      ?.replace(/<[^>]+>/g, "")
      .trim();
    if (!label) continue;
    let control: BuilderQueryField["control"] = "input";
    if (/<select\b/i.test(item)) control = "select";
    else if (/data-pm-control=["']date["']|\btype=["']date["']/i.test(item))
      control = "date";
    else if (/data-pm-control=["']daterange["']/i.test(item))
      control = "daterange";
    const options: string[] = [];
    if (control === "select") {
      const optRe = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
      let om: RegExpExecArray | null;
      while ((om = optRe.exec(item))) {
        const name = String(om[1] || "")
          .replace(/<[^>]+>/g, "")
          .trim();
        if (name && name !== "全部" && !options.includes(name)) {
          options.push(name);
        }
      }
    }
    pushField({
      id: uid("f"),
      label,
      control,
      ...(options.length ? { options } : {}),
    });
  }
  if (fields.length) return fields;

  // 2) 移动端 WeUI 查询条
  const searchPh = src
    .match(
      /<input\b[^>]*\bpm-mq-search-input\b[^>]*placeholder=["']([^"']+)["']/i,
    )?.[1]
    ?.trim();
  if (searchPh) {
    pushField({ id: uid("f"), label: searchPh, control: "input" });
  }
  const statusOpts: string[] = [];
  const optRe = /data-pm-mq-opt=["']([^"']+)["']/gi;
  let om: RegExpExecArray | null;
  while ((om = optRe.exec(src))) {
    const name = String(om[1] || "").trim();
    if (name && !statusOpts.includes(name)) statusOpts.push(name);
  }
  if (statusOpts.length) {
    const statusLabel =
      src
        .match(/pm-mq-status-panel[^>]*aria-label=["']([^"']+)["']/i)?.[1]
        ?.trim() || "状态";
    pushField({
      id: uid("f"),
      label: statusLabel,
      control: "select",
      options: statusOpts,
    });
  }
  // 筛选面板里的额外字段
  const extraRe =
    /<div\b[^>]*\bpm-mq-extra-item\b[^>]*>[\s\S]*?<label[^>]*>([\s\S]*?)<\/label>/gi;
  let em: RegExpExecArray | null;
  while ((em = extraRe.exec(src))) {
    const label = String(em[1] || "")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (label) pushField({ id: uid("f"), label, control: "input" });
  }
  if (fields.length) return fields;

  // 3) AI 常见结构：label + input/select 成对（允许中间夹 span/div）
  const pairRe =
    /<label\b[^>]*>([\s\S]*?)<\/label>[\s\S]{0,120}?(<(?:input|select)\b[\s\S]*?>)/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pairRe.exec(src))) {
    const label = String(pm[1] || "")
      .replace(/<[^>]+>/g, "")
      .trim()
      .replace(/[：:]\s*$/, "");
    if (!label || /查询|重置|搜索/.test(label)) continue;
    const ctrl = String(pm[2] || "");
    let control: BuilderQueryField["control"] = "input";
    if (/^<select\b/i.test(ctrl)) control = "select";
    else if (/\btype=["']date["']/i.test(ctrl)) control = "date";
    const options: string[] = [];
    if (control === "select") {
      const optRe = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
      let om2: RegExpExecArray | null;
      // 用完整 body 再扫该 select 附近选项成本高；从后续片段不够时跳过
      const selectChunk = src.slice(pm.index, pm.index + 800);
      while ((om2 = optRe.exec(selectChunk))) {
        const name = String(om2[1] || "")
          .replace(/<[^>]+>/g, "")
          .trim();
        if (name && name !== "全部" && !options.includes(name)) options.push(name);
      }
    }
    pushField({
      id: uid("f"),
      label,
      control,
      ...(options.length ? { options } : {}),
    });
  }
  if (fields.length) return fields;

  // 4) span/div 标签文案 + 紧随其后的控件（无 label 标签）
  const softPairRe =
    /<(?:span|div)\b[^>]*\b(?:label|filter-label|form-label|name)\b[^>]*>([\s\S]*?)<\/(?:span|div)>[\s\S]{0,80}?(<(?:input|select)\b[\s\S]*?>)/gi;
  let sm: RegExpExecArray | null;
  while ((sm = softPairRe.exec(src))) {
    const label = String(sm[1] || "")
      .replace(/<[^>]+>/g, "")
      .trim()
      .replace(/[：:]\s*$/, "");
    if (!label) continue;
    const ctrl = String(sm[2] || "");
    let control: BuilderQueryField["control"] = "input";
    if (/^<select\b/i.test(ctrl)) control = "select";
    else if (/\btype=["']date["']/i.test(ctrl)) control = "date";
    pushField({ id: uid("f"), label, control });
  }
  if (fields.length) return fields;

  // 5) 仅有 placeholder 的 input
  const phRe =
    /<input\b(?![^>]*\btype=["'](?:hidden|submit|button|checkbox|radio)["'])[^>]*placeholder=["']([^"']+)["'][^>]*>/gi;
  let phm: RegExpExecArray | null;
  while ((phm = phRe.exec(src))) {
    const label = String(phm[1] || "")
      .replace(/^请输入/, "")
      .replace(/^请选择/, "")
      .trim();
    if (label) pushField({ id: uid("f"), label, control: "input" });
  }

  // 6) 裸 select：用首个非「全部」option 或附近文案作字段名
  if (!fields.length) {
    const selRe = /<select\b[^>]*>[\s\S]*?<\/select>/gi;
    let selm: RegExpExecArray | null;
    let idx = 0;
    while ((selm = selRe.exec(src))) {
      const chunk = selm[0];
      const options: string[] = [];
      const optRe = /<option\b[^>]*>([\s\S]*?)<\/option>/gi;
      let om2: RegExpExecArray | null;
      while ((om2 = optRe.exec(chunk))) {
        const name = String(om2[1] || "")
          .replace(/<[^>]+>/g, "")
          .trim();
        if (name && name !== "全部" && !options.includes(name)) options.push(name);
      }
      if (!options.length) continue;
      idx += 1;
      pushField({
        id: uid("f"),
        label: options[0].length <= 8 ? options[0] : `筛选项${idx}`,
        control: "select",
        options,
      });
    }
  }

  return fields;
}

/**
 * 从原型 HTML 解析查询条件区块
 */
export function extractQueryBlocksFromHtml(html: string): Array<
  Extract<BuilderBlock, { type: "query" }>
> {
  const out: Array<Extract<BuilderBlock, { type: "query" }>> = [];
  for (const hit of extractPmBlockDivs(html, "query")) {
    out.push({
      id: hit.id,
      type: "query",
      title: "查询条件",
      // 保持页面原文标签，避免打开任意原型时被「规范化」改掉
      fields: extractQueryFieldsFromBody(hit.body),
    });
  }
  return out;
}

/** 草稿缺查询时，用原型 HTML 补齐；已有但字段更少时也用 HTML 补全 */
export function mergeQueryBlocksFromHtml(
  blocks: BuilderBlock[],
  html: string,
): BuilderBlock[] {
  const fromHtml = extractQueryBlocksFromHtml(html);
  if (!fromHtml.length) return blocks;
  const byId = new Map(
    blocks.filter((b) => b.type === "query").map((b) => [b.id, b]),
  );
  let changed = false;
  const next = [...blocks];
  for (const q of fromHtml) {
    const existing = byId.get(q.id);
    if (!existing) {
      next.push(q);
      byId.set(q.id, q);
      changed = true;
      continue;
    }
    if (existing.type !== "query") continue;
    const fields = Array.isArray(existing.fields) ? existing.fields : [];
    const htmlFields = Array.isArray(q.fields) ? q.fields : [];
    if (!htmlFields.length) continue;
    if (fields.length >= htmlFields.length) continue;
    const idx = next.findIndex((b) => b.id === q.id);
    if (idx < 0) continue;
    const merged = { ...existing, fields: htmlFields };
    next[idx] = merged;
    byId.set(q.id, merged);
    changed = true;
  }
  return changed ? sortBlocksForScreen(next) : blocks;
}

/**
 * 打开编辑前：用当前页 HTML 回填同一 id 的组件内容（字段/列/操作等）
 * 「系统组件生成」后 bindings 常为空壳，必须以页面 HTML 为准回显
 */
export function refreshBlockFromHtml(
  block: BuilderBlock,
  html: string,
): BuilderBlock {
  const src = String(html || "");
  if (!src.trim() || !block?.id) return block;

  if (block.type === "query") {
    const from = extractQueryBlocksFromHtml(src).find((x) => x.id === block.id);
    if (!from) return block;
    const cur = Array.isArray(block.fields) ? block.fields : [];
    const next = Array.isArray(from.fields) ? from.fields : [];
    // 页面上能解析出字段时，编辑弹窗优先展示页面内容
    if (next.length) {
      return { ...block, title: block.title || from.title, fields: next };
    }
    return cur.length ? block : { ...block, title: block.title || from.title };
  }

  if (block.type === "table") {
    const from = extractTableBlocksFromHtml(src).find((x) => x.id === block.id);
    if (!from) return normalizeTableBlock(block);
    const curCols = Array.isArray(block.columns) ? block.columns : [];
    const nextCols = Array.isArray(from.columns) ? from.columns : [];
    const curActs = Array.isArray(block.actions) ? block.actions : [];
    const nextActs = Array.isArray(from.actions) ? from.actions : [];
    const useCols = nextCols.length ? nextCols : curCols;
    const useActs = nextActs.length ? nextActs : curActs;
    return normalizeTableBlock({
      ...block,
      title: block.title || from.title,
      columns: useCols,
      actions: useActs,
      actionModals: {
        ...(block.actionModals || {}),
        ...(from.actionModals || {}),
      },
      showSelectColumn: block.showSelectColumn || from.showSelectColumn,
    });
  }

  if (block.type === "action") {
    const from = extractActionBlocksFromHtml(src).find((x) => x.id === block.id);
    if (!from) return block;
    return {
      ...block,
      title: from.title?.trim() ? from.title : block.title,
      style: from.style || block.style,
      modalSurfaceId:
        from.modalSurfaceId !== undefined && from.modalSurfaceId !== null
          ? from.modalSurfaceId
          : block.modalSurfaceId,
    };
  }

  if (block.type === "modal") {
    const from = extractModalBlocksFromHtml(src).find((x) => x.id === block.id);
    if (!from) return block;
    return {
      ...block,
      title: from.title || block.title,
      modalVariant: from.modalVariant,
      bodyText: from.bodyText,
      fields: from.fields.length ? from.fields : block.fields,
      primaryBtn: from.primaryBtn || block.primaryBtn,
      cancelBtn: from.cancelBtn || block.cancelBtn,
      bindActionKey: block.bindActionKey || from.bindActionKey,
      surfaceId: block.surfaceId || from.surfaceId,
    };
  }

  if (block.type === "cardList") {
    const from = extractCardListBlocksFromHtml(src).find(
      (x) => x.id === block.id,
    );
    if (!from) return block;
    const curActs = Array.isArray(block.actions) ? block.actions : [];
    const nextActs = Array.isArray(from.actions) ? from.actions : [];
    return {
      ...block,
      title: block.title || from.title,
      actions: nextActs.length ? nextActs : curActs,
      actionModals: {
        ...(block.actionModals || {}),
        ...(from.actionModals || {}),
      },
      fields:
        Array.isArray(from.fields) && from.fields.length
          ? from.fields
          : block.fields,
    };
  }

  if (block.type === "menu") {
    const from = extractMenuBlocksFromHtml(src).find((x) => x.id === block.id);
    if (!from) return block;
    return {
      ...block,
      title: from.title?.trim() ? from.title : block.title,
      menuLevel: block.menuLevel || from.menuLevel,
      parentMenuId:
        block.parentMenuId !== undefined ? block.parentMenuId : from.parentMenuId,
    };
  }

  if (block.type === "pageTitle") {
    const from = extractPageTitleBlocksFromHtml(src).find(
      (x) => x.id === block.id,
    );
    if (!from) return block;
    return {
      ...block,
      title: from.title?.trim() ? from.title : block.title,
    };
  }

  if (block.type === "detail") {
    const from = extractDetailBlocksFromHtml(src).find((x) => x.id === block.id);
    if (!from) return sanitizeDetailBlock(block);
    // 页面是 AI 自由表单、回填成空壳时：保留已有绑定，避免编辑后冲掉字段/列表
    if (isDetailExtractStub(from) && !isDetailExtractStub(block)) {
      return sanitizeDetailBlock({
        ...block,
        title: from.title?.trim() ? from.title : block.title,
        interactType: from.interactType || block.interactType,
        actions: from.actions?.length ? from.actions : block.actions,
        surfaceId: block.surfaceId || from.surfaceId,
      });
    }
    const useSections =
      from.useSections ||
      Boolean(from.sections?.length) ||
      Boolean(block.useSections);
    return sanitizeDetailBlock({
      ...block,
      title: from.title?.trim() ? from.title : block.title,
      interactType: from.interactType || block.interactType,
      useSections,
      fields:
        from.fields?.length && !useSections ? from.fields : block.fields,
      lists: useSections
        ? []
        : preferRicherDetailLists(from.lists, block.lists),
      sections: preferRicherDetailSections(from.sections, block.sections),
      actions: from.actions?.length ? from.actions : block.actions,
      surfaceId: block.surfaceId || from.surfaceId,
    });
  }

  return block;
}

/**
 * 从 start（指向 `<`）解析开标签长度，正确处理引号内的字符。
 * 若属性值里出现裸 `<`（常见于 data-bc 被冲坏），在 `<` 前强制收口，避免把正文吞进开标签。
 */
function matchOpenTagLength(html: string, start: number): number {
  if (start < 0 || start >= html.length || html[start] !== "<") return -1;
  let i = start + 1;
  let quote: string | null = null;
  while (i < html.length) {
    const ch = html[i];
    if (quote) {
      // 属性值里不该出现标签起头；出现则视为属性被冲坏，在此收口
      if (ch === "<") {
        return i - start;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === ">") return i - start + 1;
    i += 1;
  }
  return -1;
}

/**
 * 修复「属性值吞进后续 HTML」的破损开标签（如 data-bc="xxx<div ...>）。
 * 编辑保存 / 预览加载时通用修复，避免详情页与其它屏样式整页错乱。
 * 覆盖常见块级开标签：section / div / form / article / main / header / aside / nav。
 */
export function repairPrototypeOpenTagBleed(html: string): string {
  const src = String(html || "");
  if (!src.trim()) return src;
  const tagRe = /<(section|div|form|article|main|header|aside|nav)\b/gi;
  let out = "";
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(src))) {
    const idx = m.index;
    if (idx < i) continue;
    out += src.slice(i, idx);
    const tagName = m[1];
    let j = idx + 1 + tagName.length;
    let quote: string | null = null;
    let fixed = false;
    while (j < src.length) {
      const ch = src[j];
      if (quote) {
        if (ch === "<") {
          // data-bc="面包屑<div → data-bc="面包屑"><div
          out += `${src.slice(idx, j)}${quote}>`;
          fixed = true;
          i = j;
          break;
        }
        if (ch === quote) quote = null;
        j += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        j += 1;
        continue;
      }
      if (ch === ">") {
        out += src.slice(idx, j + 1);
        j += 1;
        fixed = true;
        i = j;
        break;
      }
      j += 1;
    }
    if (!fixed) {
      out += src.slice(idx);
      return out;
    }
    tagRe.lastIndex = i;
  }
  out += src.slice(i);
  return out;
}

/**
 * 按 id 查找成对标签块起止（按嵌套深度，避免内层同名标签截断）
 * 例：整页表单内有 `<section class="pm-mp-form-card">` 时，不能用非贪婪 `</section>` 匹配外层屏
 */
function findTaggedBlockRange(
  html: string,
  tag: string,
  id: string,
): { start: number; end: number } | null {
  const src = String(html || "");
  const idRe = new RegExp(`id=["']${escapeRegExp(id)}["']`, "i");
  const tagRe = new RegExp(`^<${tag}\\b`, "i");
  let searchFrom = 0;
  while (searchFrom < src.length) {
    idRe.lastIndex = 0;
    const slice = src.slice(searchFrom);
    const idMatch = idRe.exec(slice);
    if (!idMatch || idMatch.index == null) return null;
    const idPos = searchFrom + idMatch.index;
    if (!isStandaloneHtmlIdAttr(src, idPos)) {
      searchFrom = idPos + 1;
      continue;
    }
    const start = src.lastIndexOf("<", idPos);
    if (start < 0) {
      searchFrom = idPos + 1;
      continue;
    }
    if (!tagRe.test(src.slice(start))) {
      searchFrom = idPos + 1;
      continue;
    }
    const openLen = matchOpenTagLength(src, start);
    if (openLen < 0) {
      searchFrom = idPos + 1;
      continue;
    }
    // id 必须落在这个开标签内
    if (idPos >= start + openLen) {
      searchFrom = idPos + 1;
      continue;
    }
    const openEnd = start + openLen;
    // 若开标签因属性出血被截断（未以 > 结束），补上 > 再平衡无意义——交由 repair 先修
    const lower = src.toLowerCase();
    const openTok = `<${tag.toLowerCase()}`;
    const closeTok = `</${tag.toLowerCase()}>`;
    let depth = 1;
    let i = openEnd;
    // 截断开标签时 openEnd 指向 `<`，正文从这里开始，depth 仍从 1 找闭合
    const startsInsideBleed = src[openEnd - 1] !== ">";
    if (startsInsideBleed) {
      // 开标签未正常结束：无法可靠配平，交给上层 repair
      return null;
    }
    while (i < src.length && depth > 0) {
      const nextOpen = lower.indexOf(openTok, i);
      const nextClose = lower.indexOf(closeTok, i);
      if (nextClose < 0) return null;
      if (nextOpen >= 0 && nextOpen < nextClose) {
        const after = lower[nextOpen + openTok.length];
        if (after === ">" || after === " " || after === "\n" || after === "\t") {
          depth += 1;
          i = nextOpen + openTok.length;
          continue;
        }
        i = nextOpen + openTok.length;
        continue;
      }
      depth -= 1;
      i = nextClose + closeTok.length;
    }
    if (depth !== 0) return null;
    let end = i;
    while (end < src.length && /\s/.test(src[end])) end += 1;
    return { start, end };
  }
  return null;
}

/** 取出某屏 section 的完整 HTML */
export function extractScreenSectionHtml(
  html: string,
  surfaceId: string,
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return "";
  const range = findTaggedBlockRange(html, "section", id);
  return range ? html.slice(range.start, range.end) : "";
}

/** 按 data-scope 标题取整页（样机申请同款：同名，或仅差页/页面/主页且唯一） */
export function extractScreenSectionByDataScope(
  html: string,
  scopeTitle: string,
): string {
  const title = String(scopeTitle || "").trim();
  if (!title || !html) return "";
  const src = String(html || "");
  const findByScopeValue = (want: string): string => {
    const scopeRe = new RegExp(
      `\\bdata-scope=["']${escapeRegExp(want)}["']`,
      "i",
    );
    let searchFrom = 0;
    while (searchFrom < src.length) {
      const slice = src.slice(searchFrom);
      const m = scopeRe.exec(slice);
      if (!m || m.index == null) return "";
      const attrPos = searchFrom + m.index;
      const start = src.lastIndexOf("<", attrPos);
      if (start < 0 || !/^<section\b/i.test(src.slice(start))) {
        searchFrom = attrPos + 1;
        continue;
      }
      const openLen = matchOpenTagLength(src, start);
      if (openLen < 0 || attrPos >= start + openLen) {
        searchFrom = attrPos + 1;
        continue;
      }
      // 内嵌整页表单不占用宿主影响范围
      const openTag = src.slice(start, start + openLen);
      if (
        /\bdata-pm-embedded=["']1["']/i.test(openTag) ||
        /\bdata-parent-screen=/i.test(openTag)
      ) {
        searchFrom = attrPos + 1;
        continue;
      }
      const range = findBalancedElementAt(src, "section", start);
      return range ? src.slice(range.start, range.end) : "";
    }
    return "";
  };

  const exact = findByScopeValue(title);
  if (exact) return exact;

  const allScopes = [
    ...src.matchAll(/\bdata-scope=["']([^"']+)["']/gi),
  ].map((m) => m[1]);
  const unique = [...new Set(allScopes.filter(Boolean))];
  const hits = unique.filter((s) => titlesCompatibleForScope(s, title));
  if (hits.length === 1) return findByScopeValue(hits[0]);
  if (hits.length > 1) {
    const longest = [...hits].sort((a, b) => b.length - a.length)[0];
    return findByScopeValue(longest);
  }
  return "";
}

/** 找到包含某组件 id 的最近一层 section HTML */
export function extractScreenSectionContainingBlockId(
  html: string,
  blockId: string,
): string {
  const found = findElementByDataPmBlockId(html, blockId);
  if (!found) return "";
  const before = html.slice(0, found.start);
  const openIdx = before.toLowerCase().lastIndexOf("<section");
  if (openIdx < 0) return "";
  const range = findBalancedElementAt(html, "section", openIdx);
  return range ? html.slice(range.start, range.end) : "";
}

/**
 * 压掉 AI 常写的虚高高度（min-height:800px / height:100vh），
 * 避免查询条件与列表之间被撑出大块空白。
 */
export function normalizePrototypeShellLayout(html: string): string {
  let next = String(html || "");
  if (!next.trim()) return next;
  // .app / .layout 等外壳：过大 min-height → 随内容
  next = next.replace(
    /(\.(?:app|layout|wrapper|page-wrap)\s*\{[^}]*?)min-height\s*:\s*(?:800|900|1000)px/gi,
    "$1min-height:100%",
  );
  // 主内容区：固定 100vh / 超大 min-height 会在缩放预览里留下空隙
  next = next.replace(
    /(\.(?:content|main-content|page-body|page-content)\s*\{)([^}]*)\}/gi,
    (_all, open: string, body: string) => {
      let b = body
        .replace(/height\s*:\s*calc\(\s*100vh[^)]*\)\s*;?/gi, "height:auto;")
        .replace(/height\s*:\s*100vh\s*;?/gi, "height:auto;")
        .replace(/min-height\s*:\s*(?:[6-9]\d{2}|1\d{3})px\s*;?/gi, "min-height:0;");
      return `${open}${b}}`;
    },
  );
  return next;
}

/** 是否为手拖标准壳（侧栏+主区 / 手机壳），而非 AI 自带 chrome */
function sectionHasHandBuiltShell(sectionHtml: string): boolean {
  return /\bpm-page-main\b|\bpm-mobile-main\b|\bpm-page-shell\b|\bpm-mobile-shell\b/i.test(
    sectionHtml || "",
  );
}

/**
 * 仅对手拖标准壳（含 pm-page-main / 手机壳）补 data-pm-builder=1。
 * AI 自带侧栏/顶栏的页面不要打标：预览会进 pm-builder-mode 藏掉壳子，看起来「样式全不对」。
 */
export function markBuilderSectionsFromBlocks(html: string): string {
  const src = String(html || "");
  if (!/data-pm-block-(?:id|type)\s*=/i.test(src)) return src;
  return src.replace(/<section\b([^>]*)>/gi, (full, attrs: string) => {
    if (!/\bscreen\b/i.test(attrs)) return full;
    if (/\bdata-pm-builder=/i.test(attrs)) return full;
    const id = attrs.match(/\bid=["']([^"']+)["']/i)?.[1];
    if (!id) return full;
    const section = extractScreenSectionHtml(src, id);
    if (!/data-pm-block-(?:id|type)\s*=/i.test(section)) return full;
    if (!sectionHasHandBuiltShell(section)) return full;
    return `<section${attrs} data-pm-builder="1">`;
  });
}

/**
 * 去掉误标在 AI 页面上的 data-pm-builder=1（常见于旧提示词强制打标）。
 * 保留手拖标准壳上的标记。
 */
export function stripSpuriousBuilderFlags(html: string): string {
  const src = String(html || "");
  if (!/\bdata-pm-builder\s*=/i.test(src)) return src;
  return src.replace(/<section\b([^>]*)>/gi, (full, attrs: string) => {
    if (!/\bscreen\b/i.test(attrs)) return full;
    if (!/\bdata-pm-builder\s*=\s*["']1["']/i.test(attrs)) return full;
    const id = attrs.match(/\bid=["']([^"']+)["']/i)?.[1];
    if (!id) return full;
    const section = extractScreenSectionHtml(src, id);
    // 标准 pm-page-shell 也可能只是 AI 沿用手建空屏后的整页产物，不能再
    // 单凭壳 class 保留 builder 标记；统一按 block 归属和实质正文判定。
    if (
      sectionHasHandBuiltShell(section) &&
      !isAiFullPageSurface(section)
    ) {
      return full;
    }
    const cleaned = String(attrs).replace(
      /\s*data-pm-builder\s*=\s*["'][^"']*["']/i,
      "",
    );
    return `<section${cleaned}>`;
  });
}

/**
 * 从疑似「整份快照 JSON 被误写入原型」的内容里抽出 prototype 字段（JSON 字符串值）。
 */
function extractPrototypeFromEmbeddedJson(src: string): string | null {
  const marker = '"prototype":"';
  const at = src.indexOf(marker);
  if (at < 0) return null;
  let i = at + marker.length;
  let out = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      const n = src[i + 1];
      if (n === undefined) break;
      if (n === "n") out += "\n";
      else if (n === "r") out += "\r";
      else if (n === "t") out += "\t";
      else if (n === '"' || n === "\\" || n === "/") out += n;
      else if (n === "u" && /^[0-9a-fA-F]{4}/.test(src.slice(i + 2, i + 6))) {
        out += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16));
        i += 6;
        continue;
      } else out += n;
      i += 2;
      continue;
    }
    if (ch === '"') break;
    out += ch;
    i += 1;
  }
  if (!/<!DOCTYPE html|<html[\s>]|class=["']screen\b/i.test(out)) return null;
  // 至少要有若干可解析属性，避免把偶然片段当整页
  if ((out.match(/\b(?:class|id)=["']/g) || []).length < 3) return null;
  return out;
}

/**
 * 把 JSON 风格过转义的 HTML（字面量 \"、\n）还原成可解析的标签属性。
 * 常见于库损坏/误把 snapshot JSON 写进原型字段后，属性变成 class=\"screen\"，
 * 导致 id/class 匹配失败、样式与影响范围全部错乱。
 */
export function repairEscapedPrototypeHtml(html: string): string {
  const src = String(html || "");
  if (!src) return src;

  const fromJson = extractPrototypeFromEmbeddedJson(src);
  if (fromJson) return fromJson;

  const escAttr = (src.match(/=\s*\\"/g) || []).length;
  const normalAttr = (src.match(/=\s*"/g) || []).length;
  if (escAttr < 8 || escAttr <= normalAttr) return src;

  let unescaped = "";
  try {
    // 内容本身已是 JSON 字符串体（含 \" \n），包一层引号再 parse
    unescaped = JSON.parse(`"${src.replace(/\u2028|\u2029/g, "")}"`) as string;
  } catch {
    unescaped = src
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) =>
        String.fromCharCode(parseInt(h, 16)),
      )
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"')
      .replace(/\\\//g, "/")
      .replace(/\\\\/g, "\\");
  }

  const nextClass = (unescaped.match(/class="/g) || []).length;
  const prevClass = normalAttr;
  if (nextClass >= 8 && nextClass > prevClass) return unescaped;
  return src;
}

/**
 * 纠正「UTF-8 被当成 Latin-1」类乱码（Ã/Â/å 等），仅在修复后中文明显变多时启用。
 */
export function repairUtf8Mojibake(html: string): string {
  const src = String(html || "");
  if (!src || !/[ÃÂåæçéèäøñ]/.test(src)) return src;
  const zhBefore = (src.match(/[\u4e00-\u9fff]/g) || []).length;
  try {
    // eslint-disable-next-line no-undef
    const bytes = Uint8Array.from(src, (ch) => ch.charCodeAt(0) & 0xff);
    const fixed = new TextDecoder("utf-8").decode(bytes);
    const zhAfter = (fixed.match(/[\u4e00-\u9fff]/g) || []).length;
    if (zhAfter >= zhBefore + 8 && !/�/.test(fixed)) return fixed;
  } catch {
    /* ignore */
  }
  return src;
}

/** 取出手建整页右侧主内容区内 HTML */
export function extractPmPageMainInner(sectionHtml: string): string {
  const src = String(sectionHtml || "");
  if (!src.trim()) return "";
  const m =
    src.match(
      /<main\b[^>]*\bdata-pm-content=["']1["'][^>]*>([\s\S]*?)<\/main>/i,
    ) ||
    src.match(
      /<main\b[^>]*\bclass=["'][^"']*\bpm-page-main\b[^"']*["'][^>]*>([\s\S]*?)<\/main>/i,
    ) ||
    src.match(
      /<main\b[^>]*\bclass=["'][^"']*\bpm-mobile-main\b[^"']*["'][^>]*>([\s\S]*?)<\/main>/i,
    );
  // 主区绝不该含底栏；历史脏数据会把 tabbar 叠进 main，保存一次就多一个「首页」
  return stripMobileTabbars(m?.[1] ?? "");
}

/** 去掉移动端底栏（可有多份残留） */
function stripMobileTabbars(html: string): string {
  return removeElementsByOpenPattern(
    String(html || ""),
    /<(nav)\b([^>]*\bpm-mobile-tabbar\b[^>]*)>/gi,
  );
}

/**
 * 判断纯文本是否像列表底部分页器
 */
export function looksLikePaginationText(raw: string): boolean {
  const t = String(raw || "")
    .replace(/<[^>]+>/g, "")
    .replace(/[\s\u00a0]+/g, "")
    .replace(/&nbsp;/gi, "");
  if (!t) return false;
  // “共 N 条订单/记录”常是列表工具栏里的业务总数，不能单独视作分页器。
  // 至少还要出现页容量、跳页或翻页信号，才允许按分页文案删除。
  const hasTotal = /共\d+条/.test(t);
  const hasPageSize = /\d+条\/?页|每页\d+条/.test(t);
  const hasJump = /前往\d*页|跳至\d*页/.test(t);
  const hasTurn = /(上一页|下一页|尾页)/.test(t) && /\d/.test(t);
  if (hasTotal && (hasPageSize || hasJump || hasTurn)) return true;
  if (/\d+条\/?页/.test(t)) return true;
  if (/每页\d+条/.test(t)) return true;
  if (/前往\d*页|跳至\d*页/.test(t)) return true;
  // 不要单凭「首页」判断：小程序底栏也常写「首页」，会误删整页
  if (/(上一页|下一页|尾页)/.test(t) && /\d/.test(t)) return true;
  if (
    /首页/.test(t) &&
    /(上一页|下一页|尾页|共\d+条|\d+条\/?页|前往\d*页)/.test(t)
  ) {
    return true;
  }
  if (
    t.length >= 4 &&
    t.length <= 40 &&
    /^[\d.<….\-<>&lt;&gt;]+$/i.test(t) &&
    (t.match(/\d/g) || []).length >= 3
  ) {
    return true;
  }
  const keys = (t.match(/共\d*条|条\/?页|每页|前往|上一页|下一页/g) || []).length;
  return keys >= 2 && t.length < 100;
}

/**
 * 按 HTML 平衡边界删除“文本像分页器”的节点。
 * 必须从内向外处理：先删真正的 pagination，父级工具栏随后不再包含分页文案，
 * 避免旧版非贪婪正则从父 div 开始、在第一个子 div 处结束而留下孤儿闭合标签。
 */
function removeElementsMatchingPaginationText(html: string): string {
  let s = String(html || "");
  const openRe = /<(div|nav|ul|ol|p|span|li|aside)\b[^>]*>/gi;
  const opens: Array<{ tag: string; index: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index == null || /\/\s*>$/.test(m[0])) continue;
    opens.push({ tag: m[1] || "div", index: m.index });
  }
  for (let i = opens.length - 1; i >= 0; i--) {
    const item = opens[i];
    const range = findBalancedElementAt(s, item.tag, item.index);
    if (!range) continue;
    const block = s.slice(range.start, range.end);
    const openEnd = block.indexOf(">");
    const closeStart = block.toLowerCase().lastIndexOf(`</${item.tag.toLowerCase()}>`);
    if (openEnd < 0 || closeStart <= openEnd) continue;
    const body = block.slice(openEnd + 1, closeStart);
    // 文案兜底只能处理小型、无业务结构的叶子壳。包含整屏、主区、表格或表单的
    // 父容器即使内部出现分页文字，也绝不能整块删除。
    if (
      block.length > 1600 ||
      /<(?:section|main|table|thead|tbody|tr|form)\b/i.test(body)
    ) {
      continue;
    }
    if (!looksLikePaginationText(body)) continue;
    s = s.slice(0, range.start) + s.slice(range.end);
  }
  return s;
}

/** 按打开标签正则删除成对元素（找不到闭合则跳过该处，避免死循环） */
function removeElementsByOpenPattern(html: string, openRe: RegExp): string {
  let s = String(html || "");
  let guard = 0;
  while (guard++ < 80) {
    openRe.lastIndex = 0;
    const m = openRe.exec(s);
    if (!m || m.index == null) break;
    const tag = m[1] || "div";
    const range = findBalancedElementAt(s, tag, m.index);
    if (!range) {
      // 破损节点：至少删掉开标签，避免卡死
      s = s.slice(0, m.index) + s.slice(m.index + m[0].length);
      continue;
    }
    s = s.slice(0, range.start) + s.slice(range.end);
  }
  return s;
}

/**
 * 写入主区前清洗 freeHtml / 主区噪声：分页底栏、整页壳、截坏标签。
 */
export function sanitizeInjectedFreeHtml(raw: string): string {
  let s = String(raw || "").trim();
  if (!s) return "";
  // 误带的整页壳
  s = s.replace(/<!DOCTYPE[^>]*>/gi, "");
  s = s.replace(/<\/?(?:html|head|body|main|section)\b[^>]*>/gi, "");
  s = s.replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "");
  s = purgePrototypeChromeNoise(s);
  s = s.replace(/<(div|p|span|nav|ul|ol|li)\b[^>]*>\s*<\/\1>/gi, "");
  s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  // 去壳后若只剩空洞闭合标签
  s = s.replace(/^(?:\s*<\/div>\s*)+|(?:\s*<\/div>\s*)+$/gi, "").trim();
  if (!s || !/[0-9A-Za-z\u4e00-\u9fff]/.test(s)) return "";
  if (looksLikePaginationText(s)) return "";
  return s;
}

/** 写入主区的 AI 自由 HTML：清洗并打上不可删标记 */
export function markAiFreeHtml(raw: string): string {
  const inner = sanitizeInjectedFreeHtml(raw);
  if (!inner) return "";
  if (/\bdata-pm-ai=["']1["']/i.test(inner) || /\bpm-ai-free\b/i.test(inner)) {
    return inner;
  }
  return `<div class="pm-ai-free" data-pm-ai="1" data-pm-ai-label="AI生成" title="AI生成（不可删除）">${inner}</div>`;
}

/**
 * 修复会提前关掉外层 .content（常带 flex:1）的「孤儿 </div>」。
 * 典型：tab 按钮丢了 `<div class="tabs">` 却留着闭合标签 → 查询条件上方被撑出大块空白；
 * 操作行后多一个 </div> → 按钮与列表之间大空隙。
 */
export function repairOrphanSurfaceClosures(html: string): string {
  let s = String(html || "");
  if (!s) return s;

  // screen 正文以 tab-btn 开头、却只有 </div>：补回 <div class="tabs">
  s = s.replace(
    /(<section\b[^>]*>)\s*((?:<button\b[^>]*\btab-btn\b[^>]*>[\s\S]*?<\/button>\s*)+)(<\/div>)/gi,
    "$1\n<div class=\"tabs\">\n$2</div>",
  );

  // 任意位置：tab-btn 串 + </div> + 查询卡，且向前看不到未闭合的 .tabs → 补包装
  s = s.replace(
    /((?:<button\b[^>]*\btab-btn\b[^>]*>[\s\S]*?<\/button>\s*)+)<\/div>(\s*<div\b[^>]*(?:\bcard\b[^>]*data-pm-block-type=["']query["']|data-pm-block-type=["']query["']))/gi,
    (full, buttons: string, after: string, offset: number, src: string) => {
      const before = src.slice(Math.max(0, offset - 160), offset);
      const tabsAt = before.toLowerCase().lastIndexOf("tabs");
      if (tabsAt >= 0) {
        const fromTabs = before.slice(Math.max(0, before.toLowerCase().lastIndexOf("<div", tabsAt)));
        if (/<div\b[^>]*\btabs\b/i.test(fromTabs) && !/<\/div>/i.test(fromTabs)) {
          return full; // 已在 .tabs 内，这个 </div> 是正常闭合
        }
      }
      return `<div class="tabs">\n${buttons}</div>${after}`;
    },
  );

  // 已有 tabs 后再多一个 </div>（只认查询卡；tabs 内不允许嵌套 div，防止跨页回溯）
  s = s.replace(
    /(<div\b[^>]*\btabs\b[^>]*>(?:(?!<\/div>)[\s\S])*<\/div>)\s*<\/div>(\s*<div\b[^>]*\bdata-pm-block-type=["']query["'])/gi,
    "$1$2",
  );

  // 操作行后多余 </div>（列表前）。
  // 操作行内不允许再套 div，否则 [\s\S]*? 会跨页回溯，把后面某页查询卡的 </div> 误删，
  // 列表嵌进查询卡 → 规范化反复改 HTML → 原型区一直闪。
  s = s.replace(
    /(<div\b[^>]*\bpm-action-row\b[^>]*>(?:(?!<\/div>)[\s\S])*<\/div>)\s*<\/div>(\s*<div\b[^>]*\bdata-pm-block-type=["'](?:table|query)["'])/gi,
    (full, row: string, after: string, offset: number, src: string) => {
      if (isClosingParentQueryCard(src, offset)) return full;
      return `${row}\n${after}`;
    },
  );

  return s;
}

/** action-row 仍位于未闭合的 query 卡内时，其后 </div> 是宿主卡闭合 */
function isClosingParentQueryCard(html: string, actionRowOffset: number): boolean {
  const before = String(html || "").slice(0, Math.max(0, actionRowOffset));
  const markers = [
    ...before.matchAll(/\bdata-pm-block-type=["']query["']/gi),
  ];
  if (!markers.length) return false;
  const last = markers[markers.length - 1];
  const attrAt = last.index ?? -1;
  if (attrAt < 0) return false;
  const openStart = before.lastIndexOf("<div", attrAt);
  if (openStart < 0) return false;
  const slice = before.slice(openStart);
  let depth = 0;
  const tokRe = /<\/?div\b[^>]*>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tokRe.exec(slice))) {
    const tok = tm[0];
    if (/^<\//.test(tok)) depth -= 1;
    else if (!/\/\s*>$/.test(tok)) depth += 1;
  }
  return depth > 0;
}

/** AI 常见「应并列却漏写闭合」的条目 class（同 class 连续出现时先合上一个） */
const IMPLIED_SIBLING_DIV_CLASSES = new Set([
  "metric-card",
  "stat-card",
  "kpi-card",
  "info-item",
  "filter-item",
  "form-item",
  "rank-row",
  "lg-row",
  "bar-col",
  "step-item",
  "timeline-item",
  "summary-item",
]);

function classListFromOpenTag(tag: string): string[] {
  const m = String(tag || "").match(/\bclass\s*=\s*["']([^"']*)["']/i);
  if (!m) return [];
  return m[1]
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean);
}

function siblingClassOf(classes: string[]): string | null {
  for (const c of classes) {
    if (IMPLIED_SIBLING_DIV_CLASSES.has(c)) return c;
  }
  return null;
}

/**
 * 补上「同级条目」漏写的 </div>。
 * 典型：看板 metric-card / 详情 info-item 未闭合就开下一个 → 卡片互相嵌套、栅格塌掉。
 * 须在 repairScreenInnerDivBalance 之前执行（否则会先删掉本用于合卡的 </div>）。
 */
export function repairImpliedSiblingDivClosures(html: string): string {
  const src = String(html || "");
  if (!src.trim()) return src;
  let out = "";
  let last = 0;
  const stack: string[][] = [];
  const re = /<\/?div\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out += src.slice(last, m.index);
    const tok = m[0];
    const isClose = /^<\//.test(tok);
    const selfClose = /\/\s*>$/.test(tok);
    if (isClose) {
      if (stack.length) stack.pop();
      out += tok;
    } else if (selfClose) {
      out += tok;
    } else {
      const classes = classListFromOpenTag(tok);
      const sib = siblingClassOf(classes);
      while (sib && stack.length) {
        const top = stack[stack.length - 1];
        if (!top.includes(sib)) break;
        out += "</div>";
        stack.pop();
      }
      stack.push(classes);
      out += tok;
    }
    last = m.index + tok.length;
  }
  out += src.slice(last);
  return out;
}

/**
 * 重建「只剩月份标签」的残缺柱状图（AI 常丢掉 .bar-chart/.bar-col/.bar，只留 b-label + 孤儿 </div>）。
 */
export function repairBareChartLabelSeries(html: string): string {
  let s = String(html || "");
  if (!s.trim() || !/\bb-label\b/i.test(s)) return s;
  return s.replace(
    /(<div\b[^>]*\bchart-title\b[^>]*>[\s\S]*?<\/div>)\s*((?:<div\b[^>]*\bb-label\b[^>]*>[\s\S]*?<\/div>\s*(?:<\/div>\s*)*){2,})/gi,
    (full, title: string, labelsBlock: string) => {
      if (/\bbar-chart\b|\bbar-col\b/i.test(labelsBlock)) return full;
      const labels = [
        ...labelsBlock.matchAll(
          /<div\b[^>]*\bb-label\b[^>]*>([\s\S]*?)<\/div>/gi,
        ),
      ];
      if (labels.length < 2) return full;
      const cols = labels
        .map((lm, i) => {
          const text = String(lm[1] || "")
            .replace(/<[^>]+>/g, "")
            .trim();
          const h = 32 + ((i * 19) % 58);
          return `<div class="bar-col"><div class="bar" style="height:${h}%"></div><div class="b-label">${text}</div></div>`;
        })
        .join("\n");
      return `${title}\n<div class="bar-chart">\n${cols}\n</div>`;
    },
  );
}

/**
 * donut-wrap 有图例却没有 .donut 时补一枚（用页面已有 conic-gradient 样式）。
 */
export function repairEmptyDonutCharts(html: string): string {
  let s = String(html || "");
  if (!/\bdonut-wrap\b/i.test(s)) return s;
  const openRe = /<div\b[^>]*\bdonut-wrap\b[^>]*>/gi;
  const opens: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index != null) opens.push(m.index);
  }
  for (let i = opens.length - 1; i >= 0; i--) {
    const range = findBalancedElementAt(s, "div", opens[i]);
    if (!range) continue;
    const block = s.slice(range.start, range.end);
    const openTag = block.match(/^<div\b[^>]*>/i)?.[0] || "";
    const closeIdx = block.toLowerCase().lastIndexOf("</div>");
    if (!openTag || closeIdx < 0) continue;
    const inner = block.slice(openTag.length, closeIdx);
    // 注意：donut-legend 含 "donut" 子串，必须按 class token 精确判断
    if (/class=["'](?:[^"']*\s)?donut(?:\s[^"']*)?["']/i.test(inner)) continue;
    if (!/\bdonut-legend\b|\blg-row\b/i.test(inner)) continue;
    const next = `${openTag}\n<div class="donut" aria-hidden="true"></div>\n${inner}</div>`;
    s = s.slice(0, range.start) + next + s.slice(range.end);
  }
  return s;
}

/**
 * 详情 info-item 只有标签没有值时补占位，避免栅格出现空洞。
 */
export function repairEmptyInfoItems(html: string): string {
  let s = String(html || "");
  if (!/\binfo-item\b/i.test(s)) return s;
  const openRe = /<div\b[^>]*\binfo-item\b[^>]*>/gi;
  const opens: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index != null) opens.push(m.index);
  }
  for (let i = opens.length - 1; i >= 0; i--) {
    const range = findBalancedElementAt(s, "div", opens[i]);
    if (!range) continue;
    const block = s.slice(range.start, range.end);
    if (/\bi-value\b/i.test(block)) continue;
    if (!/\bi-label\b/i.test(block)) continue;
    const closeIdx = block.toLowerCase().lastIndexOf("</div>");
    if (closeIdx < 0) continue;
    const next =
      block.slice(0, closeIdx) + `<div class="i-value">—</div>` + block.slice(closeIdx);
    s = s.slice(0, range.start) + next + s.slice(range.end);
  }
  return s;
}

/** 判断某位置是否落在手建整页（data-pm-builder=1）内——手建页禁止被全页 AI 结构修复改写 */
function isInsideHandBuiltScreen(html: string, index: number): boolean {
  const before = String(html || "").slice(0, Math.max(0, index));
  const lastSection = before.toLowerCase().lastIndexOf("<section");
  if (lastSection < 0) return false;
  const openEnd = before.indexOf(">", lastSection);
  if (openEnd < 0) return false;
  const openTag = before.slice(lastSection, openEnd + 1);
  return (
    /\bscreen\b/i.test(openTag) && /\bdata-pm-builder=["']1["']/i.test(openTag)
  );
}

/**
 * 查询按钮若误写在 filter-grid 内，挪到网格外（与手拖标准一致，避免和 4 列网格抢格）。
 * 必须用成对定位：旧版正则会把「已在网格外的 filter-actions」误当成在网格内，
 * 多插一层 </div> 并拆散卡片，保存后再合并就会留下两组「查询/重置」。
 * 手建整页（data-pm-builder=1）跳过，避免保存其它影响范围时被连带改写。
 */
export function repairQueryActionsOutsideGrid(html: string): string {
  let s = String(html || "");
  if (!/\bfilter-grid\b/i.test(s) || !/\bfilter-actions\b/i.test(s)) return s;

  const openRe = /<div\b[^>]*\bfilter-grid\b[^>]*>/gi;
  const opens: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index != null) opens.push(m.index);
  }

  for (let i = opens.length - 1; i >= 0; i--) {
    const gridStart = opens[i];
    if (isInsideHandBuiltScreen(s, gridStart)) continue;
    const gridRange = findBalancedElementAt(s, "div", gridStart);
    if (!gridRange) continue;
    const gridHtml = s.slice(gridRange.start, gridRange.end);
    const actionsOpen = /<div\b[^>]*\bfilter-actions\b[^>]*>/i.exec(gridHtml);
    if (!actionsOpen || actionsOpen.index == null) continue;
    const actionsAbs = gridRange.start + actionsOpen.index;
    const actionsRange = findBalancedElementAt(s, "div", actionsAbs);
    if (!actionsRange) continue;
    // 必须整块落在 filter-grid 内部；已在网格外的不要动
    if (
      actionsRange.start < gridRange.start ||
      actionsRange.end > gridRange.end
    ) {
      continue;
    }
    const actionsHtml = s.slice(actionsRange.start, actionsRange.end);
    let next = s.slice(0, actionsRange.start) + s.slice(actionsRange.end);
    const newGrid = findBalancedElementAt(next, "div", gridStart);
    if (!newGrid) continue;
    next =
      next.slice(0, newGrid.end) + actionsHtml + next.slice(newGrid.end);
    s = next;
  }
  return s;
}

const DEFAULT_QUERY_FILTER_ACTIONS_HTML =
  `<div class="filter-actions"><button type="button" class="btn btn-primary">查询</button><button type="button" class="btn">重置</button></div>`;

/** 查询卡片后是否紧跟孤儿筛选项/按钮 */
function measureTrailingQueryOrphans(
  html: string,
  blockEnd: number,
): number {
  let consumed = 0;
  const after = html.slice(blockEnd);
  while (true) {
    const rest = after.slice(consumed);
    const lead = rest.match(/^\s*/)?.[0] || "";
    const at = blockEnd + consumed + lead.length;
    if (at >= html.length) break;
    if (
      /^<(?:section|main|aside|nav|header)\b/i.test(html.slice(at)) ||
      /^<div\b[^>]*\b(?:pm-block|pm-action-row|data-pm-block-|filter-grid)\b/i.test(
        html.slice(at, at + 220),
      ) ||
      /^<div\b[^>]*\bclass=["'][^"']*\bcard\b[^"']*["'][^>]*\bdata-pm-block-/i.test(
        html.slice(at, at + 280),
      )
    ) {
      break;
    }
    const open = html.slice(at).match(/^<div\b[^>]*>/i);
    if (!open) break;
    const isActions = /\bfilter-actions\b/i.test(open[0]);
    const isItem = /\bfilter-item\b/i.test(open[0]);
    if (!isActions && !isItem) break;
    const ar = findBalancedElementAt(html, "div", at);
    if (!ar) break;
    if (isActions) {
      const orphanHtml = html.slice(ar.start, ar.end);
      if (!/>(?:查询|重置|搜索)\s*</.test(orphanHtml)) break;
    }
    consumed = ar.end - blockEnd;
  }
  return consumed;
}

/**
 * 每个查询组件只保留一组「查询/重置」：
 * - 已规范（仅一组、无卡片外残留）则不动——避免保存 A 屏时重写全文档
 * - 去掉卡片内多余的 filter-actions / 卡片后孤儿按钮
 */
export function normalizeQueryBlockActions(html: string): string {
  let s = String(html || "");
  if (!/\bdata-pm-block-type=["']query["']/i.test(s)) return s;

  const openRe =
    /<div\b[^>]*\bdata-pm-block-type=["']query["'][^>]*>/gi;
  const opens: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index != null) opens.push(m.index);
  }

  for (let i = opens.length - 1; i >= 0; i--) {
    const range = findBalancedElementAt(s, "div", opens[i]);
    if (!range) continue;
    let block = s.slice(range.start, range.end);
    // 移动端 WeUI 查询条自带搜索钮，不注入 Web 的 filter-actions
    if (/\bpm-mq\b/i.test(block)) {
      continue;
    }

    const consumed = measureTrailingQueryOrphans(s, range.end);
    const faCount = (block.match(/\bfilter-actions\b/gi) || []).length;
    // 已健康：恰好一组、无孤儿。即使按钮仍在 grid 内也不在保存链路里整页挪动
    if (faCount === 1 && consumed === 0) {
      continue;
    }
    // 无 grid、无按钮、无孤儿：不是 Web 标准查询卡，别注入
    if (faCount === 0 && consumed === 0 && !/\bfilter-grid\b/i.test(block)) {
      continue;
    }

    // 去掉卡片内已有 filter-actions
    const innerOpens: number[] = [];
    const innerRe = /<div\b[^>]*\bfilter-actions\b[^>]*>/gi;
    let im: RegExpExecArray | null;
    while ((im = innerRe.exec(block))) {
      if (im.index != null) innerOpens.push(im.index);
    }
    for (let j = innerOpens.length - 1; j >= 0; j--) {
      const ir = findBalancedElementAt(block, "div", innerOpens[j]);
      if (!ir) continue;
      block = block.slice(0, ir.start) + block.slice(ir.end);
    }

    if (/\bfilter-grid\b/i.test(block) || consumed > 0 || innerOpens.length > 0) {
      const closeIdx = block.toLowerCase().lastIndexOf("</div>");
      if (closeIdx >= 0) {
        block =
          block.slice(0, closeIdx) +
          DEFAULT_QUERY_FILTER_ACTIONS_HTML +
          block.slice(closeIdx);
      }
    }

    s = s.slice(0, range.start) + block + s.slice(range.end + consumed);
  }
  return s;
}

/** 只对指定屏/节点做查询按钮归一，避免改写其它影响范围 */
export function normalizeQueryBlockActionsInSurface(
  html: string,
  surfaceId: string,
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return html;
  const range =
    findTaggedBlockRange(html, "section", id) ||
    findTaggedBlockRange(html, "div", id);
  if (!range) return html;
  const chunk = html.slice(range.start, range.end);
  const nextChunk = normalizeQueryBlockActions(chunk);
  if (nextChunk === chunk) return html;
  return html.slice(0, range.start) + nextChunk + html.slice(range.end);
}

/** AI 壳 + 组件混排时的结构修复流水线（顺序固定） */
export function repairAiComponentStructure(html: string): string {
  let s = String(html || "");
  if (!s.trim()) return s;
  s = repairImpliedSiblingDivClosures(s);
  s = repairBareChartLabelSeries(s);
  s = repairEmptyDonutCharts(s);
  s = repairEmptyInfoItems(s);
  s = repairQueryActionsOutsideGrid(s);
  s = normalizeQueryBlockActions(s);
  s = repairScreenInnerDivBalance(s);
  return s;
}

/**
 * 平衡每个 `.screen` 内部的 div。
 * AI 按组件生成看板/图表时常见「多写 </div>」：孤儿闭合会按 HTML5 规则提前关掉外层
 * `.content` / `.main` / `.app`，把统计卡甩到 `.screen` 外 → 每页都看得见统计且版式乱掉。
 * 策略：屏内深度为 0 时丢弃多余 `</div>`；结束时补齐未闭合的 `</div>`。
 */
export function repairScreenInnerDivBalance(html: string): string {
  let s = String(html || "");
  if (!s.trim()) return s;
  const openRe = /<section\b([^>]*)>/gi;
  const opens: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index == null) continue;
    if (!/\bclass\s*=\s*["'][^"']*\bscreen\b/i.test(m[1] || "")) continue;
    opens.push(m.index);
  }
  for (let i = opens.length - 1; i >= 0; i--) {
    const range = findBalancedElementAt(s, "section", opens[i]);
    if (!range) continue;
    const section = s.slice(range.start, range.end);
    const fixed = balanceDivsInsideScreenSection(section);
    if (fixed !== section) {
      s = s.slice(0, range.start) + fixed + s.slice(range.end);
    }
  }
  return s;
}

function balanceDivsInsideScreenSection(sectionHtml: string): string {
  const openMatch = String(sectionHtml || "").match(/^<section\b[^>]*>/i);
  if (!openMatch) return sectionHtml;
  const closeIdx = sectionHtml.toLowerCase().lastIndexOf("</section>");
  if (closeIdx < 0) return sectionHtml;
  const openTag = openMatch[0];
  const inner = sectionHtml.slice(openTag.length, closeIdx);
  const tail = sectionHtml.slice(closeIdx);

  let out = "";
  let depth = 0;
  const tokenRe = /<\/?div\b[^>]*>/gi;
  let last = 0;
  let tm: RegExpExecArray | null;
  while ((tm = tokenRe.exec(inner))) {
    out += inner.slice(last, tm.index);
    const tok = tm[0];
    const isClose = /^<\//.test(tok);
    const selfClose = /\/\s*>$/.test(tok);
    if (isClose) {
      if (depth <= 0) {
        // 孤儿闭合：丢掉，避免逃出本屏关掉外层壳
        last = tm.index + tok.length;
        continue;
      }
      depth -= 1;
      out += tok;
    } else if (selfClose) {
      out += tok;
    } else {
      depth += 1;
      out += tok;
    }
    last = tm.index + tok.length;
  }
  out += inner.slice(last);
  if (depth > 0) out += `\n${"</div>".repeat(depth)}`;
  return openTag + out + tail;
}

/**
 * 中和 AI 自写 `<style>` 里与组件/预览壳冲突的 `.screen` display 规则。
 * 显隐由 `data-pm-builder-css` / sanitize 统一负责；AI 的 `display:block|none` 会冲掉 flex 布局。
 */
export function neutralizeAiScreenDisplayRules(html: string): string {
  let s = String(html || "");
  if (!s.trim()) return s;
  return s.replace(
    /<style\b([^>]*)>([\s\S]*?)<\/style>/gi,
    (full, attrs: string, css: string) => {
      const a = String(attrs || "");
      if (/\bdata-pm-builder-css\b/i.test(a)) return full;
      if (/\bdata-pm-sanitize-overlays/i.test(a)) return full;
      if (/\bdata-pm-ai-screen-neutralized\b/i.test(a)) return full;
      if (!/\.screen\b/i.test(css)) return full;
      let touched = false;
      const next = String(css).replace(
        /\.screen(?:\.active(?:[^{]*))?\s*\{([^}]*)\}/gi,
        (rule, body: string) => {
          touched = true;
          const brace = rule.indexOf("{");
          const sel = brace >= 0 ? rule.slice(0, brace).trim() : rule;
          // 保留 .screen.active 的 display（flex 布局页）；只剥离裸 .screen 的 display
          if (/\.screen\.active\b/i.test(sel)) return rule;
          const cleaned = String(body)
            .replace(/display\s*:\s*[^;]+;?/gi, "")
            .replace(/;\s*;/g, ";")
            .trim()
            .replace(/^;|;$/g, "");
          if (!cleaned) return `/* pm:neutralized ${sel.trim()} display */`;
          return `${sel}{${cleaned}}`;
        },
      );
      if (!touched) return full;
      const attrsOut = /\bdata-pm-ai-screen-neutralized\b/i.test(a)
        ? a
        : `${a} data-pm-ai-screen-neutralized="1"`;
      return `<style${attrsOut}>${next}</style>`;
    },
  );
}

/**
 * 从整份原型 HTML 彻底清除分页器 / 破损标签 / 主区内误嵌套的 page-shell。
 * 不依赖 main 成对（旧稿常有 `ain>` 截断），可安全对已落库原型反复调用。
 */
export function purgePrototypeChromeNoise(html: string): string {
  let s = String(html || "");
  if (!s) return s;

  // 0) 组件外科合并后残留：破碎标签、操作行后多余 </div>（会造成按钮与列表大空隙）
  s = s.replace(/\/\s*<\/em>[^<\n]*">\s*/gi, "");
  s = s.replace(/<\/?em>/gi, "");
  s = repairOrphanSurfaceClosures(s);
  s = repairAiComponentStructure(s);

  // 1) class 含 pagination / pager 的整块节点
  s = removeElementsByOpenPattern(
    s,
    /<(div|nav|ul|ol)\b([^>]*\b(?:pagination|ant-pagination|el-pagination|pm-pagination|pager|page-bar|pagebar)\b[^>]*)>/gi,
  );

  // 2) 文案像分页的块（含嵌套 span）；用平衡边界删除，禁止破坏父工具栏。
  // 故意不含 section：整页（尤其移动端底栏含「首页」）绝不能当分页删掉。
  s = removeElementsMatchingPaginationText(s);

  // 3) 残留纯文本分页串（需同时像「共N条 + 条/页 / 前往」组合，避免误伤「共 0 条」状态文案）
  s = s.replace(
    /共\s*[\d,]+\s*条[\s\S]{0,100}?(?:\d+\s*条\s*\/\s*页|每\s*页[\s\S]{0,20}?\d+\s*条)/gi,
    "",
  );
  s = s.replace(/\d+\s*条\s*\/\s*页/gi, "");
  s = s.replace(/每\s*页\s*(显示)?\s*\d+\s*条/gi, "");
  s = s.replace(/前往\s*\d*\s*页/gi, "");
  s = s.replace(/跳至\s*\d*\s*页/gi, "");
  // 「前往」与「页」被拆成多个 span 时
  s = s.replace(
    /<span\b[^>]*>\s*前往\s*<\/span>\s*<span\b[^>]*>\s*\d*\s*<\/span>\s*<span\b[^>]*>\s*页\s*<\/span>/gi,
    "",
  );
  // 分页页码 span；绝不能误伤快捷角标 / 状态徽标等业务数字
  s = s.replace(
    /<span\b([^>]*)>\s*(?:&lt;|&gt;|[<>]|…|\.\.\.|\d+)\s*<\/span>/gi,
    (full, attrs: string) => {
      const a = String(attrs || "");
      if (
        /\bpm-shortcut-badge\b/i.test(a) ||
        /\bpm-mp-form-badge\b/i.test(a) ||
        /\bpm-badge\b/i.test(a) ||
        /\bdata-pm-/i.test(a)
      ) {
        return full;
      }
      const t = full.replace(/<[^>]+>/g, "").trim();
      if (/^(\d+|<|>|…|\.\.\.|&lt;|&gt;)$/i.test(t)) return "";
      return full;
    },
  );

  // 4) 截坏的 </main> → ain>（勿误伤真正的 </main>）
  s = s.replace(/(?:^|[\s"'>;])\/?ain\s*>/gi, " ");
  s = s.replace(/(^|[^A-Za-z/])ain\s*>/gi, "$1");

  // 5) 主区内误嵌套的第二层 pm-page-shell（成对剥壳；破损时启发式）
  for (let pass = 0; pass < 4; pass++) {
    const before = s;
    s = s.replace(
      /(<main\b[^>]*(?:\bpm-page-main\b|data-pm-content)[^>]*>)([\s\S]*?)(<\/main>)/gi,
      (_full, open: string, inner: string, close: string) => {
        if (!/\bpm-page-shell\b/i.test(inner) && !/<main\b/i.test(inner)) {
          return open + inner + close;
        }
        let body = inner;
        const shellOpen = /<div\b[^>]*\bpm-page-shell\b[^>]*>/i.exec(body);
        if (shellOpen && shellOpen.index != null) {
          const shellRange = findBalancedElementAt(
            body,
            "div",
            shellOpen.index,
          );
          if (shellRange) {
            const openLen = shellOpen[0].length;
            let kids = body
              .slice(shellRange.start + openLen, shellRange.end)
              .replace(/\s*<\/div>\s*$/i, "");
            kids = kids.replace(/<\/?main\b[^>]*>/gi, "");
            body =
              body.slice(0, shellRange.start) +
              kids +
              body.slice(shellRange.end);
          } else {
            body = body.replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "");
            body = body.replace(/<\/?main\b[^>]*>/gi, "");
            body = dropExcessClosingDivs(body);
          }
        } else {
          body = body.replace(/<\/?main\b[^>]*>/gi, "");
        }
        return open + body + close;
      },
    );
    if (s === before) break;
  }

  s = s.replace(/<(div|p|span|nav|ul|ol|li)\b[^>]*>\s*<\/\1>/gi, "");
  // 删除噪声发生在首轮结构修复之后；末尾再平衡一次，防止历史脏节点留下孤儿闭合。
  s = repairScreenInnerDivBalance(s);
  return repairPrototypeSurfaceLayout(s);
}

/** AI HTML 独占整页时，系统组件清理不得重编译页面壳。 */
export function isAiFullPageSurface(surfaceHtml: string): boolean {
  const source = String(surfaceHtml || "").trimStart();
  const open = source.slice(0, source.indexOf(">") + 1);
  if (/\bdata-pm-ai-page\s*=\s*["']?1["']?/i.test(open)) return true;
  const hasBuilderMarker =
    /\bdata-pm-builder\s*=\s*["']?1["']?/i.test(open);
  const hasOwnedBlocks = /\bdata-pm-block-id\s*=/i.test(source);
  if (hasOwnedBlocks) return false;

  if (hasBuilderMarker) {
    // 历史的自由生成链路会沿用手建空屏的 section 开标签，因此可能同时
    // 带 data-pm-builder=1，但正文已经被 AI 整页源码替换。真正的手拖页
    // 只要有内容就一定有 data-pm-block-id；没有归属 block、主区却存在
    // 实质内容时必须按 AI 整页处理，避免空 bindings 把 AI 侧栏重编译为空。
    const looksLikeRewrittenFullPage =
      /\bdata-pm-node-id\s*=/i.test(source) ||
      (/\bpm-page-shell\b/i.test(source) &&
        /\b(?:pm-page-main|data-pm-content)\b/i.test(source));
    // 旧系统组件 fixture/历史稿可能只有 data-pm-builder，没有标准壳和
    // block 归属；继续交给原组件修复链路，不能仅凭 table/button 误判。
    if (!looksLikeRewrittenFullPage) return false;

    const main =
      source.match(
        /<main\b[^>]*\b(?:data-pm-content\s*=|class\s*=\s*["'][^"']*\bpm-page-main\b)[^>]*>([\s\S]*?)<\/main>/i,
      )?.[1] || "";
    const content = main || source;
    const withoutAssets = content
      .replace(/<style\b[\s\S]*?<\/style>/gi, "")
      .replace(/<script\b[\s\S]*?<\/script>/gi, "");
    const visibleText = withoutAssets
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/\s+/g, "")
      .trim();
    const hasRichContent =
      /<(?:header|article|table|form|button|input|select|textarea|h[1-6])\b/i.test(
        withoutAssets,
      );
    return visibleText.length > 0 || hasRichContent;
  }
  // 兼容首次 AI 自由生成的历史稿：旧链路未补 data-pm-ai-page，但整屏没有
  // 任何系统组件归属标记。此类页面也必须按 AI 整页保护，不能自动清洗。
  return true;
}

function mapScreenSurfaceHtml(
  html: string,
  surfaceId: string,
  transform: (surfaceHtml: string) => string,
): string {
  const id = String(surfaceId || "").trim();
  if (!id) return html;
  const range = findTaggedBlockRange(String(html || ""), "section", id);
  if (!range) return html;
  const before = String(html || "");
  const surface = before.slice(range.start, range.end);
  const nextSurface = transform(surface);
  if (nextSurface === surface) return before;
  return before.slice(0, range.start) + nextSurface + before.slice(range.end);
}

/** 只清理指定 screen，确保系统组件编辑不会改写其它影响范围。 */
export function repairBuilderPrototypeSurfaceHtml(
  html: string,
  surfaceId: string,
): string {
  return mapScreenSurfaceHtml(html, surfaceId, (surface) => {
    if (isAiFullPageSurface(surface)) return surface;
    return repairComponentsPrototypeHtml(
      stripRedundantQueryActionButtonsFromHtml(
        purgePrototypeChromeNoise(surface),
      ),
    );
  });
}

/** 去掉因剥壳多出来的 </div>（从末尾删到开闭数量平衡） */
function dropExcessClosingDivs(html: string): string {
  let s = String(html || "");
  for (let guard = 0; guard < 20; guard++) {
    const opens = (s.match(/<div\b/gi) || []).length;
    const closes = (s.match(/<\/div>/gi) || []).length;
    if (closes <= opens) break;
    const idx = s.toLowerCase().lastIndexOf("</div>");
    if (idx < 0) break;
    s = s.slice(0, idx) + s.slice(idx + "</div>".length);
  }
  return s;
}

/**
 * 修复「组件跑到 main 外面 / 嵌套空壳」的错乱结构。
 * 常见于旧版 hybrid：空主区被当成 AI 正文后，upsert 把查询/列表拼到壳外。
 */
export function repairPrototypeSurfaceLayout(html: string): string {
  let s = String(html || "");
  if (!s.trim()) return s;
  const re = /<section\b[^>]*>/gi;
  const opens: { index: number; tag: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index == null) continue;
    opens.push({ index: m.index, tag: m[0] });
  }
  // 从后往前替换，避免偏移
  for (let i = opens.length - 1; i >= 0; i--) {
    const start = opens[i].index;
    const range = findBalancedElementAt(s, "section", start);
    if (!range) continue;
    const section = s.slice(range.start, range.end);
    const fixed = repairOneScreenSectionLayout(section);
    if (fixed !== section) {
      s = s.slice(0, range.start) + fixed + s.slice(range.end);
    }
  }
  return s;
}

/**
 * 主区 </main> 之后的合法壳（移动端底栏/顶栏/状态栏），不算「组件泄漏」。
 * 旧逻辑把底栏 menu 的 data-pm-block-* 当成泄漏，每次 purge 都会重排并往 main 里堆空行，
 * 再叠加「打开即清洗」→ 保存组件后原型区无限刷新。
 */
function stripLegitimateAfterMainChrome(after: string): string {
  return String(after || "")
    .replace(/<nav\b[^>]*\bpm-mobile-tabbar\b[^>]*>[\s\S]*?<\/nav>/gi, "")
    .replace(/<header\b[^>]*\bpm-mobile-topbar\b[^>]*>[\s\S]*?<\/header>/gi, "")
    .replace(/<div\b[^>]*\bpm-mobile-status\b[^>]*>[\s\S]*?<\/div>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

/** 主区外是否真有跑出来的内容组件（查询/列表等）；底栏菜单不算 */
function afterMainHasLeakedContent(after: string): boolean {
  const rest = stripLegitimateAfterMainChrome(after);
  return /data-pm-block-type=["'](?:query|table|action|cardList|detail|shortcut|action-row)["']/i.test(
    rest,
  );
}

function collapseRunawayMainBlankLines(mainInner: string): string {
  return String(mainInner || "").replace(/(?:\n[ \t]*){3,}/g, "\n\n");
}

function repairOneScreenSectionLayout(sectionHtml: string): string {
  const src = String(sectionHtml || "");
  const sectionOpen = src.match(/^<section\b[^>]*>/i)?.[0];
  if (!sectionOpen) return src;
  if (!/\bpm-page-main\b|\bpm-mobile-main\b|data-pm-content/i.test(src)) {
    return src;
  }
  const closeIdx = src.toLowerCase().lastIndexOf("</section>");
  if (closeIdx < 0) return src;
  const inner = src.slice(sectionOpen.length, closeIdx);

  const mainOpenRe =
    /<main\b[^>]*(?:\bpm-page-main\b|data-pm-content|\bpm-mobile-main\b)[^>]*>/i;
  const mo = mainOpenRe.exec(inner);
  if (!mo || mo.index == null) return src;

  const firstClose = inner.toLowerCase().indexOf("</main>", mo.index);
  if (firstClose < 0) return src;

  const openEnd = mo.index + mo[0].length;
  const mainInner = inner.slice(openEnd, firstClose);
  const after = inner.slice(firstClose + "</main>".length);
  const hasLeak = afterMainHasLeakedContent(after);
  const nestedShell =
    /<div\b[^>]*\bpm-page-shell\b/i.test(mainInner) ||
    /<div\b[^>]*\bpm-mobile-shell\b/i.test(mainInner) ||
    /<main\b/i.test(mainInner);

  if (!hasLeak && !nestedShell) {
    // 治愈历史误修留下的空白行膨胀（幂等）
    const cleaned = collapseRunawayMainBlankLines(mainInner);
    if (cleaned === mainInner) return src;
    return (
      sectionOpen +
      inner.slice(0, openEnd) +
      cleaned +
      inner.slice(firstClose) +
      src.slice(closeIdx)
    );
  }

  const sider =
    inner.match(
      /<aside\b[^>]*\bpm-page-sider\b[^>]*>[\s\S]*?<\/aside>/i,
    )?.[0] || `<aside class="pm-page-sider" aria-label="菜单"></aside>`;

  let content = `${mainInner}\n${after}`
    .replace(/<\/?main\b[^>]*>/gi, "")
    .replace(/<div\b[^>]*\bpm-page-shell\b[^>]*>/gi, "")
    .replace(/<div\b[^>]*\bpm-mobile-shell\b[^>]*>/gi, "")
    .replace(/<aside\b[^>]*\bpm-page-sider\b[^>]*>[\s\S]*?<\/aside>/gi, "");
  content = dropExcessClosingDivs(content)
    .replace(/^\s*<\/div>\s*/gi, "")
    .replace(/(?:\s*<\/div>\s*)+$/gi, "")
    .trim();
  // 主区里的底栏一律清掉，只保留壳外那一份
  content = stripMobileTabbars(content);
  content = collapseRunawayMainBlankLines(content);

  const mobile = /\bdata-pm-platform=["']mobile["']/i.test(sectionOpen);
  if (mobile) {
    const topbar =
      inner.match(
        /<header\b[^>]*\bpm-mobile-topbar\b[^>]*>[\s\S]*?<\/header>/i,
      )?.[0] || `<header class="pm-mobile-topbar"></header>`;
    // 从整段 inner 取底栏（可能在 main 内或外），再统一挂到 main 后
    const tabbar =
      inner.match(
        /<nav\b[^>]*\bpm-mobile-tabbar\b[^>]*>[\s\S]*?<\/nav>/i,
      )?.[0] || "";
    return `${sectionOpen}
  <div class="pm-mobile-shell">
    ${topbar}
    <main class="pm-mobile-main pm-page-main" data-pm-content="1">
${content}
    </main>
    ${tabbar}
  </div>
</section>`;
  }

  return `${sectionOpen}
  <div class="pm-page-shell">
    ${sider}
    <main class="pm-page-main" data-pm-content="1">
${content}
    </main>
  </div>
</section>`;
}

/** 清空指定屏主区正文（图片转原型重建时避免旧分页被 hybrid 保留） */
export function clearPrototypeSurfaceMain(
  html: string,
  surfaceId: string,
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return html;
  const range = findTaggedBlockRange(html, "section", id);
  if (!range) return html;
  let section = html.slice(range.start, range.end);

  // 优先：整段替换为干净壳（不怕嵌套 main / ain> 破损）
  const sectionOpen = section.match(/^<section\b[^>]*>/i)?.[0];
  const sider =
    section.match(/<aside\b[^>]*\bpm-page-sider\b[^>]*>[\s\S]*?<\/aside>/i)?.[0] ||
    `<aside class="pm-page-sider" aria-label="菜单"></aside>`;
  const platform = /\bdata-pm-platform=["']mobile["']/i.test(
    sectionOpen || "",
  )
    ? "mobile"
    : "web";

  if (sectionOpen) {
    const cleanSection =
      platform === "mobile"
        ? `${sectionOpen}
  <div class="pm-mobile-shell">
    <header class="pm-mobile-topbar"></header>
    <main class="pm-mobile-main pm-page-main" data-pm-content="1">
    </main>
  </div>
</section>`
        : `${sectionOpen}
  <div class="pm-page-shell">
    ${sider}
    <main class="pm-page-main" data-pm-content="1">
    </main>
  </div>
</section>`;
    return html.slice(0, range.start) + cleanSection + html.slice(range.end);
  }

  // 兜底：尽力清空第一个 main
  const mainOpenRe =
    /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
  const openMatch = section.match(mainOpenRe);
  if (!openMatch || openMatch.index == null) return html;
  const mainRange = findBalancedElementAt(section, "main", openMatch.index);
  if (!mainRange) {
    // 破损 main：从开标签切到 section 末尾前，重写一个空 main
    const openEnd = openMatch.index + openMatch[0].length;
    const closeSection = section.toLowerCase().lastIndexOf("</section>");
    if (closeSection < 0) return html;
    section =
      section.slice(0, openMatch.index) +
      `<main class="pm-page-main" data-pm-content="1">\n</main>\n` +
      section.slice(closeSection);
    return html.slice(0, range.start) + section + html.slice(range.end);
  }
  const openEnd = openMatch.index + openMatch[0].length;
  const closeStart = closingTagStart(section, "main", mainRange.end);
  if (closeStart < openEnd) return html;
  const newSection =
    section.slice(0, openEnd) + "\n" + section.slice(closeStart);
  return html.slice(0, range.start) + newSection + html.slice(range.end);
}

export type FreeHtmlSlot =
  | "start"
  | "afterQuery"
  | "beforeTable"
  | "afterTable"
  | "end";

/** 根据文案与主区结构，推断 AI 自由区应插入的位置（不要无脑贴末尾） */
export function inferFreeHtmlSlot(
  freeHtml: string,
  mainHtml: string,
): FreeHtmlSlot {
  const free = String(freeHtml || "");
  const main = String(mainHtml || "");
  const hasQuery = /\bdata-pm-block-type=["']query["']/i.test(main);
  const hasTable =
    /\bdata-pm-block-type=["'](?:table|cardList)["']/i.test(main);
  if (/统计|看板|指标|KPI|概览|汇总|卡片墙|数据卡片/i.test(free)) {
    if (hasQuery) return "afterQuery";
    return "start";
  }
  if (/步骤|流程|向导|wizard/i.test(free)) return "start";
  if (/说明|提示|注意|帮助|tip|备注|规则/i.test(free)) {
    return hasTable ? "afterTable" : "end";
  }
  // 列表页默认插在列表前（查询/操作之后），更符合业务阅读顺序
  if (hasTable) return "beforeTable";
  if (hasQuery) return "afterQuery";
  return "end";
}

function insertIntoMainHtmlAtSlot(
  mainInner: string,
  free: string,
  slot: FreeHtmlSlot,
): string {
  const html = String(mainInner || "");
  const chunk = String(free || "").trim();
  if (!chunk) return html;
  if (!html.trim()) return chunk;

  if (slot === "start") {
    return `${chunk}\n${html}`;
  }
  if (slot === "end") {
    return `${html}\n${chunk}`;
  }
  if (slot === "afterQuery") {
    const after = lastBlockTypeEnd(html, "query");
    if (after >= 0) {
      return html.slice(0, after) + `\n${chunk}\n` + html.slice(after);
    }
    const before = firstActionOrTableStart(html);
    if (before >= 0) {
      return html.slice(0, before) + `${chunk}\n` + html.slice(before);
    }
    return `${chunk}\n${html}`;
  }
  if (slot === "beforeTable") {
    const before = firstTableOrCardListStart(html);
    if (before >= 0) {
      return html.slice(0, before) + `${chunk}\n` + html.slice(before);
    }
    return `${html}\n${chunk}`;
  }
  if (slot === "afterTable") {
    const ranges = [
      ...findBlockTypeRanges(html, "table"),
      ...findBlockTypeRanges(html, "cardList"),
    ].sort((a, b) => a.end - b.end);
    const last = ranges[ranges.length - 1];
    if (last) {
      return html.slice(0, last.end) + `\n${chunk}\n` + html.slice(last.end);
    }
    return `${html}\n${chunk}`;
  }
  return `${html}\n${chunk}`;
}

/**
 * 把自由 HTML 按逻辑槽位插入主区（默认推断；可指定 slot）。
 */
export function appendUnmarkedHtmlToSurfaceMain(
  html: string,
  surfaceId: string,
  freeHtml: string,
  slot?: FreeHtmlSlot | "auto",
): string {
  const free = markAiFreeHtml(freeHtml);
  const id = String(surfaceId || "").trim();
  if (!free || !id || !html) return html;
  const useRange =
    findTaggedBlockRange(html, "section", id) ||
    findTaggedBlockRange(html, "div", id);
  if (!useRange) return html;
  const section = html.slice(useRange.start, useRange.end);
  const mainOpenRe =
    /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
  const openMatch = section.match(mainOpenRe);
  if (!openMatch || openMatch.index == null) {
    return injectUnmarkedHtmlIntoSurfaceMain(html, id, free);
  }
  const mainRange = findBalancedElementAt(section, "main", openMatch.index);
  if (!mainRange) return html;
  const openEnd = openMatch.index + openMatch[0].length;
  const closeStart = closingTagStart(section, "main", mainRange.end);
  if (closeStart < openEnd) return html;
  const inner = section.slice(openEnd, closeStart);
  const resolved: FreeHtmlSlot =
    !slot || slot === "auto" ? inferFreeHtmlSlot(free, inner) : slot;
  const nextInner = insertIntoMainHtmlAtSlot(inner, free, resolved);
  const newSection =
    section.slice(0, openEnd) + nextInner + section.slice(closeStart);
  return html.slice(0, useRange.start) + newSection + html.slice(useRange.end);
}

/**
 * 把 AI 自由 HTML 写入指定屏主区（作为非组件正文）。
 * 随后 upsert 系统组件时会走 hybrid 合并，保留这段 HTML。
 */
export function injectUnmarkedHtmlIntoSurfaceMain(
  html: string,
  surfaceId: string,
  freeHtml: string,
): string {
  // 调用方若已 mark 过，markAiFreeHtml 会原样返回
  const free = markAiFreeHtml(freeHtml);
  const id = String(surfaceId || "").trim();
  if (!free || !id || !html) return html;
  const range = findTaggedBlockRange(html, "section", id);
  if (!range) return html;
  const section = html.slice(range.start, range.end);
  const mainOpenRe =
    /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
  const openMatch = section.match(mainOpenRe);
  if (!openMatch || openMatch.index == null) {
    const closeIdx = section.toLowerCase().lastIndexOf("</section>");
    if (closeIdx < 0) return html;
    const injected =
      section.slice(0, closeIdx) +
      `<main class="pm-page-main" data-pm-content="1">\n${free}\n</main>\n` +
      section.slice(closeIdx);
    return html.slice(0, range.start) + injected + html.slice(range.end);
  }
  const openStart = openMatch.index;
  const mainRange = findBalancedElementAt(section, "main", openStart);
  if (!mainRange) return html;
  const openEnd = openStart + openMatch[0].length;
  const closeStart = closingTagStart(section, "main", mainRange.end);
  if (closeStart < openEnd) return html;
  const newSection =
    section.slice(0, openEnd) + `\n${free}\n` + section.slice(closeStart);
  return html.slice(0, range.start) + newSection + html.slice(range.end);
}

/** 主内容区里的「可拖拽组件」类型（带 data-pm-block-id，可被增删改） */
const MAIN_CONTENT_BLOCK_TYPES = new Set([
  "query",
  "table",
  "action",
  "shortcut",
  "cardList",
]);

const VOID_HTML_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

/**
 * 在 rangeEnd（可含闭合标签后空白）之前，找回真正的 `</tag>` 起点。
 * 切勿用 `range.end - "</tag>".length`：findBalancedElementAt 的 end 会吞掉尾随空白，
 * 减法会把插入点算进闭合标签内部，撕开成可见字母（如 “div”“ain>”）。
 */
function closingTagStart(
  html: string,
  tag: string,
  rangeEnd: number,
): number {
  const closeTok = `</${String(tag || "div").toLowerCase()}>`;
  const at = String(html || "")
    .toLowerCase()
    .lastIndexOf(closeTok, Math.max(0, rangeEnd - 1));
  return at;
}

/**
 * 从打开标签起点按嵌套深度找到成对结束位置（支持任意标签名）
 * end：闭合标签之后，并吞掉紧随的空白（便于整段删除）
 */
function findBalancedElementAt(
  html: string,
  tag: string,
  start: number,
): { start: number; end: number } | null {
  const openRe = new RegExp(`^<${escapeRegExp(tag)}\\b([^>]*)>`, "i");
  const openMatch = html.slice(start).match(openRe);
  if (!openMatch) return null;
  const openFull = openMatch[0];
  const openEnd = start + openFull.length;
  if (VOID_HTML_TAGS.has(tag.toLowerCase()) || /\/\s*>$/.test(openFull)) {
    return { start, end: openEnd };
  }
  const lower = html.toLowerCase();
  const openTok = `<${tag.toLowerCase()}`;
  const closeTok = `</${tag.toLowerCase()}>`;
  let depth = 1;
  let i = openEnd;
  while (i < html.length && depth > 0) {
    const nextOpen = lower.indexOf(openTok, i);
    const nextClose = lower.indexOf(closeTok, i);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      const after = lower[nextOpen + openTok.length];
      if (after === ">" || after === " " || after === "\n" || after === "\t" || after === "/") {
        depth += 1;
        i = nextOpen + openTok.length;
        continue;
      }
      i = nextOpen + openTok.length;
      continue;
    }
    depth -= 1;
    i = nextClose + closeTok.length;
  }
  if (depth !== 0) return null;
  let end = i;
  while (end < html.length && /\s/.test(html[end])) end += 1;
  return { start, end };
}

/**
 * 查询卡片破损（缺闭合）时：估一个「安全结束点」——
 * 第一个误嵌套的其它系统组件开标签处，或 filter-actions 之后。
 *
 * 重要：查询卡若已正确成对闭合，必须返回 -1。
 * 若在 filter-actions 后仍返回位置，会把后面的「兄弟列表」误判成嵌套，
 * 导致手动追加列表插进查询卡内部、删除时截断错位。
 */
function softEndForUnclosedQuery(
  html: string,
  queryOpenStart: number,
): number {
  const openMatch = html.slice(queryOpenStart).match(/^<div\b[^>]*>/i);
  if (!openMatch) return -1;
  let i = queryOpenStart + openMatch[0].length;
  let depth = 1;
  const lower = html.toLowerCase();
  let afterActions = -1;
  while (i < html.length && depth > 0) {
    const nextOpen = lower.indexOf("<div", i);
    const nextClose = lower.indexOf("</div>", i);
    if (nextClose < 0) break;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      const openTagEnd = html.indexOf(">", nextOpen);
      if (openTagEnd < 0) break;
      const openTag = html.slice(nextOpen, openTagEnd + 1);
      if (depth === 1 && /\bdata-pm-block-type=["'](?!query)[^"']+["']/i.test(openTag)) {
        // 其它组件被嵌进查询卡：在此截断
        return nextOpen;
      }
      depth += 1;
      i = openTagEnd + 1;
      continue;
    }
    depth -= 1;
    i = nextClose + 6;
    if (depth === 1) {
      // 刚回到查询卡一层：可能是 filter-grid / filter-actions 结束
      afterActions = i;
      while (afterActions < html.length && /\s/.test(html[afterActions])) {
        afterActions += 1;
      }
    }
  }
  // 已正确闭合：不要把「查询卡外的兄弟组件」当成 soft end
  if (depth === 0) return -1;
  return afterActions > 0 ? afterActions : -1;
}

/** soft 位置是否真的开着嵌套系统组件（跳过空白与多余的 </div>） */
function hasNestedSystemBlockAt(html: string, pos: number): boolean {
  let i = Math.max(0, pos);
  while (i < html.length && /\s/.test(html[i])) i += 1;
  // 跳过查询卡自身尚未吃掉的闭合标签，避免把兄弟列表误判成嵌套
  while (/^<\/div>/i.test(html.slice(i, i + 6))) {
    i += 6;
    while (i < html.length && /\s/.test(html[i])) i += 1;
  }
  return /^<(?:div|section|article)\b[^>]*\bdata-pm-block-type=["']/i.test(
    html.slice(i, i + 220),
  );
}

/**
 * 修复：列表/操作等被嵌进查询卡片（缺 </div> 或包住后续组件）→ 拆成兄弟节点。
 * 这是「查询和列表像在同一块白卡片里、且删不掉」的根因。
 */
export function repairNestedBlocksInsideQueryCards(html: string): string {
  let s = String(html || "");
  if (!/\bdata-pm-block-type=["']query["']/i.test(s)) return s;

  const openRe =
    /<div\b[^>]*\bdata-pm-block-type=["']query["'][^>]*>/gi;
  const opens: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(s))) {
    if (m.index != null) opens.push(m.index);
  }

  for (let i = opens.length - 1; i >= 0; i--) {
    const qStart = opens[i];
    const soft = softEndForUnclosedQuery(s, qStart);
    if (soft < 0 || soft <= qStart) continue;
    const hasNestedSibling = hasNestedSystemBlockAt(s, soft);
    const balanced = findBalancedElementAt(s, "div", qStart);

    if (!hasNestedSibling) {
      // 仅缺闭合：在 soft（filter-actions 后）补上
      if (balanced) continue;
      s = s.slice(0, soft) + `</div>\n` + s.slice(soft);
      continue;
    }

    if (balanced) {
      // query> … nested … </query> → query> … </query> nested …
      const before = s.slice(qStart, soft);
      const nestedAndRest = s.slice(soft, balanced.end);
      const closeIdx = nestedAndRest.toLowerCase().lastIndexOf("</div>");
      if (closeIdx < 0) continue;
      const nestedOnly = nestedAndRest.slice(0, closeIdx);
      const afterClose = nestedAndRest.slice(closeIdx + 6);
      const rebuilt = `${before}</div>\n${nestedOnly}${afterClose}`;
      s = s.slice(0, qStart) + rebuilt + s.slice(balanced.end);
    } else {
      s = s.slice(0, soft) + `</div>\n` + s.slice(soft);
    }
  }
  return s;
}

/** 按 data-pm-block-id 定位成对元素（成对失败时用非贪婪兜底，避免删改残留） */
export function findElementByDataPmBlockId(
  html: string,
  blockId: string,
): { start: number; end: number; tag: string } | null {
  const id = String(blockId || "").trim();
  if (!id || !html) return null;
  const openRe = new RegExp(
    `<([a-zA-Z][\\w-]*)\\b[^>]*\\bdata-pm-block-id=["']${escapeRegExp(id)}["'][^>]*>`,
    "i",
  );
  const m = openRe.exec(html);
  if (!m || m.index == null) return null;
  const tag = m[1];
  const range = findBalancedElementAt(html, tag, m.index);
  if (range) {
    // 成对成功但仍可能「查询包着列表」：查询卡若含其它 block，截到嵌套块之前
    const openTag = html.slice(m.index, m.index + m[0].length);
    if (/\bdata-pm-block-type=["']query["']/i.test(openTag)) {
      const soft = softEndForUnclosedQuery(html, m.index);
      if (soft > m.index && soft < range.end && hasNestedSystemBlockAt(html, soft)) {
        return { start: m.index, end: soft, tag };
      }
    }
    return { start: range.start, end: range.end, tag };
  }
  // 破损嵌套：查询卡优先用 soft end（不要只吃到第一个 </div>）
  const openTag = m[0];
  if (/\bdata-pm-block-type=["']query["']/i.test(openTag)) {
    const soft = softEndForUnclosedQuery(html, m.index);
    if (soft > m.index) {
      return { start: m.index, end: soft, tag };
    }
  }
  // 其它类型：非贪婪匹配到第一个闭合标签
  const loose = new RegExp(
    `^<[\\s\\S]*?<\\/${escapeRegExp(tag)}>`,
    "i",
  ).exec(html.slice(m.index));
  if (loose) {
    return { start: m.index, end: m.index + loose[0].length, tag };
  }
  // 实在不成对：至少去掉开标签，避免后续再追加一份造成「双份组件」
  return { start: m.index, end: m.index + m[0].length, tag };
}

/** 强制删除指定 data-pm-block-id 节点（删改组件时用） */
export function removeElementByDataPmBlockId(
  html: string,
  blockId: string,
): string {
  let out = String(html || "");
  for (let guard = 0; guard < 20; guard++) {
    const found = findElementByDataPmBlockId(out, blockId);
    if (!found) break;
    out = out.slice(0, found.start) + out.slice(found.end);
  }
  return out;
}

/**
 * 去掉侧栏/底栏/顶栏等壳，只留正文（AI 写的屏往往没有 pm-page-main）
 */
function stripBuilderChromeFromSectionInner(inner: string): string {
  let s = String(inner || "");
  const chrome: Array<{ tag: string; className: string }> = [
    { tag: "aside", className: "pm-page-sider" },
    { tag: "nav", className: "pm-mobile-tabbar" },
    { tag: "div", className: "pm-mobile-status" },
    { tag: "header", className: "pm-mobile-topbar" },
  ];
  for (const c of chrome) {
    const re = new RegExp(
      `<${c.tag}\\b[^>]*\\bclass=["'][^"']*\\b${c.className}\\b[^"']*["'][^>]*>`,
      "i",
    );
    const m = re.exec(s);
    if (!m || m.index == null) continue;
    const range = findBalancedElementAt(s, c.tag, m.index);
    if (range) s = s.slice(0, range.start) + s.slice(range.end);
  }
  const shellOpen = s.match(
    /^\s*<div\b[^>]*\bclass=["'][^"']*\b(pm-page-shell|pm-mobile-shell)\b[^"']*["'][^>]*>/i,
  );
  if (shellOpen) {
    const range = findBalancedElementAt(s, "div", shellOpen.index ?? 0);
    if (range) {
      const openLen = shellOpen[0].length;
      s = s.slice(range.start + openLen, range.end).replace(/<\/div>\s*$/i, "");
      // 壳内若已有 main，只取 main 内（空主区也必须返回空串，绝不能把空 <main> 标签当正文）
      if (
        /<main\b[^>]*(?:\bpm-page-main\b|data-pm-content|\bpm-mobile-main\b)/i.test(
          s,
        )
      ) {
        return extractPmPageMainInner(`<section>${s}</section>`);
      }
      const main = extractPmPageMainInner(`<section>${s}</section>`);
      if (main.trim()) return main;
    }
  }
  return s.trim();
}

/**
 * 读取某屏可用于「组件合并」的正文：
 * 优先 pm-page-main / pm-mobile-main；否则取 AI 屏 section 内正文（去掉壳）
 *
 * 关键：只要 section 里已有主区 main（哪怕为空），就只取 main 内。
 * 空主区切勿回退到整段 section——否则会把 page-shell / 空 main 标签当成「AI 正文」，
 * hybrid 合并把组件拼到壳外面，分页等噪声也清不干净。
 */
export function extractScreenBodyForMerge(sectionHtml: string): string {
  const src = String(sectionHtml || "").trim();
  if (!src) return "";
  const fromMain = extractPmPageMainInner(src);
  if (
    /<main\b[^>]*(?:\bpm-page-main\b|data-pm-content|\bpm-mobile-main\b)/i.test(
      src,
    )
  ) {
    return fromMain;
  }
  // 自由 HTML 的 screen 可使用语义化 main/article；仅认可明确的 screen 根。
  const rootTag = src.match(/^<(section|main|article|div)\b/i)?.[1]?.toLowerCase();
  if (!rootTag || (rootTag !== 'section' && !/^<[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["']/i.test(src))) return "";
  const openLen = matchOpenTagLength(src, 0);
  if (openLen < 0 || src[openLen - 1] !== ">") return "";
  const closeIdx = src.toLowerCase().lastIndexOf(`</${rootTag}>`);
  if (closeIdx < 0) return "";
  const inner = src.slice(openLen, closeIdx);
  return stripBuilderChromeFromSectionInner(inner);
}

/**
 * 去掉主区里的手建内容组件后，是否还剩 AI/其它非组件 HTML
 * （有则组件增删改必须外科合并，不能整页重编译）
 */
export function hasUnmarkedPrototypeContent(mainHtml: string): boolean {
  let html = String(mainHtml || "");
  if (!html.trim()) return false;
  for (let guard = 0; guard < 80; guard++) {
    const openRe =
      /<(div|button|span|a|section|article)\b[^>]*\bdata-pm-block-id=["']([^"']+)["'][^>]*>/gi;
    let hitId: string | null = null;
    let m: RegExpExecArray | null;
    while ((m = openRe.exec(html))) {
      const type = m[0].match(/data-pm-block-type=["']([^"']+)["']/i)?.[1];
      if (type && MAIN_CONTENT_BLOCK_TYPES.has(type)) {
        hitId = m[2];
        break;
      }
    }
    if (!hitId) break;
    const next = removeElementByDataPmBlockId(html, hitId);
    if (next === html) {
      // 去不掉则至少删开标签，避免误判成「有未标记正文」永远走 hybrid
      html = html.replace(
        new RegExp(
          `<[a-zA-Z][\\w-]*\\b[^>]*\\bdata-pm-block-id=["']${escapeRegExp(hitId)}["'][^>]*>`,
          "i",
        ),
        "",
      );
      continue;
    }
    html = next;
  }
  html = html
    .replace(
      /<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi,
      "",
    )
    .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, "")
    // 壳/空标签不能算「未标记正文」，否则 clear 后空主区会误走 hybrid
    .replace(/<\/?(?:main|aside|nav|header|section)\b[^>]*>/gi, "")
    .replace(/<div\b[^>]*\b(?:pm-page-shell|pm-mobile-shell)\b[^>]*>/gi, "")
    .replace(/<\/div>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .trim();
  return html.replace(/\s+/g, "").length > 0;
}

/** 判断单个 .screen / 表面片段是否含实质 UI（非空壳/仅占位） */
export function prototypeSurfaceHasSubstance(sectionHtml: string): boolean {
  const src = String(sectionHtml || "").trim();
  let body = extractScreenBodyForMerge(src);
  // 弹窗/抽屉通常以 div 为根；screen 专用正文提取器会返回空。
  // listPrototypeSurfaces 已传入平衡后的完整表面，因此最后一个 </div>
  // 就是根闭合标签，可安全取其内部做同一套实质内容判断。
  if (
    !body.trim() &&
    /^<div\b[^>]*\bclass=["'][^"']*\b(?:modal|drawer)\b/i.test(src)
  ) {
    const openLen = matchOpenTagLength(src, 0);
    const closeIdx = src.toLowerCase().lastIndexOf("</div>");
    if (openLen > 0 && closeIdx > openLen) {
      body = src.slice(openLen, closeIdx);
    }
  }
  if (!body.trim()) return false;
  if (/pm-empty-scope/i.test(body) && !hasUnmarkedPrototypeContent(body)) {
    return false;
  }
  if (/data-pm-block-id/i.test(body)) {
    if (hasUnmarkedPrototypeContent(body)) return true;
    return /data-pm-block-type=["'](?:query|table|cardList|detail|modal|action|shortcut|card|chart|menu|pageTitle)/i.test(
      body,
    );
  }
  if (hasUnmarkedPrototypeContent(body)) return true;
  const withoutComments = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "");
  const visibleText = withoutComments
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const hasControls =
    /<(button|input|select|textarea|table|tbody|tr|td|th)\b/i.test(
      withoutComments,
    );
  const hasDataBlocks =
    /(?:person-group|filter-card|board-card|bar-|table-card|query-card|filter-grid|groups\b|kb-group|kb-filter|kb-bar|group-body|kb-page|data-pm-block)/i.test(
      withoutComments,
    );
  if (!hasControls && !hasDataBlocks && visibleText.length < 40) return false;
  const text = body
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length >= 12;
}

/** 删除主区中不在 keepIds 里的内容组件节点 */
function removeContentBlocksNotIn(html: string, keepIds: Set<string>): string {
  let out = String(html || "");
  for (let guard = 0; guard < 80; guard++) {
    const openRe =
      /<(div|button|span|a)\b[^>]*\bdata-pm-block-id=["']([^"']+)["'][^>]*>/gi;
    let hitId: string | null = null;
    let m: RegExpExecArray | null;
    while ((m = openRe.exec(out))) {
      const id = m[2];
      const type = m[0].match(/data-pm-block-type=["']([^"']+)["']/i)?.[1];
      if (!type || !MAIN_CONTENT_BLOCK_TYPES.has(type)) continue;
      if (keepIds.has(id)) continue;
      hitId = id;
      break;
    }
    if (!hitId) break;
    const next = removeElementByDataPmBlockId(out, hitId);
    if (next === out) break;
    out = next;
  }
  return out
    .replace(
      /<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi,
      "",
    )
    .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, "");
}

/** 编译单个主区内容组件（操作项为按钮本身，不含 action-row 外壳） */
function compileOneMainContentBlock(
  block: BuilderBlock,
  allBlocks: BuilderBlock[],
  platform?: ScopePlatform | null,
): string {
  // 整页表单：手拖渲染器单独出卡，不走 screen 主区过滤（detail 会被 compileBlocks 去掉）
  if (block.type === "detail") {
    const d = block as Extract<BuilderBlock, { type: "detail" }>;
    if ((d.interactType || "modal") !== "page") return "";
    if (platform === "mobile") {
      return renderDetailPageMainWeui(d);
    }
    return renderDetailPageMain(d);
  }
  const helpers = allBlocks.filter(
    (b) => b.type === "detail" || b.type === "modal",
  );
  const full = compileBlocksToInnerHtml(
    [...helpers, block],
    "screen",
    undefined,
    platform,
  ).trim();
  if (block.type === "action") {
    const row = full.match(
      /<div\b[^>]*\bpm-action-row\b[^>]*>([\s\S]*)<\/div>\s*$/i,
    );
    if (row) return row[1].trim();
  }
  return full;
}

function appendMainHtml(existing: string, chunk: string): string {
  const base = String(existing || "").replace(/\s+$/, "");
  const add = String(chunk || "").trim();
  if (!add) return base;
  if (!base.trim()) return add;
  return `${base}\n${add}`;
}

/** 主区里最后一个指定 block-type 节点的结束位置；没有则 -1 */
function lastBlockTypeEnd(
  html: string,
  type: string,
): number {
  const openRe = new RegExp(
    `<(div|section|article)\\b[^>]*\\bdata-pm-block-type=["']${escapeRegExp(type)}["'][^>]*>`,
    "gi",
  );
  let lastEnd = -1;
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(html))) {
    const range = findBalancedElementAt(html, m[1], m.index);
    if (range) {
      // 查询卡若误包了后续组件，结束点取嵌套块之前并视作需先闭合
      if (type === "query") {
        const soft = softEndForUnclosedQuery(html, m.index);
        if (
          soft > m.index &&
          soft < range.end &&
          hasNestedSystemBlockAt(html, soft)
        ) {
          lastEnd = soft;
          continue;
        }
      }
      lastEnd = range.end;
      continue;
    }
    if (type === "query") {
      const soft = softEndForUnclosedQuery(html, m.index);
      if (soft > m.index) lastEnd = soft;
    }
  }
  return lastEnd;
}

/** 主区里最早出现的操作行 / 列表起点；没有则 -1 */
function firstActionOrTableStart(html: string): number {
  const patterns = [
    /<div\b[^>]*\bpm-action-row\b[^>]*>/i,
    /<(div|section|article)\b[^>]*\bdata-pm-block-type=["'](?:action-row|table|cardList)["'][^>]*>/i,
  ];
  let earliest = -1;
  for (const re of patterns) {
    const m = re.exec(html);
    if (m && m.index != null && (earliest < 0 || m.index < earliest)) {
      earliest = m.index;
    }
  }
  return earliest;
}

/**
 * 新查询条件：插到其它查询后；否则插到操作行/列表前；保证顺序为 查询 → 操作 → 列表
 */
function insertQueryAtCanonicalPosition(
  mainHtml: string,
  chunk: string,
): string {
  const html = String(mainHtml || "");
  const add = String(chunk || "").trim();
  if (!add) return html;
  if (!html.trim()) return add;

  const afterQuery = lastBlockTypeEnd(html, "query");
  if (afterQuery >= 0) {
    return html.slice(0, afterQuery) + `\n${add}\n` + html.slice(afterQuery);
  }

  const before = firstActionOrTableStart(html);
  if (before >= 0) {
    return html.slice(0, before) + `${add}\n` + html.slice(before);
  }

  // 尚无操作/列表：仍追加，避免盖住上方 AI 自由正文
  return appendMainHtml(html, add);
}

/**
 * 新列表：插到操作行后；否则查询后；否则末尾
 */
function insertTableAtCanonicalPosition(
  mainHtml: string,
  chunk: string,
): string {
  // 先拆开「查询包着列表」的破损结构，再按规范位置插入
  let html = repairNestedBlocksInsideQueryCards(String(mainHtml || ""));
  const add = String(chunk || "").trim();
  if (!add) return html;
  if (!html.trim()) return add;

  const rowOpenRe = /<div\b[^>]*\bpm-action-row\b[^>]*>/gi;
  let lastRowEnd = -1;
  let rm: RegExpExecArray | null;
  while ((rm = rowOpenRe.exec(html))) {
    const range = findBalancedElementAt(html, "div", rm.index);
    if (range) lastRowEnd = range.end;
  }
  if (lastRowEnd >= 0) {
    return html.slice(0, lastRowEnd) + `\n${add}\n` + html.slice(lastRowEnd);
  }

  const afterQuery = lastBlockTypeEnd(html, "query");
  if (afterQuery >= 0) {
    return html.slice(0, afterQuery) + `\n${add}\n` + html.slice(afterQuery);
  }

  return appendMainHtml(html, add);
}

/**
 * 把新的操作行插到规范位置：最后一个查询组件之后；若无查询则第一个列表之前；否则末尾。
 */
function insertActionRowAtCanonicalPosition(
  mainHtml: string,
  rowHtml: string,
): string {
  const html = String(mainHtml || "");
  const row = String(rowHtml || "").trim();
  if (!row) return html;
  if (!html.trim()) return row;

  const lastQueryEnd = lastBlockTypeEnd(html, "query");
  if (lastQueryEnd >= 0) {
    return (
      html.slice(0, lastQueryEnd) + `\n${row}\n` + html.slice(lastQueryEnd)
    );
  }

  const beforeRe =
    /<(div|section|article)\b[^>]*\bdata-pm-block-type=["'](?:table|cardList)["'][^>]*>/i;
  const before = beforeRe.exec(html);
  if (before && before.index != null) {
    return html.slice(0, before.index) + `${row}\n` + html.slice(before.index);
  }

  return appendMainHtml(html, row);
}

/** 主区里第一个列表/卡片列表的起点；没有则 -1 */
function firstTableOrCardListStart(html: string): number {
  const re =
    /<(div|section|article)\b[^>]*\bdata-pm-block-type=["'](?:table|cardList)["'][^>]*>/i;
  const m = re.exec(String(html || ""));
  return m && m.index != null ? m.index : -1;
}

/**
 * 数据列表页主区强制顺序：查询条件 → 操作项 → 列表。
 * 手建 / 系统组件生成 / 后加操作项都走这里，避免按钮掉到列表后面。
 */
export function ensureCanonicalListPageOrder(mainHtml: string): string {
  let html = String(mainHtml || "");
  if (!html.trim()) return html;

  const hasQuery = /\bdata-pm-block-type=["']query["']/i.test(html);
  const hasTable =
    /\bdata-pm-block-type=["'](?:table|cardList)["']/i.test(html);
  const hasAction =
    /\bdata-pm-block-type=["']action["']/i.test(html) ||
    /\bpm-action-row\b/i.test(html);
  if (!hasAction || (!hasQuery && !hasTable)) return html;

  type Range = { start: number; end: number };
  const rowRanges: Range[] = [];
  const rowOpenRe = /<div\b[^>]*\bpm-action-row\b[^>]*>/gi;
  let rm: RegExpExecArray | null;
  while ((rm = rowOpenRe.exec(html))) {
    const range = findBalancedElementAt(html, "div", rm.index);
    if (range) rowRanges.push(range);
  }

  const inAnyRow = (index: number) =>
    rowRanges.some((r) => index >= r.start && index < r.end);

  const buttonHtmls: string[] = [];
  const seenBtnIds = new Set<string>();
  const collectButton = (btn: string) => {
    const id = btn.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1] || "";
    if (id) {
      if (seenBtnIds.has(id)) return;
      seenBtnIds.add(id);
    }
    const t = btn.trim();
    if (t) buttonHtmls.push(t);
  };

  for (const r of rowRanges) {
    const inner = html.slice(r.start, r.end);
    const btnRe =
      /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>[\s\S]*?<\/button>/gi;
    let bm: RegExpExecArray | null;
    while ((bm = btnRe.exec(inner))) collectButton(bm[0]);
  }

  const looseBtnRe =
    /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>[\s\S]*?<\/button>/gi;
  let bm: RegExpExecArray | null;
  const looseRanges: Range[] = [];
  while ((bm = looseBtnRe.exec(html))) {
    if (inAnyRow(bm.index)) continue;
    collectButton(bm[0]);
    looseRanges.push({ start: bm.index, end: bm.index + bm[0].length });
  }

  if (!buttonHtmls.length) return html;

  // 从后往前删，避免偏移
  const removeRanges = [...rowRanges, ...looseRanges].sort(
    (a, b) => b.start - a.start,
  );
  for (const r of removeRanges) {
    html = html.slice(0, r.start) + html.slice(r.end);
  }
  html = html
    .replace(/\n{3,}/g, "\n\n")
    .replace(
      /<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi,
      "",
    )
    .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, "");

  const rowHtml = `<div class="pm-action-row" data-pm-block-type="action-row">${buttonHtmls.join("")}</div>`;
  return insertActionRowAtCanonicalPosition(html, rowHtml);
}

/**
 * 把拖拽组件外科合并进已有主区 HTML：
 * - 只增删改带 data-pm-block-id 的组件节点
 * - AI 写的非组件 HTML 原样保留
 */
export function mergeBuilderBlocksIntoMain(
  existingMain: string,
  blocks: BuilderBlock[],
  platform?: ScopePlatform | null,
): string {
  // 先拆开「查询包着列表」的破损结构，避免增删改再插进查询卡内部
  let html = repairNestedBlocksInsideQueryCards(String(existingMain || ""));
  // 列表页先按类型去重，避免绑定里堆了两份查询/列表导致保存再插一份
  const contentBlocks = sortBlocksForScreen(
    dedupeListPageBuilderBlocks(blocks),
  ).filter((b) => MAIN_CONTENT_BLOCK_TYPES.has(b.type));
  const keepIds = new Set(contentBlocks.map((b) => b.id));
  html = removeContentBlocksNotIn(html, keepIds);

  const typeIndex = new Map<string, number>();

  for (const b of contentBlocks) {
    // 先清掉同 id 旧节点再写入，避免「保存变双份」
    let found = findElementByDataPmBlockId(html, b.id);
    let blockToCompile = b;
    // 查询下拉若草稿只剩「选项1/2」占位，而页面上还有真实枚举，保留页面上的，避免保存后变乱
    if (b.type === "query" && found) {
      const prevFields = extractQueryFieldsFromBody(
        html.slice(found.start, found.end),
      );
      const mergedFields = b.fields.map((f) => {
        if (f.control !== "select" && f.control !== "radio") return f;
        const opts = (f.options || [])
          .map((o) => String(o || "").trim())
          .filter(Boolean);
        const placeholder =
          !opts.length || opts.every((o) => /^选项\d+$/.test(o));
        if (!placeholder) return f;
        const prev = prevFields.find((p) => p.label === f.label);
        const prevOpts = (prev?.options || [])
          .map((o) => String(o || "").trim())
          .filter(Boolean);
        if (
          prevOpts.length &&
          !prevOpts.every((o) => /^选项\d+$/.test(o))
        ) {
          return { ...f, options: prevOpts };
        }
        return f;
      });
      blockToCompile = { ...b, fields: mergedFields };
    }
    const chunk = compileOneMainContentBlock(
      blockToCompile,
      blocks,
      platform,
    );
    // Web 端 shortcut/cardList 编译为空：必须删掉旧节点，否则小程序组件会永久粘在 Web 主区
    if (!chunk.trim()) {
      if (
        platform !== "mobile" &&
        (b.type === "shortcut" || b.type === "cardList")
      ) {
        html = removeElementByDataPmBlockId(html, b.id);
      }
      continue;
    }
    // id 对不上时：按同类型序号替换已有节点，禁止再插入第二份查询/列表
    if (
      !found &&
      (b.type === "query" || b.type === "table" || b.type === "cardList")
    ) {
      const idx = typeIndex.get(b.type) || 0;
      typeIndex.set(b.type, idx + 1);
      const ranges = findBlockTypeRanges(html, b.type);
      if (ranges[idx]) {
        found = {
          start: ranges[idx].start,
          end: ranges[idx].end,
          tag: ranges[idx].tag,
        };
      } else if (ranges.length === 1 && idx === 0) {
        found = {
          start: ranges[0].start,
          end: ranges[0].end,
          tag: ranges[0].tag,
        };
      }
    } else if (b.type === "query" || b.type === "table" || b.type === "cardList") {
      typeIndex.set(b.type, (typeIndex.get(b.type) || 0) + 1);
    }
    if (found) {
      html = html.slice(0, found.start) + chunk + html.slice(found.end);
      continue;
    }
    html = removeElementByDataPmBlockId(html, b.id);
    if (b.type === "action") {
      // 新操作项：只塞进「列表之前」的操作行；列表后的旧行忽略（否则按钮会掉到表下）
      const tableStart = firstTableOrCardListStart(html);
      const rowOpenRe = /<div\b[^>]*\bpm-action-row\b[^>]*>/gi;
      let lastRow: { openEnd: number; closeStart: number } | null = null;
      let rm: RegExpExecArray | null;
      while ((rm = rowOpenRe.exec(html))) {
        if (tableStart >= 0 && rm.index >= tableStart) continue;
        const range = findBalancedElementAt(html, "div", rm.index);
        if (!range) continue;
        const closeStart = closingTagStart(html, "div", range.end);
        if (closeStart < rm.index + rm[0].length) continue;
        lastRow = {
          openEnd: rm.index + rm[0].length,
          closeStart,
        };
      }
      if (lastRow) {
        html =
          html.slice(0, lastRow.closeStart) +
          chunk +
          html.slice(lastRow.closeStart);
      } else {
        // 无规范位置操作行：插到「查询后 / 列表前」
        const rowHtml = compileBlocksToInnerHtml(
          [b],
          "screen",
          undefined,
          platform,
        );
        html = insertActionRowAtCanonicalPosition(html, rowHtml);
      }
    } else if (b.type === "query") {
      // 已有查询却找不到可替换节点时，不再盲插（防双份）
      if (findBlockTypeRanges(html, "query").length) continue;
      html = insertQueryAtCanonicalPosition(html, chunk);
    } else if (b.type === "table" || b.type === "cardList") {
      if (findBlockTypeRanges(html, b.type).length) continue;
      html = insertTableAtCanonicalPosition(html, chunk);
    } else {
      html = appendMainHtml(
        html,
        compileBlocksToInnerHtml(
          [
            ...blocks.filter((x) => x.type === "detail" || x.type === "modal"),
            b,
          ],
          "screen",
          undefined,
          platform,
        ),
      );
    }
  }

  return ensureCanonicalListPageOrder(
    dedupeDuplicateQueryTableInMain(
      normalizeQueryBlockActions(
        html
          .replace(
            /<div\b[^>]*\bdata-pm-block-type=["']action-row["'][^>]*>\s*<\/div>/gi,
            "",
          )
          .replace(/<div\b[^>]*\bpm-action-row\b[^>]*>\s*<\/div>/gi, ""),
      ),
    ),
  );
}

/**
 * 从 HTML 抽出主区可重渲染组件（查询/列表/操作/整页表单）。
 * 不含 shortcut/cardList：字段解析尚不完整，重渲染会冲掉 AI 卡片正文。
 * 弹窗表单（modal detail）暂不整段重写，避免冲掉外层 .modal 壳。
 */
export function extractRewritableMainBlocksFromHtml(
  html: string,
): BuilderBlock[] {
  const details = extractDetailBlocksFromHtml(html).filter(
    (d) => (d.interactType || "modal") === "page",
  );
  return sortBlocksForScreen([
    ...extractQueryBlocksFromHtml(html),
    ...extractTableBlocksFromHtml(html),
    ...extractActionBlocksFromHtml(html),
    ...details,
  ]);
}

/**
 * 判断系统组件 HTML 是否已是手拖标准结构（filter-grid / data-table / btn / 表单）
 */
export function builderBlocksLookCanonical(html: string): boolean {
  // 忽略注入的 builder CSS（里面也有 data-pm-block-type=… 选择器，会误判）
  const src = String(html || "").replace(
    /<style\b[^>]*>[\s\S]*?<\/style>/gi,
    "",
  );
  if (
    !/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(src)
  ) {
    return true;
  }
  const hasCardPmBlock =
    /class=["'][^"']*\bcard\b[^"']*\bpm-block\b/i.test(src) ||
    /class=["'][^"']*\bpm-block\b[^"']*\bcard\b/i.test(src);
  if (/data-pm-block-type=["']query["']/i.test(src)) {
    // Web：filter-grid + card；移动端 WeUI：pm-mq
    const mobileOk = /\bpm-mq\b/i.test(src);
    const webOk = /\bfilter-grid\b/i.test(src) && hasCardPmBlock;
    if (!mobileOk && !webOk) return false;
    // 查询卡内又开了 table/action 等系统组件 → 结构破损，需拆开
    if (
      /data-pm-block-type=["']query["'][\s\S]{0,8000}?data-pm-block-type=["'](?:table|action|cardList|action-row)["']/i.test(
        src,
      )
    ) {
      // 若中间没有闭合查询卡就嵌了列表，判为非规范
      // 粗检：query 开标签后、其独立闭合前出现 table 开标签
      const qRe =
        /<div\b[^>]*\bdata-pm-block-type=["']query["'][^>]*>/gi;
      let qm: RegExpExecArray | null;
      while ((qm = qRe.exec(src))) {
        const soft = softEndForUnclosedQuery(src, qm.index);
        if (soft > qm.index && hasNestedSystemBlockAt(src, soft)) {
          return false;
        }
      }
    }
  }
  if (/data-pm-block-type=["']table["']/i.test(src)) {
    const mobileOk = /\bpm-weui-panel\b/i.test(src);
    const webOk =
      /\bdata-table\b/i.test(src) &&
      /\bpm-table-scroll\b/i.test(src) &&
      hasCardPmBlock;
    if (!mobileOk && !webOk) return false;
  }
  if (/data-pm-block-type=["']action["']/i.test(src)) {
    // 标准操作钮带 class="btn" 或 btn-primary
    const actionBtn =
      /<button\b[^>]*\bdata-pm-block-type=["']action["'][^>]*>/gi;
    let m: RegExpExecArray | null;
    let found = false;
    while ((m = actionBtn.exec(src))) {
      found = true;
      if (!/\bbtn\b/i.test(m[0])) return false;
    }
    if (!found) return false;
  }
  // 整页表单须有手拖标准壳；弹窗 detail 有 modal-header/body 即可
  if (/data-pm-block-type=["']detail["']/i.test(src)) {
    const hasPageDetail =
      /\bpm-form-page\b/i.test(src) ||
      /data-pm-interact=["']page["']/i.test(src);
    if (hasPageDetail) {
      const pageOk =
        /\bpm-form-page\b/i.test(src) &&
        /\bpm-form-page-head\b/i.test(src) &&
        /\bpm-form-page-body\b/i.test(src) &&
        /\bpm-form-page-footer\b/i.test(src) &&
        (/\bpm-detail-item\b/i.test(src) ||
          /\bpm-detail-section\b/i.test(src) ||
          /\bpm-detail-list\b/i.test(src) ||
          /\bpm-mp-form-list\b/i.test(src));
      if (!pageOk) return false;
    }
  }
  return true;
}

/**
 * 把 AI 手写的系统组件节点，按手拖渲染器重写成同一套 HTML/CSS 结构。
 * 只替换已识别的 query/table/action，不删其它节点（含自由 HTML、卡片列表）。
 */
export function canonicalizePrototypeBuilderBlocks(html: string): string {
  // 只用壳资源：全量 ensureBuilderAssets 会结构修复所有屏，误伤手建影响范围
  let out = stripRedundantQueryActionButtonsFromHtml(
    ensureBuilderShellAssets(String(html || "")),
  );
  // 全局安全修复：查询卡误包列表（手建/AI 都会中招）
  out = repairNestedBlocksInsideQueryCards(out);
  if (
    !/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(out)
  ) {
    return out;
  }

  const sectionIds: string[] = [];
  const secRe = /<section\b[^>]*\bid=["']([^"']+)["'][^>]*>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = secRe.exec(out))) {
    const id = String(sm[1] || "").trim();
    if (id && !sectionIds.includes(id)) sectionIds.push(id);
  }

  const rewriteChunk = (chunk: string, platform: ScopePlatform) => {
    const blocks = extractRewritableMainBlocksFromHtml(chunk);
    if (!blocks.length) return ensureCanonicalListPageOrder(chunk);
    let next = chunk;
    for (const b of blocks) {
      const compiled = compileOneMainContentBlock(b, blocks, platform);
      if (!compiled.trim()) continue;
      const found = findElementByDataPmBlockId(next, b.id);
      if (!found) continue;
      next = next.slice(0, found.start) + compiled + next.slice(found.end);
    }
    // 系统组件生成页也统一：查询 → 操作项 → 列表
    return ensureCanonicalListPageOrder(next);
  };

  for (const sid of sectionIds) {
    const range = findTaggedBlockRange(out, "section", sid);
    if (!range) continue;
    const section = out.slice(range.start, range.end);
    // 手建整页禁止被自动 canonicalize 重写（含查询字段），避免打开任意需求时改掉全站原型
    if (/\bdata-pm-builder=["']1["']/i.test(section.match(/^<section\b[^>]*>/i)?.[0] || "")) {
      continue;
    }
    const platform: ScopePlatform =
      detectSurfacePlatform(out, sid) === "mobile" ? "mobile" : "web";
    const nextSection = rewriteChunk(section, platform);
    if (nextSection !== section) {
      out = out.slice(0, range.start) + nextSection + out.slice(range.end);
    }
  }

  // 弹层（.modal）内也可能有操作/表单区按钮
  const modalRe =
    /<div\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*\bid=["']([^"']+)["'][^>]*>/gi;
  const modalIds: string[] = [];
  let mm: RegExpExecArray | null;
  while ((mm = modalRe.exec(out))) {
    const id = String(mm[1] || "").trim();
    if (id && !modalIds.includes(id)) modalIds.push(id);
  }
  for (const mid of modalIds) {
    const range = findTaggedBlockRange(out, "div", mid);
    if (!range) continue;
    const block = out.slice(range.start, range.end);
    if (
      !/data-pm-block-type=["'](?:query|table|action|detail)["']/i.test(block)
    ) {
      continue;
    }
    // 弹层跟随宿主端：写在移动端壳内的弹窗不要被洗成 Web 中后台样式
    const hostMobile =
      /data-pm-platform=["']mobile["']/i.test(block) ||
      /\bpm-mobile-shell\b/i.test(
        out.slice(Math.max(0, range.start - 800), range.start),
      );
    const nextBlock = rewriteChunk(block, hostMobile ? "mobile" : "web");
    if (nextBlock !== block) {
      out = out.slice(0, range.start) + nextBlock + out.slice(range.end);
    }
  }

  return out;
}

/**
 * 保证至少有一个 .screen.active；若多个 active，只保留第一个。
 * 避免 AI 漏写 active 或全写 active 导致多屏平铺。
 */
export function ensureSingleActiveScreen(html: string): string {
  const src = String(html || "");
  if (!/\bclass=["'][^"']*\bscreen\b/i.test(src)) return src;

  const openRe =
    /<section\b[^>]*\bclass=["']([^"']*\bscreen\b[^"']*)["'][^>]*>/gi;
  const matches: Array<{
    full: string;
    classes: string;
    index: number;
    hasActive: boolean;
  }> = [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(src))) {
    const classes = m[1] || "";
    matches.push({
      full: m[0],
      classes,
      index: m.index,
      hasActive: /\bactive\b/i.test(classes),
    });
  }
  if (!matches.length) return src;

  const activeCount = matches.filter((x) => x.hasActive).length;
  if (activeCount === 1) return src;

  // 无 active → 激活第一个；多个 active → 保留第一个已带 active 的
  const keepIndex =
    activeCount === 0
      ? 0
      : Math.max(
          0,
          matches.findIndex((x) => x.hasActive),
        );

  let out = src;
  // 从后往前改，避免偏移
  for (let i = matches.length - 1; i >= 0; i--) {
    const item = matches[i];
    const keepActive = i === keepIndex;
    let nextCls = item.classes
      .replace(/\bactive\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (keepActive) nextCls = `${nextCls} active`.trim();
    const nextFull = item.full.replace(
      /class=["'][^"']*["']/,
      `class="${nextCls}"`,
    );
    out =
      out.slice(0, item.index) +
      nextFull +
      out.slice(item.index + item.full.length);
  }
  return out;
}

/** 流式生成/旧标签页不得用丢失大部分弹窗的整稿覆盖稳定原型。 */
export function hasCatastrophicPrototypeSurfaceLoss(
  currentHtml: string,
  nextHtml: string,
): boolean {
  const count = (html: string) =>
    (
      String(html || "").match(
        /<(?:div|section|aside)\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*>/gi,
      ) || []
    ).length;
  const before = count(currentHtml);
  const after = count(nextHtml);
  return before >= 4 && after * 2 < before;
}

/**
 * 流式预览可用旧稳定稿兜底；服务端已落库并抬高 revision 的正式稿必须生效。
 */
export function shouldRejectPrototypePreviewUpdate(
  currentHtml: string,
  nextHtml: string,
  committedSave: boolean,
): boolean {
  return (
    !committedSave &&
    hasCatastrophicPrototypeSurfaceLoss(currentHtml, nextHtml)
  );
}

/** 在单层区块上写入弹窗绑定（不含快捷链接内嵌页） */
function bindModalToBlocksFlat(
  blocks: BuilderBlock[],
  key: string,
  modalSurfaceId: string,
): { blocks: BuilderBlock[]; hit: boolean } {
  if (key.startsWith("action:")) {
    const actionId = key.slice("action:".length);
    let hit = false;
    const next = blocks.map((b) => {
      if (b.type === "action" && b.id === actionId) {
        hit = true;
        return { ...b, modalSurfaceId };
      }
      return b;
    });
    return { blocks: next, hit };
  }

  if (key.startsWith("table:")) {
    const rest = key.slice("table:".length);
    const sep = rest.indexOf(":");
    if (sep < 0) return { blocks, hit: false };
    const tableId = rest.slice(0, sep);
    const actionName = rest.slice(sep + 1);
    let hit = false;
    const next = blocks.map((b) => {
      if (b.type !== "table" || b.id !== tableId) return b;
      hit = true;
      return {
        ...b,
        actionModals: {
          ...(b.actionModals || {}),
          [actionName]: modalSurfaceId,
        },
      };
    });
    return { blocks: next, hit };
  }

  if (key.startsWith("cardList:")) {
    const rest = key.slice("cardList:".length);
    const sep = rest.indexOf(":");
    if (sep < 0) return { blocks, hit: false };
    const listId = rest.slice(0, sep);
    const actionName = rest.slice(sep + 1);
    let hit = false;
    const next = blocks.map((b) => {
      if (b.type !== "cardList" || b.id !== listId) return b;
      hit = true;
      return {
        ...b,
        actionModals: {
          ...(b.actionModals || {}),
          [actionName]: modalSurfaceId,
        },
      };
    });
    return { blocks: next, hit };
  }

  if (key.startsWith("detailSec:")) {
    // detailSec:detailId:sectionId:actionName
    const rest = key.slice("detailSec:".length);
    const parts = rest.split(":");
    if (parts.length < 3) return { blocks, hit: false };
    const detailId = parts[0];
    const sectionId = parts[1];
    const actionName = parts.slice(2).join(":");
    let hit = false;
    const next = blocks.map((b) => {
      if (b.type !== "detail" || b.id !== detailId) return b;
      const sections = (b.sections || []).map((s) => {
        if (s.id !== sectionId) return s;
        hit = true;
        return {
          ...s,
          actionModals: {
            ...(s.actionModals || {}),
            [actionName]: modalSurfaceId,
          },
        };
      });
      return { ...b, sections };
    });
    return { blocks: next, hit };
  }

  if (key.startsWith("detailBlock:")) {
    // detailBlock:detailId:actionName
    const rest = key.slice("detailBlock:".length);
    const sep = rest.indexOf(":");
    if (sep < 0) return { blocks, hit: false };
    const detailId = rest.slice(0, sep);
    const actionName = rest.slice(sep + 1);
    let hit = false;
    const next = blocks.map((b) => {
      if (b.type !== "detail" || b.id !== detailId) return b;
      hit = true;
      return {
        ...b,
        blockActionModals: {
          ...(b.blockActionModals || {}),
          [actionName]: modalSurfaceId,
        },
      };
    });
    return { blocks: next, hit };
  }
  return { blocks, hit: false };
}

/** 把弹窗绑定写回宿主页的操作项 / 列表 / 卡片列表（含快捷链接内嵌页） */
export function detailActionKeys(block: {bindActionKey?: string | null; bindActionKeys?: string[]}): string[] {
  const raw = Array.isArray(block.bindActionKeys) ? block.bindActionKeys : [block.bindActionKey || ''];
  return [...new Set(raw.map(key => String(key).trim()).filter(Boolean))];
}

export function bindModalToHostBlocks(
  blocks: BuilderBlock[],
  bindActionKey: string,
  modalSurfaceId: string,
): BuilderBlock[] {
  const key = String(bindActionKey || "").trim();
  if (!key || !modalSurfaceId) return blocks;

  const flat = bindModalToBlocksFlat(blocks, key, modalSurfaceId);
  if (flat.hit) return flat.blocks;

  let changed = false;
  const next = flat.blocks.map((b) => {
    if (b.type !== "shortcut") return b;
    let shortcutChanged = false;
    const items = (b.items || []).map((it) => {
      const pageBlocks = normalizeBlocks(it.linkPageBlocks);
      if (!pageBlocks.length) return it;
      const nested = bindModalToBlocksFlat(pageBlocks, key, modalSurfaceId);
      if (!nested.hit) return it;
      shortcutChanged = true;
      changed = true;
      return { ...it, linkPageBlocks: nested.blocks };
    });
    return shortcutChanged ? { ...b, items } : b;
  });
  return changed ? next : blocks;
}

/** 清除宿主页上指向某弹窗的操作绑定（含快捷链接内嵌页） */
export function unbindModalFromHostBlocks(
  blocks: BuilderBlock[],
  modalSurfaceId: string,
): BuilderBlock[] {
  const sid = String(modalSurfaceId || "").trim();
  if (!sid) return blocks;

  const clearFlat = (list: BuilderBlock[]): BuilderBlock[] =>
    list.map((b) => {
      if (b.type === "action" && b.modalSurfaceId === sid) {
        return { ...b, modalSurfaceId: null };
      }
      if (b.type === "table" && b.actionModals) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(b.actionModals)) {
          if (v !== sid) next[k] = v;
        }
        return { ...b, actionModals: next };
      }
      if (b.type === "cardList" && b.actionModals) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(b.actionModals)) {
          if (v !== sid) next[k] = v;
        }
        return { ...b, actionModals: next };
      }
      if (b.type === "detail") {
        let nextBlock = b;
        if (b.blockActionModals) {
          const next: Record<string, string> = {};
          for (const [k, v] of Object.entries(b.blockActionModals)) {
            if (v !== sid) next[k] = v;
          }
          nextBlock = { ...nextBlock, blockActionModals: next };
        }
        if (b.sections?.length) {
          nextBlock = {
            ...nextBlock,
            sections: b.sections.map((s) => {
              if (!s.actionModals) return s;
              const next: Record<string, string> = {};
              for (const [k, v] of Object.entries(s.actionModals)) {
                if (v !== sid) next[k] = v;
              }
              return { ...s, actionModals: next };
            }),
          };
        }
        return nextBlock;
      }
      return b;
    });

  return clearFlat(blocks).map((b) => {
    if (b.type !== "shortcut") return b;
    return {
      ...b,
      items: (b.items || []).map((it) => {
        const pageBlocks = normalizeBlocks(it.linkPageBlocks);
        if (!pageBlocks.length) return it;
        return { ...it, linkPageBlocks: clearFlat(pageBlocks) };
      }),
    };
  });
}

/** 弹窗在原型里的 surfaceId */
export function modalBlockSurfaceId(
  b: Extract<BuilderBlock, { type: "modal" }>,
): string {
  const fromField = String(b.surfaceId || "").trim();
  if (fromField) return fromField;
  return stableScopeId(b.title || b.id);
}

/**
 * 解析工具栏按钮主/次样式。
 * 缺省时按文案兜底，避免「未写 style 就一律主按钮」。
 */
export function normalizeActionButtonStyle(
  style: unknown,
  title?: unknown,
): "primary" | "default" {
  const s = String(style || "").trim().toLowerCase();
  if (
    s === "primary" ||
    s === "main" ||
    s === "primarybtn" ||
    s === "主" ||
    s === "主按钮" ||
    s === "强调"
  ) {
    return "primary";
  }
  if (
    s === "default" ||
    s === "secondary" ||
    s === "ghost" ||
    s === "outline" ||
    s === "次" ||
    s === "次按钮" ||
    s === "普通"
  ) {
    return "default";
  }
  const t = String(title || "").trim();
  if (/^(搜索|查询|新增|新建|创建|保存|确定|确认|提交|发布|立即)/.test(t)) {
    return "primary";
  }
  if (/重置|取消|导出|返回|关闭|批量解除|刷新|下载|清空/.test(t)) {
    return "default";
  }
  return "default";
}

/**
 * 查询组件已自带「查询/重置」：若同页再挂同名操作按钮会重复。
 * 整页表单也不应带查询类操作。
 */
export function stripRedundantQueryActionBlocks(
  blocks: BuilderBlock[],
): BuilderBlock[] {
  const list = Array.isArray(blocks) ? blocks : [];
  if (!list.length) return list;
  const hasQuery = list.some((b) => b.type === "query");
  const isFormPage = list.some(
    (b) => b.type === "detail" && (b.interactType || "modal") === "page",
  );
  if (!hasQuery && !isFormPage) return list;
  return list.filter((b) => {
    if (b.type !== "action") return true;
    const title = String(b.title || "")
      .replace(/^[＋+]\s*/, "")
      .trim();
    return !/^(查询|重置|搜索)$/.test(title);
  });
}

export function normalizeBlocks(raw: unknown): BuilderBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: BuilderBlock[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const type = o.type;
    const id = String(o.id || uid("b"));
    if (type === "query") {
      const fields = Array.isArray(o.fields)
        ? o.fields
            .map((f) => parseBuilderQueryField(f))
            .filter(Boolean)
            .map((f) => {
              // 兼容旧数据：查询里的 date 曾表示时间区间
              const field = f as BuilderQueryField;
              if (field.control === "date") {
                return { ...field, control: "daterange" as const };
              }
              return field;
            })
        : [];
      // 同标签只留一份，避免识图把筛选项抄两遍
      const seenLabels = new Set<string>();
      const dedupedFields = (fields as BuilderQueryField[]).filter((f) => {
        const key = String(f.label || "")
          .trim()
          .replace(/[:：]\s*$/, "")
          .toLowerCase();
        if (!key || seenLabels.has(key)) return false;
        seenLabels.add(key);
        return true;
      });
      out.push({
        id,
        type: "query",
        title: String(o.title || "查询条件"),
        fields: dedupedFields,
      });
    } else if (type === "table") {
      const columns = Array.isArray(o.columns)
        ? o.columns
            .map((c) => parseBuilderTableColumn(c))
            .filter(Boolean)
        : [];
      const actions = Array.isArray(o.actions)
        ? o.actions.map((a) => String(a))
        : ["详情"];
      const actionModals: Record<string, string> = {};
      if (o.actionModals && typeof o.actionModals === "object") {
        for (const [k, v] of Object.entries(
          o.actionModals as Record<string, unknown>,
        )) {
          if (k && v) actionModals[k] = String(v);
        }
      }
      out.push({
        id,
        type: "table",
        title: String(o.title || "数据列表"),
        columns: (columns as BuilderTableColumn[]).length
          ? (columns as BuilderTableColumn[])
          : [
              { id: uid("c"), label: "编号", sample: "" },
              { id: uid("c"), label: "名称", sample: "" },
              { id: uid("c"), label: "状态", sample: "" },
              { id: uid("c"), label: "操作", sample: "" },
            ],
        actions,
        actionModals,
        showSelectColumn: Boolean(o.showSelectColumn),
      });
    } else if (type === "action") {
      out.push({
        id,
        type: "action",
        title: String(o.title || "操作"),
        style: normalizeActionButtonStyle(o.style, o.title),
        modalSurfaceId:
          o.modalSurfaceId == null || o.modalSurfaceId === ""
            ? null
            : String(o.modalSurfaceId),
      });
    } else if (type === "modal") {
      const fields = Array.isArray(o.fields)
        ? o.fields.map((f) => parseBuilderQueryField(f)).filter(Boolean)
        : [
            { id: uid("f"), label: "名称", control: "input" as const },
            { id: uid("f"), label: "备注", control: "input" as const },
          ];
      out.push({
        id,
        type: "modal",
        title: String(o.title || "弹窗"),
        modalVariant: o.modalVariant === "form" ? "form" : "tip",
        bodyText: String(o.bodyText || ""),
        fields: fields as BuilderQueryField[],
        primaryBtn: String(o.primaryBtn || "确认"),
        cancelBtn: String(o.cancelBtn || "取消"),
        bindActionKey:
          o.bindActionKey == null || o.bindActionKey === ""
            ? null
            : String(o.bindActionKey),
        surfaceId:
          o.surfaceId == null || o.surfaceId === ""
            ? null
            : String(o.surfaceId),
      });
    } else if (type === "menu") {
      out.push({
        id,
        type: "menu",
        title: String(o.title || "菜单"),
        menuLevel: o.menuLevel === "2" ? "2" : "1",
        parentMenuId:
          o.parentMenuId == null || o.parentMenuId === ""
            ? null
            : String(o.parentMenuId),
      });
    } else if (type === "detail") {
      const parseDetailLists = (raw: unknown): BuilderDetailEmbeddedList[] => {
        if (!Array.isArray(raw)) return [];
        return raw
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const x = item as Record<string, unknown>;
            const columns = Array.isArray(x.columns)
              ? x.columns
                  .map((c) => parseBuilderTableColumn(c))
                  .filter(Boolean)
              : [];
            return {
              id: String(x.id || uid("dl")),
              title: x.title == null ? "列表信息" : String(x.title).trim(),
              columns: (columns as BuilderTableColumn[]).length
                ? (columns as BuilderTableColumn[])
                : [
                    { id: uid("c"), label: "名称", mode: "input" as const },
                    { id: uid("c"), label: "状态", mode: "readonly" as const },
                  ],
              toolbarActions: Array.isArray(x.toolbarActions)
                ? x.toolbarActions.map((a) => String(a)).filter(Boolean)
                : ["新增"],
              rowActions: Array.isArray(x.rowActions)
                ? x.rowActions.map((a) => String(a)).filter(Boolean)
                : ["编辑", "删除"],
            } as BuilderDetailEmbeddedList;
          })
          .filter(Boolean) as BuilderDetailEmbeddedList[];
      };
      const fields = Array.isArray(o.fields)
        ? o.fields.map((f) => parseBuilderQueryField(f)).filter(Boolean)
        : [
            { id: uid("f"), label: "编号", control: "disabled" as const },
            { id: uid("f"), label: "名称", control: "input" as const },
          ];
      const perRaw = Number(o.fieldsPerRow);
      const fieldsPerRow: BuilderFieldsPerRow =
        perRaw === 1 || perRaw === 3 ? perRaw : 2;
      const actions = Array.isArray(o.actions)
        ? o.actions.map((a) => String(a)).filter(Boolean)
        : ["返回", "编辑"];
      const sections: BuilderDetailSection[] = Array.isArray(o.sections)
        ? o.sections
            .map((s): BuilderDetailSection | null => {
              if (!s || typeof s !== "object") return null;
              const x = s as Record<string, unknown>;
              const secFields = Array.isArray(x.fields)
                ? x.fields.map((f) => parseBuilderQueryField(f)).filter(Boolean)
                : [];
              return {
                id: String(x.id || uid("sec")),
                title: String(x.title || "信息块"),
                fields: secFields as BuilderQueryField[],
                lists: parseDetailLists(x.lists),
                headerActions: Array.isArray(x.headerActions)
                  ? x.headerActions
                      .map((a) => String(a || "").trim())
                      .filter(Boolean)
                  : [],
                actions: Array.isArray(x.actions)
                  ? x.actions.map((a) => String(a || "").trim()).filter(Boolean)
                  : [],
                actionModals:
                  x.actionModals &&
                  typeof x.actionModals === "object" &&
                  !Array.isArray(x.actionModals)
                    ? Object.fromEntries(
                        Object.entries(
                          x.actionModals as Record<string, unknown>,
                        )
                          .map(([k, v]) => [
                            String(k || "").trim(),
                            String(v || "").trim(),
                          ])
                          .filter(([k, v]) => k && v),
                      )
                    : {},
              };
            })
            .filter((s): s is BuilderDetailSection => Boolean(s))
        : [];
      const blockActions = Array.isArray(o.blockActions)
        ? o.blockActions.map((a) => String(a || "").trim()).filter(Boolean)
        : [];
      const blockActionModals =
        o.blockActionModals &&
        typeof o.blockActionModals === "object" &&
        !Array.isArray(o.blockActionModals)
          ? Object.fromEntries(
              Object.entries(o.blockActionModals as Record<string, unknown>)
                .map(([k, v]) => [
                  String(k || "").trim(),
                  String(v || "").trim(),
                ])
                .filter(([k, v]) => k && v),
            )
          : {};
      out.push({
        id,
        type: "detail",
        title: String(o.title || "表单"),
        fieldsPerRow,
        interactType: o.interactType === "page" ? "page" : "modal",
        useSections: Boolean(o.useSections),
        fields: fields as BuilderQueryField[],
        lists: parseDetailLists(o.lists),
        sections,
        blockActions,
        blockActionModals,
        actions: actions.length ? actions : ["返回"],
        bindActionKeys: Array.isArray(o.bindActionKeys)
          ? [...new Set(o.bindActionKeys.map((key: unknown) => String(key).trim()).filter(Boolean))] as string[]
          : undefined,
        bindActionKey:
          o.bindActionKey == null || o.bindActionKey === ""
            ? null
            : String(o.bindActionKey),
        surfaceId:
          o.surfaceId == null || o.surfaceId === ""
            ? null
            : String(o.surfaceId),
      });
    } else if (type === "back") {
      out.push({
        id,
        type: "back",
        title: String(o.title || "返回"),
      });
    } else if (type === "pageTitle") {
      out.push({
        id,
        type: "pageTitle",
        title: String(o.title || "页面标题"),
      });
    } else if (type === "shortcut") {
      const rawItems = Array.isArray(o.items) ? o.items : [];
      const items: BuilderShortcutItem[] = rawItems
        .map((it: unknown, idx: number) => {
          const row =
            it && typeof it === "object"
              ? (it as Record<string, unknown>)
              : {};
          const item: BuilderShortcutItem = {
            id: String(row.id || `si-${idx}`),
            label: String(row.label || "").trim() || `入口${idx + 1}`,
            badge: row.badge == null ? "" : String(row.badge),
            icon: "default",
            linkPageTitle:
              row.linkPageTitle == null ? "" : String(row.linkPageTitle),
            linkSurfaceId:
              row.linkSurfaceId == null || row.linkSurfaceId === ""
                ? null
                : String(row.linkSurfaceId),
            linkPageBlocks: Array.isArray(row.linkPageBlocks)
              ? normalizeBlocks(row.linkPageBlocks)
              : undefined,
          };
          return item;
        })
        .filter((it) => it.label);
      const perRaw = Number(o.itemsPerRow);
      const itemsPerRow: 2 | 3 | 4 =
        perRaw === 2 || perRaw === 4 ? perRaw : 3;
      out.push({
        id,
        type: "shortcut",
        title: String(o.title || "快捷入口"),
        itemsPerRow,
        items: items,
      });
    } else if (type === "cardList") {
      const rawFields = Array.isArray(o.fields) ? o.fields : [];
      const fields: BuilderCardListField[] = rawFields
        .map((it: unknown, idx: number) => {
          const row =
            it && typeof it === "object"
              ? (it as Record<string, unknown>)
              : {};
          const item: BuilderCardListField = {
            id: String(row.id || `cf-${idx}`),
            label: String(row.label || "").trim() || `字段${idx + 1}`,
            sample: row.sample == null ? "" : String(row.sample),
            highlight: Boolean(row.highlight),
          };
          return item;
        })
        .filter((f) => f.label);
      const actions = Array.isArray(o.actions)
        ? o.actions.map((a: unknown) => String(a || "").trim()).filter(Boolean)
        : [];
      const actionModals: Record<string, string> = {};
      if (o.actionModals && typeof o.actionModals === "object") {
        for (const [k, v] of Object.entries(
          o.actionModals as Record<string, unknown>,
        )) {
          if (k && v) actionModals[String(k)] = String(v);
        }
      }
      const previewRaw = Number(o.previewCount);
      const previewCount =
        Number.isFinite(previewRaw) && previewRaw > 0
          ? Math.min(5, Math.floor(previewRaw))
          : 2;
      out.push({
        id,
        type: "cardList",
        title: String(o.title || "卡片列表"),
        fields,
        timeSample:
          o.timeSample == null ? "" : String(o.timeSample),
        showTimeDot: o.showTimeDot !== false,
        actions,
        actionModals,
        previewCount,
      });
    }
  }
  return stripRedundantQueryActionBlocks(out);
}

function parseTableColumnMode(
  raw: unknown,
): NonNullable<BuilderTableColumn["mode"]> {
  if (raw === "input" || raw === "select" || raw === "pick") return raw;
  return "readonly";
}

function parseBuilderTableColumn(raw: unknown): BuilderTableColumn | null {
  if (!raw || typeof raw !== "object") return null;
  const y = raw as Record<string, unknown>;
  const mode = parseTableColumnMode(y.mode);
  const options =
    mode === "select" && Array.isArray(y.options)
      ? y.options.map((o) => String(o ?? "").trim()).filter(Boolean)
      : mode === "select"
        ? ["选项1", "选项2"]
        : undefined;
  const helpText = String(y.helpText ?? y.helpTipText ?? "").trim();
  const helpTip = Boolean(y.helpTip) && Boolean(helpText);
  return {
    id: String(y.id || uid("c")),
    label: String(y.label || "列").trim() || "列",
    mode,
    required: Boolean(y.required),
    options,
    sample: y.sample == null ? "" : String(y.sample),
    helpTip,
    helpText: helpTip ? helpText : "",
  };
}

/** 列预览示例：优先用配置的 sample，空则「示例N」 */
export function columnPreviewSample(c: BuilderTableColumn, row = 1): string {
  let sample = String(c.sample || "").trim();
  if (!sample) return `示例${row}`;
  if (row > 1 && /00001/.test(sample)) {
    return sample.replace(/00001/, `0000${row}`);
  }
  if (row > 1 && /^\d+$/.test(sample)) {
    return String(Number(sample) + (row - 1));
  }
  return sample;
}

function describeListColumnForPrd(c: BuilderTableColumn): string {
  const req = c.required ? "必填" : "非必填";
  const tip =
    c.helpTip && String(c.helpText || "").trim()
      ? `/提示:${String(c.helpText).trim()}`
      : "";
  if (c.mode === "select") {
    const opts = (c.options || []).filter(Boolean).join("/");
    return `${c.label}(下拉/${req}${opts ? `:${opts}` : ""}${tip})`;
  }
  if (c.mode === "pick") return `${c.label}(选择/${req}${tip})`;
  if (c.mode === "input") return `${c.label}(可输入/${req}${tip})`;
  return `${c.label}(不可输入/${req}${tip})`;
}

function listColumnLabelHtml(c: BuilderTableColumn): string {
  const star = c.required
    ? `<span class="pm-required" aria-hidden="true">*</span>`
    : "";
  const tip = String(c.helpText || "").trim();
  const help =
    c.helpTip && tip
      ? `<span class="pm-col-help" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}">?</span>`
      : "";
  return `${star}<span class="pm-col-label-text">${esc(c.label)}</span>${help}`;
}

function listColumnThHtml(c: BuilderTableColumn): string {
  const tip = String(c.helpText || "").trim();
  const helpAttr =
    c.helpTip && tip ? ` data-pm-col-help="${esc(tip)}"` : "";
  const reqAttr = c.required ? ` data-pm-col-required="1"` : "";
  return `<th${reqAttr}${helpAttr}>${listColumnLabelHtml(c)}</th>`;
}

function renderListColumnSelectHtml(c: BuilderTableColumn): string {
  const opts = (c.options || []).map((o) => String(o).trim()).filter(Boolean);
  const useOpts = opts.length ? opts : ["请选择"];
  const sample = String(c.sample || "").trim();
  const selected =
    sample && useOpts.includes(sample) ? sample : useOpts[0] || "";
  return `<select class="pm-list-cell-select" aria-label="${esc(c.label)}">${useOpts
    .map(
      (o) =>
        `<option value="${esc(o)}"${o === selected ? " selected" : ""}>${esc(o)}</option>`,
    )
    .join("")}</select>`;
}

/** 列表「选择」列：蓝色两字示意 */
function renderListColumnPickHtml(): string {
  return `<button type="button" class="pm-list-cell-pick">选择</button>`;
}

function esc(s: string) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderQueryBlock(b: Extract<BuilderBlock, { type: "query" }>) {
  const fields = b.fields
    .map((f) => {
      if (f.control === "select") {
        return `<div class="filter-item">${renderFieldLabelHtml(f)}${renderSelectControlHtml(f, "全部")}</div>`;
      }
      if (f.control === "daterange") {
        // 参考图：左「时间类型」下拉 + 右「开始日期 至 结束日期」
        const typeOpts = (
          f.options?.length ? f.options : DEFAULT_DATERANGE_TYPE_OPTIONS
        )
          .map((o) => String(o || "").trim())
          .filter(Boolean);
        const opts =
          typeOpts.length > 0 ? typeOpts : [...DEFAULT_DATERANGE_TYPE_OPTIONS];
        const sample = String(f.sample || "").trim();
        const selected =
          (sample && opts.includes(sample) && sample) ||
          (f.label && opts.includes(f.label) && f.label) ||
          opts[0];
        const typeAttr = esc(selected);
        const optionHtml = opts
          .map((o) => {
            const t = esc(o);
            return `<option${o === selected ? " selected" : ""}>${t}</option>`;
          })
          .join("");
        return `<div class="filter-item filter-item-daterange" data-pm-control="daterange" data-pm-date-label="${typeAttr}">
  ${renderFieldLabelHtml(f)}
  <div class="pm-daterange" title="${typeAttr}">
    <div class="pm-daterange-type">
      <select aria-label="时间类型">
        ${optionHtml}
      </select>
    </div>
    <div class="pm-daterange-picker">
      <span class="pm-daterange-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.25" stroke="currentColor" stroke-width="1.2"/><path d="M8 4.5V8l2.2 1.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <span class="pm-daterange-ph">开始日期</span>
      <span class="pm-daterange-sep">至</span>
      <span class="pm-daterange-ph">结束日期</span>
    </div>
  </div>
</div>`;
      }
      if (f.control === "date") {
        return `<div class="filter-item" data-pm-control="date">${renderFieldLabelHtml(f)}<input type="date" /></div>`;
      }
      return `<div class="filter-item">${renderFieldLabelHtml(f)}<input type="text" placeholder="请输入" /></div>`;
    })
    .join("\n");
  // 查询/重置与筛选项同一流式布局：一行放得下就同行，放不下再换行
  return `<div class="card pm-block" data-pm-block-id="${esc(b.id)}" data-pm-block-type="query">
  <div class="filter-grid">
${fields}
  </div>
  <div class="filter-actions"><button type="button" class="btn btn-primary">查询</button><button type="button" class="btn">重置</button></div>
</div>`;
}

/** 表单组件里交互类型为「整页」的 surfaceId 集合 */
function collectDetailPageSurfaceIds(blocks: BuilderBlock[]): Set<string> {
  const ids = new Set<string>();
  for (const b of blocks) {
    if (b.type === "detail" && (b.interactType || "modal") === "page") {
      ids.add(detailBlockSurfaceId(b));
    }
  }
  return ids;
}

/** 打开绑定表面：运行时判断目标是整页还是弹窗（块操作常绑到其它整页表单） */
function surfaceOpenOnclick(
  surfaceId: string | null | undefined,
  _pageSurfaceIds?: Set<string>,
): string {
  const id = String(surfaceId || "").trim();
  if (!id) return "";
  return ` onclick="pmOpenBoundSurface('${esc(id)}')"`;
}

/** 单个操作按钮（多个会并入同一行 .pm-action-row，放不下再换行） */
function renderActionButton(
  b: Extract<BuilderBlock, { type: "action" }>,
  pageSurfaceIds: Set<string> = new Set(),
) {
  const cls = b.style === "primary" ? "btn btn-primary" : "btn";
  const onclick = surfaceOpenOnclick(b.modalSurfaceId, pageSurfaceIds);
  return `<button type="button" class="${cls} pm-block" data-pm-block-id="${esc(b.id)}" data-pm-block-type="action"${onclick}>${esc(b.title)}</button>`;
}

function renderTableBlock(
  b: Extract<BuilderBlock, { type: "table" }>,
  pageSurfaceIds: Set<string> = new Set(),
) {
  const normalized = normalizeTableBlock(b);
  const showSelect = Boolean(normalized.showSelectColumn);
  const selectTh = showSelect
    ? `<th class="pm-col-select" aria-label="选择"><input type="checkbox" disabled aria-hidden="true" /></th>`
    : "";
  const selectTd = showSelect
    ? `<td class="pm-col-select"><input type="checkbox" disabled aria-hidden="true" /></td>`
    : "";
  const dataCols = normalized.columns;
  const rowActions = normalized.actions;
  const binds = normalized.actionModals || {};
  const opTh = rowActions.length ? "<th>操作</th>" : "";
  const th =
    selectTh + dataCols.map((c) => listColumnThHtml(c)).join("") + opTh;
  const opTd = rowActions.length
    ? `<td>${rowActions
        .map((a) => {
          const mid = binds[a];
          const onclick = surfaceOpenOnclick(mid, pageSurfaceIds);
          return `<button type="button" class="btn-link"${onclick}>${esc(a)}</button>`;
        })
        .join(" ")}</td>`
    : "";
  const sampleRow = (row: number) =>
    selectTd +
    dataCols.map((c) => `<td>${esc(columnPreviewSample(c, row))}</td>`).join("") +
    opTd;
  // 表头/单元格不换行；列多时由 pm-table-scroll 横向滚动
  return `<div class="card pm-block" data-pm-block-id="${esc(normalized.id)}" data-pm-block-type="table"${showSelect ? ' data-pm-table-select="1"' : ""}>
  <div class="pm-table-scroll">
  <table class="data-table"><thead><tr>${th}</tr></thead><tbody>
    <tr>${sampleRow(1)}</tr>
    <tr>${sampleRow(2)}</tr>
  </tbody></table>
  </div>
</div>`;
}

function renderModalFormFields(fields: BuilderQueryField[]) {
  if (!fields.length) {
    return `<p class="modal-hint">请先配置表单字段</p>`;
  }
  return `<div class="modal-form">${fields
    .map((f) => {
      const sample = fieldPreviewSample(f);
      if (f.control === "disabled") {
        return `<div class="modal-form-item is-disabled" data-pm-control="disabled">${renderFieldLabelHtml(f)}<input type="text" disabled readonly value="${esc(sample || "示例值")}" placeholder="不可编辑" /></div>`;
      }
      if (f.control === "select") {
        return `<div class="modal-form-item" data-pm-control="select">${renderFieldLabelHtml(f)}${renderSelectControlHtml(f)}</div>`;
      }
      if (f.control === "radio") {
        return `<div class="modal-form-item" data-pm-control="radio">${renderFieldLabelHtml(f)}${renderRadioControlHtml(f)}</div>`;
      }
      if (f.control === "date") {
        return `<div class="modal-form-item" data-pm-control="date">${renderFieldLabelHtml(f)}<input type="date"${sample ? ` value="${esc(sample)}"` : ""} /></div>`;
      }
      if (f.control === "daterange") {
        const parts = sample.split(/\s*至\s*|\s*-\s*|\s*~\s*/).map((s) => s.trim());
        const start = parts[0] || "";
        const end = parts[1] || "";
        return `<div class="modal-form-item" data-pm-control="daterange">${renderFieldLabelHtml(f)}<div class="pm-form-daterange"><input type="date" aria-label="开始日期"${start ? ` value="${esc(start)}"` : ""} /><span class="pm-daterange-sep">至</span><input type="date" aria-label="结束日期"${end ? ` value="${esc(end)}"` : ""} /></div></div>`;
      }
      if (f.control === "attachment") {
        return `<div class="modal-form-item" data-pm-control="attachment">${renderFieldLabelHtml(f)}${renderAttachmentControlHtml()}</div>`;
      }
      return `<div class="modal-form-item" data-pm-control="input">${renderFieldLabelHtml(f)}<input type="text" placeholder="请输入${esc(f.label)}"${sample ? ` value="${esc(sample)}"` : ""} /></div>`;
    })
    .join("\n")}</div>`;
}

function renderModalInner(
  b: Extract<BuilderBlock, { type: "modal" }>,
  surfaceId: string,
) {
  const closeId = surfaceId || b.id;
  const isForm = b.modalVariant === "form";
  const body = isForm
    ? `${b.bodyText.trim() ? `<p class="modal-hint">${esc(b.bodyText)}</p>` : ""}${renderModalFormFields(b.fields || [])}`
    : `<p>${esc(b.bodyText || "确认执行该操作吗？")}</p>`;
  return `<div class="modal-header"><h3>${esc(b.title)}</h3><span class="modal-close" onclick="closeModal('${esc(closeId)}')">&times;</span></div>
<div class="modal-body">${body}</div>
<div class="modal-footer">
  <button type="button" class="btn" onclick="closeModal('${esc(closeId)}')">${esc(b.cancelBtn)}</button>
  <button type="button" class="btn btn-primary" onclick="closeModal('${esc(closeId)}')">${esc(b.primaryBtn)}</button>
</div>`;
}

function renderDetailFormFields(
  fields: BuilderQueryField[],
  fieldsPerRow: BuilderFieldsPerRow,
) {
  if (!fields.length) {
    return "";
  }
  const cols = fieldsPerRow === 1 || fieldsPerRow === 3 ? fieldsPerRow : 2;
  return `<div class="pm-detail-form" style="--pm-detail-cols:${cols}">${fields
    .map((f) => {
      const sample = fieldPreviewSample(f);
      let control = "";
      if (f.control === "disabled") {
        control = `<input type="text" disabled readonly value="${esc(sample || "示例值")}" placeholder="不可编辑" />`;
      } else if (f.control === "select") {
        control = renderSelectControlHtml(f);
      } else if (f.control === "radio") {
        control = renderRadioControlHtml(f);
      } else if (f.control === "date") {
        control = `<input type="date"${sample ? ` value="${esc(sample)}"` : ""} />`;
      } else if (f.control === "daterange") {
        const parts = sample
          .split(/\s*至\s*|\s*-\s*|\s*~\s*/)
          .map((s) => s.trim());
        const start = parts[0] || "";
        const end = parts[1] || "";
        control = `<div class="pm-form-daterange"><input type="date" aria-label="开始日期"${start ? ` value="${esc(start)}"` : ""} /><span class="pm-daterange-sep">至</span><input type="date" aria-label="结束日期"${end ? ` value="${esc(end)}"` : ""} /></div>`;
      } else if (f.control === "attachment") {
        control = renderAttachmentControlHtml();
      } else {
        control = `<input type="text" placeholder="请输入${esc(f.label)}"${sample ? ` value="${esc(sample)}"` : ""} />`;
      }
      const disabledCls = f.control === "disabled" ? " is-disabled" : "";
      return `<div class="pm-detail-item${disabledCls}" data-pm-control="${esc(f.control)}">${renderFieldLabelHtml(f)}<div class="pm-detail-control">${control}</div></div>`;
    })
    .join("\n")}</div>`;
}

/** 详情内列表信息：顶部操作 + 行内操作（均可配置） */
function renderDetailEmbeddedList(
  list: BuilderDetailEmbeddedList,
  opts?: { empty?: boolean; hideTitle?: boolean },
): string {
  const cols = (list.columns || []).filter((c) => String(c.label || "").trim());
  const useCols = cols.length
    ? cols
    : [
        { id: "c1", label: "名称", mode: "readonly" as const },
        { id: "c2", label: "状态", mode: "readonly" as const },
      ];
  const toolbarActions = (list.toolbarActions || [])
    .map((a) => String(a).trim())
    .filter(Boolean);
  const rowActions = (list.rowActions || [])
    .map((a) => String(a).trim())
    .filter(Boolean);
  const th =
    useCols
      .map((c) => listColumnThHtml(c))
      .join("") + (rowActions.length ? "<th>操作</th>" : "");
  const colCount = useCols.length + (rowActions.length ? 1 : 0);
  const toolbarBtns = toolbarActions
    .map((a, i) => {
      const cls = i === 0 ? "btn btn-primary" : "btn";
      return `<button type="button" class="${cls}">${esc(a)}</button>`;
    })
    .join("");
  const listTitle = String(list.title || "").trim();
  const titleHtml = opts?.hideTitle
    ? ""
    : listTitle
      ? `<span class="pm-detail-list-title">${esc(listTitle)}</span>`
      : "";
  const toolbar =
    titleHtml || toolbarBtns
      ? `<div class="pm-detail-list-toolbar">${titleHtml}<div class="pm-detail-list-toolbar-actions">${toolbarBtns}</div></div>`
      : "";

  let tbody = "";
  if (opts?.empty) {
    tbody = `<tr class="pm-detail-list-empty"><td colspan="${colCount}">暂无数据</td></tr>`;
  } else {
    const buildSampleCells = (row: number) =>
      useCols
        .map((c) => {
          if (c.mode === "select") {
            return `<td data-pm-list-col="select">${renderListColumnSelectHtml(c)}</td>`;
          }
          if (c.mode === "pick") {
            return `<td data-pm-list-col="pick">${renderListColumnPickHtml()}</td>`;
          }
          if (c.mode === "input") {
            const v = columnPreviewSample(c, row);
            const shown = String(c.sample || "").trim() ? v : "";
            return `<td data-pm-list-col="input"><input type="text" class="pm-list-cell-input" placeholder="请输入" value="${esc(shown)}" /></td>`;
          }
          return `<td data-pm-list-col="readonly">${esc(columnPreviewSample(c, row))}</td>`;
        })
        .join("");
    const opsCell = rowActions.length
      ? `<td>${rowActions
          .map(
            (a) =>
              `<button type="button" class="btn-link">${esc(a)}</button>`,
          )
          .join(" ")}</td>`
      : "";
    tbody = `<tr>${buildSampleCells(1)}${opsCell}</tr>\n    <tr>${buildSampleCells(2)}${opsCell}</tr>`;
  }

  return `<div class="pm-detail-list${opts?.empty ? " is-empty" : ""}" data-pm-detail-list="1">
  ${toolbar}
  <div class="pm-table-scroll">
  <table class="data-table"><thead><tr>${th}</tr></thead>
  <tbody>
    ${tbody}
  </tbody></table>
  </div>
</div>`;
}

function renderDetailLists(
  lists: BuilderDetailEmbeddedList[] | undefined,
  opts?: { empty?: boolean; hideTitle?: boolean },
): string {
  if (!lists?.length) return "";
  return lists.map((l) => renderDetailEmbeddedList(l, opts)).join("\n");
}

function renderDetailBody(
  b: Extract<BuilderBlock, { type: "detail" }>,
  opts?: {
    pageLayout?: boolean;
    surfaceOpenOnclick?: (id: string | null | undefined) => string;
  },
): string {
  const page = Boolean(opts?.pageLayout);
  const openFn = opts?.surfaceOpenOnclick || (() => "");
  const perRow = b.fieldsPerRow || (page ? 3 : 2);
  if (b.useSections && (b.sections || []).length) {
    const parts = (b.sections || [])
      .filter(
        (s) =>
          String(s.title || "").trim() ||
          (s.fields || []).length ||
          (s.lists || []).length,
      )
      .map((s) => {
        const title = String(s.title || "").trim() || "信息块";
        const fieldsHtml = renderDetailFormFields(s.fields || [], perRow);
        const listsHtml = renderDetailLists(s.lists, {
          empty: false,
          hideTitle: page,
        });
        const body =
          fieldsHtml || listsHtml
            ? `${fieldsHtml}${listsHtml}`
            : `<p class="modal-hint">请先配置字段或列表信息</p>`;
        const blockOps = (s.actions || [])
          .map((a) => String(a).trim())
          .filter(Boolean);
        const binds = s.actionModals || {};
        const ft = blockOps.length
          ? `<div class="pm-detail-section-ft">${blockOps
              .map((a) => {
                const oc = openFn(binds[a]);
                return `<button type="button" class="btn"${oc}>${esc(a)}</button>`;
              })
              .join("")}</div>`
          : "";
        return `<div class="pm-detail-section" data-pm-detail-section="1">
  <h4 class="pm-detail-section-title">${esc(title)}</h4>
  ${body}
  ${ft}
</div>`;
      });
    if (!parts.length) {
      return `<p class="modal-hint">请先配置详情分块与字段</p>`;
    }
    return `<div class="pm-detail-sections">${parts.join("\n")}</div>`;
  }
  const fieldsHtml = renderDetailFormFields(b.fields || [], perRow);
  const listsHtml = renderDetailLists(b.lists, {
    empty: false,
    hideTitle: false,
  });
  if (!fieldsHtml && !listsHtml) {
    return `<p class="modal-hint">请先配置详情字段或列表信息</p>`;
  }
  const blockOps = (b.blockActions || [])
    .map((a) => String(a).trim())
    .filter(Boolean);
  const binds = b.blockActionModals || {};
  const ft = blockOps.length
    ? `<div class="pm-detail-section-ft">${blockOps
        .map((a) => {
          const oc = openFn(binds[a]);
          return `<button type="button" class="btn"${oc}>${esc(a)}</button>`;
        })
        .join("")}</div>`
    : "";
  return `${fieldsHtml}${listsHtml}${ft}`;
}

function renderDetailInner(
  b: Extract<BuilderBlock, { type: "detail" }>,
  surfaceId: string,
) {
  const closeId = surfaceId || b.id;
  const actions = (b.actions || []).length ? b.actions : ["返回"];
  const footer = actions
    .map((name, i) => {
      const isBack = /返回|关闭|取消/.test(name);
      const cls = isBack
        ? "btn"
        : i === actions.length - 1
          ? "btn btn-primary"
          : "btn";
      const onclick = isBack
        ? ` onclick="closeModal('${esc(closeId)}')"`
        : ` onclick="closeModal('${esc(closeId)}')"`;
      return `<button type="button" class="${cls}"${onclick}>${esc(name)}</button>`;
    })
    .join("\n  ");
  return `<div class="modal-header"><h3>${esc(b.title)}</h3><span class="modal-close" onclick="closeModal('${esc(closeId)}')">&times;</span></div>
<div class="modal-body">${renderDetailBody(b)}</div>
<div class="modal-footer">
  ${footer}
</div>`;
}

/** 整页表单：主内容区（带标题头 + 字段 + 底栏操作） */
function renderDetailPageMain(
  b: Extract<BuilderBlock, { type: "detail" }>,
  parentScreenId?: string | null,
  surfaceOpenOnclickFn: (id: string | null | undefined) => string = () => "",
): string {
  const parent = String(parentScreenId || "").trim();
  const actions = (b.actions || []).length ? b.actions : ["返回"];
  const footer = actions
    .map((name, i) => {
      const isBack = /返回|关闭|取消/.test(name);
      const cls = isBack
        ? "btn"
        : i === actions.length - 1
          ? "btn btn-primary"
          : "btn";
      const onclick = parent
        ? ` onclick="switchScreen('${esc(parent)}')"`
        : "";
      return `<button type="button" class="${cls}"${onclick}>${esc(name)}</button>`;
    })
    .join("\n  ");
  return `<div class="card pm-form-page pm-block" data-pm-block-id="${esc(b.id)}" data-pm-block-type="detail" data-pm-interact="page">
  <div class="pm-form-page-head"><h3>${esc(b.title || "表单")}</h3></div>
  <div class="pm-form-page-body">${renderDetailBody(b, {
    pageLayout: true,
    surfaceOpenOnclick: surfaceOpenOnclickFn,
  })}</div>
  <div class="pm-form-page-footer">
  ${footer}
  </div>
</div>`;
}

/** 详情在原型里的 surfaceId */
export function detailBlockSurfaceId(
  b: Extract<BuilderBlock, { type: "detail" }>,
): string {
  const fromField = String(b.surfaceId || "").trim();
  if (fromField) return fromField;
  return stableScopeId(b.title || b.id);
}

/** 整页表单顶栏「页面标题」稳定 id（避免每次 upsert 换 id 导致右键找不到） */
export function detailPageTitleBlockId(detailId: string): string {
  return `${String(detailId || "").trim()}__pt`;
}

/** 整页表单顶栏「返回」稳定 id */
export function detailPageBackBlockId(detailId: string): string {
  return `${String(detailId || "").trim()}__back`;
}

/** 解析整页表单壳组件 id → 所属表单组件 id */
export function parseDetailShellBlockId(
  blockId: string,
): { detailId: string; kind: "pt" | "back" } | null {
  const id = String(blockId || "").trim();
  const m = /^(.*)__(pt|back)$/.exec(id);
  if (!m?.[1] || !m[2]) return null;
  return { detailId: m[1], kind: m[2] as "pt" | "back" };
}

/** 整页组件顺序：页面标题/返回/菜单进壳，查询 → 操作项 → 列表（弹窗/详情单独表面） */
export function sortBlocksForScreen(blocks: BuilderBlock[]): BuilderBlock[] {
  const rank: Record<string, number> = {
    pageTitle: -3,
    back: -2,
    menu: -1,
    shortcut: 0,
    query: 1,
    action: 2,
    cardList: 3,
    table: 4,
    modal: 5,
    detail: 6,
  };
  return [...blocks].sort(
    (a, b) => (rank[a.type] ?? 9) - (rank[b.type] ?? 9),
  );
}

/**
 * 根据「链接页面」标题生成/保留 surfaceId，并初始化/保留内嵌页组件。
 * 标题清空则取消链接；标题不变则保留原 surfaceId 与页内组件。
 */
export function defaultShortcutLinkPageBlocks(title: string): BuilderBlock[] {
  const t = String(title || "").trim() || "页面";
  return sortBlocksForScreen([
    {
      ...createDefaultBlock("pageTitle"),
      title: t,
    },
    createDefaultBlock("back"),
  ]);
}

export function prepareShortcutItemsWithLinks(
  items: BuilderShortcutItem[],
  prevItems?: BuilderShortcutItem[],
): BuilderShortcutItem[] {
  const prevById = new Map((prevItems || []).map((it) => [it.id, it]));
  return (items || []).map((it) => {
    const title = String(it.linkPageTitle || "").trim();
    if (!title) {
      return {
        ...it,
        linkPageTitle: "",
        linkSurfaceId: null,
        linkPageBlocks: undefined,
      };
    }
    const prev = prevById.get(it.id);
    const prevTitle = String(prev?.linkPageTitle || "").trim();
    const keepId =
      prev?.linkSurfaceId &&
      prevTitle === title &&
      String(prev.linkSurfaceId).trim()
        ? String(prev.linkSurfaceId).trim()
        : "";
    // 稳定 id：同一入口多次保存不要换 random，否则切屏上报对不上 linkSurfaceId
    const linkSurfaceId = keepId || `pm-link-${it.id}`;
    const prevBlocks = normalizeBlocks(
      keepId ? prev?.linkPageBlocks : it.linkPageBlocks,
    );
    const linkPageBlocks = prevBlocks.length
      ? prevBlocks
      : defaultShortcutLinkPageBlocks(title);
    return {
      ...it,
      linkPageTitle: title,
      linkSurfaceId,
      linkPageBlocks,
    };
  });
}

/** 快捷卡片里已填写链接的页面（去重） */
export function listShortcutLinkedPages(
  items: BuilderShortcutItem[],
): Array<{ surfaceId: string; title: string; blocks: BuilderBlock[] }> {
  const out: Array<{
    surfaceId: string;
    title: string;
    blocks: BuilderBlock[];
  }> = [];
  const seen = new Set<string>();
  for (const it of items || []) {
    const title = String(it.linkPageTitle || "").trim();
    const sid = String(it.linkSurfaceId || "").trim();
    if (!title || !sid || seen.has(sid)) continue;
    seen.add(sid);
    const blocks = normalizeBlocks(it.linkPageBlocks);
    out.push({
      surfaceId: sid,
      title,
      blocks: blocks.length ? blocks : defaultShortcutLinkPageBlocks(title),
    });
  }
  return out;
}

/** 从整页 blocks 收集所有快捷链接页 surfaceId */
export function collectShortcutLinkSurfaceIds(
  blocks: BuilderBlock[],
): Set<string> {
  const ids = new Set<string>();
  for (const b of blocks) {
    if (b.type !== "shortcut") continue;
    for (const it of b.items || []) {
      const sid = String(it.linkSurfaceId || "").trim();
      if (sid) ids.add(sid);
    }
  }
  return ids;
}

/** 从宿主 blocks 收集快捷链接页的上一版 blocks（按 linkSurfaceId） */
function collectPrevShortcutLinkPageBlocks(
  prevBlocks: BuilderBlock[],
): Map<string, BuilderBlock[]> {
  const map = new Map<string, BuilderBlock[]>();
  for (const b of prevBlocks) {
    if (b.type !== "shortcut") continue;
    for (const it of b.items || []) {
      const sid = String(it.linkSurfaceId || "").trim();
      if (!sid || map.has(sid)) continue;
      map.set(sid, normalizeBlocks(it.linkPageBlocks));
    }
  }
  return map;
}

/**
 * 快捷卡片链接页：写入/更新/删除内嵌整页（data-pm-embedded，不进影响范围）
 * 链接页内的弹窗/表单也要同步成独立表面，否则卡片「编辑」等只会 switchScreen 到不存在的 id
 */
export function syncShortcutLinkPagesInHtml(
  html: string,
  hostScreenId: string,
  prevBlocks: BuilderBlock[],
  nextBlocks: BuilderBlock[],
  platform?: ScopePlatform | null,
): string {
  let next = html || "";
  const prevPages = new Map<string, string>();
  for (const b of prevBlocks) {
    if (b.type !== "shortcut") continue;
    for (const it of b.items || []) {
      const sid = String(it.linkSurfaceId || "").trim();
      if (sid) prevPages.set(sid, String(it.linkPageTitle || it.label || sid));
    }
  }
  const prevLinkBlocksById = collectPrevShortcutLinkPageBlocks(prevBlocks);
  const nextPages = listShortcutLinkedPages(
    nextBlocks
      .filter((b): b is Extract<BuilderBlock, { type: "shortcut" }> =>
        b.type === "shortcut",
      )
      .flatMap((b) => b.items || []),
  );
  const nextIds = new Set(nextPages.map((p) => p.surfaceId));

  for (const [sid, title] of prevPages) {
    if (nextIds.has(sid)) continue;
    const prevLinkBlocks = prevLinkBlocksById.get(sid) || [];
    // 先清掉链接页上的内嵌弹窗/表单，再删链接页本身
    next = syncEmbeddedModalsInHtml(
      next,
      sid,
      prevLinkBlocks,
      [],
      platform,
    );
    next = syncEmbeddedDetailsInHtml(
      next,
      sid,
      prevLinkBlocks,
      [],
      platform,
    );
    next = removePrototypeSurface(next, sid, "screen", title);
  }

  for (const page of nextPages) {
    let pageBlocks =
      platform === "mobile"
        ? flattenMenusForMobile(page.blocks)
        : page.blocks.filter(
            (b) => b.type !== "back" && b.type !== "pageTitle",
          );
    if (platform === "mobile") {
      pageBlocks = ensureMobilePageTitleBlock(pageBlocks, page.title);
    }
    const prevLinkBlocks = prevLinkBlocksById.get(page.surfaceId) || [];
    next = upsertPrototypeSurface(next, {
      surfaceId: page.surfaceId,
      title: page.title,
      kind: "screen",
      parentScreenId: hostScreenId,
      blocks: pageBlocks,
      makeActive: false,
      embedded: true,
      platform: platform === "mobile" ? "mobile" : "web",
    });
    // 链接页内的弹窗/表单：parent 指向链接页，才能正确返回
    next = syncEmbeddedModalsInHtml(
      next,
      page.surfaceId,
      prevLinkBlocks,
      pageBlocks,
      platform,
    );
    next = syncEmbeddedDetailsInHtml(
      next,
      page.surfaceId,
      prevLinkBlocks,
      pageBlocks,
      platform,
    );
  }
  return next;
}

/** 解析顶栏页面标题文案：优先 pageTitle 组件，否则用影响范围名 */
export function resolveMobilePageTitle(
  blocks: BuilderBlock[],
  fallbackTitle: string,
): string {
  const pt = blocks.find(
    (b): b is Extract<BuilderBlock, { type: "pageTitle" }> =>
      b.type === "pageTitle",
  );
  const t = String(pt?.title || "").trim();
  return t || String(fallbackTitle || "").trim() || "页面";
}

/**
 * 移动端整页保证有且仅有一个「页面标题」组件（默认用影响范围名）
 */
export function ensureMobilePageTitleBlock(
  blocks: BuilderBlock[],
  fallbackTitle: string,
): BuilderBlock[] {
  const list = [...blocks];
  const existing = list.filter((b) => b.type === "pageTitle");
  if (existing.length === 0) {
    list.push({
      id: uid("pt"),
      type: "pageTitle",
      title: String(fallbackTitle || "").trim() || "页面标题",
    });
    return sortBlocksForScreen(list);
  }
  if (existing.length === 1) return sortBlocksForScreen(list);
  // 多余的去掉，只留第一个
  const keepId = existing[0].id;
  return sortBlocksForScreen(
    list.filter((b) => b.type !== "pageTitle" || b.id === keepId),
  );
}

/** 编译 Web 左侧菜单栏 HTML（一级 / 二级） */
export function compileMenuSiderHtml(blocks: BuilderBlock[]): string {
  const menus = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "menu" }> => b.type === "menu",
  );
  if (!menus.length) return "";

  const l1 = menus.filter((m) => m.menuLevel !== "2");
  const l2 = menus.filter((m) => m.menuLevel === "2");
  const usedL2 = new Set<string>();

  const groups = l1
    .map((p) => {
      const children = l2.filter((c) => c.parentMenuId === p.id);
      for (const c of children) usedL2.add(c.id);
      const kids = children
        .map(
          (c) =>
            `<div class="pm-menu-item is-l2 pm-block" data-pm-block-id="${esc(c.id)}" data-pm-block-type="menu">${esc(c.title)}</div>`,
        )
        .join("\n");
      return `<div class="pm-menu-group">
  <div class="pm-menu-item is-l1 pm-block" data-pm-block-id="${esc(p.id)}" data-pm-block-type="menu">${esc(p.title)}</div>
  ${kids ? `<div class="pm-menu-sub">${kids}</div>` : ""}
</div>`;
    })
    .join("\n");

  const orphans = l2
    .filter((c) => !usedL2.has(c.id))
    .map(
      (c) =>
        `<div class="pm-menu-item is-l2 is-orphan pm-block" data-pm-block-id="${esc(c.id)}" data-pm-block-type="menu">${esc(c.title)}</div>`,
    )
    .join("\n");

  return `<nav class="pm-menu" aria-label="侧栏菜单">${groups}${orphans ? `\n${orphans}` : ""}</nav>`;
}

/** 编译移动端 / 小程序底部菜单 HTML（扁平，无一二级） */
export function compileMenuTabbarHtml(blocks: BuilderBlock[]): string {
  const menus = blocks.filter(
    (b): b is Extract<BuilderBlock, { type: "menu" }> => b.type === "menu",
  );
  if (!menus.length) {
    return `<nav class="pm-mobile-tabbar" aria-label="底栏"></nav>`;
  }
  const items = menus
    .map(
      (m, i) =>
        `<span class="pm-tab-item pm-block${i === 0 ? " is-active" : ""}" data-pm-block-id="${esc(m.id)}" data-pm-block-type="menu"><i class="pm-tab-icon" aria-hidden="true"></i><span class="pm-tab-text">${esc(m.title || "菜单")}</span></span>`,
    )
    .join("");
  return `<nav class="pm-mobile-tabbar" aria-label="底栏">${items}</nav>`;
}

const MOBILE_BACK_ICON_SVG =
  '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** 移动端顶栏：左侧可放返回，标题居中（可右键编辑） */
export function compileMobileTopbarHtml(
  blocks: BuilderBlock[],
  fallbackTitle: string,
  parentScreenId?: string | null,
): string {
  const back = blocks.find(
    (b): b is Extract<BuilderBlock, { type: "back" }> => b.type === "back",
  );
  const pt = blocks.find(
    (b): b is Extract<BuilderBlock, { type: "pageTitle" }> =>
      b.type === "pageTitle",
  );
  const titleText = resolveMobilePageTitle(blocks, fallbackTitle);
  const parent = String(parentScreenId || "").trim();
  const backOnclick = parent
    ? ` onclick="switchScreen('${esc(parent)}')"`
    : "";
  const left = back
    ? `<span class="pm-mobile-back pm-block" data-pm-block-id="${esc(back.id)}" data-pm-block-type="back" title="${esc(back.title || "返回")}" aria-label="${esc(back.title || "返回")}"${backOnclick}>${MOBILE_BACK_ICON_SVG}</span>`
    : `<span class="pm-mobile-back-slot" aria-hidden="true"></span>`;
  const titleHtml = pt
    ? `<span class="pm-mobile-title pm-block" data-pm-block-id="${esc(pt.id)}" data-pm-block-type="pageTitle" title="右键可修改页面标题">${esc(titleText)}</span>`
    : `<span class="pm-mobile-title">${esc(titleText)}</span>`;
  return `<header class="pm-mobile-topbar">${left}${titleHtml}<span class="pm-mobile-topbar-trail" aria-hidden="true"></span></header>`;
}

/** 将区块编译为 screen / modal 表面 HTML 片段（不含整页壳） */
export function compileBlocksToInnerHtml(
  blocks: BuilderBlock[],
  kind: "screen" | "modal" | "drawer",
  surfaceId?: string,
  platform?: ScopePlatform | null,
): string {
  const mobile = platform === "mobile";
  if (kind === "modal" || kind === "drawer") {
    const modalBlock = blocks.find((b) => b.type === "modal") as
      | Extract<BuilderBlock, { type: "modal" }>
      | undefined;
    if (modalBlock) {
      return mobile
        ? renderModalInnerWeui(modalBlock, surfaceId || "")
        : renderModalInner(modalBlock, surfaceId || "");
    }
    return `<div class="modal-header"><h3>弹窗</h3></div><div class="modal-body"><p>请添加弹窗内容</p></div>`;
  }
  const sorted = sortBlocksForScreen(blocks).filter(
    (b) =>
      b.type !== "modal" &&
      b.type !== "menu" &&
      b.type !== "detail" &&
      b.type !== "back" &&
      b.type !== "pageTitle",
  );
  const pageSurfaceIds = collectDetailPageSurfaceIds(blocks);
  const parts: string[] = [];
  const actionBuf: string[] = [];
  const flushActions = () => {
    if (!actionBuf.length) return;
    if (mobile) {
      parts.push(renderActionRowWeui(actionBuf.join("\n")));
    } else {
      parts.push(
        `<div class="pm-action-row" data-pm-block-type="action-row">${actionBuf.join("\n")}</div>`,
      );
    }
    actionBuf.length = 0;
  };
  for (const b of sorted) {
    if (b.type === "action") {
      if (mobile) {
        actionBuf.push(
          renderActionButtonWeui(
            b,
            surfaceOpenOnclick(b.modalSurfaceId, pageSurfaceIds),
          ),
        );
      } else {
        actionBuf.push(renderActionButton(b, pageSurfaceIds));
      }
      continue;
    }
    flushActions();
    if (b.type === "query") {
      parts.push(mobile ? renderQueryBlockWeui(b) : renderQueryBlock(b));
    } else if (b.type === "table") {
      parts.push(
        mobile
          ? renderTableBlockWeui(b, (id) =>
              surfaceOpenOnclick(id, pageSurfaceIds),
            )
          : renderTableBlock(b, pageSurfaceIds),
      );
    } else if (b.type === "shortcut") {
      // 快捷卡片仅小程序；Web 端忽略，避免误加后撑破中后台布局
      if (mobile) parts.push(renderShortcutBlockWeui(b));
    } else if (b.type === "cardList") {
      if (mobile) {
        parts.push(
          renderCardListBlockWeui(b, (id) =>
            surfaceOpenOnclick(id, pageSurfaceIds),
          ),
        );
      }
    }
  }
  flushActions();
  return parts.join("\n");
}

/**
 * AI 自带侧栏/顶栏的页面：只替换 section 内正文，不套手拖壳、不打 data-pm-builder。
 * 组件与自由 HTML 共存时靠这一层保住页面样式。
 */
function compileAiChromeScreenHtml(opts: {
  surfaceId: string;
  title: string;
  bodyHtml: string;
  makeActive?: boolean;
  platform?: ScopePlatform | null;
  embedded?: boolean;
  parentScreenId?: string | null;
  /** 原 section 开标签（用于保留 AI 的 class 等） */
  existingOpenTag?: string;
}): string {
  const platform: ScopePlatform =
    opts.platform === "mobile" ? "mobile" : "web";
  const wantActive = Boolean(opts.makeActive);
  const existing = String(opts.existingOpenTag || "");
  let cls =
    existing.match(/\bclass=["']([^"']*)["']/i)?.[1] ||
    `screen${wantActive ? " active" : ""}`;
  if (!/\bscreen\b/i.test(cls)) cls = `screen ${cls}`.trim();
  cls = cls
    .replace(/\bactive\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (wantActive) cls = `${cls} active`.trim();

  const attrs = [
    `class="${esc(cls)}"`,
    `id="${esc(opts.surfaceId)}"`,
    `data-scope="${esc(opts.title)}"`,
    `data-pm-platform="${platform}"`,
  ];
  // 保留 AI 面包屑等安全 data-*（不含 builder / 破损值）
  const keepData = [
    ...(existing.matchAll(
      /\b(data-(?:bc|parent-screen|pm-embedded|pm-platform))=["']([^"']*)["']/gi,
    ) || []),
  ];
  const seen = new Set(attrs.map((a) => a.split("=")[0]));
  for (const m of keepData) {
    const key = m[1].toLowerCase();
    const val = String(m[2] || "");
    if (seen.has(key)) continue;
    if (!val || /[<>]/.test(val)) continue;
    if (key === "data-pm-platform") continue; // 已按 platform 写入
    if (key === "data-parent-screen" && opts.parentScreenId) continue;
    if (key === "data-pm-embedded" && opts.embedded) continue;
    attrs.push(`${key}="${esc(val)}"`);
    seen.add(key);
  }
  if (opts.embedded) attrs.push(`data-pm-embedded="1"`);
  if (opts.parentScreenId) {
    attrs.push(`data-parent-screen="${esc(opts.parentScreenId)}"`);
  }
  // 故意不写 data-pm-builder：避免 pm-builder-mode 藏掉 AI 侧栏/顶栏
  return `<section ${attrs.join(" ")}>
${opts.bodyHtml}
</section>`;
}

/** 手建整页：Web 侧栏壳 / 移动端手机壳 */
function compileBuilderScreenHtml(opts: {
  surfaceId: string;
  title: string;
  blocks: BuilderBlock[];
  makeActive?: boolean;
  /** 若提供，则右侧主内容用这份 HTML（只更新菜单时保留原原型） */
  mainInnerHtml?: string | null;
  platform?: ScopePlatform | null;
  /** 内嵌整页（如表单整页）不进影响范围列表 */
  embedded?: boolean;
  /** 返回时切回的宿主页 */
  parentScreenId?: string | null;
}): string {
  const content =
    opts.mainInnerHtml != null
      ? opts.mainInnerHtml
      : compileBlocksToInnerHtml(opts.blocks, "screen", undefined, opts.platform);
  const platform: ScopePlatform =
    opts.platform === "mobile" ? "mobile" : "web";
  const active = opts.makeActive ? " active" : "";
  const platAttr = ` data-pm-platform="${platform}"`;
  const embeddedAttr = opts.embedded ? ` data-pm-embedded="1"` : "";
  const parentAttr = opts.parentScreenId
    ? ` data-parent-screen="${esc(opts.parentScreenId)}"`
    : "";

  if (platform === "mobile") {
    const tabbar = compileMenuTabbarHtml(opts.blocks);
    const topbar = compileMobileTopbarHtml(
      opts.blocks,
      opts.title,
      opts.parentScreenId,
    );
    // 传入的 mainInnerHtml 若已含底栏，必须剥掉，否则会与下方 tabbar 叠出多个「首页」
    const mainContent = stripMobileTabbars(content);
    return `<section class="screen${active}" id="${esc(opts.surfaceId)}" data-scope="${esc(opts.title)}" data-pm-builder="1"${platAttr}${embeddedAttr}${parentAttr}>
  <div class="pm-mobile-shell">
    <div class="pm-mobile-status" aria-hidden="true"><span>9:41</span><span>LTE</span></div>
    ${topbar}
    <main class="pm-mobile-main" data-pm-content="1">
${mainContent}
    </main>
    ${tabbar}
  </div>
</section>`;
  }

  const sider = compileMenuSiderHtml(opts.blocks);
  return `<section class="screen${active}" id="${esc(opts.surfaceId)}" data-scope="${esc(opts.title)}" data-pm-builder="1"${platAttr}${embeddedAttr}${parentAttr}>
  <div class="pm-page-shell">
    <aside class="pm-page-sider" aria-label="菜单">${sider}</aside>
    <main class="pm-page-main" data-pm-content="1">
${content}
    </main>
  </div>
</section>`;
}

/**
 * 仅替换某整页导航菜单：
 * - Web：左侧栏
 * - 移动端：底部栏 + 顶栏
 * （预览时按当前影响范围草稿显示，避免串其他范围的菜单）
 */
export function patchBuilderScreenSider(
  html: string,
  surfaceId: string,
  blocks: BuilderBlock[],
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return html;
  const ownedSurface = extractScreenSectionHtml(html, id);
  if (isAiFullPageSurface(ownedSurface)) return html;
  let next = html;
  const platform = detectSurfacePlatform(next, id);

  if (platform !== "mobile") {
    // Web：只改侧栏；绝不能塞小程序底栏/顶栏
    const siderInner = compileMenuSiderHtml(blocks);
    const siderRe = new RegExp(
      `(<section[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*>[\\s\\S]*?<aside\\b[^>]*\\bpm-page-sider\\b[^>]*>)([\\s\\S]*?)(<\\/aside>)`,
      "i",
    );
    if (siderRe.test(next)) {
      next = next.replace(siderRe, `$1${siderInner}$3`);
    }
    // 清掉误混入 Web 页的移动端底栏
    const secRange = findTaggedBlockRange(next, "section", id);
    if (secRange) {
      let section = next.slice(secRange.start, secRange.end);
      const cleaned = stripMobileTabbars(section);
      if (cleaned !== section) {
        next =
          next.slice(0, secRange.start) + cleaned + next.slice(secRange.end);
      }
    }
    return next;
  }

  // Mobile：底栏 + 顶栏
  const tabbar = compileMenuTabbarHtml(blocks);
  const secRange = findTaggedBlockRange(next, "section", id);
  if (secRange) {
    let section = next.slice(secRange.start, secRange.end);
    section = stripMobileTabbars(section);
    if (/<\/main>/i.test(section)) {
      section = section.replace(/<\/main>/i, `</main>\n    ${tabbar}`);
    } else if (/<\/div>\s*<\/section>\s*$/i.test(section)) {
      section = section.replace(
        /<\/div>\s*<\/section>\s*$/i,
        `    ${tabbar}\n  </div>\n</section>`,
      );
    } else {
      section = section.replace(/<\/section>\s*$/i, `${tabbar}\n</section>`);
    }
    next = next.slice(0, secRange.start) + section + next.slice(secRange.end);
  }

  const titleMatch = next.match(
    new RegExp(
      `<section[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*\\bdata-scope=["']([^"']*)["']`,
      "i",
    ),
  );
  const pageTitle = resolveMobilePageTitle(
    blocks,
    titleMatch?.[1] ? String(titleMatch[1]) : "页面",
  );
  const topbar = compileMobileTopbarHtml(blocks, pageTitle);
  const topRe = new RegExp(
    `(<section[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*>[\\s\\S]*?)(<header\\b[^>]*\\bpm-mobile-topbar\\b[^>]*>[\\s\\S]*?<\\/header>)`,
    "i",
  );
  if (topRe.test(next)) {
    next = next.replace(topRe, `$1${topbar}`);
  }
  return next;
}

/**
 * 稳定表面 id（同一标题永远相同）。
 * 系统组件编译 / 操作→表单绑定时必须用这个，禁止带随机后缀，否则按钮打不开。
 */
export function stableScopeId(title: string): string {
  const base = String(title || "scope")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\u4e00-\u9fff-]+/g, "")
    .slice(0, 40);
  return `pm-${base || "scope"}`;
}

/**
 * 手建「新增影响范围」等需要防重名时用：稳定前缀 + 短随机后缀。
 * 编译/自动绑表单请用 {@link stableScopeId}，不要用本函数。
 */
export function slugifyScopeId(title: string): string {
  return `${stableScopeId(title)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** 主区里某一 data-pm-block-type 的全部节点范围（从前到后） */
export function findBlockTypeRanges(
  html: string,
  blockType: string,
): Array<{ start: number; end: number; id: string; tag: string }> {
  const type = String(blockType || "").trim();
  const src = String(html || "");
  if (!type || !src) return [];
  const openRe = new RegExp(
    `<([a-zA-Z][\\w-]*)\\b[^>]*\\bdata-pm-block-type=["']${escapeRegExp(type)}["'][^>]*>`,
    "gi",
  );
  const out: Array<{ start: number; end: number; id: string; tag: string }> =
    [];
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(src))) {
    const tag = m[1];
    const open = m[0];
    const id = open.match(/\bdata-pm-block-id=["']([^"']+)["']/i)?.[1] || "";
    const range = findBalancedElementAt(src, tag, m.index);
    if (range) {
      out.push({ start: range.start, end: range.end, id, tag });
      openRe.lastIndex = range.end;
    } else {
      out.push({
        start: m.index,
        end: m.index + open.length,
        id,
        tag,
      });
    }
  }
  return out;
}

/**
 * 列表页去重：同屏只保留 1 个查询、1 个列表；操作按钮按 id/标题去重。
 * 避免编辑保存或 hydrate 把第二份查询/列表又写进去。
 */
export function dedupeListPageBuilderBlocks(
  blocks: BuilderBlock[],
): BuilderBlock[] {
  const list = normalizeBlocks(blocks);
  const out: BuilderBlock[] = [];
  let sawQuery = false;
  let sawTable = false;
  const actionKeys = new Set<string>();
  for (const b of list) {
    if (b.type === "query") {
      if (sawQuery) continue;
      sawQuery = true;
      out.push(b);
      continue;
    }
    if (b.type === "table" || b.type === "cardList") {
      if (sawTable) continue;
      sawTable = true;
      out.push(b);
      continue;
    }
    if (b.type === "action") {
      const key = `${b.id}::${String(b.title || "").trim()}`;
      const titleKey = `title::${String(b.title || "").trim()}`;
      if (actionKeys.has(key) || (b.title && actionKeys.has(titleKey))) {
        continue;
      }
      actionKeys.add(key);
      if (b.title) actionKeys.add(titleKey);
      out.push(b);
      continue;
    }
    out.push(b);
  }
  return sortBlocksForScreen(out);
}

/**
 * 主区 HTML：多余的查询/列表卡片删掉（保留第一份），避免「合到一起」或双份样式。
 */
export function dedupeDuplicateQueryTableInMain(mainHtml: string): string {
  let html = String(mainHtml || "");
  for (const type of ["query", "table", "cardList"] as const) {
    const ranges = findBlockTypeRanges(html, type);
    if (ranges.length <= 1) continue;
    // 从后往前删，保留第一份
    for (let i = ranges.length - 1; i >= 1; i--) {
      const r = ranges[i];
      html = html.slice(0, r.start) + html.slice(r.end);
    }
  }
  return html;
}

/**
 * 整份原型自愈：去重每屏多余查询/列表 + 修复打不开的操作绑定 + 把 AI 自由区挪到更合理位置。
 */
export function repairComponentsPrototypeHtml(html: string): string {
  let out = String(html || "");
  if (!out.trim()) return out;

  // 逐个 section 处理主区
  const sectionOpenRe = /<section\b[^>]*\bid=["']([^"']+)["'][^>]*>/gi;
  const replacements: Array<{ start: number; end: number; next: string }> = [];
  let sm: RegExpExecArray | null;
  while ((sm = sectionOpenRe.exec(out))) {
    const sid = sm[1];
    const range = findTaggedBlockRange(out, "section", sid);
    if (!range) continue;
    const section = out.slice(range.start, range.end);
    const mainOpenRe =
      /<main\b[^>]*(?:\bdata-pm-content=["']1["']|\bpm-page-main\b|\bpm-mobile-main\b)[^>]*>/i;
    const openMatch = section.match(mainOpenRe);
    if (!openMatch || openMatch.index == null) continue;
    const mainRange = findBalancedElementAt(section, "main", openMatch.index);
    if (!mainRange) continue;
    const openEnd = openMatch.index + openMatch[0].length;
    const closeStart = closingTagStart(section, "main", mainRange.end);
    if (closeStart < openEnd) continue;
    let inner = section.slice(openEnd, closeStart);

    // 抽出 AI 自由区，去重组件后再按逻辑插回
    const freeChunks: string[] = [];
    for (let guard = 0; guard < 30; guard++) {
      const openRe =
        /<div\b[^>]*(?:\bdata-pm-ai=["']1["']|\bpm-ai-free\b)[^>]*>/i;
      const m = openRe.exec(inner);
      if (!m || m.index == null) break;
      const range = findBalancedElementAt(inner, "div", m.index);
      if (!range) {
        inner =
          inner.slice(0, m.index) + inner.slice(m.index + m[0].length);
        continue;
      }
      freeChunks.push(inner.slice(range.start, range.end).trim());
      inner = inner.slice(0, range.start) + inner.slice(range.end);
    }
    inner = dedupeDuplicateQueryTableInMain(inner);
    inner = ensureCanonicalListPageOrder(normalizeQueryBlockActions(inner));
    for (const free of freeChunks) {
      const slot = inferFreeHtmlSlot(free, inner);
      inner = insertIntoMainHtmlAtSlot(inner, free, slot);
    }
    const newSection =
      section.slice(0, openEnd) + inner + section.slice(closeStart);
    replacements.push({ start: range.start, end: range.end, next: newSection });
    sectionOpenRe.lastIndex = range.end;
  }
  for (let i = replacements.length - 1; i >= 0; i--) {
    const r = replacements[i];
    out = out.slice(0, r.start) + r.next + out.slice(r.end);
  }
  return repairMissingBoundSurfaceTargets(out);
}

function stripPmSurfaceTitle(id: string): string {
  return String(id || "")
    .replace(/^pm-/, "")
    .replace(/-[a-z0-9]{4}$/i, "");
}

function findEnclosingHostScreenId(html: string, pos: number): string {
  const before = html.slice(0, Math.max(0, pos));
  let lastHost = "";
  const re = /<section\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(before))) {
    const tag = m[0];
    if (/\bdata-pm-embedded=["']1["']/i.test(tag)) continue;
    if (/\bdata-parent-screen=/i.test(tag)) continue;
    const id = tag.match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1] || "";
    if (id) lastHost = id;
  }
  return lastHost;
}

type SurfaceMeta = { id: string; scope: string; parent: string };

function collectSurfaceMeta(html: string): SurfaceMeta[] {
  const out: SurfaceMeta[] = [];
  const seen = new Set<string>();
  const re = /<(section|div|aside|main|article|form|dialog)\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = m[0];
    const id = tag.match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1] || "";
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      scope: tag.match(/\bdata-scope=["']([^"']+)["']/i)?.[1]?.trim() || "",
      parent: tag.match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1] || "",
    });
  }
  return out;
}

/**
 * 修复按钮绑定：仅当旧 id 不存在、且能唯一对上「同名标题」时才改。
 * 禁止把 pm-表单-oevn 改成另一页的 pm-表单-fw6e，也禁止按「编辑」两字误绑到「编辑排产计划」。
 */
export function repairMissingBoundSurfaceTargets(html: string): string {
  let out = String(html || "");
  if (!out) return out;
  const existingIds = new Set<string>();
  const idRe = /id=["']([^"']+)["']/gi;
  let im: RegExpExecArray | null;
  while ((im = idRe.exec(out))) {
    if (isStandaloneHtmlIdAttr(out, im.index)) existingIds.add(im[1]);
  }
  const surfaces = collectSurfaceMeta(out);

  const resolve = (rawId: string, hostId: string): string | null => {
    const id = String(rawId || "").trim();
    if (!id) return null;
    if (existingIds.has(id)) return id;
    const title = stripPmSurfaceTitle(id);
    const prefix = id.replace(/-[a-z0-9]{4}$/i, "");
    const generic = GENERIC_SURFACE_TITLES.has(title);
    const sameTitle = (s: SurfaceMeta) =>
      Boolean(title) &&
      (s.scope === title ||
        s.id === prefix ||
        stableScopeId(s.scope) === stableScopeId(title) ||
        stableScopeId(s.scope) === id);

    if (generic) {
      if (!hostId) return null;
      const hits = surfaces.filter(
        (s) => sameTitle(s) && (!s.parent || s.parent === hostId),
      );
      return hits.length === 1 ? hits[0].id : null;
    }

    const titled = surfaces.filter(sameTitle);
    if (titled.length === 1) return titled[0].id;
    if (hostId) {
      const owned = titled.filter((s) => !s.parent || s.parent === hostId);
      if (owned.length === 1) return owned[0].id;
    }
    if (existingIds.has(prefix) && prefix !== id) return prefix;
    return null;
  };

  out = out.replace(
    /pmOpenBoundSurface\(['"]([^'"]+)['"]\)/g,
    (full, target: string, offset: number) => {
      const hostId = findEnclosingHostScreenId(out, offset);
      const next = resolve(target, hostId);
      if (!next || next === target) return full;
      if (hostId && !surfaceOwnedByHost(out, next, hostId)) return full;
      return `pmOpenBoundSurface('${next}')`;
    },
  );
  return out;
}

const BUILDER_CSS = `
/* pm-builder injected */
/* 未激活整页隐藏；激活时兜底 display，避免 AI 遗留 .screen{display:none} 把 active 屏也藏掉 */
.screen:not(.active){display:none!important;visibility:hidden!important;pointer-events:none!important}
.screen.active:not([data-pm-builder="1"]){visibility:visible!important;pointer-events:auto!important}
.screen.active[data-pm-builder="1"]{visibility:visible!important;pointer-events:auto!important}
.screen[data-pm-builder="1"]{padding:0 !important;margin:0 !important;max-width:none !important;background:transparent}
.screen[data-pm-builder="1"].active{
  display:flex !important;
  position:fixed !important;
  inset:0 !important;
  z-index:50 !important;
  overflow:hidden !important;
  padding:0 !important;
  margin:0 !important;
  max-width:none !important;
  width:100% !important;
  height:100% !important;
  box-sizing:border-box !important;
  background:#f0f2f5 !important;
}
.pm-page-shell{display:flex;width:100%;height:100%;min-height:100%;align-items:stretch}
.pm-page-sider{
  width:200px;flex-shrink:0;background:#001529;color:rgba(255,255,255,.65);
  box-sizing:border-box;border-right:1px solid rgba(255,255,255,.08);
  overflow:auto;padding:12px 0;
}
.pm-menu{display:flex;flex-direction:column;gap:2px;padding:0 8px}
.pm-menu-group{display:flex;flex-direction:column;gap:2px;margin-bottom:4px}
.pm-menu-item{
  padding:10px 12px;border-radius:4px;font-size:13px;line-height:1.4;
  color:rgba(255,255,255,.75);cursor:default;user-select:none;
}
.pm-menu-item.is-l1{color:rgba(255,255,255,.95);font-weight:600}
.pm-menu-item.is-l2{padding-left:24px;color:rgba(255,255,255,.65);font-weight:400}
.pm-menu-item.is-orphan{opacity:.7}
.pm-menu-sub{display:flex;flex-direction:column;gap:2px}
.pm-page-main{
  flex:1;min-width:0;overflow-x:hidden;overflow-y:auto;padding:24px;background:#f0f2f5;box-sizing:border-box;
}
/* AI 详情/表单页（无手拖壳）：卡片与字段网格对齐手拖 */
.screen:not([data-pm-builder]) .pm-form-page.pm-block,
.screen:not([data-pm-builder]) .pm-block[data-pm-block-type="detail"].pm-form-page{
  background:#fff;border-radius:8px;box-shadow:0 1px 2px rgba(0,0,0,.06);padding:0;margin:0 0 16px;box-sizing:border-box;max-width:100%;
}
.pm-form-page .pm-detail-section{margin:0 0 20px}
.pm-form-page .pm-detail-section > h4{margin:0 0 12px;font-size:14px;font-weight:600;color:#333}
.pm-form-page .form-grid,
.pm-block[data-pm-block-type="detail"] .form-grid{
  display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 16px;align-items:start;max-width:100%;box-sizing:border-box;
}
.pm-form-page .form-item,
.pm-block[data-pm-block-type="detail"] .form-item{
  display:flex!important;flex-direction:column!important;gap:6px!important;min-width:0!important;box-sizing:border-box!important;
}
.pm-form-page .form-item > label,
.pm-block[data-pm-block-type="detail"] .form-item > label{font-size:13px;color:#666;margin:0}
.pm-form-page .form-item input,
.pm-form-page .form-item select,
.pm-form-page .form-item textarea,
.pm-block[data-pm-block-type="detail"] .form-item input,
.pm-block[data-pm-block-type="detail"] .form-item select,
.pm-block[data-pm-block-type="detail"] .form-item textarea{
  width:100%!important;max-width:100%!important;box-sizing:border-box!important;padding:6px 10px;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;
}
.modal.pm-detail:not([data-pm-builder]){
  display:none;flex-direction:column;min-width:360px;width:min(720px,94vw);max-width:92vw;max-height:80vh;
  background:#fff;border-radius:8px;overflow:hidden;box-sizing:border-box;
  position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1001;
}
.modal.pm-detail:not([data-pm-builder]).show{display:flex!important}
/* 操作项同一行排列，放不下自动换行（禁止整行横滑） */
.pm-action-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center;max-width:100%;overflow-x:hidden;box-sizing:border-box}
.pm-action-bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center;max-width:100%;overflow-x:hidden;box-sizing:border-box}
.pm-action-row > .btn,.pm-action-bar > .btn{flex:0 0 auto}
/* 手建弹窗：中间内容，右下角操作 */
.modal[data-pm-builder="1"]{
  display:none;flex-direction:column;min-width:360px;width:480px;max-width:92vw;max-height:80vh;
  background:#fff;border-radius:8px;overflow:hidden;box-sizing:border-box;
  position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1001;
}
.modal-overlay:has(+ .modal[data-pm-builder="1"]){display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1000}
.modal-overlay:has(+ .modal[data-pm-builder="1"]).show{display:block}
.modal[data-pm-builder="1"].show{display:flex !important}
.modal[data-pm-builder="1"] .modal-header{
  flex-shrink:0;padding:16px 20px;border-bottom:1px solid #f0f0f0;
  display:flex;justify-content:space-between;align-items:center;
}
.modal[data-pm-builder="1"] .modal-header h3{margin:0;font-size:16px;font-weight:600}
.modal[data-pm-builder="1"] .modal-close{cursor:pointer;font-size:20px;line-height:1;color:#999}
.modal[data-pm-builder="1"] .modal-body{
  flex:1;min-height:80px;overflow:auto;padding:24px 20px;font-size:14px;color:#333;line-height:1.7;
}
.modal[data-pm-builder="1"] .modal-footer{
  flex-shrink:0;display:flex;justify-content:flex-end;align-items:center;gap:8px;
  padding:12px 20px;border-top:1px solid #f0f0f0;background:#fff;
}
.modal[data-pm-builder="1"] .modal-hint{margin:0 0 14px;color:#666;font-size:13px;line-height:1.6}
.modal[data-pm-builder="1"] .modal-form{display:flex;flex-direction:column;gap:14px}
.modal[data-pm-builder="1"] .modal-form-item{display:flex;flex-direction:column;gap:6px}
.modal[data-pm-builder="1"] .modal-form-item label{font-size:13px;color:#666}
.modal[data-pm-builder="1"] .modal-form-item input,
.modal[data-pm-builder="1"] .modal-form-item select{
  padding:8px 10px;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;
}
.modal[data-pm-builder="1"] .modal-form-item.is-disabled label{color:#bbb}
.modal[data-pm-builder="1"] .modal-form-item.is-disabled input,
.modal[data-pm-builder="1"] .modal-form-item.is-disabled select{
  background:#f5f5f5;color:#bbb;border-color:#e8e8e8;cursor:not-allowed;
}
/* 附件「+」上传格：Web 整页表单 / 弹窗 / 详情共用（勿只挂在 modal 下） */
.pm-upload-square{
  width:88px;height:88px;box-sizing:border-box;
  display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
  border:1px dashed #d9d9d9;border-radius:6px;background:#fafafa;color:#999;cursor:default;user-select:none;
  vertical-align:top;
}
.pm-upload-plus{
  display:block;font-size:28px;line-height:1;font-weight:300;color:#bfbfbf;
  margin:0;padding:0;text-align:center;
}
.pm-upload-hint{display:block;font-size:12px;line-height:1.2;color:#999;text-align:center}
.pm-form-page .pm-detail-control:has(.pm-upload-square){
  display:flex;align-items:flex-start;
}
.modal[data-pm-builder="1"] .pm-form-daterange,
.modal.pm-detail .pm-form-daterange{
  display:flex;align-items:center;gap:8px;flex-wrap:wrap;
}
.modal[data-pm-builder="1"] .pm-form-daterange input[type="date"],
.modal.pm-detail .pm-form-daterange input[type="date"]{flex:1;min-width:120px}
.modal[data-pm-builder="1"] .pm-form-daterange .pm-daterange-sep,
.modal.pm-detail .pm-form-daterange .pm-daterange-sep{color:#999;font-size:13px;flex:0 0 auto}
.modal[data-pm-builder="1"] .btn{padding:6px 16px;border-radius:4px;font-size:13px;cursor:pointer;border:1px solid #d9d9d9;background:#fff}
.modal[data-pm-builder="1"] .btn-primary{background:#1677ff;border-color:#1677ff;color:#fff}

/* 详情面板（复用 modal 壳 + 网格字段） */
.modal.pm-detail[data-pm-builder="1"]{width:min(720px,94vw);min-width:320px}
.modal.pm-detail .pm-detail-form{display:grid;grid-template-columns:repeat(var(--pm-detail-cols,2),minmax(0,1fr));gap:14px 16px}
.modal.pm-detail .pm-detail-item{display:flex;flex-direction:column;gap:6px;min-width:0}
.modal.pm-detail .pm-detail-control{width:100%;min-width:0}
.modal.pm-detail .pm-detail-item label{font-size:13px;color:#666}
.modal.pm-detail .pm-detail-item input,
.modal.pm-detail .pm-detail-item select{
  padding:8px 10px;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;width:100%;box-sizing:border-box;
}
.modal.pm-detail .pm-detail-item .pm-radio-group,
.modal[data-pm-builder="1"] .pm-radio-group,
.pm-form-page .pm-radio-group{
  display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;min-height:32px;
}
.modal.pm-detail .pm-detail-item .pm-radio-option,
.modal[data-pm-builder="1"] .pm-radio-option,
.pm-form-page .pm-radio-option{
  display:inline-flex;align-items:center;gap:6px;margin:0;font-size:13px;color:#333;cursor:pointer;user-select:none;
}
.modal.pm-detail .pm-detail-item .pm-radio-option input,
.modal[data-pm-builder="1"] .pm-radio-option input,
.pm-form-page .pm-radio-option input{
  width:auto;margin:0;padding:0;accent-color:#1677ff;cursor:pointer;
}
.modal.pm-detail .pm-detail-item[data-pm-control="radio"],
.pm-form-page .pm-detail-item[data-pm-control="radio"]{align-items:flex-start}
.modal.pm-detail .pm-detail-item[data-pm-control="radio"] label:not(.pm-radio-option),
.pm-form-page .pm-detail-item[data-pm-control="radio"] > label{padding-top:6px}
.modal.pm-detail .pm-detail-item.is-disabled label{color:#bbb}
.modal.pm-detail .pm-detail-item.is-disabled input{background:#f5f5f5;color:#999;border-color:#e8e8e8;cursor:not-allowed}
.modal.pm-detail .pm-detail-sections{display:flex;flex-direction:column;gap:20px}
.modal.pm-detail .pm-detail-section{margin:0}
.modal.pm-detail .pm-detail-section-title{
  margin:0 0 12px;padding:0 0 8px;font-size:14px;font-weight:600;color:#111;
  border-bottom:1px solid #f0f0f0;
}

/* 表单内列表：弹窗与整页共用浅蓝表头表格 */
.modal.pm-detail .pm-detail-list,
.pm-form-page .pm-detail-list{margin-top:4px;padding:0;border:none;border-radius:0;background:transparent}
.modal.pm-detail .pm-detail-list-toolbar,
.pm-form-page .pm-detail-list-toolbar{
  display:flex;align-items:center;justify-content:flex-start;gap:10px;
  margin:0 0 10px;flex-wrap:wrap;
}
.modal.pm-detail .pm-detail-list-title,
.pm-form-page .pm-detail-list-title{font-size:13px;font-weight:600;color:#333;margin-right:4px}
.modal.pm-detail .pm-detail-section .pm-detail-list-toolbar,
.pm-form-page .pm-detail-section .pm-detail-list-toolbar{margin-top:2px}
.modal.pm-detail .pm-detail-list-toolbar-actions,
.pm-form-page .pm-detail-list-toolbar-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.modal.pm-detail .pm-detail-list .btn,
.pm-form-page .pm-detail-list .btn{
  padding:5px 14px;font-size:13px;border-radius:6px;height:auto;line-height:1.4;
}
.modal.pm-detail .pm-detail-list .btn-primary,
.pm-form-page .pm-detail-list .btn-primary{
  background:#1677ff;border-color:#1677ff;color:#fff;
}
.modal.pm-detail .pm-detail-list .btn-link,
.pm-form-page .pm-detail-list .btn-link{
  background:transparent;border:none;color:#1677ff;cursor:pointer;margin-right:8px;padding:0;font-size:13px;
}
.modal.pm-detail .pm-detail-list .pm-list-cell-pick,
.pm-form-page .pm-detail-list .pm-list-cell-pick{
  appearance:none;background:transparent;border:none;padding:0;margin:0;
  color:#1677ff;font-size:13px;line-height:1.4;cursor:default;
}
.modal.pm-detail .pm-detail-list .data-table,
.pm-form-page .pm-detail-list .data-table{
  width:100%;border-collapse:collapse;background:#fff;border:1px solid #e8e8e8;
}
.modal.pm-detail .pm-detail-list .data-table th,
.modal.pm-detail .pm-detail-list .data-table td,
.pm-form-page .pm-detail-list .data-table th,
.pm-form-page .pm-detail-list .data-table td{
  padding:10px 12px;border:1px solid #e8e8e8;text-align:left;font-size:13px;white-space:nowrap;
}
.modal.pm-detail .pm-detail-list .data-table th,
.pm-form-page .pm-detail-list .data-table th{
  background:#e6f4ff;color:rgba(0,0,0,.75);font-weight:600;
}
.modal.pm-detail .pm-detail-list .pm-detail-list-empty td,
.pm-form-page .pm-detail-list .pm-detail-list-empty td{
  text-align:center;color:rgba(0,0,0,.25);padding:36px 12px;font-size:13px;
  white-space:normal;
}
.modal.pm-detail .pm-detail-list .pm-list-cell-input,
.modal.pm-detail .pm-detail-list .pm-list-cell-select,
.pm-form-page .pm-detail-list .pm-list-cell-input,
.pm-form-page .pm-detail-list .pm-list-cell-select{
  width:100%;min-width:88px;box-sizing:border-box;padding:4px 8px;height:28px;
  border:1px solid #d9d9d9;border-radius:4px;font-size:13px;background:#fff;color:#333;
}
.modal.pm-detail .pm-detail-list .pm-list-cell-select,
.pm-form-page .pm-detail-list .pm-list-cell-select{
  appearance:none;-webkit-appearance:none;padding-right:22px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 8px center;
}

/* 表单整页：对齐中后台参考图（分区标题 + 三列横排字段 + 列表空态） */
.pm-form-page{
  padding:0;overflow:hidden;max-width:none;margin:0;
  background:#fff;border:none;border-radius:0;
  box-shadow:none;
}
.pm-form-page-head{
  padding:16px 24px 12px;border-bottom:none;background:#fff;
}
.pm-form-page-head h3{margin:0;font-size:16px;font-weight:600;color:#1f1f1f;letter-spacing:.01em}
.pm-form-page-body{padding:8px 24px 20px;background:#fff}
.pm-form-page-footer{
  display:flex;justify-content:flex-end;align-items:center;gap:10px;
  padding:12px 24px 16px;border-top:1px solid #f0f0f0;background:#fff;
  position:sticky;bottom:0;z-index:2;
}
/* 关闭紧挨保存左侧（右下角成组）；按钮文字强制可见 */
.pm-form-page-footer .btn{
  color:rgba(0,0,0,.88)!important;background:#fff!important;border:1px solid #d9d9d9!important;
  font-size:14px!important;line-height:1.4!important;min-width:64px;padding:6px 16px!important;
}
.pm-form-page-footer .btn-primary{
  color:#fff!important;background:#1677ff!important;border-color:#1677ff!important;
}
.pm-form-page .pm-detail-sections{display:flex;flex-direction:column;gap:28px}
.pm-form-page .pm-detail-section{margin:0}
.pm-form-page .pm-detail-section-title{
  margin:0 0 14px;padding:0;font-size:15px;font-weight:700;color:#1f1f1f;
  border:none;line-height:1.4;
}
.pm-form-page .pm-detail-section-ft,
.modal.pm-detail .pm-detail-section-ft{
  display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;
  margin-top:12px;padding-top:4px;
}
.pm-form-page .pm-detail-form{
  display:grid;grid-template-columns:repeat(var(--pm-detail-cols,3),minmax(0,1fr));
  gap:14px 28px;align-items:start;
}
.pm-form-page .pm-detail-item{
  display:flex;flex-direction:row;align-items:center;gap:10px;min-width:0;
}
.pm-form-page .pm-detail-item[data-pm-control="attachment"],
.pm-form-page .pm-detail-item[data-pm-control="daterange"],
.pm-form-page .pm-detail-item[data-pm-control="radio"]{align-items:flex-start}
.pm-form-page .pm-detail-item[data-pm-control="attachment"] label,
.pm-form-page .pm-detail-item[data-pm-control="daterange"] label,
.pm-form-page .pm-detail-item[data-pm-control="radio"] > label{padding-top:8px}
.pm-form-page .pm-detail-item label{
  flex:0 0 88px;width:88px;max-width:40%;margin:0;
  font-size:13px;color:rgba(0,0,0,.65);text-align:right;line-height:1.4;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.pm-form-page .pm-detail-control{flex:1;min-width:0}
.pm-form-page .pm-detail-item input,
.pm-form-page .pm-detail-item select{
  display:block;width:100%;box-sizing:border-box;height:32px;
  padding:4px 11px;border:1px solid #d9d9d9;border-radius:6px;font-size:13px;
  background:#fff;color:rgba(0,0,0,.88);outline:none;
}
.pm-form-page .pm-detail-item select{
  appearance:none;-webkit-appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 10px center;padding-right:28px;
}
.pm-form-page .pm-detail-item.is-disabled label{color:#bbb}
.pm-form-page .pm-detail-item.is-disabled input{
  background:#f5f5f5;color:#999;border-color:#e8e8e8;cursor:not-allowed;
}
.pm-form-page .pm-form-daterange{display:flex;align-items:center;gap:6px;width:100%}
.pm-form-page .pm-form-daterange input[type="date"]{flex:1;min-width:0}
.pm-page-main:has(.pm-form-page){padding:16px 20px 24px;background:#f5f6f8}
.screen[data-pm-platform="mobile"] .pm-form-page{
  max-width:none;margin:0;border:none;border-radius:0;box-shadow:none;background:transparent;
}
.screen[data-pm-platform="mobile"] .pm-form-page-head{display:none}
.screen[data-pm-platform="mobile"] .pm-form-page-body{padding:4px 0 12px;background:transparent}
.screen[data-pm-platform="mobile"] .pm-form-page-footer{
  position:sticky;bottom:0;padding:12px;border-top:1px solid #eee;background:#fff;border-radius:0;
}
.screen[data-pm-platform="mobile"] .pm-form-page .pm-detail-form{grid-template-columns:1fr}
.screen[data-pm-platform="mobile"] .pm-form-page .pm-detail-item{flex-direction:column;align-items:stretch;gap:6px}
.screen[data-pm-platform="mobile"] .pm-form-page .pm-detail-item label{
  width:auto;max-width:none;text-align:left;flex:none;
}
.screen[data-pm-platform="mobile"] .modal.pm-detail[data-pm-builder="1"]{
  position:fixed;inset:0;width:100% !important;max-width:100% !important;min-width:0;max-height:100%;border-radius:0;z-index:80;
}
.screen[data-pm-platform="mobile"] .modal.pm-detail .pm-detail-form{grid-template-columns:1fr}

/* 移动端底层壳：预览帧已是手机宽时铺满；勿再套一层「桌上手机」留白 */
.screen[data-pm-builder="1"][data-pm-platform="mobile"].active{
  display:flex !important;flex-direction:column;background:#f5f5f7 !important;
  align-items:stretch;justify-content:stretch;padding:0 !important;
}
.pm-mobile-shell{
  width:100%;max-width:100%;height:100%;max-height:100%;flex:1;min-height:0;
  display:flex;flex-direction:column;background:#f5f5f7;border-radius:0;overflow:hidden;
  box-shadow:none;border:0;box-sizing:border-box;
}
.pm-mobile-status{
  flex-shrink:0;display:flex;justify-content:space-between;padding:8px 18px 4px;font-size:11px;color:#111;font-weight:600;
  background:#fff;
}
.pm-mobile-topbar{
  flex-shrink:0;display:grid;grid-template-columns:44px 1fr 44px;align-items:center;
  min-height:44px;padding:0 8px;background:#fff;border-bottom:1px solid #eee;
  font-size:16px;font-weight:600;color:#111;box-sizing:border-box;
}
.pm-mobile-back,.pm-mobile-back-slot,.pm-mobile-topbar-trail{
  display:flex;align-items:center;justify-content:center;width:44px;height:44px;box-sizing:border-box;
}
.pm-mobile-back{
  color:#111;cursor:default;user-select:none;border-radius:8px;
}
.pm-mobile-back svg{display:block}
.pm-mobile-title{
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;
  text-align:center;justify-self:stretch;cursor:default;user-select:none;
  padding:4px 6px;border-radius:6px;box-sizing:border-box;
}
.pm-mobile-title.pm-block{min-width:0}
.pm-mobile-main{
  flex:1;min-height:0;overflow:auto;padding:12px;box-sizing:border-box;background:#f5f5f7;
}
.pm-mobile-tabbar{
  flex-shrink:0;display:flex;border-top:1px solid #e8e8e8;background:#fff;min-height:52px;
}
.pm-mobile-tabbar .pm-tab-item,
.pm-mobile-tabbar > span{
  flex:1;display:flex;align-items:center;justify-content:center;font-size:12px;color:#888;padding:8px 4px;
  box-sizing:border-box;cursor:default;user-select:none;min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.pm-mobile-tabbar .pm-tab-item.is-active,
.pm-mobile-tabbar > span.is-active{color:#1677ff;font-weight:600}
.screen[data-pm-platform="mobile"] .pm-block.card{margin-bottom:10px;padding:12px;border-radius:10px}
.screen[data-pm-platform="mobile"] .pm-action-row{gap:10px}
.screen[data-pm-platform="mobile"] .pm-block .btn,
.screen[data-pm-platform="mobile"] .pm-page-main .btn{min-height:36px;padding:8px 14px}
.screen[data-pm-platform="mobile"] .pm-block[data-pm-block-type="query"] .filter-item{flex:1 1 100%}

body.pm-builder-mode .sidebar,
body.pm-builder-mode .sider,
body.pm-builder-mode .side-menu,
body.pm-builder-mode .layout-sider,
body.pm-builder-mode aside.ant-layout-sider,
body.pm-builder-mode .topbar,
body.pm-builder-mode .top-bar,
body.pm-builder-mode .app-header,
body.pm-builder-mode .layout-header,
body.pm-builder-mode .page-header,
body.pm-builder-mode .tabs,
body.pm-builder-mode nav.menu{
  display:none !important;
  visibility:hidden !important;
}
/*
 * 组件样式兼容策略（重要）：
 * - 手拖标准壳：仅 [data-pm-builder="1"] 下生效
 * - AI 自带侧栏顶栏：只约束 .pm-block[data-pm-block-type=…] 组件岛，绝不改 .app/.sidebar/.content/.btn 等页面壳
 * - 本段 CSS 放在独立 <style data-pm-builder-css>，禁止拼进 AI 页面自己的 style
 * - AI 的 .screen{display} 由 neutralizeAiScreenDisplayRules 剥离，显隐只认本段
 */
/*
 * 宽度约束（手拖 + AI 组件岛共用，必须遵守）：
 * - 仅列表可左右滑动查看
 * - 查询条件、操作按钮：固定在内容宽内，放不下换行，禁止横向滚动条
 */
.screen .content,
.screen .main-col,
.screen .page-body,
.screen .page-content,
.pm-page-main,
.pm-mobile-main{
  overflow-x:hidden!important;max-width:100%;box-sizing:border-box;
}
/* 组件岛隔离：降低 AI 全局 .card/.filter-grid 对岛内布局的牵连 */
.pm-block[data-pm-block-type]{
  position:relative;isolation:isolate;max-width:100%;box-sizing:border-box;
}
/* 结构破损双保险：统计/图表卡若落到壳外（非 .screen 内），强制隐藏 */
.app ~ .metric-card,
.main ~ .metric-card,
.content ~ .metric-card,
.app ~ .chart-row,
.main ~ .chart-row,
.content ~ .chart-row,
.app ~ .dash-foot,
.main ~ .dash-foot,
body > .metric-card{
  display:none!important;visibility:hidden!important;pointer-events:none!important;
}
/* 查询组件岛：上标签下控件 + 筛选项与查询/重置同一行（对齐历史手建样式） */
.pm-block[data-pm-block-type="query"]{
  display:flex!important;flex-wrap:wrap!important;align-items:flex-end!important;gap:12px 16px!important;
  box-sizing:border-box;max-width:100%;width:100%;overflow-x:hidden!important;
  background:#fff;border-radius:6px;padding:16px;margin-bottom:12px;
  box-shadow:0 1px 2px rgba(0,0,0,.06);
}
/* display:contents 让筛选项与按钮同属一行流式布局 */
.pm-block[data-pm-block-type="query"] .filter-grid{
  display:contents!important;
}
.pm-block[data-pm-block-type="query"] .filter-item,
.pm-block[data-pm-block-type="query"] .filter-item.span2,
.pm-block[data-pm-block-type="query"] .filter-item-daterange{
  display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-end!important;
  gap:6px!important;min-width:160px!important;max-width:280px!important;width:200px!important;flex:0 1 200px!important;
  box-sizing:border-box!important;margin:0!important;grid-column:auto!important;
}
.pm-block[data-pm-block-type="query"] .filter-item-daterange{
  min-width:280px!important;max-width:420px!important;width:360px!important;flex:1 1 320px!important;
}
.pm-block[data-pm-block-type="query"] .filter-item label,
.pm-block[data-pm-block-type="query"] .filter-item-daterange > label{
  width:auto!important;max-width:100%!important;flex:none!important;
  text-align:left!important;font-size:13px!important;color:#595959!important;margin:0!important;padding:0!important;
  white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;line-height:1.4!important;
}
.pm-block[data-pm-block-type="query"] .filter-item input,
.pm-block[data-pm-block-type="query"] .filter-item select{
  flex:none!important;width:100%!important;min-width:0!important;max-width:100%!important;
  height:32px!important;padding:0 8px!important;border:1px solid #d9d9d9!important;border-radius:4px!important;
  font-size:13px!important;background:#fff!important;box-sizing:border-box!important;
}
.pm-block[data-pm-block-type="query"] .filter-item-daterange .pm-daterange{
  flex:none!important;display:flex!important;width:100%!important;min-width:0!important;max-width:100%!important;
}
.pm-block[data-pm-block-type="query"] .filter-item-daterange .pm-daterange-type{flex:0 0 auto;min-width:96px}
.pm-block[data-pm-block-type="query"] .filter-item-daterange .pm-daterange-type select{min-width:96px}
.pm-block[data-pm-block-type="query"] .filter-item-daterange .pm-daterange-picker{
  flex:1 1 auto!important;min-width:0!important;overflow:hidden;
}
.pm-block[data-pm-block-type="query"] .filter-actions{
  display:flex!important;flex-wrap:nowrap!important;gap:8px!important;
  align-items:center!important;justify-content:flex-start!important;
  margin:0!important;padding:0!important;max-width:100%!important;
  flex:0 0 auto!important;height:32px!important;
}
@media (max-width:640px){
  .pm-block[data-pm-block-type="query"] .filter-item,
  .pm-block[data-pm-block-type="query"] .filter-item.span2,
  .pm-block[data-pm-block-type="query"] .filter-item-daterange{
    width:100%!important;max-width:100%!important;flex:1 1 100%!important;
  }
}
.pm-block .pm-required{color:#ff4d4f;margin-right:2px;font-weight:600}
.pm-block .pm-col-help,.pm-form-page .pm-col-help,.pm-detail-list .pm-col-help{
  display:inline-flex;align-items:center;justify-content:center;
  width:14px;height:14px;margin-left:4px;border-radius:50%;
  border:1px solid #bfbfbf;color:#8c8c8c;font-size:10px;font-weight:600;
  line-height:1;cursor:help;position:relative;vertical-align:middle;
  box-sizing:border-box;user-select:none;background:#fff;
}
.pm-block .pm-col-help:hover,.pm-block .pm-col-help:focus,
.pm-form-page .pm-col-help:hover,.pm-form-page .pm-col-help:focus,
.pm-detail-list .pm-col-help:hover,.pm-detail-list .pm-col-help:focus{
  color:#1677ff;border-color:#1677ff;outline:none;
}
/* 列表横向滚动会裁切 ::after，改由 body 上 fixed 浮层展示 */
.pm-block .pm-col-help::after,.pm-form-page .pm-col-help::after,.pm-detail-list .pm-col-help::after{
  content:none!important;display:none!important;
}
.pm-col-help-float{
  position:fixed;left:0;top:0;z-index:10050;min-width:120px;max-width:260px;
  padding:6px 10px;border-radius:6px;background:rgba(0,0,0,.82);color:#fff;
  font-size:12px;font-weight:400;line-height:1.45;white-space:pre-wrap;text-align:left;
  box-shadow:0 6px 18px rgba(0,0,0,.22);opacity:0;visibility:hidden;pointer-events:none;
  transform:translateZ(0);transition:opacity .12s ease;
}
.pm-col-help-float.is-show{opacity:1;visibility:visible}
.pm-block .pm-daterange{display:inline-flex;align-items:stretch;height:32px;border:1px solid #d9d9d9;border-radius:6px;background:#fff;overflow:hidden;box-sizing:border-box;max-width:100%}
.pm-block .pm-daterange-type{flex:0 0 auto;display:flex;align-items:center;border-right:1px solid #d9d9d9;background:#fff;min-width:108px}
.pm-block .pm-daterange-type select{appearance:none;-webkit-appearance:none;border:0;background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat right 10px center;padding:0 26px 0 12px;height:100%;font-size:13px;color:rgba(0,0,0,.88);cursor:pointer;outline:none;min-width:108px}
.pm-block .pm-daterange-picker{flex:1 1 auto;display:inline-flex;align-items:center;gap:8px;padding:0 12px;min-width:200px;color:rgba(0,0,0,.45);font-size:13px;white-space:nowrap}
.pm-block .pm-daterange-icon{display:inline-flex;align-items:center;color:rgba(0,0,0,.45);flex:0 0 auto}
.pm-block .pm-daterange-ph{color:rgba(0,0,0,.25)}
.pm-block .pm-daterange-sep{color:rgba(0,0,0,.45);padding:0 2px}
/* 卡片：手拖壳 + 带 type 的组件岛 */
[data-pm-builder="1"] .pm-block.card{background:#fff;border-radius:6px;padding:16px;margin-bottom:16px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
[data-pm-builder="1"] .pm-block .card-title{font-size:15px;font-weight:600;margin-bottom:12px}
.pm-block[data-pm-block-type="query"].card,
.pm-block[data-pm-block-type="table"].card{background:#fff;border-radius:6px;padding:16px;margin-bottom:12px;box-shadow:0 1px 2px rgba(0,0,0,.06);box-sizing:border-box}
/* 新增影响范围的空白占位（AI 共享壳内） */
.pm-empty-scope{
  background:#fff;border-radius:8px;padding:48px 24px;text-align:center;
  border:1px dashed #d9d9d9;color:#8c8c8c;box-sizing:border-box;max-width:100%;
}
.pm-empty-scope-title{font-size:16px;font-weight:600;color:#262626;margin-bottom:8px}
.pm-empty-scope-hint{font-size:13px;line-height:1.6}
/* AI 自由口袋：可识别、默认不可删 */
.pm-ai-free,[data-pm-ai="1"]{position:relative;outline:1px dashed rgba(245,158,11,.45);outline-offset:2px;border-radius:4px;margin:12px 0}
.pm-ai-free .pm-ai-chart,.pm-ai-chart{font-family:inherit}
.pm-ai-free table{width:100%;border-collapse:collapse;font-size:13px}
.pm-ai-free th,.pm-ai-free td{border:1px solid #e5e7eb;padding:6px 8px;text-align:left}
.pm-ai-free th{background:#f8fafc;font-weight:600;color:#334155}
.pm-ai-free::before,[data-pm-ai="1"]::before{
  content:attr(data-pm-ai-label);position:absolute;top:-9px;right:8px;z-index:2;
  font-size:10px;line-height:1;padding:2px 6px;border-radius:4px;
  background:#fff7ed;color:#c2410c;border:1px solid #fdba74;pointer-events:none
}
.pm-ai-free:not([data-pm-ai-label])::before,[data-pm-ai="1"]:not([data-pm-ai-label])::before{content:"AI生成"}
/* 操作行紧贴下方列表，去掉过大空隙 */
.pm-action-row:has(> [data-pm-block-type="action"]),
.pm-block + .pm-action-row,
[data-pm-builder="1"] .pm-action-row{margin-bottom:8px!important}
.pm-action-row + .pm-block[data-pm-block-type="table"],
.pm-action-row + .card.pm-block[data-pm-block-type="table"]{margin-top:0!important}
/* 列表组件岛 + 表单内嵌表格：允许横向滚动 */
.pm-block[data-pm-block-type="table"]{max-width:100%;overflow-x:auto!important;box-sizing:border-box}
/* AI 详情页宽表：祖先先限宽，滚动发生在 pm-table-scroll 内，避免整页被撑破 */
.pm-block[data-pm-block-type="detail"],
.pm-block[data-pm-block-type="detail"] .card,
.screen:not([data-pm-builder]) .card{
  max-width:100%;min-width:0;box-sizing:border-box;
}
.pm-block[data-pm-block-type="detail"] .card,
.screen:not([data-pm-builder]) .card{
  background:#fff;border-radius:6px;padding:16px;margin-bottom:16px;
  box-shadow:0 1px 2px rgba(0,0,0,.06);
}
.pm-block[data-pm-block-type="detail"] .sub-title,
.screen:not([data-pm-builder]) .card > .sub-title{
  font-size:15px;font-weight:600;margin:0 0 12px;color:#1f1f1f;
}
.pm-block[data-pm-block-type="detail"] .info-grid{
  display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;
  gap:12px 16px!important;max-width:100%;
}
@media (max-width:1100px){
  .pm-block[data-pm-block-type="detail"] .info-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
}
.pm-block[data-pm-block-type="table"] .pm-table-scroll,
.pm-block[data-pm-block-type="detail"] .pm-table-scroll,
.pm-form-page .pm-table-scroll,
.pm-detail-list .pm-table-scroll,
.pm-detail-section .pm-table-scroll,
.screen:not([data-pm-builder]) .card > .pm-table-scroll{
  display:block!important;width:100%!important;max-width:100%!important;
  overflow-x:auto!important;-webkit-overflow-scrolling:touch;box-sizing:border-box;
}
.pm-block[data-pm-block-type="table"] .data-table,
.pm-block[data-pm-block-type="detail"] .pm-table-scroll .data-table,
.pm-form-page .pm-table-scroll .data-table,
.pm-detail-list .data-table,
.pm-detail-section .pm-table-scroll .data-table,
.screen:not([data-pm-builder]) .card > .pm-table-scroll .data-table{
  width:max-content;min-width:100%;border-collapse:collapse;font-size:13px;table-layout:auto;border:1px solid #e8e8e8
}
.pm-block[data-pm-block-type="table"] .data-table th,
.pm-block[data-pm-block-type="detail"] .pm-table-scroll .data-table th,
.pm-form-page .pm-table-scroll .data-table th,
.pm-detail-section .pm-table-scroll .data-table th,
.screen:not([data-pm-builder]) .card > .pm-table-scroll .data-table th{
  background:#e6f4ff;text-align:left;padding:10px 12px;font-weight:600;white-space:nowrap;border:1px solid #e8e8e8;color:rgba(0,0,0,.75)
}
.pm-block[data-pm-block-type="table"] .data-table td,
.pm-block[data-pm-block-type="detail"] .pm-table-scroll .data-table td,
.pm-form-page .pm-table-scroll .data-table td,
.pm-detail-section .pm-table-scroll .data-table td,
.screen:not([data-pm-builder]) .card > .pm-table-scroll .data-table td{
  padding:10px 12px;border:1px solid #e8e8e8;white-space:nowrap
}
.pm-block[data-pm-block-type="detail"] .summary-box,
.screen:not([data-pm-builder]) .summary-box{
  display:flex!important;flex-wrap:wrap!important;justify-content:flex-end;align-items:center;gap:20px 28px;
  margin-top:12px;padding:12px 16px;background:#fafafa;border-radius:4px;max-width:100%;box-sizing:border-box;font-size:13px;
}
/* AI 统计看板布局兜底（不依赖残缺 HTML 自己的 grid 是否生效） */
.screen .metric-grid{
  display:grid!important;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))!important;
  gap:16px!important;margin-bottom:16px!important;max-width:100%;box-sizing:border-box;
}
.screen .metric-card{
  background:#fff;border-radius:6px;padding:16px;box-sizing:border-box;min-width:0;
}
/* 正式稿内同一指标行的后续卡片必须可见；历史全局 sibling 规则不得误伤。 */
.screen .metrics-row > .metric-card{
  display:block!important;visibility:visible!important;pointer-events:auto!important;
}
.screen .metric-card .m-label{color:#8c8c8c;font-size:13px}
.screen .metric-card .m-value{font-size:22px;font-weight:600;margin:8px 0 6px;letter-spacing:-0.3px;word-break:break-all}
.screen .chart-row{
  display:grid!important;grid-template-columns:minmax(0,2fr) minmax(0,1fr)!important;
  gap:16px!important;margin-bottom:16px!important;max-width:100%;
}
.screen .chart-row-eq{
  display:grid!important;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))!important;
  gap:16px!important;margin-bottom:16px!important;max-width:100%;
}
.screen .bar-chart{
  display:flex!important;align-items:flex-end!important;gap:8px!important;
  height:170px!important;padding:22px 4px 0!important;max-width:100%;box-sizing:border-box;
}
.screen .bar-col{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0;
}
.screen .bar-col .bar{
  width:100%;max-width:34px;background:#1677ff;border-radius:3px 3px 0 0;min-height:2px;
}
.screen .bar-col .b-label{font-size:11px;color:#8c8c8c;margin-top:6px;white-space:nowrap}
.screen .donut-wrap{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.screen .donut{
  width:140px;height:140px;border-radius:50%;flex:0 0 auto;
  background:conic-gradient(#1677ff 0 32%,#13c2c2 32% 42%,#2f54eb 42% 60%,#52c41a 60% 84%,#fa8c16 84% 90%,#f5222d 90% 94%,#8c8c8c 94% 100%);
}
.pm-block[data-pm-block-type="table"] .data-table th.pm-col-select,
.pm-block[data-pm-block-type="table"] .data-table td.pm-col-select{
  width:40px;min-width:40px;max-width:44px;padding:8px 10px;text-align:center;vertical-align:middle
}
.pm-block[data-pm-block-type="table"] .data-table .pm-col-select input[type="checkbox"]{
  width:14px;height:14px;margin:0;vertical-align:middle;accent-color:#1677ff;pointer-events:none
}
/* 按钮：只改组件岛 / 手拖壳（含表单底栏，对齐手拖） */
[data-pm-builder="1"] .pm-block .btn,
[data-pm-builder="1"] .pm-block.btn,
[data-pm-builder="1"] .pm-action-row .btn,
.pm-block[data-pm-block-type="action"].btn,
.pm-block[data-pm-block-type="query"] .btn,
.pm-block[data-pm-block-type="table"] .btn,
.pm-block[data-pm-block-type="detail"] .btn,
.pm-form-page .btn{padding:6px 16px;border-radius:4px;font-size:13px;cursor:pointer;border:1px solid #d9d9d9;background:#fff;line-height:1.4;box-sizing:border-box}
[data-pm-builder="1"] .btn-primary,
.pm-block[data-pm-block-type="action"].btn-primary,
.pm-block[data-pm-block-type="query"] .btn-primary,
.pm-block[data-pm-block-type="detail"] .btn-primary,
.pm-form-page .btn-primary{background:#1677ff;border-color:#1677ff;color:#fff}
[data-pm-builder="1"] .btn-link,
.pm-block[data-pm-block-type="table"] .btn-link{background:transparent;border:none;color:#1677ff;cursor:pointer;margin-right:8px}
[data-pm-builder="1"] .pm-action-row,
.pm-block + .pm-action-row,
.pm-action-row:has(> [data-pm-block-type="action"]),
.pm-block[data-pm-block-type="action"]{
  max-width:100%;box-sizing:border-box;
}
[data-pm-builder="1"] .pm-action-row,
.pm-block + .pm-action-row,
.pm-action-row:has(> [data-pm-block-type="action"]){
  display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center;
  overflow-x:hidden!important;
}
/* 打标记：小组件外红框（持久写在 data-pm-mark） */
[data-pm-mark="1"]{outline:2px solid #e11d48 !important;outline-offset:3px !important;box-shadow:0 0 0 1px rgba(225,29,72,.2) !important;position:relative}
html.pm-mark-mode .pm-mark-hover{outline:2px dashed rgba(225,29,72,.55) !important;outline-offset:3px !important}
${WEUI_BUILDER_CSS}
`;

function escapeRegExp(s: string) {
  return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripMarkAttrsOnElement(el: Element) {
  el.removeAttribute("data-pm-dynamic-marks");
  el.querySelectorAll("[data-pm-dynamic-marks]").forEach(node => node.removeAttribute("data-pm-dynamic-marks"));
  el.removeAttribute("data-pm-mark");
  el.removeAttribute("data-pm-mark-id");
  el.querySelectorAll("[data-pm-mark], [data-pm-mark-id]").forEach((node) => {
    node.removeAttribute("data-pm-mark");
    node.removeAttribute("data-pm-mark-id");
  });
}

function elementHasMarks(el: Element): boolean {
  return (
    el.hasAttribute("data-pm-dynamic-marks") ||
    !!el.querySelector("[data-pm-dynamic-marks]") ||
    el.hasAttribute("data-pm-mark") ||
    el.hasAttribute("data-pm-mark-id") ||
    !!el.querySelector("[data-pm-mark], [data-pm-mark-id]")
  );
}

/**
 * 去掉打标记属性。
 * - 不传 surfaceId：整份原型全清（兼容旧调用）
 * - 传 surfaceId：只清该屏/弹窗/抽屉，以及挂在它下面的内嵌页（data-pm-embedded）
 */
export function clearPrototypeBlockMarks(
  html: string,
  opts?: { surfaceId?: string },
): string {
  const src = String(html || "");
  const surfaceId = String(opts?.surfaceId || "").trim();
  if (!surfaceId) {
    return src
      .replace(/\s*data-pm-dynamic-marks=["'][^"']*["']/gi, "")
      .replace(/\s*data-pm-mark=["'][^"']*["']/gi, "")
      .replace(/\s*data-pm-mark-id=["'][^"']*["']/gi, "");
  }
  if (!src.trim() || typeof DOMParser === "undefined") return src;

  const doc = new DOMParser().parseFromString(src, "text/html");
  const roots: Element[] = [];
  const primary = doc.getElementById(surfaceId);
  if (primary) roots.push(primary);

  // 快捷链接等内嵌页：不占影响范围，但标记写在独立 section/modal 上
  doc.querySelectorAll("[data-pm-embedded='1']").forEach((el) => {
    if (el.getAttribute("data-parent-screen") === surfaceId) {
      roots.push(el);
    }
  });

  if (!roots.length) return src;
  const toClear = roots.filter(elementHasMarks);
  if (!toClear.length) return src;
  for (const root of toClear) stripMarkAttrsOnElement(root);

  const out = doc.documentElement.outerHTML;
  if (/<!DOCTYPE/i.test(src)) {
    return `<!DOCTYPE html>\n${out}`;
  }
  return out;
}

function elementChildren(el: Element): Element[] {
  return Array.from(el.children).filter((n) => {
    const tag = n.tagName;
    return tag !== "SCRIPT" && tag !== "STYLE" && tag !== "LINK";
  });
}

function indexPathFromAncestor(root: Element, target: Element): string | null {
  const segments: number[] = [];
  let cur: Element | null = target;
  while (cur && cur !== root) {
    const parent: Element | null = cur.parentElement;
    if (!parent) return null;
    const kids = elementChildren(parent);
    const idx = kids.indexOf(cur);
    if (idx < 0) return null;
    segments.unshift(idx);
    cur = parent;
  }
  if (cur !== root) return null;
  return segments.join("/");
}

function elementByIndexPath(root: Element, indexPath: string): Element | null {
  const path = String(indexPath || "")
    .split("/")
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (!path.length) return root;
  let el: Element | null = root;
  for (const idx of path) {
    if (!el) return null;
    const kids = elementChildren(el);
    if (!kids[idx]) return null;
    el = kids[idx];
  }
  return el;
}

export type PrototypeMarkRef = {
  /** 最近的 data-pm-block-id；无则相对 body */
  blockId: string | null;
  /** 相对 block（或 body）的子节点路径 */
  relativePath: string;
  markId: string;
  /** 辅助：标签名，路径失效时尽量按同结构匹配 */
  tagName?: string;
};

/** 从原型 HTML 抽出全部打标记位置（供改组件重编译后迁移） */
export function extractPrototypeMarks(html: string): PrototypeMarkRef[] {
  const src = String(html || "");
  if (!src.trim() || typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(src, "text/html");
  const body = doc.body;
  if (!body) return [];
  const out: PrototypeMarkRef[] = [];
  body.querySelectorAll("[data-pm-mark='1']").forEach((el) => {
    const block = el.closest("[data-pm-block-id]");
    const root = (block as Element | null) || body;
    const relativePath = indexPathFromAncestor(root, el);
    if (!relativePath && el !== root) return;
    out.push({
      blockId: block?.getAttribute("data-pm-block-id") || null,
      relativePath: relativePath || "",
      markId: el.getAttribute("data-pm-mark-id") || "",
      tagName: el.tagName.toLowerCase(),
    });
  });
  return out;
}

/** 把抽出的标记写回 HTML（按 blockId + 相对路径尽量还原） */
export function applyPrototypeMarks(
  html: string,
  marks: PrototypeMarkRef[],
): string {
  const src = String(html || "");
  if (!marks.length || !src.trim() || typeof DOMParser === "undefined") {
    return src;
  }
  const doc = new DOMParser().parseFromString(src, "text/html");
  const body = doc.body;
  if (!body) return src;

  for (const mark of marks) {
    let root: Element | null = body;
    if (mark.blockId) {
      root = null;
      const nodes = doc.querySelectorAll("[data-pm-block-id]");
      for (const n of nodes) {
        if (n.getAttribute("data-pm-block-id") === mark.blockId) {
          root = n;
          break;
        }
      }
    }
    if (!root) continue;
    let el =
      mark.relativePath === ""
        ? root
        : elementByIndexPath(root, mark.relativePath);
    // 路径对不上时：同 block 内按标签名兜底（仅当唯一匹配）
    if (
      (!el ||
        (mark.tagName && el.tagName.toLowerCase() !== mark.tagName)) &&
      mark.tagName
    ) {
      const candidates = Array.from(
        root.querySelectorAll(mark.tagName),
      ).filter((n) => n.getAttribute("data-pm-mark") !== "1");
      if (candidates.length === 1) el = candidates[0];
    }
    if (!el) continue;
    el.setAttribute("data-pm-mark", "1");
    if (mark.markId) el.setAttribute("data-pm-mark-id", mark.markId);
  }

  const out = doc.documentElement.outerHTML;
  if (/<!DOCTYPE/i.test(src)) {
    return `<!DOCTYPE html>\n${out}`;
  }
  return out;
}

/**
 * 按 body 子节点下标路径给小组件打/取消标记。
 * indexPath 形如 "0/2/1"（相对 body.children）。
 */
export function setPrototypeMarkByIndexPath(
  html: string,
  indexPath: string,
  marked: boolean,
  markId?: string,
  locator?: {
    dynamicMark?: DynamicMarkTarget;
    surfaceId?: string;
    relativePath?: string;
    elementId?: string;
    nodeId?: string;
  },
): string {
  const src = String(html || "");
  if (typeof DOMParser === "undefined") return src;

  const doc = new DOMParser().parseFromString(src, "text/html");
  if (locator?.dynamicMark) {
    if (!setDynamicPrototypeMark(doc, locator.dynamicMark, marked, markId || "", locator.surfaceId)) return src;
    const out = doc.documentElement.outerHTML;
    return /<!DOCTYPE/i.test(src) ? `<!DOCTYPE html>\n${out}` : out;
  }
  let el: Element | null = null;

  // AI 自由生成原型经过预览增强后 body 层级可能变化，优先使用稳定属性。
  if (locator?.elementId) {
    el = doc.getElementById(locator.elementId);
  }
  if (!el && locator?.nodeId) {
    el = Array.from(doc.querySelectorAll("[data-pm-node-id]")).find(
      (node) => node.getAttribute("data-pm-node-id") === locator.nodeId,
    ) || null;
  }
  if (!el && locator?.surfaceId) {
    const surface =
      doc.getElementById(locator.surfaceId) ||
      Array.from(doc.querySelectorAll("[data-screen]")).find(
        (node) => node.getAttribute("data-screen") === locator.surfaceId,
      ) ||
      null;
    if (surface && locator.relativePath != null) {
      el = elementByIndexPath(surface, locator.relativePath);
    }
  }

  // 兼容旧消息和没有页面容器的自由 HTML。
  if (!el) {
    const path = String(indexPath || "")
      .split("/")
      .map((x) => Number(x))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (!path.length) return src;
    el = doc.body;
    for (const idx of path) {
      if (!el) return src;
      const kids = elementChildren(el);
      if (!kids[idx]) return src;
      el = kids[idx];
    }
  }
  if (!el) return src;

  if (marked && el.tagName === "TH") ensureColumnMarkRuntime(doc);
  if (marked) {
    el.setAttribute("data-pm-mark", "1");
    if (markId) el.setAttribute("data-pm-mark-id", markId);
  } else {
    el.removeAttribute("data-pm-mark");
    el.removeAttribute("data-pm-mark-id");
  }

  const out = doc.documentElement.outerHTML;
  if (/<!DOCTYPE/i.test(src)) {
    return `<!DOCTYPE html>\n${out}`;
  }
  return out;
}

/** @deprecated 整块标记已改为小组件路径标记；保留空实现兼容旧调用 */
export function extractMarkedBlockIds(_html: string): string[] {
  return [];
}

/** @deprecated */
export function applyMarkedBlockIds(html: string, _markedIds: string[]): string {
  return html;
}

/** 把手建 screen 插到文档末尾（自身带左右布局，固定铺满） */
function insertBuilderScreen(html: string, section: string): string {
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${section}\n</body>`);
  }
  return html + section;
}

/**
 * 文档是否为「共享 AI 壳」：侧栏/顶栏在 .screen 外，多屏共用。
 * 此类文档新增影响范围应插入空白屏到 .content，禁止套手拖壳或复制当前屏正文。
 */
export function documentHasSharedAiChrome(html: string): boolean {
  const src = String(html || "");
  if (!src.trim()) return false;
  const hasShell =
    /\bclass=["'][^"']*\b(?:app|layout)\b/i.test(src) &&
    /\bclass=["'][^"']*\b(?:sidebar|sider|side-menu)\b/i.test(src) &&
    /\bclass=["'][^"']*\bcontent\b/i.test(src);
  if (!hasShell) return false;
  // 至少已有一屏，且存在不带手拖壳的 AI 屏
  const hasAiScreen =
    /<section\b[^>]*\bclass=["'][^"']*\bscreen\b/i.test(src) &&
    !/<section\b[^>]*\bdata-pm-builder=["']1["'][^>]*\bclass=["'][^"']*\bscreen\b/i.test(
      src,
    );
  // 也允许已有混排：只要 content 里已有 screen
  return (
    hasAiScreen ||
    /<div\b[^>]*\bclass=["'][^"']*\bcontent\b[^"']*["'][^>]*>[\s\S]*?<section\b[^>]*\bscreen\b/i.test(
      src,
    )
  );
}

/** 新建空白 AI 壳屏（不带 data-pm-builder，不复制其它屏内容） */
export function compileBlankAiChromeScreenHtml(opts: {
  surfaceId: string;
  title: string;
  makeActive?: boolean;
  platform?: ScopePlatform | null;
}): string {
  const platform: ScopePlatform =
    opts.platform === "mobile" ? "mobile" : "web";
  const active = opts.makeActive ? " active" : "";
  return `<section class="screen${active}" id="${esc(opts.surfaceId)}" data-scope="${esc(opts.title)}" data-pm-platform="${platform}">
  <div class="card pm-empty-scope" data-pm-empty-scope="1">
    <div class="pm-empty-scope-title">${esc(opts.title || "新页面")}</div>
    <div class="pm-empty-scope-hint">从上方组件条添加查询、列表、表单等，不会带入其它影响范围的内容</div>
  </div>
</section>`;
}

/**
 * 把新屏插到最后一个顶层 .screen 之后；无现有屏时才回退共享壳或 </body>。
 */
export function insertScreenIntoSharedAiContent(
  html: string,
  section: string,
): string {
  const src = String(html || "");
  const sec = String(section || "").trim();
  if (!sec) return src;

  // 新 screen 必须成为既有顶层 screen 的兄弟节点。旧实现优先命中第一个
  // `.content`，而 AI 页面经常在 screen 内也使用 `.content`，结果会把新页
  // 插进旧页正文，形成嵌套 screen，后续按范围编辑便无法从顶层目录定位。
  const screenRanges: Array<{ start: number; end: number }> = [];
  const screenOpenRe =
    /<section\b(?=[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["'])[^>]*>/gi;
  let screenOpen: RegExpExecArray | null;
  while ((screenOpen = screenOpenRe.exec(src))) {
    const range = findBalancedElementAt(src, "section", screenOpen.index);
    if (range) screenRanges.push({ start: screenOpen.index, end: range.end });
  }
  const topLevelScreens = screenRanges.filter(
    (candidate) =>
      !screenRanges.some(
        (parent) =>
          parent !== candidate &&
          parent.start < candidate.start &&
          candidate.end <= parent.end,
      ),
  );
  const lastTopLevelScreen = topLevelScreens.sort((a, b) => a.end - b.end).at(-1);
  if (lastTopLevelScreen) {
    return `${src.slice(0, lastTopLevelScreen.end)}\n${sec}\n${src.slice(lastTopLevelScreen.end)}`;
  }

  // 优先：插在 .content 内最后一个 </section> 之后
  const contentOpenRe =
    /<div\b[^>]*\bclass=["'][^"']*\bcontent\b[^"']*["'][^>]*>/i;
  const open = contentOpenRe.exec(src);
  if (open && open.index != null) {
    const range = findBalancedElementAt(src, "div", open.index);
    if (range) {
      const inner = src.slice(open.index, range.end);
      const closeContent = inner.toLowerCase().lastIndexOf("</div>");
      if (closeContent > 0) {
        const absClose = open.index + closeContent;
        // 在 content 闭合前找最后一个 </section>
        const beforeClose = src.slice(open.index, absClose);
        const lastSec = beforeClose.toLowerCase().lastIndexOf("</section>");
        if (lastSec >= 0) {
          const at = open.index + lastSec + "</section>".length;
          return `${src.slice(0, at)}\n${sec}\n${src.slice(at)}`;
        }
        return `${src.slice(0, absClose)}${sec}\n${src.slice(absClose)}`;
      }
    }
  }
  return insertBuilderScreen(src, sec);
}

/** 独立注入的组件/手拖壳样式标签（绝不拼进 AI 自带的 <style>） */

type NamedSurfaceHandlerSpec = {
  name: string;
  action: "open" | "close";
  id: string;
};

/**
 * AI 原型常保留 onclick="openXxxModal()"，却在局部改写时丢掉对应函数。
 * 根据同文档里的稳定 surface id 补一层通用桥接，兼容弹窗、抽屉和整页切换。
 */
export function inferNamedSurfaceHandlers(
  html: string,
): NamedSurfaceHandlerSpec[] {
  const src = String(html || "");
  const ids = [...src.matchAll(/\bid=["']([^"']+)["']/gi)].map(
    (match) => match[1],
  );
  const byLower = new Map(ids.map((id) => [id.toLowerCase(), id]));
  const resolveSurfaceId = (candidate: string) => {
    const lower = candidate.toLowerCase();
    const exact = byLower.get(lower);
    if (exact) return exact;
    // Imported library surfaces are namespaced as lib-<target>-<source-id>,
    // while legacy onclick handlers keep names such as openEmailModal().
    const suffixMatches = ids.filter(id => id.toLowerCase().endsWith(`-${lower}`));
    return suffixMatches.length === 1 ? suffixMatches[0] : "";
  };
  const specs = new Map<string, NamedSurfaceHandlerSpec>();
  const callRe =
    /\b((?:pm)?(?:open|show|close|hide|goTo|switchTo))([A-Z][A-Za-z0-9_$]*)\s*\(\s*\)/gi;
  for (const match of src.matchAll(callRe)) {
    const verb = match[1];
    const stem = match[2];
    const lowerFirst = (value: string) =>
      value ? value[0].toLowerCase() + value.slice(1) : value;
    const stripped = stem.replace(/(?:Page|Screen)$/i, "");
    const candidates = [lowerFirst(stem), lowerFirst(stripped)];
    const id = candidates
      .map(resolveSurfaceId)
      .find(Boolean);
    if (!id) continue;
    const name = `${verb}${stem}`;
    specs.set(name, {
      name,
      action: /^(?:pm)?(?:close|hide)$/i.test(verb) ? "close" : "open",
      id,
    });
  }
  return [...specs.values()];
}

export function ensureNamedSurfaceHandlerBridge(html: string): string {
  let next = String(html || "").replace(
    /<script[^>]*data-pm-named-surface-bridge[^>]*>[\s\S]*?<\/script>\s*/gi,
    "",
  );
  const specs = inferNamedSurfaceHandlers(next);
  if (!specs.length) return next;
  const script = `<script data-pm-named-surface-bridge="1">
(function(){
  var specs=${JSON.stringify(specs)};
  function isScreen(el){return !!(el&&/\\bscreen\\b/.test(el.className||''));}
  specs.forEach(function(spec){
    if(typeof window[spec.name]==='function')return;
    window[spec.name]=function(){
      var el=document.getElementById(spec.id);
      if(spec.action==='close'){
        if(typeof window.closeModal==='function'){window.closeModal(spec.id);return;}
        var mask=document.getElementById(spec.id+'Overlay');
        if(mask){mask.classList.remove('show');mask.style.setProperty('display','none','important');}
        if(el){el.classList.remove('show');el.classList.remove('active');el.style.setProperty('display','none','important');}
        return;
      }
      if(isScreen(el)&&typeof window.switchScreen==='function'){window.switchScreen(spec.id);return;}
      if(typeof window.openModal==='function'){window.openModal(spec.id);return;}
      var overlay=document.getElementById(spec.id+'Overlay');
      if(overlay){overlay.classList.add('show');overlay.style.setProperty('display','block','important');}
      if(el){el.classList.add(isScreen(el)?'active':'show');el.style.setProperty('display',isScreen(el)?'block':'flex','important');}
    };
  });
})();
</script>`;
  if (/<\/body>/i.test(next)) {
    return next.replace(/<\/body>/i, `${script}</body>`);
  }
  return `${next}${script}`;
}

function builderCssStyleTag(): string {
  const css = BUILDER_CSS.replace(/^\n+/, "").replace(/\n+$/, "");
  return `<style data-pm-builder-css="1">\n${css}\n${PROTOTYPE_RESPONSIVE_CSS}\n</style>`;
}

/**
 * 仅保证壳层资源（转义还原 / charset / builder CSS / 公共脚本）。
 * 保存单页时必须用这个，禁止跑全文档结构修复（否则会改写其它影响范围）。
 */
export function ensureBuilderShellAssets(html: string): string {
  let next = repairEscapedPrototypeHtml(String(html || ""));
  next = repairUtf8Mojibake(next);
  next = repairPrototypeOpenTagBleed(next);
  if (!/<meta[^>]+charset=/i.test(next)) {
    if (/<head[\s>]/i.test(next)) {
      next = next.replace(
        /<head([^>]*)>/i,
        `<head$1><meta charset="UTF-8" />`,
      );
    }
  }
  if (!/<html[\s>]/i.test(next)) {
    next = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>原型</title><style>
*{box-sizing:border-box;margin:0;padding:0;font-family:PingFang SC,Microsoft YaHei,sans-serif}
body{background:#f0f2f5;color:#333;min-height:100vh}
.screen{display:none}.screen.active{display:block;visibility:visible;pointer-events:auto}
.modal-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1000}
.modal-overlay.show{display:block}
.modal{display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;border-radius:8px;z-index:1001;width:480px;max-width:92vw;flex-direction:column}
.modal.show{display:flex}
.modal-header{padding:16px 20px;border-bottom:1px solid #f0f0f0;display:flex;justify-content:space-between;align-items:center}
.modal-body{padding:20px}.modal-footer{padding:12px 20px;border-top:1px solid #f0f0f0;display:flex;justify-content:flex-end;gap:8px}
</style>
${builderCssStyleTag()}
</head><body>
<script>
function switchScreen(id){var el=document.getElementById(id);if(!el||!/\\bscreen\\b/.test(el.className||''))return;document.querySelectorAll('.screen').forEach(function(s){s.classList.remove('active')});el.classList.add('active');document.body.classList.toggle('pm-builder-mode', !!(el&&el.getAttribute('data-pm-builder')==='1'));try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:'pm-prototype-screen',screenId:id||''},'*');}catch(e){}}
function openModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.add('show');if(m)m.classList.add('show');}
function closeModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.remove('show');if(m)m.classList.remove('show');}
function pmOpenBoundSurface(id){var el=document.getElementById(id);if(el&&/\\bscreen\\b/.test(el.className||'')){switchScreen(id);return;}openModal(id);}
</script>
</body></html>`;
  }
  next = preserveMergedPageCssOnBuilderRefresh(next);
  const styleTag = builderCssStyleTag();
  if (/<\/head>/i.test(next)) {
    next = next.replace(/<\/head>/i, `${styleTag}\n</head>`);
  } else if (/<\/style>/i.test(next)) {
    next = next.replace(/(<\/style>)(?![\s\S]*<\/style>)/i, `$1\n${styleTag}`);
  } else {
    next = `${styleTag}\n${next}`;
  }
  if (!/function\s+openModal\s*\(/.test(next) && /<\/body>/i.test(next)) {
    next = next.replace(
      /<\/body>/i,
      `<script>
function openModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.add('show');if(m)m.classList.add('show');}
function closeModal(id){var o=document.getElementById(id+'Overlay');var m=document.getElementById(id);if(o)o.classList.remove('show');if(m)m.classList.remove('show');}
function pmOpenBoundSurface(id){var el=document.getElementById(id);if(el&&/\\bscreen\\b/.test(el.className||'')){switchScreen(id);return;}openModal(id);}
</script></body>`,
    );
  }
  if (/<\/body>/i.test(next)) {
    next = next.replace(
      /<script[^>]*data-pm-bound-surface[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    next = next.replace(
      /<\/body>/i,
      `<script data-pm-bound-surface="1">
/* pm-bound-surface */
(function(){
  function isScreenEl(el){
    return !!(el && /\\bscreen\\b/.test(el.className || ''));
  }
  window.pmOpenBoundSurface = function(id){
    var el = document.getElementById(id);
    if (isScreenEl(el) && typeof switchScreen === 'function') {
      switchScreen(id);
      return;
    }
    if (typeof openModal === 'function') openModal(id);
  };
  var _om = window.openModal;
  window.openModal = function(id){
    var el = document.getElementById(id);
    if (isScreenEl(el) && typeof switchScreen === 'function') {
      switchScreen(id);
      return;
    }
    if (typeof _om === 'function') {
      try { _om(id); } catch (e) {}
      return;
    }
    var o = document.getElementById(id + 'Overlay');
    var m = document.getElementById(id);
    if (o) o.classList.add('show');
    if (m) m.classList.add('show');
  };
})();
</script></body>`,
    );
  }
  if (/<\/body>/i.test(next)) {
    next = next.replace(
      /<script[^>]*data-pm-screen-bridge[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    next = next.replace(
      /<\/body>/i,
      `<script data-pm-screen-bridge="1">
/* pm-screen-bridge */
(function(){
  function notify(id){
    try{
      if(window.parent&&window.parent!==window){
        window.parent.postMessage({type:'pm-prototype-screen',screenId:String(id||'')},'*');
      }
    }catch(e){}
  }
  var _sw = window.switchScreen;
  window.switchScreen = function(id){
    if (typeof _sw === 'function') {
      try { _sw(id); } catch (e) {}
    } else {
      document.querySelectorAll('.screen').forEach(function(s){s.classList.remove('active')});
      var el = document.getElementById(id);
      if (el) el.classList.add('active');
      document.body.classList.toggle('pm-builder-mode', !!(el&&el.getAttribute('data-pm-builder')==='1'));
    }
    notify(id);
  };
  function reportActive(){
    var a = document.querySelector('.screen.active');
    var sid = a && (a.id || a.getAttribute('data-screen') || '');
    if (sid) notify(sid);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', reportActive);
  } else {
    reportActive();
  }
})();
</script></body>`,
    );
  }
  if (/<\/body>/i.test(next)) {
    next = next.replace(
      /<script[^>]*data-pm-col-help-tip[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    next = next.replace(
      /<\/body>/i,
      `<script data-pm-col-help-tip="1">
/* pm-col-help-tip：fixed 浮层，避免被列表 overflow 裁切 */
(function(){
  var tipEl = null;
  var active = null;
  function ensureTip(){
    if (tipEl && tipEl.parentNode) return tipEl;
    tipEl = document.createElement('div');
    tipEl.className = 'pm-col-help-float';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function hide(){
    active = null;
    if (!tipEl) return;
    tipEl.classList.remove('is-show');
    tipEl.textContent = '';
  }
  function place(anchor){
    var text = String(anchor.getAttribute('data-tip') || '').trim();
    if (!text) { hide(); return; }
    active = anchor;
    var el = ensureTip();
    el.textContent = text;
    el.classList.add('is-show');
    var r = anchor.getBoundingClientRect();
    var gap = 8;
    var tw = el.offsetWidth || 160;
    var th = el.offsetHeight || 32;
    var left = r.left + r.width / 2 - tw / 2;
    var top = r.bottom + gap;
    var maxL = Math.max(8, window.innerWidth - tw - 8);
    left = Math.max(8, Math.min(left, maxL));
    if (top + th > window.innerHeight - 8) {
      top = Math.max(8, r.top - th - gap);
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }
  function fromEvent(e){
    var t = e && e.target;
    if (!t || !t.closest) return null;
    return t.closest('.pm-col-help');
  }
  document.addEventListener('mouseover', function(e){
    var node = fromEvent(e);
    if (node) place(node);
  });
  document.addEventListener('mouseout', function(e){
    var node = fromEvent(e);
    if (!node) return;
    var rel = e.relatedTarget;
    if (rel && node.contains(rel)) return;
    if (active === node) hide();
  });
  document.addEventListener('focusin', function(e){
    var node = fromEvent(e);
    if (node) place(node);
  });
  document.addEventListener('focusout', function(e){
    var node = fromEvent(e);
    if (node && active === node) hide();
  });
  window.addEventListener('scroll', function(){ if (active) hide(); }, true);
  window.addEventListener('resize', hide);
})();
</script></body>`,
    );
  }
  // AI 局部改写可能只留下 onclick，删掉自定义 openXxx/closeXxx 函数；
  // 保存和预览都统一补桥，保证下一轮生成页面/弹窗仍保留交互。
  next = ensureNamedSurfaceHandlerBridge(next);
  // 保存壳层也必须保留唯一激活页。否则单页保存/自动规范化会把预览阶段
  // 补上的 active 再写掉，下一次从原始 HTML 加载时所有 .screen 都会隐藏。
  return ensureSingleActiveScreen(next);
}

export function ensureBuilderAssets(html: string): string {
  // 预览/加载：壳资源 + 结构修复；保存单页请用 ensureBuilderShellAssets
  let next = ensureBuilderShellAssets(html);
  // 再修孤儿 </div>（否则会提前关掉 .content，查询区上方出现大空白）
  next = repairOrphanSurfaceClosures(next);
  // 查询卡误包列表/操作 → 拆成兄弟（手建页也会中招，必须修）
  next = repairNestedBlocksInsideQueryCards(next);
  // AI 壳+组件：兄弟条目补闭合 → 残缺图表重建 → 屏内 div 平衡
  next = repairAiComponentStructure(next);
  // 去掉 AI style 里与组件壳冲突的 .screen{display:…}
  next = neutralizeAiScreenDisplayRules(next);
  next = normalizePrototypeShellLayout(next);
  next = markBuilderSectionsFromBlocks(next);
  next = stripSpuriousBuilderFlags(next);
  next = ensureSingleActiveScreen(next);
  // 流式合并常只换屏内 HTML，底部旧 person-* 脚本仍会引用不存在的节点
  next = repairStaleKanbanPrototypeScript(next);
  return next;
}

/** 从原型 HTML 某整页标签读取端类型 */
export function detectSurfacePlatform(
  html: string,
  surfaceId: string,
): ScopePlatform | null {
  const id = String(surfaceId || "").trim();
  if (!id || !html) return null;
  const authored = resolveHtmlDocument(html, id);
  if (authored !== html) {
    const platform = detectSurfacePlatform(authored, id);
    if (platform) return platform;
  }
  const re = new RegExp(
    `<(?:section|main|div|article|aside)[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0] || "";
  if (!tag) return null;
  const platform=resolvePrototypePlatform(Object.fromEntries([...tag.matchAll(/(data-(?:pm-)?platform)=["']([^"']+)["']/gi)].map(m=>[m[1].toLowerCase(),m[2]])));
  if(platform)return platform;
  // 无属性时看壳结构（兼容旧稿）
  const section = extractScreenSectionHtml(html, id);
  if (/\bpm-mobile-shell\b/i.test(section)) return "mobile";
  if (/\bpm-page-shell\b/i.test(section)) return "web";
  return null;
}

/**
 * 表单整页按 blocks 重编译后，把旧稿里 AI 写在卡片标题旁的描边按钮拼回去。
 * （这些按钮往往不在组件模型里，否则每次 syncEmbeddedDetails 都会冲掉）
 */
export function mergePreservedFormCardHeaderButtons(
  prevHtml: string,
  nextHtml: string,
): string {
  const prev = String(prevHtml || "");
  const next = String(nextHtml || "");
  if (!prev.trim() || !next.trim()) return next;

  const buttonsByTitle = new Map<string, string[]>();
  const cardOpenRe = /<div\b[^>]*\bpm-mp-form-card\b[^>]*>/gi;
  let cm: RegExpExecArray | null;
  while ((cm = cardOpenRe.exec(prev))) {
    const range = findBalancedElementAt(prev, "div", cm.index);
    if (!range) continue;
    const card = prev.slice(range.start, range.end);
    const title = (
      card.match(
        /<h4\b[^>]*\bpm-mp-form-card-title\b[^>]*>([\s\S]*?)<\/h4>/i,
      )?.[1] || ""
    )
      .replace(/<[^>]+>/g, "")
      .trim();
    if (!title) continue;
    const hdOpen = card.match(/<div\b[^>]*\bpm-mp-form-card-hd\b[^>]*>/i);
    if (!hdOpen || hdOpen.index == null) continue;
    const hdRange = findBalancedElementAt(card, "div", hdOpen.index);
    if (!hdRange) continue;
    const hd = card.slice(hdRange.start, hdRange.end);
    const btns = [
      ...hd.matchAll(
        /<button\b[^>]*\bpm-mp-form-outline-btn\b[^>]*>[\s\S]*?<\/button>/gi,
      ),
    ].map((x) => x[0]);
    if (btns.length) buttonsByTitle.set(title, btns);
  }
  if (!buttonsByTitle.size) return next;

  let out = next;
  const nextCardRe = /<div\b[^>]*\bpm-mp-form-card\b[^>]*>/gi;
  const replaces: Array<{ start: number; end: number; html: string }> = [];
  let nm: RegExpExecArray | null;
  while ((nm = nextCardRe.exec(out))) {
    const range = findBalancedElementAt(out, "div", nm.index);
    if (!range) continue;
    const card = out.slice(range.start, range.end);
    const title = (
      card.match(
        /<h4\b[^>]*\bpm-mp-form-card-title\b[^>]*>([\s\S]*?)<\/h4>/i,
      )?.[1] || ""
    )
      .replace(/<[^>]+>/g, "")
      .trim();
    const want = title ? buttonsByTitle.get(title) : null;
    if (!want?.length) continue;
    const hdOpen = card.match(/<div\b[^>]*\bpm-mp-form-card-hd\b[^>]*>/i);
    if (!hdOpen || hdOpen.index == null) continue;
    const hdRange = findBalancedElementAt(card, "div", hdOpen.index);
    if (!hdRange) continue;
    const hd = card.slice(hdRange.start, hdRange.end);
    const existingNames = new Set(
      [...hd.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)].map((x) =>
        x[1].replace(/<[^>]+>/g, "").trim(),
      ),
    );
    const missing = want.filter((btn) => {
      const name = btn
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      return name && !existingNames.has(name);
    });
    if (!missing.length) continue;
    const patchedHd = hd.replace(/<\/div>\s*$/i, `${missing.join("")}</div>`);
    const patchedCard =
      card.slice(0, hdRange.start) + patchedHd + card.slice(hdRange.end);
    replaces.push({ start: range.start, end: range.end, html: patchedCard });
  }
  for (let i = replaces.length - 1; i >= 0; i--) {
    const r = replaces[i];
    out = out.slice(0, r.start) + r.html + out.slice(r.end);
  }
  return out;
}

function expandOwnedSurfaceFragment(
  html: string,
  id: string,
): { start: number; end: number } | null {
  const range =
    findTaggedBlockRange(html, "section", id) ||
    findTaggedBlockRange(html, "div", id);
  if (!range) return null;
  let start = range.start;
  let end = range.end;
  const overlay = findTaggedBlockRange(html, "div", `${id}Overlay`);
  if (overlay && overlay.end <= start && start - overlay.end < 120) {
    start = overlay.start;
  }
  const prefix = html.slice(Math.max(0, start - 120), start);
  const comment = prefix.match(/<!--\s*pm-builder[^>]*-->\s*$/);
  if (comment) start -= comment[0].length;
  return { start, end };
}

/**
 * 保存宿主页时，把挂在这一页上的嵌入表单/弹窗补回去，避免整页重编译把它们吃掉。
 */
function preserveHostOwnedEmbeddedSurfaces(
  before: string,
  after: string,
  hostId: string,
): string {
  const host = String(hostId || "").trim();
  if (!host || !before) return after;
  const owned = listEmbeddedSurfacesOwnedBy(before, host);
  if (!owned.length) return after;
  let next = after;
  for (const item of owned) {
    if (item.id === host) continue;
    if (htmlHasElementId(next, item.id)) continue;
    const frag = expandOwnedSurfaceFragment(before, item.id);
    if (!frag) continue;
    const html = before.slice(frag.start, frag.end);
    if (!html.trim()) continue;
    const hostRange = findTaggedBlockRange(next, "section", host);
    if (hostRange) {
      next =
        next.slice(0, hostRange.end) + html + next.slice(hostRange.end);
    } else if (/<\/body>/i.test(next)) {
      next = next.replace(/<\/body>/i, `${html}\n</body>`);
    } else {
      next += html;
    }
  }
  return next;
}

/** 生成空白 / 带区块的表面 HTML，并写入整份原型 */
export function upsertPrototypeSurface(
  html: string,
  opts: {
    surfaceId: string;
    title: string;
    kind: "screen" | "modal";
    parentScreenId?: string | null;
    blocks: BuilderBlock[];
    /** 新建 screen 时是否设为 active */
    makeActive?: boolean;
    /**
     * 整页上的弹窗/表单组件（非左侧「影响范围」条目）
     * 写入 data-pm-embedded，避免被识别成新的影响范围
     */
    embedded?: boolean;
    /** 端类型：影响整页壳 */
    platform?: ScopePlatform | null;
    /** embedded 时区分弹窗 / 表单外观；表单整页时 kind=screen */
    embeddedKind?: "modal" | "detail";
  },
): string {
  // 保存单页：只补壳资源，禁止全文档 AI 结构修复（否则会改写其它影响范围）
  let next = ensureBuilderShellAssets(html || "");
  const sourceHtml = next;
  const id = opts.surfaceId;
  const title = opts.title;
  // 挂在其它整页下的子页（编辑/详情）必须标内嵌，否则会多出一条「影响范围」
  if (
    opts.kind === "screen" &&
    opts.embedded !== false &&
    String(opts.parentScreenId || "").trim()
  ) {
    opts = { ...opts, embedded: true };
    if (!opts.embeddedKind) {
      opts = { ...opts, embeddedKind: "detail" };
    }
  }
  // 未显式传端类型时，沿用已有整页的端，避免移动端被误改成 Web 侧栏壳
  const platform: ScopePlatform =
    opts.platform === "mobile" || opts.platform === "web"
      ? opts.platform
      : detectSurfacePlatform(next, id) === "mobile"
        ? "mobile"
        : "web";

  if (opts.kind === "screen" && opts.makeActive) {
    // 写入前清掉其它屏的 active，避免多层整页叠在一起（Web 侧栏盖住移动端）
    next = next.replace(
      /(<section[^>]*\bclass=["'])([^"']*\bscreen\b[^"']*)(["'][^>]*>)/gi,
      (_full, a, classes, b) => {
        const cls = String(classes)
          .replace(/\bactive\b/g, "")
          .replace(/\s+/g, " ")
          .trim();
        return `${a}${cls}${b}`;
      },
    );
  }

  if (opts.kind === "screen") {
    const existingRange = findTaggedBlockRange(next, "section", id);
    const existingSection = existingRange
      ? next.slice(existingRange.start, existingRange.end)
      : "";
    const blocks = opts.blocks;
    const existingMain = existingSection
      ? purgePrototypeChromeNoise(extractPmPageMainInner(existingSection))
      : "";
    // AI 屏往往没有 pm-page-main：取 section 正文，以便首次加组件时仍能保留 AI HTML
    const existingBody = existingSection
      ? purgePrototypeChromeNoise(extractScreenBodyForMerge(existingSection))
      : "";

    const detailBlock =
      opts.embeddedKind === "detail"
        ? (blocks.find((b) => b.type === "detail") as
            | Extract<BuilderBlock, { type: "detail" }>
            | undefined)
        : undefined;

    let mainInnerHtml: string | null = null;
    if (detailBlock && (detailBlock.interactType || "modal") === "page") {
      const pageSurfaceIds = collectDetailPageSurfaceIds(blocks);
      const openFn = (sid: string | null | undefined) =>
        surfaceOpenOnclick(sid, pageSurfaceIds);
      let compiled =
        platform === "mobile"
          ? renderDetailPageMainWeui(
              detailBlock,
              opts.parentScreenId,
              openFn,
            )
          : renderDetailPageMain(detailBlock, opts.parentScreenId, openFn);
      // AI 写在卡片标题旁的描边按钮不在 blocks 模型里时，重编译仍要保留
      const prevForm = existingMain.trim() || existingBody.trim();
      if (prevForm) {
        compiled = mergePreservedFormCardHeaderButtons(prevForm, compiled);
      }
      // AI 壳屏：只替换 detail 节点，保留同屏其它自由 HTML（勿整页只剩一张表单卡）
      const keepChrome =
        Boolean(existingSection) && !sectionHasHandBuiltShell(existingSection);
      if (keepChrome && existingBody.trim()) {
        const found = findElementByDataPmBlockId(existingBody, detailBlock.id);
        if (found) {
          mainInnerHtml =
            existingBody.slice(0, found.start) +
            compiled +
            existingBody.slice(found.end);
        } else {
          mainInnerHtml = compiled;
        }
      } else {
        mainInnerHtml = compiled;
      }
    } else {
      const compiledMain = compileBlocksToInnerHtml(
        blocks,
        "screen",
        undefined,
        platform,
      );
      const shellOnly = new Set([
        "menu",
        "modal",
        "detail",
        "back",
        "pageTitle",
      ]);
      const hasContentBlocks = blocks.some((b) => !shellOnly.has(b.type));
      // AI HTML 与拖拽组件混排：原主区非空时一律外科合并（增/改/删都走同一路径）
      // 删光内容组件时 merge([], …) 会去掉组件节点并保留 AI 自由正文；纯组件页则主区变空
      const existingForMerge = existingBody.trim() || existingMain.trim();
      if (existingForMerge && (hasContentBlocks || !compiledMain.trim())) {
        mainInnerHtml = mergeBuilderBlocksIntoMain(
          existingForMerge,
          blocks,
          platform,
        );
      } else {
        mainInnerHtml = null;
      }
    }

    const pageBlocks =
      detailBlock && (detailBlock.interactType || "modal") === "page"
        ? [
            {
              id: detailPageBackBlockId(detailBlock.id),
              type: "back" as const,
              title: "返回",
            },
            {
              id: detailPageTitleBlockId(detailBlock.id),
              type: "pageTitle" as const,
              title: detailBlock.title || "表单",
            },
            ...blocks.filter((b) => b.type === "menu"),
          ]
        : blocks;

    // 已有 AI 自带壳（无 pm-page-shell）的屏：外科合并正文，禁止强制换成手拖壳
    const keepAiChrome =
      Boolean(existingSection) && !sectionHasHandBuiltShell(existingSection);
    const existingOpenLen = existingSection
      ? matchOpenTagLength(existingSection, 0)
      : -1;
    const existingOpenTag =
      existingOpenLen > 0 && existingSection[existingOpenLen - 1] === ">"
        ? existingSection.slice(0, existingOpenLen)
        : "";
    const bodyForAi =
      mainInnerHtml != null
        ? mainInnerHtml
        : compileBlocksToInnerHtml(pageBlocks, "screen", undefined, platform);

    // 新建空白屏：若文档是共享 AI 壳，插入空 section，绝不复制当前屏、也不套手拖全屏壳
    const creatingNew = !existingSection;
    const sharedAi = documentHasSharedAiChrome(next);
    const blankNewAiScreen =
      creatingNew &&
      sharedAi &&
      !opts.embedded &&
      !bodyForAi.trim() &&
      !pageBlocks.some(
        (b) =>
          b.type !== "menu" &&
          b.type !== "back" &&
          b.type !== "pageTitle",
      );

    let section: string;
    if (blankNewAiScreen) {
      section = compileBlankAiChromeScreenHtml({
        surfaceId: id,
        title,
        makeActive: opts.makeActive,
        platform,
      });
    } else if (keepAiChrome) {
      section = compileAiChromeScreenHtml({
        surfaceId: id,
        title,
        bodyHtml: bodyForAi,
        makeActive: opts.makeActive,
        platform,
        embedded: opts.embedded,
        parentScreenId: opts.parentScreenId,
        existingOpenTag,
      });
    } else if (creatingNew && sharedAi && !opts.embedded) {
      // 新建但已有组件：仍走 AI 壳屏（正文仅组件，不带其它屏 HTML）
      section = compileAiChromeScreenHtml({
        surfaceId: id,
        title,
        bodyHtml: bodyForAi,
        makeActive: opts.makeActive,
        platform,
        embedded: opts.embedded,
        parentScreenId: opts.parentScreenId,
      });
    } else {
      section = compileBuilderScreenHtml({
        surfaceId: id,
        title,
        blocks: pageBlocks,
        makeActive: opts.makeActive,
        mainInnerHtml,
        platform,
        embedded: opts.embedded,
        parentScreenId: opts.parentScreenId,
      });
    }
    // 必须按嵌套深度替换：分块表单内还有 <section>，非贪婪正则会截断并留下残片
    const replaceRange = findTaggedBlockRange(next, "section", id);
    if (replaceRange) {
      next =
        next.slice(0, replaceRange.start) +
        section +
        next.slice(replaceRange.end);
    } else {
      next = removePrototypeSurface(next, id, "screen");
      next =
        sharedAi && !opts.embedded
          ? insertScreenIntoSharedAiContent(next, section)
          : insertBuilderScreen(next, section);
    }
  } else {
    const isDetail = opts.embeddedKind === "detail";
    const detailBlock = opts.blocks.find((b) => b.type === "detail") as
      | Extract<BuilderBlock, { type: "detail" }>
      | undefined;
    const modalBlock = opts.blocks.find((b) => b.type === "modal");
    const mobile = platform === "mobile";
    const inner =
      isDetail && detailBlock
        ? mobile
          ? renderDetailInnerWeui(detailBlock, id)
          : renderDetailInner(detailBlock, id)
        : compileBlocksToInnerHtml(opts.blocks, opts.kind, id, platform);
    const overlayId = `${id}Overlay`;
    const parentAttr = opts.parentScreenId
      ? ` data-parent-screen="${esc(opts.parentScreenId)}"`
      : "";
    const embeddedAttr = opts.embedded ? ` data-pm-embedded="1"` : "";
    const platAttr = mobile ? ` data-pm-platform="mobile"` : "";
    const blockAttrs =
      isDetail && detailBlock
        ? ` data-pm-block-id="${esc(detailBlock.id)}" data-pm-block-type="detail"`
        : modalBlock
          ? ` data-pm-block-id="${esc(modalBlock.id)}" data-pm-block-type="modal"`
          : "";
    const detailClass = isDetail ? " pm-detail" : "";
    const weuiClass = mobile ? " pm-weui-surface" : "";
    const chunk = `<!-- pm-builder ${isDetail ? "detail" : "modal"} ${esc(id)} -->
<div class="modal-overlay" id="${esc(overlayId)}" onclick="closeModal('${esc(id)}')"${platAttr}></div>
<div class="modal${detailClass}${weuiClass}" id="${esc(id)}" data-scope="${esc(title)}" data-pm-builder="1"${embeddedAttr}${parentAttr}${blockAttrs}${platAttr}>
${inner}
</div>`;
    if (new RegExp(`\\bid=["']${escapeRegExp(id)}["']`, "i").test(next)) {
      next = removePrototypeSurface(next, id, "modal");
    }
    if (/<\/body>/i.test(next)) {
      next = next.replace(/<\/body>/i, `${chunk}\n</body>`);
    } else {
      next += chunk;
    }
  }
  // 只归一当前写入的表面，绝不扫整份原型
  next = normalizeQueryBlockActionsInSurface(next, id);
  // 防止本页查询卡再次包住列表
  const range =
    findTaggedBlockRange(next, "section", id) ||
    findTaggedBlockRange(next, "div", id);
  if (range) {
    const chunk = next.slice(range.start, range.end);
    const fixed = repairNestedBlocksInsideQueryCards(chunk);
    if (fixed !== chunk) {
      next = next.slice(0, range.start) + fixed + next.slice(range.end);
    }
  }
  if (opts.kind === "screen" && !opts.embedded) {
    next = preserveHostOwnedEmbeddedSurfaces(sourceHtml, next, id);
  }
  return next;
}

/**
 * 整页上的弹窗组件：写入/更新/删除对应 modal HTML（不单独占影响范围）
 */
export function syncEmbeddedModalsInHtml(
  html: string,
  hostScreenId: string,
  prevBlocks: BuilderBlock[],
  nextBlocks: BuilderBlock[],
  platform?: ScopePlatform | null,
): string {
  let next = html || "";
  const prevModals = prevBlocks.filter(
    (b): b is Extract<BuilderBlock, { type: "modal" }> => b.type === "modal",
  );
  const nextModals = nextBlocks.filter(
    (b): b is Extract<BuilderBlock, { type: "modal" }> => b.type === "modal",
  );
  const nextIds = new Set(nextModals.map((b) => modalBlockSurfaceId(b)));

  for (const m of prevModals) {
    const sid = modalBlockSurfaceId(m);
    if (nextIds.has(sid)) continue;
    const parent = findSurfaceParentHostId(next, sid);
    if (parent && parent !== hostScreenId) continue;
    next = removePrototypeSurface(next, sid, "modal", m.title);
  }

  for (const m of nextModals) {
    const sid = modalBlockSurfaceId(m);
    const withId: Extract<BuilderBlock, { type: "modal" }> = {
      ...m,
      surfaceId: sid,
    };
    next = upsertPrototypeSurface(next, {
      surfaceId: sid,
      title: m.title,
      kind: "modal",
      parentScreenId: hostScreenId,
      blocks: [withId],
      makeActive: false,
      embedded: true,
      platform: platform === "mobile" ? "mobile" : "web",
    });
  }
  return next;
}

/**
 * 整页上的表单组件：写入/更新/删除对应弹窗或整页表面（不单独占影响范围）
 */
export function syncEmbeddedDetailsInHtml(
  html: string,
  hostScreenId: string,
  prevBlocks: BuilderBlock[],
  nextBlocks: BuilderBlock[],
  platform?: ScopePlatform | null,
): string {
  let next = html || "";
  const prevDetails = prevBlocks.filter(
    (b): b is Extract<BuilderBlock, { type: "detail" }> => b.type === "detail",
  );
  const nextDetails = nextBlocks.filter(
    (b): b is Extract<BuilderBlock, { type: "detail" }> => b.type === "detail",
  );
  const nextBySid = new Map(
    nextDetails.map((b) => [detailBlockSurfaceId(b), b] as const),
  );

  for (const d of prevDetails) {
    const sid = detailBlockSurfaceId(d);
    const prevIsPage = (d.interactType || "modal") === "page";
    const nextD = nextBySid.get(sid);
    if (!nextD) {
      const parent = findSurfaceParentHostId(next, sid);
      if (parent && parent !== hostScreenId) continue;
      next = removePrototypeSurface(
        next,
        sid,
        prevIsPage ? "screen" : "modal",
        d.title,
      );
      continue;
    }
    const nextIsPage = (nextD.interactType || "modal") === "page";
    // 交互类型从弹窗↔整页切换时，先删掉旧表面
    if (prevIsPage !== nextIsPage) {
      next = removePrototypeSurface(
        next,
        sid,
        prevIsPage ? "screen" : "modal",
        d.title,
      );
    }
  }

  for (const d of nextDetails) {
    const sid = detailBlockSurfaceId(d);
    const withId: Extract<BuilderBlock, { type: "detail" }> = {
      ...sanitizeDetailBlock(d),
      surfaceId: sid,
    };
    const isPage = (d.interactType || "modal") === "page";
    const prevD = prevDetails.find((x) => detailBlockSurfaceId(x) === sid);
    // 模型未变且表面仍在：跳过重写，避免宿主页保存时冲掉详情/其它屏样式
    if (
      prevD &&
      JSON.stringify(sanitizeDetailBlock(prevD)) ===
        JSON.stringify(sanitizeDetailBlock(d))
    ) {
      const stillThere =
        Boolean(findElementByDataPmBlockId(next, d.id)) ||
        Boolean(
          findTaggedBlockRange(next, isPage ? "section" : "div", sid),
        );
      if (stillThere) continue;
    }
    if (isPage) {
      // 优先按 data-pm-block-id 外科替换表单卡，保留 AI 屏其它内容
      const plat: ScopePlatform = platform === "mobile" ? "mobile" : "web";
      const pageSurfaceIds = collectDetailPageSurfaceIds([withId]);
      const openFn = (target: string | null | undefined) =>
        surfaceOpenOnclick(target, pageSurfaceIds);
      const compiled =
        plat === "mobile"
          ? renderDetailPageMainWeui(withId, hostScreenId, openFn)
          : renderDetailPageMain(withId, hostScreenId, openFn);
      const found = findElementByDataPmBlockId(next, d.id);
      if (found) {
        next =
          next.slice(0, found.start) + compiled + next.slice(found.end);
        continue;
      }
      // 清掉同 id 的旧弹窗残留
      next = removePrototypeSurface(next, sid, "modal", d.title);
      next = upsertPrototypeSurface(next, {
        surfaceId: sid,
        title: d.title,
        kind: "screen",
        parentScreenId: hostScreenId,
        blocks: [withId],
        makeActive: false,
        embedded: true,
        embeddedKind: "detail",
        platform: plat,
      });
    } else {
      next = removePrototypeSurface(next, sid, "screen", d.title);
      next = upsertPrototypeSurface(next, {
        surfaceId: sid,
        title: d.title,
        kind: "modal",
        parentScreenId: hostScreenId,
        blocks: [withId],
        makeActive: false,
        embedded: true,
        embeddedKind: "detail",
      });
    }
  }
  return next;
}

/** 只改表面标题 / 宿主，不重写内部内容（编辑影响范围名称用） */
export function patchPrototypeSurfaceMeta(
  html: string,
  opts: {
    surfaceId: string;
    title: string;
    kind: "screen" | "modal";
    parentScreenId?: string | null;
  },
): string {
  let next = html || "";
  const id = opts.surfaceId;
  if (!id) return next;

  if (opts.kind === "screen") {
    const re = new RegExp(
      `(<section[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*)>`,
      "i",
    );
    next = next.replace(re, (_m, open: string) => {
      let tag = open.replace(/\sdata-scope=(["'])[\s\S]*?\1/i, "");
      tag += ` data-scope="${esc(opts.title)}"`;
      return `${tag}>`;
    });
    return next;
  }

  const re = new RegExp(
    `(<div[^>]*\\bclass=["'][^"']*\\bmodal\\b[^"']*["'][^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*)>`,
    "i",
  );
  const reAlt = new RegExp(
    `(<div[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*\\bclass=["'][^"']*\\bmodal\\b[^"']*["'][^>]*)>`,
    "i",
  );
  const patchModalOpen = (_m: string, open: string) => {
    let tag = open
      .replace(/\sdata-scope=(["'])[\s\S]*?\1/i, "")
      .replace(/\sdata-parent-screen=(["'])[\s\S]*?\1/i, "");
    tag += ` data-scope="${esc(opts.title)}"`;
    if (opts.parentScreenId) {
      tag += ` data-parent-screen="${esc(opts.parentScreenId)}"`;
    }
    return `${tag}>`;
  };
  if (re.test(next)) next = next.replace(re, patchModalOpen);
  else if (reAlt.test(next)) next = next.replace(reAlt, patchModalOpen);
  return next;
}

/** 从原型 HTML 删除整页或弹窗表面 */
export function removePrototypeSurface(
  html: string,
  surfaceId: string,
  kind: "screen" | "modal",
  title?: string,
): string {
  if(surfaceId&&parsePrototypePages(html).pages.some(page=>page.id===surfaceId))return removeOwnedPrototypePageCode(html,surfaceId).content;
  let next = html || "";
  const id = String(surfaceId || "").trim();
  const wantTitle = String(title || "").trim();

  // Imported pages keep their detail screens/dialogs as sibling nodes linked
  // by data-parent-screen. Delete only the ownership closure of this surface;
  // otherwise those children become stale and can later be mistaken for a
  // different impact scope.
  if (id) {
    const pending = [id];
    const ownedIds: string[] = [];
    const seen = new Set(pending);
    while (pending.length) {
      const parentId = pending.shift()!;
      for (const child of listEmbeddedSurfacesOwnedBy(next, parentId)) {
        if (seen.has(child.id)) continue;
        seen.add(child.id);
        ownedIds.push(child.id);
        pending.push(child.id);
      }
    }
    for (const childId of ownedIds.reverse()) {
      const escaped = escapeRegExp(childId);
      const opening = next.match(
        new RegExp(`<(?:section|div|aside)\\b[^>]*\\bid=["']${escaped}["'][^>]*>`, "i"),
      )?.[0] || "";
      next = removePrototypeSurface(
        next,
        childId,
        /(?:^|\s)screen(?:\s|$)/i.test(opening.match(/\bclass=["']([^"']*)["']/i)?.[1] || "")
          ? "screen"
          : "modal",
      );
    }
  }

  if (kind === "screen") {
    let deletedScope = "";
    if (id) {
      const opening =
        next.match(
          new RegExp(
            `<section\\b[^>]*\\bid=["']${escapeRegExp(id)}["'][^>]*>`,
            "i",
          ),
        )?.[0] || "";
      deletedScope =
        opening.match(/\bdata-scope=["']([^"']+)["']/i)?.[1]?.trim() || "";
      for (const tag of ['section','div','aside','main','article','form','dialog']) next = removeTaggedBlock(next, tag, id);
    } else if (wantTitle && !GENERIC_SURFACE_TITLES.has(wantTitle)) {
      deletedScope = wantTitle;
      next = removeBuilderScreensByTitle(next, wantTitle);
    }
    // AI 自由生成的弹窗常只有 data-scope、没有 id / data-parent-screen。
    // 删整页时一并清掉同名范围的无主弹窗，避免孤儿节点挡删除校验。
    if (deletedScope) {
      next = removeSameScopeOrphanOverlays(next, deletedScope, id);
    }
    return next;
  }

  if (id) {
    const overlayId = `${id}Overlay`;
    next = next.replace(
      new RegExp(
        `<!--\\s*pm-builder (?:modal|detail) ${escapeRegExp(id)}\\s*-->\\s*`,
        "i",
      ),
      "",
    );
    next = removeTaggedBlock(next, "div", overlayId);
    for (const tag of ['div','section','aside','main','article','form','dialog']) next = removeTaggedBlock(next, tag, id);

  } else if (wantTitle && !GENERIC_SURFACE_TITLES.has(wantTitle)) {
    next = removeBuilderModalsByTitle(next, wantTitle);
  }
  return next;
}

/**
 * 删除与已删页面同 data-scope、且没有挂到其它宿主页的弹窗/抽屉。
 * 覆盖「有 id 但无 parent」和「完全无 id」两种 AI 自由生成常见稿。
 */
function removeSameScopeOrphanOverlays(
  html: string,
  scopeTitle: string,
  deletedScreenId = "",
): string {
  const scope = String(scopeTitle || "").trim();
  if (!scope) return html;
  let next = String(html || "");
  const re = /<(div|aside|section|main|article|form|dialog)\b([^>]*)>/gi;
  const victims: Array<{ index: number; tagName: string; id: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(next))) {
    const tag = match[0];
    const attrs = match[2] || "";
    const className = attrs.match(/\bclass=["']([^"']*)["']/i)?.[1] || "";
    if (!/(?:^|\s)(?:modal|drawer|overlay|mask)(?:\s|$)/i.test(className)) continue;
    const dataScope = attrs.match(/\bdata-scope=["']([^"']+)["']/i)?.[1]?.trim() || "";
    if (dataScope !== scope) continue;
    const parent =
      attrs.match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1]?.trim() || "";
    if (parent && parent !== deletedScreenId) continue;
    const id = attrs.match(/(?:^|\s)id=["']([^"']+)["']/i)?.[1] || "";
    victims.push({ index: match.index, tagName: match[1], id });
  }
  for (const victim of victims.reverse()) {
    if (victim.id) {
      next = removeTaggedBlock(next, victim.tagName, victim.id);
      continue;
    }
    // 无稳定 id：按开标签位置做平衡删除。
    const openMatch = next
      .slice(victim.index)
      .match(new RegExp(`^<${victim.tagName}\\b[^>]*>`, "i"));
    if (!openMatch) continue;
    const block = extractBalancedHtmlBlock(next, victim.index, victim.tagName);
    if (block) next = `${next.slice(0, victim.index)}${next.slice(victim.index + block.length)}`;
  }
  return next;
}

function extractBalancedHtmlBlock(
  html: string,
  start: number,
  tagName: string,
): string | null {
  const source = String(html || "");
  const open = source.slice(start).match(new RegExp(`^<${tagName}\\b[^>]*>`, "i"));
  if (!open) return null;
  const openTag = open[0];
  if (/\/>$/.test(openTag)) return openTag;
  const lower = tagName.toLowerCase();
  const re = new RegExp(`</?${lower}\\b[^>]*>`, "gi");
  re.lastIndex = start + openTag.length;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) {
    if (match[0].startsWith("</")) {
      depth -= 1;
      if (depth === 0) return source.slice(start, match.index + match[0].length);
    } else if (!/\/>$/.test(match[0])) {
      depth += 1;
    }
  }
  return null;
}

/** 删除 data-pm-builder 且 data-scope 匹配的整页 */
function removeBuilderScreensByTitle(html: string, title: string): string {
  let next = html;
  const re =
    /<section\b[^>]*\bdata-pm-builder=["']1["'][^>]*>/gi;
  const opens: Array<{ index: number; tag: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    opens.push({ index: m.index, tag: m[0] });
  }
  // 从后往前删，避免偏移
  for (let i = opens.length - 1; i >= 0; i--) {
    const { index, tag } = opens[i];
    const scope = tag.match(/\bdata-scope=(["'])([\s\S]*?)\1/i)?.[2] || "";
    const sid = tag.match(/\bid=(["'])([\s\S]*?)\1/i)?.[2] || "";
    if (scope !== title && sid !== title) continue;
    // 按标题兜底时跳过内嵌页：表单/快捷链接页常与宿主同名，误删会冲掉 AI 内容
    if (/\bdata-pm-embedded=["']1["']/i.test(tag)) continue;
    // 用已有深度删除：先取 id
    if (sid) {
      next = removeTaggedBlock(next, "section", sid);
    }
  }
  return next;
}

function removeBuilderModalsByTitle(html: string, title: string): string {
  let next = html;
  const re =
    /<div\b[^>]*\bdata-pm-builder=["']1["'][^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*>|<div\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*\bdata-pm-builder=["']1["'][^>]*>/gi;
  const opens: Array<{ tag: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    opens.push({ tag: m[0] });
  }
  for (const { tag } of opens) {
    const scope = tag.match(/\bdata-scope=(["'])([\s\S]*?)\1/i)?.[2] || "";
    const sid = tag.match(/\bid=(["'])([\s\S]*?)\1/i)?.[2] || "";
    if (scope !== title) continue;
    if (sid) next = removePrototypeSurface(next, sid, "modal");
  }
  return next;
}

/** 按 id 删除成对标签块（按嵌套深度匹配，避免截断内部子节点） */
function removeTaggedBlock(html: string, tag: string, id: string): string {
  const range = findTaggedBlockRange(html, tag, id);
  if (!range) return html;
  return html.slice(0, range.start) + html.slice(range.end);
}

export function moveBlock(
  blocks: BuilderBlock[],
  id: string,
  dir: -1 | 1,
): BuilderBlock[] {
  const i = blocks.findIndex((b) => b.id === id);
  if (i < 0) return blocks;
  const j = i + dir;
  if (j < 0 || j >= blocks.length) return blocks;
  const next = [...blocks];
  const tmp = next[i];
  next[i] = next[j];
  next[j] = tmp;
  return next;
}

export function duplicateBlock(
  blocks: BuilderBlock[],
  id: string,
): BuilderBlock[] {
  const i = blocks.findIndex((b) => b.id === id);
  if (i < 0) return blocks;
  const src = blocks[i];
  const copy = JSON.parse(JSON.stringify(src)) as BuilderBlock;
  copy.id = uid(src.type[0] || "b");
  if (copy.type === "query") {
    copy.fields = copy.fields.map((f) => ({ ...f, id: uid("f") }));
  }
  if (copy.type === "table") {
    copy.columns = copy.columns.map((c) => ({ ...c, id: uid("c") }));
  }
  if (copy.type === "shortcut") {
    copy.items = copy.items.map((it) => ({ ...it, id: uid("si") }));
  }
  if (copy.type === "cardList") {
    copy.fields = copy.fields.map((f) => ({ ...f, id: uid("cf") }));
  }
  const next = [...blocks];
  next.splice(i + 1, 0, copy);
  return next;
}
