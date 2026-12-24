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
exports.xiaopGatewayRouter = void 0;
exports.createXiaopGatewayRouter = createXiaopGatewayRouter;
var reviewAgents_js_1 = require("../reviewAgents.js");
var xiaopProvider_js_1 = require("../xiaopProvider.js");
var xiaopProvider_js_2 = require("../xiaopProvider.js");
var generationTimeout_js_1 = require("../generationTimeout.js");
var xiaopMeteredTurn_js_1 = require("../xiaopMeteredTurn.js");
var xiaopIsolation_js_1 = require("../xiaopIsolation.js");
var xiaopFailure_js_1 = require("../xiaopFailure.js");
var node_crypto_1 = require("node:crypto");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var hermesCloud_js_1 = require("../hermesCloud.js");
var xiaopPrivacy_js_1 = require("../xiaopPrivacy.js");
var xiaopSearchProvider_js_1 = require("../xiaopSearchProvider.js");
function createXiaopGatewayRouter(authenticate, search) {
    var _this = this;
    if (authenticate === void 0) { authenticate = auth_js_1.authMiddleware; }
    if (search === void 0) { search = xiaopSearchProvider_js_1.localSearch; }
    var xiaopGatewayRouter = (0, express_1.Router)();
    xiaopGatewayRouter.use(function (req, res, next) {
        if (req.path === '/turn') {
            var traceId_1 = (0, node_crypto_1.randomUUID)().slice(0, 8), start_1 = Date.now();
            res.locals.traceId = traceId_1;
            res.on('finish', function () { return console.info('[xiaop-gateway-request]', JSON.stringify({ traceId: traceId_1, status: res.statusCode, elapsedMs: Date.now() - start_1 })); });
        }
        next();
    });
    // Cloud credentials must be verified here; do not allow the local-data auth bridge.
    xiaopGatewayRouter.use(function (req, res, next) { if (req.get('x-pm-cloud-data-base'))
        return res.status(400).json({ error: '无效的网关请求' }); next(); });
    xiaopGatewayRouter.use(authenticate);
    var running = new Set();
    var searching = new Set();
    xiaopGatewayRouter.post('/search', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var value, owner, controller, timer, privacy, _a, _b, _c;
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    try {
                        value = (0, xiaopSearchProvider_js_1.searchRequest)(req.body);
                    }
                    catch (_e) {
                        return [2 /*return*/, res.status(400).json({ error: '无效的搜索请求' })];
                    }
                    owner = req.user.id;
                    if (searching.has(owner) || searching.size >= 3)
                        return [2 /*return*/, res.status(429).json({ error: '搜索服务繁忙，请稍后重试' })];
                    searching.add(owner);
                    controller = new AbortController(), timer = setTimeout(function () { return controller.abort(); }, 26000);
                    res.on('close', function () { if (!res.writableEnded)
                        controller.abort(); });
                    _d.label = 1;
                case 1:
                    _d.trys.push([1, 3, 4, 5]);
                    privacy = (0, xiaopPrivacy_js_1.xiaopPrivacy)([req.headers.authorization || '', (req.headers.authorization || '').replace(/^Bearer /i, '')], { publicUrls: true });
                    value.query = privacy.clean(value.query);
                    _b = (_a = res).json;
                    return [4 /*yield*/, search(value, controller.signal)];
                case 2:
                    _b.apply(_a, [_d.sent()]);
                    return [3 /*break*/, 5];
                case 3:
                    _c = _d.sent();
                    if (!res.destroyed)
                        res.status(502).json({ error: '搜索服务暂时不可用，请稍后重试' });
                    return [3 /*break*/, 5];
                case 4:
                    clearTimeout(timer);
                    searching.delete(owner);
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        });
    }); });
    xiaopGatewayRouter.get('/review-agents', function (_req, res) { return res.json({ parent: 'xiaop', agents: (0, reviewAgents_js_1.reviewAgentCatalog)() }); });
    xiaopGatewayRouter.get('/status', function (_req, res) { return res.json(__assign(__assign({}, (0, xiaopProvider_js_2.providerStatus)()), { protocolVersion: 2 })); });
    xiaopGatewayRouter.post(['/turn', '/review-turn'], function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var _a, messages, tools, role, allowed, legacy, owner, conversationId, turnId, userId, controller, timer, privacy, send, thinking, visible, heartbeat, invoke, history_1, result, error_1, clean, error_2, failure, traceId;
        var _this = this;
        var _b, _c, _d, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    _a = req.body || {}, messages = _a.messages, tools = _a.tools;
                    role = (_b = req.body) === null || _b === void 0 ? void 0 : _b.reviewAgent;
                    if (req.path === '/review-turn' && role === undefined)
                        return [2 /*return*/, res.status(400).json({ error: '请选择评审子Agent' })];
                    if (role !== undefined) {
                        try {
                            (0, reviewAgents_js_1.reviewAgent)(role);
                            if (!Array.isArray(messages) || !messages.length || messages.some(function (m) { return (m === null || m === void 0 ? void 0 : m.role) !== 'user'; }) || !Array.isArray(tools) || tools.length)
                                throw new Error('invalid');
                            if (req.body.reviewTools !== undefined && typeof req.body.reviewTools !== 'boolean')
                                throw new Error('invalid');
                            messages = (0, reviewAgents_js_1.reviewAgentHistory)(role, messages, req.body.reviewTools === true);
                        }
                        catch (_h) {
                            return [2 /*return*/, res.status(400).json({ error: '无效的评审子Agent请求' })];
                        }
                    }
                    allowed = ['present_document', 'read_document', 'write_document', 'create_project', 'web_search', 'read_web', 'query_pm_data'];
                    if (!Array.isArray(messages) || !messages.length || messages.length > 150 || messages.some(function (m) { return !m || !['system', 'user', 'assistant', 'tool'].includes(m.role); }) || !Array.isArray(tools) || tools.length > 7 || tools.some(function (t) { var _a; return !allowed.includes((_a = t === null || t === void 0 ? void 0 : t.function) === null || _a === void 0 ? void 0 : _a.name); }) || JSON.stringify(req.body).length > 4000000)
                        return [2 /*return*/, res.status(400).json({ error: '无效的生成请求' })];
                    try {
                        if ((0, xiaopProvider_js_2.inferenceConfig)((_c = req.body) === null || _c === void 0 ? void 0 : _c.model).isolationPolicy !== 'stateless-tools-off-v1')
                            throw new Error('isolation');
                    }
                    catch (_j) {
                        return [2 /*return*/, res.status(400).json({ error: '小P配置或所选模型不可用，请刷新后重试。' })];
                    }
                    legacy = ['conversationId', 'runId', 'turnId'].every(function (key) { return req.body[key] === undefined; });
                    owner = '', conversationId = '', turnId = '';
                    userId = req.user.id;
                    if (running.has(userId))
                        return [2 /*return*/, res.status(429).json({ error: '小P正在回复，请稍后重试' })];
                    try {
                        owner = (0, xiaopIsolation_js_1.isolationOwner)(req);
                        if (!legacy) {
                            (0, xiaopIsolation_js_1.identifier)((_d = req.body) === null || _d === void 0 ? void 0 : _d.runId);
                            turnId = (0, xiaopIsolation_js_1.identifier)((_e = req.body) === null || _e === void 0 ? void 0 : _e.turnId);
                            conversationId = (0, xiaopIsolation_js_1.isolationStore)().register(owner, (0, xiaopIsolation_js_1.identifier)((_f = req.body) === null || _f === void 0 ? void 0 : _f.conversationId));
                            (0, xiaopIsolation_js_1.isolationStore)().begin(owner, conversationId, turnId, (0, xiaopIsolation_js_1.fingerprint)(req.body));
                        }
                    }
                    catch (e) {
                        return [2 /*return*/, res.status(409).json({ error: e.message })];
                    }
                    running.add(userId);
                    controller = new AbortController(), timer = req.body.purpose === 'intent' ? undefined : setTimeout(function () { return controller.abort(); }, generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS);
                    res.on('close', function () { if (!res.writableEnded)
                        controller.abort(); });
                    privacy = (0, xiaopPrivacy_js_1.xiaopPrivacy)([req.headers.authorization || '', (req.headers.authorization || '').replace(/^Bearer /i, '')], { publicUrls: true });
                    send = function (event) { if (!res.destroyed)
                        res.write("data: ".concat(JSON.stringify(event), "\n\n")); };
                    thinking = privacy.stream(function (text) { return send({ type: 'reasoning', text: text }); });
                    visible = privacy.stream(function (text) { return send({ type: 'delta', text: text }); });
                    res.set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
                    res.flushHeaders();
                    heartbeat = setInterval(function () { if (!res.destroyed)
                        res.write(': heartbeat\n\n'); }, 15000);
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, 7, 8, 9]);
                    invoke = function (history) { return __awaiter(_this, void 0, void 0, function () {
                        var result;
                        var _a, _b, _c, _d;
                        return __generator(this, function (_e) {
                            switch (_e.label) {
                                case 0: return [4 /*yield*/, (0, xiaopMeteredTurn_js_1.meteredXiaopTurn)({ owner: owner, userId: userId, conversationId: conversationId || undefined, runId: legacy ? undefined : req.body.runId, turnId: turnId || undefined, purpose: req.body.purpose === 'intent' ? 'intent' : req.body.purpose === 'generation' ? 'generation' : 'gateway' }, [history, tools, controller.signal, function (text) { return visible.push(text); }, undefined, function (text) { return thinking.push(text); }, function (progress) { return send(__assign({ type: 'progress' }, progress)); }, req.body.purpose === 'intent' ? (0, xiaopProvider_js_1.xiaopIntentModel)((_a = req.body) === null || _a === void 0 ? void 0 : _a.model) : (0, xiaopProvider_js_1.xiaopChatModel)((_b = req.body) === null || _b === void 0 ? void 0 : _b.model), req.body.purpose === 'intent' ? 'low' : req.body.reasoningEffort === 'none' ? 'none' : req.body.reasoningEffort === 'low' ? 'low' : undefined])];
                                case 1:
                                    result = _e.sent();
                                    if (tools.length === 1 && ((_d = (_c = tools[0]) === null || _c === void 0 ? void 0 : _c.function) === null || _d === void 0 ? void 0 : _d.name) === 'present_document' && !result.tool_calls.length)
                                        throw new hermesCloud_js_1.HermesProtocolError('云端未返回所请求的文档，请重试', 'missing_document');
                                    return [2 /*return*/, result];
                            }
                        });
                    }); };
                    history_1 = __spreadArray([{ role: 'system', content: xiaopPrivacy_js_1.XIAOP_PRIVACY_RULE }], messages, true);
                    result = void 0;
                    _g.label = 2;
                case 2:
                    _g.trys.push([2, 4, , 6]);
                    return [4 /*yield*/, invoke(history_1)];
                case 3:
                    result = _g.sent();
                    return [3 /*break*/, 6];
                case 4:
                    error_1 = _g.sent();
                    if (!(error_1 instanceof hermesCloud_js_1.HermesProtocolError) || controller.signal.aborted)
                        throw error_1;
                    console.info('[xiaop-gateway-repair]', JSON.stringify({ traceId: res.locals.traceId, reason: error_1.reason }));
                    send({ type: 'progress', stage: 'retrying' });
                    visible.discard();
                    thinking.discard();
                    visible = privacy.stream(function (text) { return send({ type: 'delta', text: text }); });
                    thinking = privacy.stream(function (text) { return send({ type: 'reasoning', text: text }); });
                    return [4 /*yield*/, invoke(__spreadArray(__spreadArray([], history_1, true), [{ role: 'user', content: '上一次响应格式不完整，工具尚未执行。请完整重发本次结果。生成文档时严格使用文档专用传输格式：元数据放在 pm-document 中，原始 HTML 或 Markdown 放在 pm-document-content 中，正文不要转义为 JSON 字符串。其他工具使用完整 JSON 参数。不得省略结束标记。' }], false))];
                case 5:
                    result = _g.sent();
                    return [3 /*break*/, 6];
                case 6:
                    visible.finish();
                    thinking.finish();
                    clean = { content: privacy.value(result.content), tool_calls: result.tool_calls.map(function (call) { return (__assign(__assign({}, call), { function: { name: call.function.name, arguments: JSON.stringify(privacy.value(JSON.parse(call.function.arguments))) } })); }) };
                    send({ type: 'result', result: clean });
                    return [3 /*break*/, 9];
                case 7:
                    error_2 = _g.sent();
                    visible.discard();
                    thinking.discard();
                    failure = (0, xiaopFailure_js_1.xiaopFailure)(error_2, controller.signal.aborted);
                    traceId = res.locals.traceId;
                    console.warn('[xiaop-gateway]', JSON.stringify(__assign({ traceId: traceId, code: failure.code }, (error_2 instanceof hermesCloud_js_1.HermesProtocolError ? { reason: error_2.reason } : {}))));
                    send({ type: 'error', code: failure.code, traceId: traceId, protocol: error_2 instanceof hermesCloud_js_1.HermesProtocolError });
                    return [3 /*break*/, 9];
                case 8:
                    clearTimeout(timer);
                    clearInterval(heartbeat);
                    running.delete(userId);
                    if (!legacy)
                        (0, xiaopIsolation_js_1.isolationStore)().finish(owner, turnId);
                    res.end();
                    return [7 /*endfinally*/];
                case 9: return [2 /*return*/];
            }
        });
    }); });
    return xiaopGatewayRouter;
}
exports.xiaopGatewayRouter = createXiaopGatewayRouter();
