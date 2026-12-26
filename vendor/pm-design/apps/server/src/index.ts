import {registerUpdateRelay} from '../../../../../src/update-relay.mjs';
import {migrateLegacyPrototypeProjects} from './prototypeLegacyMigration';
import {prototypeCanvasRouter} from './routes/prototypeCanvas.js';
import {requirementCollectionRouter} from './routes/requirementCollection.js';
import {startCollectionScheduler} from './requirementCollection.js';
import {MAX_DOCUMENT_REQUEST_BYTES} from '../../desktop/src/contentLimits.cjs';
import {helpCenterRouter,adminHelpCenterRouter} from './routes/helpCenter.js';
import {teamServerRouter,createTeamServerSettingsRouter,teamDataServerGuard} from "./routes/teamDataServer.js";
import {isTeamDataServer,platformBase} from "./teamDataServer.js";
import {startTeamStorageSync} from "./teamObjectStorage.js";
import {systemSkillsRouter} from './routes/systemSkills.js';
import {messageChannelsRouter} from "./routes/messageChannels.js";
import {restoreChannels} from "./messageChannels/runtime.js";
import {drawingsRouter} from "./routes/drawings.js";
import {requirementPoolRouter} from './routes/requirementPool.js';
import {adminNewsRouter,newsRouter} from './routes/newsHub.js';
import {xiaopGatewayRouter} from './routes/xiaopGateway.js';
import { xiaopRouter } from './routes/xiaop.js';
import { teamApplicationsRouter, adminTeamApplicationsRouter } from "./routes/teamApplications.js";
import { adminAccountsRouter } from './routes/adminAccounts.js';
import { reservationsRouter, adminReservationsRouter } from './routes/reservations.js';
import cors from "cors";
import express from "express";
import path from "node:path";
import { DATA_DIR, DB_PATH, HOST, PORT, WEB_DIST_DIR } from "./config.js";
import { initDb, markInterruptedChatRunsAfterServerStart } from "./db.js";
import { backupDatabase } from "./dbBackup.js";
import { prunePrototypeSourceHistoriesInBackground } from "./prototypeSource.js";
import { seedInviteCodesFromEnv } from "./loginInviteCodes.js";
import { authRouter } from "./routes/auth.js";
import { agentsRouter } from "./routes/agents.js";
import { usageRouter } from "./routes/usage.js";
import { generateRouter } from "./routes/generate.js";
import { presenceRouter } from "./routes/presence.js";
import { projectsRouter } from "./routes/projects.js";
import { versionsRouter } from "./routes/versions.js";
import { flowRouter } from "./routes/flow.js";
import { chatRouter } from "./routes/chat.js";
import { skillTemplatesRouter } from "./routes/skillTemplates.js";
import { styleTemplatesRouter } from "./routes/styleTemplates.js";
import { prototypeLibraryRouter } from "./routes/prototypeLibrary.js";
import { figmaPluginRouter } from "./routes/figmaPlugin.js";
import { accountSkillTemplatesRouter } from "./routes/accountSkillTemplates.js";
import { accountFlowFormsRouter } from "./routes/accountFlowForms.js";
import {
  knowledgeRouter,
  attachmentsRouter,
} from "./routes/knowledge.js";
import {
  shareProjectRouter,
  sharePublicRouter,
} from "./routes/share.js";
import { documentLibraryRouter } from "./routes/documentLibrary.js";
import { scopeBindingsRouter } from "./routes/scopeBindings.js";
import { imageToPrototypeRouter } from "./routes/imageToPrototype.js";
import { projectSnapshotsRouter } from "./routes/projectSnapshots.js";
import { startProjectSnapshotScheduler } from "./projectSnapshots.js";
import { teamsRouter } from "./routes/teams.js";
import { meRouter } from "./routes/me.js";
import { teamKnowledgeRouter } from "./routes/teamKnowledge.js";
import {
  teamInvitesAuthRouter,
  teamInvitesPublicRouter,
} from "./routes/teamInvites.js";
import { adminReleasesRouter } from "./routes/adminReleases.js";
import { recoverInterruptedAppReleases } from "./appReleasePublish.js";
import { adviceDocumentsRouter } from "./routes/adviceDocuments.js";
import { prdReviewRouter } from "./routes/prdReview.js";
import { feedbackRouter, adminFeedbackRouter } from "./routes/feedback.js";
import { ensureUsableDatabaseBeforeOpen } from "./dbRecovery.js";
import { knowledgeSquareRouter, adminKnowledgeSquareRouter } from "./routes/knowledgeSquare.js";

if(isTeamDataServer()){
 if((process.env.PM_DESIGN_TEAM_PAIRING_KEY||'').length<32)throw new Error('团队数据服务器需要至少 32 位的 PM_DESIGN_TEAM_PAIRING_KEY');
 platformBase();
}
const serverStartupAt=Date.now();
function startupPhase(phase:string){
  console.log('[startup-server] '+phase+' ms='+(Date.now()-serverStartupAt));
  try { if(process.connected)process.send?.({type:'startup-phase',phase}); } catch { /* diagnostics only */ }
}
startupPhase('database-recovery-check');
ensureUsableDatabaseBeforeOpen();
startupPhase('database-initializing');
initDb();
startupPhase('database-ready');

const app = express();
// HARNESS_UPDATE_RELAY
registerUpdateRelay(app);
// HARNESS_ONLY_RUNTIME: plugin owns all model execution.
app.use(cors());
// HARNESS_LOCAL_STORAGE_GUARD: reject remote data routing before any project middleware.
app.use((req,res,next)=>{
 if((req.headers['x-pm-cloud-data-base']&&req.path!=='/api/auth/adopt-cloud-session')||req.path==='/api/auth/trust-team-session'||req.path==='/api/me/team-workspace'||req.path==='/api/auth/local-plugin-session/activate'&&String(req.body?.dataBaseUrl||'').trim())return res.status(409).json({code:'HARNESS_LOCAL_STORAGE_ONLY',error:'DSH 插件仅使用本地设计数据，不连接团队数据服务器'});
 next();
});
app.use((req,res,next)=>{
 const ai=/^\/api\/(xiaop(?:\/|$)|xiaop-gateway(?:\/|$)|message-channels(?:\/|$))/.test(req.path)||/^\/api\/projects\/[^/]+\/(generate|image-to-prototype|chat(?:\/|$)|advice-documents\/generate|prd-review\/spaces)/.test(req.path)||/\/skill-templates\/[^/]+\/test$/.test(req.path)||/^\/api\/drawings\/chat/.test(req.path);
 if((ai||/\/knowledge\/ask$|\/skill-templates\/(?:[^/]+\/)?test$|^\/api\/style-templates\/(analyze|preview)$/.test(req.path))&&req.method!=='GET')return res.status(409).json({code:'HARNESS_REQUIRED',error:'请在 Harness 对话中执行此操作'});
 if(req.path.startsWith('/api/agents')){if(req.method==='GET')return res.json({agents:[{id:'harness',label:'DeepSeek Harness',available:true,authOk:true,models:[]}],settings:{defaultAgent:'harness'}});return res.status(409).json({error:'模型由 Harness 管理'});}
 next();
});
app.use(express.json({ limit: MAX_DOCUMENT_REQUEST_BYTES }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, name: "PM 设计工作台", version: "0.1.0", pid: process.pid });
});

app.use('/api/help',helpCenterRouter);
app.use('/api/admin/help',adminHelpCenterRouter);
app.use('/api/team-server',teamServerRouter);
app.use(teamDataServerGuard);
app.use('/api/teams/:teamId/data-server',createTeamServerSettingsRouter());
app.use("/api/auth", authRouter);
// Browser assistant is temporarily disabled; no connection/control endpoints are mounted.
app.use("/api/reservations", reservationsRouter);
app.use("/api/admin/reservations", adminReservationsRouter);
app.use("/api/admin/accounts", adminAccountsRouter);
app.use("/api/admin/news-sources",adminNewsRouter);
app.use("/api/news",newsRouter);
app.use("/api/admin/releases", adminReleasesRouter);
app.use("/api/admin/feedback", adminFeedbackRouter);
app.use("/api/admin/knowledge-square", adminKnowledgeSquareRouter);
app.use("/api/me", meRouter);
app.use("/api/feedback", feedbackRouter);
app.use("/api/knowledge-square", knowledgeSquareRouter);
app.use("/api/team-applications", teamApplicationsRouter);
app.use("/api/admin/team-applications", adminTeamApplicationsRouter);
app.use("/api/teams", teamsRouter);
app.use("/api/team-invites", teamInvitesPublicRouter);
app.use("/api/team-invites", teamInvitesAuthRouter);
app.use("/api/knowledge", teamKnowledgeRouter);
app.use("/api/xiaop-gateway", xiaopGatewayRouter);
app.use("/api/xiaop", xiaopRouter);
app.use("/api/agents", agentsRouter);
app.use("/api/usage", usageRouter);
app.use("/api/message-channels", messageChannelsRouter);
// Platform application/OAuth/card integration has been removed; do not fall through to SPA.
app.use('/api/application-integrations',(_req,res)=>res.status(410).json({error:'应用集成已移除，请使用消息渠道'}));
app.use('/applications',(_req,res)=>res.status(410).send('应用入口已移除，请使用 PM Design 消息渠道'));
app.use("/api/system-skills", systemSkillsRouter);
app.use("/api/style-templates", styleTemplatesRouter);
app.use("/api/prototype-library", prototypeLibraryRouter);
app.use("/api/skill-templates", accountSkillTemplatesRouter);
app.use("/api/flow", accountFlowFormsRouter);
app.use("/api/figma-plugin", figmaPluginRouter);
app.use("/api/share", sharePublicRouter);
app.use("/api/document-library", documentLibraryRouter);
// 更具体的路径必须挂在 /api/projects 之前，避免被项目路由吃掉
app.use("/api/projects/:projectId/versions", versionsRouter);
app.use("/api/projects/:projectId/snapshots", projectSnapshotsRouter);
app.use("/api/projects/:projectId/generate", generateRouter);
app.use("/api/projects/:projectId/presence", presenceRouter);
app.use("/api/projects/:projectId/flow", flowRouter);
app.use("/api/projects/:projectId/chat", chatRouter);
app.use("/api/projects/:projectId/prototype-canvas",prototypeCanvasRouter);
app.use("/api/projects/:projectId/skill-templates", skillTemplatesRouter);
app.use("/api/projects/:projectId/knowledge", knowledgeRouter);
app.use("/api/projects/:projectId/attachments", attachmentsRouter);
app.use("/api/projects/:projectId/share", shareProjectRouter);
app.use("/api/projects/:projectId/scope-bindings", scopeBindingsRouter);
app.use("/api/projects/:projectId/advice-documents", adviceDocumentsRouter);
app.use("/api/projects/:projectId/prd-review", prdReviewRouter);
app.use(
  "/api/projects/:projectId/image-to-prototype",
  imageToPrototypeRouter,
);
app.use("/api/projects", projectsRouter);
app.use("/api/requirement-pool", requirementPoolRouter);
app.use("/api/requirement-collection", requirementCollectionRouter);
app.use("/api/drawings", drawingsRouter);

// 生产可托管前端静态资源（桌面打包用 PM_DESIGN_WEB_DIST）
const webDist = WEB_DIST_DIR;
app.use(express.static(webDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(webDist, "index.html"), (err) => {
    if (err) next();
  });
});

app.listen(PORT, HOST, () => {
  setTimeout(()=>{try{const report=migrateLegacyPrototypeProjects();console.log('[legacy-navigation-migration]',JSON.stringify({checked:report.length,repaired:report.filter(r=>r.status==='repaired').length,failed:report.filter(r=>r.status==='failed').length}));}catch(error){console.warn('[legacy-navigation-migration]',error);}},1000);
  startupPhase('listening');
  // 所有会改变持久化状态的启动恢复必须等到监听成功后执行。
  // 这样误启动的第二个进程即使遇到 EADDRINUSE，也不会碰正在运行的 AI 任务。
  markInterruptedChatRunsAfterServerStart();
  recoverInterruptedAppReleases();
  seedInviteCodesFromEnv();
  backupDatabase("startup");
  // Let the initial page and health probes run before best-effort disk cleanup.
  const maintenance=setTimeout(()=>{
    void prunePrototypeSourceHistoriesInBackground().then(result=>{
      if(result.removed)console.log('[pm-design] 已清理旧原型源码历史 '+result.removed+' 份');
    }).catch(error=>console.warn('[pm-design] 历史清理失败，稍后可重试',error));
  },10000);
  maintenance.unref();
  startProjectSnapshotScheduler();
  // AI collection scheduler is owned by Harness in the plugin edition.
  // Team data is stored on its own server; the former object-storage mirror is not started.
  // No independent message-channel AI runtime.
  console.log(`[pm-design] 服务已启动 http://${HOST}:${PORT}`);
  console.log(`[pm-design] 数据目录 ${DATA_DIR}`);
  console.log(`[pm-design] 数据库 ${DB_PATH}`);
});
