#!/usr/bin/env node
// HARNESS_STUDIO_PAGE_TOOLS
import {studioPageTools,saveStudioPage} from './studio-pages.mjs';
import readline from "node:readline";
import {prototypeHtmlDocuments} from "./prototype-documents.mjs";
import { randomUUID, createHash } from "node:crypto";

const CONFIGURED_BASE_URL = String(process.env.PM_DESIGN_BASE_URL || "").replace(/\/+$/, "");
const CONFIGURED_TOKEN = String(process.env.PM_DESIGN_TOKEN || "").trim();
const LOCAL_CANDIDATES = [...new Set([
  CONFIGURED_BASE_URL,
  
  
  
  
].filter(Boolean))];
let baseUrl = CONFIGURED_BASE_URL;
let token = CONFIGURED_TOKEN;
let useConfiguredToken = Boolean(CONFIGURED_TOKEN);
let connectedUser = null;
let workspace = null;
let handoffBase = null;
let discoveryPromise = null;
const PLUGIN_VERSION='0.5.2';
let clientCapabilities={};
const clientRequests=new Map();
function clientRequest(method,params){const id='pm-design:'+randomUUID();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{clientRequests.delete(id);reject(new Error('Skill 选择超时，请重新发起；未开始生成'));},120000);clientRequests.set(id,{resolve,reject,timer});process.stdout.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');});}

const previews=new Map();
const candidateKey=(projectId,documents,operation)=>createHash('sha256').update(JSON.stringify([projectId,Object.entries(documents).sort(([a],[b])=>a.localeCompare(b)),operation||''])).digest('hex');
const DOC_TYPES = new Set(["requirements", "prd", "prototype"]);

function result(value, isError = false) {
  return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }], isError };
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: options.signal || AbortSignal.timeout(15000),
  });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text }; }
  return { response, body };
}

async function discoverConnection(force = false) {
  if (!force && baseUrl && token) return { baseUrl, token, user: connectedUser };
  if (!force && discoveryPromise) return discoveryPromise;
  discoveryPromise = (async () => {
    const failures = [];
    for (const candidate of LOCAL_CANDIDATES) {
      try {
        const health = await fetchJson(`${candidate}/api/health`);
        if (!health.response.ok || !health.body?.ok) continue;
        if (useConfiguredToken && CONFIGURED_TOKEN) {
          baseUrl = candidate;
          token = CONFIGURED_TOKEN;
          connectedUser = null;
          return { baseUrl, token, user: connectedUser };
        }
        if (!['127.0.0.1', 'localhost', '::1'].includes(new URL(candidate).hostname)) continue;
        const handoff = await fetchJson(`${candidate}/api/auth/local-plugin-session`, {
          headers: { "X-PM-Design-Plugin": "agent-plugin" },
        });
        if (!handoff.response.ok || !handoff.body?.token) {
          failures.push(handoff.body?.error || `${candidate} 未提供插件会话`);
          continue;
        }
        baseUrl = String(handoff.body.baseUrl || candidate).replace(/\/+$/, "");
        token = String(handoff.body.token).trim();
        connectedUser = handoff.body.user || null;
        workspace = handoff.body.workspace || null;
        handoffBase = candidate;
        return { baseUrl, token, user: connectedUser };
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }
    }
    throw new Error(
      failures.find((item) => /登录|会话/.test(item)) ||
      "无法连接当前 DSH 插件管理的 PM Design 服务。请回到插件内确认登录和连接状态；无需启动独立 PM Design。",
    );
  })();
  try {
    return await discoveryPromise;
  } finally {
    discoveryPromise = null;
  }
}

function contextKey(base, user, team) {
  return JSON.stringify([base, user?.id, user?.edition, team?.teamId, team?.serverId]);
}
async function verifyWriteContext() {
  if(useConfiguredToken) throw new Error('写入需跟随 PM Design 当前工作空间，请取消固定插件令牌并在应用中选择个人版或团队');
  if(!handoffBase) throw new Error('缺少当前插件工作空间会话，请在 DSH 插件内重新连接');
  const latest=await fetchJson(`${handoffBase}/api/auth/local-plugin-session`,{headers:{"X-PM-Design-Plugin":"agent-plugin"}});
  if(!latest.response.ok) throw new Error('无法确认当前插件工作空间，已停止写入，请在插件内重新连接');
  if(connectedUser?.edition==='team'&&(!workspace?.teamId||!workspace?.serverId)) throw new Error('当前服务未提供团队身份，请更新 PM Design 并重新选择团队');
  if(contextKey(baseUrl,connectedUser,workspace)!==contextKey(String(latest.body.baseUrl||handoffBase).replace(/\/+$/, ''),latest.body.user,latest.body.workspace)) throw new Error('当前团队或工作模式已切换，已停止写入，请重新查询目标需求后重试');
  token=String(latest.body.token||'');
  if(!token) throw new Error('插件会话已失效');
}
async function request(path, options = {}, retried = false) {
  await discoverConnection(retried);
  const writing = !["GET","HEAD"].includes((options.method||"GET").toUpperCase());
  if(writing) await verifyWriteContext();
  const { response, body } = await fetchJson(`${baseUrl}${path}`, {
    ...options,
    signal: options.signal || AbortSignal.timeout(path.endsWith('/documents/mutation') ? 10*60_000 : 30000),
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(options.headers || {}) },
  });
  if (response.status === 401 && !retried && !writing) {
    useConfiguredToken = false;
    baseUrl = "";
    token = "";
    connectedUser = null;
    return request(path, options, true);
  }
  if (!response.ok) {
    const error = new Error(body?.error || `PM Design 请求失败（HTTP ${response.status}）`);
    error.status = response.status;
    error.body = body;
    throw error;
  }
  return body;
}

function normalizeDocuments(input) {
  const documents = input && typeof input === "object" ? input : {};
  const out = {};
  for (const [type, content] of Object.entries(documents)) {
    if (!DOC_TYPES.has(type)) throw new Error(`不支持的文档类型：${type}`);
    if (typeof content !== "string") throw new Error(`${type} 内容必须是字符串`);
    out[type] = content;
  }
  if (!Object.keys(out).length) throw new Error("至少提供一份 requirements、prd 或 prototype 文档");
  return out;
}

async function readDocuments(projectId, types = [...DOC_TYPES]) {
  const docs = {};
  for (const type of types) {
    if (!DOC_TYPES.has(type)) throw new Error(`不支持的文档类型：${type}`);
    const body = await request(`/api/projects/${encodeURIComponent(projectId)}/documents/${type}`);
    docs[type] = body.document;
  }
  return docs;
}

function attr(tag, name) {
  const match = String(tag).match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match?.[2]?.trim() || "";
}

// Page identity is semantic, not limited to a few HTML container tags.
function prototypeScreens(prototype) {
  const html=String(prototype||'').replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  const screens=[];
  for(const match of html.matchAll(/<[A-Za-z][\w:-]*\b(?:[^>"']|"[^"]*"|'[^']*')*>/g)) {
    const tag=match[0];
    if((!attr(tag,'class').split(/\s+/).includes('screen')&&attr(tag,'data-pm-surface-kind')!=='screen')||/\bdata-parent-screen\s*=/i.test(tag)||/\bdata-pm-auto-action\s*=/i.test(tag)||attr(tag,'data-pm-page-role')==='internal')continue;
    screens.push({id:attr(tag,'id'),title:attr(tag,'data-scope'),platform:attr(tag,'data-pm-platform')||null});
  }
  return screens;
}

function proposedImpactScopes(documents) {
  const titles = new Set();
  const surfaceIds = new Map();
  const platforms = new Map();
  const add = (value) => {
    const title = String(value || "").replace(/<[^>]+>/g, "").replace(/\*\*/g, "").trim();
    if (title && !/^(?:影响范围|影响功能模块|影响点|端口|平台|页面|功能说明)$/i.test(title)) titles.add(title);
  };
  const prd = String(documents.prd || "");
  for (const section of prd.matchAll(/^#{1,3}\s+影响范围[^\n]*\n([\s\S]*?)(?=^#{1,3}\s+|$(?![\s\S]))/gim)) {
    const lines = section[1].split(/\r?\n/);
    const headerIndex = lines.findIndex((line) => /影响功能模块/.test(line));
    if (headerIndex >= 0) {
      const header = lines[headerIndex].split("|").map((cell) => cell.trim()).filter(Boolean);
      const moduleIndex = header.findIndex((cell) => /影响功能模块/.test(cell));
      for (const line of lines.slice(headerIndex + 2)) {
        if (!/^\s*\|/.test(line)) continue;
        const cells = line.split("|").map((cell) => cell.trim()).filter(Boolean);
        add(cells[moduleIndex]);
      }
    } else {
      for (const line of lines) {
        const match = line.match(/^\s*(?:[-*+] |\d+[.)]\s+)(.+)$/);
        if (match) add(match[1]);
      }
    }
  }
  const requirements = String(documents.requirements || "");
  for (const section of requirements.matchAll(/^#{1,4}\s+影响范围[^\n]*\n([\s\S]*?)(?=^#{1,4}\s+|$(?![\s\S]))/gim)) {
    for (const line of section[1].split(/\r?\n/)) {
      const match = line.match(/^\s*(?:[-*+] |\d+[.)]\s+)(.+)$/);
      if (match) add(match[1]);
    }
  }
  for (const screen of prototypeScreens(documents.prototype)) {
    add(screen.title);
    if(screen.title&&screen.id)surfaceIds.set(screen.title,screen.id);
    if(screen.title&&["web","mobile"].includes(screen.platform))platforms.set(screen.title,screen.platform);
  }
  return [...titles].map((title) => ({ title, surfaceId: surfaceIds.get(title) || null, platform: platforms.get(title) || "web" }));
}

function primaryScreenIdFromPrototype(prototype, preferredId, title) {
  const html = String(prototype || "");
  const sid = String(preferredId || "").trim();
  const screens = [];
  for (const screen of prototypeScreens(html)) {
    if(screen.id)screens.push({id:screen.id,title:screen.title||screen.id});
  }
  if (sid && screens.some((screen) => screen.id === sid)) return sid;
  const want = String(title || "").trim().toLowerCase();
  if (want) {
    const hit = screens.find((screen) => String(screen.title || "").trim().toLowerCase() === want);
    if (hit) return hit.id;
  }
  if (sid) {
    const open = html.match(new RegExp(`<[^>]+\\bid=["']${sid.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}["'][^>]*>`, "i"));
    const parent = open?.[0] && attr(open[0], "data-parent-screen");
    if (parent && screens.some((screen) => screen.id === parent)) return parent;
  }
  return sid || null;
}

function repairExistingBindings(prototype, bindings) {
  const screens = prototypeScreens(prototype);
  let changed = false;
  const next = bindings.map((binding) => {
    if (!binding || binding.surfaceKind === "modal" || binding.surfaceKind === "drawer") return binding;
    const repaired = primaryScreenIdFromPrototype(prototype, binding.surfaceId, binding.title);
    if (!repaired) return binding;
    const declaredPlatform = screens.find(screen => screen.id === repaired)?.platform;
    const platform = ["web", "mobile"].includes(declaredPlatform) ? declaredPlatform : binding.platform;
    if (repaired === String(binding.surfaceId || "").trim() && platform === binding.platform) return binding;
    changed = true;
    return { ...binding, surfaceKind: "screen", surfaceId: repaired, parentScreenId: null, ...(platform ? {platform} : {}) };
  });
  return { bindings: next, changed };
}

async function buildImpactScopePlan(projectId, documents) {
  // HARNESS_CONFIRMED_SCOPE_PLAN: preserve one scope owning many pages.
  const linked=documents.prototype!==undefined?await request('/api/projects/'+encodeURIComponent(projectId)+'/harness-confirmed-structure',{method:'POST',body:JSON.stringify(documents)}):{structure:null};
  if(documents.prototype!==undefined&&linked.structure){
    const current=await request('/api/projects/'+encodeURIComponent(projectId)+'/scope-bindings');
    const plan=linked.structure,existing=current.bindings||[],created=[],next=[...existing];
    for(const scope of plan.scopes){const own=plan.pages.find(p=>p.scopeId===scope.id);const page=plan.pages.find(p=>p.scopeId===scope.id&&p.kind==='page')||plan.pages.find(p=>p.surfaceId===own.parentSurfaceId);const index=next.findIndex(b=>b.scopeId===scope.id);const binding={...(index>=0?next[index]:{}),scopeId:scope.id,title:scope.title,prdTitle:scope.title,surfaceKind:'screen',surfaceId:page.surfaceId,manual:true,source:'manual',parentScreenId:null,platform:page.platform,prototypeMode:'ai',directoryConfirmed:true};if(index<0){created.push(binding);next.push(binding);}else next[index]=binding;}
    const changed=JSON.stringify(next)!==JSON.stringify(existing);return{created,repaired:[],binding:changed?{revision:current.revision||0,bindings:next,navOrder:[...(current.navOrder||existing.map(b=>b.scopeId)),...created.map(b=>b.scopeId)]}:null};
  }
  const current = await request(`/api/projects/${encodeURIComponent(projectId)}/scope-bindings`);
  const bindings = Array.isArray(current.bindings) ? current.bindings : [];
  const repairedExisting = repairExistingBindings(documents.prototype || "", bindings);
  const existing = new Set(repairedExisting.bindings.map((item) => String(item?.title || "").trim().toLowerCase()));
  const created = proposedImpactScopes(documents).filter((item) => !existing.has(item.title.toLowerCase())).map((item) => ({
    scopeId: `scope-${randomUUID()}`, title: item.title, prdTitle: item.title,
    surfaceKind: "screen", surfaceId: item.surfaceId, manual: false,
    source: "plugin-import", parentScreenId: null, platform: item.platform, prototypeMode: "ai",
  }));
  if (!created.length && !repairedExisting.changed) return { created, binding: null, repaired: [] };
  const nextBindings = [...repairedExisting.bindings, ...created];
  return {
    created,
    repaired: repairedExisting.changed
      ? repairedExisting.bindings.filter((item, index) => (item.surfaceId !== bindings[index]?.surfaceId || item.platform !== bindings[index]?.platform)).map((item) => item.title)
      : [],
    binding: {
      revision: Number(current.revision || 0),
      bindings: nextBindings,
      navOrder: [...(Array.isArray(current.navOrder) ? current.navOrder : bindings.map((item) => item.scopeId)), ...created.map((item) => item.scopeId)],
    },
  };
}

async function workflowSkills(kind,agent='codex'){
 if(!DOC_TYPES.has(kind))throw new Error('kind 必须是 requirements、prd 或 prototype');
 const pm=await request('/api/skill-templates/options?kind='+kind);
 const choices=(pm.templates||[]).map(s=>({id:s.id,name:s.name,description:s.description||'',source:'PM Design',isDefault:s.isDefault===1}));
 const warnings=[];
 try{const native=await request('/api/agents/skills');for(const s of native.skills||[])if(s.agent===agent&&(s.usages||[]).includes(kind))choices.push({id:s.id,name:s.name,description:s.description||'',source:s.source||agent,isDefault:false});}
 catch(e){if(e.status!==404)throw e;warnings.push('当前服务未提供本机 Skill 列表，仅展示当前空间 PM Design Skill。');}
 return {choices:[...new Map(choices.map(s=>[s.id,s])).values()],warnings};
}
async function selectWorkflowSkill(args){
 const kind=String(args.kind||''),agent='codex';
 await discoverConnection();const originalContext=contextKey(baseUrl,connectedUser,workspace);
 const {choices,warnings}=await workflowSkills(kind,agent);
 if(!choices.length)throw new Error('当前任务没有可用 Skill，请先在 PM Design 设置中配置');
 let selected=String(args.skillId||''),selection='explicit';
 if(!selected&&choices.length===1){selected=choices[0].id;selection='automatic';}
 if(!selected){
  if(!clientCapabilities.elicitation || (!('form' in clientCapabilities.elicitation)&&Object.keys(clientCapabilities.elicitation).length!==0))return result({selectionRequired:true,kind,choices,warnings,instruction:'请使用 Codex 的用户选择表单显示上述名称和来源，等待用户确认后带 skillId 再调用本工具。没有表单工具时询问用户选择；禁止默认选第一项或在确认前生成。'});
  const answer=await clientRequest('elicitation/create',{...('form' in clientCapabilities.elicitation?{mode:'form'}:{}),message:'选择本次'+({requirements:'需求分析',prd:'PRD',prototype:'原型'}[kind])+'使用的 Skill',requestedSchema:{type:'object',properties:{skillId:{type:'string',title:'Skill',enum:choices.map(s=>s.id),enumNames:choices.map(s=>s.name+' · '+s.source+(s.isDefault?' · 默认':''))}},required:['skillId']}});
  if(answer.action!=='accept')return result({cancelled:true,kind,instruction:'用户取消了选择，停止本次生成，不创建文档。'});
  selected=String(answer.content?.skillId||'');selection='form';
 }
 const chosen=choices.find(s=>s.id===selected);if(!chosen)throw new Error('所选 Skill 不在当前任务候选列表中，请重新选择');
 await discoverConnection(true);if(originalContext!==contextKey(baseUrl,connectedUser,workspace))throw new Error('选择期间工作空间已切换，请在当前空间重新选择 Skill');
 let compatibility=null,resolved;
 try{resolved=await request(selected.startsWith('local-skill:')?'/api/agents/skills/'+encodeURIComponent(selected)+'/execution?kind='+kind+'&agent='+agent:'/api/skill-templates/execution?kind='+kind+'&templateId='+encodeURIComponent(selected));}
 catch(error){if(selected.startsWith('local-skill:')||error.status!==404)throw error;const legacy=await request('/api/skill-templates/'+encodeURIComponent(selected));if(!legacy.template||legacy.template.id!==selected||legacy.template.kind!==kind)throw new Error('所选 Skill 不存在或用途不匹配，请重新选择');resolved={skill:legacy.template};compatibility='legacy-exact-skill-read';}
 if(resolved.skill?.id!==selected||resolved.skill?.kind!==kind)throw new Error('服务返回的 Skill 身份与本次选择不一致，已停止生成');
 if(!resolved.skill?.content?.trim())throw new Error('所选 Skill 内容为空，停止生成');
 return result({selectionRequired:false,selection,kind,compatibility,skill:{...resolved.skill,source:chosen.source,version:createHash('sha256').update(resolved.skill.content).digest('hex').slice(0,12)},systemContract:resolved.systemContract||null,warnings,instruction:'使用本次选中的完整 Skill 正文及包内资源生成；保留系统输出、权限、范围和导入契约。不叠加另一份默认 Skill。不要执行包内脚本或上传原始 Skill 文件。'});
}

// HARNESS_APP_TOOLS
const tools = [
  ...studioPageTools,
{"name":"pm_design_search_knowledge","description":"Search authorized PM Design knowledge before generating. Optionally restrict to a project.","inputSchema":{"type":"object","required":["query"],"properties":{"query":{"type":"string"},"projectId":{"type":"string"}},"additionalProperties":false}},
{"name":"pm_design_read_knowledge","description":"Read one authorized knowledge document returned by search.","inputSchema":{"type":"object","required":["documentId"],"properties":{"documentId":{"type":"string"},"projectId":{"type":"string"}},"additionalProperties":false}},
{"name":"pm_design_list_drawings","description":"List the current PM Design workspace drawings.","inputSchema":{"type":"object","properties":{"page":{"type":"integer","minimum":1},"query":{"type":"string"}},"additionalProperties":false}},
{"name":"pm_design_read_drawing","description":"Read a saved mindmap, flowchart or board with its current revision.","inputSchema":{"type":"object","required":["drawingId"],"properties":{"drawingId":{"type":"string"}},"additionalProperties":false}},
{"name":"pm_design_update_drawing","description":"Save a complete drawing source after user authorization. Use the revision read before editing. A concurrent edit causes a conflict.","inputSchema":{"type":"object","required":["drawingId","source","revision"],"properties":{"drawingId":{"type":"string"},"source":{"type":"string"},"revision":{"type":"integer","minimum":1}},"additionalProperties":false}},
  {name:'pm_design_select_skill',description:'Before generating requirements analysis, PRD, or prototype, load current workspace Skill choices. Auto-select only one candidate; multiple candidates require a user form. Returns the selected complete Skill files and instructions. Call separately for each document kind.',inputSchema:{type:'object',required:['kind'],additionalProperties:false,properties:{kind:{type:'string',enum:['requirements','prd','prototype']},skillId:{type:'string',description:'Only supply after an explicit user selection; never invent or reuse a choice from another kind.'}}}},
  {
    name: "pm_design_health",
    description: "Check whether the local PM Design service is reachable and the plugin is configured.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "pm_design_list_projects",
    description: "List PM Design projects available to the authenticated user.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "pm_design_read_project",
    description: "Read selected formal documents, requirement description, and saved background, mindmap, flowchart and board pages with revisions from one PM Design project. Studio pages are included by default.",
    inputSchema: {
      type: "object", required: ["projectId"], additionalProperties: false,
      properties: {
        projectId: { type: "string" },
        includeStudioPages: { type: "boolean", default: true, description: "Read saved background, mindmap, flowchart and board pages plus their requirements source. Set false for a document-only operation." },
        types: { type: "array", items: { type: "string", enum: ["requirements", "prd", "prototype"] }, uniqueItems: true },
      },
    },
  },
  {
    name: "pm_design_create_project",
    description: "Manually create a new PM Design requirement before importing documents. This changes PM Design and requires user authorization.",
    inputSchema: {
      type: "object", required: ["name", "description"], additionalProperties: false,
      properties: { name: { type: "string" }, description: { type: "string" } },
    },
  },
  {
    name: "pm_design_create_impact_scope",
    description: "Manually create an impact scope inside an existing PM Design requirement before importing a PRD or prototype. This changes PM Design and requires user authorization.",
    inputSchema: {
      type: "object", required: ["projectId", "title"], additionalProperties: false,
      properties: {
        projectId: { type: "string" },
        title: { type: "string" },
        platform: { type: "string", enum: ["web", "mobile"] },
        prototypeMode: { type: "string", enum: ["ai"] },
      },
    },
  },
  {
    name: "pm_design_preview_import",
    description: "Compare generated documents with a target PM Design project without saving anything.",
    inputSchema: {
      type: "object", required: ["projectId", "documents", "baseRevisions"], additionalProperties: false,
      properties: {
        projectId: { type: "string" },
        documents: { type: "object", properties: { requirements: { type: "string" }, prd: { type: "string" }, prototype: { type: "string" } }, additionalProperties: false },
        baseRevisions: { type:"object", description:"Revisions read BEFORE generating these documents; never substitute current revisions for a stale candidate.", additionalProperties:{type:"integer",minimum:0} },
        prototypeScope: {type:"object",description:"Required when importing a prototype. Use scopes for confirmed impact scopes, including existing-page edits and new pages. surfaceIds is optional for explicitly targeted edits; never require a separate page-range selection. wholeDocument requires explicit whole-document authorization.",additionalProperties:false,properties:{surfaceIds:{type:"array",items:{type:"string"}},scopes:{type:"array",items:{type:"string"}},allowMissingSurfaceCreation:{type:"boolean"},wholeDocument:{type:"boolean"}}},
        operation: { type: "string", enum: ["css-repair"] },
      },
    },
  },
  {
    name: "pm_design_import_documents",
    description: "Commit the EXACT verified candidate after user authorization. Preferred arguments: projectId and previewId ONLY. The full document is already cached from preview_import; do not generate or retransmit it. Optional documents must be byte-identical and are never silently accepted if changed.",
    inputSchema: {
      type: "object", required: ["projectId", "previewId"], additionalProperties: false,
      properties: {
        projectId: { type: "string" },
        documents: { type: "object", properties: { requirements: { type: "string" }, prd: { type: "string" }, prototype: { type: "string" } }, additionalProperties: false },
        previewId: {type:"string",description:"Receipt returned by preview_import for these exact documents."},
        operation: { type: "string", enum: ["css-repair"] },
      },
    },
  },
];

async function callTool(name, args = {}) {
  if(studioPageTools.some(tool=>tool.name===name)){await discoverConnection(!useConfiguredToken);return result(await saveStudioPage(name,args,{request,uuid:randomUUID}));}
  if(name==='pm_design_select_skill')return selectWorkflowSkill(args);
  // Refresh once per operation so a workspace switch cannot leave a cached destination.
  await discoverConnection(!useConfiguredToken);
  if(name==='pm_design_search_knowledge')return result(await request((args.projectId?'/api/projects/'+encodeURIComponent(args.projectId)+'/knowledge':'/api/knowledge')+'/search?q='+encodeURIComponent(args.query)));
  if(name==='pm_design_read_knowledge')return result(await request((args.projectId?'/api/projects/'+encodeURIComponent(args.projectId)+'/knowledge':'/api/knowledge')+'/docs/'+encodeURIComponent(args.documentId)));
  if(name==='pm_design_list_drawings')return result(await request('/api/drawings?page='+Math.max(1,args.page||1)+'&q='+encodeURIComponent(args.query||'')));
  if(name==='pm_design_read_drawing')return result(await request('/api/drawings/'+encodeURIComponent(args.drawingId)));
  if(name==='pm_design_update_drawing')return result(await request('/api/drawings/'+encodeURIComponent(args.drawingId),{method:'PATCH',body:JSON.stringify({source:args.source,revision:args.revision})}));
  if (name === "pm_design_health") {
    await request("/api/projects");
    const connection = await discoverConnection();
    const { response, body } = await fetchJson(`${connection.baseUrl}/api/health`);
    if (!response.ok) throw new Error(`PM Design 服务不可用（HTTP ${response.status}）`);
    return result({ ...body, pluginVersion:PLUGIN_VERSION, importProtocol:2, baseUrl: connection.baseUrl, configured: true, autoDiscovered: !useConfiguredToken, user: connection.user, workspace });
  }
  if (name === "pm_design_list_projects") return result(await request("/api/projects"));
  if (name === "pm_design_read_project") {
    const projectId = String(args.projectId || "").trim();
    if (!projectId) throw new Error("缺少 projectId");
    const projectResponse = await request(`/api/projects/${encodeURIComponent(projectId)}`);
    const project = projectResponse.project || projectResponse;
    const documents = await readDocuments(projectId, args.types?.length ? args.types : [...DOC_TYPES]);
    const authored=documents.prototype?.content?prototypeHtmlDocuments(documents.prototype.content):null;
    const prototypeStorage=authored?{format:'studio-documents',documents:authored.map(doc=>({documentId:doc.id,surfaceId:doc.surfaceId,scopeId:doc.scopeId,title:doc.title,platform:doc.platform,characters:doc.html.length})),instruction:'工作室原型的真实正文在独立文档中，外层 section 只是索引，不是可见页面。局部修改优先使用 pm_design_read_scope 定位真实文档。'}:undefined;
    if (args.includeStudioPages === false) return result({ project, documents, ...(prototypeStorage?{prototypeStorage}:{}) });
    // Independent studio pages live in scope bindings, not formal documents.
    // Keep exact source and graph/table structure; do not manufacture a visual summary.
    const bindings = await request(`/api/projects/${encodeURIComponent(projectId)}/scope-bindings`);
    const requirements = documents.requirements || (await readDocuments(projectId, ["requirements"])).requirements;
    const kinds = new Set(["background", "mindmap", "flowchart", "board"]);
    const pages = (Array.isArray(bindings.bindings) ? bindings.bindings : [])
      .filter(binding => kinds.has(binding.pageKind));
    return result({ project, documents, ...(prototypeStorage?{prototypeStorage}:{}), studio: {
      revision: bindings.revision,
      updatedAt: bindings.updatedAt || null,
      navOrder: bindings.navOrder || [],
      pages,
      impactScopes: (bindings.bindings||[]).filter(binding=>!kinds.has(binding.pageKind)),
      requirementsSource: requirements,
      sourceNote: "pageContent contains saved page source. For assetKey references or empty generated pageContent, resolve against requirementsSource.content. It also contains embedded diagrams without separate page bindings. Empty saved pages are empty; never invent content."
    } });
  }
  if (name === "pm_design_create_project") {
    const nameValue = String(args.name || "").trim();
    const description = String(args.description || "").trim();
    if (!nameValue || !description) throw new Error("项目名称和需求描述不能为空");
    return result(await request("/api/projects", { method: "POST", body: JSON.stringify({ name: nameValue, description, projectKind: "project" }) }));
  }
  if (name === "pm_design_create_impact_scope") {
    const projectId = String(args.projectId || "").trim();
    const title = String(args.title || "").trim();
    if (!projectId || !title) throw new Error("缺少 projectId 或影响范围名称");
    const current = await request(`/api/projects/${encodeURIComponent(projectId)}/scope-bindings`);
    const bindings = Array.isArray(current.bindings) ? current.bindings : [];
    if (bindings.some((binding) => String(binding?.title || "").trim() === title)) {
      throw new Error(`影响范围“${title}”已存在`);
    }
    const scopeId = `scope-${randomUUID()}`;
    const binding = {
      scopeId,
      title,
      prdTitle: title,
      surfaceKind: null,
      surfaceId: null,
      manual: true,
      source: "manual",
      parentScreenId: null,
      platform: args.platform === "mobile" ? "mobile" : "web",
      prototypeMode: "ai",
    };
    const saved = await request(`/api/projects/${encodeURIComponent(projectId)}/scope-bindings`, {
      method: "PUT",
      body: JSON.stringify({
        revision: Number(current.revision || 0),
        bindings: [...bindings, binding],
        navOrder: [...(Array.isArray(current.navOrder) ? current.navOrder : bindings.map((item) => item.scopeId)), scopeId],
      }),
    });
    return result({
      ok: true,
      projectId,
      impactScope: binding,
      bindingRevision: saved.revision,
      message: "影响范围已创建，可继续预览并导入 PRD 或原型",
    });
  }
  if (name === "pm_design_preview_import") {
    const projectId=String(args.projectId||'').trim(),incoming=normalizeDocuments(args.documents);
    for(const type of Object.keys(incoming))if(!Number.isInteger(args.baseRevisions?.[type])||args.baseRevisions[type]<0)throw new Error('请先读取正式文档，并携带生成前的 baseRevisions');
    if(incoming.prototype!==undefined&&!args.prototypeScope)throw new Error('原型回填需明确 prototypeScope 修改范围或整份导入授权');
    const projectResponse=await request(`/api/projects/${encodeURIComponent(projectId)}`),project=projectResponse.project||projectResponse;
    const current=await readDocuments(projectId,Object.keys(incoming));
    for(const type of Object.keys(incoming))if(Number(current[type]?.revision||0)!==args.baseRevisions[type])throw new Error('文档版本已变化，请基于最新正式文件重新生成，不能直接覆盖');
    const cssRepair=args.operation==='css-repair';
    const scopePlan=cssRepair?{created:[],binding:null}:await buildImpactScopePlan(projectId,incoming);
    const body={importProtocol:2,writes:Object.entries(incoming).map(([type,content])=>({type,content,revision:args.baseRevisions[type]})),...(scopePlan.binding?{binding:scopePlan.binding}:{}),...(args.prototypeScope?{prototypeScope:args.prototypeScope}:{}),reason:cssRepair?'prototype_css_repair':'pm_design_plugin_import'};
    const validation=await request(`/api/projects/${encodeURIComponent(projectId)}/documents/mutation`,{method:'POST',body:JSON.stringify({...body,dryRun:true})});
    if(validation.importProtocol!==2||!validation.previewId)throw new Error('服务端尚不支持完整文件预检凭据，请更新目标 PM Design 服务端后重试');
    for(const [id,item] of previews)if(item.expires<=Date.now())previews.delete(id);
    while(previews.size>=16)previews.delete(previews.keys().next().value);
    previews.set(validation.previewId,{body,context:contextKey(baseUrl,connectedUser,workspace),projectId,key:candidateKey(projectId,incoming,args.operation),scopePlan,operation:args.operation||'',expires:Date.parse(validation.expiresAt)});
    return result({target:{id:project.id,name:project.name},previewId:validation.previewId,expiresAt:validation.expiresAt,candidateDigests:validation.candidateDigests,
      changes:Object.entries(incoming).map(([type,content])=>({type,currentRevision:args.baseRevisions[type],currentCharacters:String(current[type]?.content||'').length,incomingCharacters:content.length,characterDelta:content.length-String(current[type]?.content||'').length,changed:content!==String(current[type]?.content||'')})),
      impactScopeChanges:scopePlan.created,repairedImpactScopes:scopePlan.repaired||[],validation:validation.reports,warning:validation.warning,browserVerified:validation.browserVerified,readyToImport:true,commit:{tool:'pm_design_import_documents',arguments:{projectId,previewId:validation.previewId}},instruction:'候选原文已在插件内保存。正式回填仅提交 projectId 与 previewId；不要再次生成或发送 documents。若有意修改内容，必须重新预检。'});
  }
  if (name === "pm_design_import_documents") {
    // HARNESS_VERIFIED_RECEIPT_COMMIT: materialize only the exact cached preflight body.
    const projectId=String(args.projectId||'').trim();
    const preview=previews.get(String(args.previewId||''));
    if(!preview||preview.expires<=Date.now())throw new Error('缺少有效预检凭据或凭据已过期，请先调用 pm_design_preview_import');
    if(preview.context!==contextKey(baseUrl,connectedUser,workspace))throw new Error('当前团队或工作模式已切换，请在当前工作空间重新预检');
    if(preview.projectId!==projectId)throw new Error('候选目标与预检不一致，请确认 projectId 并重新预检');
    if(args.operation!==undefined&&args.operation!==(preview.operation||''))throw new Error('回填操作与预检不一致，请重新预检');
    if(args.documents!==undefined){const incoming=normalizeDocuments(args.documents);if(preview.key!==candidateKey(projectId,incoming,preview.operation))throw new Error('候选内容或目标与预检不一致：重复提交的正文发生变化。若要保存已预检原文，请仅提交 projectId 和 previewId；若有意修改正文，请重新预检。');}
    // Submit the original preflight body. Never re-read revisions or regenerate
    // random scope IDs at commit time; the server atomically checks the baseline.
    const saved=await request(`/api/projects/${encodeURIComponent(projectId)}/documents/mutation`,{method:'POST',body:JSON.stringify({...preview.body,previewId:args.previewId})});
    previews.delete(args.previewId);
    return result({ok:true,changed:(saved.documents||[]).some(doc=>doc.unchanged!==true)||Boolean(preview.scopePlan.created?.length||preview.scopePlan.repaired?.length),projectId,createdImpactScopes:preview.scopePlan.created,repairedImpactScopes:preview.scopePlan.repaired||[],warning:saved.warning,browserVerified:saved.browserVerified,
      documents:saved.documents?.map(doc=>({type:doc.type,revision:doc.revision,updatedAt:doc.updatedAt,unchanged:doc.unchanged===true}))||[]});
  }

  throw new Error(`未知工具：${name}`);
}

let toolQueue = Promise.resolve();

async function handle(message) {
  if (message.method === "initialize") {clientCapabilities=message.params?.capabilities||{};return { protocolVersion: message.params?.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "pm-design", version: PLUGIN_VERSION } };}
  if (message.method === "notifications/initialized") return undefined;
  if (message.method === "ping") return {};
  if (message.method === "tools/list") return { tools };
  if (message.method === "tools/call") {
    if(message.params?._meta?.['io.modelcontextprotocol/clientCapabilities'])clientCapabilities=message.params._meta['io.modelcontextprotocol/clientCapabilities'];
    // Keep all reads and writes of an import on one discovered connection.
    const pending = toolQueue.then(() => callTool(message.params?.name, message.params?.arguments || {}));
    toolQueue = pending.catch(() => {});
    return await pending;
  }
  throw Object.assign(new Error(`不支持的方法：${message.method}`), { code: -32601 });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let message;
  try { message = JSON.parse(line); } catch { return; }
  if(!message.method&&message.id!=null){const pending=clientRequests.get(message.id);if(pending){clearTimeout(pending.timer);clientRequests.delete(message.id);if(message.error)pending.reject(new Error(message.error.message||'选择表单不可用'));else pending.resolve(message.result||{});}return;}
  if (message.id == null) { try { await handle(message); } catch {} return; }
  try {
    const response = await handle(message);
    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: message.id, result: response ?? {} })}\n`);
  } catch (error) {
    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: message.id, error: { code: error?.code || -32000, message: error instanceof Error ? error.message : String(error), data: error?.body } })}\n`);
  }
});
