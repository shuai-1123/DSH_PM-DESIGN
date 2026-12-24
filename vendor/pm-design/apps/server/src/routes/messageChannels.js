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
exports.messageChannelsRouter = void 0;
var members_js_1 = require("../messageChannels/members.js");
var express_1 = require("express");
var node_crypto_1 = require("node:crypto");
var auth_js_1 = require("../auth.js");
var store_js_1 = require("../messageChannels/store.js");
var runtime_js_1 = require("../messageChannels/runtime.js");
var adapters_js_1 = require("../messageChannels/adapters.js");
var executor_js_1 = require("../messageChannels/executor.js");
exports.messageChannelsRouter = (0, express_1.Router)();
exports.messageChannelsRouter.use(auth_js_1.authMiddleware);
var qrSessions = new Map();
var dingSessions = new Map();
function dingRegistration(path, body) {
    return __awaiter(this, void 0, void 0, function () {
        var response, data;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, fetch('https://oapi.dingtalk.com/app/registration/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) })];
                case 1:
                    response = _a.sent();
                    if (!response.ok)
                        throw new Error('钉钉授权服务暂不可用，请重试');
                    return [4 /*yield*/, response.json()];
                case 2:
                    data = _a.sent();
                    if (data.errcode !== 0)
                        throw new Error('钉钉扫码授权失败，请重试');
                    return [2 /*return*/, data];
            }
        });
    });
}
exports.messageChannelsRouter.post('/dingtalk/qr', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var init, data, url, interval, e_1;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 3, , 4]);
                return [4 /*yield*/, dingRegistration('init', { source: 'DING_DWS_CLAW' })];
            case 1:
                init = _a.sent();
                if (!init.nonce)
                    throw new Error('未获取到钉钉授权凭据');
                return [4 /*yield*/, dingRegistration('begin', { nonce: init.nonce })];
            case 2:
                data = _a.sent();
                url = new URL(data.verification_uri_complete);
                if (url.protocol !== 'https:' || !(url.hostname === 'dingtalk.com' || url.hostname.endsWith('.dingtalk.com')))
                    throw new Error('钉钉授权地址无效');
                if (!data.device_code)
                    throw new Error('未获取到钉钉二维码');
                interval = Math.max(3, Math.min(30, Number(data.interval) || 3)) * 1000;
                dingSessions.set(req.user.id, { device: data.device_code, expires: Date.now() + Math.min(7200, Math.max(60, Number(data.expires_in) || 7200)) * 1000, next: Date.now() + interval, interval: interval });
                res.json({ qrContent: url.href, interval: interval });
                return [3 /*break*/, 4];
            case 3:
                e_1 = _a.sent();
                res.status(400).json({ error: e_1.message });
                return [3 /*break*/, 4];
            case 4: return [2 /*return*/];
        }
    });
}); });
exports.messageChannelsRouter.post('/dingtalk/poll', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var owner, session, data, current, id, headers, _i, _a, name_1, value, secret, e_2;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                _b.trys.push([0, 2, , 3]);
                owner = req.user.id, session = dingSessions.get(owner);
                if (!session || Date.now() > session.expires) {
                    dingSessions.delete(owner);
                    res.json({ status: 'expired' });
                    return [2 /*return*/];
                }
                if (Date.now() < session.next) {
                    res.json({ status: 'waiting' });
                    return [2 /*return*/];
                }
                session.next = Date.now() + session.interval;
                return [4 /*yield*/, dingRegistration('poll', { device_code: session.device })];
            case 1:
                data = _b.sent();
                if (dingSessions.get(owner) !== session) {
                    res.json({ status: 'expired' });
                    return [2 /*return*/];
                }
                if (data.status === 'SUCCESS') {
                    if (!data.client_id || !data.client_secret)
                        throw new Error('钉钉授权未返回完整凭据，请重新扫码');
                    current = (0, store_js_1.listChannels)(owner).find(function (c) { return c.platform === 'dingtalk'; }), id = (current === null || current === void 0 ? void 0 : current.id) || (0, node_crypto_1.randomUUID)();
                    headers = {};
                    for (_i = 0, _a = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _a.length; _i++) {
                        name_1 = _a[_i];
                        value = req.get(name_1);
                        if (value)
                            headers[name_1] = value;
                    }
                    secret = (0, store_js_1.seal)(__assign(__assign({}, current ? (0, store_js_1.unseal)(current.secret) : {}), { appSecret: data.client_secret, headers: headers }));
                    (0, store_js_1.channelDb)().prepare("INSERT INTO message_channels(id,owner,platform,appId,secret,enabled) VALUES(?,?,'dingtalk',?,?,1) ON CONFLICT(owner,platform) DO UPDATE SET appId=excluded.appId,secret=excluded.secret,enabled=1,status='disconnected',error=''").run(id, owner, data.client_id, secret);
                    (0, runtime_js_1.stopChannel)(id);
                    if (current && current.appId !== data.client_id)
                        (0, members_js_1.clearChannelMembers)(id);
                    if (current && current.appId !== data.client_id)
                        (0, store_js_1.channelDb)().prepare("UPDATE message_channels SET sender='',pairHash='',pairExpires=0 WHERE id=?").run(id);
                    dingSessions.delete(owner);
                    void (0, runtime_js_1.startChannel)(id);
                    res.json({ status: 'confirmed', command: "\u7ED1\u5B9A ".concat((0, members_js_1.createMemberPair)((0, store_js_1.getChannel)(id), owner, headers)) });
                    return [2 /*return*/];
                }
                if (['FAIL', 'EXPIRED'].includes(data.status)) {
                    dingSessions.delete(owner);
                    res.json({ status: 'expired' });
                    return [2 /*return*/];
                }
                res.json({ status: 'waiting' });
                return [3 /*break*/, 3];
            case 2:
                e_2 = _b.sent();
                res.status(400).json({ error: String(e_2).includes('UNIQUE') ? '该机器人已绑定其他 PM Design 账号' : e_2.message });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
var executing = new Set();
function owned(id, owner) { var channel = (0, store_js_1.getChannel)(id); if (!channel || channel.owner !== owner)
    throw new Error('未找到消息渠道'); return channel; }
exports.messageChannelsRouter.get('/', function (req, res) { return res.json({ channels: (0, members_js_1.visibleChannels)(req.user.id).map(function (c) { return (__assign(__assign({}, c), (c.canManage ? { diagnostic: (0, store_js_1.channelDiagnostic)(c.id) } : {}))); }) }); });
exports.messageChannelsRouter.put('/:id/sharing', function (req, res) { var _a; try {
    var channel = owned(req.params.id, req.user.id);
    if (channel.platform !== 'dingtalk' || typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.enabled) !== 'boolean')
        throw Error('共享配置无效');
    (0, store_js_1.channelDb)().prepare('INSERT INTO message_channel_shares VALUES(?,?) ON CONFLICT(channel_id) DO UPDATE SET enabled=excluded.enabled').run(channel.id, req.body.enabled ? 1 : 0);
    if (req.body.enabled) {
        var headers = {};
        for (var _i = 0, _b = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _b.length; _i++) {
            var name_2 = _b[_i];
            var value = req.get(name_2);
            if (value)
                headers[name_2] = value;
        }
        (0, members_js_1.adoptLegacyBinding)(channel, req.user.id, headers);
    }
    if (!req.body.enabled) {
        (0, runtime_js_1.stopChannel)(channel.id);
        if (channel.enabled)
            void (0, runtime_js_1.startChannel)(channel.id);
    }
    res.json({ ok: true });
}
catch (e) {
    res.status(400).json({ error: e.message });
} });
exports.messageChannelsRouter.delete('/:id/binding', function (req, res) { (0, members_js_1.revokeMember)(req.params.id, req.user.id); res.json({ ok: true }); });
exports.messageChannelsRouter.post('/workspace', function (req, res) {
    try {
        var headers = {};
        for (var _i = 0, _a = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _a.length; _i++) {
            var name_3 = _a[_i];
            var value = req.get(name_3);
            if (value)
                headers[name_3] = value;
        }
        (0, store_js_1.updateChannelWorkspace)(req.user.id, headers);
        res.json({ ok: true });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
});
exports.messageChannelsRouter.post('/', function (req, res) {
    var _a, _b, _c;
    try {
        var platform_1 = (_a = req.body) === null || _a === void 0 ? void 0 : _a.platform;
        if (!['dingtalk', 'feishu', 'weixin'].includes(platform_1))
            throw new Error('不支持的消息平台');
        var current = (0, store_js_1.listChannels)(req.user.id).find(function (item) { return item.platform === platform_1; }), id = (current === null || current === void 0 ? void 0 : current.id) || (0, node_crypto_1.randomUUID)();
        var appId = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.appId) || (current === null || current === void 0 ? void 0 : current.appId) || '').trim();
        if (appId.length > 200)
            throw new Error('应用 ID 过长');
        var previous = current ? (0, store_js_1.unseal)(current.secret) : { headers: {} };
        var appSecret = typeof ((_c = req.body) === null || _c === void 0 ? void 0 : _c.appSecret) === 'string' && req.body.appSecret.trim() ? req.body.appSecret.trim() : previous.appSecret;
        if (platform_1 !== 'weixin' && (!appId || !appSecret))
            throw new Error('请填写应用 ID 和 Secret');
        if (appSecret && appSecret.length > 2000)
            throw new Error('Secret 格式无效');
        var headers = {};
        for (var _i = 0, _d = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _d.length; _i++) {
            var name_4 = _d[_i];
            var value = req.get(name_4);
            if (value)
                headers[name_4] = value;
        }
        var changed = !!current && current.appId !== appId;
        var secret = (0, store_js_1.seal)(__assign(__assign({}, previous), { appSecret: appSecret, headers: headers }));
        (0, store_js_1.channelDb)().prepare("INSERT INTO message_channels(id,owner,platform,appId,secret) VALUES(?,?,?,?,?) ON CONFLICT(owner,platform) DO UPDATE SET appId=excluded.appId,secret=excluded.secret,enabled=0,status='disconnected',error=''").run(id, req.user.id, platform_1, appId, secret);
        (0, runtime_js_1.stopChannel)(id);
        if (changed)
            (0, members_js_1.clearChannelMembers)(id);
        if (changed)
            (0, store_js_1.channelDb)().prepare("UPDATE message_channels SET sender='',cursor='',pairHash='',pairExpires=0 WHERE id=?").run(id);
        res.json({ id: id });
    }
    catch (error) {
        res.status(400).json({ error: String(error).includes('UNIQUE') ? '该应用已绑定其他 PM Design 账号' : error instanceof Error ? error.message : '保存失败' });
    }
});
exports.messageChannelsRouter.post('/:id/connect', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var channel, secrets, headers, _i, _a, name_5, value; return __generator(this, function (_b) {
    try {
        channel = owned(req.params.id, req.user.id);
        secrets = (0, store_js_1.unseal)(channel.secret);
        if (channel.platform === 'weixin' && !secrets.botToken)
            throw new Error('请先扫码登录微信');
        headers = {};
        for (_i = 0, _a = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _a.length; _i++) {
            name_5 = _a[_i];
            value = req.get(name_5);
            if (value)
                headers[name_5] = value;
        }
        (0, store_js_1.channelDb)().prepare('UPDATE message_channels SET secret=? WHERE id=?').run((0, store_js_1.seal)(__assign(__assign({}, secrets), { headers: headers })), channel.id);
        (0, store_js_1.channelDb)().prepare('UPDATE message_channels SET enabled=1 WHERE id=?').run(channel.id);
        void (0, runtime_js_1.startChannel)(channel.id);
        res.json({ ok: true });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
    return [2 /*return*/];
}); }); });
exports.messageChannelsRouter.post('/:id/disconnect', function (req, res) { try {
    var channel = owned(req.params.id, req.user.id);
    (0, store_js_1.channelDb)().prepare('UPDATE message_channels SET enabled=0 WHERE id=?').run(channel.id);
    (0, runtime_js_1.stopChannel)(channel.id);
    res.json({ ok: true });
}
catch (e) {
    res.status(400).json({ error: e.message });
} });
exports.messageChannelsRouter.post('/:id/pair', function (req, res) { try {
    var channel = (0, store_js_1.getChannel)(req.params.id);
    if (!channel || !(0, store_js_1.canUseChannel)(channel, req.user.id))
        return res.sendStatus(404);
    var headers = {};
    for (var _i = 0, _a = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _a.length; _i++) {
        var name_6 = _a[_i];
        var value = req.get(name_6);
        if (value)
            headers[name_6] = value;
    }
    res.json({ command: "\u7ED1\u5B9A ".concat((0, members_js_1.createMemberPair)(channel, req.user.id, headers)), expiresIn: 600 });
}
catch (e) {
    res.status(400).json({ error: e.message });
} });
exports.messageChannelsRouter.get('/:id/jobs', function (req, res) { try {
    var channel = (0, store_js_1.getChannel)(req.params.id);
    if (!channel || !(0, store_js_1.canUseChannel)(channel, req.user.id))
        return res.sendStatus(404);
    res.json({ jobs: (0, store_js_1.channelDb)().prepare('SELECT id,input,status,output,createdAt FROM message_channel_jobs WHERE channelId=? AND owner=? ORDER BY createdAt DESC LIMIT 30').all(req.params.id, req.user.id) });
}
catch (e) {
    res.status(404).json({ error: e.message });
} });
exports.messageChannelsRouter.post('/jobs/:id/execute', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var job, channel, identity, controller_1, timer, stream_1, send, heartbeat, output, e_3, e_4;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                job = (0, store_js_1.channelDb)().prepare('SELECT * FROM message_channel_jobs WHERE id=?').get(req.params.id);
                _a.label = 1;
            case 1:
                _a.trys.push([1, 10, , 11]);
                if (!job)
                    throw new Error('任务不存在');
                channel = (0, store_js_1.getChannel)(job.channelId);
                if (!channel || job.owner !== req.user.id)
                    throw new Error('任务不存在或无权执行');
                identity = (0, members_js_1.memberIdentity)(channel, job.sender);
                if (!channel.enabled || !identity || identity.owner !== req.user.id || identity.key !== job.bindingKey || job.status !== 'running' || executing.has(job.id))
                    throw new Error('任务不可执行');
                if ((0, store_js_1.channelDb)().prepare("UPDATE message_channel_jobs SET status='executing' WHERE id=? AND status='running'").run(job.id).changes !== 1)
                    throw new Error('任务已被执行');
                executing.add(job.id);
                req.messageChannelJob = job;
                controller_1 = new AbortController();
                res.on('close', function () { if (!res.writableEnded)
                    controller_1.abort(); });
                timer = setTimeout(function () { return controller_1.abort(); }, 1200000);
                _a.label = 2;
            case 2:
                _a.trys.push([2, , 8, 9]);
                stream_1 = req.get('accept') === 'text/event-stream';
                send = function (event) { if (stream_1 && !res.destroyed)
                    res.write("data: ".concat(JSON.stringify(event), "\n\n")); };
                if (stream_1) {
                    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
                    res.flushHeaders();
                }
                heartbeat = stream_1 ? setInterval(function () { if (!res.destroyed)
                    res.write(': heartbeat\n\n'); }, 15000) : undefined;
                _a.label = 3;
            case 3:
                _a.trys.push([3, 5, 6, 7]);
                return [4 /*yield*/, (0, executor_js_1.executeMessage)(req, job, controller_1.signal, send)];
            case 4:
                output = _a.sent();
                if (stream_1) {
                    send({ type: 'done', output: output });
                    res.end();
                }
                else
                    res.json({ output: output });
                return [3 /*break*/, 7];
            case 5:
                e_3 = _a.sent();
                if (stream_1) {
                    send({ type: 'error', message: e_3.message });
                    res.end();
                }
                else
                    throw e_3;
                return [3 /*break*/, 7];
            case 6:
                if (heartbeat)
                    clearInterval(heartbeat);
                return [7 /*endfinally*/];
            case 7: return [3 /*break*/, 9];
            case 8:
                clearTimeout(timer);
                executing.delete(job.id);
                return [7 /*endfinally*/];
            case 9: return [3 /*break*/, 11];
            case 10:
                e_4 = _a.sent();
                res.status(400).json({ error: e_4.message });
                return [3 /*break*/, 11];
            case 11: return [2 /*return*/];
        }
    });
}); });
exports.messageChannelsRouter.post('/:id/weixin/qr', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var channel, data, e_5; return __generator(this, function (_a) {
    switch (_a.label) {
        case 0:
            _a.trys.push([0, 2, , 3]);
            channel = owned(req.params.id, req.user.id);
            if (channel.platform !== 'weixin')
                throw new Error('不是微信渠道');
            return [4 /*yield*/, (0, adapters_js_1.weixinRequest)('https://ilinkai.weixin.qq.com', '/ilink/bot/get_bot_qrcode?bot_type=3', '', { local_token_list: [] })];
        case 1:
            data = _a.sent();
            if (!data.qrcode || !data.qrcode_img_content)
                throw new Error('未获取到二维码');
            qrSessions.set(channel.id, { qrcode: data.qrcode, base: 'https://ilinkai.weixin.qq.com', expires: Date.now() + 300000 });
            res.json({ qrContent: data.qrcode_img_content });
            return [3 /*break*/, 3];
        case 2:
            e_5 = _a.sent();
            res.status(400).json({ error: e_5.message });
            return [3 /*break*/, 3];
        case 3: return [2 /*return*/];
    }
}); }); });
exports.messageChannelsRouter.post('/:id/weixin/poll', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var channel, session, verify, data, secret, e_6; var _a; return __generator(this, function (_b) {
    switch (_b.label) {
        case 0:
            _b.trys.push([0, 2, , 3]);
            channel = owned(req.params.id, req.user.id), session = qrSessions.get(channel.id);
            if (!session || Date.now() > session.expires)
                throw new Error('二维码已过期，请重新获取');
            verify = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.verifyCode) || '');
            return [4 /*yield*/, (0, adapters_js_1.weixinRequest)(session.base, '/ilink/bot/get_qrcode_status?qrcode=' + encodeURIComponent(session.qrcode) + (verify ? '&verify_code=' + encodeURIComponent(verify) : ''), '')];
        case 1:
            data = _b.sent();
            if (data.status === 'scaned_but_redirect' && data.redirect_host)
                session.base = (0, adapters_js_1.weixinBase)(data.redirect_host.startsWith('https://') ? data.redirect_host : 'https://' + data.redirect_host);
            if (data.status === 'confirmed') {
                if (!data.bot_token || !data.ilink_bot_id || !data.ilink_user_id)
                    throw new Error('微信登录返回不完整');
                secret = (0, store_js_1.seal)(__assign(__assign({}, (0, store_js_1.unseal)(channel.secret)), { botToken: data.bot_token, baseUrl: (0, adapters_js_1.weixinBase)(data.baseurl) }));
                (0, store_js_1.channelDb)().prepare("UPDATE message_channels SET appId=?,sender=?,secret=?,cursor='',enabled=1 WHERE id=?").run(data.ilink_bot_id, data.ilink_user_id, secret, channel.id);
                qrSessions.delete(channel.id);
                void (0, runtime_js_1.startChannel)(channel.id);
            }
            res.json({ status: data.status });
            return [3 /*break*/, 3];
        case 2:
            e_6 = _b.sent();
            res.status(400).json({ error: e_6.message });
            return [3 /*break*/, 3];
        case 3: return [2 /*return*/];
    }
}); }); });
