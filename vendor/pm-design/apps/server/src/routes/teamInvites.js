"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.teamInvitesAuthRouter = exports.teamInvitesPublicRouter = void 0;
exports.mountTeamInviteManageRoutes = mountTeamInviteManageRoutes;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var teams_js_1 = require("../teams.js");
/**
 * 公开：预览邀请（无需登录）
 * 注意路径为 /api/team-invites，与文档分享 /api/share 完全分离。
 */
exports.teamInvitesPublicRouter = (0, express_1.Router)();
exports.teamInvitesPublicRouter.get("/:token", function (req, res) {
    var info = (0, teams_js_1.getTeamInvitePublic)(String(req.params.token || ""));
    if (!info.ok) {
        return res.status(404).json({ error: info.error || "邀请链接无效" });
    }
    res.json({
        teamId: info.teamId,
        teamName: info.teamName,
        role: info.role,
        expiresAt: info.expiresAt,
    });
});
/** 需登录：接受邀请 */
exports.teamInvitesAuthRouter = (0, express_1.Router)();
exports.teamInvitesAuthRouter.use(auth_js_1.authMiddleware);
exports.teamInvitesAuthRouter.post("/:token/accept", function (req, res) {
    try {
        var result = (0, teams_js_1.acceptTeamInvite)(String(req.params.token || ""), req.user.id);
        res.json({
            ok: true,
            alreadyMember: result.alreadyMember,
            team: result.team,
            role: result.role,
            activeTeamId: (0, teams_js_1.getActiveTeamId)(req.user.id),
            joined: true,
        });
    }
    catch (e) {
        res.status(400).json({
            error: e instanceof Error ? e.message : "加入失败",
        });
    }
});
/** 挂在 /api/teams/:teamId/invites 上，由 teamsRouter 使用 */
function mountTeamInviteManageRoutes(router) {
    router.get("/:teamId/invites", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
        res.json({ invites: (0, teams_js_1.listTeamInvites)(req.params.teamId) });
    });
    router.post("/:teamId/invites", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
        var _a, _b, _c;
        try {
            var regenerate = Boolean((_a = req.body) === null || _a === void 0 ? void 0 : _a.regenerate);
            var role = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.role) || "member") === "admin" ? "admin" : "member";
            var invite = (0, teams_js_1.createOrGetTeamInvite)(req.params.teamId, req.user.id, {
                role: role,
                regenerate: regenerate,
                username: (_c = req.body) === null || _c === void 0 ? void 0 : _c.username,
            });
            res.json({ invite: invite });
        }
        catch (e) {
            res.status(400).json({
                error: e instanceof Error ? e.message : "生成失败",
            });
        }
    });
    router.delete("/:teamId/invites/:token", (0, teams_js_1.requireTeamRole)("owner", "admin"), function (req, res) {
        try {
            (0, teams_js_1.revokeTeamInvite)(req.params.teamId, req.params.token);
            res.json({ ok: true });
        }
        catch (e) {
            res.status(400).json({
                error: e instanceof Error ? e.message : "撤销失败",
            });
        }
    });
}
