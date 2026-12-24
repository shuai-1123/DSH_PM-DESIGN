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
var node_fs_1 = require("node:fs");
var db_js_1 = require("../src/db.js");
var runMeteredAgent_js_1 = require("../src/runMeteredAgent.js");
var messageTriageSkill_generated_js_1 = require("../src/messageTriageSkill.generated.js");
var requirementCollection_js_1 = require("../src/requirementCollection.js");
var requirementCollection_js_2 = require("../../shared/requirementCollection.js");
var collectionMessageReactions_js_1 = require("../src/collectionMessageReactions.js");
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var db, ids_1, rows, user, config, data, output, final, _a, _b, _c, e, e_1_1, answers, report, _loop_1, _i, rows_1, row;
        var _d, e_1, _e, _f;
        var _g, _h, _j;
        return __generator(this, function (_k) {
            switch (_k.label) {
                case 0:
                    (0, db_js_1.initDb)();
                    db = (0, db_js_1.getDb)();
                    _k.label = 1;
                case 1:
                    _k.trys.push([1, , 14, 15]);
                    ids_1 = ['ed4f1eea-dd1d-47b9-8bf9-3ce604661a19', 'db0ab201-864c-494d-8a47-27019be50292'];
                    rows = ids_1.map(function (id) { return db.prepare('SELECT * FROM requirement_collection_items WHERE id=?').get(id); });
                    if (rows.some(function (r) { return !r; }) || new Set(rows.map(function (r) { return r.user_id; })).size !== 1)
                        throw Error('未找到唯一用户的目标消息');
                    user = rows[0].user_id, config = JSON.parse(db.prepare('SELECT config FROM requirement_collection_config WHERE user_id=?').get(user).config);
                    data = rows.map(function (r) { return ({ id: r.id, currentUserId: r.profile.split(':')[1], message: JSON.parse(r.message), context: JSON.parse(r.context) }); });
                    data.push({ id: 'system-change', currentUserId: 'me', message: { text: '系统新增SKU映射维护页面，支持自动同步成本表', senderId: 'other', kind: 'private' }, context: [] }, { id: 'unanswered-confirmation', currentUserId: 'me', message: { text: '明天的验收时间是下午三点吗？请确认一下', senderId: 'other', kind: 'private' }, context: [] }, { id: 'schedule', currentUserId: 'me', message: { text: '那你就周一验收吧', senderId: 'other', kind: 'private' }, context: [] });
                    output = '', final = '';
                    _k.label = 2;
                case 2:
                    _k.trys.push([2, 7, 8, 13]);
                    _a = true, _b = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({ agent: config.agent, kind: 'requirements', prompt: messageTriageSkill_generated_js_1.messageTriageSkill + '\n逐条识别，currentUserId是本人，以下合成对照中的私聊均发给本人。\n' + JSON.stringify(data), brief: '[history-arrangement-boundary-review]', classifyOnly: true, reasoningMode: 'light', timeoutMs: 120000 }, user));
                    _k.label = 3;
                case 3: return [4 /*yield*/, _b.next()];
                case 4:
                    if (!(_c = _k.sent(), _d = _c.done, !_d)) return [3 /*break*/, 6];
                    _f = _c.value;
                    _a = false;
                    e = _f;
                    if (e.type === 'delta')
                        output += e.text;
                    if (e.type === 'artifact')
                        final = e.content;
                    if (e.type === 'error')
                        throw Error(e.message);
                    _k.label = 5;
                case 5:
                    _a = true;
                    return [3 /*break*/, 3];
                case 6: return [3 /*break*/, 13];
                case 7:
                    e_1_1 = _k.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 13];
                case 8:
                    _k.trys.push([8, , 11, 12]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 10];
                    return [4 /*yield*/, _e.call(_b)];
                case 9:
                    _k.sent();
                    _k.label = 10;
                case 10: return [3 /*break*/, 12];
                case 11:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 12: return [7 /*endfinally*/];
                case 13:
                    answers = (0, requirementCollection_js_1.parseCollectionAnalysis)(final || output, data.map(function (r) { return r.id; }));
                    if (((_g = answers.find(function (a) { return a.id === 'system-change'; })) === null || _g === void 0 ? void 0 : _g.type) !== 'requirement' || ((_h = answers.find(function (a) { return a.id === 'unanswered-confirmation'; })) === null || _h === void 0 ? void 0 : _h.type) !== 'awaiting' || ((_j = answers.find(function (a) { return a.id === 'schedule'; })) === null || _j === void 0 ? void 0 : _j.type) !== 'other')
                        throw Error('正反对照未通过，未改动历史标签');
                    node_fs_1.default.writeFileSync('/tmp/collection-arrangement-boundary-before.json', JSON.stringify(rows.map(function (r) { return ({ id: r.id, analysis: r.analysis, revision: r.revision }); })), { mode: 384 });
                    report = [];
                    _loop_1 = function (row) {
                        var a = answers.find(function (a) { return a.id === row.id; });
                        Object.assign(a, (0, collectionMessageReactions_js_1.collectionReactionAnalysis)(a, JSON.parse(row.message), row.profile));
                        a.type = (0, requirementCollection_js_2.collectionRecordType)(a) || 'other';
                        var updated = db.prepare('UPDATE requirement_collection_items SET analysis=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=?').run(JSON.stringify(a), row.id, user, row.revision);
                        report.push({ id: a.id, type: a.type, reply: a.reply, reason: a.reason, updated: updated.changes === 1 });
                    };
                    for (_i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
                        row = rows_1[_i];
                        _loop_1(row);
                    }
                    console.log(JSON.stringify({ actual: report, controls: answers.filter(function (a) { return !ids_1.includes(a.id); }).map(function (a) { return ({ id: a.id, type: a.type, reply: a.reply }); }) }));
                    return [3 /*break*/, 15];
                case 14:
                    db.close();
                    return [7 /*endfinally*/];
                case 15: return [2 /*return*/];
            }
        });
    });
}
main().catch(function (e) { console.error(e.message); process.exitCode = 1; });
