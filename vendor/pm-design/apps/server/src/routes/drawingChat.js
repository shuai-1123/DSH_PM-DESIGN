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
exports.createDrawingChatHandler = createDrawingChatHandler;
var runner_js_1 = require("../agents/runner.js");
var detect_js_1 = require("../agents/detect.js");
var drawingChat_js_1 = require("../drawingChat.js");
var running = new Map();
function createDrawingChatHandler(generate, detect) {
    var _this = this;
    if (generate === void 0) { generate = runner_js_1.runGeneration; }
    if (detect === void 0) { detect = detect_js_1.detectAgents; }
    return function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var input, key, controller, disconnect, send, heartbeat, agents, selected, streamed, artifact, _a, _b, _c, event_1, e_1_1, result, e_2;
        var _d, e_1, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    try {
                        input = (0, drawingChat_js_1.drawingChatInput)(req.body);
                    }
                    catch (e) {
                        return [2 /*return*/, res.status(400).json({ error: e.message })];
                    }
                    key = req.user.id;
                    if (running.has(key))
                        return [2 /*return*/, res.status(409).json({ error: '绘图助手正在生成，请等待完成或停止当前任务' })];
                    controller = new AbortController();
                    running.set(key, controller);
                    disconnect = function () { controller.abort(); if (running.get(key) === controller)
                        running.delete(key); };
                    res.once('close', disconnect);
                    send = function (event) { if (!res.destroyed && !res.writableEnded)
                        res.write("data: ".concat(JSON.stringify(event), "\n\n")); };
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, 15, 16, 17]);
                    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
                    res.setHeader('Cache-Control', 'no-cache');
                    res.setHeader('X-Accel-Buffering', 'no');
                    res.flushHeaders();
                    heartbeat = setInterval(function () { if (!res.destroyed)
                        res.write(': heartbeat\n\n'); }, 15000);
                    send({ type: 'status', message: '正在连接本机智能体…' });
                    return [4 /*yield*/, detect(false, input.agent)];
                case 2:
                    agents = _g.sent();
                    if (controller.signal.aborted)
                        return [2 /*return*/];
                    selected = agents.find(function (a) { return a.id === input.agent; });
                    if (!(selected === null || selected === void 0 ? void 0 : selected.available) || selected.authOk === false)
                        throw new Error((selected === null || selected === void 0 ? void 0 : selected.authHint) || (selected === null || selected === void 0 ? void 0 : selected.hint) || '本机智能体不可用，请先在设置中安装并登录');
                    streamed = '', artifact = '';
                    _g.label = 3;
                case 3:
                    _g.trys.push([3, 8, 9, 14]);
                    _a = true, _b = __asyncValues(generate({ agent: input.agent, kind: 'requirements', prompt: (0, drawingChat_js_1.drawingChatPrompt)(input), brief: input.message, streamOnly: true, timeoutMs: runner_js_1.AGENT_GENERATION_TIMEOUT_MS, signal: controller.signal }));
                    _g.label = 4;
                case 4: return [4 /*yield*/, _b.next()];
                case 5:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 7];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    if (controller.signal.aborted)
                        return [2 /*return*/];
                    if (event_1.type === 'error')
                        throw new Error(event_1.message);
                    if (event_1.type === 'delta') {
                        streamed += event_1.text;
                        if (streamed.length > 1100000)
                            throw new Error('生成的图稿过大，请缩小范围');
                        send(event_1);
                    }
                    else if (event_1.type === 'artifact')
                        artifact = event_1.content;
                    else if (event_1.type === 'agent_message')
                        send({ type: 'status', message: event_1.text.slice(0, 500) });
                    else if (event_1.type === 'tick')
                        send({ type: 'status', message: event_1.message || '本机智能体正在整理图稿…' });
                    _g.label = 6;
                case 6:
                    _a = true;
                    return [3 /*break*/, 4];
                case 7: return [3 /*break*/, 14];
                case 8:
                    e_1_1 = _g.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 14];
                case 9:
                    _g.trys.push([9, , 12, 13]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 11];
                    return [4 /*yield*/, _e.call(_b)];
                case 10:
                    _g.sent();
                    _g.label = 11;
                case 11: return [3 /*break*/, 13];
                case 12:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 13: return [7 /*endfinally*/];
                case 14:
                    if (controller.signal.aborted)
                        return [2 /*return*/];
                    result = (0, drawingChat_js_1.parseDrawingChatResult)(input.kind, artifact || streamed);
                    send(__assign({ type: 'result' }, result));
                    send({ type: 'end' });
                    return [3 /*break*/, 17];
                case 15:
                    e_2 = _g.sent();
                    if (!controller.signal.aborted)
                        send({ type: 'error', message: e_2.message });
                    return [3 /*break*/, 17];
                case 16:
                    if (heartbeat)
                        clearInterval(heartbeat);
                    if (running.get(key) === controller)
                        running.delete(key);
                    res.removeListener('close', disconnect);
                    if (!res.writableEnded)
                        res.end();
                    return [7 /*endfinally*/];
                case 17: return [2 /*return*/];
            }
        });
    }); };
}
