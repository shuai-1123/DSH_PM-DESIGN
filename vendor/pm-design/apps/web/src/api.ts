import {updateServerGenerationTask,removeServerGenerationTask,type ServerGenerationTask} from './serverGenerationTasks';
import {committedGenerationEvents,writeGenerationDraft,setGenerationDraftActive,type GenerationDraft} from './generationDrafts';
import {abortSignalAny,abortSignalTimeout,throwIfSignalAborted} from './abortSignals';
import {coalesceConfigurationRead} from "./configurationReads";
import {teamFetch} from './teamConnection';
import {beginGeneration} from './generationTasks';
const TOKEN_KEY = "pm-design-token";
const CLOUD_ACCOUNT_TOKEN_KEY = "pm-design-cloud-account-token";
export function setCloudAccountToken(token: string | null) {
  if (token) localStorage.setItem(CLOUD_ACCOUNT_TOKEN_KEY, token);
  else localStorage.removeItem(CLOUD_ACCOUNT_TOKEN_KEY);
}
/** 运营申请始终送往账号云，不能落入个人版的本机数据库。 */
export async function teamApplicationApi<T>(admin = false, suffix = "", options: RequestInit = {}): Promise<T> {
  const token = admin ? localStorage.getItem(CLOUD_ADMIN_TOKEN_KEY)
    : localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY) || localStorage.getItem(CLOUD_ADMIN_TOKEN_KEY) || (!isPersonalEdition() ? getToken() : null);
  if (!token) throw new Error("请退出并重新登录，以同步云端身份后提交或查看团队申请");
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (options.body) headers.set("Content-Type", "application/json");
  const res = await fetch(`${getAuthCloudBase()}/api/${admin ? "admin/" : ""}team-applications${suffix}`, {...options, headers});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 401 ? "云端登录已过期，请退出并重新登录" : data.error || `团队申请请求失败（${res.status}）`);
  return data as T;
}
const CLOUD_ADMIN_TOKEN_KEY = "pm-design-cloud-admin-token";
export function setCloudAdminToken(token: string | null) {
  if (token) localStorage.setItem(CLOUD_ADMIN_TOKEN_KEY, token);
  else localStorage.removeItem(CLOUD_ADMIN_TOKEN_KEY);
}
export function reservationAdminApi<T>(query: string, signal?: AbortSignal): Promise<T> {
  return cloudAdminApi<T>(`reservations${query}`, signal);
}
export async function cloudAdminApi<T>(resource: string, signal?: AbortSignal): Promise<T> {
  const token = localStorage.getItem(CLOUD_ADMIN_TOKEN_KEY);
  if (!token) throw new Error("请退出并重新登录，以同步云端管理员身份");
  const res = await fetch(`${getAuthCloudBase()}/api/admin/${resource}`, {
    headers: {Authorization: `Bearer ${token}`}, signal,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(res.status === 401 ? "登录已过期，请退出并重新登录" : data.error || "加载预约失败");
  return data as T;
}
/** 云端工作台根地址，例如 https://pm.example.com；空 = 走本机同源 / Vite 代理 */
const CLOUD_API_KEY = "pm-design-cloud-api";
/** 当前账号产品版本（登录后写入；个人版数据不走云端） */
const ACCOUNT_EDITION_KEY = "pm-design-account-edition";
/** 个人版默认登录云：账号在云端，业务数据仍在本机 */
export const DEFAULT_PERSONAL_AUTH_CLOUD = "https://work.pmhub.fun";

export type AccountEdition = "personal" | "team";

export function getToken() {
  return !isPersonalEdition() ? getTeamDataSession()?.token || localStorage.getItem(TOKEN_KEY) : localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else { localStorage.removeItem(TOKEN_KEY); setCloudAdminToken(null); setCloudAccountToken(null); clearTeamDataSession(); }
}

export function getAccountEdition(): AccountEdition {
  try {
    const v = String((typeof sessionStorage!=="undefined"?sessionStorage.getItem("pm-design-session-edition"):null)||localStorage.getItem(ACCOUNT_EDITION_KEY) || "")
      .trim()
      .toLowerCase();
    return "personal";
  } catch {
    return "personal";
  }
}

export function setAccountEdition(edition: AccountEdition | null | undefined) {
  edition = "personal";
  try {
    if (!edition) {
      localStorage.removeItem(ACCOUNT_EDITION_KEY);
      if(typeof sessionStorage!=="undefined")sessionStorage.removeItem("pm-design-session-edition");
      return;
    }
    if(typeof sessionStorage!=="undefined")sessionStorage.setItem("pm-design-session-edition",edition);
    localStorage.setItem(
      ACCOUNT_EDITION_KEY,
      edition === "team" ? "team" : "personal",
    );
  } catch {
    /* ignore */
  }
}

/** 个人版：隐藏团队协作相关能力 */
export function isPersonalEdition(
  edition?: AccountEdition | null,
): boolean {
  return true; // HARNESS_LOCAL_DATA: account entitlement never changes data routing.
}

export function getCloudApiBase(): string {
  try {
    return String(localStorage.getItem(CLOUD_API_KEY) || "")
      .trim()
      .replace(/\/+$/, "");
  } catch {
    return "";
  }
}

/**
 * 个人版登录/注册必须用的云端地址（永不回落到本机鉴权）。
 * 设置里自定义优先，否则默认 work.pmhub.fun。
 */
export function getAuthCloudBase(): string {
  const configured = getCloudApiBase();
  if (configured) return configured;
  return DEFAULT_PERSONAL_AUTH_CLOUD;
}

/** 知识广场是云端发布内容，个人版也不能读写本机副本。 */
export function isKnowledgeSquareApiPath(path: string): boolean {
  return /^\/?api\/(?:admin\/)?knowledge-square(?:\/|\?|$)/.test(path);
}

/** 云端内容必须使用云端身份，禁止把个人版的本机 JWT 发给云端。 */
export function isPlatformApiPath(path:string){return /^\/?api\/xiaop-gateway(?:\/|$)/.test(path)||/^\/?api\/(?:teams|team-invites|team-applications|admin|reservations|news|feedback|knowledge-square)(?:\/|\?|$)/.test(path)||/^\/?api\/me\/(?:teams|active-team|team-workspace)(?:\/|\?|$)/.test(path)||/^\/?api\/auth\/(?:login|register|me)$/.test(path);}
/** Local configuration never needs team data access or a remote project bridge. */
export function isLocalSettingsApiPath(path:string):boolean {
  const p=(path.startsWith('/')?path:'/'+path).split('?')[0];
  return /^\/api\/(agents|knowledge)(?:\/|$)/.test(p);
}
export function apiToken(path: string): string | null {
  if(isLocalSettingsApiPath(path))return localStorage.getItem(TOKEN_KEY);
  if(path.startsWith('/api/admin/releases')&&isPersonalEdition())return getToken();
  if(isKnowledgeSquareApiPath(path)||isPlatformApiPath(path)&&(!path.endsWith('/auth/me')||!isPersonalEdition())){
    return localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY)||localStorage.getItem(CLOUD_ADMIN_TOKEN_KEY)||null;
  }
  if(!isPersonalEdition()&&!path.includes('/auth/adopt-cloud-session')&&!path.includes('/auth/trust-team-session')){
    const session=getTeamDataSession();if(!session)throw new Error('请从账号上方重新进入团队版');return session.token;
  }
  return getToken();
}

export type TeamDataSession={teamId:string;baseUrl:string;serverId:string;token:string;expiresAt:number};
const TEAM_DATA_SESSION_KEY='pm-design-team-data-session';
export function getTeamDataSession():TeamDataSession|null{
 try{const raw=typeof sessionStorage!=='undefined'?sessionStorage.getItem(TEAM_DATA_SESSION_KEY):null;if(!raw)return null;return JSON.parse(raw) as TeamDataSession;}catch{return null;}
}
export function setTeamDataSession(session:TeamDataSession){
 const url=new URL(session.baseUrl);
 if(url.protocol!=='https:'||url.origin!==session.baseUrl||!session.teamId||!session.serverId||!session.token||!Number.isFinite(session.expiresAt)||session.expiresAt<=Date.now())throw new Error('团队数据会话无效或已过期');
 sessionStorage.setItem(TEAM_DATA_SESSION_KEY,JSON.stringify(session));
}
export function clearTeamDataSession(){if(typeof sessionStorage!=='undefined')sessionStorage.removeItem(TEAM_DATA_SESSION_KEY);}
let refreshingTeamSession:Promise<void>|null=null;
export async function ensureTeamDataSession(minimumValidityMs=60000){
 if(isPersonalEdition())return;
 const session=getTeamDataSession();if(!session)throw new Error('请从账号上方重新进入团队版');
 if(session.expiresAt>Date.now()+minimumValidityMs)return;
 if(!refreshingTeamSession)refreshingTeamSession=(async()=>{const account=localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY);const r=await teamCloudApi<{dataServer:TeamDataSession;workspaceEdition:string}>('/api/me/team-workspace',{method:'PUT',body:JSON.stringify({teamId:session.teamId}),signal:abortSignalTimeout(15000)});if(r.workspaceEdition!=='team'||r.dataServer?.teamId!==session.teamId)throw new Error('无法续期团队数据会话');const current=getTeamDataSession();if(isPersonalEdition()||!current||current.teamId!==session.teamId||current.serverId!==session.serverId||current.baseUrl!==session.baseUrl||localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY)!==account)throw new Error('工作空间已切换，已取消旧会话续期');setTeamDataSession(r.dataServer);})().finally(()=>{refreshingTeamSession=null;});
 await refreshingTeamSession;
}
export async function prepareTeamDataRequest(signal?:AbortSignal,minimumValidityMs=60000){
 throwIfSignalAborted(signal);
 await ensureTeamDataSession(minimumValidityMs);if(isPersonalEdition())return;
 throwIfSignalAborted(signal);
 const session=getTeamDataSession();if(!session)throw new Error('缺少团队数据会话');
 const controller=new AbortController();
 const cancelled=()=>controller.abort(signal?.reason);
 signal?.addEventListener('abort',cancelled,{once:true});
 const timer=setTimeout(()=>controller.abort(),15000);
 try{
  const result=await fetch('/api/auth/trust-team-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({platformBase:getAuthCloudBase(),session}),signal:controller.signal});
  if(!result.ok){const data=await result.json().catch(()=>null);throw new Error(data?.error||'本机尚未验证团队服务器，请检查本机与平台连接');}
 }catch(e){
  if(signal?.aborted)throw signal.reason;
  if(controller.signal.aborted)throw new Error('团队服务器校验超时，AI 尚未开始生成，请检查网络后重试');
  throw e;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancelled);}
}

/** Keep long-running generations authorized without changing the workspace they started in. */
export function maintainTeamGenerationSession():()=>void {
 const initial=getTeamDataSession(),account=localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY);
 if(isPersonalEdition()||!initial)return()=>{};
 let pending=false;
 const timer=setInterval(()=>{
  const current=getTeamDataSession();
  if(isPersonalEdition()||!current||current.teamId!==initial.teamId||current.serverId!==initial.serverId||current.baseUrl!==initial.baseUrl||localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY)!==account){clearInterval(timer);return;}
  if(pending||current.expiresAt>Date.now()+120000)return;
  pending=true;void prepareTeamDataRequest(undefined,180000).catch(()=>{/* Retry next tick; writeback still enforces authorization. */}).finally(()=>{pending=false;});
 },30000);
 return()=>clearInterval(timer);
}

/** 保存云端地址；返回规范化后的值。换地址时会清掉旧登录态。 */
export function setCloudApiBase(url: string): string {
  const next = String(url || "")
    .trim()
    .replace(/\/+$/, "");
  const prev = getCloudApiBase();
  try {
    if (next) localStorage.setItem(CLOUD_API_KEY, next);
    else localStorage.removeItem(CLOUD_API_KEY);
  } catch {
    /* ignore */
  }
  if (next !== prev) setToken(null);
  return next;
}

/**
 * 连云端时仍走本机的路径：需要扫本机 Hermes/Codex/Cursor。
 * 本机服务会带 X-PM-Cloud-Data-Base 去云端读写需求文档（仅团队版）。
 */
export function isLocalAiApiPath(path: string): boolean {
  const p = (path.startsWith("/") ? path : `/${path}`).split("?")[0] || "";
  if (isLocalSettingsApiPath(p)) return true;
  if (p.startsWith("/api/xiaop-gateway/")) return false;
  if (p.startsWith("/api/xiaop/")) return true;
  if (/\/prd-review\/spaces(?:\/|$)/.test(p)) return true;
  if (p.startsWith("/api/agents")) return true;
  if (p === "/api/usage") return true;
  if (/^\/api\/system-skills(?:\/|$)/.test(p)) return true;
  if (/^\/api\/message-channels(?:\/|$)/.test(p)) return true;
  if (p.startsWith("/api/admin/releases")) return true;
  if (/\/generate\/?$/.test(p)) return true;
  if (/\/image-to-prototype\/?$/.test(p)) return true;
  if (/\/prototype-visual-edit\/?$/.test(p)) return true;
  if (/\/advice-documents\/generate\/?$/.test(p)) return true;
  if (p === "/api/skill-templates/test" || p === "/api/skill-templates/system-rules") return true;
  if (p === "/api/style-templates/analyze" || p === "/api/style-templates/preview") return true;
  // POST /chat；GET /chat/messages 仍走云端（团队版）
  if (/\/chat(?:\/(?:cancel|prototype-page-plan))?\/?$/.test(p)) return true;
  if (/\/chat\/runs(?:\/|$)/.test(p)) return true;
  // 知识库「用智能体检索」需本机 CLI，团队版也走本机并带云端桥接头
  if (/\/knowledge\/ask\/?$/.test(p)) return true;
  // 本机落账号镜像，必须打本机
  if (p === "/api/auth/adopt-cloud-session" || p === "/api/auth/trust-team-session") return true;
  if (p.startsWith("/api/auth/local-plugin-session")) return true;
  return false;
}

/** Keep a short-lived in-memory handoff ready for local Cursor/Codex plugins. */
export async function activateLocalPluginSession(): Promise<void> {
  await api("/api/auth/local-plugin-session/activate", {
    method: "POST",
    body: JSON.stringify({
      dataBaseUrl: isPersonalEdition() ? "" : getTeamDataSession()?.baseUrl || "",
    }),
  });
}

export async function deactivateLocalPluginSession(): Promise<void> {
  await api("/api/auth/local-plugin-session/activate", { method: "DELETE" });
}

/** 登录/注册始终可走云端账号服务 */
export function isAuthApiPath(path: string): boolean {
  const p = (path.startsWith("/") ? path : `/${path}`).split("?")[0] || "";
  return (
    p === "/api/auth/login" ||
    p === "/api/auth/register" ||
    p === "/api/auth/me"
  );
}

/**
 * 团队版混合模式：本机 AI 请求附带云端地址，供本地服务桥接读写。
 * 个人版不挂桥——对话/生成读本机需求。
 */
export function hybridCloudDataHeaders(path=""): Record<string, string> {
  if (isPersonalEdition()) return {};
  const cloud = path.startsWith("/api/admin/")?getAuthCloudBase():getTeamDataSession()?.baseUrl;
  if (!cloud) throw new Error("请重新进入团队版，团队服务器尚未绑定");
  return { "X-PM-Cloud-Data-Base": cloud };
}

/**
 * 拼请求 URL：
 * - 登录/注册 → 永远走云端账号服务（禁止本机无账号登录）
 * - 知识广场（含管理和图片）→ 云端账号服务
 * - 个人版：其余（含对话）→ 本机
 * - 团队版 + 已填云端：数据 → 云端；AI 路径 → 本机
 */
export function apiUrl(path: string): string {
 const p=path.startsWith('/')?path:`/${path}`;
 if(isLocalAiApiPath(p))return p;
 if(isKnowledgeSquareApiPath(p)||isPlatformApiPath(p)&&(!p.endsWith('/auth/me')||!isPersonalEdition()))return `${getAuthCloudBase()}${p}`;
 if(isPersonalEdition())return p;
 const session=getTeamDataSession();if(!session)throw new Error('团队服务器未绑定，请重新进入团队版');
 return `${session.baseUrl}${p}`;
}

export async function probeCloudApi(
  baseUrl: string,
): Promise<{ ok: boolean; message: string }> {
  const base = String(baseUrl || "")
    .trim()
    .replace(/\/+$/, "");
  if (!base) {
    return { ok: false, message: "请先填写云端地址" };
  }
  if (!/^https?:\/\//i.test(base)) {
    return {
      ok: false,
      message: "地址需以 http:// 或 https:// 开头",
    };
  }
  try {
    const res = await fetch(`${base}/api/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      name?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        message: `连上了但健康检查失败（HTTP ${res.status}）`,
      };
    }
    return {
      ok: true,
      message: `连接成功：${data.name || "PM 设计工作台"}`,
    };
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      message: `连不上云端（${raw}）。请检查域名、HTTPS 与安全组 80/443。`,
    };
  }
}

let localSessionRenewal: Promise<string> | null = null;

async function renewLocalSession(failedToken: string, expectedCloudToken: string | null, expectedBase: string): Promise<string> {
  if (!isPersonalEdition() || localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY) !== expectedCloudToken || getAuthCloudBase() !== expectedBase) throw new Error("登录状态已改变，请重试");
  const current = localStorage.getItem(TOKEN_KEY);
  if (current && current !== failedToken) return current;
  if (localSessionRenewal) return localSessionRenewal;
  const cloudToken = localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY);
  const cloudBase = getAuthCloudBase();
  if (!cloudToken) throw new Error("登录已过期，请重新登录");
  localSessionRenewal = (async () => {
    const session = await adoptCloudSessionToLocal(cloudToken, cloudBase);
    if (!isPersonalEdition() || localStorage.getItem(TOKEN_KEY) !== failedToken || localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY) !== cloudToken || getAuthCloudBase() !== cloudBase) {
      throw new Error("登录状态已改变，请重试");
    }
    setToken(session.token);
    return session.token;
  })();
  try { return await localSessionRenewal; }
  finally { localSessionRenewal = null; }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if(!isLocalSettingsApiPath(path)&&!isPlatformApiPath(path)&&!path.startsWith("/api/auth/"))await ensureTeamDataSession();
  if(!isLocalSettingsApiPath(path)&&isLocalAiApiPath(path)&&(!path.startsWith("/api/auth/")||path.startsWith("/api/auth/local-plugin-session"))&&!path.startsWith("/api/admin/"))await prepareTeamDataRequest();
  const channelWorkspace = /^\/api\/message-channels(?:\/|$)/.test(path);
  if(channelWorkspace){await ensureTeamDataSession();if(options.method&&options.method.toUpperCase()!=='GET')await prepareTeamDataRequest();}
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  const token = channelWorkspace&&!isPersonalEdition()?getTeamDataSession()?.token:apiToken(path);
  const accountToken = localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY);
  const accountBase = getAuthCloudBase();
  if (isKnowledgeSquareApiPath(path) && !token) throw new Error("请退出并重新登录，以同步云端身份后访问知识广场");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const hybrid = !isLocalSettingsApiPath(path)&&isLocalAiApiPath(path)&&!path.includes("adopt-cloud-session")?hybridCloudDataHeaders(path):{};
  if (isLocalAiApiPath(path)) {
    for (const [k, v] of Object.entries(hybrid)) headers.set(k, v);
  }

  if(channelWorkspace){for(const [key,value] of Object.entries({...hybridCloudDataHeaders(),...xiaopCloudHeaders()}))headers.set(key,value);}
  if(path.startsWith('/api/agents/')||/\/chat(?:\/|$)|\/generate(?:\/|$)/.test(path)||path.startsWith('/api/xiaop/')||/\/prd-review\/spaces(?:\/|$)/.test(path))for(const [key,value] of Object.entries(xiaopCloudHeaders()))headers.set(key,value);
  const url = apiUrl(path);
  let res: Response;
  try {
    res = await (!isPersonalEdition()&&!isPlatformApiPath(path)&&!isLocalAiApiPath(path)?teamFetch:fetch)(url, { ...options, headers });
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    if (/Failed to fetch|NetworkError|fetch failed|Load failed|timed out|timeout/i.test(raw)) {
      if (isKnowledgeSquareApiPath(path)) {
        throw new Error("连不上知识广场云端服务，请检查网络后重试。");
      }
      const cloud = !isPersonalEdition()?getTeamDataSession()?.baseUrl:getCloudApiBase();
      if (cloud && isLocalAiApiPath(path)) {
        throw new Error(
          "连不上本机服务（AI 需在本机运行）。请确认桌面应用或 pnpm dev 已启动。",
        );
      }
      if (isPersonalEdition() && (path.includes("/api/auth/login") || path.includes("/api/auth/register"))) {
        throw new Error(
          `连不上登录服务器（${getAuthCloudBase()}）。请检查网络；账号必须在云端，不能本机无账号登录。`,
        );
      }
      throw new Error(
        cloud
          ? (/\/documents\/(requirements|prd|prototype)$/.test(path)&&options.method?.toUpperCase()==='PUT' ? '团队连接暂时中断，尚未确认保存成功；请保留编辑器中的内容，稍后再次保存。' : `团队服务器连接暂时中断（${cloud}），请稍后重试。`)
          : "连不上本机服务。请确认应用已正常启动；若刚重装，请完全退出后重新打开。",
      );
    }
    throw e instanceof Error ? e : new Error(raw);
  }
  // A local JWT can expire independently of the still-valid account session.
  // Renew once through cloud authentication; never retry cloud or team authorization failures.
  if (res.status === 401 && token && isPersonalEdition() && url.startsWith("/") && !path.startsWith("/api/auth/adopt-cloud-session") && !new Headers(options.headers).has("Authorization")) {
    const renewed = await renewLocalSession(token, accountToken, accountBase);
    headers.set("Authorization", `Bearer ${renewed}`);
    res = await fetch(url, { ...options, headers });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(isKnowledgeSquareApiPath(path) && res.status === 401
      ? "云端登录已过期，请退出并重新登录后访问知识广场"
      : !isPersonalEdition()&&res.status===404&&/^\/api\/skill-templates(?:\/|$)/.test(path) ? '团队服务器尚未支持共享 Skill，请团长更新部署包后重启服务'
      : !isPersonalEdition()&&res.status===404&&/^\/api\/style-templates(?:\/|$)/.test(path) ? '团队服务器尚未支持共享样式，请团长使用新版部署包更新 runtime/storage.cjs 后重启服务'
      : !isPersonalEdition()&&res.status===404&&path.startsWith('/api/storage/updates') ? '此团队服务器尚未启用自动更新，请团长先升级一次部署包'
      : !isPersonalEdition()&&res.status===404&&path.startsWith('/api/storage/oss') ? '团队服务器尚未支持 OSS，请先使用 1.4.0 或更新部署包升级并重启'
      : !isPersonalEdition()&&res.status===404&&path.startsWith('/api/storage/') ? '当前团队服务器版本不支持容量与备份管理，请团长先更新部署包'
      : !isPersonalEdition()&&res.status===404&&['/api/prototype-library','/api/prototype-library/sync-share'].includes(path)
        ? '团队服务器尚未支持共享原型库，请团长使用新版部署包更新 runtime/storage.cjs 后重启服务'
        : data.error || `请求失败 (${res.status})`) as Error & {
      status?: number;
      data?: unknown;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}

export type AccountRole = "user" | "admin";

export type User = {
  /** 服务端账号资格；edition 在界面会话中表示当前工作模式。 */
  accountEdition?: AccountEdition;
  id: string;
  username: string;
  displayName: string;
  /** 普通 user / 管理员 admin；缺省按普通账号 */
  accountRole?: AccountRole;
  /** personal=个人版 / team=团队版；缺省按个人版 */
  edition?: AccountEdition;
};
export type Role = "owner" | "editor" | "viewer";
export type AgentId =
  | "xiaop"
  | "hermes"
  | "deepseek"
  | "kimi"
  | "glm"
  | "qwen"
  | "codex"
  | "harness"
  | "codebuddy"
  | "cursor"
  | "openclaw"
  | "demo";

/** 云端登录成功后，在本机落账号并换成本机 JWT（个人版） */
export async function adoptCloudSessionToLocal(
  cloudToken: string,
  cloudBase: string,
): Promise<{ token: string; user: User }> {
  const headers = new Headers({
    "Content-Type": "application/json",
    Authorization: `Bearer ${cloudToken}`,
  });
  let res: Response;
  try {
    res = await fetch(apiUrl("/api/auth/adopt-cloud-session"), {
      method: "POST",
      headers,
      body: JSON.stringify({ cloudBase }),
    });
  } catch {
    throw new Error(
      "连不上本机服务，无法建立个人版会话。请确认已启动后端（pnpm dev / 桌面应用），或完全退出后重新打开。",
    );
  }
  const data = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: User;
    error?: string;
  };
  if (!res.ok || !data.token || !data.user) {
    if (data.error) throw new Error(data.error);
    if (res.status >= 500) {
      throw new Error(`本机登录服务暂不可用（HTTP ${res.status}）。请确认本机后端已启动，或完全退出桌面应用后重新打开。`);
    }
    throw new Error(`无法在本机建立个人版会话（HTTP ${res.status}，接口返回异常）。请刷新页面后重试，或重启桌面应用。`);
  }
  return { token: data.token, user: data.user };
}

async function streamGenerateRequest(
  projectId: string,
  body: {
    kind: "requirements" | "prd" | "prototype";
    brief: string;
    modelPolicy?: "configured"|"auto";
    generationId?:string;
    /** 省略时由服务端读取当前默认 Agent，避免状态接口短暂失败后误降级到 demo。 */
    agent?: AgentId;
    useExisting?: boolean;
    formAnswersText?: string;
    templateId?: string;
    /** 根据需求描述生成 PRD（图片转原型 / 弹窗填写） */
    scopeBrief?: string;
    /** 根据当前页面原型结构生成 PRD */
    prototypeDigest?: string;
    scopeTitles?: string[];
    /** 固化目录全集，仅供旧 PRD 一次性补影响范围表；不代表本次可改范围。 */
    allScopeTitles?: string[];
  },
  onEvent: (event: Record<string, unknown>) => void,
) {
  await prepareTeamDataRequest(undefined,15*60*1000);
  const token = getToken();
  const res = await fetch(apiUrl(`/api/projects/${projectId}/generate`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...hybridCloudDataHeaders(),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "生成失败");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      const line = part
        .split("\n")
        .find((l) => l.startsWith("data: "));
      if (!line) continue;
      try {
        const event = JSON.parse(line.slice(6)) as Record<string, unknown>;
        onEvent(event);
        // 服务端校验失败后立即释放读取锁，调用方 finally 可恢复按钮与关闭状态。
        if (event.type === "error") {
          await reader.cancel().catch(() => undefined);
          return;
        }
      } catch {
        /* ignore malformed chunk */
      }
    }
  }
}

/** 管理员用未保存的 Skill 草稿执行一次真实生成；服务端不会落正式文档。 */
export async function streamSkillTest(
  body: {
    kind: "requirements" | "prd" | "prototype" | "prd_review";
    skillContent: string;
    input: string;
    agent?: AgentId;
    model?: string;
  },
  onEvent: (event: Record<string, unknown>) => void,
  signal?: AbortSignal,
) {
  await prepareTeamDataRequest(signal,15*60*1000);
  const token = getToken();
  const res = await fetch(apiUrl("/api/skill-templates/test"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...hybridCloudDataHeaders(),
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || `Skill 测试失败（${res.status}）`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      const line = part.split("\n").find((item) => item.startsWith("data: "));
      if (!line) continue;
      try {
        onEvent(JSON.parse(line.slice(6)) as Record<string, unknown>);
      } catch {
        /* ignore malformed event */
      }
    }
  }
}

export async function streamAdviceGenerate(
  projectId:string,
  body:Record<string,unknown>,
  onEvent:(event:Record<string,unknown>)=>void,
) {
  await prepareTeamDataRequest(undefined,15*60*1000);
  const token=getToken();
  const res=await fetch(apiUrl(`/api/projects/${projectId}/advice-documents/generate`),{
    method:"POST",
    headers:{"Content-Type":"application/json",Accept:"text/event-stream",...(token?{Authorization:`Bearer ${token}`}:{}) ,...hybridCloudDataHeaders()},
    body:JSON.stringify(body),
  });
  if(!res.ok||!res.body){const data=await res.json().catch(()=>({})) as {error?:string};throw new Error(data.error||"生成建议失败")}
  const reader=res.body.getReader(),decoder=new TextDecoder();let buffer="";
  while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const parts=buffer.split("\n\n");buffer=parts.pop()||"";for(const part of parts){const line=part.split("\n").find(v=>v.startsWith("data: "));if(!line)continue;try{onEvent(JSON.parse(line.slice(6)) as Record<string,unknown>)}catch{/* ignore malformed event */}}}
}

/** 开发文件夹导入（SSE 进度） */
export async function streamImportBundle(
  projectId: string,
  body: {
    folderName: string;
    files: Array<{ relativePath: string; content: string }>;
    mode?: "replace" | "append";
  },
  onEvent: (event: Record<string, unknown>) => void,
) {
  await prepareTeamDataRequest();
  const token = getToken();
  const res = await fetch(
    apiUrl(`/api/projects/${projectId}/knowledge/import-bundle?stream=1`),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(
      (data as { error?: string }).error || `导入失败（${res.status}）`,
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      const line = part.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      try {
        onEvent(JSON.parse(line.slice(6)));
      } catch {
        /* ignore */
      }
    }
  }
}

/** 图片转原型（SSE：progress / result / error） */
export async function streamImageToPrototype(
  projectId: string,
  body: {
    brief: string;
    imageDataUrl: string;
    imageName?: string;
    scopeTitle?: string;
    agent: AgentId;
    baseRevision?:number;
  },
  onEvent: (event: Record<string, unknown>) => void,
  signal?: AbortSignal,
) {
  await prepareTeamDataRequest(signal,15*60*1000);
  const token = getToken();
  const res = await fetch(
    apiUrl(`/api/projects/${projectId}/image-to-prototype?stream=1`),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...hybridCloudDataHeaders(),
      },
      body: JSON.stringify(body),
      signal,
    },
  );
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(
      (data as { error?: string }).error || `图片转原型失败（${res.status}）`,
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      const line = part.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      try {
        onEvent(JSON.parse(line.slice(6)));
      } catch {
        /* ignore */
      }
    }
  }
}

/** 用已连接 Agent 查询项目知识库（SSE） */
export async function streamKnowledgeAsk(
  projectId: string,
  body: { query: string; agent?: AgentId },
  onEvent: (event: Record<string, unknown>) => void,
  signal?: AbortSignal,
) {
  throwIfSignalAborted(signal);
  await prepareTeamDataRequest(signal,15*60*1000);
  throwIfSignalAborted(signal);
  const token = getToken();
  const res = await fetch(apiUrl(`/api/projects/${projectId}/knowledge/ask`), {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...hybridCloudDataHeaders(),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(
      (data as { error?: string }).error || `知识库查询失败（${res.status}）`,
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      const line = part.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      try {
        onEvent(JSON.parse(line.slice(6)));
      } catch {
        /* ignore */
      }
    }
  }
}

/** Cloud account credential for the authenticated inference gateway, separate from local project JWT. */
export function xiaopCloudHeaders(): Record<string,string> {
 const token=localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY)||(!isPersonalEdition()?getToken():null);
 return token?{'X-PM-Xiaop-Token':token}:{};
}

export function generationDraftOwner():string {
 try{const payload=JSON.parse(atob((getToken()||'').split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));const id=String(payload.id||payload.sub||'');if(!id)return '';return JSON.stringify([id,isPersonalEdition()?'local':getTeamDataSession()?.baseUrl||'',isPersonalEdition()?'':getTeamDataSession()?.teamId||'']);}catch{return '';}
}
export async function streamGenerate(...args:Parameters<typeof streamGenerateRequest>){
 const [projectId,body,onEvent]=args;
 const task=beginGeneration((body.scopeTitles?.length?body.scopeTitles.join('、')+' · ':'')+({requirements:'需求分析',prd:'PRD',prototype:'原型'})[body.kind]+' · AI 生成',body.kind);
 const owner=generationDraftOwner(),pending={artifact:null as Record<string,unknown>|null};
 let id:string=crypto.randomUUID(),serverTask:ServerGenerationTask|null=null;
 let saved=false,failed=false,baseRevision:number|null=null,draft:GenerationDraft|null=null,storage=Promise.resolve();
 const persist=(value:GenerationDraft|null)=>{if(owner)storage=storage.then(()=>writeGenerationDraft(value,id)).catch(()=>{onEvent({type:'draft_warning',message:'生成结果暂存失败，请保持页面打开并复制生成内容'});});};
 setGenerationDraftActive(id,true);
 const stopRenewal=maintainTeamGenerationSession();
 try{
  serverTask={id,projectId,owner,kind:body.kind,baseRevision:null,sequence:0,status:'running',label:'正在建立生成任务',updatedAt:Date.now()};
  try{updateServerGenerationTask(serverTask);}catch{}
  await streamGenerateRequest(projectId,{...body,generationId:id},event=>{
   if(event.type==='job_created'){
    setGenerationDraftActive(id,false);if(id!==String(event.generationId)){try{removeServerGenerationTask(id,owner);}catch{}}id=String(event.generationId);setGenerationDraftActive(id,true);
    serverTask={id,projectId,owner,kind:body.kind,baseRevision:null,sequence:0,status:'running',label:'正在生成',updatedAt:Date.now()};
    try{updateServerGenerationTask(serverTask);}catch{onEvent({type:'draft_warning',message:'任务恢复索引无法写入，本次刷新后需到原项目检查结果'});}
   }

   if(event.type==='generation_started'&&Number.isInteger(event.baseRevision)){baseRevision=Number(event.baseRevision);if(serverTask){serverTask.baseRevision=baseRevision;try{updateServerGenerationTask(serverTask);}catch{}}}
   if(event.type==='artifact'){draft={id,owner,projectId,kind:body.kind,content:String(event.content||''),baseRevision,updatedAt:Date.now(),status:'saving',...(event.binding&&typeof event.binding==='object'?{binding:event.binding as GenerationDraft['binding']}:{})};persist(draft);}
   if(event.type==='saved'){saved=true;persist(null);try{removeServerGenerationTask(id,owner);}catch{}}
   if(event.type==='error'){failed=true;if(draft){draft={...draft,status:'failed',error:String(event.message||'保存失败')};persist(draft);}}
   if(event.type==='logic')task.update(String((event.steps as Array<{status:string;label:string}>)?.find(s=>s.status==='running')?.label||'正在生成'));
   for(const output of committedGenerationEvents(event,pending))onEvent(output);
  });
  if(!saved&&draft&&!failed){failed=true;persist({...(draft as GenerationDraft),status:'failed',error:'连接结束但未收到保存确认，请核对服务器版本后恢复'});onEvent({type:'error',message:'未收到保存确认，请先核对正式文档，并保留当前生成内容'});}
  task.finish(saved&&!failed?'success':'error');
 }catch(error){if(draft)persist({...(draft as GenerationDraft),status:'failed',error:error instanceof Error?error.message:'生成中断'});task.finish('error');throw error;}
 finally{stopRenewal();await storage;setGenerationDraftActive(id,false);}
}

/** 团队管理始终访问指定云端，个人版也使用云端身份。 */
export async function teamCloudApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(CLOUD_ACCOUNT_TOKEN_KEY);
  if (!token) throw new Error("请重新登录云端账号后管理团队");
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (options.body) headers.set("Content-Type", "application/json");
  const url=`${getAuthCloudBase()}${path}`;
  const isRead=(options.method||'GET').toUpperCase()==='GET';
  const perform=async()=>{
  const timeout=isRead?abortSignalTimeout(12000):null;
  let res:Response;
  try{res=await fetch(url,{...options,headers,signal:timeout?(options.signal?abortSignalAny([options.signal,timeout]):timeout):options.signal});}
  catch(error){if(timeout?.aborted&&!options.signal?.aborted)throw new Error('团队配置读取超时，请检查账号平台或团队服务器网络后重试');throw error;}
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message=typeof data?.error === "string" && data.error.trim()?data.error:
      res.status===404&&/\/(object-storage|data-server|team-workspace)(?:\/|$)/.test(path)?"账号平台配置接口返回 404，请检查平台 API 版本和反向代理路由；此提示不代表团队存储程序未启动":
      `云端团队请求失败（HTTP ${res.status}），请重新登录或检查配置`;
    throw Object.assign(new Error(message),{status:res.status,data});
  }
  if (!data || typeof data !== "object") throw new Error("账号平台未返回有效 JSON，请检查 API 的反向代理路由");
  return data as T;
  };
  return isRead&&!options.signal?coalesceConfigurationRead(JSON.stringify([url,[...headers.entries()]]),perform):perform();
}
