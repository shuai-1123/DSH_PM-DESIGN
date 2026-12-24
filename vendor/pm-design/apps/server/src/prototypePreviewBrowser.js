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
exports.PROTOTYPE_BROWSER_VERIFICATION_TIMEOUT_MS = exports.PreviewBrowserUnavailableError = void 0;
exports.prototypeBrowserExecutable = prototypeBrowserExecutable;
exports.canSharePrototypePreviewBrowser = canSharePrototypePreviewBrowser;
exports.createPrototypePreviewBrowser = createPrototypePreviewBrowser;
exports.probePrototypePreview = probePrototypePreview;
var prototypePlannedInteractionAcceptance_js_1 = require("./prototypePlannedInteractionAcceptance.js");
var prototypeBackdropAcceptance_js_1 = require("./prototypeBackdropAcceptance.js");
var prototypeAuthorBackdropAcceptance_js_1 = require("./prototypeAuthorBackdropAcceptance.js");
var prototypeOverlayAcceptance_js_1 = require("./prototypeOverlayAcceptance.js");
var prototypeHoverAcceptance_js_1 = require("./prototypeHoverAcceptance.js");
var prototypeStyleAcceptance_js_1 = require("./prototypeStyleAcceptance.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var playwright_core_1 = require("playwright-core");
var desktopPreviewBrowser_js_1 = require("./desktopPreviewBrowser.js");
var prototypePreviewAvailability_js_1 = require("./prototypePreviewAvailability.js");
var prototypePreviewAvailability_js_2 = require("./prototypePreviewAvailability.js");
Object.defineProperty(exports, "PreviewBrowserUnavailableError", { enumerable: true, get: function () { return prototypePreviewAvailability_js_2.PreviewBrowserUnavailableError; } });
var prototypeInteractionHints_js_1 = require("../../web/src/prototypeInteractionHints.js");
/** Overall browser probe budget; individual unclickable controls still fail promptly. */
exports.PROTOTYPE_BROWSER_VERIFICATION_TIMEOUT_MS = 8 * 60000;
function prototypeBrowserExecutable() {
    var candidates = __spreadArray(__spreadArray(__spreadArray([process.env.PM_DESIGN_PREVIEW_BROWSER], (process.platform === 'darwin' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'] : []), true), (process.platform === 'win32' ? [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(function (root) { return [node_path_1.default.join(root, 'Google/Chrome/Application/chrome.exe'), node_path_1.default.join(root, 'Microsoft/Edge/Application/msedge.exe')]; }) : []), true), ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'], false);
    return candidates.find(function (p) { return p && node_fs_1.default.existsSync(p); });
}
function canSharePrototypePreviewBrowser() { return !(process.env.PM_DESIGN_DESKTOP_PREVIEW === '1' && process.send); }
function createPrototypePreviewBrowser(signal) {
    return __awaiter(this, void 0, void 0, function () {
        var embedded, browser;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    embedded = process.env.PM_DESIGN_DESKTOP_PREVIEW === '1' && !!process.send;
                    return [4 /*yield*/, (embedded ? (0, desktopPreviewBrowser_js_1.desktopPreviewBrowser)(signal) : playwright_core_1.chromium.launch({ executablePath: prototypeBrowserExecutable(), headless: true, timeout: 10000 })).catch(function (error) { signal === null || signal === void 0 ? void 0 : signal.throwIfAborted(); throw new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError(embedded ? 'App 内置预览验收暂不可用：' + (error instanceof Error ? error.message : String(error)) : '预览验收浏览器不可用，请安装 Chrome/Edge 或配置 PM_DESIGN_PREVIEW_BROWSER；尚未通过交互验收'); })];
                case 1:
                    browser = _a.sent();
                    return [2 /*return*/, browser];
            }
        });
    });
}
function probePrototypePreview(html_1, signal_1, screenId_1, requiredScreens_1) {
    return __awaiter(this, arguments, void 0, function (html, signal, screenId, requiredScreens, styleChecks, hoverChecks, overlayChecks, presentationChanges, references, strictVisualChecks, interactionPlan, verifyBusinessInteractions, sharedBrowser) {
        var checkPrototypeBackdrops, browser, _a, context, stop, timedOut, deadline, page_1, errors_1, reset, verifiedStyles_1, verifiedOverlays_1, checkStyles, assertErrors, mobile, _i, _b, viewport, overflow, _c, requiredScreens_2, target, selector, entries, entry, index, _d, candidate, _e, _f, shown, actions, seen, _loop_1, _g, _h, action, attempt, scopeIds, advanced, _j, scopeIds_1, scopeId, scope, next, _k, _l, before, _m, _o, _loop_2, _p, _q, change, unverified, error_1;
        var _this = this;
        var _r;
        if (styleChecks === void 0) { styleChecks = []; }
        if (hoverChecks === void 0) { hoverChecks = []; }
        if (overlayChecks === void 0) { overlayChecks = []; }
        if (presentationChanges === void 0) { presentationChanges = []; }
        if (references === void 0) { references = []; }
        if (strictVisualChecks === void 0) { strictVisualChecks = true; }
        if (verifyBusinessInteractions === void 0) { verifyBusinessInteractions = false; }
        return __generator(this, function (_s) {
            switch (_s.label) {
                case 0:
                    checkPrototypeBackdrops = html.includes('data-pm-author-preview') ? prototypeAuthorBackdropAcceptance_js_1.checkAuthoredPrototypeBackdrops : prototypeBackdropAcceptance_js_1.checkPrototypeBackdrops;
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    _a = sharedBrowser;
                    if (_a) return [3 /*break*/, 2];
                    return [4 /*yield*/, createPrototypePreviewBrowser(signal)];
                case 1:
                    _a = (_s.sent());
                    _s.label = 2;
                case 2:
                    browser = _a;
                    stop = function () { void browser.close().catch(function () { }); };
                    signal === null || signal === void 0 ? void 0 : signal.addEventListener('abort', stop, { once: true });
                    timedOut = false;
                    deadline = setTimeout(function () { timedOut = true; stop(); }, exports.PROTOTYPE_BROWSER_VERIFICATION_TIMEOUT_MS);
                    _s.label = 3;
                case 3:
                    _s.trys.push([3, 69, 70, 75]);
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    return [4 /*yield*/, browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', acceptDownloads: false })];
                case 4:
                    context = _s.sent();
                    return [4 /*yield*/, context.route('**/*', function (route) { return route.abort(); })];
                case 5:
                    _s.sent();
                    context.on('page', function (page) { page.on('dialog', function (dialog) { return void dialog.dismiss(); }); page.on('download', function (download) { return void download.cancel(); }); });
                    return [4 /*yield*/, context.newPage()];
                case 6:
                    page_1 = _s.sent();
                    page_1.setDefaultTimeout(5000);
                    errors_1 = [];
                    page_1.on('pageerror', function (error) { return errors_1.push(error.message); });
                    reset = function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                        switch (_a.label) {
                            case 0: return [4 /*yield*/, page_1.goto('about:blank')];
                            case 1:
                                _a.sent();
                                errors_1.length = 0;
                                return [4 /*yield*/, page_1.setContent(html, { waitUntil: 'domcontentloaded', timeout: 5000 })];
                            case 2:
                                _a.sent();
                                if (!screenId) return [3 /*break*/, 4];
                                return [4 /*yield*/, page_1.evaluate(function (id) { return window.postMessage({ type: 'pm-runtime-navigate', screenId: id }, '*'); }, screenId)];
                            case 3:
                                _a.sent();
                                _a.label = 4;
                            case 4: return [4 /*yield*/, page_1.waitForTimeout(50)];
                            case 5:
                                _a.sent();
                                return [2 /*return*/];
                        }
                    }); }); };
                    verifiedStyles_1 = new Set();
                    verifiedOverlays_1 = new Set();
                    checkStyles = function () { return __awaiter(_this, void 0, void 0, function () {
                        var pendingOverlays, _i, _a, index, pending, _b, _c, index;
                        return __generator(this, function (_d) {
                            switch (_d.label) {
                                case 0: return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                                case 1:
                                    _d.sent();
                                    pendingOverlays = overlayChecks.map(function (item, index) { return ({ item: item, index: index }); }).filter(function (entry) { return !verifiedOverlays_1.has(entry.index); });
                                    _i = 0;
                                    return [4 /*yield*/, (0, prototypeOverlayAcceptance_js_1.checkVisibleOverlayExpectations)(page_1, pendingOverlays.map(function (entry) { return entry.item; }))];
                                case 2:
                                    _a = _d.sent();
                                    _d.label = 3;
                                case 3:
                                    if (!(_i < _a.length)) return [3 /*break*/, 5];
                                    index = _a[_i];
                                    verifiedOverlays_1.add(pendingOverlays[index].index);
                                    _d.label = 4;
                                case 4:
                                    _i++;
                                    return [3 /*break*/, 3];
                                case 5:
                                    pending = styleChecks.map(function (item, index) { return ({ item: item, index: index }); }).filter(function (entry) { return !verifiedStyles_1.has(entry.index); });
                                    _b = 0;
                                    return [4 /*yield*/, (0, prototypeStyleAcceptance_js_1.checkVisibleStyleExpectations)(page_1, pending.map(function (entry) { return entry.item; }))];
                                case 6:
                                    _c = _d.sent();
                                    _d.label = 7;
                                case 7:
                                    if (!(_b < _c.length)) return [3 /*break*/, 9];
                                    index = _c[_b];
                                    verifiedStyles_1.add(pending[index].index);
                                    _d.label = 8;
                                case 8:
                                    _b++;
                                    return [3 /*break*/, 7];
                                case 9: return [2 /*return*/];
                            }
                        });
                    }); };
                    assertErrors = function () { if (errors_1.length)
                        throw new Error('预览交互执行失败：' + errors_1[0].slice(0, 240)); };
                    return [4 /*yield*/, reset()];
                case 7:
                    _s.sent();
                    assertErrors();
                    return [4 /*yield*/, checkStyles()];
                case 8:
                    _s.sent();
                    return [4 /*yield*/, page_1.evaluate(function (id) { var active = (id ? document.getElementById(id) : null) || Array.from(document.querySelectorAll('.screen')).find(function (el) { return el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none'; }) || document.querySelector('[data-pm-platform]'); return (active === null || active === void 0 ? void 0 : active.getAttribute('data-pm-platform')) === 'mobile'; }, screenId || '')];
                case 9:
                    mobile = _s.sent();
                    _i = 0, _b = (mobile ? [{ width: 390, height: 844 }] : [{ width: 1280, height: 800 }, { width: 1024, height: 768 }]);
                    _s.label = 10;
                case 10:
                    if (!(_i < _b.length)) return [3 /*break*/, 15];
                    viewport = _b[_i];
                    return [4 /*yield*/, page_1.setViewportSize(viewport)];
                case 11:
                    _s.sent();
                    return [4 /*yield*/, page_1.waitForTimeout(40)];
                case 12:
                    _s.sent();
                    return [4 /*yield*/, page_1.evaluate(function () { return document.documentElement.scrollWidth > innerWidth + 2; })];
                case 13:
                    overflow = _s.sent();
                    if (overflow && strictVisualChecks)
                        throw new Error("\u9884\u89C8\u5E03\u5C40\u9A8C\u6536\u5931\u8D25\uFF1A".concat(viewport.width, "px \u89C6\u53E3\u51FA\u73B0\u6574\u9875\u6A2A\u5411\u6EA2\u51FA\uFF0C\u5BBD\u8868\u5E94\u5728\u5217\u8868\u5BB9\u5668\u5185\u6EDA\u52A8"));
                    _s.label = 14;
                case 14:
                    _i++;
                    return [3 /*break*/, 10];
                case 15: return [4 /*yield*/, page_1.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 })];
                case 16:
                    _s.sent();
                    if (!(requiredScreens === null || requiredScreens === void 0 ? void 0 : requiredScreens.length)) return [3 /*break*/, 35];
                    _c = 0, requiredScreens_2 = requiredScreens;
                    _s.label = 17;
                case 17:
                    if (!(_c < requiredScreens_2.length)) return [3 /*break*/, 33];
                    target = requiredScreens_2[_c];
                    return [4 /*yield*/, reset()];
                case 18:
                    _s.sent();
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    selector = '[data-pm-target=' + JSON.stringify(target) + '],[data-target=' + JSON.stringify(target) + '],[aria-controls=' + JSON.stringify(target) + '],a[href=' + JSON.stringify('#' + target) + '],[onclick*=' + JSON.stringify(target) + ']';
                    entries = page_1.locator(selector);
                    entry = null;
                    index = 0;
                    _s.label = 19;
                case 19:
                    _d = index;
                    return [4 /*yield*/, entries.count()];
                case 20:
                    if (!(_d < (_s.sent()))) return [3 /*break*/, 27];
                    candidate = entries.nth(index);
                    return [4 /*yield*/, candidate.isVisible()];
                case 21:
                    _f = (_s.sent());
                    if (!_f) return [3 /*break*/, 23];
                    return [4 /*yield*/, candidate.isEnabled()];
                case 22:
                    _f = (_s.sent());
                    _s.label = 23;
                case 23:
                    _e = _f;
                    if (!_e) return [3 /*break*/, 25];
                    return [4 /*yield*/, candidate.getAttribute("aria-disabled")];
                case 24:
                    _e = (_s.sent()) !== "true";
                    _s.label = 25;
                case 25:
                    if (_e) {
                        entry = candidate;
                        return [3 /*break*/, 27];
                    }
                    _s.label = 26;
                case 26:
                    index++;
                    return [3 /*break*/, 19];
                case 27:
                    if (!entry)
                        throw new Error("页面清单导航验收失败：找不到可点击入口 " + target);
                    return [4 /*yield*/, entry.click()];
                case 28:
                    _s.sent();
                    return [4 /*yield*/, page_1.waitForTimeout(50)];
                case 29:
                    _s.sent();
                    assertErrors();
                    return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                case 30:
                    _s.sent();
                    return [4 /*yield*/, page_1.evaluate(function (ids) { return ids.filter(function (id) { var el = document.getElementById(id); return el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"; }); }, requiredScreens)];
                case 31:
                    shown = _s.sent();
                    if (shown.length !== 1 || shown[0] !== target)
                        throw new Error("页面清单导航验收失败：点击后未单独展示 " + target);
                    _s.label = 32;
                case 32:
                    _c++;
                    return [3 /*break*/, 17];
                case 33: return [4 /*yield*/, reset()];
                case 34:
                    _s.sent();
                    _s.label = 35;
                case 35: return [4 /*yield*/, page_1.locator('button,[role="button"],a[onclick],[data-pm-target],[onclick]').evaluateAll(function (elements) { return elements.filter(function (el) {
                        var node = el;
                        return !!(node.offsetWidth && node.offsetHeight) && !node.matches(':disabled,[aria-disabled="true"]');
                    }).map(function (el) { return ({ id: el.id, target: el.getAttribute('data-pm-target'), onclick: el.getAttribute('onclick'), label: (el.textContent || '').trim().slice(0, 80), index: elements.indexOf(el) }); }); })];
                case 36:
                    actions = _s.sent();
                    seen = new Set();
                    _loop_1 = function (action) {
                        var target, navigation, signature, control, before, visibleBefore, _t, _u, visibleAfter, openedTargets, _v, _w, openedTargets_1, target_1, visible, outside, surface, close_1, _x, remains;
                        return __generator(this, function (_y) {
                            switch (_y.label) {
                                case 0:
                                    target = html.includes('data-pm-author-preview') ? action.target || null : (0, prototypeInteractionHints_js_1.interactionTarget)(action);
                                    navigation = /^(查看|详情|新增|新建|创建|编辑|删除|返回|关闭|取消)/.test(action.label);
                                    if (interactionPlan) {
                                        // Dynamic requirements are exercised once below. Smoke-test only authored baseline bindings here.
                                        if (!interactionPlan.baseline.some(function (old) { return action.id ? old.triggerId === action.id : old.label === action.label && (!old.binding || old.binding === action.onclick); }))
                                            return [2 /*return*/, "continue"];
                                    }
                                    else if (!target && !action.onclick && !navigation)
                                        return [2 /*return*/, "continue"];
                                    signature = [target, action.label, (_r = action.onclick) === null || _r === void 0 ? void 0 : _r.replace(/(['"])(?:\\.|(?!\1).)*\1/g, '"?"').replace(/\d+/g, '#')].join('|');
                                    if (seen.has(signature))
                                        return [2 /*return*/, "continue"];
                                    seen.add(signature);
                                    return [4 /*yield*/, reset()];
                                case 1:
                                    _y.sent();
                                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                                    control = page_1.locator('button,[role="button"],a[onclick],[data-pm-target],[onclick]').nth(action.index);
                                    return [4 /*yield*/, page_1.locator('body').innerHTML()];
                                case 2:
                                    before = _y.sent();
                                    _t = Set.bind;
                                    return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                                case 3:
                                    visibleBefore = new (_t.apply(Set, [void 0, _y.sent()]))();
                                    return [4 /*yield*/, control.click()];
                                case 4:
                                    _y.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(50)];
                                case 5:
                                    _y.sent();
                                    assertErrors();
                                    return [4 /*yield*/, checkStyles()];
                                case 6:
                                    _y.sent();
                                    _u = !interactionPlan && navigation && !target;
                                    if (!_u) return [3 /*break*/, 8];
                                    return [4 /*yield*/, page_1.locator('body').innerHTML()];
                                case 7:
                                    _u = (_y.sent()) === before;
                                    _y.label = 8;
                                case 8:
                                    if (_u)
                                        throw new Error("\u9884\u89C8\u4EA4\u4E92\u9A8C\u6536\u5931\u8D25\uFF1A\u300C".concat(action.label, "\u300D\u70B9\u51FB\u540E\u6CA1\u6709\u53EF\u89C1\u54CD\u5E94"));
                                    return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                                case 9:
                                    visibleAfter = _y.sent();
                                    if (!target) return [3 /*break*/, 10];
                                    _v = [target];
                                    return [3 /*break*/, 12];
                                case 10: return [4 /*yield*/, page_1.evaluate(function (ids) { return ids.filter(function (id) { return !ids.some(function (parentId) { var _a; return parentId !== id && ((_a = document.getElementById(parentId)) === null || _a === void 0 ? void 0 : _a.contains(document.getElementById(id))); }); }); }, visibleAfter.filter(function (id) { return !visibleBefore.has(id); }))];
                                case 11:
                                    _v = _y.sent();
                                    _y.label = 12;
                                case 12:
                                    openedTargets = _v;
                                    _w = 0, openedTargets_1 = openedTargets;
                                    _y.label = 13;
                                case 13:
                                    if (!(_w < openedTargets_1.length)) return [3 /*break*/, 24];
                                    target_1 = openedTargets_1[_w];
                                    return [4 /*yield*/, page_1.evaluate(function (id) { var el = document.getElementById(id); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }, target_1)];
                                case 14:
                                    visible = _y.sent();
                                    if (!visible) return [3 /*break*/, 16];
                                    return [4 /*yield*/, page_1.evaluate(function (id) { var e = document.getElementById(id); if (!e.matches('.modal,.drawer,[role=dialog]'))
                                            return false; var r = e.getBoundingClientRect(); return r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2; }, target_1)];
                                case 15:
                                    outside = _y.sent();
                                    if (outside && strictVisualChecks)
                                        throw new Error('预览布局验收失败：弹窗或抽屉超出视口 ' + target_1);
                                    _y.label = 16;
                                case 16:
                                    if (!visible)
                                        throw new Error("\u9884\u89C8\u4EA4\u4E92\u9A8C\u6536\u5931\u8D25\uFF1A\u300C".concat(action.label || '操作', "\u300D\u672A\u5C55\u793A\u76EE\u6807 ").concat(target_1));
                                    surface = page_1.locator('[id=' + JSON.stringify(target_1) + ']');
                                    close_1 = surface.getByRole('button', { name: /^(返回.*|取消|关闭|×|✕)$/ }).or(surface.getByRole('link', { name: /^(返回.*|取消|关闭)$/ })).first();
                                    _x = !interactionPlan;
                                    if (!_x) return [3 /*break*/, 18];
                                    return [4 /*yield*/, close_1.isVisible()];
                                case 17:
                                    _x = (_y.sent());
                                    _y.label = 18;
                                case 18:
                                    if (!_x) return [3 /*break*/, 23];
                                    return [4 /*yield*/, close_1.click()];
                                case 19:
                                    _y.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(30)];
                                case 20:
                                    _y.sent();
                                    assertErrors();
                                    return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                                case 21:
                                    _y.sent();
                                    return [4 /*yield*/, page_1.evaluate(function (id) { var el = document.getElementById(id); return !!el && el.getClientRects().length > 0; }, target_1)];
                                case 22:
                                    remains = _y.sent();
                                    if (remains)
                                        throw new Error("\u9884\u89C8\u4EA4\u4E92\u9A8C\u6536\u5931\u8D25\uFF1A".concat(target_1, " \u7684\u5173\u95ED\u6216\u8FD4\u56DE\u672A\u751F\u6548"));
                                    _y.label = 23;
                                case 23:
                                    _w++;
                                    return [3 /*break*/, 13];
                                case 24: return [2 /*return*/];
                            }
                        });
                    };
                    _g = 0, _h = verifyBusinessInteractions ? actions : [];
                    _s.label = 37;
                case 37:
                    if (!(_g < _h.length)) return [3 /*break*/, 40];
                    action = _h[_g];
                    return [5 /*yield**/, _loop_1(action)];
                case 38:
                    _s.sent();
                    _s.label = 39;
                case 39:
                    _g++;
                    return [3 /*break*/, 37];
                case 40:
                    if (!styleChecks.some(function (_item, index) { return !verifiedStyles_1.has(index); })) return [3 /*break*/, 59];
                    return [4 /*yield*/, reset()];
                case 41:
                    _s.sent();
                    return [4 /*yield*/, checkStyles()];
                case 42:
                    _s.sent();
                    attempt = 0;
                    _s.label = 43;
                case 43:
                    if (!(attempt < 8 && styleChecks.some(function (_item, index) { return !verifiedStyles_1.has(index); }))) return [3 /*break*/, 59];
                    scopeIds = __spreadArray([], new Set(styleChecks.filter(function (_item, index) { return !verifiedStyles_1.has(index); }).map(function (item) { return item.screenId; })), true);
                    advanced = false;
                    _j = 0, scopeIds_1 = scopeIds;
                    _s.label = 44;
                case 44:
                    if (!(_j < scopeIds_1.length)) return [3 /*break*/, 57];
                    scopeId = scopeIds_1[_j];
                    scope = page_1.locator('[id=' + JSON.stringify(scopeId) + ']');
                    next = scope.locator('[data-page-delta="1"],button[aria-label="下一页"],button[title="下一页"],button[aria-label="Next page"],button[title="Next page"]').first();
                    return [4 /*yield*/, next.isVisible()];
                case 45:
                    _l = !(_s.sent());
                    if (_l) return [3 /*break*/, 47];
                    return [4 /*yield*/, next.isEnabled()];
                case 46:
                    _l = !(_s.sent());
                    _s.label = 47;
                case 47:
                    _k = _l;
                    if (_k) return [3 /*break*/, 49];
                    return [4 /*yield*/, next.getAttribute('aria-disabled')];
                case 48:
                    _k = (_s.sent()) === 'true';
                    _s.label = 49;
                case 49:
                    if (_k)
                        return [3 /*break*/, 56];
                    return [4 /*yield*/, scope.innerHTML()];
                case 50:
                    before = _s.sent();
                    return [4 /*yield*/, next.click()];
                case 51:
                    _s.sent();
                    return [4 /*yield*/, page_1.waitForTimeout(50)];
                case 52:
                    _s.sent();
                    assertErrors();
                    return [4 /*yield*/, checkStyles()];
                case 53:
                    _s.sent();
                    _m = advanced;
                    if (_m) return [3 /*break*/, 55];
                    _o = before;
                    return [4 /*yield*/, scope.innerHTML()];
                case 54:
                    _m = _o !== (_s.sent());
                    _s.label = 55;
                case 55:
                    advanced = _m;
                    _s.label = 56;
                case 56:
                    _j++;
                    return [3 /*break*/, 44];
                case 57:
                    if (!advanced)
                        return [3 /*break*/, 59];
                    _s.label = 58;
                case 58:
                    attempt++;
                    return [3 /*break*/, 43];
                case 59:
                    _loop_2 = function (change) {
                        var entry, target, candidates, count, _z, _0, index, candidate, _1, _2, _3, reference, mismatch, back, _4;
                        return __generator(this, function (_5) {
                            switch (_5.label) {
                                case 0: return [4 /*yield*/, reset()];
                                case 1:
                                    _5.sent();
                                    if (!change.parentScreenId) return [3 /*break*/, 4];
                                    return [4 /*yield*/, page_1.evaluate(function (id) { return window.postMessage({ type: 'pm-runtime-navigate', screenId: id }, '*'); }, change.parentScreenId)];
                                case 2:
                                    _5.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(50)];
                                case 3:
                                    _5.sent();
                                    _5.label = 4;
                                case 4: return [4 /*yield*/, page_1.evaluate(function (id) {
                                        var nodes = Array.from(document.querySelectorAll('button,a,[role="button"],[data-pm-target]'));
                                        var node = nodes.find(function (n) { return n.getClientRects().length > 0 && Array.from(n.attributes).some(function (a) { return ['data-pm-target', 'data-target', 'aria-controls', 'onclick', 'href'].includes(a.name) && (a.value === id || a.value === '#' + id || a.name === 'onclick' && a.value.includes(id)); }); });
                                        if (!node)
                                            return null;
                                        node.setAttribute('data-pm-accept-entry', 'true');
                                        return true;
                                    }, change.surfaceId)];
                                case 5:
                                    entry = _5.sent();
                                    target = page_1.locator("[id=".concat(JSON.stringify(change.surfaceId), "]"));
                                    if (!entry) return [3 /*break*/, 8];
                                    return [4 /*yield*/, page_1.locator('[data-pm-accept-entry="true"]').first().click()];
                                case 6:
                                    _5.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(60)];
                                case 7:
                                    _5.sent();
                                    assertErrors();
                                    return [3 /*break*/, 22];
                                case 8:
                                    candidates = page_1.getByRole('button', { name: /详情|查看|编辑|新增|新建/ }).or(page_1.getByRole('link', { name: /详情|查看|编辑|新增|新建/ }));
                                    _0 = (_z = Math).min;
                                    return [4 /*yield*/, candidates.count()];
                                case 9:
                                    count = _0.apply(_z, [_5.sent(), 12]);
                                    index = 0;
                                    _5.label = 10;
                                case 10:
                                    if (!(index < count)) return [3 /*break*/, 22];
                                    return [4 /*yield*/, reset()];
                                case 11:
                                    _5.sent();
                                    if (!change.parentScreenId) return [3 /*break*/, 14];
                                    return [4 /*yield*/, page_1.evaluate(function (id) { return window.postMessage({ type: 'pm-runtime-navigate', screenId: id }, '*'); }, change.parentScreenId)];
                                case 12:
                                    _5.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(50)];
                                case 13:
                                    _5.sent();
                                    _5.label = 14;
                                case 14:
                                    candidate = candidates.nth(index);
                                    return [4 /*yield*/, candidate.isVisible()];
                                case 15:
                                    _1 = !(_5.sent());
                                    if (_1) return [3 /*break*/, 17];
                                    return [4 /*yield*/, candidate.isEnabled()];
                                case 16:
                                    _1 = !(_5.sent());
                                    _5.label = 17;
                                case 17:
                                    if (_1)
                                        return [3 /*break*/, 21];
                                    return [4 /*yield*/, candidate.click()];
                                case 18:
                                    _5.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(60)];
                                case 19:
                                    _5.sent();
                                    return [4 /*yield*/, target.isVisible()];
                                case 20:
                                    if (_5.sent()) {
                                        assertErrors();
                                        entry = true;
                                        return [3 /*break*/, 22];
                                    }
                                    _5.label = 21;
                                case 21:
                                    index++;
                                    return [3 /*break*/, 10];
                                case 22: return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                                case 23:
                                    _5.sent();
                                    if (!entry)
                                        throw new Error("\u9875\u9762\u8F6C\u6362\u9A8C\u6536\u5931\u8D25\uFF1A".concat(change.surfaceId, " \u539F\u5165\u53E3\u5C1A\u672A\u6253\u5F00\u76EE\u6807\uFF0C\u8BF7\u4EC5\u4FEE\u590D\u8BE5\u76EE\u6807\u7684\u5165\u53E3\u4F9D\u8D56"));
                                    return [4 /*yield*/, target.isVisible()];
                                case 24:
                                    if (!(_5.sent()))
                                        throw new Error("\u9875\u9762\u8F6C\u6362\u9A8C\u6536\u5931\u8D25\uFF1A\u70B9\u51FB\u539F\u5165\u53E3\u540E ".concat(change.surfaceId, " \u672A\u5C55\u793A"));
                                    _2 = 0, _3 = references.filter(function (r) { return r.alignLayout && r.forSurfaceIds.includes(change.surfaceId); });
                                    _5.label = 25;
                                case 25:
                                    if (!(_2 < _3.length)) return [3 /*break*/, 28];
                                    reference = _3[_2];
                                    return [4 /*yield*/, page_1.evaluate(function (_a) {
                                            var referenceId = _a.referenceId, targetId = _a.targetId;
                                            var original = document.getElementById(referenceId), target = document.getElementById(targetId);
                                            if (!original || !target)
                                                return null;
                                            var copy = original.cloneNode(true);
                                            copy.hidden = false;
                                            copy.style.cssText += ';display:block!important;position:fixed!important;left:0!important;top:0!important;visibility:hidden!important;width:' + target.getBoundingClientRect().width + 'px!important';
                                            document.body.append(copy);
                                            var columns = function (root) { var grids = __spreadArray([root], Array.from(root.querySelectorAll('[class*="form-grid"],[class*="formGrid"],[class*="fields-grid"]')), true); for (var _i = 0, grids_1 = grids; _i < grids_1.length; _i++) {
                                                var grid = grids_1[_i];
                                                var style = getComputedStyle(grid);
                                                if (style.display === 'grid' && grid.querySelectorAll('label,dt').length > 1) {
                                                    var value = style.gridTemplateColumns;
                                                    return value === 'none' ? null : value.split(/\s+(?![^()]*\))/).length;
                                                }
                                            } return null; };
                                            try {
                                                var expected = columns(copy), actual = columns(target);
                                                return expected && actual && expected !== actual ? { expected: expected, actual: actual } : null;
                                            }
                                            finally {
                                                copy.remove();
                                            }
                                        }, { referenceId: reference.surfaceId, targetId: change.surfaceId })];
                                case 26:
                                    mismatch = _5.sent();
                                    if (mismatch && strictVisualChecks)
                                        throw new Error("\u9875\u9762\u5E03\u5C40\u9A8C\u6536\u5931\u8D25\uFF1A".concat(change.surfaceId, " \u5B57\u6BB5\u4E3A ").concat(mismatch.actual, " \u5217\uFF0C\u53C2\u8003\u9875\u9762\u4E3A ").concat(mismatch.expected, " \u5217"));
                                    _5.label = 27;
                                case 27:
                                    _2++;
                                    return [3 /*break*/, 25];
                                case 28:
                                    back = target.getByRole('button', { name: /^(返回.*|取消|关闭|×|✕)$/ }).or(target.getByRole('link', { name: /^(返回.*|取消|关闭)$/ })).first();
                                    return [4 /*yield*/, back.isVisible()];
                                case 29:
                                    if (!(_5.sent()))
                                        throw new Error("\u9875\u9762\u8F6C\u6362\u9A8C\u6536\u5931\u8D25\uFF1A".concat(change.surfaceId, " \u7F3A\u5C11\u53EF\u7528\u8FD4\u56DE\u6216\u53D6\u6D88\u6309\u94AE"));
                                    return [4 /*yield*/, back.click()];
                                case 30:
                                    _5.sent();
                                    return [4 /*yield*/, page_1.waitForTimeout(60)];
                                case 31:
                                    _5.sent();
                                    assertErrors();
                                    return [4 /*yield*/, checkPrototypeBackdrops(page_1)];
                                case 32:
                                    _5.sent();
                                    return [4 /*yield*/, target.isVisible()];
                                case 33:
                                    if (_5.sent())
                                        throw new Error("\u9875\u9762\u8F6C\u6362\u9A8C\u6536\u5931\u8D25\uFF1A\u8FD4\u56DE\u540E ".concat(change.surfaceId, " \u4ECD\u7136\u5C55\u793A"));
                                    _4 = change.parentScreenId;
                                    if (!_4) return [3 /*break*/, 35];
                                    return [4 /*yield*/, page_1.locator("[id=".concat(JSON.stringify(change.parentScreenId), "]")).isVisible()];
                                case 34:
                                    _4 = !(_5.sent());
                                    _5.label = 35;
                                case 35:
                                    if (_4)
                                        throw new Error('页面转换验收失败：返回后原宿主页面未恢复');
                                    return [2 /*return*/];
                            }
                        });
                    };
                    _p = 0, _q = verifyBusinessInteractions ? presentationChanges : [];
                    _s.label = 60;
                case 60:
                    if (!(_p < _q.length)) return [3 /*break*/, 63];
                    change = _q[_p];
                    return [5 /*yield**/, _loop_2(change)];
                case 61:
                    _s.sent();
                    _s.label = 62;
                case 62:
                    _p++;
                    return [3 /*break*/, 60];
                case 63:
                    if (!hoverChecks.length) return [3 /*break*/, 66];
                    return [4 /*yield*/, reset()];
                case 64:
                    _s.sent();
                    return [4 /*yield*/, (0, prototypeHoverAcceptance_js_1.checkHoverExpectations)(page_1, hoverChecks)];
                case 65:
                    _s.sent();
                    assertErrors();
                    _s.label = 66;
                case 66:
                    if (overlayChecks.some(function (_item, index) { return !verifiedOverlays_1.has(index); }))
                        throw new Error('弹窗内容验收失败：未能从原有入口打开指定弹窗并检查列表内容');
                    if (!verifyBusinessInteractions) return [3 /*break*/, 68];
                    return [4 /*yield*/, (0, prototypePlannedInteractionAcceptance_js_1.exercisePlannedInteractions)(page_1, interactionPlan, reset, screenId)];
                case 67:
                    _s.sent();
                    _s.label = 68;
                case 68:
                    assertErrors();
                    unverified = styleChecks.find(function (_item, index) { return !verifiedStyles_1.has(index); });
                    if (unverified)
                        throw new Error("\u6837\u5F0F\u9A8C\u6536\u5931\u8D25\uFF1A\u672A\u80FD\u5C55\u793A\u6216\u5B9A\u4F4D\u300C".concat(unverified.label, "\u300D(").concat(unverified.id || unverified.nodeId || unverified.surfaceId, ")\uFF0C\u8BF7\u4FDD\u7559\u76EE\u6807\u5143\u7D20\u5E76\u63D0\u4F9B\u53EF\u6253\u5F00\u5165\u53E3\u540E\u590D\u9A8C\u3002"));
                    return [3 /*break*/, 75];
                case 69:
                    error_1 = _s.sent();
                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                        throw signal.reason;
                    if (!timedOut && interactionPlan && error_1 instanceof Error && error_1.name === 'TimeoutError')
                        throw new Error('[INTERACTION_ACTION_UNRESOLVED] 交互定位未确认：已有控件操作超时，需核对前置条件或遮罩，不能视为浏览器环境不可用');
                    if (timedOut || (error_1 instanceof Error && error_1.name === 'TimeoutError'))
                        throw new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('预览交互验收超时，尚未通过验证，正式原型保持不变');
                    throw error_1;
                case 70:
                    clearTimeout(deadline);
                    signal === null || signal === void 0 ? void 0 : signal.removeEventListener('abort', stop);
                    if (!(context && typeof context.close === 'function')) return [3 /*break*/, 72];
                    return [4 /*yield*/, context.close().catch(function () { })];
                case 71:
                    _s.sent();
                    _s.label = 72;
                case 72:
                    if (!!sharedBrowser) return [3 /*break*/, 74];
                    return [4 /*yield*/, browser.close()];
                case 73:
                    _s.sent();
                    _s.label = 74;
                case 74: return [7 /*endfinally*/];
                case 75: return [2 /*return*/];
            }
        });
    });
}
