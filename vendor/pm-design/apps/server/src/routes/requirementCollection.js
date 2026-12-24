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
exports.requirementCollectionRouter = void 0;
var requirementCollection_js_1 = require("../../../shared/requirementCollection.js");
var collectionConversationHistory_js_1 = require("../collectionConversationHistory.js");
var collectionMessageImages_js_1 = require("../collectionMessageImages.js");
var feishuCollection_js_1 = require("../feishuCollection.js");
var node_crypto_1 = require("node:crypto");
var collectionEnhancements_js_1 = require("../collectionEnhancements.js");
var dingtalkCollection_js_1 = require("../dingtalkCollection.js");
var requirementCollection_js_2 = require("../../../shared/requirementCollection.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var requirementCollection_js_3 = require("../requirementCollection.js");
var dingtalkCollection_js_2 = require("../dingtalkCollection.js");
var requirementPool_js_1 = require("./requirementPool.js");
exports.requirementCollectionRouter = (0, express_1.Router)();
exports.requirementCollectionRouter.get('/feishu/callback', function (_req, res) { return res.status(410).send('飞书已改用官方 CLI 设备授权，请回到需求收集重新连接，无需配置旧回调地址'); });
exports.requirementCollectionRouter.use(auth_js_1.authMiddleware);
exports.requirementCollectionRouter.post('/:id/image', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var user, row, _a, messageId, key, archived, _b, _c, e_1;
    var _d;
    return __generator(this, function (_e) {
        switch (_e.label) {
            case 0:
                _e.trys.push([0, 2, , 3]);
                user = req.user.id, row = store().item(user, req.params.id);
                if (!row)
                    return [2 /*return*/, res.status(404).json({ error: '消息不存在' })];
                _a = req.body || {}, messageId = _a.messageId, key = _a.key;
                if (typeof messageId !== 'string' || typeof key !== 'string' || key.length > 1000)
                    return [2 /*return*/, res.status(400).json({ error: '图片参数无效' })];
                archived = (0, db_js_1.getDb)().prepare('SELECT message FROM requirement_collection_messages WHERE user_id=? AND profile=? AND conversation_id=? AND message_id=?').get(user, row.profile, JSON.parse(row.message).conversationId, messageId);
                _c = (_b = res.set('Cache-Control', 'no-store')).json;
                _d = {};
                return [4 /*yield*/, (0, collectionMessageImages_js_1.loadCollectionImage)(user, row, messageId, key, archived ? [JSON.parse(archived.message)] : [])];
            case 1:
                _c.apply(_b, [(_d.dataUrl = _e.sent(), _d)]);
                return [3 /*break*/, 3];
            case 2:
                e_1 = _e.sent();
                res.status(400).json({ error: e_1.message });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.requirementCollectionRouter.get('/feishu/status', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var _a, _b; return __generator(this, function (_c) {
    switch (_c.label) {
        case 0:
            _b = (_a = res.set('Cache-Control', 'no-store')).json;
            return [4 /*yield*/, (0, feishuCollection_js_1.feishuCollectionStatus)(req.user.id)];
        case 1: return [2 /*return*/, _b.apply(_a, [_c.sent()])];
    }
}); }); });
exports.requirementCollectionRouter.post('/feishu/connect', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var user_1, _a, _b, e_2; return __generator(this, function (_c) {
    switch (_c.label) {
        case 0:
            _c.trys.push([0, 2, , 3]);
            user_1 = req.user.id;
            if (new requirementCollection_js_3.CollectionStore((0, db_js_1.getDb)()).row(user_1).busy)
                throw Error('当前采集任务运行中，请稍后连接');
            _b = (_a = res).json;
            return [4 /*yield*/, (0, feishuCollection_js_1.startFeishuCollectionAuth)(user_1, function (profile) { return (0, requirementCollection_js_3.activateCollectionAccount)(user_1, profile); })];
        case 1:
            _b.apply(_a, [_c.sent()]);
            return [3 /*break*/, 3];
        case 2:
            e_2 = _c.sent();
            res.status(400).json({ error: e_2.message });
            return [3 /*break*/, 3];
        case 3: return [2 /*return*/];
    }
}); }); });
exports.requirementCollectionRouter.post('/feishu/disconnect', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var s, u, e_3; return __generator(this, function (_a) {
    switch (_a.label) {
        case 0:
            _a.trys.push([0, 2, , 3]);
            s = new requirementCollection_js_3.CollectionStore((0, db_js_1.getDb)()), u = req.user.id;
            if (s.row(u).busy)
                throw Error('采集任务运行中，请稍后断开');
            return [4 /*yield*/, (0, feishuCollection_js_1.disconnectFeishuCollection)(u)];
        case 1:
            _a.sent();
            if (s.config(u).profile.startsWith('feishu:')) {
                s.save(u, __assign(__assign({}, s.config(u)), { profile: '', enabled: false }));
                s.db.prepare('UPDATE requirement_collection_config SET authorized=0 WHERE user_id=?').run(u);
            }
            res.json({ ok: true });
            return [3 /*break*/, 3];
        case 2:
            e_3 = _a.sent();
            res.status(400).json({ error: e_3.message });
            return [3 /*break*/, 3];
        case 3: return [2 /*return*/];
    }
}); }); });
var store = function () { return new requirementCollection_js_3.CollectionStore((0, db_js_1.getDb)()); };
function enableConnectedCollection(user) {
    return __awaiter(this, void 0, void 0, function () {
        var s, profiles, previous, profile;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    s = store();
                    return [4 /*yield*/, (0, dingtalkCollection_js_2.collectionProfiles)(user)];
                case 1:
                    profiles = _b.sent(), previous = s.config(user);
                    profile = ((_a = profiles.find(function (p) { return p.profile === previous.profile; })) === null || _a === void 0 ? void 0 : _a.profile) || (profiles.length === 1 ? profiles[0].profile : '');
                    if (!profile)
                        return [2 /*return*/]; // Multiple accounts require explicit selection.
                    (0, requirementCollection_js_3.activateCollectionAccount)(user, profile);
                    return [2 /*return*/];
            }
        });
    });
}
exports.requirementCollectionRouter.get('/', function (req, res) { var _a; var period = (_a = req.query.period) !== null && _a !== void 0 ? _a : 'all'; if (typeof period !== 'string' || !Object.prototype.hasOwnProperty.call(requirementCollection_js_1.collectionPeriods, period))
    return res.status(400).json({ error: '时间范围无效' }); res.set('Cache-Control', 'no-store').json(store().state(req.user.id, period)); });
exports.requirementCollectionRouter.get('/connection', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var user, s, available, profiles, error, cfg_1, e_4; return __generator(this, function (_a) {
    switch (_a.label) {
        case 0:
            user = req.user.id, s = store();
            return [4 /*yield*/, (0, dingtalkCollection_js_2.dwsAvailable)(user)];
        case 1:
            available = _a.sent();
            profiles = [], error = available.error || '';
            if (!(available.available && s.row(user).authorized)) return [3 /*break*/, 5];
            _a.label = 2;
        case 2:
            _a.trys.push([2, 4, , 5]);
            return [4 /*yield*/, (0, dingtalkCollection_js_2.collectionProfiles)(user)];
        case 3:
            profiles = _a.sent();
            cfg_1 = s.config(user);
            if (cfg_1.profile && !cfg_1.profile.startsWith('feishu:') && !cfg_1.enabled && !s.row(user).busy && profiles.some(function (p) { return p.profile === cfg_1.profile; }))
                (0, requirementCollection_js_3.activateCollectionAccount)(user, cfg_1.profile);
            return [3 /*break*/, 5];
        case 4:
            e_4 = _a.sent();
            error = e_4.message;
            return [3 /*break*/, 5];
        case 5:
            res.set('Cache-Control', 'no-store').json(__assign(__assign({}, available), { error: error, profiles: profiles, login: (0, dingtalkCollection_js_2.loginState)(user) }));
            return [2 /*return*/];
    }
}); }); });
exports.requirementCollectionRouter.post('/connect', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var e_5; return __generator(this, function (_a) {
    switch (_a.label) {
        case 0:
            _a.trys.push([0, 2, , 3]);
            if (store().row(req.user.id).busy)
                throw Error('当前任务正在执行，请稍后连接');
            return [4 /*yield*/, (0, dingtalkCollection_js_2.startCollectionLogin)(req.user.id, function () { store().authorized(req.user.id); void enableConnectedCollection(req.user.id).catch(function () { }); })];
        case 1:
            _a.sent();
            res.status(202).json({ ok: true });
            return [3 /*break*/, 3];
        case 2:
            e_5 = _a.sent();
            res.status(400).json({ error: e_5.message });
            return [3 /*break*/, 3];
        case 3: return [2 /*return*/];
    }
}); }); });
exports.requirementCollectionRouter.put('/config', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var user, value_1, profiles, _a, pending, e_6;
    var _b;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 6, , 7]);
                user = req.user.id, value_1 = (0, requirementCollection_js_2.validateCollectionConfig)(req.body);
                if (!value_1.profile) return [3 /*break*/, 5];
                if (!value_1.profile.startsWith('feishu:')) return [3 /*break*/, 2];
                _b = {};
                return [4 /*yield*/, (0, feishuCollection_js_1.feishuCollectionStatus)(user)];
            case 1:
                _a = [(_b.profile = (_c.sent()).profile, _b)];
                return [3 /*break*/, 4];
            case 2: return [4 /*yield*/, (0, dingtalkCollection_js_2.collectionProfiles)(user)];
            case 3:
                _a = _c.sent();
                _c.label = 4;
            case 4:
                profiles = _a;
                if (!profiles.some(function (p) { return p.profile === value_1.profile; }))
                    throw Error('该账号尚未在当前用户下授权');
                store().authorized(user);
                _c.label = 5;
            case 5:
                pending = store().saveRequested(user, value_1.profile ? __assign(__assign({}, value_1), { enabled: true, autoAnalyze: true }) : value_1);
                if (!pending && value_1.profile && !(0, requirementCollection_js_3.collectionBusy)(user))
                    void (0, requirementCollection_js_3.runCollection)(user).catch(function () { });
                res.json({ ok: true, pending: pending });
                return [3 /*break*/, 7];
            case 6:
                e_6 = _c.sent();
                res.status(400).json({ error: e_6.message });
                return [3 /*break*/, 7];
            case 7: return [2 /*return*/];
        }
    });
}); });
exports.requirementCollectionRouter.post('/disconnect', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var s, user, e_7; return __generator(this, function (_a) {
    switch (_a.label) {
        case 0:
            _a.trys.push([0, 5, , 6]);
            s = store(), user = req.user.id;
            if (s.row(user).busy || (0, requirementCollection_js_3.collectionBusy)(user) || (0, dingtalkCollection_js_2.loginState)(user).busy)
                throw Error('当前任务正在执行，请结束后断开');
            if (!s.config(user).profile.startsWith('feishu:')) return [3 /*break*/, 2];
            return [4 /*yield*/, (0, feishuCollection_js_1.disconnectFeishuCollection)(user)];
        case 1:
            _a.sent();
            return [3 /*break*/, 4];
        case 2: return [4 /*yield*/, (0, dingtalkCollection_js_2.logoutCollection)(user, s.config(user).profile)];
        case 3:
            _a.sent();
            _a.label = 4;
        case 4:
            s.save(user, __assign(__assign({}, s.config(user)), { enabled: false, profile: '' }));
            s.db.prepare('UPDATE requirement_collection_config SET authorized=0 WHERE user_id=?').run(user);
            res.json({ ok: true });
            return [3 /*break*/, 6];
        case 5:
            e_7 = _a.sent();
            res.status(400).json({ error: e_7.message });
            return [3 /*break*/, 6];
        case 6: return [2 /*return*/];
    }
}); }); });
var _loop_1 = function (action) {
    exports.requirementCollectionRouter.post('/' + action, function (req, res) { var user = req.user.id; if (!store().config(user).profile)
        return void res.status(400).json({ error: '请先连接钉钉账号' }); if (store().row(user).busy || (0, requirementCollection_js_3.collectionBusy)(user))
        return void res.status(409).json({ error: '任务正在运行，请稍后查看' }); void (0, requirementCollection_js_3.runCollection)(user, action === 'analyze', action === 'topics').catch(function () { }); res.status(202).json({ ok: true }); });
};
for (var _i = 0, _a = ['collect', 'analyze', 'topics']; _i < _a.length; _i++) {
    var action = _a[_i];
    _loop_1(action);
}
exports.requirementCollectionRouter.post('/:id/context', function (req, res) { return __awaiter(void 0, void 0, void 0, function () { var s, user, row_1, authorized, _a, direction, message, time, result, merged, e_8; var _b, _c; return __generator(this, function (_d) {
    switch (_d.label) {
        case 0:
            _d.trys.push([0, 6, , 7]);
            s = store(), user = req.user.id, row_1 = s.item(user, req.params.id);
            if (!row_1)
                return [2 /*return*/, void res.status(404).json({ error: '消息不存在' })];
            if (!row_1.profile.startsWith('feishu:')) return [3 /*break*/, 2];
            return [4 /*yield*/, (0, feishuCollection_js_1.feishuCollectionStatus)(user)];
        case 1:
            _a = (_d.sent()).profile === row_1.profile;
            return [3 /*break*/, 4];
        case 2: return [4 /*yield*/, (0, dingtalkCollection_js_2.collectionProfiles)(user)];
        case 3:
            _a = (_d.sent()).some(function (p) { return p.profile === row_1.profile; });
            _d.label = 4;
        case 4:
            authorized = _a;
            if (!authorized)
                throw Error('请先连接原消息对应的账号，已采集上下文仍可查看');
            direction = (_b = req.body) === null || _b === void 0 ? void 0 : _b.direction;
            if (!['older', 'newer'].includes(direction))
                throw Error('上下文方向无效');
            message = JSON.parse(row_1.message), time = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.time) || message.sentAt;
            if (typeof time !== 'string' || !Number.isFinite(Date.parse(time)) || Math.abs(Date.parse(time) - Date.parse(message.sentAt)) > 31 * 86400000)
                throw Error('上下文时间范围无效');
            return [4 /*yield*/, (row_1.profile.startsWith('feishu:') ? feishuCollection_js_1.fetchFeishuConversationContext : dingtalkCollection_js_1.fetchConversationContext)(user, row_1.profile, message, direction, time)];
        case 5:
            result = _d.sent();
            (0, collectionConversationHistory_js_1.archiveConversationMessages)(s.db, user, row_1.profile, result.messages);
            merged = __spreadArray([], new Map(__spreadArray(__spreadArray([message], JSON.parse(s.item(user, row_1.id).context), true), result.messages, true).map(function (m) { return [m.messageId, m]; })).values(), true).sort(function (a, b) { return a.sentAt.localeCompare(b.sentAt); });
            s.db.prepare('UPDATE requirement_collection_items SET context=? WHERE id=? AND user_id=?').run(JSON.stringify(merged.slice(-500)), row_1.id, user);
            res.set('Cache-Control', 'no-store').json(result);
            return [3 /*break*/, 7];
        case 6:
            e_8 = _d.sent();
            res.status(400).json({ error: e_8.message });
            return [3 /*break*/, 7];
        case 7: return [2 /*return*/];
    }
}); }); });
exports.requirementCollectionRouter.get('/:id', function (req, res) { var row = store().item(req.user.id, req.params.id); if (!row)
    return void res.status(404).json({ error: '来源消息不存在或无权查看' }); res.set('Cache-Control', 'no-store').json({ item: { id: row.id, sourceProfile: row.profile, message: JSON.parse(row.message), analysis: row.analysis ? JSON.parse(row.analysis) : null, status: row.status, revision: row.revision, poolId: row.pool_id, createdAt: row.created_at } }); });
exports.requirementCollectionRouter.get('/:id/context', function (req, res) { var row = store().item(req.user.id, req.params.id); if (!row)
    return void res.status(404).json({ error: '消息不存在' }); res.set('Cache-Control', 'no-store').json({ messages: (0, collectionConversationHistory_js_1.storedConversationContext)((0, db_js_1.getDb)(), req.user.id, row) }); });
exports.requirementCollectionRouter.patch('/:id', function (req, res) { try {
    (0, collectionEnhancements_js_1.updateCollectionItems)((0, db_js_1.getDb)(), req.user.id, req.params.id, req.body);
    res.json({ ok: true });
}
catch (e) {
    res.status(409).json({ error: e.message });
} });
exports.requirementCollectionRouter.post('/:id/convert', function (req, res) { try {
    var s_1 = store(), user_2 = req.user.id;
    var result = s_1.db.transaction(function () { var _a, _b, _c, _d, _e, _f, _g, _h; var row = s_1.item(user_2, req.params.id); if (!row)
        throw Error('消息不存在'); if (row.pool_id && !((_a = req.body) === null || _a === void 0 ? void 0 : _a.members))
        return { id: row.pool_id, created: false }; var members = (0, collectionEnhancements_js_1.checkedMembers)(s_1.db, user_2, row.id, req.body, true); var pools = new Set(members.map(function (m) { return m.pool_id; }).filter(Boolean)); if (pools.size === 1 && members.every(function (m) { return m.pool_id; }))
        return { id: __spreadArray([], pools, true)[0], created: false }; if (pools.size)
        throw Error('关联消息已转为需求，请分别处理，避免重复创建'); if (((_b = req.body) === null || _b === void 0 ? void 0 : _b.revision) !== row.revision)
        throw Error('消息已更新，请刷新后再确认'); var message = JSON.parse(row.message); var id = (0, requirementPool_js_1.createRequirementPoolItem)(user_2, { name: req.body.name, description: req.body.description, priority: req.body.priority || 'P2', requester: (_c = req.body.requester) !== null && _c !== void 0 ? _c : message.sender.slice(0, 100), requestedAt: (_d = req.body.requestedAt) !== null && _d !== void 0 ? _d : message.sentAt, plannedAt: (_e = req.body.plannedAt) !== null && _e !== void 0 ? _e : '', sourceUrl: (_f = req.body.sourceUrl) !== null && _f !== void 0 ? _f : '', status: (_g = req.body.status) !== null && _g !== void 0 ? _g : '待评估', screenshots: (_h = req.body.screenshots) !== null && _h !== void 0 ? _h : [], workLogs: req.body.workLogs }); for (var _i = 0, members_1 = members; _i < members_1.length; _i++) {
        var member = members_1[_i];
        s_1.db.prepare("UPDATE requirement_collection_items SET pool_id=?,status='handled',revision=revision+1 WHERE id=? AND user_id=?").run(id, member.id, user_2);
        s_1.db.prepare('INSERT INTO collection_audit VALUES(?,?,?,?,?,?,?)').run((0, node_crypto_1.randomUUID)(), user_2, member.id, 'convert', JSON.stringify({ status: member.status, poolId: member.pool_id }), JSON.stringify({ status: 'handled', poolId: id }), new Date().toISOString());
    } return { id: id, created: true }; })();
    res.json(result);
}
catch (e) {
    res.status(400).json({ error: e.message });
} });
