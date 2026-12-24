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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.xiaopSearch = xiaopSearch;
exports.xiaopServiceStatus = xiaopServiceStatus;
exports.xiaopTurn = xiaopTurn;
var reviewAgents_js_1 = require("./reviewAgents.js");
var xiaopProvider_js_1 = require("./xiaopProvider.js");
var xiaopProgress_js_1 = require("../../shared/xiaopProgress.js");
var xiaopMeteredTurn_js_1 = require("./xiaopMeteredTurn.js");
var xiaopIsolation_js_1 = require("./xiaopIsolation.js");
var xiaopFailure_js_1 = require("./xiaopFailure.js");
var xiaopSearchProvider_js_1 = require("./xiaopSearchProvider.js");
var hermesCloud_js_1 = require("./hermesCloud.js");
// A deployment-controlled destination only; never accept an upstream URL from a client.
var gatewayBase = function () { return (process.env.PM_XIAOP_GATEWAY_BASE || 'https://work.pmhub.fun').replace(/\/+$/, ''); };
function localConfigured() { try {
    return (0, xiaopProvider_js_1.inferenceConfig)().isolationPolicy === 'stateless-tools-off-v1';
}
catch (_a) {
    return false;
} }
function cloudToken(req) { return req.get('X-PM-Xiaop-Token') || req.cloudToken || ''; }
function headers(req) { var token = cloudToken(req); if (!token)
    throw new Error('请重新登录云端账号后使用小P。'); return { Authorization: "Bearer ".concat(token), 'Content-Type': 'application/json' }; }
function remoteError(status) { if (status === 400)
    return '小P云端拒绝了请求格式，请更新客户端或联系管理员。'; if (status === 409)
    return '小P会话状态冲突，请稍后重新发送消息。'; if (status === 429)
    return '小P云端服务繁忙，请稍后重试。'; return status === 401 || status === 403 ? '云端登录已过期，请重新登录。' : status === 503 ? '小P云端服务尚未配置，请联系管理员。' : '小P云端连接失败，请稍后重试。'; }
function xiaopSearch(req, value, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (process.env.PM_XIAOP_SEARCH_LOCAL === '1')
                        return [2 /*return*/, (0, xiaopSearchProvider_js_1.localSearch)(value, signal)];
                    _a = xiaopSearchProvider_js_1.searchResponse;
                    return [4 /*yield*/, fetch("".concat(gatewayBase(), "/api/xiaop-gateway/search"), { method: 'POST', headers: headers(req), redirect: 'error', signal: signal, body: JSON.stringify((0, xiaopSearchProvider_js_1.searchRequest)(value)) })];
                case 1: return [2 /*return*/, _a.apply(void 0, [_b.sent()])];
            }
        });
    });
}
function xiaopServiceStatus(req) {
    return __awaiter(this, void 0, void 0, function () {
        var response, value, _a;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if (localConfigured())
                        return [2 /*return*/, __assign(__assign({}, (0, xiaopProvider_js_1.providerStatus)()), { message: '' })];
                    if (!cloudToken(req))
                        return [2 /*return*/, { configured: false, message: '请重新登录云端账号后使用小P。' }];
                    _c.label = 1;
                case 1:
                    _c.trys.push([1, 6, , 7]);
                    return [4 /*yield*/, fetch("".concat(gatewayBase(), "/api/xiaop-gateway/status"), { headers: headers(req), redirect: 'error', signal: AbortSignal.timeout(10000) })];
                case 2:
                    response = _c.sent();
                    if (!!response.ok) return [3 /*break*/, 4];
                    return [4 /*yield*/, ((_b = response.body) === null || _b === void 0 ? void 0 : _b.cancel())];
                case 3:
                    _c.sent();
                    return [2 /*return*/, { configured: false, message: remoteError(response.status) }];
                case 4: return [4 /*yield*/, response.json()];
                case 5:
                    value = _c.sent();
                    return [2 /*return*/, { provider: value.provider, models: value.models, defaultModel: value.defaultModel, configured: value.configured === true, message: value.configured === true ? '' : '小P云端服务尚未配置，请联系管理员。' }];
                case 6:
                    _a = _c.sent();
                    return [2 /*return*/, { configured: false, message: '暂时无法连接小P云端，请检查网络后重试。' }];
                case 7: return [2 /*return*/];
            }
        });
    });
}
function xiaopTurn(req) {
    var args = [];
    for (var _i = 1; _i < arguments.length; _i++) {
        args[_i - 1] = arguments[_i];
    }
    return __awaiter(this, void 0, void 0, function () {
        var messages, tools, signal, onText, onReasoning, onProgress, response, hasProgress, _a, _b, _c, data, event_1, progress, failure, e_1_1;
        var _d, e_1, _e, _f;
        var _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w;
        return __generator(this, function (_x) {
            switch (_x.label) {
                case 0:
                    args[8] = (0, xiaopProvider_js_1.xiaopReasoningEffort)(req.path, req.body || {});
                    args[7] = req.path === '/intent' ? (0, xiaopProvider_js_1.xiaopIntentModel)((_g = req.body) === null || _g === void 0 ? void 0 : _g.model) : ((_j = (_h = req.body) === null || _h === void 0 ? void 0 : _h.selection) === null || _j === void 0 ? void 0 : _j.mode) === 'prototype' ? (0, xiaopProvider_js_1.xiaopPrototypeModel)((_k = req.body) === null || _k === void 0 ? void 0 : _k.model) : (0, xiaopProvider_js_1.xiaopChatModel)((_l = req.body) === null || _l === void 0 ? void 0 : _l.model);
                    if (localConfigured()) {
                        if ((_m = req.body) === null || _m === void 0 ? void 0 : _m.reviewAgent)
                            args[0] = (0, reviewAgents_js_1.reviewAgentHistory)(req.body.reviewAgent, args[0], req.body.reviewTools === true);
                        return [2 /*return*/, (0, xiaopMeteredTurn_js_1.meteredXiaopTurn)({ owner: (0, xiaopIsolation_js_1.isolationOwner)(req), userId: req.user.id, conversationId: (_o = req.xiaopContext) === null || _o === void 0 ? void 0 : _o.conversationId, runId: (_p = req.xiaopContext) === null || _p === void 0 ? void 0 : _p.runId, purpose: req.path === '/intent' ? 'intent' : 'generation' }, args)];
                    }
                    messages = args[0], tools = args[1], signal = args[2], onText = args[3], onReasoning = args[5], onProgress = args[6];
                    onProgress === null || onProgress === void 0 ? void 0 : onProgress({ stage: 'connecting' });
                    return [4 /*yield*/, fetch("".concat(gatewayBase(), "/api/xiaop-gateway/").concat(((_q = req.body) === null || _q === void 0 ? void 0 : _q.reviewAgent) ? 'review-turn' : 'turn'), { method: 'POST', headers: headers(req), redirect: 'error', signal: signal, body: JSON.stringify(__assign(__assign({ messages: messages, tools: tools }, (((_r = req.body) === null || _r === void 0 ? void 0 : _r.reviewAgent) ? { reviewAgent: req.body.reviewAgent, reviewTools: req.body.reviewTools === true } : {})), { model: args[7], reasoningEffort: args[8], purpose: req.path === '/intent' ? 'intent' : 'generation', conversationId: (_s = req.xiaopContext) === null || _s === void 0 ? void 0 : _s.conversationId, runId: (_t = req.xiaopContext) === null || _t === void 0 ? void 0 : _t.runId, turnId: crypto.randomUUID() })) })];
                case 1:
                    response = _x.sent();
                    if (!!response.ok) return [3 /*break*/, 3];
                    return [4 /*yield*/, ((_u = response.body) === null || _u === void 0 ? void 0 : _u.cancel())];
                case 2:
                    _x.sent();
                    throw new Error(remoteError(response.status));
                case 3:
                    if (!response.body || !((_v = response.headers.get('content-type')) === null || _v === void 0 ? void 0 : _v.includes('text/event-stream')))
                        throw new hermesCloud_js_1.HermesProtocolError('小P云端响应无效，请重试。', 'unexpected_content_type');
                    onProgress === null || onProgress === void 0 ? void 0 : onProgress({ stage: 'waiting' });
                    hasProgress = false;
                    _x.label = 4;
                case 4:
                    _x.trys.push([4, 9, 10, 15]);
                    _a = true, _b = __asyncValues((0, hermesCloud_js_1.readSse)(response.body));
                    _x.label = 5;
                case 5: return [4 /*yield*/, _b.next()];
                case 6:
                    if (!(_c = _x.sent(), _d = _c.done, !_d)) return [3 /*break*/, 8];
                    _f = _c.value;
                    _a = false;
                    data = _f;
                    event_1 = void 0;
                    try {
                        event_1 = JSON.parse(data);
                    }
                    catch (_y) {
                        throw new hermesCloud_js_1.HermesProtocolError('小P云端响应格式异常', 'sse_invalid_json');
                    }
                    if (!event_1 || typeof event_1 !== 'object')
                        throw new hermesCloud_js_1.HermesProtocolError('小P云端响应格式异常', 'sse_invalid_json');
                    if (event_1.type === 'progress') {
                        progress = (0, xiaopProgress_js_1.parseXiaopProgress)(event_1);
                        if (progress) {
                            hasProgress = ['receiving', 'reasoning', 'tool_input', 'validating'].includes(progress.stage);
                            onProgress === null || onProgress === void 0 ? void 0 : onProgress(progress);
                        }
                    }
                    else if (event_1.type === 'delta' && typeof event_1.text === 'string') {
                        if (!hasProgress)
                            onProgress === null || onProgress === void 0 ? void 0 : onProgress({ stage: 'receiving' });
                        onText(event_1.text);
                    }
                    else if (event_1.type === 'reasoning' && typeof event_1.text === 'string') {
                        if (!hasProgress)
                            onProgress === null || onProgress === void 0 ? void 0 : onProgress({ stage: 'reasoning' });
                        onReasoning === null || onReasoning === void 0 ? void 0 : onReasoning(event_1.text);
                    }
                    else if (event_1.type === 'result' && typeof ((_w = event_1.result) === null || _w === void 0 ? void 0 : _w.content) === 'string' && Array.isArray(event_1.result.tool_calls))
                        return [2 /*return*/, event_1.result];
                    else if (event_1.type === 'error') {
                        if (event_1.protocol || event_1.code === 'PROTOCOL')
                            throw new hermesCloud_js_1.HermesProtocolError('云端文档返回不完整，请重试', 'remote_protocol', true);
                        failure = (0, xiaopFailure_js_1.xiaopFailureFromCode)(event_1.code);
                        if (failure)
                            throw new xiaopFailure_js_1.XiaopServiceError(failure.code, failure.message);
                        throw new Error('小P云端生成失败，请重试。');
                    }
                    _x.label = 7;
                case 7:
                    _a = true;
                    return [3 /*break*/, 5];
                case 8: return [3 /*break*/, 15];
                case 9:
                    e_1_1 = _x.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 15];
                case 10:
                    _x.trys.push([10, , 13, 14]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 12];
                    return [4 /*yield*/, _e.call(_b)];
                case 11:
                    _x.sent();
                    _x.label = 12;
                case 12: return [3 /*break*/, 14];
                case 13:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 14: return [7 /*endfinally*/];
                case 15: throw new hermesCloud_js_1.HermesProtocolError('小P云端连接中断，请重试。', 'stream_incomplete');
            }
        });
    });
}
