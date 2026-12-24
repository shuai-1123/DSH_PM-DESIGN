"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prototypeNavigationBase = void 0;
exports.withPrototypeNavigationBase = withPrototypeNavigationBase;
/** Low-specificity defaults: authored themes and active/focus states take precedence. */
exports.prototypeNavigationBase = "\n:where(nav,[role=\"navigation\"],.sidebar,.side-menu,.sidenav,.side-nav) :where(button){\n appearance:none;box-sizing:border-box;border:0;border-radius:0;background:transparent;\n color:inherit;font:inherit;cursor:pointer;\n}\n:where(.sidebar,.side-menu,.sidenav,.side-nav,aside nav,aside[role=\"navigation\"]) :where(button:not([aria-label]),a[role=\"menuitem\"],button[role=\"menuitem\"]){\n display:flex;align-items:center;width:100%;text-align:left;\n}\n";
/** Put defaults before authored CSS; safe to apply to already normalized drafts. */
function withPrototypeNavigationBase(html) {
    if (/<style\b[^>]*\bid=["']pm-navigation-base["']/i.test(html))
        return html;
    var style = '<style id="pm-navigation-base">' + exports.prototypeNavigationBase + '</style>';
    if (/<head\b[^>]*>/i.test(html))
        return html.replace(/<head\b[^>]*>/i, function (head) { return head + style; });
    if (/<html\b[^>]*>/i.test(html))
        return html.replace(/<html\b[^>]*>/i, function (root) { return root + '<head>' + style + '</head>'; });
    return style + html;
}
