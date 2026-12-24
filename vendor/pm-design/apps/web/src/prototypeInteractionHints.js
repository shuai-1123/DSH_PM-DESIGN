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
exports.inlineInteractionTargets = inlineInteractionTargets;
exports.interactionTarget = interactionTarget;
exports.installInteractionHints = installInteractionHints;
/** Recognize literal DOM opening actions; never execute prototype code to inspect it. */
function inlineInteractionTargets(handler) {
    var aliases = new Set(['document']);
    for (var _i = 0, _a = handler.matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*document\s*;/g); _i < _a.length; _i++) {
        var match = _a[_i];
        aliases.add(match[1]);
    }
    var ids = [];
    var pattern = /\b([A-Za-z_$][\w$]*)\.getElementById\(\s*(['"])([^'"]+)\2\s*\)\s*\.\s*(?:style\.display\s*=\s*(['"])(block|flex|grid|inline-block|inline-flex)\4|classList\.add\(\s*(['"])(?:show|active)\6\s*\))/g;
    for (var _b = 0, _c = handler.matchAll(pattern); _b < _c.length; _b++) {
        var match = _c[_b];
        if (aliases.has(match[1]) && !ids.includes(match[3]))
            ids.push(match[3]);
    }
    return ids;
}
/** Preview-only decoration. No attributes or event handlers on prototype controls are changed. */
function interactionTarget(attributes) {
    var _a, _b, _c;
    var direct = (_a = attributes.target) === null || _a === void 0 ? void 0 : _a.trim();
    if (direct)
        return direct;
    return ((_c = (_b = attributes.onclick) === null || _b === void 0 ? void 0 : _b.match(/\b(?:pmOpenBoundSurface|openModal|showModal|openDrawer|showDrawer|switchScreen|showScreen|openDetail|showDetail)\s*\(\s*['"]([^'"]+)['"]/)) === null || _c === void 0 ? void 0 : _c[1]) || inlineInteractionTargets(attributes.onclick || '').at(-1) || null;
}
function installInteractionHints(doc, onHint, options) {
    if (options === void 0) { options = {}; }
    var style = doc.createElement('style');
    style.id = 'pm-preview-interaction-hints';
    doc.head.appendChild(style);
    var targets = new Map();
    var selector = function (el) {
        var parts = [];
        for (var node = el; node && node !== doc.documentElement; node = node.parentElement) {
            var index = node.parentElement ? Array.from(node.parentElement.children).indexOf(node) + 1 : 1;
            parts.unshift(":nth-child(".concat(index, ")"));
        }
        return "html > ".concat(parts.join(' > '));
    };
    var rebuild = function () {
        var _a, _b, _c, _d;
        targets = new Map();
        for (var _i = 0, _e = doc.querySelectorAll(options.authorMode ? '[data-pm-target],[aria-controls],a[href^="#"]' : '[onclick], [data-pm-target]'); _i < _e.length; _i++) {
            var el = _e[_i];
            if (el.matches(':disabled, [aria-disabled="true"]'))
                continue;
            var target = void 0;
            if (options.authorMode) {
                var id = el.getAttribute('data-pm-target') || ((_a = el.getAttribute('aria-controls')) === null || _a === void 0 ? void 0 : _a.split(/\s+/)[0]) || ((_b = el.getAttribute('href')) === null || _b === void 0 ? void 0 : _b.slice(1));
                target = id ? doc.getElementById(id) : null;
                if (!target)
                    continue;
            }
            else {
                // Legacy system-component contracts remain opt-in; never classify AI handlers.
                var id = interactionTarget({ target: el.getAttribute('data-pm-target'), onclick: el.getAttribute('onclick') });
                var handler = el.getAttribute('onclick') || '', inlineIds = inlineInteractionTargets(handler);
                target = __spreadArray([id], inlineIds, true).filter(Boolean).map(function (value) { return doc.getElementById(value); }).find(function (node) { return node === null || node === void 0 ? void 0 : node.matches('.screen,.modal,.drawer,[role="dialog"]'); });
                if (!target)
                    continue;
                var name_1 = (_c = handler.match(/(?:^|[;\s])(?:return\s+)?([A-Za-z_$][\w$]*)\s*\(/)) === null || _c === void 0 ? void 0 : _c[1];
                if (!inlineIds.includes(target.id) && !(name_1 && typeof ((_d = doc.defaultView) === null || _d === void 0 ? void 0 : _d[name_1]) === 'function'))
                    continue;
            }
            targets.set(el, target);
        }
        var selectors = __spreadArray([], targets.keys(), true).map(selector);
        var css = selectors.length ? "".concat(selectors.join(','), " { outline: 2px dashed #2563eb !important; outline-offset: 2px !important; }") : '';
        if (style.textContent !== css)
            style.textContent = css;
    };
    var hover = function (event) {
        var _a, _b;
        var el = event.target;
        while (el && !targets.has(el))
            el = el.parentElement;
        var target = el ? targets.get(el) : null;
        if (!target) {
            onHint('');
            return;
        }
        var title = target.getAttribute('data-title') || target.getAttribute('aria-label') ||
            ((_b = (_a = target.querySelector(options.authorMode ? 'h1,h2,h3,[role=heading]' : 'h1,h2,h3,.modal-header,.drawer-header')) === null || _a === void 0 ? void 0 : _a.textContent) === null || _b === void 0 ? void 0 : _b.replace(/[×✕]/g, '').trim()) || target.id;
        if (options.authorMode) {
            onHint("\u5173\u8054\u76EE\u6807\uFF1A".concat(title.slice(0, 40)));
            return;
        }
        var kind = target.matches('.screen') ? '页面' : target.matches('.drawer') ? '抽屉' : '弹窗';
        onHint("\u6253\u5F00".concat(kind, "\uFF1A").concat(title.slice(0, 40)));
    };
    var leave = function () { return onHint(''); };
    rebuild();
    var timer;
    var observer = new MutationObserver(function (records) {
        // Replacing text cannot change target selectors; coalesce structural bursts.
        var structural = records.some(function (record) { return record.type === 'attributes' ||
            __spreadArray(__spreadArray([], Array.from(record.addedNodes), true), Array.from(record.removedNodes), true).some(function (node) { return node.nodeType === 1; }); });
        if (!structural || timer !== undefined)
            return;
        timer = setTimeout(function () { timer = undefined; rebuild(); }, 100);
    });
    observer.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['onclick', 'data-pm-target', 'disabled', 'aria-disabled'] });
    doc.addEventListener('pointerover', hover);
    doc.addEventListener('focusin', hover);
    doc.addEventListener('pointerleave', leave);
    doc.addEventListener('focusout', leave);
    return function () { observer.disconnect(); clearTimeout(timer); style.remove(); doc.removeEventListener('pointerover', hover); doc.removeEventListener('focusin', hover); doc.removeEventListener('pointerleave', leave); doc.removeEventListener('focusout', leave); onHint(''); };
}
