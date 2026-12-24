"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewEvidenceDirectory = void 0;
exports.reviewBrowserPlan = reviewBrowserPlan;
exports.verifyReviewPrototype = verifyReviewPrototype;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var playwright_core_1 = require("playwright-core");
var desktopPreviewBrowser_js_1 = require("./desktopPreviewBrowser.js");
var prototypePreviewBrowser_js_1 = require("./prototypePreviewBrowser.js");
var prototypePreviewDocument_js_1 = require("../../web/src/prototypePreviewDocument.js");
var prototypePreviewPreparation_js_1 = require("../../web/src/prototypePreviewPreparation.js");
var config_js_1 = require("./config.js");
function selector(value) { if (typeof value !== 'string' || !value || value.length > 500)
    throw Error('控件选择器无效'); return value; }
function reviewBrowserPlan(value) {
    if (!value || typeof value.pageId !== 'string' || !Array.isArray(value.steps) || value.steps.length > 12 || !Array.isArray(value.assertions) || !value.assertions.length || value.assertions.length > 12 || value.mobile !== undefined && typeof value.mobile !== 'boolean')
        throw Error('请提供页面、最多12个步骤及1到12条断言');
    for (var _i = 0, _a = value.steps; _i < _a.length; _i++) {
        var step = _a[_i];
        if (!step || !['click', 'fill', 'select', 'press'].includes(step.action))
            throw Error('不支持该验证操作');
        selector(step.selector);
        if (step.action !== 'click' && (typeof step.value !== 'string' || step.value.length > 1000))
            throw Error('操作值无效');
        if (step.action === 'press' && !['Enter', 'Tab', 'Escape', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Space'].includes(step.value))
            throw Error('仅允许常用表单按键');
    }
    for (var _b = 0, _c = value.assertions; _b < _c.length; _b++) {
        var assertion = _c[_b];
        if (!assertion || !['visible', 'hidden', 'text_contains', 'value_equals', 'count_equals', 'valid', 'invalid'].includes(assertion.condition))
            throw Error('断言无效');
        selector(assertion.selector);
        if (['text_contains', 'value_equals'].includes(assertion.condition) && (typeof assertion.expected !== 'string' || assertion.expected.length > 1000))
            throw Error('断言预期无效');
        if (assertion.condition === 'count_equals' && (!Number.isInteger(assertion.expected) || assertion.expected < 0 || assertion.expected > 500))
            throw Error('数量断言无效');
    }
    return value;
}
var reviewEvidenceDirectory = function (spaceId) { if (!/^[\w-]{1,100}$/.test(spaceId))
    throw Error('评审标识无效'); return node_path_1.default.join(config_js_1.DATA_DIR, 'review-evidence', spaceId); };
exports.reviewEvidenceDirectory = reviewEvidenceDirectory;
function verifyReviewPrototype(html, plan, spaceId, evidenceId, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var controller, timer, combined, browser, page, errors, observations, phase, output, stop, embedded, _a, context, _i, _b, _c, index, step, target, label, assertions, _d, _e, assertion, observed, passed, error_1, image, dir, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    controller = new AbortController(), timer = setTimeout(function () { return controller.abort(); }, 40000), combined = AbortSignal.any([signal, controller.signal]);
                    errors = [];
                    observations = [];
                    phase = 'launch';
                    output = {};
                    stop = function () { void (browser === null || browser === void 0 ? void 0 : browser.close()); };
                    combined.addEventListener('abort', stop, { once: true });
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, 30, 31, 37]);
                    combined.throwIfAborted();
                    embedded = process.env.PM_DESIGN_DESKTOP_PREVIEW === '1' && !!process.send;
                    if (!embedded) return [3 /*break*/, 3];
                    return [4 /*yield*/, (0, desktopPreviewBrowser_js_1.desktopPreviewBrowser)(combined)];
                case 2:
                    _a = _g.sent();
                    return [3 /*break*/, 5];
                case 3: return [4 /*yield*/, playwright_core_1.chromium.launch({ executablePath: (0, prototypePreviewBrowser_js_1.prototypeBrowserExecutable)(), headless: true, timeout: 10000 })];
                case 4:
                    _a = _g.sent();
                    _g.label = 5;
                case 5:
                    browser = _a;
                    return [4 /*yield*/, browser.newContext({ viewport: plan.mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }, serviceWorkers: 'block', acceptDownloads: false })];
                case 6:
                    context = _g.sent();
                    return [4 /*yield*/, context.route('**/*', function (route) { return route.abort(); })];
                case 7:
                    _g.sent();
                    return [4 /*yield*/, context.newPage()];
                case 8:
                    page = _g.sent();
                    page.setDefaultTimeout(3500);
                    page.on('pageerror', function (error) { return errors.push(error.message.slice(0, 300)); });
                    page.on('dialog', function (dialog) { return void dialog.dismiss(); });
                    page.on('popup', function (popup) { return void popup.close(); });
                    page.on('download', function (download) { return void download.cancel(); });
                    phase = 'load';
                    return [4 /*yield*/, page.setContent((0, prototypePreviewDocument_js_1.buildPrototypePreviewDocument)((0, prototypePreviewPreparation_js_1.preparePrototypePreviewHtml)(html, false), { screenId: plan.pageId }), { waitUntil: 'domcontentloaded', timeout: 7000 })];
                case 9:
                    _g.sent();
                    return [4 /*yield*/, page.evaluate(function (id) {
                            var win = window;
                            if (!document.getElementById(id))
                                throw Error('快照中找不到待验证页面');
                            if (typeof win.switchScreen === 'function')
                                win.switchScreen(id);
                            else if (typeof win.showScreen === 'function')
                                win.showScreen(id);
                            else {
                                var target_1 = document.getElementById(id);
                                if (target_1.classList.contains('screen'))
                                    document.querySelectorAll('.screen').forEach(function (node) { return node.classList.toggle('active', node === target_1); });
                            }
                        }, plan.pageId)];
                case 10:
                    _g.sent();
                    return [4 /*yield*/, page.waitForTimeout(100)];
                case 11:
                    _g.sent();
                    phase = 'steps';
                    _i = 0, _b = plan.steps.entries();
                    _g.label = 12;
                case 12:
                    if (!(_i < _b.length)) return [3 /*break*/, 25];
                    _c = _b[_i], index = _c[0], step = _c[1];
                    combined.throwIfAborted();
                    target = page.locator(step.selector);
                    return [4 /*yield*/, target.count()];
                case 13:
                    if ((_g.sent()) !== 1)
                        throw Error("\u7B2C".concat(index + 1, "\u6B65\u9009\u62E9\u5668\u987B\u552F\u4E00\u547D\u4E2D\u63A7\u4EF6"));
                    return [4 /*yield*/, page.evaluate(function (selector) { var node = document.querySelector(selector); return node ? (node.getAttribute('aria-label') || node.getAttribute('placeholder') || node.textContent || node.id).trim().slice(0, 100) : selector; }, step.selector)];
                case 14:
                    label = _g.sent();
                    if (!(step.action === 'click')) return [3 /*break*/, 16];
                    return [4 /*yield*/, target.click()];
                case 15:
                    _g.sent();
                    return [3 /*break*/, 22];
                case 16:
                    if (!(step.action === 'fill')) return [3 /*break*/, 18];
                    return [4 /*yield*/, target.fill(step.value)];
                case 17:
                    _g.sent();
                    return [3 /*break*/, 22];
                case 18:
                    if (!(step.action === 'select')) return [3 /*break*/, 20];
                    return [4 /*yield*/, target.selectOption(step.value)];
                case 19:
                    _g.sent();
                    return [3 /*break*/, 22];
                case 20: return [4 /*yield*/, target.press(step.value)];
                case 21:
                    _g.sent();
                    _g.label = 22;
                case 22: return [4 /*yield*/, page.waitForTimeout(60)];
                case 23:
                    _g.sent();
                    observations.push({ step: index + 1, action: step.action, target: label, selector: step.selector, executed: true });
                    _g.label = 24;
                case 24:
                    _i++;
                    return [3 /*break*/, 12];
                case 25:
                    phase = 'assertions';
                    assertions = [];
                    _d = 0, _e = plan.assertions;
                    _g.label = 26;
                case 26:
                    if (!(_d < _e.length)) return [3 /*break*/, 29];
                    assertion = _e[_d];
                    combined.throwIfAborted();
                    return [4 /*yield*/, page.evaluate(function (a) {
                            var nodes = Array.from(document.querySelectorAll(a.selector)), node = nodes[0];
                            var visibility = nodes.map(function (n) { var r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width > 0 && r.height > 0 && s.display !== 'none' && !['hidden', 'collapse'].includes(s.visibility); });
                            if (a.condition === 'count_equals')
                                return { actual: nodes.length, passed: nodes.length === a.expected };
                            if (a.condition === 'hidden')
                                return { actual: visibility.some(Boolean) ? 'visible' : 'hidden', passed: !visibility.some(Boolean) };
                            if (!node)
                                return { actual: 'missing', passed: false };
                            if (a.condition === 'visible')
                                return { actual: visibility[0] ? 'visible' : 'hidden', passed: visibility[0] };
                            if (a.condition === 'text_contains')
                                return { actual: (node.textContent || '').trim().slice(0, 700), passed: (node.textContent || '').includes(a.expected) };
                            if (a.condition === 'value_equals')
                                return { actual: node.value, passed: node.value === a.expected };
                            if (!('validity' in node))
                                return { actual: 'not a form control', passed: false };
                            return { actual: node.validity.valid ? 'valid' : 'invalid', passed: a.condition === 'valid' ? node.validity.valid : !node.validity.valid };
                        }, assertion)];
                case 27:
                    observed = _g.sent();
                    assertions.push(__assign(__assign({}, assertion), observed));
                    _g.label = 28;
                case 28:
                    _d++;
                    return [3 /*break*/, 26];
                case 29:
                    passed = assertions.every(function (a) { return a.passed; }) && errors.length === 0;
                    return [2 /*return*/, Object.assign(output, { outcome: passed ? 'passed' : 'assertion_failed', passed: passed, observations: observations, assertions: assertions, errors: errors, scope: '仅本轮原型的离线页面交互，不代表后台保存、接口或消息送达' })];
                case 30:
                    error_1 = _g.sent();
                    signal.throwIfAborted();
                    return [2 /*return*/, Object.assign(output, { outcome: phase === 'launch' ? 'unavailable' : 'operation_failed', passed: false, observations: observations, errors: errors, message: controller.signal.aborted ? '本场景验证超时' : error_1 instanceof Error ? error_1.message.slice(0, 500) : '验证未完成', scope: '操作失败不自动等同于产品缺陷；需核对控件和场景是否正确' })];
                case 31:
                    if (!(page && !combined.aborted)) return [3 /*break*/, 35];
                    _g.label = 32;
                case 32:
                    _g.trys.push([32, 34, , 35]);
                    return [4 /*yield*/, page.screenshot({ type: 'jpeg', quality: 40, timeout: 3000 })];
                case 33:
                    image = _g.sent();
                    if (image.length < 1000000) {
                        dir = (0, exports.reviewEvidenceDirectory)(spaceId);
                        node_fs_1.default.mkdirSync(dir, { recursive: true });
                        output.screenshotId = evidenceId;
                        node_fs_1.default.writeFileSync(node_path_1.default.join(dir, evidenceId + '.jpg'), image);
                    }
                    return [3 /*break*/, 35];
                case 34:
                    _f = _g.sent();
                    return [3 /*break*/, 35];
                case 35:
                    clearTimeout(timer);
                    combined.removeEventListener('abort', stop);
                    return [4 /*yield*/, (browser === null || browser === void 0 ? void 0 : browser.close().catch(function () { }))];
                case 36:
                    _g.sent();
                    return [7 /*endfinally*/];
                case 37: return [2 /*return*/];
            }
        });
    });
}
