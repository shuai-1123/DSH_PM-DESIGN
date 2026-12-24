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
var generationTimeout_js_1 = require("./generationTimeout.js");
/** Additive deployment for an existing Xiaop gateway. No model credentials or shared memory. */
var node_http_1 = require("node:http");
var node_stream_1 = require("node:stream");
var reviewAgents_js_1 = require("./reviewAgents.js");
var port = Number(process.env.PM_REVIEW_AGENT_PORT || 7473);
var upstream = 'http://127.0.0.1:7462/api/xiaop-gateway';
var json = function (res, status, value) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); };
(0, node_http_1.createServer)(function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var route, authorization, headers, controller, status_1, size, chunks, chunk, e_1_1, value, id, body, response, _a;
    var _b, req_1, req_1_1;
    var _c, e_1, _d, _e;
    var _f;
    return __generator(this, function (_g) {
        switch (_g.label) {
            case 0:
                route = (req.url || '').split('?')[0];
                if (!['/api/xiaop-gateway/review-agents', '/api/xiaop-gateway/review-turn'].includes(route))
                    return [2 /*return*/, json(res, 404, { error: '不存在的接口' })];
                authorization = req.headers.authorization;
                if (!(authorization === null || authorization === void 0 ? void 0 : authorization.startsWith('Bearer ')))
                    return [2 /*return*/, json(res, 401, { error: '请先登录云端账号' })];
                if (req.headers['x-pm-cloud-data-base'])
                    return [2 /*return*/, json(res, 400, { error: '无效的网关请求' })];
                headers = { Authorization: authorization, 'Content-Type': 'application/json' };
                controller = new AbortController();
                res.on('close', function () { if (!res.writableEnded)
                    controller.abort(); });
                _g.label = 1;
            case 1:
                _g.trys.push([1, 18, , 19]);
                if (!(req.method === 'GET' && route.endsWith('/review-agents'))) return [3 /*break*/, 4];
                return [4 /*yield*/, fetch("".concat(upstream, "/status"), { headers: headers, redirect: 'error', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) })];
            case 2:
                status_1 = _g.sent();
                return [4 /*yield*/, ((_f = status_1.body) === null || _f === void 0 ? void 0 : _f.cancel())];
            case 3:
                _g.sent();
                if (!status_1.ok)
                    return [2 /*return*/, json(res, status_1.status, { error: '无法验证云端账号' })];
                return [2 /*return*/, json(res, 200, { parent: 'xiaop', agents: (0, reviewAgents_js_1.reviewAgentCatalog)() })];
            case 4:
                if (req.method !== 'POST' || !route.endsWith('/review-turn'))
                    return [2 /*return*/, json(res, 405, { error: '不支持的操作' })];
                size = 0;
                chunks = [];
                _g.label = 5;
            case 5:
                _g.trys.push([5, 10, 11, 16]);
                _b = true, req_1 = __asyncValues(req);
                _g.label = 6;
            case 6: return [4 /*yield*/, req_1.next()];
            case 7:
                if (!(req_1_1 = _g.sent(), _c = req_1_1.done, !_c)) return [3 /*break*/, 9];
                _e = req_1_1.value;
                _b = false;
                chunk = _e;
                size += chunk.length;
                if (size > 4000000)
                    return [2 /*return*/, json(res, 413, { error: '评审材料过大' })];
                chunks.push(chunk);
                _g.label = 8;
            case 8:
                _b = true;
                return [3 /*break*/, 6];
            case 9: return [3 /*break*/, 16];
            case 10:
                e_1_1 = _g.sent();
                e_1 = { error: e_1_1 };
                return [3 /*break*/, 16];
            case 11:
                _g.trys.push([11, , 14, 15]);
                if (!(!_b && !_c && (_d = req_1.return))) return [3 /*break*/, 13];
                return [4 /*yield*/, _d.call(req_1)];
            case 12:
                _g.sent();
                _g.label = 13;
            case 13: return [3 /*break*/, 15];
            case 14:
                if (e_1) throw e_1.error;
                return [7 /*endfinally*/];
            case 15: return [7 /*endfinally*/];
            case 16:
                value = void 0;
                try {
                    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                    (0, reviewAgents_js_1.reviewAgent)(value.reviewAgent);
                    if (value.reviewTools !== undefined && typeof value.reviewTools !== 'boolean')
                        throw new Error('invalid');
                    if (!Array.isArray(value.messages) || !value.messages.length || value.messages.length > 8 || value.messages.some(function (m) { return (m === null || m === void 0 ? void 0 : m.role) !== 'user' || typeof m.content !== 'string'; }) || !Array.isArray(value.tools) || value.tools.length)
                        throw new Error('invalid');
                }
                catch (_h) {
                    return [2 /*return*/, json(res, 400, { error: '无效的评审子Agent请求' })];
                }
                id = value.reviewAgent, body = __rest(value, ["reviewAgent"]);
                if ((!body.model || body.model === 'tc-code-latest') && process.env.PM_REVIEW_MODEL)
                    body.model = process.env.PM_REVIEW_MODEL;
                return [4 /*yield*/, fetch("".concat(upstream, "/turn"), { method: 'POST', headers: headers, redirect: 'error', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS)]), body: JSON.stringify(__assign(__assign({}, body), { purpose: 'generation', tools: [], messages: (0, reviewAgents_js_1.reviewAgentHistory)(id, value.messages, value.reviewTools === true) })) })];
            case 17:
                response = _g.sent();
                if (!response.body)
                    return [2 /*return*/, json(res, 502, { error: '云端小P没有返回响应' })];
                res.writeHead(response.status, { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
                node_stream_1.Readable.fromWeb(response.body).on('error', function () { return res.destroy(); }).pipe(res);
                return [3 /*break*/, 19];
            case 18:
                _a = _g.sent();
                if (!res.headersSent)
                    json(res, 502, { error: '云端评审连接失败，请稍后重试' });
                else
                    res.destroy();
                return [3 /*break*/, 19];
            case 19: return [2 /*return*/];
        }
    });
}); }).listen(port, '127.0.0.1', function () { return console.log('Xiaop review agents ready: product, technical, qa'); });
