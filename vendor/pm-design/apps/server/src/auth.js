"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.signToken = signToken;
exports.getUserAccountRole = getUserAccountRole;
exports.normalizeAccountEdition = normalizeAccountEdition;
exports.getUserEdition = getUserEdition;
exports.toAuthUser = toAuthUser;
exports.authMiddleware = authMiddleware;
exports.requireAccountAdmin = requireAccountAdmin;
exports.registerUser = registerUser;
exports.upsertUserFromCloudProfile = upsertUserFromCloudProfile;
exports.findUserByUsername = findUserByUsername;
exports.getMemberRole = getMemberRole;
exports.requireProjectRole = requireProjectRole;
exports.canEdit = canEdit;
var teamReadRetry_js_1 = require("./teamReadRetry.js");
var teamDataServer_js_1 = require("./teamDataServer.js");
var bcryptjs_1 = require("bcryptjs");
var jsonwebtoken_1 = require("jsonwebtoken");
var nanoid_1 = require("nanoid");
var config_js_1 = require("./config.js");
var db_js_1 = require("./db.js");
var teams_js_1 = require("./teams.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
function hashPassword(password) {
    return bcryptjs_1.default.hashSync(password, 10);
}
function verifyPassword(password, hash) {
    return bcryptjs_1.default.compareSync(password, hash);
}
function signToken(user) {
    return jsonwebtoken_1.default.sign(user, config_js_1.JWT_SECRET, { expiresIn: "7d" });
}
function getUserAccountRole(userId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT account_role as accountRole FROM users WHERE id = ?")
        .get(userId);
    return (row === null || row === void 0 ? void 0 : row.accountRole) === "admin" ? "admin" : "user";
}
function normalizeAccountEdition(raw) {
    return String(raw || "").trim() === "team" ? "team" : "personal";
}
function getUserEdition(userId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT edition FROM users WHERE id = ?")
        .get(userId);
    return normalizeAccountEdition(row === null || row === void 0 ? void 0 : row.edition);
}
function toAuthUser(row) {
    return {
        id: row.id,
        username: row.username,
        displayName: row.displayName,
        accountRole: getUserAccountRole(row.id),
        edition: getUserEdition(row.id),
    };
}
function authMiddleware(req, res, next) {
    var header = req.headers.authorization;
    var queryToken = typeof req.query.token === "string" ? req.query.token : "";
    var token = (header === null || header === void 0 ? void 0 : header.startsWith("Bearer ")) ? header.slice(7) : queryToken;
    if (!token) {
        return res.status(401).json({ error: "请先登录" });
    }
    if ((0, teamDataServer_js_1.isTeamDataServer)()) {
        void (0, teamDataServer_js_1.authenticateDeploymentToken)(token).then(function (user) { req.user = user; next(); }).catch(function () { return res.status(401).json({ error: '团队会话已过期、成员资格被移除或账号服务不可用' }); });
        return;
    }
    var cloudBase = (0, cloudDataBridge_js_1.cloudBaseFromHeader)(req.headers[cloudDataBridge_js_1.CLOUD_DATA_HEADER], token);
    try {
        var payload = jsonwebtoken_1.default.verify(token, config_js_1.JWT_SECRET);
        // 每次请求从库刷新角色/版本，避免改权限后等 JWT 过期
        req.user = {
            id: payload.id,
            username: payload.username,
            displayName: payload.displayName,
            accountRole: getUserAccountRole(payload.id),
            edition: getUserEdition(payload.id),
        };
        if (cloudBase) {
            req.cloudDataBase = cloudBase;
            req.cloudToken = token;
        }
        next();
        return;
    }
    catch (_a) {
        /* 本机 JWT 无效时，尝试用云端鉴权（混合模式） */
    }
    if (!cloudBase) {
        return res.status(401).json({ error: "登录已过期，请重新登录" });
    }
    void (0, cloudDataBridge_js_1.resolveCloudUser)(cloudBase, token)
        .then(function (user) {
        req.user = {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            accountRole: user.accountRole === "admin" ? "admin" : "user",
            edition: user.edition === "team" ? "team" : "personal",
        };
        req.cloudDataBase = cloudBase;
        req.cloudToken = token;
        next();
    })
        .catch(function (err) {
        res.status((0, teamReadRetry_js_1.isTeamNetworkFailure)(err) ? 503 : 401).json({
            error: err instanceof Error ? err.message : "登录已过期，请重新登录",
        });
    });
}
function requireAccountAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: "请先登录" });
    }
    var role = getUserAccountRole(req.user.id);
    req.user.accountRole = role;
    if (role !== "admin") {
        return res.status(403).json({ error: "需要管理员账号" });
    }
    next();
}
function registerUser(username, password, displayName, edition) {
    if (edition === void 0) { edition = "team"; }
    var db = (0, db_js_1.getDb)();
    var id = (0, nanoid_1.nanoid)();
    var createdAt = (0, db_js_1.nowIso)();
    var ed = normalizeAccountEdition(edition);
    db.prepare("INSERT INTO users (id, username, password_hash, display_name, created_at, account_role, edition)\n     VALUES (?, ?, ?, ?, ?, 'user', ?)").run(id, username, hashPassword(password), displayName || username, createdAt, ed);
    (0, teams_js_1.ensurePersonalTeamId)(id);
    return toAuthUser({
        id: id,
        username: username,
        displayName: displayName || username,
    });
}
/**
 * 云端登录后在本机落一份账号镜像：个人版数据走本地库，JWT 改签本机密钥。
 * 已存在同手机号则更新展示名/版本，保留本地 user id（需求数据不丢）。
 */
function upsertUserFromCloudProfile(input) {
    var _a;
    var db = (0, db_js_1.getDb)();
    var phone = String(input.username || "").trim();
    if (!phone)
        throw new Error("云端账号缺少手机号");
    var edition = normalizeAccountEdition((_a = input.edition) !== null && _a !== void 0 ? _a : "personal");
    var accountRole = input.accountRole === "admin" ? "admin" : "user";
    var displayName = String(input.displayName || phone).trim() || phone;
    var existing = findUserByUsername(phone);
    if (existing) {
        db.prepare("UPDATE users SET display_name = ?, account_role = ?, edition = ? WHERE id = ?").run(displayName, accountRole, edition, existing.id);
        (0, teams_js_1.ensurePersonalTeamId)(existing.id);
        return toAuthUser({
            id: existing.id,
            username: existing.username,
            displayName: displayName,
        });
    }
    var id = String(input.id || "").trim() || (0, nanoid_1.nanoid)();
    var createdAt = (0, db_js_1.nowIso)();
    // 个人版日常走云端登录；本地放不可用密码占位，避免空哈希
    var placeholder = hashPassword("cloud-only:".concat(id, ":").concat((0, nanoid_1.nanoid)()));
    db.prepare("INSERT INTO users (id, username, password_hash, display_name, created_at, account_role, edition)\n     VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, phone, placeholder, displayName, createdAt, accountRole, edition);
    (0, teams_js_1.ensurePersonalTeamId)(id);
    return toAuthUser({ id: id, username: phone, displayName: displayName });
}
function findUserByUsername(username) {
    return (0, db_js_1.getDb)()
        .prepare("SELECT id, username, password_hash as passwordHash, display_name as displayName,\n              account_role as accountRole, edition\n       FROM users WHERE username = ?")
        .get(username);
}
function getMemberRole(projectId, userId) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT role FROM project_members WHERE project_id = ? AND user_id = ?")
        .get(projectId, userId);
    if (row === null || row === void 0 ? void 0 : row.role)
        return row.role;
    var shared = (0, db_js_1.getDb)().prepare("SELECT m.role FROM projects p JOIN teams t ON t.id=p.team_id AND t.kind='org' JOIN team_members m ON m.team_id=t.id WHERE p.id=? AND m.user_id=?").get(projectId, userId);
    return shared ? 'editor' : null;
}
function requireProjectRole() {
    var allowed = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        allowed[_i] = arguments[_i];
    }
    return function (req, res, next) {
        var projectId = req.params.projectId || req.params.id;
        if (!req.user || !projectId) {
            return res.status(401).json({ error: "未授权" });
        }
        var finish = function (role) {
            if (!role || !allowed.includes(role)) {
                return res.status(403).json({ error: "没有权限执行此操作" });
            }
            req.projectRole = role;
            next();
        };
        // 混合模式：成员关系在云端库，本机 SQLite 没有该项目
        if (req.cloudDataBase && req.cloudToken) {
            void (0, cloudDataBridge_js_1.resolveCloudProjectRole)(req.cloudDataBase, req.cloudToken, projectId)
                .then(finish)
                .catch(function (err) {
                res.status((0, teamReadRetry_js_1.isTeamNetworkFailure)(err) ? 503 : 403).json({ error: (0, teamReadRetry_js_1.isTeamNetworkFailure)(err) ? "团队服务器连接暂时不可用，请稍后重试" : "没有权限执行此操作" });
            });
            return;
        }
        finish(getMemberRole(projectId, userIdSafe(req)));
    };
}
function userIdSafe(req) {
    return req.user.id;
}
function canEdit(role) {
    return role === "owner" || role === "editor";
}
