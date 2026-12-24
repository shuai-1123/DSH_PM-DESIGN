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
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var db, rows, row_1, config, input, output, final, _a, _b, _c, e, e_1_1, answers, actual, positive, problem, updated;
        var _d, e_1, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    (0, db_js_1.initDb)();
                    db = (0, db_js_1.getDb)();
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, , 14, 15]);
                    rows = db.prepare("SELECT * FROM requirement_collection_items WHERE json_extract(message,'$.text') LIKE ?").all('%需要你定个同步频率%');
                    if (rows.length !== 1)
                        throw Error('目标消息不唯一，未改动');
                    row_1 = rows[0], config = JSON.parse(db.prepare('SELECT config FROM requirement_collection_config WHERE user_id=?').get(row_1.user_id).config);
                    input = [{ id: row_1.id, currentUserId: row_1.profile.split(':')[1], message: JSON.parse(row_1.message), context: JSON.parse(row_1.context) }, { id: 'positive-change', currentUserId: 'me', message: { text: '请将当前同步频率从每天改为每小时，并增加手动同步按钮', senderId: 'other', kind: 'private' }, context: [] }, { id: 'problem', currentUserId: 'me', message: { text: '同步失败，一直报500错误', senderId: 'other', kind: 'private' }, context: [] }];
                    output = '', final = '';
                    _g.label = 2;
                case 2:
                    _g.trys.push([2, 7, 8, 13]);
                    _a = true, _b = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({ agent: config.agent, kind: 'requirements', prompt: messageTriageSkill_generated_js_1.messageTriageSkill + '\n逐条独立识别，currentUserId是各消息所属账号本人。\n' + JSON.stringify(input), brief: '[sync-frequency-classification-check]', classifyOnly: true, reasoningMode: 'light', timeoutMs: 120000 }, row_1.user_id));
                    _g.label = 3;
                case 3: return [4 /*yield*/, _b.next()];
                case 4:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 6];
                    _f = _c.value;
                    _a = false;
                    e = _f;
                    if (e.type === 'delta')
                        output += e.text;
                    if (e.type === 'artifact')
                        final = e.content;
                    if (e.type === 'error')
                        throw Error(e.message);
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
                    answers = (0, requirementCollection_js_1.parseCollectionAnalysis)(final || output, input.map(function (i) { return i.id; }));
                    actual = answers.find(function (a) { return a.id === row_1.id; });
                    actual.type = (0, requirementCollection_js_2.collectionRecordType)(actual) || 'other';
                    positive = answers.find(function (a) { return a.id === 'positive-change'; }), problem = answers.find(function (a) { return a.id === 'problem'; });
                    if (positive.type !== 'requirement' || problem.type !== 'question')
                        throw Error('正向样例分类未通过，未更新');
                    node_fs_1.default.writeFileSync('/tmp/pm-sync-frequency-classification-before.json', JSON.stringify({ id: row_1.id, analysis: row_1.analysis, revision: row_1.revision }), { mode: 384 });
                    updated = db.prepare('UPDATE requirement_collection_items SET analysis=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=?').run(JSON.stringify(actual), row_1.id, row_1.user_id, row_1.revision);
                    if (!updated.changes)
                        throw Error('消息已更新，未覆盖');
                    console.log(JSON.stringify({ updated: true, type: actual.type, reply: actual.reply, reason: actual.reason, positive: positive.type, problem: problem.type }));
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
