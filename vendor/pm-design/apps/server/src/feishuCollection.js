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
exports.feishuCollectionScopes = void 0;
exports.feishuCliDirectory = feishuCliDirectory;
exports.feishuCollectionStatus = feishuCollectionStatus;
exports.startFeishuCollectionAuth = startFeishuCollectionAuth;
exports.disconnectFeishuCollection = disconnectFeishuCollection;
exports.normalizeFeishuCliMessages = normalizeFeishuCliMessages;
exports.feishuCliTime = feishuCliTime;
exports.fetchFeishuCollectionMessages = fetchFeishuCollectionMessages;
exports.downloadFeishuCollectionImage = downloadFeishuCollectionImage;
exports.enrichFeishuReactions = enrichFeishuReactions;
exports.fetchFeishuConversationContext = fetchFeishuConversationContext;
var node_child_process_1 = require("node:child_process");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var localPath_js_1 = require("./agents/localPath.js");
var store_js_1 = require("./messageChannels/store.js");
exports.feishuCollectionScopes = ['offline_access', 'contact:user.base:readonly', 'search:message', 'im:message:readonly', 'im:message.p2p_msg:get_as_user', 'im:message.group_msg:get_as_user', 'im:chat:read', 'im:message.reactions:read'];
var jobs = new Map();
function credentials(user) { var channel = (0, store_js_1.listChannels)(user).find(function (c) { return c.platform === 'feishu'; }); if (!channel)
    throw Error('请先在消息渠道配置飞书应用'); var secret = (0, store_js_1.unseal)(channel.secret).appSecret; if (!secret)
    throw Error('飞书应用缺少 App Secret'); return { appId: channel.appId, secret: secret }; }
function feishuCliDirectory(user, appId) { var dir = node_path_1.default.join(config_js_1.DATA_DIR, 'requirement-collection', 'feishu-cli', (0, node_crypto_1.createHash)('sha256').update(user + '\0' + appId).digest('hex')); node_fs_1.default.mkdirSync(dir, { recursive: true, mode: 448 }); return dir; }
function workspace(user, appId) { var dir = feishuCliDirectory(user, appId) + '-workspace'; node_fs_1.default.mkdirSync(dir, { recursive: true, mode: 448 }); return dir; }
function binary() { if (process.env.PM_DESIGN_LARK_CLI_BIN)
    return process.env.PM_DESIGN_LARK_CLI_BIN; var file = node_path_1.default.join(node_os_1.default.homedir(), '.local/share/pm-design/feishu-cli/node_modules/.bin/lark-cli'); return node_fs_1.default.existsSync(file) ? file : process.platform === 'win32' ? 'lark-cli.cmd' : 'lark-cli'; }
function cli(user_1, args_1, input_1) {
    return __awaiter(this, arguments, void 0, function (user, args, input, timeout) {
        var c, dir, env, _i, _a, k;
        if (timeout === void 0) { timeout = 120000; }
        return __generator(this, function (_b) {
            c = credentials(user), dir = feishuCliDirectory(user, c.appId), env = (0, localPath_js_1.getLocalAgentEnv)();
            for (_i = 0, _a = Object.keys(env); _i < _a.length; _i++) {
                k = _a[_i];
                if (k.startsWith('LARKSUITE_CLI_'))
                    delete env[k];
            }
            delete env.OPENCLAW_HOME;
            delete env.HERMES_HOME;
            Object.assign(env, { LARKSUITE_CLI_CONFIG_DIR: dir, LARKSUITE_CLI_NO_UPDATE_NOTIFIER: '1', LARKSUITE_CLI_NO_SKILLS_NOTIFIER: '1' });
            return [2 /*return*/, new Promise(function (resolve, reject) {
                    var child = (0, node_child_process_1.spawn)(binary(), args, { cwd: workspace(user, c.appId), env: env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, shell: process.platform === 'win32' && binary().endsWith('.cmd') });
                    var out = '', err = '', done = false;
                    var finish = function (error, value) { if (done)
                        return; done = true; clearTimeout(timer); error ? reject(error) : resolve(value); };
                    var timer = setTimeout(function () { child.kill(); finish(Error('飞书 CLI 执行超时，请重新连接或稍后重试')); }, timeout);
                    child.stdin.on('error', function () { });
                    child.stdout.on('data', function (b) { out += b.toString(); if (out.length > 32 * 1024 * 1024) {
                        child.kill();
                        finish(Error('飞书 CLI 返回过大，本次未推进采集进度'));
                    } });
                    child.stderr.on('data', function (b) { err = (err + b.toString()).slice(-10000); });
                    child.on('error', function () { return finish(Error('未找到可运行的飞书官方 CLI，请安装 @larksuite/cli 或配置 PM_DESIGN_LARK_CLI_BIN')); });
                    child.on('close', function (code) { var _a, _b; var value; try {
                        value = JSON.parse(out || err);
                    }
                    catch (_c) { } if (code !== 0 || (value === null || value === void 0 ? void 0 : value.ok) === false)
                        return finish(Error('飞书 CLI ' + args.slice(0, 2).join(' ') + ' 执行失败（' + String(((_a = value === null || value === void 0 ? void 0 : value.error) === null || _a === void 0 ? void 0 : _a.subtype) || code) + '）：' + String(((_b = value === null || value === void 0 ? void 0 : value.error) === null || _b === void 0 ? void 0 : _b.message) || '请检查个人授权、权限或配置').replaceAll(c.secret, '[已隐藏]').slice(0, 300) + '；本次未推进采集进度')); finish(undefined, (value === null || value === void 0 ? void 0 : value.ok) === true ? value.data : value); });
                    child.stdin.end(input);
                })];
        });
    });
}
function feishuCollectionStatus(user) {
    return __awaiter(this, void 0, void 0, function () {
        var configured, value, u, connected, e_1;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    configured = false;
                    try {
                        credentials(user);
                        configured = true;
                    }
                    catch (_c) { }
                    if (!configured)
                        return [2 /*return*/, { configured: false, connected: false, profile: '', name: '', login: jobs.get(user) || { busy: false, error: '' }, transport: 'cli' }];
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, cli(user, ['auth', 'status', '--json'])];
                case 2:
                    value = _b.sent(), u = (_a = value === null || value === void 0 ? void 0 : value.identities) === null || _a === void 0 ? void 0 : _a.user;
                    connected = !!(u === null || u === void 0 ? void 0 : u.openId) && u.available === true;
                    return [2 /*return*/, { configured: true, connected: connected, profile: connected ? 'feishu:' + u.openId : '', name: (u === null || u === void 0 ? void 0 : u.userName) || '', login: jobs.get(user) || { busy: false, error: '' }, transport: 'cli' }];
                case 3:
                    e_1 = _b.sent();
                    return [2 /*return*/, { configured: true, connected: false, profile: '', name: '', login: jobs.get(user) || { busy: false, error: /not_configured|not_authenticated/.test(e_1.message) ? '' : e_1.message }, transport: 'cli' }];
                case 4: return [2 /*return*/];
            }
        });
    });
}
function startFeishuCollectionAuth(user, onConnected) {
    return __awaiter(this, void 0, void 0, function () {
        var c, value, url, device, parsed, dir, qrCode;
        var _this = this;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if ((_a = jobs.get(user)) === null || _a === void 0 ? void 0 : _a.busy)
                        throw Error('飞书授权正在进行，请完成当前授权');
                    c = credentials(user);
                    return [4 /*yield*/, cli(user, ['config', 'init', '--app-id', c.appId, '--app-secret-stdin', '--brand', 'feishu'], c.secret + '\n')];
                case 1:
                    _b.sent();
                    return [4 /*yield*/, cli(user, ['auth', 'login', '--scope', exports.feishuCollectionScopes.join(' '), '--no-wait', '--json'])];
                case 2:
                    value = _b.sent();
                    url = value === null || value === void 0 ? void 0 : value.verification_url, device = value === null || value === void 0 ? void 0 : value.device_code;
                    if (typeof url !== 'string' || typeof device !== 'string')
                        throw Error('飞书 CLI 未返回设备授权链接');
                    parsed = new URL(url);
                    if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.feishu.cn'))
                        throw Error('CLI 返回的授权地址不是飞书官方域名');
                    return [4 /*yield*/, cli(user, ['auth', 'qrcode', url, '--output', 'authorization.png'])];
                case 3:
                    _b.sent();
                    dir = workspace(user, c.appId), qrCode = 'data:image/png;base64,' + node_fs_1.default.readFileSync(node_path_1.default.join(dir, 'authorization.png')).toString('base64');
                    jobs.set(user, { busy: true, error: '' });
                    void cli(user, ['auth', 'login', '--device-code', device, '--json'], undefined, Math.min(Number(value.expires_in || 600) * 1000 + 30000, 930000)).then(function () { return __awaiter(_this, void 0, void 0, function () { var state; return __generator(this, function (_a) {
                        switch (_a.label) {
                            case 0: return [4 /*yield*/, feishuCollectionStatus(user)];
                            case 1:
                                state = _a.sent();
                                if (!state.connected)
                                    throw Error('CLI 未返回已授权的个人身份');
                                jobs.set(user, { busy: false, error: '' });
                                onConnected(state.profile);
                                return [2 /*return*/];
                        }
                    }); }); }).catch(function (e) { return jobs.set(user, { busy: false, error: e.message }); });
                    return [2 /*return*/, { url: url, qrCode: qrCode, transport: 'cli' }];
            }
        });
    });
}
function disconnectFeishuCollection(user) {
    return __awaiter(this, void 0, void 0, function () { var _a; return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                if ((_a = jobs.get(user)) === null || _a === void 0 ? void 0 : _a.busy)
                    throw Error('飞书授权尚未结束，请稍后断开');
                return [4 /*yield*/, cli(user, ['auth', 'logout', '--json'])];
            case 1:
                _b.sent();
                jobs.delete(user);
                return [2 /*return*/];
        }
    }); });
}
function normalizeFeishuCliMessages(data, mentions) {
    if (!Array.isArray(data === null || data === void 0 ? void 0 : data.messages) || data.message_ids)
        throw Error('飞书 CLI 未完整返回消息详情，本次未推进采集进度');
    return data.messages.filter(function (m) { return !m.deleted && typeof m.content === 'string' && m.content.trim(); }).map(function (m) { var _a, _b; var sender = m.sender || {}, senderId = sender.id || sender.open_id || '', stamp = String(m.create_time || ''), ms = /^\d+$/.test(stamp) ? Number(stamp) * (stamp.length < 12 ? 1000 : 1) : Date.parse(stamp); if (!m.message_id || !m.chat_id || !senderId || !Number.isFinite(ms))
        throw Error('飞书 CLI 消息缺少身份或时间，本次未推进采集进度'); return { messageId: m.message_id, conversationId: m.chat_id, conversationName: m.chat_name || ((_a = m.chat_partner) === null || _a === void 0 ? void 0 : _a.name) || m.chat_id, senderId: senderId, sender: sender.name || sender.sender_name || senderId, text: m.content.slice(0, 20000), sentAt: new Date(ms).toISOString(), kind: m.chat_type === 'p2p' ? 'private' : mentions ? 'group' : 'unknown', mentioned: mentions, replyTo: m.reply_to || m.parent_id || '', reactionError: m.reactions_error ? '飞书图标回应读取失败，请检查个人授权及表情回应读取权限' : undefined, reactions: (((_b = m.reactions) === null || _b === void 0 ? void 0 : _b.details) || []).map(function (r) { var _a; return ({ emoji: String(r.emoji_type || ''), senderId: String(((_a = r.operator) === null || _a === void 0 ? void 0 : _a.operator_id) || ''), sender: '', identity: 'verified' }); }) }; });
}
function feishuCliTime(value) { var n = Date.parse(value); if (!Number.isFinite(n))
    throw Error('飞书采集时间无效'); return new Date(n).toISOString().replace(/\.\d{3}Z$/, '+00:00'); }
function fetchFeishuCollectionMessages(user, profile, start, end, mentions) {
    return __awaiter(this, void 0, void 0, function () { var seen, messages, cursor, args, value; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, feishuCollectionStatus(user)];
            case 1:
                if ((_a.sent()).profile !== profile)
                    throw Error('飞书个人账号未连接或已切换');
                seen = new Set(), messages = [];
                cursor = '';
                _a.label = 2;
            case 2:
                args = __spreadArray(__spreadArray(['im', '+messages-search', '--as', 'user', '--query', '', '--start', feishuCliTime(start), '--end', feishuCliTime(end), '--page-size', '50', '--format', 'json'], (mentions ? ['--is-at-me'] : ['--chat-type', 'p2p']), true), (cursor ? ['--page-token', cursor] : []), true);
                return [4 /*yield*/, cli(user, args)];
            case 3:
                value = _a.sent();
                messages.push.apply(messages, normalizeFeishuCliMessages(value, mentions));
                if (!value.has_more)
                    return [3 /*break*/, 5];
                cursor = value.page_token;
                if (!cursor || seen.has(cursor) || seen.size >= 500)
                    throw Error('飞书 CLI 分页未完整结束，本次未推进采集进度');
                seen.add(cursor);
                _a.label = 4;
            case 4:
                if (cursor) return [3 /*break*/, 2];
                _a.label = 5;
            case 5: return [2 /*return*/, __spreadArray([], new Map(messages.map(function (m) { return [m.messageId, m]; })).values(), true)];
        }
    }); });
}
function downloadFeishuCollectionImage(user, profile, message, key) {
    return __awaiter(this, void 0, void 0, function () { var c, name, output; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, feishuCollectionStatus(user)];
            case 1:
                if ((_a.sent()).profile !== profile)
                    throw Error('请重新连接该飞书账号');
                c = credentials(user), name = 'image-' + (0, node_crypto_1.createHash)('sha256').update(message.messageId + key).digest('hex');
                output = node_path_1.default.join(workspace(user, c.appId), name);
                _a.label = 2;
            case 2:
                _a.trys.push([2, , 4, 5]);
                return [4 /*yield*/, cli(user, ['im', '+messages-resources-download', '--as', 'user', '--message-id', message.messageId, '--file-key', key, '--type', 'image', '--output', name, '--format', 'json'])];
            case 3:
                _a.sent();
                if (node_fs_1.default.statSync(output).size > 8 * 1024 * 1024)
                    throw Error('图片超过8MB');
                return [2 /*return*/, node_fs_1.default.readFileSync(output)];
            case 4:
                node_fs_1.default.rmSync(output, { force: true });
                return [7 /*endfinally*/];
            case 5: return [2 /*return*/];
        }
    }); });
}
function enrichFeishuReactions(user, profile, messages) {
    return __awaiter(this, void 0, void 0, function () { var reactions, _loop_1, i; var _a; return __generator(this, function (_b) {
        switch (_b.label) {
            case 0: return [4 /*yield*/, feishuCollectionStatus(user)];
            case 1:
                if ((_b.sent()).profile !== profile)
                    throw Error('飞书个人账号未连接');
                reactions = new Map();
                _loop_1 = function (i) {
                    var value, _i, _c, m;
                    return __generator(this, function (_d) {
                        switch (_d.label) {
                            case 0: return [4 /*yield*/, cli(user, ['im', '+messages-mget', '--as', 'user', '--message-ids', messages.slice(i, i + 50).map(function (m) { return m.messageId; }).join(','), '--format', 'json'])];
                            case 1:
                                value = _d.sent();
                                if (!Array.isArray(value === null || value === void 0 ? void 0 : value.messages) || value.messages.some(function (m) { return m.reactions_error; }))
                                    throw Error('飞书图标回应读取失败，请重新授权飞书并开通 im:message.reactions:read');
                                if (messages.slice(i, i + 50).some(function (m) { return !value.messages.some(function (n) { return n.message_id === m.messageId; }); }))
                                    throw Error('飞书图标回应返回不完整');
                                for (_i = 0, _c = value.messages; _i < _c.length; _i++) {
                                    m = _c[_i];
                                    reactions.set(m.message_id, (((_a = m.reactions) === null || _a === void 0 ? void 0 : _a.details) || []).map(function (r) { var _a, _b; return ({ emoji: String(r.emoji_type || ''), senderId: String(((_a = r.operator) === null || _a === void 0 ? void 0 : _a.operator_id) || ''), sender: '', identity: 'verified', own: ((_b = r.operator) === null || _b === void 0 ? void 0 : _b.operator_id) === profile.split(':')[1] }); }));
                                }
                                return [2 /*return*/];
                        }
                    });
                };
                i = 0;
                _b.label = 2;
            case 2:
                if (!(i < messages.length)) return [3 /*break*/, 5];
                return [5 /*yield**/, _loop_1(i)];
            case 3:
                _b.sent();
                _b.label = 4;
            case 4:
                i += 50;
                return [3 /*break*/, 2];
            case 5: return [2 /*return*/, messages.map(function (m) { return (__assign(__assign({}, m), { reactions: reactions.get(m.messageId) || [] })); })];
        }
    }); });
}
function fetchFeishuConversationContext(user, profile, message, direction, time) {
    return __awaiter(this, void 0, void 0, function () { var value, messages, ordered; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, feishuCollectionStatus(user)];
            case 1:
                if ((_a.sent()).profile !== profile)
                    throw Error('请先连接原消息对应的飞书账号');
                return [4 /*yield*/, cli(user, ['im', '+chat-messages-list', '--as', 'user', '--chat-id', message.conversationId, '--order', direction === 'older' ? 'desc' : 'asc', direction === 'older' ? '--end' : '--start', feishuCliTime(time), '--page-size', '30', '--format', 'json'])];
            case 2:
                value = _a.sent();
                if (!Array.isArray(value === null || value === void 0 ? void 0 : value.messages))
                    throw Error('飞书聊天上下文返回不完整');
                messages = normalizeFeishuCliMessages(__assign(__assign({}, value), { messages: value.messages.map(function (m) { return (__assign(__assign({}, m), { chat_id: m.chat_id || message.conversationId, chat_name: m.chat_name || message.conversationName, chat_type: m.chat_type || (message.kind === 'private' ? 'p2p' : 'group') })); }) }), false).map(function (m) { return (__assign(__assign({}, m), { kind: message.kind, mentioned: false })); });
                if (messages.some(function (m) { return m.conversationId !== message.conversationId; }))
                    throw Error('上下文不属于原会话');
                ordered = __spreadArray([], messages, true).sort(function (a, b) { return a.sentAt.localeCompare(b.sentAt); });
                return [2 /*return*/, { messages: messages, hasMore: value.has_more === true, cursor: ordered.length ? String(Date.parse(direction === 'older' ? ordered[0].sentAt : ordered.at(-1).sentAt)) : undefined }];
        }
    }); });
}
