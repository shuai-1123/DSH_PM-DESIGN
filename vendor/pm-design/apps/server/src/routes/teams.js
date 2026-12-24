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
exports.teamsRouter = void 0;
var teamObjectStorage_js_1 = require("../teamObjectStorage.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var teams_js_1 = require("../teams.js");
var teamInvites_js_1 = require("./teamInvites.js");
exports.teamsRouter = (0, express_1.Router)();
exports.teamsRouter.use(auth_js_1.authMiddleware);
exports.teamsRouter.get("/", function (req, res) {
    var teams = (0, teams_js_1.listTeamsForUser)(req.user.id);
    var activeTeamId = (0, teams_js_1.getActiveTeamId)(req.user.id);
    res.json({ teams: teams, activeTeamId: activeTeamId, canCreateTeam: !teams.some(function (t) { return t.kind === 'org' && t.createdBy === req.user.id; }), accountEdition: req.user.edition });
});
exports.teamsRouter.post("/", function (req, res) {
    var _a;
    try {
        var team = (0, teams_js_1.createOrgTeam)(req.user.id, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || ""));
        // Business templates are initialized on the bound data server, not at the account service.
        res.json({ team: team });
    }
    catch (e) {
        res.status(e instanceof Error && e.message.includes("只能创建一个团队") ? 409 : 400).json({ error: e instanceof Error ? e.message : "创建失败" });
    }
});
exports.teamsRouter.get("/:teamId/object-storage", (0, teams_js_1.requireTeamRole)("owner", "admin", "member"), function (req, res) {
    res.json((0, teamObjectStorage_js_1.storageStatus)(req.params.teamId, (0, teams_js_1.getTeamRole)(req.params.teamId, req.user.id) === "owner"));
});
exports.teamsRouter.post("/:teamId/object-storage/test", (0, teams_js_1.requireTeamRole)("owner"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var c, e_1;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                c = (0, teamObjectStorage_js_1.validateStorage)(req.body, (0, teamObjectStorage_js_1.storageConfig)(req.params.teamId));
                return [4 /*yield*/, (0, teamObjectStorage_js_1.testStorage)(c, req.params.teamId)];
            case 1:
                _a.sent();
                res.json({ ok: true });
                return [3 /*break*/, 3];
            case 2:
                e_1 = _a.sent();
                res.status(400).json({ error: e_1 instanceof Error ? e_1.message : "连接测试失败" });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.teamsRouter.put("/:teamId/object-storage", (0, teams_js_1.requireTeamRole)("owner"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var c, _a, e_2;
    var _b;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 6, , 7]);
                if (((_b = (0, teams_js_1.getTeam)(req.params.teamId)) === null || _b === void 0 ? void 0 : _b.kind) !== "org")
                    return [2 /*return*/, res.status(400).json({ error: "请先创建团队" })];
                c = (0, teamObjectStorage_js_1.validateStorage)(req.body, (0, teamObjectStorage_js_1.storageConfig)(req.params.teamId));
                return [4 /*yield*/, (0, teamObjectStorage_js_1.testStorage)(c, req.params.teamId)];
            case 1:
                _c.sent();
                (0, teamObjectStorage_js_1.saveStorage)(req.params.teamId, c);
                _c.label = 2;
            case 2:
                _c.trys.push([2, 4, , 5]);
                return [4 /*yield*/, (0, teamObjectStorage_js_1.syncTeamStorage)(req.params.teamId)];
            case 3:
                _c.sent();
                return [3 /*break*/, 5];
            case 4:
                _a = _c.sent();
                return [3 /*break*/, 5];
            case 5:
                res.json((0, teamObjectStorage_js_1.storageStatus)(req.params.teamId, true));
                return [3 /*break*/, 7];
            case 6:
                e_2 = _c.sent();
                res.status(400).json({ error: e_2 instanceof Error ? e_2.message : "保存失败" });
                return [3 /*break*/, 7];
            case 7: return [2 /*return*/];
        }
    });
}); });
exports.teamsRouter.post("/:teamId/object-storage/sync", (0, teams_js_1.requireTeamRole)("owner"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var e_3;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, (0, teamObjectStorage_js_1.syncTeamStorage)(req.params.teamId)];
            case 1:
                _a.sent();
                res.json((0, teamObjectStorage_js_1.storageStatus)(req.params.teamId, true));
                return [3 /*break*/, 3];
            case 2:
                e_3 = _a.sent();
                res.status(502).json({ error: e_3 instanceof Error ? e_3.message : "同步失败" });
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); });
exports.teamsRouter.patch("/:teamId", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
    var _a;
    try {
        var team = (0, teams_js_1.renameTeam)(req.params.teamId, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || ""));
        res.json({ team: team });
    }
    catch (e) {
        res.status(400).json({ error: e instanceof Error ? e.message : "更新失败" });
    }
});
exports.teamsRouter.get("/:teamId/members", (0, teams_js_1.requireTeamRole)("owner", "admin", "member"), function (req, res) {
    res.json({ members: (0, teams_js_1.listTeamMembers)(req.params.teamId) });
});
exports.teamsRouter.post("/:teamId/members", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
    var _a, _b;
    try {
        var role = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.role) || "member") || "member";
        if (role !== "admin" && role !== "member") {
            return res.status(400).json({ error: "角色只能是 admin 或 member" });
        }
        var member = (0, teams_js_1.addTeamMemberByUsername)(req.params.teamId, String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.username) || ""), role);
        res.json({ member: member });
    }
    catch (e) {
        res.status(400).json({ error: e instanceof Error ? e.message : "邀请失败" });
    }
});
exports.teamsRouter.patch("/:teamId/members/:userId", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
    var _a;
    try {
        var actorRole = (0, teams_js_1.getTeamRole)(req.params.teamId, req.user.id);
        var role = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.role) || "");
        if (role !== "admin" && role !== "member") {
            return res.status(400).json({ error: "角色只能是 admin 或 member" });
        }
        if (actorRole === "admin" && role === "admin") {
            return res.status(403).json({ error: "管理员不能任命其他管理员" });
        }
        (0, teams_js_1.updateTeamMemberRole)(req.params.teamId, req.params.userId, role);
        res.json({ ok: true });
    }
    catch (e) {
        res.status(400).json({ error: e instanceof Error ? e.message : "更新失败" });
    }
});
exports.teamsRouter.delete("/:teamId/members/:userId", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
    try {
        var actorRole = (0, teams_js_1.getTeamRole)(req.params.teamId, req.user.id);
        var targetRole = (0, teams_js_1.getTeamRole)(req.params.teamId, req.params.userId);
        if (actorRole === "admin" &&
            targetRole &&
            (0, teams_js_1.teamRoleAtLeast)(targetRole, "admin")) {
            return res.status(403).json({ error: "管理员不能移除其他管理员" });
        }
        (0, teams_js_1.removeTeamMember)(req.params.teamId, req.params.userId, req.user.id);
        res.json({ ok: true });
    }
    catch (e) {
        res.status(400).json({ error: e instanceof Error ? e.message : "移除失败" });
    }
});
(0, teamInvites_js_1.mountTeamInviteManageRoutes)(exports.teamsRouter);
exports.teamsRouter.get("/:teamId", (0, teams_js_1.requireTeamRole)("owner", "admin", "member"), function (req, res) {
    var team = (0, teams_js_1.getTeam)(req.params.teamId);
    if (!team)
        return res.status(404).json({ error: "团队不存在" });
    var role = (0, teams_js_1.getTeamRole)(req.params.teamId, req.user.id) || undefined;
    res.json({ team: __assign(__assign({}, team), { role: role }) });
});
