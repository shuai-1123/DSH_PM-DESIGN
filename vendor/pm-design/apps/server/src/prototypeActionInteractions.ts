import {repairDuplicateAutoActionBindings} from "../../web/src/prototypeAutoActionRepair.js";
/**
 * 「有操作必有交互」保存期校验与自动补全：
 * - 详情/删除/新增/导入/编辑/导出按钮必须能打开真实存在的弹窗或详情
 * - 缺弹窗就补一个；缺绑定或绑到不存在的 id，就改到可用目标
 */

import { createHash } from "node:crypto";
import { listPrototypeSurfacesDeep, type PrototypeSurface } from "./prototypeSafety.js";

export type ActionKind = "detail" | "delete" | "add" | "import" | "edit" | "export";

const ACTION_TITLE: Record<ActionKind, string> = {
  detail: "详情",
  delete: "删除确认",
  add: "新增",
  import: "导入",
  edit: "编辑",
  export: "导出",
};

export type BrokenActionInteraction = {
  label: string;
  kind: ActionKind;
  screenId: string;
  scope: string;
  reason: string;
};

function escapeAttr(value: string): string {
  return String(value || "").replace(/[&"<>]/g, (char) =>
    ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[char]!,
  );
}

function stripTags(html: string): string {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyActionLabel(label: string): ActionKind | null {
  const text = String(label || "").replace(/\s+/g, "").trim();
  if (!text) return null;
  if (/^(详情|查看详情|查看)$/.test(text)) return "detail";
  if (/^(删除|移除)$/.test(text)) return "delete";
  if (/^(新增|新建|添加)/.test(text)) return "add";
  if (/^导入/.test(text)) return "import";
  if (/^导出/.test(text)) return "export";
  if (/^(编辑|修改)/.test(text)) return "edit";
  return null;
}

function extractOverlayTarget(buttonHtml: string): string {
  const source = String(buttonHtml || "");
  return (
    source.match(
      /\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer|pmOpenBoundSurface)\s*\(\s*['"]([^'"]+)['"]/i,
    )?.[1] ||
    source.match(/\bdata-pm-target=["']([^"']+)["']/i)?.[1] ||
    source.match(/\bhref=["']#([^"']+)["']/i)?.[1] ||
    ""
  );
}

function isInsideScriptOrStyle(source: string, index: number): boolean {
  const before = String(source || "")
    .slice(0, Math.max(0, index))
    .toLowerCase();
  const scriptOpen = before.lastIndexOf("<script");
  const scriptClose = before.lastIndexOf("</script");
  if (scriptOpen > scriptClose) return true;
  const styleOpen = before.lastIndexOf("<style");
  const styleClose = before.lastIndexOf("</style");
  return styleOpen > styleClose;
}

/** 列表页里嵌套的弹窗/抽屉底部「删除」等按钮，不是再开一层弹窗的入口。 */
function isInsideNestedOverlay(source: string, index: number): boolean {
  const before = String(source || "").slice(0, Math.max(0, index));
  const openModal = Math.max(
    before.toLowerCase().lastIndexOf('class="modal'),
    before.toLowerCase().lastIndexOf("class='modal"),
    before.toLowerCase().lastIndexOf(" class=modal"),
  );
  const openDrawer = Math.max(
    before.toLowerCase().lastIndexOf('class="drawer'),
    before.toLowerCase().lastIndexOf("class='drawer"),
  );
  const open = Math.max(openModal, openDrawer);
  if (open < 0) return false;
  const afterOpen = before.slice(open);
  // 粗略：从该 class 起到当前位置，modal/drawer 开标签多于闭标签则仍在内部
  const opens = (afterOpen.match(/<(?:div|section|aside)\b[^>]*\b(?:modal|drawer)\b/gi) || [])
    .length;
  const closes = (afterOpen.match(/<\/(?:div|section|aside)\s*>/gi) || []).length;
  return opens > closes;
}

function listActionButtons(screenHtml: string): Array<{
  full: string;
  index: number;
  label: string;
  kind: ActionKind;
  target: string;
}> {
  const source = String(screenHtml || "");
  const out: Array<{
    full: string;
    index: number;
    label: string;
    kind: ActionKind;
    target: string;
  }> = [];
  const re = /<(button|a)\b[^>]*>[\s\S]*?<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) {
    // 脚本字符串里拼出来的「详情/删除」不是真按钮，不能拿来补弹窗。
    if (isInsideScriptOrStyle(source, match.index)) continue;
    if (isInsideNestedOverlay(source, match.index)) continue;
    const full = match[0];
    const label = stripTags(full);
    const kind = classifyActionLabel(label);
    if (!kind) continue;
    if (/上一页|下一页|关闭|取消|确定|保存|提交|查询|重置|搜索/.test(label)) continue;
    out.push({
      full,
      index: match.index,
      label,
      kind,
      target: extractOverlayTarget(full),
    });
  }
  return out;
}

function lastIndexOutsideScript(
  haystack: string,
  needle: string,
  start: number,
  end: number,
): number {
  let from = end;
  while (from > start) {
    const at = haystack.lastIndexOf(needle, from - 1);
    if (at < 0 || at < start) return -1;
    if (!isInsideScriptOrStyle(haystack, at)) return at;
    from = at;
  }
  return -1;
}

/** 插入点必须在完整标签之外，绝不能插进 `<span <div class="modal"` 这种半截开标签。 */
function isSafeHtmlInsertPoint(html: string, at: number): boolean {
  const pos = Math.max(0, Math.min(Number(at) || 0, html.length));
  const before = html.slice(Math.max(0, pos - 400), pos);
  const lastLt = before.lastIndexOf("<");
  const lastGt = before.lastIndexOf(">");
  if (lastLt > lastGt) return false;
  // 紧跟在未写完的属性残片后也不安全。
  if (/<(?:[a-z][\w:-]*)\s+$/i.test(before)) return false;
  return true;
}

function insertBeforeBodyClose(html: string, block: string): string {
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${block}\n</body>`);
  }
  return `${html}\n${block}\n`;
}

function insertAfterSurface(
  html: string,
  surface: PrototypeSurface,
  block: string,
): string {
  let at = surface.start + surface.html.length;
  if (isInsideScriptOrStyle(html, at) || !isSafeHtmlInsertPoint(html, at)) {
    const close = html.toLowerCase().indexOf("</script>", at);
    if (isInsideScriptOrStyle(html, at) && close >= 0) {
      at = close + "</script>".length;
      if (isSafeHtmlInsertPoint(html, at)) {
        return `${html.slice(0, at)}\n${block}\n${html.slice(at)}`;
      }
    }
    return insertBeforeBodyClose(html, block);
  }
  return `${html.slice(0, at)}\n${block}\n${html.slice(at)}`;
}

function extractBalancedDiv(source: string, start: number): { end: number; html: string } | null {
  if (!/^<div\b/i.test(source.slice(start))) return null;
  let depth = 0;
  const re = /<\/?div\b[^>]*>/gi;
  re.lastIndex = start;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) {
    if (/^<\//.test(match[0])) {
      depth -= 1;
      if (depth === 0) {
        const end = match.index + match[0].length;
        return { end, html: source.slice(start, end) };
      }
      continue;
    }
    if (!/\/>$/.test(match[0])) depth += 1;
  }
  return null;
}

/**
 * 自动补的操作弹窗若被插进其它标签中间（会露出 class="…" 原文、多层弹窗叠在一起），
 * 整段抽出并挂回宿主屏后面。
 */
export function repairMisplacedAutoActionOverlays(html: string): string {
  let next = String(html || "");
  if (!/\bdata-pm-auto-action=/.test(next)) return next;

  const extracted: Array<{ html: string; parentScreenId: string }> = [];
  const takeBlock = (start: number, cutFrom: number) => {
    const block = extractBalancedDiv(next, start);
    if (!block) return false;
    const parent =
      block.html.match(/\bdata-parent-screen=["']([^"']+)["']/i)?.[1]?.trim() ||
      "";
    extracted.push({ html: block.html.trim(), parentScreenId: parent });
    next = `${next.slice(0, cutFrom)}${next.slice(block.end)}`;
    return true;
  };

  const openRe =
    /<div\b[^>]*\bdata-pm-auto-action=["'][^"']+["'][^>]*>/gi;
  let guard = 0;
  while (guard < 40) {
    guard += 1;
    openRe.lastIndex = 0;
    let moved = false;
    let hit: RegExpExecArray | null;
    while ((hit = openRe.exec(next))) {
      const start = hit.index;
      const before = next.slice(Math.max(0, start - 240), start);
      const lastLt = before.lastIndexOf("<");
      const lastGt = before.lastIndexOf(">");
      const insideOpenTag = lastLt > lastGt;
      const brokenPartialTag = /<[a-z][\w:-]*\s+$/i.test(before);
      const brokenAttrBleed = /<(?:span|div|p|td|th|label)\b[^>]*$/i.test(before);
      if (!insideOpenTag && !brokenPartialTag && !brokenAttrBleed) continue;
      let cutFrom = start;
      const partial = before.match(/<[a-z][\w:-]*(?:\s+[^<>]*)?$/i);
      if (partial) cutFrom = start - partial[0].length;
      if (!takeBlock(start, cutFrom)) continue;
      moved = true;
      break;
    }
    if (!moved) break;
  }

  // 半截标签修好后，同一段里连续的自动弹窗仍夹在正文中：
  // 一直抽到「属性漏成可见文字」之前。
  const bleedAt = next.search(
    /(^|>)\s*class="[^"]+"\s+id="[^"]+"/m,
  );
  if (bleedAt >= 0) {
    const windowHtml = next.slice(Math.max(0, bleedAt - 12000), bleedAt);
    const localOpens = [
      ...windowHtml.matchAll(
        /<div\b[^>]*\bdata-pm-auto-action=["'][^"']+["'][^>]*>/gi,
      ),
    ];
    for (const local of localOpens.reverse()) {
      const start = Math.max(0, bleedAt - 12000) + (local.index || 0);
      takeBlock(start, start);
    }
  }

  // 属性漏成可见文字：`class="om-desc__v" id="x" ...&gt;—</div>`
  next = next.replace(
    /(^|>)\s*class="([^"]+)"\s+id="([^"]+)"([^<]*?)(?:&gt;|>)([^<]*)<\/(?:div|span)>/gm,
    (_all, lead: string, cls: string, id: string, rest: string, text: string) => {
      const tag = /\bom-desc__v\b|\bdetail-value\b/i.test(cls) ? "span" : "div";
      const attrs = rest.replace(/&quot;/g, '"').trim();
      return `${lead}<${tag} class="${cls}" id="${id}"${attrs ? ` ${attrs}` : ""}>${text}</${tag}>`;
    },
  );
  // 清掉抽出弹窗后残留的 `</span></div>` 错配闭合
  next = next.replace(
    /(<span\b[^>]*>\s*<\/span>)\s*<\/span>\s*<\/div>/gi,
    "$1",
  );

  if (!extracted.length) return next;

  const surfaces = listPrototypeSurfacesDeep(next);
  const knownIds = existingIds(next);
  const placed = new Set<string>();
  for (const item of extracted) {
    const id = item.html.match(/\bid=["']([^"']+)["']/i)?.[1] || "";
    if (id && (placed.has(id) || knownIds.has(id))) continue;
    if (id) {
      placed.add(id);
      knownIds.add(id);
    }
    const host = surfaces.find(
      (surface) =>
        surface.kind === "screen" &&
        surface.id &&
        surface.id === item.parentScreenId,
    );
    if (host) {
      next = insertAfterSurface(next, host, item.html);
    } else {
      next = insertBeforeBodyClose(next, item.html);
    }
  }
  return next;
}

function existingIds(html: string): Set<string> {
  const ids = new Set<string>();
  for (const match of String(html || "").matchAll(/(?:^|\s)id=["']([^"']+)["']/gi)) {
    if (match[1]) ids.add(match[1]);
  }
  return ids;
}

function modalMatchesKind(surface: PrototypeSurface, kind: ActionKind): boolean {
  const title = String(surface.title || "").trim();
  // 开标签里常有很长 style，前 500 字可能还没到标题；单独抽 modal-title。
  const titled = stripTags(
    surface.html.match(
      /<(?:div|h[1-6]|span)\b[^>]*\b(?:modal-title|drawer-title|dialog-title)\b[^>]*>([\s\S]*?)<\//i,
    )?.[1] || "",
  );
  const head = stripTags(surface.html.slice(0, 1200));
  const id = String(surface.id || "");
  const blob = `${title} ${titled} ${head} ${id}`;
  if (kind === "detail") return /详情|查看|(^|[-_])detail($|[-_])/i.test(blob);
  if (kind === "delete") return /删除|确认删除|移除|(^|[-_])delete($|[-_])/i.test(blob);
  if (kind === "add") return /新增|新建|添加|创建|(^|[-_])(add|create|new)($|[-_])/i.test(blob);
  if (kind === "import") return /导入|(^|[-_])import($|[-_])/i.test(blob);
  if (kind === "export") return /导出|(^|[-_])export($|[-_])/i.test(blob);
  if (kind === "edit") return /编辑|修改|(^|[-_])edit($|[-_])/i.test(blob);
  return false;
}

function pickModalForKind(
  surfaces: PrototypeSurface[],
  scope: string,
  screenId: string,
  kind: ActionKind,
): PrototypeSurface | undefined {
  const sameScope = surfaces.filter(
    (surface) =>
      (surface.kind === "modal" || surface.kind === "drawer") &&
      surface.id &&
      String(surface.scope || "").trim() === scope,
  );
  const owned = sameScope.filter(
    (surface) =>
      !surface.parentScreenId || surface.parentScreenId === screenId,
  );
  const preferredId = `${screenId}-${kind}`;
  const byPreferred =
    owned.find((surface) => surface.id === preferredId) ||
    sameScope.find((surface) => surface.id === preferredId);
  if (byPreferred) return byPreferred;
  // 只按标题/种类匹配复用；不要「同屏只剩一个弹窗就全塞进去」，
  // 否则删除会误绑到详情弹窗。
  return (
    owned.find((surface) => modalMatchesKind(surface, kind)) ||
    sameScope.find((surface) => modalMatchesKind(surface, kind))
  );
}

function buildModalHtml(input: {
  id: string;
  scope: string;
  parentScreenId: string;
  kind: ActionKind;
}): string {
  const title = ACTION_TITLE[input.kind];
  const body =
    input.kind === "delete"
      ? `<p>确认删除该条记录吗？此操作仅用于原型演示。</p>`
      : input.kind === "import"
        ? `<p>按模板整理后上传。支持 .xlsx / .xls。</p><label class="file-upload">点击选择文件，或将文件拖到此处</label>`
        : input.kind === "export"
          ? `<p>确认导出当前列表数据？</p>`
          : `<div class="detail-grid"><div class="detail-item"><div class="detail-label">示例字段</div><div class="detail-value">示例值</div></div></div>`;
  const footer =
    input.kind === "delete"
      ? `<button type="button" class="btn secondary" onclick="closeModal('${escapeAttr(input.id)}')">取消</button><button type="button" class="btn primary" onclick="closeModal('${escapeAttr(input.id)}')">删除</button>`
      : `<button type="button" class="btn primary" onclick="closeModal('${escapeAttr(input.id)}')">关闭</button>`;
  // 遮罩(.modal) + 白底面板(.modal-dialog)：避免千问把 .modal 写成全屏遮罩后，
  // 标题/按钮直接铺在遮罩上散落全屏。
  return `<div class="modal" id="${escapeAttr(input.id)}" data-scope="${escapeAttr(input.scope)}" data-parent-screen="${escapeAttr(input.parentScreenId)}" data-title="${escapeAttr(title)}" data-pm-auto-action="${escapeAttr(input.kind)}">
  <div class="modal-dialog">
    <div class="modal-header"><div class="modal-title">${escapeAttr(title)}</div><button type="button" class="close-btn" onclick="closeModal('${escapeAttr(input.id)}')">×</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-footer">${footer}</div>
  </div>
</div>`;
}

function wireButton(buttonHtml: string, modalId: string): string {
  const openCall = `openModal('${modalId}')`;
  if (/\bonclick\s*=/i.test(buttonHtml)) {
    return buttonHtml.replace(
      /\bonclick\s*=\s*(["'])([\s\S]*?)\1/i,
      (_full, quote: string, code: string) => {
        const nextCode =
          /\b[\w$]*(?:openModal|showModal|openDrawer|pmOpenBoundSurface)\s*\(/i.test(
            code,
          )
            ? code.replace(
                /\b[\w$]*(?:openModal|showModal|openDrawer|pmOpenBoundSurface)\s*\(\s*['"][^'"]*['"]\s*\)/i,
                openCall,
              )
            : `${openCall};${code}`;
        return `onclick=${quote}${nextCode}${quote}`;
      },
    );
  }
  return buttonHtml.replace(/^<(button|a)\b/i, `<$1 onclick="${openCall}"`);
}

function allocateModalId(
  screenId: string,
  kind: ActionKind,
  used: Set<string>,
  existingModalIds: Set<string>,
): string {
  const base = `${screenId}-${kind}`.replace(/\s+/g, "-");
  // 已有同名弹窗时必须复用，禁止再造 -hash 副本（会触发「同一业务弹窗重复定义」）。
  if (existingModalIds.has(base) || !used.has(base)) {
    used.add(base);
    return base;
  }
  const hash = createHash("sha256")
    .update(`${base}:${used.size}`)
    .digest("hex")
    .slice(0, 8);
  const next = `${base}-${hash}`;
  used.add(next);
  return next;
}

/** 列出仍无法点开真实弹窗/详情的操作按钮（校验用）。 */
export function listBrokenActionInteractions(html: string): BrokenActionInteraction[] {
  const source = String(html || "");
  const ids = existingIds(source);
  const surfaces = listPrototypeSurfacesDeep(source);
  const broken: BrokenActionInteraction[] = [];
  for (const screen of surfaces) {
    if (screen.kind !== "screen" || !screen.id) continue;
    for (const button of listActionButtons(screen.html)) {
      if (button.target && ids.has(button.target)) continue;
      broken.push({
        label: button.label,
        kind: button.kind,
        screenId: screen.id,
        scope: String(screen.scope || "").trim(),
        reason: button.target
          ? `打开目标不存在：${button.target}`
          : "缺少点击打开弹窗/详情",
      });
    }
  }
  return broken;
}

function retargetDanglingOverlayCalls(html: string): string {
  const surfaces = listPrototypeSurfacesDeep(html);
  const ids = existingIds(html);
  let next = html;
  const dangling = new Set<string>();
  for (const match of next.matchAll(
    /\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer)\s*\(\s*['"]([^'"]+)['"]/gi,
  )) {
    const id = String(match[1] || "").trim();
    if (id && !ids.has(id)) dangling.add(id);
  }
  for (const missing of dangling) {
    const owner =
      surfaces.find(
        (surface) =>
          (surface.kind === "modal" || surface.kind === "drawer") &&
          surface.id &&
          (surface.html.includes(`'${missing}'`) ||
            surface.html.includes(`"${missing}"`)),
      ) ||
      surfaces.find(
        (surface) =>
          (surface.kind === "modal" || surface.kind === "drawer") &&
          surface.id &&
          /detail|详情/i.test(missing) &&
          modalMatchesKind(surface, "detail"),
      );
    if (!owner?.id) continue;
    const escaped = missing.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    next = next.replace(
      new RegExp(
        `(\\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer)\\s*\\(\\s*['"])${escaped}(['"])`,
        "gi",
      ),
      `$1${owner.id}$2`,
    );
  }
  return next;
}

/**
 * 自动补全操作交互：缺弹窗就建，缺绑定或绑错就改到可用目标。
 * 不要求固定函数名；统一落到预览层已提供的 openModal/closeModal。
 */
export function ensureActionOverlayInteractions(html: string): string {
  let next = repairDuplicateAutoActionBindings(String(html || ""));
  if (!next.trim()) return next;

  for (let round = 0; round < 3; round += 1) {
    const before = next;
    const ids = existingIds(next);
    const surfaces = listPrototypeSurfacesDeep(next);
    const existingModalIds = new Set(
      surfaces
        .filter(
          (surface) =>
            (surface.kind === "modal" || surface.kind === "drawer") &&
            surface.id,
        )
        .map((surface) => surface.id!),
    );
    type PlannedModal = {
      id: string;
      scope: string;
      parentScreenId: string;
      kind: ActionKind;
    };
    const plannedModals: PlannedModal[] = [];
    const plannedIds = new Set<string>();
    const buttonEdits: Array<{
      from: string;
      to: string;
      screenStart: number;
      screenEnd: number;
    }> = [];

    for (const screen of surfaces) {
      if (screen.kind !== "screen" || !screen.id) continue;
      const scope = String(screen.scope || "").trim() || screen.id;
      const buttons = listActionButtons(screen.html);
      if (!buttons.length) continue;
      const modalIdByKind = new Map<ActionKind, string>();

      const ensureKind = (kind: ActionKind): string => {
        const cached = modalIdByKind.get(kind);
        if (cached) return cached;
        const existing = pickModalForKind(surfaces, scope, screen.id!, kind);
        if (existing?.id) {
          modalIdByKind.set(kind, existing.id);
          return existing.id;
        }
        const planned = plannedModals.find(
          (item) => item.parentScreenId === screen.id && item.kind === kind,
        );
        if (planned) {
          modalIdByKind.set(kind, planned.id);
          return planned.id;
        }
        const id = allocateModalId(screen.id!, kind, ids, existingModalIds);
        // 已有同名弹窗：只改绑定，不再插入第二份 HTML。
        if (!existingModalIds.has(id)) {
          plannedIds.add(id);
          plannedModals.push({
            id,
            scope,
            parentScreenId: screen.id!,
            kind,
          });
          existingModalIds.add(id);
        }
        modalIdByKind.set(kind, id);
        return id;
      };

      for (const button of buttons) {
        // An authored handler can open a drawer indirectly, navigate, download
        // or use a delegated listener. Never manufacture a second modal from
        // its label, particularly when this is only a partial page delivery.
        if (/\bonclick\s*=\s*(["'])\s*\S[\s\S]*?\1/i.test(button.full) ||
            /\bdisabled(?:\s|=|>)/i.test(button.full) ||
            /\baddEventListener\s*\(|\.onclick\s*=/.test(next)) continue;
        const targetOk = Boolean(button.target && ids.has(button.target));
        if (targetOk) continue;
        const modalId = ensureKind(button.kind);
        // 行内已是自定义打开函数（如 t2120OpenDelete），且删除/详情弹窗已存在：
        // 只复用弹窗，不改写 onclick，避免误造第二份「删除确认」。
        if (
          /\bonclick\s*=/i.test(button.full) &&
          !button.target &&
          existingModalIds.has(modalId)
        ) {
          continue;
        }
        const wired = wireButton(button.full, modalId);
        if (wired !== button.full) {
          buttonEdits.push({
            from: button.full,
            to: wired,
            screenStart: screen.start,
            screenEnd: screen.start + screen.html.length,
          });
        }
      }
    }

    // 只在真实 DOM 区间替换，且从后往前，避免脚本字符串里的同名按钮被改到。
    for (const edit of buttonEdits.reverse()) {
      const at = lastIndexOutsideScript(
        next,
        edit.from,
        edit.screenStart,
        edit.screenEnd,
      );
      if (at < 0) continue;
      next = `${next.slice(0, at)}${edit.to}${next.slice(at + edit.from.length)}`;
    }

    if (plannedModals.length) {
      const latest = listPrototypeSurfacesDeep(next);
      const latestIds = existingIds(next);
      for (const plan of plannedModals) {
        if (latestIds.has(plan.id)) continue;
        const host = latest.find(
          (surface) =>
            surface.kind === "screen" && surface.id === plan.parentScreenId,
        );
        const block = buildModalHtml(plan);
        if (host) {
          next = insertAfterSurface(next, host, block);
        } else if (/<\/body>/i.test(next)) {
          next = next.replace(/<\/body>/i, `${block}\n</body>`);
        } else {
          next += `\n${block}\n`;
        }
        latestIds.add(plan.id);
      }
    }

    next = retargetDanglingOverlayCalls(next);
    if (next === before) break;
  }

  return next;
}

function overlaySemanticKey(surface: PrototypeSurface): string {
  const titled =
    stripTags(
      surface.html.match(
        /<(?:div|h[1-6]|span)\b[^>]*\b(?:modal-title|drawer-title|dialog-title)\b[^>]*>([\s\S]*?)<\//i,
      )?.[1] || "",
    ) ||
    String(surface.title || "").trim() ||
    stripTags(surface.html.slice(0, 800));
  const title = titled.replace(/\s+/g, "").toLowerCase();
  if (!title) return "";
  return [
    surface.kind,
    String(surface.parentScreenId || "").trim().toLowerCase(),
    String(surface.scope || "").replace(/\s+/g, "").toLowerCase(),
    title.slice(0, 40),
  ].join("\u0000");
}

function overlayKeepScore(surface: PrototypeSurface, html: string): number {
  const id = String(surface.id || "");
  let score = 0;
  if (id && (html.includes(`'${id}'`) || html.includes(`"${id}"`))) score += 100;
  if (id && !/-[a-f0-9]{6,8}$/i.test(id)) score += 40;
  if (!/\bdata-pm-auto-action=/.test(surface.html)) score += 20;
  if (/\bmodal-dialog\b/.test(surface.html)) score += 5;
  score += Math.min(surface.html.length, 4000) / 4000;
  return score;
}

/**
 * 同一宿主、同一范围、同一标题的弹窗只保留一个。
 * 生成或自动补全偶发造出两份「删除确认」时，保存前静默合并，避免甩技术报错给用户。
 */
export function dedupeSemanticPrototypeOverlays(html: string): string {
  let next = String(html || "");
  if (!next.trim()) return next;

  const surfaces = listPrototypeSurfacesDeep(next).filter(
    (surface) => surface.kind === "modal" || surface.kind === "drawer",
  );
  const groups = new Map<string, PrototypeSurface[]>();
  for (const surface of surfaces) {
    const key = overlaySemanticKey(surface);
    if (!key || !surface.id) continue;
    const list = groups.get(key) || [];
    list.push(surface);
    groups.set(key, list);
  }

  const removals: Array<{ start: number; end: number; fromId: string; toId: string }> =
    [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const ranked = [...group].sort(
      (a, b) => overlayKeepScore(b, next) - overlayKeepScore(a, next),
    );
    const keep = ranked[0]!;
    for (const drop of ranked.slice(1)) {
      if (!drop.id || drop.id === keep.id) continue;
      removals.push({
        start: drop.start,
        end: drop.start + drop.html.length,
        fromId: drop.id,
        toId: keep.id!,
      });
    }
  }
  if (!removals.length) return next;

  for (const removal of removals.sort((a, b) => b.start - a.start)) {
    next = `${next.slice(0, removal.start)}${next.slice(removal.end)}`;
    const escaped = removal.fromId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    next = next.replace(
      new RegExp(
        `(\\b(?:openModal|closeModal|showModal|hideModal|openDrawer|closeDrawer|pmOpenBoundSurface)\\s*\\(\\s*['"])${escaped}(['"])`,
        "gi",
      ),
      `$1${removal.toId}$2`,
    );
  }
  return next;
}
