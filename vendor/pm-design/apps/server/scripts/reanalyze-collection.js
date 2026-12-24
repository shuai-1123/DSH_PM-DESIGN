"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
var collectionMessageReactions_js_1 = require("../src/collectionMessageReactions.js");
var node_fs_1 = require("node:fs");
var db_js_1 = require("../src/db.js");
var requirementCollection_js_1 = require("../src/requirementCollection.js");
var runMeteredAgent_js_1 = require("../src/runMeteredAgent.js");
var messageTriageSkill_generated_js_1 = require("../src/messageTriageSkill.generated.js");
var requirementCollection_js_2 = require("../../shared/requirementCollection.js");
function main() {
    return __awaiter(this, void 0, void 0, function () {
        function classify(batch, candidates) {
            return __awaiter(this, void 0, void 0, function () {
                var data, prompt, output, final, _a, _b, _c, e, e_1_1;
                var _d, e_1, _e, _f;
                return __generator(this, function (_g) {
                    switch (_g.label) {
                        case 0:
                            data = batch.map(function (r) { return ({ id: r.id, currentUserId: r.profile.split(':')[1], message: JSON.parse(r.message), context: JSON.parse(r.context).slice(-12) }); });
                            prompt = messageTriageSkill_generated_js_1.messageTriageSkill + '\n每条 currentUserId 是该消息所属账号本人。以当前原消息为唯一分类对象，保留各账号隔离。\n' + (candidates ? '复核以下候选结果，重点检查误把安排、确认、感谢识别为需求，误把上下文需求继承给当前消息。对每条给出最终结果，不需要沿用候选标签。候选=' + JSON.stringify(candidates) + '\n' : '') + JSON.stringify(data);
                            output = '', final = '';
                            _g.label = 1;
                        case 1:
                            _g.trys.push([1, 6, 7, 12]);
                            _a = true, _b = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({ agent: config.agent, kind: 'requirements', prompt: prompt, brief: candidates ? '[history-message-triage-review]' : '[history-message-triage]', classifyOnly: true, reasoningMode: 'light', timeoutMs: 180000 }, user));
                            _g.label = 2;
                        case 2: return [4 /*yield*/, _b.next()];
                        case 3:
                            if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                            _f = _c.value;
                            _a = false;
                            e = _f;
                            if (e.type === 'delta')
                                output += e.text;
                            if (e.type === 'artifact')
                                final = e.content;
                            if (e.type === 'error')
                                throw Error(e.message);
                            _g.label = 4;
                        case 4:
                            _a = true;
                            return [3 /*break*/, 2];
                        case 5: return [3 /*break*/, 12];
                        case 6:
                            e_1_1 = _g.sent();
                            e_1 = { error: e_1_1 };
                            return [3 /*break*/, 12];
                        case 7:
                            _g.trys.push([7, , 10, 11]);
                            if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                            return [4 /*yield*/, _e.call(_b)];
                        case 8:
                            _g.sent();
                            _g.label = 9;
                        case 9: return [3 /*break*/, 11];
                        case 10:
                            if (e_1) throw e_1.error;
                            return [7 /*endfinally*/];
                        case 11: return [7 /*endfinally*/];
                        case 12: return [2 /*return*/, (0, requirementCollection_js_1.parseCollectionAnalysis)(final || output, batch.map(function (r) { return r.id; }))];
                    }
                });
            });
        }
        var db, store, owners, user, config, claimed, rows, report, reportPath, before, _loop_1, i, after_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    (0, db_js_1.initDb)();
                    db = (0, db_js_1.getDb)(), store = new requirementCollection_js_1.CollectionStore(db);
                    owners = db.prepare('SELECT DISTINCT user_id FROM requirement_collection_items').all();
                    if (owners.length !== 1)
                        throw Error('需要明确当前用户，未更新任何标签');
                    user = owners[0].user_id, config = store.config(user);
                    claimed = db.prepare('UPDATE requirement_collection_config SET busy=1,busy_pid=? WHERE user_id=? AND busy=0').run(process.pid, user);
                    if (!claimed.changes)
                        throw Error('当前采集运行中，请稍后重试');
                    rows = db.prepare('SELECT i.*,m.value AS manual_reply FROM requirement_collection_items i LEFT JOIN collection_manual_reply m ON m.item_id=i.id AND m.user_id=i.user_id WHERE i.user_id=? ORDER BY i.profile,json_extract(i.message,\'$.sentAt\') DESC').all(user);
                    report = { startedAt: new Date().toISOString(), total: rows.length, processed: 0, changed: 0, reviewChanges: 0, conflicts: [], counts: {}, checks: [], records: [] };
                    reportPath = '/tmp/pm-message-history-reanalysis-' + Date.now() + '.json';
                    node_fs_1.default.writeFileSync(reportPath, JSON.stringify({ before: rows.map(function (r) { return ({ id: r.id, analysis: r.analysis, revision: r.revision, status: r.status, poolId: r.pool_id, manualReply: r.manual_reply }); }), report: report }), { mode: 384 });
                    before = JSON.parse(node_fs_1.default.readFileSync(reportPath, 'utf8')).before;
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, , 6, 7]);
                    _loop_1 = function (i) {
                        var batch, first, reviewed;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0:
                                    batch = rows.slice(i, i + 20);
                                    return [4 /*yield*/, classify(batch)];
                                case 1:
                                    first = _b.sent();
                                    return [4 /*yield*/, classify(batch, first)];
                                case 2:
                                    reviewed = _b.sent();
                                    db.transaction(function () {
                                        var _a;
                                        var _loop_2 = function (a) {
                                            var row = batch.find(function (r) { return r.id === a.id; });
                                            var m = JSON.parse(row.message), context = JSON.parse(row.context);
                                            Object.assign(a, (0, collectionMessageReactions_js_1.collectionReactionAnalysis)(a, m, row.profile));
                                            a.type = (0, requirementCollection_js_2.collectionRecordType)(a) || 'other';
                                            if (context.some(function (n) { return n.senderId === row.profile.split(':')[1] && n.replyTo === m.messageId; }))
                                                a.reply = 'replied';
                                            var result = db.prepare('UPDATE requirement_collection_items SET analysis=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=?').run(JSON.stringify(a), a.id, user, row.revision);
                                            if (!result.changes) {
                                                report.conflicts.push(a.id);
                                                return "continue";
                                            }
                                            var old = row.analysis ? JSON.parse(row.analysis) : null;
                                            report.processed++;
                                            if ((old === null || old === void 0 ? void 0 : old.type) !== a.type)
                                                report.changed++;
                                            if (((_a = first.find(function (f) { return f.id === a.id; })) === null || _a === void 0 ? void 0 : _a.type) !== a.type)
                                                report.reviewChanges++;
                                            report.counts[a.type] = (report.counts[a.type] || 0) + 1;
                                            report.records.push({ id: a.id, oldType: old === null || old === void 0 ? void 0 : old.type, newType: a.type, reply: a.reply, text: m.text, reason: a.reason });
                                            if (/周一验收|收到|谢谢|已经改了吗/.test(m.text) && m.text.length < 100)
                                                report.checks.push({ id: a.id, text: m.text, type: a.type, reply: a.reply, reason: a.reason });
                                        };
                                        for (var _i = 0, reviewed_1 = reviewed; _i < reviewed_1.length; _i++) {
                                            var a = reviewed_1[_i];
                                            _loop_2(a);
                                        }
                                    })();
                                    node_fs_1.default.writeFileSync(reportPath, JSON.stringify({ before: before, report: report }, null, 2), { mode: 384 });
                                    console.log(JSON.stringify({ processed: report.processed, total: report.total, changed: report.changed, reviewChanges: report.reviewChanges, counts: report.counts }));
                                    return [2 /*return*/];
                            }
                        });
                    };
                    i = 0;
                    _a.label = 2;
                case 2:
                    if (!(i < rows.length)) return [3 /*break*/, 5];
                    return [5 /*yield**/, _loop_1(i)];
                case 3:
                    _a.sent();
                    _a.label = 4;
                case 4:
                    i += 20;
                    return [3 /*break*/, 2];
                case 5:
                    after_1 = db.prepare('SELECT i.id,i.status,i.pool_id,m.value AS manual_reply FROM requirement_collection_items i LEFT JOIN collection_manual_reply m ON m.item_id=i.id AND m.user_id=i.user_id WHERE i.user_id=?').all(user);
                    report.preserved = before.every(function (old) { var a = after_1.find(function (x) { return x.id === old.id; }); return a && a.status === old.status && a.pool_id === old.poolId && a.manual_reply === old.manualReply; });
                    report.completedAt = new Date().toISOString();
                    node_fs_1.default.writeFileSync(reportPath, JSON.stringify({ before: before, report: report }, null, 2), { mode: 384 });
                    console.log(JSON.stringify({ done: true, reportPath: reportPath, processed: report.processed, total: report.total, changed: report.changed, reviewChanges: report.reviewChanges, counts: report.counts, preserved: report.preserved, conflicts: report.conflicts.length }));
                    return [3 /*break*/, 7];
                case 6:
                    db.prepare('UPDATE requirement_collection_config SET busy=0,busy_pid=0 WHERE user_id=? AND busy_pid=?').run(user, process.pid);
                    store.applyPending(user);
                    db.close();
                    return [7 /*endfinally*/];
                case 7: return [2 /*return*/];
            }
        });
    });
}
main().catch(function (e) { console.error(e.message); process.exitCode = 1; });
