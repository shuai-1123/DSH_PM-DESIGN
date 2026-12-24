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
var db_js_1 = require("../src/db.js");
var collectionMessageReactions_js_1 = require("../src/collectionMessageReactions.js");
var collectionMessageImages_js_1 = require("../src/collectionMessageImages.js");
var collectionMessageMedia_js_1 = require("../../shared/collectionMessageMedia.js");
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var db, users, user, _i, _a, profile, _b, _c, _d, _e, _f, e_1, rows, target, greeting, analysis, imageRow, m, key, url, e_2;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    (0, db_js_1.initDb)();
                    db = (0, db_js_1.getDb)();
                    users = db.prepare('SELECT DISTINCT user_id FROM requirement_collection_items').all();
                    if (users.length !== 1)
                        throw Error('当前账号不唯一');
                    user = users[0].user_id;
                    if (!db.prepare('UPDATE requirement_collection_config SET busy=1,busy_pid=? WHERE user_id=? AND busy=0').run(process.pid, user).changes)
                        throw Error('当前任务运行中');
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, , 12, 13]);
                    _i = 0, _a = db.prepare('SELECT DISTINCT profile FROM requirement_collection_items WHERE user_id=?').all(user);
                    _g.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 7];
                    profile = _a[_i].profile;
                    _g.label = 3;
                case 3:
                    _g.trys.push([3, 5, , 6]);
                    _c = (_b = console).log;
                    _e = (_d = JSON).stringify;
                    _f = [{ provider: profile.startsWith('feishu:') ? 'feishu' : 'dingtalk' }];
                    return [4 /*yield*/, (0, collectionMessageReactions_js_1.refreshCollectionReactions)(db, user, profile)];
                case 4:
                    _c.apply(_b, [_e.apply(_d, [__assign.apply(void 0, _f.concat([_g.sent()]))])]);
                    return [3 /*break*/, 6];
                case 5:
                    e_1 = _g.sent();
                    console.log(JSON.stringify({ provider: profile.startsWith('feishu:') ? 'feishu' : 'dingtalk', error: e_1.message }));
                    return [3 /*break*/, 6];
                case 6:
                    _i++;
                    return [3 /*break*/, 2];
                case 7:
                    rows = db.prepare('SELECT * FROM requirement_collection_items WHERE user_id=?').all(user);
                    target = rows.find(function (r) { return JSON.parse(r.message).text === '那你就周一验收吧'; });
                    if (target)
                        console.log(JSON.stringify({ acceptanceSchedule: JSON.parse(target.analysis).type }));
                    greeting = rows.find(function (r) { return JSON.parse(r.message).text === '哈喽，现在方便吗'; });
                    if (greeting) {
                        analysis = JSON.parse(greeting.analysis);
                        analysis.type = 'other';
                        analysis.reply = 'no_reply_needed';
                        analysis.reason = '本条仅为普通沟通邀请，没有具体业务问题、功能改动或需要答复的业务请求，不应仅因缺少回复而保留。';
                        db.prepare('UPDATE requirement_collection_items SET analysis=?,revision=revision+1 WHERE user_id=? AND id=? AND revision=?').run(JSON.stringify(analysis), user, greeting.id, greeting.revision);
                        console.log(JSON.stringify({ manualAuditCorrection: 1 }));
                    }
                    imageRow = rows.find(function (r) { return (0, collectionMessageMedia_js_1.collectionMessageParts)(JSON.parse(r.message).text).some(function (p) { return p.imageKey; }); });
                    if (!imageRow) return [3 /*break*/, 11];
                    m = JSON.parse(imageRow.message), key = (0, collectionMessageMedia_js_1.collectionMessageParts)(m.text).find(function (p) { return p.imageKey; }).imageKey;
                    _g.label = 8;
                case 8:
                    _g.trys.push([8, 10, , 11]);
                    return [4 /*yield*/, (0, collectionMessageImages_js_1.loadCollectionImage)(user, imageRow, m.messageId, key)];
                case 9:
                    url = _g.sent();
                    console.log(JSON.stringify({ realImageLoaded: true, bytes: Buffer.from(url.split(',')[1], 'base64').length, mime: url.slice(5, url.indexOf(';')) }));
                    return [3 /*break*/, 11];
                case 10:
                    e_2 = _g.sent();
                    console.log(JSON.stringify({ realImageLoaded: false, error: e_2.message }));
                    return [3 /*break*/, 11];
                case 11:
                    console.log(JSON.stringify({ finalTypes: db.prepare("SELECT json_extract(analysis,'$.type') type,count(*) count FROM requirement_collection_items WHERE user_id=? GROUP BY type").all(user), reactionReplies: db.prepare("SELECT json_extract(analysis,'$.reply') reply,count(*) count FROM requirement_collection_items WHERE user_id=? AND json_extract(analysis,'$.replyEvidence')='reaction' GROUP BY reply").all(user) }));
                    return [3 /*break*/, 13];
                case 12:
                    db.prepare('UPDATE requirement_collection_config SET busy=0,busy_pid=0 WHERE user_id=? AND busy_pid=?').run(user, process.pid);
                    db.close();
                    return [7 /*endfinally*/];
                case 13: return [2 /*return*/];
            }
        });
    });
}
main().catch(function (e) { console.error(e.message); process.exitCode = 1; });
