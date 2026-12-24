"use strict";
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
exports.buildOverlayPanelBaselineCss = buildOverlayPanelBaselineCss;
exports.ensureOverlayPanelBaseline = ensureOverlayPanelBaseline;
var prototypeOverlayOwnership_js_1 = require("../../web/src/prototypeOverlayOwnership.js");
/**
 * 弹窗视觉底线：千问常把 `.modal` 写成全屏遮罩，却把标题/按钮直接放在遮罩里，
 * 打开后内容会散落全屏。统一成「遮罩 + 白底面板」，并补专用 CSS。
 */
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var BASELINE_MARK = "pm-overlay-baseline";
var DIALOG_CLASS = "modal-dialog";
function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function documentCss(html) {
    return __spreadArray([], String(html || "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true).map(function (match) { return match[1] || ""; })
        .join("\n");
}
function hasInnerPanel(modalHtml) {
    return /class=["'][^"']*\b(?:modal-dialog|modal-content|modal-panel|dialog|drawer-panel)\b/i.test(modalHtml);
}
function looksLikeDirectPanelChildren(modalHtml) {
    var inner = String(modalHtml || "")
        .replace(/^<[^>]+>/, "")
        .replace(/<\/[^>]+>\s*$/, "");
    return /class=["'][^"']*\bmodal-(?:header|body|footer|title)\b/i.test(inner);
}
function wrapModalInnerWithDialog(modalHtml) {
    if (hasInnerPanel(modalHtml) || !looksLikeDirectPanelChildren(modalHtml)) {
        return modalHtml;
    }
    var openEnd = modalHtml.indexOf(">");
    if (openEnd < 0)
        return modalHtml;
    var open = modalHtml.slice(0, openEnd + 1);
    var closeMatch = modalHtml.match(/<\/div>\s*$/i);
    if (!closeMatch)
        return modalHtml;
    var close = closeMatch[0];
    var inner = modalHtml.slice(openEnd + 1, modalHtml.length - close.length);
    if (!inner.trim())
        return modalHtml;
    return "".concat(open, "\n  <div class=\"").concat(DIALOG_CLASS, "\">").concat(inner, "</div>\n").concat(close);
}
function modalKindWidth(modalHtml) {
    var _a, _b;
    var kind = ((_a = modalHtml.match(/\bdata-pm-auto-action=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) ||
        ((_b = modalHtml.match(/\bdata-title=["']([^"']+)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
        "";
    if (/delete|删除/i.test(kind))
        return "420px";
    if (/detail|详情/i.test(kind))
        return "640px";
    if (/import|导入/i.test(kind))
        return "520px";
    return "520px";
}
function buildOverlayPanelBaselineCss(modalId, width) {
    var id = String(modalId || "").trim();
    if (!id)
        return "";
    var root = "#".concat(id);
    // 默认隐藏不要 !important：否则会盖掉模型自己的 .is-open/.visible 等打开类。
    // 打开态才用 !important，用来压过「散落全屏」时残留的错误 display。
    return "/* ".concat(BASELINE_MARK, ":").concat(id, " */\n").concat(root, ".modal, ").concat(root, "{\n  display:none;\n  position:fixed;\n  inset:0;\n  left:0;top:0;right:0;bottom:0;\n  width:auto;height:auto;max-width:none;max-height:none;\n  transform:none;margin:0;\n  background:rgba(15,23,42,.45);\n  border-radius:0;box-shadow:none;\n  z-index:1000;padding:24px;box-sizing:border-box;\n  align-items:center;justify-content:center;\n  flex-direction:row;overflow:auto;\n}\n").concat(root, ".modal.show, ").concat(root, ".show,\n").concat(root, ".modal.active, ").concat(root, ".active,\n").concat(root, ".modal.is-open, ").concat(root, ".is-open,\n").concat(root, ".modal.open, ").concat(root, ".open,\n").concat(root, ".modal.visible, ").concat(root, ".visible{\n  display:flex !important;\n}\n").concat(root, " .").concat(DIALOG_CLASS, "{\n  background:#fff;border-radius:8px;width:min(").concat(width, ",92vw);max-height:88vh;\n  overflow:auto;box-shadow:0 12px 32px rgba(15,23,42,.2);\n  display:flex;flex-direction:column;box-sizing:border-box;\n}\n").concat(root, " .modal-header{\n  display:flex;align-items:center;justify-content:space-between;gap:12px;\n  min-height:52px;padding:14px 20px;border-bottom:1px solid #f0f0f0;box-sizing:border-box;\n}\n").concat(root, " .modal-title{font-size:16px;font-weight:600;color:#1f1f1f;line-height:1.4;}\n").concat(root, " .close-btn, ").concat(root, " .modal-close{\n  appearance:none;border:0;background:transparent;color:#8c8c8c;font-size:18px;\n  line-height:1;cursor:pointer;padding:4px;border-radius:4px;\n}\n").concat(root, " .modal-body{\n  display:block;padding:18px 20px;color:#333;font-size:14px;line-height:1.6;\n  grid-template-columns:none;\n}\n").concat(root, " .modal-body .detail-grid{\n  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;\n}\n").concat(root, " .modal-body .detail-label{font-size:12px;color:#8c8c8c;margin-bottom:4px;}\n").concat(root, " .modal-body .detail-value{color:#1f1f1f;}\n").concat(root, " .modal-footer{\n  display:flex;justify-content:flex-end;align-items:center;gap:8px;\n  padding:12px 20px 16px;border-top:1px solid #f0f0f0;box-sizing:border-box;\n}\n").concat(root, " .modal-footer .btn, ").concat(root, " .modal-footer button{\n  min-height:32px;padding:6px 14px;border-radius:6px;border:1px solid #d9d9d9;\n  background:#fff;color:#333;cursor:pointer;font:inherit;white-space:nowrap;\n}\n").concat(root, " .modal-footer .btn.primary, ").concat(root, " .modal-footer button.primary{\n  background:#1677ff;border-color:#1677ff;color:#fff;\n}");
}
/**
 * 给缺面板的弹窗包上 modal-dialog，并注入遮罩+白底卡片底线样式。
 */
function ensureOverlayPanelBaseline(html) {
    var next = (0, prototypeOverlayOwnership_js_1.repairLegacyOverlayPanelWrapping)(String(html || ""));
    if (!next.trim())
        return next;
    var css = documentCss(next);
    var authoredPanels = (0, prototypeOverlayOwnership_js_1.authoredOverlayPanelIds)(next);
    var patches = [];
    var _loop_1 = function (surface) {
        // Drawer roots are side panels, never modal masks.
        if (surface.kind !== "modal")
            return "continue";
        if (!surface.id || authoredPanels.has(surface.id))
            return "continue";
        var surfaceHtml = surface.html;
        // 已有独立遮罩及居中白卡片（即便样式用通用 .modal）时，不能再包装成全屏遮罩。
        var pairedBackdrop = new RegExp("\\bid=[\"']".concat(escapeRegExp(surface.id), "Overlay[\"']"), "i").test(next);
        var centeredPanel = __spreadArray([], css.matchAll(/([^{}]+)\{([^{}]*)\}/g), true).some(function (_a) {
            var selector = _a[1], rules = _a[2];
            var targetsPanel = selector.split(",").some(function (part) { return /^(?:\.modal|#[-\w]+(?:\.modal)?)$/.test(part.trim()) && (part.trim() === ".modal" || part.includes("#".concat(surface.id))); });
            return targetsPanel && /left\s*:\s*50%/i.test(rules) && /top\s*:\s*50%/i.test(rules) && /translate\s*\(\s*-50%\s*,\s*-50%\s*\)/i.test(rules) && /width\s*:/i.test(rules);
        });
        if (pairedBackdrop && centeredPanel && !hasInnerPanel(surfaceHtml))
            return "continue";
        // Existing section-based cards have their own backdrop and dimensions.
        // The wrapper helper cannot wrap these; never inject a mask without a panel.
        if (!/^<div\b/i.test(surfaceHtml) && !hasInnerPanel(surfaceHtml))
            return "continue";
        var wrapped = wrapModalInnerWithDialog(surfaceHtml);
        if (wrapped !== surfaceHtml) {
            next = "".concat(next.slice(0, surface.start)).concat(wrapped).concat(next.slice(surface.start + surface.html.length));
            surfaceHtml = wrapped;
            return { value: ensureOverlayPanelBaseline(next) };
        }
        if (css.includes("".concat(BASELINE_MARK, ":").concat(surface.id)))
            return "continue";
        if (!looksLikeDirectPanelChildren(surfaceHtml) && !hasInnerPanel(surfaceHtml)) {
            return "continue";
        }
        // 已有像样的面板宽高且不是「整屏遮罩直接当卡片」时跳过
        var idRe = escapeRegExp(surface.id);
        var ownRules = __spreadArray([], css.matchAll(new RegExp("#".concat(idRe, "(?:\\.modal)?[^{]*\\{[^}]*\\}"), "gi")), true).map(function (match) { return match[0]; })
            .join("\n");
        var maskAsRoot = /(?:width\s*:\s*100%|inset\s*:\s*0|top\s*:\s*0)[\s\S]{0,120}(?:rgba?\(|height\s*:\s*100%)/i.test(ownRules) || !ownRules;
        var hasDialogCss = new RegExp("#".concat(idRe, "[^{]*\\.").concat(DIALOG_CLASS, "|\\.").concat(DIALOG_CLASS, "[^{]*\\{[^}]*background"), "i").test(css);
        if (!maskAsRoot && hasDialogCss)
            return "continue";
        if (!maskAsRoot && /background\s*:\s*#fff|background\s*:\s*white/i.test(ownRules) && /width\s*:\s*\d{3}/i.test(ownRules)) {
            return "continue";
        }
        patches.push(buildOverlayPanelBaselineCss(surface.id, modalKindWidth(surfaceHtml)));
    };
    for (var _i = 0, _a = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(next); _i < _a.length; _i++) {
        var surface = _a[_i];
        var state_1 = _loop_1(surface);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    if (!patches.length)
        return next;
    return (0, prototypeSafety_js_1.absorbCssIntoDocument)(next, patches);
}
