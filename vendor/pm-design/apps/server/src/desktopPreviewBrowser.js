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
Object.defineProperty(exports, "__esModule", { value: true });
exports.desktopPreviewResponseError = desktopPreviewResponseError;
exports.desktopPreviewBrowser = desktopPreviewBrowser;
exports.createDesktopPreviewPage = createDesktopPreviewPage;
var node_crypto_1 = require("node:crypto");
var prototypePreviewAvailability_js_1 = require("./prototypePreviewAvailability.js");
function desktopPreviewResponseError(message) {
    return /预览验收已结束|不支持的预览操作|(?:Object|WebContents|Render frame).*destroyed|Target closed|Session closed|debugger is not attached|ERR_IPC_CHANNEL_CLOSED|EPIPE/i.test(message)
        ? new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('桌面预览连接不可用：' + message) : new Error(message);
}
/** Minimal Playwright-compatible transport over the desktop's private process IPC.
 * Prototype evaluation happens only in the desktop's sandboxed renderer. */
function desktopPreviewBrowser(signal) {
    return __awaiter(this, void 0, void 0, function () {
        var pending, receive, windowId, closed, request, close, aborted, disconnected, error_1, page;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    pending = new Map();
                    receive = function (message) { if ((message === null || message === void 0 ? void 0 : message.type) !== 'pm-preview-response')
                        return; var task = pending.get(message.id); if (!task)
                        return; pending.delete(message.id); clearTimeout(task.timer); message.error ? task.reject(desktopPreviewResponseError(message.error)) : task.resolve(message.value); };
                    process.on('message', receive);
                    windowId = (0, node_crypto_1.randomUUID)();
                    closed = false;
                    request = function (op) {
                        var args = [];
                        for (var _i = 1; _i < arguments.length; _i++) {
                            args[_i - 1] = arguments[_i];
                        }
                        return new Promise(function (resolve, reject) {
                            var id = (0, node_crypto_1.randomUUID)();
                            var timer = setTimeout(function () { pending.delete(id); var error = new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('桌面预览连接响应超时'); reject(error); }, 6000);
                            pending.set(id, { resolve: resolve, reject: reject, timer: timer });
                            if (!process.connected || !process.send) {
                                clearTimeout(timer);
                                pending.delete(id);
                                reject(new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('桌面预览连接已断开'));
                                return;
                            }
                            process.send({ type: 'pm-preview-request', id: id, windowId: windowId, op: op, args: args }, function (error) { if (error) {
                                clearTimeout(timer);
                                pending.delete(id);
                                reject(new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('桌面预览连接发送失败：' + error.message));
                            } });
                        });
                    };
                    close = function () { return __awaiter(_this, void 0, void 0, function () { var _i, _a, task; return __generator(this, function (_b) {
                        switch (_b.label) {
                            case 0:
                                if (closed)
                                    return [2 /*return*/];
                                closed = true;
                                _b.label = 1;
                            case 1:
                                _b.trys.push([1, , 4, 5]);
                                if (!(windowId && process.connected)) return [3 /*break*/, 3];
                                return [4 /*yield*/, request('close')];
                            case 2:
                                _b.sent();
                                _b.label = 3;
                            case 3: return [3 /*break*/, 5];
                            case 4:
                                process.removeListener('message', receive);
                                process.removeListener('disconnect', disconnected);
                                signal === null || signal === void 0 ? void 0 : signal.removeEventListener('abort', aborted);
                                for (_i = 0, _a = pending.values(); _i < _a.length; _i++) {
                                    task = _a[_i];
                                    clearTimeout(task.timer);
                                    task.reject(new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('桌面预览连接已结束'));
                                }
                                pending.clear();
                                return [7 /*endfinally*/];
                            case 5: return [2 /*return*/];
                        }
                    }); }); };
                    aborted = function () { void close(); };
                    disconnected = function () { void close(); };
                    process.once('disconnect', disconnected);
                    signal === null || signal === void 0 ? void 0 : signal.addEventListener('abort', aborted, { once: true });
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 5]);
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    return [4 /*yield*/, request('open')];
                case 2:
                    _a.sent();
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    return [3 /*break*/, 5];
                case 3:
                    error_1 = _a.sent();
                    return [4 /*yield*/, close()];
                case 4:
                    _a.sent();
                    throw error_1;
                case 5:
                    page = createDesktopPreviewPage(request);
                    // Only the private probe's existing page/locator subset is exposed by this adapter.
                    return [2 /*return*/, { close: close, newContext: function () { return __awaiter(_this, void 0, void 0, function () {
                                var _this = this;
                                return __generator(this, function (_a) {
                                    return [2 /*return*/, ({ route: function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                                                return [2 /*return*/];
                                            }); }); }, on: function () { }, newPage: function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                                                return [2 /*return*/, page];
                                            }); }); } })];
                                });
                            }); } }];
            }
        });
    });
}
/** Shared probe contract, injectable transport for regression tests. */
function createDesktopPreviewPage(request) {
    var _this = this;
    var wait = function (ms) { return new Promise(function (resolve) { return setTimeout(resolve, ms); }); };
    var evaluate = function (fn, arg) { var _a; return request('evaluate', "(".concat(fn.toString(), ")(").concat((_a = JSON.stringify(arg)) !== null && _a !== void 0 ? _a : 'undefined', ")")); };
    var errors = [];
    var checkErrors = function () { return __awaiter(_this, void 0, void 0, function () { var _i, _a, message, _b, errors_1, callback; return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _i = 0;
                return [4 /*yield*/, request('errors')];
            case 1:
                _a = _c.sent();
                _c.label = 2;
            case 2:
                if (!(_i < _a.length)) return [3 /*break*/, 4];
                message = _a[_i];
                for (_b = 0, errors_1 = errors; _b < errors_1.length; _b++) {
                    callback = errors_1[_b];
                    callback(new Error(message));
                }
                _c.label = 3;
            case 3:
                _i++;
                return [3 /*break*/, 2];
            case 4: return [2 /*return*/];
        }
    }); }); };
    var roleSelector = function (role) { return role === 'link' ? 'a[href],[role="link"]' : 'button,[role="button"],input[type="button"],input[type="submit"]'; };
    var roleFilter = function (find, options) { return "(".concat(find, ").filter(e=>new RegExp(").concat(JSON.stringify(options.name.source), ",").concat(JSON.stringify(options.name.flags), ").test((e.getAttribute('aria-label')||e.textContent||'').trim()))"); };
    var expressions = new WeakMap();
    var makeLocator = function (find) {
        var one = "(".concat(find, ")[0]");
        var evalCode = function (code) { return request('evaluate', code); };
        var result = {
            count: function () { return evalCode("(".concat(find, ").length")); },
            evaluateAll: function (fn, arg) { var _a; return evalCode("(".concat(fn.toString(), ")(").concat(find, ",").concat((_a = JSON.stringify(arg)) !== null && _a !== void 0 ? _a : 'undefined', ")")); },
            nth: function (n) { return makeLocator("(".concat(find, ").slice(").concat(n, ",").concat(n + 1, ")")); }, first: function () { return makeLocator("(".concat(find, ").slice(0,1)")); },
            locator: function (selector) { return makeLocator("Array.from(new Set((".concat(find, ").flatMap(e=>Array.from(e.querySelectorAll(").concat(JSON.stringify(selector), ")))))")); },
            getByRole: function (role, options) { return makeLocator(roleFilter("Array.from(new Set((".concat(find, ").flatMap(e=>Array.from(e.querySelectorAll(").concat(JSON.stringify(roleSelector(role)), ")))))"), options)); },
            or: function (other) { return makeLocator("Array.from(new Set([...(".concat(find, "),...(").concat(expressions.get(other) || '[]', ")])).sort((a,b)=>a===b?0:(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1))")); },
            innerText: function () { return evalCode("(()=>{const e=".concat(one, ";if(!e)throw new Error('\u539F\u578B\u68C0\u67E5\u76EE\u6807\u4E0D\u5B58\u5728');return e.innerText||''})()")); },
            innerHTML: function () { return evalCode("(()=>{const e=".concat(one, ";if(!e)throw new Error('\u539F\u578B\u68C0\u67E5\u76EE\u6807\u4E0D\u5B58\u5728');return e.innerHTML||''})()")); },
            allTextContents: function () { return evalCode("(".concat(find, ").map(e=>e.textContent||'')")); },
            getAttribute: function (name) { return evalCode("(".concat(one, ")?.getAttribute(").concat(JSON.stringify(name), ")??null")); },
            isEnabled: function () { return evalCode("!!(".concat(one, ")&&!(").concat(one, ").matches(':disabled,[aria-disabled=\"true\"]')")); },
            isVisible: function () { return evalCode("(()=>{const e=".concat(one, ";return !!e&&e.getClientRects().length>0&&!['hidden','collapse'].includes(getComputedStyle(e).visibility)})()")); },
            fill: function (value) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, evalCode("(()=>{const e=".concat(one, ";if(!e||e.matches(':disabled,[readonly]')||e.type==='file')throw new Error('\u63A7\u4EF6\u4E0D\u80FD\u586B\u5199');e.focus();if(e.isContentEditable)e.textContent=").concat(JSON.stringify(value), ";else {const p=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,").concat(JSON.stringify(value), ");}e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()"))];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            }); }); },
            selectOption: function (value) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, evalCode("(()=>{const e=".concat(one, ";if(!(e instanceof HTMLSelectElement)||!Array.from(e.options).some(o=>o.value===").concat(JSON.stringify(value), "))throw new Error('\u9009\u9879\u4E0D\u5B58\u5728');e.value=").concat(JSON.stringify(value), ";e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()"))];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            }); }); },
            press: function (value) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, evalCode("(".concat(one, ")?.focus()"))];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, request('press', { key: value })];
                    case 2:
                        _a.sent();
                        return [2 /*return*/];
                }
            }); }); },
            hover: function () { return __awaiter(_this, void 0, void 0, function () { var rect; return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, evalCode("(()=>{const e=".concat(one, ";if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()"))];
                    case 1:
                        rect = _a.sent();
                        if (!rect)
                            throw new Error('悬浮交互验收失败：目标元素不存在');
                        return [4 /*yield*/, request('hover', rect)];
                    case 2:
                        _a.sent();
                        return [2 /*return*/];
                }
            }); }); },
            click: function () { return __awaiter(_this, void 0, void 0, function () {
                var end, previous, stable, _loop_1, state_1, error;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            end = Date.now() + 5000;
                            stable = 0;
                            _loop_1 = function () {
                                var rect;
                                return __generator(this, function (_b) {
                                    switch (_b.label) {
                                        case 0: return [4 /*yield*/, evalCode("(()=>{const e=".concat(one, ";if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const hit=document.elementFromPoint(x,y);return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&!e.matches(':disabled,[aria-disabled=\"true\"]')&&hit&&(hit===e||e.contains(hit))?{x,y,w:r.width,h:r.height}:null})()"))];
                                        case 1:
                                            rect = _b.sent();
                                            if (!(rect && previous && Object.keys(rect).every(function (key) { return Math.abs(rect[key] - previous[key]) < 0.01; }))) return [3 /*break*/, 4];
                                            if (!(++stable >= 2)) return [3 /*break*/, 3];
                                            return [4 /*yield*/, request('click', rect)];
                                        case 2:
                                            _b.sent();
                                            return [2 /*return*/, { value: void 0 }];
                                        case 3: return [3 /*break*/, 5];
                                        case 4:
                                            stable = 0;
                                            _b.label = 5;
                                        case 5:
                                            previous = rect;
                                            return [4 /*yield*/, wait(50)];
                                        case 6:
                                            _b.sent();
                                            return [2 /*return*/];
                                    }
                                });
                            };
                            _a.label = 1;
                        case 1:
                            if (!(Date.now() < end)) return [3 /*break*/, 3];
                            return [5 /*yield**/, _loop_1()];
                        case 2:
                            state_1 = _a.sent();
                            if (typeof state_1 === "object")
                                return [2 /*return*/, state_1.value];
                            return [3 /*break*/, 1];
                        case 3:
                            error = new Error('预览控件不可点击或动画未稳定');
                            error.name = 'TimeoutError';
                            throw error;
                    }
                });
            }); },
        };
        var guarded = new Proxy(result, { get: function (target, key) { if (typeof key === 'string' && !(key in target) && key !== 'then' && key !== 'toJSON')
                throw new prototypePreviewAvailability_js_1.PreviewBrowserUnavailableError('桌面验收适配器不支持方法：' + key); return Reflect.get(target, key); } });
        expressions.set(guarded, find);
        return guarded;
    };
    var locator = function (selector) { return makeLocator("Array.from(document.querySelectorAll(".concat(JSON.stringify(selector), "))")); };
    var page = { screenshot: function () { return __awaiter(_this, void 0, void 0, function () { var _a, _b; return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    _b = (_a = Buffer).from;
                    return [4 /*yield*/, request('screenshot')];
                case 1: return [2 /*return*/, _b.apply(_a, [_c.sent(), 'base64'])];
            }
        }); }); }, mouse: { move: function (x, y) { return request('hover', { x: x, y: y }); } }, getByRole: function (role, options) { return makeLocator(roleFilter("Array.from(document.querySelectorAll(".concat(JSON.stringify(roleSelector(role)), "))"), options)); }, setDefaultTimeout: function () { }, on: function (event, callback) { if (event === 'pageerror')
            errors.push(callback); },
        goto: function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, request('reset', '')];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        }); }); }, setContent: function (html) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, request('reset', html)];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        }); }); }, evaluate: evaluate, waitForTimeout: function (ms) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, wait(ms)];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, checkErrors()];
                case 2:
                    _a.sent();
                    return [2 /*return*/];
            }
        }); }); }, setViewportSize: function (viewport) { return request('viewport', viewport); }, locator: locator };
    return page;
}
