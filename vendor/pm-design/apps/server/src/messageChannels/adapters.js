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
Object.defineProperty(exports, "__esModule", { value: true });
exports.weixinBase = weixinBase;
exports.weixinRequest = weixinRequest;
exports.startAdapter = startAdapter;
var documents_js_1 = require("./documents.js");
var feishuMessage_js_1 = require("./feishuMessage.js");
var store_js_1 = require("./store.js");
var node_crypto_1 = require("node:crypto");
var promises_1 = require("node:timers/promises");
function weixinBase(value) {
    if (value === void 0) { value = 'https://ilinkai.weixin.qq.com'; }
    var url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !(url.hostname === 'ilinkai.weixin.qq.com' || url.hostname.endsWith('.weixin.qq.com')))
        throw new Error('微信返回了不支持的服务地址');
    return url.origin;
}
function weixinRequest(base, path, token, body, signal) {
    return __awaiter(this, void 0, void 0, function () { var response, data; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, fetch(weixinBase(base) + path, __assign({ method: body === undefined ? 'GET' : 'POST', redirect: 'error', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(40000)]) : AbortSignal.timeout(40000), headers: __assign(__assign({ 'Content-Type': 'application/json', 'iLink-App-Id': 'bot', 'iLink-App-ClientVersion': '132104' }, (body !== undefined ? { AuthorizationType: 'ilink_bot_token', 'X-WECHAT-UIN': Buffer.from(String((0, node_crypto_1.randomBytes)(4).readUInt32BE())).toString('base64') } : {})), (token ? { Authorization: "Bearer ".concat(token) } : {})) }, (body !== undefined ? { body: JSON.stringify(body) } : {})))];
            case 1:
                response = _a.sent();
                if (!response.ok)
                    throw new Error("\u5FAE\u4FE1\u8FDE\u63A5\u5931\u8D25\uFF08".concat(response.status, "\uFF09"));
                return [4 /*yield*/, response.json()];
            case 2:
                data = _a.sent();
                if (data.ret || data.errcode)
                    throw new Error(data.ret === -14 || data.errcode === -14 ? '微信登录已失效，请重新扫码' : '微信请求未成功');
                return [2 /*return*/, data];
        }
    }); });
}
var baseInfo = { channel_version: '2.4.8', bot_agent: 'PMDesign/1.6.5' };
function startAdapter(channel, secrets, signal, receive, onStatus, onCursor) {
    return __awaiter(this, void 0, void 0, function () {
        var _a, DWClient, TOPIC_ROBOT, client_1, stop_1, _b, timer_1, lark, config, api_1, client_2, dispatcher, stop_2, _c, timer_2, cursor;
        var _this = this;
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    if (!(channel.platform === 'dingtalk')) return [3 /*break*/, 7];
                    return [4 /*yield*/, Promise.resolve().then(function () { return require('dingtalk-stream'); })];
                case 1:
                    _a = _d.sent(), DWClient = _a.DWClient, TOPIC_ROBOT = _a.TOPIC_ROBOT;
                    if (signal.aborted)
                        return [2 /*return*/, function () { }];
                    client_1 = new DWClient({ clientId: channel.appId, clientSecret: secrets.appSecret, debug: false, keepAlive: true });
                    client_1.registerCallbackListener(TOPIC_ROBOT, function (event) { var _a; try {
                        var data_1 = JSON.parse(event.data);
                        if (data_1.msgtype === 'text' && data_1.msgId && data_1.senderStaffId) {
                            var webhook_1 = new URL(data_1.sessionWebhook);
                            if (webhook_1.protocol !== 'https:' || webhook_1.hostname !== 'oapi.dingtalk.com' || webhook_1.port || !webhook_1.pathname.startsWith('/robot/'))
                                throw new Error('回复地址无效');
                            receive({ id: data_1.msgId, sender: data_1.senderStaffId, conversation: data_1.conversationId, text: String(((_a = data_1.text) === null || _a === void 0 ? void 0 : _a.content) || '').trim(), privateChat: data_1.conversationType === '1', replyFile: function (file) { return (0, documents_js_1.dingFile)(file, channel.appId, secrets.appSecret, { sender: data_1.senderStaffId, conversation: data_1.conversationId, privateChat: data_1.conversationType === '1', robotCode: data_1.robotCode }, signal); }, replyMarkdown: function (text) { return __awaiter(_this, void 0, void 0, function () { var r, result; return __generator(this, function (_a) {
                                    switch (_a.label) {
                                        case 0: return [4 /*yield*/, fetch(webhook_1, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msgtype: 'markdown', markdown: { title: 'PM Design', text: text } }) })];
                                        case 1:
                                            r = _a.sent();
                                            return [4 /*yield*/, r.json()];
                                        case 2:
                                            result = _a.sent();
                                            if (!r.ok || result.errcode)
                                                throw new Error('钉钉排版回复失败');
                                            return [2 /*return*/];
                                    }
                                }); }); }, reply: function (text) { return __awaiter(_this, void 0, void 0, function () { var r, result; return __generator(this, function (_a) {
                                    switch (_a.label) {
                                        case 0: return [4 /*yield*/, fetch(webhook_1, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msgtype: 'text', text: { content: text } }) })];
                                        case 1:
                                            r = _a.sent();
                                            return [4 /*yield*/, r.json()];
                                        case 2:
                                            result = _a.sent();
                                            if (!r.ok || result.errcode)
                                                throw new Error('钉钉回复失败');
                                            return [2 /*return*/];
                                    }
                                }); }); } });
                        }
                        client_1.socketCallBackResponse(event.headers.messageId, { status: 'SUCCESS' });
                    }
                    catch (_b) {
                        onStatus('error', '钉钉消息处理失败');
                    } });
                    stop_1 = function () { return client_1.disconnect(); };
                    signal.addEventListener('abort', stop_1, { once: true });
                    _d.label = 2;
                case 2:
                    _d.trys.push([2, 5, , 6]);
                    return [4 /*yield*/, client_1.getEndpoint()];
                case 3:
                    _d.sent();
                    if (signal.aborted) {
                        stop_1();
                        return [2 /*return*/, stop_1];
                    }
                    return [4 /*yield*/, client_1.connect()];
                case 4:
                    _d.sent();
                    return [3 /*break*/, 6];
                case 5:
                    _b = _d.sent();
                    stop_1();
                    throw new Error('钉钉连接失败，请检查应用凭证和 Stream 配置');
                case 6:
                    if (signal.aborted) {
                        stop_1();
                        return [2 /*return*/, stop_1];
                    }
                    timer_1 = setInterval(function () { return onStatus(client_1.connected ? 'connected' : 'connecting'); }, 5000);
                    return [2 /*return*/, function () { clearInterval(timer_1); stop_1(); }];
                case 7:
                    if (!(channel.platform === 'feishu')) return [3 /*break*/, 13];
                    return [4 /*yield*/, Promise.resolve().then(function () { return require('@larksuiteoapi/node-sdk'); })];
                case 8:
                    lark = _d.sent();
                    if (signal.aborted)
                        return [2 /*return*/, function () { }];
                    (0, store_js_1.channelDiagnostic)(channel.id, '正在连接，尚未收到新的飞书消息事件');
                    config = { appId: channel.appId, appSecret: secrets.appSecret, loggerLevel: lark.LoggerLevel.fatal };
                    api_1 = new lark.Client(config), client_2 = new lark.WSClient(config);
                    dispatcher = new lark.EventDispatcher({}).register({ 'im.message.receive_v1': function (data) { return __awaiter(_this, void 0, void 0, function () {
                            var message, text, _i, _a, mention;
                            var _this = this;
                            var _b, _c, _d;
                            return __generator(this, function (_e) {
                                message = data.message;
                                (0, store_js_1.channelDiagnostic)(channel.id, '已收到飞书消息事件，类型：' + String((message === null || message === void 0 ? void 0 : message.message_type) || '未知'));
                                if (!((_c = (_b = data.sender) === null || _b === void 0 ? void 0 : _b.sender_id) === null || _c === void 0 ? void 0 : _c.open_id)) {
                                    (0, store_js_1.channelDiagnostic)(channel.id, '消息缺少发送人标识');
                                    return [2 /*return*/];
                                }
                                if (message.chat_type === 'group' && !((_d = message.mentions) === null || _d === void 0 ? void 0 : _d.length)) {
                                    (0, store_js_1.channelDiagnostic)(channel.id, '收到群聊消息；请在机器人私聊中绑定');
                                    return [2 /*return*/];
                                }
                                text = (0, feishuMessage_js_1.feishuMessageText)(message);
                                if (!text) {
                                    (0, store_js_1.channelDiagnostic)(channel.id, '暂不支持此消息格式，请发送纯文字绑定指令');
                                    return [2 /*return*/];
                                }
                                for (_i = 0, _a = message.mentions || []; _i < _a.length; _i++) {
                                    mention = _a[_i];
                                    text = text.replaceAll(mention.key, '');
                                }
                                receive({ id: message.message_id, sender: data.sender.sender_id.open_id, conversation: message.chat_id, text: text.trim(), privateChat: message.chat_type === 'p2p', replyMarkdown: function (text) { return __awaiter(_this, void 0, void 0, function () { var result; return __generator(this, function (_a) {
                                        switch (_a.label) {
                                            case 0: return [4 /*yield*/, api_1.im.message.reply({ path: { message_id: message.message_id }, data: { msg_type: 'post', content: JSON.stringify((0, documents_js_1.feishuPost)(text)) } })];
                                            case 1:
                                                result = _a.sent();
                                                if (result.code !== 0)
                                                    throw new Error('飞书排版回复失败');
                                                return [2 /*return*/];
                                        }
                                    }); }); }, replyFile: function (file) { return __awaiter(_this, void 0, void 0, function () { var uploaded, result; return __generator(this, function (_a) {
                                        switch (_a.label) {
                                            case 0: return [4 /*yield*/, api_1.im.file.create({ data: { file_type: 'stream', file_name: file.name, file: (0, documents_js_1.fileBytes)(file) } })];
                                            case 1:
                                                uploaded = _a.sent();
                                                if (!(uploaded === null || uploaded === void 0 ? void 0 : uploaded.file_key))
                                                    throw new Error('飞书文件上传失败，请检查文件权限');
                                                return [4 /*yield*/, api_1.im.message.reply({ path: { message_id: message.message_id }, data: { msg_type: 'file', content: JSON.stringify({ file_key: uploaded.file_key }) } })];
                                            case 2:
                                                result = _a.sent();
                                                if (result.code !== 0)
                                                    throw new Error('飞书文件发送失败');
                                                return [2 /*return*/];
                                        }
                                    }); }); }, reply: function (content) { return __awaiter(_this, void 0, void 0, function () { var result; return __generator(this, function (_a) {
                                        switch (_a.label) {
                                            case 0: return [4 /*yield*/, api_1.im.message.reply({ path: { message_id: message.message_id }, data: { msg_type: 'text', content: JSON.stringify({ text: content }) } })];
                                            case 1:
                                                result = _a.sent();
                                                if (result.code !== 0) {
                                                    (0, store_js_1.channelDiagnostic)(channel.id, "\u98DE\u4E66\u56DE\u590D\u5931\u8D25\uFF08".concat(result.code, "\uFF09\uFF0C\u8BF7\u68C0\u67E5\u673A\u5668\u4EBA\u53D1\u9001\u6D88\u606F\u6743\u9650"));
                                                    throw new Error('飞书回复失败');
                                                }
                                                return [2 /*return*/];
                                        }
                                    }); }); } });
                                return [2 /*return*/];
                            });
                        }); } });
                    stop_2 = function () { return client_2.close({ force: true }); };
                    signal.addEventListener('abort', stop_2, { once: true });
                    _d.label = 9;
                case 9:
                    _d.trys.push([9, 11, , 12]);
                    return [4 /*yield*/, client_2.start({ eventDispatcher: dispatcher })];
                case 10:
                    _d.sent();
                    return [3 /*break*/, 12];
                case 11:
                    _c = _d.sent();
                    stop_2();
                    throw new Error('飞书连接失败，请检查应用凭证及事件订阅');
                case 12:
                    if (signal.aborted) {
                        stop_2();
                        return [2 /*return*/, stop_2];
                    }
                    timer_2 = setInterval(function () { var state = client_2.getConnectionStatus().state; onStatus(state === 'connected' ? 'connected' : state === 'failed' ? 'error' : 'connecting', state === 'failed' ? '飞书连接失败，请检查应用凭证及事件订阅' : undefined); }, 5000);
                    return [2 /*return*/, function () { clearInterval(timer_2); stop_2(); }];
                case 13:
                    cursor = channel.cursor;
                    void (function () { return __awaiter(_this, void 0, void 0, function () {
                        var data, _loop_1, _i, _a, message, error_1;
                        var _this = this;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0:
                                    if (!!signal.aborted) return [3 /*break*/, 6];
                                    _b.label = 1;
                                case 1:
                                    _b.trys.push([1, 3, , 5]);
                                    return [4 /*yield*/, weixinRequest(secrets.baseUrl, '/ilink/bot/getupdates', secrets.botToken, { get_updates_buf: cursor, base_info: baseInfo }, signal)];
                                case 2:
                                    data = _b.sent();
                                    onStatus('connected');
                                    _loop_1 = function (message) {
                                        if (message.message_type !== 1 || !message.from_user_id || !message.message_id)
                                            return "continue";
                                        var text = (message.item_list || []).filter(function (item) { return item.type === 1; }).map(function (item) { var _a; return ((_a = item.text_item) === null || _a === void 0 ? void 0 : _a.text) || ''; }).join('\n');
                                        if (!text)
                                            return "continue";
                                        receive({ id: String(message.message_id), sender: message.from_user_id, conversation: message.from_user_id, text: text, privateChat: true, replyFile: function (file) { return __awaiter(_this, void 0, void 0, function () { var item; return __generator(this, function (_a) {
                                                switch (_a.label) {
                                                    case 0: return [4 /*yield*/, (0, documents_js_1.weixinFileItem)(file, message.from_user_id, function (path, body) { return weixinRequest(secrets.baseUrl, path, secrets.botToken, __assign(__assign({}, body), { base_info: baseInfo }), signal); }, signal)];
                                                    case 1:
                                                        item = _a.sent();
                                                        return [4 /*yield*/, weixinRequest(secrets.baseUrl, '/ilink/bot/sendmessage', secrets.botToken, { msg: { from_user_id: '', to_user_id: message.from_user_id, client_id: (0, node_crypto_1.randomUUID)(), message_type: 2, message_state: 2, context_token: message.context_token, item_list: [item] }, base_info: baseInfo }, signal)];
                                                    case 2:
                                                        _a.sent();
                                                        return [2 /*return*/];
                                                }
                                            }); }); }, reply: function (content) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                                                switch (_a.label) {
                                                    case 0: return [4 /*yield*/, weixinRequest(secrets.baseUrl, '/ilink/bot/sendmessage', secrets.botToken, { msg: { from_user_id: '', to_user_id: message.from_user_id, client_id: (0, node_crypto_1.randomUUID)(), message_type: 2, message_state: 2, context_token: message.context_token, item_list: [{ type: 1, text_item: { text: (0, documents_js_1.readableMarkdown)(content) } }] }, base_info: baseInfo }, signal)];
                                                    case 1:
                                                        _a.sent();
                                                        return [2 /*return*/];
                                                }
                                            }); }); } });
                                    };
                                    for (_i = 0, _a = data.msgs || []; _i < _a.length; _i++) {
                                        message = _a[_i];
                                        _loop_1(message);
                                    }
                                    if (data.get_updates_buf) {
                                        cursor = data.get_updates_buf;
                                        onCursor(cursor);
                                    }
                                    return [3 /*break*/, 5];
                                case 3:
                                    error_1 = _b.sent();
                                    if (signal.aborted)
                                        return [3 /*break*/, 6];
                                    onStatus('error', error_1 instanceof Error ? error_1.message : '微信连接失败');
                                    if (String(error_1).includes('登录已失效'))
                                        return [3 /*break*/, 6];
                                    return [4 /*yield*/, (0, promises_1.setTimeout)(5000, undefined, { signal: signal }).catch(function () { })];
                                case 4:
                                    _b.sent();
                                    return [3 /*break*/, 5];
                                case 5: return [3 /*break*/, 0];
                                case 6: return [2 /*return*/];
                            }
                        });
                    }); })();
                    return [2 /*return*/, function () { }];
            }
        });
    });
}
