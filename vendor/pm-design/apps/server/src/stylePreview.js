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
exports.stylePreviewPrompt = void 0;
exports.extractStylePreviewHtml = extractStylePreviewHtml;
exports.selectStylePreviewAgent = selectStylePreviewAgent;
exports.stylePreviewError = stylePreviewError;
exports.generateStylePreview = generateStylePreview;
var detect_js_1 = require("./agents/detect.js");
var settings_js_1 = require("./agents/settings.js");
var runner_js_1 = require("./agents/runner.js");
var styleTokenSchema_js_1 = require("./styleTokenSchema.js");
var styleTokenSchema_js_2 = require("./styleTokenSchema.js");
Object.defineProperty(exports, "stylePreviewPrompt", { enumerable: true, get: function () { return styleTokenSchema_js_2.stylePreviewPrompt; } });
function extractStylePreviewHtml(output) {
    var start = output.search(/<!doctype\s+html|<html[\s>]/i), end = output.toLowerCase().lastIndexOf('</html>');
    if (start < 0 || end < start)
        throw new Error('未生成完整预览，请重试');
    var html = output.slice(start, end + 7);
    if (html.length > 1500000)
        throw new Error('预览内容过大，请精简规则后重试');
    return html;
}
function selectStylePreviewAgent(agents, preferred, requested) {
    var usable = agents.filter(function (agent) { return agent.available && agent.authOk !== false && agent.id !== 'demo'; });
    if (requested != null && requested !== '') {
        var selected_1 = usable.find(function (agent) { return agent.id === requested; });
        if (!selected_1)
            throw new Error('所选智能体不可用或未登录，请切换智能体后重试');
        return selected_1;
    }
    var selected = usable.find(function (agent) { return agent.id === preferred; }) || usable[0];
    if (!selected)
        throw new Error('请先连接可用智能体，再生成实际预览');
    return selected;
}
function stylePreviewError(error, agentLabel) {
    var message = error instanceof Error ? error.message : String(error);
    if (/billing|insufficient.{0,30}(balance|credit)|run out of credits|余额不足|欠费/i.test(message)) {
        var provider = /deepseek/i.test(message) ? '所用的 DeepSeek 服务' : '所用的模型服务';
        return "".concat(agentLabel, " ").concat(provider, "\u4F59\u989D\u4E0D\u8DB3\uFF0C\u65E0\u6CD5\u751F\u6210\u9884\u89C8\u3002\u8BF7\u5728\u9884\u89C8\u4E0A\u65B9\u5207\u6362\u5176\u4ED6\u53EF\u7528\u667A\u80FD\u4F53\uFF0C\u6216\u5145\u503C\u540E\u91CD\u8BD5\u3002");
    }
    if (/unauthorized|invalid.{0,8}api.?key|not authenticated|未登录/i.test(message))
        return "".concat(agentLabel, " \u767B\u5F55\u6216 API \u5BC6\u94A5\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u6216\u5207\u6362\u667A\u80FD\u4F53\u3002");
    return "".concat(agentLabel, "\uFF1A").concat(message.slice(0, 1200));
}
function generateStylePreview(input, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var prompt, settings, agents, selected, output, artifact, _a, _b, _c, event_1, e_1_1, error_1;
        var _d, e_1, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    prompt = (0, styleTokenSchema_js_1.stylePreviewPrompt)(input);
                    settings = (0, settings_js_1.loadAgentSettings)();
                    return [4 /*yield*/, (0, detect_js_1.detectAgents)()];
                case 1:
                    agents = _g.sent();
                    selected = selectStylePreviewAgent(agents, settings.defaultAgent, input.agent);
                    signal.throwIfAborted();
                    output = '', artifact = '';
                    _g.label = 2;
                case 2:
                    _g.trys.push([2, 15, , 16]);
                    _g.label = 3;
                case 3:
                    _g.trys.push([3, 8, 9, 14]);
                    _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({ agent: selected.id, kind: 'prototype', prompt: prompt, brief: '生成当前样式的实际预览', streamOnly: true, signal: signal, timeoutMs: runner_js_1.IMAGE_GENERATION_TIMEOUT_MS }));
                    _g.label = 4;
                case 4: return [4 /*yield*/, _b.next()];
                case 5:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 7];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    if (event_1.type === 'delta')
                        output += event_1.text;
                    if (event_1.type === 'artifact')
                        artifact = event_1.content;
                    if (event_1.type === 'error')
                        throw new Error(event_1.message);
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
                    signal.throwIfAborted();
                    return [2 /*return*/, { html: extractStylePreviewHtml(artifact || output), agentLabel: selected.label }];
                case 15:
                    error_1 = _g.sent();
                    if (signal.aborted)
                        throw error_1;
                    throw new Error(stylePreviewError(error_1, selected.label));
                case 16: return [2 /*return*/];
            }
        });
    });
}
