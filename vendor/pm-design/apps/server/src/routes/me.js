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
exports.meRouter = void 0;
exports.createMeRouter = createMeRouter;
var teamDataServer_js_1 = require("../teamDataServer.js");
var config_js_1 = require("../config.js");
var node_path_1 = require("node:path");
var express_1 = require("express");
var teamWorkspace_js_1 = require("../teamWorkspace.js");
var auth_js_1 = require("../auth.js");
var teams_js_1 = require("../teams.js");
var skillTemplates_js_1 = require("../skillTemplates.js");
var userFlowForms_js_1 = require("../userFlowForms.js");
function createMeRouter(checkConnection) {
    var _this = this;
    if (checkConnection === void 0) { checkConnection = teamDataServer_js_1.checkTeamDataServerConnection; }
    var meRouter = (0, express_1.Router)();
    meRouter.use(auth_js_1.authMiddleware);
    meRouter.get("/data-storage", function (req, res) {
        if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress || "") ||
            !["localhost", "127.0.0.1", "[::1]"].includes(req.hostname)) {
            return res.status(403).json({ error: "仅本机浏览器可查看本地存储目录" });
        }
        res.json({ path: config_js_1.DATA_DIR, defaultPath: node_path_1.default.join(config_js_1.ROOT, "data"), custom: config_js_1.DATA_DIR !== node_path_1.default.join(config_js_1.ROOT, "data"), envLocked: Boolean(process.env.PM_DESIGN_DATA_DIR) });
    });
    meRouter.get("/teams", function (req, res) {
        var teams = (0, teams_js_1.listTeamsForUser)(req.user.id);
        var activeTeamId = (0, teams_js_1.getActiveTeamId)(req.user.id);
        res.json({ teams: teams, activeTeamId: activeTeamId });
    });
    // Both the new edition selector and legacy team switchers share the same server gate.
    meRouter.put(["/active-team", "/team-workspace"], function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var teamId, target, team, _a, e_1;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    _c.trys.push([0, 4, , 5]);
                    teamId = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.teamId) || "").trim();
                    if (!teamId)
                        return [2 /*return*/, res.status(400).json({ error: "请选择团队" })];
                    target = (0, teams_js_1.getTeam)(teamId);
                    if (req.path === '/team-workspace' && (target === null || target === void 0 ? void 0 : target.kind) !== 'org')
                        return [2 /*return*/, res.status(400).json({ error: '请选择组织团队' })];
                    if (!((target === null || target === void 0 ? void 0 : target.kind) === 'personal')) return [3 /*break*/, 1];
                    _a = (0, teams_js_1.setActiveTeamId)(req.user.id, teamId);
                    return [3 /*break*/, 3];
                case 1: return [4 /*yield*/, (0, teamWorkspace_js_1.enterTeamWorkspace)(req.user.id, teamId, checkConnection)];
                case 2:
                    _a = _c.sent();
                    _c.label = 3;
                case 3:
                    team = _a;
                    if (team.kind === 'personal') {
                        (0, skillTemplates_js_1.ensureTeamSkillTemplates)(team.id, req.user.id);
                        (0, userFlowForms_js_1.ensureTeamFlowForms)(team.id, req.user.id);
                    }
                    res.json(__assign(__assign({}, (team.kind === 'org' ? { dataServer: (0, teamDataServer_js_1.issueTeamDataSession)(req.user.id, team.id) } : {})), { team: team, activeTeamId: team.id, workspaceEdition: team.kind === 'org' ? 'team' : 'personal', user: __assign(__assign({}, req.user), { edition: (0, auth_js_1.getUserEdition)(req.user.id) }) }));
                    return [3 /*break*/, 5];
                case 4:
                    e_1 = _c.sent();
                    res.status(e_1 instanceof teamWorkspace_js_1.TeamWorkspaceError ? e_1.status : 400).json({ error: e_1 instanceof Error ? e_1.message : "切换失败" });
                    return [3 /*break*/, 5];
                case 5: return [2 /*return*/];
            }
        });
    }); });
    return meRouter;
}
exports.meRouter = createMeRouter();
