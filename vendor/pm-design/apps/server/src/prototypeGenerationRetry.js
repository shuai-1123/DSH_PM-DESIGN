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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runValidatedPrototypeGeneration = runValidatedPrototypeGeneration;
/** Retry only uncommitted prototype generation. Persistence deliberately lives
 * outside this helper, so a failed save or revision conflict is never replayed. */
function runValidatedPrototypeGeneration(input) {
    return __awaiter(this, void 0, void 0, function () {
        var now, deadline, cached, accepted, error_1, prompt, failureReason, attempt, remainingMs, artifact, _a, _b, _c, event_1, e_1_1, accepted, error_2;
        var _d, e_1, _e, _f;
        var _g, _h, _j, _k, _l, _m, _o, _p, _q;
        return __generator(this, function (_r) {
            switch (_r.label) {
                case 0:
                    now = input.now || Date.now;
                    deadline = now() + input.timeoutMs;
                    cached = null;
                    try {
                        cached = ((_g = input.cache) === null || _g === void 0 ? void 0 : _g.get()) || null;
                    }
                    catch ( /* Telemetry/cache availability must not block generation. */_s) { /* Telemetry/cache availability must not block generation. */ }
                    if (!cached) return [3 /*break*/, 4];
                    (_h = input.signal) === null || _h === void 0 ? void 0 : _h.throwIfAborted();
                    _r.label = 1;
                case 1:
                    _r.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, input.validate(cached)];
                case 2:
                    accepted = _r.sent();
                    input.onEvent({ type: 'tick', elapsedSec: 0, message: '命中同版本生成缓存，已重新校验' });
                    return [2 /*return*/, accepted];
                case 3:
                    error_1 = _r.sent();
                    (_j = input.signal) === null || _j === void 0 ? void 0 : _j.throwIfAborted();
                    if (error_1 && typeof error_1 === 'object' && 'retryable' in error_1 && error_1.retryable === false)
                        throw error_1;
                    try {
                        (_k = input.cache) === null || _k === void 0 ? void 0 : _k.delete();
                    }
                    catch (_t) { }
                    return [3 /*break*/, 4];
                case 4:
                    prompt = input.prompt;
                    failureReason = "未返回可保存的原型内容";
                    attempt = 0;
                    _r.label = 5;
                case 5:
                    if (!(attempt < 2)) return [3 /*break*/, 23];
                    (_l = input.signal) === null || _l === void 0 ? void 0 : _l.throwIfAborted();
                    remainingMs = deadline - now();
                    if (remainingMs <= 0) {
                        throw new Error("\u539F\u578B\u751F\u6210\u5DF2\u8FBE\u5230\u603B\u65F6\u9650\uFF1A".concat(failureReason));
                    }
                    artifact = null;
                    _r.label = 6;
                case 6:
                    _r.trys.push([6, 11, 12, 17]);
                    _a = true, _b = (e_1 = void 0, __asyncValues(input.generate(prompt, attempt === 0 ? remainingMs : Math.min(remainingMs, 120000))));
                    _r.label = 7;
                case 7: return [4 /*yield*/, _b.next()];
                case 8:
                    if (!(_c = _r.sent(), _d = _c.done, !_d)) return [3 /*break*/, 10];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    (_m = input.signal) === null || _m === void 0 ? void 0 : _m.throwIfAborted();
                    // A process/network failure is not a rejected candidate. Do not silently
                    // repeat potentially costly agent work or expose an error before retry.
                    if (event_1.type === "error")
                        throw new Error(event_1.message);
                    if (event_1.type === "artifact")
                        artifact = event_1.content;
                    else if (event_1.type !== "end")
                        input.onEvent(event_1);
                    _r.label = 9;
                case 9:
                    _a = true;
                    return [3 /*break*/, 7];
                case 10: return [3 /*break*/, 17];
                case 11:
                    e_1_1 = _r.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 17];
                case 12:
                    _r.trys.push([12, , 15, 16]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 14];
                    return [4 /*yield*/, _e.call(_b)];
                case 13:
                    _r.sent();
                    _r.label = 14;
                case 14: return [3 /*break*/, 16];
                case 15:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 16: return [7 /*endfinally*/];
                case 17:
                    (_o = input.signal) === null || _o === void 0 ? void 0 : _o.throwIfAborted();
                    _r.label = 18;
                case 18:
                    _r.trys.push([18, 20, , 21]);
                    if (!(artifact === null || artifact === void 0 ? void 0 : artifact.trim()))
                        throw new Error("未返回可保存的原型内容");
                    return [4 /*yield*/, input.validate(artifact)];
                case 19:
                    accepted = _r.sent();
                    try {
                        (_p = input.cache) === null || _p === void 0 ? void 0 : _p.put(accepted);
                    }
                    catch (_u) { }
                    return [2 /*return*/, accepted];
                case 20:
                    error_2 = _r.sent();
                    if (error_2 && typeof error_2 === 'object' && 'retryable' in error_2 && error_2.retryable === false)
                        throw error_2;
                    failureReason = error_2 instanceof Error ? error_2.message : String(error_2);
                    return [3 /*break*/, 21];
                case 21:
                    (_q = input.signal) === null || _q === void 0 ? void 0 : _q.throwIfAborted();
                    if (attempt === 1) {
                        throw new Error("\u81EA\u52A8\u7EA0\u6B63\u540E\u4ECD\u65E0\u6CD5\u4FDD\u5B58\u539F\u578B\uFF1A".concat(failureReason, "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002"));
                    }
                    if (now() >= deadline) {
                        throw new Error("\u539F\u578B\u751F\u6210\u5DF2\u8FBE\u5230\u603B\u65F6\u9650\uFF1A".concat(failureReason));
                    }
                    input.onRetry(failureReason);
                    prompt = "".concat(input.prompt, "\n\n\u3010\u539F\u578B\u81EA\u52A8\u7EA0\u9519 \u2014 \u5FC5\u987B\u5B8C\u6210\u5B9E\u9645\u4FEE\u590D\u3011\n\u4E0A\u4E00\u8F6E\u5019\u9009\u5C1A\u672A\u4FDD\u5B58\uFF0C\u5177\u4F53\u95EE\u9898\uFF1A").concat(failureReason, "\n\u8BF7\u57FA\u4E8E\u539F\u4EFB\u52A1\u4E0E\u4E0B\u9762\u7684\u4E0A\u4E00\u8F6E\u5019\u9009\u4FEE\u590D\u95EE\u9898\uFF0C\u91CD\u65B0\u8F93\u51FA\u4E00\u4EFD\u5B8C\u6574\u7684 prototype artifact\u3002\u4FDD\u7559\u5DF2\u7ECF\u5B9E\u73B0\u7684\u7528\u6237\u4FEE\u6539\uFF0C\u4E0D\u8981\u53EA\u6062\u590D\u65E7\u7A3F\u3001\u5220\u9664\u4EA4\u4E92\u6216\u56DE\u590D\u4FEE\u590D\u8BA1\u5212\u3002\n\u82E5\u5220\u9664\u6216\u91CD\u547D\u540D\u8868\u5355\u8282\u70B9\uFF0C\u5FC5\u987B\u540C\u6B65\u4FEE\u6539\u6253\u5F00\u5F39\u7A97\u3001\u521D\u59CB\u5316\u548C\u63D0\u4EA4\u51FD\u6570\u7684\u4F9D\u8D56\uFF1B\u4FDD\u7559\u5FC5\u8981\u4E1A\u52A1\u6821\u9A8C\uFF0C\u4E0D\u5F97\u8BA9\u7A7A\u8282\u70B9\u8BBF\u95EE\u4E2D\u65AD\u540E\u7EED\u4EA4\u4E92\u3002\u4FDD\u6301\u6388\u6743\u8303\u56F4\u3001\u7A33\u5B9A\u6839\u8282\u70B9\u548C\u5176\u4ED6\u9875\u9762\u4E0D\u53D8\u3002\n\n--- \u4E0A\u4E00\u8F6E\u672A\u4FDD\u5B58\u5019\u9009\u5F00\u59CB ---\n").concat(artifact || "（未返回原型内容）", "\n--- \u4E0A\u4E00\u8F6E\u672A\u4FDD\u5B58\u5019\u9009\u7ED3\u675F ---");
                    _r.label = 22;
                case 22:
                    attempt++;
                    return [3 /*break*/, 5];
                case 23: throw new Error(failureReason);
            }
        });
    });
}
