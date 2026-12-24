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
exports.collectionEnvironment = collectionEnvironment;
exports.dwsAvailable = dwsAvailable;
exports.collectionProfiles = collectionProfiles;
exports.loginState = loginState;
exports.startCollectionLogin = startCollectionLogin;
exports.normalizeDwsMessages = normalizeDwsMessages;
exports.parseDwsIdentity = parseDwsIdentity;
exports.fetchCollectionMessages = fetchCollectionMessages;
exports.logoutCollection = logoutCollection;
exports.normalizeConversationContext = normalizeConversationContext;
exports.fetchConversationContext = fetchConversationContext;
exports.normalizeDwsReactions = normalizeDwsReactions;
exports.enrichDwsReactions = enrichDwsReactions;
exports.downloadDwsCollectionImage = downloadDwsCollectionImage;
var node_child_process_1 = require("node:child_process");
var node_util_1 = require("node:util");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var localPath_js_1 = require("./agents/localPath.js");
var exec = (0, node_util_1.promisify)(node_child_process_1.execFile);
function command() {
    if (process.env.PM_DESIGN_DWS_BIN)
        return process.env.PM_DESIGN_DWS_BIN;
    if (process.platform === 'win32') {
        var dirs = ((0, localPath_js_1.getLocalAgentEnv)().PATH || '').split(node_path_1.default.delimiter), roots = __spreadArray(__spreadArray([], dirs, true), (process.env.APPDATA ? [node_path_1.default.join(process.env.APPDATA, 'npm')] : []), true);
        for (var _i = 0, roots_1 = roots; _i < roots_1.length; _i++) {
            var dir = roots_1[_i];
            for (var _a = 0, _b = [node_path_1.default.join(dir, 'dws.exe'), node_path_1.default.join(dir, 'node_modules', 'dingtalk-workspace-cli', 'vendor', 'dws.exe')]; _a < _b.length; _a++) {
                var p = _b[_a];
                if (node_fs_1.default.existsSync(p) && node_fs_1.default.statSync(p).isFile())
                    return p;
            }
        }
        return 'dws.exe';
    }
    return 'dws';
}
function collectionEnvironment(userId, root) {
    if (root === void 0) { root = node_path_1.default.join(config_js_1.DATA_DIR, 'requirement-collection'); }
    var dir = node_path_1.default.join(root, (0, node_crypto_1.createHash)('sha256').update(userId).digest('hex'));
    node_fs_1.default.mkdirSync(dir, { recursive: true, mode: 448 });
    return (0, localPath_js_1.getLocalAgentEnv)({ DWS_CONFIG_DIR: node_path_1.default.join(dir, 'config'), DWS_KEYCHAIN_DIR: node_path_1.default.join(dir, 'credentials'), DWS_NO_UPDATE_CHECK: '1' });
}
function run(user_1, args_1) {
    return __awaiter(this, arguments, void 0, function (user, args, json) {
        var stdout, e_1;
        if (json === void 0) { json = true; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, exec(command(), args, { env: collectionEnvironment(user), timeout: 120000, maxBuffer: 16 * 1024 * 1024, windowsHide: true })];
                case 1:
                    stdout = (_a.sent()).stdout;
                    return [2 /*return*/, json ? JSON.parse(stdout) : stdout.trim()];
                case 2:
                    e_1 = _a.sent();
                    if (e_1.code === 'ENOENT')
                        throw Error('未检测到钉钉 CLI，请先安装 dws 或配置 PM_DESIGN_DWS_BIN');
                    throw Error('钉钉 CLI 执行失败，请检查组织 CLI 访问权限、账号授权及版本；未推进采集进度');
                case 3: return [2 /*return*/];
            }
        });
    });
}
function dwsAvailable(user) {
    return __awaiter(this, void 0, void 0, function () {
        var _a, e_2;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    _c.trys.push([0, 2, , 3]);
                    _b = { available: true };
                    _a = String;
                    return [4 /*yield*/, run(user, ['version'], false)];
                case 1: return [2 /*return*/, (_b.version = _a.apply(void 0, [_c.sent()]).slice(0, 120), _b)];
                case 2:
                    e_2 = _c.sent();
                    return [2 /*return*/, { available: false, version: '', error: e_2.message }];
                case 3: return [2 /*return*/];
            }
        });
    });
}
function collectionProfiles(user) {
    return __awaiter(this, void 0, void 0, function () { var data; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, run(user, ['profile', 'list', '--format', 'json'])];
            case 1:
                data = _a.sent();
                if (data.success === false || !Array.isArray(data.profiles))
                    throw Error('当前 CLI 账号列表格式不兼容，请升级 dws');
                return [2 /*return*/, data.profiles.map(function (p) { return ({ profile: String(p.profile || ''), corpName: String(p.corpName || ''), userName: String(p.userName || ''), userId: String(p.userId || ''), status: String(p.status || '') }); }).filter(function (p) { return /^[^:\s]+:[^:\s]+$/.test(p.profile); })];
        }
    }); });
}
var logins = new Map();
function loginState(user) { return logins.get(user) || { busy: false, error: '' }; }
function startCollectionLogin(user, onSuccess) {
    return __awaiter(this, void 0, void 0, function () {
        var available, child, timer, finished, finish;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (loginState(user).busy)
                        return [2 /*return*/];
                    return [4 /*yield*/, dwsAvailable(user)];
                case 1:
                    available = _a.sent();
                    if (!available.available)
                        throw Error(available.error);
                    logins.set(user, { busy: true, error: '' });
                    child = (0, node_child_process_1.spawn)(command(), ['auth', 'login'], { env: collectionEnvironment(user), stdio: 'ignore', windowsHide: true });
                    timer = setTimeout(function () { return child.kill(); }, 300000);
                    timer.unref();
                    finished = false;
                    finish = function (ok) { if (finished)
                        return; finished = true; clearTimeout(timer); logins.set(user, { busy: false, error: ok ? '' : '授权未完成，请重新连接；企业未开通时需管理员批准' }); if (ok)
                        onSuccess(); };
                    child.once('error', function () { return finish(false); });
                    child.once('exit', function (code) { return finish(code === 0); });
                    return [2 /*return*/];
            }
        });
    });
}
function plain(value) { if (typeof value === 'string') {
    try {
        var parsed = JSON.parse(value);
        return plain(parsed);
    }
    catch (_a) {
        return value;
    }
} if (value && typeof value === 'object')
    return String(value.text || value.content || ''); return ''; }
function normalizeDwsMessages(raw, mentioned) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
    if (mentioned === void 0) { mentioned = false; }
    if ((raw === null || raw === void 0 ? void 0 : raw.success) === false || (raw === null || raw === void 0 ? void 0 : raw.status) === 'partial_failure' || (raw === null || raw === void 0 ? void 0 : raw.complete) === false || ((_a = raw === null || raw === void 0 ? void 0 : raw.data) === null || _a === void 0 ? void 0 : _a.complete) === false)
        throw Error('消息采集未完整完成，未推进采集进度');
    var payload = (_b = raw === null || raw === void 0 ? void 0 : raw.data) !== null && _b !== void 0 ? _b : raw, result = (_c = payload === null || payload === void 0 ? void 0 : payload.result) !== null && _c !== void 0 ? _c : payload;
    if ((result === null || result === void 0 ? void 0 : result.hasMore) !== undefined && result.hasMore !== false || (result === null || result === void 0 ? void 0 : result.complete) === false)
        throw Error('消息分页尚未完成，未推进采集进度');
    if (!Array.isArray(result === null || result === void 0 ? void 0 : result.conversationMessagesList))
        throw Error('消息返回结构不兼容，请升级 dws；未推进采集进度');
    var rows = [];
    for (var _i = 0, _o = result.conversationMessagesList; _i < _o.length; _i++) {
        var group = _o[_i];
        if (!Array.isArray(group.messages))
            throw Error('会话消息格式无效');
        for (var _p = 0, _q = group.messages; _p < _q.length; _p++) {
            var m = _q[_p];
            var messageId = String(m.messageId || m.openMessageId || m.id || ''), conversationId = String(m.conversationId || group.openConversationId || group.conversationId || '');
            var text = plain((_d = m.text) !== null && _d !== void 0 ? _d : m.content);
            if (!text)
                continue;
            var time = (_g = (_f = (_e = m.sendTime) !== null && _e !== void 0 ? _e : m.createTime) !== null && _f !== void 0 ? _f : m.timestamp) !== null && _g !== void 0 ? _g : m.sentAt;
            var numeric = Number(time);
            if (time !== '' && Number.isFinite(numeric) && numeric > 0)
                time = new Date(numeric < 100000000000 ? numeric * 1000 : numeric).toISOString();
            else if (typeof time === 'string' && /^\d{4}-\d\d-\d\d \d\d:\d\d/.test(time))
                time = time.replace(' ', 'T') + '+08:00';
            if (!messageId || !conversationId || !Number.isFinite(Date.parse(time)))
                throw Error('消息缺少稳定标识或时间，未推进采集进度');
            var single = (_h = m.singleChat) !== null && _h !== void 0 ? _h : group.singleChat;
            var type = typeof single === 'boolean' ? (single ? 'private' : 'group') : String((_k = (_j = m.conversationType) !== null && _j !== void 0 ? _j : group.conversationType) !== null && _k !== void 0 ? _k : '').toLowerCase();
            rows.push({ messageId: messageId, conversationId: conversationId, conversationName: String(group.title || group.name || conversationId), senderId: String(m.senderUserId || m.senderId || ''), sender: String(m.senderName || m.sender || '未知发送人'), text: text.slice(0, 20000), sentAt: new Date(time).toISOString(), kind: ['1', 'single', 'private', 'singlechat', 'dm'].includes(type) ? 'private' : ['2', 'group', 'groupchat'].includes(type) || mentioned ? 'group' : 'unknown', mentioned: mentioned, replyTo: String(m.replyToMessageId || m.replyTo || ((_l = m.quotedMessage) === null || _l === void 0 ? void 0 : _l.openMessageId) || ((_m = m.quotedMessage) === null || _m === void 0 ? void 0 : _m.messageId) || '') });
        }
    }
    return rows;
}
function parseDwsIdentity(raw, userId) {
    var _a;
    if ((raw === null || raw === void 0 ? void 0 : raw.success) === false)
        throw Error('无法核验钉钉本人身份，未推进采集进度');
    var ids = new Set();
    var visit = function (v) { var _a, _b; if (Array.isArray(v)) {
        v.forEach(visit);
        return;
    } if (!v || typeof v !== 'object')
        return; if (String((_b = (_a = v.userId) !== null && _a !== void 0 ? _a : v.orgUserId) !== null && _b !== void 0 ? _b : '') === userId && typeof v.openDingTalkId === 'string' && v.openDingTalkId)
        ids.add(v.openDingTalkId); Object.values(v).forEach(visit); };
    visit((_a = raw === null || raw === void 0 ? void 0 : raw.result) !== null && _a !== void 0 ? _a : raw);
    if (ids.size !== 1)
        throw Error('无法唯一核验钉钉本人消息标识，未推进采集进度');
    return __spreadArray([], ids, true)[0];
}
var identities = new Map();
function ownMessageIdentity(user, profile) {
    return __awaiter(this, void 0, void 0, function () { var key, cached, openId, _a; return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                key = user + '\0' + profile, cached = identities.get(key);
                if (cached && cached.expires > Date.now())
                    return [2 /*return*/, cached.openId];
                _a = parseDwsIdentity;
                return [4 /*yield*/, run(user, ['--profile', profile, 'contact', 'user', 'get-self', '--format', 'json'])];
            case 1:
                openId = _a.apply(void 0, [_b.sent(), profile.split(':')[1]]);
                identities.set(key, { openId: openId, expires: Date.now() + 300000 });
                return [2 /*return*/, openId];
        }
    }); });
}
function fetchCollectionMessages(user, profile, start, end, mentions) {
    return __awaiter(this, void 0, void 0, function () {
        var args, rows, _a, ownId, normalized, _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    args = ['--profile', profile, 'chat', 'message', mentions ? 'list-mentions' : 'list-all', '--start', start, '--end', end, '--page-all', '--page-limit', '50', '--max-items', '5000', '--format', 'json'];
                    _a = normalizeDwsMessages;
                    return [4 /*yield*/, run(user, args)];
                case 1:
                    rows = _a.apply(void 0, [_c.sent(), mentions]);
                    return [4 /*yield*/, ownMessageIdentity(user, profile)];
                case 2:
                    ownId = _c.sent();
                    normalized = rows.map(function (m) { return m.senderId === ownId ? __assign(__assign({}, m), { senderId: profile.split(':')[1] }) : m; });
                    _c.label = 3;
                case 3:
                    _c.trys.push([3, 5, , 6]);
                    return [4 /*yield*/, enrichDwsReactions(user, profile, normalized)];
                case 4: return [2 /*return*/, _c.sent()];
                case 5:
                    _b = _c.sent();
                    return [2 /*return*/, normalized.map(function (m) { return (__assign(__assign({}, m), { reactionError: '图标回应读取失败，不能据此确认未回复' })); })];
                case 6: return [2 /*return*/];
            }
        });
    });
}
function logoutCollection(user, profile) {
    return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                if (!profile) return [3 /*break*/, 2];
                return [4 /*yield*/, run(user, ['auth', 'logout', '--profile', profile], false)];
            case 1:
                _a.sent();
                _a.label = 2;
            case 2: return [2 /*return*/];
        }
    }); });
}
function normalizeConversationContext(raw, message) {
    var _a, _b, _c, _d;
    if ((raw === null || raw === void 0 ? void 0 : raw.success) === false || (raw === null || raw === void 0 ? void 0 : raw.status) === 'partial_failure' || Number((raw === null || raw === void 0 ? void 0 : raw.failedCount) || 0) > 0 || (Array.isArray(raw === null || raw === void 0 ? void 0 : raw.failures) && raw.failures.length))
        throw Error('聊天上下文读取失败，保留已采集内容');
    var result = (_d = (_c = (_b = (_a = raw === null || raw === void 0 ? void 0 : raw.data) === null || _a === void 0 ? void 0 : _a.result) !== null && _b !== void 0 ? _b : raw === null || raw === void 0 ? void 0 : raw.result) !== null && _c !== void 0 ? _c : raw === null || raw === void 0 ? void 0 : raw.data) !== null && _d !== void 0 ? _d : raw;
    var messages = result === null || result === void 0 ? void 0 : result.messages;
    if (!Array.isArray(messages))
        throw Error('聊天上下文返回结构不兼容');
    var rows = normalizeDwsMessages({ result: { conversationMessagesList: [{ openConversationId: message.conversationId, title: message.conversationName, singleChat: message.kind === 'private', messages: messages }], hasMore: false } });
    if (rows.some(function (m) { return m.conversationId !== message.conversationId; }))
        throw Error('上下文不属于原会话');
    return { messages: rows, hasMore: result.hasMore === true, cursor: result.nextCursor };
}
function fetchConversationContext(user, profile, message, direction, time) {
    return __awaiter(this, void 0, void 0, function () {
        var target, raw, result, ownId;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    target = message.kind === 'private' ? ['--open-dingtalk-id', message.senderId] : ['--conversation-id', message.conversationId];
                    if (message.kind === 'private' && (!message.senderId || message.senderId === profile.split(':')[1]))
                        throw Error('私聊对象标识缺失');
                    return [4 /*yield*/, run(user, __spreadArray(__spreadArray(['--profile', profile, '--timeout', '30', 'chat', 'message', 'list'], target, true), ['--time', String(Date.parse(time)), '--direction', direction, '--limit', '30', '--format', 'json'], false))];
                case 1:
                    raw = _a.sent();
                    result = normalizeConversationContext(raw, message);
                    return [4 /*yield*/, ownMessageIdentity(user, profile)];
                case 2:
                    ownId = _a.sent();
                    return [2 /*return*/, __assign(__assign({}, result), { messages: result.messages.map(function (m) { return m.senderId === ownId ? __assign(__assign({}, m), { senderId: profile.split(':')[1] }) : m; }) })];
            }
        });
    });
}
function normalizeDwsReactions(raw) { var _a; if ((raw === null || raw === void 0 ? void 0 : raw.success) === false || !Array.isArray((_a = raw === null || raw === void 0 ? void 0 : raw.result) === null || _a === void 0 ? void 0 : _a.messages))
    throw Error('图标回应读取失败'); return new Map(raw.result.messages.map(function (m) { return [String(m.openMessageId), Array.isArray(m.emotionReplyList) ? m.emotionReplyList.flatMap(function (r) { return (Array.isArray(r.replyUsers) ? r.replyUsers : []).map(function (u) { return ({ emoji: String(r.emoji || r.text || '回应'), senderId: typeof u === 'object' ? String(u.openDingTalkId || u.userId || '') : '', sender: typeof u === 'string' ? u : String(u.name || u.userName || ''), identity: typeof u === 'object' && (u.openDingTalkId || u.userId) ? 'verified' : 'name_only' }); }); }) : []]; })); }
function enrichDwsReactions(user, profile, messages) {
    return __awaiter(this, void 0, void 0, function () {
        var profiles, name, ownId, reactions, _loop_1, i;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (!messages.length)
                        return [2 /*return*/, messages];
                    return [4 /*yield*/, collectionProfiles(user)];
                case 1:
                    profiles = _b.sent(), name = ((_a = profiles.find(function (p) { return p.profile === profile; })) === null || _a === void 0 ? void 0 : _a.userName) || '';
                    return [4 /*yield*/, ownMessageIdentity(user, profile)];
                case 2:
                    ownId = _b.sent();
                    reactions = new Map();
                    _loop_1 = function (i) {
                        var ids, values, _c, _i, values_1, _d, id, items;
                        return __generator(this, function (_e) {
                            switch (_e.label) {
                                case 0:
                                    ids = __spreadArray([], new Set(messages.slice(i, i + 50).map(function (m) { return m.messageId; })), true);
                                    _c = normalizeDwsReactions;
                                    return [4 /*yield*/, run(user, ['--profile', profile, 'chat', 'message', 'list-emotion-replies', '--msg-ids', ids.join(','), '--format', 'json'])];
                                case 1:
                                    values = _c.apply(void 0, [_e.sent()]);
                                    if (ids.some(function (id) { return !values.has(id); }))
                                        throw Error('钉钉图标回应返回不完整');
                                    for (_i = 0, values_1 = values; _i < values_1.length; _i++) {
                                        _d = values_1[_i], id = _d[0], items = _d[1];
                                        reactions.set(id, items.map(function (r) { return (__assign(__assign({}, r), { own: r.senderId ? r.senderId === ownId || r.senderId === profile.split(':')[1] : !!name && r.sender === name })); }));
                                    }
                                    return [2 /*return*/];
                            }
                        });
                    };
                    i = 0;
                    _b.label = 3;
                case 3:
                    if (!(i < messages.length)) return [3 /*break*/, 6];
                    return [5 /*yield**/, _loop_1(i)];
                case 4:
                    _b.sent();
                    _b.label = 5;
                case 5:
                    i += 50;
                    return [3 /*break*/, 3];
                case 6: return [2 /*return*/, messages.map(function (m) { return (__assign(__assign({}, m), { reactions: reactions.get(m.messageId) || [] })); })];
            }
        });
    });
}
function downloadDwsCollectionImage(user, profile, message, key) {
    return __awaiter(this, void 0, void 0, function () { var os, dir, output; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, Promise.resolve().then(function () { return require('node:os'); })];
            case 1:
                os = _a.sent();
                dir = node_fs_1.default.mkdtempSync(node_path_1.default.join(os.tmpdir(), 'pm-collection-image-'));
                _a.label = 2;
            case 2:
                _a.trys.push([2, , 4, 5]);
                output = node_path_1.default.join(dir, 'image');
                return [4 /*yield*/, run(user, ['--profile', profile, 'chat', 'message', 'download-media', '--type', 'mediaId', '--resource-id', key, '--message-id', message.messageId, '--open-conversation-id', message.conversationId, '--output', output, '--format', 'json'])];
            case 3:
                _a.sent();
                if (node_fs_1.default.statSync(output).size > 8 * 1024 * 1024)
                    throw Error('图片超过8MB');
                return [2 /*return*/, node_fs_1.default.readFileSync(output)];
            case 4:
                node_fs_1.default.rmSync(dir, { recursive: true, force: true });
                return [7 /*endfinally*/];
            case 5: return [2 /*return*/];
        }
    }); });
}
