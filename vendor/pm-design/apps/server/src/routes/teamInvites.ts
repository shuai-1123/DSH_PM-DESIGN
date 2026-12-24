import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  acceptTeamInvite,
  getActiveTeamId,
  createOrGetTeamInvite,
  getTeamInvitePublic,
  listTeamInvites,
  requireTeamRole,
  revokeTeamInvite,
} from "../teams.js";

/**
 * 公开：预览邀请（无需登录）
 * 注意路径为 /api/team-invites，与文档分享 /api/share 完全分离。
 */
export const teamInvitesPublicRouter = Router();

teamInvitesPublicRouter.get("/:token", (req, res) => {
  const info = getTeamInvitePublic(String(req.params.token || ""));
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
export const teamInvitesAuthRouter = Router();
teamInvitesAuthRouter.use(authMiddleware);

teamInvitesAuthRouter.post("/:token/accept", (req, res) => {
  try {
    const result = acceptTeamInvite(
      String(req.params.token || ""),
      req.user!.id,
    );
    res.json({
      ok: true,
      alreadyMember: result.alreadyMember,
      team: result.team,
      role: result.role,
      activeTeamId: getActiveTeamId(req.user!.id),
      joined: true,
    });
  } catch (e) {
    res.status(400).json({
      error: e instanceof Error ? e.message : "加入失败",
    });
  }
});

/** 挂在 /api/teams/:teamId/invites 上，由 teamsRouter 使用 */
export function mountTeamInviteManageRoutes(router: Router) {
  router.get(
    "/:teamId/invites",
    requireTeamRole("owner", "admin"),
    (req, res) => {
      res.json({ invites: listTeamInvites(req.params.teamId) });
    },
  );

  router.post(
    "/:teamId/invites",
    requireTeamRole("owner", "admin"),
    (req, res) => {
      try {
        const regenerate = Boolean(req.body?.regenerate);
        const role =
          String(req.body?.role || "member") === "admin" ? "admin" : "member";
        const invite = createOrGetTeamInvite(req.params.teamId, req.user!.id, {
          role,
          regenerate,
          username: req.body?.username,
        });
        res.json({ invite });
      } catch (e) {
        res.status(400).json({
          error: e instanceof Error ? e.message : "生成失败",
        });
      }
    },
  );

  router.delete(
    "/:teamId/invites/:token",
    requireTeamRole("owner", "admin"),
    (req, res) => {
      try {
        revokeTeamInvite(req.params.teamId, req.params.token);
        res.json({ ok: true });
      } catch (e) {
        res.status(400).json({
          error: e instanceof Error ? e.message : "撤销失败",
        });
      }
    },
  );
}
