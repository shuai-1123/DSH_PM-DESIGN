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
exports.teamServerRouter = void 0;
exports.createTeamServerSettingsRouter = createTeamServerSettingsRouter;
exports.teamDataServerGuard = teamDataServerGuard;
var teamDataServer_js_1 = require("../teamDataServer.js");
var managementAuth_js_1 = require("../team-storage/managementAuth.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var teams_js_1 = require("../teams.js");
var teamDataServer_js_2 = require("../teamDataServer.js");
exports.teamServerRouter = (0, express_1.Router)();
exports.teamServerRouter.post('/pair', function (req, res) {
    try {
        var b = (0, teamDataServer_js_2.pairDeployment)(req.body);
        res.json({ teamId: b.teamId, serverId: b.serverId, platformBase: b.platformBase, secret: b.secret });
    }
    catch (e) {
        res.status(403).json({ error: e instanceof Error ? e.message : '配对失败' });
    }
});
exports.teamServerRouter.post('/status', function (req, res) {
    try {
        res.json((0, teamDataServer_js_2.deploymentStatus)(req.body));
    }
    catch (e) {
        res.status(403).json({ error: e instanceof Error ? e.message : '服务器未就绪' });
    }
});
exports.teamServerRouter.post('/authorize', function (req, res) {
    var _a;
    if ((0, teamDataServer_js_2.isTeamDataServer)())
        return res.status(404).json({ error: '该接口仅由平台账号服务提供' });
    try {
        if (typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.token) !== 'string' || req.body.token.length > 8192)
            throw new Error('无效的团队会话');
        res.json((0, teamDataServer_js_2.authorizeTeamDataToken)(req.body.token, req.body.includeMembers !== false));
    }
    catch (_b) {
        res.status(401).json({ error: '团队会话或成员资格已失效' });
    }
});
function createTeamServerSettingsRouter(transport) {
    var _this = this;
    if (transport === void 0) { transport = teamDataServer_js_2.teamServerJson; }
    var router = (0, express_1.Router)({ mergeParams: true });
    router.use(auth_js_1.authMiddleware);
    router.get('/', (0, teams_js_1.requireTeamRole)('owner', 'admin', 'member'), function (req, res) { return res.json((0, teamDataServer_js_2.dataServerStatus)(req.params.teamId)); });
    router.put('/', (0, teams_js_1.requireTeamRole)('owner'), function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var _a, _b, e_1;
        var _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    _e.trys.push([0, 2, , 3]);
                    _b = (_a = res).json;
                    return [4 /*yield*/, (0, teamDataServer_js_2.pairTeamDataServer)(req.params.teamId, req.user.id, (_c = req.body) === null || _c === void 0 ? void 0 : _c.baseUrl, (_d = req.body) === null || _d === void 0 ? void 0 : _d.pairingKey, transport)];
                case 1:
                    _b.apply(_a, [_e.sent()]);
                    return [3 /*break*/, 3];
                case 2:
                    e_1 = _e.sent();
                    res.status(400).json({ error: e_1 instanceof Error ? e_1.message : '配对失败' });
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
    router.post('/test', (0, teams_js_1.requireTeamRole)('owner', 'admin', 'member'), function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var e_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, (0, teamDataServer_js_2.checkTeamDataServerConnection)(req.params.teamId, transport)];
                case 1:
                    _a.sent();
                    res.json(__assign(__assign({}, (0, teamDataServer_js_2.dataServerStatus)(req.params.teamId)), { ready: true }));
                    return [3 /*break*/, 3];
                case 2:
                    e_2 = _a.sent();
                    res.status(409).json({ error: e_2 instanceof Error ? e_2.message : '连接失败' });
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
    var storageHandler = function (action) { return function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var teamId, binding, command, _a, _b, e_3;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    _c.trys.push([0, 2, , 3]);
                    teamId = req.params.teamId, binding = (0, teamDataServer_js_1.getDataServerBinding)(teamId);
                    if (!binding)
                        return [2 /*return*/, res.status(409).json({ error: '请先保存并绑定团队服务器，再配置部署模式' })];
                    command = (0, managementAuth_js_1.signStorageCommand)(__assign(__assign({}, binding), { ownerId: req.user.id }), action, req.body || {});
                    _b = (_a = res).json;
                    return [4 /*yield*/, transport(binding.baseUrl, '/api/team-server/storage-config', command)];
                case 1:
                    _b.apply(_a, [_c.sent()]);
                    return [3 /*break*/, 3];
                case 2:
                    e_3 = _c.sent();
                    res.status(502).json({ error: e_3 instanceof Error ? e_3.message : '团队存储配置失败' });
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); }; };
    router.get('/storage', (0, teams_js_1.requireTeamRole)('owner'), storageHandler('status'));
    router.put('/storage', (0, teams_js_1.requireTeamRole)('owner'), storageHandler('configure'));
    router.post('/storage/test', (0, teams_js_1.requireTeamRole)('owner'), storageHandler('test'));
    router.post('/storage/sync', (0, teams_js_1.requireTeamRole)('owner'), storageHandler('sync'));
    return router;
}
function teamDataServerGuard(req, res, next) {
    if ((0, teamDataServer_js_2.isTeamDataServer)() && (/^\/api\/(?:admin|teams|team-invites|team-applications)(?:\/|$)/.test(req.path) || /^\/api\/auth\/(?:login|register|adopt-cloud-session|local-plugin-session)(?:\/|$)/.test(req.path) || /^\/api\/me\/(?:active-team|team-workspace)/.test(req.path)))
        return res.status(403).json({ error: '账号和团队管理请通过平台进行，团队服务器仅提供业务数据服务' });
    next();
}
