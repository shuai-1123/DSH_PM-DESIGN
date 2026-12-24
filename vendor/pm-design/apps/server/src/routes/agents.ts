import {xiaopAgentRequest} from '../xiaopAgentContext.js';
import {readNativeSkill} from '../nativeSkills.js';
import {assertNativeSkillUse} from '../nativeSkillUses.js';
import {nativeSkillUsesForUser,saveNativeSkillUses} from '../nativeSkillUses.js';
import {listNativeSkills} from '../nativeSkills.js';
import {createDrawingChatHandler} from './drawingChat.js';
import {ADDITIONAL_API_PROVIDERS,type AdditionalApiProvider} from '../../../shared/apiProviders.js';
import {apiProviderSummary} from '../agents/apiProviders.js';
import { Router } from "express";
import { authMiddleware } from "../auth.js";
import {
  detectAgents,
  getAgentRuntimeBanner,
  invalidateDetectCache,
} from "../agents/detect.js";
import { applyCliModel } from "../agents/models.js";
import { getDeepSeekCredentialSummary } from "../agents/deepseek.js";
import { updateStoredDeepSeekSecret,updateStoredApiSecret } from "../agents/secrets.js";
import {
  loadAgentSettings,
  saveAgentSettings,
  type AgentId,
} from "../agents/settings.js";

export const agentsRouter = Router();
agentsRouter.use(authMiddleware);
agentsRouter.use(xiaopAgentRequest);
agentsRouter.get('/skills', (req,res) => {try{const uses=nativeSkillUsesForUser(req.user!.id);res.json({skills:listNativeSkills().map(skill=>({...skill,usages:uses.get(skill.id)||[]}))});}catch{res.status(500).json({error:'无法读取本机 Skill，请重试'});}});
agentsRouter.get('/skills/:skillId/execution',(req,res)=>{try{const kind=String(req.query.kind||'');assertNativeSkillUse(req.user!.id,req.params.skillId,kind);const skill=readNativeSkill(req.params.skillId,String(req.query.agent||'codex'));res.set('Cache-Control','no-store');res.json({skill:{id:req.params.skillId,name:skill.name,kind,content:skill.content}});}catch(e){res.status(400).json({error:e instanceof Error?e.message:'本机 Skill 读取失败'});}});
agentsRouter.put('/skills/:skillId/usages',(req,res)=>{
 try{const skill=listNativeSkills().find(skill=>skill.id===req.params.skillId);if(!skill)return void res.status(404).json({error:'本机 Skill 已移除，请刷新列表'});
  const usages=saveNativeSkillUses(req.user!.id,skill.id,req.body?.usages);res.json({skill:{...skill,usages}});
 }catch(error){res.status(400).json({error:error instanceof Error?error.message:'用途保存失败'});}
});
agentsRouter.post("/drawings/chat",createDrawingChatHandler());

agentsRouter.get("/configuration", (_req, res) => {
  const settings = loadAgentSettings();
  const runtime = getAgentRuntimeBanner();
  const credentials = { deepseek: getDeepSeekCredentialSummary(),...Object.fromEntries(Object.keys(ADDITIONAL_API_PROVIDERS).map(id=>[id,apiProviderSummary(id as AdditionalApiProvider)])) };
  res.json({ settings, runtime, credentials });
});

agentsRouter.get("/status", async (req, res) => {
  const selected=String(req.query.agent||"");
  const onlyAgent=["xiaop","hermes","deepseek", "kimi", "glm", "qwen","codex","cursor","harness","codebuddy","openclaw"].includes(selected)?selected as AgentId:undefined;
  const agents = await detectAgents(req.query.force === "1",onlyAgent);
  const settings = loadAgentSettings();
  const runtime = getAgentRuntimeBanner();
  const credentials = { deepseek: getDeepSeekCredentialSummary(),...Object.fromEntries(Object.keys(ADDITIONAL_API_PROVIDERS).map(id=>[id,apiProviderSummary(id as AdditionalApiProvider)])) };
  res.json({ agents, settings, runtime, credentials });
});

/** 统一保存 Agent 配置；密钥单独落盘且永不回传明文。 */
agentsRouter.put("/configuration", async (req, res) => {
  const body = req.body || {};
  const input = body.settings || {};
  const next = saveAgentSettings({
    defaultAgent: input.defaultAgent,
    hermes: input.hermes,
    deepseek: input.deepseek,
    kimi: input.kimi, glm: input.glm, qwen: input.qwen,
    codex: input.codex,
    harness: input.harness,
    codebuddy: input.codebuddy,
    cursor: input.cursor,
    openclaw: input.openclaw,
  });
  const credentialInput = body.credentials?.deepseek || {};
  updateStoredDeepSeekSecret({
    apiKey:
      typeof credentialInput.apiKey === "string"
        ? credentialInput.apiKey
        : undefined,
    baseUrl:
      typeof credentialInput.baseUrl === "string"
        ? credentialInput.baseUrl
        : undefined,
    clearApiKey: credentialInput.clearApiKey === true,
  });
  for(const id of Object.keys(ADDITIONAL_API_PROVIDERS) as AdditionalApiProvider[]){
    const value=body.credentials?.[id];if(!value)continue;
    updateStoredApiSecret(id,{apiKey:typeof value.apiKey==='string'?value.apiKey:undefined,baseUrl:typeof value.baseUrl==='string'?value.baseUrl:undefined,clearApiKey:value.clearApiKey===true});
  }
  invalidateDetectCache();
  // Persist first; slow CLI login/model probes are refreshed independently by the UI.
  res.json({
    settings: next,
    agents: [],
    detectionPending: true,
    credentials: { deepseek: getDeepSeekCredentialSummary(),...Object.fromEntries(Object.keys(ADDITIONAL_API_PROVIDERS).map(id=>[id,apiProviderSummary(id as AdditionalApiProvider)])) },
    message: "Agent 配置已保存",
  });
});

agentsRouter.put("/settings", (req, res) => {
  const body = req.body || {};
  const next = saveAgentSettings({
    defaultAgent: body.defaultAgent,
    hermes: body.hermes,
    deepseek: body.deepseek,
    kimi: body.kimi, glm: body.glm, qwen: body.qwen,
    codex: body.codex,
    harness: body.harness,
    codebuddy: body.codebuddy,
    cursor: body.cursor,
    openclaw: body.openclaw,
    lastError: body.lastError === "" ? "" : undefined,
  });
  invalidateDetectCache();
  res.json({ settings: next });
});

/** 切换默认 Agent 和/或某个 CLI 的模型 */
agentsRouter.put("/selection", async (req, res) => {
  const body = req.body || {};
  const patch: Parameters<typeof saveAgentSettings>[0] = {};

  if (body.defaultAgent) {
    patch.defaultAgent = String(body.defaultAgent) as AgentId;
  }

  const agent = String(body.agent || "") as Exclude<AgentId, "demo"> | "";
  const model = body.model != null ? String(body.model).trim() : undefined;
  const applyToCli = Boolean(body.applyToCli);

  if (
    agent === "hermes" ||
    agent === "deepseek" || agent === "kimi" || agent === "glm" || agent === "qwen" ||
    agent === "codex" ||
    agent === "codebuddy" || agent === "harness" || agent === "cursor" ||
    agent === "openclaw"
  ) {
    if (model !== undefined) {
      patch[agent] = { ...loadAgentSettings()[agent], model };
    }
  }

  const settings = saveAgentSettings(patch);

  // 仅切换默认智能体：不重新 which/探测模型（可省数秒），直接用缓存
  const onlySwitchDefault =
    Boolean(body.defaultAgent) &&
    !agent &&
    model === undefined &&
    !applyToCli;

  if (onlySwitchDefault) {
    return res.json({ settings, message: "已设为默认智能体" });
  }

  invalidateDetectCache();
  let cliMessage = "";

  if (
    applyToCli &&
    model &&
    (agent === "hermes" ||
      agent === "deepseek" || agent === "kimi" || agent === "glm" || agent === "qwen" ||
      agent === "codex" ||
      agent === "codebuddy" || agent === "harness" || agent === "cursor" ||
      agent === "openclaw")
  ) {
    const result = await applyCliModel(agent, settings[agent].command, model);
    cliMessage = result.message;
    if (!result.ok) {
      return res.status(400).json({ error: result.message, settings });
    }
  }

  const agents = await detectAgents(true);
  res.json({ settings, agents, message: cliMessage || "已保存" });
});
