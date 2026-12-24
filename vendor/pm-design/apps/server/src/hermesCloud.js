"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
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
exports.HermesUpstreamError = exports.HermesProtocolError = void 0;
exports.hermesCloudConfig = hermesCloudConfig;
exports.readSse = readSse;
exports.hermesUpstreamFailure = hermesUpstreamFailure;
exports.publicHermesFailure = publicHermesFailure;
exports.hermesTurn = hermesTurn;
var xiaopProgress_js_1 = require("../../shared/xiaopProgress.js");
var xiaopContext_js_1 = require("../../shared/xiaopContext.js");
var xiaopProvider_js_1 = require("./xiaopProvider.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
function hermesCloudConfig() {
    var stored = {};
    try {
        stored = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(config_js_1.DATA_DIR, 'hermes-cloud.json'), 'utf8'));
    }
    catch ( /* optional server configuration */_a) { /* optional server configuration */ }
    var baseUrl = (process.env.PM_HERMES_BASE_URL || stored.baseUrl || '').replace(/\/+$/, '');
    var apiKey = process.env.PM_HERMES_API_KEY || stored.apiKey || '';
    var model = process.env.PM_HERMES_MODEL || stored.model || 'hermes-agent';
    if (!baseUrl || !apiKey)
        throw new Error('小P云端服务尚未配置，请联系管理员。');
    if (!/^https?:\/\//.test(baseUrl))
        throw new Error('小P服务地址配置无效');
    var isolationPolicy = process.env.PM_HERMES_ISOLATION_POLICY || stored.isolationPolicy || '';
    return { baseUrl: baseUrl, apiKey: apiKey, model: model, isolationPolicy: isolationPolicy, modelProvider: process.env.PM_HERMES_MODEL_PROVIDER || stored.modelProvider || '' };
}
/** Decode SSE across arbitrary UTF-8 and network chunk boundaries. */
function readSse(body) {
    return __asyncGenerator(this, arguments, function readSse_1() {
        var reader, decoder, pending, _a, done, value, match, block, data;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    reader = body.getReader();
                    decoder = new TextDecoder();
                    pending = '';
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, , 10, 12]);
                    _b.label = 2;
                case 2:
                    if (!true) return [3 /*break*/, 9];
                    return [4 /*yield*/, __await(reader.read())];
                case 3:
                    _a = _b.sent(), done = _a.done, value = _a.value;
                    pending += done ? decoder.decode() : decoder.decode(value, { stream: true });
                    match = void 0;
                    _b.label = 4;
                case 4:
                    if (!(match = /\r?\n\r?\n/.exec(pending))) return [3 /*break*/, 8];
                    block = pending.slice(0, match.index);
                    pending = pending.slice(match.index + match[0].length);
                    data = block.split(/\r?\n/).filter(function (line) { return line.startsWith('data:'); }).map(function (line) { return line.slice(5).trimStart(); }).join('\n');
                    if (!data) return [3 /*break*/, 7];
                    return [4 /*yield*/, __await(data)];
                case 5: return [4 /*yield*/, _b.sent()];
                case 6:
                    _b.sent();
                    _b.label = 7;
                case 7: return [3 /*break*/, 4];
                case 8:
                    if (done) {
                        if (pending.trim())
                            throw new HermesProtocolError('云端响应提前中断，请重试', 'sse_incomplete');
                        return [3 /*break*/, 9];
                    }
                    return [3 /*break*/, 2];
                case 9: return [3 /*break*/, 12];
                case 10: return [4 /*yield*/, __await(reader.cancel().catch(function () { }))];
                case 11:
                    _b.sent();
                    reader.releaseLock();
                    return [7 /*endfinally*/];
                case 12: return [2 /*return*/];
            }
        });
    });
}
var HermesProtocolError = /** @class */ (function (_super) {
    __extends(HermesProtocolError, _super);
    function HermesProtocolError(message, reason, retryHandled) {
        if (reason === void 0) { reason = 'invalid_tool_call'; }
        if (retryHandled === void 0) { retryHandled = false; }
        var _this = _super.call(this, message) || this;
        _this.reason = reason;
        _this.retryHandled = retryHandled;
        _this.name = 'HermesProtocolError';
        return _this;
    }
    return HermesProtocolError;
}(Error));
exports.HermesProtocolError = HermesProtocolError;
/** Find the JSON boundary without mistaking closing-tag text inside a document for framing. */
function parseBridgePayload(raw) {
    var input = raw.trimStart();
    var depth = 0, inString = false, escaped = false, end = -1;
    if (input[0] !== '{')
        throw new HermesProtocolError('云端工具调用格式异常');
    for (var i = 0; i < input.length; i++) {
        var c = input[i];
        if (inString) {
            if (escaped)
                escaped = false;
            else if (c === '\\')
                escaped = true;
            else if (c === '"')
                inString = false;
            continue;
        }
        if (c === '"')
            inString = true;
        else if (c === '{' || c === '[')
            depth++;
        else if (c === '}' || c === ']') {
            depth--;
            if (depth === 0) {
                end = i + 1;
                break;
            }
        }
    }
    if (end < 0)
        throw new HermesProtocolError('云端文档返回不完整，请重试生成');
    var tail = input.slice(end).trim();
    if (tail && (!/^(?:<\/pm-tool-call>|<\/｜｜DSML｜｜ (?:parameter|invoke|calls)>)/u.test(tail) || /<pm-tool-call>|<pm-document>/.test(tail)))
        throw new HermesProtocolError('云端工具调用格式异常');
    try {
        return JSON.parse(input.slice(0, end));
    }
    catch (_a) {
        throw new HermesProtocolError('云端文档返回不完整或格式异常');
    }
}
var DOCUMENT_OPEN = '<pm-document>';
var DOCUMENT_CONTENT = '<pm-document-content>';
var DOCUMENT_END = '</pm-document-content>';
function bridgeMarker(content) { var _a; return (_a = [content.indexOf('<pm-tool-call>'), content.indexOf(DOCUMENT_OPEN)].filter(function (index) { return index >= 0; }).sort(function (a, b) { return a - b; })[0]) !== null && _a !== void 0 ? _a : -1; }
function parseDocumentEnvelope(raw) {
    var metaEnd = raw.indexOf('</pm-document>');
    var contentStart = raw.indexOf(DOCUMENT_CONTENT, metaEnd);
    var contentEnd = raw.lastIndexOf(DOCUMENT_END);
    if (metaEnd < 0 || contentStart < metaEnd || contentEnd < contentStart + DOCUMENT_CONTENT.length || /<pm-tool-call>|<pm-document>/.test(raw.slice(contentEnd + DOCUMENT_END.length)))
        throw new HermesProtocolError('云端文档返回不完整', 'document_incomplete');
    var meta;
    try {
        meta = JSON.parse(raw.slice(DOCUMENT_OPEN.length, metaEnd));
    }
    catch (_a) {
        throw new HermesProtocolError('云端文档元数据格式异常', 'document_metadata');
    }
    if (!meta || !['requirements', 'prd', 'prototype', 'prd_review'].includes(meta.type) || typeof meta.name !== 'string')
        throw new HermesProtocolError('云端文档元数据格式异常', 'document_metadata');
    return { name: 'present_document', arguments: __assign(__assign({ type: meta.type, name: meta.name }, (meta.layout ? { layout: meta.layout } : {})), { content: raw.slice(contentStart + DOCUMENT_CONTENT.length, contentEnd).trim() }) };
}
/** Return safe diagnostics, never raw provider bodies or credentials. */
function hermesUpstreamFailure(detail, status) {
    var text = JSON.stringify(detail !== null && detail !== void 0 ? detail : {}).toLowerCase();
    if (status === 402 || /insufficient[_ ]balance|insufficient_quota|余额不足/.test(text))
        return '小P服务端的模型账户余额不足，请联系管理员充值后重试。本次未生成或保存修改。';
    if (status === 401 || /invalid_api_key|authentication_error/.test(text))
        return '小P服务端模型鉴权失败，请联系管理员检查配置。';
    if (status === 429 || /rate_limit/.test(text))
        return '小P服务端模型请求过于频繁，请稍后重试。';
    return '小P上游模型执行失败，本次未保存修改，请稍后重试。';
}
var HermesUpstreamError = /** @class */ (function (_super) {
    __extends(HermesUpstreamError, _super);
    function HermesUpstreamError(detail, status) {
        var _this = _super.call(this, hermesUpstreamFailure(detail, status)) || this;
        _this.name = 'HermesUpstreamError';
        return _this;
    }
    return HermesUpstreamError;
}(Error));
exports.HermesUpstreamError = HermesUpstreamError;
function publicHermesFailure(error) {
    if (error instanceof HermesUpstreamError)
        return error.message;
    if (error instanceof HermesProtocolError && error.reason === 'empty_response')
        return '小P上游模型未返回有效内容，本次未保存修改，请稍后重试或联系管理员检查模型服务。';
    return null;
}
function hermesTurn(messages, tools, signal, onText, observer, onReasoning, onProgress, selectedModel, reasoningEffort) {
    return __awaiter(this, void 0, void 0, function () {
        var config, protocol, documentProtocol, wireMessages, response, detail, lastStage, lastName, lastCount, lastAt, reasoningCharacters, progress, content, visible, finished, truncated, calls, _loop_1, _a, _b, _c, state_1, e_1_1, marker, request, allowed, _i, calls_1, _d, index, call, args;
        var _e, e_1, _f, _g;
        var _h, _j, _k, _l, _m, _o, _p, _q;
        return __generator(this, function (_r) {
            switch (_r.label) {
                case 0:
                    onProgress === null || onProgress === void 0 ? void 0 : onProgress({ stage: 'connecting' });
                    config = (0, xiaopProvider_js_1.inferenceConfig)(selectedModel);
                    if (config.isolationPolicy !== 'stateless-tools-off-v1')
                        throw new Error('小P隔离运行环境尚未验证，请联系管理员');
                    protocol = tools.length ? "\nPM Design API \u6865\u63A5\u534F\u8BAE\uFF1A\u672C\u6B21\u63D0\u4F9B\u7684 API \u4E0D\u662F\u4F60\u7684\u5185\u7F6E\u5DE5\u5177\uFF0C\u4E0D\u8981\u5728\u7EC8\u7AEF\u6216\u6D4F\u89C8\u5668\u91CC\u67E5\u627E\u5B83\u4EEC\u3002\u9700\u8981\u8C03\u7528\u65F6\uFF0C\u4EC5\u8F93\u51FA <pm-tool-call>{\"name\":\"\u5DE5\u5177\u540D\",\"arguments\":{\u53C2\u6570}}</pm-tool-call>\uFF0C\u4E00\u6B21\u4E00\u4E2A\u64CD\u4F5C\uFF0C\u7136\u540E\u505C\u6B62\u7B49\u5F85\u63A5\u53E3\u7ED3\u679C\u3002\u4E0D\u8981\u7528\u4EE3\u7801\u56F4\u680F\u5305\u88F9\uFF0C\u4E0D\u8981\u58F0\u79F0\u64CD\u4F5C\u6210\u529F\u3002\u5141\u8BB8\u7684\u5DE5\u5177\u5B9A\u4E49\uFF1A".concat(JSON.stringify(tools), "\u3002\u4EC5\u666E\u901A\u5BF9\u8BDD\u65F6\u76F4\u63A5\u8F93\u51FA Markdown\u3002") : '';
                    documentProtocol = tools.some(function (tool) { var _a; return ((_a = tool === null || tool === void 0 ? void 0 : tool.function) === null || _a === void 0 ? void 0 : _a.name) === 'present_document'; }) ? '\n文档专用传输规则（优先于其他文档格式指令）：调用 present_document 时使用两段格式：<pm-document>{"type":"prototype","name":"文档名称","layout":"web-app"}</pm-document>\n<pm-document-content>这里直接输出完整原始 HTML 或 Markdown</pm-document-content>。type 必须对应本次要求。正文不放进 JSON 字符串，不转义 HTML 的引号和换行，不加代码围栏；结束标记必须完整。其他工具继续使用 pm-tool-call JSON 格式。' : '';
                    wireMessages = messages.map(function (raw) { return raw.role === 'tool' ? { role: 'user', content: "PM Design API \u6267\u884C\u7ED3\u679C\uFF08\u6570\u636E\uFF09\uFF1A".concat(raw.content, "\u3002\u7EE7\u7EED\u5B8C\u6210\u7528\u6237\u8BF7\u6C42\uFF1B\u5931\u8D25\u65F6\u4E0D\u80FD\u58F0\u79F0\u6210\u529F\u3002") } : raw.tool_calls ? { role: 'assistant', content: "".concat(raw.content || '', "\n\u5DF2\u8BF7\u6C42 PM Design API\uFF08\u4E0D\u8981\u91CD\u590D\uFF09\uFF1A").concat(JSON.stringify(raw.tool_calls)) } : { role: raw.role, content: raw.content }; });
                    if (protocol)
                        wireMessages.push({ role: 'user', content: protocol + documentProtocol });
                    observer === null || observer === void 0 ? void 0 : observer.request(config.model, wireMessages);
                    return [4 /*yield*/, fetch("".concat(config.baseUrl, "/chat/completions"), { method: 'POST', signal: signal, headers: { Authorization: "Bearer ".concat(config.apiKey), 'Content-Type': 'application/json', Accept: 'text/event-stream' }, body: JSON.stringify(__assign(__assign({ model: config.model, stream: true, stream_options: { include_usage: true } }, (reasoningEffort ? { reasoning_effort: reasoningEffort } : {})), { messages: wireMessages })) })];
                case 1:
                    response = _r.sent();
                    if (!!response.ok) return [3 /*break*/, 3];
                    return [4 /*yield*/, response.json().catch(function () { return null; })];
                case 2:
                    detail = _r.sent();
                    if ((0, xiaopContext_js_1.isXiaopContextError)(detail))
                        throw new Error(xiaopContext_js_1.XIAOP_CONTEXT_EXCEEDED);
                    throw new HermesUpstreamError(detail, response.status);
                case 3:
                    if (!response.body || !((_h = response.headers.get('content-type')) === null || _h === void 0 ? void 0 : _h.includes('text/event-stream')))
                        throw new HermesProtocolError('云端模型未返回流式响应', 'unexpected_content_type');
                    onProgress === null || onProgress === void 0 ? void 0 : onProgress({ stage: 'waiting' });
                    lastStage = '', lastName = '', lastCount = 0, lastAt = 0, reasoningCharacters = 0;
                    progress = function (stage, characters, name) {
                        if (characters === void 0) { characters = 0; }
                        var now = Date.now();
                        if (stage !== lastStage || (name || '') !== lastName || characters - lastCount >= 512 || now - lastAt >= 700) {
                            onProgress === null || onProgress === void 0 ? void 0 : onProgress(__assign({ stage: stage, characters: characters }, (name ? { name: name } : {})));
                            lastStage = stage;
                            lastName = name || '';
                            lastCount = characters;
                            lastAt = now;
                        }
                    };
                    content = '', visible = '', finished = false, truncated = false;
                    calls = new Map();
                    _r.label = 4;
                case 4:
                    _r.trys.push([4, 9, 10, 15]);
                    _loop_1 = function () {
                        _g = _c.value;
                        _a = false;
                        var data = _g;
                        if (data === '[DONE]') {
                            finished = true;
                            return "break";
                        }
                        var event_1 = void 0;
                        try {
                            event_1 = JSON.parse(data);
                        }
                        catch (_t) {
                            throw new HermesProtocolError('云端响应格式异常', 'sse_invalid_json');
                        }
                        if (!event_1 || typeof event_1 !== 'object')
                            throw new HermesProtocolError('云端响应格式异常', 'sse_invalid_json');
                        if (event_1.usage)
                            observer === null || observer === void 0 ? void 0 : observer.usage(event_1.usage);
                        if (event_1.pm_progress) {
                            var p = (0, xiaopProgress_js_1.parseXiaopProgress)(event_1.pm_progress);
                            if ((p === null || p === void 0 ? void 0 : p.stage) === 'reasoning')
                                progress('reasoning', p.characters);
                            return "continue";
                        }
                        if (event_1.error) {
                            if ((0, xiaopContext_js_1.isXiaopContextError)(event_1.error))
                                throw new Error(xiaopContext_js_1.XIAOP_CONTEXT_EXCEEDED);
                            throw new HermesUpstreamError(event_1.error);
                        }
                        var choice = (_j = event_1.choices) === null || _j === void 0 ? void 0 : _j[0];
                        var delta = (choice === null || choice === void 0 ? void 0 : choice.delta) || {};
                        var reasoning = (_k = delta.reasoning_content) !== null && _k !== void 0 ? _k : delta.reasoning;
                        if (typeof reasoning === 'string' && reasoning) {
                            reasoningCharacters += reasoning.length;
                            progress('reasoning', reasoningCharacters);
                            onReasoning === null || onReasoning === void 0 ? void 0 : onReasoning(reasoning);
                        }
                        for (var _u = 0, _v = [delta.content, delta.reasoning_content, delta.reasoning]; _u < _v.length; _u++) {
                            var text = _v[_u];
                            if (typeof text === 'string')
                                observer === null || observer === void 0 ? void 0 : observer.output(text);
                        }
                        if (typeof delta.content === 'string') {
                            content += delta.content;
                            if (content.length > 500000)
                                throw new Error('生成内容过长，请分步处理');
                            var marker_1 = bridgeMarker(content);
                            var toolName_1 = marker_1 >= 0 ? (content.startsWith(DOCUMENT_OPEN, marker_1) ? 'present_document' : (_l = /^\s*\{\s*"name"\s*:\s*"([^"]+)"/.exec(content.slice(marker_1 + '<pm-tool-call>'.length))) === null || _l === void 0 ? void 0 : _l[1]) : undefined;
                            progress(marker_1 >= 0 ? 'tool_input' : 'receiving', content.length, tools.some(function (t) { var _a; return ((_a = t === null || t === void 0 ? void 0 : t.function) === null || _a === void 0 ? void 0 : _a.name) === toolName_1; }) ? toolName_1 : undefined);
                            var safe = marker_1 >= 0 ? content.slice(0, marker_1) : content.slice(0, Math.max(0, content.length - 20));
                            if (safe.length > visible.length) {
                                onText(safe.slice(visible.length));
                                visible = safe;
                            }
                        }
                        var _loop_2 = function (part) {
                            if (!Number.isInteger(part.index) || part.index < 0 || part.index > 15)
                                throw new HermesProtocolError('云端工具调用无效');
                            var call = calls.get(part.index) || { id: '', type: 'function', function: { name: '', arguments: '' } };
                            for (var _y = 0, _z = [(_m = part.function) === null || _m === void 0 ? void 0 : _m.name, (_o = part.function) === null || _o === void 0 ? void 0 : _o.arguments]; _y < _z.length; _y++) {
                                var text = _z[_y];
                                if (typeof text === 'string')
                                    observer === null || observer === void 0 ? void 0 : observer.output(text);
                            }
                            call.id += part.id || '';
                            call.function.name += ((_p = part.function) === null || _p === void 0 ? void 0 : _p.name) || '';
                            call.function.arguments += ((_q = part.function) === null || _q === void 0 ? void 0 : _q.arguments) || '';
                            if (call.function.arguments.length > 500000)
                                throw new Error('文档内容过长，请分步处理');
                            calls.set(part.index, call);
                            progress('tool_input', call.function.arguments.length, tools.some(function (t) { var _a; return ((_a = t === null || t === void 0 ? void 0 : t.function) === null || _a === void 0 ? void 0 : _a.name) === call.function.name; }) ? call.function.name : undefined);
                        };
                        for (var _w = 0, _x = delta.tool_calls || []; _w < _x.length; _w++) {
                            var part = _x[_w];
                            _loop_2(part);
                        }
                        if ((choice === null || choice === void 0 ? void 0 : choice.finish_reason) === 'error')
                            throw new HermesUpstreamError(event_1.hermes || choice);
                        if ((choice === null || choice === void 0 ? void 0 : choice.finish_reason) === 'content_filter')
                            throw new Error('小P上游模型未能返回本次内容，本次未保存修改。');
                        if ((choice === null || choice === void 0 ? void 0 : choice.finish_reason) === 'length')
                            truncated = true;
                        if (choice === null || choice === void 0 ? void 0 : choice.finish_reason)
                            finished = true;
                    };
                    _a = true, _b = __asyncValues(readSse(response.body));
                    _r.label = 5;
                case 5: return [4 /*yield*/, _b.next()];
                case 6:
                    if (!(_c = _r.sent(), _e = _c.done, !_e)) return [3 /*break*/, 8];
                    state_1 = _loop_1();
                    if (state_1 === "break")
                        return [3 /*break*/, 8];
                    _r.label = 7;
                case 7:
                    _a = true;
                    return [3 /*break*/, 5];
                case 8: return [3 /*break*/, 15];
                case 9:
                    e_1_1 = _r.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 15];
                case 10:
                    _r.trys.push([10, , 13, 14]);
                    if (!(!_a && !_e && (_f = _b.return))) return [3 /*break*/, 12];
                    return [4 /*yield*/, _f.call(_b)];
                case 11:
                    _r.sent();
                    _r.label = 12;
                case 12: return [3 /*break*/, 14];
                case 13:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 14: return [7 /*endfinally*/];
                case 15:
                    if (truncated)
                        throw new Error('回复长度超过云端限制，未执行未完成的写入');
                    if (!finished)
                        throw new HermesProtocolError('云端连接中断，请重试', 'stream_incomplete');
                    if (!content.trim() && !calls.size)
                        throw new HermesProtocolError('小P上游模型未返回有效内容，本次未保存修改，请稍后重试或联系管理员检查模型服务。', 'empty_response');
                    progress('validating');
                    marker = bridgeMarker(content);
                    if (marker >= 0 && !calls.size) {
                        request = content.startsWith(DOCUMENT_OPEN, marker) ? parseDocumentEnvelope(content.slice(marker)) : parseBridgePayload(content.slice(marker + '<pm-tool-call>'.length));
                        if (!request || typeof request.name !== 'string' || !request.arguments || typeof request.arguments !== 'object' || Array.isArray(request.arguments))
                            throw new HermesProtocolError('云端工具调用无效');
                        calls.set(0, { id: "pm-".concat(Date.now()), type: 'function', function: { name: request.name, arguments: JSON.stringify(request.arguments) } });
                        content = content.slice(0, marker);
                    }
                    allowed = new Set(tools.map(function (tool) { var _a; return (_a = tool === null || tool === void 0 ? void 0 : tool.function) === null || _a === void 0 ? void 0 : _a.name; }));
                    for (_i = 0, calls_1 = calls; _i < calls_1.length; _i++) {
                        _d = calls_1[_i], index = _d[0], call = _d[1];
                        if (!allowed.has(call.function.name))
                            throw new HermesProtocolError('云端工具调用无效');
                        args = void 0;
                        try {
                            args = JSON.parse(call.function.arguments);
                        }
                        catch (_s) {
                            throw new HermesProtocolError('云端工具参数不完整');
                        }
                        if (!args || typeof args !== 'object' || Array.isArray(args))
                            throw new HermesProtocolError('云端工具参数格式异常');
                        if (!call.id)
                            call.id = "pm-".concat(Date.now(), "-").concat(index);
                    }
                    if (content.length > visible.length && marker < 0)
                        onText(content.slice(visible.length));
                    return [2 /*return*/, { content: content, tool_calls: __spreadArray([], calls.entries(), true).sort(function (a, b) { return a[0] - b[0]; }).map(function (_a) {
                                var call = _a[1];
                                return call;
                            }) }];
            }
        });
    });
}
