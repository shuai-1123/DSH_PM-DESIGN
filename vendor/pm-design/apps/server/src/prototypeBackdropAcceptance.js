"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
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
exports.checkPrototypeBackdrops = checkPrototypeBackdrops;
/** Runtime checks shared by full-file, scoped and plugin acceptance. These never
 * modify authored HTML: diagnostics feed the existing candidate repair loop. */
function checkPrototypeBackdrops(page) {
    return __awaiter(this, void 0, void 0, function () {
        var inspect, result, attempt;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    inspect = function () { return page.evaluate(function () {
                        // Array-held callbacks avoid build-tool name helpers in serialized browser code.
                        var visible = [function (el) {
                                var r = el.getBoundingClientRect();
                                if (r.width < 1 || r.height < 1)
                                    return false;
                                for (var n = el; n; n = n.parentElement) {
                                    var s = getComputedStyle(n);
                                    if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse' || Number(s.opacity) === 0)
                                        return false;
                                }
                                return true;
                            }][0];
                        var name = [function (el) { return el.id || el.getAttribute('aria-label') || el.className.toString().slice(0, 80) || el.tagName; }][0];
                        var surfaceSelector = '.screen,[data-pm-independent-page],[data-pm-dialog-panel],.modal,.drawer,.dialog,[role="dialog"],dialog,.modal-content,.modal-panel,.dialog-panel,.drawer-content,.drawer-panel';
                        var surfaces = Array.from(document.querySelectorAll(surfaceSelector)).filter(visible);
                        var isPage = [function (el) { return el.matches('.screen,[data-pm-independent-page]') && !el.matches('[role="dialog"],[data-pm-dialog-panel]'); }][0];
                        var panels = surfaces.filter(function (el) { return !isPage(el); });
                        // A backdrop wrapper may contain its actual panel. Keep the inner panel so
                        // hit testing the wrapper does not mistake the mask for usable dialog content.
                        var leafPanels = panels.filter(function (el) { return !panels.some(function (other) { return other !== el && el.contains(other); }); });
                        var masks = Array.from(document.querySelectorAll('[class],[id],[data-pm-dialog-backdrop]')).filter(function (el) {
                            var tokens = (el.id + ' ' + el.getAttribute('class')).toLowerCase();
                            if (!/(?:overlay|backdrop|mask)/.test(tokens) && !el.hasAttribute('data-pm-dialog-backdrop'))
                                return false;
                            if (!visible(el) || isPage(el) || leafPanels.includes(el))
                                return false;
                            var s = getComputedStyle(el), r = el.getBoundingClientRect();
                            return (s.position === 'fixed' || s.position === 'absolute') && r.width >= innerWidth * .45 && r.height >= innerHeight * .45;
                        });
                        var paired = [function (mask, surface) {
                                if (!surface.id)
                                    return false;
                                var id = surface.id.toLowerCase(), mid = mask.id.toLowerCase();
                                var stem = [function (v) { return v.replace(/[-_]?((modal|dialog|drawer|screen|page)?[-_]?(overlay|backdrop|mask)|modal|dialog|drawer)$/, ''); }][0];
                                return mid === id + 'overlay' || mid === id + 'backdrop' || mid === id + 'mask' || !!mid && stem(mid) === stem(id) ||
                                    ['data-for', 'data-target', 'data-pm-surface-id', 'aria-controls'].some(function (a) { return mask.getAttribute(a) === surface.id; });
                            }][0];
                        var associatedPanels = [function (mask) { return leafPanels.filter(function (panel) { return mask.contains(panel) || paired(mask, panel); }); }][0];
                        var backdropPaint = [function (el) {
                                var s = getComputedStyle(el), r = el.getBoundingClientRect();
                                var color = s.backgroundColor;
                                return r.width >= innerWidth * .45 && r.height >= innerHeight * .45 &&
                                    (color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)' || s.backdropFilter !== 'none');
                            }][0];
                        var issue = [function (message) { return ({ issue: message, visibleIds: [] }); }][0];
                        var _loop_1 = function (mask) {
                            // A visible, explicit dialog takes precedence over its dimmed host page.
                            // The page conversion bug leaves a same-ID mask with no corresponding dialog.
                            var page_1 = surfaces.find(function (surface) { return isPage(surface) && paired(mask, surface); });
                            if (page_1 && !associatedPanels(mask).length)
                                return { value: issue("\u6574\u9875 ".concat(name(page_1), " \u9057\u7559\u5BF9\u5E94\u5F39\u7A97\u906E\u7F69 ").concat(name(mask), "\uFF1B\u8BF7\u4FEE\u590D\u6253\u5F00/\u8FD4\u56DE\u903B\u8F91\uFF0C\u6574\u9875\u4E0D\u5E94\u663E\u793A\u8BE5\u906E\u7F69\uFF0C\u4FDD\u7559\u5176\u4ED6\u5F39\u7A97\u548C\u62BD\u5C49\u7684\u5408\u6CD5\u906E\u7F69")) };
                            var owned = Array.from(document.querySelectorAll(surfaceSelector)).filter(function (surface) { return paired(mask, surface) && !mask.contains(surface) && surface !== mask; });
                            if (owned.length && !owned.some(visible) && !associatedPanels(mask).length)
                                return { value: issue("\u5173\u95ED\u540E\u9057\u7559\u906E\u7F69 ".concat(name(mask), "\uFF0C\u5BF9\u5E94\u9762\u677F\u5DF2\u9690\u85CF\uFF1B\u8BF7\u5728\u5173\u95ED\u6216\u8FD4\u56DE\u65F6\u540C\u6B65\u6E05\u7406\u906E\u7F69")) };
                        };
                        for (var _i = 0, masks_1 = masks; _i < masks_1.length; _i++) {
                            var mask = masks_1[_i];
                            var state_1 = _loop_1(mask);
                            if (typeof state_1 === "object")
                                return state_1.value;
                        }
                        var _loop_2 = function (panel) {
                            // Explicit non-modal drawers/popovers remain allowed. A modal wrapper may
                            // itself supply the painted backdrop, with no separate mask DOM node.
                            if (panel.closest('[aria-modal="false"],[data-pm-modal="false"]'))
                                return "continue";
                            var modal = panel.closest('.modal,.drawer,[role="dialog"],dialog,[aria-modal="true"],[data-pm-dialog-panel]');
                            if (!modal)
                                return "continue";
                            var hasMask = masks.some(function (mask) { return backdropPaint(mask) && associatedPanels(mask).includes(panel); });
                            var nativeDialog = panel.closest('dialog');
                            var nativeMask = !!nativeDialog && nativeDialog.matches(':modal') && getComputedStyle(nativeDialog, '::backdrop').backgroundColor !== 'rgba(0, 0, 0, 0)';
                            var wrapperMask = panels.some(function (p) { return p !== panel && p.contains(panel) && backdropPaint(p); });
                            // Unlabelled sibling masks are valid when the panel is on top of them.
                            var r = panel.getBoundingClientRect(), x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
                            var top_1 = document.elementFromPoint(x, y);
                            if (!hasMask && !wrapperMask && !nativeMask && !(top_1 && panel.contains(top_1) && masks.some(backdropPaint)))
                                return { value: issue("\u6A21\u6001\u5F39\u7A97\u6216\u62BD\u5C49 ".concat(name(panel), " \u672A\u663E\u793A\u80CC\u666F\u906E\u7F69\uFF1B\u8BF7\u5728\u6253\u5F00\u65F6\u663E\u793A\u906E\u7F69\uFF0C\u5173\u95ED\u65F6\u540C\u6B65\u6E05\u7406\uFF0C\u5E76\u8BA9\u9762\u677F\u4F4D\u4E8E\u906E\u7F69\u4E0A\u65B9")) };
                        };
                        for (var _a = 0, leafPanels_1 = leafPanels; _a < leafPanels_1.length; _a++) {
                            var panel = leafPanels_1[_a];
                            var state_2 = _loop_2(panel);
                            if (typeof state_2 === "object")
                                return state_2.value;
                        }
                        var blocked = [function (el) {
                                var r = el.getBoundingClientRect(), left = Math.max(0, r.left), right = Math.min(innerWidth, r.right), top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
                                if (right <= left || bottom <= top)
                                    return null; // Offscreen content is not an obstruction.
                                var x = (left + right) / 2, y = (top + bottom) / 2, hit = document.elementFromPoint(x, y);
                                if (!hit || el.contains(hit))
                                    return null;
                                var mask = masks.find(function (mask) { return mask === hit || mask.contains(hit) && !associatedPanels(mask).some(function (p) { return p === hit || p.contains(hit); }); });
                                if (!mask)
                                    return null;
                                // An active higher dialog may legitimately block its host page or drawer.
                                // It must itself be above the mask and operable; every leaf panel is checked.
                                var higherPanel = leafPanels.some(function (panel) {
                                    if (panel === el || panel.contains(el) || el.contains(panel))
                                        return false;
                                    var b = panel.getBoundingClientRect(), px = Math.max(0, Math.min(innerWidth - 1, b.left + b.width / 2)), py = Math.max(0, Math.min(innerHeight - 1, b.top + b.height / 2));
                                    var h = document.elementFromPoint(px, py);
                                    return !!h && panel.contains(h) && !paired(mask, el) && !associatedPanels(mask).some(function (p) { return p === el || p.contains(el); });
                                });
                                return higherPanel ? null : mask;
                            }][0];
                        for (var _b = 0, leafPanels_2 = leafPanels; _b < leafPanels_2.length; _b++) {
                            var panel = leafPanels_2[_b];
                            var mask = blocked(panel);
                            if (mask)
                                return issue("\u906E\u7F69 ".concat(name(mask), " \u8986\u76D6\u5F39\u7A97\u6216\u62BD\u5C49 ").concat(name(panel), "\uFF1B\u8BF7\u4F7F\u9762\u677F\u4F4D\u4E8E\u906E\u7F69\u4E0A\u65B9\u5E76\u53EF\u64CD\u4F5C"));
                        }
                        var controls = Array.from(document.querySelectorAll('button,a[href],[role="button"],input,select,textarea,[onclick]')).filter(function (el) { return visible(el) && !el.matches(':disabled,[aria-disabled="true"]'); });
                        for (var _c = 0, controls_1 = controls; _c < controls_1.length; _c++) {
                            var control = controls_1[_c];
                            var mask = blocked(control);
                            if (mask)
                                return issue("\u906E\u7F69 ".concat(name(mask), " \u963B\u6321\u64CD\u4F5C\u300C").concat((control.getAttribute('aria-label') || control.textContent || name(control)).trim().slice(0, 70), "\u300D\uFF1B\u8BF7\u4FEE\u590D\u906E\u7F69\u5C42\u7EA7\u53CA\u5173\u95ED\u6E05\u7406\uFF0C\u4FDD\u8BC1\u64CD\u4F5C\u53EF\u70B9\u51FB"));
                        }
                        return { issue: null, visibleIds: surfaces.filter(function (el) { return el.id && !masks.includes(el); }).map(function (el) { return el.id; }) };
                    }); };
                    return [4 /*yield*/, inspect()];
                case 1:
                    result = _a.sent();
                    attempt = 0;
                    _a.label = 2;
                case 2:
                    if (!(result.issue && attempt < 5)) return [3 /*break*/, 6];
                    return [4 /*yield*/, page.waitForTimeout(100)];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, inspect()];
                case 4:
                    result = _a.sent();
                    _a.label = 5;
                case 5:
                    attempt++;
                    return [3 /*break*/, 2];
                case 6:
                    if (result.issue)
                        throw new Error('预览交互验收失败：' + result.issue);
                    return [2 /*return*/, __spreadArray([], new Set(result.visibleIds), true)];
            }
        });
    });
}
