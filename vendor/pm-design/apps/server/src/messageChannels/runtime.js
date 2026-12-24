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
exports.stopChannel = stopChannel;
exports.startChannel = startChannel;
exports.restoreChannels = restoreChannels;
var members_js_1 = require("./members.js");
var documents_js_1 = require("./documents.js");
var hermesCloud_js_1 = require("../hermesCloud.js");
var config_js_1 = require("../config.js");
var adapters_js_1 = require("./adapters.js");
var store_js_1 = require("./store.js");
var running = new Map();
store_js_1.channelMemberEvents.on('changed', function (_a) {
    var _b;
    var channelId = _a.channelId, owner = _a.owner;
    for (var _i = 0, running_1 = running; _i < running_1.length; _i++) {
        var _c = running_1[_i], id = _c[0], w = _c[1];
        if ((!channelId || channelId === id) && w.activeOwner === owner)
            (_b = w.activeJob) === null || _b === void 0 ? void 0 : _b.abort();
    }
});
function stopChannel(id) { var item = running.get(id); if (item) {
    item.controller.abort();
    item.stop();
    running.delete(id);
} (0, store_js_1.status)(id, 'disconnected'); }
function receive(id, message) {
    return __awaiter(this, void 0, void 0, function () {
        var channel, worker, identity, ownTask, job, error_1, detail, job, queuedWorkspace, jobId;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    channel = (0, store_js_1.getChannel)(id), worker = running.get(id);
                    if (!(channel === null || channel === void 0 ? void 0 : channel.enabled) || !worker || worker.controller.signal.aborted)
                        return [2 /*return*/];
                    if (!((0, members_js_1.acceptMemberPair)(channel, message.sender, message.text, message.privateChat) || (0, store_js_1.acceptPair)(channel, message.sender, message.text, message.privateChat))) return [3 /*break*/, 2];
                    (0, store_js_1.channelDiagnostic)(id, '绑定成功');
                    return [4 /*yield*/, message.reply('已绑定 PM Design，可以发送需求操作指令。')];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
                case 2:
                    if (!/^绑定(?:\s|$)/.test(message.text.trim())) return [3 /*break*/, 4];
                    (0, store_js_1.channelDiagnostic)(id, message.privateChat ? '绑定码无效或已过期' : '绑定需要在机器人私聊中完成');
                    return [4 /*yield*/, message.reply(message.privateChat ? '绑定码无效或已过期，请在 PM Design 重新获取，并完整复制绑定指令。' : '请在机器人私聊中发送绑定指令。')];
                case 3:
                    _a.sent();
                    return [2 /*return*/];
                case 4:
                    identity = (0, members_js_1.memberIdentity)(channel, message.sender);
                    if (!identity)
                        return [2 /*return*/];
                    if (!(channel.platform === 'dingtalk' && !message.privateChat)) return [3 /*break*/, 6];
                    return [4 /*yield*/, message.reply('请在机器人私聊中操作 PM Design，保护个人数据。')];
                case 5:
                    _a.sent();
                    return [2 /*return*/];
                case 6:
                    if (!/^\/应用(?:联调)?$/.test(message.text.trim())) return [3 /*break*/, 8];
                    return [4 /*yield*/, message.reply('应用集成已移除，请通过消息渠道发送需求操作指令。')];
                case 7:
                    _a.sent();
                    return [2 /*return*/];
                case 8:
                    if (!(message.text.trim() === '/停止')) return [3 /*break*/, 10];
                    ownTask = worker.activeOwner === identity.owner ? worker.activeJob : undefined;
                    ownTask === null || ownTask === void 0 ? void 0 : ownTask.abort();
                    return [4 /*yield*/, message.reply(ownTask ? '已请求停止当前任务，请核对已完成的变更。' : '当前没有正在执行的任务。')];
                case 9:
                    _a.sent();
                    return [2 /*return*/];
                case 10:
                    if (!/^\/(?:导出|重发文件)$/.test(message.text.trim())) return [3 /*break*/, 18];
                    job = (0, store_js_1.channelDb)().prepare("SELECT COALESCE(d.content,j.output) AS output FROM message_channel_jobs j LEFT JOIN message_channel_documents d ON d.jobId=j.id WHERE j.channelId=? AND j.sender=? AND j.conversation=? AND j.owner=? AND j.status IN ('completed','delivery_failed') AND j.output<>'' ORDER BY j.createdAt DESC LIMIT 1").get(id, message.sender, message.conversation, identity.owner);
                    if (!(!job || !message.replyFile)) return [3 /*break*/, 12];
                    return [4 /*yield*/, message.reply('暂无可导出的内容。请先生成需求分析或 PRD。')];
                case 11:
                    _a.sent();
                    return [2 /*return*/];
                case 12:
                    _a.trys.push([12, 15, , 17]);
                    return [4 /*yield*/, message.replyFile((0, documents_js_1.markdownFile)(job.output))];
                case 13:
                    _a.sent();
                    return [4 /*yield*/, message.reply('Markdown 文件已发送。')];
                case 14:
                    _a.sent();
                    return [3 /*break*/, 17];
                case 15:
                    error_1 = _a.sent();
                    detail = (0, documents_js_1.attachmentError)(error_1);
                    (0, store_js_1.channelDiagnostic)(id, detail);
                    return [4 /*yield*/, message.reply(detail)];
                case 16:
                    _a.sent();
                    return [3 /*break*/, 17];
                case 17: return [2 /*return*/];
                case 18:
                    if (!(message.text.trim() === '/状态')) return [3 /*break*/, 20];
                    job = (0, store_js_1.channelDb)().prepare('SELECT status,input FROM message_channel_jobs WHERE channelId=? AND sender=? AND conversation=? AND owner=? ORDER BY createdAt DESC LIMIT 1').get(id, message.sender, message.conversation, identity.owner);
                    return [4 /*yield*/, message.reply(job ? "\u6700\u8FD1\u4EFB\u52A1\uFF1A".concat(job.input, "\n\u72B6\u6001\uFF1A").concat(job.status) : '暂无执行记录')];
                case 19:
                    _a.sent();
                    return [2 /*return*/];
                case 20:
                    if (!message.id || !message.conversation || message.text.length > 12000 || worker.pending >= 10)
                        return [2 /*return*/];
                    queuedWorkspace = (0, store_js_1.channelWorkspaceKey)(identity.headers);
                    jobId = (0, store_js_1.createJob)(channel, message.id, message.sender, message.conversation, message.text, identity);
                    if (!jobId)
                        return [2 /*return*/];
                    worker.pending++;
                    worker.queue = worker.queue.then(function () { return __awaiter(_this, void 0, void 0, function () {
                        var taskController, current, currentIdentity, secrets, deliveryFailed_1, deliver, response, result, document_1, output, done, _a, _b, _c, raw, event_1, e_1_1, result, body, error_2, detail, error_3, messageText, _d;
                        var _this = this;
                        var _e, e_1, _f, _g;
                        var _h, _j, _k, _l;
                        return __generator(this, function (_m) {
                            switch (_m.label) {
                                case 0:
                                    if (worker.controller.signal.aborted || ((_h = (0, store_js_1.channelDb)().prepare('SELECT status FROM message_channel_jobs WHERE id=?').get(jobId)) === null || _h === void 0 ? void 0 : _h.status) === 'cancelled') {
                                        (0, store_js_1.finishJob)(jobId, 'cancelled', '连接已断开，任务未执行');
                                        return [2 /*return*/];
                                    }
                                    (0, store_js_1.finishJob)(jobId, 'running', '');
                                    taskController = new AbortController();
                                    worker.activeJob = taskController;
                                    worker.activeOwner = identity.owner;
                                    _m.label = 1;
                                case 1:
                                    _m.trys.push([1, 27, 32, 33]);
                                    current = (0, store_js_1.getChannel)(id);
                                    currentIdentity = (0, members_js_1.memberIdentity)(current, message.sender);
                                    if (!current.enabled || !currentIdentity || currentIdentity.owner !== identity.owner || currentIdentity.key !== identity.key)
                                        throw new Error('账号绑定或工作空间已变更');
                                    secrets = { headers: currentIdentity.headers };
                                    if ((0, store_js_1.channelWorkspaceKey)(secrets.headers) !== queuedWorkspace)
                                        throw new Error('工作空间已切换，请在当前工作空间重新发送指令');
                                    deliveryFailed_1 = false;
                                    deliver = function (text_1) {
                                        var args_1 = [];
                                        for (var _i = 1; _i < arguments.length; _i++) {
                                            args_1[_i - 1] = arguments[_i];
                                        }
                                        return __awaiter(_this, __spreadArray([text_1], args_1, true), void 0, function (text, markdown) {
                                            var latest, bound, _a, _b;
                                            if (markdown === void 0) { markdown = false; }
                                            return __generator(this, function (_c) {
                                                switch (_c.label) {
                                                    case 0:
                                                        if (!text || worker.controller.signal.aborted || taskController.signal.aborted)
                                                            return [2 /*return*/];
                                                        latest = (0, store_js_1.getChannel)(id), bound = latest && (0, members_js_1.memberIdentity)(latest, message.sender);
                                                        if (!(latest === null || latest === void 0 ? void 0 : latest.enabled) || (bound === null || bound === void 0 ? void 0 : bound.owner) !== identity.owner || (bound === null || bound === void 0 ? void 0 : bound.key) !== identity.key)
                                                            throw Error('账号绑定已变更，停止回传');
                                                        _c.label = 1;
                                                    case 1:
                                                        _c.trys.push([1, 10, , 11]);
                                                        if (!(markdown && message.replyMarkdown)) return [3 /*break*/, 7];
                                                        _c.label = 2;
                                                    case 2:
                                                        _c.trys.push([2, 4, , 6]);
                                                        return [4 /*yield*/, message.replyMarkdown(text)];
                                                    case 3:
                                                        _c.sent();
                                                        return [3 /*break*/, 6];
                                                    case 4:
                                                        _a = _c.sent();
                                                        return [4 /*yield*/, message.reply(text)];
                                                    case 5:
                                                        _c.sent();
                                                        return [3 /*break*/, 6];
                                                    case 6: return [3 /*break*/, 9];
                                                    case 7: return [4 /*yield*/, message.reply(text)];
                                                    case 8:
                                                        _c.sent();
                                                        _c.label = 9;
                                                    case 9: return [3 /*break*/, 11];
                                                    case 10:
                                                        _b = _c.sent();
                                                        deliveryFailed_1 = true;
                                                        return [3 /*break*/, 11];
                                                    case 11: return [2 /*return*/];
                                                }
                                            });
                                        });
                                    };
                                    return [4 /*yield*/, deliver('收到，正在处理…')];
                                case 2:
                                    _m.sent();
                                    return [4 /*yield*/, fetch("http://127.0.0.1:".concat(config_js_1.PORT, "/api/message-channels/jobs/").concat(jobId, "/execute"), { method: 'POST', headers: __assign(__assign({}, secrets.headers), { 'Content-Type': 'application/json', Accept: 'text/event-stream' }), body: '{}', signal: AbortSignal.any([worker.controller.signal, taskController.signal, AbortSignal.timeout(1200000)]) })];
                                case 3:
                                    response = _m.sent();
                                    if (!!response.ok) return [3 /*break*/, 5];
                                    return [4 /*yield*/, response.json()];
                                case 4:
                                    result = _m.sent();
                                    throw new Error(response.status === 401 ? 'PM Design 登录已过期，请在消息渠道中重新连接' : result.error || '执行失败');
                                case 5:
                                    output = '', done = false;
                                    if (!(((_j = response.headers.get('content-type')) === null || _j === void 0 ? void 0 : _j.includes('text/event-stream')) && response.body)) return [3 /*break*/, 18];
                                    _m.label = 6;
                                case 6:
                                    _m.trys.push([6, 11, 12, 17]);
                                    _a = true, _b = __asyncValues((0, hermesCloud_js_1.readSse)(response.body));
                                    _m.label = 7;
                                case 7: return [4 /*yield*/, _b.next()];
                                case 8:
                                    if (!(_c = _m.sent(), _e = _c.done, !_e)) return [3 /*break*/, 10];
                                    _g = _c.value;
                                    _a = false;
                                    raw = _g;
                                    event_1 = JSON.parse(raw);
                                    if (event_1.type === 'document' && typeof event_1.content === 'string' && event_1.content.trim())
                                        document_1 = (0, documents_js_1.markdownFile)(event_1.content);
                                    if (event_1.type === 'error')
                                        throw new Error(event_1.message || '执行失败，已显示的内容可能不完整');
                                    if (event_1.type === 'done') {
                                        done = true;
                                        output = String(event_1.output || '任务执行结束');
                                    }
                                    _m.label = 9;
                                case 9:
                                    _a = true;
                                    return [3 /*break*/, 7];
                                case 10: return [3 /*break*/, 17];
                                case 11:
                                    e_1_1 = _m.sent();
                                    e_1 = { error: e_1_1 };
                                    return [3 /*break*/, 17];
                                case 12:
                                    _m.trys.push([12, , 15, 16]);
                                    if (!(!_a && !_e && (_f = _b.return))) return [3 /*break*/, 14];
                                    return [4 /*yield*/, _f.call(_b)];
                                case 13:
                                    _m.sent();
                                    _m.label = 14;
                                case 14: return [3 /*break*/, 16];
                                case 15:
                                    if (e_1) throw e_1.error;
                                    return [7 /*endfinally*/];
                                case 16: return [7 /*endfinally*/];
                                case 17:
                                    if (!done)
                                        throw new Error('回复连接中断，未收到完整正文，请在 PM Design 核对执行结果');
                                    return [3 /*break*/, 20];
                                case 18: return [4 /*yield*/, response.json()];
                                case 19:
                                    result = _m.sent();
                                    output = String(result.output || '任务执行结束');
                                    _m.label = 20;
                                case 20:
                                    (0, store_js_1.finishJob)(jobId, 'completed', output);
                                    body = (0, documents_js_1.singleMessageBody)(output, current.platform);
                                    return [4 /*yield*/, deliver(body.text, true)];
                                case 21:
                                    _m.sent();
                                    if (!document_1 && (body.shortened || /(?:\.md\b|markdown|md文件)/i.test(message.text) || /^#{1,6}\s+/m.test(output)))
                                        document_1 = (0, documents_js_1.markdownFile)(output);
                                    if (document_1)
                                        (0, store_js_1.channelDb)().prepare('INSERT OR REPLACE INTO message_channel_documents(jobId,content) VALUES(?,?)').run(jobId, document_1.content);
                                    if (!(document_1 && message.replyFile && !taskController.signal.aborted && !worker.controller.signal.aborted && ((_k = (0, members_js_1.memberIdentity)((0, store_js_1.getChannel)(id), message.sender)) === null || _k === void 0 ? void 0 : _k.key) === identity.key)) return [3 /*break*/, 26];
                                    _m.label = 22;
                                case 22:
                                    _m.trys.push([22, 24, , 26]);
                                    return [4 /*yield*/, message.replyFile(document_1)];
                                case 23:
                                    _m.sent();
                                    return [3 /*break*/, 26];
                                case 24:
                                    error_2 = _m.sent();
                                    deliveryFailed_1 = true;
                                    detail = (0, documents_js_1.attachmentError)(error_2);
                                    (0, store_js_1.channelDiagnostic)(id, detail);
                                    return [4 /*yield*/, deliver(detail)];
                                case 25:
                                    _m.sent();
                                    return [3 /*break*/, 26];
                                case 26:
                                    if (deliveryFailed_1) {
                                        (0, store_js_1.finishJob)(jobId, 'delivery_failed', output);
                                        (0, store_js_1.status)(id, 'error', '任务已执行，但部分消息回传失败，请在 PM Design 核对结果。');
                                    }
                                    return [3 /*break*/, 33];
                                case 27:
                                    error_3 = _m.sent();
                                    messageText = worker.controller.signal.aborted || taskController.signal.aborted ? '任务已中断，请在 PM Design 核对执行结果' : error_3 instanceof Error ? error_3.message : '执行失败';
                                    (0, store_js_1.finishJob)(jobId, 'failed', messageText);
                                    if (!(!worker.controller.signal.aborted && ((_l = (0, members_js_1.memberIdentity)((0, store_js_1.getChannel)(id), message.sender)) === null || _l === void 0 ? void 0 : _l.key) === identity.key)) return [3 /*break*/, 31];
                                    _m.label = 28;
                                case 28:
                                    _m.trys.push([28, 30, , 31]);
                                    return [4 /*yield*/, message.reply(messageText)];
                                case 29:
                                    _m.sent();
                                    return [3 /*break*/, 31];
                                case 30:
                                    _d = _m.sent();
                                    return [3 /*break*/, 31];
                                case 31: return [3 /*break*/, 33];
                                case 32:
                                    worker.activeJob = undefined;
                                    worker.activeOwner = undefined;
                                    return [7 /*endfinally*/];
                                case 33: return [2 /*return*/];
                            }
                        });
                    }); }).catch(function () { return (0, store_js_1.finishJob)(jobId, 'failed', '任务执行异常'); }).finally(function () { worker.pending--; });
                    return [2 /*return*/];
            }
        });
    });
}
function startChannel(id_1) {
    return __awaiter(this, arguments, void 0, function (id, adapter) {
        var channel, worker, stop_1, _a;
        if (adapter === void 0) { adapter = adapters_js_1.startAdapter; }
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    stopChannel(id);
                    channel = (0, store_js_1.getChannel)(id);
                    if (!(channel === null || channel === void 0 ? void 0 : channel.enabled))
                        return [2 /*return*/];
                    worker = { controller: new AbortController(), stop: function () { }, queue: Promise.resolve(), pending: 0 };
                    running.set(id, worker);
                    (0, store_js_1.status)(id, 'connecting');
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, adapter(channel, (0, store_js_1.unseal)(channel.secret), worker.controller.signal, function (message) { void receive(id, message).catch(function () { return (0, store_js_1.status)(id, 'error', '消息接收失败'); }); }, function (state, error) { if (!worker.controller.signal.aborted)
                            (0, store_js_1.status)(id, state, error); }, function (cursor) { return (0, store_js_1.channelDb)().prepare('UPDATE message_channels SET cursor=? WHERE id=?').run(cursor, id); })];
                case 2:
                    stop_1 = _b.sent();
                    worker.stop = stop_1;
                    if (worker.controller.signal.aborted)
                        stop_1();
                    return [3 /*break*/, 4];
                case 3:
                    _a = _b.sent();
                    if (!worker.controller.signal.aborted) {
                        (0, store_js_1.status)(id, 'error', '连接失败，请检查凭证、平台配置和网络');
                        running.delete(id);
                    }
                    return [3 /*break*/, 4];
                case 4: return [2 /*return*/];
            }
        });
    });
}
function restoreChannels() { (0, store_js_1.channelDb)().prepare("UPDATE message_channel_jobs SET status='interrupted',output='服务重启中断，请检查实际结果后再操作' WHERE status IN ('queued','running','executing')").run(); for (var _i = 0, _a = (0, store_js_1.listChannels)(); _i < _a.length; _i++) {
    var channel = _a[_i];
    if (channel.enabled)
        void startChannel(channel.id);
} }
