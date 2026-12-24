"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var prototypeCanvas_js_1 = require("./routes/prototypeCanvas.js");
var browserBridge_js_1 = require("./browserBridge.js");
var requirementCollection_js_1 = require("./routes/requirementCollection.js");
var requirementCollection_js_2 = require("./requirementCollection.js");
var contentLimits_cjs_1 = require("../../desktop/src/contentLimits.cjs");
var helpCenter_js_1 = require("./routes/helpCenter.js");
var teamDataServer_js_1 = require("./routes/teamDataServer.js");
var teamDataServer_js_2 = require("./teamDataServer.js");
var systemSkills_js_1 = require("./routes/systemSkills.js");
var messageChannels_js_1 = require("./routes/messageChannels.js");
var runtime_js_1 = require("./messageChannels/runtime.js");
var drawings_js_1 = require("./routes/drawings.js");
var requirementPool_js_1 = require("./routes/requirementPool.js");
var newsHub_js_1 = require("./routes/newsHub.js");
var xiaopGateway_js_1 = require("./routes/xiaopGateway.js");
var xiaop_js_1 = require("./routes/xiaop.js");
var teamApplications_js_1 = require("./routes/teamApplications.js");
var adminAccounts_js_1 = require("./routes/adminAccounts.js");
var reservations_js_1 = require("./routes/reservations.js");
var cors_1 = require("cors");
var express_1 = require("express");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var db_js_1 = require("./db.js");
var dbBackup_js_1 = require("./dbBackup.js");
var prototypeSource_js_1 = require("./prototypeSource.js");
var loginInviteCodes_js_1 = require("./loginInviteCodes.js");
var auth_js_1 = require("./routes/auth.js");
var agents_js_1 = require("./routes/agents.js");
var usage_js_1 = require("./routes/usage.js");
var generate_js_1 = require("./routes/generate.js");
var presence_js_1 = require("./routes/presence.js");
var projects_js_1 = require("./routes/projects.js");
var versions_js_1 = require("./routes/versions.js");
var flow_js_1 = require("./routes/flow.js");
var chat_js_1 = require("./routes/chat.js");
var skillTemplates_js_1 = require("./routes/skillTemplates.js");
var styleTemplates_js_1 = require("./routes/styleTemplates.js");
var prototypeLibrary_js_1 = require("./routes/prototypeLibrary.js");
var figmaPlugin_js_1 = require("./routes/figmaPlugin.js");
var accountSkillTemplates_js_1 = require("./routes/accountSkillTemplates.js");
var accountFlowForms_js_1 = require("./routes/accountFlowForms.js");
var knowledge_js_1 = require("./routes/knowledge.js");
var share_js_1 = require("./routes/share.js");
var documentLibrary_js_1 = require("./routes/documentLibrary.js");
var scopeBindings_js_1 = require("./routes/scopeBindings.js");
var imageToPrototype_js_1 = require("./routes/imageToPrototype.js");
var projectSnapshots_js_1 = require("./routes/projectSnapshots.js");
var projectSnapshots_js_2 = require("./projectSnapshots.js");
var teams_js_1 = require("./routes/teams.js");
var me_js_1 = require("./routes/me.js");
var teamKnowledge_js_1 = require("./routes/teamKnowledge.js");
var teamInvites_js_1 = require("./routes/teamInvites.js");
var adminReleases_js_1 = require("./routes/adminReleases.js");
var appReleasePublish_js_1 = require("./appReleasePublish.js");
var adviceDocuments_js_1 = require("./routes/adviceDocuments.js");
var prdReview_js_1 = require("./routes/prdReview.js");
var feedback_js_1 = require("./routes/feedback.js");
var dbRecovery_js_1 = require("./dbRecovery.js");
var knowledgeSquare_js_1 = require("./routes/knowledgeSquare.js");
if ((0, teamDataServer_js_2.isTeamDataServer)()) {
    if ((process.env.PM_DESIGN_TEAM_PAIRING_KEY || '').length < 32)
        throw new Error('团队数据服务器需要至少 32 位的 PM_DESIGN_TEAM_PAIRING_KEY');
    (0, teamDataServer_js_2.platformBase)();
}
var serverStartupAt = Date.now();
function startupPhase(phase) {
    var _a;
    console.log('[startup-server] ' + phase + ' ms=' + (Date.now() - serverStartupAt));
    try {
        if (process.connected)
            (_a = process.send) === null || _a === void 0 ? void 0 : _a.call(process, { type: 'startup-phase', phase: phase });
    }
    catch ( /* diagnostics only */_b) { /* diagnostics only */ }
}
startupPhase('database-recovery-check');
(0, dbRecovery_js_1.ensureUsableDatabaseBeforeOpen)();
startupPhase('database-initializing');
(0, db_js_1.initDb)();
startupPhase('database-ready');
var app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: contentLimits_cjs_1.MAX_DOCUMENT_REQUEST_BYTES }));
app.get("/api/health", function (_req, res) {
    res.json({ ok: true, name: "PM 设计工作台", version: "0.1.0", pid: process.pid });
});
app.use('/api/help', helpCenter_js_1.helpCenterRouter);
app.use('/api/admin/help', helpCenter_js_1.adminHelpCenterRouter);
app.use('/api/team-server', teamDataServer_js_1.teamServerRouter);
app.use(teamDataServer_js_1.teamDataServerGuard);
app.use('/api/teams/:teamId/data-server', (0, teamDataServer_js_1.createTeamServerSettingsRouter)());
app.use("/api/auth", auth_js_1.authRouter);
app.use("/api/browser-bridge", browserBridge_js_1.browserBridgeRouter);
app.use("/api/reservations", reservations_js_1.reservationsRouter);
app.use("/api/admin/reservations", reservations_js_1.adminReservationsRouter);
app.use("/api/admin/accounts", adminAccounts_js_1.adminAccountsRouter);
app.use("/api/admin/news-sources", newsHub_js_1.adminNewsRouter);
app.use("/api/news", newsHub_js_1.newsRouter);
app.use("/api/admin/releases", adminReleases_js_1.adminReleasesRouter);
app.use("/api/admin/feedback", feedback_js_1.adminFeedbackRouter);
app.use("/api/admin/knowledge-square", knowledgeSquare_js_1.adminKnowledgeSquareRouter);
app.use("/api/me", me_js_1.meRouter);
app.use("/api/feedback", feedback_js_1.feedbackRouter);
app.use("/api/knowledge-square", knowledgeSquare_js_1.knowledgeSquareRouter);
app.use("/api/team-applications", teamApplications_js_1.teamApplicationsRouter);
app.use("/api/admin/team-applications", teamApplications_js_1.adminTeamApplicationsRouter);
app.use("/api/teams", teams_js_1.teamsRouter);
app.use("/api/team-invites", teamInvites_js_1.teamInvitesPublicRouter);
app.use("/api/team-invites", teamInvites_js_1.teamInvitesAuthRouter);
app.use("/api/knowledge", teamKnowledge_js_1.teamKnowledgeRouter);
app.use("/api/xiaop-gateway", xiaopGateway_js_1.xiaopGatewayRouter);
app.use("/api/xiaop", xiaop_js_1.xiaopRouter);
app.use("/api/agents", agents_js_1.agentsRouter);
app.use("/api/usage", usage_js_1.usageRouter);
app.use("/api/message-channels", messageChannels_js_1.messageChannelsRouter);
// Platform application/OAuth/card integration has been removed; do not fall through to SPA.
app.use('/api/application-integrations', function (_req, res) { return res.status(410).json({ error: '应用集成已移除，请使用消息渠道' }); });
app.use('/applications', function (_req, res) { return res.status(410).send('应用入口已移除，请使用 PM Design 消息渠道'); });
app.use("/api/system-skills", systemSkills_js_1.systemSkillsRouter);
app.use("/api/style-templates", styleTemplates_js_1.styleTemplatesRouter);
app.use("/api/prototype-library", prototypeLibrary_js_1.prototypeLibraryRouter);
app.use("/api/skill-templates", accountSkillTemplates_js_1.accountSkillTemplatesRouter);
app.use("/api/flow", accountFlowForms_js_1.accountFlowFormsRouter);
app.use("/api/figma-plugin", figmaPlugin_js_1.figmaPluginRouter);
app.use("/api/share", share_js_1.sharePublicRouter);
app.use("/api/document-library", documentLibrary_js_1.documentLibraryRouter);
// 更具体的路径必须挂在 /api/projects 之前，避免被项目路由吃掉
app.use("/api/projects/:projectId/versions", versions_js_1.versionsRouter);
app.use("/api/projects/:projectId/snapshots", projectSnapshots_js_1.projectSnapshotsRouter);
app.use("/api/projects/:projectId/generate", generate_js_1.generateRouter);
app.use("/api/projects/:projectId/presence", presence_js_1.presenceRouter);
app.use("/api/projects/:projectId/flow", flow_js_1.flowRouter);
app.use("/api/projects/:projectId/chat", chat_js_1.chatRouter);
app.use("/api/projects/:projectId/prototype-canvas", prototypeCanvas_js_1.prototypeCanvasRouter);
app.use("/api/projects/:projectId/skill-templates", skillTemplates_js_1.skillTemplatesRouter);
app.use("/api/projects/:projectId/knowledge", knowledge_js_1.knowledgeRouter);
app.use("/api/projects/:projectId/attachments", knowledge_js_1.attachmentsRouter);
app.use("/api/projects/:projectId/share", share_js_1.shareProjectRouter);
app.use("/api/projects/:projectId/scope-bindings", scopeBindings_js_1.scopeBindingsRouter);
app.use("/api/projects/:projectId/advice-documents", adviceDocuments_js_1.adviceDocumentsRouter);
app.use("/api/projects/:projectId/prd-review", prdReview_js_1.prdReviewRouter);
app.use("/api/projects/:projectId/image-to-prototype", imageToPrototype_js_1.imageToPrototypeRouter);
app.use("/api/projects", projects_js_1.projectsRouter);
app.use("/api/requirement-pool", requirementPool_js_1.requirementPoolRouter);
app.use("/api/requirement-collection", requirementCollection_js_1.requirementCollectionRouter);
app.use("/api/drawings", drawings_js_1.drawingsRouter);
// 生产可托管前端静态资源（桌面打包用 PM_DESIGN_WEB_DIST）
var webDist = config_js_1.WEB_DIST_DIR;
app.use(express_1.default.static(webDist));
app.get("*", function (req, res, next) {
    if (req.path.startsWith("/api"))
        return next();
    res.sendFile(node_path_1.default.join(webDist, "index.html"), function (err) {
        if (err)
            next();
    });
});
app.listen(config_js_1.PORT, config_js_1.HOST, function () {
    startupPhase('listening');
    // 所有会改变持久化状态的启动恢复必须等到监听成功后执行。
    // 这样误启动的第二个进程即使遇到 EADDRINUSE，也不会碰正在运行的 AI 任务。
    (0, db_js_1.markInterruptedChatRunsAfterServerStart)();
    (0, appReleasePublish_js_1.recoverInterruptedAppReleases)();
    (0, loginInviteCodes_js_1.seedInviteCodesFromEnv)();
    (0, dbBackup_js_1.backupDatabase)("startup");
    // Let the initial page and health probes run before best-effort disk cleanup.
    var maintenance = setTimeout(function () {
        void (0, prototypeSource_js_1.prunePrototypeSourceHistoriesInBackground)().then(function (result) {
            if (result.removed)
                console.log('[pm-design] 已清理旧原型源码历史 ' + result.removed + ' 份');
        }).catch(function (error) { return console.warn('[pm-design] 历史清理失败，稍后可重试', error); });
    }, 10000);
    maintenance.unref();
    (0, projectSnapshots_js_2.startProjectSnapshotScheduler)();
    (0, requirementCollection_js_2.startCollectionScheduler)();
    // Team data is stored on its own server; the former object-storage mirror is not started.
    (0, runtime_js_1.restoreChannels)();
    console.log("[pm-design] \u670D\u52A1\u5DF2\u542F\u52A8 http://".concat(config_js_1.HOST, ":").concat(config_js_1.PORT));
    console.log("[pm-design] \u6570\u636E\u76EE\u5F55 ".concat(config_js_1.DATA_DIR));
    console.log("[pm-design] \u6570\u636E\u5E93 ".concat(config_js_1.DB_PATH));
});
