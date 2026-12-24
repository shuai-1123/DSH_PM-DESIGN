import {SCREENSHOT_RECONSTRUCTION_ID,isScreenshotReconstructionRequest} from '../../../shared/prototypeScreenshotReconstruction.js';
import {missingPrdSubsections} from '../prdPreservation.js';
import {loadPrdConversationContext} from '../prdConversationContext.js';
import {FREE_PROTOTYPE_DESIGN_ID} from '../../../shared/prototypeFreeDesign.js';
import {xiaopAgentRequest} from '../xiaopAgentContext.js';
import {resolvePrototypeEditPlan,prototypeEditPlanPrompt} from '../prototypeEditPlan.js';
import {listPrototypeSurfacesDeep} from '../prototypeSafety.js';
import {preparePrototypeSourceWorkspace,validatePrototypeSourceWorkspace,validatePrototypeWorkspaceDelivery,buildPrototypeSourceWorkspacePrompt,type PrototypeSourceWorkspace} from '../prototypeWorkspace.js';
import {withExecutionOptimization,executionOptimizationEnabled} from '../executionOptimization.js';
import { resolvePrototypeTaskDecision } from '../prototypeTaskDecision.js';
import {normalizePrototypeForAcceptance,prototypeContentDigest} from '../prototypeAcceptedContent.js';
import {preparePrototypeForSave} from '../prototypeSavePreparation.js';
import {UNVERIFIED_PREVIEW_NOTICE,type GeneratedPreviewSession} from '../prototypePreviewAvailability.js';
import {isNativeSkillId} from '../nativeSkills.js';
import {resolvePrototypeStyle,mappedPrototypeStyle} from '../prototypeStyleContext.js';
import {embeddedStyleReference,replaceEmbeddedStyle,stylePlatform} from '../prototypeStylePrompt.js';
import {GenerationPageCheckpoints} from '../generationPageCheckpoints.js';
import {GenerationJobs,generationJobScope,registerGenerationJobRoutes} from '../generationJobs.js';
import {GenerationTimingStore} from '../generationTimingStore.js';
import {parallelComponentGeneration} from '../parallelComponentGeneration.js';
import {generationExecutionPlan} from '../generationExecutionPlan.js';
import {scopedPrototypeContext} from '../generationContext.js';
import {GenerationArtifactCache,generationCacheKey} from '../generationArtifactCache.js';
import {runMeteredAgent} from '../runMeteredAgent.js';
import {documentBaseRevision} from '../documentRevision.js';
import {resolveExecutionSkill} from '../systemSkillExecution.js';
import { embedReferencedFlows } from "../referencedFlow.js";
import { Router } from "express";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { addActivity } from "../activity.js";
import { AGENT_GENERATION_TIMEOUT_MS, runGeneration, type GenerateEvent } from "../agents/runner.js";
import { loadAgentSettings, type AgentId } from "../agents/settings.js";
import {
  buildGenerateLogicPlan,
  createLogicTracker,
} from "../agentLogicSteps.js";
import {
  bridgeSaveScopeBindings,
  flushCloudDocumentPuts,
  bridgeGetDocument,
  getCloudBridge,
  loadCloudBridgeStore,
  runWithCloudBridge,
} from "../cloudDataBridge.js";
import { getDocument, saveDocumentContent } from "../documents.js";
import { commitLocalDocumentMutation } from "../documentMutation.js";
import { getDb, nowIso } from "../db.js";
import {
  extractGeneratedScopeChapter,
  ensureScopedPrdHeading,
  normalizeBoundPrdHeadings,
  mergePrdByScopeTitles,
} from "../prdMerge.js";
import { validateGeneratedPrdSkillFormat } from "../prdSkillFormat.js";
import {
  migrateLegacyPrdImpactScopeSection,
  parseImpactScopeTitles,
  validatePrdImpactScopeStructure,
  validateScopedPrdImpactScopeUpdate,
} from "../impactScopes.js";
import {
  parseBindingsJson,
  serializeBindingsJson,
  stampPrdScopeIds,
  syncScopeBindingsFromPrototype,
} from "../scopeBindings.js";
import { parseGenerationModeFromText } from "../prototypeGenerationMode.js";
import { sanitizePrototypeCandidateSource } from "../prototypeSanitize.js";
import { runValidatedPrototypeGeneration } from "../prototypeGenerationRetry.js";
import { composePrompt, type SkillKind } from "../skills.js";
import { resolveSkillContent } from "../skillTemplates.js";
import { slicePrdForScopes } from "../changeScopeForm.js";
import { randomUUID } from "node:crypto";

export const generateRouter = Router({ mergeParams: true });
generateRouter.use(authMiddleware);
generateRouter.use(xiaopAgentRequest);
generateRouter.use((_req,_res,next)=>withExecutionOptimization(executionOptimizationEnabled(),next));
registerGenerationJobRoutes(generateRouter);

generateRouter.post(
  "/",
  requireProjectRole("owner", "editor"),
  async (req, res) => {
    // 旧客户端不得把已移除的补页请求当成普通生成，避免意外改写已有原型。
    if (req.body?.fillMissingPages === true) {
      return void res.status(400).json({ error: "补齐缺失页面功能已移除，请刷新页面。" });
    }
    const requestedJobId=String(req.body?.generationId||'');
    const recordPrototypePreviewTiming=(sample:{totalMs:number;verifiedPreviews:number;requestedPreviews:number})=>{try{new GenerationTimingStore(getDb()).record('prototype:'+String(req.body?.agent||'default'),sample.verifiedPreviews===sample.requestedPreviews?'delivery-preview':'delivery-preview-unverified',sample.totalMs);}catch{}};
    const generatedPreviewSession: GeneratedPreviewSession = {
      onUnavailable: error => console.warn('[prototype-browser-skipped]', {generationId, reason:error.message}),
    };
    const generationId=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestedJobId)?requestedJobId:randomUUID();
    const kind = String(req.body?.kind || "") as SkillKind;
    const brief = String(req.body?.brief || "");
    // 客户端读取 /agents/status 失败时会省略 agent；这里始终以服务端配置为
    // 权威默认值，禁止因为一次辅助接口失败就静默切到 demo。
    const agent = String(
      req.body?.agent || loadAgentSettings().defaultAgent || "demo",
    ) as AgentId;
    const useExisting = Boolean(req.body?.useExisting);
    const formAnswersText = String(req.body?.formAnswersText || "");
    const templateId = req.body?.templateId
      ? String(req.body.templateId)
      : undefined;
    const scopeBrief = String(req.body?.scopeBrief || "").trim();
    const prototypeDigest = String(req.body?.prototypeDigest || "").trim();
    let scopeTitles = Array.isArray(req.body?.scopeTitles)
      ? (req.body.scopeTitles as unknown[])
          .map((s) => String(s || "").trim())
          .filter(Boolean)
      : [];
    const allScopeTitles = Array.isArray(req.body?.allScopeTitles)
      ? (req.body.allScopeTitles as unknown[])
          .map((s) => String(s || "").trim())
          .filter(Boolean)
      : scopeTitles;

    if (kind !== "requirements" && kind !== "prd" && kind !== "prototype") {
      return res.status(400).json({ error: "kind 无效" });
    }
    if (!brief.trim() && !scopeBrief && !prototypeDigest) {
      return res.status(400).json({ error: "请填写 Brief" });
    }
    if (
      !["hermes", "deepseek", "kimi", "glm", "qwen", "codex", "cursor", "harness", "codebuddy", "openclaw", "demo"].includes(
        agent,
      )
    ) {
      return res.status(400).json({ error: "不支持的 Agent" });
    }

    const clientAbort = new AbortController();
    const jobs=new GenerationJobs(getDb());
    if(jobs.get(generationId,generationJobScope(req)))return res.status(409).json({error:'该任务已存在，请从后台任务恢复进度，不要重复生成',generationId});
    try{jobs.create(generationId,generationJobScope(req),kind,clientAbort);}catch{return res.status(409).json({error:'无法创建任务：任务标识已使用或存储暂不可用，请检查后台任务'});}
    let lastTick=0;
    const send=(payload:any)=>{
      if(payload.type==='tick'&&Date.now()-lastTick<2000)return;
      if(payload.type==='tick')lastTick=Date.now();
      const event=jobs.append(generationId,payload);
      if(!res.destroyed&&!res.writableEnded)res.write(`data: ${JSON.stringify(event)}\n\n`);
    };
    res.setHeader('Content-Type','text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control','no-cache, no-transform');
    res.flushHeaders?.();
    send({type:'job_created',generationId,kind,projectId:req.params.projectId});
    const runGenerate = async () => {
    const contextStartedAt = Date.now();
    const existingDoc = getDocument(req.params.projectId, kind);
    const baseRevision = documentBaseRevision(existingDoc);
    const existingContent =
      kind === "prd" && existingDoc?.content?.trim()
        ? migrateLegacyPrdImpactScopeSection(
            existingDoc.content,
            allScopeTitles,
          )
        : existingDoc?.content;
    const canMergeScopedPrd =
      kind === "prd" &&
      useExisting &&
      scopeTitles.length > 0 &&
      Boolean(existingContent?.trim());

    let skillContent:string;
    try {
    const systemSkill=req.body?.systemSkill===true&&!isNativeSkillId(templateId)?resolveExecutionSkill(kind,req.user!.id,templateId):null;
    if(systemSkill&&req.body.systemSkillVersion&&systemSkill.receipt.version!==req.body.systemSkillVersion)throw new Error('Skill 已更新，请重新执行以使用最新版本');
    skillContent = systemSkill ? systemSkill.content : resolveSkillContent(
      req.params.projectId,
      kind,
      templateId,
      req.user!.id,
      agent,
    );
    }catch(error){send({type:'error',code:'SKILL_LOAD_FAILED',generationId,message:error instanceof Error?error.message:'Skill 加载失败'});jobs.finish(generationId);return;}

    const related: {
      requirements?: string;
      prd?: string;
      scopeBrief?: string;
      prototypeDigest?: string;
      prdConversationContext?: string;
      scopeTitles?: string[];
    } = {};
    let expectedPrdScopeTitles = scopeTitles;
    if (kind === "prd") {
      const reqRow = getDocument(req.params.projectId, "requirements");
      if (reqRow?.content) {
        related.requirements = reqRow.content;
        // PRD 面板的整份生成不会显式传 scopeTitles。此时仍应以需求文档
        // 中的影响范围为输出契约，否则 Hermes 偶尔返回“功能说明”等
        // 通用标题时，预览无法按影响范围找到对应章节。
        if (!expectedPrdScopeTitles.length) {
          expectedPrdScopeTitles = parseImpactScopeTitles(reqRow.content);
        }
      }
    }
    if (kind === "prototype") {
      const prdRow = getDocument(req.params.projectId, "prd");
      if (prdRow?.content) {
        const prototypeScopes = scopeTitles.length
          ? scopeTitles
          : allScopeTitles;
        related.prd = scopeTitles.length ? slicePrdForScopes(prdRow.content, prototypeScopes) : prdRow.content;
      }
    }
    if (kind === "prd") {
      // 需求描述优先于原型摘要（前端同一请求只应传其一）
      if (scopeBrief) related.scopeBrief = scopeBrief;
      else if (prototypeDigest) related.prototypeDigest = prototypeDigest;
      if (expectedPrdScopeTitles.length) {
        related.scopeTitles = expectedPrdScopeTitles;
      }
    }

    if (kind === "prd" && (scopeBrief || prototypeDigest)) {
      related.prdConversationContext = await loadPrdConversationContext(req.params.projectId, expectedPrdScopeTitles);
    }

    let effectiveBrief =
      brief.trim() ||
      (scopeBrief
        ? "请根据需求描述生成/更新 PRD"
        : prototypeDigest
          ? "请根据当前页面原型结构生成/更新 PRD"
          : "");
    if(kind==='prototype'){
      const combined=effectiveBrief+'\n'+formAnswersText;
      const selected=embeddedStyleReference(combined);
      const platform=stylePlatform(combined);
      if(templateId!==FREE_PROTOTYPE_DESIGN_ID&&templateId!==SCREENSHOT_RECONSTRUCTION_ID&&(selected.id||selected.name)){const style=await resolvePrototypeStyle(req.user!.id,platform,selected.id,selected.id?undefined:selected.name,agent);
      effectiveBrief=replaceEmbeddedStyle(effectiveBrief,mappedPrototypeStyle(style,platform,null).prompt);}
    }
    // One semantic decision supplies both generation and acceptance; no second classifier.
    const semanticTask = kind === 'prototype' || req.body?.modelPolicy === 'auto'
      ? await resolvePrototypeTaskDecision({agent,onTiming:sample=>{try{new GenerationTimingStore(getDb()).record('prototype:'+agent,sample.inline?'task-plan-inline':sample.cacheHit?'task-plan-cache':'task-plan',sample.elapsedMs);}catch{}},reuse:kind==='prototype'?{owner:req.user!.id,projectId:req.params.projectId,workspace:req.cloudDataBase||'local',baseRevision,contextRevision:JSON.stringify([req.body?.templateId,req.body?.styleId,req.body?.modelPolicy])}:undefined,task:effectiveBrief+'\n'+formAnswersText,scopes:scopeTitles,baseHtml:existingContent,prd:related.prd,selectedSkill:skillContent,signal:clientAbort.signal}) : null;
    const interactionTargets=listPrototypeSurfacesDeep(existingContent||'').filter(surface=>!scopeTitles.length||scopeTitles.includes(surface.scope||'')).map(surface=>surface.id||'');
    const prototypeEditPlan=resolvePrototypeEditPlan(existingContent||'',interactionTargets,kind==='prototype'?semanticTask:null,scopeTitles);
    const { full:basePrompt } = composePrompt(
      kind,
      effectiveBrief,
      useExisting ? (kind==='prototype'?scopedPrototypeContext(existingContent||'',scopeTitles):kind==='prd'&&scopeTitles.length?slicePrdForScopes(existingContent||'',scopeTitles):existingContent) : undefined,
      formAnswersText || undefined,
      skillContent,
      related,
      req.user!.id,
    );

    const full=basePrompt+'\n'+prototypeEditPlanPrompt(prototypeEditPlan);
    send({ type: "generation_started", generationId, baseRevision, startedAt: nowIso() });

    const genMode = parseGenerationModeFromText(
      `${brief}\n${formAnswersText}\n${effectiveBrief}`,
    );

    const executionPlan=generationExecutionPlan({agent,configuredModel:agent==='demo'?undefined:loadAgentSettings()[agent]?.model,automatic:req.body?.modelPolicy==='auto',aiComplexity:semanticTask?.complexity,brief:effectiveBrief,scopes:scopeTitles,mode:genMode||'free',hasBase:Boolean(existingContent)});
    const plan = buildGenerateLogicPlan({
      kind,
      useExisting,
      fromBrief: Boolean(scopeBrief),
      fromPrototype: Boolean(prototypeDigest),
      mergeScopes: canMergeScopedPrd,
      generationMode: genMode,
    });
    const logic = createLogicTracker(send, plan.steps, { title: plan.title,timingStore:new GenerationTimingStore(getDb()),profile:`${agent}:${executionPlan.model||''}:${kind}:${genMode}` });

    let artifactContent: string | null = null;
    let fileWorkspace:PrototypeSourceWorkspace|undefined;
    let streamStarted = false;

    try {
      logic.start("digest", "正在准备上下文…");
      logic.done("digest", undefined, Date.now() - contextStartedAt);
      if (kind === "prototype") {
        logic.start("mode", `输出协议：${executionPlan.protocol}；目标范围：${executionPlan.scopes.join("、")||"当前需求"}；模型：${executionPlan.model||agent}`);
        send({type:"generation_plan",generationId,plan:executionPlan});
        logic.done("mode");
        if (genMode === "library") {
          logic.start("library", "匹配原型库…");
        }
        if (genMode === "free") {
          logic.start("ai", "AI 自由生成中…");
        } else {
          logic.start("map", "AI 正在转化为系统组件…");
        }
      } else {
        logic.start("ai", "AI 生成中…");
      }

      const measuredRun=(options:Parameters<typeof runGeneration>[0])=>runMeteredAgent({...options,model:executionPlan.model,fastEdit:options.fastEdit??executionPlan.complexity==='light'},req.user!.id,generationId);
      const forwardGenerationEvent = (event: GenerateEvent) => {
        if(event.type==='tick')logic.flush();
        if (event.type === "delta" && !streamStarted) {
          streamStarted = true;
          if (kind === "prototype" && genMode !== "free") {
            logic.start("map", "AI 开始输出…");
          } else {
            logic.start("ai", "AI 开始输出…");
          }
        }
        // PRD 原始产物可能尚未带影响范围同名标题。先在服务端完成
        // 标题规范化、Skill 校验与范围合并，再把最终正文推给预览。
        if (!(kind === "prd" && event.type === "artifact")) {
          send(event);
        }
      };
      if (kind === "prototype" && agent !== "demo") {
        fileWorkspace=preparePrototypeSourceWorkspace({projectId:req.params.projectId,runId:generationId,baseRevision,currentHtml:existingContent,task:full,userIntent:effectiveBrief,editPlan:prototypeEditPlan,generationMode:genMode||'free',prd:related.prd,allowedScopes:scopeTitles,completeFileDelivery:true,allowMissingSurfaceCreation:true});
        let failed=false;let deliveredArtifact:string|undefined;
        for await(const event of measuredRun({agent,kind,prompt:buildPrototypeSourceWorkspacePrompt(fileWorkspace),brief:effectiveBrief,cwd:fileWorkspace.root,directSourceWorkspace:true,signal:clientAbort.signal,timeoutMs:AGENT_GENERATION_TIMEOUT_MS,streamOnly:true})){
          if(event.type==='error')failed=true;
          if(event.type==='artifact')deliveredArtifact=event.content;
          if(event.type!=='artifact'&&event.type!=='end'&&event.type!=='delta')forwardGenerationEvent(event);
        }
        if(failed)throw new Error('隔离文件修改未完成，正式原型保持不变');
        const candidate=validatePrototypeWorkspaceDelivery(fileWorkspace,deliveredArtifact);
        if(!candidate.ok)throw new Error(candidate.reason);
        artifactContent=candidate.html;
      } else if (kind === "prototype") {
        // 原型验收与自动纠错均发生在写入之前，所有 Agent 共用此路径。
        // 不把未经校验的 artifact 推给预览，也不因落库冲突重放生成。
        let cache:GenerationArtifactCache|undefined;
        if(['deepseek','kimi','qwen','glm','demo'].includes(agent)){try{cache=new GenerationArtifactCache(getDb());}catch{}}
        const cacheKey=generationCacheKey({projectId:req.params.projectId,baseRevision,cloud:req.cloudDataBase||'',kind,agent,settings:agent==='demo'?null:loadAgentSettings()[agent],mode:genMode,executionPlan,scopes:scopeTitles,prompt:full,environmentModels:[process.env.DEEPSEEK_MODEL,process.env.KIMI_MODEL,process.env.QWEN_MODEL,process.env.GLM_MODEL]});
        const generationOptions:Parameters<typeof runValidatedPrototypeGeneration>[0]={
          cache:cache?{get:()=>cache!.get(req.user!.id,cacheKey),put:content=>cache!.put(req.user!.id,cacheKey,content),delete:()=>cache!.delete(req.user!.id,cacheKey)}:undefined,
          prompt: full,
          timeoutMs: AGENT_GENERATION_TIMEOUT_MS,
          signal: clientAbort.signal,
          generate: (prompt, timeoutMs) => measuredRun({
            agent, kind, prompt, brief, related, timeoutMs, signal: clientAbort.signal,
          }),
          onEvent: forwardGenerationEvent,
          onRetry: (reason) => {
            streamStarted = false;
            logic.start(genMode === "free" ? "ai" : "map",
              `生成内容需要修正：${reason}。正在进行唯一一次自动纠错…`);
          },
          validate: async content => {
            // Demo/legacy artifact delivery uses the same raw HTML policy.
            // No structure/appearance acceptance, source merging or dependency repair.
            return normalizePrototypeForAcceptance(sanitizePrototypeCandidateSource(content));
          },
        };
        if(cache&&genMode==='components'&&!useExisting&&scopeTitles.length>1){
          const promptFor=(scope:string)=>composePrompt(kind,`${effectiveBrief}\n本次并行任务仅交付页面「${scope}」及其所属弹窗，禁止返回其他页面。必须返回 pages/blocks JSON。`,undefined,formAnswersText,skillContent,{...related,prd:slicePrdForScopes(related.prd||'', [scope]),scopeTitles:[scope]},req.user!.id).full;
          const combined=await parallelComponentGeneration({scopes:scopeTitles,promptFor,generate:generationOptions.generate,timeoutMs:AGENT_GENERATION_TIMEOUT_MS,signal:clientAbort.signal,
            cacheFor:scope=>new GenerationPageCheckpoints(getDb()).cache(req.user!.id,cacheKey,generationCacheKey([scope,promptFor(scope)])),
            onProgress:(scope,message)=>{logic.flush();send({type:'tick',elapsedSec:0,message:`${scope}：${message}`});},
          });
          artifactContent=await generationOptions.validate(combined);
        }else artifactContent=await runValidatedPrototypeGeneration(generationOptions);
      } else {
        for await (const event of measuredRun({
          agent,
          kind,
          prompt: full,
          brief,
          related,
          signal: clientAbort.signal,
          // 使用统一生成时限，超时后结束流并恢复弹窗操作。
          timeoutMs: AGENT_GENERATION_TIMEOUT_MS,
        })) {
          forwardGenerationEvent(event);
          if (event.type === "artifact") artifactContent = event.content;
        }
      }

      if (artifactContent != null) {
        if (kind === "prd" && expectedPrdScopeTitles.length) {
          const store = getCloudBridge();
          const rawBindings = store ? store.scopeBindingsJson :
            (getDb().prepare("SELECT bindings_json AS value FROM scope_bindings WHERE project_id = ?")
              .get(req.params.projectId) as {value:string}|undefined)?.value;
          artifactContent = normalizeBoundPrdHeadings(artifactContent, expectedPrdScopeTitles,
            parseBindingsJson(rawBindings || "[]").bindings);
          artifactContent = ensureScopedPrdHeading(
            artifactContent,
            expectedPrdScopeTitles,
          );
        }
        const generatedArtifact = artifactContent;
        if (kind === "prototype" && genMode !== "free") {
          logic.done("map");
          logic.done("free");
          logic.done("merge");
          logic.done("library");
        } else {
          logic.done("ai");
        }

        if (kind === "prd" && expectedPrdScopeTitles.length) {
          const skillFormat = validateGeneratedPrdSkillFormat(
            generatedArtifact,
            expectedPrdScopeTitles,
            prototypeDigest,
            skillContent,
          );
          if (!skillFormat.ok) {
            const message = `生成结果未遵循 PRD Skill：${skillFormat.errors
              .slice(0, 5)
              .join("；")}；未覆盖正式 PRD`;
            send({ type: "error", message });
            logic.fail("save", message);
            res.end();
            return;
          }
        }

        let toSave = artifactContent;
        // PRD + 指定影响范围：只合并对应章节，禁止整份覆盖其它已有内容
        if (
          canMergeScopedPrd
        ) {
          logic.start("merge", "按影响范围合并章节…");
          const missingScopeTitles = scopeTitles.filter(
            (title) => !extractGeneratedScopeChapter(generatedArtifact, title),
          );
          if (missingScopeTitles.length) {
            const message = `生成结果未包含所选影响范围章节：${missingScopeTitles.join("、")}；本次未保存，其他范围未改动`;
            send({ type: "error", message });
            logic.fail("merge", message);
            res.end();
            return;
          }
          if (prototypeDigest || scopeBrief) {
            const missing = missingPrdSubsections(existingContent!, generatedArtifact, scopeTitles);
            if (missing.length) {
              const message = '生成结果遗漏原有小节：' + missing.slice(0, 6).join('、') + '；为保留未涉及内容，本次未覆盖正式 PRD，请重试';
              send({type:'error',message});
              logic.fail('merge',message);
              return;
            }
          }
          toSave = mergePrdByScopeTitles(
            existingContent!,
            artifactContent,
            scopeTitles,
          );
          logic.done("merge", "已合并选定章节");
        }

        if (kind === "prd") {
          const isCurrentScopeOnly =
            canMergeScopedPrd &&
            allScopeTitles.length > scopeTitles.length;
          const validation = isCurrentScopeOnly
            ? validateScopedPrdImpactScopeUpdate(existingContent!, toSave)
            : validatePrdImpactScopeStructure(toSave);
          if (!validation.ok) {
            const message = `影响范围结构不完整：${validation.errors.slice(0, 4).join("；")}`;
            send({ type: "error", message });
            logic.fail("save", message);
            res.end();
            return;
          }
        }
        if (kind === "requirements" || kind === "prd") {
          toSave = embedReferencedFlows(toSave, kind, [
            brief, related.requirements || "", existingContent || "",
          ]);
        }

        let scopeSync:
          | { bindings: ReturnType<typeof parseBindingsJson>["bindings"]; navOrder: string[]; revision: number }
          | null = null;
        if (kind === "prd" || kind === "prototype") {
          const cloudStore = getCloudBridge();
          const row = cloudStore
            ? {
                revision: cloudStore.scopeBindingsRevision,
                bindingsJson: cloudStore.scopeBindingsJson,
              }
            : (getDb()
                .prepare(
                  `SELECT revision, bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?`,
                )
                .get(req.params.projectId) as
                | { revision: number; bindingsJson: string }
                | undefined);
          const prev = parseBindingsJson(row?.bindingsJson || "[]");
          const synced = syncScopeBindingsFromPrototype(
            related.requirements || "",
            kind === "prd" ? toSave : related.prd || "",
            kind === "prototype"
              ? toSave
              : getDocument(req.params.projectId, "prototype")?.content || "",
            prev,
          );
          scopeSync = { ...synced, bindings:kind==='prototype'?synced.bindings.map(binding=>!scopeTitles.length||scopeTitles.includes(binding.title||'')?{...binding,prototypeMode:'ai' as const}:binding):synced.bindings, revision: (row?.revision || 0) + 1 };
          toSave =
            kind === "prd"
              ? stampPrdScopeIds(toSave, synced.bindings)
              : toSave;
        }

        let acceptedPrototypeDigest:string|undefined;
        if(kind==='prototype'){
          if(!fileWorkspace)toSave=normalizePrototypeForAcceptance(toSave,existingContent||'');
          await preparePrototypeForSave(toSave,{preserveSource:Boolean(fileWorkspace),generatedSession:generatedPreviewSession,onPerformance:recordPrototypePreviewTiming,validationMode:"scope",editPlan:prototypeEditPlan,scopes:scopeTitles,signal:clientAbort.signal});
          acceptedPrototypeDigest=prototypeContentDigest(toSave);
        }
        clientAbort.signal.throwIfAborted();
        logic.start("save", "正在保存…");
        const recoveryBinding=scopeSync?{bindings:scopeSync.bindings,navOrder:scopeSync.navOrder,revision:scopeSync.revision-1}:undefined;
        send({type:'artifact',content:toSave,binding:recoveryBinding});
        const cloudStore = getCloudBridge();
        let document = cloudStore
          ? saveDocumentContent(
              req.params.projectId,
              kind,
              toSave,
              req.user!.id,
              { expectedRevision: baseRevision,acceptedPrototypeDigest },
            )
          : commitLocalDocumentMutation({
              projectId: req.params.projectId,
              userId: req.user!.id,
              writes: [
                {
                  type: kind,
                  content: toSave,
                  expectedRevision: baseRevision,
                  acceptedPrototypeDigest,
                },
              ],
              binding: scopeSync
                ? {
                    bindingsJson: serializeBindingsJson(
                      scopeSync.bindings,
                      scopeSync.navOrder,
                    ),
                    expectedRevision: scopeSync.revision - 1,
                  }
                : null,
            }).documents[0]!;
        // Deliver the complete merged draft before cloud I/O. The client retains it
        // until a saved event confirms the server revision.
        send({ type: "artifact", content: document.content,binding:recoveryBinding });
        if (cloudStore) {
          logic.start("save", "正在同步云端，连接中断时自动重连…");
          if (scopeSync) {
            bridgeSaveScopeBindings(
              serializeBindingsJson(scopeSync.bindings, scopeSync.navOrder),
              scopeSync.revision - 1,
            );
          }
          await flushCloudDocumentPuts(cloudStore);
          const committed=bridgeGetDocument(req.params.projectId,kind);
          if(!committed)throw new Error('云端保存确认缺少文档');
          document={...document,...committed};
          if(document.content!==toSave)send({type:'artifact',content:document.content,binding:recoveryBinding});
        }
        logic.done("save", generatedPreviewSession.unavailable ? UNVERIFIED_PREVIEW_NOTICE : "已保存");
        addActivity(
          req.params.projectId,
          req.user!.id,
          "AI 生成",
          `${kind === "requirements" ? "需求分析" : kind === "prd" ? "PRD" : "原型"} · ${agent}`,
        );
        send({
          type: "saved",
          ...(generatedPreviewSession.unavailable ? {warning:UNVERIFIED_PREVIEW_NOTICE,browserVerified:false} : {}),
          ...(kind==='prototype'?{acceptance:{planId:prototypeEditPlan.interactions?.planId,recognition:prototypeEditPlan.interactions?.recognition||'unavailable',source:'passed',browser:generatedPreviewSession.unavailable?'unverified':'passed',plannedInteractions:'not-run',verificationLevel:'delivery',saved:true}}:{}),
          generationId,
          revision: document.revision,
          updatedAt: document.updatedAt,
        });
      } else {
        logic.settle({ saved: false, saveDetail: "未得到可保存内容" });
      }
    } catch (err) {
      logic.failRunning(err instanceof Error ? err.message : String(err));
      send({
        type: "error",
        generationId,
        message: err instanceof Error ? err.message : String(err),
      });
    }

    jobs.finish(generationId);
    if(!res.writableEnded)res.end();
    }; // end runGenerate

    if (req.cloudDataBase && req.cloudToken && req.user) {
      try {
        const store = await loadCloudBridgeStore(
          req.cloudDataBase,
          req.cloudToken,
          req.user,
          req.params.projectId,
        );
        await runWithCloudBridge(store, runGenerate);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        send({type:'error',generationId,message:msg||'云端数据桥接失败'});jobs.finish(generationId);if(!res.writableEnded)res.end();
      }
    } else {
      try{await runGenerate();}catch(error){send({type:'error',generationId,message:error instanceof Error?error.message:String(error)});jobs.finish(generationId);if(!res.writableEnded)res.end();}
    }
    jobs.finish(generationId);
    if(!res.writableEnded)res.end();
  },
);
