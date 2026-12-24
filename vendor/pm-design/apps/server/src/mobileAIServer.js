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
/** Deployment-owned team AI executor. Each verified team gets its own process and database. */
var express_1 = require("express");
var node_child_process_1 = require("node:child_process");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_url_1 = require("node:url");
var mobileTeamAI_js_1 = require("./mobileTeamAI.js");
var authorize = function (token) { return __awaiter(void 0, void 0, void 0, function () {
    var response;
    var _a;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0: return [4 /*yield*/, fetch('http://127.0.0.1:7458/api/team-server/authorize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token, includeMembers: false }), redirect: 'error', signal: AbortSignal.timeout(10000) })];
            case 1:
                response = _b.sent();
                if (!!response.ok) return [3 /*break*/, 3];
                return [4 /*yield*/, ((_a = response.body) === null || _a === void 0 ? void 0 : _a.cancel())];
            case 2:
                _b.sent();
                throw new Error('团队成员会话已失效，请重新登录');
            case 3: return [2 /*return*/, response.json()];
        }
    });
}); };
var app = (0, express_1.default)();
app.use(express_1.default.json({ limit: '4mb' }));
if (process.argv.includes('--team-worker')) {
    var _a = await Promise.resolve().then(function () { return require('./db.js'); }), initDb = _a.initDb, markInterruptedChatRunsAfterServerStart = _a.markInterruptedChatRunsAfterServerStart;
    initDb();
    markInterruptedChatRunsAfterServerStart();
    var hermesCloudConfig = (await Promise.resolve().then(function () { return require('./hermesCloud.js'); })).hermesCloudConfig;
    if (hermesCloudConfig().isolationPolicy !== 'stateless-tools-off-v1')
        throw new Error('需要已验证的隔离小P运行环境');
    var rememberTeamServerSession_1 = (await Promise.resolve().then(function () { return require('./teamServerTrust.js'); })).rememberTeamServerSession;
    var chatRouter = (await Promise.resolve().then(function () { return require('./routes/chat.js'); })).chatRouter;
    var pruneChatRunHistory_1 = (await Promise.resolve().then(function () { return require('./chatRuns.js'); })).pruneChatRunHistory;
    setInterval(function () { return pruneChatRunHistory_1(); }, 600000).unref();
    app.use('/api/projects/:projectId/chat', function (req, res, next) { return __awaiter(void 0, void 0, void 0, function () {
        var token, verified, identity, getDb, active, _a;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if (req.get('X-PM-Mobile-Worker') !== process.env.PM_MOBILE_WORKER_SECRET)
                        return [2 /*return*/, void res.sendStatus(403)];
                    token = (req.headers.authorization || '').replace(/^Bearer /, '');
                    _c.label = 1;
                case 1:
                    _c.trys.push([1, 5, , 6]);
                    return [4 /*yield*/, authorize(token)];
                case 2:
                    verified = _c.sent(), identity = (0, mobileTeamAI_js_1.mobileTeamIdentity)(verified);
                    if (identity.key !== process.env.PM_MOBILE_TEAM_KEY)
                        throw new Error('团队空间不匹配');
                    rememberTeamServerSession_1(identity.base, token, identity.expiresAt, { teamId: identity.teamId, serverId: identity.serverId, userId: identity.userId });
                    req.headers['x-pm-cloud-data-base'] = identity.base;
                    if (!(req.method === 'POST' && req.path === '/')) return [3 /*break*/, 4];
                    return [4 /*yield*/, Promise.resolve().then(function () { return require('./db.js'); })];
                case 3:
                    getDb = (_c.sent()).getDb;
                    active = getDb().prepare("SELECT id FROM chat_runs WHERE user_id=? AND status IN ('queued','running') AND id<>? LIMIT 1").get(identity.userId, String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.runId) || ''));
                    if (active)
                        return [2 /*return*/, void res.status(409).json({ error: '小P正在处理你的另一个任务，请等待完成或停止后再试' })];
                    req.body = __assign(__assign({}, req.body), { agent: 'hermes' });
                    _c.label = 4;
                case 4:
                    next();
                    return [3 /*break*/, 6];
                case 5:
                    _a = _c.sent();
                    res.status(401).json({ error: '团队 AI 会话无效，请重新登录或选择团队' });
                    return [3 /*break*/, 6];
                case 6: return [2 /*return*/];
            }
        });
    }); });
    app.use('/api/projects/:projectId/chat', chatRouter);
    var server_1 = app.listen(0, '127.0.0.1', function () { var _a; return (_a = process.send) === null || _a === void 0 ? void 0 : _a.call(process, { port: server_1.address().port }); });
}
else {
    var workers_1 = new Map();
    var requests_1 = new Map();
    var dataRoot_1 = process.env.PM_MOBILE_AI_DATA_DIR || '/var/lib/pm-design-mobile-ai';
    function worker(key) {
        if (workers_1.has(key))
            return workers_1.get(key);
        if (workers_1.size >= 8)
            throw new Error('团队 AI 服务繁忙，请稍后重试');
        var promise = new Promise(function (resolve, reject) {
            var folder = node_path_1.default.join(dataRoot_1, key);
            (0, node_fs_1.mkdirSync)(folder, { recursive: true, mode: 448 });
            var config = process.env.PM_MOBILE_HERMES_CONFIG;
            if (!config || !(0, node_fs_1.existsSync)(config))
                return reject(new Error('平台小P执行配置尚未就绪'));
            var target = node_path_1.default.join(folder, 'hermes-cloud.json');
            if (!(0, node_fs_1.existsSync)(target))
                (0, node_fs_1.symlinkSync)(config, target);
            var secret = (0, node_crypto_1.randomBytes)(32).toString('hex');
            var child = (0, node_child_process_1.fork)((0, node_url_1.fileURLToPath)(import.meta.url), ['--team-worker'], { env: __assign(__assign({}, process.env), { PM_DESIGN_DATA_DIR: folder, PM_MOBILE_AI_EXECUTOR: '1', PM_MOBILE_WORKER_SECRET: secret, PM_MOBILE_TEAM_KEY: key }), stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
            var timer = setTimeout(function () { child.kill(); reject(new Error('团队 AI 执行服务启动超时')); }, 30000);
            child.once('message', function (value) { if (Number.isInteger(value === null || value === void 0 ? void 0 : value.port)) {
                clearTimeout(timer);
                resolve({ port: value.port, secret: secret, child: child });
            } });
            child.once('error', function (error) { clearTimeout(timer); reject(error); });
            child.once('exit', function () { clearTimeout(timer); workers_1.delete(key); reject(new Error('团队 AI 执行服务已停止')); });
        });
        workers_1.set(key, promise);
        promise.catch(function () { return workers_1.delete(key); });
        return promise;
    }
    app.get('/api/mobile-ai/health', function (_req, res) { return res.json({ ok: true, capabilities: ['team-chat', 'team-writeback', 'run-recovery', 'isolated-xiaop', 'mobile-collaboration-v1', 'continuous-grill-me', 'single-pass-scoped-edits'] }); });
    app.use('/api/mobile-ai', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
        var slot, controller, target, verified, identity, active, query, response, reader, chunk, error_1;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    slot = '';
                    controller = new AbortController();
                    res.on('close', function () { return controller.abort(); });
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 14, 15, 16]);
                    target = (0, mobileTeamAI_js_1.mobileChatPath)(req.path);
                    if (!['GET', 'POST'].includes(req.method))
                        return [2 /*return*/, void res.sendStatus(405)];
                    if (!((_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.startsWith('Bearer ')))
                        return [2 /*return*/, void res.status(401).json({ error: '请先登录' })];
                    return [4 /*yield*/, authorize(req.headers.authorization.slice(7))];
                case 2:
                    verified = _b.sent(), identity = (0, mobileTeamAI_js_1.mobileTeamIdentity)(verified);
                    slot = identity.key + ':' + (0, node_crypto_1.createHash)('sha256').update(identity.userId).digest('hex');
                    if ((requests_1.get(slot) || 0) >= 8)
                        return [2 /*return*/, void res.status(429).json({ error: '请求过于频繁，请稍后重试' })];
                    requests_1.set(slot, (requests_1.get(slot) || 0) + 1);
                    return [4 /*yield*/, worker(identity.key)];
                case 3:
                    active = _b.sent();
                    query = req.originalUrl.includes('?') ? '?' + req.originalUrl.split('?').slice(1).join('?') : '';
                    return [4 /*yield*/, fetch('http://127.0.0.1:' + active.port + target + query, __assign(__assign({ method: req.method, headers: { Authorization: req.headers.authorization, 'Content-Type': 'application/json', 'X-PM-Mobile-Worker': active.secret } }, (req.method === 'POST' ? { body: JSON.stringify(req.body) } : {})), { redirect: 'error', signal: controller.signal }))];
                case 4:
                    response = _b.sent();
                    res.status(response.status).setHeader('Content-Type', response.headers.get('content-type') || 'application/json');
                    res.setHeader('Cache-Control', 'no-store');
                    res.setHeader('X-Accel-Buffering', 'no');
                    if (!response.body) return [3 /*break*/, 13];
                    reader = response.body.getReader();
                    _b.label = 5;
                case 5:
                    _b.trys.push([5, , 11, 13]);
                    _b.label = 6;
                case 6:
                    if (!true) return [3 /*break*/, 10];
                    return [4 /*yield*/, reader.read()];
                case 7:
                    chunk = _b.sent();
                    if (chunk.done)
                        return [3 /*break*/, 10];
                    if (!!res.write(chunk.value)) return [3 /*break*/, 9];
                    return [4 /*yield*/, new Promise(function (resolve) { res.once('drain', resolve); res.once('close', resolve); })];
                case 8:
                    _b.sent();
                    _b.label = 9;
                case 9: return [3 /*break*/, 6];
                case 10: return [3 /*break*/, 13];
                case 11: return [4 /*yield*/, reader.cancel().catch(function () { })];
                case 12:
                    _b.sent();
                    return [7 /*endfinally*/];
                case 13:
                    res.end();
                    return [3 /*break*/, 16];
                case 14:
                    error_1 = _b.sent();
                    if (!res.headersSent && !controller.signal.aborted)
                        res.status(502).json({ error: error_1 instanceof Error ? error_1.message : '团队 AI 暂不可用' });
                    else
                        res.end();
                    return [3 /*break*/, 16];
                case 15:
                    if (slot)
                        requests_1.set(slot, Math.max(0, (requests_1.get(slot) || 1) - 1));
                    return [7 /*endfinally*/];
                case 16: return [2 /*return*/];
            }
        });
    }); });
    app.listen(Number(process.env.PM_MOBILE_AI_PORT || 7465), '127.0.0.1', function () { return console.log('PM Design mobile team AI ready'); });
    process.on('SIGTERM', function () { for (var _i = 0, _a = workers_1.values(); _i < _a.length; _i++) {
        var promise = _a[_i];
        void promise.then(function (w) { return w.child.kill(); });
    } setTimeout(function () { return process.exit(0); }, 1000).unref(); });
}
