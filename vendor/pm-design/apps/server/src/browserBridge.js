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
exports.browserBridgeRouter = exports.browserSessions = exports.BrowserSessions = void 0;
var playwrightBrowser_js_1 = require("./playwrightBrowser.js");
var express_1 = require("express");
var node_crypto_1 = require("node:crypto");
var auth_js_1 = require("./auth.js");
var BrowserSessions = /** @class */ (function () {
    function BrowserSessions() {
        this.sessions = new Map();
    }
    BrowserSessions.prototype.create = function (owner, scope) {
        var _a;
        if (scope === void 0) { scope = ''; }
        for (var _i = 0, _b = this.sessions; _i < _b.length; _i++) {
            var _c = _b[_i], k = _c[0], v = _c[1];
            if (v.expires < Date.now() || (v.owner === owner && (v.scope || '') === scope)) {
                (_a = v.driver) === null || _a === void 0 ? void 0 : _a.close();
                this.sessions.delete(k);
            }
        }
        var token = (0, node_crypto_1.randomBytes)(24).toString('hex');
        this.sessions.set(token, { owner: owner, scope: scope, expires: Date.now() + 3600000, connected: false, queue: [], result: null, pending: null });
        return token;
    };
    BrowserSessions.prototype.get = function (token) { var _a; var s = this.sessions.get(token); if (!s || s.expires < Date.now()) {
        (_a = s === null || s === void 0 ? void 0 : s.driver) === null || _a === void 0 ? void 0 : _a.close();
        this.sessions.delete(token);
        return null;
    } return s; };
    BrowserSessions.prototype.connected = function (owner, scope) {
        if (scope === void 0) { scope = ''; }
        for (var _i = 0, _a = this.sessions; _i < _a.length; _i++) {
            var _b = _a[_i], token = _b[0], s = _b[1];
            if (this.get(token) === s && s.owner === owner && (s.scope || '') === scope && s.connected)
                return s;
        }
        return null;
    };
    BrowserSessions.prototype.alive = function (s) { for (var _i = 0, _a = this.sessions.keys(); _i < _a.length; _i++) {
        var token = _a[_i];
        if (this.get(token) === s)
            return true;
    } return false; };
    BrowserSessions.prototype.approve = function (s, args, signal, notify) {
        return __awaiter(this, void 0, void 0, function () {
            var item, approval, until;
            var _a, _b, _c;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        item = (_a = s.elements) === null || _a === void 0 ? void 0 : _a.find(function (e) { return e.id === args.element; });
                        approval = __assign({ id: (0, node_crypto_1.randomBytes)(12).toString('hex'), action: String(args.action), element: String(args.element), label: String((item === null || item === void 0 ? void 0 : item.label) || args.element) }, (args.value !== undefined ? { value: String(args.value) } : {}));
                        s.approval = approval;
                        notify === null || notify === void 0 ? void 0 : notify('等待确认网页操作，请在右下角网页助手中允许或拒绝');
                        _d.label = 1;
                    case 1:
                        _d.trys.push([1, , 5, 6]);
                        until = Date.now() + 120000;
                        _d.label = 2;
                    case 2:
                        if (!(Date.now() < until)) return [3 /*break*/, 4];
                        signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                        if (!this.alive(s) || !s.connected)
                            throw Error('网页已断开');
                        if (((_b = s.approval) === null || _b === void 0 ? void 0 : _b.decision) !== undefined) {
                            if (!s.approval.decision)
                                throw Error('用户已拒绝本次网页操作');
                            return [2 /*return*/];
                        }
                        return [4 /*yield*/, new Promise(function (r) { return setTimeout(r, 150); })];
                    case 3:
                        _d.sent();
                        return [3 /*break*/, 2];
                    case 4: throw Error('网页操作确认超时，未执行');
                    case 5:
                        if (((_c = s.approval) === null || _c === void 0 ? void 0 : _c.id) === approval.id)
                            s.approval = undefined;
                        return [7 /*endfinally*/];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    BrowserSessions.prototype.execute = function (s, args, signal) {
        return __awaiter(this, void 0, void 0, function () {
            var result, error_1, id, until, result;
            var _a, _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        if (!s.driver) return [3 /*break*/, 5];
                        _c.label = 1;
                    case 1:
                        _c.trys.push([1, 3, 4, 5]);
                        if (!this.alive(s) || !s.connected)
                            throw Error('网页已断开');
                        s.pending = 'playwright';
                        s.pendingAt = Date.now();
                        return [4 /*yield*/, s.driver.execute(args, signal)];
                    case 2:
                        result = _c.sent();
                        s.result = result;
                        if (args.action === 'read')
                            s.elements = result.elements || [];
                        if (result.url)
                            s.page = { url: result.url, title: result.title || ((_a = s.page) === null || _a === void 0 ? void 0 : _a.title) || '' };
                        return [2 /*return*/, result];
                    case 3:
                        error_1 = _c.sent();
                        if ((signal === null || signal === void 0 ? void 0 : signal.aborted) || /断开|超时/.test(error_1.message)) {
                            s.connected = false;
                            s.connectionError = error_1.message;
                            s.driver.close();
                        }
                        throw error_1;
                    case 4:
                        s.pending = null;
                        return [7 /*endfinally*/];
                    case 5:
                        id = this.command(s, args.action, args.element, args.value);
                        until = Date.now() + 45000;
                        _c.label = 6;
                    case 6:
                        _c.trys.push([6, , 10, 11]);
                        _c.label = 7;
                    case 7:
                        if (!(Date.now() < until)) return [3 /*break*/, 9];
                        signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                        if (!this.alive(s) || !s.connected)
                            throw Error('网页已断开');
                        if (s.pending !== id) {
                            if ((_b = s.result) === null || _b === void 0 ? void 0 : _b.error)
                                throw Error(s.result.error);
                            result = s.result;
                            return [2 /*return*/, result];
                        }
                        return [4 /*yield*/, new Promise(function (r) { return setTimeout(r, 100); })];
                    case 8:
                        _c.sent();
                        return [3 /*break*/, 7];
                    case 9: throw Error('网页操作超时，执行结果未知；请重新读取核对，禁止自动重试修改操作');
                    case 10:
                        if (s.pending === id) {
                            s.pending = null;
                            s.queue = s.queue.filter(function (c) { return c.id !== id; });
                            s.elements = [];
                        }
                        return [7 /*endfinally*/];
                    case 11: return [2 /*return*/];
                }
            });
        });
    };
    BrowserSessions.prototype.command = function (s, action, element, value) { if (!s.connected)
        throw Error('请先在浏览器扩展中连接标签页'); if (s.pending)
        throw Error('上一个操作尚未完成，请等待或断开重连'); if (!['read', 'styles', 'capture', 'click', 'input', 'select', 'scroll'].includes(action))
        throw Error('不支持的操作'); var id = (0, node_crypto_1.randomBytes)(12).toString('hex'); s.queue.push({ id: id, action: action, element: String(element || '').slice(0, 80), value: String(value || '').slice(0, 10000) }); s.pending = id; s.pendingAt = Date.now(); s.result = null; return id; };
    return BrowserSessions;
}());
exports.BrowserSessions = BrowserSessions;
exports.browserSessions = new BrowserSessions();
exports.browserBridgeRouter = (0, express_1.Router)();
exports.browserBridgeRouter.use(function (req, res, next) { var ip = req.socket.remoteAddress || ''; if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip))
    return res.status(403).json({ error: '浏览器连接仅限本机' }); next(); });
exports.browserBridgeRouter.post('/playwright', auth_js_1.authMiddleware, function (req, res) {
    var _a;
    var scope = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.scope) || '');
    if (!scope || scope.length > 350)
        return res.status(400).json({ error: '请先打开需求对话，再连接网页' });
    var token = exports.browserSessions.create(req.user.id, scope), session = exports.browserSessions.get(token);
    session.provider = 'playwright';
    session.connecting = true;
    session.driver = new playwrightBrowser_js_1.PlaywrightBrowser('PM Design · ' + scope.slice(0, 60));
    session.driver.connect().then(function (result) { if (!exports.browserSessions.alive(session))
        return; session.connected = true; session.result = result; session.elements = result.elements || []; session.page = { url: result.url, title: result.title }; }).catch(function (error) { var _a; if (exports.browserSessions.alive(session))
        session.connectionError = error.message; (_a = session.driver) === null || _a === void 0 ? void 0 : _a.close(); }).finally(function () { session.connecting = false; });
    res.json({ token: token, provider: 'playwright', connecting: true });
});
exports.browserBridgeRouter.post('/pair', auth_js_1.authMiddleware, function (req, res) { var _a; return res.json({ token: exports.browserSessions.create(req.user.id, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.scope) || '')), expiresIn: 3600 }); });
// A one-hour capability only permits the explicitly connected tab; no account token is shared.
exports.browserBridgeRouter.use(function (req, res, next) { var _a; var token = String(req.headers['x-pm-browser-token'] || ((_a = req.body) === null || _a === void 0 ? void 0 : _a.token) || ''); var s = exports.browserSessions.get(token); if (!s)
    return res.status(401).json({ error: '连接已过期，请重新配对' }); res.locals.session = s; res.locals.token = token; next(); });
exports.browserBridgeRouter.post('/approval', auth_js_1.authMiddleware, function (req, res) { var _a, _b; var s = res.locals.session; if (req.user.id !== s.owner)
    return res.status(403).json({ error: '无权确认此连接' }); if (!s.approval || s.approval.id !== ((_a = req.body) === null || _a === void 0 ? void 0 : _a.id) || typeof ((_b = req.body) === null || _b === void 0 ? void 0 : _b.allow) !== 'boolean')
    return res.status(409).json({ error: '确认请求已失效' }); s.approval.decision = req.body.allow; res.json({ ok: true }); });
exports.browserBridgeRouter.post('/connect', function (req, res) { res.locals.session.connected = true; res.json({ ok: true }); });
exports.browserBridgeRouter.get('/poll', function (req, res) { res.json({ command: res.locals.session.queue.shift() || null }); });
exports.browserBridgeRouter.post('/result', function (req, res) { var _a, _b, _c; var s = res.locals.session; if (((_a = req.body) === null || _a === void 0 ? void 0 : _a.id) !== s.pending)
    return res.status(409).json({ error: '操作已失效' }); var value = (_b = req.body) === null || _b === void 0 ? void 0 : _b.result; if (JSON.stringify(value).length > 12000000)
    return res.status(413).json({ error: '页面结果过大' }); s.result = value; if ((value === null || value === void 0 ? void 0 : value.elements) && (value === null || value === void 0 ? void 0 : value.capabilities))
    s.elements = value.elements; if (value === null || value === void 0 ? void 0 : value.url)
    s.page = { url: String(value.url), title: String(value.title || ((_c = s.page) === null || _c === void 0 ? void 0 : _c.title) || '') }; s.pending = null; res.json({ ok: true }); });
exports.browserBridgeRouter.get('/state', function (req, res) { var _a; var s = res.locals.session; if (s.pending && Date.now() - (s.pendingAt || 0) > 45000) {
    s.pending = null;
    s.queue = [];
    s.result = { error: '操作超时，执行结果未知，请重新读取页面核对后再操作' };
} res.json({ connected: s.connected, provider: s.provider, connecting: s.connecting, connectionError: s.connectionError, scope: s.scope, pending: s.pending, result: ((_a = s.result) === null || _a === void 0 ? void 0 : _a.image) ? __assign(__assign({}, s.result), { image: undefined }) : s.result, approval: s.approval, page: s.page, chatBusy: !!s.chatBusy }); });
exports.browserBridgeRouter.post('/command', function (req, res) { try {
    if (res.locals.session.chatBusy)
        throw Error('AI 正在操作网页');
    res.json({ id: exports.browserSessions.command(res.locals.session, req.body.action, req.body.element, req.body.value) });
}
catch (e) {
    res.status(400).json({ error: e.message });
} });
exports.browserBridgeRouter.post('/disconnect', function (req, res) { var _a; (_a = res.locals.session.driver) === null || _a === void 0 ? void 0 : _a.close(); exports.browserSessions.sessions.delete(res.locals.token); res.json({ ok: true }); });
