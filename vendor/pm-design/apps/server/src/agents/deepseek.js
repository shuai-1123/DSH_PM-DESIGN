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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
var __asyncDelegator = (this && this.__asyncDelegator) || function (o) {
    var i, p;
    return i = {}, verb("next"), verb("throw", function (e) { throw e; }), verb("return"), i[Symbol.iterator] = function () { return this; }, i;
    function verb(n, f) { i[n] = o[n] ? function (v) { return (p = !p) ? { value: __await(o[n](v)), done: false } : f ? f(v) : v; } : f; }
};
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
var __values = (this && this.__values) || function(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEEPSEEK_MODELS = void 0;
exports.getDeepSeekApiKey = getDeepSeekApiKey;
exports.getDeepSeekBaseUrl = getDeepSeekBaseUrl;
exports.getDeepSeekCredentialSummary = getDeepSeekCredentialSummary;
exports.getDeepSeekDefaultModel = getDeepSeekDefaultModel;
exports.runDeepSeekGeneration = runDeepSeekGeneration;
var apiPrototypeFileSession_js_1 = require("./apiPrototypeFileSession.js");
var xiaopUsage_js_1 = require("../xiaopUsage.js");
var apiProviders_js_1 = require("./apiProviders.js");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var skills_js_1 = require("../skills.js");
var secrets_js_1 = require("./secrets.js");
exports.DEEPSEEK_MODELS = [
    { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash" },
    { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro" },
];
function getDeepSeekApiKey() {
    var stored = (0, secrets_js_1.getStoredDeepSeekSecret)().apiKey;
    if (stored)
        return stored;
    var direct = String(process.env.DEEPSEEK_API_KEY || "").trim();
    if (direct)
        return direct;
    // 兼容用户已经通过 Hermes 配好的 DeepSeek；只在服务端读取，绝不回传前端。
    try {
        var envPath = node_path_1.default.join(node_os_1.default.homedir(), ".hermes", ".env");
        if (!node_fs_1.default.existsSync(envPath))
            return "";
        for (var _i = 0, _a = node_fs_1.default.readFileSync(envPath, "utf8").split(/\r?\n/); _i < _a.length; _i++) {
            var line = _a[_i];
            var m = line.match(/^\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*(.*?)\s*$/);
            if (!m)
                continue;
            return String(m[1] || "")
                .replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, "$1$2")
                .trim();
        }
    }
    catch (_b) {
        /* missing/unreadable Hermes config */
    }
    return "";
}
function getDeepSeekBaseUrl() {
    var stored = (0, secrets_js_1.getStoredDeepSeekSecret)().baseUrl;
    if (stored)
        return stored.replace(/\/+$/, "");
    var dedicated = String(process.env.DEEPSEEK_BASE_URL || "").trim();
    var compatible = String(process.env.OPENAI_BASE_URL || "").trim();
    var raw = dedicated || (/deepseek/i.test(compatible) ? compatible : "");
    return (raw || "https://api.deepseek.com").replace(/\/+$/, "");
}
function getDeepSeekCredentialSummary() {
    var stored = (0, secrets_js_1.getStoredDeepSeekSecret)();
    var direct = String(process.env.DEEPSEEK_API_KEY || "").trim();
    var hermes = "";
    if (!stored.apiKey && !direct) {
        try {
            var envPath = node_path_1.default.join(node_os_1.default.homedir(), ".hermes", ".env");
            if (node_fs_1.default.existsSync(envPath)) {
                hermes = node_fs_1.default
                    .readFileSync(envPath, "utf8")
                    .split(/\r?\n/)
                    .some(function (line) { return /^\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*\S+/.test(line); })
                    ? "configured"
                    : "";
            }
        }
        catch (_a) {
            /* ignore */
        }
    }
    return {
        hasApiKey: Boolean(stored.apiKey || direct || hermes),
        source: stored.apiKey ? "agent-menu" : direct ? "environment" : hermes ? "hermes" : "none",
        hasStoredApiKey: Boolean(stored.apiKey),
        baseUrl: getDeepSeekBaseUrl(),
    };
}
function getDeepSeekDefaultModel() {
    return (String(process.env.DEEPSEEK_MODEL || "").trim() ||
        exports.DEEPSEEK_MODELS[0].id);
}
function friendlyDeepSeekError(status, raw, label) {
    var _a;
    if (label === void 0) { label = "DeepSeek"; }
    var detail = raw.trim();
    try {
        var parsed = JSON.parse(raw);
        detail = ((_a = parsed.error) === null || _a === void 0 ? void 0 : _a.message) || raw.trim();
    }
    catch (_b) {
        /* keep raw text */
    }
    var compact = detail.replace(/\s+/g, " ").slice(0, 500);
    if (status === 401 || status === 403) {
        return "".concat(label, " \u9274\u6743\u5931\u8D25\uFF0C\u8BF7\u5230\u8BBE\u7F6E\u4E2D\u7684\u300CAgent \u914D\u7F6E\u300D\u66F4\u65B0 API Key \u540E\u91CD\u8BD5\u3002");
    }
    if (status === 429) {
        return "".concat(label, " \u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\u6216\u4F59\u989D\u4E0D\u8DB3").concat(compact ? "\uFF1A".concat(compact) : "");
    }
    return "".concat(label, " API \u8BF7\u6C42\u5931\u8D25 (").concat(status, ")").concat(compact ? "\uFF1A".concat(compact) : "");
}
function extractDelta(payload) {
    var _a;
    var choice = (_a = payload.choices) === null || _a === void 0 ? void 0 : _a[0];
    return (choice === null || choice === void 0 ? void 0 : choice.delta) || (choice === null || choice === void 0 ? void 0 : choice.message) || {};
}
/**
 * DeepSeek 官方 OpenAI-compatible Chat Completions 适配器。
 * reasoning_content 只发 thinking 事件；content 才进入对话正文与 artifact 落库。
 */
function runDeepSeekGeneration(opts) {
    return __asyncGenerator(this, arguments, function runDeepSeekGeneration_1() {
        var provider, config, label, apiKey, fetchImpl, model, baseUrl, startedAt, full, reasoningFull, streamFailed, response, messages, maxContinuations, supportsLargeBudget, previousUsage, addUsage, timeoutMs, timeoutSignal, requestSignal, _loop_1, attempt, state_1, artifact;
        var _a, _b, _c, _d, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    provider = opts.provider || 'deepseek';
                    config = provider === 'deepseek' ? null : (0, apiProviders_js_1.apiProviderConfig)(provider);
                    label = (config === null || config === void 0 ? void 0 : config.label) || 'DeepSeek';
                    if (!((_a = opts.signal) === null || _a === void 0 ? void 0 : _a.aborted)) return [3 /*break*/, 6];
                    return [4 /*yield*/, __await({ type: "error", message: "已取消生成" })];
                case 1: return [4 /*yield*/, _g.sent()];
                case 2:
                    _g.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: provider })];
                case 3: return [4 /*yield*/, _g.sent()];
                case 4:
                    _g.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 5: return [2 /*return*/, _g.sent()];
                case 6:
                    if (!((_b = opts.imagePaths) === null || _b === void 0 ? void 0 : _b.length)) return [3 /*break*/, 12];
                    return [4 /*yield*/, __await({
                            type: "error",
                            message: "".concat(label, " \u5F53\u524D\u4EC5\u652F\u6301\u6587\u672C\u8F93\u5165\uFF0C\u6682\u4E0D\u80FD\u8BFB\u53D6\u56FE\u7247\u3002\u8BF7\u79FB\u9664\u56FE\u7247\u540E\u91CD\u8BD5\u3002"),
                        })];
                case 7: return [4 /*yield*/, _g.sent()];
                case 8:
                    _g.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: provider })];
                case 9: return [4 /*yield*/, _g.sent()];
                case 10:
                    _g.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 11: return [2 /*return*/, _g.sent()];
                case 12:
                    apiKey = String((_d = (_c = opts.apiKey) !== null && _c !== void 0 ? _c : config === null || config === void 0 ? void 0 : config.apiKey) !== null && _d !== void 0 ? _d : getDeepSeekApiKey()).trim();
                    if (!!apiKey) return [3 /*break*/, 18];
                    return [4 /*yield*/, __await({
                            type: "error",
                            message: "".concat(label, " \u672A\u914D\u7F6E\uFF1A\u8BF7\u5230\u8BBE\u7F6E\u4E2D\u7684\u300CAgent\u300D\u586B\u5199 API Key \u540E\u91CD\u8BD5\u3002"),
                        })];
                case 13: return [4 /*yield*/, _g.sent()];
                case 14:
                    _g.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: provider })];
                case 15: return [4 /*yield*/, _g.sent()];
                case 16:
                    _g.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 17: return [2 /*return*/, _g.sent()];
                case 18:
                    fetchImpl = opts.fetchImpl || fetch;
                    model = String(opts.model || (config === null || config === void 0 ? void 0 : config.model) || getDeepSeekDefaultModel()).trim();
                    baseUrl = String(opts.baseUrl || (config === null || config === void 0 ? void 0 : config.baseUrl) || getDeepSeekBaseUrl()).replace(/\/+$/, "");
                    if (!opts.sourceWorkspace) return [3 /*break*/, 22];
                    return [5 /*yield**/, __values(__asyncDelegator(__asyncValues((0, apiPrototypeFileSession_js_1.runApiPrototypeFileSession)({ root: opts.sourceWorkspace.root, allowPrd: opts.sourceWorkspace.requirePrdUpdate, allowExecutionPlan: opts.sourceWorkspace.allowExecutionPlan, prompt: opts.prompt, provider: provider, model: model, apiKey: apiKey, baseUrl: baseUrl, fetchImpl: fetchImpl, signal: opts.signal, timeoutMs: opts.timeoutMs || 300000,
                            parameters: provider === 'deepseek' ? __assign({ max_tokens: supportsFileBudget(model) ? 65536 : 16384 }, deepSeekReasoningParameters(__assign(__assign({}, opts), { reasoningMode: opts.reasoningMode || 'light' }))) : (0, apiProviders_js_1.apiProviderParameters)(provider, model, Boolean(opts.fastEdit), opts.reasoningMode) }))))];
                case 19: return [4 /*yield*/, __await.apply(void 0, [_g.sent()])];
                case 20:
                    _g.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 21: return [2 /*return*/, _g.sent()];
                case 22:
                    startedAt = Date.now();
                    full = "";
                    reasoningFull = "";
                    streamFailed = false;
                    messages = [{ role: 'user', content: opts.prompt }];
                    maxContinuations = provider === 'deepseek' && !opts.classifyOnly ? 2 : 0;
                    supportsLargeBudget = provider === 'deepseek' && /^(deepseek-v4(?:[.-]|$)|deepseek-flash$)/i.test(model);
                    addUsage = function (a, b) {
                        var sum = function (x, y) { return x == null && y == null ? null : (x || 0) + (y || 0); };
                        return { input: sum(a === null || a === void 0 ? void 0 : a.input, b.input), output: sum(a === null || a === void 0 ? void 0 : a.output, b.output), total: sum(a === null || a === void 0 ? void 0 : a.total, b.total), cached: sum(a === null || a === void 0 ? void 0 : a.cached, b.cached), reasoning: sum(a === null || a === void 0 ? void 0 : a.reasoning, b.reasoning) };
                    };
                    timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : 300000;
                    timeoutSignal = AbortSignal.timeout(timeoutMs);
                    requestSignal = timeoutSignal
                        ? opts.signal
                            ? AbortSignal.any([opts.signal, timeoutSignal])
                            : timeoutSignal
                        : opts.signal;
                    _loop_1 = function (attempt) {
                        var finishReason, roundUsage, roundStart, err_1, timedOut, aborted, _h, raw, _j, emitPayload, contentType, payload, reader, decoder, buffer, lastTickAt, _k, done, value, lines, _i, lines_1, line, text, data, _l, now, elapsedSec, err_2, timedOut, aborted, _m, _o, _p, _q;
                        return __generator(this, function (_r) {
                            switch (_r.label) {
                                case 0:
                                    finishReason = '';
                                    roundStart = full.length;
                                    _r.label = 1;
                                case 1:
                                    _r.trys.push([1, 3, , 9]);
                                    requestSignal === null || requestSignal === void 0 ? void 0 : requestSignal.throwIfAborted();
                                    return [4 /*yield*/, __await(fetchImpl("".concat(baseUrl, "/chat/completions"), {
                                            method: "POST",
                                            headers: {
                                                Authorization: "Bearer ".concat(apiKey),
                                                "Content-Type": "application/json",
                                                Accept: "text/event-stream",
                                            },
                                            body: JSON.stringify(__assign(__assign(__assign({ model: model, messages: messages }, (supportsLargeBudget ? { max_tokens: opts.classifyOnly ? 2048 : 65536 } : {})), { stream: true, stream_options: { include_usage: true } }), (provider === 'deepseek' ? __assign({}, deepSeekReasoningParameters(opts, attempt > 0)) : (0, apiProviders_js_1.apiProviderParameters)(provider, model, Boolean(opts.classifyOnly || opts.fastEdit), opts.classifyOnly ? 'light' : opts.reasoningMode)))),
                                            signal: requestSignal,
                                        }))];
                                case 2:
                                    response = _r.sent();
                                    return [3 /*break*/, 9];
                                case 3:
                                    err_1 = _r.sent();
                                    timedOut = Boolean((timeoutSignal === null || timeoutSignal === void 0 ? void 0 : timeoutSignal.aborted) && !((_e = opts.signal) === null || _e === void 0 ? void 0 : _e.aborted));
                                    aborted = (requestSignal === null || requestSignal === void 0 ? void 0 : requestSignal.aborted) ||
                                        (err_1 instanceof Error && err_1.name === "AbortError");
                                    return [4 /*yield*/, __await({
                                            type: "error",
                                            message: timedOut
                                                ? "".concat(label, " \u8BF7\u6C42\u8D85\u65F6\uFF08").concat(Math.ceil(timeoutMs / 1000), " \u79D2\uFF09\uFF0C\u8BF7\u91CD\u8BD5\u6216\u7F29\u5C0F\u751F\u6210\u8303\u56F4\u3002")
                                                : aborted
                                                    ? "已取消生成"
                                                    : "\u65E0\u6CD5\u8FDE\u63A5 ".concat(label, " API\uFF1A").concat(err_1 instanceof Error ? err_1.message : String(err_1)),
                                        })];
                                case 4: return [4 /*yield*/, _r.sent()];
                                case 5:
                                    _r.sent();
                                    return [4 /*yield*/, __await({ type: "end", mode: provider })];
                                case 6: return [4 /*yield*/, _r.sent()];
                                case 7:
                                    _r.sent();
                                    _h = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 8: return [2 /*return*/, (_h.value = _r.sent(), _h)];
                                case 9:
                                    if (!!response.ok) return [3 /*break*/, 16];
                                    return [4 /*yield*/, __await(response.text().catch(function () { return ""; }))];
                                case 10:
                                    raw = _r.sent();
                                    return [4 /*yield*/, __await({ type: "error", message: friendlyDeepSeekError(response.status, raw.split(apiKey).join("[redacted]"), label) })];
                                case 11: return [4 /*yield*/, _r.sent()];
                                case 12:
                                    _r.sent();
                                    return [4 /*yield*/, __await({ type: "end", mode: provider })];
                                case 13: return [4 /*yield*/, _r.sent()];
                                case 14:
                                    _r.sent();
                                    _j = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 15: return [2 /*return*/, (_j.value = _r.sent(), _j)];
                                case 16:
                                    emitPayload = function (payload) {
                                        var usage, reason, delta, thinking, content;
                                        var _a, _b, _c;
                                        return __generator(this, function (_d) {
                                            switch (_d.label) {
                                                case 0:
                                                    usage = (0, xiaopUsage_js_1.parseTokenUsage)(payload.usage);
                                                    if (!usage) return [3 /*break*/, 2];
                                                    roundUsage = usage;
                                                    return [4 /*yield*/, { type: "usage", usage: addUsage(previousUsage, usage), model: typeof payload.model === "string" && payload.model.trim() ? payload.model : model }];
                                                case 1:
                                                    _d.sent();
                                                    _d.label = 2;
                                                case 2:
                                                    if (streamFailed)
                                                        return [2 /*return*/];
                                                    if (!((_a = payload.error) === null || _a === void 0 ? void 0 : _a.message)) return [3 /*break*/, 4];
                                                    streamFailed = true;
                                                    return [4 /*yield*/, { type: "error", message: "".concat(label, " API\uFF1A").concat(payload.error.message.split(apiKey).join('[redacted]')) }];
                                                case 3:
                                                    _d.sent();
                                                    return [2 /*return*/];
                                                case 4:
                                                    reason = String(((_c = (_b = payload.choices) === null || _b === void 0 ? void 0 : _b[0]) === null || _c === void 0 ? void 0 : _c.finish_reason) || '');
                                                    if (reason)
                                                        finishReason = reason;
                                                    if (!(reason === 'content_filter')) return [3 /*break*/, 6];
                                                    streamFailed = true;
                                                    return [4 /*yield*/, { type: 'error', message: "".concat(label, " \u670D\u52A1\u5546\u8FD4\u56DE\u5185\u5BB9\u62E6\u622A\uFF08finish_reason=content_filter\uFF09\uFF0C\u672C\u6B21\u5185\u5BB9\u4E0D\u4FDD\u5B58\uFF0C\u8BF7\u8C03\u6574\u8F93\u5165\u540E\u91CD\u8BD5\u3002") }];
                                                case 5:
                                                    _d.sent();
                                                    return [2 /*return*/];
                                                case 6:
                                                    delta = extractDelta(payload);
                                                    thinking = String(delta.reasoning_content || "");
                                                    content = String(delta.content || "");
                                                    if (!thinking) return [3 /*break*/, 8];
                                                    reasoningFull += thinking;
                                                    return [4 /*yield*/, { type: "thinking", text: thinking }];
                                                case 7:
                                                    _d.sent();
                                                    _d.label = 8;
                                                case 8:
                                                    if (!content) return [3 /*break*/, 10];
                                                    full += content;
                                                    return [4 /*yield*/, { type: "delta", text: content }];
                                                case 9:
                                                    _d.sent();
                                                    _d.label = 10;
                                                case 10: return [2 /*return*/];
                                            }
                                        });
                                    };
                                    _r.label = 17;
                                case 17:
                                    _r.trys.push([17, 36, , 42]);
                                    contentType = response.headers.get("content-type") || "";
                                    if (!!/text\/event-stream/i.test(contentType)) return [3 /*break*/, 21];
                                    return [4 /*yield*/, __await(response.json())];
                                case 18:
                                    payload = (_r.sent());
                                    return [5 /*yield**/, __values(__asyncDelegator(__asyncValues(emitPayload(payload))))];
                                case 19: return [4 /*yield*/, __await.apply(void 0, [_r.sent()])];
                                case 20:
                                    _r.sent();
                                    return [3 /*break*/, 35];
                                case 21:
                                    if (!response.body) return [3 /*break*/, 35];
                                    reader = response.body.getReader();
                                    decoder = new TextDecoder();
                                    buffer = "";
                                    lastTickAt = startedAt;
                                    _r.label = 22;
                                case 22: return [4 /*yield*/, __await(reader.read())];
                                case 23:
                                    _k = _r.sent(), done = _k.done, value = _k.value;
                                    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
                                    lines = buffer.split(/\r?\n/);
                                    buffer = done ? "" : lines.pop() || "";
                                    _i = 0, lines_1 = lines;
                                    _r.label = 24;
                                case 24:
                                    if (!(_i < lines_1.length)) return [3 /*break*/, 30];
                                    line = lines_1[_i];
                                    text = line.trim();
                                    if (!text.startsWith("data:"))
                                        return [3 /*break*/, 29];
                                    data = text.slice(5).trim();
                                    if (!data || data === "[DONE]")
                                        return [3 /*break*/, 29];
                                    _r.label = 25;
                                case 25:
                                    _r.trys.push([25, 28, , 29]);
                                    return [5 /*yield**/, __values(__asyncDelegator(__asyncValues(emitPayload(JSON.parse(data)))))];
                                case 26: return [4 /*yield*/, __await.apply(void 0, [_r.sent()])];
                                case 27:
                                    _r.sent();
                                    return [3 /*break*/, 29];
                                case 28:
                                    _l = _r.sent();
                                    return [3 /*break*/, 29];
                                case 29:
                                    _i++;
                                    return [3 /*break*/, 24];
                                case 30:
                                    now = Date.now();
                                    if (!(now - lastTickAt >= 2000 && !done)) return [3 /*break*/, 33];
                                    lastTickAt = now;
                                    elapsedSec = Math.round((now - startedAt) / 1000);
                                    return [4 /*yield*/, __await({
                                            type: "tick",
                                            elapsedSec: elapsedSec,
                                            message: "".concat(label, " \u6B63\u5728").concat(full ? "输出" : "思考", "\u2026\u5DF2 ").concat(elapsedSec, " \u79D2"),
                                        })];
                                case 31: return [4 /*yield*/, _r.sent()];
                                case 32:
                                    _r.sent();
                                    _r.label = 33;
                                case 33:
                                    if (done)
                                        return [3 /*break*/, 35];
                                    _r.label = 34;
                                case 34: return [3 /*break*/, 22];
                                case 35: return [3 /*break*/, 42];
                                case 36:
                                    err_2 = _r.sent();
                                    timedOut = Boolean((timeoutSignal === null || timeoutSignal === void 0 ? void 0 : timeoutSignal.aborted) && !((_f = opts.signal) === null || _f === void 0 ? void 0 : _f.aborted));
                                    aborted = (requestSignal === null || requestSignal === void 0 ? void 0 : requestSignal.aborted) ||
                                        (err_2 instanceof Error && err_2.name === "AbortError");
                                    return [4 /*yield*/, __await({
                                            type: "error",
                                            message: timedOut
                                                ? "".concat(label, " \u8BF7\u6C42\u8D85\u65F6\uFF08").concat(Math.ceil(timeoutMs / 1000), " \u79D2\uFF09\uFF0C\u8BF7\u91CD\u8BD5\u6216\u7F29\u5C0F\u751F\u6210\u8303\u56F4\u3002")
                                                : aborted
                                                    ? "已取消生成"
                                                    : "".concat(label, " \u6D41\u5F0F\u54CD\u5E94\u4E2D\u65AD\uFF1A").concat(err_2 instanceof Error ? err_2.message : String(err_2)),
                                        })];
                                case 37: return [4 /*yield*/, _r.sent()];
                                case 38:
                                    _r.sent();
                                    return [4 /*yield*/, __await({ type: "end", mode: provider })];
                                case 39: return [4 /*yield*/, _r.sent()];
                                case 40:
                                    _r.sent();
                                    _m = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 41: return [2 /*return*/, (_m.value = _r.sent(), _m)];
                                case 42:
                                    if (!streamFailed) return [3 /*break*/, 46];
                                    return [4 /*yield*/, __await({ type: 'end', mode: provider })];
                                case 43: return [4 /*yield*/, _r.sent()];
                                case 44:
                                    _r.sent();
                                    _o = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 45: return [2 /*return*/, (_o.value = _r.sent(), _o)];
                                case 46:
                                    if (roundUsage)
                                        previousUsage = addUsage(previousUsage, roundUsage);
                                    if (!(finishReason === 'length')) return [3 /*break*/, 58];
                                    if (!(attempt === 0 && maxContinuations > 0 && !full.length && reasoningFull.trim())) return [3 /*break*/, 49];
                                    return [4 /*yield*/, __await({ type: 'tick', elapsedSec: Math.round((Date.now() - startedAt) / 1000), message: "".concat(label, " \u63A8\u7406\u8FBE\u5230\u957F\u5EA6\u4E0A\u9650\uFF0C\u6B63\u5728\u6539\u4E3A\u76F4\u63A5\u8F93\u51FA\u5B8C\u6574\u5185\u5BB9\u2026") })];
                                case 47: return [4 /*yield*/, _r.sent()];
                                case 48:
                                    _r.sent();
                                    return [2 /*return*/, "continue"];
                                case 49:
                                    if (!(attempt >= maxContinuations || full.length === roundStart || full.length > 2000000)) return [3 /*break*/, 55];
                                    return [4 /*yield*/, __await({ type: 'error', message: "".concat(label, " \u8F93\u51FA\u8FBE\u5230\u672C\u6B21\u957F\u5EA6\u4E0A\u9650\uFF08finish_reason=length\uFF09").concat(attempt ? "\uFF0C\u5DF2\u7EED\u5199 ".concat(attempt, " \u6B21") : '', "\uFF0C\u5185\u5BB9\u4ECD\u672A\u5B8C\u6210\uFF0C\u672C\u6B21\u4E0D\u4FDD\u5B58\u3002\u8BF7\u6309\u9875\u9762\u62C6\u5206\u540E\u91CD\u8BD5\u3002") })];
                                case 50: return [4 /*yield*/, _r.sent()];
                                case 51:
                                    _r.sent();
                                    return [4 /*yield*/, __await({ type: 'end', mode: provider })];
                                case 52: return [4 /*yield*/, _r.sent()];
                                case 53:
                                    _r.sent();
                                    _p = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 54: return [2 /*return*/, (_p.value = _r.sent(), _p)];
                                case 55: return [4 /*yield*/, __await({ type: 'tick', elapsedSec: Math.round((Date.now() - startedAt) / 1000), message: "".concat(label, " \u6B63\u5728\u7EE7\u7EED\u672A\u5B8C\u6210\u7684\u5185\u5BB9\uFF08").concat(attempt + 1, "/").concat(maxContinuations, "\uFF09\uFF0C\u5B8C\u6210\u5E76\u6821\u9A8C\u540E\u4FDD\u5B58\u2026") })];
                                case 56: return [4 /*yield*/, _r.sent()];
                                case 57:
                                    _r.sent();
                                    messages.push({ role: 'assistant', content: full.slice(roundStart) });
                                    messages.push({ role: 'user', content: '上条回复因输出长度限制在最后一个字符处中断。请从断点继续，只输出剩余内容，不重复已有字符，不重新开始，不加解释或新的 Markdown 围栏。保留尚未闭合的 HTML 标签、JSON 字符串和 artifact，直到完整结束。已有内容会与本次输出直接拼接。' });
                                    return [2 /*return*/, "continue"];
                                case 58:
                                    if (!(attempt > 0 && (finishReason !== 'stop' || full.length === roundStart))) return [3 /*break*/, 64];
                                    return [4 /*yield*/, __await({ type: 'error', message: "".concat(label, " \u7EED\u5199\u672A\u8FD4\u56DE\u5B8C\u6574\u7ED3\u675F\u786E\u8BA4\uFF0C\u672C\u6B21\u4E0D\u4FDD\u5B58\uFF0C\u8BF7\u91CD\u8BD5\u3002") })];
                                case 59: return [4 /*yield*/, _r.sent()];
                                case 60:
                                    _r.sent();
                                    return [4 /*yield*/, __await({ type: 'end', mode: provider })];
                                case 61: return [4 /*yield*/, _r.sent()];
                                case 62:
                                    _r.sent();
                                    _q = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 63: return [2 /*return*/, (_q.value = _r.sent(), _q)];
                                case 64: return [2 /*return*/, "break"];
                            }
                        });
                    };
                    attempt = 0;
                    _g.label = 23;
                case 23: return [5 /*yield**/, _loop_1(attempt)];
                case 24:
                    state_1 = _g.sent();
                    if (typeof state_1 === "object")
                        return [2 /*return*/, state_1.value];
                    if (state_1 === "break")
                        return [3 /*break*/, 26];
                    _g.label = 25;
                case 25:
                    attempt++;
                    return [3 /*break*/, 23];
                case 26:
                    if (!(!full.trim() && /<artifact\b/i.test(reasoningFull))) return [3 /*break*/, 29];
                    full = reasoningFull;
                    return [4 /*yield*/, __await({ type: "delta", text: full })];
                case 27: return [4 /*yield*/, _g.sent()];
                case 28:
                    _g.sent();
                    _g.label = 29;
                case 29:
                    artifact = (0, skills_js_1.extractArtifact)(full);
                    if (!!opts.streamOnly) return [3 /*break*/, 39];
                    if (!artifact) return [3 /*break*/, 32];
                    return [4 /*yield*/, __await({ type: "artifact", content: artifact })];
                case 30: return [4 /*yield*/, _g.sent()];
                case 31:
                    _g.sent();
                    return [3 /*break*/, 38];
                case 32:
                    if (!full.trim()) return [3 /*break*/, 35];
                    return [4 /*yield*/, __await({ type: "artifact", content: full.trim() })];
                case 33: return [4 /*yield*/, _g.sent()];
                case 34:
                    _g.sent();
                    return [3 /*break*/, 38];
                case 35: return [4 /*yield*/, __await({ type: "error", message: "".concat(label, " \u672A\u8FD4\u56DE\u53EF\u4FDD\u5B58\u7684\u5185\u5BB9") })];
                case 36: return [4 /*yield*/, _g.sent()];
                case 37:
                    _g.sent();
                    _g.label = 38;
                case 38: return [3 /*break*/, 42];
                case 39:
                    if (!artifact) return [3 /*break*/, 42];
                    return [4 /*yield*/, __await({ type: "artifact", content: artifact })];
                case 40: return [4 /*yield*/, _g.sent()];
                case 41:
                    _g.sent();
                    _g.label = 42;
                case 42: return [4 /*yield*/, __await({ type: "end", mode: provider })];
                case 43: return [4 /*yield*/, _g.sent()];
                case 44:
                    _g.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function supportsFileBudget(model) { return /^(deepseek-v4(?:[.-]|$)|deepseek-flash$)/i.test(model); }
/** Explicit user mode wins over automatic edit complexity; continuation never repeats reasoning. */
function deepSeekReasoningParameters(opts, continuation) {
    if (continuation === void 0) { continuation = false; }
    var disabled = opts.classifyOnly || continuation || (opts.reasoningMode ? opts.reasoningMode === 'light' : opts.fastEdit);
    return disabled ? { thinking: { type: 'disabled' } } : { thinking: { type: 'enabled' }, reasoning_effort: 'high' };
}
