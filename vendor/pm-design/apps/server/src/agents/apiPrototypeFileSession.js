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
exports.runApiPrototypeFileSession = runApiPrototypeFileSession;
var toolRecoveryPrompt_js_1 = require("./toolRecoveryPrompt.js");
var prototypeFileTools_js_1 = require("./prototypeFileTools.js");
var xiaopUsage_js_1 = require("../xiaopUsage.js");
function runApiPrototypeFileSession(input) {
    return __asyncGenerator(this, arguments, function runApiPrototypeFileSession_1() {
        var signal, execute, prototypeFileTools, messages, started, total, _loop_1, round, state_1, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    signal = input.signal ? AbortSignal.any([input.signal, AbortSignal.timeout(input.timeoutMs)]) : AbortSignal.timeout(input.timeoutMs);
                    execute = (0, prototypeFileTools_js_1.createPrototypeFileExecutor)(input.root, input.allowPrd, input.allowExecutionPlan);
                    prototypeFileTools = (0, prototypeFileTools_js_1.prototypeFileToolsForExecutionPlan)(input.allowExecutionPlan);
                    messages = [{ role: 'user', content: (0, toolRecoveryPrompt_js_1.withToolRecoveryPrompt)(input.prompt) + (input.allowExecutionPlan ? '\n先 read_file 读取 execution-plan.json，write_file 写入判断。只有 execute 才修改正式候选；升级或确认只写计划并结束。' : '') + '\n\n【隔离文件工具执行】正式底稿已复制到本次隔离目录。先 read_file/search_file 读取 prototype.html 和 TASK.md，再优先用 batch_edit_file 一次提交同一文件的全部相关修改。表头、列宽、多条示例数据、渲染及新增编辑脚本应汇总到一个 edits 数组，不逐行请求模型往返；只有单点修改才用 replace_in_file，整份重写才用 write_file。工具返回 sha256，后续写入必须带当前 sha256。批量工具会返回每项 edits 的状态及新 sha256；先检查 failed，若有失败仅修正失败项，成功项不要重复提交；不要因为一项未命中就停止其余改动。唯一交付物是最终 prototype.html' + (input.allowPrd ? ' 和 PRD.md' : '') + '，禁止在聊天中返回 HTML/artifact/operations，不能只描述计划。完成后将必要搜索/读取合并到一次工具调用回合核对，避免重复全文读取和逐字段自查，再用一句话总结；服务端负责验收和原样提交。' }];
                    started = Date.now();
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 6, , 14]);
                    _loop_1 = function (round) {
                        var response, text, reasoning, finish, usage, calls, consume, reader, decoder, pending, _b, done, value, lines, _i, lines_1, line, raw, start, _c, accumulated, _d, _e, key, toolCalls, _f, _g, toolCalls_1, call, at, title, result, status_1;
                        return __generator(this, function (_h) {
                            switch (_h.label) {
                                case 0:
                                    signal.throwIfAborted();
                                    return [4 /*yield*/, __await(input.fetchImpl(input.baseUrl + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + input.apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify(__assign({ model: input.model, messages: messages, tools: prototypeFileTools, tool_choice: 'auto', stream: true, stream_options: { include_usage: true } }, input.parameters)), signal: signal }))];
                                case 1:
                                    response = _h.sent();
                                    if (!response.ok)
                                        throw new Error('文件工具请求失败（HTTP ' + response.status + '）');
                                    text = '', reasoning = '', finish = '';
                                    calls = new Map();
                                    consume = function (data) {
                                        var _a, _b, _c;
                                        if (data.error)
                                            throw new Error(String(data.error.message || '模型接口执行失败'));
                                        if (data.usage)
                                            usage = (0, xiaopUsage_js_1.parseTokenUsage)(data.usage) || undefined;
                                        var choice = (_a = data.choices) === null || _a === void 0 ? void 0 : _a[0], delta = (choice === null || choice === void 0 ? void 0 : choice.delta) || (choice === null || choice === void 0 ? void 0 : choice.message) || {};
                                        finish = (choice === null || choice === void 0 ? void 0 : choice.finish_reason) || finish;
                                        text += delta.content || '';
                                        reasoning += delta.reasoning_content || '';
                                        for (var _i = 0, _d = (delta.tool_calls || []).entries(); _i < _d.length; _i++) {
                                            var _e = _d[_i], position = _e[0], fragment = _e[1];
                                            var index = Number.isInteger(fragment.index) ? fragment.index : position;
                                            var call = calls.get(index) || { id: '', type: 'function', function: { name: '', arguments: '' } };
                                            if (fragment.id)
                                                call.id = fragment.id;
                                            if ((_b = fragment.function) === null || _b === void 0 ? void 0 : _b.name)
                                                call.function.name += fragment.function.name;
                                            if ((_c = fragment.function) === null || _c === void 0 ? void 0 : _c.arguments)
                                                call.function.arguments += fragment.function.arguments;
                                            calls.set(index, call);
                                        }
                                    };
                                    if (!/text\/event-stream/i.test(response.headers.get('content-type') || '')) return [3 /*break*/, 14];
                                    if (!response.body)
                                        throw new Error('模型返回空流');
                                    reader = response.body.getReader(), decoder = new TextDecoder();
                                    pending = '';
                                    _h.label = 2;
                                case 2:
                                    _h.trys.push([2, , 12, 13]);
                                    _h.label = 3;
                                case 3:
                                    signal.throwIfAborted();
                                    return [4 /*yield*/, __await(reader.read())];
                                case 4:
                                    _b = _h.sent(), done = _b.done, value = _b.value;
                                    pending += decoder.decode(value || new Uint8Array(), { stream: !done });
                                    lines = pending.split(/\r?\n/);
                                    pending = done ? '' : lines.pop() || '';
                                    _i = 0, lines_1 = lines;
                                    _h.label = 5;
                                case 5:
                                    if (!(_i < lines_1.length)) return [3 /*break*/, 9];
                                    line = lines_1[_i];
                                    if (!line.startsWith('data:'))
                                        return [3 /*break*/, 8];
                                    raw = line.slice(5).trim();
                                    if (!(raw && raw !== '[DONE]')) return [3 /*break*/, 8];
                                    start = reasoning.length;
                                    consume(JSON.parse(raw));
                                    if (!(reasoning.length > start)) return [3 /*break*/, 8];
                                    return [4 /*yield*/, __await({ type: 'thinking', text: reasoning.slice(start) })];
                                case 6: return [4 /*yield*/, _h.sent()];
                                case 7:
                                    _h.sent();
                                    _h.label = 8;
                                case 8:
                                    _i++;
                                    return [3 /*break*/, 5];
                                case 9:
                                    if (done)
                                        return [3 /*break*/, 11];
                                    _h.label = 10;
                                case 10: return [3 /*break*/, 3];
                                case 11: return [3 /*break*/, 13];
                                case 12:
                                    reader.releaseLock();
                                    return [7 /*endfinally*/];
                                case 13: return [3 /*break*/, 16];
                                case 14:
                                    _c = consume;
                                    return [4 /*yield*/, __await(response.json())];
                                case 15:
                                    _c.apply(void 0, [_h.sent()]);
                                    _h.label = 16;
                                case 16:
                                    if (usage) {
                                        accumulated = {};
                                        for (_d = 0, _e = ['input', 'output', 'total', 'cached', 'reasoning']; _d < _e.length; _d++) {
                                            key = _e[_d];
                                            accumulated[key] = (total === null || total === void 0 ? void 0 : total[key]) == null && usage[key] == null ? null : ((total === null || total === void 0 ? void 0 : total[key]) || 0) + (usage[key] || 0);
                                        }
                                        total = accumulated;
                                    }
                                    if (!['stop', 'tool_calls', 'function_call'].includes(finish))
                                        throw new Error('模型文件工具响应未完整结束，请检查隔离候选');
                                    toolCalls = __spreadArray([], calls.values(), true);
                                    if (!!toolCalls.length) return [3 /*break*/, 26];
                                    if (!text.trim()) return [3 /*break*/, 19];
                                    return [4 /*yield*/, __await({ type: 'delta', text: text })];
                                case 17: return [4 /*yield*/, _h.sent()];
                                case 18:
                                    _h.sent();
                                    _h.label = 19;
                                case 19:
                                    if (!total) return [3 /*break*/, 22];
                                    return [4 /*yield*/, __await({ type: 'usage', usage: total, model: input.model })];
                                case 20: return [4 /*yield*/, _h.sent()];
                                case 21:
                                    _h.sent();
                                    _h.label = 22;
                                case 22: return [4 /*yield*/, __await({ type: 'end', mode: input.provider })];
                                case 23: return [4 /*yield*/, _h.sent()];
                                case 24:
                                    _h.sent();
                                    _f = {};
                                    return [4 /*yield*/, __await(void 0)];
                                case 25: return [2 /*return*/, (_f.value = _h.sent(), _f)];
                                case 26:
                                    if (toolCalls.some(function (call) { return !call.id; }) || new Set(toolCalls.map(function (call) { return call.id; })).size !== toolCalls.length)
                                        throw new Error('模型工具调用标识无效');
                                    messages.push(__assign(__assign({ role: 'assistant', content: text || null }, (reasoning ? { reasoning_content: reasoning } : {})), { tool_calls: toolCalls }));
                                    _g = 0, toolCalls_1 = toolCalls;
                                    _h.label = 27;
                                case 27:
                                    if (!(_g < toolCalls_1.length)) return [3 /*break*/, 33];
                                    call = toolCalls_1[_g];
                                    signal.throwIfAborted();
                                    at = Date.now(), title = call.function.name;
                                    return [4 /*yield*/, __await({ type: 'tool', tool: { id: call.id, title: title, status: 'running' } })];
                                case 28: return [4 /*yield*/, _h.sent()];
                                case 29:
                                    _h.sent();
                                    result = void 0, status_1 = 'completed';
                                    try {
                                        result = execute(title, JSON.parse(call.function.arguments));
                                    }
                                    catch (error) {
                                        status_1 = 'failed';
                                        result = { ok: false, error: error instanceof Error ? error.message : String(error) };
                                    }
                                    messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
                                    return [4 /*yield*/, __await({ type: 'tool', tool: { id: call.id, title: title, status: status_1, durationMs: Date.now() - at } })];
                                case 30: return [4 /*yield*/, _h.sent()];
                                case 31:
                                    _h.sent();
                                    _h.label = 32;
                                case 32:
                                    _g++;
                                    return [3 /*break*/, 27];
                                case 33: return [4 /*yield*/, __await({ type: 'tick', elapsedSec: Math.round((Date.now() - started) / 1000), message: '正在隔离源码中完成修改…' })];
                                case 34: return [4 /*yield*/, _h.sent()];
                                case 35:
                                    _h.sent();
                                    return [2 /*return*/];
                            }
                        });
                    };
                    round = 0;
                    _a.label = 2;
                case 2:
                    if (!(round < 32)) return [3 /*break*/, 5];
                    return [5 /*yield**/, _loop_1(round)];
                case 3:
                    state_1 = _a.sent();
                    if (typeof state_1 === "object")
                        return [2 /*return*/, state_1.value];
                    _a.label = 4;
                case 4:
                    round++;
                    return [3 /*break*/, 2];
                case 5: throw new Error('文件工具执行达到本轮上限，候选已保留，正式版本未修改');
                case 6:
                    error_1 = _a.sent();
                    if (!total) return [3 /*break*/, 9];
                    return [4 /*yield*/, __await({ type: 'usage', usage: total, model: input.model })];
                case 7: return [4 /*yield*/, _a.sent()];
                case 8:
                    _a.sent();
                    _a.label = 9;
                case 9: return [4 /*yield*/, __await({ type: 'error', message: signal.aborted ? '文件编辑已取消或达到时限' : error_1 instanceof Error ? error_1.message : String(error_1) })];
                case 10: return [4 /*yield*/, _a.sent()];
                case 11:
                    _a.sent();
                    return [4 /*yield*/, __await({ type: 'end', mode: input.provider })];
                case 12: return [4 /*yield*/, _a.sent()];
                case 13:
                    _a.sent();
                    return [3 /*break*/, 14];
                case 14: return [2 /*return*/];
            }
        });
    });
}
