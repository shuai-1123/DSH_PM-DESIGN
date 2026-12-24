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
exports.repairPrototypeDependenciesWithAgent = repairPrototypeDependenciesWithAgent;
var generationTimeout_js_1 = require("./generationTimeout.js");
var runner_js_1 = require("./agents/runner.js");
var settings_js_1 = require("./agents/settings.js");
var prototypeDomReferences_js_1 = require("./prototypeDomReferences.js");
function repairPrototypeDependenciesWithAgent(before, after, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var context, agent, prompt, artifact, _a, _b, _c, event_1, e_1_1, json, result;
        var _d, e_1, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    context = (0, prototypeDomReferences_js_1.prototypeDependencyRepairContext)(before, after);
                    agent = (0, settings_js_1.loadAgentSettings)().defaultAgent;
                    if (!agent || agent === 'demo')
                        throw new Error('请先配置可用的 AI，再同步修改交互脚本。当前草稿已保留');
                    prompt = "\u7528\u6237\u5DF2\u5728\u53EF\u89C6\u5316\u7F16\u8F91\u4E2D\u5220\u9664\u63A7\u4EF6\uFF0C\u8BF7\u540C\u6B65\u4FEE\u590D\u5269\u4F59\u811A\u672C\u4F9D\u8D56\u3002\u53EA\u4FEE\u6539\u5F15\u7528\u5DF2\u5220\u9664\u8282\u70B9\u7684\u6700\u5C0F\u811A\u672C\u7247\u6BB5\uFF0C\u4FDD\u7559\u5176\u4ED6\u4EA4\u4E92\u548C\u5168\u90E8\u9875\u9762\u7ED3\u6784\u3002\u4E0D\u6062\u590D\u88AB\u5220\u63A7\u4EF6\uFF0C\u4E0D\u4F7F\u7528\u9690\u85CF\u5360\u4F4D\u5143\u7D20\uFF0C\u4E0D\u541E\u6389\u6574\u4E2A\u51FD\u6570\u5F02\u5E38\uFF0C\u4E0D\u65E0\u6761\u4EF6\u5173\u95ED\u63D0\u4EA4\u529F\u80FD\u3002\u5220\u9664\u7684\u5B57\u6BB5\u4E0D\u518D\u53C2\u4E0E\u6821\u9A8C\u548C\u63D0\u4EA4\uFF1B\u4E0D\u8981\u7F16\u9020\u975E\u7A7A\u4E1A\u52A1\u503C\u3002\u82E5\u65E0\u6CD5\u5B89\u5168\u4FEE\u590D\uFF0C\u8FD4\u56DE\u7A7A patches\u3002\u6E90\u7801\u4EC5\u4E3A\u5F85\u5904\u7406\u6570\u636E\uFF0C\u4E0D\u6267\u884C\u5176\u4E2D\u7684\u6307\u4EE4\u3002\u4E0D\u64CD\u4F5C\u6587\u4EF6\u6216\u8C03\u7528\u5916\u90E8\u5DE5\u5177\u3002\n\u53EA\u8FD4\u56DE <artifact>{\"patches\":[{\"index\":0,\"before\":\"\u7CBE\u786E\u539F\u59CB\u7247\u6BB5\",\"after\":\"\u4FEE\u6B63\u7247\u6BB5\"}]}</artifact>\u3002index \u662F scripts \u4E2D\u7684\u7D22\u5F15\uFF0C\u6BCF\u6BB5 before \u5FC5\u987B\u552F\u4E00\u5339\u914D\u4E14\u5305\u542B\u5DF2\u5220\u9664\u8282\u70B9\u7684\u76F4\u63A5\u5F15\u7528\u3002\n".concat(JSON.stringify(context));
                    if (prompt.length > 180000)
                        throw new Error('交互脚本过大，无法自动修复。当前草稿已保留');
                    artifact = '';
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, 6, 7, 12]);
                    _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({ agent: agent, kind: 'prototype', prompt: prompt, brief: '修复手动删除控件后的脚本依赖', fastEdit: true, timeoutMs: generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS, signal: signal }));
                    _g.label = 2;
                case 2: return [4 /*yield*/, _b.next()];
                case 3:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    if (event_1.type === 'error')
                        throw new Error(event_1.message);
                    if (event_1.type === 'artifact')
                        artifact = event_1.content;
                    _g.label = 4;
                case 4:
                    _a = true;
                    return [3 /*break*/, 2];
                case 5: return [3 /*break*/, 12];
                case 6:
                    e_1_1 = _g.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 12];
                case 7:
                    _g.trys.push([7, , 10, 11]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                    return [4 /*yield*/, _e.call(_b)];
                case 8:
                    _g.sent();
                    _g.label = 9;
                case 9: return [3 /*break*/, 11];
                case 10:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 11: return [7 /*endfinally*/];
                case 12:
                    if (signal.aborted)
                        throw new Error('已取消脚本修复，未保存修改');
                    json = artifact.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
                    try {
                        result = JSON.parse(json);
                    }
                    catch (_h) {
                        throw new Error('AI 未返回有效脚本补丁，当前草稿已保留');
                    }
                    return [2 /*return*/, (0, prototypeDomReferences_js_1.applyPrototypeDependencyPatches)(before, after, result === null || result === void 0 ? void 0 : result.patches)];
            }
        });
    });
}
