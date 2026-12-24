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
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatRouter = exports.HERMES_VISION_MISS_TIP = void 0;
exports.looksLikeHermesVisionMiss = looksLikeHermesVisionMiss;
var prototypeScreenshotReconstruction_js_1 = require("../../../shared/prototypeScreenshotReconstruction.js");
var prototypeCanvasContext_js_1 = require("../prototypeCanvasContext.js");
var prototypeCanvasCompletion_js_1 = require("../prototypeCanvasCompletion.js");
var prototypePreviewPolicy_js_1 = require("../../../shared/prototypePreviewPolicy.js");
var prototypeGeneratedBindings_js_1 = require("../prototypeGeneratedBindings.js");
var prototypeCanvasChat_js_1 = require("../prototypeCanvasChat.js");
var prototypeCanvasService_js_1 = require("../prototypeCanvasService.js");
var scopeBindings_js_1 = require("../scopeBindings.js");
var prototypeProgressivePreview_js_1 = require("../prototypeProgressivePreview.js");
var prototypeHostPlatform_1 = require("../prototypeHostPlatform");
var projectSnapshots_js_1 = require("../projectSnapshots.js");
var freeChatQuestions_js_1 = require("../../../shared/freeChatQuestions.js");
var freeChatExecutionPolicy_js_1 = require("../freeChatExecutionPolicy.js");
var freeChatModification_js_1 = require("../freeChatModification.js");
var browserChatScope_js_1 = require("../../../shared/browserChatScope.js");
var browserScreenshot_js_1 = require("../browserScreenshot.js");
var browserChat_js_1 = require("../browserChat.js");
var scopeBindings_js_2 = require("../scopeBindings.js");
var pendingChatSkillSelection_js_1 = require("../pendingChatSkillSelection.js");
var naturalDocumentTask_js_1 = require("../naturalDocumentTask.js");
var nativeOutput_js_1 = require("../../../shared/nativeOutput.js");
var nativeChatService_js_1 = require("../nativeChatService.js");
var nativeChatStore_js_1 = require("../nativeChatStore.js");
var chatContextBudget_js_1 = require("../../../shared/chatContextBudget.js");
var chatContextMemory_js_1 = require("../chatContextMemory.js");
var freeChatContext_js_1 = require("../freeChatContext.js");
var chatContinuationContext_js_1 = require("../../../shared/chatContinuationContext.js");
var prototypeFreeDesign_js_1 = require("../../../shared/prototypeFreeDesign.js");
var xiaopAgentContext_js_1 = require("../xiaopAgentContext.js");
var prototypeDiagnostics_js_1 = require("../prototypeDiagnostics.js");
var nativeSkillUses_js_1 = require("../nativeSkillUses.js");
var prototypeDiagnostics_js_2 = require("../prototypeDiagnostics.js");
var prototypeOnlyContext_js_1 = require("../prototypeOnlyContext.js");
var mobilePrototypeOperations_js_1 = require("../mobilePrototypeOperations.js");
var hermesCloud_js_1 = require("../hermesCloud.js");
var mobileCollaborationPolicy_js_1 = require("../mobileCollaborationPolicy.js");
var chatRepairPolicy_js_1 = require("../chatRepairPolicy.js");
var prototypeEditPlan_js_1 = require("../prototypeEditPlan.js");
var scopeBindings_js_3 = require("../scopeBindings.js");
var changeScopeForm_js_1 = require("../changeScopeForm.js");
var prototypeNoChange_js_1 = require("../prototypeNoChange.js");
var executionImpactPlan_js_1 = require("../executionImpactPlan.js");
var executionOptimization_js_1 = require("../executionOptimization.js");
var prototypeTaskDecision_js_1 = require("../prototypeTaskDecision.js");
var prototypePagePlanner_js_1 = require("../prototypePagePlanner.js");
var prototypePagePlan_js_1 = require("../../../shared/prototypePagePlan.js");
var prototypeAcceptedContent_js_1 = require("../prototypeAcceptedContent.js");
var prototypeSavePreparation_js_1 = require("../prototypeSavePreparation.js");
var prototypePreviewAvailability_js_1 = require("../prototypePreviewAvailability.js");
var chatMessageProvenance_js_1 = require("../chatMessageProvenance.js");
var prototypeFinalInteractions_js_1 = require("../prototypeFinalInteractions.js");
var prototypeStyleContext_js_1 = require("../prototypeStyleContext.js");
var prototypeStylePrompt_js_1 = require("../prototypeStylePrompt.js");
var generationContext_js_1 = require("../generationContext.js");
var generationTimingStore_js_1 = require("../generationTimingStore.js");
var runMeteredAgent_js_1 = require("../runMeteredAgent.js");
var documentRevision_js_1 = require("../documentRevision.js");
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var requestModel_js_1 = require("../agents/requestModel.js");
var reasoningMode_js_1 = require("../agents/reasoningMode.js");
var chatExecutionMeta_js_1 = require("../../../web/src/chatExecutionMeta.js");
var chatToolProgress_js_1 = require("../../../web/src/chatToolProgress.js");
var systemSkillExecution_js_1 = require("../systemSkillExecution.js");
var prototypeMobileAcceptance_js_1 = require("../prototypeMobileAcceptance.js");
var systemSkillContracts_js_1 = require("../systemSkillContracts.js");
var referencedFlow_js_1 = require("../referencedFlow.js");
var referencedMindmap_js_1 = require("../referencedMindmap.js");
var changeScopeForm_js_2 = require("../changeScopeForm.js");
var streamEventBuffer_js_1 = require("../streamEventBuffer.js");
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var node_crypto_1 = require("node:crypto");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var runner_js_1 = require("../agents/runner.js");
var cloudDataBridge_js_1 = require("../cloudDataBridge.js");
var db_js_1 = require("../db.js");
var prdReviews_js_1 = require("../prdReviews.js");
var demo_js_1 = require("../demo.js");
var odChat_js_1 = require("../prompts/odChat.js");
var prototypeFile_js_1 = require("../prompts/prototypeFile.js");
var structuredBusinessContext_js_1 = require("../prompts/structuredBusinessContext.js");
var chatAttachments_js_1 = require("../chatAttachments.js");
var knowledge_js_1 = require("../knowledge.js");
var detect_js_1 = require("../agents/detect.js");
var vision_js_1 = require("../agents/vision.js");
var settings_js_1 = require("../agents/settings.js");
var documents_js_1 = require("../documents.js");
var documentMutation_js_1 = require("../documentMutation.js");
var prototypePatch_js_1 = require("../prototypePatch.js");
var prototypeOperations_js_1 = require("../prototypeOperations.js");
var prototypeSafety_js_1 = require("../prototypeSafety.js");
var prototypeSanitize_js_1 = require("../prototypeSanitize.js");
var prototypeDynamicScript_js_1 = require("../prototypeDynamicScript.js");
var prototypeDeliveryPreflight_js_1 = require("../prototypeDeliveryPreflight.js");
var prototypeWorkspace_js_1 = require("../prototypeWorkspace.js");
var prototypeDeliveryReceipt_js_1 = require("../prototypeDeliveryReceipt.js");
var prototypeGenerationMode_js_1 = require("../prototypeGenerationMode.js");
var compileComponentsPrototype_ts_1 = require("../../../web/src/compileComponentsPrototype.ts");
var prdPreviewMd_ts_1 = require("../../../web/src/prdPreviewMd.ts");
var impactScope_ts_1 = require("../../../web/src/impactScope.ts");
var scopeBindings_js_4 = require("../scopeBindings.js");
var studioPages_ts_1 = require("../../../web/src/studioPages.ts");
var agentLogicSteps_js_1 = require("../agentLogicSteps.js");
var projectStatusDigest_js_1 = require("../projectStatusDigest.js");
var skillTemplates_js_1 = require("../skillTemplates.js");
var impactScopes_js_1 = require("../impactScopes.js");
var skills_js_1 = require("../skills.js");
var ocrGate_js_1 = require("../ocrGate.js");
var changeScopeForm_js_3 = require("../changeScopeForm.js");
var chatTurnPolicy_js_1 = require("../chatTurnPolicy.js");
var chatIntentAi_js_1 = require("../chatIntentAi.js");
var reqClarifyForm_js_1 = require("../reqClarifyForm.js");
var grillMeForm_js_1 = require("../grillMeForm.js");
var chatRuns_js_1 = require("../chatRuns.js");
var chatCancellation_js_1 = require("../chatCancellation.js");
var chatThreads_js_1 = require("../chatThreads.js");
var chatDelivery_js_1 = require("../chatDelivery.js");
var chatInteractionMode_js_1 = require("../chatInteractionMode.js");
var prdMerge_js_1 = require("../prdMerge.js");
var prdPreservation_js_1 = require("../prdPreservation.js");
var autoKbForRequirements_js_1 = require("../autoKbForRequirements.js");
var kbCiteFence_js_1 = require("../kbCiteFence.js");
function detectChatSkillKind(message) {
    if (message.startsWith("[patch — prototype]"))
        return "prototype";
    if (message.startsWith("[change — scoped]")) {
        if (/改动目标：prd_only/.test(message))
            return "prd";
        if (/改动目标：prototype_only/.test(message))
            return "prototype";
        if (/改动目标：both/.test(message))
            return "prototype"; // 随后会叠加 PRD Skill
        return "prototype";
    }
    if (message.startsWith("[next — review_prd]") || /^\s*\[next\s*[—–\-−]\s*review_prd\]/i.test(message))
        return "prd_review";
    if (message.startsWith("[next — generate_prototype]") ||
        /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message))
        return "prototype";
    if ((0, chatTurnPolicy_js_1.isGenerateRequirementsMessage)(message))
        return "requirements";
    if ((0, chatTurnPolicy_js_1.isGeneratePrdMessage)(message))
        return "prd";
    if (message.startsWith("[form answers — change_scope]")) {
        if (/只改\s*PRD|prd_only/i.test(message))
            return "prd";
        if (/只改原型|prototype_only/i.test(message))
            return "prototype";
        return "prototype";
    }
    if (message.startsWith("[form answers — req_clarify]")) {
        return "requirements";
    }
    if (message.startsWith("[form answers — discovery]")) {
        if (/proto_only/.test(message))
            return "prototype";
        // 只有澄清流程先返回 req_clarify；其它非原型模式直接生成需求分析。
        if ((0, chatTurnPolicy_js_1.isClarifyPipeline)(message))
            return null;
        return "requirements";
    }
    return null;
}
function getHermesSession(projectId, threadId) {
    var _a;
    if (threadId === void 0) { threadId = ""; }
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return null;
    if (threadId) {
        return ((_a = (0, chatThreads_js_1.getChatThread)(projectId, threadId)) === null || _a === void 0 ? void 0 : _a.hermesSessionId) || null;
    }
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT hermes_session_id as hermesSessionId FROM projects WHERE id = ?")
        .get(projectId);
    return (row === null || row === void 0 ? void 0 : row.hermesSessionId) || null;
}
function setHermesSession(projectId, sessionId, threadId) {
    if (threadId === void 0) { threadId = ""; }
    if ((0, cloudDataBridge_js_1.getCloudBridge)())
        return;
    if (threadId) {
        (0, chatThreads_js_1.setThreadHermesSession)(projectId, threadId, sessionId);
        return;
    }
    (0, db_js_1.getDb)()
        .prepare("UPDATE projects SET hermes_session_id = ? WHERE id = ?")
        .run(sessionId, projectId);
}
/** 对话可用的本机 Agent：严格按用户选择，不静默换另一个 */
function resolveChatAgent(agents, preferredOverride) {
    var settings = (0, settings_js_1.loadAgentSettings)();
    var preferred = (preferredOverride || settings.defaultAgent || "").trim();
    var pick = function (id) {
        var a = agents.find(function (x) { return x.id === id; });
        if (!(a === null || a === void 0 ? void 0 : a.available))
            return null;
        if (((0, apiProviders_js_1.isApiProvider)(id) || id === "harness" || id === "codex" || id === "cursor" || id === "openclaw") &&
            a.authOk === false) {
            return null;
        }
        return { agent: id, label: a.label };
    };
    if ((0, settings_js_1.isChatCliAgent)(preferred)) {
        return pick(preferred);
    }
    // 未指定时再按可用性挑一个
    return (pick("hermes") ||
        pick("deepseek") || pick("kimi") || pick("glm") || pick("qwen") ||
        pick("codex") ||
        pick("cursor") ||
        pick("openclaw"));
}
function isAbortLikeError(err, signal) {
    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
        return true;
    var msg = typeof err === "string"
        ? err
        : err instanceof Error
            ? err.message
            : String(err || "");
    var name = err instanceof Error ? err.name : "";
    return (name === "AbortError" ||
        /已取消生成|The user aborted|aborted|SIGKILL|SIGINT|signal\s*kill/i.test(msg));
}
function asAbortError(err) {
    var msg = typeof err === "string"
        ? err
        : err instanceof Error
            ? err.message
            : "";
    var e = new Error(/已取消/.test(msg) ? msg : "已取消生成");
    e.name = "AbortError";
    return e;
}
/** Hermes 已收到 --image 但仍说看不了图（常见于 DeepSeek 主模型 + 辅助视觉未配好） */
function looksLikeHermesVisionMiss(text) {
    var t = String(text || "");
    if (!t.trim())
        return false;
    return /没有成功传|看不了(内容|图|图片)|无法查看(该)?图|cannot see (the )?image|no image (attached|provided)|图片.*(失败|无法|看不到)|未能.*识图|vision_analyze.*(fail|error|timeout)/i.test(t);
}
exports.HERMES_VISION_MISS_TIP = [
    "（本机提示：截图其实已通过 --image 附带；若仍看不了，多半是当前 Hermes 主模型不能直接看图。",
    "请打开 ~/.hermes/config.yaml，在 auxiliary.vision 配置可用的视觉模型（如 gpt-4o / claude / qwen-vl），",
    "或把 model.default 换成带视觉能力的模型后重试。）",
].join("");
function streamAgentChat(opts) {
    return __awaiter(this, void 0, void 0, function () {
        var w;
        return __generator(this, function (_a) {
            w = opts.sourceWorkspace;
            if (!w || !(0, executionOptimization_js_1.canOptimizeWorkspace)(w) || (0, executionImpactPlan_js_1.hasAttemptedImpactExecution)(w))
                return [2 /*return*/, streamAgentChatOnce(__assign(__assign({}, opts), { executionProfile: 'legacy' }))];
            return [2 /*return*/, (0, executionImpactPlan_js_1.runImpactExecution)({ workspace: w, signal: opts.signal, notify: function (message) { return opts.send({ type: 'status', phase: 'thinking', message: message }); }, execute: function (profile, feedback) { return streamAgentChatOnce(__assign(__assign({}, opts), { executionProfile: profile, executionRepair: feedback })); } })];
        });
    });
}
function streamAgentChatOnce(opts) {
    return __awaiter(this, void 0, void 0, function () {
        var freeHtml, hasImages, docs, lightChat, forceFullPrompt, useResume, renderPrompt, prepareManagedHistory, prompt_1, full_1, nativeRuntime, _a, nativeHandoff, nativeResult, contextHistory, contextMemory, summaryMode, compacted, _b, prompt, built, full, sessionId, streamStarted, progressivePreview, _c, _d, _e, event_1, raw, message, piece, inner, recoveredArtifact, useRecoveredOperations, wrapped, piece, e_1_1, cleaned;
        var _this = this;
        var _f, e_1, _g, _h;
        var _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8;
        return __generator(this, function (_9) {
            switch (_9.label) {
                case 0:
                    freeHtml = (0, runner_js_1.looksLikeFreeHtmlPrototypePrompt)(opts.message);
                    hasImages = Boolean((_j = opts.imagePaths) === null || _j === void 0 ? void 0 : _j.length);
                    docs = (0, chatTurnPolicy_js_1.selectDocsForChatPrompt)(opts.message, opts.docs);
                    // docs were scoped once when the turn was prepared; do not narrow a full-generation PRD again here.
                    if (opts.sourceWorkspace) {
                        // prototype.html 已在 cwd 中；禁止再把完整正式原型复制进 Prompt。
                        docs.prototype = undefined;
                    }
                    lightChat = Boolean(opts.lightChat) &&
                        !((_l = (_k = opts.skill) === null || _k === void 0 ? void 0 : _k.content) === null || _l === void 0 ? void 0 : _l.trim()) &&
                        !freeHtml;
                    forceFullPrompt = freeHtml ||
                        Boolean(opts.freeChat) ||
                        Boolean((_o = (_m = opts.skill) === null || _m === void 0 ? void 0 : _m.content) === null || _o === void 0 ? void 0 : _o.trim()) ||
                        lightChat ||
                        hasImages ||
                        (0, chatTurnPolicy_js_1.isForceFullPromptMessage)(opts.message);
                    useResume = !opts.mobileDirect && opts.agent === "hermes" &&
                        !opts.sourceWorkspace &&
                        Boolean(opts.hermesSessionId) &&
                        !forceFullPrompt;
                    renderPrompt = function (context) {
                        var _a;
                        var optimized = opts.executionProfile === 'inline';
                        var baseTaskMessage = optimized ? (0, executionOptimization_js_1.optimizedWorkspaceTask)(opts.sourceWorkspace) + "\n【对话业务参考】\n" + context.memory + "\n" + (0, executionOptimization_js_1.cleanExecutionHistory)(context.history) : opts.sourceWorkspace ? opts.message + "\n\n【对话参考，不替代生成规范】\n" + context.memory + "\n" + JSON.stringify(context.history) : opts.message;
                        var taskMessage = baseTaskMessage + (opts.executionRepair ? "\n\n" + opts.executionRepair : "");
                        var extras = __assign(__assign({}, context.extras), { conversationMemory: context.memory, contextPrepared: Boolean(opts.freeChat) });
                        if (optimized)
                            console.log('[execution-optimization] ' + JSON.stringify({ phase: 'context', strategy: ((_a = opts.sourceWorkspace) === null || _a === void 0 ? void 0 : _a.autonomousEdit) ? 'ai-autonomous' : 'impact-plan', taskChars: taskMessage.length }));
                        return opts.mobileDirect
                            ? (0, mobileCollaborationPolicy_js_1.buildMobileDirectPrompt)({ message: taskMessage, history: context.history, docs: context.docs, skill: opts.skill ? __assign(__assign({}, opts.skill), { content: opts.skill.content.replaceAll(systemSkillContracts_js_1.PROTOTYPE_OPERATIONS_ACCEPTANCE, mobilePrototypeOperations_js_1.MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE) }) : undefined })
                            : opts.sourceWorkspace
                                ? (0, prototypeFile_js_1.buildPrototypeFilePrompt)({
                                    message: taskMessage,
                                    optimized: optimized,
                                    skill: opts.skill,
                                    extras: extras,
                                    requirements: opts.sourceWorkspace.hadBaseSource ? undefined : context.docs.requirements,
                                    fromBriefOnly: opts.sourceWorkspace.omitProjectDocuments,
                                })
                                : lightChat
                                    ? (0, odChat_js_1.buildProjectQuestionPrompt)(taskMessage, context.docs, context.history, extras)
                                    : useResume
                                        ? (0, odChat_js_1.buildChatResumeQuery)(taskMessage, context.docs, opts.skill, extras)
                                        : (0, odChat_js_1.buildChatPrompt)(context.history, taskMessage, context.docs, opts.skill, extras);
                    };
                    prepareManagedHistory = function () {
                        var args_1 = [];
                        for (var _i = 0; _i < arguments.length; _i++) {
                            args_1[_i] = arguments[_i];
                        }
                        return __awaiter(_this, __spreadArray([], args_1, true), void 0, function (checkCurrentRequest) {
                            var profile, summaryInputTokens, compacted;
                            var _this = this;
                            if (checkCurrentRequest === void 0) { checkCurrentRequest = true; }
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0:
                                        profile = (0, chatContextBudget_js_1.chatContextBudget)(opts.freeChat.model, (0, freeChatContext_js_1.configuredChatWindows)());
                                        summaryInputTokens = Math.floor(profile.inputBudgetTokens * (opts.freeChat.budgetScale === 0.5 ? 0.5 : 1));
                                        if (checkCurrentRequest && (0, chatContextBudget_js_1.estimateChatTokens)(opts.message) > summaryInputTokens - 700)
                                            throw new Error('当前输入超过模型上下文预算，请缩短当前消息；系统未截断当前请求，也未修改正式文档。');
                                        return [4 /*yield*/, (0, chatContextMemory_js_1.compactFreeChatHistory)({ database: (0, db_js_1.getDb)(), summaryInputTokens: summaryInputTokens, key: opts.freeChat.key, history: opts.history, availableDocuments: Object.keys((0, odChat_js_1.substantiveQuestionDocs)(opts.docs)), signal: opts.signal,
                                                summarize: function (prompt) { return __awaiter(_this, void 0, void 0, function () {
                                                    var result, _a, _b, _c, event_2, e_2_1;
                                                    var _d, e_2, _e, _f;
                                                    return __generator(this, function (_g) {
                                                        switch (_g.label) {
                                                            case 0:
                                                                opts.send({ type: 'status', phase: 'thinking', message: '正在压缩较早对话，保留已确认规则和最新纠正…' });
                                                                result = '';
                                                                _g.label = 1;
                                                            case 1:
                                                                _g.trys.push([1, 6, 7, 12]);
                                                                _a = true, _b = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({ agent: opts.agent, model: opts.freeChat.model || undefined, kind: 'requirements', brief: '[pm-context-summary]', prompt: prompt, streamOnly: false, classifyOnly: true, hermesSessionId: null, signal: opts.signal, timeoutMs: 45000 }, opts.userId));
                                                                _g.label = 2;
                                                            case 2: return [4 /*yield*/, _b.next()];
                                                            case 3:
                                                                if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                                                                _f = _c.value;
                                                                _a = false;
                                                                event_2 = _f;
                                                                if (event_2.type === 'delta')
                                                                    result += event_2.text;
                                                                if (event_2.type === 'artifact' && event_2.content.trim())
                                                                    result = event_2.content;
                                                                _g.label = 4;
                                                            case 4:
                                                                _a = true;
                                                                return [3 /*break*/, 2];
                                                            case 5: return [3 /*break*/, 12];
                                                            case 6:
                                                                e_2_1 = _g.sent();
                                                                e_2 = { error: e_2_1 };
                                                                return [3 /*break*/, 12];
                                                            case 7:
                                                                _g.trys.push([7, , 10, 11]);
                                                                if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                                                                return [4 /*yield*/, _e.call(_b)];
                                                            case 8:
                                                                _g.sent();
                                                                _g.label = 9;
                                                            case 9: return [3 /*break*/, 11];
                                                            case 10:
                                                                if (e_2) throw e_2.error;
                                                                return [7 /*endfinally*/];
                                                            case 11: return [7 /*endfinally*/];
                                                            case 12: return [2 /*return*/, result];
                                                        }
                                                    });
                                                }); } })];
                                    case 1:
                                        compacted = _a.sent();
                                        return [2 /*return*/, compacted];
                                }
                            });
                        });
                    };
                    if (!(lightChat && !opts.sourceWorkspace && (0, browserChat_js_1.connectedBrowser)(opts.userId, opts.browserScope))) return [3 /*break*/, 2];
                    prompt_1 = renderPrompt({ history: opts.history.slice(-8), memory: '', docs: opts.docs, extras: opts.extras || {} });
                    (_p = opts.onStreamStart) === null || _p === void 0 ? void 0 : _p.call(opts);
                    return [4 /*yield*/, (0, browserChat_js_1.runBrowserChat)({ owner: opts.userId, scope: opts.browserScope, prompt: prompt_1, signal: opts.signal, inspectScreenshot: opts.agent === 'codex' || opts.agent === 'cursor' ? undefined : function (images) { return (0, browserScreenshot_js_1.inspectBrowserScreenshot)({ userId: opts.userId, images: images, question: opts.message, signal: opts.signal, notify: function (message) { return opts.send({ type: 'status', phase: 'thinking', message: message }); } }); },
                            notify: function (message) { return opts.send({ type: 'status', phase: 'thinking', message: message }); },
                            invoke: function (content, images) { return __awaiter(_this, void 0, void 0, function () {
                                var text, canonical, _a, _b, _c, event_3, e_3_1;
                                var _d, e_3, _e, _f;
                                var _g;
                                return __generator(this, function (_h) {
                                    switch (_h.label) {
                                        case 0:
                                            text = '';
                                            _h.label = 1;
                                        case 1:
                                            _h.trys.push([1, 6, 7, 12]);
                                            _a = true, _b = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({ agent: opts.agent, model: ((_g = opts.freeChat) === null || _g === void 0 ? void 0 : _g.model) || undefined, kind: 'requirements', brief: '[pm-browser-chat]', prompt: content, streamOnly: true, managedChat: true, hermesSessionId: null, signal: opts.signal, imagePaths: __spreadArray(__spreadArray([], (opts.imagePaths || []), true), images, true), reasoningMode: opts.reasoningMode }, opts.userId));
                                            _h.label = 2;
                                        case 2: return [4 /*yield*/, _b.next()];
                                        case 3:
                                            if (!(_c = _h.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                                            _f = _c.value;
                                            _a = false;
                                            event_3 = _f;
                                            if (event_3.type === 'error')
                                                throw Error(event_3.message);
                                            if (event_3.type === 'delta')
                                                text += event_3.text;
                                            else if (event_3.type === 'artifact')
                                                canonical = event_3.content;
                                            else if (['thinking', 'tool', 'connection', 'usage', 'tick'].includes(event_3.type))
                                                opts.send(event_3);
                                            _h.label = 4;
                                        case 4:
                                            _a = true;
                                            return [3 /*break*/, 2];
                                        case 5: return [3 /*break*/, 12];
                                        case 6:
                                            e_3_1 = _h.sent();
                                            e_3 = { error: e_3_1 };
                                            return [3 /*break*/, 12];
                                        case 7:
                                            _h.trys.push([7, , 10, 11]);
                                            if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                                            return [4 /*yield*/, _e.call(_b)];
                                        case 8:
                                            _h.sent();
                                            _h.label = 9;
                                        case 9: return [3 /*break*/, 11];
                                        case 10:
                                            if (e_3) throw e_3.error;
                                            return [7 /*endfinally*/];
                                        case 11: return [7 /*endfinally*/];
                                        case 12: return [2 /*return*/, canonical !== null && canonical !== void 0 ? canonical : text];
                                    }
                                });
                            }); } })];
                case 1:
                    full_1 = _9.sent();
                    opts.send({ type: 'delta', text: full_1 });
                    return [2 /*return*/, { full: full_1, sessionId: null }];
                case 2:
                    if (!opts.freeChat) return [3 /*break*/, 4];
                    return [4 /*yield*/, (0, nativeChatService_js_1.resolveNativeRuntime)(opts.agent, opts.freeChat.model, opts.signal, opts.freeChat.runtimeInfo)];
                case 3:
                    _a = _9.sent();
                    return [3 /*break*/, 5];
                case 4:
                    _a = null;
                    _9.label = 5;
                case 5:
                    nativeRuntime = _a;
                    nativeHandoff = null;
                    if (!(opts.freeChat && (nativeRuntime === null || nativeRuntime === void 0 ? void 0 : nativeRuntime.supported))) return [3 /*break*/, 9];
                    if (!(lightChat && !opts.sourceWorkspace && !opts.mobileDirect)) return [3 /*break*/, 7];
                    return [4 /*yield*/, (0, nativeChatService_js_1.runNativeChat)({ database: (0, db_js_1.getDb)(), key: opts.freeChat.key, runtime: nativeRuntime, run: (0, nativeChatService_js_1.nativeRun)(nativeRuntime, opts.userId), message: opts.message, history: opts.history, docs: opts.docs, extras: opts.extras, signal: opts.signal, images: opts.imagePaths, send: opts.send, bootstrap: function () { return prepareManagedHistory(false); } })];
                case 6:
                    nativeResult = _9.sent();
                    if (nativeResult)
                        return [2 /*return*/, { full: nativeResult.text, sessionId: null }];
                    return [3 /*break*/, 9];
                case 7:
                    if (!!lightChat) return [3 /*break*/, 9];
                    return [4 /*yield*/, (0, nativeChatService_js_1.nativeConversationHandoff)({ database: (0, db_js_1.getDb)(), key: opts.freeChat.key, runtime: nativeRuntime, run: (0, nativeChatService_js_1.nativeRun)(nativeRuntime, opts.userId), signal: opts.signal, send: opts.send })];
                case 8:
                    nativeHandoff = _9.sent();
                    _9.label = 9;
                case 9:
                    contextHistory = opts.history, contextMemory = '', summaryMode = 'none';
                    if (!opts.freeChat) return [3 /*break*/, 13];
                    if (!nativeHandoff) return [3 /*break*/, 10];
                    _b = { history: opts.history.slice(-4), memory: nativeHandoff, mode: 'semantic' };
                    return [3 /*break*/, 12];
                case 10: return [4 /*yield*/, prepareManagedHistory()];
                case 11:
                    _b = _9.sent();
                    _9.label = 12;
                case 12:
                    compacted = _b;
                    contextHistory = compacted.history;
                    contextMemory = compacted.memory;
                    summaryMode = compacted.mode;
                    if (summaryMode === 'extractive')
                        opts.send({ type: 'status', phase: 'thinking', message: '摘要暂未生成，正在使用关键原文节选；完整历史仍保留。' });
                    _9.label = 13;
                case 13:
                    if (opts.freeChat) {
                        built = (0, freeChatContext_js_1.buildBudgetedFreeChatPrompt)({ model: opts.freeChat.model, budgetScale: opts.freeChat.budgetScale, request: opts.message, history: contextHistory, originalHistory: opts.history, memory: contextMemory, mode: summaryMode, docs: opts.sourceWorkspace ? { requirements: opts.sourceWorkspace.hadBaseSource ? undefined : opts.docs.requirements } : opts.docs, extras: opts.extras, render: renderPrompt });
                        prompt = built.prompt;
                        opts.send({ type: 'context_usage', usage: __assign(__assign({}, built.report), { management: !lightChat ? 'task' : 'pm', managementReason: !lightChat && nativeHandoff ? '已提取原生会话摘要，使用独立文档任务生成' : (nativeRuntime === null || nativeRuntime === void 0 ? void 0 : nativeRuntime.reason) || (nativeRuntime ? (0, nativeChatStore_js_1.nativeDisabledReason)((0, db_js_1.getDb)(), nativeRuntime.fingerprint) : '') }) });
                        opts.send({ type: 'status', phase: 'thinking', message: '正在根据当前对话思考…' });
                    }
                    else
                        prompt = renderPrompt({ history: opts.history, memory: '', docs: lightChat ? opts.docs : docs, extras: opts.extras || {} });
                    console.log("[chat] prompt skill=".concat(((_q = opts.skill) === null || _q === void 0 ? void 0 : _q.label) || "-", " skillChars=").concat(((_s = (_r = opts.skill) === null || _r === void 0 ? void 0 : _r.content) === null || _s === void 0 ? void 0 : _s.length) || 0, " resume=").concat(useResume ? 1 : 0, " promptChars=").concat(prompt.length, " msg=").concat(String(opts.message || "").slice(0, 48)));
                    full = "";
                    sessionId = opts.agent === "hermes" ? opts.hermesSessionId || null : null;
                    streamStarted = false;
                    progressivePreview = (0, prototypeProgressivePreview_js_1.createPrototypePreviewPublisher)({ enabled: (0, prototypePreviewPolicy_js_1.canStreamNewPrototype)(((_t = opts.sourceWorkspace) === null || _t === void 0 ? void 0 : _t.baseHtml) || opts.docs.prototype), emit: opts.send, sourcePath: (_u = opts.sourceWorkspace) === null || _u === void 0 ? void 0 : _u.sourcePath, baseSource: (_v = opts.sourceWorkspace) === null || _v === void 0 ? void 0 : _v.baseHtml, allowStandalone: Boolean(opts.sourceWorkspace) || skillKindForRunner(opts.message, (_w = opts.skill) === null || _w === void 0 ? void 0 : _w.label) === 'prototype' });
                    _9.label = 14;
                case 14:
                    _9.trys.push([14, , 27, 28]);
                    _9.label = 15;
                case 15:
                    _9.trys.push([15, 20, 21, 26]);
                    _c = true, _d = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({
                        agent: opts.agent,
                        kind: skillKindForRunner(opts.message, (_x = opts.skill) === null || _x === void 0 ? void 0 : _x.label),
                        prompt: prompt,
                        brief: opts.message,
                        streamOnly: true,
                        fastEdit: opts.fastEdit,
                        managedChat: Boolean(opts.freeChat),
                        reasoningMode: opts.reasoningMode,
                        hermesSessionId: useResume ? opts.hermesSessionId : null,
                        imagePaths: opts.imagePaths,
                        signal: opts.signal,
                        cwd: (_y = opts.sourceWorkspace) === null || _y === void 0 ? void 0 : _y.root,
                        directSourceWorkspace: Boolean(opts.sourceWorkspace),
                        directSourceRequiresPrd: Boolean((_z = opts.sourceWorkspace) === null || _z === void 0 ? void 0 : _z.requirePrdUpdate),
                        optimizedSourceCompletion: opts.executionProfile === 'inline',
                        executionImpactPlanning: false,
                        directSourceCompletion: opts.sourceWorkspace && opts.sourceWorkspaceCompletionProbe
                            ? {
                                sourcePath: opts.sourceWorkspace.sourcePath,
                                watchPaths: opts.sourceWorkspace.requirePrdUpdate
                                    ? [opts.sourceWorkspace.prdPath]
                                    : [],
                                validate: opts.sourceWorkspaceCompletionProbe,
                                // 仅在 CLI 正常退出后验收，生成中的阶段文件不能作为成品。
                            }
                            : undefined,
                        // 文件源码编辑与其它正式生成使用统一时限；不会降级到非文件路径。
                        // 意图识别 / 结构化表单阶段不会进入本调用。
                        timeoutMs: (0, runner_js_1.resolveChatGenerationTimeoutMs)({
                            agent: opts.agent,
                            directSourceWorkspace: Boolean(opts.sourceWorkspace),
                            hasImages: Boolean((_0 = opts.imagePaths) === null || _0 === void 0 ? void 0 : _0.length),
                        }),
                    }, opts.userId));
                    _9.label = 16;
                case 16: return [4 /*yield*/, _d.next()];
                case 17:
                    if (!(_e = _9.sent(), _f = _e.done, !_f)) return [3 /*break*/, 19];
                    _h = _e.value;
                    _c = false;
                    event_1 = _h;
                    if ((_1 = opts.signal) === null || _1 === void 0 ? void 0 : _1.aborted) {
                        throw asAbortError();
                    }
                    if (event_1.type === "connection" || event_1.type === "agent_message") {
                        opts.send(event_1);
                        return [3 /*break*/, 18];
                    }
                    if (event_1.type === "tick") {
                        raw = event_1.message || "AI \u5904\u7406\u4E2D\u2026\u5DF2 ".concat(event_1.elapsedSec, " \u79D2");
                        message = String(raw).replace(/处理中（静默模式暂无中间输出）/g, "正在思考");
                        opts.send({
                            type: "status",
                            phase: "thinking",
                            message: message,
                        });
                        return [3 /*break*/, 18];
                    }
                    if (event_1.type === "tool") {
                        opts.send({ type: "tool", tool: event_1.tool });
                        return [3 /*break*/, 18];
                    }
                    if (event_1.type === "thinking") {
                        piece = String(event_1.text || "");
                        if (!piece)
                            return [3 /*break*/, 18];
                        if (!streamStarted) {
                            streamStarted = true;
                            (_2 = opts.onStreamStart) === null || _2 === void 0 ? void 0 : _2.call(opts);
                        }
                        // thinking 永不进入正文；HermesReplyClassifier 会把“行首正式 artifact”
                        // 单独提升为 delta。这里不再做包含式兜底，避免 artifact 示例带出整段推理。
                        opts.send({ type: "thinking", text: piece });
                        return [3 /*break*/, 18];
                    }
                    if (event_1.type === "artifact") {
                        if (opts.sourceWorkspace) {
                            // 文件级交付不接受 stdout artifact；保留 stdout 仅用于执行摘要。
                            return [3 /*break*/, 18];
                        }
                        // 只读问答的 artifact 事件承载最终正文（如 Hermes 原始 Markdown），
                        // 不能包装成 prototype，否则保存时被只读边界删除而只剩终端排版。
                        if (lightChat && event_1.content.trim()) {
                            full = event_1.content.trim();
                            if (!streamStarted) {
                                streamStarted = true;
                                (_3 = opts.onStreamStart) === null || _3 === void 0 ? void 0 : _3.call(opts);
                            }
                            if (!opts.suppressAssistantDeltas) {
                                opts.send({ type: "stream_reset", message: "正在整理回复…" });
                                opts.send({ type: "delta", text: full });
                            }
                            return [3 /*break*/, 18];
                        }
                        inner = String(event_1.content || "").trim();
                        if (!inner)
                            return [3 /*break*/, 18];
                        if ('authoritative' in event_1 && event_1.authoritative === true) {
                            full = inner;
                            if (!streamStarted) {
                                streamStarted = true;
                                (_4 = opts.onStreamStart) === null || _4 === void 0 ? void 0 : _4.call(opts);
                            }
                            opts.send({ type: "stream_reset", message: "正在整理最终回复…" });
                            if (!opts.suppressAssistantDeltas)
                                opts.send({ type: "delta", text: full });
                            return [3 /*break*/, 18];
                        }
                        recoveredArtifact = /<artifact\b/i.test(inner)
                            ? inner
                            : "<artifact type=\"prototype\">\n".concat(inner, "\n</artifact>");
                        useRecoveredOperations = (0, prototypeOperations_js_1.shouldUseRecoveredPrototypeOperations)(full, recoveredArtifact);
                        if (/<artifact\b[^>]*>[\s\S]*?<\/artifact\s*>/i.test(full) &&
                            !useRecoveredOperations) {
                            return [3 /*break*/, 18];
                        }
                        if (/<artifact\b/i.test(full) && full.includes(inner.slice(0, Math.min(120, inner.length)))) {
                            return [3 /*break*/, 18];
                        }
                        wrapped = recoveredArtifact;
                        if (!full) {
                            if (!streamStarted) {
                                streamStarted = true;
                                (_5 = opts.onStreamStart) === null || _5 === void 0 ? void 0 : _5.call(opts);
                            }
                            opts.send({ type: "status", phase: "streaming", message: "正在输出…" });
                        }
                        if (useRecoveredOperations) {
                            full = wrapped;
                            opts.send({ type: "stream_reset", message: "正在整理最终回复…" });
                            if (!opts.suppressAssistantDeltas)
                                opts.send({ type: "delta", text: full });
                        }
                        else {
                            full = "".concat(full.trim(), "\n\n").concat(wrapped).trim();
                            opts.send({ type: "delta", text: "\n\n".concat(wrapped) });
                        }
                        return [3 /*break*/, 18];
                    }
                    if (event_1.type === "delta") {
                        piece = String(event_1.text || "");
                        if (!piece)
                            return [3 /*break*/, 18];
                        // 规则回显块不进对话框流
                        if ((0, runner_js_1.looksLikeInstructionEcho)(piece) && !full)
                            return [3 /*break*/, 18];
                        if (!full) {
                            if (!streamStarted) {
                                streamStarted = true;
                                (_6 = opts.onStreamStart) === null || _6 === void 0 ? void 0 : _6.call(opts);
                            }
                            opts.send({ type: "status", phase: "streaming", message: "正在输出…" });
                        }
                        full += piece;
                        progressivePreview.pushText(full);
                        if (!opts.suppressAssistantDeltas) {
                            opts.send({ type: "delta", text: piece });
                        }
                    }
                    else if (event_1.type === "session") {
                        sessionId = event_1.sessionId;
                    }
                    else if (event_1.type === "error") {
                        if (isAbortLikeError(event_1.message, opts.signal)) {
                            throw asAbortError(event_1.message);
                        }
                        opts.send({ type: "error", message: event_1.message });
                        throw new Error(event_1.message);
                    }
                    _9.label = 18;
                case 18:
                    _c = true;
                    return [3 /*break*/, 16];
                case 19: return [3 /*break*/, 26];
                case 20:
                    e_1_1 = _9.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 26];
                case 21:
                    _9.trys.push([21, , 24, 25]);
                    if (!(!_c && !_f && (_g = _d.return))) return [3 /*break*/, 23];
                    return [4 /*yield*/, _g.call(_d)];
                case 22:
                    _9.sent();
                    _9.label = 23;
                case 23: return [3 /*break*/, 25];
                case 24:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 25: return [7 /*endfinally*/];
                case 26: return [3 /*break*/, 28];
                case 27:
                    progressivePreview.pushText(full);
                    progressivePreview.close(!((_7 = opts.signal) === null || _7 === void 0 ? void 0 : _7.aborted));
                    return [7 /*endfinally*/];
                case 28:
                    if ((_8 = opts.signal) === null || _8 === void 0 ? void 0 : _8.aborted) {
                        throw asAbortError();
                    }
                    cleaned = opts.agent === "hermes" ? (0, runner_js_1.stripHermesCliChrome)(full) : full;
                    if ((0, runner_js_1.looksLikeInstructionEcho)(cleaned)) {
                        cleaned =
                            "（AI 未给出有效回复，可能复读了内部说明。请换一句再说，或点停止后重试。）";
                    }
                    if (hasImages && looksLikeHermesVisionMiss(cleaned)) {
                        cleaned = "".concat(cleaned.trim(), "\n\n").concat(exports.HERMES_VISION_MISS_TIP);
                    }
                    return [2 /*return*/, { full: cleaned, sessionId: sessionId }];
            }
        });
    });
}
function generateDynamicGrillMeForm(opts) {
    return __awaiter(this, void 0, void 0, function () {
        var skill, repairReason, attempt, prompt_2, full, _a, _b, _c, event_4, e_4_1, normalized;
        var _d, e_4, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    skill = (0, grillMeForm_js_1.resolveGrillMeSkill)(opts.userId);
                    repairReason = "";
                    attempt = 1;
                    _g.label = 1;
                case 1:
                    if (!(attempt <= (opts.continuous ? 1 : 2))) return [3 /*break*/, 15];
                    prompt_2 = (0, grillMeForm_js_1.buildGrillMePrompt)({
                        brief: opts.brief,
                        discoveryAnswers: opts.discoveryAnswers,
                        interviewAnswers: opts.interviewAnswers,
                        allowComplete: opts.allowComplete,
                        continuous: opts.continuous,
                        skill: skill,
                        repairReason: repairReason,
                    });
                    full = "";
                    opts.send({
                        type: "status",
                        phase: "thinking",
                        message: attempt === 1
                            ? opts.allowComplete
                                ? "正在调用系统工具，判断是否还需继续追问…"
                                : "正在调用系统工具，根据 Brief 生成针对性问题…"
                            : "正在修正问题表单格式…",
                    });
                    _g.label = 2;
                case 2:
                    _g.trys.push([2, 7, 8, 13]);
                    _a = true, _b = (e_4 = void 0, __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({
                        agent: opts.agent,
                        kind: "requirements",
                        prompt: prompt_2,
                        brief: "[grill-me — generate_questions]",
                        streamOnly: true,
                        fastEdit: true,
                        hermesSessionId: null,
                        signal: opts.signal,
                        timeoutMs: (0, runner_js_1.resolveChatGenerationTimeoutMs)({
                            agent: opts.agent,
                            directSourceWorkspace: false,
                            hasImages: false,
                        }),
                    }, opts.userId)));
                    _g.label = 3;
                case 3: return [4 /*yield*/, _b.next()];
                case 4:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 6];
                    _f = _c.value;
                    _a = false;
                    event_4 = _f;
                    if (event_4.type === "delta")
                        full += event_4.text;
                    else if (event_4.type === "artifact" && !full.includes(event_4.content)) {
                        full += event_4.content;
                    }
                    else if (event_4.type === "tool") {
                        opts.send({ type: "tool", tool: event_4.tool });
                    }
                    else if (event_4.type === "thinking" && event_4.text.trim()) {
                        opts.send({ type: "thinking", text: event_4.text });
                    }
                    else if (event_4.type === "tick") {
                        opts.send({
                            type: "status",
                            phase: "thinking",
                            message: event_4.message || "AI \u6B63\u5728\u8BBE\u8BA1\u95EE\u9898\u2026\u5DF2 ".concat(event_4.elapsedSec, " \u79D2"),
                        });
                    }
                    else if (event_4.type === "error") {
                        throw new Error(event_4.message);
                    }
                    _g.label = 5;
                case 5:
                    _a = true;
                    return [3 /*break*/, 3];
                case 6: return [3 /*break*/, 13];
                case 7:
                    e_4_1 = _g.sent();
                    e_4 = { error: e_4_1 };
                    return [3 /*break*/, 13];
                case 8:
                    _g.trys.push([8, , 11, 12]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 10];
                    return [4 /*yield*/, _e.call(_b)];
                case 9:
                    _g.sent();
                    _g.label = 10;
                case 10: return [3 /*break*/, 12];
                case 11:
                    if (e_4) throw e_4.error;
                    return [7 /*endfinally*/];
                case 12: return [7 /*endfinally*/];
                case 13:
                    normalized = (0, grillMeForm_js_1.normalizeAiGrillMeDecision)(full, Boolean(opts.allowComplete));
                    if (normalized.ok) {
                        if (normalized.complete) {
                            return [2 /*return*/, { complete: true, skillLabel: skill.label }];
                        }
                        return [2 /*return*/, {
                                complete: false,
                                message: normalized.message,
                                questionCount: normalized.questions.length,
                                skillLabel: skill.label,
                            }];
                    }
                    repairReason = normalized.reason;
                    _g.label = 14;
                case 14:
                    attempt += 1;
                    return [3 /*break*/, 1];
                case 15: throw new Error("grill-me \u672A\u8FD4\u56DE\u6709\u6548\u8BBF\u8C08\u7ED3\u679C\uFF1A".concat(repairReason));
            }
        });
    });
}
function skillKindForRunner(message, skillLabel) {
    // 优先消息前缀 / 表单意图，避免正文「需求清单」把 PRD 回合误标成 requirements
    var detected = detectChatSkillKind(message);
    if (detected)
        return detected;
    var label = String(skillLabel || "");
    if (/评审/.test(label) || /review_prd/.test(message))
        return "prd_review";
    if (/原型/.test(label) || /proto_only|generate_prototype|generationMode\s*=\s*free/i.test(message)) {
        return "prototype";
    }
    if (/PRD/.test(label) || /generate_prd|prd_from_brief/i.test(message)) {
        return "prd";
    }
    if (/需求分析/.test(label) || /requirements/i.test(message)) {
        return "requirements";
    }
    return "prd";
}
function currentProjectScopeBindings(projectId) {
    var bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
    if (bridge)
        return (0, scopeBindings_js_4.parseBindingsJson)(bridge.scopeBindingsJson || "").bindings;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?")
        .get(projectId);
    return (0, scopeBindings_js_4.parseBindingsJson)((row === null || row === void 0 ? void 0 : row.bindingsJson) || "").bindings;
}
function refreshThreadScopeTitles(projectId, threads) {
    var byId = new Map(currentProjectScopeBindings(projectId).map(function (binding) { return [
        binding.scopeId,
        binding.title,
    ]; }));
    return threads.map(function (thread) {
        if (!thread.scopeId)
            return thread;
        var currentTitle = byId.get(thread.scopeId);
        if (!currentTitle || currentTitle === thread.scopeTitle)
            return thread;
        (0, chatThreads_js_1.syncChatThreadScopeTitle)(projectId, thread.id, currentTitle);
        return __assign(__assign({}, thread), { scopeTitle: currentTitle });
    });
}
function visibleThreadScopeAliases(projectId, requestedScopeId, requestedScopeTitle) {
    var id = String(requestedScopeId || "").trim();
    var titleKey = String(requestedScopeTitle || "")
        .replace(/\s+/g, "")
        .replace(/(?:页面|页)$/u, "")
        .toLowerCase();
    var bindings = currentProjectScopeBindings(projectId);
    var exact = bindings.find(function (binding) {
        var surfaceId = String(binding.surfaceId || "").trim();
        return (binding.scopeId === id ||
            surfaceId === id ||
            "screen-".concat(surfaceId) === id ||
            "modal-".concat(surfaceId) === id ||
            "drawer-".concat(surfaceId) === id);
    });
    var byTitle = titleKey
        ? bindings.filter(function (binding) {
            return String(binding.title || "")
                .replace(/\s+/g, "")
                .replace(/(?:页面|页)$/u, "")
                .toLowerCase() === titleKey;
        })
        : [];
    var matched = exact || (byTitle.length === 1 ? byTitle[0] : null);
    if (!matched)
        return [];
    var surfaceId = String(matched.surfaceId || "").trim();
    return [
        matched.scopeId,
        surfaceId,
        surfaceId ? "screen-".concat(surfaceId) : "",
        surfaceId ? "modal-".concat(surfaceId) : "",
        surfaceId ? "drawer-".concat(surfaceId) : "",
    ].filter(Boolean);
}
exports.chatRouter = (0, express_1.Router)({ mergeParams: true });
exports.chatRouter.use(auth_js_1.authMiddleware);
exports.chatRouter.use(xiaopAgentContext_js_1.xiaopAgentRequest);
exports.chatRouter.use(function (_req, _res, next) { return (0, executionOptimization_js_1.withExecutionOptimization)((0, executionOptimization_js_1.executionOptimizationEnabled)(), next); });
// Planning only: no chat messages, runs, prototype workspaces or document writes.
exports.chatRouter.post("/prototype-page-plan", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var abort, disconnect, cleanup, brief, answers, model_1, agent_1, attachments_1, detected, prompt_3, plan, error_1;
    var _a, _b, _c, _d, _e, _f;
    return __generator(this, function (_g) {
        switch (_g.label) {
            case 0:
                abort = new AbortController();
                disconnect = function () { if (!res.writableEnded)
                    abort.abort(); };
                res.on("close", disconnect);
                _g.label = 1;
            case 1:
                _g.trys.push([1, 5, 6, 7]);
                brief = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.brief) || "").trim(), answers = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.answers) || "").trim();
                if (!brief)
                    return [2 /*return*/, void res.status(400).json({ error: "请先填写业务需求，再确认页面清单" })];
                model_1 = (0, requestModel_js_1.parseRequestModel)((_c = req.body) === null || _c === void 0 ? void 0 : _c.model);
                agent_1 = String(((_d = req.body) === null || _d === void 0 ? void 0 : _d.agent) || (0, settings_js_1.loadAgentSettings)().defaultAgent);
                if (!(0, settings_js_1.isChatCliAgent)(agent_1))
                    return [2 /*return*/, void res.status(400).json({ error: "请选择可用智能体" })];
                return [4 /*yield*/, (0, chatAttachments_js_1.prepareChatAttachments)({
                        projectId: req.params.projectId, ids: Array.isArray((_e = req.body) === null || _e === void 0 ? void 0 : _e.attachmentIds) ? req.body.attachmentIds.map(String) : [], message: brief,
                        cloud: req.cloudDataBase && req.cloudToken ? { projectId: req.params.projectId, base: req.cloudDataBase, token: req.cloudToken } : undefined,
                        signal: abort.signal,
                    })];
            case 2:
                attachments_1 = _g.sent();
                cleanup = attachments_1.cleanup;
                return [4 /*yield*/, (0, detect_js_1.detectAgents)(false, agent_1)];
            case 3:
                detected = _g.sent();
                if (!resolveChatAgent(detected, agent_1))
                    throw new Error("当前智能体不可用，请检查登录或选择其它智能体");
                if (attachments_1.imagePaths.length && !(0, vision_js_1.resolveVisionChatAgent)(detected, agent_1))
                    throw new Error("当前智能体不支持识图，请选择支持图片的模型，或手动填写页面清单");
                prompt_3 = (0, prototypePagePlanner_js_1.buildPrototypePagePlanningPrompt)(brief, answers, attachments_1.rows.map(function (row) { return row.extractedText || ""; }).join("\n\n"), req.cloudDataBase ? "团队项目上下文以本轮 Brief、对话与附件为准" : (0, prototypeCanvasContext_js_1.prototypeCanvasContext)(req.params.projectId, String(((_f = req.body) === null || _f === void 0 ? void 0 : _f.threadId) || "")));
                return [4 /*yield*/, (0, prototypePagePlanner_js_1.recognizePrototypePagePlan)({ prompt: prompt_3, signal: abort.signal, generate: function (planningPrompt) { return __awaiter(void 0, void 0, void 0, function () {
                            var output, artifact, _a, _b, _c, event_5, e_5_1;
                            var _d, e_5, _e, _f;
                            return __generator(this, function (_g) {
                                switch (_g.label) {
                                    case 0:
                                        output = '', artifact = '';
                                        _g.label = 1;
                                    case 1:
                                        _g.trys.push([1, 6, 7, 12]);
                                        _a = true, _b = __asyncValues((0, runMeteredAgent_js_1.runMeteredAgent)({ agent: agent_1, model: model_1, kind: 'requirements', brief: '[pm-prototype-page-plan]', prompt: planningPrompt,
                                            streamOnly: true, classifyOnly: true, fastEdit: true, hermesSessionId: null, imagePaths: attachments_1.imagePaths,
                                            signal: abort.signal, timeoutMs: (0, runner_js_1.resolveChatGenerationTimeoutMs)({ agent: agent_1, directSourceWorkspace: false, hasImages: attachments_1.imagePaths.length > 0 }) }, req.user.id));
                                        _g.label = 2;
                                    case 2: return [4 /*yield*/, _b.next()];
                                    case 3:
                                        if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                                        _f = _c.value;
                                        _a = false;
                                        event_5 = _f;
                                        if (event_5.type === 'delta')
                                            output += event_5.text;
                                        else if (event_5.type === 'artifact')
                                            artifact = event_5.content;
                                        else if (event_5.type === 'error')
                                            throw new Error(event_5.message);
                                        _g.label = 4;
                                    case 4:
                                        _a = true;
                                        return [3 /*break*/, 2];
                                    case 5: return [3 /*break*/, 12];
                                    case 6:
                                        e_5_1 = _g.sent();
                                        e_5 = { error: e_5_1 };
                                        return [3 /*break*/, 12];
                                    case 7:
                                        _g.trys.push([7, , 10, 11]);
                                        if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                                        return [4 /*yield*/, _e.call(_b)];
                                    case 8:
                                        _g.sent();
                                        _g.label = 9;
                                    case 9: return [3 /*break*/, 11];
                                    case 10:
                                        if (e_5) throw e_5.error;
                                        return [7 /*endfinally*/];
                                    case 11: return [7 /*endfinally*/];
                                    case 12: return [2 /*return*/, [artifact, output].filter(Boolean)];
                                }
                            });
                        }); } })];
            case 4:
                plan = _g.sent();
                res.json({ plan: plan });
                return [3 /*break*/, 7];
            case 5:
                error_1 = _g.sent();
                if (!abort.signal.aborted && !res.headersSent)
                    res.status(error_1 instanceof chatAttachments_js_1.ChatAttachmentError ? 422 : 400).json({ error: "影响范围识别失败：" + (error_1 instanceof Error ? error_1.message : "暂未取得识别结果，请重新识别") });
                return [3 /*break*/, 7];
            case 6:
                res.off("close", disconnect);
                cleanup === null || cleanup === void 0 ? void 0 : cleanup();
                return [7 /*endfinally*/];
            case 7: return [2 /*return*/];
        }
    });
}); });
/** 前端点「停止」：主动中止本项目当前对话（杀掉 CLI） */
exports.chatRouter.post("/cancel", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b;
    var runId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.runId) || "").trim();
    var requestedThreadId = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.threadId) || "").trim();
    var threadId = requestedThreadId === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    var canvasCancelled = runId ? (0, prototypeCanvasService_js_1.cancelCanvasRun)(req.user.id, req.params.projectId, runId) : false;
    var ok = canvasCancelled || chatCancellation_js_1.chatCancellationRegistry.cancel(req.user.id, req.params.projectId, runId || undefined, threadId);
    if (runId) {
        var run = (0, chatRuns_js_1.getChatRun)(runId);
        if (run &&
            run.userId === req.user.id &&
            run.projectId === req.params.projectId &&
            (run.status === "queued" || run.status === "running")) {
            (0, chatRuns_js_1.updateChatRun)(runId, {
                status: "cancelled",
                deliveryStatus: "no_result",
                failureCode: "user_cancelled",
                failureMessage: "用户已停止生成",
                resumable: false,
            });
        }
    }
    res.json({ ok: true, cancelled: ok });
});
/** SSE 断线后查询本轮状态，并从最后收到的 sequence 续取事件。 */
exports.chatRouter.get("/runs/active", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var requestedThreadId = String(req.query.threadId || "").trim();
    var threadId = requestedThreadId === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    res.json({
        run: (0, chatRuns_js_1.getLatestActiveChatRun)(req.params.projectId, req.user.id, threadId),
    });
});
exports.chatRouter.get("/threads", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var scopeId = String(req.query.scopeId || "").trim();
    var scopeTitle = String(req.query.scopeTitle || "").trim();
    var scopeAliases = visibleThreadScopeAliases(req.params.projectId, scopeId, scopeTitle);
    var threads = refreshThreadScopeTitles(req.params.projectId, (0, chatThreads_js_1.listVisibleChatThreads)(req.params.projectId, scopeId, (0, db_js_1.getDb)(), scopeAliases));
    res.json({
        threads: threads,
        hasLegacy: (0, chatThreads_js_1.hasLegacyChatMessages)(req.params.projectId),
    });
});
exports.chatRouter.post("/threads", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
    var scopeId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.scopeId) || "").trim();
    var requestedScopeTitle = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.scopeTitle) || "").trim();
    var projectLevel = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.projectLevel) === true;
    if (((_d = req.body) === null || _d === void 0 ? void 0 : _d.freeChatContinuation) === true) {
        var database_1 = (0, db_js_1.getDb)(), sourceId_1 = String(((_e = req.body) === null || _e === void 0 ? void 0 : _e.sourceThreadId) || '').trim();
        var source_1 = sourceId_1 === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? null : (0, chatThreads_js_1.getChatThread)(req.params.projectId, sourceId_1);
        if (!source_1 && sourceId_1 !== chatThreads_js_1.LEGACY_CHAT_THREAD_ID)
            return res.status(404).json({ error: '续接来源对话不存在' });
        var key_1 = String(((_f = req.body) === null || _f === void 0 ? void 0 : _f.continuationKey) || '').slice(0, 200);
        if (!key_1)
            return res.status(400).json({ error: '缺少续接请求标识' });
        (0, chatContinuationContext_js_1.ensureChatContinuationSchema)(database_1);
        var result = database_1.transaction(function () {
            var _a, _b;
            var existing = (0, chatContinuationContext_js_1.existingChatContinuation)(database_1, req.params.projectId, sourceId_1, key_1);
            if (existing)
                return (0, chatThreads_js_1.getChatThread)(req.params.projectId, existing);
            var thread = (0, chatThreads_js_1.createChatThread)({ projectId: req.params.projectId, scopeId: (source_1 === null || source_1 === void 0 ? void 0 : source_1.scopeId) || '', scopeTitle: (source_1 === null || source_1 === void 0 ? void 0 : source_1.scopeTitle) || '', createdBy: req.user.id, sourceThreadId: source_1 === null || source_1 === void 0 ? void 0 : source_1.id, agent: String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.agent) || (source_1 === null || source_1 === void 0 ? void 0 : source_1.agent) || '') });
            (0, chatContinuationContext_js_1.recordChatContinuation)(database_1, req.params.projectId, thread.id, sourceId_1, key_1, String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.pendingMessage) || ''));
            return thread;
        })();
        return res.json({ thread: result });
    }
    if (projectLevel) {
        if (scopeId || requestedScopeTitle) {
            return res.status(400).json({ error: "项目默认对话不能绑定影响范围" });
        }
        var thread_1 = (0, chatThreads_js_1.ensureProjectChatThread)({
            projectId: req.params.projectId,
            createdBy: req.user.id,
            title: String(((_g = req.body) === null || _g === void 0 ? void 0 : _g.title) || "").trim(),
            agent: String(((_h = req.body) === null || _h === void 0 ? void 0 : _h.agent) || "").trim(),
        });
        return res.json({ thread: thread_1 });
    }
    if (!scopeId || !requestedScopeTitle) {
        return res.status(400).json({ error: "请先选择影响范围后再新增对话" });
    }
    var currentBinding = currentProjectScopeBindings(req.params.projectId).find(function (binding) { return binding.scopeId === scopeId; });
    if (!currentBinding) {
        return res.status(409).json({ error: "当前影响范围已不存在，请刷新后重试" });
    }
    var thread = (0, chatThreads_js_1.createChatThread)({
        projectId: req.params.projectId,
        scopeId: scopeId,
        scopeTitle: currentBinding.title,
        sourceThreadId: String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.sourceThreadId) || "").trim(),
        createdBy: req.user.id,
        title: String(((_k = req.body) === null || _k === void 0 ? void 0 : _k.title) || "").trim(),
        agent: String(((_l = req.body) === null || _l === void 0 ? void 0 : _l.agent) || "").trim(),
    });
    res.json({ thread: thread });
});
exports.chatRouter.get('/runs/provenance', (0, auth_js_1.requireProjectRole)('owner', 'editor', 'viewer'), function (req, res) {
    var raw = String(req.query.threadId || '').trim();
    res.json({ sources: (0, chatMessageProvenance_js_1.chatMessageProvenance)((0, db_js_1.getDb)(), req.params.projectId, req.user.id, raw === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? '' : raw) });
});
exports.chatRouter.get("/runs/:runId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var run = (0, chatRuns_js_1.getChatRun)(req.params.runId);
    if (!run || run.projectId !== req.params.projectId) {
        return res.status(404).json({ error: "未找到该对话任务" });
    }
    res.json({ run: run });
});
exports.chatRouter.get("/runs/:runId/events", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var run = (0, chatRuns_js_1.getChatRun)(req.params.runId);
    if (!run || run.projectId !== req.params.projectId) {
        return res.status(404).json({ error: "未找到该对话任务" });
    }
    var after = Number(req.query.after || 0);
    res.json({ run: run, events: (0, chatRuns_js_1.listChatRunEvents)(run.id, after) });
});
exports.chatRouter.get("/messages", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var _a;
    (0, documents_js_1.ensureProjectDocuments)(req.params.projectId);
    var requestedThreadId = String(req.query.threadId || "").trim();
    var threadId = requestedThreadId === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    var thread = threadId ? (0, chatThreads_js_1.getChatThread)(req.params.projectId, threadId) : null;
    if (threadId && !thread) {
        return res.status(404).json({ error: "未找到该对话" });
    }
    var messages = (0, db_js_1.getDb)()
        .prepare("SELECT\n           m.id,\n           m.role,\n           m.content,\n           m.created_at as createdAt,\n           '' AS agent\n         FROM chat_messages m\n         WHERE m.project_id = ? AND COALESCE(m.thread_id, '') = ?\n         ORDER BY m.created_at ASC")
        .all(req.params.projectId, threadId);
    var sources = (0, chatMessageProvenance_js_1.chatMessageProvenance)((0, db_js_1.getDb)(), req.params.projectId, req.user.id, threadId);
    for (var _i = 0, messages_1 = messages; _i < messages_1.length; _i++) {
        var message = messages_1[_i];
        message.agent = ((_a = sources[message.id]) === null || _a === void 0 ? void 0 : _a.agent) || '';
    }
    var requirements = (0, documents_js_1.getDocument)(req.params.projectId, "requirements");
    var prd = (0, documents_js_1.getDocument)(req.params.projectId, "prd");
    var prototype = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
    res.json(__assign(__assign({ messages: (0, prototypeCanvasCompletion_js_1.restoreCanvasCompletionCards)((0, db_js_1.getDb)(), req.params.projectId, threadId, messages) }, (req.query.includeContinuation === '1' ? { contextHistory: (0, chatContinuationContext_js_1.readChatContinuationHistory)((0, db_js_1.getDb)(), req.params.projectId, threadId) } : {})), { agent: (thread === null || thread === void 0 ? void 0 : thread.agent) || (0, settings_js_1.loadAgentSettings)().defaultAgent, pendingSkillSelection: (0, pendingChatSkillSelection_js_1.recoverPendingChatSkillSelection)((0, db_js_1.getDb)(), req.params.projectId, req.user.id, threadId), documents: { requirements: requirements, prd: prd, prototype: prototype } }));
});
/** 混合模式：本机 AI 跑完后把对话写回云端 */
exports.chatRouter.post("/messages", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b;
    var projectId = req.params.projectId;
    var requestedThreadId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.threadId) || "").trim();
    var threadId = requestedThreadId === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
    if (threadId && !(0, chatThreads_js_1.getChatThread)(projectId, threadId)) {
        return res.status(404).json({ error: "未找到该对话" });
    }
    var raw = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.messages)
        ? req.body.messages
        : [req.body];
    var db = (0, db_js_1.getDb)();
    var inserted = [];
    for (var _i = 0, raw_1 = raw; _i < raw_1.length; _i++) {
        var item = raw_1[_i];
        var role = String((item === null || item === void 0 ? void 0 : item.role) || "").trim();
        var content = String((item === null || item === void 0 ? void 0 : item.content) || "");
        if (role !== "user" && role !== "assistant")
            continue;
        if (!content.trim())
            continue;
        var id = (0, nanoid_1.nanoid)();
        var createdAt = (0, db_js_1.nowIso)();
        db.prepare("INSERT INTO chat_messages (id, project_id, thread_id, role, content, created_at)\n         VALUES (?, ?, ?, ?, ?, ?)").run(id, projectId, threadId, role, content, createdAt);
        inserted.push({ id: id, role: role, createdAt: createdAt });
    }
    if (inserted.length) {
        db.prepare("UPDATE projects SET updated_at = ? WHERE id = ?").run((0, db_js_1.nowIso)(), projectId);
    }
    res.json({ ok: true, inserted: inserted });
});
exports.chatRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), prototypeCanvasChat_js_1.canvasChatMiddleware, function (req, res, next) {
    var _a, _b;
    var model;
    try {
        model = (0, requestModel_js_1.parseRequestModel)((_a = req.body) === null || _a === void 0 ? void 0 : _a.model);
    }
    catch (error) {
        return void res.status(400).json({ error: error.message });
    }
    return (0, requestModel_js_1.withRequestModel)(String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.agent) || (0, settings_js_1.loadAgentSettings)().defaultAgent), model, function () { return next(); });
}, function (req, res, next) { return __awaiter(void 0, void 0, void 0, function () {
    var raw, threadId, store, error_2;
    var _a, _b;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                if (!req.cloudDataBase || !req.cloudToken || !req.user)
                    return [2 /*return*/, next()];
                _c.label = 1;
            case 1:
                _c.trys.push([1, 4, , 5]);
                raw = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.threadId) || '').trim(), threadId = raw === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? '' : raw;
                return [4 /*yield*/, (0, cloudDataBridge_js_1.loadCloudBridgeStore)(req.cloudDataBase, req.cloudToken, req.user, req.params.projectId, threadId, String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.threadScopeId) || ''))];
            case 2:
                store = _c.sent();
                return [4 /*yield*/, (0, cloudDataBridge_js_1.runWithCloudBridge)(store, function () { return __awaiter(void 0, void 0, void 0, function () { return __generator(this, function (_a) {
                        next();
                        return [2 /*return*/];
                    }); }); })];
            case 3:
                _c.sent();
                return [3 /*break*/, 5];
            case 4:
                error_2 = _c.sent();
                res.status(502).json({ error: error_2 instanceof Error ? error_2.message : '团队数据读取失败' });
                return [3 /*break*/, 5];
            case 5: return [2 /*return*/];
        }
    });
}); }, function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var message, interactionMode, fromFreeChat, commandMessage, mobilePolicy, mobileDirectEdit, connectedWebTask, pureChatMode, isDiscoveryPrototypeTurn, forceModifyModeForm, forceFlowDiscoveryForm, clientAbort, userId, projectId, requestedThreadId, threadId, chatThread, submittedScopedPlan, submittedPatchMeta, formResolvedScope, formResolution, locked_1, modes, patchResolution, historicalRunBoundScope, runBoundScope, effectiveFocusScopeTitle, runId, transportClosed, onClientGone, onResponseOrSocketClosed, cleanupChatAttachments, runChat, store, _a, err_1, msg, err_2, aborted, failureMessage, publicFailureMessage;
    var _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
    return __generator(this, function (_p) {
        switch (_p.label) {
            case 0:
                message = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.message) || "").trim();
                if (!message)
                    return [2 /*return*/, res.status(400).json({ error: "请输入内容" })];
                return [4 /*yield*/, (0, systemSkillExecution_js_1.handleExplicitSystemSkill)(req, res, message, 'studio')];
            case 1:
                if (_p.sent())
                    return [2 /*return*/];
                interactionMode = (0, chatInteractionMode_js_1.parseChatInteractionMode)((_c = req.body) === null || _c === void 0 ? void 0 : _c.interactionMode);
                fromFreeChat = interactionMode === 'chat';
                commandMessage = (0, chatTurnPolicy_js_1.isCommandUserMessage)(message);
                mobilePolicy = (0, mobileCollaborationPolicy_js_1.mobileCollaborationPolicy)((_d = req.body) === null || _d === void 0 ? void 0 : _d.collaborationProfile, interactionMode, message.startsWith("[form answers — change_scope]") || message.startsWith("[change — scoped]"));
                mobileDirectEdit = false;
                connectedWebTask = (0, browserChatScope_js_1.isConnectedBrowserTask)(message, !!(0, browserChat_js_1.connectedBrowser)(req.user.id, (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, String(((_e = req.body) === null || _e === void 0 ? void 0 : _e.threadId) || ''))));
                if (connectedWebTask && !commandMessage)
                    interactionMode = 'chat';
                pureChatMode = (0, chatInteractionMode_js_1.isReadOnlyChatMode)(interactionMode) && !commandMessage;
                isDiscoveryPrototypeTurn = !pureChatMode && (0, prototypeOnlyContext_js_1.isPrototypeOnlyCreation)(message);
                forceModifyModeForm = (0, chatInteractionMode_js_1.shouldForceModifyForm)({
                    mode: interactionMode,
                    commandMessage: commandMessage,
                });
                forceFlowDiscoveryForm = (0, chatInteractionMode_js_1.shouldForceDiscoveryForm)({
                    mode: interactionMode,
                    commandMessage: commandMessage,
                });
                clientAbort = new AbortController();
                userId = req.user.id;
                projectId = req.params.projectId;
                requestedThreadId = String(((_f = req.body) === null || _f === void 0 ? void 0 : _f.threadId) || "").trim();
                threadId = requestedThreadId === chatThreads_js_1.LEGACY_CHAT_THREAD_ID ? "" : requestedThreadId;
                chatThread = threadId ? (0, chatThreads_js_1.getChatThread)(projectId, threadId) : null;
                if (threadId && !chatThread) {
                    return [2 /*return*/, res.status(404).json({ error: "未找到该对话，请刷新后重试" })];
                }
                submittedScopedPlan = pureChatMode
                    ? null
                    : (0, changeScopeForm_js_3.parseChangeScopeFormAnswers)(message);
                submittedPatchMeta = pureChatMode
                    ? null
                    : (0, demo_js_1.parsePatchPrototypeMessage)(message);
                formResolvedScope = null;
                // 表单选择是本轮写入目标的唯一事实源。线程 scope 只帮助兼容范围改名，
                // 不能覆盖用户刚刚确认的范围，否则项目级/旧线程会产生“范围不匹配”。
                if (submittedScopedPlan) {
                    formResolution = !(chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId)
                        ? (0, changeScopeForm_js_1.resolveProjectChangeScopePlan)(submittedScopedPlan, currentProjectScopeBindings(projectId), ((_g = (0, documents_js_1.getDocument)(projectId, "prototype")) === null || _g === void 0 ? void 0 : _g.content) || "")
                        : (0, changeScopeForm_js_3.resolveChangeExecutionScope)(submittedScopedPlan, (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId)
                            ? { scopeId: chatThread.scopeId, scopeTitle: chatThread.scopeTitle }
                            : null, currentProjectScopeBindings(projectId));
                    if (!formResolution.ok) {
                        return [2 /*return*/, res.status(409).json({ error: formResolution.error })];
                    }
                    submittedScopedPlan = formResolution.plan;
                    if (submittedScopedPlan.changeTarget !== "prd_only") {
                        locked_1 = (0, changeScopeForm_js_2.lockedGenerationModesByScope)(currentProjectScopeBindings(projectId), ((_h = (0, documents_js_1.getDocument)(projectId, "prototype")) === null || _h === void 0 ? void 0 : _h.content) || "");
                        modes = __spreadArray([], new Set(submittedScopedPlan.scopes.map(function (title) { return locked_1[title]; }).filter(Boolean)), true);
                        if (modes.length > 1)
                            return [2 /*return*/, res.status(409).json({ error: "所选影响范围的绘制模式不同，请分别提交修改" })];
                        if (modes[0])
                            submittedScopedPlan.generationMode = modes[0];
                        else if (submittedScopedPlan.generationMode === "library")
                            submittedScopedPlan.generationMode = "free";
                    }
                    formResolvedScope = formResolution.scope;
                }
                else if (submittedPatchMeta === null || submittedPatchMeta === void 0 ? void 0 : submittedPatchMeta.scopes.length) {
                    patchResolution = (0, changeScopeForm_js_3.resolveChangeExecutionScope)({
                        scopes: submittedPatchMeta.scopes,
                        prototypeSurfaceIds: [],
                        changeTarget: submittedPatchMeta.changeTarget,
                        userIntent: submittedPatchMeta.instruction,
                        generationMode: submittedPatchMeta.generationMode,
                    }, (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId)
                        ? { scopeId: chatThread.scopeId, scopeTitle: chatThread.scopeTitle }
                        : null, currentProjectScopeBindings(projectId));
                    if (!patchResolution.ok) {
                        return [2 /*return*/, res.status(409).json({ error: patchResolution.error })];
                    }
                    formResolvedScope = patchResolution.scope;
                }
                historicalRunBoundScope = (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId)
                    ? { scopeId: chatThread.scopeId, scopeTitle: chatThread.scopeTitle }
                    : null;
                runBoundScope = (0, changeScopeForm_js_3.chooseChangeExecutionScope)(formResolvedScope, historicalRunBoundScope, currentProjectScopeBindings(projectId));
                if (!formResolvedScope && (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId) && runBoundScope) {
                    (0, chatThreads_js_1.syncChatThreadScopeTitle)(projectId, chatThread.id, runBoundScope.scopeTitle);
                }
                if ((0, chatRuns_js_1.hasActiveRunForScope)(projectId, (fromFreeChat ? "" : runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeId) || "", threadId || "__legacy_unbound__")) {
                    return [2 /*return*/, res.status(409).json({
                            error: runBoundScope ? "\u5F71\u54CD\u8303\u56F4\u300C".concat(runBoundScope.scopeTitle, "\u300D\u5DF2\u6709\u5176\u4ED6\u5BF9\u8BDD\u6B63\u5728\u4FEE\u6539\uFF0C\u8BF7\u7B49\u5F85\u5B8C\u6210\uFF1B\u4E0D\u540C\u5F71\u54CD\u8303\u56F4\u53EF\u5E76\u884C\u3002") : "项目已有其他对话正在修改，请等待完成后再进行项目级修改",
                        })];
                }
                effectiveFocusScopeTitle = (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeTitle) || ((chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId) ? String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.focusScopeTitle) || "").trim() : "");
                runId = String(((_k = req.body) === null || _k === void 0 ? void 0 : _k.runId) || (0, nanoid_1.nanoid)());
                (0, chatRuns_js_1.createChatRun)({
                    id: runId,
                    projectId: projectId,
                    userId: userId,
                    threadId: threadId,
                    scopeId: fromFreeChat ? "" : (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeId) || "",
                    agent: String(((_l = req.body) === null || _l === void 0 ? void 0 : _l.agent) || ""),
                });
                // 停止请求可能在本 POST 之前到达；命中墓碑时绝不能再创建 AI 进程。
                if (chatCancellation_js_1.chatCancellationRegistry.isCancelledBeforeStart(userId, projectId, runId, threadId)) {
                    (0, chatRuns_js_1.updateChatRun)(runId, {
                        status: "cancelled",
                        deliveryStatus: "no_result",
                        failureCode: "user_cancelled",
                        failureMessage: "用户已停止生成",
                        resumable: false,
                    });
                    return [2 /*return*/, res.status(499).json({ error: "已取消生成" })];
                }
                chatCancellation_js_1.chatCancellationRegistry.register(userId, projectId, clientAbort, runId, threadId);
                transportClosed = false;
                onClientGone = function () { transportClosed = true; };
                // 注意：不要用 req.on("close")——POST 正文读完就会 close，会误当成「用户取消」
                req.on("aborted", onClientGone);
                onResponseOrSocketClosed = function () {
                    if (!res.writableEnded)
                        onClientGone();
                };
                res.on("close", onResponseOrSocketClosed);
                (_m = req.socket) === null || _m === void 0 ? void 0 : _m.once("close", onResponseOrSocketClosed);
                cleanupChatAttachments = function () { };
                runChat = function () { return __awaiter(void 0, void 0, void 0, function () {
                    var err, requestedScopeAdditions, naturalDirectoryOnly, templateId, requestedAgent, citationIds, attachmentIds, citedContext, citedQuery, citationRows, preparedAttachments, attachmentRows, chatImagePaths, agentsMd, promptExtras, storeMessage, bits, _i, citationRows_1, c, _a, attachmentRows_1, a, isImage, alt, err, preferred, agents, err, chatAgent, hasImageAttachments, visionRoute, hint, projectName, recent, candidates, task, route, plan, isPatch, isGeneratePrototypeTurn, confirmedPagePlan, focusScopesEarly, genModeEarly, isFreeScopeOverwrite, isFullPrototypeRegen, reqDocEarly, prdDocEarly, protoDocEarly, baseRevisions, bridgeEarly, isFirstUserTurnEarly, bindingsJsonEarly, bindingsRowEarly, _b, bindingsEarly, navOrderEarly, projectScopeTitles, inferredIntent, _c, offerChangeScopeFormRules, mayServeWithoutCli, codex, hermes, deepseek, cursor, hint, harness, db, t, userMsgId, bridge, history, executionScopeDiffersFromThread, inheritedHistory, lastUser, i, executionHistory, forceFirstTurnForm, isFirstUserTurn, reqDoc, prdDoc, protoDoc, patchMetaEarly, bindings, extraScopeTitles, recentActs, agentMessage, clarifiedRequirements, requirementsInterviewAnswerSource, scopedPlan, formalPrototypeSurfaces, prototypeCreationScopes, missingPrototypeScopes, isInitialPrototypeSurfaceCreation, scopedPrdScopes, boundScopeError, semanticPrototypeTask, _d, prototypeEditPlan, hasExplicitEditPlan, projectCreatesMissing, scopedFullPageReplacement, allowScopeFullPageReplacement, canonicalTargetSurfaceIds, prototypeOperationTargets, prototypeOperationBaseRevision, prototypeTurnRequestsSource, executionSource, selectedReasoningMode, localEditSurfaceIds, localEditScopes, hasExistingPrototypeTarget, fullHtmlArtifact, structuredOperationsPreferred, usePrototypeSourceWorkspace, canonicalPatch_1, failure, host, scopes, platforms, platform, embedded, chosen, newPage, ids, modules, visualStyle, error_3, failure, renamedPrdMappings, canonical, failure, refs, requiresPrototypeOperations, confirmedPrototypeRequirements, prototypeOperationsFallbackTask, applyPrototypeNavigationForRun, freeIntent, offerChangeScopeForm, digest, attachScopeDirectoryHint, skillKind, customSkillUserId, customSkillTemplateId, skipPrototypeStyleSkill, skill, wantsBothDocs, prdSkill, protoSkill, autoKbCites, projectName, priorUserTexts, emitPersistedEvent, streamBuffer, executionTools, executionReasoning, executionMessages, executionNative, executionNativeEvents, executionStartedAt, freeChatContext, send, assertCurrentRun, docType, labels, docsCtx, generationScopes, workspaceScopes, currentPageIdentityContext, sourceWorkspaceAgentMessage, prototypeValidationWorkspace, prototypeSourceWorkspace, recordPrototypeDiagnostic, validateRequestedDirectory, recordPrototypePreviewTiming, generatedPreviewSession, parseRunOperations, logicTracker, pendingAssistantMessageId, finishAssistant, allAnswers, checklist, completeMessage, failure, recentConversation, documentContext, allAnswers, generated, checklist, completeMessage, questionMessage, error_4, failure, structureError, failure, generated, error_5, failure, allAnswers, originalBrief, discoveryAnswers, failure, decision, checklist, completeMessage, error_6, failure, formMsg, allScopeTitles, scopeTitles, emptyAction, reply, formMsg, patchPlan, full_2, err_3, active, genModeSelected, logicPlan, planStepIds, chatHasImages, effectiveGenMode, resolved, full, nextSessionId, visionFailedAfterRetries, onStreamStart, prototypeWorkspaceFailureReason, prototypePreviewRetryable, prototypeWorkspaceValidated, prototypeWorkspaceDeliveryEnabled, hydratePrototypeFromWorkspace, workspaceStreamOptions, imageRepairAttempts, canRepairImage, visionStartedAt, result, visionErr_1, result, firstErr_1, result, cssRepairMessage, cssRepair, retryMessage, retry, expectedForRun, presentTypes_1, presentPrototypeOperations, prototypeOperationsPreflightReason, prototypeArtifactPreflightReason, latestPrototype, preflight, navigationEdit, unifiedCandidate, checkReplyPreview, reason, missingBeforeCommit, scopeForm, reply, automaticPrototypeRepairs, previousPrototypeRepairReason, _loop_1, repairRound, state_1, scopedPrototypeRepairReasons, unsafeScopedPrototypeReasons, targetDescription, scopedRepairInstruction, retry, gated, err, err_4, id, at, content, errMsg, aborted, failureText, publicAgentMessage;
                    var _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14, _15, _16, _17, _18;
                    return __generator(this, function (_19) {
                        switch (_19.label) {
                            case 0:
                                if (clientAbort.signal.aborted) {
                                    err = new Error("已取消生成");
                                    err.name = "AbortError";
                                    throw err;
                                }
                                requestedScopeAdditions = [];
                                naturalDirectoryOnly = false;
                                templateId = ((_e = req.body) === null || _e === void 0 ? void 0 : _e.templateId)
                                    ? String(req.body.templateId)
                                    : (0, prototypeScreenshotReconstruction_js_1.isScreenshotReconstructionRequest)(message) ? prototypeScreenshotReconstruction_js_1.SCREENSHOT_RECONSTRUCTION_ID : undefined;
                                requestedAgent = ((_f = req.body) === null || _f === void 0 ? void 0 : _f.agent)
                                    ? String(req.body.agent)
                                    : undefined;
                                citationIds = Array.isArray((_g = req.body) === null || _g === void 0 ? void 0 : _g.citationIds)
                                    ? req.body.citationIds
                                        .map(function (x) { return String(x || "").trim(); })
                                        .filter(Boolean)
                                        .slice(0, 12)
                                    : [];
                                attachmentIds = Array.isArray((_h = req.body) === null || _h === void 0 ? void 0 : _h.attachmentIds)
                                    ? req.body.attachmentIds
                                        .map(function (x) { return String(x || "").trim(); })
                                        .filter(Boolean)
                                        .slice(0, 8)
                                    : [];
                                citedContext = String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.citedContext) || "")
                                    .trim()
                                    .slice(0, 12000);
                                citedQuery = String(((_k = req.body) === null || _k === void 0 ? void 0 : _k.citedQuery) || "")
                                    .trim()
                                    .slice(0, 500);
                                citationRows = isDiscoveryPrototypeTurn ? [] : (0, knowledge_js_1.getKnowledgeChunksByIds)(req.params.projectId, citationIds, req.user.id);
                                return [4 /*yield*/, (0, chatAttachments_js_1.prepareChatAttachments)({
                                        projectId: req.params.projectId, ids: attachmentIds,
                                        message: message,
                                        cloud: (0, cloudDataBridge_js_1.getCloudBridge)(), signal: clientAbort.signal,
                                    })];
                            case 1:
                                preparedAttachments = _19.sent();
                                cleanupChatAttachments = preparedAttachments.cleanup;
                                attachmentRows = preparedAttachments.rows;
                                chatImagePaths = preparedAttachments.imagePaths;
                                agentsMd = (isDiscoveryPrototypeTurn || process.env.PM_MOBILE_AI_EXECUTOR === '1') ? '' : (0, knowledge_js_1.getAgentsMdSummary)(req.params.projectId, 4000, req.user.id);
                                promptExtras = {
                                    userId: req.user.id,
                                    citations: citationRows.map(function (c) { return ({
                                        title: c.title,
                                        heading: c.heading,
                                        content: c.content,
                                    }); }),
                                    attachments: attachmentRows.map(function (a) { return ({
                                        filename: a.filename,
                                        text: a.extractedText,
                                        isImage: (0, ocrGate_js_1.isImageAttachmentFilename)(a.filename) ||
                                            /^image\//i.test(String(a.mime || "")),
                                        attachedViaCli: chatImagePaths.length > 0,
                                    }); }),
                                    agentsMd: agentsMd || undefined,
                                    citedContext: isDiscoveryPrototypeTurn ? undefined : citedContext || undefined,
                                };
                                storeMessage = message;
                                if (citationRows.length || attachmentRows.length || citedContext) {
                                    bits = [message, ""];
                                    if (citedContext) {
                                        bits.push("\u3010\u4E00\u952E\u5F15\u7528\u77E5\u8BC6\u5E93".concat(citedQuery ? " \u00B7 \u68C0\u7D22\uFF1A".concat(citedQuery) : "", "\u3011"), citedContext.slice(0, 4000), "");
                                    }
                                    if (citationRows.length) {
                                        bits.push("【已引用知识库】");
                                        for (_i = 0, citationRows_1 = citationRows; _i < citationRows_1.length; _i++) {
                                            c = citationRows_1[_i];
                                            bits.push("- ".concat(c.title).concat(c.heading ? " > ".concat(c.heading) : ""));
                                        }
                                    }
                                    if (attachmentRows.length) {
                                        bits.push("【附件】");
                                        for (_a = 0, attachmentRows_1 = attachmentRows; _a < attachmentRows_1.length; _a++) {
                                            a = attachmentRows_1[_a];
                                            isImage = (0, ocrGate_js_1.isImageAttachmentFilename)(a.filename) ||
                                                /^image\//i.test(String(a.mime || ""));
                                            if (isImage) {
                                                alt = String(a.filename || "截图").replace(/([\\\]])/g, "\\$1");
                                                bits.push("![".concat(alt, "](/api/projects/").concat(encodeURIComponent(req.params.projectId), "/attachments/").concat(encodeURIComponent(a.id), "/file \"\u70B9\u51FB\u653E\u5927\u67E5\u770B\")"));
                                            }
                                            else {
                                                bits.push("- ".concat(a.filename));
                                            }
                                        }
                                    }
                                    storeMessage = bits.join("\n");
                                }
                                if (clientAbort.signal.aborted) {
                                    err = new Error("已取消生成");
                                    err.name = "AbortError";
                                    throw err;
                                }
                                preferred = requestedAgent || (0, settings_js_1.loadAgentSettings)().defaultAgent || "";
                                return [4 /*yield*/, (0, detect_js_1.detectAgents)(false, (0, settings_js_1.isChatCliAgent)(preferred) ? preferred : undefined)];
                            case 2:
                                agents = _19.sent();
                                if (clientAbort.signal.aborted) {
                                    err = new Error("已取消生成");
                                    err.name = "AbortError";
                                    throw err;
                                }
                                chatAgent = resolveChatAgent(agents, preferred);
                                hasImageAttachments = attachmentRows.some(function (a) {
                                    return (0, ocrGate_js_1.isImageAttachmentFilename)(a.filename) ||
                                        /^image\//i.test(String(a.mime || ""));
                                });
                                visionRoute = hasImageAttachments
                                    ? (0, vision_js_1.resolveVisionChatAgent)(agents, preferred)
                                    : null;
                                if (hasImageAttachments && !visionRoute) {
                                    hint = "\u5F53\u524D\u6240\u9009 ".concat(preferred || "Agent", " \u4E0D\u53EF\u7528\u6216\u4E0D\u652F\u6301\u8BC6\u56FE\u3002\u8BF7\u68C0\u67E5\u8BE5 Agent \u7684\u767B\u5F55\u4E0E\u89C6\u89C9\u6A21\u578B\u914D\u7F6E\uFF0C\u6216\u624B\u52A8\u9009\u62E9\u5176\u4ED6 Agent\uFF1B\u7CFB\u7EDF\u4E0D\u4F1A\u81EA\u52A8\u5207\u6362\u3002");
                                    (0, chatRuns_js_1.updateChatRun)(runId, {
                                        status: "failed",
                                        deliveryStatus: "delivery_failed",
                                        failureCode: "VISION_AGENT_UNAVAILABLE",
                                        failureMessage: hint,
                                        resumable: true,
                                    });
                                    return [2 /*return*/, res.status(400).json({
                                            error: hint,
                                            code: "VISION_AGENT_UNAVAILABLE",
                                            requestedAgent: preferred || null,
                                            visionAgents: agents
                                                .filter(function (item) { return item.visionCapable; })
                                                .map(function (item) { return ({
                                                id: item.id,
                                                label: item.label,
                                                available: item.available,
                                                authOk: item.authOk,
                                                hint: item.visionHint,
                                            }); }),
                                        })];
                                }
                                if (visionRoute) {
                                    chatAgent = {
                                        agent: visionRoute.agent,
                                        label: visionRoute.label,
                                    };
                                }
                                if (!(interactionMode === 'chat' && !commandMessage && chatAgent && !connectedWebTask)) return [3 /*break*/, 4];
                                projectName = (0, cloudDataBridge_js_1.getCloudBridge)() ? undefined : (_l = (0, db_js_1.getDb)().prepare('SELECT name FROM projects WHERE id=?').get(projectId)) === null || _l === void 0 ? void 0 : _l.name;
                                recent = ((_m = (0, cloudDataBridge_js_1.getCloudBridge)()) === null || _m === void 0 ? void 0 : _m.chatHistory) || (0, db_js_1.getDb)().prepare('SELECT role,content FROM chat_messages WHERE project_id=? AND thread_id=? ORDER BY created_at DESC LIMIT 8').all(projectId, threadId).reverse();
                                candidates = currentProjectScopeBindings(projectId).filter(function (binding) { return !(0, studioPages_ts_1.isStudioDocumentPage)(binding); });
                                return [4 /*yield*/, (0, naturalDocumentTask_js_1.recognizeNaturalDocumentTask)({ agent: chatAgent.agent, message: message, projectName: projectName, history: recent, scopeCandidates: candidates.map(function (_a) {
                                            var scopeId = _a.scopeId, title = _a.title, surfaceId = _a.surfaceId;
                                            return ({ scopeId: scopeId, title: title, surfaceId: surfaceId });
                                        }), pageCandidates: (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(((_o = (0, documents_js_1.getDocument)(projectId, "prototype")) === null || _o === void 0 ? void 0 : _o.content) || "").map(function (_a) {
                                            var id = _a.id, title = _a.title, scope = _a.scope, kind = _a.kind;
                                            return ({ surfaceId: id || "", title: title, scope: scope, kind: kind });
                                        }).filter(function (page) { return page.surfaceId; }), currentScopeId: chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId, autonomous: true, signal: clientAbort.signal })];
                            case 3:
                                task = _19.sent();
                                route = (0, naturalDocumentTask_js_1.naturalDocumentTaskRoute)(task, message, projectName, { hasPrototype: Boolean((_q = (_p = (0, documents_js_1.getDocument)(projectId, "prototype")) === null || _p === void 0 ? void 0 : _p.content) === null || _q === void 0 ? void 0 : _q.trim()), autonomous: true });
                                if (route.actionable) {
                                    requestedScopeAdditions = task.scopeAdditions || [];
                                    naturalDirectoryOnly = task.directoryOnly === true && requestedScopeAdditions.length > 0;
                                }
                                if (route.actionable && route.mode === 'modify') {
                                    plan = (0, freeChatModification_js_1.freeChatModificationPlan)(task, message, candidates, true);
                                    if (plan) {
                                        submittedScopedPlan = plan;
                                        route = { mode: 'modify', actionable: true, message: '[change — scoped]\n改动目标：' + plan.changeTarget + '\n' + (0, freeChatExecutionPolicy_js_1.freeChatExecutionTask)(plan.userIntent, plan.changeTarget) };
                                    }
                                }
                                message = route.message;
                                interactionMode = route.mode;
                                commandMessage = (0, chatTurnPolicy_js_1.isCommandUserMessage)(message);
                                pureChatMode = (0, chatInteractionMode_js_1.isReadOnlyChatMode)(interactionMode) && !commandMessage;
                                forceModifyModeForm = (0, chatInteractionMode_js_1.shouldForceModifyForm)({ mode: interactionMode, commandMessage: commandMessage });
                                isDiscoveryPrototypeTurn = !pureChatMode && (0, prototypeOnlyContext_js_1.isPrototypeOnlyCreation)(message);
                                _19.label = 4;
                            case 4:
                                isPatch = !pureChatMode && message.startsWith("[patch — prototype]");
                                isGeneratePrototypeTurn = !pureChatMode &&
                                    /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message);
                                if (isDiscoveryPrototypeTurn || isGeneratePrototypeTurn)
                                    confirmedPagePlan = (0, prototypePagePlan_js_1.parseConfirmedPrototypePagePlan)(message);
                                focusScopesEarly = (confirmedPagePlan === null || confirmedPagePlan === void 0 ? void 0 : confirmedPagePlan.pages.map(function (page) { return page.title; })) || (0, prototypeGenerationMode_js_1.parsePrototypeFocusScopes)(message);
                                genModeEarly = (0, prototypeGenerationMode_js_1.parseGenerationModeFromText)(message);
                                isFreeScopeOverwrite = message.startsWith("[next — generate_prototype]") &&
                                    genModeEarly === "free" &&
                                    focusScopesEarly.length > 0;
                                isFullPrototypeRegen = message.startsWith("[next — generate_prototype]") && !isFreeScopeOverwrite;
                                (0, documents_js_1.ensureProjectDocuments)(req.params.projectId, req.user.id);
                                reqDocEarly = (0, documents_js_1.getDocument)(req.params.projectId, "requirements");
                                prdDocEarly = (0, documents_js_1.getDocument)(req.params.projectId, "prd");
                                protoDocEarly = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                                baseRevisions = {
                                    requirements: (0, documentRevision_js_1.documentBaseRevision)(reqDocEarly),
                                    prd: (0, documentRevision_js_1.documentBaseRevision)(prdDocEarly),
                                    prototype: (0, documentRevision_js_1.documentBaseRevision)(protoDocEarly),
                                };
                                (0, chatRuns_js_1.updateChatRun)(runId, {
                                    status: "running",
                                    agent: (chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || "",
                                    baseRevisions: baseRevisions,
                                });
                                bridgeEarly = (0, cloudDataBridge_js_1.getCloudBridge)();
                                isFirstUserTurnEarly = bridgeEarly
                                    ? !bridgeEarly.chatHistory.some(function (item) { return item.role === "user"; })
                                    : Number(((_r = (0, db_js_1.getDb)()
                                        .prepare("SELECT COUNT(*) as count FROM chat_messages WHERE project_id = ? AND role = 'user'")
                                        .get(req.params.projectId)) === null || _r === void 0 ? void 0 : _r.count) || 0) === 0;
                                bindingsJsonEarly = "";
                                if (bridgeEarly) {
                                    bindingsJsonEarly = bridgeEarly.scopeBindingsJson || "";
                                }
                                else {
                                    bindingsRowEarly = (0, db_js_1.getDb)()
                                        .prepare("SELECT bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?")
                                        .get(req.params.projectId);
                                    bindingsJsonEarly = (bindingsRowEarly === null || bindingsRowEarly === void 0 ? void 0 : bindingsRowEarly.bindingsJson) || "";
                                }
                                _b = (0, scopeBindings_js_4.parseBindingsJson)(bindingsJsonEarly), bindingsEarly = _b.bindings, navOrderEarly = _b.navOrder;
                                projectScopeTitles = (function () {
                                    var impactBindings = bindingsEarly.filter(function (b) { return !(0, studioPages_ts_1.isStudioDocumentPage)(b); });
                                    var byId = new Map(impactBindings.map(function (b) { return [b.scopeId, b.title]; }));
                                    var ordered = [];
                                    var seen = new Set();
                                    for (var _i = 0, navOrderEarly_1 = navOrderEarly; _i < navOrderEarly_1.length; _i++) {
                                        var id = navOrderEarly_1[_i];
                                        var t_1 = byId.get(id);
                                        if (!t_1 || seen.has(t_1))
                                            continue;
                                        seen.add(t_1);
                                        ordered.push(t_1);
                                    }
                                    for (var _a = 0, impactBindings_1 = impactBindings; _a < impactBindings_1.length; _a++) {
                                        var b = impactBindings_1[_a];
                                        if (!b.title || seen.has(b.title))
                                            continue;
                                        seen.add(b.title);
                                        ordered.push(b.title);
                                    }
                                    return ordered;
                                })();
                                if (!((0, chatInteractionMode_js_1.shouldInferChatIntent)(interactionMode) && !commandMessage && chatAgent)) return [3 /*break*/, 6];
                                return [4 /*yield*/, (0, chatIntentAi_js_1.resolveChatIntentWithAi)({ agent: chatAgent.agent, message: message, requirements: reqDocEarly === null || reqDocEarly === void 0 ? void 0 : reqDocEarly.content,
                                        prd: prdDocEarly === null || prdDocEarly === void 0 ? void 0 : prdDocEarly.content, prototype: protoDocEarly === null || protoDocEarly === void 0 ? void 0 : protoDocEarly.content, scopeTitles: projectScopeTitles, signal: clientAbort.signal })];
                            case 5:
                                _c = _19.sent();
                                return [3 /*break*/, 7];
                            case 6:
                                _c = null;
                                _19.label = 7;
                            case 7:
                                inferredIntent = _c;
                                offerChangeScopeFormRules = !pureChatMode && !submittedScopedPlan && !forceFlowDiscoveryForm &&
                                    (forceModifyModeForm || (0, changeScopeForm_js_3.shouldOfferChangeScopeForm)(message, {
                                        requirements: reqDocEarly === null || reqDocEarly === void 0 ? void 0 : reqDocEarly.content, prd: prdDocEarly === null || prdDocEarly === void 0 ? void 0 : prdDocEarly.content, prototype: protoDocEarly === null || protoDocEarly === void 0 ? void 0 : protoDocEarly.content,
                                    }, projectScopeTitles, (inferredIntent === null || inferredIntent === void 0 ? void 0 : inferredIntent.intent) || "other"));
                                mayServeWithoutCli = !pureChatMode &&
                                    (isPatch ||
                                        isFirstUserTurnEarly ||
                                        offerChangeScopeFormRules ||
                                        (0, chatTurnPolicy_js_1.shouldOfferDiscoveryForm)({
                                            message: message,
                                            history: [],
                                            requirements: reqDocEarly === null || reqDocEarly === void 0 ? void 0 : reqDocEarly.content,
                                            prd: prdDocEarly === null || prdDocEarly === void 0 ? void 0 : prdDocEarly.content,
                                            prototype: protoDocEarly === null || protoDocEarly === void 0 ? void 0 : protoDocEarly.content,
                                            scopeTitleCount: projectScopeTitles.length,
                                        }));
                                if (!chatAgent && !mayServeWithoutCli) {
                                    codex = agents.find(function (a) { return a.id === "codex"; });
                                    hermes = agents.find(function (a) { return a.id === "hermes"; });
                                    deepseek = agents.find(function (a) { return a.id === "deepseek"; });
                                    cursor = agents.find(function (a) { return a.id === "cursor"; });
                                    hint = "未检测到可用的 Hermes / DeepSeek / Codex / Cursor。请配置或安装其一，并在首页选择。";
                                    if ((0, apiProviders_js_1.isApiProvider)(preferred) && preferred !== 'deepseek') {
                                        hint = "\u5F53\u524D\u9009\u62E9\u4E86 ".concat(apiProviders_js_1.ADDITIONAL_API_PROVIDERS[preferred].label, "\uFF0C\u8BF7\u5230\u8BBE\u7F6E\u4E2D\u7684\u300CAgent\u300D\u68C0\u67E5 API Key \u548C\u670D\u52A1\u5730\u5740\u3002");
                                    }
                                    else if (preferred === "deepseek") {
                                        hint = (deepseek === null || deepseek === void 0 ? void 0 : deepseek.authOk)
                                            ? "DeepSeek 暂时不可用，请检查 DEEPSEEK_BASE_URL 或网络连接。"
                                            : "当前选择了 DeepSeek，但未配置 API Key。请到侧栏「Agent 配置」填写后重试。";
                                    }
                                    else if (preferred === "codex") {
                                        if (!(codex === null || codex === void 0 ? void 0 : codex.available)) {
                                            hint = "当前选择了 Codex，但本机未检测到 codex 命令。请安装后重试。";
                                        }
                                        else if (codex.authOk === false) {
                                            // 不把“codex.cmd 找到了但 node.exe/CLI 启动失败”误报成未登录；
                                            // Windows 的真实启动错误已按本机代码页解码，可直接指导用户修复。
                                            hint = codex.authHint ||
                                                "当前选择了 Codex，但尚未登录。请在终端运行：codex login";
                                        }
                                    }
                                    else if (preferred === "harness") {
                                        harness = agents.find(function (a) { return a.id === "harness"; });
                                        hint = (harness === null || harness === void 0 ? void 0 : harness.authHint) || (harness === null || harness === void 0 ? void 0 : harness.hint) || "请安装 DeepSeek Harness 并配置模型与凭据";
                                    }
                                    else if (preferred === "cursor") {
                                        if (!(cursor === null || cursor === void 0 ? void 0 : cursor.available)) {
                                            hint =
                                                "当前选择了 Cursor，但本机未检测到 agent 命令。请安装：curl https://cursor.com/install -fsS | bash";
                                        }
                                        else if (cursor.authOk === false) {
                                            hint =
                                                "当前选择了 Cursor，但尚未登录。请在终端运行：agent login（或设置 CURSOR_API_KEY）";
                                        }
                                    }
                                    else if (preferred === "hermes") {
                                        hint = (hermes === null || hermes === void 0 ? void 0 : hermes.available)
                                            ? "Hermes 暂时不可用，请检查 hermes status / 密钥配置。"
                                            : "当前选择了 Hermes，但本机未检测到 hermes。请安装后重试。";
                                    }
                                    else if ((codex === null || codex === void 0 ? void 0 : codex.available) && codex.authOk === false) {
                                        hint = codex.authHint ||
                                            "检测到 Codex 但未登录，请终端运行 codex login；或改选 Hermes / Cursor。";
                                    }
                                    else if ((cursor === null || cursor === void 0 ? void 0 : cursor.available) && cursor.authOk === false) {
                                        hint =
                                            "检测到 Cursor 但未登录，请终端运行 agent login；或改选 Hermes / Codex。";
                                    }
                                    (0, chatRuns_js_1.updateChatRun)(runId, {
                                        status: "failed",
                                        deliveryStatus: "delivery_failed",
                                        failureCode: "AGENT_UNAVAILABLE",
                                        failureMessage: hint,
                                        resumable: true,
                                    });
                                    return [2 /*return*/, res.status(400).json({
                                            error: hint,
                                            agent: preferred || null,
                                            hermesAvailable: Boolean(hermes === null || hermes === void 0 ? void 0 : hermes.available),
                                            deepseekAvailable: Boolean(deepseek === null || deepseek === void 0 ? void 0 : deepseek.available),
                                            deepseekAuthOk: (_s = deepseek === null || deepseek === void 0 ? void 0 : deepseek.authOk) !== null && _s !== void 0 ? _s : null,
                                            codexAvailable: Boolean(codex === null || codex === void 0 ? void 0 : codex.available),
                                            codexAuthOk: (_t = codex === null || codex === void 0 ? void 0 : codex.authOk) !== null && _t !== void 0 ? _t : null,
                                            cursorAvailable: Boolean(cursor === null || cursor === void 0 ? void 0 : cursor.available),
                                            cursorAuthOk: (_u = cursor === null || cursor === void 0 ? void 0 : cursor.authOk) !== null && _u !== void 0 ? _u : null,
                                        })];
                                }
                                db = (0, db_js_1.getDb)();
                                t = (0, db_js_1.nowIso)();
                                userMsgId = (0, nanoid_1.nanoid)();
                                bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
                                if (!bridge) {
                                    db.prepare("INSERT INTO chat_messages\n        (id, project_id, thread_id, role, content, created_at)\n       VALUES (?, ?, ?, 'user', ?, ?)").run(userMsgId, req.params.projectId, threadId, storeMessage, t);
                                    (0, chatThreads_js_1.touchChatThread)(projectId, threadId, (chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || String(((_v = req.body) === null || _v === void 0 ? void 0 : _v.agent) || ""));
                                }
                                history = bridge
                                    ? bridge.chatHistory
                                    : db
                                        .prepare("SELECT role, content FROM chat_messages\n       WHERE project_id = ? AND COALESCE(thread_id, '') = ? AND id != ?\n       ORDER BY created_at ASC")
                                        .all(req.params.projectId, threadId, userMsgId);
                                executionScopeDiffersFromThread = Boolean((runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeId) &&
                                    (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId) &&
                                    runBoundScope.scopeId !== chatThread.scopeId);
                                inheritedHistory = (fromFreeChat || interactionMode === 'chat') ? ((bridge === null || bridge === void 0 ? void 0 : bridge.inheritedChatHistory) || (0, chatContinuationContext_js_1.readChatContinuationHistory)(db, projectId, threadId)) : [];
                                if (((_w = req.body) === null || _w === void 0 ? void 0 : _w.contextPressure) === true && !history.length) {
                                    lastUser = -1;
                                    for (i = inheritedHistory.length - 1; i >= 0; i--)
                                        if (inheritedHistory[i].role === 'user') {
                                            lastUser = i;
                                            break;
                                        }
                                    if (lastUser >= 0 && [message.trim(), storeMessage.trim()].includes(inheritedHistory[lastUser].content.trim()))
                                        inheritedHistory = inheritedHistory.slice(0, lastUser);
                                }
                                executionHistory = executionScopeDiffersFromThread ? [] : __spreadArray(__spreadArray([], inheritedHistory, true), history, true).map(function (item) { return (__assign(__assign({}, item), { content: (0, chatExecutionMeta_js_1.stripChatExecutionMeta)(item.content) })); });
                                forceFirstTurnForm = interactionMode === null && (inferredIntent === null || inferredIntent === void 0 ? void 0 : inferredIntent.intent) === "new_work" &&
                                    (0, chatTurnPolicy_js_1.shouldForceFirstTurnForm)({
                                        message: message,
                                        history: history,
                                        changeScopeForm: offerChangeScopeFormRules,
                                    });
                                isFirstUserTurn = !history.some(function (item) { return item.role === "user"; });
                                reqDoc = isDiscoveryPrototypeTurn ? undefined : reqDocEarly;
                                prdDoc = isDiscoveryPrototypeTurn ? undefined : prdDocEarly;
                                protoDoc = protoDocEarly;
                                patchMetaEarly = isPatch ? submittedPatchMeta : null;
                                bindings = bindingsEarly;
                                extraScopeTitles = bindings
                                    .filter(function (b) { return b.source === "manual"; })
                                    .map(function (b) { return b.title; });
                                recentActs = (0, activity_js_1.listActivities)(req.params.projectId, 5);
                                agentMessage = (0, chatTurnPolicy_js_1.stripEmbeddedPrototypePrd)(message);
                                clarifiedRequirements = (0, reqClarifyForm_js_1.isClarifiedRequirementsContext)(history, message);
                                if ((0, chatTurnPolicy_js_1.isGenerateRequirementsMessage)(message)) {
                                    agentMessage = "".concat(agentMessage, "\n\n\u3010\u672C\u8F6E\u5F3A\u5236\u3011\u8BF7\u57FA\u4E8E\u5F53\u524D\u5BF9\u8BDD\u4E0A\u4E0B\u6587\u4E0E\u6B63\u5F0F\u6587\u6863\uFF0C\u8C03\u7528\u9700\u6C42\u5206\u6790 Skill\uFF0C\u8F93\u51FA\u5B8C\u6574 <artifact type=\"requirements\">\uFF1B\u4E0D\u8981\u8F93\u51FA PRD \u6216\u539F\u578B\u3002");
                                    if (clarifiedRequirements)
                                        agentMessage += "\n【澄清需求模式】需求访谈已结束。需求分析不生成任何待补充问题、待确认问题或待澄清问题区域，包括空表和占位标题。按已有答案生成；未回答内容不视为用户已确认，不编造业务规则。此规则优先于需求分析 Skill 的通用章节要求。";
                                }
                                requirementsInterviewAnswerSource = (0, reqClarifyForm_js_1.collectReqClarifyAnswerMessages)(history, message) || message;
                                scopedPlan = submittedScopedPlan;
                                if (!fromFreeChat && scopedPlan && runBoundScope) {
                                    scopedPlan = (0, changeScopeForm_js_3.canonicalizeBoundChangeScopePlan)(scopedPlan, historicalRunBoundScope || runBoundScope, bindings);
                                }
                                if (scopedPlan) {
                                    scopedPlan = (0, changeScopeForm_js_3.attachScopePlatforms)(scopedPlan, bindings);
                                }
                                formalPrototypeSurfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(isDiscoveryPrototypeTurn ? "" : (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "");
                                prototypeCreationScopes = scopedPlan
                                    ? scopedPlan.changeTarget === "prd_only"
                                        ? []
                                        : scopedPlan.scopes
                                    : (isGeneratePrototypeTurn || Boolean(confirmedPagePlan))
                                        ? focusScopesEarly
                                        : [];
                                missingPrototypeScopes = prototypeCreationScopes.filter(function (scopeTitle) {
                                    var binding = bindings.find(function (item) { return item.title === scopeTitle; });
                                    var boundSurfaceId = String((binding === null || binding === void 0 ? void 0 : binding.surfaceId) || "").trim();
                                    var hasBoundSurface = Boolean(boundSurfaceId &&
                                        formalPrototypeSurfaces.some(function (surface) { return surface.id === boundSurfaceId; }));
                                    var hasScopeSurface = formalPrototypeSurfaces.some(function (surface) {
                                        return (0, impactScope_ts_1.titlesCompatibleForScope)(String(surface.scope || ""), scopeTitle);
                                    });
                                    return !hasBoundSurface && !hasScopeSurface;
                                });
                                isInitialPrototypeSurfaceCreation = Boolean(isDiscoveryPrototypeTurn || (prototypeCreationScopes.length > 0 &&
                                    missingPrototypeScopes.length > 0 &&
                                    missingPrototypeScopes.length === prototypeCreationScopes.length));
                                if (isInitialPrototypeSurfaceCreation) {
                                    // A new scope is a new page, not a continuation of another scope's HTML.
                                    executionHistory = [];
                                    agentMessage += "\n\n\u3010\u72EC\u7ACB\u5F71\u54CD\u8303\u56F4\u3011\u672C\u8F6E\u53EA\u4E3A\u5F53\u524D\u5F71\u54CD\u8303\u56F4\u751F\u6210\u72EC\u7ACB\u539F\u578B\uFF0C\u5BFC\u822A\u53EF\u5C55\u793A\u5F53\u524D\u9879\u76EE\u5DF2\u786E\u8BA4\u7684\u540C\u7AEF\u5176\u5B83\u5F71\u54CD\u8303\u56F4\uFF0C\u9ED8\u8BA4\u9009\u4E2D\u5E76\u9AD8\u4EAE\u5F53\u524D\u5F71\u54CD\u8303\u56F4\uFF1B\u5DF2\u6709\u771F\u5B9E\u76EE\u6807\u7684\u83DC\u5355\u6B63\u5E38\u8DF3\u8F6C\uFF0C\u6CA1\u6709\u76EE\u6807\u7684\u4EC5\u5C55\u793A\u5E76\u660E\u786E\u4E0D\u53EF\u70B9\u51FB\u3002\u83DC\u5355\u5C55\u793A\u4E0D\u6388\u6743\u65B0\u589E\u6216\u4FEE\u6539\u5176\u5B83\u8303\u56F4\u9875\u9762\uFF0C\u4E0D\u865A\u6784\u7A7A\u58F3\u9875\u9762\uFF0C\u4E0D\u6DF7\u5165\u5176\u5B83\u7AEF\u5165\u53E3\u3002\u4E0D\u7EE7\u627F\u5176\u5B83\u8303\u56F4\u7684\u4E1A\u52A1\u5185\u5BB9\u6216\u793A\u4F8B\u6570\u636E\u3002\u72EC\u7ACB Web \u9875\u9762\u9ED8\u8BA4\u5FC5\u987B\u5305\u542B\u672C\u9875\u4E1A\u52A1\u83DC\u5355\u3001\u9876\u90E8\u5BFC\u822A/\u9875\u7B7E\u3001\u6B63\u6587\u53CA\u5FC5\u8981\u4EA4\u4E92\uFF0C\u4E0D\u56E0\u672A\u9009\u6837\u5F0F\u6216\u8F7B\u91CF\u6A21\u5F0F\u7701\u7565\u3002\u52A8\u7B14\u65F6\u5C31\u6309\u8FD9\u4E2A\u7ED3\u6784\u5199\uFF1Asection.screen \u91CC\u9762\u5148 aside \u672C\u9875\u83DC\u5355\uFF0C\u518D header \u672C\u9875\u9875\u7B7E\uFF0C\u518D\u4E1A\u52A1\u6B63\u6587\u3002\u7981\u6B62\u628A\u4FA7\u680F\u6216\u9875\u7B7E\u5199\u5728 section \u5916\u9762\u7684 body \u6216 .app \u4E0A\uFF0C\u4E0D\u5F97\u4F9D\u8D56\u5176\u5B83\u8303\u56F4\u7684\u9875\u9762\u5916\u58F3\u3002\u79FB\u52A8\u7AEF\u3001\u5F39\u7A97\u3001\u62BD\u5C49\u53CA\u5D4C\u5165\u8BE6\u60C5\u4E0D\u5F3A\u52A0\u83DC\u5355\u3002";
                                }
                                if (scopedPlan && isInitialPrototypeSurfaceCreation) {
                                    // 旧表单可能携带项目内其它页面的 ID。当前范围没有正式页面时这些 ID
                                    // 不可能是合法目标，统一清空并进入首次创建路径，不能误改其它范围。
                                    scopedPlan = __assign(__assign({}, scopedPlan), { prototypeSurfaceIds: [] });
                                }
                                scopedPrdScopes = scopedPlan
                                    ? scopedPlan.scopes.map(function (scopeTitle) {
                                        var boundByThread = runBoundScope
                                            ? bindings.find(function (binding) { return binding.scopeId === runBoundScope.scopeId; })
                                            : undefined;
                                        var binding = ((boundByThread === null || boundByThread === void 0 ? void 0 : boundByThread.title) === scopeTitle ? boundByThread : undefined) ||
                                            bindings.find(function (item) { return item.title === scopeTitle; });
                                        return String((binding === null || binding === void 0 ? void 0 : binding.prdTitle) || (binding === null || binding === void 0 ? void 0 : binding.title) || scopeTitle).trim();
                                    })
                                    : [];
                                boundScopeError = !fromFreeChat && scopedPlan && runBoundScope
                                    ? (0, changeScopeForm_js_3.validateBoundChangeScope)(scopedPlan, runBoundScope, bindings, (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "")
                                    : null;
                                if (boundScopeError) {
                                    (0, chatRuns_js_1.updateChatRun)(runId, {
                                        status: "failed",
                                        deliveryStatus: "no_result",
                                        failureCode: "THREAD_SCOPE_MISMATCH",
                                        failureMessage: boundScopeError,
                                        resumable: true,
                                    });
                                    chatCancellation_js_1.chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
                                    return [2 /*return*/, res.status(409).json({
                                            error: "".concat(boundScopeError, "\u3002\u8BF7\u5207\u6362\u5BF9\u5E94\u5F71\u54CD\u8303\u56F4\u7684\u5BF9\u8BDD\u3002"),
                                        })];
                                }
                                mobileDirectEdit = mobilePolicy.directEdit && Boolean(scopedPlan);
                                if (!(!fromFreeChat && !mobileDirectEdit && chatAgent && ((scopedPlan && scopedPlan.changeTarget !== "prd_only") || isGeneratePrototypeTurn || isDiscoveryPrototypeTurn))) return [3 /*break*/, 9];
                                return [4 /*yield*/, (0, prototypeTaskDecision_js_1.resolvePrototypeTaskDecision)({ deferExecutionPlan: Boolean(scopedPlan && scopedPlan.changeTarget !== 'prd_only' && (0, prototypeWorkspace_js_1.agentSupportsPrototypeSourceWorkspace)(chatAgent.agent) && !isInitialPrototypeSurfaceCreation && !isFreeScopeOverwrite && !isFullPrototypeRegen), agent: chatAgent.agent, model: (0, requestModel_js_1.requestModelFor)(chatAgent.agent),
                                        onTiming: function (sample) { try {
                                            new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()).record('prototype:' + chatAgent.agent, sample.inline ? 'task-plan-inline' : sample.cacheHit ? 'task-plan-cache' : 'task-plan', sample.elapsedMs);
                                        }
                                        catch (_a) { } },
                                        reuse: { owner: userId, projectId: projectId, workspace: req.cloudDataBase || 'local', baseRevision: (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.revision) || 0, contextRevision: JSON.stringify([reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.revision, prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.revision, templateId, bindings]) },
                                        task: (0, structuredBusinessContext_js_1.withStructuredBusinessContext)((scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent) || message, executionScopeDiffersFromThread ? [] : history, message), scopes: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) || prototypeCreationScopes,
                                        baseHtml: isDiscoveryPrototypeTurn ? "" : protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content, hasImageReference: chatImagePaths.length > 0, imagePaths: chatImagePaths, prd: prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content,
                                        selectedSkill: (function () { try {
                                            return (0, skillTemplates_js_1.resolveSkillContent)(projectId, "prototype", templateId, userId, chatAgent.agent);
                                        }
                                        catch (_a) {
                                            return "";
                                        } })(),
                                        targets: formalPrototypeSurfaces.filter(function (surface) {
                                            var _a;
                                            return ((_a = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.prototypeSurfaceIds) === null || _a === void 0 ? void 0 : _a.length)
                                                ? scopedPlan.prototypeSurfaceIds.includes(surface.id || "")
                                                : Boolean(scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes.includes(surface.scope || ""));
                                        }).map(function (_a) {
                                            var id = _a.id, kind = _a.kind, title = _a.title, scope = _a.scope;
                                            return ({ id: id || undefined, kind: kind, title: title || undefined, scope: scope || undefined });
                                        }),
                                        referenceCatalog: formalPrototypeSurfaces.map(function (_a) {
                                            var id = _a.id, kind = _a.kind, title = _a.title, scope = _a.scope;
                                            return ({ id: id || undefined, kind: kind, title: title || undefined, scope: scope || undefined });
                                        }),
                                        signal: clientAbort.signal })];
                            case 8:
                                _d = _19.sent();
                                return [3 /*break*/, 10];
                            case 9:
                                _d = null;
                                _19.label = 10;
                            case 10:
                                semanticPrototypeTask = _d;
                                prototypeEditPlan = fromFreeChat ? (0, prototypeEditPlan_js_1.resolvePrototypeEditPlan)("", [], null, []) : (0, prototypeEditPlan_js_1.resolvePrototypeEditPlan)(isDiscoveryPrototypeTurn ? "" : (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "", ((_x = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.prototypeSurfaceIds) === null || _x === void 0 ? void 0 : _x.length) ? scopedPlan.prototypeSurfaceIds : formalPrototypeSurfaces.filter(function (s) { return scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes.includes(s.scope || ""); }).map(function (s) { return s.id || ""; }), semanticPrototypeTask, (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) || prototypeCreationScopes);
                                hasExplicitEditPlan = prototypeEditPlan.references.length > 0 || prototypeEditPlan.presentationChanges.length > 0 || Boolean((_y = prototypeEditPlan.replacementSurfaceIds) === null || _y === void 0 ? void 0 : _y.length);
                                projectCreatesMissing = !(chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId) && missingPrototypeScopes.length > 0;
                                scopedFullPageReplacement = (semanticPrototypeTask === null || semanticPrototypeTask === void 0 ? void 0 : semanticPrototypeTask.redraw) === true;
                                allowScopeFullPageReplacement = scopedFullPageReplacement ||
                                    isFreeScopeOverwrite ||
                                    isInitialPrototypeSurfaceCreation;
                                canonicalTargetSurfaceIds = [];
                                prototypeOperationTargets = [];
                                prototypeOperationBaseRevision = Number((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.revision) || 0);
                                prototypeTurnRequestsSource = Boolean(isGeneratePrototypeTurn ||
                                    isDiscoveryPrototypeTurn ||
                                    isPatch ||
                                    (scopedPlan &&
                                        (scopedPlan.changeTarget === "prototype_only" ||
                                            scopedPlan.changeTarget === "both")));
                                executionSource = { agent: (chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || 'demo', model: chatAgent ? (0, requestModel_js_1.requestModelFor)(chatAgent.agent) || ((_z = (0, settings_js_1.loadAgentSettings)()[chatAgent.agent]) === null || _z === void 0 ? void 0 : _z.model) || '' : '' };
                                selectedReasoningMode = scopedPlan && chatAgent && (0, reasoningMode_js_1.supportsReasoningMode)(chatAgent.agent) ? scopedPlan.reasoningMode || "light" : undefined;
                                localEditSurfaceIds = (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.prototypeSurfaceIds) || [];
                                localEditScopes = (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) || [];
                                hasExistingPrototypeTarget = scopedPlan
                                    ? scopedPlan.scopes.length > 0 && missingPrototypeScopes.length === 0
                                    : formalPrototypeSurfaces.length > 0;
                                fullHtmlArtifact = fromFreeChat ? true : (0, prototypeWorkspace_js_1.deliverPrototypeAsFullHtml)({
                                    hasExistingPrototype: hasExistingPrototypeTarget,
                                    redrawRequested: allowScopeFullPageReplacement || isFullPrototypeRegen,
                                    usesSourceWorkspace: false,
                                });
                                structuredOperationsPreferred = !fromFreeChat && !projectCreatesMissing && (0, prototypeWorkspace_js_1.preferPrototypeOperationsForLocalEdit)({
                                    html: (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                    intent: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent) || message,
                                    surfaceIds: localEditSurfaceIds,
                                    scopes: localEditScopes,
                                    allowFullPageReplacement: allowScopeFullPageReplacement,
                                    hasImages: chatImagePaths.length > 0,
                                    prototypeOnly: Boolean(scopedPlan && scopedPlan.changeTarget !== "prd_only") || isPatch,
                                });
                                usePrototypeSourceWorkspace = Boolean(!mobileDirectEdit && chatAgent &&
                                    prototypeTurnRequestsSource &&
                                    (0, prototypeWorkspace_js_1.agentSupportsPrototypeSourceWorkspace)(chatAgent.agent));
                                if (patchMetaEarly &&
                                    patchMetaEarly.changeTarget !== "prd_only") {
                                    canonicalPatch_1 = (0, prototypeSafety_js_1.buildCanonicalPrototypePatchContext)((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "", patchMetaEarly);
                                    if (!canonicalPatch_1.ok) {
                                        failure = "\u70B9\u9009\u4FEE\u6539\u5DF2\u963B\u65AD\uFF1A".concat(canonicalPatch_1.reason || "无法从正式原型定位选中组件");
                                        (0, chatRuns_js_1.updateChatRun)(runId, {
                                            status: "failed",
                                            deliveryStatus: "no_result",
                                            failureCode: "PATCH_TARGET_NOT_FOUND",
                                            failureMessage: failure,
                                            resumable: true,
                                        });
                                        chatCancellation_js_1.chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
                                        return [2 /*return*/, res.status(422).json({
                                                error: failure,
                                                code: "PATCH_TARGET_NOT_FOUND",
                                            })];
                                    }
                                    // 客户端 outerHTML 只用于服务端定位，不再原样发送；目标源码统一取数据库正式版本。
                                    agentMessage = message.replace(/HTML片段：\n[\s\S]*?\n\n用户要求：/, "HTML片段：已由服务端从正式原型定位\n\n用户要求：");
                                    if (!usePrototypeSourceWorkspace) {
                                        agentMessage += "\n\n".concat(canonicalPatch_1.prompt);
                                    }
                                    else {
                                        agentMessage += "\n\n\u3010\u6388\u6743\u6E90\u7801\u76EE\u6807\u3011\u70B9\u9009\u7EC4\u4EF6 ".concat(patchMetaEarly.blockId || patchMetaEarly.scope || "selected-component", "\uFF1B\u8BF7\u5728 prototype.html \u5185\u5B9A\u4F4D\u5E76\u53EA\u4FEE\u6539\u8BE5\u76EE\u6807\u3002");
                                    }
                                    if (canonicalPatch_1.targetHtml) {
                                        host = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "")
                                            .filter(function (surface) { return surface.id && surface.html.includes(canonicalPatch_1.targetHtml); })
                                            .sort(function (a, b) { return a.html.length - b.html.length; })[0];
                                        if (host === null || host === void 0 ? void 0 : host.id)
                                            canonicalTargetSurfaceIds = [host.id];
                                        prototypeOperationTargets = [
                                            {
                                                ref: "selected-component",
                                                kind: "component",
                                                id: patchMetaEarly.blockId || undefined,
                                                scope: patchMetaEarly.scope || undefined,
                                                html: canonicalPatch_1.targetHtml,
                                                allowReplaceTarget: true,
                                            },
                                        ];
                                    }
                                }
                                if (scopedPlan &&
                                    (scopedPlan.changeTarget === "prototype_only" ||
                                        scopedPlan.changeTarget === "both")) {
                                    scopedPlan = __assign(__assign({}, scopedPlan), { prototypeDelivery: usePrototypeSourceWorkspace
                                            ? "source"
                                            : fullHtmlArtifact
                                                ? "artifact"
                                                : "operations" });
                                }
                                if (!(!fromFreeChat && prototypeTurnRequestsSource)) return [3 /*break*/, 15];
                                _19.label = 11;
                            case 11:
                                _19.trys.push([11, 14, , 15]);
                                scopes = (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) || (patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.scopes) || focusScopesEarly;
                                platforms = __spreadArray([], new Set(scopes.map(function (scope) { var _a; return ((_a = bindings.find(function (b) { return b.title === scope; })) === null || _a === void 0 ? void 0 : _a.platform) || (0, prototypeStylePrompt_js_1.stylePlatform)(message); })), true);
                                platform = (platforms[0] || (0, prototypeStylePrompt_js_1.stylePlatform)(message)) === 'mobile' ? 'mobile' : 'web';
                                embedded = (0, prototypeStylePrompt_js_1.embeddedStyleReference)(agentMessage);
                                if (!(templateId !== prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_ID && templateId !== prototypeScreenshotReconstruction_js_1.SCREENSHOT_RECONSTRUCTION_ID && (((_0 = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.visualStyle) === null || _0 === void 0 ? void 0 : _0.id) || embedded.id || embedded.name))) return [3 /*break*/, 13];
                                if (platforms.length > 1)
                                    throw new Error("旧样式配置不能跨 Web 与移动端使用，请分别生成或选择统一原型 Skill");
                                return [4 /*yield*/, (0, prototypeStyleContext_js_1.resolvePrototypeStyle)(userId, platform, ((_1 = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.visualStyle) === null || _1 === void 0 ? void 0 : _1.id) || embedded.id, ((_2 = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.visualStyle) === null || _2 === void 0 ? void 0 : _2.id) ? undefined : embedded.name, chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent)];
                            case 12:
                                chosen = _19.sent();
                                newPage = isInitialPrototypeSurfaceCreation || scopes.some(function (scope) { return missingPrototypeScopes.includes(scope); });
                                ids = ((_3 = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.prototypeSurfaceIds) === null || _3 === void 0 ? void 0 : _3.length) ? scopedPlan.prototypeSurfaceIds : (patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.blockId) ? [patchMetaEarly.blockId] : canonicalTargetSurfaceIds;
                                modules = !newPage && !allowScopeFullPageReplacement && (scopedPlan || isPatch) ? ((semanticPrototypeTask === null || semanticPrototypeTask === void 0 ? void 0 : semanticPrototypeTask.styleModules.length) ? semanticPrototypeTask.styleModules : null) : null;
                                visualStyle = (0, prototypeStyleContext_js_1.mappedPrototypeStyle)(chosen, platform, modules);
                                if (scopedPlan)
                                    scopedPlan = __assign(__assign({}, scopedPlan), { useStyleSkill: true, inheritExistingPageStyle: false, visualStyle: visualStyle });
                                else
                                    agentMessage = (0, prototypeStylePrompt_js_1.replaceEmbeddedStyle)(agentMessage, visualStyle.prompt);
                                _19.label = 13;
                            case 13: return [3 /*break*/, 15];
                            case 14:
                                error_3 = _19.sent();
                                failure = error_3 instanceof Error ? error_3.message : String(error_3);
                                (0, chatRuns_js_1.updateChatRun)(runId, { status: 'failed', deliveryStatus: 'no_result', failureCode: 'STYLE_RESOLUTION_FAILED', failureMessage: failure, resumable: true });
                                chatCancellation_js_1.chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
                                return [2 /*return*/, res.status(422).json({ error: failure })];
                            case 15:
                                if (scopedPlan) {
                                    agentMessage = fromFreeChat ? (0, freeChatExecutionPolicy_js_1.freeChatExecutionTask)(scopedPlan.userIntent, scopedPlan.changeTarget, usePrototypeSourceWorkspace) : (0, changeScopeForm_js_3.formatScopedChangeMessage)(scopedPlan);
                                    if (projectCreatesMissing)
                                        agentMessage += "\n\u3010\u672C\u8F6E\u786E\u8BA4\u65B0\u589E\u3011\u4E3A\u4EE5\u4E0B\u5C1A\u65E0\u539F\u578B\u7684\u8303\u56F4\u521B\u5EFA\u72EC\u7ACB\u9875\u9762\uFF0C\u5E76\u6309\u6539\u52A8\u8303\u56F4\u751F\u6210\u5BF9\u5E94 PRD\uFF1A".concat(missingPrototypeScopes.join("、"), "\u3002\u5DF2\u6709\u9875\u9762\u4EC5\u4FEE\u6539\u9009\u4E2D\u8282\u70B9\uFF0C\u8303\u56F4\u5916\u5185\u5BB9\u4FDD\u7559\u3002");
                                    renamedPrdMappings = scopedPlan.scopes
                                        .map(function (scope, index) { return ({ scope: scope, prd: scopedPrdScopes[index] || scope }); })
                                        .filter(function (item) { return item.prd && item.prd !== item.scope; });
                                    if (renamedPrdMappings.length) {
                                        agentMessage += "\n\n\u3010\u7A33\u5B9A\u8303\u56F4\u5230 PRD \u7AE0\u8282\u6620\u5C04\u3011\n".concat(renamedPrdMappings
                                            .map(function (item) { return "- \u5F71\u54CD\u8303\u56F4\u300C".concat(item.scope, "\u300D\u5BF9\u5E94\u65E2\u6709 PRD \u7AE0\u8282\u300C").concat(item.prd, "\u300D\uFF1B\u4FEE\u6539 PRD \u65F6\u5FC5\u987B\u4FDD\u7559\u8BE5\u7AE0\u8282\u6807\u9898"); })
                                            .join("\n"));
                                    }
                                    if (!fromFreeChat && (scopedPlan.changeTarget === "prototype_only" ||
                                        scopedPlan.changeTarget === "both")) {
                                        canonical = (0, prototypeSafety_js_1.buildCanonicalPrototypeEditContext)((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "", scopedPlan.scopes, {
                                            allowFullPageReplacement: allowScopeFullPageReplacement,
                                            allowMissingSurfaceCreation: isInitialPrototypeSurfaceCreation || projectCreatesMissing,
                                            sourceWorkspaceDelivery: usePrototypeSourceWorkspace,
                                            fullHtmlArtifact: fullHtmlArtifact && !usePrototypeSourceWorkspace,
                                            userIntent: scopedPlan.userIntent,
                                            targetSurfaceIds: scopedPlan.prototypeSurfaceIds,
                                        });
                                        canonicalTargetSurfaceIds = canonical.targetSurfaceIds || [];
                                        if (!canonical.ok) {
                                            failure = "\u539F\u578B\u7F16\u8F91\u5DF2\u963B\u65AD\uFF1A".concat(canonical.reason || "无法读取正式目标表面");
                                            (0, chatRuns_js_1.updateChatRun)(runId, {
                                                status: "failed",
                                                deliveryStatus: "no_result",
                                                failureCode: "CANONICAL_CONTEXT_INVALID",
                                                failureMessage: failure,
                                                resumable: true,
                                            });
                                            chatCancellation_js_1.chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
                                            return [2 /*return*/, res.status(422).json({
                                                    error: failure,
                                                    code: "CANONICAL_CONTEXT_INVALID",
                                                })];
                                        }
                                        if (!usePrototypeSourceWorkspace) {
                                            agentMessage += "\n\n".concat(canonical.prompt);
                                        }
                                        else {
                                            refs = canonical.surfaces
                                                .map(function (surface) { return surface.id || surface.scope; })
                                                .filter(Boolean);
                                            agentMessage += isInitialPrototypeSurfaceCreation
                                                ? "\n\n\u3010\u6388\u6743\u65B0\u589E\u6E90\u7801\u76EE\u6807\u3011".concat(scopedPlan.scopes.join("、"), "\uFF1B\u5F53\u524D\u6B63\u5F0F\u539F\u578B\u6CA1\u6709\u5BF9\u5E94\u9875\u9762\uFF0C\u8BF7\u5728 prototype.html \u4E2D\u65B0\u589E\u4E14\u4EC5\u65B0\u589E\u8BE5\u8303\u56F4\u7684\u5B8C\u6574 screen\uFF0C\u7981\u6B62\u4FEE\u6539\u5176\u5B83\u8303\u56F4\u3002")
                                                : "\n\n\u3010\u6388\u6743\u6E90\u7801\u76EE\u6807\u3011".concat(refs.length ? refs.join("、") : scopedPlan.scopes.join("、"), "\uFF1B\u8BF7\u5728 prototype.html \u4E2D\u76F4\u63A5\u5B9A\u4F4D\u8FD9\u4E9B\u8868\u9762\uFF0C\u7981\u6B62\u4FEE\u6539\u5176\u5B83\u8303\u56F4\u3002");
                                        }
                                        prototypeOperationTargets = canonical.surfaces.map(function (surface, index) { return ({
                                            ref: surface.id ? "surface:".concat(surface.id) : "surface:target-".concat(index + 1),
                                            kind: surface.id ? "surface" : "component",
                                            id: surface.id || undefined,
                                            scope: surface.scope || undefined,
                                            html: surface.html,
                                            allowReplaceTarget: scopedFullPageReplacement,
                                        }); });
                                    }
                                }
                                requiresPrototypeOperations = !fromFreeChat && (0, prototypeWorkspace_js_1.shouldRequireStructuredPrototypeOperations)({
                                    targetCount: prototypeOperationTargets.length,
                                    usesSourceWorkspace: usePrototypeSourceWorkspace,
                                    fullHtmlArtifact: fullHtmlArtifact,
                                }) && Boolean(chatAgent);
                                confirmedPrototypeRequirements = (0, prototypeOperations_js_1.buildConfirmedChangeRequirements)((patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.instruction) || (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent) || message);
                                prototypeOperationsFallbackTask = agentMessage
                                    .replace(/；请在 prototype\.html 中直接定位这些表面，禁止修改其它范围。/g, "；仅允许修改这些正式目标，禁止修改其它范围。")
                                    .replace(/；请在 prototype\.html 内定位并只修改该目标。/g, "；仅允许修改该正式目标。");
                                applyPrototypeNavigationForRun = function (html, envelope) {
                                    if (!scopedPlan)
                                        return { html: html, changed: false, edits: [] };
                                    var targetIds = prototypeOperationTargets
                                        .filter(function (target) { return target.kind === "surface" && target.id; })
                                        .map(function (target) { return target.id; });
                                    return envelope && envelope.version >= 2
                                        ? (0, prototypeSafety_js_1.applyPrototypeNavigationLabelEdits)(html, (0, prototypeOperations_js_1.prototypeNavigationEditsFromPlan)(envelope), targetIds)
                                        : (0, prototypeSafety_js_1.applyPrototypeNavigationLabelEdits)(html, (semanticPrototypeTask === null || semanticPrototypeTask === void 0 ? void 0 : semanticPrototypeTask.navigationEdits) || [], targetIds);
                                };
                                if (requiresPrototypeOperations) {
                                    agentMessage += "\n\n".concat(mobileDirectEdit ? (0, mobilePrototypeOperations_js_1.buildMobilePrototypeOperationsPrompt)(prototypeOperationTargets) : (0, prototypeOperations_js_1.buildPrototypeOperationsPrompt)({
                                        baseRevision: prototypeOperationBaseRevision,
                                        targets: prototypeOperationTargets,
                                        confirmedRequirements: confirmedPrototypeRequirements,
                                        intent: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent,
                                    }));
                                }
                                freeIntent = pureChatMode
                                    ? "other"
                                    : forceModifyModeForm
                                        ? "modify"
                                        : forceFlowDiscoveryForm
                                            ? "new_work"
                                            : !commandMessage ? (inferredIntent === null || inferredIntent === void 0 ? void 0 : inferredIntent.intent) || "other" : null;
                                offerChangeScopeForm = offerChangeScopeFormRules;
                                if (interactionMode) {
                                    console.log("[chat] interactionMode=".concat(interactionMode, " offerChangeScope=").concat(offerChangeScopeForm ? 1 : 0));
                                }
                                else if (freeIntent) {
                                    console.log("[chat] intent(ai/ui)=".concat(freeIntent, " offerDiscovery=").concat((0, chatTurnPolicy_js_1.shouldOfferDiscoveryForm)({
                                        message: message,
                                        history: history,
                                        requirements: reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content,
                                        prd: prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content,
                                        prototype: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content,
                                        scopeTitleCount: projectScopeTitles.length,
                                        intent: freeIntent,
                                    }) ? 1 : 0, " offerChangeScope=").concat(offerChangeScopeForm ? 1 : 0, " msg=").concat(message.slice(0, 48)));
                                }
                                // Prototype-only creation does not inherit project documents or status.
                                if (!isDiscoveryPrototypeTurn && (scopedPlan ||
                                    message.startsWith("[form answers — discovery]") ||
                                    message.startsWith("[next —") ||
                                    /^\s*\[(next|form answers|change)\s*[—–\-−]/i.test(message) ||
                                    message.startsWith("[change — scoped]"))) {
                                    digest = (0, projectStatusDigest_js_1.buildProjectStatusDigest)({
                                        requirements: reqDoc,
                                        prd: prdDoc,
                                        prototype: protoDoc,
                                        activities: recentActs,
                                        extraScopeTitles: extraScopeTitles,
                                    });
                                    if ((0, chatTurnPolicy_js_1.isGeneratePrdMessage)(message)) {
                                        digest +=
                                            "\n\n【本轮强制】用户正在「生成 PRD」。必须输出完整 <artifact type=\"prd\">；禁止输出原型/HTML；不得以「已齐全/修订 N/缺口在原型」为由换任务。";
                                    }
                                    promptExtras.statusDigest = digest;
                                }
                                attachScopeDirectoryHint = function () {
                                    if ((0, chatTurnPolicy_js_1.isCommandUserMessage)(message) || offerChangeScopeForm) {
                                        delete promptExtras.scopeDirectoryHint;
                                        return;
                                    }
                                    if (projectScopeTitles.length > 0) {
                                        promptExtras.scopeDirectoryHint =
                                            (0, chatTurnPolicy_js_1.formatScopeDirectoryHint)(projectScopeTitles);
                                    }
                                    else {
                                        var fromDocs = (0, changeScopeForm_js_3.collectChangeScopeTitles)({
                                            requirements: reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content,
                                            prd: prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content,
                                            projectScopeTitles: projectScopeTitles,
                                        });
                                        if (fromDocs.length) {
                                            promptExtras.scopeDirectoryHint = (0, chatTurnPolicy_js_1.formatScopeDirectoryHint)(fromDocs);
                                        }
                                    }
                                };
                                if (!isDiscoveryPrototypeTurn)
                                    attachScopeDirectoryHint();
                                skillKind = detectChatSkillKind(agentMessage);
                                customSkillUserId = req.user.id;
                                customSkillTemplateId = templateId;
                                skipPrototypeStyleSkill = false;
                                skill = skillKind != null && !skipPrototypeStyleSkill
                                    ? {
                                        label: skillKind === "requirements"
                                            ? "需求分析 Skill 模版"
                                            : skillKind === "prd"
                                                ? "PRD Skill 模版"
                                                : skillKind === "prd_review"
                                                    ? "需求评审 Skill 模版"
                                                    : "原型 Skill 模版",
                                        content: (0, skillTemplates_js_1.resolveSkillContent)(req.params.projectId, skillKind, customSkillTemplateId, customSkillUserId, chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent),
                                    }
                                    : undefined;
                                if (skillKind && !skipPrototypeStyleSkill && !((_4 = skill === null || skill === void 0 ? void 0 : skill.content) === null || _4 === void 0 ? void 0 : _4.trim())) {
                                    console.warn("[chat] skill empty after resolve kind=".concat(skillKind, " \u2192 force builtin"));
                                    skill = {
                                        label: skillKind === "requirements"
                                            ? "需求分析 Skill 模版"
                                            : skillKind === "prd"
                                                ? "PRD Skill 模版"
                                                : skillKind === "prd_review"
                                                    ? "需求评审 Skill 模版"
                                                    : "原型 Skill 模版",
                                        content: (0, skillTemplates_js_1.resolveSkillContent)(req.params.projectId, skillKind, undefined, undefined),
                                    };
                                }
                                if (skillKind) {
                                    console.log("[chat] skillBound kind=".concat(skillKind, " label=").concat(skill === null || skill === void 0 ? void 0 : skill.label, " chars=").concat(((_5 = skill === null || skill === void 0 ? void 0 : skill.content) === null || _5 === void 0 ? void 0 : _5.length) || 0));
                                }
                                wantsBothDocs = (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.changeTarget) === "both" ||
                                    /改动目标：both/.test(agentMessage);
                                if (wantsBothDocs) {
                                    prdSkill = (0, skillTemplates_js_1.resolveSkillContent)(req.params.projectId, "prd", (0, nativeSkillUses_js_1.nativeSkillTemplateForUse)(customSkillUserId, customSkillTemplateId, 'prd'), customSkillUserId, chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent);
                                    protoSkill = (0, skillTemplates_js_1.resolveSkillContent)(req.params.projectId, "prototype", (0, nativeSkillUses_js_1.nativeSkillTemplateForUse)(customSkillUserId, customSkillTemplateId, 'prototype'), customSkillUserId, chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent);
                                    skill = {
                                        label: "PRD 与原型 Skill 模版",
                                        content: [
                                            "【本回合须同时按下列两份 Skill 输出对应 artifact】",
                                            "",
                                            "=== PRD Skill ===",
                                            prdSkill,
                                            "",
                                            "=== 原型 Skill ===",
                                            protoSkill,
                                        ].join("\n"),
                                    };
                                }
                                autoKbCites = [];
                                if (!(interactionMode !== "question" &&
                                    skillKind === "requirements" &&
                                    (0, autoKbForRequirements_js_1.isInitRequirementsGeneration)(message) &&
                                    !((_6 = promptExtras.citedContext) === null || _6 === void 0 ? void 0 : _6.trim()) &&
                                    !(promptExtras.citations && promptExtras.citations.length))) return [3 /*break*/, 17];
                                projectName = ((_7 = db
                                    .prepare("SELECT name FROM projects WHERE id = ?")
                                    .get(req.params.projectId)) === null || _7 === void 0 ? void 0 : _7.name) || "";
                                priorUserTexts = history
                                    .filter(function (m) { return m.role === "user"; })
                                    .map(function (m) { return m.content; })
                                    .slice(-6);
                                return [4 /*yield*/, (0, autoKbForRequirements_js_1.retrieveAutoKbCitesForRequirements)(req.params.projectId, message, req.user.id, { projectName: projectName, priorUserTexts: priorUserTexts })];
                            case 16:
                                autoKbCites = _19.sent();
                                _19.label = 17;
                            case 17:
                                res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
                                res.setHeader("Cache-Control", "no-cache, no-transform");
                                res.setHeader("Connection", "keep-alive");
                                (_8 = res.flushHeaders) === null || _8 === void 0 ? void 0 : _8.call(res);
                                emitPersistedEvent = function (payload) {
                                    try {
                                        var normalized = (payload && typeof payload === "object"
                                            ? payload
                                            : { type: "unknown", value: payload });
                                        var event_6 = normalized;
                                        try {
                                            event_6 = (0, chatRuns_js_1.appendChatRunEvent)(runId, normalized);
                                        }
                                        catch (persistErr) {
                                            console.warn("[chat-run] event persistence failed", persistErr);
                                        }
                                        if (!transportClosed && !res.writableEnded && !res.destroyed) {
                                            res.write("data: ".concat(JSON.stringify(event_6), "\n\n"));
                                        }
                                    }
                                    catch (_a) {
                                        onClientGone();
                                    }
                                };
                                streamBuffer = (0, streamEventBuffer_js_1.createStreamEventBuffer)(emitPersistedEvent);
                                executionTools = [];
                                executionReasoning = "", executionMessages = "";
                                executionNative = false, executionNativeEvents = [];
                                executionStartedAt = Date.parse(t);
                                freeChatContext = interactionMode === 'chat' && pureChatMode ? { runtimeInfo: agents.find(function (item) { return item.id === (chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent); }), budgetScale: ((_9 = req.body) === null || _9 === void 0 ? void 0 : _9.contextPressure) === true ? 0.5 : 1, key: JSON.stringify([userId, (bridge === null || bridge === void 0 ? void 0 : bridge.base) || 'local', projectId, threadId]), model: (0, requestModel_js_1.requestModelFor)((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || '') || ((_10 = (0, settings_js_1.loadAgentSettings)()[(chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || 'codex']) === null || _10 === void 0 ? void 0 : _10.model) || '' } : undefined;
                                send = function (payload) {
                                    var _a, _b, _c;
                                    var event = payload && typeof payload === "object" ? payload : { type: "unknown", value: payload };
                                    if (event.type === 'prototype_preview') {
                                        Object.assign(event, { baseRevision: baseRevisions.prototype, scopeId: String((runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeId) || ((_a = req.body) === null || _a === void 0 ? void 0 : _a.focusScopeId) || ''), scopeTitle: String(effectiveFocusScopeTitle || ((_b = req.body) === null || _b === void 0 ? void 0 : _b.focusScopeTitle) || ''), surfaceId: String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.focusSurfaceId) || '') });
                                    }
                                    if (event.type === 'native_stream_started')
                                        executionNative = true;
                                    if (event.type === 'native_event') {
                                        executionNative = true;
                                        executionNativeEvents = (0, nativeOutput_js_1.appendNativeOutput)(executionNativeEvents, event.event);
                                    }
                                    if (event.type === "tool")
                                        executionTools = (0, chatToolProgress_js_1.mergeChatToolCall)(executionTools, event.tool);
                                    if (event.type === 'thinking')
                                        executionReasoning = (executionReasoning + String(event.text || '')).slice(-24000);
                                    if (event.type === 'agent_message')
                                        executionMessages = (executionMessages + String(event.text || '')).slice(-24000);
                                    streamBuffer.push(event);
                                };
                                if (((_11 = prototypeEditPlan.interactions) === null || _11 === void 0 ? void 0 : _11.recognition) === 'unavailable')
                                    send({ type: 'status', phase: 'thinking', message: '本轮交互识别未完成，保留已有交互和原始要求；不自动增加通用交互检查项。' });
                                // 断线时仍需将缓冲文本落库，刷新后按 sequence 重放。
                                res.once("close", streamBuffer.flush);
                                res.once("finish", streamBuffer.flush);
                                assertCurrentRun = function () {
                                    if (!(0, chatRuns_js_1.isChatRunPersistable)(runId)) {
                                        var err = new Error("本轮任务已进入终态，迟到的 AI 结果不会回填");
                                        err.name = "TerminatedChatRunError";
                                        throw err;
                                    }
                                    if (clientAbort.signal.aborted ||
                                        !chatCancellation_js_1.chatCancellationRegistry.isActive(userId, projectId, runId, threadId)) {
                                        var err = new Error("本轮生成已被新的任务替代，旧结果不会回填");
                                        err.name = "AbortError";
                                        throw err;
                                    }
                                };
                                send({ type: "run_started", runId: runId, baseRevisions: baseRevisions });
                                send({ type: "user_message", id: userMsgId, content: storeMessage, createdAt: t });
                                if (!naturalDirectoryOnly && !pureChatMode && commandMessage) {
                                    docType = detectChatSkillKind(message);
                                    labels = { requirements: '需求分析', prd: 'PRD', prototype: '原型', prd_review: '评审报告' };
                                    if (docType && labels[docType])
                                        send({ type: 'document_task', docType: docType, message: labels[docType] + '正在生成中…' });
                                }
                                if (chatAgent) {
                                    send(__assign({ type: "agent", agent: chatAgent.agent, label: chatAgent.label }, ((visionRoute === null || visionRoute === void 0 ? void 0 : visionRoute.autoSwitched)
                                        ? {
                                            autoSwitched: true,
                                            previousAgent: visionRoute.previousAgent,
                                            message: "".concat(((_12 = agents.find(function (item) { return item.id === visionRoute.previousAgent; })) === null || _12 === void 0 ? void 0 : _12.label) ||
                                                visionRoute.previousAgent ||
                                                "当前 Agent", " \u4E0D\u652F\u6301\u8BC6\u56FE\uFF0C\u5DF2\u81EA\u52A8\u5207\u6362\u81F3 ").concat(visionRoute.label),
                                        }
                                        : {})));
                                }
                                docsCtx = {
                                    requirements: reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content,
                                    prd: prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content,
                                    prototype: isInitialPrototypeSurfaceCreation ? undefined : protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content,
                                };
                                if (!fromFreeChat && scopedPlan) {
                                    docsCtx.prd = (0, changeScopeForm_js_3.slicePrdForScopes)(docsCtx.prd || "", scopedPrdScopes.length ? scopedPrdScopes : scopedPlan.scopes);
                                }
                                else if (isGeneratePrototypeTurn) {
                                    generationScopes = focusScopesEarly.length
                                        ? focusScopesEarly
                                        : projectScopeTitles.length
                                            ? projectScopeTitles
                                            : (0, impactScopes_js_1.parseImpactScopeTitles)(docsCtx.prd || "", {
                                                preferImpactPoint: true,
                                            });
                                    docsCtx.requirements = undefined;
                                    // Full generation needs the complete current PRD, including global rules and unbound chapters.
                                    // Only an explicit focus selector authorizes narrowing the input.
                                    if (focusScopesEarly.length)
                                        docsCtx.prd = (0, changeScopeForm_js_3.slicePrdForScopes)(docsCtx.prd || "", focusScopesEarly);
                                    if (generationScopes.length) {
                                        agentMessage += __spreadArray(__spreadArray([
                                            "",
                                            "【本轮生成影响范围（来自 scope_bindings）】"
                                        ], generationScopes.map(function (scope) { return "- ".concat(scope); }), true), [
                                            focusScopesEarly.length ? "【PRD 注入规则】仅使用服务端附带的上述范围 PRD；禁止补画未列出的范围。" : "【PRD 注入规则】已附带当前完整 PRD，必须读取全部正文和全局规则；页面交付范围以上述列表为准。",
                                        ], false).join("\n");
                                    }
                                }
                                // 结构化流程独立保留业务 Brief 和本轮确认答案，不能依赖最近几轮历史窗口。
                                // 使用当前线程 history；首次建页可能已清空 executionHistory。
                                agentMessage = (0, structuredBusinessContext_js_1.withStructuredBusinessContext)(agentMessage, executionScopeDiffersFromThread ? [] : history, message);
                                if (isDiscoveryPrototypeTurn)
                                    executionHistory = [];
                                workspaceScopes = ((_13 = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) === null || _13 === void 0 ? void 0 : _13.length)
                                    ? scopedPlan.scopes
                                    : ((_14 = patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.scopes) === null || _14 === void 0 ? void 0 : _14.length) ? patchMetaEarly.scopes : focusScopesEarly;
                                if (!fromFreeChat && prototypeTurnRequestsSource && docsCtx.prototype && workspaceScopes.length) {
                                    docsCtx.prototype = (0, generationContext_js_1.scopedPrototypeContext)(docsCtx.prototype, workspaceScopes);
                                }
                                currentPageIdentityContext = (0, scopeBindings_js_4.generatedPageIdentityContext)((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "", bindings, (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeId) || (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId));
                                if (currentPageIdentityContext)
                                    agentMessage += "\n" + currentPageIdentityContext;
                                sourceWorkspaceAgentMessage = usePrototypeSourceWorkspace
                                    ? (0, prototypeWorkspace_js_1.normalizePrototypeSourceWorkspaceTask)(agentMessage, {
                                        requirePrdUpdate: wantsBothDocs,
                                    })
                                    : agentMessage;
                                // 所有原型回合都建立同一份隔离候选工作区。文件型 Agent 直接编辑它；
                                // DeepSeek/operations 与兼容 artifact 在产出 HTML 后暂存到同一工作区验收。
                                // 由此统一的是“验收与预览”，不是强迫所有 Agent 使用同一种工具协议。
                                agentMessage += "\n" + (0, prototypeEditPlan_js_1.prototypeEditPlanPrompt)(prototypeEditPlan);
                                prototypeValidationWorkspace = prototypeTurnRequestsSource
                                    ? (0, prototypeWorkspace_js_1.preparePrototypeSourceWorkspace)({
                                        projectId: req.params.projectId,
                                        runId: runId,
                                        baseRevision: Number((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.revision) || 0),
                                        currentHtml: isDiscoveryPrototypeTurn ? "" : (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                        omitProjectDocuments: isDiscoveryPrototypeTurn,
                                        task: sourceWorkspaceAgentMessage + "\n" + (0, prototypeEditPlan_js_1.prototypeEditPlanPrompt)(prototypeEditPlan),
                                        editPlan: prototypeEditPlan,
                                        generationMode: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.generationMode) || (patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.generationMode) || genModeEarly || undefined,
                                        prd: docsCtx.prd || "",
                                        allowedScopes: fromFreeChat ? [] : workspaceScopes,
                                        allowedSurfaceIds: fromFreeChat ? [] : canonicalTargetSurfaceIds,
                                        userIntent: [(patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.instruction) || (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent) || (isDiscoveryPrototypeTurn ? (0, structuredBusinessContext_js_1.withStructuredBusinessContext)(message, executionScopeDiffersFromThread ? [] : history) : message), currentPageIdentityContext].filter(Boolean).join("\n"),
                                        confirmedPagePlan: fromFreeChat ? undefined : confirmedPagePlan,
                                        hasImageReference: chatImagePaths.length > 0,
                                        inheritExistingPageStyle: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.inheritExistingPageStyle) === true,
                                        requirePageChrome: (confirmedPagePlan === null || confirmedPagePlan === void 0 ? void 0 : confirmedPagePlan.pages.every(function (page) { return (page.platform || confirmedPagePlan.platform) === "mobile"; })) ? false : isInitialPrototypeSurfaceCreation && ((scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.generationMode) || (patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.generationMode) || genModeEarly || "free") === "free" ? true : undefined,
                                        allowFullPageReplacement: allowScopeFullPageReplacement,
                                        allowMissingSurfaceCreation: isInitialPrototypeSurfaceCreation || projectCreatesMissing,
                                        requirePrdUpdate: usePrototypeSourceWorkspace && wantsBothDocs,
                                        autonomousEdit: fromFreeChat,
                                        completeFileDelivery: usePrototypeSourceWorkspace || fromFreeChat,
                                    })
                                    : null;
                                prototypeSourceWorkspace = usePrototypeSourceWorkspace
                                    ? prototypeValidationWorkspace
                                    : null;
                                if (prototypeSourceWorkspace) {
                                    agentMessage = "".concat(sourceWorkspaceAgentMessage, "\n\n").concat((0, prototypeWorkspace_js_1.buildPrototypeSourceWorkspacePrompt)(prototypeSourceWorkspace));
                                    send({
                                        type: "status",
                                        phase: "thinking",
                                        message: prototypeSourceWorkspace.requirePrdUpdate
                                            ? "已创建隔离源码，Agent 正在同步编辑 prototype.html 与 PRD.md…"
                                            : "已创建隔离原型源码，Agent 正在直接编辑 prototype.html…",
                                    });
                                }
                                else if (prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.autonomousEdit) {
                                    agentMessage += '\n' + (0, freeChatExecutionPolicy_js_1.freeChatExecutionTask)((scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent) || message, (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.changeTarget) || 'prototype_only', false);
                                }
                                else if (prototypeValidationWorkspace) {
                                    agentMessage += "\n\n".concat(requiresPrototypeOperations ? (mobileDirectEdit ? mobilePrototypeOperations_js_1.MOBILE_PROTOTYPE_OPERATIONS_ACCEPTANCE : systemSkillContracts_js_1.PROTOTYPE_OPERATIONS_ACCEPTANCE) : systemSkillContracts_js_1.PROTOTYPE_HTML_ACCEPTANCE);
                                }
                                recordPrototypeDiagnostic = function (stage, reason, round) {
                                    var diagnostic = (0, prototypeDiagnostics_js_2.recordPrototypeDiagnostic)(prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.root, { runId: runId, stage: stage, reason: reason, round: round });
                                    console.warn('[prototype-diagnostic]', diagnostic);
                                    send(__assign({ type: 'prototype_validation' }, diagnostic));
                                    return diagnostic;
                                };
                                validateRequestedDirectory = function (prototype) { if (fromFreeChat && requestedScopeAdditions.length)
                                    (0, scopeBindings_js_1.registerRequestedScopeBindings)({ bindings: currentProjectScopeBindings(projectId), navOrder: [] }, requestedScopeAdditions, prototype); };
                                recordPrototypePreviewTiming = function (sample) { try {
                                    new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()).record('prototype:' + ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || 'unknown'), sample.verifiedPreviews === sample.requestedPreviews ? 'delivery-preview' : 'delivery-preview-unverified', sample.totalMs);
                                }
                                catch (_a) { } };
                                generatedPreviewSession = {
                                    onUnavailable: function (error) {
                                        recordPrototypeDiagnostic('browser_validation_skipped', error.message);
                                        send({ type: 'status', phase: 'thinking', message: '预览验收环境不可用，已跳过浏览器检查，保留 AI 生成结果…' });
                                    },
                                };
                                parseRunOperations = function (text) { return mobileDirectEdit
                                    ? (0, mobilePrototypeOperations_js_1.parseMobilePrototypeOperations)(text, prototypeOperationBaseRevision, prototypeOperationTargets)
                                    : (0, prototypeOperations_js_1.parsePrototypeOperationEnvelope)(text); };
                                logicTracker = null;
                                pendingAssistantMessageId = null;
                                finishAssistant = function (content, mode, activityTitle, options) { return __awaiter(void 0, void 0, void 0, function () {
                                    var assistantId, at, text, prototypeOperationsApplied, prototypeNoChange, prototypeValidationFailureReason, notePrototypeValidationFailure, prototypeOperationEnvelope, prototypeOperationReceipts, prototypeOperationTouchedRefs, prototypeOperationSaveBaseRevision, prototypeOperationCanonicalBaseHtml, syntheticPrototypeContent, committedPrototypeMutation, parsedOperations, recoveredHtml, latestPrototype, applied, otherArtifacts, navigationEdit, unifiedCandidate, stripped, patchMerged, parsed, merged, echoedRules, reviewContent, saved, preparedWrites, savedRequirementsContent, needsScopeRecoveryForm, isGeneratePrdTurn, isDocWriteWithoutProto, pendingProtoFailNote, rememberProtoFail, flushProtoFailNote, stripped, expectedDocs, parsedBlocks, lastBlockByType, commitBlocks, _i, commitBlocks_1, block, saveContent, structureErr, allowPrototypeWrite, fullWorkspace, latest, candidate, error_7, looksLikeInstructionEcho_1, compiledBindings, compiledNavOrder, compiled, note, mergeScopes, canonicalEdit, incomingErr, merged, mergedHtml, navigationEdit, requestedLabelsErr, safety, navigationEdit, requestedLabelsErr, navigationEdit, requestedLabelsErr, substanceScopes, substanceErr, patchMeta, scopeTitle, titles, _a, _b, s, genMode, outcome, validation, message_1, expectedRevisionForSave, latest, reapplied, latest, rebased, latestFormalPrototype, unifiedCandidate, error_8, referencedSources, latestPrd, titles, missing, warning, expected, delivery, missingLabels, deliveryNote, failureDiagnostic, latestDocs, finalContent_1, _c, preparedWrites_1, write, bindingRow, storedBindings, plannedBindings, confirmedBindings, directoryBindings, previousBindings_1, compiledWrite_1, shouldSyncBindings, finalBinding, compiledDirectory, synced, _d, preparedWrites_2, write, targetSurfaceIds, appliedNavigation, baseBinding, synchronized, _e, preparedWrites_3, write, _f, preparedWrites_4, write, _g, preparedWrites_5, write, cloudCommitted, _h, preparedWrites_6, write, doc, cloudBindingRevision, _loop_2, _j, cloudCommitted_1, doc, committed, _k, _l, doc, committedPrototype, path, nextText, stripped, miss, cloudStore, err_5, msg;
                                    var _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2;
                                    return __generator(this, function (_3) {
                                        switch (_3.label) {
                                            case 0:
                                                assertCurrentRun();
                                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start('interactions', '解析结构化产物和交互操作，准备合并授权范围');
                                                assistantId = (0, nanoid_1.nanoid)();
                                                at = (0, db_js_1.nowIso)();
                                                text = (fromFreeChat ? (0, freeChatQuestions_js_1.freeChatPlainQuestions)(content) : content).trim() || "（模型未返回文本）";
                                                prototypeOperationsApplied = false;
                                                prototypeNoChange = false;
                                                prototypeValidationFailureReason = "";
                                                notePrototypeValidationFailure = function (reason) {
                                                    recordPrototypeDiagnostic("final_validation", reason);
                                                    if (!prototypeValidationFailureReason) {
                                                        prototypeValidationFailureReason = String(reason || "").trim();
                                                    }
                                                };
                                                prototypeOperationEnvelope = null;
                                                prototypeOperationReceipts = [];
                                                prototypeOperationTouchedRefs = [];
                                                prototypeOperationSaveBaseRevision = null;
                                                prototypeOperationCanonicalBaseHtml = "";
                                                syntheticPrototypeContent = null;
                                                committedPrototypeMutation = null;
                                                parsedOperations = (prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled ? null : parseRunOperations(text);
                                                if (parsedOperations && !parsedOperations.ok) {
                                                    recoveredHtml = (0, prototypeOperations_js_1.prototypeHtmlFromLooseOperations)(content);
                                                    if (recoveredHtml) {
                                                        text = "".concat((0, prototypeOperations_js_1.stripPrototypeOperationsArtifacts)(text).trim(), "\n\n<artifact type=\"prototype\">\n").concat(recoveredHtml, "\n</artifact>").trim();
                                                        parsedOperations = null;
                                                    }
                                                }
                                                if (parsedOperations) {
                                                    text = (0, prototypeOperations_js_1.stripPrototypeOperationsArtifacts)(text);
                                                    if (!parsedOperations.ok) {
                                                        notePrototypeValidationFailure(parsedOperations.reason);
                                                        text = "".concat(text || "原型修改未执行。", "\n\n\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A").concat(parsedOperations.reason, "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09");
                                                    }
                                                    else if (!prototypeOperationTargets.length) {
                                                        notePrototypeValidationFailure("本轮没有可写入的授权目标");
                                                        text = "".concat(text || "原型修改未执行。", "\n\n\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u672C\u8F6E\u6CA1\u6709\u53EF\u5199\u5165\u7684\u6388\u6743\u76EE\u6807\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09");
                                                    }
                                                    else {
                                                        latestPrototype = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                                                        applied = (0, prototypeOperations_js_1.applyPrototypeOperations)({
                                                            currentHtml: (latestPrototype === null || latestPrototype === void 0 ? void 0 : latestPrototype.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                            envelope: parsedOperations.envelope,
                                                            expectedBaseRevision: prototypeOperationBaseRevision,
                                                            targets: prototypeOperationTargets,
                                                        });
                                                        if ((!applied.ok && (0, prototypeNoChange_js_1.isMissingPrototypeNode)(applied.reason)) ||
                                                            (applied.ok && !applied.changed)) {
                                                            prototypeNoChange = true;
                                                            otherArtifacts = (0, documents_js_1.parseArtifactBlocks)(text).filter(function (block) { return block.type !== "prototype"; })
                                                                .map(function (block) { return "<artifact type=\"".concat(block.type, "\">").concat(block.content, "</artifact>"); }).join("\n");
                                                            text = [prototypeNoChange_js_1.PROTOTYPE_NO_CHANGE_MESSAGE, otherArtifacts].filter(Boolean).join("\n\n");
                                                        }
                                                        else if (!applied.ok) {
                                                            notePrototypeValidationFailure("\u7ED3\u6784\u5316\u4FEE\u6539\u6821\u9A8C\u5931\u8D25\u2014\u2014".concat(applied.reason));
                                                            text = "".concat(text || "原型修改未执行。", "\n\n\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u7ED3\u6784\u5316\u4FEE\u6539\u6821\u9A8C\u5931\u8D25\u2014\u2014").concat(applied.reason, "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09");
                                                        }
                                                        else {
                                                            navigationEdit = applyPrototypeNavigationForRun(applied.html, parsedOperations.envelope);
                                                            unifiedCandidate = prototypeValidationWorkspace
                                                                ? (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(prototypeValidationWorkspace, navigationEdit.html, {
                                                                    baseHtml: (latestPrototype === null || latestPrototype === void 0 ? void 0 : latestPrototype.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                                })
                                                                : { ok: true, html: navigationEdit.html };
                                                            if (!unifiedCandidate.ok) {
                                                                notePrototypeValidationFailure(unifiedCandidate.reason);
                                                                text = "".concat(text || "原型修改未执行。", "\n\n\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A").concat(unifiedCandidate.reason, "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09");
                                                            }
                                                            else {
                                                                prototypeOperationsApplied = true;
                                                                prototypeOperationEnvelope = parsedOperations.envelope;
                                                                prototypeOperationReceipts = applied.receipts;
                                                                prototypeOperationTouchedRefs = applied.touchedTargetRefs;
                                                                prototypeOperationSaveBaseRevision = Number((latestPrototype === null || latestPrototype === void 0 ? void 0 : latestPrototype.revision) || prototypeOperationBaseRevision);
                                                                prototypeOperationCanonicalBaseHtml =
                                                                    (latestPrototype === null || latestPrototype === void 0 ? void 0 : latestPrototype.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "";
                                                                // 公共导航在落库前的专用阶段确定性应用；这里保持 AI 授权目标的
                                                                // 结果，避免通用 scope 安全校验把壳层导航变化误判成越权重画。
                                                                syntheticPrototypeContent = unifiedCandidate.html;
                                                                if (!text.trim()) {
                                                                    text = applied.changed || navigationEdit.changed
                                                                        ? "\u5DF2\u63D0\u4EA4 ".concat(applied.receipts.length, " \u9879\u539F\u578B\u4FEE\u6539\uFF0C\u7B49\u5F85\u6B63\u5F0F\u5199\u5165\u6821\u9A8C\u3002")
                                                                        : "当前正式原型已满足修改要求，没有产生重复写入。";
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                                if (!parsedOperations && requiresPrototypeOperations) {
                                                    notePrototypeValidationFailure((0, prototypeDeliveryReceipt_js_1.missingPrototypeOperationsReason)(text, {
                                                        prototypeHtml: (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                        authorizedTargetHtml: prototypeOperationTargets.map(function (target) { return target.html; }).join("\n"),
                                                    }));
                                                    stripped = (0, documents_js_1.stripArtifactBlocksByType)(text, ["prototype"]);
                                                    text = stripped.text
                                                        .replace(/<artifact\s+type=["']prototype(?:-|_)patch["']>[\s\S]*?<\/artifact>/gi, "")
                                                        .trim();
                                                    text = "".concat(text || "原型修改未执行。", "\n\n\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A").concat(prototypeValidationFailureReason, "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09");
                                                }
                                                patchMerged = Boolean(isPatch && prototypeSourceWorkspace &&
                                                    prototypeWorkspaceDeliveryEnabled && prototypeWorkspaceValidated);
                                                if (isPatch &&
                                                    (patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.changeTarget) !== "prd_only" &&
                                                    !patchMerged &&
                                                    !(prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) &&
                                                    !prototypeOperationsApplied &&
                                                    !parsedOperations &&
                                                    !requiresPrototypeOperations) {
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("merge", "正在把修改合并进现有原型…");
                                                    parsed = patchMetaEarly;
                                                    merged = (0, prototypePatch_js_1.mergePatchIntoPrototype)((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "", (parsed === null || parsed === void 0 ? void 0 : parsed.outerHTML) || "", text);
                                                    if (merged.ok) {
                                                        text = (0, prototypePatch_js_1.rewriteAssistantWithMergedPrototype)(text, merged.html);
                                                        patchMerged = true;
                                                        logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("merge", "已合并，点选外未改动");
                                                    }
                                                    else {
                                                        notePrototypeValidationFailure("AI 未返回可合并的点选片段，无法定位本次修改结果");
                                                        logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.fail("merge", "未能合并进现有原型，请重新点选一小块再试");
                                                        text = text
                                                            .replace(/<artifact\s+type=["']prototype-patch["']>[\s\S]*?<\/artifact>/gi, "")
                                                            .replace(/<artifact\s+type=["']prototype["']>[\s\S]*?<\/artifact>/gi, "")
                                                            .trim();
                                                        echoedRules = /禁止完整 HTML|服务端会把片段合并|禁止复述|prototype-patch|不要输出\s*<artifact/i.test(text) && text.length < 1200;
                                                        if (!text || echoedRules) {
                                                            text =
                                                                "未能把修改写进现有原型（AI 未返回可用 HTML 片段）。请重新点选一小块并写清改法后重试；点选外内容未改动。";
                                                        }
                                                        else if (!/未能|未改动|合并/.test(text)) {
                                                            text +=
                                                                "\n\n（未能把修改写进现有原型。请重新点选一小块控件/标题再试；点选外内容未改动。）";
                                                        }
                                                    }
                                                }
                                                if (isPatch && prototypeOperationsApplied)
                                                    patchMerged = true;
                                                if (skillKind === "prd_review") {
                                                    text = (0, skills_js_1.ensurePrdReviewArtifact)(text);
                                                    reviewContent = (0, prdReviews_js_1.extractPrdReviewContent)(text);
                                                    if (reviewContent)
                                                        (0, prdReviews_js_1.savePrdReview)(req.params.projectId, reviewContent, req.user.id);
                                                }
                                                if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                    pendingAssistantMessageId = assistantId;
                                                    db.prepare("INSERT INTO chat_messages\n          (id, project_id, thread_id, role, content, created_at)\n         VALUES (?, ?, ?, 'assistant', ?, ?)").run(assistantId, req.params.projectId, threadId, text, at);
                                                    db.prepare("UPDATE projects SET updated_at = ? WHERE id = ?").run(at, req.params.projectId);
                                                }
                                                saved = [];
                                                preparedWrites = [];
                                                savedRequirementsContent = "";
                                                needsScopeRecoveryForm = false;
                                                isGeneratePrdTurn = !pureChatMode && (0, chatTurnPolicy_js_1.isGeneratePrdMessage)(message);
                                                isDocWriteWithoutProto = !pureChatMode && (0, chatTurnPolicy_js_1.isDocWriteWithoutProtoMessage)(message);
                                                pendingProtoFailNote = null;
                                                rememberProtoFail = function (note) {
                                                    if (!pendingProtoFailNote)
                                                        pendingProtoFailNote = note;
                                                    notePrototypeValidationFailure(note);
                                                };
                                                flushProtoFailNote = function () {
                                                    if (!pendingProtoFailNote)
                                                        return;
                                                    if (saved.some(function (s) { return s.type === "prototype"; }))
                                                        return;
                                                    if (text.includes("原型未保存"))
                                                        return;
                                                    if (!fromFreeChat && needsScopeRecoveryForm && projectScopeTitles.length > 0) {
                                                        // 防御性兜底：分类器异常绕过 change_scope 时，不把大段未保存 HTML
                                                        // 留给用户，也不能只给一个无处填写的报错。重新下发同一张范围表单；
                                                        // 前端会继续携带本轮截图，确认后才真正识图/修改/保存。
                                                        var stripped = (0, documents_js_1.stripArtifactBlocksByType)(text, ["prototype"]);
                                                        var recoveryForm = (0, changeScopeForm_js_3.buildChangeScopeFormMessage)({
                                                            userMessage: message,
                                                            scopeTitles: projectScopeTitles,
                                                            prototypeHtml: (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                            scopeBindings: bindings,
                                                            currentScopeTitle: (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeTitle) || effectiveFocusScopeTitle || null,
                                                            guessedScopes: (0, changeScopeForm_js_3.guessScopesFromMessage)(message, projectScopeTitles),
                                                            guessedTarget: "prototype_only",
                                                        });
                                                        text = "".concat(stripped.text.trim() || "本轮生成结果未写入原型。", "\n\n").concat((0, prototypeDeliveryReceipt_js_1.buildPrototypeFailureReceipt)(pendingProtoFailNote), "\n\n").concat(recoveryForm);
                                                    }
                                                    else {
                                                        text = (0, prototypeDeliveryReceipt_js_1.buildPrototypeFailureReceipt)(pendingProtoFailNote);
                                                    }
                                                    if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                        db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                    }
                                                };
                                                if (pureChatMode) {
                                                    stripped = (0, documents_js_1.stripArtifactBlocksByType)(text, [
                                                        "requirements",
                                                        "prd",
                                                        "prototype",
                                                    ]);
                                                    text =
                                                        stripped.text.trim() ||
                                                            "当前为聊天模式，本轮未执行文档或原型修改。";
                                                    if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                        db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                    }
                                                }
                                                if (!pureChatMode) {
                                                    expectedDocs = (_m = options === null || options === void 0 ? void 0 : options.expectedDeliveries) !== null && _m !== void 0 ? _m : (0, chatDelivery_js_1.expectedChatDeliveries)({
                                                        message: message,
                                                        isPatch: isPatch,
                                                        scopedTarget: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.changeTarget) || null,
                                                    });
                                                    text = (0, documents_js_1.ensureExpectedDocumentArtifacts)(text, prototypeNoChange ? expectedDocs.filter(function (type) { return type !== "prototype"; }) : expectedDocs);
                                                }
                                                parsedBlocks = pureChatMode ? [] : (0, documents_js_1.parseArtifactBlocks)(text);
                                                if (!pureChatMode && syntheticPrototypeContent != null) {
                                                    parsedBlocks = __spreadArray(__spreadArray([], parsedBlocks.filter(function (block) { return block.type !== "prototype"; }), true), [
                                                        { type: "prototype", content: syntheticPrototypeContent },
                                                    ], false);
                                                }
                                                lastBlockByType = new Map(parsedBlocks.map(function (block) { return [block.type, block]; }));
                                                commitBlocks = parsedBlocks.filter(function (block) { return lastBlockByType.get(block.type) === block; });
                                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done('interactions', '结构化操作已解析，进入完整候选校验');
                                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start('validate', '正在本地编译、检查结构与修改范围');
                                                _i = 0, commitBlocks_1 = commitBlocks;
                                                _3.label = 1;
                                            case 1:
                                                if (!(_i < commitBlocks_1.length)) return [3 /*break*/, 13];
                                                block = commitBlocks_1[_i];
                                                assertCurrentRun();
                                                if (isPatch && block.type === "prototype") {
                                                    if ((patchMetaEarly === null || patchMetaEarly === void 0 ? void 0 : patchMetaEarly.changeTarget) === "prd_only")
                                                        return [3 /*break*/, 12];
                                                    if (!patchMerged)
                                                        return [3 /*break*/, 12];
                                                }
                                                saveContent = block.content;
                                                // 先切掉思考文前缀，再做后续闸门（否则「说明+HTML」会因全文有 screen 而误落库）
                                                if (block.type === "prototype" && !((prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled)) {
                                                    saveContent = (0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(saveContent);
                                                    structureErr = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(saveContent, ((_o = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) === null || _o === void 0 ? void 0 : _o.length)
                                                        ? scopedPlan.scopes
                                                        : focusScopesEarly.length
                                                            ? focusScopesEarly
                                                            : undefined);
                                                    if (structureErr) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A".concat(structureErr, "\u3002\u534A\u6210\u54C1\u672A\u8986\u76D6\u6B63\u5F0F\u539F\u578B\u3002\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                allowPrototypeWrite = !isDocWriteWithoutProto &&
                                                    (isPatch ||
                                                        Boolean(scopedPlan) ||
                                                        /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message) ||
                                                        (/^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message) &&
                                                            /(?:pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]|只需画原型\s*[\[（(]*value:\s*proto_only)/i.test(message)));
                                                if (block.type === "prototype" && !allowPrototypeWrite) {
                                                    // 写文档回合（discovery→分析/PRD、生成 PRD）：不落库、不挂「原型未保存」卡
                                                    // （后面会统一提示「本回合是写文档」；勿误导用户去填改范围表单）
                                                    if (isDocWriteWithoutProto || isGeneratePrdTurn)
                                                        return [3 /*break*/, 12];
                                                    rememberProtoFail("（原型未保存：请先通过结构化表单确认影响范围与改动方式，再修改原型。其它页未改动。）");
                                                    needsScopeRecoveryForm = true;
                                                    return [3 /*break*/, 12];
                                                }
                                                if (!(block.type === 'prototype' && (((prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled) || (prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.autonomousEdit)))) return [3 /*break*/, 6];
                                                fullWorkspace = prototypeSourceWorkspace || prototypeValidationWorkspace;
                                                latest = (0, documents_js_1.getDocument)(req.params.projectId, 'prototype');
                                                if (Number((latest === null || latest === void 0 ? void 0 : latest.revision) || 0) !== fullWorkspace.baseRevision) {
                                                    rememberProtoFail('正式原型版本已变化，完整文件未覆盖最新版本，请基于最新版本重试');
                                                    return [3 /*break*/, 12];
                                                }
                                                candidate = prototypeSourceWorkspace ? (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspace)(fullWorkspace) : (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(fullWorkspace, block.content);
                                                if (!candidate.ok) {
                                                    rememberProtoFail(candidate.reason);
                                                    return [3 /*break*/, 12];
                                                }
                                                _3.label = 2;
                                            case 2:
                                                _3.trys.push([2, 4, , 5]);
                                                validateRequestedDirectory(candidate.html);
                                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(candidate.html, { preserveSource: true, generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: 'scope', editPlan: prototypeEditPlan, scopes: fullWorkspace.allowedScopes, surfaceIds: fullWorkspace.allowedSurfaceIds, confirmedPagePlan: fullWorkspace.confirmedPagePlan, signal: clientAbort.signal })];
                                            case 3:
                                                _3.sent();
                                                return [3 /*break*/, 5];
                                            case 4:
                                                error_7 = _3.sent();
                                                rememberProtoFail(error_7 instanceof Error ? error_7.message : String(error_7));
                                                return [3 /*break*/, 12];
                                            case 5:
                                                preparedWrites.push({ type: 'prototype', content: candidate.html, expectedRevision: fullWorkspace.baseRevision, acceptedPrototypeDigest: (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(candidate.html), completeFileDelivery: true });
                                                return [3 /*break*/, 12];
                                            case 6:
                                                looksLikeInstructionEcho_1 = /你是资深产品设计 Agent|固定流水线（必须遵守）|^\s*Query:|禁止完整 HTML 文档|禁止复述|服务端会把片段合并进现有原型，因此不要输出|Skill\s+template|Key\s+requirements|following\s+the\s+prototype/i.test(saveContent.slice(0, 2500)) && !(0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(saveContent);
                                                if (block.type === "prototype" && looksLikeInstructionEcho_1) {
                                                    rememberProtoFail(isPatch
                                                        ? "（原型未保存：AI 未返回可用的修改片段，请重新点选一小块并写清改法后重试。）"
                                                        : isFreeScopeOverwrite
                                                            ? "（原型未保存：AI 回显了说明文字而非 HTML，请再点「生成原型」选 AI自由生成，覆盖当前影响范围。）"
                                                            : "（原型未保存：AI 回显了说明文字而非 HTML，请先确认影响范围表单后再试。）");
                                                    return [3 /*break*/, 12];
                                                }
                                                // 自由/HTML 产物必须能看到屏表面；否则不要走安全校验吓人（10→0）
                                                if (block.type === "prototype" &&
                                                    !(0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(saveContent) &&
                                                    !(0, prototypeGenerationMode_js_1.looksLikePrototypeHtmlSurface)(saveContent)) {
                                                    rememberProtoFail(isPatch
                                                        ? "（原型未保存：未解析到可合并的 HTML 片段，请重新点选后重试。）"
                                                        : "（原型未保存：未解析到可预览的 HTML 屏，请再生成一次。）");
                                                    return [3 /*break*/, 12];
                                                }
                                                compiledBindings = null;
                                                compiledNavOrder = null;
                                                if (block.type === "prototype" &&
                                                    (0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(saveContent)) {
                                                    try {
                                                        compiled = (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)(saveContent, {
                                                            prd: (prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "",
                                                            confirmedPagePlan: confirmedPagePlan,
                                                        });
                                                        saveContent = compiled.html;
                                                        compiledBindings = compiled.bindings;
                                                        compiledNavOrder = compiled.navOrder;
                                                        note = "\uFF08\u5DF2\u6309\u7CFB\u7EDF\u7EC4\u4EF6 JSON \u7F16\u8BD1\uFF1A".concat(compiled.pageCount, " \u4E2A\u8868\u9762").concat(compiled.freeRegionCount
                                                            ? "\uFF0C".concat(compiled.freeRegionCount, " \u5904 AI \u81EA\u7531\u533A")
                                                            : "", "\uFF09");
                                                        if (!text.includes("已按系统组件 JSON 编译")) {
                                                            text = "".concat(text.trim(), "\n\n").concat(note);
                                                            if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                                db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                            }
                                                        }
                                                    }
                                                    catch (err) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u7EC4\u4EF6 JSON \u7F16\u8BD1\u5931\u8D25\u2014\u2014".concat(err instanceof Error ? err.message : "未知错误", "\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                mergeScopes = scopedPlan &&
                                                    (scopedPlan.changeTarget === "prototype_only" ||
                                                        scopedPlan.changeTarget === "both") &&
                                                    scopedPlan.scopes.length
                                                    ? scopedPlan.scopes
                                                    : isFreeScopeOverwrite
                                                        ? focusScopesEarly
                                                        : [];
                                                if (block.type === "prototype" &&
                                                    mergeScopes.length &&
                                                    !prototypeValidationWorkspace &&
                                                    !prototypeOperationsApplied &&
                                                    ((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "").trim()) {
                                                    canonicalEdit = scopedPlan
                                                        ? (0, prototypeSafety_js_1.validateCanonicalPrototypeEdit)(protoDoc.content, saveContent, mergeScopes, scopedPlan.userIntent, {
                                                            allowFullPageReplacement: allowScopeFullPageReplacement,
                                                            allowMissingSurfaceCreation: isInitialPrototypeSurfaceCreation,
                                                            allowDynamicDocument: fullHtmlArtifact,
                                                            targetSurfaceIds: canonicalTargetSurfaceIds,
                                                        })
                                                        : { ok: true, reasons: [] };
                                                    if (!canonicalEdit.ok) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u8FD4\u56DE\u5185\u5BB9\u4E0D\u662F\u57FA\u4E8E\u5F53\u524D\u6B63\u5F0F\u539F\u578B\u7684\u5B89\u5168\u5C40\u90E8\u7F16\u8F91\u2014\u2014".concat(canonicalEdit.reasons.slice(0, 3).join("；"), "\u3002\u539F\u6837\u5F0F\u4E0E\u5176\u5B83\u5185\u5BB9\u5DF2\u4FDD\u7559\u3002\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                    incomingErr = (0, prototypeSafety_js_1.validatePrototypeSubstance)(saveContent, mergeScopes, canonicalTargetSurfaceIds);
                                                    if (incomingErr) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A".concat(incomingErr, "\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                    merged = (0, prototypeSafety_js_1.mergePrototypeByAllowedScopes)(protoDoc.content, saveContent, mergeScopes, {
                                                        allowFullPageReplacement: allowScopeFullPageReplacement,
                                                        targetSurfaceIds: canonicalTargetSurfaceIds,
                                                        expectedPlatforms: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopePlatforms,
                                                    });
                                                    if (merged.ok) {
                                                        mergedHtml = allowScopeFullPageReplacement
                                                            ? (0, prototypeSafety_js_1.markAiFullPageReplacement)(merged.html, mergeScopes)
                                                            : merged.html;
                                                        navigationEdit = scopedPlan
                                                            ? (0, prototypeSafety_js_1.applyPrototypeNavigationLabelEdits)(mergedHtml, (semanticPrototypeTask === null || semanticPrototypeTask === void 0 ? void 0 : semanticPrototypeTask.navigationEdits) || [], canonicalTargetSurfaceIds)
                                                            : { html: mergedHtml, changed: false, edits: [] };
                                                        saveContent = navigationEdit.html;
                                                        requestedLabelsErr = scopedPlan
                                                            ? (0, prototypeSafety_js_1.validatePrototypeRequestedLabels)(saveContent, scopedPlan.userIntent)
                                                            : null;
                                                        if (requestedLabelsErr) {
                                                            console.warn("[pm-design] \u539F\u578B\u4E2D\u6587\u5B57\u6BB5\u8986\u76D6\u8BCA\u65AD\uFF08\u975E\u963B\u65AD\uFF09 project=".concat(req.params.projectId, ": ").concat(requestedLabelsErr));
                                                        }
                                                        if (merged.unchanged &&
                                                            !navigationEdit.changed &&
                                                            block.type === "prototype" &&
                                                            protoDoc) {
                                                            // 幂等编辑不重复升版本，但仍下发数据库正式稿，让可能滞后的
                                                            // iframe/工作室预览立即与服务端唯一事实源重新同步。
                                                            preparedWrites.push({
                                                                type: block.type,
                                                                content: protoDoc.content,
                                                                expectedRevision: protoDoc.revision,
                                                                prototypeOperationsApplied: prototypeOperationsApplied,
                                                            });
                                                            logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("save", "当前原型已满足要求，无需重复写入");
                                                            logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("merge_scope", "目标表面已定位，内容与正式稿一致");
                                                            return [3 /*break*/, 12];
                                                        }
                                                    }
                                                    else {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u672A\u80FD\u5B89\u5168\u6309\u5F71\u54CD\u8303\u56F4\u5408\u5E76\u2014\u2014".concat(merged.reason || "未知原因", "\u3002\u5176\u5B83\u9875\u672A\u6539\u52A8\u3002\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                // 已有实质原型时：落库前安全校验（屏/组件/样式/脚本/配对页）
                                                // 点选合并已在 mergePatchIntoPrototype 内校验组件，此处跳过以免误伤选中区内的合法改动
                                                // 整页「重新生成原型」允许换掉旧屏 id / 重写 style，否则会误拦导致对话有稿、库未更新
                                                // 统一源码工作区可以交付「仅授权页」候选；它必须先由
                                                // validatePrototypeCandidate 外科合回正式底稿，再做同款安全校验。
                                                // 若在合并前按完整原型体积校验，会把合法的局部候选误判为「误删其它页」。
                                                if (block.type === "prototype" &&
                                                    (0, prototypeDeliveryPreflight_js_1.shouldRunPrototypePreMergeSafety)({
                                                        prototypeOperationsApplied: prototypeOperationsApplied,
                                                        hasValidationWorkspace: Boolean(prototypeValidationWorkspace),
                                                        isPatchMerged: Boolean(isPatch && patchMerged),
                                                        isFullPrototypeRegen: isFullPrototypeRegen,
                                                        hasSubstantialBase: (prototypeOperationCanonicalBaseHtml ||
                                                            (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) ||
                                                            "").trim().length > 80,
                                                    })) {
                                                    safety = (0, prototypeSafety_js_1.validatePrototypeSafeUpdate)(prototypeOperationCanonicalBaseHtml || protoDoc.content, saveContent, {
                                                        allowedScopes: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes) ||
                                                            (isFreeScopeOverwrite ? focusScopesEarly : undefined),
                                                        // 点选合并后的整页允许保持原 style 数；禁止新增
                                                        allowMoreStyles: false,
                                                        allowSurfaceRemovalWithinScopes: allowScopeFullPageReplacement,
                                                        allowLargeRemovalWithinScopes: Boolean(scopedPlan &&
                                                            (0, prototypeSafety_js_1.isPrototypeContentRemovalIntent)(scopedPlan.userIntent)),
                                                    });
                                                    if (!safety.ok) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u5B89\u5168\u6821\u9A8C\u672A\u901A\u8FC7\u2014\u2014".concat(safety.reasons.slice(0, 3).join("；"), "\u3002\u5176\u5B83\u9875\u672A\u6539\u52A8\u3002\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                if (block.type === "prototype" &&
                                                    isFullPrototypeRegen &&
                                                    (!saveContent.trim() || saveContent.trim().length < 80)) {
                                                    rememberProtoFail("（原型未保存：新生成的原型过短或为空。）");
                                                    return [3 /*break*/, 12];
                                                }
                                                if (block.type === "prototype") {
                                                    if (prototypeSourceWorkspace && scopedPlan) {
                                                        navigationEdit = (0, prototypeSafety_js_1.applyPrototypeNavigationLabelEdits)(saveContent, (semanticPrototypeTask === null || semanticPrototypeTask === void 0 ? void 0 : semanticPrototypeTask.navigationEdits) || [], canonicalTargetSurfaceIds);
                                                        saveContent = navigationEdit.html;
                                                        requestedLabelsErr = (0, prototypeSafety_js_1.validatePrototypeRequestedLabels)(saveContent, scopedPlan.userIntent);
                                                        if (requestedLabelsErr) {
                                                            console.warn("[pm-design] \u539F\u578B\u6E90\u7801\u4E2D\u6587\u5B57\u6BB5\u8986\u76D6\u8BCA\u65AD\uFF08\u975E\u963B\u65AD\uFF09 project=".concat(req.params.projectId, ": ").concat(requestedLabelsErr));
                                                        }
                                                    }
                                                    if (prototypeOperationsApplied && scopedPlan) {
                                                        navigationEdit = applyPrototypeNavigationForRun(saveContent, prototypeOperationEnvelope);
                                                        saveContent = navigationEdit.html;
                                                        requestedLabelsErr = (0, prototypeSafety_js_1.validatePrototypeRequestedLabels)(saveContent, scopedPlan.userIntent);
                                                        if (requestedLabelsErr) {
                                                            console.warn("[pm-design] \u539F\u578B\u64CD\u4F5C\u4E2D\u6587\u5B57\u6BB5\u8986\u76D6\u8BCA\u65AD\uFF08\u975E\u963B\u65AD\uFF09 project=".concat(req.params.projectId, ": ").concat(requestedLabelsErr));
                                                        }
                                                    }
                                                    substanceScopes = mergeScopes.length > 0
                                                        ? mergeScopes
                                                        : isFreeScopeOverwrite
                                                            ? focusScopesEarly
                                                            : scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes;
                                                    substanceErr = (0, prototypeSafety_js_1.validatePrototypeSubstance)(saveContent, substanceScopes, canonicalTargetSurfaceIds);
                                                    if (substanceErr) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A".concat(substanceErr, "\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                // 按影响范围改 PRD：只合并选定章节，避免整份覆盖
                                                if (block.type === "prd" &&
                                                    !fromFreeChat && scopedPlan &&
                                                    (scopedPlan.changeTarget === "prd_only" ||
                                                        scopedPlan.changeTarget === "both") &&
                                                    scopedPlan.scopes.length) {
                                                    saveContent = (0, prdMerge_js_1.mergePrdByScopeTitles)((prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "", block.content, scopedPrdScopes.length ? scopedPrdScopes : scopedPlan.scopes);
                                                }
                                                else if (!fromFreeChat && block.type === "prd" && isPatch) {
                                                    patchMeta = patchMetaEarly || (0, demo_js_1.parsePatchPrototypeMessage)(message);
                                                    if ((patchMeta === null || patchMeta === void 0 ? void 0 : patchMeta.changeTarget) === "prototype_only")
                                                        return [3 /*break*/, 12];
                                                    scopeTitle = String((patchMeta === null || patchMeta === void 0 ? void 0 : patchMeta.scope) || "").trim();
                                                    titles = __spreadArray([], ((patchMeta === null || patchMeta === void 0 ? void 0 : patchMeta.scopes) || []), true);
                                                    if (scopeTitle &&
                                                        scopeTitle !== "（未命名）" &&
                                                        !titles.includes(scopeTitle)) {
                                                        titles.push(scopeTitle);
                                                    }
                                                    // 再用生成稿里的 ## 标题兜底（如「八、样机出库单」）
                                                    for (_a = 0, _b = (0, prdMerge_js_1.listPrdSections)(block.content); _a < _b.length; _a++) {
                                                        s = _b[_a];
                                                        if (s.level === 2 && !titles.includes(s.title)) {
                                                            titles.push(s.title);
                                                        }
                                                    }
                                                    if (titles.length && ((prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "").trim()) {
                                                        saveContent = (0, prdMerge_js_1.mergePrdByScopeTitles)((prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "", block.content, titles);
                                                    }
                                                    else if (!((prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "").trim()) {
                                                        saveContent = block.content;
                                                    }
                                                    else {
                                                        // 无法定位章节时宁可不同步 PRD，也不清空其它章
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                if (block.type === "prototype") {
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("validate", "正在校验原型结构与交互…");
                                                    genMode = (0, prototypeGenerationMode_js_1.parseGenerationModeFromText)(message) ||
                                                        (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.generationMode) ||
                                                        prototypeGenerationMode_js_1.DEFAULT_PROTOTYPE_GENERATION_MODE;
                                                    outcome = (0, prototypeGenerationMode_js_1.describeComponentsModeOutcome)(genMode, saveContent);
                                                    if (logicTracker) {
                                                        (0, agentLogicSteps_js_1.applyPrototypeOutcomeToLogic)(logicTracker, {
                                                            mode: genMode,
                                                            blockCount: (0, prototypeGenerationMode_js_1.countBuilderBlocksInHtml)(saveContent),
                                                            usedFreeFallback: outcome.usedFallback,
                                                        });
                                                    }
                                                    if (outcome.note && !text.includes(outcome.note)) {
                                                        text = "".concat(text.trim(), "\n\n").concat(outcome.note);
                                                        if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                            db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                        }
                                                    }
                                                }
                                                if (!fromFreeChat && block.type === "prd") {
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("prd");
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("prd_merge", "已按章节合并 PRD");
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("save", "正在保存 PRD…");
                                                    // 与需求分析一致：落库前转成预览可读结构（升标题 / 表格 / mermaid）
                                                    saveContent = (0, prdPreviewMd_ts_1.normalizePrdPreviewMd)(saveContent);
                                                    validation = (0, impactScopes_js_1.validatePrdImpactScopeStructure)(saveContent);
                                                    if (!validation.ok) {
                                                        message_1 = "\uFF08PRD \u672A\u4FDD\u5B58\uFF1A\u5F71\u54CD\u8303\u56F4\u7ED3\u6784\u4E0D\u5B8C\u6574\u2014\u2014".concat(validation.errors.slice(0, 4).join("；"), "\u3002\uFF09");
                                                        text = "".concat(text.trim(), "\n\n").concat(message_1);
                                                        if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                            db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                        }
                                                        logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.fail("save", message_1);
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                if (block.type === "requirements") {
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("ai");
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("save", "正在保存需求分析…");
                                                    // 保留当前所选 Skill 的正文结构，不在保存阶段重排标题、流程或问题表格。
                                                    // 初始化：文末「## 知识库引用」只列可能影响点（不驱动正文写作）
                                                    if (autoKbCites.length && (0, autoKbForRequirements_js_1.isInitRequirementsGeneration)(message)) {
                                                        saveContent = (0, kbCiteFence_js_1.appendRequirementsKbSection)(saveContent, autoKbCites, {
                                                            kind: "impact_points",
                                                        });
                                                        send({
                                                            type: "status",
                                                            phase: "thinking",
                                                            message: "\u5DF2\u5217\u51FA\u77E5\u8BC6\u5E93\u53EF\u80FD\u5F71\u54CD\u70B9 ".concat(autoKbCites.length, " \u6761\uFF0C\u5199\u5165\u300C\u77E5\u8BC6\u5E93\u5F15\u7528\u300D"),
                                                        });
                                                    }
                                                    else if ((0, autoKbForRequirements_js_1.isInitRequirementsGeneration)(message) &&
                                                        citedContext.trim()) {
                                                        // 用户手动一键引用时，同样写入可点击目录（勿只进提示词）
                                                        saveContent = (0, kbCiteFence_js_1.appendRequirementsKbSection)(saveContent, [
                                                            {
                                                                query: citedQuery || "知识库引用",
                                                                answer: citedContext,
                                                            },
                                                        ], { kind: "manual" });
                                                        send({
                                                            type: "status",
                                                            phase: "thinking",
                                                            message: "已写入「知识库引用」目录（可点击查看）",
                                                        });
                                                    }
                                                    else {
                                                        // 任意回写/重生成：新稿若无引用节则保留旧节，避免蓝标消失
                                                        saveContent = (0, kbCiteFence_js_1.preserveRequirementsKbSection)(saveContent, (reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content) || "");
                                                    }
                                                    savedRequirementsContent = saveContent;
                                                }
                                                expectedRevisionForSave = block.type === "prototype" && prototypeOperationSaveBaseRevision != null
                                                    ? prototypeOperationSaveBaseRevision
                                                    : baseRevisions[block.type];
                                                if (block.type === "prototype" &&
                                                    prototypeOperationsApplied &&
                                                    prototypeOperationEnvelope) {
                                                    latest = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                                                    if (latest &&
                                                        Number(latest.revision) !== Number(expectedRevisionForSave)) {
                                                        reapplied = (0, prototypeOperations_js_1.applyPrototypeOperations)({
                                                            currentHtml: latest.content || "",
                                                            envelope: prototypeOperationEnvelope,
                                                            expectedBaseRevision: prototypeOperationBaseRevision,
                                                            targets: prototypeOperationTargets,
                                                        });
                                                        if (!reapplied.ok) {
                                                            rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u5E76\u884C\u7248\u672C\u6821\u9A8C\u5931\u8D25\u2014\u2014".concat(reapplied.reason, "\u3002\u5176\u5B83\u5F71\u54CD\u8303\u56F4\u672A\u6539\u52A8\u3002\uFF09"));
                                                            return [3 /*break*/, 12];
                                                        }
                                                        saveContent = reapplied.html;
                                                        prototypeOperationReceipts = reapplied.receipts;
                                                        prototypeOperationTouchedRefs = reapplied.touchedTargetRefs;
                                                        saveContent = applyPrototypeNavigationForRun(saveContent, prototypeOperationEnvelope).html;
                                                        expectedRevisionForSave = latest.revision;
                                                    }
                                                }
                                                if (!fromFreeChat && scopedPlan &&
                                                    (block.type === "prd" || block.type === "prototype") &&
                                                    scopedPlan.scopes.length &&
                                                    !(block.type === "prototype" && prototypeOperationsApplied)) {
                                                    latest = (0, documents_js_1.getDocument)(req.params.projectId, block.type);
                                                    if (latest &&
                                                        Number(latest.revision) !== Number(expectedRevisionForSave)) {
                                                        if (block.type === "prd") {
                                                            saveContent = (0, prdMerge_js_1.mergePrdByScopeTitles)(latest.content || "", saveContent, scopedPrdScopes.length ? scopedPrdScopes : scopedPlan.scopes);
                                                        }
                                                        else {
                                                            rebased = (0, prototypeSafety_js_1.mergePrototypeByAllowedScopes)(latest.content || "", saveContent, scopedPlan.scopes, {
                                                                allowFullPageReplacement: allowScopeFullPageReplacement,
                                                                targetSurfaceIds: canonicalTargetSurfaceIds,
                                                                expectedPlatforms: scopedPlan.scopePlatforms,
                                                            });
                                                            if (!rebased.ok) {
                                                                rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u5E76\u884C\u5408\u5E76\u6700\u65B0\u7248\u672C\u5931\u8D25\u2014\u2014".concat(rebased.reason || "目标表面已变化", "\u3002\u5176\u5B83\u5F71\u54CD\u8303\u56F4\u672A\u6539\u52A8\u3002\uFF09"));
                                                                return [3 /*break*/, 12];
                                                            }
                                                            saveContent = allowScopeFullPageReplacement
                                                                ? (0, prototypeSafety_js_1.markAiFullPageReplacement)(rebased.html, scopedPlan.scopes)
                                                                : rebased.html;
                                                        }
                                                        expectedRevisionForSave = latest.revision;
                                                    }
                                                }
                                                // 文件级源码编辑、结构化 operations 与传统 HTML 合并最终都走到这里。
                                                // 自由生成整页必须统一声明 AI 页面归属；不能只在传统 merge 分支打标，
                                                // 否则 workspace/operations 成功时会残留旧 data-pm-builder，前端便会
                                                // 用空 bindings 重编译侧栏并错误展示手拖组件工具栏。
                                                if (block.type === "prototype" &&
                                                    allowScopeFullPageReplacement &&
                                                    (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.scopes.length)) {
                                                    saveContent = (0, prototypeSafety_js_1.markAiFullPageReplacement)(saveContent, scopedPlan.scopes);
                                                }
                                                if (block.type === "prototype" && prototypeValidationWorkspace) {
                                                    latestFormalPrototype = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                                                    unifiedCandidate = (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(prototypeValidationWorkspace, saveContent, {
                                                        baseHtml: (latestFormalPrototype === null || latestFormalPrototype === void 0 ? void 0 : latestFormalPrototype.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                    });
                                                    if (!unifiedCandidate.ok) {
                                                        rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A\u7EDF\u4E00\u6E90\u7801\u9A8C\u6536\u5931\u8D25\u2014\u2014".concat(unifiedCandidate.reason, "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09"));
                                                        return [3 /*break*/, 12];
                                                    }
                                                    // preview.html 与即将原子写入数据库的内容来自同一份验收结果，
                                                    // 不再允许 Agent 分支各自产生“预览一份、落库另一份”。
                                                    saveContent = unifiedCandidate.html;
                                                }
                                                if (!(block.type === 'prototype')) return [3 /*break*/, 11];
                                                _3.label = 7;
                                            case 7:
                                                _3.trys.push([7, 10, , 11]);
                                                if (!!mobileDirectEdit) return [3 /*break*/, 9];
                                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(saveContent, { preserveSource: (prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled, generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: "scope", editPlan: prototypeEditPlan, styleIntent: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent, styleBaseHtml: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content, scopes: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.allowedScopes, surfaceIds: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.allowedSurfaceIds, confirmedPagePlan: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.confirmedPagePlan, signal: clientAbort.signal })];
                                            case 8:
                                                _3.sent();
                                                _3.label = 9;
                                            case 9: return [3 /*break*/, 11];
                                            case 10:
                                                error_8 = _3.sent();
                                                rememberProtoFail("\uFF08\u539F\u578B\u672A\u4FDD\u5B58\uFF1A".concat(error_8 instanceof Error ? error_8.message : String(error_8), "\u3002\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09"));
                                                return [3 /*break*/, 12];
                                            case 11:
                                                if (block.type === "requirements" || block.type === "prd") {
                                                    referencedSources = __spreadArray(__spreadArray([
                                                        message
                                                    ], (block.type === "prd" ? [savedRequirementsContent || (reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content) || ""] : []), true), history.filter(function (item) { return item.role === "user"; }).map(function (item) { return item.content; }).reverse(), true);
                                                    saveContent = (0, referencedFlow_js_1.embedReferencedFlows)(saveContent, block.type, referencedSources);
                                                    saveContent = (0, referencedMindmap_js_1.embedReferencedMindmaps)(saveContent, block.type, referencedSources);
                                                    if (block.type === "requirements") {
                                                        // 问答使用独立的 AI 问题清单页签展示，不写入需求分析正文。
                                                        saveContent = (0, reqClarifyForm_js_1.stripAiQuestionChecklist)(saveContent);
                                                        if (clarifiedRequirements)
                                                            saveContent = (0, reqClarifyForm_js_1.stripPendingRequirementsQuestions)(saveContent);
                                                        savedRequirementsContent = saveContent;
                                                    }
                                                    else {
                                                        saveContent = (0, reqClarifyForm_js_1.appendAiQuestionChecklist)(saveContent, requirementsInterviewAnswerSource);
                                                    }
                                                }
                                                if (!fromFreeChat && block.type === "prd") {
                                                    latestPrd = (0, documents_js_1.getDocument)(req.params.projectId, "prd");
                                                    titles = __spreadArray([], new Set((0, prdMerge_js_1.listPrdSections)((latestPrd === null || latestPrd === void 0 ? void 0 : latestPrd.content) || "")
                                                        .map(function (section) { return section.title; })), true);
                                                    missing = (0, prdPreservation_js_1.missingPrdSubsections)((latestPrd === null || latestPrd === void 0 ? void 0 : latestPrd.content) || "", saveContent, titles);
                                                    if (missing.length) {
                                                        warning = "\uFF08PRD \u672A\u4FDD\u5B58\uFF1A\u751F\u6210\u7ED3\u679C\u9057\u6F0F\u539F\u6709\u5C0F\u8282\uFF1A".concat(missing.slice(0, 8).join("、"), "\u3002\u8BF7\u4FDD\u7559\u73B0\u6709\u5B8C\u6574\u7AE0\u8282\u540E\u91CD\u8BD5\uFF1B\u6B63\u5F0F PRD \u672A\u88AB\u8986\u76D6\u3002\uFF09");
                                                        text = "".concat(text.trim(), "\n\n").concat(warning);
                                                        if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                            db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                        }
                                                        logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.fail("save", warning);
                                                        return [3 /*break*/, 12];
                                                    }
                                                }
                                                preparedWrites.push({
                                                    type: block.type,
                                                    content: saveContent,
                                                    expectedRevision: expectedRevisionForSave,
                                                    compiledBindings: compiledBindings,
                                                    compiledNavOrder: compiledNavOrder,
                                                    prototypeOperationsApplied: block.type === "prototype" && prototypeOperationsApplied,
                                                });
                                                _3.label = 12;
                                            case 12:
                                                _i++;
                                                return [3 /*break*/, 1];
                                            case 13:
                                                flushProtoFailNote();
                                                expected = (_p = options === null || options === void 0 ? void 0 : options.expectedDeliveries) !== null && _p !== void 0 ? _p : (0, chatDelivery_js_1.expectedChatDeliveries)({
                                                    message: pureChatMode ? "" : message,
                                                    isPatch: isPatch,
                                                    scopedTarget: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.changeTarget) || null,
                                                });
                                                delivery = (0, chatDelivery_js_1.evaluateChatDelivery)({
                                                    expected: prototypeNoChange ? expected.filter(function (type) { return type !== "prototype"; }) : expected,
                                                    saved: preparedWrites,
                                                    assistantText: text,
                                                });
                                                if (!!delivery.ok) return [3 /*break*/, 14];
                                                missingLabels = delivery.missing
                                                    .map(function (type) {
                                                    return type === "prototype" ? "原型" : type === "prd" ? "PRD" : "需求分析";
                                                })
                                                    .join("、");
                                                deliveryNote = "\uFF08\u672C\u8F6E\u672A\u5B8C\u6210\u56DE\u586B\uFF1A\u7F3A\u5C11".concat(missingLabels, "\u6B63\u5F0F\u4EA7\u7269\uFF0C\u539F\u6570\u636E\u672A\u88AB\u8986\u76D6\u3002\u8BF7\u91CD\u8BD5\u672C\u8F6E\u3002\uFF09");
                                                if (delivery.missing.includes("prototype")) {
                                                    text = (0, prototypeDeliveryReceipt_js_1.buildPrototypeFailureReceipt)(prototypeWorkspaceFailureReason ||
                                                        prototypeValidationFailureReason ||
                                                        "最终验收未得到可提交的正式原型产物");
                                                }
                                                else if (!text.includes("本轮未完成回填")) {
                                                    text = "".concat(text.trim(), "\n\n").concat(deliveryNote);
                                                }
                                                if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                    db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                }
                                                failureDiagnostic = delivery.missing.includes('prototype') ? recordPrototypeDiagnostic('delivery_failed', prototypeWorkspaceFailureReason || prototypeValidationFailureReason || '最终验收未得到可提交的正式原型产物') : null;
                                                if (failureDiagnostic)
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.fail('validate', "".concat(failureDiagnostic.summary, "\uFF1A").concat(failureDiagnostic.reason));
                                                (0, chatRuns_js_1.updateChatRun)(runId, {
                                                    status: "failed",
                                                    deliveryStatus: delivery.status,
                                                    failureCode: delivery.status.toUpperCase(),
                                                    failureMessage: failureDiagnostic ? "".concat(text, "\n\n\u8BCA\u65AD [").concat(failureDiagnostic.code, "]\uFF1A").concat(failureDiagnostic.reason) : deliveryNote,
                                                    resumable: true,
                                                });
                                                send({
                                                    type: "delivery_failed",
                                                    code: delivery.status.toUpperCase(),
                                                    message: delivery.missing.includes("prototype") ? text : deliveryNote,
                                                    missing: delivery.missing,
                                                    resumable: true,
                                                });
                                                return [3 /*break*/, 23];
                                            case 14:
                                                latestDocs = {
                                                    requirements: (0, documents_js_1.getDocument)(req.params.projectId, "requirements"),
                                                    prd: (0, documents_js_1.getDocument)(req.params.projectId, "prd"),
                                                    prototype: (0, documents_js_1.getDocument)(req.params.projectId, "prototype"),
                                                };
                                                finalContent_1 = {
                                                    requirements: ((_q = latestDocs.requirements) === null || _q === void 0 ? void 0 : _q.content) || "",
                                                    prd: ((_r = latestDocs.prd) === null || _r === void 0 ? void 0 : _r.content) || "",
                                                    prototype: ((_s = latestDocs.prototype) === null || _s === void 0 ? void 0 : _s.content) || "",
                                                };
                                                for (_c = 0, preparedWrites_1 = preparedWrites; _c < preparedWrites_1.length; _c++) {
                                                    write = preparedWrites_1[_c];
                                                    finalContent_1[write.type] = write.content;
                                                }
                                                bindingRow = !(0, cloudDataBridge_js_1.getCloudBridge)()
                                                    ? (0, db_js_1.getDb)()
                                                        .prepare("SELECT revision, bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?")
                                                        .get(req.params.projectId)
                                                    : undefined;
                                                storedBindings = (0, scopeBindings_js_4.parseBindingsJson)((bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.bindingsJson) || ((_t = (0, cloudDataBridge_js_1.getCloudBridge)()) === null || _t === void 0 ? void 0 : _t.scopeBindingsJson) || "[]");
                                                plannedBindings = !(chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId) && ((_u = scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.newScopes) === null || _u === void 0 ? void 0 : _u.length)
                                                    ? (0, scopeBindings_js_3.ensureConfirmedProjectScopeBindings)(storedBindings, scopedPlan.newScopes, finalContent_1.prototype, finalContent_1.prd, scopedPlan.changeTarget, scopedPlan.generationMode)
                                                    : storedBindings;
                                                confirmedBindings = confirmedPagePlan ? (0, scopeBindings_js_2.confirmPrototypeDirectory)(plannedBindings, confirmedPagePlan) : plannedBindings;
                                                directoryBindings = fromFreeChat && requestedScopeAdditions.length ? (0, scopeBindings_js_1.registerRequestedScopeBindings)(confirmedBindings, requestedScopeAdditions, finalContent_1.prototype) : confirmedBindings;
                                                previousBindings_1 = !(fromFreeChat && requestedScopeAdditions.length) && preparedWrites.some(function (write) { return write.type === "prototype" && !write.prototypeOperationsApplied; })
                                                    ? (0, scopeBindings_js_4.bindGeneratedPrototypeToCurrentPage)(finalContent_1.prototype, ((_v = latestDocs.prototype) === null || _v === void 0 ? void 0 : _v.content) || "", directoryBindings, {
                                                        scopeId: runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeId,
                                                        scopeTitle: (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeTitle) || effectiveFocusScopeTitle || undefined,
                                                    })
                                                    : directoryBindings;
                                                compiledWrite_1 = __spreadArray([], preparedWrites, true).reverse()
                                                    .find(function (write) { var _a; return write.type === "prototype" && ((_a = write.compiledBindings) === null || _a === void 0 ? void 0 : _a.length); });
                                                shouldSyncBindings = (fromFreeChat && requestedScopeAdditions.length > 0) || preparedWrites.some(function (write) {
                                                    return (write.type === "prd" || write.type === "prototype") &&
                                                        !(write.type === "prototype" && write.prototypeOperationsApplied);
                                                });
                                                finalBinding = null;
                                                if (shouldSyncBindings) {
                                                    compiledDirectory = ((_w = compiledWrite_1 === null || compiledWrite_1 === void 0 ? void 0 : compiledWrite_1.compiledBindings) === null || _w === void 0 ? void 0 : _w.length)
                                                        ? (function () {
                                                            var bindings = (0, scopeBindings_js_4.mergeCompiledBindingsPreferStableIds)(previousBindings_1.bindings, compiledWrite_1.compiledBindings);
                                                            return (0, studioPages_ts_1.ensureStudioDocumentPages)(finalContent_1.requirements, {
                                                                bindings: bindings,
                                                                navOrder: (0, scopeBindings_js_4.mergeNavOrderPreferExisting)(previousBindings_1.navOrder, bindings.map(function (binding) { return binding.scopeId; }), (0, scopeBindings_js_4.canonicalizeNavOrder)(bindings, compiledWrite_1.compiledNavOrder)),
                                                            });
                                                        })()
                                                        : (0, scopeBindings_js_4.syncScopeBindingsFromPrototype)(finalContent_1.requirements, finalContent_1.prd, finalContent_1.prototype, previousBindings_1);
                                                    synced = preparedWrites.some(function (write) { return write.type === 'prototype'; }) ? (0, prototypeGeneratedBindings_js_1.bindNewGeneratedScreens)(((_x = latestDocs.prototype) === null || _x === void 0 ? void 0 : _x.content) || '', finalContent_1.prototype, compiledDirectory) : compiledDirectory;
                                                    finalBinding = __assign(__assign({}, synced), { expectedRevision: (bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.revision) || ((_y = (0, cloudDataBridge_js_1.getCloudBridge)()) === null || _y === void 0 ? void 0 : _y.scopeBindingsRevision) || 0 });
                                                    for (_d = 0, preparedWrites_2 = preparedWrites; _d < preparedWrites_2.length; _d++) {
                                                        write = preparedWrites_2[_d];
                                                        if (write.type === "prd") {
                                                            write.content = (0, scopeBindings_js_4.stampPrdScopeIds)(write.content, synced.bindings);
                                                        }
                                                        else if (write.type === "prototype" && !write.completeFileDelivery) {
                                                            write.content = (0, scopeBindings_js_4.stampPrototypeScopeIds)(write.content, synced.bindings);
                                                        }
                                                    }
                                                }
                                                // 节点级 prototype-operations 不重新解析整份 Markdown/HTML，但公共导航
                                                // 可能同时存在于正式源码和 builder blocks。把已在 HTML 中验收成功的改名
                                                // 原子同步到同一 scope binding，防止预览层用旧 blocks 覆盖新菜单。
                                                if (prototypeOperationsApplied && prototypeOperationEnvelope) {
                                                    targetSurfaceIds = prototypeOperationTargets
                                                        .filter(function (target) { return target.kind === "surface" && target.id; })
                                                        .map(function (target) { return target.id; });
                                                    appliedNavigation = applyPrototypeNavigationForRun(finalContent_1.prototype, prototypeOperationEnvelope).edits;
                                                    baseBinding = finalBinding || {
                                                        bindings: previousBindings_1.bindings,
                                                        navOrder: previousBindings_1.navOrder,
                                                        expectedRevision: (bindingRow === null || bindingRow === void 0 ? void 0 : bindingRow.revision) || ((_z = (0, cloudDataBridge_js_1.getCloudBridge)()) === null || _z === void 0 ? void 0 : _z.scopeBindingsRevision) || 0,
                                                    };
                                                    synchronized = (0, scopeBindings_js_4.applyNavigationLabelEditsToBindings)(baseBinding.bindings, appliedNavigation, targetSurfaceIds);
                                                    if (synchronized.changed) {
                                                        finalBinding = __assign(__assign({}, baseBinding), { bindings: synchronized.bindings });
                                                    }
                                                }
                                                for (_e = 0, preparedWrites_3 = preparedWrites; _e < preparedWrites_3.length; _e++) {
                                                    write = preparedWrites_3[_e];
                                                    if (write.type === 'prototype')
                                                        Object.assign(write, (0, prototypeHostPlatform_1.prepareHostPlatformWrite)(write.content, write.acceptedPrototypeDigest, (finalBinding === null || finalBinding === void 0 ? void 0 : finalBinding.bindings) || previousBindings_1.bindings));
                                                }
                                                _f = 0, preparedWrites_4 = preparedWrites;
                                                _3.label = 15;
                                            case 15:
                                                if (!(_f < preparedWrites_4.length)) return [3 /*break*/, 19];
                                                write = preparedWrites_4[_f];
                                                if (!(write.type === 'prototype' && !write.completeFileDelivery)) return [3 /*break*/, 18];
                                                write.content = (0, prototypeAcceptedContent_js_1.normalizePrototypeForAcceptance)(write.content, ((_0 = latestDocs.prototype) === null || _0 === void 0 ? void 0 : _0.content) || '');
                                                if (!!mobileDirectEdit) return [3 /*break*/, 17];
                                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(write.content, { preserveSource: (prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled, generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: "scope", editPlan: prototypeEditPlan, styleIntent: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent, styleBaseHtml: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content, scopes: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.allowedScopes, surfaceIds: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.allowedSurfaceIds, confirmedPagePlan: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.confirmedPagePlan, signal: clientAbort.signal })];
                                            case 16:
                                                _3.sent();
                                                _3.label = 17;
                                            case 17:
                                                write.acceptedPrototypeDigest = (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(write.content);
                                                _3.label = 18;
                                            case 18:
                                                _f++;
                                                return [3 /*break*/, 15];
                                            case 19:
                                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done('validate', '完整候选与范围绑定已通过本地校验');
                                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start('save', '正在原子提交文档与范围绑定');
                                                // 校验后的完整候选先进入持久化事件流；CAS/云端失败仍可恢复草稿。
                                                for (_g = 0, preparedWrites_5 = preparedWrites; _g < preparedWrites_5.length; _g++) {
                                                    write = preparedWrites_5[_g];
                                                    send(__assign({ type: 'generation_draft', runId: runId, docType: write.type, content: write.content, baseRevision: write.expectedRevision }, (write.type === 'prototype' && finalBinding ? { binding: {
                                                            bindings: finalBinding.bindings, navOrder: finalBinding.navOrder,
                                                            revision: finalBinding.expectedRevision,
                                                        } } : {})));
                                                }
                                                if (!(0, cloudDataBridge_js_1.getCloudBridge)()) return [3 /*break*/, 21];
                                                cloudCommitted = [];
                                                for (_h = 0, preparedWrites_6 = preparedWrites; _h < preparedWrites_6.length; _h++) {
                                                    write = preparedWrites_6[_h];
                                                    doc = (0, documents_js_1.saveDocumentContent)(req.params.projectId, write.type, write.content, req.user.id, { expectedRevision: write.expectedRevision, acceptedPrototypeDigest: write.acceptedPrototypeDigest, platformBindings: (finalBinding === null || finalBinding === void 0 ? void 0 : finalBinding.bindings) || previousBindings_1.bindings });
                                                    cloudCommitted.push({
                                                        type: write.type,
                                                        content: doc.content,
                                                        revision: doc.revision,
                                                        updatedAt: doc.updatedAt,
                                                        unchanged: doc.revision === write.expectedRevision,
                                                    });
                                                }
                                                cloudBindingRevision = null;
                                                if (finalBinding) {
                                                    cloudBindingRevision = (0, cloudDataBridge_js_1.bridgeSaveScopeBindings)((0, scopeBindings_js_4.serializeBindingsJson)(finalBinding.bindings, finalBinding.navOrder), finalBinding.expectedRevision);
                                                }
                                                return [4 /*yield*/, (0, cloudDataBridge_js_1.flushCloudDocumentPuts)((0, cloudDataBridge_js_1.getCloudBridge)())];
                                            case 20:
                                                _3.sent();
                                                if (finalBinding)
                                                    cloudBindingRevision = (0, cloudDataBridge_js_1.getCloudBridge)().scopeBindingsRevision;
                                                _loop_2 = function (doc) {
                                                    var committed = (0, cloudDataBridge_js_1.bridgeGetDocument)(req.params.projectId, doc.type);
                                                    if (!committed)
                                                        throw new Error('云端保存确认缺少文档');
                                                    Object.assign(doc, { content: committed.content, revision: committed.revision, updatedAt: committed.updatedAt, unchanged: committed.revision === preparedWrites.find(function (write) { return write.type === doc.type; }).expectedRevision });
                                                    saved.push({
                                                        type: doc.type,
                                                        revision: doc.revision,
                                                        unchanged: doc.unchanged,
                                                    });
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("save", "\u5DF2\u4FDD\u5B58 ".concat(doc.type));
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("merge_scope", "已按影响范围合并进现有原型");
                                                    send({
                                                        type: "document_saved",
                                                        runId: runId,
                                                        docType: doc.type,
                                                        content: doc.content,
                                                        revision: doc.revision,
                                                        updatedAt: doc.updatedAt,
                                                        contentHash: (0, node_crypto_1.createHash)("sha256").update(doc.content).digest("hex"),
                                                        unchanged: doc.unchanged,
                                                    });
                                                    if (doc.type === "prototype" && prototypeOperationsApplied) {
                                                        committedPrototypeMutation = {
                                                            revision: doc.revision,
                                                            contentHash: (0, node_crypto_1.createHash)("sha256").update(doc.content).digest("hex"),
                                                            changed: !doc.unchanged,
                                                        };
                                                    }
                                                };
                                                for (_j = 0, cloudCommitted_1 = cloudCommitted; _j < cloudCommitted_1.length; _j++) {
                                                    doc = cloudCommitted_1[_j];
                                                    _loop_2(doc);
                                                }
                                                if (finalBinding && cloudBindingRevision != null) {
                                                    send({
                                                        type: "scope_bindings_saved",
                                                        runId: runId,
                                                        revision: cloudBindingRevision,
                                                        bindings: finalBinding.bindings,
                                                        navOrder: finalBinding.navOrder,
                                                        updatedAt: new Date().toISOString(),
                                                    });
                                                }
                                                return [3 /*break*/, 22];
                                            case 21:
                                                if (fromFreeChat && (preparedWrites.length || finalBinding))
                                                    (0, projectSnapshots_js_1.recordProjectAutoSnapshot)(req.params.projectId, 'before-free-chat-save');
                                                committed = (0, documentMutation_js_1.commitLocalDocumentMutation)({
                                                    projectId: req.params.projectId,
                                                    userId: req.user.id,
                                                    writes: preparedWrites,
                                                    binding: finalBinding
                                                        ? {
                                                            bindingsJson: (0, scopeBindings_js_4.serializeBindingsJson)(finalBinding.bindings, finalBinding.navOrder),
                                                            expectedRevision: finalBinding.expectedRevision,
                                                        }
                                                        : null,
                                                });
                                                for (_k = 0, _l = committed.documents; _k < _l.length; _k++) {
                                                    doc = _l[_k];
                                                    saved.push({
                                                        type: doc.type,
                                                        revision: doc.revision,
                                                        unchanged: doc.unchanged,
                                                    });
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("save", "\u5DF2\u4FDD\u5B58 ".concat(doc.type));
                                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("merge_scope", "已按影响范围合并进现有原型");
                                                    send({
                                                        type: "document_saved",
                                                        runId: runId,
                                                        docType: doc.type,
                                                        content: doc.content,
                                                        revision: doc.revision,
                                                        updatedAt: doc.updatedAt,
                                                        contentHash: (0, node_crypto_1.createHash)("sha256").update(doc.content).digest("hex"),
                                                        unchanged: doc.unchanged,
                                                    });
                                                    if (doc.type === "prototype" && prototypeOperationsApplied) {
                                                        committedPrototypeMutation = {
                                                            revision: doc.revision,
                                                            contentHash: (0, node_crypto_1.createHash)("sha256").update(doc.content).digest("hex"),
                                                            changed: !doc.unchanged,
                                                        };
                                                    }
                                                }
                                                if (finalBinding && committed.bindingRevision != null) {
                                                    send({
                                                        type: "scope_bindings_saved",
                                                        runId: runId,
                                                        revision: committed.bindingRevision,
                                                        bindings: finalBinding.bindings,
                                                        navOrder: finalBinding.navOrder,
                                                        updatedAt: committed.updatedAt,
                                                    });
                                                }
                                                _3.label = 22;
                                            case 22:
                                                (0, chatRuns_js_1.updateChatRun)(runId, {
                                                    deliveryStatus: "delivered",
                                                });
                                                if (committedPrototypeMutation && prototypeOperationsApplied) {
                                                    send({
                                                        type: "prototype_mutation_committed",
                                                        runId: runId,
                                                        baseRevision: prototypeOperationBaseRevision,
                                                        revision: committedPrototypeMutation.revision,
                                                        contentHash: committedPrototypeMutation.contentHash,
                                                        changed: committedPrototypeMutation.changed,
                                                        targetRefs: prototypeOperationTouchedRefs,
                                                        receipts: prototypeOperationReceipts,
                                                    });
                                                }
                                                _3.label = 23;
                                            case 23:
                                                committedPrototype = saved.find(function (item) { return item.type === "prototype"; });
                                                if (delivery.ok && committedPrototype && expected.includes("prototype")) {
                                                    path = prototypeOperationsApplied
                                                        ? "structured_operations"
                                                        : prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled
                                                            ? "source_workspace"
                                                            : "artifact";
                                                    text = (0, prototypeDeliveryReceipt_js_1.buildPrototypeSuccessReceipt)({
                                                        changed: !committedPrototype.unchanged,
                                                        browserVerificationSkipped: generatedPreviewSession.unavailable || mobileDirectEdit,
                                                        interactionPlanUnavailable: ((_1 = prototypeEditPlan.interactions) === null || _1 === void 0 ? void 0 : _1.recognition) === 'unavailable',
                                                        deliveryVerified: !generatedPreviewSession.unavailable && !mobileDirectEdit,
                                                        requiredInteractionCount: (_2 = prototypeEditPlan.interactions) === null || _2 === void 0 ? void 0 : _2.required.length,
                                                        path: path,
                                                    });
                                                    if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                        db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                    }
                                                }
                                                if (delivery.ok && fromFreeChat && requestedScopeAdditions.length)
                                                    text += '\n\n影响范围已登记并绑定：' + __spreadArray([], new Set(requestedScopeAdditions.map(function (item) { return item.title; })), true).join('、') + '。';
                                                // 需求分析落库后：同步正式正文进对话产物，并剥掉模型误带的第二份访谈表单。
                                                if (savedRequirementsContent) {
                                                    nextText = (0, kbCiteFence_js_1.syncRequirementsArtifactInAssistantText)(text, savedRequirementsContent);
                                                    nextText = (0, reqClarifyForm_js_1.stripReqClarifyFormFromAssistantText)(nextText);
                                                    if (nextText !== text) {
                                                        text = nextText;
                                                        if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                            db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                        }
                                                    }
                                                }
                                                // 生成 PRD 回合：对话里也不展示误出的原型 HTML（已禁止落库）
                                                if (isDocWriteWithoutProto) {
                                                    stripped = (0, documents_js_1.stripArtifactBlocksByType)(text, ["prototype"]);
                                                    if (stripped.removed.length) {
                                                        text = "".concat(stripped.text, "\n\n\uFF08\u672C\u56DE\u5408\u662F\u5199\u6587\u6863\uFF0C\u4E0D\u662F\u751F\u6210\u539F\u578B\uFF1A\u5DF2\u5FFD\u7565 AI \u8BEF\u8F93\u51FA\u7684\u539F\u578B\u3002\u8BF7\u7528\u300C\u4E0B\u4E00\u6B65 \u2192 \u751F\u6210\u539F\u578B\u300D\u5E76\u586B\u5199\u7ED3\u6784\u5316\u8868\u5355\u3002\uFF09");
                                                        if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                            db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                        }
                                                    }
                                                    // 清掉「原型未保存」误导提示（本回合本就不该写原型）
                                                    text = text
                                                        .replace(/（原型未保存[：:][^）]*）/g, "")
                                                        .replace(/\n{3,}/g, "\n\n")
                                                        .trim();
                                                    if (isGeneratePrdTurn &&
                                                        !saved.some(function (s) { return s.type === "prd"; }) &&
                                                        !/<artifact\s+type=["']prd["']/i.test(text)) {
                                                        miss = "（未得到有效 PRD：AI 未按「生成 PRD」输出文档，请再点一次「根据需求分析生成 PRD」。不要跳去画原型。）";
                                                        if (!text.includes("未得到有效 PRD")) {
                                                            text = "".concat(text.trim(), "\n\n").concat(miss);
                                                        }
                                                        if (!(0, cloudDataBridge_js_1.getCloudBridge)()) {
                                                            db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                        }
                                                    }
                                                }
                                                // 收尾：仍挂着的步骤标完成（无产物时也结束清单）
                                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.settle({
                                                    saved: saved.length > 0,
                                                    saveDetail: saved.length
                                                        ? "\u5DF2\u4FDD\u5B58 ".concat(saved.map(function (s) { return s.type; }).join("、"))
                                                        : "本轮无文档落库",
                                                });
                                                if (delivery.ok) {
                                                    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, activityTitle, saved.length
                                                        ? "\u5DF2\u4FDD\u5B58 ".concat(saved.map(function (s) { return s.type; }).join("、"))
                                                        : message.slice(0, 40));
                                                }
                                                text = (0, chatExecutionMeta_js_1.writeChatExecutionMeta)(text, __assign(__assign(__assign(__assign(__assign({}, executionSource), (executionNative ? { nativeOutput: true, nativeEvents: executionNativeEvents } : {})), { savedDocs: saved.map(function (doc) { return doc.type; }).filter(function (type) { return type === 'requirements' || type === 'prd' || type === 'prototype'; }), elapsedMs: Math.max(0, Date.now() - executionStartedAt), tools: executionTools }), (executionReasoning ? { reasoning: executionReasoning } : {})), (executionMessages ? { messages: executionMessages } : {})));
                                                if (!(0, cloudDataBridge_js_1.getCloudBridge)())
                                                    db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(text, assistantId);
                                                cloudStore = (0, cloudDataBridge_js_1.getCloudBridge)();
                                                if (!cloudStore) return [3 /*break*/, 28];
                                                _3.label = 24;
                                            case 24:
                                                _3.trys.push([24, 27, , 28]);
                                                return [4 /*yield*/, (0, cloudDataBridge_js_1.flushCloudDocumentPuts)(cloudStore)];
                                            case 25:
                                                _3.sent();
                                                return [4 /*yield*/, (0, cloudDataBridge_js_1.appendCloudChatMessages)(cloudStore, req.params.projectId, [
                                                        { role: "user", content: storeMessage },
                                                        { role: "assistant", content: text },
                                                    ])];
                                            case 26:
                                                _3.sent();
                                                return [3 /*break*/, 28];
                                            case 27:
                                                err_5 = _3.sent();
                                                msg = err_5 instanceof Error ? err_5.message : String(err_5);
                                                throw new Error("\u4E91\u7AEF\u56DE\u5199\u5931\u8D25\uFF1A".concat(msg));
                                            case 28:
                                                if (delivery.ok) {
                                                    (0, chatRuns_js_1.updateChatRun)(runId, {
                                                        status: "succeeded",
                                                        deliveryStatus: "delivered",
                                                        failureCode: "",
                                                        failureMessage: "",
                                                        resumable: false,
                                                    });
                                                }
                                                send(__assign(__assign({ type: "assistant_message" }, executionSource), { runId: runId, id: assistantId, content: text, createdAt: at, saved: saved }));
                                                send({ type: "end", mode: mode });
                                                pendingAssistantMessageId = null;
                                                return [2 /*return*/];
                                        }
                                    });
                                }); };
                                if (inferredIntent)
                                    attachScopeDirectoryHint();
                                if (!(((_15 = req.body) === null || _15 === void 0 ? void 0 : _15.completeClarification) === true && (0, reqClarifyForm_js_1.isReqClarifyFormAnswers)(message))) return [3 /*break*/, 19];
                                allAnswers = (0, reqClarifyForm_js_1.collectReqClarifyAnswerMessages)(history, message);
                                checklist = (0, reqClarifyForm_js_1.appendAiQuestionChecklist)("", allAnswers) || "## AI 问题清单\n\n本次需求澄清已结束，暂无已回答的问题。";
                                completeMessage = [
                                    "已按你的选择结束需求澄清，并汇总已回答内容。未回答的问题不视为已确认。",
                                    "<ai-question-checklist>\n".concat(checklist, "\n</ai-question-checklist>"),
                                ].join("\n\n");
                                send({ type: "delta", text: completeMessage });
                                return [4 /*yield*/, finishAssistant(completeMessage, ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || "demo"), "需求澄清完成", { expectedDeliveries: [] })];
                            case 18:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 19:
                                if (!(interactionMode === "question" &&
                                    (!commandMessage || (0, reqClarifyForm_js_1.isReqClarifyFormAnswers)(message)))) return [3 /*break*/, 30];
                                if (!!chatAgent) return [3 /*break*/, 21];
                                failure = "无法生成针对性问题：当前没有可用的 AI Agent。请先启用 Hermes、DeepSeek、Codex 或 Cursor。";
                                send({ type: "status", phase: "error", message: failure });
                                send({ type: "delta", text: failure });
                                return [4 /*yield*/, finishAssistant(failure, "demo", "AI 提问失败", {
                                        expectedDeliveries: [],
                                    })];
                            case 20:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 21:
                                recentConversation = executionHistory
                                    .slice(-12)
                                    .map(function (item) { return "".concat(item.role === "user" ? "用户" : "AI", "\uFF1A").concat(item.content); })
                                    .join("\n\n");
                                documentContext = [
                                    "\u3010\u5F53\u524D\u9700\u6C42\u5206\u6790\u3011\n".concat(String((reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content) || "暂无").slice(0, 18000)),
                                    "\u3010\u5F53\u524D PRD\u3011\n".concat(String((prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "暂无").slice(0, 18000)),
                                    "\u3010\u5F53\u524D\u539F\u578B\u6E90\u7801\u3011\n".concat(String((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "暂无").slice(0, 24000)),
                                ].join("\n\n");
                                allAnswers = (0, reqClarifyForm_js_1.collectReqClarifyAnswerMessages)(history, message);
                                _19.label = 22;
                            case 22:
                                _19.trys.push([22, 27, , 29]);
                                return [4 /*yield*/, generateDynamicGrillMeForm({
                                        agent: chatAgent.agent,
                                        brief: "\u3010\u672C\u8F6E\u63D0\u95EE\u4E3B\u9898\u3011\n".concat(message, "\n\n\u3010\u6700\u8FD1\u5BF9\u8BDD\u3011\n").concat(recentConversation, "\n\n").concat(documentContext),
                                        discoveryAnswers: "用户已手动开启提问模式。请阅读当前对话和三类正式文档，提出能推进当前需求的针对性问题。",
                                        interviewAnswers: allAnswers || undefined,
                                        allowComplete: !mobilePolicy.continuousQuestions && (0, reqClarifyForm_js_1.isReqClarifyFormAnswers)(message),
                                        continuous: mobilePolicy.continuousQuestions,
                                        userId: req.user.id,
                                        signal: clientAbort.signal,
                                        send: send,
                                    })];
                            case 23:
                                generated = _19.sent();
                                if (!generated.complete) return [3 /*break*/, 25];
                                checklist = (0, reqClarifyForm_js_1.appendAiQuestionChecklist)("", allAnswers);
                                completeMessage = [
                                    "本轮提问已完成，未发现需要继续确认的关键问题。",
                                    "<ai-question-checklist>\n".concat(checklist, "\n</ai-question-checklist>"),
                                ].join("\n\n");
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "系统工具已确认信息充分，正在汇总 AI 问题清单",
                                });
                                send({ type: "delta", text: completeMessage });
                                return [4 /*yield*/, finishAssistant(completeMessage, chatAgent.agent, "AI 提问完成", { expectedDeliveries: [] })];
                            case 24:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 25:
                                questionMessage = generated.message
                                    .replace('"title": "AI 需求访谈"', '"title": "AI 提问"')
                                    .replace('"description": "以下问题由 AI 根据当前 Brief 和此前回答动态生成。请全部回答；提交后 AI 会继续判断是否需要下一轮，信息充分后再生成需求分析。"', mobilePolicy.continuousQuestions ? '"description": "回答后继续探讨，你可以随时补充或切换话题。"' : '"description": "以下问题由 AI 根据当前对话、需求分析、PRD 和原型动态生成。回答后可继续提问，或使用上方按钮生成文档与原型。"');
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "\u7CFB\u7EDF\u5DE5\u5177\u5DF2\u751F\u6210 ".concat(generated.questionCount, " \u4E2A\u9488\u5BF9\u6027\u95EE\u9898"),
                                });
                                send({ type: "delta", text: questionMessage });
                                return [4 /*yield*/, finishAssistant(questionMessage, chatAgent.agent, "AI 提问", { expectedDeliveries: [] })];
                            case 26:
                                _19.sent();
                                return [3 /*break*/, 29];
                            case 27:
                                error_4 = _19.sent();
                                failure = "AI \u63D0\u95EE\u5931\u8D25\uFF1A".concat(error_4 instanceof Error ? error_4.message : String(error_4), "\u3002\u8BF7\u91CD\u8BD5\u672C\u8F6E\u3002");
                                send({ type: "status", phase: "error", message: failure });
                                send({ type: "delta", text: failure });
                                return [4 /*yield*/, finishAssistant(failure, chatAgent.agent, "AI 提问失败", { expectedDeliveries: [] })];
                            case 28:
                                _19.sent();
                                return [3 /*break*/, 29];
                            case 29:
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 30:
                                if (!(!scopedPlan &&
                                    freeIntent === "modify" &&
                                    projectScopeTitles.length === 0 &&
                                    (0, changeScopeForm_js_3.hasDesignTriad)({
                                        requirements: reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content,
                                        prd: prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content,
                                        prototype: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content,
                                    }))) return [3 /*break*/, 32];
                                structureError = "影响范围结构不完整：未找到已固化的 scope_bindings。请先在联动设置中完成唯一绑定后再修改。";
                                send({ type: "status", phase: "error", message: structureError });
                                send({ type: "delta", text: structureError });
                                return [4 /*yield*/, finishAssistant(structureError, ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || "demo"), "影响范围结构不完整")];
                            case 31:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 32:
                                if (!(0, chatTurnPolicy_js_1.shouldStartRequirementsInterview)(message)) return [3 /*break*/, 40];
                                if (!!chatAgent) return [3 /*break*/, 34];
                                failure = "无法动态生成访谈问题：当前没有可用的 AI Agent。请先在 Agent 配置中启用 Hermes、DeepSeek、Codex 或 Cursor 后重试。";
                                send({ type: "status", phase: "error", message: failure });
                                send({ type: "delta", text: failure });
                                return [4 /*yield*/, finishAssistant(failure, "demo", "AI 需求访谈生成失败")];
                            case 33:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 34:
                                _19.trys.push([34, 37, , 39]);
                                return [4 /*yield*/, generateDynamicGrillMeForm({
                                        agent: chatAgent.agent,
                                        brief: (0, grillMeForm_js_1.extractOriginalBriefForGrill)(executionHistory, message),
                                        discoveryAnswers: message,
                                        userId: req.user.id,
                                        signal: clientAbort.signal,
                                        send: send,
                                    })];
                            case 35:
                                generated = _19.sent();
                                if (generated.complete) {
                                    throw new Error("首次访谈未生成问题");
                                }
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "".concat(generated.skillLabel, " \u5DF2\u751F\u6210 ").concat(generated.questionCount, " \u4E2A\u9488\u5BF9\u6027\u95EE\u9898"),
                                });
                                send({ type: "delta", text: generated.message });
                                return [4 /*yield*/, finishAssistant(generated.message, chatAgent.agent, "AI 需求访谈")];
                            case 36:
                                _19.sent();
                                return [3 /*break*/, 39];
                            case 37:
                                error_5 = _19.sent();
                                failure = "\u52A8\u6001\u8BBF\u8C08\u95EE\u9898\u751F\u6210\u5931\u8D25\uFF1A".concat(error_5 instanceof Error ? error_5.message : String(error_5), "\u3002\u8BF7\u91CD\u8BD5\u672C\u8F6E\u3002");
                                send({ type: "status", phase: "error", message: failure });
                                send({ type: "delta", text: failure });
                                return [4 /*yield*/, finishAssistant(failure, chatAgent.agent, "AI 需求访谈生成失败")];
                            case 38:
                                _19.sent();
                                return [3 /*break*/, 39];
                            case 39:
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 40:
                                if (!(0, reqClarifyForm_js_1.isReqClarifyFormAnswers)(message)) return [3 /*break*/, 50];
                                allAnswers = (0, reqClarifyForm_js_1.collectReqClarifyAnswerMessages)(history, message);
                                originalBrief = (0, grillMeForm_js_1.extractOriginalBriefForGrill)(executionHistory, message);
                                discoveryAnswers = ((_16 = __spreadArray([], history, true).reverse()
                                    .find(function (item) {
                                    return item.role === "user" &&
                                        /^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(item.content);
                                })) === null || _16 === void 0 ? void 0 : _16.content) || "未找到 discovery 选择，按需求分析流程处理。";
                                if (!!chatAgent) return [3 /*break*/, 42];
                                failure = "无法继续 AI 需求访谈：当前没有可用的 AI Agent。请先在 Agent 配置中启用 Hermes、DeepSeek、Codex 或 Cursor 后重试。";
                                send({ type: "status", phase: "error", message: failure });
                                send({ type: "delta", text: failure });
                                return [4 /*yield*/, finishAssistant(failure, "demo", "AI 需求访谈生成失败")];
                            case 41:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 42:
                                _19.trys.push([42, 48, , 50]);
                                return [4 /*yield*/, generateDynamicGrillMeForm({
                                        agent: chatAgent.agent,
                                        brief: originalBrief,
                                        discoveryAnswers: discoveryAnswers,
                                        interviewAnswers: allAnswers,
                                        allowComplete: true,
                                        userId: req.user.id,
                                        signal: clientAbort.signal,
                                        send: send,
                                    })];
                            case 43:
                                decision = _19.sent();
                                if (!!decision.complete) return [3 /*break*/, 45];
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "".concat(decision.skillLabel, " \u53D1\u73B0\u4ECD\u6709\u5173\u952E\u7F3A\u53E3\uFF0C\u7EE7\u7EED\u8FFD\u95EE ").concat(decision.questionCount, " \u4E2A\u95EE\u9898"),
                                });
                                send({ type: "delta", text: decision.message });
                                return [4 /*yield*/, finishAssistant(decision.message, chatAgent.agent, "AI 需求访谈", { expectedDeliveries: [] })];
                            case 44:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 45:
                                if (!(0, chatTurnPolicy_js_1.isClarifyPipeline)(discoveryAnswers)) return [3 /*break*/, 47];
                                checklist = (0, reqClarifyForm_js_1.appendAiQuestionChecklist)("", allAnswers);
                                completeMessage = [
                                    "需求澄清已完成。你可以先查看 AI 问题清单，确认后再生成需求分析。",
                                    "<ai-question-checklist>\n".concat(checklist, "\n</ai-question-checklist>"),
                                ].join("\n\n");
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "".concat(decision.skillLabel, " \u5DF2\u786E\u8BA4\u4FE1\u606F\u5145\u5206\uFF0C\u6B63\u5728\u6C47\u603B AI \u95EE\u9898\u6E05\u5355"),
                                });
                                send({ type: "delta", text: completeMessage });
                                return [4 /*yield*/, finishAssistant(completeMessage, chatAgent.agent, "需求澄清完成", { expectedDeliveries: [] })];
                            case 46:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 47:
                                requirementsInterviewAnswerSource = allAnswers;
                                agentMessage = "".concat(message, "\n\n\u3010\u539F\u59CB Brief\u3011\n").concat(originalBrief, "\n\n\u3010grill-me \u5DF2\u786E\u8BA4\u7684\u4FE1\u606F\uFF1A\u5168\u90E8\u8BBF\u8C08\u95EE\u7B54\u3011\n").concat(allAnswers);
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: "".concat(decision.skillLabel, " \u5DF2\u786E\u8BA4\u4FE1\u606F\u5145\u5206\uFF0C\u6B63\u5728\u8C03\u7528\u9700\u6C42\u5206\u6790 Skill\u2026"),
                                });
                                return [3 /*break*/, 50];
                            case 48:
                                error_6 = _19.sent();
                                failure = "AI \u9700\u6C42\u8BBF\u8C08\u5224\u65AD\u5931\u8D25\uFF1A".concat(error_6 instanceof Error ? error_6.message : String(error_6), "\u3002\u8BF7\u91CD\u8BD5\u672C\u8F6E\u3002");
                                send({ type: "status", phase: "error", message: failure });
                                send({ type: "delta", text: failure });
                                return [4 /*yield*/, finishAssistant(failure, chatAgent.agent, "AI 需求访谈判断失败")];
                            case 49:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 50:
                                if (!(fromFreeChat && naturalDirectoryOnly && requestedScopeAdditions.length)) return [3 /*break*/, 52];
                                send({ type: 'status', phase: 'thinking', message: '正在登记影响范围并绑定已有页面…' });
                                return [4 /*yield*/, finishAssistant('已按本轮要求处理目录绑定。', ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || 'demo'), '新增影响范围并绑定页面', { expectedDeliveries: [] })];
                            case 51:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 52:
                                if (!(interactionMode !== "chat" &&
                                    interactionMode !== "modify" &&
                                    (forceFlowDiscoveryForm ||
                                        forceFirstTurnForm ||
                                        (0, chatTurnPolicy_js_1.shouldOfferDiscoveryForm)({
                                            message: message,
                                            history: history,
                                            requirements: reqDoc === null || reqDoc === void 0 ? void 0 : reqDoc.content,
                                            prd: prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content,
                                            prototype: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content,
                                            scopeTitleCount: projectScopeTitles.length,
                                            intent: freeIntent !== null && freeIntent !== void 0 ? freeIntent : undefined,
                                        })))) return [3 /*break*/, 54];
                                formMsg = (0, chatTurnPolicy_js_1.buildDiscoveryFormMessage)();
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "识别为新需求，请先确认生成模式…",
                                });
                                send({ type: "delta", text: formMsg });
                                return [4 /*yield*/, finishAssistant(formMsg, ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || "demo"), "快速确认")];
                            case 53:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 54:
                                if (!offerChangeScopeForm) return [3 /*break*/, 58];
                                allScopeTitles = (0, changeScopeForm_js_3.collectChangeScopeTitles)({
                                    requirements: docsCtx.requirements,
                                    prd: docsCtx.prd,
                                    projectScopeTitles: projectScopeTitles,
                                });
                                scopeTitles = (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId)
                                    ? allScopeTitles.filter(function (title) { return title === (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeTitle); })
                                    : allScopeTitles;
                                emptyAction = (0, changeScopeForm_js_3.emptyChangeScopeAction)({ scopeTitles: scopeTitles, requirements: docsCtx.requirements, prd: docsCtx.prd, prototype: docsCtx.prototype });
                                if (!(emptyAction && (chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId))) return [3 /*break*/, 56];
                                reply = emptyAction === 'create'
                                    ? '当前需求还没有可修改的影响范围，请先确认生成方式。\n\n' + (0, chatTurnPolicy_js_1.buildDiscoveryFormMessage)()
                                    : '当前需求已有文档，但影响范围目录为空或尚未建立绑定，暂时无法确定可修改的页面。请先在左侧目录中补建或恢复影响范围，再重新发送修改要求。已有文档保持不变。';
                                send({ type: 'status', phase: 'streaming', message: emptyAction === 'create' ? '新需求：请确认生成方式' : '缺少影响范围目录，未执行修改' });
                                send({ type: 'delta', text: reply });
                                return [4 /*yield*/, finishAssistant(reply, ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || 'demo'), emptyAction === 'create' ? '快速确认' : '影响范围待完善', { expectedDeliveries: [] })];
                            case 55:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 56:
                                formMsg = (0, changeScopeForm_js_3.buildChangeScopeFormMessage)({
                                    userMessage: message,
                                    scopeTitles: scopeTitles,
                                    projectWide: !(chatThread === null || chatThread === void 0 ? void 0 : chatThread.scopeId),
                                    prototypeHtml: docsCtx.prototype,
                                    scopeBindings: bindings,
                                    currentScopeTitle: (runBoundScope === null || runBoundScope === void 0 ? void 0 : runBoundScope.scopeTitle) || effectiveFocusScopeTitle || null,
                                    guessedScopes: (0, changeScopeForm_js_3.guessScopesFromMessage)(message, scopeTitles),
                                    guessedTarget: (0, changeScopeForm_js_3.guessChangeTarget)(message),
                                });
                                send({
                                    type: "status",
                                    phase: "streaming",
                                    message: "修改模式：请确认影响范围与改动方式…",
                                });
                                send({ type: "delta", text: formMsg });
                                return [4 /*yield*/, finishAssistant(formMsg, ((chatAgent === null || chatAgent === void 0 ? void 0 : chatAgent.agent) || "demo"), "确认修改范围")];
                            case 57:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 58:
                                if (!(!chatAgent && isPatch)) return [3 /*break*/, 63];
                                patchPlan = (0, agentLogicSteps_js_1.buildChatLogicPlan)({
                                    message: agentMessage,
                                    isPatch: true,
                                    skillKind: "prototype",
                                    changeTarget: ((_17 = (0, demo_js_1.parsePatchPrototypeMessage)(message)) === null || _17 === void 0 ? void 0 : _17.changeTarget) || null,
                                });
                                logicTracker = (0, agentLogicSteps_js_1.createLogicTracker)(send, patchPlan.steps, {
                                    title: patchPlan.title, profile: "chat:demo:patch", timingStore: new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()),
                                });
                                logicTracker.start("parse");
                                logicTracker.done("parse");
                                logicTracker.start('mode', '已确定点选范围');
                                logicTracker.done('mode');
                                logicTracker.start("ai", "演示模式改写中…");
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: "演示模式：正在局部修改原型…",
                                });
                                _19.label = 59;
                            case 59:
                                _19.trys.push([59, 61, , 62]);
                                full_2 = (0, demo_js_1.demoPatchPrototype)((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "", message, (prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "");
                                send({ type: "delta", text: full_2 });
                                logicTracker.done("ai");
                                return [4 /*yield*/, finishAssistant(full_2, "demo", "演示 · 局部改原型")];
                            case 60:
                                _19.sent();
                                return [3 /*break*/, 62];
                            case 61:
                                err_3 = _19.sent();
                                logicTracker.failRunning(err_3 instanceof Error ? err_3.message : String(err_3));
                                send({
                                    type: "error",
                                    message: err_3 instanceof Error ? err_3.message : String(err_3),
                                });
                                send({ type: "end", mode: "demo" });
                                return [3 /*break*/, 62];
                            case 62:
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 63:
                                active = chatAgent;
                                genModeSelected = (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.generationMode) ||
                                    (0, prototypeGenerationMode_js_1.parseGenerationModeFromText)(agentMessage) ||
                                    prototypeGenerationMode_js_1.DEFAULT_PROTOTYPE_GENERATION_MODE;
                                logicPlan = (0, agentLogicSteps_js_1.buildChatLogicPlan)({
                                    message: agentMessage,
                                    isPatch: isPatch,
                                    skillKind: skillKind,
                                    generationMode: genModeSelected,
                                    changeTarget: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.changeTarget) || null,
                                    hasImages: chatImagePaths.length > 0,
                                });
                                if (!pureChatMode && (skillKind === 'requirements' || skillKind === 'prd' || skillKind === 'prototype')) {
                                    send({ type: 'document_task', docType: skillKind });
                                }
                                logicTracker = (0, agentLogicSteps_js_1.createLogicTracker)(send, logicPlan.steps, {
                                    title: logicPlan.title, profile: "chat:".concat(active, ":").concat(skillKind, ":").concat(genModeSelected), timingStore: new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()),
                                });
                                planStepIds = new Set(logicPlan.steps.map(function (s) { return s.id; }));
                                // 修改路径：查项目情况（原型及文档数据）
                                if (planStepIds.has("digest")) {
                                    send({
                                        type: "status",
                                        phase: "thinking",
                                        message: "正在查项目情况（原型及文档数据）…",
                                    });
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("digest", "查项目情况（原型及文档数据）…");
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("digest");
                                }
                                if (planStepIds.has("scope")) {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("scope", "确认修改范围…");
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("scope");
                                }
                                if (planStepIds.has("parse")) {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("parse", "解析点选区域…");
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("parse");
                                }
                                chatHasImages = chatImagePaths.length > 0;
                                if (!chatHasImages) {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.skip("ocr");
                                }
                                else {
                                    // 识图与生成同一次 Agent 调用，完成前不要标 done（否则步骤提前绿完像卡住）
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("ocr", "\u5DF2\u9644\u5E26 ".concat(chatImagePaths.length, " \u5F20\u53C2\u8003\u56FE\uFF0C\u6A21\u578B\u6B63\u5728\u7ED3\u5408\u53C2\u8003\u56FE\u5904\u7406\u672C\u8F6E\u4FEE\u6539\u2026"));
                                }
                                if (planStepIds.has("mode")) {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("mode", "\u751F\u6210\u6A21\u5F0F\uFF1A".concat(genModeSelected));
                                }
                                effectiveGenMode = genModeSelected;
                                if (genModeSelected === "library" &&
                                    ((_18 = req.user) === null || _18 === void 0 ? void 0 : _18.id) &&
                                    (skillKind === "prototype" ||
                                        isPatch ||
                                        Boolean(scopedPlan))) {
                                    resolved = (0, prototypeGenerationMode_js_1.resolveGenerationModeForPrompt)({
                                        userId: req.user.id,
                                        mode: "library",
                                        matchTexts: [
                                            agentMessage,
                                            docsCtx.requirements || "",
                                            docsCtx.prd || "",
                                        ],
                                    });
                                    effectiveGenMode = resolved.effectiveMode;
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("library", resolved.note ||
                                        (resolved.effectiveMode === "library"
                                            ? "已匹配原型库条目"
                                            : "未匹配，已降级系统组件"));
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("mode", resolved.note ||
                                        (resolved.effectiveMode === "library"
                                            ? "原型库"
                                            : "已降级为系统组件"));
                                }
                                else {
                                    if (planStepIds.has("mode"))
                                        logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("mode");
                                    if (planStepIds.has("library") && genModeSelected !== "library") {
                                        logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.skip("library", "本轮未使用原型库模式");
                                    }
                                }
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: logicPlan.title === "对话"
                                        ? "".concat(active.label, " \u6B63\u5728\u56DE\u590D\u2026")
                                        : "".concat(active.label, " \u6B63\u5728\u601D\u8003\u2026"),
                                });
                                if (isPatch) {
                                    send({
                                        type: "status",
                                        phase: "thinking",
                                        message: "正在按选中区域改写并合并进现有原型（点选外不动）；若属内容变更会同步对应 PRD…",
                                    });
                                }
                                if (scopedPlan) {
                                    send({
                                        type: "status",
                                        phase: "thinking",
                                        message: "\u6309\u786E\u8BA4\u8303\u56F4\u6539\u52A8\uFF1A".concat(scopedPlan.scopes.join("、"), "\uFF08").concat(scopedPlan.changeTarget === "prototype_only"
                                            ? "只改原型"
                                            : scopedPlan.changeTarget === "prd_only"
                                                ? "只改 PRD"
                                                : "原型与 PRD", "\uFF09\u2026"),
                                    });
                                }
                                if (chatImagePaths.length) {
                                    send({
                                        type: "status",
                                        phase: "ocr",
                                        message: "".concat(active.label, " \u6B63\u5728\u67E5\u770B\u53C2\u8003\u56FE\u5E76\u5904\u7406\u672C\u8F6E\u4FEE\u6539\uFF08\u5DF2\u9644\u5E26 ").concat(chatImagePaths.length, " \u5F20\uFF09\u2026"),
                                    });
                                }
                                // 进入 AI 主步骤（组件模式时 map 即长时间等待点）
                                if (effectiveGenMode === "free" || isPatch || skillKind !== "prototype") {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("ai", "\u4EFB\u52A1\u5DF2\u63D0\u4EA4\uFF0C\u7B49\u5F85 ".concat(active.label, " \u8FD4\u56DE\u2026"));
                                }
                                else {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("map", "".concat(active.label, " \u6B63\u5728\u5C06\u9700\u6C42\u8F6C\u5316\u4E3A\u7CFB\u7EDF\u7EC4\u4EF6\u2026"));
                                }
                                full = "";
                                nextSessionId = active.agent === "hermes" && !chatHasImages && !executionScopeDiffersFromThread
                                    ? getHermesSession(req.params.projectId, threadId)
                                    : null;
                                visionFailedAfterRetries = false;
                                onStreamStart = function () {
                                    if (!logicTracker)
                                        return;
                                    var mapRunning = logicTracker.steps.some(function (s) { return s.id === "map" && s.status === "running"; });
                                    logicTracker.start(mapRunning ? "map" : "ai", "AI 开始输出…");
                                };
                                prototypeWorkspaceFailureReason = "";
                                prototypePreviewRetryable = true;
                                prototypeWorkspaceValidated = false;
                                prototypeWorkspaceDeliveryEnabled = Boolean(prototypeSourceWorkspace);
                                hydratePrototypeFromWorkspace = function (reply) { return __awaiter(void 0, void 0, void 0, function () {
                                    var candidate, error_9, withoutTransportHtml, prdCandidate, prdArtifact;
                                    return __generator(this, function (_a) {
                                        switch (_a.label) {
                                            case 0:
                                                if (!prototypeSourceWorkspace || !prototypeWorkspaceDeliveryEnabled) {
                                                    return [2 /*return*/, reply];
                                                }
                                                candidate = (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspace)(prototypeSourceWorkspace);
                                                if (!candidate.ok) {
                                                    prototypeWorkspaceValidated = false;
                                                    // 每次文件重写后都必须保留最新验收结果。旧的 `||=` 会把首次失败
                                                    // 永久锁住，导致后续 CSS 修复即使改变了源码，状态机仍按旧原因分支。
                                                    prototypeWorkspaceFailureReason = (0, ocrGate_js_1.isExplicitImageRecognitionFailure)(reply)
                                                        ? "参考图片未能读取或识别，请确认附件可用后重试"
                                                        : candidate.reason;
                                                    recordPrototypeDiagnostic("source_validation", prototypeWorkspaceFailureReason);
                                                    return [2 /*return*/, (0, documents_js_1.stripArtifactBlocksByType)(reply, ["prototype"]).text];
                                                }
                                                _a.label = 1;
                                            case 1:
                                                _a.trys.push([1, 4, , 5]);
                                                validateRequestedDirectory(candidate.html);
                                                if (!!mobileDirectEdit) return [3 /*break*/, 3];
                                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(candidate.html, { preserveSource: (prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled, generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: "scope", editPlan: prototypeEditPlan, styleIntent: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent, styleBaseHtml: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content, scopes: prototypeSourceWorkspace.allowedScopes, surfaceIds: prototypeSourceWorkspace.allowedSurfaceIds, confirmedPagePlan: prototypeSourceWorkspace.confirmedPagePlan, signal: clientAbort.signal })];
                                            case 2:
                                                _a.sent();
                                                _a.label = 3;
                                            case 3: return [3 /*break*/, 5];
                                            case 4:
                                                error_9 = _a.sent();
                                                if (error_9 && typeof error_9 === "object" && "retryable" in error_9 && error_9.retryable === false)
                                                    prototypePreviewRetryable = false;
                                                prototypeWorkspaceValidated = false;
                                                prototypeWorkspaceFailureReason = error_9 instanceof Error ? error_9.message : String(error_9);
                                                recordPrototypeDiagnostic("preview_validation", prototypeWorkspaceFailureReason);
                                                return [2 /*return*/, (0, documents_js_1.stripArtifactBlocksByType)(reply, ['prototype']).text];
                                            case 5:
                                                prototypeWorkspaceValidated = true;
                                                prototypeWorkspaceFailureReason = "";
                                                withoutTransportHtml = (0, documents_js_1.stripArtifactBlocksByType)(reply, [
                                                    "prototype",
                                                ]).text.trim();
                                                prdCandidate = (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspacePrd)(prototypeSourceWorkspace);
                                                prdArtifact = prototypeSourceWorkspace.requirePrdUpdate && prdCandidate.ok
                                                    ? "\n\n<artifact type=\"prd\">\n".concat(prdCandidate.content, "\n</artifact>")
                                                    : "";
                                                return [2 /*return*/, "".concat(withoutTransportHtml, "\n\n<artifact type=\"prototype\">\n").concat(candidate.html, "\n</artifact>").concat(prdArtifact).trim()];
                                        }
                                    });
                                }); };
                                workspaceStreamOptions = prototypeSourceWorkspace
                                    ? {
                                        sourceWorkspace: prototypeSourceWorkspace,
                                        suppressAssistantDeltas: true,
                                        // 截图任务通常先分段写 DOM、最后再写 CSS。文件监控若在中间态
                                        // 首次“可编译”时就 SIGTERM Agent，会稳定留下只有 class 的裸 HTML。
                                        // 因此视觉任务必须等待 Agent 正常结束，再执行完整源码验收；普通
                                        // 文本修改仍保留稳定文件提前完成机制以缩短等待时间。
                                        sourceWorkspaceCompletionProbe: prototypeSourceWorkspace.completeFileDelivery || chatImagePaths.length
                                            ? null
                                            : function () {
                                                return (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspace)(prototypeSourceWorkspace).ok &&
                                                    (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspacePrd)(prototypeSourceWorkspace).ok;
                                            },
                                    }
                                    : {};
                                imageRepairAttempts = 0;
                                canRepairImage = function () { return !mobileDirectEdit && (!chatHasImages || imageRepairAttempts < 1); };
                                _19.label = 64;
                            case 64:
                                _19.trys.push([64, 97, 102, 103]);
                                if (!chatHasImages) return [3 /*break*/, 70];
                                visionStartedAt = Date.now();
                                _19.label = 65;
                            case 65:
                                _19.trys.push([65, 67, 68, 69]);
                                return [4 /*yield*/, streamAgentChat(__assign({ mobileDirect: mobileDirectEdit, userId: req.user.id, browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId), agent: active.agent, reasoningMode: selectedReasoningMode, message: agentMessage, history: executionHistory, freeChat: freeChatContext, docs: docsCtx, skill: skill, hermesSessionId: null, extras: promptExtras, lightChat: freeIntent === "other", imagePaths: chatImagePaths, signal: clientAbort.signal, send: send, onStreamStart: onStreamStart }, workspaceStreamOptions))];
                            case 66:
                                result = _19.sent();
                                full = result.full;
                                visionFailedAfterRetries = (0, ocrGate_js_1.isExplicitImageRecognitionFailure)(full);
                                return [3 /*break*/, 69];
                            case 67:
                                visionErr_1 = _19.sent();
                                if (visionErr_1 instanceof executionImpactPlan_js_1.ExecutionClarificationError)
                                    throw visionErr_1;
                                if (isAbortLikeError(visionErr_1, clientAbort.signal))
                                    throw asAbortError(visionErr_1);
                                visionFailedAfterRetries = true;
                                throw new Error("".concat(active.label, " \u622A\u56FE\u4EFB\u52A1\u6267\u884C\u5931\u8D25\uFF08\u672A\u5207\u6362 Agent\uFF09\uFF1A").concat(visionErr_1 instanceof Error ? visionErr_1.message : String(visionErr_1)));
                            case 68:
                                console.log("[chat-vision] run=".concat(runId, " agent=").concat(active.agent, " elapsedMs=").concat(Date.now() - visionStartedAt, " failed=").concat(visionFailedAfterRetries));
                                return [7 /*endfinally*/];
                            case 69: return [3 /*break*/, 76];
                            case 70:
                                _19.trys.push([70, 72, , 76]);
                                return [4 /*yield*/, streamAgentChat(__assign({ mobileDirect: mobileDirectEdit, userId: req.user.id, browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId), agent: active.agent, reasoningMode: selectedReasoningMode, message: agentMessage, history: executionHistory, freeChat: freeChatContext, docs: docsCtx, skill: skill, hermesSessionId: nextSessionId, extras: promptExtras, lightChat: freeIntent === "other", imagePaths: chatImagePaths, signal: clientAbort.signal, send: send, onStreamStart: onStreamStart }, workspaceStreamOptions))];
                            case 71:
                                result = _19.sent();
                                full = result.full;
                                visionFailedAfterRetries = (0, ocrGate_js_1.isExplicitImageRecognitionFailure)(full);
                                if (result.sessionId)
                                    nextSessionId = result.sessionId;
                                return [3 /*break*/, 76];
                            case 72:
                                firstErr_1 = _19.sent();
                                // 用户点停止后绝不能再发起第二次 Hermes（旧逻辑会「又发送一条」）
                                if (isAbortLikeError(firstErr_1, clientAbort.signal)) {
                                    throw asAbortError(firstErr_1);
                                }
                                if (!(!mobileDirectEdit && active.agent === "hermes" && nextSessionId && !prototypeSourceWorkspace && (0, chatRepairPolicy_js_1.isExpiredAgentSessionError)(firstErr_1))) return [3 /*break*/, 74];
                                if (clientAbort.signal.aborted)
                                    throw asAbortError();
                                setHermesSession(req.params.projectId, null, threadId);
                                nextSessionId = null;
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: "会话已过期，正在用完整上下文重试…",
                                });
                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("ai", "会话过期，正在重试…");
                                return [4 /*yield*/, streamAgentChat(__assign({ mobileDirect: mobileDirectEdit, userId: req.user.id, browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId), agent: "hermes", reasoningMode: selectedReasoningMode, message: agentMessage, history: executionHistory, freeChat: freeChatContext, docs: docsCtx, skill: skill, hermesSessionId: null, extras: promptExtras, lightChat: freeIntent === "other", imagePaths: chatImagePaths, signal: clientAbort.signal, send: send, onStreamStart: onStreamStart }, workspaceStreamOptions))];
                            case 73:
                                result = _19.sent();
                                full = result.full;
                                if (result.sessionId)
                                    nextSessionId = result.sessionId;
                                return [3 /*break*/, 75];
                            case 74: throw firstErr_1;
                            case 75: return [3 /*break*/, 76];
                            case 76:
                                if (!(prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled)) return [3 /*break*/, 78];
                                return [4 /*yield*/, hydratePrototypeFromWorkspace(full)];
                            case 77:
                                full = _19.sent();
                                if (!prototypeWorkspaceFailureReason) {
                                    send({
                                        type: "status",
                                        phase: "streaming",
                                        message: generatedPreviewSession.unavailable ? prototypePreviewAvailability_js_1.UNVERIFIED_PREVIEW_NOTICE : "源码与隔离预览完整性检查通过，正在准备原子提交；业务交互由智能体自检…",
                                    });
                                }
                                _19.label = 78;
                            case 78:
                                if (!(canRepairImage() &&
                                    prototypeSourceWorkspace &&
                                    prototypeWorkspaceDeliveryEnabled &&
                                    !prototypeWorkspaceValidated &&
                                    /截图页面包含\s*\d+\s*个需要检查的自定义 class.*有效 CSS|补充完整 <style>/i.test(prototypeWorkspaceFailureReason) &&
                                    !visionFailedAfterRetries &&
                                    !clientAbort.signal.aborted)) return [3 /*break*/, 81];
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: "".concat(active.label, " \u5DF2\u751F\u6210\u9875\u9762\u7ED3\u6784\uFF0C\u6B63\u5728\u81EA\u52A8\u8865\u9F50\u622A\u56FE\u89C6\u89C9\u6837\u5F0F\u2026"),
                                });
                                send({ type: "stream_reset", message: "正在补齐页面 CSS…" });
                                cssRepairMessage = "".concat(agentMessage, "\n\n\u3010\u622A\u56FE\u89C6\u89C9 CSS \u5B9A\u5411\u4FEE\u590D \u2014 \u5FC5\u987B\u6267\u884C\u3011\n\u4E0A\u4E00\u8F6E\u6E90\u7801\u9A8C\u6536\u7ED3\u679C\uFF1A").concat(prototypeWorkspaceFailureReason, "\n\n\u73B0\u5728\u53EA\u505A\u4EE5\u4E0B\u5DE5\u4F5C\uFF1A\n1. \u6253\u5F00\u5F53\u524D workspace \u7684 prototype.html\uFF0C\u5B9A\u4F4D\u6388\u6743\u9875\u9762 ").concat(prototypeSourceWorkspace.allowedSurfaceIds.join("、") || prototypeSourceWorkspace.allowedScopes.join("、"), "\u3002\n2. \u4FDD\u7559\u73B0\u6709 DOM\u3001\u4E1A\u52A1\u6587\u6848\u3001id\u3001data-scope \u4E0E\u4EA4\u4E92\uFF0C\u4E0D\u8981\u91CD\u65B0\u751F\u6210\u88F8 HTML\u3002\n3. \u5728\u8BE5 .screen \u6839\u8282\u70B9\u5185\u90E8\u5199\u5165 scope-local <style>\uFF0C\u9010\u4E2A\u4E3A\u8BE5\u9875\u9762\u6240\u6709\u81EA\u5B9A\u4E49 class \u8865\u9F50\u771F\u5B9E CSS\u3002\n4. \u5FC5\u987B\u6839\u636E\u53C2\u8003\u622A\u56FE\u8FD8\u539F\u5E03\u5C40\u3001\u5206\u680F\u3001\u5BBD\u9AD8\u3001\u95F4\u8DDD\u3001\u989C\u8272\u3001\u5B57\u4F53\u3001\u8FB9\u6846\u3001\u5361\u7247\u3001\u8868\u683C\u4E0E\u54CD\u5E94\u5F0F\u8868\u73B0\uFF1B\u7981\u6B62\u53EA\u5199 display:block \u6216\u7A7A\u89C4\u5219\u5E94\u4ED8\u6821\u9A8C\u3002\n5. \u5B8C\u6210\u524D\u91CD\u65B0\u8BFB\u53D6\u8BE5 .screen\uFF0C\u6838\u5BF9\u6BCF\u4E2A class \u90FD\u80FD\u5728\u5C40\u90E8 <style> \u6216\u5185\u8054 style \u4E2D\u627E\u5230\u5B9A\u4E49\uFF1B\u6CA1\u6709\u5168\u90E8\u8865\u9F50\u5C31\u7EE7\u7EED\u4FEE\u6539\uFF0C\u7981\u6B62\u7ED3\u675F\u3002\n6. \u53EA\u4FEE\u6539 prototype.html \u6587\u4EF6\uFF0C\u6700\u7EC8\u56DE\u590D\u53EA\u5199\u4E00\u53E5\u5B8C\u6210\u6458\u8981\uFF0C\u4E0D\u8981\u8F93\u51FA\u6E90\u7801\u3002");
                                if (chatHasImages)
                                    imageRepairAttempts += 1;
                                return [4 /*yield*/, streamAgentChat(__assign({ mobileDirect: mobileDirectEdit, userId: req.user.id, browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId), agent: active.agent, reasoningMode: selectedReasoningMode, message: cssRepairMessage, history: executionHistory, freeChat: freeChatContext, docs: docsCtx, skill: skill, hermesSessionId: null, extras: promptExtras, lightChat: false, imagePaths: chatImagePaths, signal: clientAbort.signal, send: send, onStreamStart: onStreamStart }, workspaceStreamOptions))];
                            case 79:
                                cssRepair = _19.sent();
                                if (cssRepair.full.trim())
                                    full = cssRepair.full;
                                return [4 /*yield*/, hydratePrototypeFromWorkspace(full)];
                            case 80:
                                full = _19.sent();
                                if (prototypeWorkspaceValidated) {
                                    send({
                                        type: "status",
                                        phase: "streaming",
                                        message: "截图视觉样式已补齐并通过源码验收，正在准备原子提交…",
                                    });
                                }
                                if (active.agent === "hermes" && cssRepair.sessionId) {
                                    nextSessionId = cssRepair.sessionId;
                                    setHermesSession(req.params.projectId, cssRepair.sessionId, threadId);
                                }
                                _19.label = 81;
                            case 81:
                                // 生成 PRD：漏标签但正文已是 PRD 时，按 DeepSeek 一样补标签，不要冲掉已写成的稿
                                if ((0, chatTurnPolicy_js_1.isGeneratePrdMessage)(agentMessage)) {
                                    full = (0, documents_js_1.ensureExpectedDocumentArtifacts)(full, ["prd"]);
                                }
                                if (!(canRepairImage() &&
                                    (0, chatTurnPolicy_js_1.isGeneratePrdMessage)(agentMessage) &&
                                    !visionFailedAfterRetries &&
                                    !/<artifact\s+type=["']prd["']/i.test(full) &&
                                    !(0, documents_js_1.looksLikePrdMarkdown)(full) &&
                                    !clientAbort.signal.aborted)) return [3 /*break*/, 83];
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: "未得到 PRD，正在按「只写 PRD」重试…",
                                });
                                send({ type: "stream_reset" });
                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.start("ai", "未得到 PRD，强制重试…");
                                if (active.agent === "hermes") {
                                    setHermesSession(req.params.projectId, null, threadId);
                                    nextSessionId = null;
                                }
                                retryMessage = "".concat(agentMessage, "\n\n\u3010\u7CFB\u7EDF\u7EA0\u9519 \u2014 \u5FC5\u987B\u9075\u5B88\u3011\n\u4E0A\u4E00\u8F6E\u4F60\u6CA1\u6709\u8F93\u51FA <artifact type=\"prd\">\uFF0C\u5374\u53BB\u5199\u539F\u578B\u6216\u58F0\u79F0 PRD \u5DF2\u9F50\u3002\n\u672C\u56DE\u5408\u53EA\u5141\u8BB8\u8F93\u51FA\u5B8C\u6574 Markdown PRD\uFF0C\u5305\u5728 <artifact type=\"prd\">...</artifact> \u4E2D\u3002\n\u7981\u6B62\uFF1Aprototype\u3001\u5B8C\u6574 HTML\u3001<!DOCTYPE\u3001question-form\u3002");
                                if (chatHasImages)
                                    imageRepairAttempts += 1;
                                return [4 /*yield*/, streamAgentChat({
                                        mobileDirect: mobileDirectEdit,
                                        userId: req.user.id,
                                        browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId),
                                        agent: active.agent,
                                        reasoningMode: selectedReasoningMode,
                                        message: retryMessage,
                                        history: executionHistory,
                                        freeChat: freeChatContext,
                                        docs: docsCtx,
                                        skill: skill,
                                        hermesSessionId: null,
                                        extras: promptExtras,
                                        lightChat: false,
                                        imagePaths: chatImagePaths,
                                        signal: clientAbort.signal,
                                        send: send,
                                        onStreamStart: onStreamStart,
                                        // PRD correction is an artifact task; never re-open the prototype file task.
                                    })];
                            case 82:
                                retry = _19.sent();
                                if (retry.full.trim())
                                    full = (0, chatRepairPolicy_js_1.mergeChatRepairDeliveries)(full, retry.full, ["prd"]);
                                if (retry.sessionId)
                                    nextSessionId = retry.sessionId;
                                _19.label = 83;
                            case 83:
                                if (active.agent === "hermes" && nextSessionId) {
                                    setHermesSession(req.params.projectId, nextSessionId, threadId);
                                }
                                expectedForRun = (0, chatDelivery_js_1.expectedChatDeliveries)({
                                    message: pureChatMode ? "" : message,
                                    isPatch: isPatch,
                                    scopedTarget: (scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.changeTarget) || null,
                                });
                                if (!pureChatMode) {
                                    full = (0, documents_js_1.ensureExpectedDocumentArtifacts)(full, expectedForRun);
                                }
                                presentTypes_1 = new Set((0, documents_js_1.parseArtifactBlocks)(full).map(function (b) { return b.type; }));
                                presentPrototypeOperations = parseRunOperations(full);
                                prototypeOperationsPreflightReason = "";
                                prototypeArtifactPreflightReason = "";
                                if (requiresPrototypeOperations) {
                                    presentTypes_1.delete("prototype");
                                    if (!presentPrototypeOperations) {
                                        prototypeOperationsPreflightReason = "未返回 prototype-operations";
                                    }
                                    else if (!presentPrototypeOperations.ok) {
                                        prototypeOperationsPreflightReason = presentPrototypeOperations.reason;
                                    }
                                    else {
                                        latestPrototype = (0, documents_js_1.getDocument)(req.params.projectId, "prototype");
                                        preflight = (0, prototypeOperations_js_1.applyPrototypeOperations)({
                                            currentHtml: (latestPrototype === null || latestPrototype === void 0 ? void 0 : latestPrototype.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                            envelope: presentPrototypeOperations.envelope,
                                            expectedBaseRevision: prototypeOperationBaseRevision,
                                            targets: prototypeOperationTargets,
                                        });
                                        if (!preflight.ok) {
                                            prototypeOperationsPreflightReason = preflight.reason;
                                        }
                                        else {
                                            navigationEdit = applyPrototypeNavigationForRun(preflight.html, presentPrototypeOperations.envelope);
                                            unifiedCandidate = prototypeValidationWorkspace
                                                ? (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(prototypeValidationWorkspace, navigationEdit.html, {
                                                    baseHtml: (latestPrototype === null || latestPrototype === void 0 ? void 0 : latestPrototype.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                })
                                                : { ok: true };
                                            prototypeOperationsPreflightReason = unifiedCandidate.ok
                                                ? ""
                                                : unifiedCandidate.reason;
                                        }
                                    }
                                    if (!prototypeOperationsPreflightReason)
                                        presentTypes_1.add("prototype");
                                }
                                // 首次生成/整页重绘不能只凭“出现过 prototype 标签”就算交付。
                                // Hermes 可能在思考文字中写出 `<artifact>...</artifact>` 示例，旧逻辑
                                // 会跳过自动纠错，直到最终落库才发现没有任何可预览 screen。
                                if (prototypeWorkspaceValidated) {
                                    // prototype.html 已由 Host 编译、隔离预览和范围验收；它不是聊天
                                    // artifact，不能再被旧的回复预检误判为缺少产物并触发第二轮生成。
                                    presentTypes_1.add("prototype");
                                }
                                if ((0, prototypeDeliveryPreflight_js_1.shouldRunPrototypeArtifactPreflight)({
                                    expectedPrototype: expectedForRun.includes("prototype"),
                                    requiresPrototypeOperations: requiresPrototypeOperations,
                                    sourceWorkspaceValidated: prototypeWorkspaceValidated,
                                })) {
                                    prototypeArtifactPreflightReason = (0, prototypeDeliveryPreflight_js_1.validatePrototypeArtifactDelivery)(full, {
                                        prd: docsCtx.prd || (prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "",
                                        allowedScopes: focusScopesEarly.length
                                            ? focusScopesEarly
                                            : undefined,
                                        validateCandidate: prototypeValidationWorkspace
                                            ? function (candidate) {
                                                var _a;
                                                return (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(prototypeValidationWorkspace, candidate, {
                                                    baseHtml: isDiscoveryPrototypeTurn ? "" : ((_a = (0, documents_js_1.getDocument)(req.params.projectId, "prototype")) === null || _a === void 0 ? void 0 : _a.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                    writePreview: false,
                                                });
                                            }
                                            : undefined,
                                    });
                                    if (prototypeArtifactPreflightReason) {
                                        presentTypes_1.delete("prototype");
                                    }
                                }
                                checkReplyPreview = function (reply) { return __awaiter(void 0, void 0, void 0, function () {
                                    var candidate, operations, applied, validated, error_10;
                                    var _a, _b, _c;
                                    return __generator(this, function (_d) {
                                        switch (_d.label) {
                                            case 0:
                                                _d.trys.push([0, 3, , 4]);
                                                candidate = ((_a = (0, documents_js_1.parseArtifactBlocks)(reply).find(function (block) { return block.type === 'prototype'; })) === null || _a === void 0 ? void 0 : _a.content) || '';
                                                operations = parseRunOperations(reply);
                                                if (requiresPrototypeOperations && (operations === null || operations === void 0 ? void 0 : operations.ok)) {
                                                    applied = (0, prototypeOperations_js_1.applyPrototypeOperations)({ currentHtml: ((_b = (0, documents_js_1.getDocument)(req.params.projectId, 'prototype')) === null || _b === void 0 ? void 0 : _b.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || '', envelope: operations.envelope, expectedBaseRevision: prototypeOperationBaseRevision, targets: prototypeOperationTargets });
                                                    if (!applied.ok)
                                                        return [2 /*return*/, applied.reason];
                                                    candidate = applyPrototypeNavigationForRun(applied.html, operations.envelope).html;
                                                }
                                                if (!candidate.trim())
                                                    return [2 /*return*/, ''];
                                                if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(candidate))
                                                    candidate = (0, compileComponentsPrototype_ts_1.compileComponentsPrototype)(candidate, { prd: docsCtx.prd || '', confirmedPagePlan: confirmedPagePlan }).html;
                                                if (prototypeValidationWorkspace) {
                                                    validated = (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(prototypeValidationWorkspace, candidate, { baseHtml: ((_c = (0, documents_js_1.getDocument)(req.params.projectId, 'prototype')) === null || _c === void 0 ? void 0 : _c.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || '', writePreview: false });
                                                    if (!validated.ok)
                                                        return [2 /*return*/, validated.reason];
                                                    candidate = validated.html;
                                                }
                                                validateRequestedDirectory(candidate);
                                                if (!!mobileDirectEdit) return [3 /*break*/, 2];
                                                return [4 /*yield*/, (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(candidate, { preserveSource: (prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) && prototypeWorkspaceDeliveryEnabled, generatedSession: generatedPreviewSession, onPerformance: recordPrototypePreviewTiming, validationMode: "scope", editPlan: prototypeEditPlan, styleIntent: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent, styleBaseHtml: protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content, scopes: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.allowedScopes, surfaceIds: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.allowedSurfaceIds, confirmedPagePlan: prototypeValidationWorkspace === null || prototypeValidationWorkspace === void 0 ? void 0 : prototypeValidationWorkspace.confirmedPagePlan, signal: clientAbort.signal })];
                                            case 1:
                                                _d.sent();
                                                _d.label = 2;
                                            case 2: return [2 /*return*/, ''];
                                            case 3:
                                                error_10 = _d.sent();
                                                if (error_10 && typeof error_10 === "object" && "retryable" in error_10 && error_10.retryable === false)
                                                    prototypePreviewRetryable = false;
                                                return [2 /*return*/, error_10 instanceof Error ? error_10.message : String(error_10)];
                                            case 4: return [2 /*return*/];
                                        }
                                    });
                                }); };
                                if (!(presentTypes_1.has('prototype') && !prototypeWorkspaceValidated)) return [3 /*break*/, 85];
                                return [4 /*yield*/, checkReplyPreview(full)];
                            case 84:
                                reason = _19.sent();
                                if (reason) {
                                    prototypeArtifactPreflightReason = reason;
                                    presentTypes_1.delete('prototype');
                                }
                                _19.label = 85;
                            case 85:
                                missingBeforeCommit = expectedForRun.filter(function (type) { return !presentTypes_1.has(type); });
                                if (!(!fromFreeChat && missingBeforeCommit.includes("prototype") && scopedPlan && !hasExplicitEditPlan && (0, chatTurnPolicy_js_1.isPrototypeScopeSelectionConflict)(full))) return [3 /*break*/, 87];
                                scopeForm = fromFreeChat ? "请直接说明本次还需要修改哪个页面或弹窗，我会结合当前对话继续处理。" : (0, changeScopeForm_js_3.buildChangeScopeFormMessage)({
                                    userMessage: scopedPlan.userIntent,
                                    scopeTitles: scopedPlan.scopes,
                                    prototypeHtml: (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                    scopeBindings: bindings,
                                    currentScopeTitle: effectiveFocusScopeTitle || scopedPlan.scopes[0],
                                    guessedScopes: scopedPlan.scopes,
                                    guessedTarget: scopedPlan.changeTarget,
                                });
                                reply = "\u672C\u6B21\u9009\u62E9\u7684\u539F\u578B\u8303\u56F4\u672A\u8986\u76D6\u9700\u8981\u4FEE\u6539\u7684\u8868\u5355\uFF0C\u8BF7\u786E\u8BA4\u4E0B\u65B9\u5F39\u7A97\u6216\u62BD\u5C49\u540E\u7EE7\u7EED\u4FEE\u6539\u3002\n\n".concat(scopeForm);
                                send({ type: "stream_reset", message: "请确认实际需要修改的原型范围" });
                                send({ type: "delta", text: reply });
                                return [4 /*yield*/, finishAssistant(reply, active.agent, "确认原型修改范围", { expectedDeliveries: [] })];
                            case 86:
                                _19.sent();
                                if (!res.writableEnded)
                                    res.end();
                                return [2 /*return*/];
                            case 87:
                                automaticPrototypeRepairs = 0;
                                previousPrototypeRepairReason = '';
                                _loop_1 = function (repairRound) {
                                    var fallbackToOperations, firstWorkspaceFailure, deliveryFailureText, repairDiagnostic, interactionRepairRule, acceptanceRepairRule, chromeRepair, draftRepair, htmlRepair, fileDelivery, required, sourceRetryRule, fallbackCanonicalSource, fallbackProtocol, mobileRepairRule, sharedScriptRepairRule, fileRepairTask, repairingPrototype, retryMessage, retry, repairedTypes, reason;
                                    return __generator(this, function (_20) {
                                        switch (_20.label) {
                                            case 0:
                                                automaticPrototypeRepairs += 1;
                                                fallbackToOperations = !fromFreeChat && !(prototypeSourceWorkspace === null || prototypeSourceWorkspace === void 0 ? void 0 : prototypeSourceWorkspace.completeFileDelivery) &&
                                                    missingBeforeCommit.includes("prototype") &&
                                                    !fullHtmlArtifact &&
                                                    (0, prototypeWorkspace_js_1.shouldFallbackPrototypeWorkspaceToOperations)({
                                                        workspace: prototypeSourceWorkspace,
                                                        failureReason: prototypeWorkspaceFailureReason,
                                                        targetCount: prototypeOperationTargets.length,
                                                    });
                                                firstWorkspaceFailure = prototypeWorkspaceFailureReason;
                                                if (fallbackToOperations && prototypeSourceWorkspace) {
                                                    // 这是同一 Agent 的第二种交付模式，不是切换模型。只有文件进程已经
                                                    // 正常结束且源码零改动才启用；结构化结果仍会在 finishAssistant 中
                                                    // 经过 hash、nodeId、范围、意图覆盖与最终数据库事务验收。
                                                    (0, prototypeWorkspace_js_1.resetPrototypeSourceWorkspace)(prototypeSourceWorkspace);
                                                    prototypeWorkspaceDeliveryEnabled = false;
                                                    prototypeWorkspaceValidated = false;
                                                    prototypeWorkspaceFailureReason = "";
                                                    requiresPrototypeOperations = true;
                                                    send({
                                                        type: "status",
                                                        phase: "thinking",
                                                        message: "".concat(active.label, " \u672A\u5199\u5165\u6E90\u7801\u6587\u4EF6\uFF0C\u6B63\u5728\u7531\u540C\u4E00 Agent \u6539\u7528\u7ED3\u6784\u5316\u5B89\u5168\u5199\u5165\u2026"),
                                                    });
                                                }
                                                deliveryFailureText = prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || "";
                                                repairDiagnostic = recordPrototypeDiagnostic("automatic_repair", deliveryFailureText || "未收到可回填产物", repairRound + 1);
                                                interactionRepairRule = fromFreeChat ? "" : (0, prototypeFinalInteractions_js_1.prototypeInteractionRepairInstruction)(deliveryFailureText);
                                                acceptanceRepairRule = fromFreeChat ? "按原始需求自行修复实际错误，保留正确改动；删除、替换和迁移以用户要求为准，不按旧控件或范围清单恢复内容。" : (0, prototypeDiagnostics_js_1.prototypeRepairGuidance)(deliveryFailureText, previousPrototypeRepairReason);
                                                previousPrototypeRepairReason = deliveryFailureText;
                                                send({
                                                    type: "status",
                                                    phase: "thinking",
                                                    message: interactionRepairRule
                                                        ? "".concat(active.label, " \u6B63\u5728\u8865\u5168\u4EA4\u4E92\u5E76\u91CD\u65B0\u9A8C\u6536\u2026")
                                                        : prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason
                                                            ? "".concat(active.label, " \u6B63\u5728\u8865\u9F50\u4FEE\u6539\u5185\u5BB9\u5E76\u68C0\u67E5\u9884\u89C8\u2026")
                                                            : "未收到可回填产物，正在自动纠正一次…",
                                                });
                                                send({ type: 'status', phase: 'thinking', message: "\u81EA\u52A8\u4FEE\u590D ".concat(repairRound + 1, "/2\uFF1A").concat(repairDiagnostic.summary, "\uFF0C\u6B63\u5728\u4EA4\u7ED9\u540C\u4E00\u667A\u80FD\u4F53\u4FEE\u590D\u3002") });
                                                send({ type: "stream_reset", message: interactionRepairRule ? "正在补全交互并重新验收…" : "正在重新生成正式产物…" });
                                                chromeRepair = (0, prototypeWorkspace_js_1.webPageChromeRepairInstruction)(deliveryFailureText);
                                                draftRepair = (0, prototypeWorkspace_js_1.draftPrototypeRepairInstruction)(deliveryFailureText);
                                                htmlRepair = requiresPrototypeOperations ? "" : chromeRepair || draftRepair;
                                                fileDelivery = Boolean(prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled);
                                                required = missingBeforeCommit
                                                    .map(function (type) {
                                                    return type === "prototype" && fileDelivery
                                                        ? "直接完成当前工作目录 prototype.html 的真实源码编辑"
                                                        : type === "prototype" && requiresPrototypeOperations && !htmlRepair
                                                            ? "一份 type=prototype-operations 的 artifact；标签内必须是完整、可被 JSON.parse 解析的 JSON 对象"
                                                            : "\u4E00\u4EFD type=".concat(type, " \u7684\u5B8C\u6574 artifact");
                                                })
                                                    .join("、");
                                                sourceRetryRule = prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled
                                                    ? "禁止在回复中粘贴 HTML/artifact；必须使用文件工具读写 prototype.html，完成后重新读取文件自检。"
                                                    : "禁止在正式答复前输出 HTML 设计草稿、伪标签或实现计划；禁止用省略号、same shell 或伪代码代替整段页面，页码里的省略号可以保留。prototype artifact 内必须是完整组件 JSON，或包含真实 .screen/.modal/.drawer 的完整 HTML；必须逐字段输出完整值。";
                                                fallbackCanonicalSource = fallbackToOperations
                                                    ? prototypeOperationTargets
                                                        .map(function (target) {
                                                        return "--- canonical-target:".concat(target.ref, ":start ---\n").concat(target.html, "\n--- canonical-target:").concat(target.ref, ":end ---");
                                                    })
                                                        .join("\n\n")
                                                    : "";
                                                fallbackProtocol = fallbackToOperations
                                                    ? (0, prototypeOperations_js_1.buildPrototypeOperationsPrompt)({
                                                        baseRevision: prototypeOperationBaseRevision,
                                                        targets: prototypeOperationTargets,
                                                        confirmedRequirements: confirmedPrototypeRequirements,
                                                        intent: scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent,
                                                    })
                                                    : "";
                                                mobileRepairRule = (0, prototypeMobileAcceptance_js_1.mobilePrototypeRepairInstruction)(prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || "");
                                                sharedScriptRepairRule = (0, prototypeDynamicScript_js_1.dynamicScriptRepairInstruction)(prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || "");
                                                fileRepairTask = prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled
                                                    ? "\u3010\u5F53\u524D\u5019\u9009\u5B9A\u5411\u4FEE\u590D\u3011\u672C\u8F6E\u539F\u59CB\u4E1A\u52A1\u8981\u6C42\uFF1A".concat(prototypeSourceWorkspace.userIntent, "\u3002\u5F53\u524D\u6587\u4EF6\u5DF2\u542B\u4E0A\u4E00\u8F6E\u5019\u9009\u3002\u4FDD\u7559\u5DF2\u7ECF\u5B9E\u73B0\u7684\u9875\u9762\u3001\u5B57\u6BB5\u548C\u4EA4\u4E92\uFF0C\u53EA\u4FEE\u590D\u4E0B\u9762\u7684\u9A8C\u6536\u95EE\u9898\uFF1B\u4E0D\u8981\u91CD\u65B0\u8BBE\u8BA1\uFF0C\u4E0D\u91CD\u590D\u626B\u63CF\u65E7\u9875\u9762\u6216\u8BFB\u53D6\u5168\u6587\u4EF6\u591A\u904D\uFF0C\u4E0D\u91CD\u505A\u5DF2\u5B8C\u6210\u5DE5\u4F5C\u3002\u539F\u59CB\u5B8C\u6574\u89C4\u8303\u4ECD\u5728 TASK.md\uFF0C\u53EA\u6709\u7F3A\u5C11\u5FC5\u8981\u7EC6\u8282\u65F6\u518D\u6309\u76F8\u5173\u7AE0\u8282\u8BFB\u53D6\u3002\n").concat((0, prototypeWorkspace_js_1.buildPrototypeSourceWorkspacePrompt)(prototypeSourceWorkspace))
                                                    : htmlRepair
                                                        ? (0, prototypeWorkspace_js_1.stripStructuredPrototypeProtocol)(agentMessage)
                                                        : agentMessage;
                                                repairingPrototype = missingBeforeCommit.includes("prototype");
                                                retryMessage = !repairingPrototype
                                                    ? "\u672C\u8F6E\u4EC5\u8865\u9F50\u7F3A\u5931\u6587\u6863\uFF1A".concat(missingBeforeCommit.join("、"), "\u3002\u4E1A\u52A1\u8981\u6C42\uFF1A").concat((scopedPlan === null || scopedPlan === void 0 ? void 0 : scopedPlan.userIntent) || message, "\u3002\u6B64\u524D\u539F\u578B\u5DF2\u5B8C\u6210\u5E76\u901A\u8FC7\u9884\u68C0\uFF0C\u4E25\u7981\u91CD\u65B0\u751F\u6210\u6216\u4FEE\u6539\u539F\u578B\uFF0C\u4E0D\u8F93\u51FA prototype/prototype-operations\u3002\u53EA\u8F93\u51FA\u7F3A\u5931\u6587\u6863\u7684\u5B8C\u6574 artifact\u3002")
                                                    : fallbackToOperations && !htmlRepair
                                                        ? "".concat(prototypeOperationsFallbackTask, "\n\n\u3010\u81EA\u52A8\u5207\u6362\u4EA4\u4ED8\u8DEF\u5F84\u3011\u6587\u4EF6\u8FDB\u7A0B\u5DF2\u6B63\u5E38\u7ED3\u675F\uFF0C\u4F46\u6CA1\u6709\u4FEE\u6539 prototype.html\uFF08").concat(firstWorkspaceFailure, "\uFF09\u3002\u4E0D\u8981\u518D\u4F7F\u7528\u6587\u4EF6\u5DE5\u5177\uFF1B\u8BF7\u57FA\u4E8E\u4E0B\u9762\u7684\u6B63\u5F0F\u76EE\u6807\u6E90\u7801\u8FD4\u56DE\u7ED3\u6784\u5316\u64CD\u4F5C\u3002\n\n").concat(fallbackCanonicalSource, "\n\n").concat(fallbackProtocol).concat(wantsBothDocs ? "\n\n本轮还要求同步修改 PRD；除 prototype-operations 外，必须同时返回一份完整的 <artifact type=\"prd\">。" : "")
                                                        : "".concat(fileRepairTask, "\n\n\u3010\u4EA4\u4ED8\u7EA0\u9519\u3011\u4E0A\u4E00\u8F6E\u6CA1\u6709\u53EF\u4FDD\u5B58\u7684\u6B63\u5F0F\u4EA7\u7269").concat(deliveryFailureText ? "\uFF1A".concat(deliveryFailureText) : "", "\u3002\u672C\u8F6E\u5FC5\u987B\u5B9E\u9645\u5B8C\u6210\uFF1A").concat(required, "\u3002").concat(sourceRetryRule, "\u5FC5\u987B\u8986\u76D6\u7528\u6237\u660E\u786E\u5217\u51FA\u7684\u6BCF\u4E00\u9879\u589E\u5220\u6539\uFF1B\u4E0D\u8981\u53EA\u56DE\u590D\u201C\u597D\u7684\u201D\u6216\u590D\u8FF0\u4EFB\u52A1\u3002").concat(htmlRepair ? "\n".concat(htmlRepair) : "").concat(mobileRepairRule, "\n").concat(sharedScriptRepairRule, "\n").concat(interactionRepairRule, "\n").concat(acceptanceRepairRule);
                                                if (chatHasImages)
                                                    imageRepairAttempts += 1;
                                                return [4 /*yield*/, streamAgentChat(__assign({ mobileDirect: mobileDirectEdit, userId: req.user.id, browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId), agent: active.agent, reasoningMode: selectedReasoningMode, message: retryMessage, history: prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled ? [] : __spreadArray(__spreadArray([], executionHistory, true), [{ role: "assistant", content: full }], false), freeChat: freeChatContext, docs: fallbackToOperations
                                                            ? __assign(__assign({}, docsCtx), { prototype: undefined }) : docsCtx, skill: repairingPrototype ? skill : undefined, hermesSessionId: null, extras: promptExtras, lightChat: false, imagePaths: chatImagePaths, signal: clientAbort.signal, send: send, onStreamStart: onStreamStart }, (!repairingPrototype || fallbackToOperations ? {} : workspaceStreamOptions)))];
                                            case 1:
                                                retry = _20.sent();
                                                if (retry.full.trim())
                                                    full = (0, chatRepairPolicy_js_1.mergeChatRepairDeliveries)(full, retry.full, missingBeforeCommit);
                                                if (!(repairingPrototype && prototypeSourceWorkspace && prototypeWorkspaceDeliveryEnabled)) return [3 /*break*/, 3];
                                                return [4 /*yield*/, hydratePrototypeFromWorkspace(full)];
                                            case 2:
                                                full = _20.sent();
                                                _20.label = 3;
                                            case 3:
                                                if (active.agent === "hermes" && retry.sessionId) {
                                                    nextSessionId = retry.sessionId;
                                                    setHermesSession(req.params.projectId, retry.sessionId, threadId);
                                                }
                                                // Repair the actual failed candidate, then recheck before deciding on
                                                // another attempt. Never persist a substitute blank or broken page.
                                                full = (0, documents_js_1.ensureExpectedDocumentArtifacts)(full, expectedForRun);
                                                repairedTypes = new Set((0, documents_js_1.parseArtifactBlocks)(full).map(function (block) { return block.type; }));
                                                if (prototypeWorkspaceValidated)
                                                    repairedTypes.add("prototype");
                                                if (requiresPrototypeOperations)
                                                    return [2 /*return*/, "break"]; // Operations keep their hash/CAS commit gate.
                                                if (expectedForRun.includes("prototype") && !prototypeWorkspaceValidated) {
                                                    prototypeArtifactPreflightReason = (0, prototypeDeliveryPreflight_js_1.validatePrototypeArtifactDelivery)(full, {
                                                        prd: docsCtx.prd || (prdDoc === null || prdDoc === void 0 ? void 0 : prdDoc.content) || "",
                                                        allowedScopes: focusScopesEarly.length ? focusScopesEarly : undefined,
                                                        validateCandidate: prototypeValidationWorkspace ? function (candidate) {
                                                            var _a;
                                                            return (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(prototypeValidationWorkspace, candidate, {
                                                                baseHtml: isDiscoveryPrototypeTurn ? "" : ((_a = (0, documents_js_1.getDocument)(req.params.projectId, "prototype")) === null || _a === void 0 ? void 0 : _a.content) || (protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "",
                                                                writePreview: false,
                                                            });
                                                        } : undefined,
                                                    });
                                                    if (prototypeArtifactPreflightReason)
                                                        repairedTypes.delete("prototype");
                                                }
                                                if (!repairedTypes.has('prototype')) return [3 /*break*/, 5];
                                                return [4 /*yield*/, checkReplyPreview(full)];
                                            case 4:
                                                reason = _20.sent();
                                                if (reason) {
                                                    prototypeArtifactPreflightReason = reason;
                                                    repairedTypes.delete('prototype');
                                                }
                                                _20.label = 5;
                                            case 5:
                                                missingBeforeCommit = expectedForRun.filter(function (type) { return !repairedTypes.has(type); });
                                                return [2 /*return*/];
                                        }
                                    });
                                };
                                repairRound = 0;
                                _19.label = 88;
                            case 88:
                                if (!
                                // Keep repair bounded; a second targeted pass can finish remaining fields/dependencies.
                                (repairRound < 2 && (0, prototypeDiagnostics_js_1.shouldRepairPrototypeFailure)(prototypeWorkspaceFailureReason || prototypeOperationsPreflightReason || prototypeArtifactPreflightReason || '') && prototypePreviewRetryable && canRepairImage() && missingBeforeCommit.length &&
                                    !visionFailedAfterRetries && !clientAbort.signal.aborted)) return [3 /*break*/, 91];
                                return [5 /*yield**/, _loop_1(repairRound)];
                            case 89:
                                state_1 = _19.sent();
                                if (state_1 === "break")
                                    return [3 /*break*/, 91];
                                _19.label = 90;
                            case 90:
                                repairRound += 1;
                                return [3 /*break*/, 88];
                            case 91:
                                scopedPrototypeRepairReasons = function (reply) {
                                    var _a;
                                    // File, operations and artifact delivery share candidate preflight now.
                                    // Avoid running a second legacy fragment gate against its full document.
                                    if (prototypeValidationWorkspace)
                                        return [];
                                    if (!scopedPlan ||
                                        (scopedPlan.changeTarget !== "prototype_only" &&
                                            scopedPlan.changeTarget !== "both") ||
                                        !((protoDoc === null || protoDoc === void 0 ? void 0 : protoDoc.content) || "").trim()) {
                                        return [];
                                    }
                                    if (requiresPrototypeOperations)
                                        return [];
                                    if ((_a = parseRunOperations(reply)) === null || _a === void 0 ? void 0 : _a.ok)
                                        return [];
                                    var prototypeBlock = __spreadArray([], (0, documents_js_1.parseArtifactBlocks)(reply), true).reverse()
                                        .find(function (block) { return block.type === "prototype"; });
                                    if (!prototypeBlock)
                                        return [];
                                    var candidate = (0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(prototypeBlock.content);
                                    // 系统组件 JSON 要先在正式提交阶段编译成 HTML，不能用 HTML 编辑闸门误判。
                                    if ((0, compileComponentsPrototype_ts_1.looksLikeComponentsPrototypeJson)(candidate))
                                        return [];
                                    var reasons = [];
                                    var structureErr = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(candidate, scopedPlan.scopes);
                                    if (structureErr)
                                        reasons.push(structureErr);
                                    var canonical = (0, prototypeSafety_js_1.validateCanonicalPrototypeEdit)(protoDoc.content, candidate, scopedPlan.scopes, scopedPlan.userIntent, {
                                        allowFullPageReplacement: allowScopeFullPageReplacement,
                                        allowMissingSurfaceCreation: isInitialPrototypeSurfaceCreation,
                                        allowDynamicDocument: fullHtmlArtifact,
                                        targetSurfaceIds: canonicalTargetSurfaceIds,
                                    });
                                    reasons.push.apply(reasons, canonical.reasons);
                                    // Compatibility artifact agents must see merge/interaction failures in
                                    // this retry stage, not discover them only after finishAssistant starts.
                                    if (!reasons.length) {
                                        var merged = (0, prototypeSafety_js_1.mergePrototypeByAllowedScopes)(protoDoc.content, candidate, scopedPlan.scopes, {
                                            allowFullPageReplacement: allowScopeFullPageReplacement,
                                            targetSurfaceIds: canonicalTargetSurfaceIds,
                                            expectedPlatforms: scopedPlan.scopePlatforms,
                                        });
                                        if (!merged.ok)
                                            reasons.push(merged.reason || "局部原型交互未通过验收");
                                    }
                                    return __spreadArray([], new Set(reasons), true).slice(0, 5);
                                };
                                unsafeScopedPrototypeReasons = scopedPrototypeRepairReasons(full);
                                if (!(automaticPrototypeRepairs === 0 &&
                                    prototypePreviewRetryable &&
                                    canRepairImage() &&
                                    unsafeScopedPrototypeReasons.length &&
                                    !visionFailedAfterRetries &&
                                    !clientAbort.signal.aborted)) return [3 /*break*/, 95];
                                send({
                                    type: "status",
                                    phase: "thinking",
                                    message: "返回原型偏离正式源码，正在按所选页面自动纠正…",
                                });
                                send({
                                    type: "stream_reset",
                                    message: "正在重新生成安全的局部修改…",
                                });
                                targetDescription = canonicalTargetSurfaceIds.length
                                    ? canonicalTargetSurfaceIds.map(function (id) { return "id=\"".concat(id, "\""); }).join("、")
                                    : scopedPlan.scopes.map(function (scope) { return "data-scope=\"".concat(scope, "\""); }).join("、");
                                scopedRepairInstruction = prototypeSourceWorkspace
                                    ? "".concat(agentMessage, "\n\n\u3010\u539F\u578B\u5B89\u5168\u7EA0\u9519 \u2014 \u6700\u9AD8\u4F18\u5148\u7EA7\u3011\n\u4E0A\u4E00\u8F6E\u6E90\u7801\u88AB\u62D2\u7EDD\uFF1A").concat(unsafeScopedPrototypeReasons.join("；"), "\u3002\n\u8FD9\u4E0D\u662F\u91CD\u65B0\u8BBE\u8BA1\u4EFB\u52A1\u3002\u91CD\u65B0\u8BFB\u53D6 prototype.html\uFF0C\u53EA\u5728 ").concat(targetDescription, " \u5BF9\u5E94\u7684\u6388\u6743\u6E90\u7801\u5185\u4FEE\u6B63\u3002\n\u7981\u6B62\u6539\u5199\u516C\u5171\u4FA7\u680F\u3001\u9876\u680F\u6216\u5176\u5B83 screen/modal/drawer\uFF1B\u7528\u6237\u6CA1\u6709\u70B9\u540D\u7684 DOM\u3001class\u3001\u5C5E\u6027\u3001\u6587\u6848\u5FC5\u987B\u4FDD\u6301\u4E0D\u53D8\u3002\n\u8BF7\u76F4\u63A5\u7F16\u8F91\u6587\u4EF6\u5E76\u81EA\u68C0\uFF0C\u6700\u7EC8\u56DE\u590D\u4E0D\u8981\u7C98\u8D34 HTML \u6216 artifact\u3002")
                                    : fullHtmlArtifact
                                        ? "".concat(agentMessage, "\n\n\u3010\u539F\u578B\u5B89\u5168\u7EA0\u9519 \u2014 \u6700\u9AD8\u4F18\u5148\u7EA7\u3011\n\u4E0A\u4E00\u8F6E\u539F\u578B\u88AB\u62D2\u7EDD\uFF1A").concat(unsafeScopedPrototypeReasons.join("；"), "\u3002\n").concat(systemSkillContracts_js_1.SIMPLE_PROTOTYPE_PRESENTATION_RULE, "\n\u4E0D\u8981\u91CD\u5199\u6574\u4EFD\u539F\u578B\uFF0C\u4E0D\u8981\u8FD4\u56DE prototype-operations\uFF0C\u4E5F\u4E0D\u8981\u4EA4\u7ED8\u5236\u51FD\u6570\u3002\n\u53EA\u8FD4\u56DE ").concat(targetDescription, " \u8FD9\u4E9B\u6839\u8282\u70B9\uFF0C\u6839\u6807\u7B7E\u548C id \u5FC5\u987B\u4E0E\u6B63\u5F0F\u6E90\u7801\u4E00\u81F4\u3002\u628A\u8981\u770B\u89C1\u7684\u5185\u5BB9\u548C\u70B9\u51FB\u4E8B\u4EF6\u76F4\u63A5\u5199\u8FDB\u53BB\u3002\u6CA1\u70B9\u540D\u7684\u9875\u9762\u548C\u5F39\u7A97\u4E0D\u8981\u8F93\u51FA\u3002\u53EA\u8F93\u51FA\u4E00\u4EFD prototype artifact\u3002")
                                        : "".concat(agentMessage, "\n\n\u3010\u539F\u578B\u5B89\u5168\u7EA0\u9519 \u2014 \u6700\u9AD8\u4F18\u5148\u7EA7\u3011\n\u4E0A\u4E00\u8F6E\u539F\u578B\u88AB\u62D2\u7EDD\uFF1A").concat(unsafeScopedPrototypeReasons.join("；"), "\u3002\n\u8FD9\u4E0D\u662F\u91CD\u65B0\u8BBE\u8BA1\u4EFB\u52A1\u3002\u5FC5\u987B\u4EE5 canonical-surface-source \u4E2D\u7684\u6B63\u5F0F\u6E90\u7801\u4E3A\u5E95\u7A3F\u505A\u9010\u8282\u70B9\u4FEE\u6539\u3002\n\u53EA\u9488\u5BF9 ").concat(targetDescription, " \u8FD4\u56DE\u6700\u5C0F prototype-operations\uFF0C\u7981\u6B62\u8FD4\u56DE\u6574\u9875 HTML \u6216 prototype artifact\u3002\n\u4FDD\u7559\u7A33\u5B9A\u8282\u70B9 ID\u3001\u65E2\u6709\u811A\u672C\u548C\u672A\u4FEE\u6539\u8282\u70B9\uFF1B\u53EA\u6267\u884C\u7528\u6237\u660E\u786E\u8981\u6C42\u7684\u589E\u5220\u6539\uFF0C\u4E0D\u5F97\u91CD\u753B\u9875\u9762\u3002");
                                if (chatHasImages)
                                    imageRepairAttempts += 1;
                                return [4 /*yield*/, streamAgentChat(__assign({ mobileDirect: mobileDirectEdit, userId: req.user.id, browserScope: (0, browserChatScope_js_1.browserChatScope)(req.params.projectId, threadId), agent: active.agent, reasoningMode: selectedReasoningMode, message: scopedRepairInstruction, history: executionHistory, freeChat: freeChatContext, docs: docsCtx, skill: skill, hermesSessionId: null, extras: promptExtras, lightChat: false, imagePaths: chatImagePaths, signal: clientAbort.signal, send: send, onStreamStart: onStreamStart }, workspaceStreamOptions))];
                            case 92:
                                retry = _19.sent();
                                if (retry.full.trim())
                                    full = retry.full;
                                if (!prototypeSourceWorkspace) return [3 /*break*/, 94];
                                return [4 /*yield*/, hydratePrototypeFromWorkspace(full)];
                            case 93:
                                full = _19.sent();
                                _19.label = 94;
                            case 94:
                                if (active.agent === "hermes" && retry.sessionId) {
                                    nextSessionId = retry.sessionId;
                                    setHermesSession(req.params.projectId, retry.sessionId, threadId);
                                }
                                _19.label = 95;
                            case 95:
                                gated = (0, ocrGate_js_1.gateChatResponseForImages)(full, hasImageAttachments);
                                if (gated.blockedArtifacts) {
                                    send({
                                        type: "status",
                                        phase: "ocr_failed",
                                        message: "图片识别失败，请重试",
                                    });
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.fail("ocr", "图片识别失败");
                                }
                                else if (chatHasImages) {
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done("ocr", "参考图已处理");
                                }
                                if (clientAbort.signal.aborted) {
                                    err = new Error("已取消生成");
                                    err.name = "AbortError";
                                    throw err;
                                }
                                return [4 /*yield*/, finishAssistant(gated.content, active.agent, "".concat(active.label, " \u5BF9\u8BDD"))];
                            case 96:
                                _19.sent();
                                return [3 /*break*/, 103];
                            case 97:
                                err_4 = _19.sent();
                                if (!(err_4 instanceof executionImpactPlan_js_1.ExecutionClarificationError)) return [3 /*break*/, 101];
                                assertCurrentRun();
                                id = (0, nanoid_1.nanoid)(), at = (0, db_js_1.nowIso)(), content = '修改前需要确认：\n\n' + err_4.questions.map(function (q, i) { return "".concat(i + 1, ". ").concat(q); }).join('\n') + '\n\n正式文档未修改。';
                                if (!!(0, cloudDataBridge_js_1.getCloudBridge)()) return [3 /*break*/, 98];
                                db.prepare("INSERT INTO chat_messages(id,project_id,thread_id,role,content,created_at) VALUES(?,?,?,'assistant',?,?)").run(id, projectId, threadId, content, at);
                                return [3 /*break*/, 100];
                            case 98: return [4 /*yield*/, (0, cloudDataBridge_js_1.appendCloudChatMessages)((0, cloudDataBridge_js_1.getCloudBridge)(), projectId, [{ role: 'user', content: storeMessage }, { role: 'assistant', content: content }])];
                            case 99:
                                _19.sent();
                                _19.label = 100;
                            case 100:
                                (0, chatRuns_js_1.updateChatRun)(runId, { status: 'succeeded', deliveryStatus: 'no_result', failureCode: '', failureMessage: '', resumable: true });
                                logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.done('ai', '已识别需要确认的业务口径');
                                send(__assign(__assign({ type: 'assistant_message' }, executionSource), { runId: runId, id: id, content: content, createdAt: at, saved: [] }));
                                send({ type: 'end', mode: active.agent });
                                return [2 /*return*/];
                            case 101:
                                errMsg = err_4 instanceof Error ? err_4.message : String(err_4);
                                if (err_4 instanceof Error && err_4.name === "TerminatedChatRunError") {
                                    // 服务重启、停止按钮或新任务已把本轮置为终态。绝不允许迟到结果
                                    // 再次覆盖状态或保存正式文档。
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.failRunning("任务已结束，迟到结果已丢弃");
                                    return [2 /*return*/];
                                }
                                aborted = (err_4 instanceof Error && err_4.name === "AbortError") ||
                                    /已取消生成/.test(errMsg) ||
                                    clientAbort.signal.aborted;
                                if (!(0, cloudDataBridge_js_1.getCloudBridge)() && pendingAssistantMessageId) {
                                    failureText = aborted
                                        ? "本轮原型修改已停止，正式数据保持不变。"
                                        : "\u539F\u578B\u4FEE\u6539\u672A\u6267\u884C\u3002\n\n\uFF08\u672C\u8F6E\u672A\u5B8C\u6210\u56DE\u586B\uFF1A".concat(errMsg, "\u3002\u6B63\u5F0F\u6570\u636E\u4FDD\u6301\u4E0D\u53D8\u3002\uFF09");
                                    db.prepare("UPDATE chat_messages SET content = ? WHERE id = ?").run(failureText, pendingAssistantMessageId);
                                    pendingAssistantMessageId = null;
                                }
                                if (aborted) {
                                    (0, chatRuns_js_1.updateChatRun)(runId, {
                                        status: "cancelled",
                                        failureCode: "CANCELLED",
                                        failureMessage: "已取消生成",
                                        resumable: true,
                                    });
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.failRunning("已取消");
                                    send({ type: "status", phase: "cancelled", message: "已取消生成" });
                                    send({ type: "end", mode: active.agent, cancelled: true });
                                }
                                else {
                                    (0, chatRuns_js_1.updateChatRun)(runId, {
                                        status: "failed",
                                        deliveryStatus: "delivery_failed",
                                        failureCode: "AGENT_ERROR",
                                        failureMessage: errMsg,
                                        resumable: true,
                                    });
                                    console.warn("[chat-agent]", { runId: runId, reason: errMsg });
                                    publicAgentMessage = (0, hermesCloud_js_1.publicHermesFailure)(err_4) || "本次处理尚未完成确认，已保留本轮要求，可继续处理。";
                                    logicTracker === null || logicTracker === void 0 ? void 0 : logicTracker.failRunning(publicAgentMessage);
                                    if (/Authentication Fails|api key:.*invalid|HTTP 401/i.test(errMsg)) {
                                        setHermesSession(req.params.projectId, null, threadId);
                                    }
                                    send({
                                        type: "error",
                                        message: publicAgentMessage,
                                    });
                                    send({ type: "end", mode: active.agent });
                                }
                                return [3 /*break*/, 103];
                            case 102:
                                streamBuffer.flush();
                                if (!res.writableEnded)
                                    res.end();
                                return [7 /*endfinally*/];
                            case 103: return [2 /*return*/];
                        }
                    });
                }); };
                _p.label = 2;
            case 2:
                _p.trys.push([2, 12, 13, 14]);
                if (!(req.cloudDataBase && req.cloudToken && req.user)) return [3 /*break*/, 9];
                _p.label = 3;
            case 3:
                _p.trys.push([3, 7, , 8]);
                _a = (0, cloudDataBridge_js_1.getCloudBridge)();
                if (_a) return [3 /*break*/, 5];
                return [4 /*yield*/, (0, cloudDataBridge_js_1.loadCloudBridgeStore)(req.cloudDataBase, req.cloudToken, req.user, req.params.projectId, threadId)];
            case 4:
                _a = (_p.sent());
                _p.label = 5;
            case 5:
                store = _a;
                return [4 /*yield*/, (0, cloudDataBridge_js_1.runWithCloudBridge)(store, runChat)];
            case 6:
                _p.sent();
                return [3 /*break*/, 8];
            case 7:
                err_1 = _p.sent();
                msg = err_1 instanceof Error ? err_1.message : String(err_1);
                (0, chatRuns_js_1.updateChatRun)(runId, { status: clientAbort.signal.aborted ? "cancelled" : "failed", deliveryStatus: "delivery_failed",
                    failureCode: err_1 instanceof chatAttachments_js_1.ChatAttachmentError ? "ATTACHMENT_UNAVAILABLE" : "BRIDGE_ERROR", failureMessage: msg, resumable: true });
                if (clientAbort.signal.aborted) {
                    /* 已取消，不再报桥接错误 */
                }
                else if (!res.headersSent) {
                    res.status(err_1 instanceof chatAttachments_js_1.ChatAttachmentError ? 422 : 502).json({ error: msg || "云端数据桥接失败" });
                }
                else {
                    try {
                        res.write("data: ".concat(JSON.stringify({ type: "error", message: msg }), "\n\n"));
                        res.write("data: ".concat(JSON.stringify({ type: "end" }), "\n\n"));
                    }
                    catch (_q) {
                        /* ignore */
                    }
                    res.end();
                }
                return [3 /*break*/, 8];
            case 8: return [3 /*break*/, 11];
            case 9: return [4 /*yield*/, runChat()];
            case 10:
                _p.sent();
                _p.label = 11;
            case 11: return [3 /*break*/, 14];
            case 12:
                err_2 = _p.sent();
                aborted = clientAbort.signal.aborted ||
                    (err_2 instanceof Error &&
                        (err_2.name === "AbortError" || /已取消生成/.test(err_2.message)));
                if (aborted) {
                    if (!res.headersSent) {
                        res.status(499).json({ error: "已取消生成", cancelled: true });
                    }
                    else if (!res.writableEnded) {
                        try {
                            res.write("data: ".concat(JSON.stringify({ type: "status", phase: "cancelled", message: "已取消生成" }), "\n\n"));
                            res.write("data: ".concat(JSON.stringify({ type: "end", cancelled: true }), "\n\n"));
                        }
                        catch (_r) {
                            /* ignore */
                        }
                        res.end();
                    }
                }
                else {
                    failureMessage = err_2 instanceof Error ? err_2.message : String(err_2);
                    console.warn("[chat-route]", { runId: runId, reason: failureMessage });
                    publicFailureMessage = (0, hermesCloud_js_1.publicHermesFailure)(err_2) || (err_2 instanceof chatAttachments_js_1.ChatAttachmentError ? failureMessage : "本次处理尚未完成，已保留本轮要求和原有内容，可继续处理。");
                    (0, chatRuns_js_1.updateChatRun)(runId, {
                        status: "failed",
                        deliveryStatus: "delivery_failed",
                        failureCode: "BRIDGE_OR_ROUTE_ERROR",
                        failureMessage: failureMessage,
                        resumable: true,
                    });
                    // Express 4 不会自动接住 async handler 的 reject；继续 throw 会直接终止
                    // 开发服务，继而让左图右 PRD 的后续请求全部变成 500/ECONNREFUSED。
                    if (!res.headersSent) {
                        res.status(err_2 instanceof chatAttachments_js_1.ChatAttachmentError ? 422 : 500).json({ error: publicFailureMessage });
                    }
                    else if (!res.writableEnded) {
                        try {
                            res.write("data: ".concat(JSON.stringify({ type: "error", message: publicFailureMessage }), "\n\n"));
                            res.write("data: ".concat(JSON.stringify({ type: "end" }), "\n\n"));
                        }
                        catch (_s) {
                            /* ignore */
                        }
                        res.end();
                    }
                }
                return [3 /*break*/, 14];
            case 13:
                cleanupChatAttachments();
                req.off("aborted", onClientGone);
                res.off("close", onResponseOrSocketClosed);
                (_o = req.socket) === null || _o === void 0 ? void 0 : _o.off("close", onResponseOrSocketClosed);
                chatCancellation_js_1.chatCancellationRegistry.clear(userId, projectId, clientAbort, runId, threadId);
                return [7 /*endfinally*/];
            case 14: return [2 /*return*/];
        }
    });
}); });
