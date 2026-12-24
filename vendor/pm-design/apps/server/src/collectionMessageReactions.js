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
exports.collectionReactionAnalysis = collectionReactionAnalysis;
exports.refreshCollectionReactions = refreshCollectionReactions;
var dingtalkCollection_js_1 = require("./dingtalkCollection.js");
var feishuCollection_js_1 = require("./feishuCollection.js");
function collectionReactionAnalysis(analysis, message, profile) {
    var _a;
    if (!analysis)
        return analysis;
    if (message.reactionError && analysis.reply === 'suspected_pending')
        return __assign(__assign({}, analysis), { reply: 'unknown', reason: analysis.reason + ' 图标回应暂未读取，不能确认尚未回应。' });
    var reaction = (_a = message.reactions) === null || _a === void 0 ? void 0 : _a.find(function (r) { return r.own || r.senderId === profile.split(':')[1]; });
    if (!reaction) {
        if (analysis.replyEvidence === 'reaction')
            return __assign(__assign({}, analysis), { reply: analysis.replyBeforeReaction || 'unknown', reason: analysis.reasonBeforeReaction || '当前未读取到对应图标回应，请核对聊天。', replyEvidence: undefined, replyBeforeReaction: undefined, reasonBeforeReaction: undefined });
        return analysis;
    }
    if (analysis.reply === 'replied' && analysis.replyEvidence !== 'reaction')
        return analysis;
    return __assign(__assign({}, analysis), { reply: reaction.identity === 'verified' ? 'replied' : 'suspected_replied', reason: '原消息存在' + (reaction.identity === 'verified' ? '本人' : '与当前账号同名用户') + '的图标回应：' + reaction.emoji + '。' + (reaction.identity === 'name_only' ? 'CLI仅返回姓名，尚不能唯一核验身份。' : '已通过账号标识核验。'), replyEvidence: 'reaction', replyBeforeReaction: analysis.replyEvidence === 'reaction' ? analysis.replyBeforeReaction : analysis.reply, reasonBeforeReaction: analysis.replyEvidence === 'reaction' ? analysis.reasonBeforeReaction : analysis.reason });
}
function refreshCollectionReactions(db, user, profile) {
    return __awaiter(this, void 0, void 0, function () {
        var rows, messages, updated;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    rows = db.prepare('SELECT * FROM requirement_collection_items WHERE user_id=? AND profile=? ORDER BY created_at DESC LIMIT 500').all(user, profile);
                    if (!rows.length)
                        return [2 /*return*/, { messages: 0, reactions: 0, updated: 0 }];
                    return [4 /*yield*/, (profile.startsWith('feishu:') ? feishuCollection_js_1.enrichFeishuReactions : dingtalkCollection_js_1.enrichDwsReactions)(user, profile, rows.map(function (r) { return JSON.parse(r.message); }))];
                case 1:
                    messages = _a.sent();
                    updated = 0;
                    db.transaction(function () { var _loop_1 = function (message) {
                        var row = rows.find(function (r) { return JSON.parse(r.message).messageId === message.messageId; });
                        delete message.reactionError;
                        var old = row.analysis ? JSON.parse(row.analysis) : null, analysis = collectionReactionAnalysis(old, message, profile), next = JSON.stringify(message), nextAnalysis = analysis ? JSON.stringify(analysis) : null;
                        if (next !== row.message || nextAnalysis !== row.analysis)
                            updated += db.prepare('UPDATE requirement_collection_items SET message=?,analysis=?,revision=revision+1 WHERE user_id=? AND id=? AND revision=?').run(next, nextAnalysis, user, row.id, row.revision).changes;
                    }; for (var _i = 0, messages_1 = messages; _i < messages_1.length; _i++) {
                        var message = messages_1[_i];
                        _loop_1(message);
                    } })();
                    return [2 /*return*/, { messages: messages.length, reactions: messages.filter(function (m) { var _a; return (_a = m.reactions) === null || _a === void 0 ? void 0 : _a.length; }).length, updated: updated }];
            }
        });
    });
}
