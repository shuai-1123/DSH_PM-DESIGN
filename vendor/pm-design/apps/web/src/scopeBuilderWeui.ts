/**
 * 微信小程序官方观感（WeUI）渲染：仅用于 platform=mobile
 * 与 Web 中后台壳分离，配置模型共用。
 */

import type {
  BuilderBlock,
  BuilderDetailEmbeddedList,
  BuilderFieldsPerRow,
  BuilderQueryField,
  BuilderShortcutItem,
  BuilderTableColumn,
} from "./scopeBuilder";
import { columnPreviewSample, fieldPreviewSample } from "./scopeBuilder";

function esc(s: string) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fieldLabel(f: BuilderQueryField): string {
  const star = f.required
    ? `<span class="pm-required" aria-hidden="true">*</span>`
    : "";
  return `${star}${esc(f.label)}`;
}

function selectPreview(f: BuilderQueryField): string {
  const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
  const sample = String(f.sample || "").trim();
  if (sample && opts.includes(sample)) return sample;
  if (sample) return sample;
  return opts[0] || "请选择";
}

const MQ_SEARCH_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16.2 16.2L20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const MQ_CHEVRON_SVG = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.2L6 7.8l3.5-3.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const MQ_FILTER_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3.5 5.5h17l-6.2 7.2v4.6l-4.6 2.2v-6.8L3.5 5.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
const MQ_CHECK_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l5 5L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** 表单字段：WeUI cell（表单弹窗/整页用；查询条另有紧凑样式） */
export function renderWeuiFormFields(fields: BuilderQueryField[]): string {
  if (!fields.length) {
    return `<div class="pm-weui-cells"><div class="pm-weui-cell"><div class="pm-weui-cell-bd pm-weui-muted">请先配置字段</div></div></div>`;
  }
  const cells = fields
    .map((f) => {
      const hd = `<div class="pm-weui-cell-hd">${fieldLabel(f)}</div>`;
      const sample = fieldPreviewSample(f);
      if (f.control === "disabled") {
        return `<div class="pm-weui-cell is-disabled" data-pm-control="disabled">${hd}<div class="pm-weui-cell-bd"><input class="pm-weui-input" type="text" disabled readonly value="${esc(sample || "示例值")}" placeholder="不可编辑" /></div></div>`;
      }
      if (f.control === "select") {
        return `<div class="pm-weui-cell pm-weui-cell-access" data-pm-control="select">${hd}<div class="pm-weui-cell-bd"></div><div class="pm-weui-cell-ft">${esc(selectPreview(f))}</div></div>`;
      }
      if (f.control === "radio") {
        const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
        const use = opts.length ? opts : ["选项1", "选项2"];
        const sample = String(f.sample || "").trim();
        const checked = sample && use.includes(sample) ? sample : use[0] || "";
        const name = `pm-m-radio-${esc(f.id || "f")}`;
        const radios = use
          .map((o, i) => {
            const id = `${name}-${i}`;
            const on = o === checked;
            return `<label class="pm-weui-check-label" for="${id}"><input id="${id}" class="pm-weui-check" type="radio" name="${name}" value="${esc(o)}"${on ? " checked" : ""} /><span class="pm-weui-icon-checked" aria-hidden="true"></span><span class="pm-weui-check-text">${esc(o)}</span></label>`;
          })
          .join("");
        return `<div class="pm-weui-cell pm-weui-cell-v" data-pm-control="radio">${hd}<div class="pm-weui-cell-bd"><div class="pm-weui-radio-group">${radios}</div></div></div>`;
      }
      if (f.control === "date") {
        return `<div class="pm-weui-cell pm-weui-cell-access" data-pm-control="date">${hd}<div class="pm-weui-cell-bd"></div><div class="pm-weui-cell-ft${sample ? "" : " pm-weui-muted"}">${esc(sample || "请选择")}</div></div>`;
      }
      if (f.control === "daterange") {
        return `<div class="pm-weui-cell pm-weui-cell-access" data-pm-control="daterange">${hd}<div class="pm-weui-cell-bd"></div><div class="pm-weui-cell-ft${sample ? "" : " pm-weui-muted"}">${esc(sample || "开始 — 结束")}</div></div>`;
      }
      if (f.control === "attachment") {
        return `<div class="pm-weui-cell pm-weui-cell-v" data-pm-control="attachment">${hd}<div class="pm-weui-cell-bd"><div class="pm-weui-uploader"><div class="pm-weui-uploader-files"><div class="pm-weui-uploader-input-box" role="img" aria-label="上传图片" title="上传图片"><span>+</span></div></div></div></div></div>`;
      }
      return `<div class="pm-weui-cell" data-pm-control="input">${hd}<div class="pm-weui-cell-bd"><input class="pm-weui-input" type="text" placeholder="请输入${esc(f.label)}"${sample ? ` value="${esc(sample)}"` : ""} /></div></div>`;
    })
    .join("\n");
  return `<div class="pm-weui-cells">${cells}</div>`;
}

/** 筛选抽屉里的次要字段（日期等） */
function renderMobileQueryExtraField(f: BuilderQueryField): string {
  const label = esc(f.label || "条件");
  if (f.control === "select") {
    const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
    const shown = opts[0] || "请选择";
    return `<div class="pm-mq-extra-row" data-pm-control="select"><span class="pm-mq-extra-label">${label}</span><span class="pm-mq-extra-val">${esc(shown)}</span></div>`;
  }
  if (f.control === "date") {
    return `<div class="pm-mq-extra-row" data-pm-control="date"><span class="pm-mq-extra-label">${label}</span><span class="pm-mq-extra-val pm-weui-muted">请选择日期</span></div>`;
  }
  if (f.control === "daterange") {
    return `<div class="pm-mq-extra-row" data-pm-control="daterange"><span class="pm-mq-extra-label">${label}</span><span class="pm-mq-extra-val pm-weui-muted">开始 — 结束</span></div>`;
  }
  if (f.control === "disabled") {
    return `<div class="pm-mq-extra-row is-disabled" data-pm-control="disabled"><span class="pm-mq-extra-label">${label}</span><span class="pm-mq-extra-val">—</span></div>`;
  }
  return `<div class="pm-mq-extra-row" data-pm-control="input"><span class="pm-mq-extra-label">${label}</span><input class="pm-mq-extra-input" type="text" placeholder="请输入" /></div>`;
}

/**
 * 小程序查询条件（参考图布局）：
 * 有「下拉」才显示状态；有「输入框」才显示搜索；其余字段进筛选面板。
 * 不写死任何业务字段/选项。
 */
export function renderQueryBlockWeui(
  b: Extract<BuilderBlock, { type: "query" }>,
): string {
  const fields = (b.fields || []).filter((f) => String(f.label || "").trim());
  if (!fields.length) {
    return `<div class="pm-block pm-mq pm-mq-empty" data-pm-block-id="${esc(b.id)}" data-pm-block-type="query"><div class="pm-mq-empty-tip pm-weui-muted">请先配置查询条件</div></div>`;
  }

  const statusField =
    fields.find((f) => f.control === "select") || null;
  const searchField =
    fields.find((f) => f.control === "input") || null;
  const used = new Set<string>();
  if (statusField) used.add(statusField.id);
  if (searchField) used.add(searchField.id);
  const extraFields = fields.filter((f) => !used.has(f.id));

  const statusOpts = (statusField?.options || [])
    .map((o) => String(o).trim())
    .filter(Boolean);
  const statusText = statusOpts[0] || statusField?.label || "请选择";

  const searchPh = searchField
    ? String(searchField.label || "").trim() || "请输入"
    : "";

  const statusRows = statusOpts
    .map((opt, i) => {
      const on = i === 0 ? " is-active" : "";
      return `<div class="pm-mq-opt${on}" data-pm-mq-opt="${esc(opt)}" onclick="var p=this.parentElement;if(!p)return;p.querySelectorAll('.pm-mq-opt').forEach(function(n){n.classList.remove('is-active')});this.classList.add('is-active');var t=this.closest('.pm-mq');if(t){var s=t.querySelector('.pm-mq-status-text');if(s)s.textContent=this.getAttribute('data-pm-mq-opt')||'';}">
  <span class="pm-mq-opt-label">${esc(opt)}</span>
  <span class="pm-mq-opt-check" aria-hidden="true">${MQ_CHECK_SVG}</span>
</div>`;
    })
    .join("\n");

  const barParts: string[] = [];
  if (statusField) {
    barParts.push(`<button type="button" class="pm-mq-status" aria-expanded="false" onclick="var r=this.closest('.pm-mq');if(!r)return;var open=!r.classList.contains('is-status-open');r.classList.toggle('is-status-open',open);r.classList.remove('is-filter-open');this.setAttribute('aria-expanded',open?'true':'false');">
      <span class="pm-mq-status-text">${esc(statusText)}</span>
      <span class="pm-mq-status-caret">${MQ_CHEVRON_SVG}</span>
    </button>`);
  }
  if (searchField) {
    barParts.push(`<label class="pm-mq-search">
      <span class="pm-mq-search-icon" aria-hidden="true">${MQ_SEARCH_SVG}</span>
      <input type="search" class="pm-mq-search-input" placeholder="${esc(searchPh)}" />
    </label>`);
  }
  if (extraFields.length) {
    barParts.push(`<button type="button" class="pm-mq-filter-btn" title="筛选" aria-label="筛选" onclick="var r=this.closest('.pm-mq');if(!r)return;var open=!r.classList.contains('is-filter-open');r.classList.toggle('is-filter-open',open);r.classList.remove('is-status-open');">
      ${MQ_FILTER_SVG}
    </button>`);
  }

  // 仅有日期等字段、没有状态下拉/搜索时：顶栏只放筛选入口，避免空白
  if (!barParts.length && extraFields.length) {
    barParts.push(`<div class="pm-mq-bar-label">${esc(b.title || "查询条件")}</div>`);
    barParts.push(`<button type="button" class="pm-mq-filter-btn" title="筛选" aria-label="筛选" onclick="var r=this.closest('.pm-mq');if(!r)return;var open=!r.classList.contains('is-filter-open');r.classList.toggle('is-filter-open',open);r.classList.remove('is-status-open');">
      ${MQ_FILTER_SVG}
    </button>`);
  }

  const statusPanel =
    statusField && statusOpts.length
      ? `<div class="pm-mq-status-panel" role="dialog" aria-label="${esc(statusField.label || "筛选")}">
    <div class="pm-mq-opt-list">
${statusRows}
    </div>
    <div class="pm-mq-panel-actions">
      <button type="button" class="pm-mq-btn pm-mq-btn-cancel" onclick="var r=this.closest('.pm-mq');if(r)r.classList.remove('is-status-open');">取消</button>
      <button type="button" class="pm-mq-btn pm-mq-btn-ok" onclick="var r=this.closest('.pm-mq');if(r)r.classList.remove('is-status-open');">确认</button>
    </div>
  </div>`
      : statusField
        ? `<div class="pm-mq-status-panel" role="dialog"><div class="pm-mq-extra-empty pm-weui-muted">请先为「${esc(statusField.label)}」配置枚举值</div></div>`
        : "";

  const filterPanel = extraFields.length
    ? `<div class="pm-mq-filter-panel" role="dialog" aria-label="更多筛选">
    <div class="pm-mq-filter-title">筛选条件</div>
    <div class="pm-mq-extra-list">
${extraFields.map(renderMobileQueryExtraField).join("\n")}
    </div>
    <div class="pm-mq-panel-actions">
      <button type="button" class="pm-mq-btn pm-mq-btn-cancel" onclick="var r=this.closest('.pm-mq');if(r)r.classList.remove('is-filter-open');">取消</button>
      <button type="button" class="pm-mq-btn pm-mq-btn-ok" onclick="var r=this.closest('.pm-mq');if(r)r.classList.remove('is-filter-open');">确认</button>
    </div>
  </div>`
    : "";

  const rootId = esc(b.id);
  return `<div class="pm-block pm-mq" data-pm-block-id="${rootId}" data-pm-block-type="query">
  <div class="pm-mq-bar">
${barParts.join("\n")}
  </div>
${statusPanel}
${filterPanel}
</div>`;
}

/** 快捷入口图标（线稿，贴近参考图） */
function shortcutIconSvg(icon: BuilderShortcutItem["icon"]): string {
  const stroke = "#3d5a80";
  if (icon === "plan") {
    return `<svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true"><rect x="10" y="8" width="28" height="32" rx="3" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M16 16h16M16 22h16M16 28h10" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/><circle cx="34" cy="34" r="7" fill="#e8f1ff" stroke="${stroke}" stroke-width="2"/><path d="M34 31v4l2.5 1.5" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }
  if (icon === "rework") {
    return `<svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true"><rect x="12" y="8" width="24" height="32" rx="2" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M18 16h12M18 22h12M18 28h8" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/><path d="M30 36a8 8 0 1 0-6.5-3.3" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/><path d="M22 30l1.5 4 4-1.2" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (icon === "assign") {
    return `<svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true"><circle cx="24" cy="12" r="4" fill="none" stroke="${stroke}" stroke-width="2"/><circle cx="12" cy="34" r="4" fill="none" stroke="${stroke}" stroke-width="2"/><circle cx="36" cy="34" r="4" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M24 16v6M20 24l-5 7M28 24l5 7" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  return `<svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true"><rect x="12" y="12" width="24" height="24" rx="4" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M18 24h12M24 18v12" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/></svg>`;
}

/** 小程序首页快捷卡片（白底圆角 + 图标入口 + 可选角标） */
export function renderShortcutBlockWeui(
  b: Extract<BuilderBlock, { type: "shortcut" }>,
): string {
  const items = (b.items || []).filter((it) => String(it.label || "").trim());
  const perRaw = Number(b.itemsPerRow);
  const cols = perRaw === 2 || perRaw === 4 ? perRaw : 3;
  if (!items.length) {
    return `<div class="pm-block pm-shortcut-card" data-pm-block-id="${esc(b.id)}" data-pm-block-type="shortcut">
  <div class="pm-shortcut-title">${esc(b.title || "快捷入口")}</div>
  <div class="pm-shortcut-empty pm-weui-muted">请先配置快捷入口</div>
</div>`;
  }
  const cells = items
    .map((it) => {
      const badge = String(it.badge || "").trim();
      const badgeHtml = badge
        ? `<span class="pm-shortcut-badge">${esc(badge)}</span>`
        : "";
      const linkId = String(it.linkSurfaceId || "").trim();
      const onclick = linkId
        ? ` onclick="switchScreen('${esc(linkId)}')"`
        : "";
      const linkedCls = linkId ? " is-linked" : "";
      return `<div class="pm-shortcut-item${linkedCls}" data-pm-shortcut-item="${esc(it.id)}"${onclick}>
  <div class="pm-shortcut-icon-wrap">
    <div class="pm-shortcut-icon">${shortcutIconSvg("default")}</div>
    ${badgeHtml}
  </div>
  <div class="pm-shortcut-label">${esc(it.label)}</div>
</div>`;
    })
    .join("\n");
  return `<div class="pm-block pm-shortcut-card" data-pm-block-id="${esc(b.id)}" data-pm-block-type="shortcut">
  <div class="pm-shortcut-title">${esc(b.title || "快捷入口")}</div>
  <div class="pm-shortcut-row" style="--pm-shortcut-cols:${cols}">${cells}</div>
</div>`;
}

/** 小程序业务卡片列表（字段行 + 底栏时间与操作） */
export function renderCardListBlockWeui(
  b: Extract<BuilderBlock, { type: "cardList" }>,
  surfaceOpenOnclick: (id: string | null | undefined) => string = () => "",
): string {
  const fields = (b.fields || []).filter((f) => String(f.label || "").trim());
  const actions = (b.actions || []).map((a) => String(a).trim()).filter(Boolean);
  const binds = b.actionModals || {};
  const count = Math.min(5, Math.max(1, Number(b.previewCount) || 2));
  const time = String(b.timeSample || "").trim();
  const showDot = b.showTimeDot !== false;

  if (!fields.length) {
    return `<div class="pm-block pm-cardlist" data-pm-block-id="${esc(b.id)}" data-pm-block-type="cardList"><div class="pm-cardlist-empty pm-weui-muted">请先配置卡片字段</div></div>`;
  }

  const renderCard = (n: number) => {
    const rows = fields
      .map((f, fi) => {
        const label = esc(f.label.replace(/[:：]\s*$/, ""));
        let sample = String(f.sample || "").trim();
        if (!sample) {
          sample = fi === 0 ? `NO-20260416-0000${n}` : `示例${n}`;
        } else if (n > 1 && /00001/.test(sample)) {
          sample = sample.replace(/00001/, `0000${n}`);
        } else if (n > 1 && /^\d+$/.test(sample)) {
          const num = Number(sample) + (n - 1);
          sample = String(num);
        }
        const valCls = f.highlight
          ? "pm-cardlist-val is-link"
          : "pm-cardlist-val";
        return `<div class="pm-cardlist-row"><span class="pm-cardlist-label">${label}：</span><span class="${valCls}">${esc(sample)}</span></div>`;
      })
      .join("\n");
    const btns = actions.length
      ? `<div class="pm-cardlist-actions">${actions
          .map((a) => {
            const oc = surfaceOpenOnclick(binds[a]);
            return `<button type="button" class="pm-cardlist-btn"${oc}>${esc(a)}</button>`;
          })
          .join("")}</div>`
      : "";
    const showFoot = Boolean(time) || actions.length > 0;
    const meta = time
      ? `<div class="pm-cardlist-meta">${
          showDot
            ? `<span class="pm-cardlist-dot" aria-hidden="true"></span>`
            : ""
        }<span class="pm-cardlist-time">${esc(time)}</span></div>`
      : `<div class="pm-cardlist-meta"></div>`;
    const foot = showFoot
      ? `<div class="pm-cardlist-foot">${meta}${btns}</div>`
      : "";
    return `<div class="pm-cardlist-item">
  <div class="pm-cardlist-body">${rows}</div>
  ${foot}
</div>`;
  };

  const cards = Array.from({ length: count }, (_, i) => renderCard(i + 1)).join(
    "\n",
  );
  return `<div class="pm-block pm-cardlist" data-pm-block-id="${esc(b.id)}" data-pm-block-type="cardList">
${cards}
</div>`;
}

export function renderActionButtonWeui(
  b: Extract<BuilderBlock, { type: "action" }>,
  onclick: string,
): string {
  const primary = b.style === "primary";
  const cls = primary
    ? "pm-weui-btn pm-weui-btn-primary"
    : "pm-weui-btn pm-weui-btn-default";
  return `<button type="button" class="${cls} pm-block" data-pm-block-id="${esc(b.id)}" data-pm-block-type="action"${onclick}>${esc(b.title)}</button>`;
}

export function renderActionRowWeui(buttonsHtml: string): string {
  return `<div class="pm-weui-btn-area pm-action-row" data-pm-block-type="action-row">${buttonsHtml}</div>`;
}

export function renderTableBlockWeui(
  b: Extract<BuilderBlock, { type: "table" }>,
  surfaceOpenOnclick: (id: string | null | undefined) => string,
): string {
  const cols = (b.columns || []).filter((c) => !/操作/.test(c.label));
  const useCols: BuilderTableColumn[] = cols.length
    ? cols
    : [{ id: "c1", label: "名称", sample: "" }];
  const binds = b.actionModals || {};
  const actions = (b.actions || []).filter(Boolean);
  const firstAction = actions[0];
  const firstOnclick = firstAction
    ? surfaceOpenOnclick(binds[firstAction])
    : "";
  const access = firstAction ? " pm-weui-cell-access" : "";
  const showSelect = Boolean(b.showSelectColumn);
  const row = (n: number) => {
    const desc = useCols
      .slice(1, 3)
      .map((c) => `${esc(c.label)} ${esc(columnPreviewSample(c, n))}`)
      .join(" · ");
    const ft = firstAction
      ? `<div class="pm-weui-cell-ft">${esc(firstAction)}</div>`
      : "";
    const hd = showSelect
      ? `<div class="pm-weui-cell-hd pm-weui-cell-checkbox"><input type="checkbox" disabled aria-hidden="true" /></div>`
      : "";
    return `<div class="pm-weui-cell${access}"${firstOnclick}>
  ${hd}
  <div class="pm-weui-cell-bd">
    <div class="pm-weui-cell-title">${esc(useCols[0].label)} ${esc(columnPreviewSample(useCols[0], n))}</div>
    ${desc ? `<div class="pm-weui-cell-desc">${desc}</div>` : ""}
  </div>
  ${ft}
</div>`;
  };
  const extraOps =
    actions.length > 1
      ? `<div class="pm-weui-cells-tips">${actions
          .slice(1)
          .map((a) => {
            const oc = surfaceOpenOnclick(binds[a]);
            return `<button type="button" class="pm-weui-link"${oc}>${esc(a)}</button>`;
          })
          .join("")}</div>`
      : "";
  return `<div class="pm-block pm-weui-panel" data-pm-block-id="${esc(b.id)}" data-pm-block-type="table"${showSelect ? ' data-pm-table-select="1"' : ""}>
  <div class="pm-weui-cells">
${row(1)}
${row(2)}
  </div>
  ${extraOps}
</div>`;
}

export function renderModalInnerWeui(
  b: Extract<BuilderBlock, { type: "modal" }>,
  surfaceId: string,
): string {
  const closeId = surfaceId || b.id;
  const isForm = b.modalVariant === "form";
  if (!isForm) {
    return `<div class="pm-weui-dialog" role="dialog">
  <div class="pm-weui-dialog-hd"><strong class="pm-weui-dialog-title">${esc(b.title)}</strong></div>
  <div class="pm-weui-dialog-bd">${esc(b.bodyText || "确认执行该操作吗？")}</div>
  <div class="pm-weui-dialog-ft">
    <a href="javascript:;" class="pm-weui-dialog-btn pm-weui-dialog-btn-default" onclick="closeModal('${esc(closeId)}')">${esc(b.cancelBtn || "取消")}</a>
    <a href="javascript:;" class="pm-weui-dialog-btn pm-weui-dialog-btn-primary" onclick="closeModal('${esc(closeId)}')">${esc(b.primaryBtn || "确定")}</a>
  </div>
</div>`;
  }
  const hint = b.bodyText.trim()
    ? `<div class="pm-weui-cells-tips">${esc(b.bodyText)}</div>`
    : "";
  return `<div class="pm-weui-halfscreen" role="dialog">
  <div class="pm-weui-halfscreen-hd">
    <strong class="pm-weui-halfscreen-title">${esc(b.title)}</strong>
    <span class="pm-weui-halfscreen-close" onclick="closeModal('${esc(closeId)}')" aria-label="关闭">&times;</span>
  </div>
  <div class="pm-weui-halfscreen-bd">${hint}${renderWeuiFormFields(b.fields || [])}</div>
  <div class="pm-weui-btn-area pm-weui-halfscreen-ft">
    <button type="button" class="pm-weui-btn pm-weui-btn-default" onclick="closeModal('${esc(closeId)}')">${esc(b.cancelBtn || "取消")}</button>
    <button type="button" class="pm-weui-btn pm-weui-btn-primary" onclick="closeModal('${esc(closeId)}')">${esc(b.primaryBtn || "确定")}</button>
  </div>
</div>`;
}

/** 整页表单只读示例值：优先字段 sample，否则按标签猜 */
function pageFormSampleValue(f: BuilderQueryField): string {
  const configured = String(f.sample || "").trim();
  if (configured) return configured;
  const t = String(f.label || "");
  if (/单号|编号/.test(t)) return "XSCK-20260416-00001";
  if (/仓库/.test(t)) return "yxh中国工厂仓开启SN码";
  if (/日期|时间/.test(t)) return "2026-04-16";
  if (/名称|标题|产品/.test(t)) return "示例名称";
  if (/数量|件数/.test(t)) return "1";
  return "示例值";
}

function pageFormLabelText(f: BuilderQueryField): string {
  const star = f.required
    ? `<span class="pm-required" aria-hidden="true">*</span>`
    : "";
  const raw = String(f.label || "").replace(/[:：]\s*$/, "");
  return `${star}${esc(raw)}：`;
}

/** 是否适合做成顶栏「扫码搜索」条（参考出库页 ERP-SKU；不含「ERP产品名称」等） */
function isScanSearchField(f: BuilderQueryField): boolean {
  if (f.control === "attachment") return false;
  if (f.control === "select" || f.control === "radio" || f.control === "date" || f.control === "daterange") {
    return false;
  }
  const t = String(f.label || "");
  if (/产品名称|品名|名称/.test(t) && !/SKU|扫码|条码/.test(t)) return false;
  return /SKU|扫码|条码|条形码|二维码/i.test(t);
}

const SCAN_ICON_SVG =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2M20 7V5a1 1 0 0 0-1-1h-2M20 17v2a1 1 0 0 1-1 1h-2M7 12h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

function renderScanSearchBarWeui(f: BuilderQueryField): string {
  const ph = String(f.label || "")
    .replace(/[:：]\s*$/, "")
    .trim() || "请输入";
  const sample = String(f.sample || "").trim();
  return `<div class="pm-mp-form-scan" data-pm-control="${esc(f.control)}" data-pm-scan-field="1">
  <input class="pm-mp-form-scan-input" type="text" placeholder="${esc(ph)}"${sample ? ` value="${esc(sample)}"` : ""} />
  <span class="pm-mp-form-scan-icon" title="扫码" aria-hidden="true">${SCAN_ICON_SVG}</span>
</div>`;
}

/** 从字段里抽出「状态」类下拉，用作分区标题右侧徽章 */
function takeStatusBadge(fields: BuilderQueryField[]): {
  badge: string;
  fields: BuilderQueryField[];
} {
  const idx = fields.findIndex(
    (f) =>
      f.control === "select" &&
      /状态|出库|审核|进度/.test(String(f.label || "")),
  );
  if (idx < 0) return { badge: "", fields };
  const f = fields[idx];
  const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
  const badge = opts[0] || "";
  return {
    badge,
    fields: fields.filter((_, i) => i !== idx),
  };
}

/**
 * 抽出顶栏扫码条：
 * - 可编辑的 SKU/扫码字段：提到顶栏，卡片内不再重复
 * - 仅只读 SKU/ERP：顶栏仍出空搜索条（占位为字段名），卡片内保留只读行（对齐参考图）
 */
function takeScanSearchField(fields: BuilderQueryField[]): {
  scan: BuilderQueryField | null;
  fields: BuilderQueryField[];
} {
  const editIdx = fields.findIndex(
    (f) => isScanSearchField(f) && f.control !== "disabled",
  );
  if (editIdx >= 0) {
    return {
      scan: fields[editIdx],
      fields: fields.filter((_, i) => i !== editIdx),
    };
  }
  const roIdx = fields.findIndex(
    (f) => isScanSearchField(f) && f.control === "disabled",
  );
  if (roIdx >= 0) {
    const src = fields[roIdx];
    return {
      scan: { ...src, control: "input", sample: "" },
      fields,
    };
  }
  return { scan: null, fields };
}

/** 整页表单字段行（对齐参考图：只读横排 / 描边输入框） */
function renderPageFormFieldsWeui(fields: BuilderQueryField[]): string {
  if (!fields.length) return "";
  return fields
    .map((f) => {
      const label = pageFormLabelText(f);
      const sample = String(f.sample || "").trim();
      if (f.control === "disabled") {
        const val = pageFormSampleValue(f);
        const linkCls = /单号|编号|链接/.test(f.label) ? " is-link" : "";
        return `<div class="pm-mp-form-row is-text" data-pm-control="disabled"><span class="pm-mp-form-label">${label}</span><span class="pm-mp-form-val${linkCls}">${esc(val)}</span></div>`;
      }
      if (f.control === "attachment") {
        return `<div class="pm-mp-form-row is-edit is-attach" data-pm-control="attachment"><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control"><div class="pm-weui-uploader"><div class="pm-weui-uploader-files"><div class="pm-weui-uploader-input-box" role="img" aria-label="上传图片"><span>+</span></div></div></div></div></div>`;
      }
      if (f.control === "daterange") {
        const shown = sample || "开始日期 至 结束日期";
        return `<div class="pm-mp-form-row is-edit" data-pm-control="daterange"><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-form-box"><span class="${sample ? "pm-mp-form-box-val" : "pm-mp-form-ph"}">${esc(shown)}</span></div></div>`;
      }
      if (f.control === "date") {
        const shown = sample || "2026-04-16";
        return `<div class="pm-mp-form-row is-edit" data-pm-control="date"><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-form-box has-clear"><span class="pm-mp-form-box-val">${esc(shown)}</span><span class="pm-mp-form-clear" aria-hidden="true">×</span></div></div>`;
      }
      if (f.control === "select") {
        return `<div class="pm-mp-form-row is-edit" data-pm-control="select"><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-form-box is-select"><span class="pm-mp-form-box-val">${esc(selectPreview(f))}</span><span class="pm-mp-form-caret" aria-hidden="true"></span></div></div>`;
      }
      if (f.control === "radio") {
        const opts = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
        const use = opts.length ? opts : ["选项1", "选项2"];
        const sample = String(f.sample || "").trim();
        const checked = sample && use.includes(sample) ? sample : use[0] || "";
        const name = `pm-mp-radio-${esc(f.id || "f")}`;
        const radios = use
          .map((o, i) => {
            const id = `${name}-${i}`;
            const on = o === checked;
            return `<label class="pm-mp-radio" for="${id}"><input id="${id}" type="radio" name="${name}" value="${esc(o)}"${on ? " checked" : ""} /><span>${esc(o)}</span></label>`;
          })
          .join("");
        return `<div class="pm-mp-form-row is-edit is-radio" data-pm-control="radio"><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-radio-group">${radios}</div></div>`;
      }
      return `<div class="pm-mp-form-row is-edit" data-pm-control="input"><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-form-box"><input class="pm-mp-form-input" type="text" placeholder=""${sample ? ` value="${esc(sample)}"` : ""} /></div></div>`;
    })
    .join("\n");
}

/** 整页内嵌列表：顶部操作 + 行内操作均按配置显示 */
function renderPageFormListWeui(
  list: BuilderDetailEmbeddedList,
  opts?: {
    /** 已把第一个顶部操作提到分区标题时，列表头不再重复该项 */
    skipToolbarAction?: string;
  },
): string {
  const cols = (list.columns || []).filter((c) => String(c.label || "").trim());
  const useCols = cols.length
    ? cols
    : [
        { id: "c1", label: "名称", mode: "readonly" as const },
        { id: "c2", label: "数量", mode: "readonly" as const },
      ];
  const skip = String(opts?.skipToolbarAction || "").trim();
  const toolbarActions = (list.toolbarActions || [])
    .map((a) => String(a).trim())
    .filter(Boolean)
    .filter((a) => !skip || a !== skip);
  const rowActions = (list.rowActions || [])
    .map((a) => String(a).trim())
    .filter(Boolean);
  const title = String(list.title || "").trim();
  const head =
    title || toolbarActions.length
      ? `<div class="pm-mp-form-list-hd">${title ? `<span>${esc(title)}</span>` : `<span></span>`}<span class="pm-mp-form-list-actions">${toolbarActions
          .map(
            (a) =>
              `<button type="button" class="pm-mp-form-outline-btn">${esc(a)}</button>`,
          )
          .join("")}</span></div>`
      : "";
  const rows = [1, 2]
    .map((n) => {
      const cells = useCols
        .map((c) => {
          const star = c.required
            ? `<span class="pm-required" aria-hidden="true">*</span>`
            : "";
          const tip = String(c.helpText || "").trim();
          const help =
            c.helpTip && tip
              ? `<span class="pm-col-help" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}">?</span>`
              : "";
          const helpAttr =
            c.helpTip && tip ? ` data-pm-col-help="${esc(tip)}"` : "";
          const reqAttr = c.required ? ` data-pm-col-required="1"` : "";
          const label = `${star}<span class="pm-col-label-text">${esc(c.label)}</span>${help}：`;
          if (c.mode === "select") {
            const opts = (c.options || [])
              .map((o) => String(o).trim())
              .filter(Boolean);
            const sample = String(c.sample || "").trim();
            const shown =
              sample && opts.includes(sample)
                ? sample
                : opts[0] || sample || "请选择";
            return `<div class="pm-mp-form-row is-edit" data-pm-list-col="select"${reqAttr}${helpAttr}><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-form-box is-select"><span class="pm-mp-form-box-val">${esc(shown)}</span><span class="pm-mp-form-caret" aria-hidden="true"></span></div></div>`;
          }
          if (c.mode === "pick") {
            return `<div class="pm-mp-form-row is-text" data-pm-list-col="pick"${reqAttr}${helpAttr}><span class="pm-mp-form-label">${label}</span><button type="button" class="pm-mp-form-pick-btn">选择</button></div>`;
          }
          if (c.mode === "input") {
            const shown = String(c.sample || "").trim()
              ? columnPreviewSample(c, n)
              : "";
            return `<div class="pm-mp-form-row is-edit" data-pm-list-col="input"${reqAttr}${helpAttr}><span class="pm-mp-form-label">${label}</span><div class="pm-mp-form-control pm-mp-form-box"><input class="pm-mp-form-input" type="text" placeholder="请输入" value="${esc(shown)}" /></div></div>`;
          }
          return `<div class="pm-mp-form-row is-text" data-pm-list-col="readonly"${reqAttr}${helpAttr}><span class="pm-mp-form-label">${label}</span><span class="pm-mp-form-val">${esc(columnPreviewSample(c, n))}</span></div>`;
        })
        .join("\n");
      const ops = rowActions.length
        ? `<div class="pm-mp-form-row-actions">${rowActions
            .map(
              (a) =>
                `<button type="button" class="pm-mp-form-link-btn">${esc(a)}</button>`,
            )
            .join("")}</div>`
        : "";
      return `<div class="pm-mp-form-list-item">${cells}${ops}</div>`;
    })
    .join("\n");
  return `<div class="pm-mp-form-list" data-pm-detail-list="1">${head}${rows || `<div class="pm-mp-form-empty">暂无数据</div>`}</div>`;
}

function renderPageFormCard(
  title: string,
  bodyHtml: string,
  opts?: {
    badge?: string;
    /** @deprecated 单按钮；优先用 headerBtns */
    headerBtn?: string;
    /** 卡片标题旁多个描边按钮（如「出库回退」） */
    headerBtns?: string[];
    footerActions?: Array<{ name: string; onclick?: string }>;
    /** 出库参考图：无分区标题时不渲染卡片头 */
    hideTitle?: boolean;
  },
): string {
  const badge = String(opts?.badge || "").trim();
  const headerBtns = (
    opts?.headerBtns?.length
      ? opts.headerBtns
      : String(opts?.headerBtn || "").trim()
        ? [String(opts?.headerBtn || "").trim()]
        : []
  )
    .map((a) => String(a || "").trim())
    .filter(Boolean);
  const trail = headerBtns.length
    ? headerBtns
        .map(
          (a) =>
            `<button type="button" class="pm-mp-form-outline-btn">${esc(a)}</button>`,
        )
        .join("")
    : badge
      ? `<span class="pm-mp-form-badge">${esc(badge)}</span>`
      : "";
  const showTitle = !opts?.hideTitle && Boolean(title);
  const hd =
    showTitle || trail
      ? `<div class="pm-mp-form-card-hd">${showTitle ? `<h4 class="pm-mp-form-card-title">${esc(title)}</h4>` : `<span></span>`}${trail}</div>`
      : "";
  const footerActs = (opts?.footerActions || []).filter((a) =>
    String(a.name || "").trim(),
  );
  const ft = footerActs.length
    ? `<div class="pm-mp-form-card-ft">${footerActs
        .map((a) => {
          const oc = String(a.onclick || "").trim();
          return `<button type="button" class="pm-mp-form-outline-btn"${oc}>${esc(a.name)}</button>`;
        })
        .join("")}</div>`
    : "";
  // 用 div 不用 section：外层整页也是 section，嵌套同名标签会让旧版非贪婪匹配截断整页
  return `<div class="pm-mp-form-card">${hd}<div class="pm-mp-form-card-bd">${bodyHtml}</div>${ft}</div>`;
}

/** 整页表单正文（卡片分区，对齐出库参考图） */
export function renderDetailBodyPageWeui(
  b: Extract<BuilderBlock, { type: "detail" }>,
  surfaceOpenOnclick: (id: string | null | undefined) => string = () => "",
): string {
  if (b.useSections && (b.sections || []).length) {
    const parts = (b.sections || [])
      .filter(
        (s) =>
          String(s.title || "").trim() ||
          (s.fields || []).length ||
          (s.lists || []).length,
      )
      .map((s, secIndex) => {
        const title = String(s.title || "").trim() || "信息块";
        const { badge, fields: afterBadge } = takeStatusBadge(s.fields || []);
        const { scan, fields } =
          secIndex === 0
            ? takeScanSearchField(afterBadge)
            : { scan: null, fields: afterBadge };
        const lists = s.lists || [];
        const blockOps = (s.actions || [])
          .map((a) => String(a).trim())
          .filter(Boolean);
        const headerActions = (s.headerActions || [])
          .map((a) => String(a).trim())
          .filter(Boolean);
        const binds = s.actionModals || {};
        // 标题旁按钮：优先 headerActions；否则才从列表工具栏抬一个（兼容旧稿）
        const listHeaderBtn = blockOps.length
          ? ""
          : lists
              .flatMap((l) => l.toolbarActions || [])
              .map((a) => String(a).trim())
              .filter(Boolean)[0] || "";
        const headerBtns = headerActions.length
          ? headerActions
          : listHeaderBtn
            ? [listHeaderBtn]
            : [];
        const fieldsHtml = renderPageFormFieldsWeui(fields);
        const listsHtml = lists
          .map((l, i) =>
            renderPageFormListWeui(l, {
              skipToolbarAction:
                i === 0 && !headerActions.length ? listHeaderBtn : "",
            }),
          )
          .join("\n");
        const body =
          fieldsHtml || listsHtml
            ? `${fieldsHtml}${listsHtml}`
            : "";
        const card =
          body || badge || headerBtns.length || blockOps.length
            ? renderPageFormCard(title, body || `<div class="pm-mp-form-empty">请先配置字段或列表信息</div>`, {
                badge: headerBtns.length || blockOps.length ? "" : badge,
                headerBtns,
                footerActions: blockOps.map((name) => ({
                  name,
                  onclick: surfaceOpenOnclick(binds[name]),
                })),
                hideTitle:
                  !title ||
                  /^(表单|表单信息|详情|信息)$/.test(title) ||
                  /出库|入库|扫码|确认/.test(title),
              })
            : "";
        return `${scan ? renderScanSearchBarWeui(scan) : ""}${card}`;
      });
    if (!parts.length) {
      return `<div class="pm-mp-form-empty">请先配置表单分块与字段</div>`;
    }
    return `<div class="pm-mp-form-sections">${parts.join("\n")}</div>`;
  }

  const { badge, fields: afterBadge } = takeStatusBadge(b.fields || []);
  const { scan, fields } = takeScanSearchField(afterBadge);
  const lists = b.lists || [];
  const blockOps = (b.blockActions || [])
    .map((a) => String(a).trim())
    .filter(Boolean);
  const binds = b.blockActionModals || {};
  const headerBtn = blockOps.length
    ? ""
    : lists
        .flatMap((l) => l.toolbarActions || [])
        .map((a) => String(a).trim())
        .filter(Boolean)[0];
  const fieldsHtml = renderPageFormFieldsWeui(fields);
  const listsHtml = lists
    .map((l, i) =>
      renderPageFormListWeui(l, {
        skipToolbarAction: i === 0 ? headerBtn : "",
      }),
    )
    .join("\n");
  if (!fieldsHtml && !listsHtml && !scan) {
    return `<div class="pm-mp-form-empty">请先配置表单字段或列表信息</div>`;
  }
  const formTitle = String(b.title || "").trim();
  // 参考图无卡片大标题：通用「表单/表单信息」不显示；出库类页也不强行加标题
  const hideTitle =
    !formTitle ||
    /^(表单|表单信息|详情|信息)$/.test(formTitle) ||
    /出库|入库|扫码|确认/.test(formTitle);
  // 出库类页即使没有 SKU 字段，也补一条顶栏扫码占位（对齐参考图）
  const scanOrFallback =
    scan ||
    (/出库|入库|扫码/.test(formTitle)
      ? ({
          id: "scan-fallback",
          label: "ERP-SKU",
          control: "input" as const,
          sample: "",
        } as BuilderQueryField)
      : null);
  const card = renderPageFormCard(
    hideTitle ? "" : formTitle,
    fieldsHtml || listsHtml
      ? `${fieldsHtml}${listsHtml}`
      : `<div class="pm-mp-form-empty">请先配置表单字段或列表信息</div>`,
    {
      badge: headerBtn || blockOps.length ? "" : badge,
      headerBtn,
      footerActions: blockOps.map((name) => ({
        name,
        onclick: surfaceOpenOnclick(binds[name]),
      })),
      hideTitle,
    },
  );
  return `<div class="pm-mp-form-sections">${scanOrFallback ? renderScanSearchBarWeui(scanOrFallback) : ""}${card}</div>`;
}

export function renderDetailBodyWeui(
  b: Extract<BuilderBlock, { type: "detail" }>,
  _fieldsPerRow?: BuilderFieldsPerRow,
): string {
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
        const fieldsHtml = (s.fields || []).length
          ? renderWeuiFormFields(s.fields || [])
          : "";
        const listsHtml = (s.lists || [])
          .map((l) => renderPageFormListWeui(l))
          .join("\n");
        return `<div class="pm-weui-section"><div class="pm-weui-cells-title">${esc(title)}</div>${fieldsHtml}${listsHtml}</div>`;
      });
    if (!parts.length) {
      return `<div class="pm-weui-cells-tips">请先配置表单分块与字段</div>`;
    }
    return parts.join("\n");
  }
  const fieldsHtml = (b.fields || []).length
    ? renderWeuiFormFields(b.fields || [])
    : "";
  const listsHtml = (b.lists || [])
    .map((l) => renderPageFormListWeui(l))
    .join("\n");
  if (!fieldsHtml && !listsHtml) {
    return `<div class="pm-weui-cells-tips">请先配置表单字段或列表信息</div>`;
  }
  return `${fieldsHtml}${listsHtml}`;
}

export function renderDetailInnerWeui(
  b: Extract<BuilderBlock, { type: "detail" }>,
  surfaceId: string,
): string {
  const closeId = surfaceId || b.id;
  const actions = (b.actions || []).length ? b.actions : ["返回"];
  const footer = actions
    .map((name, i) => {
      const isBack = /返回|关闭|取消/.test(name);
      const cls = isBack
        ? "pm-weui-btn pm-weui-btn-default"
        : i === actions.length - 1
          ? "pm-weui-btn pm-weui-btn-primary"
          : "pm-weui-btn pm-weui-btn-default";
      return `<button type="button" class="${cls}" onclick="closeModal('${esc(closeId)}')">${esc(name)}</button>`;
    })
    .join("\n  ");
  return `<div class="pm-weui-pageform" role="dialog">
  <div class="pm-weui-pageform-hd">
    <strong>${esc(b.title || "表单")}</strong>
    <span class="pm-weui-halfscreen-close" onclick="closeModal('${esc(closeId)}')" aria-label="关闭">&times;</span>
  </div>
  <div class="pm-weui-pageform-bd">${renderDetailBodyWeui(b)}</div>
  <div class="pm-weui-btn-area pm-weui-pageform-ft">
  ${footer}
  </div>
</div>`;
}

export function renderDetailPageMainWeui(
  b: Extract<BuilderBlock, { type: "detail" }>,
  parentScreenId?: string | null,
  surfaceOpenOnclick: (id: string | null | undefined) => string = () => "",
): string {
  const parent = String(parentScreenId || "").trim();
  const actions = (b.actions || []).length ? b.actions : ["返回"];
  const footer = actions
    .map((name, i) => {
      const isBack = /返回|关闭|取消/.test(name);
      const cls = isBack
        ? "pm-weui-btn pm-weui-btn-default"
        : i === actions.length - 1
          ? "pm-weui-btn pm-weui-btn-primary"
          : "pm-weui-btn pm-weui-btn-default";
      const onclick = parent
        ? ` onclick="switchScreen('${esc(parent)}')"`
        : "";
      return `<button type="button" class="${cls}"${onclick}>${esc(name)}</button>`;
    })
    .join("\n  ");
  return `<div class="pm-form-page pm-weui-pageform pm-mp-form-page pm-block" data-pm-block-id="${esc(b.id)}" data-pm-block-type="detail" data-pm-interact="page">
  <div class="pm-weui-pageform-bd pm-mp-form-bd">${renderDetailBodyPageWeui(b, surfaceOpenOnclick)}</div>
  <div class="pm-weui-btn-area pm-weui-pageform-ft pm-mp-form-ft">
  ${footer}
  </div>
</div>`;
}

/** WeUI 相关注入样式（挂在 BUILDER_CSS） */
export const WEUI_BUILDER_CSS = `
/* —— 微信小程序 WeUI 观感（仅 mobile） —— */
.screen[data-pm-platform="mobile"]{
  --weui-BG-0:#ededed;--weui-BG-2:#fff;--weui-FG-0:rgba(0,0,0,.9);--weui-FG-1:rgba(0,0,0,.55);
  --weui-FG-2:rgba(0,0,0,.3);--weui-BRAND:#07c160;--weui-LINK:#576b95;--weui-BORDER:rgba(0,0,0,.1);
  --weui-DANGER:#fa5151;
}
.screen[data-pm-builder="1"][data-pm-platform="mobile"].active{
  display:flex !important;flex-direction:column;background:var(--weui-BG-0) !important;
  align-items:stretch;justify-content:stretch;padding:0 !important;
}
.pm-mobile-shell{
  width:100%;max-width:100%;height:100%;max-height:100%;flex:1;min-height:0;
  display:flex;flex-direction:column;background:var(--weui-BG-0,#ededed);border-radius:0;overflow:hidden;
  box-shadow:none;border:0;box-sizing:border-box;
}
.pm-mobile-status{
  flex-shrink:0;display:flex;justify-content:space-between;padding:10px 18px 6px;font-size:12px;color:#111;font-weight:600;background:#fff;
}
.pm-mobile-topbar{
  flex-shrink:0;display:grid;grid-template-columns:56px 1fr 56px;align-items:center;
  min-height:44px;padding:0 4px;background:#fff;border-bottom:1px solid var(--weui-BORDER,rgba(0,0,0,.1));
  font-size:17px;font-weight:500;color:var(--weui-FG-0,#111);box-sizing:border-box;
}
.pm-mobile-back,.pm-mobile-back-slot,.pm-mobile-topbar-trail{
  display:flex;align-items:center;justify-content:center;width:44px;height:44px;box-sizing:border-box;
}
.pm-mobile-back{color:#000;cursor:default;user-select:none}
.pm-mobile-back svg{display:block}
.pm-mobile-title{
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;
  text-align:center;justify-self:stretch;cursor:default;user-select:none;padding:4px 6px;box-sizing:border-box;
}
.pm-mobile-main{
  flex:1;min-height:0;overflow:auto;padding:0 0 12px;box-sizing:border-box;background:var(--weui-BG-0,#ededed);
}
.pm-mobile-tabbar{
  flex-shrink:0;display:flex;border-top:1px solid var(--weui-BORDER,rgba(0,0,0,.1));background:rgba(255,255,255,.96);
  min-height:50px;padding-bottom:env(safe-area-inset-bottom,0);
}
.pm-mobile-tabbar .pm-tab-item{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
  font-size:10px;color:rgba(0,0,0,.5);padding:6px 2px 4px;box-sizing:border-box;cursor:default;user-select:none;min-width:0;
}
.pm-mobile-tabbar .pm-tab-icon{
  width:24px;height:24px;border-radius:6px;background:rgba(0,0,0,.12);display:block;flex-shrink:0;
}
.pm-mobile-tabbar .pm-tab-item.is-active{color:var(--weui-BRAND,#07c160)}
.pm-mobile-tabbar .pm-tab-item.is-active .pm-tab-icon{background:var(--weui-BRAND,#07c160)}
.pm-mobile-tabbar .pm-tab-text{
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;line-height:1.2;
}

.screen[data-pm-platform="mobile"] .pm-weui-panel{margin:0 0 8px;background:transparent}
.screen[data-pm-platform="mobile"] .pm-block.card{background:transparent;box-shadow:none;border-radius:0;padding:0;margin:0 0 8px}
/* 小程序查询条（状态+搜索+筛选，对齐参考图） */
.pm-mq{position:relative;margin:0 0 8px;background:#fff;z-index:4}
.pm-mq-empty{padding:12px;border-bottom:1px solid rgba(0,0,0,.06)}
.pm-mq-empty-tip{font-size:13px;text-align:center}
.pm-mq-bar{
  display:flex;align-items:center;gap:8px;padding:10px 12px;box-sizing:border-box;
  border-bottom:1px solid rgba(0,0,0,.06);
}
.pm-mq-bar-label{flex:1;min-width:0;font-size:14px;color:rgba(0,0,0,.65)}
.pm-shortcut-empty,.pm-cardlist-empty{padding:16px 8px;text-align:center;font-size:13px}
.pm-mq-status{
  appearance:none;border:0;background:transparent;padding:0;margin:0;cursor:pointer;
  display:inline-flex;align-items:center;gap:2px;flex-shrink:0;max-width:96px;
  color:#2f6bff;font-size:14px;font-weight:500;line-height:1.2;
}
.pm-mq-status-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-mq-status-caret{display:inline-flex;color:#2f6bff;transition:transform .15s ease}
.pm-mq.is-status-open .pm-mq-status-caret{transform:rotate(180deg)}
.pm-mq-search{
  flex:1;min-width:0;display:flex;align-items:center;gap:6px;height:34px;padding:0 10px;
  background:#f3f4f6;border-radius:8px;box-sizing:border-box;
}
.pm-mq-search-icon{display:inline-flex;color:rgba(0,0,0,.35);flex-shrink:0}
.pm-mq-search-input{
  flex:1;min-width:0;border:0;outline:none;background:transparent;font-size:13px;color:#111;
  line-height:1.3;padding:0;
}
.pm-mq-search-input::placeholder{color:rgba(0,0,0,.35)}
.pm-mq-filter-btn{
  appearance:none;border:0;background:transparent;padding:4px;margin:0;cursor:pointer;
  display:inline-flex;align-items:center;justify-content:center;color:rgba(0,0,0,.55);flex-shrink:0;
}
.pm-mq.is-filter-open .pm-mq-filter-btn{color:#2f6bff}
.pm-mq-status-panel,.pm-mq-filter-panel{
  display:none;background:#fff;border-bottom:1px solid rgba(0,0,0,.06);
  box-shadow:0 8px 20px rgba(40,60,100,.08);
}
.pm-mq.is-status-open .pm-mq-status-panel{display:block}
.pm-mq.is-filter-open .pm-mq-filter-panel{display:block}
.pm-mq-opt-list{padding:0 0 4px}
.pm-mq-opt{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:14px 16px;font-size:15px;color:rgba(0,0,0,.85);cursor:pointer;user-select:none;
  border-top:1px solid rgba(0,0,0,.06);box-sizing:border-box;
}
.pm-mq-opt:first-child{border-top:0}
.pm-mq-opt-check{display:none;color:#2f6bff;flex-shrink:0}
.pm-mq-opt.is-active{color:#2f6bff}
.pm-mq-opt.is-active .pm-mq-opt-check{display:inline-flex}
.pm-mq-panel-actions{
  display:flex;justify-content:flex-end;gap:10px;padding:12px 16px 14px;box-sizing:border-box;
}
.pm-mq-btn{
  appearance:none;margin:0;min-width:72px;height:32px;padding:0 16px;border-radius:6px;
  font-size:14px;line-height:30px;cursor:pointer;box-sizing:border-box;
}
.pm-mq-btn-cancel{background:#fff;border:1px solid rgba(0,0,0,.15);color:rgba(0,0,0,.85)}
.pm-mq-btn-ok{background:#2f6bff;border:1px solid #2f6bff;color:#fff}
.pm-mq-filter-title{
  padding:12px 16px 4px;font-size:13px;color:rgba(0,0,0,.45);font-weight:500;
}
.pm-mq-extra-list{padding:4px 0}
.pm-mq-extra-row{
  display:flex;align-items:center;gap:12px;padding:12px 16px;
  border-top:1px solid rgba(0,0,0,.06);box-sizing:border-box;
}
.pm-mq-extra-row:first-child{border-top:0}
.pm-mq-extra-label{flex:0 0 88px;font-size:14px;color:rgba(0,0,0,.65)}
.pm-mq-extra-val{flex:1;min-width:0;text-align:right;font-size:14px;color:rgba(0,0,0,.85)}
.pm-mq-extra-input{
  flex:1;min-width:0;border:0;outline:none;background:transparent;text-align:right;
  font-size:14px;color:#111;padding:0;
}
.pm-mq-extra-empty{padding:16px;text-align:center;font-size:13px}
/* 快捷卡片 */
.pm-shortcut-card{
  margin:12px 12px 8px;padding:16px 14px 14px;background:#fff;border-radius:14px;
  box-shadow:0 2px 10px rgba(45,70,110,.06);box-sizing:border-box;
}
.pm-shortcut-title{font-size:16px;font-weight:700;color:#1f2a44;margin:0 0 14px;line-height:1.3}
.pm-shortcut-row{
  display:grid;grid-template-columns:repeat(var(--pm-shortcut-cols,3),minmax(0,1fr));
  gap:12px 4px;align-items:start;
}
.pm-shortcut-item{min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:default;user-select:none}
.pm-shortcut-item.is-linked{cursor:pointer}
.pm-shortcut-icon-wrap{position:relative;width:52px;height:52px}
.pm-shortcut-icon{
  width:52px;height:52px;border-radius:12px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,#f4f8ff 0%,#eaf2ff 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.8);
}
.pm-shortcut-icon svg{display:block}
.pm-shortcut-badge{
  position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;padding:0 5px;
  border-radius:999px;background:linear-gradient(135deg,#ff9a6b,#ff6b4a);
  color:#fff;font-size:11px;font-weight:600;line-height:18px;text-align:center;
  box-sizing:border-box;box-shadow:0 1px 3px rgba(255,90,60,.35);
}
.pm-shortcut-label{font-size:12px;color:#2a3550;text-align:center;line-height:1.25;word-break:break-all}
/* 卡片列表 */
.pm-cardlist{margin:8px 12px;display:flex;flex-direction:column;gap:10px}
.pm-cardlist-item{
  background:#fff;border-radius:10px;overflow:hidden;
  box-shadow:0 1px 4px rgba(40,70,120,.06);border:1px solid rgba(80,120,180,.08);
}
.pm-cardlist-body{padding:14px 14px 10px}
.pm-cardlist-row{display:flex;align-items:flex-start;gap:2px;margin:0 0 8px;font-size:14px;line-height:1.45}
.pm-cardlist-row:last-child{margin-bottom:0}
.pm-cardlist-label{flex:0 0 auto;color:rgba(0,0,0,.55);white-space:nowrap}
.pm-cardlist-val{flex:1;min-width:0;color:rgba(0,0,0,.9);word-break:break-all}
.pm-cardlist-val.is-link{color:#2f6bff;font-weight:600}
.pm-cardlist-foot{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:10px 12px;border-top:1px solid rgba(0,0,0,.06);
}
.pm-cardlist-meta{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
.pm-cardlist-dot{width:8px;height:8px;border-radius:50%;background:#5b8cff;flex-shrink:0}
.pm-cardlist-time{font-size:12px;color:rgba(0,0,0,.35);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pm-cardlist-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}
.pm-cardlist-btn{
  appearance:none;border:0;margin:0;padding:5px 12px;border-radius:6px;font-size:13px;
  color:#2f6bff;background:#eef4ff;cursor:default;line-height:1.3;white-space:nowrap;
}
.pm-cardlist-btn:last-child{background:#f3f4f6;color:#2f6bff}
.pm-weui-cells{
  margin:8px 0;background:var(--weui-BG-2,#fff);position:relative;
  font-size:17px;line-height:1.4;overflow:hidden;
}
.pm-weui-cells:before,.pm-weui-cells:after{
  content:"";position:absolute;left:0;right:0;height:1px;background:var(--weui-BORDER,rgba(0,0,0,.1));
  transform:scaleY(.5);transform-origin:0 0;z-index:1;
}
.pm-weui-cells:before{top:0}
.pm-weui-cells:after{bottom:0}
.pm-weui-cells-title{
  margin:16px 16px 8px;font-size:14px;color:var(--weui-FG-1,rgba(0,0,0,.55));
}
.pm-weui-cells-tips{
  margin:8px 16px 12px;font-size:14px;color:var(--weui-FG-1,rgba(0,0,0,.55));
  display:flex;flex-wrap:wrap;gap:12px;align-items:center;
}
.pm-weui-cell{
  display:flex;align-items:center;padding:12px 16px;position:relative;gap:12px;min-height:48px;box-sizing:border-box;
  color:var(--weui-FG-0,#111);background:#fff;
}
.pm-weui-cell-checkbox{
  flex:0 0 auto;display:flex;align-items:center;justify-content:center;
}
.pm-weui-cell-checkbox input[type="checkbox"]{
  width:16px;height:16px;margin:0;accent-color:#1677ff;pointer-events:none;
}
.pm-weui-cell:not(:last-child):after{
  content:"";position:absolute;left:16px;right:0;bottom:0;height:1px;background:var(--weui-BORDER,rgba(0,0,0,.1));
  transform:scaleY(.5);transform-origin:0 100%;
}
.pm-weui-cell-v{align-items:flex-start;flex-wrap:wrap}
.pm-weui-cell-v .pm-weui-cell-hd{padding-top:4px}
.pm-weui-cell-v .pm-weui-cell-bd{flex:1 1 100%;margin-top:8px}
.pm-weui-cell-hd{flex:0 0 auto;color:var(--weui-FG-0,#111);max-width:42%;word-break:break-all}
.pm-weui-cell-bd{flex:1;min-width:0}
.pm-weui-cell-ft{flex:0 0 auto;color:var(--weui-FG-1,rgba(0,0,0,.55));font-size:17px;text-align:right}
.pm-weui-cell-access .pm-weui-cell-ft{padding-right:16px;position:relative}
.pm-weui-cell-access .pm-weui-cell-ft:after{
  content:"";position:absolute;right:0;top:50%;margin-top:-4px;width:8px;height:8px;
  border-top:1.5px solid #b2b2b2;border-right:1.5px solid #b2b2b2;transform:rotate(45deg);
}
.pm-weui-cell-title{font-size:17px;color:var(--weui-FG-0,#111)}
.pm-weui-cell-desc{margin-top:4px;font-size:14px;color:var(--weui-FG-1,rgba(0,0,0,.55));line-height:1.4}
.pm-weui-input,.pm-weui-input-like{
  width:100%;border:0;outline:0;background:transparent;font-size:17px;color:var(--weui-FG-0,#111);
  text-align:right;padding:0;box-sizing:border-box;
}
.pm-weui-input::placeholder{color:var(--weui-FG-2,rgba(0,0,0,.3))}
.pm-weui-cell.is-disabled .pm-weui-input{color:var(--weui-FG-2,rgba(0,0,0,.3))}
.pm-weui-muted{color:var(--weui-FG-2,rgba(0,0,0,.3)) !important}
.pm-weui-link{
  appearance:none;border:0;background:transparent;color:var(--weui-LINK,#576b95);
  font-size:14px;padding:0;cursor:pointer;
}
.pm-weui-link.is-primary{color:var(--weui-BRAND,#07c160)}
.pm-weui-btn-area{margin:16px 16px 8px;display:flex;flex-direction:column;gap:12px}
.pm-weui-btn-area.pm-action-row{flex-direction:column}
.pm-weui-btn{
  display:block;width:100%;padding:12px 16px;border-radius:8px;font-size:17px;line-height:1.4;
  text-align:center;border:0;cursor:pointer;box-sizing:border-box;
}
.pm-weui-btn-primary{background:var(--weui-BRAND,#07c160);color:#fff}
.pm-weui-btn-default{background:#f2f2f2;color:var(--weui-FG-0,#111)}
.pm-weui-uploader-files{display:flex;flex-wrap:wrap;gap:8px}
.pm-weui-uploader-input-box{
  width:80px;height:80px;box-sizing:border-box;background:#ededed;border-radius:4px;
  display:flex;align-items:center;justify-content:center;color:rgba(0,0,0,.3);font-size:36px;font-weight:300;line-height:1;
}

/* 弹窗：提示居中对话框 / 表单半屏 */
.modal[data-pm-builder="1"][data-pm-platform="mobile"],
.modal.pm-detail[data-pm-builder="1"][data-pm-platform="mobile"]{
  display:none;position:fixed;inset:0;width:100% !important;max-width:100% !important;min-width:0;
  max-height:100%;border-radius:0;background:transparent;overflow:visible;z-index:80;
  box-shadow:none;
}
.modal[data-pm-builder="1"][data-pm-platform="mobile"].show,
.modal.pm-detail[data-pm-builder="1"][data-pm-platform="mobile"].show{display:flex !important;align-items:flex-end;justify-content:center}
.modal[data-pm-builder="1"][data-pm-platform="mobile"]:has(.pm-weui-dialog).show{align-items:center}
.modal-overlay[data-pm-platform="mobile"]{background:rgba(0,0,0,.6)}
.pm-weui-dialog{
  width:min(320px,86vw);background:#fff;border-radius:12px;overflow:hidden;text-align:center;
}
.pm-weui-dialog-hd{padding:32px 24px 16px}
.pm-weui-dialog-title{font-size:17px;font-weight:700;color:var(--weui-FG-0,#111)}
.pm-weui-dialog-bd{padding:0 24px 32px;font-size:15px;color:var(--weui-FG-1,rgba(0,0,0,.55));line-height:1.5;word-wrap:break-word}
.pm-weui-dialog-ft{display:flex;border-top:1px solid var(--weui-BORDER,rgba(0,0,0,.1))}
.pm-weui-dialog-btn{
  flex:1;padding:16px 8px;font-size:17px;text-decoration:none;color:var(--weui-LINK,#576b95);
  position:relative;box-sizing:border-box;
}
.pm-weui-dialog-btn-primary{color:var(--weui-BRAND,#07c160);font-weight:700}
.pm-weui-dialog-btn+.pm-weui-dialog-btn:before{
  content:"";position:absolute;left:0;top:0;bottom:0;width:1px;background:var(--weui-BORDER,rgba(0,0,0,.1));
  transform:scaleX(.5);transform-origin:0 0;
}
.pm-weui-halfscreen,.pm-weui-pageform{
  width:100%;max-height:min(88vh,720px);background:#fff;border-radius:12px 12px 0 0;overflow:hidden;
  display:flex;flex-direction:column;box-sizing:border-box;
}
.pm-weui-halfscreen-hd,.pm-weui-pageform-hd{
  flex-shrink:0;display:flex;align-items:center;justify-content:center;position:relative;
  min-height:56px;padding:12px 48px;box-sizing:border-box;border-bottom:1px solid var(--weui-BORDER,rgba(0,0,0,.1));
}
.pm-weui-halfscreen-title,.pm-weui-pageform-hd strong{font-size:15px;font-weight:700;color:var(--weui-FG-0,#111)}
.pm-weui-halfscreen-close{
  position:absolute;right:12px;top:50%;transform:translateY(-50%);
  width:32px;height:32px;display:flex;align-items:center;justify-content:center;
  font-size:22px;color:rgba(0,0,0,.3);cursor:pointer;line-height:1;
}
.pm-weui-halfscreen-bd,.pm-weui-pageform-bd{flex:1;min-height:0;overflow:auto;background:var(--weui-BG-0,#ededed);padding-bottom:8px}
.pm-weui-halfscreen-ft,.pm-weui-pageform-ft{flex-shrink:0;background:#fff;margin:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0));border-top:1px solid var(--weui-BORDER,rgba(0,0,0,.1))}
.pm-weui-halfscreen-ft .pm-weui-btn,.pm-weui-pageform-ft .pm-weui-btn{width:100%}
.pm-weui-halfscreen-ft,.pm-weui-pageform-ft{display:flex;flex-direction:column;gap:10px}
.screen[data-pm-platform="mobile"] .pm-form-page{
  max-width:none;margin:0;border:none;border-radius:0;box-shadow:none;background:transparent;padding:0;
  display:flex;flex-direction:column;min-height:100%;
}
.screen[data-pm-platform="mobile"] .pm-form-page-head{display:none}
.screen[data-pm-platform="mobile"] .pm-weui-pageform-bd{padding-top:0}
.screen[data-pm-platform="mobile"] .pm-weui-pageform-ft{position:sticky;bottom:0}
.pm-weui-section{margin-bottom:4px}

/* —— 小程序整页表单（对齐样机出库参考图） —— */
.pm-mp-form-page{
  --mp-form-accent:#3d9bff;
  --mp-form-link:#2f8dff;
  --mp-form-navy:#1a3a5c;
  --mp-form-label:#1e3a5f;
  --mp-form-btn:#4aa3ff;
  --mp-form-bg-top:#dceeff;
  --mp-form-bg-mid:#f7fbff;
  --mp-form-bg-bot:#e8f2ff;
}
.pm-mp-form-page.pm-weui-pageform{
  background:linear-gradient(180deg,var(--mp-form-bg-top) 0%,var(--mp-form-bg-mid) 42%,var(--mp-form-bg-bot) 100%) !important;
}
.pm-mp-form-bd{
  background:transparent !important;
  padding:12px 14px 20px !important;
  box-sizing:border-box;
  flex:1;
  min-height:0;
}
.pm-mp-form-sections{display:flex;flex-direction:column;gap:12px}
.pm-mp-form-scan{
  position:relative;display:flex;align-items:center;
  min-height:44px;padding:0 44px 0 16px;box-sizing:border-box;
  background:#fff;border-radius:22px;
  border:1px solid rgba(90,150,220,.28);
  box-shadow:0 2px 10px rgba(70,130,200,.08);
}
.pm-mp-form-scan-input{
  width:100%;border:0;outline:none;background:transparent;margin:0;padding:10px 0;
  font-size:15px;color:var(--mp-form-navy);line-height:1.3;min-width:0;
}
.pm-mp-form-scan-input::placeholder{color:#a8b4c4}
.pm-mp-form-scan-icon{
  position:absolute;right:12px;top:50%;transform:translateY(-50%);
  display:inline-flex;align-items:center;justify-content:center;
  color:var(--mp-form-accent);line-height:0;pointer-events:none;
}
.pm-mp-form-card{
  background:#fff;border-radius:14px;overflow:hidden;
  box-shadow:0 4px 18px rgba(60,110,180,.1);border:0;
}
.pm-mp-form-card-hd{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:16px 18px 4px;box-sizing:border-box;
}
.pm-mp-form-card-title{
  margin:0;padding:0 0 0 10px;position:relative;
  font-size:15px;font-weight:700;color:var(--mp-form-navy);line-height:1.3;
}
.pm-mp-form-card-title:before{
  content:"";position:absolute;left:0;top:2px;bottom:2px;width:3px;border-radius:2px;
  background:var(--mp-form-accent);
}
.pm-mp-form-badge{
  flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;
  min-height:22px;padding:0 10px;border-radius:6px;
  background:linear-gradient(135deg,#6bb8ff,#4aa3ff);color:#fff;
  font-size:12px;font-weight:600;line-height:22px;box-sizing:border-box;
}
.pm-mp-form-outline-btn{
  appearance:none;flex-shrink:0;margin:0;padding:4px 12px;border-radius:6px;
  border:1px solid #7ab8ff;background:#fff;color:var(--mp-form-link);
  font-size:13px;line-height:1.3;cursor:default;white-space:nowrap;box-sizing:border-box;
}
.pm-mp-form-card-bd{padding:10px 18px 16px;box-sizing:border-box}
.pm-mp-form-card-hd + .pm-mp-form-card-bd{padding-top:4px}
.pm-mp-form-card-ft{
  display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;
  padding:0 18px 16px;box-sizing:border-box;
}
.pm-mp-form-row{
  display:flex;align-items:flex-start;gap:8px;margin:0 0 14px;min-width:0;
  font-size:14px;line-height:1.55;box-sizing:border-box;
}
.pm-mp-form-row:last-child{margin-bottom:0}
.pm-mp-form-row.is-edit{align-items:center}
.pm-mp-form-row.is-attach,
.pm-mp-form-row.is-radio{align-items:flex-start}
.pm-mp-form-row.is-attach .pm-mp-form-label,
.pm-mp-form-row.is-radio .pm-mp-form-label{padding-top:6px}
.pm-mp-radio-group{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;min-height:32px}
.pm-mp-radio{
  display:inline-flex;align-items:center;gap:6px;margin:0;font-size:14px;color:var(--mp-form-navy);cursor:pointer;user-select:none;
}
.pm-mp-radio input{margin:0;accent-color:#1677ff;cursor:pointer}
.pm-weui-radio-group{display:flex;flex-wrap:wrap;gap:10px 14px;padding:4px 0}
.pm-weui-check-label{
  display:inline-flex;align-items:center;gap:6px;margin:0;font-size:14px;color:rgba(0,0,0,.9);cursor:pointer;
}
.pm-weui-check-label .pm-weui-check{margin:0;accent-color:#07c160}
.pm-weui-check-text{line-height:1.4}
.pm-mp-form-label{
  flex:0 0 auto;max-width:46%;color:var(--mp-form-label);font-weight:700;white-space:nowrap;
}
.pm-mp-form-label .pm-required{color:#fa5151;margin-right:2px}
.pm-mp-form-label .pm-col-help,.pm-mp-form-list .pm-col-help{
  display:inline-flex;align-items:center;justify-content:center;
  width:14px;height:14px;margin-left:4px;border-radius:50%;
  border:1px solid #bfbfbf;color:#8c8c8c;font-size:10px;font-weight:600;
  line-height:1;cursor:help;position:relative;vertical-align:middle;
  box-sizing:border-box;user-select:none;background:#fff;
}
.pm-mp-form-label .pm-col-help:hover,.pm-mp-form-label .pm-col-help:focus,
.pm-mp-form-list .pm-col-help:hover,.pm-mp-form-list .pm-col-help:focus{
  color:#1677ff;border-color:#1677ff;outline:none;
}
.pm-mp-form-label .pm-col-help::after,.pm-mp-form-list .pm-col-help::after{
  content:none!important;display:none!important;
}
.pm-mp-form-val{flex:1;min-width:0;color:var(--mp-form-navy);word-break:break-all;font-weight:500}
.pm-mp-form-val.is-link{color:var(--mp-form-link);font-weight:600}
.pm-mp-form-control{flex:1;min-width:0}
.pm-mp-form-box{
  display:flex;align-items:center;gap:6px;min-height:32px;padding:4px 10px;
  border:1px solid #d5dde8;border-radius:5px;background:#fff;box-sizing:border-box;
}
.pm-mp-form-box.has-clear{padding-right:6px}
.pm-mp-form-box.is-select{justify-content:space-between}
.pm-mp-form-box-val{flex:1;min-width:0;color:var(--mp-form-navy);font-size:14px}
.pm-mp-form-ph{color:#b0bac8;font-size:13px}
.pm-mp-form-sep{color:rgba(0,0,0,.35);font-size:13px;flex-shrink:0}
.pm-mp-form-input{
  width:100%;border:0;outline:none;background:transparent;padding:0;margin:0;
  font-size:14px;color:var(--mp-form-navy);line-height:1.4;min-width:0;
}
.pm-mp-form-input::placeholder{color:#b0bac8}
.pm-mp-form-clear{
  flex-shrink:0;width:18px;height:18px;border-radius:50%;
  display:inline-flex;align-items:center;justify-content:center;
  background:#c5cad3;color:#fff;font-size:12px;line-height:1;cursor:default;
}
.pm-mp-form-caret{
  flex-shrink:0;width:0;height:0;margin-left:4px;
  border-left:5px solid transparent;border-right:5px solid transparent;
  border-top:6px solid #9aa3b2;
}
.pm-mp-form-list{margin-top:8px}
.pm-weui-pageform-bd .pm-mp-form-list{margin-top:12px}
.pm-mp-form-list-hd{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  margin:0 0 8px;font-size:13px;color:rgba(0,0,0,.55);
}
.pm-mp-form-list-actions{display:flex;gap:8px;align-items:center}
.pm-mp-form-list-item{
  padding:8px 0;border-top:1px solid rgba(0,0,0,.06);
}
.pm-mp-form-list-item:first-of-type{border-top:0;padding-top:0}
.pm-mp-form-row-actions{
  display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px;
  margin-top:6px;padding-top:4px;
}
.pm-mp-form-link-btn{
  appearance:none;border:0;margin:0;padding:0;background:transparent;
  color:var(--mp-form-link);font-size:13px;line-height:1.3;cursor:default;
}
.pm-mp-form-pick-btn{
  appearance:none;border:0;margin:0;padding:0;background:transparent;
  color:#1677ff;font-size:14px;line-height:1.4;cursor:default;font-weight:400;
}
.pm-mp-form-empty{
  padding:16px 8px;text-align:center;font-size:13px;color:rgba(0,0,0,.35);
}
.pm-mp-form-ft{
  display:flex !important;flex-direction:row !important;gap:0 !important;
  padding:0 !important;margin:0 !important;border:0 !important;
  background:transparent !important;
  box-shadow:none !important;
}
.pm-mp-form-ft .pm-weui-btn{
  width:100%;flex:1;margin:0;border-radius:0;min-height:52px;
  font-size:17px;font-weight:600;letter-spacing:.04em;
}
.pm-mp-form-ft .pm-weui-btn-primary,
.pm-mp-form-page .pm-mp-form-ft .pm-weui-btn-primary{
  background:var(--mp-form-btn) !important;
  border-color:var(--mp-form-btn) !important;
  color:#fff !important;
}
.pm-mp-form-ft .pm-weui-btn-default{
  background:#fff !important;color:var(--mp-form-navy) !important;
  border:1px solid #d0d7e2 !important;
}
.screen[data-pm-platform="mobile"] .pm-mp-form-page.pm-weui-pageform{
  display:flex;flex-direction:column;min-height:100%;
}
.screen[data-pm-platform="mobile"] .pm-mp-form-ft{position:sticky;bottom:0;z-index:2}

/* —— 开启 SN 出库：扫码 + SN 列表（对齐销售出库参考图） —— */
.pm-mp-sn-count{
  margin:14px 0 6px;font-size:14px;font-weight:700;color:var(--mp-form-label);line-height:1.4;
}
.pm-mp-sn-list{margin:4px 0 0;padding:0;list-style:none}
.pm-mp-sn-item{
  display:flex;align-items:center;gap:10px;min-height:44px;
  padding:10px 0;border-top:1px solid rgba(0,0,0,.06);box-sizing:border-box;
}
.pm-mp-sn-item:first-child{border-top:0;padding-top:4px}
.pm-mp-sn-code{
  flex:1;min-width:0;font-size:13px;line-height:1.4;color:var(--mp-form-navy);
  word-break:break-all;font-weight:500;
}
.pm-mp-sn-del{
  appearance:none;flex-shrink:0;width:28px;height:28px;margin:0;padding:0;
  border:0;border-radius:50%;background:transparent;color:#fa5151;
  display:inline-flex;align-items:center;justify-content:center;
  font-size:20px;line-height:1;cursor:default;
}
.pm-mp-sn-del:hover{background:rgba(250,81,81,.08)}

/* AI / 历史移动端弹窗使用 modal-header/body/footer，必须保留。
   WeUI 组件使用独立的 pm-weui-* 类，不应隐藏其他弹窗的内容。 */
`;
