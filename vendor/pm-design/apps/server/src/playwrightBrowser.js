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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaywrightBrowser = void 0;
var playwrightMcpClient_js_1 = require("./playwrightMcpClient.js");
var browserPageProbe_js_1 = require("./browserPageProbe.js");
var PlaywrightBrowser = /** @class */ (function () {
    function PlaywrightBrowser(name, cli) {
        this.elements = new Map();
        this.client = new playwrightMcpClient_js_1.PlaywrightMcpClient(name, cli);
    }
    PlaywrightBrowser.prototype.connect = function () {
        return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, this.client.initialize()];
                case 1:
                    _a.sent();
                    return [2 /*return*/, this.collect('read', undefined, undefined, 120000)];
            }
        }); });
    };
    PlaywrightBrowser.prototype.close = function () { this.client.close(); };
    PlaywrightBrowser.prototype.collect = function (action, element, signal, timeout) {
        return __awaiter(this, void 0, void 0, function () {
            var job, functionText, result, _a, _i, _b, item;
            var _c;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        job = JSON.stringify(__assign({ action: action }, (element ? { element: element } : {})));
                        functionText = "() => { const pageAction = ".concat(browserPageProbe_js_1.browserPageProbeSource, "; if(!/^https?:$/.test(location.protocol)) return {error:'\u8BF7\u9009\u62E9\u666E\u901A HTTP/HTTPS \u7F51\u9875'}; const result=pageAction(").concat(job, "); if(").concat(JSON.stringify(action), "==='read'){ for(const item of result.elements){ const node=globalThis.__pmBrowserNodes.get(item.id); const parts=[]; for(let e=node;e&&e.nodeType===1;e=e.parentElement){const siblings=e.parentElement?[...e.parentElement.children].filter(x=>x.tagName===e.tagName):[e]; parts.unshift(e.tagName.toLowerCase()+':nth-of-type('+(siblings.indexOf(e)+1)+')');} item.selector=parts.join(' > '); } } return result; }");
                        _a = playwrightMcpClient_js_1.mcpJson;
                        return [4 /*yield*/, this.client.call('browser_evaluate', { function: functionText }, signal, timeout)];
                    case 1:
                        result = _a.apply(void 0, [_d.sent()]);
                        if (result === null || result === void 0 ? void 0 : result.error)
                            throw Error(result.error);
                        if (action === 'read') {
                            this.elements.clear();
                            for (_i = 0, _b = result.elements || []; _i < _b.length; _i++) {
                                item = _b[_i];
                                this.elements.set(item.id, item);
                            }
                        }
                        // CSS selectors are execution details; expose only stable per-read ids to the model.
                        return [2 /*return*/, __assign(__assign({}, result), { elements: (_c = result.elements) === null || _c === void 0 ? void 0 : _c.map(function (_a) {
                                    var selector = _a.selector, e = __rest(_a, ["selector"]);
                                    return e;
                                }), provider: 'playwright-mcp' })];
                }
            });
        });
    };
    PlaywrightBrowser.prototype.execute = function (args, signal) {
        return __awaiter(this, void 0, void 0, function () {
            var meta, result, image, target, check, _a;
            var _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                        if (args.action === 'read' || args.action === 'styles')
                            return [2 /*return*/, this.collect(args.action, args.element, signal)];
                        if (!(args.action === 'capture')) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.collect('snapshot', undefined, signal)];
                    case 1:
                        meta = _c.sent();
                        return [4 /*yield*/, this.client.call('browser_take_screenshot', { type: 'jpeg', scale: 'css', fullPage: false }, signal)];
                    case 2:
                        result = _c.sent();
                        image = (_b = result.content) === null || _b === void 0 ? void 0 : _b.find(function (c) { return c.type === 'image' && c.data && ['image/jpeg', 'image/png'].includes(c.mimeType || ''); });
                        if (!image)
                            throw Error('Playwright 未返回截图图片，请检查扩展连接');
                        return [2 /*return*/, __assign(__assign({}, meta), { image: "data:".concat(image.mimeType, ";base64,").concat(image.data), notice: 'Playwright MCP 返回的当前视口真实截图，图片使用 CSS 像素尺寸。' })];
                    case 3:
                        if (!(args.action === 'scroll')) return [3 /*break*/, 5];
                        if (!['up', 'down'].includes(args.value))
                            throw Error('滚动方向无效');
                        return [4 /*yield*/, this.client.call('browser_evaluate', { function: "() => { window.scrollBy({top:".concat(args.value === 'up' ? '-' : '', "innerHeight,behavior:'instant'}); return {ok:true}; }") }, signal)];
                    case 4:
                        _c.sent();
                        return [2 /*return*/, { ok: true }];
                    case 5:
                        if (!['click', 'input', 'select'].includes(args.action))
                            throw Error('不支持的网页操作');
                        target = this.elements.get(args.element);
                        if (!(target === null || target === void 0 ? void 0 : target.selector))
                            throw Error('目标元素已失效，请重新读取页面');
                        _a = playwrightMcpClient_js_1.mcpJson;
                        return [4 /*yield*/, this.client.call('browser_evaluate', { function: "() => { const e=globalThis.__pmBrowserNodes?.get(".concat(JSON.stringify(args.element), "); return !!e&&e.isConnected&&e===document.querySelector(").concat(JSON.stringify(target.selector), ")&&!!e.getClientRects().length&&!e.disabled&&!e.readOnly&&!e.matches('input[type=password],input[type=hidden],input[type=file],[autocomplete=\"one-time-code\"],[autocomplete^=\"cc-\"]'); }") }, signal)];
                    case 6:
                        check = _a.apply(void 0, [_c.sent()]);
                        if (!check)
                            throw Error('目标元素已变化或属于敏感字段，请重新读取页面');
                        if (!(args.action === 'click')) return [3 /*break*/, 8];
                        return [4 /*yield*/, this.client.call('browser_click', { target: target.selector, element: target.label || target.tag }, signal)];
                    case 7:
                        _c.sent();
                        return [3 /*break*/, 12];
                    case 8:
                        if (!(args.action === 'input')) return [3 /*break*/, 10];
                        return [4 /*yield*/, this.client.call('browser_type', { target: target.selector, element: target.label || target.tag, text: args.value, submit: false }, signal)];
                    case 9:
                        _c.sent();
                        return [3 /*break*/, 12];
                    case 10: return [4 /*yield*/, this.client.call('browser_select_option', { target: target.selector, element: target.label || target.tag, values: [args.value] }, signal)];
                    case 11:
                        _c.sent();
                        _c.label = 12;
                    case 12:
                        this.elements.clear();
                        return [2 /*return*/, { ok: true }];
                }
            });
        });
    };
    return PlaywrightBrowser;
}());
exports.PlaywrightBrowser = PlaywrightBrowser;
