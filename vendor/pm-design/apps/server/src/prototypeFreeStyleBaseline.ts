/**
 * 千问等模型在「自由生成 + 未选样式」时常只交骨架 CSS，页面看起来像浏览器默认裸 HTML。
 * 提示词拦不住时，保存阶段按缺口补齐一份可读的中后台底线样式（不覆盖模型已写规则）。
 */

import { absorbCssIntoDocument, filterCssForSurfaceMarkup, listPrototypeSurfacesDeep } from "./prototypeSafety.js";

export type FreeNoStyleVisualGap =
  | "aside"
  | "header"
  | "button"
  | "control"
  | "table"
  | "scroll";

const BASELINE_MARK = "pm-free-baseline";

function escapeRegExp(value: string): string {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function documentCss(html: string): string {
  return [...String(html || "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => match[1] || "")
    .join("\n");
}

function surfaceScopedCss(css: string, surfaceId: string): string {
  const id = String(surfaceId || "").trim();
  if (!id || !css) return "";
  const re = new RegExp(`#${escapeRegExp(id)}(?![\\w-])[^{]*\\{[^}]*\\}`, "gi");
  return [...css.matchAll(re)].map((match) => match[0]).join("\n");
}

export function detectFreeNoStyleVisualGaps(
  surfaceHtml: string,
  scopedCss: string,
): FreeNoStyleVisualGap[] {
  const html = String(surfaceHtml || "");
  const css = String(scopedCss || "");
  const gaps: FreeNoStyleVisualGap[] = [];
  const hasAside = /<aside\b/i.test(html) || /class=["'][^"']*\b(?:menu|sidebar|side-nav)\b/i.test(html);
  const hasHeader = /<header\b/i.test(html) || /class=["'][^"']*\b(?:tabs|topbar|user-info|user)\b/i.test(html);
  const hasButton = /<button\b/i.test(html);
  const hasControl = /<(?:select|input|textarea)\b/i.test(html);
  const hasTable = /<table\b/i.test(html) || /<(?:th|td)\b/i.test(html);

  // 侧栏底线只认「容器」级宽高/背景：`.menu li.active{background}` 不算已有侧栏样式。
  if (
    hasAside &&
    !/(?:aside|\.sidebar|\.side-nav)(?:[\s.#:[>+~,]|{)[\s\S]{0,160}(?:width\s*:\s*\d|flex\s*:\s*0|background\s*:)/i.test(
      css,
    ) &&
    !/\.menu(?:[\s.#:[>+~,]|{)[\s\S]{0,80}(?:width\s*:\s*\d|flex\s*:\s*0)/i.test(css)
  ) {
    gaps.push("aside");
  }
  if (hasHeader && !/(?:header|\.tabs|\.user-info|\.user|\.topbar)\b[\s\S]{0,120}display\s*:\s*flex/i.test(css)) {
    gaps.push("header");
  }
  if (
    hasButton &&
    !/(?:button|\.btn|\.primary|\.btn-primary|\.btn-secondary)\b[\s\S]{0,180}(?:padding\s*:\s*\d|border-radius\s*:|min-height\s*:)/i.test(
      css,
    )
  ) {
    gaps.push("button");
  }
  if (
    hasControl &&
    !/(?:select|input|textarea|\.search-input|\.search-select)\b[\s\S]{0,180}(?:height\s*:\s*\d|border\s*:|padding\s*:)/i.test(
      css,
    )
  ) {
    gaps.push("control");
  }
  if (
    hasTable &&
    !/(?:\bth\b|\btd\b|\.data-table)\b[\s\S]{0,180}(?:padding\s*:\s*\d|white-space\s*:\s*nowrap)/i.test(
      css,
    )
  ) {
    gaps.push("table");
  }
  if (
    hasTable &&
    !/(?:overflow-x\s*:\s*auto|overflow\s*:\s*auto|min-width\s*:\s*\d{3,})/i.test(css)
  ) {
    gaps.push("scroll");
  }
  return gaps;
}

export function buildFreeNoStyleBaselineCss(
  surfaceId: string,
  gaps: FreeNoStyleVisualGap[],
): string {
  const id = String(surfaceId || "").trim();
  if (!id || !gaps.length) return "";
  const root = `#${id}`;
  const blocks: string[] = [`/* ${BASELINE_MARK}:${id} */`];
  if (gaps.includes("aside")) {
    blocks.push(`${root} aside{
  width:200px;flex:0 0 200px;background:#001529;color:rgba(255,255,255,.85);
  overflow:auto;box-sizing:border-box;
}
${root} aside ul{list-style:none;margin:0;padding:8px 0;}
${root} aside li{padding:10px 16px;cursor:pointer;}
${root} aside li.active{background:#1677ff;color:#fff;font-weight:600;}`);
  }
  if (gaps.includes("header")) {
    blocks.push(`${root} header, ${root} .topbar{
  display:flex;align-items:center;justify-content:space-between;gap:16px;
  min-height:48px;padding:0 16px;background:#fff;border-bottom:1px solid #f0f0f0;
  box-sizing:border-box;
}
${root} .tabs{display:flex;align-items:center;gap:20px;list-style:none;margin:0;padding:0;}
${root} .tabs a, ${root} .tabs li{
  color:#666;text-decoration:none;padding:14px 0;border-bottom:2px solid transparent;cursor:pointer;
}
${root} .tabs a.active, ${root} .tabs li.active{color:#1677ff;border-bottom-color:#1677ff;font-weight:600;}
${root} .user-info, ${root} .user{display:flex;align-items:center;gap:8px;color:#333;white-space:nowrap;}`);
  }
  if (gaps.includes("button")) {
    blocks.push(`${root} button, ${root} .btn{
  appearance:none;-webkit-appearance:none;border:1px solid transparent;border-radius:6px;
  padding:6px 14px;min-height:32px;font:inherit;line-height:1.2;cursor:pointer;
  white-space:nowrap;writing-mode:horizontal-tb;box-sizing:border-box;
}
${root} button.primary, ${root} .btn.primary, ${root} .primary{
  background:#1677ff;color:#fff;border-color:#1677ff;
}
${root} button.secondary, ${root} .btn.secondary, ${root} .secondary{
  background:#fff;color:#333;border-color:#d9d9d9;
}
${root} .btn-action, ${root} .btn-link{
  background:transparent;border:0;color:#1677ff;padding:0 6px;min-height:auto;
}`);
  }
  if (gaps.includes("control")) {
    blocks.push(`${root} select, ${root} input, ${root} textarea{
  height:32px;min-width:0;max-width:100%;box-sizing:border-box;
  border:1px solid #d9d9d9;border-radius:6px;padding:0 10px;background:#fff;font:inherit;color:#333;
}
${root} textarea{height:auto;min-height:72px;padding:8px 10px;}
${root} select{
  appearance:none;-webkit-appearance:none;padding-right:28px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%23666' d='M1 1l5 5 5-5'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 10px center;background-size:12px 8px;
}`);
  }
  if (gaps.includes("table") || gaps.includes("scroll")) {
    blocks.push(`${root} .table-wrap, ${root} .pm-table-scroll, ${root} .data-table-wrap{
  overflow-x:auto;background:#fff;border:1px solid #f0f0f0;border-radius:8px;
}
${root} table, ${root} .data-table{
  width:100%;border-collapse:collapse;background:#fff;table-layout:auto;
}
${root} th, ${root} td{
  padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:left;
  white-space:nowrap;font-size:13px;line-height:1.4;vertical-align:middle;
}
${root} th{background:#fafafa;font-weight:600;color:#333;}
${root} .pagination{display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:12px 0;}`);
  }
  return blocks.join("\n");
}

/**
 * 给 AI 自由生成且样式过稀的 Web 列表页补底线 CSS。
 * 已有较完整样式的页面（规则够多）跳过，避免干扰手建/样式 Skill 稿。
 */
export function ensureFreeNoStyleVisualBaseline(html: string): string {
  let next = String(html || "");
  if (!next.trim()) return next;
  const css = documentCss(next);
  const patches: string[] = [];

  for (const surface of listPrototypeSurfacesDeep(next)) {
    if (surface.kind !== "screen" || !surface.id) continue;
    if (/data-pm-platform=["']mobile["']/i.test(surface.html.slice(0, 280))) continue;
    if (css.includes(`${BASELINE_MARK}:${surface.id}`)) continue;

    // Shared class rules are real authored styles too. Ignore rules explicitly
    // owned by another surface, but do not mistake class-based pages for bare HTML.
    const scoped = surfaceScopedCss(css, surface.id) + "\n" + filterCssForSurfaceMarkup(css, surface.html);
    // 已有较完整页面样式时不注入（例如样式 Skill / 精修稿）
    const ruleCount = (scoped.match(/\{/g) || []).length;
    if (ruleCount >= 40) continue;

    const gaps = detectFreeNoStyleVisualGaps(surface.html, scoped);
    if (!gaps.length) continue;
    // 至少缺按钮/表格/控件之一，或侧栏明显未成形，才补
    if (!gaps.some((gap) => gap === "button" || gap === "table" || gap === "control" || gap === "aside")) {
      continue;
    }
    const baseline = buildFreeNoStyleBaselineCss(surface.id, gaps);
    if (baseline) patches.push(baseline);
  }

  if (!patches.length) return next;
  return absorbCssIntoDocument(next, patches);
}
