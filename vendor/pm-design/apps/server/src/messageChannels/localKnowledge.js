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
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchLocalKnowledge = searchLocalKnowledge;
var teams_js_1 = require("../teams.js");
var knowledgeRoot_js_1 = require("../knowledgeRoot.js");
// The model can supply only a query, never a filesystem path or another user ID.
function searchLocalKnowledge(req, query) {
    return __awaiter(this, void 0, void 0, function () {
        var userId, teamId, root;
        var _a;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.id;
                    if (!userId)
                        throw new Error('请先登录');
                    if (!query.trim() || query.length > 1000)
                        throw new Error('请输入 1–1000 字的检索关键词');
                    teamId = (0, teams_js_1.getActiveTeamId)(userId);
                    if (!(0, teams_js_1.getTeamRole)(teamId, userId))
                        throw new Error('无权访问当前团队知识库');
                    root = (0, knowledgeRoot_js_1.getStoredTeamKnowledgeRootRaw)(teamId, userId);
                    if (!root || !(0, knowledgeRoot_js_1.isKnowledgeRootAvailable)(root))
                        return [2 /*return*/, { source: 'local_folder', hits: [], message: '当前账号在本机未配置可访问的知识库文件夹，请在设置中连接。' }];
                    _a = { source: 'local_folder' };
                    return [4 /*yield*/, (0, knowledgeRoot_js_1.searchKnowledgeFolderRoot)(root, query, 6, 2400)];
                case 1: return [2 /*return*/, (_a.hits = _c.sent(), _a.query = query, _a)];
            }
        });
    });
}
