/**
 * 侧栏/菜单仅展示：独立页装饰菜单、或跳转目标不存在时，去掉点击跳转，
 * 避免 switchScreen 切到空页把预览弄空白。
 */

const MENU_DISPLAY_STYLE_ID = "pm-menu-display-only-css";

const MENU_DISPLAY_CSS = `<style id="${MENU_DISPLAY_STYLE_ID}">
[data-pm-menu-display-only="1"] a,
[data-pm-menu-display-only="1"] button,
[data-pm-menu-display-only="1"] [role="button"],
[data-pm-menu-display-only="1"] .nav-item,
[data-pm-menu-display-only="1"] .menu-item,
[data-pm-menu-display-only="1"] .menu-btn,
[data-pm-menu-display-only="1"] [class*="menu-item"],
[data-pm-menu-display-only="1"] [class*="nav-item"]{
  pointer-events:none!important;
  cursor:default!important;
  text-decoration:none!important;
}
</style>`;

function collectScreenIds(html: string): Set<string> {
  const ids = new Set<string>();
  const re = /<(section|div)\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const attrs = match[2] || "";
    if (!/\bclass\s*=\s*["'][^"']*\bscreen\b/i.test(attrs)) continue;
    const id = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
    if (id) ids.add(id);
  }
  return ids;
}

function findTagClose(html: string, openEnd: number): number {
  const gt = html.indexOf(">", openEnd);
  return gt < 0 ? -1 : gt + 1;
}

function extractBalanced(
  html: string,
  start: number,
  tag: string,
): { end: number; innerStart: number; openTag: string } | null {
  const openRe = new RegExp(`^<${tag}\\b`, "i");
  if (!openRe.test(html.slice(start))) return null;
  const innerStart = findTagClose(html, start);
  if (innerStart < 0) return null;
  const openTag = html.slice(start, innerStart);
  let depth = 1;
  const re = new RegExp(`</?${tag}\\b[^>]*>`, "gi");
  re.lastIndex = innerStart;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    if (/^<\//.test(match[0])) {
      depth -= 1;
      if (depth === 0) {
        return {
          end: match.index + match[0].length,
          innerStart,
          openTag,
        };
      }
      continue;
    }
    if (!/\/>$/.test(match[0])) depth += 1;
  }
  return null;
}

function navigationTarget(attrs: string): string | null {
  return (
    attrs.match(/\bdata-pm-target\s*=\s*["\']([^"\']+)["\']/i)?.[1] ||
    attrs.match(/\bdata-screen\s*=\s*["']([^"']+)["']/i)?.[1] ||
    attrs.match(
      /\b(?:showScreen|switchScreen|pmOpenBoundSurface)\s*\(\s*["']([^"']+)["']/i,
    )?.[1] ||
    attrs.match(/\bhref\s*=\s*["']#([^"']+)["']/i)?.[1] ||
    null
  );
}

function hasNavigationCue(attrs: string): boolean {
  return Boolean(
    navigationTarget(attrs) ||
      /\bonclick\s*=/i.test(attrs) ||
      /\bhref\s*=\s*["'][^"']+["']/i.test(attrs) ||
      /\bdata-screen\s*=/i.test(attrs),
  );
}

function neutralizeInteractiveAttrs(attrs: string): string {
  let next = attrs
    .replace(/\s*\bonclick\s*=\s*(["'])[\s\S]*?\1/gi, "")
    .replace(/\s*\bdata-screen\s*=\s*(["'])[\s\S]*?\1/gi, "")
    .replace(/\s*\bhref\s*=\s*(["'])[\s\S]*?\1/gi, ' href="#"')
    .replace(/\s*\btabindex\s*=\s*(["'])[\s\S]*?\1/gi, "");
  if (!/\baria-disabled\s*=/i.test(next)) {
    next += ` aria-disabled="true"`;
  } else {
    next = next.replace(
      /\baria-disabled\s*=\s*(["'])[\s\S]*?\1/gi,
      'aria-disabled="true"',
    );
  }
  return next;
}

function neutralizeRegionHtml(region: string): string {
  let next = region;
  if (!/\bdata-pm-menu-display-only\s*=/i.test(next)) {
    next = next.replace(/^<([a-z0-9-]+)\b([^>]*)>/i, (_m, tag: string, attrs: string) => {
      const cleaned = String(attrs || "").replace(
        /\s*\bdata-pm-menu-display-only\s*=\s*(["'])[\s\S]*?\1/gi,
        "",
      );
      return `<${tag}${cleaned} data-pm-menu-display-only="1">`;
    });
  }

  next = next.replace(
    /<(a|button|div|span|li)\b([^>]*)>/gi,
    (full, tag: string, attrs: string) => {
      const raw = String(attrs || "");
      const looksNav =
        hasNavigationCue(raw) ||
        /\b(?:nav-item|menu-item|menu-btn|tab)\b/i.test(raw) ||
        /class\s*=\s*["'][^"']*(?:nav-item|menu-item|menu-btn|tab)[^"']*["']/i.test(
          raw,
        );
      if (!looksNav && !hasNavigationCue(raw)) return full;
      let nextAttrs = neutralizeInteractiveAttrs(raw);
      if (/^button$/i.test(tag) && !/\bdisabled\b/i.test(nextAttrs)) {
        nextAttrs += " disabled";
      }
      return `<${tag}${nextAttrs}>`;
    },
  );
  return next;
}

function regionNeedsDisplayOnly(
  region: string,
  screenIds: Set<string>,
  independentPage: boolean,
): boolean {
  if (independentPage) return true;
  if (/\bdata-pm-menu-display-only\s*=\s*["']1["']/i.test(region)) return true;

  const openTags = [
    ...region.matchAll(/<(a|button|div|span|li)\b([^>]*)>/gi),
  ];
  let hasTarget = false;
  let hasMissing = false;
  let hasLiveClick = false;
  for (const entry of openTags) {
    const attrs = entry[2] || "";
    const target = navigationTarget(attrs);
    if (target) {
      hasTarget = true;
      if (!screenIds.has(target)) hasMissing = true;
    }
    if (
      /\bonclick\s*=/i.test(attrs) ||
      /\bhref\s*=\s*["']#/i.test(attrs) ||
      /\bdata-screen\s*=/i.test(attrs)
    ) {
      hasLiveClick = true;
    }
  }
  if (hasMissing) return true;
  if (hasLiveClick && !hasTarget) return true;
  // 有跳转属性但目标集合为空，或混用：一律收成仅展示，避免点空白
  if (hasLiveClick && hasTarget) {
    // 全部目标都存在时保留可跳转
    return false;
  }
  // 没有跳转的装饰菜单：也收成仅展示，防止 button 误触带来空白
  return /<(button|a)\b/i.test(region);
}

function screenOpenBefore(
  html: string,
  index: number,
): { independent: boolean } {
  const before = html.slice(Math.max(0, index - 2500), index);
  const lastScreen = [...before.matchAll(/<section\b[^>]*\bclass\s*=\s*["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi)].pop();
  if (!lastScreen) {
    const alt = [...before.matchAll(/<(?:section|div)\b[^>]*\bclass\s*=\s*["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi)].pop();
    if (!alt) return { independent: false };
    return {
      independent: /\bdata-pm-independent-page\s*=\s*["']1["']/i.test(alt[0]),
    };
  }
  return {
    independent: /\bdata-pm-independent-page\s*=\s*["']1["']/i.test(
      lastScreen[0],
    ),
  };
}

function ensureMenuDisplayStyle(html: string): string {
  if (html.includes(`id="${MENU_DISPLAY_STYLE_ID}"`)) return html;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${MENU_DISPLAY_CSS}\n</head>`);
  }
  return `${MENU_DISPLAY_CSS}\n${html}`;
}

/**
 * 把需要仅展示的侧栏/主导航收成不可点击，避免切到不存在的页面。
 */
export function ensurePrototypeMenusDisplayOnly(html: string): string {
  const src = String(html || "");
  if (!src.trim()) return src;
  const screenIds = collectScreenIds(src);
  let next = src;
  const regionRe =
    /<(aside)\b[^>]*>|<(nav)\b[^>]*(?:sidebar|side-nav|menu|navigation|aria-label\s*=\s*["'][^"']*菜单)[^>]*>|<(div)\b[^>]*(?:\bclass\s*=\s*["'][^"']*\b(?:sidebar|side-nav|side-menu)\b[^"']*["'])[^>]*>/gi;

  const replacements: Array<{ start: number; end: number; text: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = regionRe.exec(src))) {
    const tag = (match[1] || match[2] || match[3] || "").toLowerCase();
    if (!tag) continue;
    const start = match.index;
    // <aside> is also used for business forms, record details and right panels.
    // Only explicit navigation landmarks can be treated as decorative menus.
    if (tag === "aside" && !/\brole\s*=\s*["']navigation["']|\b(?:class|id)\s*=\s*["'][^"']*\b(?:sidebar|sider|side-nav|side-menu|navigation)\b|\bdata-pm-menu-display-only\s*=|\baria-label\s*=\s*["'][^"']*菜单/i.test(match[0])) continue;
    const extracted = extractBalanced(src, start, tag);
    if (!extracted) continue;
    // aside 也可承载详情抽屉；弹层中的关闭/编辑是业务操作，不能按装饰菜单禁用。
    if (/\brole\s*=\s*["'](?:dialog|alertdialog)["']|\bclass\s*=\s*["'][^"']*\b(?:drawer|modal|dialog|popover)\b|\bdata-parent-screen\s*=/i.test(match[0])) {
      regionRe.lastIndex = extracted.end;
      continue;
    }
    const region = src.slice(start, extracted.end);
    const { independent } = screenOpenBefore(src, start);
    if (!regionNeedsDisplayOnly(region, screenIds, independent)) continue;
    const neutralized = neutralizeRegionHtml(region);
    if (neutralized !== region) {
      replacements.push({ start, end: extracted.end, text: neutralized });
    }
    regionRe.lastIndex = extracted.end;
  }

  if (!replacements.length) {
    // 独立页里只有 span 菜单、没有 aside 匹配时，仍注入样式无妨
    return next;
  }

  for (let i = replacements.length - 1; i >= 0; i -= 1) {
    const item = replacements[i]!;
    next = `${next.slice(0, item.start)}${item.text}${next.slice(item.end)}`;
  }
  return ensureMenuDisplayStyle(next);
}
