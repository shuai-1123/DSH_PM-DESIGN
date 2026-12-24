import type {SkillTemplateRow} from './skillTemplates.js';
import type {ChatThreadRow} from './chatThreads.js';
import {publicTeamJson} from "./teamDataServer.js";
import {trustedTeamServerSession,createTeamSessionTokenResolver} from "./teamServerTrust.js";
/**
 * 本机 AI + 云端数据：本地服务用云端 JWT 拉/写文档，CLI 仍在本机执行。
 * 请求头 X-PM-Cloud-Data-Base: https://work.example.com
 */
import { AsyncLocalStorage } from "node:async_hooks";
import type { DocType, Role } from "./db.js";
import {
  normalizeBindings,
  normalizeNavOrder,
  serializeBindingsJson,
} from "./scopeBindings.js";

export const CLOUD_DATA_HEADER = "x-pm-cloud-data-base";

/** 与 AuthUser 对齐，避免与 auth.ts 循环依赖 */
export type CloudAuthUser = {
  id: string;
  username: string;
  displayName: string;
  accountRole: "user" | "admin";
  edition?: "personal" | "team";
};

export type CloudDoc = {
  projectId: string;
  type: DocType;
  content: string;
  updatedBy: string | null;
  updatedAt: string;
  revision: number;
};

type CommittedCloudDocument = {
  type: DocType;
  content: string;
  revision: number;
  updatedAt: string;
  unchanged: boolean;
};

export type CloudBridgeStore = {
  skillTemplates?:SkillTemplateRow[];
  projectId: string;
  base: string;
  token: string;
  user: CloudAuthUser;
  docs: Map<string, CloudDoc>;
  /** key → 写入云端时用的 expectedRevision（写入前的 revision） */
  pendingPuts: Map<string, { doc: CloudDoc; expectedRevision: number }>;
  scopeBindingsJson: string;
  scopeBindingsRevision: number;
  pendingScopeBindings: {
    bindingsJson: string;
    expectedRevision: number;
  } | null;
  projectRole: Role | null;
  /** 云端已有对话（不含本轮） */
  chatHistory: Array<{ role: string; content: string }>;
  inheritedChatHistory?: Array<{role:string;content:string}>;
  threadId?:string;
  chatThreads?:ChatThreadRow[];
};

export const cloudAls = new AsyncLocalStorage<CloudBridgeStore>();

export function getCloudBridge(): CloudBridgeStore | undefined {
  return cloudAls.getStore();
}

export function normalizeCloudBase(raw: unknown): string {
  return String(raw || "")
    .trim()
    .replace(/\/+$/, "");
}

export function cloudBaseFromHeader(
  header: string | string[] | undefined,
  token = "",
): string {
  const raw = Array.isArray(header) ? header[0] : header;
  const base = normalizeCloudBase(raw);
  if (!base || !/^https?:\/\//i.test(base)) return "";
  return isTrustedCloudBase(base) || trustedTeamServerSession(base,token) ? base : "";
}

export function isTrustedCloudBase(base: string): boolean {
  try {
    const url = new URL(base);
    if (url.username || url.password || url.search || url.hash) return false;
    const configured = process.env.PM_DESIGN_TRUSTED_CLOUD_BASES || "https://work.pmhub.fun";
    return configured.split(",").some(value => normalizeCloudBase(value) === base);
  } catch { return false; }
}

export async function cloudFetchJson<T>(
  base: string,
  token: string,
  apiPath: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T }> {
  if (!isTrustedCloudBase(normalizeCloudBase(base)) && !trustedTeamServerSession(normalizeCloudBase(base),token)) throw new Error("云端地址不在服务器信任列表中");
  const p = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  const headers = new Headers(init?.headers || {});
  if (!headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if(trustedTeamServerSession(normalizeCloudBase(base),token)){
    if(init?.body&&typeof init.body!=='string')throw new Error('团队数据桥仅接受 JSON 请求');
    const result=await publicTeamJson(base,p,{method:init?.method||'GET',body:init?.body as string|undefined,headers:Object.fromEntries(headers.entries()),maxBytes:64*1024*1024,signal:init?.signal||undefined});
    return {ok:result.ok,status:result.status,data:result.data as T};
  }
  const res = await fetch(`${base}${p}`, { ...init, headers, redirect: "error" });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

export async function resolveCloudUser(
  base: string,
  token: string,
): Promise<CloudAuthUser> {
  const { ok, status, data } = await cloudFetchJson<{
    user?: CloudAuthUser;
    error?: string;
  }>(base, token, "/api/auth/me");
  if (!ok || !data.user?.id) {
    throw new Error(
      data.error ||
        (status === 401 ? "云端登录已过期，请重新登录" : "无法验证云端账号"),
    );
  }
  return {
    id: data.user.id,
    username: data.user.username,
    displayName: data.user.displayName,
    accountRole: data.user.accountRole === "admin" ? "admin" : "user",
    edition: data.user.edition === "team" ? "team" : "personal",
  };
}

export async function resolveCloudProjectRole(
  base: string,
  token: string,
  projectId: string,
): Promise<Role | null> {
  const { ok, data } = await cloudFetchJson<{
    role?: Role;
    error?: string;
  }>(base, token, `/api/projects/${encodeURIComponent(projectId)}`);
  if (!ok) return null;
  const role = data.role;
  if (role === "owner" || role === "editor" || role === "viewer") return role;
  return null;
}

function docKey(projectId: string, type: DocType) {
  return `${projectId}:${type}`;
}

async function fetchCloudDoc(
  base: string,
  token: string,
  projectId: string,
  type: DocType,
): Promise<CloudDoc | undefined> {
  const { ok, status, data } = await cloudFetchJson<{
    document?: CloudDoc; error?: string;
  }>(
    base,
    token,
    `/api/projects/${encodeURIComponent(projectId)}/documents/${type}`,
  );
  if (!ok && status !== 404) throw new Error(data.error || `读取云端 ${type} 失败（HTTP ${status}），已停止生成以保护现有文档`);
  if (!ok) return undefined;
  if (!data.document) throw new Error(`云端 ${type} 未返回有效文档，已停止生成`);
  const d = data.document;
  return {
    projectId,
    type,
    content: String(d.content || ""),
    updatedBy: d.updatedBy ?? null,
    updatedAt: String(d.updatedAt || ""),
    revision: Number.isFinite(Number(d.revision))?Number(d.revision):1,
  };
}

/** 预取三件套 + 影响范围绑定，供本机对话同步读 */
export async function loadCloudBridgeStore(
  base: string,
  token: string,
  user: CloudAuthUser,
  projectId: string,
  threadId = "",
  threadScopeId = "",
): Promise<CloudBridgeStore> {
  const currentToken=createTeamSessionTokenResolver(base,token,user.id);
  const types:DocType[]=['requirements','prd','prototype'];
  const prefix='/api/projects/'+encodeURIComponent(projectId);
  // Independent reads share one preflight round instead of serial WAN round trips.
  const [documents,bindingResult,projectRole,historyResult,threadResult,skillResult]=await Promise.all([
    Promise.all(types.map(type=>fetchCloudDoc(base,token,projectId,type))),
    cloudFetchJson<{bindings?:unknown;navOrder?:unknown;revision?:number}>(base,token,prefix+'/scope-bindings').catch(()=>null),
    resolveCloudProjectRole(base,token,projectId),
    cloudFetchJson<{contextHistory?:Array<{role?:string;content?:string}>;messages?:Array<{role?:string;content?:string}>}>(base,token,prefix+'/chat/messages?includeContinuation=1&threadId='+encodeURIComponent(threadId)).catch(()=>null),
    threadId?cloudFetchJson<{threads?:ChatThreadRow[];error?:string}>(base,token,prefix+'/chat/threads?scopeId='+encodeURIComponent(threadScopeId)):Promise.resolve(null),
    cloudFetchJson<{templates?:SkillTemplateRow[];error?:string}>(base,token,'/api/skill-templates'),
  ]);
  if(!bindingResult?.ok)throw new Error("团队影响范围读取失败，请检查团队服务连接后重试；未生成修改表单");
  const docs=new Map<string,CloudDoc>();for(const document of documents)if(document)docs.set(docKey(projectId,document.type),document);
  let scopeBindingsJson=serializeBindingsJson([],[]),scopeBindingsRevision=0;
  if(bindingResult?.ok){scopeBindingsJson=serializeBindingsJson(normalizeBindings(bindingResult.data.bindings),normalizeNavOrder(bindingResult.data.navOrder));scopeBindingsRevision=Number(bindingResult.data.revision)||0;}
  const chatHistory=historyResult?.ok&&Array.isArray(historyResult.data.messages)?historyResult.data.messages.map(m=>({role:String(m.role||''),content:String(m.content||'')})).filter(m=>m.role&&m.content):[];
  if(!historyResult?.ok)throw new Error('团队对话历史读取失败，请稍后重试；未使用空历史继续生成');
  const inheritedChatHistory=Array.isArray(historyResult.data.contextHistory)?historyResult.data.contextHistory.map(m=>({role:String(m.role||''),content:String(m.content||'')})).filter(m=>m.role&&m.content):[];
  if(threadResult&&!threadResult.ok)throw new Error(threadResult.data.error||'Unable to read team conversation');
  const chatThreads=(threadResult?.data.threads||[]).map(thread=>({...thread,projectId,hermesSessionId:null}));
  if(!skillResult.ok&&skillResult.status!==404)throw new Error(skillResult.data.error||'Unable to read team Skills');
  const skillTemplates=skillResult.ok&&Array.isArray(skillResult.data.templates)?skillResult.data.templates:[];
  return {projectId,base,get token(){return currentToken();},user,docs,pendingPuts:new Map(),scopeBindingsJson,scopeBindingsRevision,pendingScopeBindings:null,projectRole,chatHistory,inheritedChatHistory,threadId,chatThreads,skillTemplates};
}

export function bridgeSaveScopeBindings(
  bindingsJson: string,
  expectedRevision: number,
): number {
  const store = getCloudBridge();
  if (!store) throw new Error("无云端桥接上下文");
  if (store.scopeBindingsRevision !== expectedRevision) {
    throw new Error(
      `生成期间云端影响范围已更新（基础版本 ${expectedRevision}，当前版本 ${store.scopeBindingsRevision}）`,
    );
  }
  if (store.scopeBindingsJson === bindingsJson) return store.scopeBindingsRevision;
  store.pendingScopeBindings = { bindingsJson, expectedRevision: store.pendingScopeBindings?.expectedRevision ?? expectedRevision };
  store.scopeBindingsJson = bindingsJson;
  store.scopeBindingsRevision += 1;
  return store.scopeBindingsRevision;
}

export function bridgeGetDocument(
  projectId: string,
  type: DocType,
): CloudDoc | undefined {
  const store = getCloudBridge();
  if (!store) return undefined;
  return store.docs.get(docKey(projectId, type));
}

export function bridgeSaveDocument(
  projectId: string,
  type: DocType,
  content: string,
  userId: string,
): CloudDoc {
  const store = getCloudBridge();
  if (!store) throw new Error("无云端桥接上下文");
  const key = docKey(projectId, type);
  const current = store.docs.get(key);
  if (!current) {
    throw new Error("云端文档不存在，请先在云端打开过该需求");
  }
  const unchanged = current.content === content;
  const expectedRevision = current.revision;
  const next: CloudDoc = {
    ...current,
    content,
    updatedBy: unchanged ? current.updatedBy : userId,
    updatedAt: unchanged ? current.updatedAt : new Date().toISOString(),
    revision: unchanged ? current.revision : current.revision + 1,
  };
  store.docs.set(key, next);
  if (!unchanged) {
    store.pendingPuts.set(key, { doc: next, expectedRevision: store.pendingPuts.get(key)?.expectedRevision ?? expectedRevision });
  }
  return next;
}

export async function flushCloudDocumentPuts(
  store: CloudBridgeStore,
): Promise<void> {
  if (!store.pendingPuts.size && !store.pendingScopeBindings) return;
  const binding = store.pendingScopeBindings
    ? (() => {
        const parsed = JSON.parse(store.pendingScopeBindings!.bindingsJson) as {
          bindings?: unknown;
          navOrder?: unknown;
        };
        return {
          revision: store.pendingScopeBindings!.expectedRevision,
          bindings: normalizeBindings(parsed.bindings),
          navOrder: normalizeNavOrder(parsed.navOrder),
        };
      })()
    : undefined;
  const writes = [...store.pendingPuts.values()].map(
    ({ doc, expectedRevision }) => ({
      type: doc.type,
      content: doc.content,
      revision: expectedRevision,
    }),
  );
  // scope_bindings 单独变化时 mutation 端点仍需要至少一份文档；桥接侧的
  // 自动同步总会伴随 PRD/原型写入，若未来出现纯绑定写入则仍用专用 PUT。
  if (!writes.length && binding) {
    const { ok, status, data } = await cloudFetchJson<{
      error?: string;
      revision?: number;
    }>(
      store.base,
      store.token,
      `/api/projects/${encodeURIComponent(store.projectId)}/scope-bindings`,
      { method: "PUT", body: JSON.stringify(binding) },
    );
    if (!ok) {
      throw new Error(
        data.error || `写回云端影响范围失败（HTTP ${status}）。请刷新后重试。`,
      );
    }
    if (!Number.isInteger(data.revision) || Number(data.revision) < binding.revision) throw new Error('云端未返回有效的范围保存确认，请刷新确认保存状态');
    store.scopeBindingsRevision = Number(data.revision);
    store.pendingScopeBindings = null;
    return;
  }
  const { ok, status, data } = await cloudFetchJson<{
    error?: string;
    documents?: Array<CommittedCloudDocument>;
    bindingRevision?: number | null;
  }>(
    store.base,
    store.token,
    `/api/projects/${encodeURIComponent(store.projectId)}/documents/mutation`,
    {
      method: "POST",
      body: JSON.stringify({ writes, binding }),
    },
  );
  if (!ok) {
    throw new Error(
      data.error || `云端原子回填失败（HTTP ${status}）。请刷新后重试。`,
    );
  }
  const acknowledgements = data.documents;
  if (!Array.isArray(acknowledgements) || acknowledgements.length !== writes.length || new Set(acknowledgements.map(doc=>doc.type)).size !== writes.length || writes.some(write=>!acknowledgements.some(doc=>doc.type===write.type&&typeof doc.content==='string'&&Number.isInteger(doc.revision)&&doc.revision>=write.revision))) {
    throw new Error('云端未返回完整的文档保存确认，请刷新确认保存状态，勿重复生成');
  }
  if (binding && (!Number.isInteger(data.bindingRevision) || Number(data.bindingRevision) < binding.revision)) throw new Error('云端未返回有效的范围保存确认，请刷新确认保存状态');
  for (const committed of acknowledgements) {
    const current = store.docs.get(docKey(store.projectId, committed.type));
    if (!current) continue;
    store.docs.set(docKey(store.projectId, committed.type), {
      ...current,
      content: String(committed.content ?? current.content),
      updatedAt: String(committed.updatedAt || current.updatedAt),
      revision: committed.revision,
    });
  }
  store.pendingPuts.clear();
  if (store.pendingScopeBindings) {
    store.scopeBindingsRevision =
      Number(data.bindingRevision);
    store.pendingScopeBindings = null;
  }
}

export async function appendCloudChatMessages(
  store: CloudBridgeStore,
  projectId: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
): Promise<void> {
  const list = messages.filter((m) => m.content != null);
  if (!list.length) return;
  try {
  const { ok, status, data } = await cloudFetchJson<{ error?: string }>(
    store.base,
    store.token,
    `/api/projects/${encodeURIComponent(projectId)}/chat/messages`,
    {
      method: "POST",
      body: JSON.stringify({ messages: list,threadId:store.threadId||"" }),
    },
  );
  if (!ok) {
    console.warn(
      "[cloudDataBridge] 同步对话到云端失败:",
      data.error || status,
    );
  }
  } catch (error) {
    console.warn('[cloudDataBridge] 文档保存状态不受影响；同步对话失败:', error instanceof Error ? error.message : '网络异常');
  }
}

/** 在云端桥接上下文中执行异步逻辑 */
export async function runWithCloudBridge<T>(
  store: CloudBridgeStore,
  fn: () => Promise<T>,
): Promise<T> {
  return await cloudAls.run(store, fn);
}
