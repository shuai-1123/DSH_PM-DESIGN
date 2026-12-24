import {authoredOverlayPanelIds,repairLegacyOverlayPanelWrapping} from "../../web/src/prototypeOverlayOwnership.js";
/**
 * 弹窗视觉底线：千问常把 `.modal` 写成全屏遮罩，却把标题/按钮直接放在遮罩里，
 * 打开后内容会散落全屏。统一成「遮罩 + 白底面板」，并补专用 CSS。
 */

import { absorbCssIntoDocument, listPrototypeSurfacesDeep } from "./prototypeSafety.js";

const BASELINE_MARK = "pm-overlay-baseline";
const DIALOG_CLASS = "modal-dialog";

function escapeRegExp(value: string): string {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function documentCss(html: string): string {
  return [...String(html || "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => match[1] || "")
    .join("\n");
}

function hasInnerPanel(modalHtml: string): boolean {
  return /class=["'][^"']*\b(?:modal-dialog|modal-content|modal-panel|dialog|drawer-panel)\b/i.test(
    modalHtml,
  );
}

function looksLikeDirectPanelChildren(modalHtml: string): boolean {
  const inner = String(modalHtml || "")
    .replace(/^<[^>]+>/, "")
    .replace(/<\/[^>]+>\s*$/, "");
  return /class=["'][^"']*\bmodal-(?:header|body|footer|title)\b/i.test(inner);
}

function wrapModalInnerWithDialog(modalHtml: string): string {
  if (hasInnerPanel(modalHtml) || !looksLikeDirectPanelChildren(modalHtml)) {
    return modalHtml;
  }
  const openEnd = modalHtml.indexOf(">");
  if (openEnd < 0) return modalHtml;
  const open = modalHtml.slice(0, openEnd + 1);
  const closeMatch = modalHtml.match(/<\/div>\s*$/i);
  if (!closeMatch) return modalHtml;
  const close = closeMatch[0];
  const inner = modalHtml.slice(openEnd + 1, modalHtml.length - close.length);
  if (!inner.trim()) return modalHtml;
  return `${open}\n  <div class="${DIALOG_CLASS}">${inner}</div>\n${close}`;
}

function modalKindWidth(modalHtml: string): string {
  const kind =
    modalHtml.match(/\bdata-pm-auto-action=["']([^"']+)["']/i)?.[1] ||
    modalHtml.match(/\bdata-title=["']([^"']+)["']/i)?.[1] ||
    "";
  if (/delete|删除/i.test(kind)) return "420px";
  if (/detail|详情/i.test(kind)) return "640px";
  if (/import|导入/i.test(kind)) return "520px";
  return "520px";
}

export function buildOverlayPanelBaselineCss(
  modalId: string,
  width: string,
): string {
  const id = String(modalId || "").trim();
  if (!id) return "";
  const root = `#${id}`;
  // 默认隐藏不要 !important：否则会盖掉模型自己的 .is-open/.visible 等打开类。
  // 打开态才用 !important，用来压过「散落全屏」时残留的错误 display。
  return `/* ${BASELINE_MARK}:${id} */
${root}.modal, ${root}{
  display:none;
  position:fixed;
  inset:0;
  left:0;top:0;right:0;bottom:0;
  width:auto;height:auto;max-width:none;max-height:none;
  transform:none;margin:0;
  background:rgba(15,23,42,.45);
  border-radius:0;box-shadow:none;
  z-index:1000;padding:24px;box-sizing:border-box;
  align-items:center;justify-content:center;
  flex-direction:row;overflow:auto;
}
${root}.modal.show, ${root}.show,
${root}.modal.active, ${root}.active,
${root}.modal.is-open, ${root}.is-open,
${root}.modal.open, ${root}.open,
${root}.modal.visible, ${root}.visible{
  display:flex !important;
}
${root} .${DIALOG_CLASS}{
  background:#fff;border-radius:8px;width:min(${width},92vw);max-height:88vh;
  overflow:auto;box-shadow:0 12px 32px rgba(15,23,42,.2);
  display:flex;flex-direction:column;box-sizing:border-box;
}
${root} .modal-header{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  min-height:52px;padding:14px 20px;border-bottom:1px solid #f0f0f0;box-sizing:border-box;
}
${root} .modal-title{font-size:16px;font-weight:600;color:#1f1f1f;line-height:1.4;}
${root} .close-btn, ${root} .modal-close{
  appearance:none;border:0;background:transparent;color:#8c8c8c;font-size:18px;
  line-height:1;cursor:pointer;padding:4px;border-radius:4px;
}
${root} .modal-body{
  display:block;padding:18px 20px;color:#333;font-size:14px;line-height:1.6;
  grid-template-columns:none;
}
${root} .modal-body .detail-grid{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;
}
${root} .modal-body .detail-label{font-size:12px;color:#8c8c8c;margin-bottom:4px;}
${root} .modal-body .detail-value{color:#1f1f1f;}
${root} .modal-footer{
  display:flex;justify-content:flex-end;align-items:center;gap:8px;
  padding:12px 20px 16px;border-top:1px solid #f0f0f0;box-sizing:border-box;
}
${root} .modal-footer .btn, ${root} .modal-footer button{
  min-height:32px;padding:6px 14px;border-radius:6px;border:1px solid #d9d9d9;
  background:#fff;color:#333;cursor:pointer;font:inherit;white-space:nowrap;
}
${root} .modal-footer .btn.primary, ${root} .modal-footer button.primary{
  background:#1677ff;border-color:#1677ff;color:#fff;
}`;
}

/**
 * 给缺面板的弹窗包上 modal-dialog，并注入遮罩+白底卡片底线样式。
 */
export function ensureOverlayPanelBaseline(html: string): string {
  let next = repairLegacyOverlayPanelWrapping(String(html || ""));
  if (!next.trim()) return next;
  const css = documentCss(next);
  const authoredPanels = authoredOverlayPanelIds(next);
  const patches: string[] = [];

  for (const surface of listPrototypeSurfacesDeep(next)) {
    // Drawer roots are side panels, never modal masks.
    if (surface.kind !== "modal") continue;
    if (!surface.id || authoredPanels.has(surface.id)) continue;

    let surfaceHtml = surface.html;
    // 已有独立遮罩及居中白卡片（即便样式用通用 .modal）时，不能再包装成全屏遮罩。
    const pairedBackdrop = new RegExp(`\\bid=["']${escapeRegExp(surface.id)}Overlay["']`, "i").test(next);
    const centeredPanel = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(([, selector, rules]) => {
      const targetsPanel = selector.split(",").some(part => /^(?:\.modal|#[-\w]+(?:\.modal)?)$/.test(part.trim()) && (part.trim() === ".modal" || part.includes(`#${surface.id}`)));
      return targetsPanel && /left\s*:\s*50%/i.test(rules) && /top\s*:\s*50%/i.test(rules) && /translate\s*\(\s*-50%\s*,\s*-50%\s*\)/i.test(rules) && /width\s*:/i.test(rules);
    });
    if (pairedBackdrop && centeredPanel && !hasInnerPanel(surfaceHtml)) continue;

    // Existing section-based cards have their own backdrop and dimensions.
    // The wrapper helper cannot wrap these; never inject a mask without a panel.
    if (!/^<div\b/i.test(surfaceHtml) && !hasInnerPanel(surfaceHtml)) continue;
    const wrapped = wrapModalInnerWithDialog(surfaceHtml);
    if (wrapped !== surfaceHtml) {
      next = `${next.slice(0, surface.start)}${wrapped}${next.slice(surface.start + surface.html.length)}`;
      surfaceHtml = wrapped;
      // 结构变了，后续 surface 偏移会乱；重新扫描更稳。
      return ensureOverlayPanelBaseline(next);
    }

    if (css.includes(`${BASELINE_MARK}:${surface.id}`)) continue;
    if (!looksLikeDirectPanelChildren(surfaceHtml) && !hasInnerPanel(surfaceHtml)) {
      continue;
    }
    // 已有像样的面板宽高且不是「整屏遮罩直接当卡片」时跳过
    const idRe = escapeRegExp(surface.id);
    const ownRules = [
      ...css.matchAll(
        new RegExp(`#${idRe}(?:\\.modal)?[^{]*\\{[^}]*\\}`, "gi"),
      ),
    ]
      .map((match) => match[0])
      .join("\n");
    const maskAsRoot =
      /(?:width\s*:\s*100%|inset\s*:\s*0|top\s*:\s*0)[\s\S]{0,120}(?:rgba?\(|height\s*:\s*100%)/i.test(
        ownRules,
      ) || !ownRules;
    const hasDialogCss = new RegExp(
      `#${idRe}[^{]*\\.${DIALOG_CLASS}|\\.${DIALOG_CLASS}[^{]*\\{[^}]*background`,
      "i",
    ).test(css);
    if (!maskAsRoot && hasDialogCss) continue;
    if (!maskAsRoot && /background\s*:\s*#fff|background\s*:\s*white/i.test(ownRules) && /width\s*:\s*\d{3}/i.test(ownRules)) {
      continue;
    }

    patches.push(
      buildOverlayPanelBaselineCss(surface.id, modalKindWidth(surfaceHtml)),
    );
  }

  if (!patches.length) return next;
  return absorbCssIntoDocument(next, patches);
}
