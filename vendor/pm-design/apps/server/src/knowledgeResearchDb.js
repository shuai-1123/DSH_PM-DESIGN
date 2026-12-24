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
exports.databaseResearchTools = databaseResearchTools;
var db_js_1 = require("./db.js");
var knowledge_js_1 = require("./knowledge.js");
/** Full-text literal search and exact document reads, always constrained to the authorized team. */
function databaseResearchTools(projectId, userId, source) {
    if (source === void 0) { source = 'all'; }
    var team = (0, knowledge_js_1.resolveKnowledgeTeamId)(projectId, userId);
    (0, knowledge_js_1.searchKnowledge)(projectId, '', 1, userId);
    var db = (0, db_js_1.getDb)();
    var hasSource = db.prepare('PRAGMA table_info(knowledge_docs)').all().some(function (c) { return c.name === 'knowledge_source'; });
    var scope = hasSource ? "team_id=? AND (?='all' OR knowledge_source=?)" : 'team_id=?';
    var urlColumn = hasSource ? 'source_url' : 'NULL';
    var params = hasSource ? [team, source, source] : [team];
    var convert = function (row) { return ({ id: row.id, title: row.title, url: row.sourceUrl || undefined, path: row.title.replace(/^代码\s*·\s*/, ''), content: row.content }); };
    return {
        search: function (terms) {
            return __awaiter(this, void 0, void 0, function () {
                var filters;
                var _a;
                return __generator(this, function (_b) {
                    filters = terms.map(function () { return "instr(lower(title || ' ' || content),lower(?)) > 0"; }).join(' AND ');
                    if (!filters)
                        return [2 /*return*/, []];
                    return [2 /*return*/, (_a = db.prepare("SELECT id,title,".concat(urlColumn, " AS sourceUrl,substr(content,1,300) AS content FROM knowledge_docs WHERE ").concat(scope, " AND ").concat(filters, " ORDER BY length(title),id LIMIT 20"))).all.apply(_a, __spreadArray(__spreadArray([], params, false), terms, false)).map(function (row) { var f = convert(row); return { id: f.id, title: f.title, path: f.path, excerpt: f.content }; })];
                });
            });
        },
        read: function (id, path) {
            return __awaiter(this, void 0, void 0, function () {
                var normalized, row;
                var _a, _b;
                return __generator(this, function (_c) {
                    normalized = String(path || '').replace(/^\.\//, '').replace(/\|.*$/, '').split('#')[0];
                    row = id ? (_a = db.prepare("SELECT id,title,".concat(urlColumn, " AS sourceUrl,content FROM knowledge_docs WHERE ").concat(scope, " AND id=?"))).get.apply(_a, __spreadArray(__spreadArray([], params, false), [id], false)) : normalized ? (_b = db.prepare("SELECT id,title,".concat(urlColumn, " AS sourceUrl,content FROM knowledge_docs WHERE ").concat(scope, " AND (title=? OR title=? OR source_path=? OR substr(source_path,-length(?))=?) LIMIT 1"))).get.apply(_b, __spreadArray(__spreadArray([], params, false), [normalized, '代码 · ' + normalized, normalized, '/' + normalized, '/' + normalized], false)) : null;
                    return [2 /*return*/, row ? convert(row) : null];
                });
            });
        },
    };
}
