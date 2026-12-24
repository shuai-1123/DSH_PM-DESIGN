import {saveStorage,storageConfig,storageStatus,syncTeamStorage,testStorage,validateStorage} from "../teamObjectStorage.js";
import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  addTeamMemberByUsername,
  createOrgTeam,
  getActiveTeamId,
  getTeam,
  getTeamRole,
  listTeamMembers,
  listTeamsForUser,
  removeTeamMember,
  renameTeam,
  requireTeamRole,
  teamRoleAtLeast,
  updateTeamMemberRole,
  type TeamRole,
} from "../teams.js";
import {
  ensureTeamSkillTemplates,
} from "../skillTemplates.js";
import { ensureTeamFlowForms } from "../userFlowForms.js";
import { mountTeamInviteManageRoutes } from "./teamInvites.js";

export const teamsRouter = Router();

teamsRouter.use(authMiddleware);

teamsRouter.get("/", (req, res) => {
  const teams = listTeamsForUser(req.user!.id);
  const activeTeamId = getActiveTeamId(req.user!.id);
  res.json({ teams, activeTeamId, canCreateTeam: !teams.some(t=>t.kind==='org'&&t.createdBy===req.user!.id), accountEdition: req.user!.edition });
});

teamsRouter.post("/", (req, res) => {
  try {
    const team = createOrgTeam(req.user!.id, String(req.body?.name || ""));
    // Business templates are initialized on the bound data server, not at the account service.
    res.json({ team });
  } catch (e) {
    res.status(e instanceof Error && e.message.includes("只能创建一个团队") ? 409 : 400).json({ error: e instanceof Error ? e.message : "创建失败" });
  }
});

teamsRouter.get("/:teamId/object-storage", requireTeamRole("owner", "admin", "member"), (req,res)=>{
  res.json(storageStatus(req.params.teamId,getTeamRole(req.params.teamId,req.user!.id)==="owner"));
});
teamsRouter.post("/:teamId/object-storage/test", requireTeamRole("owner"), async(req,res)=>{
  try {const c=validateStorage(req.body,storageConfig(req.params.teamId));await testStorage(c,req.params.teamId);res.json({ok:true});}
  catch(e){res.status(400).json({error:e instanceof Error?e.message:"连接测试失败"});}
});
teamsRouter.put("/:teamId/object-storage", requireTeamRole("owner"), async(req,res)=>{
  try {
    if(getTeam(req.params.teamId)?.kind!=="org")return res.status(400).json({error:"请先创建团队"});
    const c=validateStorage(req.body,storageConfig(req.params.teamId));await testStorage(c,req.params.teamId);
    saveStorage(req.params.teamId,c);
    try{await syncTeamStorage(req.params.teamId);}catch{/* Configuration persists and the durable queue retries; expose the failed status. */}
    res.json(storageStatus(req.params.teamId,true));
  }catch(e){res.status(400).json({error:e instanceof Error?e.message:"保存失败"});}
});
teamsRouter.post("/:teamId/object-storage/sync", requireTeamRole("owner"), async(req,res)=>{
  try {await syncTeamStorage(req.params.teamId);res.json(storageStatus(req.params.teamId,true));}
  catch(e){res.status(502).json({error:e instanceof Error?e.message:"同步失败"});}
});

teamsRouter.patch(
  "/:teamId",
  requireTeamRole("owner", "admin"),
  (req, res) => {
    try {
      const team = renameTeam(req.params.teamId, String(req.body?.name || ""));
      res.json({ team });
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : "更新失败" });
    }
  },
);

teamsRouter.get(
  "/:teamId/members",
  requireTeamRole("owner", "admin", "member"),
  (req, res) => {
    res.json({ members: listTeamMembers(req.params.teamId) });
  },
);

teamsRouter.post(
  "/:teamId/members",
  requireTeamRole("owner", "admin"),
  (req, res) => {
    try {
      const role = (String(req.body?.role || "member") as TeamRole) || "member";
      if (role !== "admin" && role !== "member") {
        return res.status(400).json({ error: "角色只能是 admin 或 member" });
      }
      const member = addTeamMemberByUsername(
        req.params.teamId,
        String(req.body?.username || ""),
        role,
      );
      res.json({ member });
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : "邀请失败" });
    }
  },
);

teamsRouter.patch(
  "/:teamId/members/:userId",
  requireTeamRole("owner", "admin"),
  (req, res) => {
    try {
      const actorRole = getTeamRole(req.params.teamId, req.user!.id);
      const role = String(req.body?.role || "") as TeamRole;
      if (role !== "admin" && role !== "member") {
        return res.status(400).json({ error: "角色只能是 admin 或 member" });
      }
      if (actorRole === "admin" && role === "admin") {
        return res.status(403).json({ error: "管理员不能任命其他管理员" });
      }
      updateTeamMemberRole(req.params.teamId, req.params.userId, role);
      res.json({ ok: true });
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : "更新失败" });
    }
  },
);

teamsRouter.delete(
  "/:teamId/members/:userId",
  requireTeamRole("owner", "admin"),
  (req, res) => {
    try {
      const actorRole = getTeamRole(req.params.teamId, req.user!.id)!;
      const targetRole = getTeamRole(req.params.teamId, req.params.userId);
      if (
        actorRole === "admin" &&
        targetRole &&
        teamRoleAtLeast(targetRole, "admin")
      ) {
        return res.status(403).json({ error: "管理员不能移除其他管理员" });
      }
      removeTeamMember(req.params.teamId, req.params.userId, req.user!.id);
      res.json({ ok: true });
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : "移除失败" });
    }
  },
);

mountTeamInviteManageRoutes(teamsRouter);

teamsRouter.get("/:teamId", requireTeamRole("owner", "admin", "member"), (req, res) => {
  const team = getTeam(req.params.teamId);
  if (!team) return res.status(404).json({ error: "团队不存在" });
  const role = getTeamRole(req.params.teamId, req.user!.id) || undefined;
  res.json({ team: { ...team, role } });
});
