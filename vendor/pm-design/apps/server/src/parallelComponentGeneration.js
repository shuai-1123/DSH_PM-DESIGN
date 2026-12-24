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
exports.parallelComponentGeneration = parallelComponentGeneration;
var compileComponentsPrototype_ts_1 = require("../../web/src/compileComponentsPrototype.ts");
var prototypeGenerationRetry_js_1 = require("./prototypeGenerationRetry.js");
/** Independent JSON pages share one local compiler; arbitrary HTML scripts are never merged in parallel. */
function parallelComponentGeneration(input) {
    return __awaiter(this, void 0, void 0, function () {
        function worker() {
            return __awaiter(this, void 0, void 0, function () {
                var _loop_1;
                var _a, _b, _c;
                return __generator(this, function (_d) {
                    switch (_d.label) {
                        case 0:
                            _loop_1 = function () {
                                var scope, last_1, accepted, error_1;
                                return __generator(this, function (_e) {
                                    switch (_e.label) {
                                        case 0:
                                            (_a = input.signal) === null || _a === void 0 ? void 0 : _a.throwIfAborted();
                                            scope = scopes[cursor++];
                                            if (Date.now() >= deadline) {
                                                failures.push(scope + '：达到本批生成时限，尚未启动');
                                                return [2 /*return*/, "continue"];
                                            }
                                            _e.label = 1;
                                        case 1:
                                            _e.trys.push([1, 3, , 4]);
                                            input.onProgress(scope, '正在生成');
                                            last_1 = 0;
                                            return [4 /*yield*/, (0, prototypeGenerationRetry_js_1.runValidatedPrototypeGeneration)({ prompt: input.promptFor(scope), timeoutMs: Math.max(1, deadline - Date.now()), signal: input.signal, generate: input.generate, cache: (_b = input.cacheFor) === null || _b === void 0 ? void 0 : _b.call(input, scope),
                                                    onEvent: function (event) { if (Date.now() - last_1 > 1500) {
                                                        last_1 = Date.now();
                                                        input.onProgress(scope, event.type === 'tick' && event.message ? event.message : '正在接收模型输出');
                                                    } },
                                                    onRetry: function (reason) { return input.onProgress(scope, '修复一次：' + reason); },
                                                    validate: function (content) {
                                                        var spec = (0, compileComponentsPrototype_ts_1.parseComponentsPrototypeSpec)(content);
                                                        if (!(spec === null || spec === void 0 ? void 0 : spec.pages.length))
                                                            throw Error('缺少 pages/blocks 页面结构');
                                                        if (!spec.pages.some(function (p) { return p.title === scope && !p.embedded; }))
                                                            throw Error('缺少目标页面：' + scope);
                                                        if (spec.pages.some(function (p) { return p.title !== scope && p.parentTitle !== scope; }))
                                                            throw Error('返回了未授权的其它页面');
                                                        (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)(spec);
                                                        return JSON.stringify(spec);
                                                    } })];
                                        case 2:
                                            accepted = _e.sent();
                                            pages.set(scope, (0, compileComponentsPrototype_ts_1.parseComponentsPrototypeSpec)(accepted).pages);
                                            input.onProgress(scope, '已完成并缓存，等待统一验收');
                                            return [3 /*break*/, 4];
                                        case 3:
                                            error_1 = _e.sent();
                                            if ((_c = input.signal) === null || _c === void 0 ? void 0 : _c.aborted)
                                                throw error_1;
                                            failures.push("".concat(scope, "\uFF1A").concat(error_1 instanceof Error ? error_1.message : String(error_1)));
                                            input.onProgress(scope, '失败，可只重试未完成页面');
                                            return [3 /*break*/, 4];
                                        case 4: return [2 /*return*/];
                                    }
                                });
                            };
                            _d.label = 1;
                        case 1:
                            if (!(cursor < scopes.length)) return [3 /*break*/, 3];
                            return [5 /*yield**/, _loop_1()];
                        case 2:
                            _d.sent();
                            return [3 /*break*/, 1];
                        case 3: return [2 /*return*/];
                    }
                });
            });
        }
        var scopes, pages, failures, deadline, cursor;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (input.scopes.length > 16)
                        throw Error('每批最多生成 16 个页面，请分批生成');
                    scopes = __spreadArray([], new Set(input.scopes), true), pages = new Map(), failures = [];
                    deadline = Date.now() + input.timeoutMs;
                    cursor = 0;
                    return [4 /*yield*/, Promise.all(Array.from({ length: Math.min(2, scopes.length) }, worker))];
                case 1:
                    _a.sent();
                    if (failures.length)
                        throw Error('部分页面生成失败；已完成页面保留在同版本缓存中，再次生成将仅补齐未完成页面。' + failures.join('；'));
                    return [2 /*return*/, JSON.stringify({ pages: scopes.flatMap(function (scope) { return pages.get(scope) || []; }) })];
            }
        });
    });
}
