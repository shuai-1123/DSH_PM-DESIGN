"use strict";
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
var __await = (this && this.__await) || function (v) { return this instanceof __await ? (this.v = v, this) : new __await(v); }
var __asyncGenerator = (this && this.__asyncGenerator) || function (thisArg, _arguments, generator) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var g = generator.apply(thisArg, _arguments || []), i, q = [];
    return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function () { return this; }, i;
    function awaitReturn(f) { return function (v) { return Promise.resolve(v).then(f, reject); }; }
    function verb(n, f) { if (g[n]) { i[n] = function (v) { return new Promise(function (a, b) { q.push([n, v, a, b]) > 1 || resume(n, v); }); }; if (f) i[n] = f(i[n]); } }
    function resume(n, v) { try { step(g[n](v)); } catch (e) { settle(q[0][3], e); } }
    function step(r) { r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r); }
    function fulfill(value) { resume("next", value); }
    function reject(value) { resume("throw", value); }
    function settle(f, v) { if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.xiaopAgentGeneration = xiaopAgentGeneration;
var generationTimeout_js_1 = require("./generationTimeout.js");
var xiaopProgress_js_1 = require("../../shared/xiaopProgress.js");
var node_crypto_1 = require("node:crypto");
var xiaopAgentContext_js_1 = require("./xiaopAgentContext.js");
var xiaopTransport_js_1 = require("./xiaopTransport.js");
var xiaopIsolation_js_1 = require("./xiaopIsolation.js");
function xiaopAgentGeneration(options_1) {
    return __asyncGenerator(this, arguments, function xiaopAgentGeneration_1(options, invoke) {
        var req, signal, controller, runSignal, queue, done, wake, failure, result, push, request, task;
        var _a, _b;
        if (invoke === void 0) { invoke = xiaopTransport_js_1.xiaopTurn; }
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    req = (0, xiaopAgentContext_js_1.currentXiaopAgentRequest)();
                    if (!(req === null || req === void 0 ? void 0 : req.user))
                        throw new Error('小P需要当前账号的云端登录上下文，请重新发送');
                    if ((_a = options.imagePaths) === null || _a === void 0 ? void 0 : _a.length)
                        throw new Error('当前修改入口的小P暂不支持直接识图，请使用文字说明或选择支持识图的智能体');
                    signal = options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(options.timeoutMs || generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS)]) : AbortSignal.timeout(options.timeoutMs || generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS);
                    signal.throwIfAborted();
                    controller = new AbortController();
                    runSignal = AbortSignal.any([signal, controller.signal]);
                    queue = [];
                    done = false;
                    push = function (event) { queue.push(event); wake === null || wake === void 0 ? void 0 : wake(); };
                    request = Object.assign(Object.create(req), { body: { model: options.model, selection: { mode: options.kind === 'prototype' ? 'prototype' : 'chat' } }, xiaopContext: { owner: (0, xiaopIsolation_js_1.isolationOwner)(req), conversationId: (0, node_crypto_1.randomUUID)(), runId: (0, node_crypto_1.randomUUID)() } });
                    task = invoke(request, [{ role: 'user', content: options.prompt }], [], runSignal, function (text) { return push({ type: 'delta', text: text }); }, undefined, function (text) { return push({ type: 'thinking', text: text }); }, function (progress) { return push({ type: 'tick', elapsedSec: 0, message: '云端进度：' + (0, xiaopProgress_js_1.xiaopProgressLabel)(progress) + (progress.characters ? " \u00B7 \u5DF2\u63A5\u6536 ".concat(progress.characters, " \u5B57\u7B26") : '') }); }, options.model).then(function (value) { result = value; }, function (error) { failure = error; }).finally(function () { done = true; wake === null || wake === void 0 ? void 0 : wake(); });
                    _c.label = 1;
                case 1:
                    _c.trys.push([1, , 13, 15]);
                    _c.label = 2;
                case 2:
                    if (!(!done || queue.length)) return [3 /*break*/, 8];
                    if (!queue.length) return [3 /*break*/, 5];
                    return [4 /*yield*/, __await(queue.shift())];
                case 3: return [4 /*yield*/, _c.sent()];
                case 4:
                    _c.sent();
                    return [3 /*break*/, 7];
                case 5: return [4 /*yield*/, __await(new Promise(function (resolve) { wake = resolve; }))];
                case 6:
                    _c.sent();
                    _c.label = 7;
                case 7: return [3 /*break*/, 2];
                case 8:
                    if (failure)
                        throw failure;
                    signal.throwIfAborted();
                    if (!((_b = result === null || result === void 0 ? void 0 : result.content) === null || _b === void 0 ? void 0 : _b.trim()))
                        throw new Error('小P未返回完整内容，请重试');
                    if (result.tool_calls.length)
                        throw new Error('小P返回了当前修改流程不支持的工具调用，请重试');
                    return [4 /*yield*/, __await({ type: 'artifact', content: result.content, authoritative: true })];
                case 9: return [4 /*yield*/, _c.sent()];
                case 10:
                    _c.sent();
                    return [4 /*yield*/, __await({ type: 'end', mode: 'xiaop' })];
                case 11: return [4 /*yield*/, _c.sent()];
                case 12:
                    _c.sent();
                    return [3 /*break*/, 15];
                case 13:
                    controller.abort();
                    return [4 /*yield*/, __await(task)];
                case 14:
                    _c.sent();
                    return [7 /*endfinally*/];
                case 15: return [2 /*return*/];
            }
        });
    });
}
