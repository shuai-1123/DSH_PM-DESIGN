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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRouter = void 0;
var prototypeScreenshotReconstruction_js_1 = require("../../../shared/prototypeScreenshotReconstruction.js");
var prdPreservation_js_1 = require("../prdPreservation.js");
var prdConversationContext_js_1 = require("../prdConversationContext.js");
var prototypeFreeDesign_js_1 = require("../../../shared/prototypeFreeDesign.js");
var xiaopAgentContext_js_1 = require("../xiaopAgentContext.js");
var prototypeEditPlan_js_1 = require("../prototypeEditPlan.js");
var prototypeSafety_js_1 = require("../prototypeSafety.js");
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var prototypeWorkspace_js_1 = require("../prototypeWorkspace.js");
var executionOptimization_js_1 = require("../executionOptimization.js");
var prototypeTaskDecision_js_1 = require("../prototypeTaskDecision.js");
var prototypeAcceptedContent_js_1 = require("../prototypeAcceptedContent.js");
var compileComponentsPrototype_js_1 = require("../../../web/src/compileComponentsPrototype.js");
var prototypeSavePreparation_js_1 = require("../prototypeSavePreparation.js");
var prototypePreviewAvailability_js_1 = require("../prototypePreviewAvailability.js");
var nativeSkills_js_1 = require("../nativeSkills.js");
var prototypeStyleContext_js_1 = require("../prototypeStyleContext.js");
var prototypeStylePrompt_js_1 = require("../prototypeStylePrompt.js");
var prototypeStyleMapping_js_1 = require("../prototypeStyleMapping.js");
var generationPageCheckpoints_js_1 = require("../generationPageCheckpoints.js");
var generationJobs_js_1 = require("../generationJobs.js");
var generationTimingStore_js_1 = require("../generationTimingStore.js");
var parallelComponentGeneration_js_1 = require("../parallelComponentGeneration.js");
var generationExecutionPlan_js_1 = require("../generationExecutionPlan.js");
var generationContext_js_1 = require("../generationContext.js");
var generationArtifactCache_js_1 = require("../generationArtifactCache.js");
var runMeteredAgent_js_1 = require("../runMeteredAgent.js");
var documentRevision_js_1 = require("../documentRevision.js");
var systemSkillExecution_js_1 = require("../systemSkillExecution.js");
var referencedFlow_js_1 = require("../referencedFlow.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var runner_js_1 = require("../agents/runner.js");
var settings_js_1 = require("../agents/settings.js");
var agentLogicSteps_js_1 = require("../agentLogicSteps.js");
var cloudDataBridge_js_1 = require("../cloudDataBridge.js");
var documents_js_1 = require("../documents.js");
var documentMutation_js_1 = require("../documentMutation.js");
var db_js_1 = require("../db.js");
var prdMerge_js_1 = require("../prdMerge.js");
var prdSkillFormat_js_1 = require("../prdSkillFormat.js");
var impactScopes_js_1 = require("../impactScopes.js");
var scopeBindings_js_1 = require("../scopeBindings.js");
var prototypeGenerationMode_js_1 = require("../prototypeGenerationMode.js");
var prototypeSafety_js_2 = require("../prototypeSafety.js");
var prototypeSanitize_js_1 = require("../prototypeSanitize.js");
var prototypeDomReferences_js_1 = require("../prototypeDomReferences.js");
var prototypeGenerationRetry_js_1 = require("../prototypeGenerationRetry.js");
var skills_js_1 = require("../skills.js");
var skillTemplates_js_1 = require("../skillTemplates.js");
var changeScopeForm_js_1 = require("../changeScopeForm.js");
var node_crypto_1 = require("node:crypto");
exports.generateRouter = (0, express_1.Router)({ mergeParams: true });
exports.generateRouter.use(auth_js_1.authMiddleware);
exports.generateRouter.use(xiaopAgentContext_js_1.xiaopAgentRequest);
exports.generateRouter.use(function (_req, _res, next) { return (0, executionOptimization_js_1.withExecutionOptimization)((0, executionOptimization_js_1.executionOptimizationEnabled)(), next); });
(0, generationJobs_js_1.registerGenerationJobRoutes)(exports.generateRouter);
exports.generateRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var requestedJobId, recordPrototypePreviewTiming, generatedPreviewSession, generationId, kind, brief, agent, useExisting, formAnswersText, templateId, scopeBrief, prototypeDigest, scopeTitles, allScopeTitles, clientAbort, jobs, lastTick, send, runGenerate, store, err_1, msg, error_1;
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
    return __generator(this, function (_p) {
        switch (_p.label) {
            case 0:
                // 旧客户端不得把已移除的补页请求当成普通生成，避免意外改写已有原型。
                if (((_a = req.body) === null || _a === void 0 ? void 0 : _a.fillMissingPages) === true) {
                    return [2 /*return*/, void res.status(400).json({ error: "补齐缺失页面功能已移除，请刷新页面。" })];
                }
                requestedJobId = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.generationId) || '');
                recordPrototypePreviewTiming = function (sample) { var _a; try {
                    new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()).record('prototype:' + String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.agent) || 'default'), sample.verifiedPreviews === sample.requestedPreviews ? 'delivery-preview' : 'delivery-preview-unverified', sample.totalMs);
                }
                catch (_b) { } };
                generatedPreviewSession = {
                    onUnavailable: function (error) { return console.warn('[prototype-browser-skipped]', { generationId: generationId, reason: error.message }); },
                };
                generationId = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestedJobId) ? requestedJobId : (0, node_crypto_1.randomUUID)();
                kind = String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.kind) || "");
                brief = String(((_d = req.body) === null || _d === void 0 ? void 0 : _d.brief) || "");
                agent = String(((_e = req.body) === null || _e === void 0 ? void 0 : _e.agent) || (0, settings_js_1.loadAgentSettings)().defaultAgent || "demo");
                useExisting = Boolean((_f = req.body) === null || _f === void 0 ? void 0 : _f.useExisting);
                formAnswersText = String(((_g = req.body) === null || _g === void 0 ? void 0 : _g.formAnswersText) || "");
                templateId = ((_h = req.body) === null || _h === void 0 ? void 0 : _h.templateId)
                    ? String(req.body.templateId)
                    : undefined;
                scopeBrief = String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.scopeBrief) || "").trim();
                prototypeDigest = String(((_k = req.body) === null || _k === void 0 ? void 0 : _k.prototypeDigest) || "").trim();
                scopeTitles = Array.isArray((_l = req.body) === null || _l === void 0 ? void 0 : _l.scopeTitles)
                    ? req.body.scopeTitles
                        .map(function (s) { return String(s || "").trim(); })
                        .filter(Boolean)
                    : [];
                allScopeTitles = Array.isArray((_m = req.body) === null || _m === void 0 ? void 0 : _m.allScopeTitles)
                    ? req.body.allScopeTitles
                        .map(function (s) { return String(s || "").trim(); })
                        .filter(Boolean)
                    : scopeTitles;
                if (kind !== "requirements" && kind !== "prd" && kind !== "prototype") {
                    return [2 /*return*/, res.status(400).json({ error: "kind 无效" })];
                }
                if (!brief.trim() && !scopeBrief && !prototypeDigest) {
                    return [2 /*return*/, res.status(400).json({ error: "请填写 Brief" })];
                }
                if (!["hermes", "deepseek", "kimi", "glm", "qwen", "codex", "cursor", "harness", "openclaw", "demo"].includes(agent)) {
                    return [2 /*return*/, res.status(400).json({ error: "不支持的 Agent" })];
                }
                clientAbort = new AbortController();
                jobs = new generationJobs_js_1.GenerationJobs((0, db_js_1.getDb)());
                if (jobs.get(generationId, (0, generationJobs_js_1.generationJobScope)(req)))
                    return [2 /*return*/, res.status(409).json({ error: '该任务已存在，请从后台任务恢复进度，不要重复生成', generationId: generationId })];
                try {
                    jobs.create(generationId, (0, generationJobs_js_1.generationJobScope)(req), kind, clientAbort);
                }
                catch (_q) {
                    return [2 /*return*/, res.status(409).json({ error: '无法创建任务：任务标识已使用或存储暂不可用，请检查后台任务' })];
                }
                lastTick = 0;
                send = function (payload) {
                    if (payload.type === 'tick' && Date.now() - lastTick < 2000)
                        return;
                    if (payload.type === 'tick')
                        lastTick = Date.now();
                    var event = jobs.append(generationId, payload);
                    if (!res.destroyed && !res.writableEnded)
                        res.write("data: ".concat(JSON.stringify(event), "\n\n"));
                };
                res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
                res.setHeader('Cache-Control', 'no-cache, no-transform');
                (_o = res.flushHeaders) === null || _o === void 0 ? void 0 : _o.call(res);
                send({ type: 'job_created', generationId: generationId, kind: kind, projectId: req.params.projectId });
                runGenerate = function () { return __awaiter(void 0, void 0, void 0, function () {
                    var contextStartedAt, existingDoc, baseRevision, existingContent, canMergeScopedPrd, skillContent, systemSkill, related, expectedPrdScopeTitles, reqRow, prdRow, prototypeScopes, _a, effectiveBrief, combined, selected, platform, style, semanticTask, _b, interactionTargets, prototypeEditPlan, basePrompt, full, genMode, executionPlan, plan, logic, artifactContent, fileWorkspace, streamStarted, measuredRun_1, forwardGenerationEvent, failed, _c, _d, _e, event_1, e_1_1, candidate, cache_1, cacheKey_1, generationOptions, promptFor_1, combined, _f, _g, _h, event_2, e_2_1, store, rawBindings, generatedArtifact_1, skillFormat, message, toSave, missingScopeTitles, message, missing, message, isCurrentScopeOnly, validation, message, scopeSync, cloudStore_1, row, prev, synced, acceptedPrototypeDigest, recoveryBinding, cloudStore, document_1, committed, err_2;
                    var _j, e_1, _k, _l, _m, e_2, _o, _p;
                    var _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1;
                    return __generator(this, function (_2) {
                        switch (_2.label) {
                            case 0:
                                contextStartedAt = Date.now();
                                existingDoc = (0, documents_js_1.getDocument)(req.params.projectId, kind);
                                baseRevision = (0, documentRevision_js_1.documentBaseRevision)(existingDoc);
                                existingContent = kind === "prd" && ((_q = existingDoc === null || existingDoc === void 0 ? void 0 : existingDoc.content) === null || _q === void 0 ? void 0 : _q.trim())
                                    ? (0, impactScopes_js_1.migrateLegacyPrdImpactScopeSection)(existingDoc.content, allScopeTitles)
                                    : existingDoc === null || existingDoc === void 0 ? void 0 : existingDoc.content;
                                canMergeScopedPrd = kind === "prd" &&
                                    useExisting &&
                                    scopeTitles.length > 0 &&
                                    Boolean(existingContent === null || existingContent === void 0 ? void 0 : existingContent.trim());
                                try {
                                    systemSkill = ((_r = req.body) === null || _r === void 0 ? void 0 : _r.systemSkill) === true && !(0, nativeSkills_js_1.isNativeSkillId)(templateId) ? (0, systemSkillExecution_js_1.resolveExecutionSkill)(kind, req.user.id, templateId) : null;
                                    if (systemSkill && req.body.systemSkillVersion && systemSkill.receipt.version !== req.body.systemSkillVersion)
                                        throw new Error('Skill 已更新，请重新执行以使用最新版本');
                                    skillContent = systemSkill ? systemSkill.content : (0, skillTemplates_js_1.resolveSkillContent)(req.params.projectId, kind, templateId, req.user.id, agent);
                                }
                                catch (error) {
                                    send({ type: 'error', code: 'SKILL_LOAD_FAILED', generationId: generationId, message: error instanceof Error ? error.message : 'Skill 加载失败' });
                                    jobs.finish(generationId);
                                    return [2 /*return*/];
                                }
                                related = {};
                                expectedPrdScopeTitles = scopeTitles;
                                if (kind === "prd") {
                                    reqRow = (0, documents_js_1.getDocument)(req.params.projectId, "requirements");
                                    if (reqRow === null || reqRow === void 0 ? void 0 : reqRow.content) {
                                        related.requirements = reqRow.content;
                                        // PRD 面板的整份生成不会显式传 scopeTitles。此时仍应以需求文档
                                        // 中的影响范围为输出契约，否则 Hermes 偶尔返回“功能说明”等
                                        // 通用标题时，预览无法按影响范围找到对应章节。
                                        if (!expectedPrdScopeTitles.length) {
                                            expectedPrdScopeTitles = (0, impactScopes_js_1.parseImpactScopeTitles)(reqRow.content);
                                        }
                                    }
                                }
                                if (kind === "prototype") {
                                    prdRow = (0, documents_js_1.getDocument)(req.params.projectId, "prd");
                                    if (prdRow === null || prdRow === void 0 ? void 0 : prdRow.content) {
                                        prototypeScopes = scopeTitles.length
                                            ? scopeTitles
                                            : allScopeTitles;
                                        related.prd = scopeTitles.length ? (0, changeScopeForm_js_1.slicePrdForScopes)(prdRow.content, prototypeScopes) : prdRow.content;
                                    }
                                }
                                if (kind === "prd") {
                                    // 需求描述优先于原型摘要（前端同一请求只应传其一）
                                    if (scopeBrief)
                                        related.scopeBrief = scopeBrief;
                                    else if (prototypeDigest)
                                        related.prototypeDigest = prototypeDigest;
                                    if (expectedPrdScopeTitles.length) {
                                        related.scopeTitles = expectedPrdScopeTitles;
                                    }
                                }
                                if (!(kind === "prd" && (scopeBrief || prototypeDigest))) return [3 /*break*/, 2];
                                _a = related;
                                return [4 /*yield*/, (0, prdConversationContext_js_1.loadPrdConversationContext)(req.params.projectId, expectedPrdScopeTitles)];
                            case 1:
                                _a.prdConversationContext = _2.sent();
                                _2.label = 2;
                            case 2:
                                effectiveBrief = brief.trim() ||
                                    (scopeBrief
                                        ? "请根据需求描述生成/更新 PRD"
                                        : prototypeDigest
                                            ? "请根据当前页面原型结构生成/更新 PRD"
                                            : "");
                                if (!(kind === 'prototype')) return [3 /*break*/, 4];
                                combined = effectiveBrief + '\n' + formAnswersText;
                                selected = (0, prototypeStylePrompt_js_1.embeddedStyleReference)(combined);
                                platform = (0, prototypeStylePrompt_js_1.stylePlatform)(combined);
                                if (!(templateId !== prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_ID && templateId !== prototypeScreenshotReconstruction_js_1.SCREENSHOT_RECONSTRUCTION_ID && (selected.id || selected.name))) return [3 /*break*/, 4];
                                return [4 /*yield*/, (0, prototypeStyleContext_js_1.resolvePrototypeStyle)(req.user.id, platform, selected.id, selected.id ? undefined : selected.name, agent)];
                            case 3:
                                style = _2.sent();
                                effectiveBrief = (0, prototypeStylePrompt_js_1.replaceEmbeddedStyle)(effectiveBrief, (0, prototypeStyleContext_js_1.mappedPrototypeStyle)(style, platform, null).prompt);
                                _2.label = 4;
                            case 4:
                                if (!(kind === 'prototype' || ((_s = req.body) === null || _s === void 0 ? void 0 : _s.modelPolicy) === 'auto')) return [3 /*break*/, 6];
                                return [4 /*yield*/, (0, prototypeTaskDecision_js_1.resolvePrototypeTaskDecision)({ agent: agent, onTiming: function (sample) { try {
                                            new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()).record('prototype:' + agent, sample.inline ? 'task-plan-inline' : sample.cacheHit ? 'task-plan-cache' : 'task-plan', sample.elapsedMs);
                                        }
                                        catch (_a) { } }, reuse: kind === 'prototype' ? { owner: req.user.id, projectId: req.params.projectId, workspace: req.cloudDataBase || 'local', baseRevision: baseRevision, contextRevision: JSON.stringify([(_t = req.body) === null || _t === void 0 ? void 0 : _t.templateId, (_u = req.body) === null || _u === void 0 ? void 0 : _u.styleId, (_v = req.body) === null || _v === void 0 ? void 0 : _v.modelPolicy]) } : undefined, task: effectiveBrief + '\n' + formAnswersText, scopes: scopeTitles, baseHtml: existingContent, prd: related.prd, selectedSkill: skillContent, signal: clientAbort.signal })];
                            case 5:
                                _b = _2.sent();
                                return [3 /*break*/, 7];
                            case 6:
                                _b = null;
                                _2.label = 7;
                            case 7:
                                semanticTask = _b;
                                interactionTargets = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(existingContent || '').filter(function (surface) { return !scopeTitles.length || scopeTitles.includes(surface.scope || ''); }).map(function (surface) { return surface.id || ''; });
                                prototypeEditPlan = (0, prototypeEditPlan_js_1.resolvePrototypeEditPlan)(existingContent || '', interactionTargets, kind === 'prototype' ? semanticTask : null, scopeTitles);
                                basePrompt = (0, skills_js_1.composePrompt)(kind, effectiveBrief, useExisting ? (kind === 'prototype' ? (0, generationContext_js_1.scopedPrototypeContext)(existingContent || '', scopeTitles) : kind === 'prd' && scopeTitles.length ? (0, changeScopeForm_js_1.slicePrdForScopes)(existingContent || '', scopeTitles) : existingContent) : undefined, formAnswersText || undefined, skillContent, related, req.user.id).full;
                                full = basePrompt + '\n' + (0, prototypeEditPlan_js_1.prototypeEditPlanPrompt)(prototypeEditPlan);
                                send({ type: "generation_started", generationId: generationId, baseRevision: baseRevision, startedAt: (0, db_js_1.nowIso)() });
                                genMode = (0, prototypeGenerationMode_js_1.parseGenerationModeFromText)("".concat(brief, "\n").concat(formAnswersText, "\n").concat(effectiveBrief));
                                executionPlan = (0, generationExecutionPlan_js_1.generationExecutionPlan)({ agent: agent, configuredModel: agent === 'demo' ? undefined : (_w = (0, settings_js_1.loadAgentSettings)()[agent]) === null || _w === void 0 ? void 0 : _w.model, automatic: ((_x = req.body) === null || _x === void 0 ? void 0 : _x.modelPolicy) === 'auto', aiComplexity: semanticTask === null || semanticTask === void 0 ? void 0 : semanticTask.complexity, brief: effectiveBrief, scopes: scopeTitles, mode: genMode || 'free', hasBase: Boolean(existingContent) });
                                plan = (0, agentLogicSteps_js_1.buildGenerateLogicPlan)({
                                    kind: kind,
                                    useExisting: useExisting,
                                    fromBrief: Boolean(scopeBrief),
                                    fromPrototype: Boolean(prototypeDigest),
                                    mergeScopes: canMergeScopedPrd,
                                    generationMode: genMode,
                                });
                                logic = (0, agentLogicSteps_js_1.createLogicTracker)(send, plan.steps, { title: plan.title, timingStore: new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()), profile: "".concat(agent, ":").concat(executionPlan.model || '', ":").concat(kind, ":").concat(genMode) });
                                artifactContent = null;
                                streamStarted = false;
                                _2.label = 8;
                            case 8:
                                _2.trys.push([8, 45, , 46]);
                                logic.start("digest", "正在准备上下文…");
                                logic.done("digest", undefined, Date.now() - contextStartedAt);
                                if (kind === "prototype") {
                                    logic.start("mode", "\u8F93\u51FA\u534F\u8BAE\uFF1A".concat(executionPlan.protocol, "\uFF1B\u76EE\u6807\u8303\u56F4\uFF1A").concat(executionPlan.scopes.join("、") || "当前需求", "\uFF1B\u6A21\u578B\uFF1A").concat(executionPlan.model || agent));
                                    send({ type: "generation_plan", generationId: generationId, plan: executionPlan });
                                    logic.done("mode");
                                    if (genMode === "library") {
                                        logic.start("library", "匹配原型库…");
                                    }
                                    if (genMode === "free") {
                                        logic.start("ai", "AI 自由生成中…");
                                    }
                                    else {
                                        logic.start("map", "AI 正在转化为系统组件…");
                                    }
                                }
                                else {
                                    logic.start("ai", "AI 生成中…");
                                }
                                measuredRun_1 = function (options) { var _a; return (0, runMeteredAgent_js_1.runMeteredAgent)(__assign(__assign({}, options), { model: executionPlan.model, fastEdit: (_a = options.fastEdit) !== null && _a !== void 0 ? _a : executionPlan.complexity === 'light' }), req.user.id, generationId); };
                                forwardGenerationEvent = function (event) {
                                    if (event.type === 'tick')
                                        logic.flush();
                                    if (event.type === "delta" && !streamStarted) {
                                        streamStarted = true;
                                        if (kind === "prototype" && genMode !== "free") {
                                            logic.start("map", "AI 开始输出…");
                                        }
                                        else {
                                            logic.start("ai", "AI 开始输出…");
                                        }
                                    }
                                    // PRD 原始产物可能尚未带影响范围同名标题。先在服务端完成
                                    // 标题规范化、Skill 校验与范围合并，再把最终正文推给预览。
                                    if (!(kind === "prd" && event.type === "artifact")) {
                                        send(event);
                                    }
                                };
                                if (!(kind === "prototype" && (0, apiProviders_js_1.isApiProvider)(agent))) return [3 /*break*/, 21];
                                fileWorkspace = (0, prototypeWorkspace_js_1.preparePrototypeSourceWorkspace)({ projectId: req.params.projectId, runId: generationId, baseRevision: baseRevision, currentHtml: existingContent, task: full, userIntent: effectiveBrief, editPlan: prototypeEditPlan, generationMode: genMode || 'free', prd: related.prd, allowedScopes: scopeTitles, completeFileDelivery: true, allowMissingSurfaceCreation: true });
                                failed = false;
                                _2.label = 9;
                            case 9:
                                _2.trys.push([9, 14, 15, 20]);
                                _c = true, _d = __asyncValues(measuredRun_1({ agent: agent, kind: kind, prompt: (0, prototypeWorkspace_js_1.buildPrototypeSourceWorkspacePrompt)(fileWorkspace), brief: effectiveBrief, cwd: fileWorkspace.root, directSourceWorkspace: true, signal: clientAbort.signal, timeoutMs: runner_js_1.AGENT_GENERATION_TIMEOUT_MS, streamOnly: true }));
                                _2.label = 10;
                            case 10: return [4 /*yield*/, _d.next()];
                            case 11:
                                if (!(_e = _2.sent(), _j = _e.done, !_j)) return [3 /*break*/, 13];
                                _l = _e.value;
                                _c = false;
                                event_1 = _l;
                                if (event_1.type === 'error')
                                    failed = true;
                                if (event_1.type !== 'artifact' && event_1.type !== 'end' && event_1.type !== 'delta')
                                    forwardGenerationEvent(event_1);
                                _2.label = 12;
                            case 12:
                                _c = true;
                                return [3 /*break*/, 10];
                            case 13: return [3 /*break*/, 20];
                            case 14:
                                e_1_1 = _2.sent();
                                e_1 = { error: e_1_1 };
                                return [3 /*break*/, 20];
                            case 15:
                                _2.trys.push([15, , 18, 19]);
                                if (!(!_c && !_j && (_k = _d.return))) return [3 /*break*/, 17];
                                return [4 /*yield*/, _k.call(_d)];
                            case 16:
                                _2.sent();
                                _2.label = 17;
                            case 17: return [3 /*break*/, 19];
                            case 18:
                                if (e_1) throw e_1.error;
                                return [7 /*endfinally*/];
                            case 19: return [7 /*endfinally*/];
                            case 20:
                                if (failed)
                                    throw new Error('隔离文件修改未完成，正式原型保持不变');
                                candidate = (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspace)(fileWorkspace);
                                if (!candidate.ok)
                                    throw new Error(candidate.reason);
                                artifactContent = candidate.html;
                                return [3 /*break*/, 38];
                            case 21:
                                if (!(kind === "prototype")) return [3 /*break*/, 27];
                                if (['deepseek', 'kimi', 'qwen', 'glm', 'demo'].includes(agent)) {
                                    try {
                                        cache_1 = new generationArtifactCache_js_1.GenerationArtifactCache((0, db_js_1.getDb)());
                                    }
                                    catch (_3) { }
                                }
                                cacheKey_1 = (0, generationArtifactCache_js_1.generationCacheKey)({ projectId: req.params.projectId, baseRevision: baseRevision, cloud: req.cloudDataBase || '', kind: kind, agent: agent, settings: agent === 'demo' ? null : (0, settings_js_1.loadAgentSettings)()[agent], mode: genMode, executionPlan: executionPlan, scopes: scopeTitles, prompt: full, environmentModels: [process.env.DEEPSEEK_MODEL, process.env.KIMI_MODEL, process.env.QWEN_MODEL, process.env.GLM_MODEL] });
                                generationOptions = {
                                    cache: cache_1 ? { get: function () { return cache_1.get(req.user.id, cacheKey_1); }, put: function (content) { return cache_1.put(req.user.id, cacheKey_1, content); }, delete: function () { return cache_1.delete(req.user.id, cacheKey_1); } } : undefined,
                                    prompt: full,
                                    timeoutMs: runner_js_1.AGENT_GENERATION_TIMEOUT_MS,
                                    signal: clientAbort.signal,
                                    generate: function (prompt, timeoutMs) { return measuredRun_1({
                                        agent: agent,
                                        kind: kind,
                                        prompt: prompt,
                                        brief: brief,
                                        related: related,
                                        timeoutMs: timeoutMs,
                                        signal: clientAbort.signal,
                                    }); },
                                    onEvent: forwardGenerationEvent,
                                    onRetry: function (reason) {
                                        streamStarted = false;
                                        logic.start(genMode === "free" ? "ai" : "map", "\u751F\u6210\u5185\u5BB9\u9700\u8981\u4FEE\u6B63\uFF1A".concat(reason, "\u3002\u6B63\u5728\u8FDB\u884C\u552F\u4E00\u4E00\u6B21\u81EA\u52A8\u7EA0\u9519\u2026"));
                                    },
                                    validate: function (content) { return __awaiter(void 0, void 0, void 0, function () {
                                        var candidate, structureError, merged, repaired, substanceError, annotated, error_2;
                                        return __generator(this, function (_a) {
                                            switch (_a.label) {
                                                case 0:
                                                    logic.start("interactions", "本地编译并修复交互依赖…");
                                                    _a.label = 1;
                                                case 1:
                                                    _a.trys.push([1, 3, , 4]);
                                                    candidate = (0, compileComponentsPrototype_js_1.looksLikeComponentsPrototypeJson)(content) ? (0, compileComponentsPrototype_js_1.compileComponentsPrototype)(content, { prd: related.prd || '' }).html : (0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(content);
                                                    structureError = (0, prototypeSafety_js_2.validatePrototypeStructureComplete)(candidate, scopeTitles.length ? scopeTitles : undefined);
                                                    if (structureError)
                                                        throw new Error(structureError);
                                                    if (useExisting && scopeTitles.length && (existingContent === null || existingContent === void 0 ? void 0 : existingContent.trim())) {
                                                        merged = (0, prototypeSafety_js_2.mergePrototypeByAllowedScopes)(existingContent, candidate, scopeTitles);
                                                        if (!merged.ok) {
                                                            throw new Error("\u672A\u80FD\u5B89\u5168\u5408\u5E76\u6240\u9009\u5F71\u54CD\u8303\u56F4\u2014\u2014".concat(merged.reason || "目标表面不完整"));
                                                        }
                                                        candidate = merged.html;
                                                    }
                                                    repaired = (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(existingContent || "", candidate);
                                                    candidate = repaired.html;
                                                    if (repaired.remainingReasons.length) {
                                                        throw new Error(repaired.remainingReasons.join("；"));
                                                    }
                                                    logic.done("interactions");
                                                    logic.start("validate", "验收完整页面和交互依赖…");
                                                    substanceError = (0, prototypeSafety_js_2.validatePrototypeSubstance)(candidate, scopeTitles.length ? scopeTitles : undefined);
                                                    if (substanceError)
                                                        throw new Error(substanceError);
                                                    logic.done("validate", "校验通过");
                                                    annotated = (0, prototypeStyleMapping_js_1.annotatePrototypeStyleComponents)(candidate, { scopes: scopeTitles });
                                                    return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(annotated, { generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: "scope", editPlan: prototypeEditPlan, scopes: scopeTitles, signal: clientAbort.signal })];
                                                case 2:
                                                    _a.sent();
                                                    return [2 /*return*/, annotated];
                                                case 3:
                                                    error_2 = _a.sent();
                                                    logic.failRunning(error_2 instanceof Error ? error_2.message : String(error_2));
                                                    throw error_2;
                                                case 4: return [2 /*return*/];
                                            }
                                        });
                                    }); },
                                };
                                if (!(cache_1 && genMode === 'components' && !useExisting && scopeTitles.length > 1)) return [3 /*break*/, 24];
                                promptFor_1 = function (scope) { return (0, skills_js_1.composePrompt)(kind, "".concat(effectiveBrief, "\n\u672C\u6B21\u5E76\u884C\u4EFB\u52A1\u4EC5\u4EA4\u4ED8\u9875\u9762\u300C").concat(scope, "\u300D\u53CA\u5176\u6240\u5C5E\u5F39\u7A97\uFF0C\u7981\u6B62\u8FD4\u56DE\u5176\u4ED6\u9875\u9762\u3002\u5FC5\u987B\u8FD4\u56DE pages/blocks JSON\u3002"), undefined, formAnswersText, skillContent, __assign(__assign({}, related), { prd: (0, changeScopeForm_js_1.slicePrdForScopes)(related.prd || '', [scope]), scopeTitles: [scope] }), req.user.id).full; };
                                return [4 /*yield*/, (0, parallelComponentGeneration_js_1.parallelComponentGeneration)({ scopes: scopeTitles, promptFor: promptFor_1, generate: generationOptions.generate, timeoutMs: runner_js_1.AGENT_GENERATION_TIMEOUT_MS, signal: clientAbort.signal,
                                        cacheFor: function (scope) { return new generationPageCheckpoints_js_1.GenerationPageCheckpoints((0, db_js_1.getDb)()).cache(req.user.id, cacheKey_1, (0, generationArtifactCache_js_1.generationCacheKey)([scope, promptFor_1(scope)])); },
                                        onProgress: function (scope, message) { logic.flush(); send({ type: 'tick', elapsedSec: 0, message: "".concat(scope, "\uFF1A").concat(message) }); },
                                    })];
                            case 22:
                                combined = _2.sent();
                                return [4 /*yield*/, generationOptions.validate(combined)];
                            case 23:
                                artifactContent = _2.sent();
                                return [3 /*break*/, 26];
                            case 24: return [4 /*yield*/, (0, prototypeGenerationRetry_js_1.runValidatedPrototypeGeneration)(generationOptions)];
                            case 25:
                                artifactContent = _2.sent();
                                _2.label = 26;
                            case 26: return [3 /*break*/, 38];
                            case 27:
                                _2.trys.push([27, 32, 33, 38]);
                                _f = true, _g = __asyncValues(measuredRun_1({
                                    agent: agent,
                                    kind: kind,
                                    prompt: full,
                                    brief: brief,
                                    related: related,
                                    signal: clientAbort.signal,
                                    // 使用统一生成时限，超时后结束流并恢复弹窗操作。
                                    timeoutMs: runner_js_1.AGENT_GENERATION_TIMEOUT_MS,
                                }));
                                _2.label = 28;
                            case 28: return [4 /*yield*/, _g.next()];
                            case 29:
                                if (!(_h = _2.sent(), _m = _h.done, !_m)) return [3 /*break*/, 31];
                                _p = _h.value;
                                _f = false;
                                event_2 = _p;
                                forwardGenerationEvent(event_2);
                                if (event_2.type === "artifact")
                                    artifactContent = event_2.content;
                                _2.label = 30;
                            case 30:
                                _f = true;
                                return [3 /*break*/, 28];
                            case 31: return [3 /*break*/, 38];
                            case 32:
                                e_2_1 = _2.sent();
                                e_2 = { error: e_2_1 };
                                return [3 /*break*/, 38];
                            case 33:
                                _2.trys.push([33, , 36, 37]);
                                if (!(!_f && !_m && (_o = _g.return))) return [3 /*break*/, 35];
                                return [4 /*yield*/, _o.call(_g)];
                            case 34:
                                _2.sent();
                                _2.label = 35;
                            case 35: return [3 /*break*/, 37];
                            case 36:
                                if (e_2) throw e_2.error;
                                return [7 /*endfinally*/];
                            case 37: return [7 /*endfinally*/];
                            case 38:
                                if (!(artifactContent != null)) return [3 /*break*/, 43];
                                if (kind === "prd" && expectedPrdScopeTitles.length) {
                                    store = (0, cloudDataBridge_js_1.getCloudBridge)();
                                    rawBindings = store ? store.scopeBindingsJson :
                                        (_y = (0, db_js_1.getDb)().prepare("SELECT bindings_json AS value FROM scope_bindings WHERE project_id = ?")
                                            .get(req.params.projectId)) === null || _y === void 0 ? void 0 : _y.value;
                                    artifactContent = (0, prdMerge_js_1.normalizeBoundPrdHeadings)(artifactContent, expectedPrdScopeTitles, (0, scopeBindings_js_1.parseBindingsJson)(rawBindings || "[]").bindings);
                                    artifactContent = (0, prdMerge_js_1.ensureScopedPrdHeading)(artifactContent, expectedPrdScopeTitles);
                                }
                                generatedArtifact_1 = artifactContent;
                                if (kind === "prototype" && genMode !== "free") {
                                    logic.done("map");
                                    logic.done("free");
                                    logic.done("merge");
                                    logic.done("library");
                                }
                                else {
                                    logic.done("ai");
                                }
                                if (kind === "prd" && expectedPrdScopeTitles.length) {
                                    skillFormat = (0, prdSkillFormat_js_1.validateGeneratedPrdSkillFormat)(generatedArtifact_1, expectedPrdScopeTitles, prototypeDigest, skillContent);
                                    if (!skillFormat.ok) {
                                        message = "\u751F\u6210\u7ED3\u679C\u672A\u9075\u5FAA PRD Skill\uFF1A".concat(skillFormat.errors
                                            .slice(0, 5)
                                            .join("；"), "\uFF1B\u672A\u8986\u76D6\u6B63\u5F0F PRD");
                                        send({ type: "error", message: message });
                                        logic.fail("save", message);
                                        res.end();
                                        return [2 /*return*/];
                                    }
                                }
                                toSave = artifactContent;
                                // PRD + 指定影响范围：只合并对应章节，禁止整份覆盖其它已有内容
                                if (canMergeScopedPrd) {
                                    logic.start("merge", "按影响范围合并章节…");
                                    missingScopeTitles = scopeTitles.filter(function (title) { return !(0, prdMerge_js_1.extractGeneratedScopeChapter)(generatedArtifact_1, title); });
                                    if (missingScopeTitles.length) {
                                        message = "\u751F\u6210\u7ED3\u679C\u672A\u5305\u542B\u6240\u9009\u5F71\u54CD\u8303\u56F4\u7AE0\u8282\uFF1A".concat(missingScopeTitles.join("、"), "\uFF1B\u672C\u6B21\u672A\u4FDD\u5B58\uFF0C\u5176\u4ED6\u8303\u56F4\u672A\u6539\u52A8");
                                        send({ type: "error", message: message });
                                        logic.fail("merge", message);
                                        res.end();
                                        return [2 /*return*/];
                                    }
                                    if (prototypeDigest || scopeBrief) {
                                        missing = (0, prdPreservation_js_1.missingPrdSubsections)(existingContent, generatedArtifact_1, scopeTitles);
                                        if (missing.length) {
                                            message = '生成结果遗漏原有小节：' + missing.slice(0, 6).join('、') + '；为保留未涉及内容，本次未覆盖正式 PRD，请重试';
                                            send({ type: 'error', message: message });
                                            logic.fail('merge', message);
                                            return [2 /*return*/];
                                        }
                                    }
                                    toSave = (0, prdMerge_js_1.mergePrdByScopeTitles)(existingContent, artifactContent, scopeTitles);
                                    logic.done("merge", "已合并选定章节");
                                }
                                if (kind === "prd") {
                                    isCurrentScopeOnly = canMergeScopedPrd &&
                                        allScopeTitles.length > scopeTitles.length;
                                    validation = isCurrentScopeOnly
                                        ? (0, impactScopes_js_1.validateScopedPrdImpactScopeUpdate)(existingContent, toSave)
                                        : (0, impactScopes_js_1.validatePrdImpactScopeStructure)(toSave);
                                    if (!validation.ok) {
                                        message = "\u5F71\u54CD\u8303\u56F4\u7ED3\u6784\u4E0D\u5B8C\u6574\uFF1A".concat(validation.errors.slice(0, 4).join("；"));
                                        send({ type: "error", message: message });
                                        logic.fail("save", message);
                                        res.end();
                                        return [2 /*return*/];
                                    }
                                }
                                if (kind === "requirements" || kind === "prd") {
                                    toSave = (0, referencedFlow_js_1.embedReferencedFlows)(toSave, kind, [
                                        brief, related.requirements || "", existingContent || "",
                                    ]);
                                }
                                scopeSync = null;
                                if (kind === "prd" || kind === "prototype") {
                                    cloudStore_1 = (0, cloudDataBridge_js_1.getCloudBridge)();
                                    row = cloudStore_1
                                        ? {
                                            revision: cloudStore_1.scopeBindingsRevision,
                                            bindingsJson: cloudStore_1.scopeBindingsJson,
                                        }
                                        : (0, db_js_1.getDb)()
                                            .prepare("SELECT revision, bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?")
                                            .get(req.params.projectId);
                                    prev = (0, scopeBindings_js_1.parseBindingsJson)((row === null || row === void 0 ? void 0 : row.bindingsJson) || "[]");
                                    synced = (0, scopeBindings_js_1.syncScopeBindingsFromPrototype)(related.requirements || "", kind === "prd" ? toSave : related.prd || "", kind === "prototype"
                                        ? toSave
                                        : ((_z = (0, documents_js_1.getDocument)(req.params.projectId, "prototype")) === null || _z === void 0 ? void 0 : _z.content) || "", prev);
                                    scopeSync = __assign(__assign({}, synced), { revision: ((row === null || row === void 0 ? void 0 : row.revision) || 0) + 1 });
                                    toSave =
                                        kind === "prd"
                                            ? (0, scopeBindings_js_1.stampPrdScopeIds)(toSave, synced.bindings)
                                            : fileWorkspace ? toSave : (0, scopeBindings_js_1.stampPrototypeScopeIds)(toSave, synced.bindings);
                                }
                                acceptedPrototypeDigest = void 0;
                                if (!(kind === 'prototype')) return [3 /*break*/, 40];
                                if (!fileWorkspace)
                                    toSave = (0, prototypeAcceptedContent_js_1.normalizePrototypeForAcceptance)(toSave, existingContent || '');
                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(toSave, { preserveSource: Boolean(fileWorkspace), generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: "scope", editPlan: prototypeEditPlan, scopes: scopeTitles, signal: clientAbort.signal })];
                            case 39:
                                _2.sent();
                                acceptedPrototypeDigest = (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(toSave);
                                _2.label = 40;
                            case 40:
                                clientAbort.signal.throwIfAborted();
                                logic.start("save", "正在保存…");
                                recoveryBinding = scopeSync ? { bindings: scopeSync.bindings, navOrder: scopeSync.navOrder, revision: scopeSync.revision - 1 } : undefined;
                                send({ type: 'artifact', content: toSave, binding: recoveryBinding });
                                cloudStore = (0, cloudDataBridge_js_1.getCloudBridge)();
                                document_1 = cloudStore
                                    ? (0, documents_js_1.saveDocumentContent)(req.params.projectId, kind, toSave, req.user.id, { expectedRevision: baseRevision, acceptedPrototypeDigest: acceptedPrototypeDigest })
                                    : (0, documentMutation_js_1.commitLocalDocumentMutation)({
                                        projectId: req.params.projectId,
                                        userId: req.user.id,
                                        writes: [
                                            {
                                                type: kind,
                                                content: toSave,
                                                expectedRevision: baseRevision,
                                                acceptedPrototypeDigest: acceptedPrototypeDigest,
                                            },
                                        ],
                                        binding: scopeSync
                                            ? {
                                                bindingsJson: (0, scopeBindings_js_1.serializeBindingsJson)(scopeSync.bindings, scopeSync.navOrder),
                                                expectedRevision: scopeSync.revision - 1,
                                            }
                                            : null,
                                    }).documents[0];
                                // Deliver the complete merged draft before cloud I/O. The client retains it
                                // until a saved event confirms the server revision.
                                send({ type: "artifact", content: document_1.content, binding: recoveryBinding });
                                if (!cloudStore) return [3 /*break*/, 42];
                                logic.start("save", "正在同步云端，连接中断时自动重连…");
                                if (scopeSync) {
                                    (0, cloudDataBridge_js_1.bridgeSaveScopeBindings)((0, scopeBindings_js_1.serializeBindingsJson)(scopeSync.bindings, scopeSync.navOrder), scopeSync.revision - 1);
                                }
                                return [4 /*yield*/, (0, cloudDataBridge_js_1.flushCloudDocumentPuts)(cloudStore)];
                            case 41:
                                _2.sent();
                                committed = (0, cloudDataBridge_js_1.bridgeGetDocument)(req.params.projectId, kind);
                                if (!committed)
                                    throw new Error('云端保存确认缺少文档');
                                document_1 = __assign(__assign({}, document_1), committed);
                                if (document_1.content !== toSave)
                                    send({ type: 'artifact', content: document_1.content, binding: recoveryBinding });
                                _2.label = 42;
                            case 42:
                                logic.done("save", generatedPreviewSession.unavailable ? prototypePreviewAvailability_js_1.UNVERIFIED_PREVIEW_NOTICE : "已保存");
                                (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "AI 生成", "".concat(kind === "requirements" ? "需求分析" : kind === "prd" ? "PRD" : "原型", " \u00B7 ").concat(agent));
                                send(__assign(__assign(__assign({ type: "saved" }, (generatedPreviewSession.unavailable ? { warning: prototypePreviewAvailability_js_1.UNVERIFIED_PREVIEW_NOTICE, browserVerified: false } : {})), (kind === 'prototype' ? { acceptance: { planId: (_0 = prototypeEditPlan.interactions) === null || _0 === void 0 ? void 0 : _0.planId, recognition: ((_1 = prototypeEditPlan.interactions) === null || _1 === void 0 ? void 0 : _1.recognition) || 'unavailable', source: 'passed', browser: generatedPreviewSession.unavailable ? 'unverified' : 'passed', plannedInteractions: 'not-run', verificationLevel: 'delivery', saved: true } } : {})), { generationId: generationId, revision: document_1.revision, updatedAt: document_1.updatedAt }));
                                return [3 /*break*/, 44];
                            case 43:
                                logic.settle({ saved: false, saveDetail: "未得到可保存内容" });
                                _2.label = 44;
                            case 44: return [3 /*break*/, 46];
                            case 45:
                                err_2 = _2.sent();
                                logic.failRunning(err_2 instanceof Error ? err_2.message : String(err_2));
                                send({
                                    type: "error",
                                    generationId: generationId,
                                    message: err_2 instanceof Error ? err_2.message : String(err_2),
                                });
                                return [3 /*break*/, 46];
                            case 46:
                                jobs.finish(generationId);
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                        }
                    });
                }); };
                if (!(req.cloudDataBase && req.cloudToken && req.user)) return [3 /*break*/, 6];
                _p.label = 1;
            case 1:
                _p.trys.push([1, 4, , 5]);
                return [4 /*yield*/, (0, cloudDataBridge_js_1.loadCloudBridgeStore)(req.cloudDataBase, req.cloudToken, req.user, req.params.projectId)];
            case 2:
                store = _p.sent();
                return [4 /*yield*/, (0, cloudDataBridge_js_1.runWithCloudBridge)(store, runGenerate)];
            case 3:
                _p.sent();
                return [3 /*break*/, 5];
            case 4:
                err_1 = _p.sent();
                msg = err_1 instanceof Error ? err_1.message : String(err_1);
                send({ type: 'error', generationId: generationId, message: msg || '云端数据桥接失败' });
                jobs.finish(generationId);
                if (!res.writableEnded)
                    res.end();
                return [3 /*break*/, 5];
            case 5: return [3 /*break*/, 9];
            case 6:
                _p.trys.push([6, 8, , 9]);
                return [4 /*yield*/, runGenerate()];
            case 7:
                _p.sent();
                return [3 /*break*/, 9];
            case 8:
                error_1 = _p.sent();
                send({ type: 'error', generationId: generationId, message: error_1 instanceof Error ? error_1.message : String(error_1) });
                jobs.finish(generationId);
                if (!res.writableEnded)
                    res.end();
                return [3 /*break*/, 9];
            case 9:
                jobs.finish(generationId);
                if (!res.writableEnded)
                    res.end();
                return [2 /*return*/];
        }
    });
}); });
