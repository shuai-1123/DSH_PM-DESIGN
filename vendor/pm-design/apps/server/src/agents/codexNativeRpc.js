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
exports.codexRpcOptions = codexRpcOptions;
exports.runCodexNativeRpc = runCodexNativeRpc;
var node_string_decoder_1 = require("node:string_decoder");
var spawn_js_1 = require("./spawn.js");
var localPath_js_1 = require("./localPath.js");
var toolDisplay_js_1 = require("./toolDisplay.js");
function codexRpcOptions(args) {
    var forwarded = [];
    var sandbox;
    var approval;
    for (var i = 0; i < args.length; i++) {
        var arg = args[i];
        if (['-c', '--config', '--enable', '--disable', '--profile', '-p'].includes(arg)) {
            if (args[i + 1]) {
                var value = args[++i];
                forwarded.push(arg, value);
                if (arg === '-c' || arg === '--config') {
                    var match = value.match(/^(sandbox_mode|approval_policy)\s*=\s*["']?([^"']+)/);
                    if ((match === null || match === void 0 ? void 0 : match[1]) === 'sandbox_mode' && ['read-only', 'workspace-write', 'danger-full-access'].includes(match[2]))
                        sandbox = match[2];
                    if ((match === null || match === void 0 ? void 0 : match[1]) === 'approval_policy')
                        approval = match[2];
                }
            }
            continue;
        }
        if (arg.startsWith('--config='))
            forwarded.push(arg);
        if (arg === '-s' || arg === '--sandbox') {
            var value = args[++i];
            if (['read-only', 'workspace-write', 'danger-full-access'].includes(value))
                sandbox = value;
        }
        if (arg.startsWith('--sandbox=')) {
            var value = arg.slice(10);
            if (['read-only', 'workspace-write', 'danger-full-access'].includes(value))
                sandbox = value;
        }
        if (arg === '--full-auto') {
            sandbox = 'workspace-write';
            approval = 'on-request';
        }
        if (['-a', '--ask-for-approval'].includes(arg) && args[i + 1])
            approval = args[++i];
    }
    if (args.some(function (arg) { return ['--dangerously-bypass-approvals-and-sandbox', '--yolo'].includes(arg); })) {
        sandbox = 'danger-full-access';
        approval = 'never';
    }
    if (!forwarded.some(function (arg) { return arg.includes('model_reasoning_summary'); }))
        forwarded.push('-c', 'model_reasoning_summary="auto"');
    return { args: __spreadArray(['app-server'], forwarded, true), sandbox: sandbox, approval: approval };
}
/** Native JSON-RPC provides token/progress notifications that exec --json may omit until item completion. */
function runCodexNativeRpc(input) {
    return __asyncGenerator(this, arguments, function runCodexNativeRpc_1() {
        var config, queue, waiters, done, threadId, turnId, buffer, nextId, pending, items, emittedAnswers, decoder, child, wake, emit, write, request, fail, idleTimer, touchActivity, textPiece, tool, notification, onAbort, timer, params, thread, turn, error_1, cleanup_1;
        var _a, _b, _c, _d, _e, _f, _g, _h;
        return __generator(this, function (_j) {
            switch (_j.label) {
                case 0:
                    config = codexRpcOptions(input.args), queue = [];
                    waiters = [], done = false, threadId = '', turnId = '', buffer = '', nextId = 0;
                    pending = new Map();
                    items = new Map();
                    emittedAnswers = 0;
                    decoder = new node_string_decoder_1.StringDecoder('utf8');
                    child = (0, spawn_js_1.spawnAgentProcess)(input.command, config.args, { cwd: input.conversation.workspace, env: (0, localPath_js_1.getLocalAgentEnv)(), stdio: ['pipe', 'pipe', 'pipe'] });
                    wake = function () { for (var _i = 0, waiters_1 = waiters; _i < waiters_1.length; _i++) {
                        var resolve = waiters_1[_i];
                        resolve();
                    } waiters = []; };
                    emit = function (event) { queue.push(event); wake(); };
                    write = function (value) { var _a, _b; if (!((_a = child.stdin) === null || _a === void 0 ? void 0 : _a.destroyed))
                        (_b = child.stdin) === null || _b === void 0 ? void 0 : _b.write(JSON.stringify(value) + '\n'); };
                    request = function (method, params) { return new Promise(function (resolve, reject) { var id = ++nextId; pending.set(id, { resolve: resolve, reject: reject }); write({ id: id, method: method, params: params }); }); };
                    fail = function (message) { if (done)
                        return; done = true; for (var _i = 0, _a = pending.values(); _i < _a.length; _i++) {
                        var p = _a[_i];
                        p.reject(new Error(message));
                    } pending.clear(); emit({ type: 'error', message: message }); };
                    touchActivity = function () { if (!input.idleTimeoutMs || done)
                        return; if (idleTimer)
                        clearTimeout(idleTimer); idleTimer = setTimeout(function () { fail('Codex 实时通道长时间没有有效输出，草稿已保留'); child.kill('SIGTERM'); }, input.idleTimeoutMs); };
                    textPiece = function (id, text, replace) {
                        if (replace === void 0) { replace = false; }
                        var item = items.get(id) || { phase: 'final', text: '', emitted: false };
                        items.set(id, item);
                        var delta = replace ? (text.startsWith(item.text) ? text.slice(item.text.length) : '') : text;
                        item.text = replace ? text : item.text + text;
                        if (!delta)
                            return;
                        touchActivity();
                        if (item.phase === 'commentary')
                            emit({ type: 'agent_message', text: delta });
                        else {
                            var prefix = !item.emitted && emittedAnswers > 0 ? '\n\n' : '';
                            if (!item.emitted)
                                emittedAnswers++;
                            emit({ type: 'delta', text: prefix + delta });
                        }
                        item.emitted = true;
                    };
                    tool = function (item, completed) {
                        var names = { commandExecution: '执行命令', fileChange: '更新文件', mcpToolCall: 'MCP 工具', webSearch: '搜索网页', dynamicToolCall: '工具调用', imageView: '查看图片', imageGeneration: '生成图片' };
                        if (!names[item.type] || typeof item.id !== 'string')
                            return;
                        var title = item.type === 'commandExecution' ? (0, toolDisplay_js_1.describeToolCall)('command_execution', { command: item.command }) : item.type === 'mcpToolCall' ? (0, toolDisplay_js_1.safeToolName)([item.server, item.tool].filter(Boolean).join('.')) : names[item.type];
                        emit({ type: 'tool', tool: __assign({ id: 'codex-rpc-' + item.id.slice(0, 110), title: title, status: ['failed', 'declined'].includes(item.status) || typeof item.exitCode === 'number' && item.exitCode !== 0 ? 'failed' : completed ? 'completed' : 'running' }, (Number.isSafeInteger(item.exitCode) ? { exitCode: item.exitCode } : {})) });
                    };
                    notification = function (method, p) {
                        var _a, _b, _c, _d, _e, _f, _g;
                        if ((p === null || p === void 0 ? void 0 : p.threadId) && threadId && p.threadId !== threadId)
                            return;
                        if ((p === null || p === void 0 ? void 0 : p.turnId) && turnId && p.turnId !== turnId)
                            return;
                        if (method === 'turn/started') {
                            touchActivity();
                            turnId = ((_a = p.turn) === null || _a === void 0 ? void 0 : _a.id) || turnId;
                            if (input.readOnly)
                                emit({ type: 'tick', elapsedSec: 0, message: 'pm-ui-turn-started' });
                            return;
                        }
                        if (method === 'item/started' || method === 'item/completed') {
                            var item = p.item;
                            if (!item || typeof item.id !== 'string')
                                return;
                            if (item.type === 'agentMessage') {
                                var known = items.get(item.id);
                                items.set(item.id, known ? __assign(__assign({}, known), { phase: item.phase || known.phase }) : { phase: item.phase || 'final', text: '', emitted: false });
                                if (method === 'item/completed' && typeof item.text === 'string')
                                    textPiece(item.id, item.text, true);
                            }
                            else
                                tool(item, method === 'item/completed');
                            return;
                        }
                        if (method === 'item/agentMessage/delta' && typeof p.delta === 'string') {
                            textPiece(p.itemId, p.delta);
                            return;
                        }
                        if (method === 'item/reasoning/summaryTextDelta' && typeof p.delta === 'string') {
                            if (p.delta.trim())
                                touchActivity();
                            emit({ type: 'thinking', text: p.delta });
                            return;
                        }
                        if (method === 'item/reasoning/summaryPartAdded') {
                            emit({ type: 'thinking', text: '\n' });
                            return;
                        }
                        // Raw reasoning and command/MCP outputs never enter the user-visible event stream.
                        if (method === 'item/plan/delta' && typeof p.delta === 'string') {
                            emit({ type: 'agent_message', text: p.delta });
                            return;
                        }
                        if (method === 'thread/compacted') {
                            emit({ type: 'agent_message', text: 'Codex 已整理较早上下文。\n' });
                            return;
                        }
                        if (method === 'thread/tokenUsage/updated') {
                            var u = (_b = p.tokenUsage) === null || _b === void 0 ? void 0 : _b.last;
                            if (!u)
                                return;
                            var n = function (v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null; };
                            emit({ type: 'usage', usage: { input: n(u.inputTokens), output: n(u.outputTokens), total: n(u.totalTokens), cached: n(u.cachedInputTokens), reasoning: n(u.reasoningOutputTokens) }, model: input.model || 'Codex' });
                            return;
                        }
                        if (method === 'turn/completed') {
                            if (turnId && ((_c = p.turn) === null || _c === void 0 ? void 0 : _c.id) && p.turn.id !== turnId)
                                return;
                            if (((_d = p.turn) === null || _d === void 0 ? void 0 : _d.status) !== 'completed') {
                                fail(((_f = (_e = p.turn) === null || _e === void 0 ? void 0 : _e.error) === null || _f === void 0 ? void 0 : _f.message) || 'Codex 本轮未正常完成');
                                return;
                            }
                            var answer = __spreadArray([], items.values(), true).filter(function (item) { return item.phase !== 'commentary'; }).map(function (item) { return item.text; }).filter(Boolean).join('\n\n');
                            if (answer.trim())
                                emit({ type: 'artifact', content: answer, authoritative: true });
                            done = true;
                            emit({ type: 'end', mode: 'codex' });
                            return;
                        }
                        if (method === 'error' && p.willRetry !== true)
                            fail(((_g = p.error) === null || _g === void 0 ? void 0 : _g.message) || p.message || 'Codex 实时通道返回错误');
                    };
                    (_a = child.stdout) === null || _a === void 0 ? void 0 : _a.on('data', function (chunk) {
                        buffer += decoder.write(chunk);
                        if (buffer.length > 32 * 1024 * 1024) {
                            fail('Codex 实时事件超过大小限制');
                            return;
                        }
                        var index;
                        while ((index = buffer.indexOf('\n')) >= 0) {
                            var line = buffer.slice(0, index);
                            buffer = buffer.slice(index + 1);
                            var value = void 0;
                            try {
                                value = JSON.parse(line);
                            }
                            catch (_a) {
                                continue;
                            }
                            if (value.id !== undefined && !value.method) {
                                var call = pending.get(value.id);
                                if (call) {
                                    pending.delete(value.id);
                                    if (value.error)
                                        call.reject(new Error(value.error.message || 'Codex RPC 调用失败'));
                                    else
                                        call.resolve(value.result);
                                }
                                continue;
                            }
                            if (value.method && value.id !== undefined) {
                                if (/requestApproval$/.test(value.method))
                                    write({ id: value.id, result: value.method === 'item/permissions/requestApproval' ? { permissions: {}, scope: 'turn' } : { decision: 'decline' } });
                                else
                                    write({ id: value.id, error: { code: -32601, message: '当前宿主不支持此交互，请直接向用户提问；不能自动授予权限。' } });
                                emit({ type: 'agent_message', text: '智能体请求了额外交互或授权，本次未自动执行。\n' });
                                continue;
                            }
                            if (value.method)
                                notification(value.method, value.params || {});
                        }
                    });
                    (_b = child.stderr) === null || _b === void 0 ? void 0 : _b.on('data', function () { }); // Drain the pipe without exposing raw logs or credentials.
                    child.on('error', function () { return fail('Codex 实时通道启动失败，请检查 CLI 配置'); });
                    child.on('close', function () { if (!done)
                        fail('Codex 实时通道提前断开，未收到结束事件'); });
                    onAbort = function () { if (threadId && turnId)
                        write({ id: ++nextId, method: 'turn/interrupt', params: { threadId: threadId, turnId: turnId } }); fail('已取消生成'); child.kill('SIGTERM'); };
                    (_c = input.signal) === null || _c === void 0 ? void 0 : _c.addEventListener('abort', onAbort, { once: true });
                    timer = setTimeout(function () { fail('Codex 本页生成已达到总时限，草稿已保留'); child.kill('SIGTERM'); }, input.timeoutMs || 15 * 60 * 1000);
                    _j.label = 1;
                case 1:
                    _j.trys.push([1, 13, 18, 19]);
                    if (!((_d = input.signal) === null || _d === void 0 ? void 0 : _d.aborted)) return [3 /*break*/, 3];
                    onAbort();
                    return [4 /*yield*/, __await(void 0)];
                case 2: return [2 /*return*/, _j.sent()];
                case 3: return [4 /*yield*/, __await(request('initialize', { clientInfo: { name: 'pm_design', title: 'PM Design', version: '1.7.8' } }))];
                case 4:
                    _j.sent();
                    write({ method: 'initialized', params: {} });
                    emit({ type: 'connection', state: 'connected' });
                    if (input.readOnly) {
                        config.sandbox = "read-only";
                        config.approval = "never";
                    }
                    params = __assign(__assign(__assign(__assign({ cwd: input.conversation.workspace }, (input.model ? { model: input.model } : {})), (config.approval ? { approvalPolicy: config.approval } : {})), (config.sandbox ? { sandbox: config.sandbox } : {})), (input.conversation.sessionId ? { threadId: input.conversation.sessionId, excludeTurns: true } : { ephemeral: input.readOnly === true }));
                    return [4 /*yield*/, __await(request(input.conversation.sessionId ? 'thread/resume' : 'thread/start', params))];
                case 5:
                    thread = _j.sent();
                    threadId = (_e = thread.thread) === null || _e === void 0 ? void 0 : _e.id;
                    if (!threadId)
                        throw new Error('Codex 未返回原生会话标识');
                    emit({ type: 'session', sessionId: threadId });
                    return [4 /*yield*/, __await(request('turn/start', __assign(__assign(__assign({ threadId: threadId, input: __spreadArray([{ type: 'text', text: input.prompt }], (input.imagePaths || []).map(function (file) { return ({ type: 'localImage', path: file }); }), true) }, (input.model ? { model: input.model } : {})), { summary: 'concise' }), (input.reasoningMode ? { effort: input.reasoningMode === 'full' ? 'high' : 'low' } : {}))))];
                case 6:
                    turn = _j.sent();
                    turnId = ((_f = turn.turn) === null || _f === void 0 ? void 0 : _f.id) || turnId;
                    touchActivity();
                    _j.label = 7;
                case 7:
                    if (!(!done || queue.length)) return [3 /*break*/, 12];
                    if (!queue.length) return [3 /*break*/, 10];
                    return [4 /*yield*/, __await(queue.shift())];
                case 8: return [4 /*yield*/, _j.sent()];
                case 9:
                    _j.sent();
                    return [3 /*break*/, 7];
                case 10: return [4 /*yield*/, __await(new Promise(function (resolve) { return waiters.push(resolve); }))];
                case 11:
                    _j.sent();
                    return [3 /*break*/, 7];
                case 12: return [3 /*break*/, 19];
                case 13:
                    error_1 = _j.sent();
                    if (!done)
                        fail(error_1 instanceof Error ? error_1.message : String(error_1));
                    _j.label = 14;
                case 14:
                    if (!queue.length) return [3 /*break*/, 17];
                    return [4 /*yield*/, __await(queue.shift())];
                case 15: return [4 /*yield*/, _j.sent()];
                case 16:
                    _j.sent();
                    return [3 /*break*/, 14];
                case 17: return [3 /*break*/, 19];
                case 18:
                    clearTimeout(timer);
                    if (idleTimer)
                        clearTimeout(idleTimer);
                    (_g = input.signal) === null || _g === void 0 ? void 0 : _g.removeEventListener('abort', onAbort);
                    (_h = child.stdin) === null || _h === void 0 ? void 0 : _h.end();
                    // Do not hold UI completion behind CLI shutdown; allow persistence to finish in the background.
                    if (child.exitCode === null) {
                        cleanup_1 = setTimeout(function () { return child.kill('SIGTERM'); }, 2000);
                        cleanup_1.unref();
                        child.once('close', function () { return clearTimeout(cleanup_1); });
                    }
                    return [7 /*endfinally*/];
                case 19: return [2 /*return*/];
            }
        });
    });
}
