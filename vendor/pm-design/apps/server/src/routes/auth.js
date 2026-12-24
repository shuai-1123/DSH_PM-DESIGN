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
exports.authRouter = void 0;
var teamServerTrust_js_1 = require("../teamServerTrust.js");
var teams_js_1 = require("../teams.js");
var reservations_js_1 = require("../reservations.js");
var db_js_1 = require("../db.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var cloudDataBridge_js_1 = require("../cloudDataBridge.js");
var loginInviteCodes_js_1 = require("../loginInviteCodes.js");
var phone_js_1 = require("../phone.js");
var skillTemplates_js_1 = require("../skillTemplates.js");
var userFlowForms_js_1 = require("../userFlowForms.js");
exports.authRouter = (0, express_1.Router)();
var localPluginSession = null;
var LOCAL_PLUGIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
function isLoopbackRequest(req) {
    var peer = String(req.socket.remoteAddress || "");
    var host = String(req.hostname || "").toLowerCase();
    return (["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer) &&
        ["localhost", "127.0.0.1", "[::1]"].includes(host));
}
/**
 * The signed-in web app keeps one short-lived, in-memory handoff available to
 * native agent plugins. Nothing is persisted, and browser-originated reads are
 * rejected so another website cannot obtain the token through localhost/CORS.
 */
exports.authRouter.post("/local-plugin-session/activate", auth_js_1.authMiddleware, function (req, res) {
    var _a;
    if (!isLoopbackRequest(req)) {
        return res.status(403).json({ error: "仅本机 PM Design 可激活插件会话" });
    }
    var header = String(req.headers.authorization || "");
    var token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token || !req.user) {
        return res.status(401).json({ error: "请先登录 PM Design" });
    }
    var requestedDataBase = (0, cloudDataBridge_js_1.normalizeCloudBase)((_a = req.body) === null || _a === void 0 ? void 0 : _a.dataBaseUrl);
    var workspace = requestedDataBase ? (0, teamServerTrust_js_1.trustedTeamIdentity)(requestedDataBase, token) : undefined;
    if (requestedDataBase && !workspace)
        return res.status(409).json({ error: '无法确认当前团队，请重新选择团队后再使用插件' });
    localPluginSession = {
        workspace: workspace,
        token: token,
        userId: req.user.id,
        displayName: req.user.displayName,
        edition: req.user.edition === "team" && requestedDataBase ? "team" : "personal",
        dataBaseUrl: req.user.edition === "team" ? requestedDataBase : "",
        expiresAt: Date.now() + LOCAL_PLUGIN_SESSION_TTL_MS,
    };
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, expiresAt: localPluginSession.expiresAt });
});
exports.authRouter.delete("/local-plugin-session/activate", auth_js_1.authMiddleware, function (req, res) {
    var _a;
    if ((localPluginSession === null || localPluginSession === void 0 ? void 0 : localPluginSession.userId) === ((_a = req.user) === null || _a === void 0 ? void 0 : _a.id))
        localPluginSession = null;
    res.status(204).end();
});
exports.authRouter.get("/local-plugin-session", function (req, res) {
    if (!isLoopbackRequest(req)) {
        return res.status(403).json({ error: "仅本机插件可建立会话" });
    }
    // Native MCP clients do not send Origin. Browser fetch always does, which
    // prevents a malicious website from reading this local bearer token.
    if (req.headers.origin || req.get("X-PM-Design-Plugin") !== "agent-plugin") {
        return res.status(403).json({ error: "无效的本机插件请求" });
    }
    if (!localPluginSession || localPluginSession.expiresAt <= Date.now()) {
        localPluginSession = null;
        return res.status(409).json({
            error: "PM Design 尚未激活插件会话，请打开并登录正在运行的 PM Design",
        });
    }
    var localBaseUrl = "".concat(req.protocol, "://").concat(req.get("host"));
    res.setHeader("Cache-Control", "no-store");
    res.json({
        workspace: localPluginSession.workspace,
        token: localPluginSession.token,
        baseUrl: localPluginSession.dataBaseUrl || localBaseUrl,
        user: {
            id: localPluginSession.userId,
            displayName: localPluginSession.displayName,
            edition: localPluginSession.edition,
        },
        expiresAt: localPluginSession.expiresAt,
    });
});
/** Register only a session verified by the trusted account platform; never trust a client URL. */
exports.authRouter.post('/trust-team-session', function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var base, session, result, authorized, _a;
    var _b, _c, _d, _e, _f, _g;
    return __generator(this, function (_h) {
        switch (_h.label) {
            case 0:
                if (!isLoopbackRequest(req))
                    return [2 /*return*/, res.status(403).json({ error: '仅本机客户端可登记团队数据会话' })];
                base = (0, cloudDataBridge_js_1.cloudBaseFromHeader)((_b = req.body) === null || _b === void 0 ? void 0 : _b.platformBase), session = (_c = req.body) === null || _c === void 0 ? void 0 : _c.session;
                if (!base || !(session === null || session === void 0 ? void 0 : session.token))
                    return [2 /*return*/, res.status(400).json({ error: '无效的平台或团队会话' })];
                _h.label = 1;
            case 1:
                _h.trys.push([1, 4, , 5]);
                return [4 /*yield*/, fetch("".concat(base, "/api/team-server/authorize"), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: session.token }), redirect: 'error', signal: AbortSignal.timeout(10000) })];
            case 2:
                result = _h.sent();
                return [4 /*yield*/, result.json()];
            case 3:
                authorized = _h.sent();
                if (!result.ok || ((_d = authorized.server) === null || _d === void 0 ? void 0 : _d.baseUrl) !== session.baseUrl || ((_e = authorized.server) === null || _e === void 0 ? void 0 : _e.serverId) !== session.serverId || ((_f = authorized.team) === null || _f === void 0 ? void 0 : _f.id) !== session.teamId)
                    throw new Error('团队会话校验失败');
                (0, teamServerTrust_js_1.rememberTeamServerSession)(session.baseUrl, session.token, authorized.expiresAt, { teamId: authorized.team.id, serverId: authorized.server.serverId, teamName: authorized.team.name, userId: (_g = authorized.user) === null || _g === void 0 ? void 0 : _g.id });
                res.json({ ok: true });
                return [3 /*break*/, 5];
            case 4:
                _a = _h.sent();
                res.status(403).json({ error: '无法验证团队数据服务器，请检查平台连接或重新进入团队版' });
                return [3 /*break*/, 5];
            case 5: return [2 /*return*/];
        }
    });
}); });
exports.authRouter.post("/register", function (req, res) {
    var _a = req.body || {}, username = _a.username, password = _a.password, displayName = _a.displayName;
    var phone = (0, phone_js_1.normalizeChinaMobile)(String(username || ""));
    if (!phone || !password) {
        return res.status(400).json({ error: "请填写手机号和密码" });
    }
    if (!(0, phone_js_1.isChinaMobile)(phone)) {
        return res.status(400).json({ error: "请输入正确的中国大陆手机号" });
    }
    if (String(password).length < 4) {
        return res.status(400).json({ error: "密码至少 4 个字符" });
    }
    if ((0, auth_js_1.findUserByUsername)(phone)) {
        return res.status(409).json({ error: "该手机号已注册" });
    }
    // Team edition is available by default; membership and server access remain checked separately.
    var ed = "team";
    var user = (0, auth_js_1.registerUser)(phone, String(password), String(displayName || phone), ed);
    // 注册即初始化该用户的需求清单 / PRD Skill 模版与默认表单
    (0, skillTemplates_js_1.ensureUserSkillTemplates)(user.id);
    (0, userFlowForms_js_1.ensureUserFlowForms)(user.id);
    var token = (0, auth_js_1.signToken)(user);
    res.json({ token: token, user: user });
});
exports.authRouter.post("/login", function (req, res) {
    var _a = req.body || {}, username = _a.username, password = _a.password, inviteCode = _a.inviteCode;
    var phone = (0, phone_js_1.normalizeChinaMobile)(String(username || ""));
    var pass = String(password || "");
    var invite = String(inviteCode || "").trim();
    if (!phone) {
        return res.status(400).json({ error: "请填写手机号" });
    }
    if (!(0, phone_js_1.isChinaMobile)(phone)) {
        return res.status(400).json({ error: "请输入正确的中国大陆手机号" });
    }
    if (!pass && !invite) {
        return res.status(400).json({ error: "请填写密码或邀请码" });
    }
    var row = (0, auth_js_1.findUserByUsername)(phone);
    if (!row) {
        return res.status(401).json({ error: "手机号或密码/邀请码错误" });
    }
    var ok = false;
    var usedInvite = false;
    if (pass && (0, auth_js_1.verifyPassword)(pass, row.passwordHash)) {
        ok = true;
    }
    else if (invite && (0, reservations_js_1.verifyReservationInvite)((0, db_js_1.getDb)(), row.id, invite)) {
        ok = true;
    }
    else if (invite && (0, loginInviteCodes_js_1.isValidLoginInviteCode)(invite)) {
        ok = true;
        usedInvite = true;
    }
    if (!ok) {
        return res.status(401).json({ error: "手机号或密码/邀请码错误" });
    }
    if (usedInvite) {
        (0, loginInviteCodes_js_1.recordLoginInviteCodeUse)(invite);
    }
    var user = (0, auth_js_1.toAuthUser)({
        id: row.id,
        username: row.username,
        displayName: row.displayName,
    });
    (0, teams_js_1.ensurePersonalTeamId)(user.id);
    // 登录时补齐模版（兼容老账号）
    (0, skillTemplates_js_1.ensureUserSkillTemplates)(user.id);
    (0, userFlowForms_js_1.ensureUserFlowForms)(user.id);
    res.json({ token: (0, auth_js_1.signToken)(user), user: user });
});
/**
 * 个人版：云端登录成功后，把云端账号镜像到本机并签发本机 JWT。
 * 之后需求/对话读写都走本机库，不再挂云端数据桥。
 */
exports.authRouter.post("/adopt-cloud-session", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var header, token, cloudBase, cloudUser, user, personalTeamId, err_1;
    var _a;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                header = req.headers.authorization;
                token = (header === null || header === void 0 ? void 0 : header.startsWith("Bearer ")) ? header.slice(7) : "";
                if (!token) {
                    return [2 /*return*/, res.status(401).json({ error: "请先完成云端登录" })];
                }
                cloudBase = (0, cloudDataBridge_js_1.cloudBaseFromHeader)(typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.cloudBase) === "string" ? req.body.cloudBase : undefined) ||
                    (0, cloudDataBridge_js_1.cloudBaseFromHeader)(req.headers[cloudDataBridge_js_1.CLOUD_DATA_HEADER]);
                if (!cloudBase) {
                    return [2 /*return*/, res.status(400).json({ error: "缺少云端地址" })];
                }
                _b.label = 1;
            case 1:
                _b.trys.push([1, 3, , 4]);
                return [4 /*yield*/, (0, cloudDataBridge_js_1.resolveCloudUser)(cloudBase, token)];
            case 2:
                cloudUser = _b.sent();
                user = (0, auth_js_1.upsertUserFromCloudProfile)({
                    id: cloudUser.id,
                    username: cloudUser.username,
                    displayName: cloudUser.displayName,
                    accountRole: cloudUser.accountRole,
                    edition: cloudUser.edition || "personal",
                });
                personalTeamId = (0, teams_js_1.ensurePersonalTeamId)(user.id);
                (0, db_js_1.getDb)().prepare("UPDATE users SET active_team_id=? WHERE id=?").run(personalTeamId, user.id);
                (0, skillTemplates_js_1.ensureUserSkillTemplates)(user.id);
                (0, userFlowForms_js_1.ensureUserFlowForms)(user.id);
                res.json({ token: (0, auth_js_1.signToken)(user), user: user });
                return [3 /*break*/, 4];
            case 3:
                err_1 = _b.sent();
                res.status(401).json({
                    error: err_1 instanceof Error ? err_1.message : "云端登录校验失败",
                });
                return [3 /*break*/, 4];
            case 4: return [2 /*return*/];
        }
    });
}); });
exports.authRouter.get("/me", auth_js_1.authMiddleware, function (req, res) {
    (0, skillTemplates_js_1.ensureUserSkillTemplates)(req.user.id);
    (0, userFlowForms_js_1.ensureUserFlowForms)(req.user.id);
    res.json({ user: req.user });
});
