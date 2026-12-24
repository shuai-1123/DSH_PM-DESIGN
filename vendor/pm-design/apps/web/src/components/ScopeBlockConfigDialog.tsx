import { useEffect, useState, type ReactNode } from "react";
import {
  createDefaultBlock,
  detailActionKeys,
  DEFAULT_DATERANGE_TYPE_OPTIONS,
  type ActionBindOption,
  type BuilderBlock,
  type BuilderBlockType,
  type BuilderDetailEmbeddedList,
  type BuilderDetailSection,
  type BuilderQueryField,
  type BuilderFieldControl,
  type BuilderShortcutItem,
  type BuilderCardListField,
  type ParentMenuOption,
  type ScopePlatform,
} from "../scopeBuilder";

type Props = {
  open: boolean;
  type: BuilderBlockType | null;
  /** 编辑已有区块时传入 */
  initial?: BuilderBlock | null;
  /** 弹窗绑定：当前页可选操作项 */
  actionOptions?: ActionBindOption[];
  /** 二级菜单：可选的一级菜单（仅 Web） */
  parentMenuOptions?: ParentMenuOption[];
  /** 当前影响范围端类型：移动端菜单为底栏、无一二级 */
  platform?: ScopePlatform | null;
  /** 新建页面标题时的默认文案（如影响范围名） */
  seedTitle?: string;
  /** 在整页上新建弹窗时必须绑定操作项 */
  requireActionBind?: boolean;
  busy?: boolean;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (block: BuilderBlock) => void | Promise<void>;
};

const TYPE_LABEL: Record<BuilderBlockType, string> = {
  query: "查询条件",
  table: "列表",
  action: "操作项",
  modal: "弹窗",
  menu: "菜单",
  detail: "表单",
  back: "返回",
  pageTitle: "页面标题",
  shortcut: "快捷卡片",
  cardList: "卡片列表",
};

/** 列表重排（拖拽或按钮） */
function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

type SortListKind =
  | "queryFields"
  | "tableColumns"
  | "detailFields"
  | "detailSections"
  | string;

function newFieldId() {
  return `f-${Math.random().toString(36).slice(2, 7)}`;
}

function newSectionId() {
  return `sec-${Math.random().toString(36).slice(2, 7)}`;
}

function emptyDetailField() {
  return {
    id: newFieldId(),
    label: "新字段",
    control: "input" as const,
    sample: "",
  };
}

/** 切换字段类型：选下拉/单选/时间区间时带上默认枚举 */
function applyFieldControl(
  field: BuilderQueryField,
  control: BuilderFieldControl,
): BuilderQueryField {
  if (control === "select" || control === "radio") {
    return {
      ...field,
      control,
      required: Boolean(field.required),
      sample: field.sample || "",
      options:
        field.options && field.options.length
          ? field.options
          : ["选项1", "选项2"],
    };
  }
  if (control === "daterange") {
    return {
      ...field,
      control,
      required: Boolean(field.required),
      sample: field.sample || "",
      options:
        field.options && field.options.length
          ? field.options
          : [...DEFAULT_DATERANGE_TYPE_OPTIONS],
    };
  }
  return {
    id: field.id,
    label: field.label,
    control,
    required: Boolean(field.required),
    sample: field.sample || "",
  };
}

function cleanQueryFields(fields: BuilderQueryField[]): BuilderQueryField[] {
  return fields
    .filter((f) => f.label.trim())
    .map((f) => {
      const required = Boolean(f.required);
      const sample = String(f.sample || "").trim();
      if (f.control === "select" || f.control === "radio") {
        const options = (f.options || [])
          .map((o) => o.trim())
          .filter(Boolean);
        return {
          id: f.id,
          label: f.label.trim(),
          control: f.control,
          options: options.length ? options : ["选项1", "选项2"],
          required,
          sample,
        };
      }
      if (f.control === "daterange") {
        const options = (f.options || [])
          .map((o) => o.trim())
          .filter(Boolean);
        return {
          id: f.id,
          label: f.label.trim(),
          control: "daterange" as const,
          options: options.length
            ? options
            : [...DEFAULT_DATERANGE_TYPE_OPTIONS],
          required,
          sample,
        };
      }
      return {
        id: f.id,
        label: f.label.trim(),
        control: f.control,
        required,
        sample,
      };
    });
}

/** 下拉枚举值编辑：可增删多条 */
function FieldSelectOptions({
  options,
  busy,
  onChange,
  label = "枚举值",
  addLabel = "+ 添加枚举",
}: {
  options: string[];
  busy?: boolean;
  onChange: (options: string[]) => void;
  label?: string;
  addLabel?: string;
}) {
  const opts = options.length ? options : [""];
  return (
    <div className="scope-field-options">
      <span className="scope-field-options-label">{label}</span>
      <div className="scope-field-options-list">
        {opts.map((opt, i) => (
          <div className="scope-field-option-row" key={`opt-${i}`}>
            <input
              type="text"
              value={opt}
              disabled={busy}
              placeholder={`选项${i + 1}`}
              onChange={(e) => {
                const next = [...opts];
                next[i] = e.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              className="btn btn-ghost scope-builder-icon-btn"
              title="删除"
              aria-label="删除"
              disabled={busy || opts.length <= 1}
              onClick={() => onChange(opts.filter((_, j) => j !== i))}
            >
              <IconTrash />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={() => onChange([...opts, ""])}
        >
          {addLabel}
        </button>
      </div>
    </div>
  );
}

/** 是否必填 */
function FieldRequiredSelect({
  required,
  busy,
  onChange,
}: {
  required?: boolean;
  busy?: boolean;
  onChange: (required: boolean) => void;
}) {
  return (
    <select
      className="scope-field-required"
      value={required ? "1" : "0"}
      disabled={busy}
      title="是否必填"
      aria-label="是否必填"
      onChange={(e) => onChange(e.target.value === "1")}
    >
      <option value="0">非必填</option>
      <option value="1">必填</option>
    </select>
  );
}

/** 表头问号提示：勾选后需填写悬浮说明文字 */
function FieldColumnHelpTip({
  helpTip,
  helpText,
  busy,
  compact,
  onChange,
}: {
  helpTip?: boolean;
  helpText?: string;
  busy?: boolean;
  /** 同一行紧挨「非必填」后，只显示勾选；说明文字可另起一行 */
  compact?: boolean;
  onChange: (next: { helpTip: boolean; helpText: string }) => void;
}) {
  return (
    <div
      className={
        compact
          ? "scope-field-help-tip scope-field-help-tip--compact"
          : "scope-field-help-tip"
      }
    >
      <label className="scope-field-help-tip-check">
        <input
          type="checkbox"
          checked={Boolean(helpTip)}
          disabled={busy}
          onChange={(e) =>
            onChange({
              helpTip: e.target.checked,
              helpText: e.target.checked ? String(helpText || "") : "",
            })
          }
        />
        <span>问号提示</span>
      </label>
      {!compact && helpTip ? (
        <input
          type="text"
          className="scope-field-help-tip-text"
          value={helpText || ""}
          disabled={busy}
          placeholder="鼠标悬浮问号时显示的说明（必填）"
          title="原型里鼠标悬浮问号会展示这段文字"
          aria-label="问号提示文字"
          onChange={(e) =>
            onChange({ helpTip: true, helpText: e.target.value })
          }
        />
      ) : null}
    </div>
  );
}

function cleanColumnHelpFields(c: {
  helpTip?: boolean;
  helpText?: string;
}): { helpTip: boolean; helpText: string } {
  const helpText = String(c.helpText || "").trim();
  const helpTip = Boolean(c.helpTip) && Boolean(helpText);
  return { helpTip, helpText: helpTip ? helpText : "" };
}

/** 勾了问号提示就必须填说明文字 */
function columnsHelpTipReady(
  columns: Array<{ helpTip?: boolean; helpText?: string }> | undefined,
): boolean {
  return !(columns || []).some(
    (c) => Boolean(c.helpTip) && !String(c.helpText || "").trim(),
  );
}

function emptyDetailSection(title = "信息块"): BuilderDetailSection {
  return {
    id: newSectionId(),
    title,
    fields: [emptyDetailField()],
    lists: [],
    actions: [],
    actionModals: {},
  };
}

function emptyDetailList(): BuilderDetailEmbeddedList {
  return {
    id: `dl-${Math.random().toString(36).slice(2, 7)}`,
    title: "列表信息",
    columns: [
      {
        id: `c-${Math.random().toString(36).slice(2, 7)}`,
        label: "名称",
        mode: "input",
        sample: "",
      },
      {
        id: `c-${Math.random().toString(36).slice(2, 7)}`,
        label: "状态",
        mode: "readonly",
        sample: "",
      },
    ],
    toolbarActions: ["新增"],
    rowActions: ["编辑", "删除"],
  };
}

function cleanDetailLists(
  lists: BuilderDetailEmbeddedList[] | undefined,
): BuilderDetailEmbeddedList[] {
  return (lists || [])
    .map((l) => ({
      ...l,
      title: l.title.trim(),
      columns: l.columns
        .filter((c) => c.label.trim())
        .map((c) => {
          const mode =
            c.mode === "input"
              ? ("input" as const)
              : c.mode === "select"
                ? ("select" as const)
                : c.mode === "pick"
                  ? ("pick" as const)
                  : ("readonly" as const);
          const options =
            mode === "select"
              ? (c.options || [])
                  .map((o) => String(o || "").trim())
                  .filter(Boolean)
              : undefined;
          return {
            id: c.id,
            label: c.label.trim(),
            mode,
            required: Boolean(c.required),
            sample: String(c.sample || "").trim(),
            ...cleanColumnHelpFields(c),
            options:
              mode === "select"
                ? options?.length
                  ? options
                  : ["选项1", "选项2"]
                : undefined,
          };
        }),
      toolbarActions:
        l.toolbarActions == null
          ? ["新增"]
          : l.toolbarActions.map((a) => a.trim()).filter(Boolean),
      rowActions:
        l.rowActions == null
          ? ["编辑", "删除"]
          : l.rowActions.map((a) => a.trim()).filter(Boolean),
    }))
    .filter((l) => l.columns.length > 0);
}

function ActionNameListEditor({
  label,
  actions,
  busy,
  addLabel,
  onChange,
}: {
  label: string;
  actions: string[];
  busy?: boolean;
  addLabel: string;
  onChange: (actions: string[]) => void;
}) {
  const list = actions.length ? actions : [""];
  return (
    <>
      <div className="scope-builder-subhead">
        <span>{label}</span>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={() => onChange([...list, ""])}
        >
          {addLabel}
        </button>
      </div>
      {list.map((name, idx) => (
        <div className="scope-builder-row" key={`${label}-${idx}`}>
          <input
            type="text"
            value={name}
            disabled={busy}
            placeholder="操作名"
            onChange={(e) => {
              const next = [...list];
              next[idx] = e.target.value;
              onChange(next);
            }}
          />
          <button
            type="button"
            className="btn btn-ghost scope-builder-icon-btn"
            title="删除"
            aria-label="删除"
            disabled={busy}
            onClick={() => onChange(list.filter((_, i) => i !== idx))}
          >
            <IconTrash />
          </button>
        </div>
      ))}
    </>
  );
}

function detailHasContent(block: Extract<BuilderBlock, { type: "detail" }>) {
  if (block.useSections) {
    return (block.sections || []).some(
      (s) =>
        s.title.trim() &&
        (s.fields.some((f) => f.label.trim()) ||
          (s.lists || []).some((l) =>
            l.columns.some((c) => c.label.trim()),
          )),
    );
  }
  return (
    block.fields.some((f) => f.label.trim()) ||
    (block.lists || []).some((l) => l.columns.some((c) => c.label.trim()))
  );
}

function IconTrash() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M6 2h4M3.5 4h9M5 4v8.5a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V4M6.5 6.5v4.5M9.5 6.5v4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconGrip() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <circle cx="5.5" cy="4" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="4" r="1.1" fill="currentColor" />
      <circle cx="5.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="5.5" cy="12" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="12" r="1.1" fill="currentColor" />
    </svg>
  );
}

/** 拖拽排序行：左侧手柄拖动，输入框仍可正常编辑 */
function SortableRow({
  list,
  index,
  busy,
  dragging,
  overIndex,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  className,
  children,
}: {
  list: SortListKind;
  index: number;
  busy?: boolean;
  dragging: { list: SortListKind; from: number } | null;
  overIndex: number | null;
  onDragStart: (list: SortListKind, index: number) => void;
  onDragOver: (list: SortListKind, index: number) => void;
  onDrop: (list: SortListKind, index: number) => void;
  onDragEnd: () => void;
  className?: string;
  children: ReactNode;
}) {
  const isDragging =
    dragging?.list === list && dragging.from === index;
  const isOver =
    dragging?.list === list &&
    overIndex === index &&
    dragging.from !== index;
  return (
    <div
      className={
        "scope-builder-row scope-builder-row-sortable" +
        (className ? ` ${className}` : "") +
        (isDragging ? " is-dragging" : "") +
        (isOver ? " is-drag-over" : "")
      }
      onDragOver={(e) => {
        if (busy || !dragging || dragging.list !== list) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onDragOver(list, index);
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (busy) return;
        onDrop(list, index);
      }}
    >
      <button
        type="button"
        className="btn btn-ghost scope-builder-drag-handle"
        title="拖拽排序"
        aria-label="拖拽排序"
        disabled={busy}
        draggable={!busy}
        onDragStart={(e) => {
          if (busy) {
            e.preventDefault();
            return;
          }
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", `${list}:${index}`);
          onDragStart(list, index);
        }}
        onDragEnd={onDragEnd}
      >
        <IconGrip />
      </button>
      {children}
    </div>
  );
}

function DetailListsEditor({
  lists,
  busy,
  dragging,
  overIndex,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onChange,
}: {
  lists: BuilderDetailEmbeddedList[];
  busy?: boolean;
  dragging: { list: SortListKind; from: number } | null;
  overIndex: number | null;
  onDragStart: (list: SortListKind, index: number) => void;
  onDragOver: (list: SortListKind, index: number) => void;
  onDrop: (list: SortListKind, index: number) => void;
  onDragEnd: () => void;
  onChange: (lists: BuilderDetailEmbeddedList[]) => void;
}) {
  return (
    <>
      <div className="scope-builder-subhead">
        <span>列表信息（顶部操作 / 行内操作可配置）</span>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={() => onChange([...lists, emptyDetailList()])}
        >
          + 添加列表
        </button>
      </div>
      {lists.map((list, listIdx) => {
        const colList = `detailListCol:${list.id}`;
        const toolbarActions = list.toolbarActions ?? ["新增"];
        const rowActions = list.rowActions ?? ["编辑", "删除"];
        return (
          <div className="scope-detail-list-card" key={list.id}>
            <div className="scope-builder-row scope-detail-section-head">
              <input
                type="text"
                value={list.title}
                disabled={busy}
                placeholder="列表名称（可空）"
                onChange={(e) => {
                  const next = lists.map((l, i) =>
                    i === listIdx ? { ...l, title: e.target.value } : l,
                  );
                  onChange(next);
                }}
              />
              <button
                type="button"
                className="btn btn-ghost scope-builder-icon-btn"
                title="删除列表"
                aria-label="删除列表"
                disabled={busy}
                onClick={() =>
                  onChange(lists.filter((_, i) => i !== listIdx))
                }
              >
                <IconTrash />
              </button>
            </div>
            <ActionNameListEditor
              label="顶部操作（如：新增）"
              actions={toolbarActions}
              busy={busy}
              addLabel="+ 添加顶部操作"
              onChange={(toolbarActions) => {
                const next = lists.map((l, i) =>
                  i === listIdx ? { ...l, toolbarActions } : l,
                );
                onChange(next);
              }}
            />
            <ActionNameListEditor
              label="行内操作（如：编辑、删除）"
              actions={rowActions}
              busy={busy}
              addLabel="+ 添加行内操作"
              onChange={(rowActions) => {
                const next = lists.map((l, i) =>
                  i === listIdx ? { ...l, rowActions } : l,
                );
                onChange(next);
              }}
            />
            <div className="scope-builder-subhead">
              <span>列表列</span>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => {
                  const next = lists.map((l, i) =>
                    i === listIdx
                      ? {
                          ...l,
                          columns: [
                            ...l.columns,
                            {
                              id: `c-${Math.random().toString(36).slice(2, 7)}`,
                              label: "新列",
                              mode: "readonly" as const,
                              sample: "",
                            },
                          ],
                        }
                      : l,
                  );
                  onChange(next);
                }}
              >
                + 添加列
              </button>
            </div>
            {list.columns.map((col, colIdx) => (
              <div key={col.id} className="scope-detail-list-col-block">
                <SortableRow
                  list={colList}
                  index={colIdx}
                  busy={busy}
                  dragging={dragging}
                  overIndex={dragging?.list === colList ? overIndex : null}
                  onDragStart={onDragStart}
                  onDragOver={onDragOver}
                  onDrop={onDrop}
                  onDragEnd={onDragEnd}
                >
                  <input
                    type="text"
                    value={col.label}
                    disabled={busy}
                    placeholder="列名"
                    onChange={(e) => {
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) =>
                            ci === colIdx
                              ? { ...c, label: e.target.value }
                              : c,
                          ),
                        };
                      });
                      onChange(next);
                    }}
                  />
                  <input
                    type="text"
                    value={col.sample || ""}
                    disabled={busy || col.mode === "pick"}
                    placeholder={col.mode === "pick" ? "—" : "示例值"}
                    title={
                      col.mode === "pick"
                        ? "选择类型固定显示蓝色「选择」"
                        : "原型预览示例"
                    }
                    onChange={(e) => {
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) =>
                            ci === colIdx
                              ? { ...c, sample: e.target.value }
                              : c,
                          ),
                        };
                      });
                      onChange(next);
                    }}
                  />
                  <select
                    value={
                      col.mode === "input"
                        ? "input"
                        : col.mode === "select"
                          ? "select"
                          : col.mode === "pick"
                            ? "pick"
                            : "readonly"
                    }
                    disabled={busy}
                    title="列类型"
                    aria-label="列类型"
                    onChange={(e) => {
                      const v = e.target.value;
                      const mode =
                        v === "input"
                          ? ("input" as const)
                          : v === "select"
                            ? ("select" as const)
                            : v === "pick"
                              ? ("pick" as const)
                              : ("readonly" as const);
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) => {
                            if (ci !== colIdx) return c;
                            if (mode === "select") {
                              return {
                                ...c,
                                mode,
                                options:
                                  c.options?.length
                                    ? c.options
                                    : ["选项1", "选项2"],
                              };
                            }
                            return {
                              ...c,
                              mode,
                              options: undefined,
                            };
                          }),
                        };
                      });
                      onChange(next);
                    }}
                  >
                    <option value="input">可输入</option>
                    <option value="select">下拉</option>
                    <option value="pick">选择</option>
                    <option value="readonly">不可输入</option>
                  </select>
                  <FieldRequiredSelect
                    required={col.required}
                    busy={busy}
                    onChange={(required) => {
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) =>
                            ci === colIdx ? { ...c, required } : c,
                          ),
                        };
                      });
                      onChange(next);
                    }}
                  />
                  <FieldColumnHelpTip
                    helpTip={col.helpTip}
                    helpText={col.helpText}
                    busy={busy}
                    compact
                    onChange={(help) => {
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) =>
                            ci === colIdx ? { ...c, ...help } : c,
                          ),
                        };
                      });
                      onChange(next);
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost scope-builder-icon-btn"
                    title="删除列"
                    aria-label="删除列"
                    disabled={busy || list.columns.length <= 1}
                    onClick={() => {
                      const next = lists.map((l, i) =>
                        i === listIdx
                          ? {
                              ...l,
                              columns: l.columns.filter(
                                (_, ci) => ci !== colIdx,
                              ),
                            }
                          : l,
                      );
                      onChange(next);
                    }}
                  >
                    <IconTrash />
                  </button>
                </SortableRow>
                {col.helpTip ? (
                  <input
                    type="text"
                    className="scope-field-help-tip-text scope-field-help-tip-text--below"
                    value={col.helpText || ""}
                    disabled={busy}
                    placeholder="鼠标悬浮问号时显示的说明（必填）"
                    title="原型里鼠标悬浮问号会展示这段文字"
                    aria-label="问号提示文字"
                    onChange={(e) => {
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) =>
                            ci === colIdx
                              ? { ...c, helpTip: true, helpText: e.target.value }
                              : c,
                          ),
                        };
                      });
                      onChange(next);
                    }}
                  />
                ) : null}
                {col.mode === "select" ? (
                  <FieldSelectOptions
                    options={col.options || []}
                    busy={busy}
                    onChange={(options) => {
                      const next = lists.map((l, i) => {
                        if (i !== listIdx) return l;
                        return {
                          ...l,
                          columns: l.columns.map((c, ci) =>
                            ci === colIdx ? { ...c, options } : c,
                          ),
                        };
                      });
                      onChange(next);
                    }}
                  />
                ) : null}
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

/** 组件配置弹窗：确认后回显到原型 */
export function ScopeBlockConfigDialog({
  open,
  type,
  initial,
  actionOptions = [],
  parentMenuOptions = [],
  platform = "web",
  seedTitle,
  requireActionBind,
  busy,
  confirmLabel,
  onClose,
  onConfirm,
}: Props) {
  const [block, setBlock] = useState<BuilderBlock | null>(null);
  const [dragging, setDragging] = useState<{
    list: SortListKind;
    from: number;
  } | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const isMobile = platform === "mobile";

  useEffect(() => {
    if (!open || !type) {
      setBlock(null);
      setDragging(null);
      setOverIndex(null);
      return;
    }
    if (initial && initial.type === type) {
      const cloned = JSON.parse(JSON.stringify(initial)) as BuilderBlock;
      if (cloned.type === "menu" && platform === "mobile") {
        cloned.menuLevel = "1";
        cloned.parentMenuId = null;
      }
      setBlock(cloned);
    } else {
      const created = createDefaultBlock(type);
      if (
        created.type === "modal" &&
        requireActionBind &&
        actionOptions.length === 1
      ) {
        created.bindActionKey = actionOptions[0].key;
      }
      if (created.type === "menu") {
        created.menuLevel = "1";
        created.parentMenuId = null;
      }
      if (created.type === "pageTitle" && seedTitle?.trim()) {
        created.title = seedTitle.trim();
      }
      setBlock(created);
    }
    // 仅在打开/切换组件时灌入，避免父组件重渲染冲掉编辑中的表单
    // 用字段/列数量参与依赖：系统组件生成后 HTML 回填完成时能刷新空壳
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    open,
    type,
    initial?.id,
    initial && "fields" in initial ? initial.fields?.length : 0,
    initial && "columns" in initial ? initial.columns?.length : 0,
    initial && "title" in initial ? initial.title : "",
  ]);

  // 打开后才出现可选项时，补一次默认选中（草稿从 HTML 回填的竞态）
  useEffect(() => {
    if (!open || !block) return;
    if (
      (block.type === "modal" || block.type === "detail") &&
      requireActionBind &&
      !block.bindActionKey &&
      !(block.type === "detail" && Array.isArray(block.bindActionKeys))
    ) {
      if (actionOptions.length === 1) {
        setBlock({ ...block, bindActionKey: actionOptions[0].key });
      }
    }
    if (
      !isMobile &&
      block.type === "menu" &&
      block.menuLevel === "2" &&
      !block.parentMenuId &&
      parentMenuOptions.length === 1
    ) {
      setBlock({ ...block, parentMenuId: parentMenuOptions[0].id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, actionOptions, parentMenuOptions, requireActionBind, isMobile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function beginDrag(list: SortListKind, index: number) {
    setDragging({ list, from: index });
    setOverIndex(index);
  }

  function hoverDrag(_list: SortListKind, index: number) {
    setOverIndex(index);
  }

  function endDrag() {
    setDragging(null);
    setOverIndex(null);
  }

  function dropDrag(list: SortListKind, to: number) {
    if (!dragging || dragging.list !== list) {
      endDrag();
      return;
    }
    const from = dragging.from;
    setBlock((prev) => {
      if (!prev) return prev;
      if (list === "queryFields" && prev.type === "query") {
        return { ...prev, fields: moveItem(prev.fields, from, to) };
      }
      if (list === "tableColumns" && prev.type === "table") {
        return { ...prev, columns: moveItem(prev.columns, from, to) };
      }
      if (list === "detailFields" && prev.type === "detail") {
        return { ...prev, fields: moveItem(prev.fields, from, to) };
      }
      if (list === "detailSections" && prev.type === "detail") {
        return {
          ...prev,
          sections: moveItem(prev.sections || [], from, to),
        };
      }
      if (
        typeof list === "string" &&
        list.startsWith("detailSec:") &&
        prev.type === "detail"
      ) {
        const secId = list.slice("detailSec:".length);
        return {
          ...prev,
          sections: (prev.sections || []).map((s) =>
            s.id === secId
              ? { ...s, fields: moveItem(s.fields, from, to) }
              : s,
          ),
        };
      }
      if (
        typeof list === "string" &&
        list.startsWith("detailListCol:") &&
        prev.type === "detail"
      ) {
        const listId = list.slice("detailListCol:".length);
        const moveInLists = (lists: BuilderDetailEmbeddedList[]) =>
          lists.map((l) =>
            l.id === listId
              ? { ...l, columns: moveItem(l.columns, from, to) }
              : l,
          );
        // 分块时界面读的是 sections[].lists；lists 是扁平备份，两处都要改
        return {
          ...prev,
          lists: moveInLists(prev.lists || []),
          sections: (prev.sections || []).map((s) =>
            (s.lists || []).some((l) => l.id === listId)
              ? { ...s, lists: moveInLists(s.lists || []) }
              : s,
          ),
        };
      }
      return prev;
    });
    endDrag();
  }

  if (!open || !type || !block) return null;

  const label = TYPE_LABEL[type];
  const modalNeedsBind =
    (block.type === "modal" || block.type === "detail") &&
    Boolean(requireActionBind);
  const bindOk =
    !modalNeedsBind ||
    Boolean(
      (block.type === "modal" || block.type === "detail") &&
        (block.type === "detail"
          ? detailActionKeys(block).length > 0 && detailActionKeys(block).every(key => actionOptions.some(o => o.key === key))
          : block.bindActionKey && actionOptions.some((o) => o.key === block.bindActionKey)),
    );
  const formFieldsOk =
    (block.type !== "modal" ||
      block.modalVariant !== "form" ||
      block.fields.some((f) => f.label.trim())) &&
    (block.type !== "detail" || detailHasContent(block));
  const menuParentOk =
    isMobile ||
    block.type !== "menu" ||
    block.menuLevel !== "2" ||
    Boolean(
      block.parentMenuId &&
        parentMenuOptions.some((o) => o.id === block.parentMenuId),
    );
  const titleOk =
    block.type === "query" ||
    block.type === "table" ||
    Boolean(block.title.trim());
  const helpTipOk =
    (block.type !== "table" || columnsHelpTipReady(block.columns)) &&
    (block.type !== "detail" ||
      ((block.lists || []).every((l) => columnsHelpTipReady(l.columns)) &&
        (block.sections || []).every((s) =>
          (s.lists || []).every((l) => columnsHelpTipReady(l.columns)),
        )));
  const canSubmit =
    !busy && titleOk && bindOk && formFieldsOk && menuParentOk && helpTipOk;

  return (
    <div
      className="share-dialog-backdrop"
      role="presentation"
    >
      <div
        className="share-dialog panel scope-block-config-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scope-block-config-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="scope-block-config-title">
            {initial ? "编辑" : "设置"}
            {label}
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>
        <p className="meta share-dialog-desc">
          {modalNeedsBind
            ? "需绑定操作项（单独操作、列表行操作，或快捷链接页里的卡片列表操作），点该操作时打开本弹窗/表单。"
            : block.type === "detail"
              ? "交互类型选「弹窗」则弹层内放表单；选「整页」则新开一页放表单。开启分块后可拖拽左侧手柄调整块顺序。"
              : block.type === "menu"
              ? isMobile
                ? "菜单显示在底部导航栏（小程序底栏），无一级/二级。"
                : "菜单显示在左侧栏。可设一级或二级；二级需挂到已有的一级菜单下。"
              : block.type === "back"
                ? "返回图标会显示在小程序顶栏左侧。"
                : block.type === "pageTitle"
                  ? "修改后会显示在小程序顶栏中间。不影响左侧影响范围名称。"
                  : block.type === "shortcut"
                    ? "白底圆角卡片：可设一行几个入口。图标用默认样式，不用单独配置。入口可填「链接页面」名称，确认后会自动新建对应页面。"
                    : block.type === "cardList"
                      ? "业务列表卡片：配置字段行、底部时间与操作按钮，适合出库单等单据列表。"
                    : initial
                    ? "保存后会立刻更新左侧原型。"
                    : "确认后会直接显示在左侧原型里。"}
        </p>
        <div className="share-dialog-body scope-block-config-body">
          {block.type === "action" ||
          block.type === "modal" ||
          block.type === "detail" ||
          block.type === "menu" ||
          block.type === "back" ||
          block.type === "pageTitle" ||
          block.type === "shortcut" ||
          block.type === "cardList" ? (
            <label className="scope-binding-field">
              <span>
                {block.type === "action"
                  ? "按钮文案"
                  : block.type === "menu"
                    ? "菜单名称"
                    : block.type === "back"
                      ? "名称"
                      : block.type === "pageTitle"
                        ? "页面标题"
                        : block.type === "shortcut"
                          ? "卡片标题"
                        : block.type === "cardList"
                          ? "组件名称"
                        : block.type === "detail"
                          ? "表单标题"
                          : "标题"}
              </span>
              <input
                type="text"
                value={block.title}
                disabled={busy}
                onChange={(e) => setBlock({ ...block, title: e.target.value })}
                autoFocus
              />
            </label>
          ) : null}

          {block.type === "menu" && !isMobile ? (
            <>
              <label className="scope-binding-field">
                <span>菜单类型</span>
                <select
                  value={block.menuLevel}
                  disabled={busy}
                  onChange={(e) => {
                    const menuLevel = e.target.value === "2" ? "2" : "1";
                    setBlock({
                      ...block,
                      menuLevel,
                      parentMenuId:
                        menuLevel === "1"
                          ? null
                          : block.parentMenuId ||
                            (parentMenuOptions.length === 1
                              ? parentMenuOptions[0].id
                              : null),
                    });
                  }}
                >
                  <option value="1">一级菜单</option>
                  <option value="2">二级菜单</option>
                </select>
              </label>
              {block.menuLevel === "2" ? (
                <label className="scope-binding-field">
                  <span>所属一级菜单</span>
                  <select
                    value={block.parentMenuId || ""}
                    disabled={busy || !parentMenuOptions.length}
                    onChange={(e) =>
                      setBlock({
                        ...block,
                        parentMenuId: e.target.value || null,
                      })
                    }
                  >
                    <option value="">
                      {parentMenuOptions.length
                        ? "请选择一级菜单"
                        : "请先添加一级菜单"}
                    </option>
                    {parentMenuOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </>
          ) : null}

          {block.type === "action" ? (
            <label className="scope-binding-field">
              <span>按钮样式</span>
              <select
                value={block.style}
                disabled={busy}
                onChange={(e) =>
                  setBlock({
                    ...block,
                    style:
                      e.target.value === "default" ? "default" : "primary",
                  })
                }
              >
                <option value="primary">主按钮</option>
                <option value="default">次按钮</option>
              </select>
            </label>
          ) : null}

          {block.type === "shortcut" ? (
            <>
              <label className="scope-binding-field">
                <span>一行几个</span>
                <select
                  value={block.itemsPerRow || 3}
                  disabled={busy}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    const itemsPerRow: 2 | 3 | 4 =
                      n === 2 || n === 4 ? n : 3;
                    setBlock({ ...block, itemsPerRow });
                  }}
                >
                  <option value={2}>2 个</option>
                  <option value={3}>3 个</option>
                  <option value={4}>4 个</option>
                </select>
              </label>
              <div className="scope-builder-subhead">
                <span>快捷入口</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy || block.items.length >= 12}
                  onClick={() => {
                    const next: BuilderShortcutItem = {
                      id: `si-${Math.random().toString(36).slice(2, 7)}`,
                      label: "新入口",
                      badge: "",
                      icon: "default",
                      linkPageTitle: "",
                      linkSurfaceId: null,
                    };
                    setBlock({ ...block, items: [...block.items, next] });
                  }}
                >
                  + 添加
                </button>
              </div>
              {block.items.map((it, idx) => (
                <div key={it.id} className="scope-builder-row scope-shortcut-item-row">
                  <label className="scope-binding-field">
                    <span>名称</span>
                    <input
                      type="text"
                      value={it.label}
                      disabled={busy}
                      onChange={(e) => {
                        const items = block.items.map((row, i) =>
                          i === idx ? { ...row, label: e.target.value } : row,
                        );
                        setBlock({ ...block, items });
                      }}
                    />
                  </label>
                  <label className="scope-binding-field">
                    <span>角标</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="空=不显示"
                      value={it.badge || ""}
                      disabled={busy}
                      onChange={(e) => {
                        const items = block.items.map((row, i) =>
                          i === idx ? { ...row, badge: e.target.value } : row,
                        );
                        setBlock({ ...block, items });
                      }}
                    />
                  </label>
                  <label className="scope-binding-field">
                    <span>链接页面</span>
                    <input
                      type="text"
                      placeholder="填名称后确认会新建页面"
                      value={it.linkPageTitle || ""}
                      disabled={busy}
                      onChange={(e) => {
                        const items = block.items.map((row, i) =>
                          i === idx
                            ? { ...row, linkPageTitle: e.target.value }
                            : row,
                        );
                        setBlock({ ...block, items });
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy || block.items.length <= 1}
                    onClick={() =>
                      setBlock({
                        ...block,
                        items: block.items.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    删除
                  </button>
                </div>
              ))}
            </>
          ) : null}

          {block.type === "cardList" ? (
            <>
              <label className="scope-binding-field">
                <span>底部时间示例</span>
                <input
                  type="text"
                  value={block.timeSample}
                  disabled={busy}
                  onChange={(e) =>
                    setBlock({ ...block, timeSample: e.target.value })
                  }
                />
              </label>
              <label className="scope-binding-field">
                <span>时间前蓝点</span>
                <select
                  value={block.showTimeDot ? "1" : "0"}
                  disabled={busy}
                  onChange={(e) =>
                    setBlock({
                      ...block,
                      showTimeDot: e.target.value === "1",
                    })
                  }
                >
                  <option value="1">显示</option>
                  <option value="0">不显示</option>
                </select>
              </label>
              <label className="scope-binding-field">
                <span>预览卡片数</span>
                <select
                  value={String(block.previewCount || 2)}
                  disabled={busy}
                  onChange={(e) =>
                    setBlock({
                      ...block,
                      previewCount: Math.min(
                        5,
                        Math.max(1, Number(e.target.value) || 2),
                      ),
                    })
                  }
                >
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
              </label>
              <div className="scope-builder-subhead">
                <span>字段行</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy || block.fields.length >= 12}
                  onClick={() => {
                    const next: BuilderCardListField = {
                      id: `cf-${Math.random().toString(36).slice(2, 7)}`,
                      label: "新字段",
                      sample: "",
                      highlight: false,
                    };
                    setBlock({ ...block, fields: [...block.fields, next] });
                  }}
                >
                  + 添加
                </button>
              </div>
              {block.fields.map((f, idx) => (
                <div key={f.id} className="scope-builder-row">
                  <label className="scope-binding-field">
                    <span>标签</span>
                    <input
                      type="text"
                      value={f.label}
                      disabled={busy}
                      onChange={(e) => {
                        const fields = block.fields.map((row, i) =>
                          i === idx ? { ...row, label: e.target.value } : row,
                        );
                        setBlock({ ...block, fields });
                      }}
                    />
                  </label>
                  <label className="scope-binding-field">
                    <span>示例值</span>
                    <input
                      type="text"
                      value={f.sample || ""}
                      disabled={busy}
                      onChange={(e) => {
                        const fields = block.fields.map((row, i) =>
                          i === idx ? { ...row, sample: e.target.value } : row,
                        );
                        setBlock({ ...block, fields });
                      }}
                    />
                  </label>
                  <label className="scope-binding-field">
                    <span>高亮</span>
                    <select
                      value={f.highlight ? "1" : "0"}
                      disabled={busy}
                      onChange={(e) => {
                        const fields = block.fields.map((row, i) =>
                          i === idx
                            ? { ...row, highlight: e.target.value === "1" }
                            : row,
                        );
                        setBlock({ ...block, fields });
                      }}
                    >
                      <option value="0">否</option>
                      <option value="1">是（蓝字）</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy || block.fields.length <= 1}
                    onClick={() =>
                      setBlock({
                        ...block,
                        fields: block.fields.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    删除
                  </button>
                </div>
              ))}
              <div className="scope-builder-subhead">
                <span>底部操作按钮</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy || block.actions.length >= 4}
                  onClick={() =>
                    setBlock({
                      ...block,
                      actions: [...block.actions, "新操作"],
                    })
                  }
                >
                  + 添加
                </button>
              </div>
              {block.actions.map((act, idx) => (
                <div key={`cl-act-${idx}`} className="scope-builder-row">
                  <input
                    type="text"
                    value={act}
                    disabled={busy}
                    onChange={(e) => {
                      const actions = block.actions.map((a, i) =>
                        i === idx ? e.target.value : a,
                      );
                      setBlock({ ...block, actions });
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() =>
                      setBlock({
                        ...block,
                        actions: block.actions.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    删除
                  </button>
                </div>
              ))}
            </>
          ) : null}

          {block.type === "query" ? (
            <>
              <div className="scope-builder-subhead">
                <span>查询项（拖拽左侧手柄排序）</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() =>
                    setBlock({
                      ...block,
                      fields: [
                        ...block.fields,
                        {
                          id: `f-${Math.random().toString(36).slice(2, 7)}`,
                          label: "新字段",
                          control: "input",
                        },
                      ],
                    })
                  }
                >
                  + 添加
                </button>
              </div>
              {block.fields.map((f, idx) => (
                <div className="scope-field-stack" key={f.id}>
                  <SortableRow
                    list="queryFields"
                    index={idx}
                    busy={busy}
                    dragging={dragging}
                    overIndex={
                      dragging?.list === "queryFields" ? overIndex : null
                    }
                    onDragStart={beginDrag}
                    onDragOver={hoverDrag}
                    onDrop={dropDrag}
                    onDragEnd={endDrag}
                  >
                    <input
                      type="text"
                      value={f.label}
                      disabled={busy}
                      onChange={(e) => {
                        const fields = block.fields.map((x, i) =>
                          i === idx ? { ...x, label: e.target.value } : x,
                        );
                        setBlock({ ...block, fields });
                      }}
                    />
                    <select
                      value={f.control}
                      disabled={busy}
                      onChange={(e) => {
                        const control = e.target.value as BuilderFieldControl;
                        const fields = block.fields.map((x, i) =>
                          i === idx ? applyFieldControl(x, control) : x,
                        );
                        setBlock({ ...block, fields });
                      }}
                    >
                      <option value="input">输入框</option>
                      <option value="select">下拉</option>
                      <option value="radio">单选</option>
                      <option value="date">日期</option>
                      <option value="daterange">时间区间</option>
                    </select>
                    {isMobile ? (
                      <FieldRequiredSelect
                        required={f.required}
                        busy={busy}
                        onChange={(required) => {
                          const fields = block.fields.map((x, i) =>
                            i === idx ? { ...x, required } : x,
                          );
                          setBlock({ ...block, fields });
                        }}
                      />
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-ghost scope-builder-icon-btn"
                      title="删除"
                      aria-label="删除"
                      disabled={busy}
                      onClick={() =>
                        setBlock({
                          ...block,
                          fields: block.fields.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <IconTrash />
                    </button>
                  </SortableRow>
                  {f.control === "select" || f.control === "radio" ? (
                    <FieldSelectOptions
                      options={f.options || []}
                      busy={busy}
                      onChange={(options) => {
                        const fields = block.fields.map((x, i) =>
                          i === idx ? { ...x, options } : x,
                        );
                        setBlock({ ...block, fields });
                      }}
                    />
                  ) : null}
                  {f.control === "daterange" ? (
                    <FieldSelectOptions
                      label="时间类型选项（左侧下拉）"
                      addLabel="+ 添加类型"
                      options={
                        f.options?.length
                          ? f.options
                          : [...DEFAULT_DATERANGE_TYPE_OPTIONS]
                      }
                      busy={busy}
                      onChange={(options) => {
                        const fields = block.fields.map((x, i) =>
                          i === idx ? { ...x, options } : x,
                        );
                        setBlock({ ...block, fields });
                      }}
                    />
                  ) : null}
                </div>
              ))}
            </>
          ) : null}

          {block.type === "table" ? (
            <>
              <label className="scope-builder-check-row">
                <input
                  type="checkbox"
                  checked={Boolean(block.showSelectColumn)}
                  disabled={busy}
                  onChange={(e) =>
                    setBlock({
                      ...block,
                      showSelectColumn: e.target.checked,
                    })
                  }
                />
                <span>显示选择列（左侧多选框）</span>
              </label>
              <div className="scope-builder-subhead">
                <span>列（拖拽左侧手柄排序）</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() =>
                    setBlock({
                      ...block,
                      columns: [
                        ...block.columns,
                        {
                          id: `c-${Math.random().toString(36).slice(2, 7)}`,
                          label: "新列",
                          sample: "",
                        },
                      ],
                    })
                  }
                >
                  + 添加列
                </button>
              </div>
              {block.columns.map((c, idx) => (
                <div key={c.id} className="scope-detail-list-col-block">
                  <SortableRow
                    list="tableColumns"
                    index={idx}
                    busy={busy}
                    dragging={dragging}
                    overIndex={
                      dragging?.list === "tableColumns" ? overIndex : null
                    }
                    onDragStart={beginDrag}
                    onDragOver={hoverDrag}
                    onDrop={dropDrag}
                    onDragEnd={endDrag}
                  >
                    <input
                      type="text"
                      value={c.label}
                      disabled={busy}
                      placeholder="列名"
                      onChange={(e) => {
                        const columns = block.columns.map((x, i) =>
                          i === idx ? { ...x, label: e.target.value } : x,
                        );
                        setBlock({ ...block, columns });
                      }}
                    />
                    <input
                      type="text"
                      value={c.sample || ""}
                      disabled={busy}
                      placeholder="示例值"
                      title="原型预览示例"
                      onChange={(e) => {
                        const columns = block.columns.map((x, i) =>
                          i === idx ? { ...x, sample: e.target.value } : x,
                        );
                        setBlock({ ...block, columns });
                      }}
                    />
                    <FieldRequiredSelect
                      required={c.required}
                      busy={busy}
                      onChange={(required) => {
                        const columns = block.columns.map((x, i) =>
                          i === idx ? { ...x, required } : x,
                        );
                        setBlock({ ...block, columns });
                      }}
                    />
                    <FieldColumnHelpTip
                      helpTip={c.helpTip}
                      helpText={c.helpText}
                      busy={busy}
                      compact
                      onChange={(help) => {
                        const columns = block.columns.map((x, i) =>
                          i === idx ? { ...x, ...help } : x,
                        );
                        setBlock({ ...block, columns });
                      }}
                    />
                    <div className="scope-builder-row-tools">
                      <button
                        type="button"
                        className="btn btn-ghost scope-builder-icon-btn"
                        title="删除"
                        aria-label="删除"
                        disabled={busy}
                        onClick={() =>
                          setBlock({
                            ...block,
                            columns: block.columns.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </SortableRow>
                  {c.helpTip ? (
                    <input
                      type="text"
                      className="scope-field-help-tip-text scope-field-help-tip-text--below"
                      value={c.helpText || ""}
                      disabled={busy}
                      placeholder="鼠标悬浮问号时显示的说明（必填）"
                      title="原型里鼠标悬浮问号会展示这段文字"
                      aria-label="问号提示文字"
                      onChange={(e) => {
                        const columns = block.columns.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                helpTip: true,
                                helpText: e.target.value,
                              }
                            : x,
                        );
                        setBlock({ ...block, columns });
                      }}
                    />
                  ) : null}
                </div>
              ))}
              <div className="scope-builder-subhead">
                <span>操作按钮</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() =>
                    setBlock({
                      ...block,
                      actions: [...block.actions, "新操作"],
                    })
                  }
                >
                  + 添加操作
                </button>
              </div>
              {block.actions.length === 0 ? (
                <p className="meta">暂无操作按钮，可点「+ 添加操作」</p>
              ) : null}
              {block.actions.map((name, idx) => (
                <div key={`act-${idx}`} className="scope-builder-row">
                  <input
                    type="text"
                    value={name}
                    disabled={busy}
                    placeholder="操作名称，如：详情"
                    onChange={(e) => {
                      const oldName = block.actions[idx];
                      const newName = e.target.value;
                      const actions = block.actions.map((a, i) =>
                        i === idx ? newName : a,
                      );
                      const actionModals = {
                        ...(block.actionModals || {}),
                      };
                      if (
                        oldName &&
                        oldName !== newName &&
                        actionModals[oldName]
                      ) {
                        actionModals[newName] = actionModals[oldName];
                        delete actionModals[oldName];
                      }
                      setBlock({ ...block, actions, actionModals });
                    }}
                  />
                  <div className="scope-builder-row-tools">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      title="上移"
                      disabled={busy || idx === 0}
                      onClick={() =>
                        setBlock({
                          ...block,
                          actions: moveItem(block.actions, idx, idx - 1),
                        })
                      }
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      title="下移"
                      disabled={busy || idx === block.actions.length - 1}
                      onClick={() =>
                        setBlock({
                          ...block,
                          actions: moveItem(block.actions, idx, idx + 1),
                        })
                      }
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost scope-builder-icon-btn"
                      title="删除"
                      aria-label="删除"
                      disabled={busy}
                      onClick={() => {
                        const removed = block.actions[idx];
                        const actions = block.actions.filter(
                          (_, i) => i !== idx,
                        );
                        const actionModals = {
                          ...(block.actionModals || {}),
                        };
                        if (removed) delete actionModals[removed];
                        setBlock({ ...block, actions, actionModals });
                      }}
                    >
                      <IconTrash />
                    </button>
                  </div>
                </div>
              ))}
            </>
          ) : null}

          {block.type === "modal" ? (
            <>
              <label className="scope-binding-field">
                <span>弹窗类型</span>
                <select
                  value={block.modalVariant}
                  disabled={busy}
                  onChange={(e) => {
                    const modalVariant =
                      e.target.value === "form" ? "form" : "tip";
                    setBlock({
                      ...block,
                      modalVariant,
                      title:
                        modalVariant === "form" && block.title === "确认弹窗"
                          ? "表单弹窗"
                          : modalVariant === "tip" && block.title === "表单弹窗"
                            ? "确认弹窗"
                            : block.title,
                      bodyText:
                        modalVariant === "form"
                          ? ""
                          : block.bodyText.trim()
                            ? block.bodyText
                            : "确认执行该操作吗？",
                    });
                  }}
                >
                  <option value="tip">提示弹窗</option>
                  <option value="form">表单弹窗</option>
                </select>
              </label>
              {modalNeedsBind ? (
                <label className="scope-binding-field">
                  <span>绑定操作项</span>
                  <select
                    value={block.bindActionKey || ""}
                    disabled={busy || !actionOptions.length}
                    onChange={(e) =>
                      setBlock({
                        ...block,
                        bindActionKey: e.target.value || null,
                      })
                    }
                  >
                    <option value="">
                      {actionOptions.length
                        ? "请选择操作项"
                        : "请先添加「操作项」、列表或卡片列表操作"}
                    </option>
                    {actionOptions.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {block.modalVariant !== "form" ? (
                <label className="scope-binding-field">
                  <span>提示正文</span>
                  <textarea
                    rows={3}
                    value={block.bodyText}
                    disabled={busy}
                    placeholder="请输入提示内容"
                    onChange={(e) =>
                      setBlock({ ...block, bodyText: e.target.value })
                    }
                  />
                </label>
              ) : null}
              {block.modalVariant === "form" ? (
                <>
                  <div className="scope-builder-subhead">
                    <span>表单字段</span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      onClick={() =>
                        setBlock({
                          ...block,
                          fields: [
                            ...block.fields,
                            {
                              id: `f-${Math.random().toString(36).slice(2, 7)}`,
                              label: "新字段",
                              control: "input",
                            },
                          ],
                        })
                      }
                    >
                      + 添加字段
                    </button>
                  </div>
                  {block.fields.map((f, idx) => (
                    <div className="scope-field-stack" key={f.id}>
                      <div className="scope-builder-row">
                        <input
                          type="text"
                          value={f.label}
                          disabled={busy}
                          placeholder="如：创建时间"
                          onChange={(e) => {
                            const fields = block.fields.map((x, i) =>
                              i === idx ? { ...x, label: e.target.value } : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        />
                        {f.control !== "attachment" ? (
                          <input
                            type="text"
                            value={f.sample || ""}
                            disabled={busy}
                            placeholder="示例值"
                            title="原型预览示例"
                            onChange={(e) => {
                              const fields = block.fields.map((x, i) =>
                                i === idx
                                  ? { ...x, sample: e.target.value }
                                  : x,
                              );
                              setBlock({ ...block, fields });
                            }}
                          />
                        ) : null}
                        <select
                          value={f.control}
                          disabled={busy}
                          onChange={(e) => {
                            const control = e.target
                              .value as BuilderFieldControl;
                            const fields = block.fields.map((x, i) =>
                              i === idx ? applyFieldControl(x, control) : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        >
                          <option value="input">输入框</option>
                          <option value="select">下拉</option>
                          <option value="radio">单选</option>
                          <option value="date">日期</option>
                          <option value="daterange">时间区间</option>
                          <option value="disabled">置灰</option>
                          <option value="attachment">附件</option>
                        </select>
                        <FieldRequiredSelect
                          required={f.required}
                          busy={busy}
                          onChange={(required) => {
                            const fields = block.fields.map((x, i) =>
                              i === idx ? { ...x, required } : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={busy}
                          onClick={() =>
                            setBlock({
                              ...block,
                              fields: block.fields.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          删
                        </button>
                      </div>
                      {f.control === "select" || f.control === "radio" ? (
                        <FieldSelectOptions
                          options={f.options || []}
                          busy={busy}
                          onChange={(options) => {
                            const fields = block.fields.map((x, i) =>
                              i === idx ? { ...x, options } : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        />
                      ) : null}
                    </div>
                  ))}
                </>
              ) : null}
              <label className="scope-binding-field">
                <span>主按钮</span>
                <input
                  type="text"
                  value={block.primaryBtn}
                  disabled={busy}
                  onChange={(e) =>
                    setBlock({ ...block, primaryBtn: e.target.value })
                  }
                />
              </label>
              <label className="scope-binding-field">
                <span>取消按钮</span>
                <input
                  type="text"
                  value={block.cancelBtn}
                  disabled={busy}
                  onChange={(e) =>
                    setBlock({ ...block, cancelBtn: e.target.value })
                  }
                />
              </label>
            </>
          ) : null}

          {block.type === "detail" ? (
            <>
              {modalNeedsBind ? (
                <fieldset className="scope-binding-field" disabled={busy}>
                  <legend>绑定操作项（可多选）</legend>
                  {!actionOptions.length ? <span>请先添加「操作项」、列表或卡片列表操作</span> : null}
                  {actionOptions.map(option => {
                    const keys = detailActionKeys(block);
                    return <label key={option.key} style={{display:'flex',alignItems:'center',gap:8}}>
                      <input type="checkbox" style={{width:16,height:16,flexShrink:0}} checked={keys.includes(option.key)} onChange={event=>{
                        const next = event.target.checked ? [...keys, option.key] : keys.filter(key=>key!==option.key);
                        setBlock({...block,bindActionKeys:next,bindActionKey:next[0] || null});
                      }} />{option.label}
                    </label>;
                  })}
                  <small>所选操作打开同一表单；取消勾选后解除该操作的绑定。</small>
                </fieldset>
              ) : null}
              <label className="scope-binding-field">
                <span>交互类型</span>
                <select
                  value={block.interactType === "page" ? "page" : "modal"}
                  disabled={busy}
                  onChange={(e) => {
                    const interactType =
                      e.target.value === "page" ? "page" : "modal";
                    setBlock({
                      ...block,
                      interactType,
                      // 整页参考图默认三列；切回弹窗保持原列数
                      fieldsPerRow:
                        interactType === "page" && block.fieldsPerRow === 2
                          ? 3
                          : block.fieldsPerRow,
                    });
                  }}
                >
                  <option value="modal">弹窗</option>
                  <option value="page">整页</option>
                </select>
              </label>
              <label className="scope-binding-field">
                <span>一行几个字段</span>
                <select
                  value={block.fieldsPerRow}
                  disabled={busy}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setBlock({
                      ...block,
                      fieldsPerRow: n === 1 || n === 3 ? n : 2,
                    });
                  }}
                >
                  <option value={1}>1 个</option>
                  <option value={2}>2 个</option>
                  <option value={3}>3 个</option>
                </select>
              </label>
              <label className="scope-binding-field">
                <span>是否分块</span>
                <select
                  value={block.useSections ? "1" : "0"}
                  disabled={busy}
                  onChange={(e) => {
                    const useSections = e.target.value === "1";
                    if (useSections) {
                      const sections =
                        block.sections && block.sections.length
                          ? block.sections
                          : [
                              {
                                id: newSectionId(),
                                title: "基本信息",
                                fields: block.fields.length
                                  ? block.fields
                                  : [emptyDetailField()],
                              },
                            ];
                      setBlock({ ...block, useSections: true, sections });
                    } else {
                      const flat =
                        block.fields.length > 0
                          ? block.fields
                          : (block.sections || []).flatMap((s) => s.fields);
                      setBlock({
                        ...block,
                        useSections: false,
                        fields: flat.length ? flat : [emptyDetailField()],
                      });
                    }
                  }}
                >
                  <option value="0">否</option>
                  <option value="1">是</option>
                </select>
              </label>

              {block.useSections ? (
                <>
                  <div className="scope-builder-subhead">
                    <span>
                      {isMobile
                        ? "信息块（拖拽排序；每块可配字段、列表与块操作）"
                        : "信息块（拖拽排序；每块可配字段与列表）"}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      onClick={() =>
                        setBlock({
                          ...block,
                          sections: [
                            ...(block.sections || []),
                            emptyDetailSection(`信息块${(block.sections || []).length + 1}`),
                          ],
                        })
                      }
                    >
                      + 添加块
                    </button>
                  </div>
                  {(block.sections || []).map((sec, secIdx) => {
                    const fieldList = `detailSec:${sec.id}`;
                    return (
                      <div
                        className="scope-detail-section-card"
                        key={sec.id}
                      >
                        <SortableRow
                          list="detailSections"
                          index={secIdx}
                          busy={busy}
                          className="scope-detail-section-head"
                          dragging={dragging}
                          overIndex={
                            dragging?.list === "detailSections"
                              ? overIndex
                              : null
                          }
                          onDragStart={beginDrag}
                          onDragOver={hoverDrag}
                          onDrop={dropDrag}
                          onDragEnd={endDrag}
                        >
                          <input
                            type="text"
                            value={sec.title}
                            disabled={busy}
                            placeholder="块名称，如：基本信息"
                            onChange={(e) => {
                              const sections = (block.sections || []).map(
                                (s, i) =>
                                  i === secIdx
                                    ? { ...s, title: e.target.value }
                                    : s,
                              );
                              setBlock({ ...block, sections });
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-ghost scope-builder-icon-btn"
                            title="删除此块"
                            aria-label="删除此块"
                            disabled={busy || (block.sections || []).length <= 1}
                            onClick={() =>
                              setBlock({
                                ...block,
                                sections: (block.sections || []).filter(
                                  (_, i) => i !== secIdx,
                                ),
                              })
                            }
                          >
                            <IconTrash />
                          </button>
                        </SortableRow>
                        <div className="scope-builder-subhead">
                          <span>块内字段</span>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={busy}
                            onClick={() => {
                              const sections = (block.sections || []).map(
                                (s, i) =>
                                  i === secIdx
                                    ? {
                                        ...s,
                                        fields: [
                                          ...s.fields,
                                          emptyDetailField(),
                                        ],
                                      }
                                    : s,
                              );
                              setBlock({ ...block, sections });
                            }}
                          >
                            + 添加字段
                          </button>
                        </div>
                        {sec.fields.map((f, idx) => (
                          <div className="scope-field-stack" key={f.id}>
                            <SortableRow
                              list={fieldList}
                              index={idx}
                              busy={busy}
                              dragging={dragging}
                              overIndex={
                                dragging?.list === fieldList ? overIndex : null
                              }
                              onDragStart={beginDrag}
                              onDragOver={hoverDrag}
                              onDrop={dropDrag}
                              onDragEnd={endDrag}
                            >
                              <input
                                type="text"
                                value={f.label}
                                disabled={busy}
                                placeholder="字段名"
                                onChange={(e) => {
                                  const sections = (block.sections || []).map(
                                    (s, i) => {
                                      if (i !== secIdx) return s;
                                      return {
                                        ...s,
                                        fields: s.fields.map((x, fi) =>
                                          fi === idx
                                            ? { ...x, label: e.target.value }
                                            : x,
                                        ),
                                      };
                                    },
                                  );
                                  setBlock({ ...block, sections });
                                }}
                              />
                              {f.control !== "attachment" ? (
                                <input
                                  type="text"
                                  value={f.sample || ""}
                                  disabled={busy}
                                  placeholder="示例值"
                                  title="原型预览示例"
                                  onChange={(e) => {
                                    const sections = (block.sections || []).map(
                                      (s, i) => {
                                        if (i !== secIdx) return s;
                                        return {
                                          ...s,
                                          fields: s.fields.map((x, fi) =>
                                            fi === idx
                                              ? { ...x, sample: e.target.value }
                                              : x,
                                          ),
                                        };
                                      },
                                    );
                                    setBlock({ ...block, sections });
                                  }}
                                />
                              ) : null}
                              <select
                                value={f.control}
                                disabled={busy}
                                onChange={(e) => {
                                  const control = e.target
                                    .value as BuilderFieldControl;
                                  const sections = (block.sections || []).map(
                                    (s, i) => {
                                      if (i !== secIdx) return s;
                                      return {
                                        ...s,
                                        fields: s.fields.map((x, fi) =>
                                          fi === idx
                                            ? applyFieldControl(x, control)
                                            : x,
                                        ),
                                      };
                                    },
                                  );
                                  setBlock({ ...block, sections });
                                }}
                              >
                                <option value="input">输入框</option>
                                <option value="select">下拉</option>
                                <option value="radio">单选</option>
                                <option value="date">日期</option>
                                <option value="daterange">时间区间</option>
                                <option value="disabled">置灰</option>
                                <option value="attachment">附件</option>
                              </select>
                              <FieldRequiredSelect
                                required={f.required}
                                busy={busy}
                                onChange={(required) => {
                                  const sections = (block.sections || []).map(
                                    (s, i) => {
                                      if (i !== secIdx) return s;
                                      return {
                                        ...s,
                                        fields: s.fields.map((x, fi) =>
                                          fi === idx
                                            ? { ...x, required }
                                            : x,
                                        ),
                                      };
                                    },
                                  );
                                  setBlock({ ...block, sections });
                                }}
                              />
                              <button
                                type="button"
                                className="btn btn-ghost scope-builder-icon-btn"
                                title="删除"
                                aria-label="删除"
                                disabled={busy}
                                onClick={() => {
                                  const sections = (block.sections || []).map(
                                    (s, i) =>
                                      i === secIdx
                                        ? {
                                            ...s,
                                            fields: s.fields.filter(
                                              (_, fi) => fi !== idx,
                                            ),
                                          }
                                        : s,
                                  );
                                  setBlock({ ...block, sections });
                                }}
                              >
                                <IconTrash />
                              </button>
                            </SortableRow>
                            {f.control === "select" || f.control === "radio" ? (
                              <FieldSelectOptions
                                options={f.options || []}
                                busy={busy}
                                onChange={(options) => {
                                  const sections = (block.sections || []).map(
                                    (s, i) => {
                                      if (i !== secIdx) return s;
                                      return {
                                        ...s,
                                        fields: s.fields.map((x, fi) =>
                                          fi === idx ? { ...x, options } : x,
                                        ),
                                      };
                                    },
                                  );
                                  setBlock({ ...block, sections });
                                }}
                              />
                            ) : null}
                          </div>
                        ))}
                        <DetailListsEditor
                          lists={sec.lists || []}
                          busy={busy}
                          dragging={dragging}
                          overIndex={overIndex}
                          onDragStart={beginDrag}
                          onDragOver={hoverDrag}
                          onDrop={dropDrag}
                          onDragEnd={endDrag}
                          onChange={(lists) => {
                            const sections = (block.sections || []).map(
                              (s, i) =>
                                i === secIdx ? { ...s, lists } : s,
                            );
                            setBlock({ ...block, sections });
                          }}
                        />
                        {isMobile ? (
                          <ActionNameListEditor
                            label="块操作（移动端卡片右下角，如：出库）"
                            actions={sec.actions || []}
                            busy={busy}
                            addLabel="+ 添加块操作"
                            onChange={(actions) => {
                              const sections = (block.sections || []).map(
                                (s, i) => {
                                  if (i !== secIdx) return s;
                                  const cleaned = actions
                                    .map((a) => a.trim())
                                    .filter(Boolean);
                                  const prev = s.actionModals || {};
                                  const actionModals: Record<string, string> =
                                    {};
                                  for (const name of cleaned) {
                                    if (prev[name])
                                      actionModals[name] = prev[name];
                                  }
                                  return {
                                    ...s,
                                    actions: cleaned,
                                    actionModals,
                                  };
                                },
                              );
                              setBlock({ ...block, sections });
                            }}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </>
              ) : (
                <>
                  <div className="scope-builder-subhead">
                    <span>表单字段（拖拽左侧手柄排序）</span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      onClick={() =>
                        setBlock({
                          ...block,
                          fields: [...block.fields, emptyDetailField()],
                        })
                      }
                    >
                      + 添加
                    </button>
                  </div>
                  {block.fields.map((f, idx) => (
                    <div className="scope-field-stack" key={f.id}>
                      <SortableRow
                        list="detailFields"
                        index={idx}
                        busy={busy}
                        dragging={dragging}
                        overIndex={
                          dragging?.list === "detailFields" ? overIndex : null
                        }
                        onDragStart={beginDrag}
                        onDragOver={hoverDrag}
                        onDrop={dropDrag}
                        onDragEnd={endDrag}
                      >
                        <input
                          type="text"
                          value={f.label}
                          disabled={busy}
                          placeholder="字段名"
                          onChange={(e) => {
                            const fields = block.fields.map((x, i) =>
                              i === idx ? { ...x, label: e.target.value } : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        />
                        {f.control !== "attachment" ? (
                          <input
                            type="text"
                            value={f.sample || ""}
                            disabled={busy}
                            placeholder="示例值"
                            title="原型预览示例"
                            onChange={(e) => {
                              const fields = block.fields.map((x, i) =>
                                i === idx
                                  ? { ...x, sample: e.target.value }
                                  : x,
                              );
                              setBlock({ ...block, fields });
                            }}
                          />
                        ) : null}
                        <select
                          value={f.control}
                          disabled={busy}
                          onChange={(e) => {
                            const control = e.target
                              .value as BuilderFieldControl;
                            const fields = block.fields.map((x, i) =>
                              i === idx ? applyFieldControl(x, control) : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        >
                          <option value="input">输入框</option>
                          <option value="select">下拉</option>
                          <option value="radio">单选</option>
                          <option value="date">日期</option>
                          <option value="daterange">时间区间</option>
                          <option value="disabled">置灰</option>
                          <option value="attachment">附件</option>
                        </select>
                        <FieldRequiredSelect
                          required={f.required}
                          busy={busy}
                          onChange={(required) => {
                            const fields = block.fields.map((x, i) =>
                              i === idx ? { ...x, required } : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-ghost scope-builder-icon-btn"
                          title="删除"
                          aria-label="删除"
                          disabled={busy}
                          onClick={() =>
                            setBlock({
                              ...block,
                              fields: block.fields.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          <IconTrash />
                        </button>
                      </SortableRow>
                      {f.control === "select" || f.control === "radio" ? (
                        <FieldSelectOptions
                          options={f.options || []}
                          busy={busy}
                          onChange={(options) => {
                            const fields = block.fields.map((x, i) =>
                              i === idx ? { ...x, options } : x,
                            );
                            setBlock({ ...block, fields });
                          }}
                        />
                      ) : null}
                    </div>
                  ))}
                  <DetailListsEditor
                    lists={block.lists || []}
                    busy={busy}
                    dragging={dragging}
                    overIndex={overIndex}
                    onDragStart={beginDrag}
                    onDragOver={hoverDrag}
                    onDrop={dropDrag}
                    onDragEnd={endDrag}
                    onChange={(lists) => setBlock({ ...block, lists })}
                  />
                  {isMobile ? (
                    <ActionNameListEditor
                      label="块操作（移动端卡片右下角，如：出库）"
                      actions={block.blockActions || []}
                      busy={busy}
                      addLabel="+ 添加块操作"
                      onChange={(actions) => {
                        const cleaned = actions
                          .map((a) => a.trim())
                          .filter(Boolean);
                        const prev = block.blockActionModals || {};
                        const blockActionModals: Record<string, string> = {};
                        for (const name of cleaned) {
                          if (prev[name]) blockActionModals[name] = prev[name];
                        }
                        setBlock({
                          ...block,
                          blockActions: cleaned,
                          blockActionModals,
                        });
                      }}
                    />
                  ) : null}
                </>
              )}
              <div className="scope-builder-subhead">
                <span>操作项（表单底栏）</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() =>
                    setBlock({
                      ...block,
                      actions: [...block.actions, "新操作"],
                    })
                  }
                >
                  + 添加
                </button>
              </div>
              {block.actions.map((name, idx) => (
                <div className="scope-builder-row" key={`d-act-${idx}`}>
                  <input
                    type="text"
                    value={name}
                    disabled={busy}
                    placeholder="如：返回、编辑"
                    onChange={(e) => {
                      const actions = block.actions.map((a, i) =>
                        i === idx ? e.target.value : a,
                      );
                      setBlock({ ...block, actions });
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost scope-builder-icon-btn"
                    title="删除"
                    aria-label="删除"
                    disabled={busy}
                    onClick={() =>
                      setBlock({
                        ...block,
                        actions: block.actions.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <IconTrash />
                  </button>
                </div>
              ))}
            </>
          ) : null}
        </div>
        <div className="toolbar share-dialog-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canSubmit}
            onClick={() => {
              if (block.type === "query") {
                const fields = cleanQueryFields(block.fields).map((f) =>
                  // Web 端查询条件不配必填：一律按非必填落库
                  isMobile ? f : { ...f, required: false },
                );
                void onConfirm({
                  ...block,
                  fields,
                });
                return;
              }
              if (block.type === "modal") {
                void onConfirm({
                  ...block,
                  fields: cleanQueryFields(block.fields),
                });
                return;
              }
              if (block.type === "table") {
                const actions = block.actions
                  .map((a) => a.trim())
                  .filter(Boolean);
                const actionModals: Record<string, string> = {};
                for (const name of actions) {
                  const mid = block.actionModals?.[name];
                  if (mid) actionModals[name] = mid;
                }
                const columns = block.columns
                  .filter((c) => c.label.trim())
                  .map((c) => ({
                    ...c,
                    label: c.label.trim(),
                    sample: String(c.sample || "").trim(),
                    ...cleanColumnHelpFields(c),
                  }));
                void onConfirm({
                  ...block,
                  columns: columns.length
                    ? columns
                    : block.columns.map((c) => ({
                        ...c,
                        sample: String(c.sample || "").trim(),
                        ...cleanColumnHelpFields(c),
                      })),
                  actions,
                  actionModals,
                  showSelectColumn: Boolean(block.showSelectColumn),
                });
                return;
              }
              if (block.type === "detail") {
                const actions = block.actions
                  .map((a) => a.trim())
                  .filter(Boolean);
                const interactType =
                  block.interactType === "page" ? "page" : "modal";
                if (block.useSections) {
                  const sections = (block.sections || [])
                    .map((s) => {
                      // Web 端不展示块操作：保存时清空，避免误带进原型
                      const actions = isMobile
                        ? (s.actions || [])
                            .map((a) => a.trim())
                            .filter(Boolean)
                        : [];
                      const prev = s.actionModals || {};
                      const actionModals: Record<string, string> = {};
                      for (const name of actions) {
                        if (prev[name]) actionModals[name] = prev[name];
                      }
                      return {
                        ...s,
                        title: s.title.trim(),
                        fields: cleanQueryFields(s.fields),
                        lists: cleanDetailLists(s.lists),
                        actions,
                        actionModals,
                      };
                    })
                    .filter(
                      (s) =>
                        s.title && (s.fields.length > 0 || s.lists.length > 0),
                    );
                  void onConfirm({
                    ...block,
                    interactType,
                    useSections: true,
                    sections,
                    fields: sections.flatMap((s) => s.fields),
                    lists: sections.flatMap((s) => s.lists),
                    blockActions: [],
                    blockActionModals: {},
                    actions: actions.length ? actions : ["返回"],
                  });
                  return;
                }
                const blockActions = isMobile
                  ? (block.blockActions || [])
                      .map((a) => a.trim())
                      .filter(Boolean)
                  : [];
                const prevBlock = block.blockActionModals || {};
                const blockActionModals: Record<string, string> = {};
                for (const name of blockActions) {
                  if (prevBlock[name]) blockActionModals[name] = prevBlock[name];
                }
                void onConfirm({
                  ...block,
                  interactType,
                  useSections: false,
                  fields: cleanQueryFields(block.fields),
                  lists: cleanDetailLists(block.lists),
                  sections: block.sections || [],
                  blockActions,
                  blockActionModals,
                  actions: actions.length ? actions : ["返回"],
                });
                return;
              }
              if (block.type === "menu" && isMobile) {
                void onConfirm({
                  ...block,
                  menuLevel: "1",
                  parentMenuId: null,
                });
                return;
              }
              if (block.type === "shortcut") {
                const perRaw = Number(block.itemsPerRow);
                const itemsPerRow: 2 | 3 | 4 =
                  perRaw === 2 || perRaw === 4 ? perRaw : 3;
                const items = block.items
                  .map((it) => ({
                    ...it,
                    label: String(it.label || "").trim(),
                    badge: String(it.badge || "").trim(),
                    icon: "default" as const,
                    linkPageTitle: String(it.linkPageTitle || "").trim(),
                    linkSurfaceId: it.linkSurfaceId ?? null,
                    linkPageBlocks: it.linkPageBlocks,
                  }))
                  .filter((it) => it.label);
                void onConfirm({
                  ...block,
                  title: block.title.trim() || "快捷入口",
                  itemsPerRow,
                  items,
                });
                return;
              }
              if (block.type === "cardList") {
                const fields = block.fields
                  .map((f) => ({
                    ...f,
                    label: String(f.label || "").trim(),
                    sample: String(f.sample || "").trim(),
                    highlight: Boolean(f.highlight),
                  }))
                  .filter((f) => f.label);
                const actions = block.actions
                  .map((a) => a.trim())
                  .filter(Boolean);
                const actionModals: Record<string, string> = {};
                const prev = block.actionModals || {};
                for (const name of actions) {
                  if (prev[name]) actionModals[name] = prev[name];
                }
                void onConfirm({
                  ...block,
                  title: block.title.trim() || "卡片列表",
                  fields,
                  timeSample: block.timeSample.trim(),
                  showTimeDot: block.showTimeDot !== false,
                  actions,
                  actionModals,
                  previewCount: Math.min(
                    5,
                    Math.max(1, Number(block.previewCount) || 2),
                  ),
                });
                return;
              }
              void onConfirm(block);
            }}
          >
            {busy
              ? "保存中…"
              : confirmLabel || (initial ? "保存修改" : "添加到原型")}
          </button>
          <button type="button" className="btn" disabled={busy} onClick={onClose}>
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
