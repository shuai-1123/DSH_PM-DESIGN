"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prepareAuthorPrototypeHtml = prepareAuthorPrototypeHtml;
exports.readAuthorDirectoryClasses = readAuthorDirectoryClasses;
exports.authoredTargetReachable = authoredTargetReachable;
exports.findAuthorNavigationControl = findAuthorNavigationControl;
exports.navigateAuthorPrototype = navigateAuthorPrototype;
var parse5_1 = require("parse5");
var prototypePageRules_1 = require("../../shared/prototypePageRules");
/** Remove only presentation styles explicitly owned by an older PM preview.
 * Authored elements, attributes, CSS, handlers and script dependencies remain exact. */
function prepareAuthorPrototypeHtml(source, _screenId) {
    var edits = [];
    var visit = function (node) {
        var _a;
        if (node.tagName === 'style' && ((_a = node.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return a.name === 'data-pm-directory-isolation' || a.name === 'data-pm-directory-layout' || a.name === 'data-pm-dialog-center' || /^data-pm-sanitize-overlays-v\d+$/.test(a.name); })) && node.sourceCodeLocation)
            edits.push({ start: node.sourceCodeLocation.startOffset, end: node.sourceCodeLocation.endOffset });
        if (!['script', 'style', 'template', 'textarea'].includes(node.tagName))
            for (var _i = 0, _b = node.childNodes || []; _i < _b.length; _i++) {
                var child = _b[_i];
                visit(child);
            }
    };
    visit((0, parse5_1.parse)(source, { sourceCodeLocationInfo: true }));
    for (var _i = 0, _a = edits.sort(function (a, b) { return b.start - a.start; }); _i < _a.length; _i++) {
        var edit = _a[_i];
        source = source.slice(0, edit.start) + source.slice(edit.end);
    }
    return source;
}
/** Capture author root classes before business startup scripts can change them.
 * Out-of-band preview metadata; never stamp or rewrite business source. */
function readAuthorDirectoryClasses(source, ids) {
    var wanted = new Set(ids);
    var result = {};
    var walk = function (node) {
        var _a, _b, _c, _d;
        var id = (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'id'; })) === null || _b === void 0 ? void 0 : _b.value;
        if (id && wanted.has(id))
            result[id] = ((_d = (_c = node.attrs) === null || _c === void 0 ? void 0 : _c.find(function (a) { return a.name === 'class'; })) === null || _d === void 0 ? void 0 : _d.value) || '';
        if (!['script', 'style', 'template', 'textarea'].includes(node.tagName))
            for (var _i = 0, _e = node.childNodes || []; _i < _e.length; _i++) {
                var child = _e[_i];
                walk(child);
            }
    };
    walk((0, parse5_1.parse)(source));
    return result;
}
/** Read the browser's actual viewport/hit-test result; never repair visibility. */
function authoredTargetReachable(doc, id) {
    var node = doc.getElementById(id), win = doc.defaultView;
    if (!node || !win || !node.getClientRects().length)
        return false;
    var style = win.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')
        return false;
    var rect = node.getBoundingClientRect(), left = Math.max(0, rect.left), right = Math.min(win.innerWidth, rect.right), top = Math.max(0, rect.top), bottom = Math.min(win.innerHeight, rect.bottom);
    if (right <= left || bottom <= top)
        return false;
    return [[.5, .5], [.1, .1], [.9, .9]].some(function (_a) {
        var x = _a[0], y = _a[1];
        var hit = doc.elementFromPoint(left + (right - left) * x, top + (bottom - top) * y);
        return Boolean(hit && (node === hit || node.contains(hit)));
    });
}
function findAuthorNavigationControl(doc, win, id, allowHidden) {
    if (allowHidden === void 0) { allowHidden = true; }
    var visible = function (node) { var _a, _b; if (!((_a = node.getClientRects) === null || _a === void 0 ? void 0 : _a.call(node).length))
        return false; var style = (_b = win.getComputedStyle) === null || _b === void 0 ? void 0 : _b.call(win, node); return !style || style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse'; };
    var controls = Array.from(doc.querySelectorAll('button,a,[role="button"],[onclick],[data-pm-target],[aria-controls]'));
    var explicit = function (el) { var _a; return el.getAttribute('data-pm-target') === id || ((_a = el.getAttribute('aria-controls')) === null || _a === void 0 ? void 0 : _a.split(/\s+/).includes(id)) || el.getAttribute('href') === '#' + id; };
    var enabled = function (el) { return !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true'; };
    return controls.find(function (el) { return enabled(el) && visible(el) && (explicit(el) || (0, prototypePageRules_1.prototypeHandlerReferences)(el.getAttribute('onclick') || '').includes(id)); }) ||
        // A directory request may use an explicit page-navigation entry in another
        // hidden authored page. Dialog entry still needs its visible record context.
        (allowHidden ? controls.find(function (el) { return enabled(el) && explicit(el) && el.getAttribute('type') !== 'submit'; }) : undefined);
}
/** Navigate via the authored control itself. No named renderer calls, layout
 * repairs, guessed state classes, synthesized masks or visibility overrides. */
function navigateAuthorPrototype(doc, win, screenId, overlayId) {
    var visible = function (node) {
        var _a, _b;
        if (!((_a = node.getClientRects) === null || _a === void 0 ? void 0 : _a.call(node).length))
            return false;
        var style = (_b = win.getComputedStyle) === null || _b === void 0 ? void 0 : _b.call(win, node);
        return !style || style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse';
    };
    return [screenId, overlayId].filter(function (id) { return Boolean(id); }).map(function (id) {
        var target = doc.getElementById(id);
        if (!target)
            return { id: id, status: 'missing' };
        if (visible(target))
            return { id: id, status: 'active' };
        var trigger = findAuthorNavigationControl(doc, win, id, id === screenId);
        if (!trigger)
            return { id: id, status: 'unavailable' };
        trigger.click();
        return { id: id, status: 'requested' };
    });
}
