"use strict";
/**
 * 侧栏/菜单仅展示：独立页装饰菜单、或跳转目标不存在时，去掉点击跳转，
 * 避免 switchScreen 切到空页把预览弄空白。
 */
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
exports.ensurePrototypeMenusDisplayOnly = ensurePrototypeMenusDisplayOnly;
var MENU_DISPLAY_STYLE_ID = "pm-menu-display-only-css";
var MENU_DISPLAY_CSS = "<style id=\"".concat(MENU_DISPLAY_STYLE_ID, "\">\n[data-pm-menu-display-only=\"1\"] a,\n[data-pm-menu-display-only=\"1\"] button,\n[data-pm-menu-display-only=\"1\"] [role=\"button\"],\n[data-pm-menu-display-only=\"1\"] .nav-item,\n[data-pm-menu-display-only=\"1\"] .menu-item,\n[data-pm-menu-display-only=\"1\"] .menu-btn,\n[data-pm-menu-display-only=\"1\"] [class*=\"menu-item\"],\n[data-pm-menu-display-only=\"1\"] [class*=\"nav-item\"]{\n  pointer-events:none!important;\n  cursor:default!important;\n  text-decoration:none!important;\n}\n</style>");
function collectScreenIds(html) {
    var _a;
    var ids = new Set();
    var re = /<(section|div)\b([^>]*)>/gi;
    var match;
    while ((match = re.exec(html))) {
        var attrs = match[2] || "";
        if (!/\bclass\s*=\s*["'][^"']*\bscreen\b/i.test(attrs))
            continue;
        var id = (_a = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (id)
            ids.add(id);
    }
    return ids;
}
function findTagClose(html, openEnd) {
    var gt = html.indexOf(">", openEnd);
    return gt < 0 ? -1 : gt + 1;
}
function extractBalanced(html, start, tag) {
    var openRe = new RegExp("^<".concat(tag, "\\b"), "i");
    if (!openRe.test(html.slice(start)))
        return null;
    var innerStart = findTagClose(html, start);
    if (innerStart < 0)
        return null;
    var openTag = html.slice(start, innerStart);
    var depth = 1;
    var re = new RegExp("</?".concat(tag, "\\b[^>]*>"), "gi");
    re.lastIndex = innerStart;
    var match;
    while ((match = re.exec(html))) {
        if (/^<\//.test(match[0])) {
            depth -= 1;
            if (depth === 0) {
                return {
                    end: match.index + match[0].length,
                    innerStart: innerStart,
                    openTag: openTag,
                };
            }
            continue;
        }
        if (!/\/>$/.test(match[0]))
            depth += 1;
    }
    return null;
}
function navigationTarget(attrs) {
    var _a, _b, _c, _d;
    return (((_a = attrs.match(/\bdata-pm-target\s*=\s*["\']([^"\']+)["\']/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
        ((_b = attrs.match(/\bdata-screen\s*=\s*["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
        ((_c = attrs.match(/\b(?:showScreen|switchScreen|pmOpenBoundSurface)\s*\(\s*["']([^"']+)["']/i)) === null || _c === void 0 ? void 0 : _c[1]) ||
        ((_d = attrs.match(/\bhref\s*=\s*["']#([^"']+)["']/i)) === null || _d === void 0 ? void 0 : _d[1]) ||
        null);
}
function hasNavigationCue(attrs) {
    return Boolean(navigationTarget(attrs) ||
        /\bonclick\s*=/i.test(attrs) ||
        /\bhref\s*=\s*["'][^"']+["']/i.test(attrs) ||
        /\bdata-screen\s*=/i.test(attrs));
}
function neutralizeInteractiveAttrs(attrs) {
    var next = attrs
        .replace(/\s*\bonclick\s*=\s*(["'])[\s\S]*?\1/gi, "")
        .replace(/\s*\bdata-screen\s*=\s*(["'])[\s\S]*?\1/gi, "")
        .replace(/\s*\bhref\s*=\s*(["'])[\s\S]*?\1/gi, ' href="#"')
        .replace(/\s*\btabindex\s*=\s*(["'])[\s\S]*?\1/gi, "");
    if (!/\baria-disabled\s*=/i.test(next)) {
        next += " aria-disabled=\"true\"";
    }
    else {
        next = next.replace(/\baria-disabled\s*=\s*(["'])[\s\S]*?\1/gi, 'aria-disabled="true"');
    }
    return next;
}
function neutralizeRegionHtml(region) {
    var next = region;
    if (!/\bdata-pm-menu-display-only\s*=/i.test(next)) {
        next = next.replace(/^<([a-z0-9-]+)\b([^>]*)>/i, function (_m, tag, attrs) {
            var cleaned = String(attrs || "").replace(/\s*\bdata-pm-menu-display-only\s*=\s*(["'])[\s\S]*?\1/gi, "");
            return "<".concat(tag).concat(cleaned, " data-pm-menu-display-only=\"1\">");
        });
    }
    next = next.replace(/<(a|button|div|span|li)\b([^>]*)>/gi, function (full, tag, attrs) {
        var raw = String(attrs || "");
        var looksNav = hasNavigationCue(raw) ||
            /\b(?:nav-item|menu-item|menu-btn|tab)\b/i.test(raw) ||
            /class\s*=\s*["'][^"']*(?:nav-item|menu-item|menu-btn|tab)[^"']*["']/i.test(raw);
        if (!looksNav && !hasNavigationCue(raw))
            return full;
        var nextAttrs = neutralizeInteractiveAttrs(raw);
        if (/^button$/i.test(tag) && !/\bdisabled\b/i.test(nextAttrs)) {
            nextAttrs += " disabled";
        }
        return "<".concat(tag).concat(nextAttrs, ">");
    });
    return next;
}
function regionNeedsDisplayOnly(region, screenIds, independentPage) {
    if (independentPage)
        return true;
    if (/\bdata-pm-menu-display-only\s*=\s*["']1["']/i.test(region))
        return true;
    var openTags = __spreadArray([], region.matchAll(/<(a|button|div|span|li)\b([^>]*)>/gi), true);
    var hasTarget = false;
    var hasMissing = false;
    var hasLiveClick = false;
    for (var _i = 0, openTags_1 = openTags; _i < openTags_1.length; _i++) {
        var entry = openTags_1[_i];
        var attrs = entry[2] || "";
        var target = navigationTarget(attrs);
        if (target) {
            hasTarget = true;
            if (!screenIds.has(target))
                hasMissing = true;
        }
        if (/\bonclick\s*=/i.test(attrs) ||
            /\bhref\s*=\s*["']#/i.test(attrs) ||
            /\bdata-screen\s*=/i.test(attrs)) {
            hasLiveClick = true;
        }
    }
    if (hasMissing)
        return true;
    if (hasLiveClick && !hasTarget)
        return true;
    // 有跳转属性但目标集合为空，或混用：一律收成仅展示，避免点空白
    if (hasLiveClick && hasTarget) {
        // 全部目标都存在时保留可跳转
        return false;
    }
    // 没有跳转的装饰菜单：也收成仅展示，防止 button 误触带来空白
    return /<(button|a)\b/i.test(region);
}
function screenOpenBefore(html, index) {
    var before = html.slice(Math.max(0, index - 2500), index);
    var lastScreen = __spreadArray([], before.matchAll(/<section\b[^>]*\bclass\s*=\s*["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi), true).pop();
    if (!lastScreen) {
        var alt = __spreadArray([], before.matchAll(/<(?:section|div)\b[^>]*\bclass\s*=\s*["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi), true).pop();
        if (!alt)
            return { independent: false };
        return {
            independent: /\bdata-pm-independent-page\s*=\s*["']1["']/i.test(alt[0]),
        };
    }
    return {
        independent: /\bdata-pm-independent-page\s*=\s*["']1["']/i.test(lastScreen[0]),
    };
}
function ensureMenuDisplayStyle(html) {
    if (html.includes("id=\"".concat(MENU_DISPLAY_STYLE_ID, "\"")))
        return html;
    if (/<\/head>/i.test(html)) {
        return html.replace(/<\/head>/i, "".concat(MENU_DISPLAY_CSS, "\n</head>"));
    }
    return "".concat(MENU_DISPLAY_CSS, "\n").concat(html);
}
/**
 * 把需要仅展示的侧栏/主导航收成不可点击，避免切到不存在的页面。
 */
function ensurePrototypeMenusDisplayOnly(html) {
    var src = String(html || "");
    if (!src.trim())
        return src;
    var screenIds = collectScreenIds(src);
    var next = src;
    var regionRe = /<(aside)\b[^>]*>|<(nav)\b[^>]*(?:sidebar|side-nav|menu|navigation|aria-label\s*=\s*["'][^"']*菜单)[^>]*>|<(div)\b[^>]*(?:\bclass\s*=\s*["'][^"']*\b(?:sidebar|side-nav|side-menu)\b[^"']*["'])[^>]*>/gi;
    var replacements = [];
    var match;
    while ((match = regionRe.exec(src))) {
        var tag = (match[1] || match[2] || match[3] || "").toLowerCase();
        if (!tag)
            continue;
        var start = match.index;
        // <aside> is also used for business forms, record details and right panels.
        // Only explicit navigation landmarks can be treated as decorative menus.
        if (tag === "aside" && !/\brole\s*=\s*["']navigation["']|\b(?:class|id)\s*=\s*["'][^"']*\b(?:sidebar|sider|side-nav|side-menu|navigation)\b|\bdata-pm-menu-display-only\s*=|\baria-label\s*=\s*["'][^"']*菜单/i.test(match[0]))
            continue;
        var extracted = extractBalanced(src, start, tag);
        if (!extracted)
            continue;
        // aside 也可承载详情抽屉；弹层中的关闭/编辑是业务操作，不能按装饰菜单禁用。
        if (/\brole\s*=\s*["'](?:dialog|alertdialog)["']|\bclass\s*=\s*["'][^"']*\b(?:drawer|modal|dialog|popover)\b|\bdata-parent-screen\s*=/i.test(match[0])) {
            regionRe.lastIndex = extracted.end;
            continue;
        }
        var region = src.slice(start, extracted.end);
        var independent = screenOpenBefore(src, start).independent;
        if (!regionNeedsDisplayOnly(region, screenIds, independent))
            continue;
        var neutralized = neutralizeRegionHtml(region);
        if (neutralized !== region) {
            replacements.push({ start: start, end: extracted.end, text: neutralized });
        }
        regionRe.lastIndex = extracted.end;
    }
    if (!replacements.length) {
        // 独立页里只有 span 菜单、没有 aside 匹配时，仍注入样式无妨
        return next;
    }
    for (var i = replacements.length - 1; i >= 0; i -= 1) {
        var item = replacements[i];
        next = "".concat(next.slice(0, item.start)).concat(item.text).concat(next.slice(item.end));
    }
    return ensureMenuDisplayStyle(next);
}
