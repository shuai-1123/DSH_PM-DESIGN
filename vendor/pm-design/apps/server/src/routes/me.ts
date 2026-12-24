import {issueTeamDataSession,checkTeamDataServerConnection} from "../teamDataServer.js";
import { DATA_DIR, ROOT } from "../config.js";
import path from "node:path";
import { Router } from "express";
import {enterTeamWorkspace,TeamWorkspaceError} from "../teamWorkspace.js";
import { authMiddleware, getUserEdition } from "../auth.js";
import {
  getActiveTeamId,
  getTeam,
  listTeamsForUser,
  setActiveTeamId,
} from "../teams.js";
import { ensureTeamSkillTemplates } from "../skillTemplates.js";
import { ensureTeamFlowForms } from "../userFlowForms.js";

export function createMeRouter(checkConnection=checkTeamDataServerConnection){
const meRouter = Router();

meRouter.use(authMiddleware);

meRouter.get("/data-storage", (req, res) => {
  if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress || "") ||
      !["localhost", "127.0.0.1", "[::1]"].includes(req.hostname)) {
    return res.status(403).json({ error: "仅本机浏览器可查看本地存储目录" });
  }
  res.json({ path: DATA_DIR, defaultPath: path.join(ROOT, "data"), custom: DATA_DIR !== path.join(ROOT, "data"), envLocked: Boolean(process.env.PM_DESIGN_DATA_DIR) });
});


meRouter.get("/teams", (req, res) => {
  const teams = listTeamsForUser(req.user!.id);
  const activeTeamId = getActiveTeamId(req.user!.id);
  res.json({ teams, activeTeamId });
});

// Both the new edition selector and legacy team switchers share the same server gate.
meRouter.put(["/active-team", "/team-workspace"], async (req, res) => {
  try {
    const teamId = String(req.body?.teamId || "").trim();
    if (!teamId) return res.status(400).json({ error: "请选择团队" });
    const target=getTeam(teamId);
    if(req.path==='/team-workspace'&&target?.kind!=='org')return res.status(400).json({error:'请选择组织团队'});
    const team=target?.kind==='personal'?setActiveTeamId(req.user!.id,teamId):await enterTeamWorkspace(req.user!.id,teamId,checkConnection);
    if(team.kind==='personal'){ensureTeamSkillTemplates(team.id, req.user!.id);ensureTeamFlowForms(team.id, req.user!.id);}
    res.json({ ...(team.kind==='org'?{dataServer:issueTeamDataSession(req.user!.id,team.id)}:{}), team, activeTeamId: team.id, workspaceEdition: team.kind==='org'?'team':'personal', user:{...req.user!,edition:getUserEdition(req.user!.id)} });
  } catch (e) {
    res.status(e instanceof TeamWorkspaceError?e.status:400).json({ error: e instanceof Error ? e.message : "切换失败" });
  }
});

return meRouter;
}
export const meRouter=createMeRouter();
