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
exports.CollectionStore = void 0;
exports.ensureCollectionTables = ensureCollectionTables;
exports.parseCollectionAnalysis = parseCollectionAnalysis;
exports.collectionBusy = collectionBusy;
exports.analyzeCollected = analyzeCollected;
exports.runCollection = runCollection;
exports.startCollectionScheduler = startCollectionScheduler;
exports.activateCollectionAccount = activateCollectionAccount;
var requirementCollection_js_1 = require("../../shared/requirementCollection.js");
var collectionConversationHistory_js_1 = require("./collectionConversationHistory.js");
var collectionMessageReactions_js_1 = require("./collectionMessageReactions.js");
var messageTriageSkill_generated_js_1 = require("./messageTriageSkill.generated.js");
var feishuCollection_js_1 = require("./feishuCollection.js");
var collectionEnhancements_js_1 = require("./collectionEnhancements.js");
var node_crypto_1 = require("node:crypto");
var db_js_1 = require("./db.js");
var runMeteredAgent_js_1 = require("./runMeteredAgent.js");
var requirementCollection_js_2 = require("../../shared/requirementCollection.js");
var dingtalkCollection_js_1 = require("./dingtalkCollection.js");
function ensureCollectionTables(db) { db.exec("CREATE TABLE IF NOT EXISTS requirement_collection_config(user_id TEXT PRIMARY KEY,config TEXT NOT NULL,authorized INTEGER NOT NULL DEFAULT 0,last_end TEXT NOT NULL DEFAULT '',last_attempt TEXT NOT NULL DEFAULT '',last_success TEXT NOT NULL DEFAULT '',next_run TEXT NOT NULL DEFAULT '',busy INTEGER NOT NULL DEFAULT 0,busy_pid INTEGER NOT NULL DEFAULT 0,last_error TEXT NOT NULL DEFAULT '');CREATE TABLE IF NOT EXISTS requirement_collection_items(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,source_key TEXT NOT NULL,profile TEXT NOT NULL DEFAULT '',message TEXT NOT NULL,context TEXT NOT NULL DEFAULT '[]',analysis TEXT,status TEXT NOT NULL DEFAULT 'pending',revision INTEGER NOT NULL DEFAULT 1,pool_id TEXT,created_at TEXT NOT NULL,UNIQUE(user_id,source_key));CREATE TABLE IF NOT EXISTS requirement_collection_pending_config(user_id TEXT PRIMARY KEY,config TEXT NOT NULL);CREATE TABLE IF NOT EXISTS requirement_collection_provider_config(user_id TEXT NOT NULL,provider TEXT NOT NULL,config TEXT NOT NULL,PRIMARY KEY(user_id,provider));CREATE INDEX IF NOT EXISTS idx_collection_owner ON requirement_collection_items(user_id,created_at);"); }
var CollectionStore = /** @class */ (function () {
    function CollectionStore(db) {
        this.db = db;
        ensureCollectionTables(db);
        (0, collectionEnhancements_js_1.ensureCollectionEnhancements)(db);
        (0, collectionConversationHistory_js_1.ensureConversationHistory)(db);
    }
    CollectionStore.prototype.row = function (user) { this.db.prepare('INSERT OR IGNORE INTO requirement_collection_config(user_id,config) VALUES(?,?)').run(user, JSON.stringify(requirementCollection_js_2.defaultCollectionConfig)); return this.db.prepare('SELECT * FROM requirement_collection_config WHERE user_id=?').get(user); };
    CollectionStore.prototype.config = function (user) { return __assign(__assign({}, requirementCollection_js_2.defaultCollectionConfig), JSON.parse(this.row(user).config)); };
    CollectionStore.prototype.save = function (user, value) {
        var _this = this;
        var config = (0, requirementCollection_js_2.validateCollectionConfig)(value);
        this.db.transaction(function () {
            var row = _this.row(user), previous = _this.config(user);
            if (row.busy)
                throw Error('采集或分析正在进行，请稍后修改配置');
            var remember = _this.db.prepare('INSERT INTO requirement_collection_provider_config(user_id,provider,config) VALUES(?,?,?) ON CONFLICT(user_id,provider) DO UPDATE SET config=excluded.config');
            if (previous.profile)
                remember.run(user, previous.profile.startsWith('feishu:') ? 'feishu' : 'dingtalk', JSON.stringify(__assign(__assign({}, previous), { enabled: false })));
            if (config.profile)
                remember.run(user, config.profile.startsWith('feishu:') ? 'feishu' : 'dingtalk', JSON.stringify(config));
            _this.db.prepare('UPDATE requirement_collection_config SET config=?,last_end=?,next_run=? WHERE user_id=?').run(JSON.stringify(config), ['profile', 'privateChats', 'mentions', 'initialDays'].every(function (k) { return previous[k] === config[k]; }) ? row.last_end : '', config.enabled ? (0, db_js_1.nowIso)() : '', user);
            _this.db.prepare('DELETE FROM requirement_collection_pending_config WHERE user_id=?').run(user);
        })();
    };
    CollectionStore.prototype.saveRequested = function (user, value) {
        var _this = this;
        var config = (0, requirementCollection_js_2.validateCollectionConfig)(value);
        return this.db.transaction(function () { if (_this.row(user).busy) {
            _this.db.prepare('INSERT INTO requirement_collection_pending_config(user_id,config) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET config=excluded.config').run(user, JSON.stringify(config));
            return true;
        } _this.save(user, config); return false; })();
    };
    CollectionStore.prototype.applyPending = function (user) {
        var _this = this;
        return this.db.transaction(function () { if (_this.row(user).busy)
            return false; var row = _this.db.prepare('SELECT config FROM requirement_collection_pending_config WHERE user_id=?').get(user); if (!row)
            return false; _this.save(user, JSON.parse(row.config)); return true; })();
    };
    CollectionStore.prototype.providerConfigs = function (user) { var configs = {}; for (var _i = 0, _a = this.db.prepare('SELECT provider,config FROM requirement_collection_provider_config WHERE user_id=?').all(user); _i < _a.length; _i++) {
        var row = _a[_i];
        configs[row.provider] = __assign(__assign({}, JSON.parse(row.config)), { enabled: false });
    } var active = this.config(user); if (active.profile)
        configs[active.profile.startsWith('feishu:') ? 'feishu' : 'dingtalk'] = active; return configs; };
    CollectionStore.prototype.authorized = function (user) { this.row(user); this.db.prepare('UPDATE requirement_collection_config SET authorized=1 WHERE user_id=?').run(user); };
    CollectionStore.prototype.state = function (user, period, now) {
        var _this = this;
        if (period === void 0) { period = 'all'; }
        if (now === void 0) { now = new Date(); }
        var row = this.row(user), items = (0, collectionEnhancements_js_1.collectionRows)(this.db, user, this.config(user).profile, (0, requirementCollection_js_1.collectionPeriodRange)(period, now));
        return { config: this.config(user), providerConfigs: this.providerConfigs(user), pendingConfig: (function () { var pending = _this.db.prepare('SELECT config FROM requirement_collection_pending_config WHERE user_id=?').get(user); return pending ? JSON.parse(pending.config) : null; })(), busy: Boolean(row.busy), lastAttempt: row.last_attempt, lastSuccess: row.last_success, lastError: row.last_error, nextRun: row.next_run, items: items.filter(function (r) { return r.status === 'handled' || r.pool_id || !r.analysis || (0, requirementCollection_js_2.collectionRecordType)(JSON.parse(r.analysis)) !== null; }).map(function (r) { return ({ id: r.id, sourceProfile: r.profile, manualReply: r.manual_reply || null, manualAt: r.manual_at || null, topicId: r.topic_id || null, topicTitle: r.topic_title || null, message: JSON.parse(r.message), analysis: r.analysis ? JSON.parse(r.analysis) : null, status: r.status, revision: r.revision, poolId: r.pool_id, createdAt: r.created_at }); }) };
    };
    CollectionStore.prototype.item = function (user, id) { return this.db.prepare('SELECT * FROM requirement_collection_items WHERE user_id=? AND id=?').get(user, id); };
    CollectionStore.prototype.ingest = function (user, messages, mentions, config) {
        var _this = this;
        var own = config.profile.split(':')[1], atKeys = new Set(mentions.map(function (m) { return m.conversationId + '\0' + m.messageId; }));
        var all = __spreadArray([], new Map(__spreadArray(__spreadArray([], messages, true), mentions, true).map(function (m) { return [m.conversationId + '\0' + m.messageId, __assign(__assign({}, m), { mentioned: m.mentioned || atKeys.has(m.conversationId + '\0' + m.messageId) })]; })).values(), true);
        var added = 0;
        this.db.transaction(function () {
            var allowedConversations = new Set(all.filter(function (m) { return config.privateChats && m.kind === 'private' || config.mentions && m.mentioned; }).map(function (m) { return m.conversationId; }));
            (0, collectionConversationHistory_js_1.archiveConversationMessages)(_this.db, user, config.profile, all.filter(function (m) { return allowedConversations.has(m.conversationId); }));
            var _loop_1 = function (m) {
                if (m.senderId === own || !(config.privateChats && m.kind === 'private' || config.mentions && m.mentioned))
                    return "continue";
                var key = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify([config.profile, m.conversationId, m.messageId])).digest('hex'), context = all.filter(function (n) { return n.conversationId === m.conversationId; }).sort(function (a, b) { return a.sentAt.localeCompare(b.sentAt); }).filter(function (n) { return n.sentAt >= m.sentAt; }).slice(0, 20).map(function (n) { return (__assign(__assign({}, n), { text: n.text.slice(0, 2000) })); });
                var id = (0, node_crypto_1.randomUUID)();
                var result = _this.db.prepare('INSERT OR IGNORE INTO requirement_collection_items(id,user_id,source_key,profile,message,context,created_at) VALUES(?,?,?,?,?,?,?)').run(id, user, key, config.profile, JSON.stringify(m), JSON.stringify(context), (0, db_js_1.nowIso)());
                added += result.changes;
                if (!result.changes)
                    _this.db.prepare("UPDATE requirement_collection_items SET message=?,analysis=CASE WHEN status='pending' THEN NULL ELSE analysis END,revision=revision+1 WHERE user_id=? AND source_key=? AND message<>?").run(JSON.stringify(m), user, key, JSON.stringify(m));
            };
            for (var _i = 0, all_1 = all; _i < all_1.length; _i++) {
                var m = all_1[_i];
                _loop_1(m);
            }
            // Re-evaluate pending historical messages when later responses arrive; manual handled status is retained.
            var pending = _this.db.prepare("SELECT id,message,context FROM requirement_collection_items WHERE user_id=? AND status='pending' AND profile=?").all(user, config.profile);
            var _loop_2 = function (item) {
                var m = JSON.parse(item.message), updates = all.filter(function (n) { return n.conversationId === m.conversationId && n.sentAt >= m.sentAt; });
                if (!updates.length)
                    return "continue";
                var merged = __spreadArray([], new Map(__spreadArray(__spreadArray([], JSON.parse(item.context), true), updates.map(function (n) { return (__assign(__assign({}, n), { text: n.text.slice(0, 2000) })); }), true).map(function (n) { return [n.messageId, n]; })).values(), true).sort(function (a, b) { return a.sentAt.localeCompare(b.sentAt); }).slice(-500);
                var next = JSON.stringify(merged);
                if (next !== item.context)
                    _this.db.prepare('UPDATE requirement_collection_items SET context=?,analysis=NULL,revision=revision+1 WHERE id=? AND user_id=?').run(next, item.id, user);
            };
            for (var _a = 0, pending_1 = pending; _a < pending_1.length; _a++) {
                var item = pending_1[_a];
                _loop_2(item);
            }
        })();
        return added;
    };
    CollectionStore.prototype.mark = function (user, id, status, revision) { if (!['pending', 'handled'].includes(status))
        throw Error('处理状态无效'); var r = this.db.prepare('UPDATE requirement_collection_items SET status=?,revision=revision+1 WHERE user_id=? AND id=? AND revision=?').run(status, user, id, revision); if (!r.changes)
        throw Error('记录已更新或不存在，请刷新后重试'); };
    return CollectionStore;
}());
exports.CollectionStore = CollectionStore;
function parseCollectionAnalysis(raw, allowed) { var data = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); if (!Array.isArray(data) || data.length !== allowed.length)
    throw Error('AI 分类结果不完整，保留原消息待重试'); var seen = new Set(); return data.map(function (v) { if (!v || !allowed.includes(v.id) || seen.has(v.id) || !requirementCollection_js_2.collectionTypes.includes(v.type) || !['suspected_pending', 'suspected_replied', 'no_reply_needed', 'unknown'].includes(v.reply) || typeof v.summary !== 'string' || !v.summary.trim() || v.summary.length > 200 || typeof v.reason !== 'string' || v.reason.length > 1000)
    throw Error('AI 分类结果无效，保留原消息待重试'); seen.add(v.id); return v; }); }
var locks = new Set();
function collectionBusy(user) { return locks.has(user); }
function analyzeCollected(user_1) {
    return __awaiter(this, arguments, void 0, function (user, store, generate) {
        var config, rows, i, batch, prompt_1, output, final, _a, _b, _c, ev, e_1_1, answers, _loop_3, _i, answers_1, a;
        var _d, e_1, _e, _f;
        if (store === void 0) { store = new CollectionStore((0, db_js_1.getDb)()); }
        if (generate === void 0) { generate = runMeteredAgent_js_1.runMeteredAgent; }
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    config = store.config(user), rows = store.db.prepare("SELECT * FROM requirement_collection_items WHERE user_id=? AND status='pending' AND analysis IS NULL AND profile=? ORDER BY created_at").all(user, config.profile);
                    i = 0;
                    _g.label = 1;
                case 1:
                    if (!(i < rows.length)) return [3 /*break*/, 15];
                    batch = rows.slice(i, i + 5);
                    prompt_1 = messageTriageSkill_generated_js_1.messageTriageSkill + '\n当前账号userid=' + config.profile.split(':')[1] + '\n' + JSON.stringify(batch.map(function (r) { return ({ id: r.id, sourceProfile: r.profile, manualReply: r.manual_reply || null, manualAt: r.manual_at || null, message: __assign(__assign({}, JSON.parse(r.message)), { text: JSON.parse(r.message).text.slice(0, 4000), excerpt: JSON.parse(r.message).text.length > 4000 }), context: JSON.parse(r.context).slice(-8).map(function (m) { return (__assign(__assign({}, m), { text: m.text.slice(0, 800) })); }) }); }));
                    output = '', final = '';
                    _g.label = 2;
                case 2:
                    _g.trys.push([2, 7, 8, 13]);
                    _a = true, _b = (e_1 = void 0, __asyncValues(generate({ agent: config.agent, kind: 'requirements', prompt: prompt_1, brief: '[requirement-collection-classify]', classifyOnly: true, reasoningMode: 'light', timeoutMs: 120000 }, user)));
                    _g.label = 3;
                case 3: return [4 /*yield*/, _b.next()];
                case 4:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 6];
                    _f = _c.value;
                    _a = false;
                    ev = _f;
                    if (ev.type === 'delta')
                        output += ev.text;
                    if (ev.type === 'artifact')
                        final = ev.content;
                    if (ev.type === 'error')
                        throw Error(ev.message || '消息分析失败');
                    _g.label = 5;
                case 5:
                    _a = true;
                    return [3 /*break*/, 3];
                case 6: return [3 /*break*/, 13];
                case 7:
                    e_1_1 = _g.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 13];
                case 8:
                    _g.trys.push([8, , 11, 12]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 10];
                    return [4 /*yield*/, _e.call(_b)];
                case 9:
                    _g.sent();
                    _g.label = 10;
                case 10: return [3 /*break*/, 12];
                case 11:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 12: return [7 /*endfinally*/];
                case 13:
                    answers = parseCollectionAnalysis(final || output, batch.map(function (r) { return r.id; }));
                    _loop_3 = function (a) {
                        var row = batch.find(function (r) { return r.id === a.id; }), m = JSON.parse(row.message), context = JSON.parse(row.context);
                        if (context.some(function (n) { return n.senderId === config.profile.split(':')[1] && n.replyTo === m.messageId; })) {
                            a.reply = 'replied';
                            a.reason = '后续消息中存在当前用户对原消息的明确引用回复。';
                        }
                        Object.assign(a, (0, collectionMessageReactions_js_1.collectionReactionAnalysis)(a, m, config.profile));
                        a.type = (0, requirementCollection_js_2.collectionRecordType)(a) || 'other';
                        store.db.prepare("UPDATE requirement_collection_items SET analysis=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=? AND status='pending'").run(JSON.stringify(a), a.id, user, row.revision);
                    };
                    for (_i = 0, answers_1 = answers; _i < answers_1.length; _i++) {
                        a = answers_1[_i];
                        _loop_3(a);
                    }
                    _g.label = 14;
                case 14:
                    i += 5;
                    return [3 /*break*/, 1];
                case 15: return [2 /*return*/];
            }
        });
    });
}
function runCollection(user_1) {
    return __awaiter(this, arguments, void 0, function (user, analyzeOnly, topicsOnly) {
        var store, config, acquired, profiles, _a, row, end, start, messages, mentions, _b, known_1, e_2, e_3;
        var _c;
        if (analyzeOnly === void 0) { analyzeOnly = false; }
        if (topicsOnly === void 0) { topicsOnly = false; }
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    if (locks.has(user))
                        throw Error('当前任务尚未结束');
                    store = new CollectionStore((0, db_js_1.getDb)());
                    config = store.config(user);
                    acquired = store.db.prepare("UPDATE requirement_collection_config SET busy=1,busy_pid=?,last_attempt=?,last_error='' WHERE user_id=? AND busy=0").run(process.pid, (0, db_js_1.nowIso)(), user);
                    if (!acquired.changes)
                        throw Error('当前任务尚未结束');
                    locks.add(user);
                    _d.label = 1;
                case 1:
                    _d.trys.push([1, 18, 19, 20]);
                    if (!(!analyzeOnly && !topicsOnly)) return [3 /*break*/, 10];
                    if (!store.row(user).authorized)
                        throw Error('请先在需求收集中连接钉钉或飞书账号');
                    if (!config.profile.startsWith('feishu:')) return [3 /*break*/, 3];
                    _c = {};
                    return [4 /*yield*/, (0, feishuCollection_js_1.feishuCollectionStatus)(user)];
                case 2:
                    _a = [(_c.profile = (_d.sent()).profile, _c)];
                    return [3 /*break*/, 5];
                case 3: return [4 /*yield*/, (0, dingtalkCollection_js_1.collectionProfiles)(user)];
                case 4:
                    _a = _d.sent();
                    _d.label = 5;
                case 5:
                    profiles = _a;
                    if (!profiles.some(function (p) { return p.profile === config.profile; }))
                        throw Error('所选账号授权已失效，请重新连接');
                    row = store.row(user), end = new Date(Math.floor(Date.now() / 1000) * 1000).toISOString(), start = row.last_end ? new Date(Date.parse(row.last_end) - 300000).toISOString() : new Date(Date.parse(end) - config.initialDays * 86400000).toISOString();
                    return [4 /*yield*/, (config.profile.startsWith('feishu:') ? feishuCollection_js_1.fetchFeishuCollectionMessages : dingtalkCollection_js_1.fetchCollectionMessages)(user, config.profile, start, end, false)];
                case 6:
                    messages = _d.sent();
                    if (!config.mentions) return [3 /*break*/, 8];
                    return [4 /*yield*/, (config.profile.startsWith('feishu:') ? feishuCollection_js_1.fetchFeishuCollectionMessages : dingtalkCollection_js_1.fetchCollectionMessages)(user, config.profile, start, end, true)];
                case 7:
                    _b = _d.sent();
                    return [3 /*break*/, 9];
                case 8:
                    _b = [];
                    _d.label = 9;
                case 9:
                    mentions = _b;
                    if (config.privateChats && messages.some(function (m) { return m.kind === 'private' && !m.senderId; }))
                        throw Error('私聊消息缺少发送人标识，无法可靠排除本人消息；未推进采集进度');
                    if (config.privateChats) {
                        known_1 = new Set(mentions.map(function (m) { return m.conversationId + '\0' + m.messageId; }));
                        if (messages.some(function (m) { return m.kind === 'unknown' && !known_1.has(m.conversationId + '\0' + m.messageId); }))
                            throw Error('部分会话缺少类型，无法可靠筛选私聊；请升级 CLI 或仅启用 @ 我的消息。未推进采集进度');
                    }
                    store.ingest(user, messages, mentions, config);
                    store.db.prepare('UPDATE requirement_collection_config SET last_end=?,last_success=? WHERE user_id=?').run(end, (0, db_js_1.nowIso)(), user);
                    _d.label = 10;
                case 10:
                    _d.trys.push([10, 12, , 13]);
                    return [4 /*yield*/, (0, collectionMessageReactions_js_1.refreshCollectionReactions)(store.db, user, config.profile)];
                case 11:
                    _d.sent();
                    return [3 /*break*/, 13];
                case 12:
                    e_2 = _d.sent();
                    console.warn('[collection] 图标回应读取失败: ' + e_2.message);
                    return [3 /*break*/, 13];
                case 13:
                    if (!(!topicsOnly && (analyzeOnly || config.autoAnalyze))) return [3 /*break*/, 15];
                    return [4 /*yield*/, analyzeCollected(user, store)];
                case 14:
                    _d.sent();
                    _d.label = 15;
                case 15:
                    if (!topicsOnly) return [3 /*break*/, 17];
                    return [4 /*yield*/, (0, collectionEnhancements_js_1.organizeCollectionTopics)(store.db, user, config.profile, config.agent)];
                case 16:
                    _d.sent();
                    _d.label = 17;
                case 17: return [3 /*break*/, 20];
                case 18:
                    e_3 = _d.sent();
                    store.db.prepare('UPDATE requirement_collection_config SET last_error=? WHERE user_id=?').run(e_3.message.slice(0, 500), user);
                    return [3 /*break*/, 20];
                case 19:
                    store.db.prepare('UPDATE requirement_collection_config SET busy=0,busy_pid=0,next_run=? WHERE user_id=? AND busy_pid=?').run(config.enabled ? new Date(Date.now() + config.intervalMinutes * 60000).toISOString() : '', user, process.pid);
                    locks.delete(user);
                    if (store.applyPending(user))
                        void runCollection(user).catch(function () { });
                    return [7 /*endfinally*/];
                case 20: return [2 /*return*/];
            }
        });
    });
}
function startCollectionScheduler() {
    var store = new CollectionStore((0, db_js_1.getDb)());
    var interrupted = store.db.prepare('SELECT user_id,busy_pid FROM requirement_collection_config WHERE busy=1').all();
    for (var _i = 0, interrupted_1 = interrupted; _i < interrupted_1.length; _i++) {
        var r = interrupted_1[_i];
        var alive = false;
        try {
            if (r.busy_pid > 0) {
                process.kill(r.busy_pid, 0);
                alive = true;
            }
        }
        catch (_a) { }
        if (!alive)
            store.db.prepare("UPDATE requirement_collection_config SET busy=0,busy_pid=0,last_error='上次任务被中断，可重新采集或分析' WHERE user_id=? AND busy_pid=?").run(r.user_id, r.busy_pid);
    }
    var timer = setInterval(function () { try {
        for (var _i = 0, _a = store.db.prepare('SELECT p.user_id FROM requirement_collection_pending_config p JOIN requirement_collection_config c ON c.user_id=p.user_id WHERE c.busy=0').all(); _i < _a.length; _i++) {
            var pending = _a[_i];
            store.applyPending(pending.user_id);
        }
        var rows = store.db.prepare("SELECT c.user_id FROM requirement_collection_config c JOIN users u ON u.id=c.user_id WHERE json_extract(c.config,'$.enabled')=1 AND c.next_run<=? AND c.busy=0 LIMIT 2").all((0, db_js_1.nowIso)());
        for (var _b = 0, rows_1 = rows; _b < rows_1.length; _b++) {
            var r = rows_1[_b];
            if (locks.size >= 2)
                break;
            if (!collectionBusy(r.user_id))
                void runCollection(r.user_id).catch(function () { });
        }
    }
    catch (_c) {
        console.warn('[collection] scheduler check failed');
    } }, 30000);
    timer.unref();
    return function () { return clearInterval(timer); };
}
/** Both account providers share automatic activation; no separate enable step. */
function activateCollectionAccount(user, profile, start) {
    if (start === void 0) { start = runCollection; }
    var store = new CollectionStore((0, db_js_1.getDb)());
    store.authorized(user);
    var settings = store.providerConfigs(user)[profile.startsWith('feishu:') ? 'feishu' : 'dingtalk'] || store.config(user);
    store.save(user, __assign(__assign({}, settings), { profile: profile, enabled: true, autoAnalyze: true }));
    if (!collectionBusy(user))
        void start(user).catch(function (error) { store.db.prepare('UPDATE requirement_collection_config SET last_error=? WHERE user_id=?').run(error instanceof Error ? error.message.slice(0, 500) : '自动采集启动失败', user); });
}
