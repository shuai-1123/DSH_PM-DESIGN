import {registerSharePublisherRoutes} from '../../../../../../src/share-publisher-server.mjs';
import {registerPreviewWindowRoutes} from '../../../../../../src/preview-window-server.mjs';
import {getMemberRole as previewMemberRole,requireProjectRole as previewProjectRole} from '../auth.js';
import {readCreatedProject} from '../../../../../../src/refresh-journal.mjs';
import {refreshJournal} from '../../../../../../src/refresh-journal.mjs';
import {rememberTeamServerSession, trustedTeamIdentity} from "../teamServerTrust.js";
import { ensurePersonalTeamId } from '../teams.js';
import { verifyReservationInvite } from '../reservations.js';
import { getDb } from '../db.js';
import { Router } from "express";
import {
  authMiddleware,
  findUserByUsername,
  registerUser,
  signToken,
  toAuthUser,
  upsertUserFromCloudProfile,
  verifyPassword,
  type AccountEdition,
} from "../auth.js";
import {
  cloudBaseFromHeader,
  CLOUD_DATA_HEADER,
  normalizeCloudBase,
  resolveCloudUser,
} from "../cloudDataBridge.js";
import {
  isValidLoginInviteCode,
  recordLoginInviteCodeUse,
} from "../loginInviteCodes.js";
import { isChinaMobile, normalizeChinaMobile } from "../phone.js";
import { ensureUserSkillTemplates } from "../skillTemplates.js";
import { ensureUserFlowForms } from "../userFlowForms.js";

export const authRouter = Router();

type LocalPluginSession = {
  token: string;
  userId: string;
  displayName: string;
  edition: AccountEdition;
  dataBaseUrl: string;
  workspace?: {teamId:string;serverId:string;teamName?:string};
  expiresAt: number;
};

let localPluginSession: LocalPluginSession | null = null;
const LOCAL_PLUGIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function isLoopbackRequest(req: Parameters<typeof authMiddleware>[0]) {
  const peer = String(req.socket.remoteAddress || "");
  const host = String(req.hostname || "").toLowerCase();
  return (
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(host)
  );
}

/**
 * The signed-in web app keeps one short-lived, in-memory handoff available to
 * native agent plugins. Nothing is persisted, and browser-originated reads are
 * rejected so another website cannot obtain the token through localhost/CORS.
 */
authRouter.post("/local-plugin-session/activate", authMiddleware, (req, res) => {
  if (!isLoopbackRequest(req)) {
    return res.status(403).json({ error: "仅本机 PM Design 可激活插件会话" });
  }
  const header = String(req.headers.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || !req.user) {
    return res.status(401).json({ error: "请先登录 PM Design" });
  }
  const requestedDataBase = normalizeCloudBase(req.body?.dataBaseUrl);
  if(requestedDataBase)return res.status(409).json({code:"HARNESS_LOCAL_STORAGE_ONLY",error:"DSH 插件只使用本地设计数据"});
  const workspace = requestedDataBase ? trustedTeamIdentity(requestedDataBase,token) : undefined;
  if(requestedDataBase && !workspace) return res.status(409).json({error:'无法确认当前团队，请重新选择团队后再使用插件'});
  localPluginSession = {
    workspace,
    token,
    userId: req.user.id,
    displayName: req.user.displayName,
    edition: req.user.edition === "team" && requestedDataBase ? "team" : "personal",
    dataBaseUrl: req.user.edition === "team" ? requestedDataBase : "",
    expiresAt: Date.now() + LOCAL_PLUGIN_SESSION_TTL_MS,
  };
  res.setHeader("Cache-Control", "no-store");
  res.json({ ok: true, expiresAt: localPluginSession.expiresAt });
});

authRouter.delete("/local-plugin-session/activate", authMiddleware, (req, res) => {
  if (localPluginSession?.userId === req.user?.id) localPluginSession = null;
  res.status(204).end();
});

authRouter.get("/local-plugin-session", (req, res) => {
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
  const localBaseUrl = `${req.protocol}://${req.get("host")}`;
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
authRouter.post('/trust-team-session',async(req,res)=>{
 if(!isLoopbackRequest(req))return res.status(403).json({error:'仅本机客户端可登记团队数据会话'});
 const base=cloudBaseFromHeader(req.body?.platformBase),session=req.body?.session;
 if(!base||!session?.token)return res.status(400).json({error:'无效的平台或团队会话'});
 try{
  const result=await fetch(`${base}/api/team-server/authorize`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:session.token}),redirect:'error',signal:AbortSignal.timeout(10000)});
  const authorized=await result.json() as any;
  if(!result.ok||authorized.server?.baseUrl!==session.baseUrl||authorized.server?.serverId!==session.serverId||authorized.team?.id!==session.teamId)throw new Error('团队会话校验失败');
  rememberTeamServerSession(session.baseUrl,session.token,authorized.expiresAt,{teamId:authorized.team.id,serverId:authorized.server.serverId,teamName:authorized.team.name,userId:authorized.user?.id});res.json({ok:true});
 }catch{res.status(403).json({error:'无法验证团队数据服务器，请检查平台连接或重新进入团队版'});}
});

authRouter.post("/register", (req, res) => {
  const { username, password, displayName } = req.body || {};
  const phone = normalizeChinaMobile(String(username || ""));
  if (!phone || !password) {
    return res.status(400).json({ error: "请填写手机号和密码" });
  }
  if (!isChinaMobile(phone)) {
    return res.status(400).json({ error: "请输入正确的中国大陆手机号" });
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: "密码至少 4 个字符" });
  }
  if (findUserByUsername(phone)) {
    return res.status(409).json({ error: "该手机号已注册" });
  }
  // Team edition is available by default; membership and server access remain checked separately.
  const ed: AccountEdition = "team";
  const user = registerUser(
    phone,
    String(password),
    String(displayName || phone),
    ed,
  );
  // 注册即初始化该用户的需求清单 / PRD Skill 模版与默认表单
  ensureUserSkillTemplates(user.id);
  ensureUserFlowForms(user.id);
  const token = signToken(user);
  res.json({ token, user });
});

authRouter.post("/login", (req, res) => {
  const { username, password, inviteCode } = req.body || {};
  const phone = normalizeChinaMobile(String(username || ""));
  const pass = String(password || "");
  const invite = String(inviteCode || "").trim();

  if (!phone) {
    return res.status(400).json({ error: "请填写手机号" });
  }
  if (!isChinaMobile(phone)) {
    return res.status(400).json({ error: "请输入正确的中国大陆手机号" });
  }
  if (!pass && !invite) {
    return res.status(400).json({ error: "请填写密码或邀请码" });
  }

  const row = findUserByUsername(phone);
  if (!row) {
    return res.status(401).json({ error: "手机号或密码/邀请码错误" });
  }

  let ok = false;
  let usedInvite = false;
  if (pass && verifyPassword(pass, row.passwordHash)) {
    ok = true;
  } else if (invite && verifyReservationInvite(getDb(), row.id, invite)) {
    ok = true;
  } else if (invite && isValidLoginInviteCode(invite)) {
    ok = true;
    usedInvite = true;
  }

  if (!ok) {
    return res.status(401).json({ error: "手机号或密码/邀请码错误" });
  }

  if (usedInvite) {
    recordLoginInviteCodeUse(invite);
  }

  const user = toAuthUser({
    id: row.id,
    username: row.username,
    displayName: row.displayName,
  });
  ensurePersonalTeamId(user.id);
  // 登录时补齐模版（兼容老账号）
  ensureUserSkillTemplates(user.id);
  ensureUserFlowForms(user.id);
  res.json({ token: signToken(user), user });
});

/**
 * 个人版：云端登录成功后，把云端账号镜像到本机并签发本机 JWT。
 * 之后需求/对话读写都走本机库，不再挂云端数据桥。
 */
authRouter.post("/adopt-cloud-session", async (req, res) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return res.status(401).json({ error: "请先完成云端登录" });
  }
  const cloudBase =
    cloudBaseFromHeader(typeof req.body?.cloudBase === "string" ? req.body.cloudBase : undefined) ||
    cloudBaseFromHeader(req.headers[CLOUD_DATA_HEADER]);
  if (!cloudBase) {
    return res.status(400).json({ error: "缺少云端地址" });
  }
  try {
    const cloudUser = await resolveCloudUser(cloudBase, token);
    const user = upsertUserFromCloudProfile({
      id: cloudUser.id,
      username: cloudUser.username,
      displayName: cloudUser.displayName,
      accountRole: cloudUser.accountRole,
      edition: "personal", // HARNESS_LOCAL_DATA: identity is remote; design storage is local.
    });
    const personalTeamId=ensurePersonalTeamId(user.id);
    getDb().prepare("UPDATE users SET active_team_id=? WHERE id=?").run(personalTeamId,user.id);
    ensureUserSkillTemplates(user.id);
    ensureUserFlowForms(user.id);
    res.json({ token: signToken(user), user });
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : "云端登录校验失败",
    });
  }
});

authRouter.get("/me", authMiddleware, (req, res) => {
  ensureUserSkillTemplates(req.user!.id);
  ensureUserFlowForms(req.user!.id);
  res.json({ user: req.user });
});

// HARNESS_REFRESH_UPDATES
authRouter.get('/local-plugin-session/updates',authMiddleware,(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!isLoopbackRequest(req)||!localPluginSession||localPluginSession.expiresAt<=Date.now()||localPluginSession.userId!==req.user?.id)return res.status(409).json({error:'请在当前插件内重新连接工具'});
 const projectId=String(req.query.projectId||'');if(!projectId||projectId.length>200)return res.status(400).json({error:'设计标识无效'});
 const identity={user:{id:localPluginSession.userId,edition:localPluginSession.edition},workspace:localPluginSession.workspace,baseUrl:localPluginSession.dataBaseUrl||req.protocol+'://'+req.get('host')};
 res.json({update:refreshJournal.read(identity,projectId)});
});

// HARNESS_CREATED_PROJECT
authRouter.get('/local-plugin-session/created',authMiddleware,(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!isLoopbackRequest(req)||!localPluginSession||localPluginSession.expiresAt<=Date.now()||localPluginSession.userId!==req.user?.id)return res.status(409).json({error:'请在当前插件内重新连接工具'});
 const sessionId=String(req.query.sessionId||'');if(!sessionId||sessionId.length>200)return res.status(400).json({error:'会话标识无效'});
 const identity={user:{id:localPluginSession.userId,edition:localPluginSession.edition},workspace:localPluginSession.workspace,baseUrl:localPluginSession.dataBaseUrl||req.protocol+'://'+req.get('host')};
 res.json({created:readCreatedProject(identity,sessionId)});
});

// HARNESS_PREVIEW_WINDOW
registerPreviewWindowRoutes(authRouter,{authMiddleware,requireProjectRole:previewProjectRole,getMemberRole:previewMemberRole,isLoopbackRequest,currentSession:()=>localPluginSession});

registerSharePublisherRoutes(authRouter,authMiddleware);
