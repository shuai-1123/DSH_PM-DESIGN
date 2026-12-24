import {WORKSPACE_MODE_KEY,WORKSPACE_ERROR_KEY,transitionWorkspace,workspaceMode,workspaceUser,requestTeamWorkspace} from "./workspaceSession";
import {clearAllOpenProjectTabs} from "./openProjectTabs";
import {allowProjectNavigation} from "./projectNavigationGuard";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  ensureTeamDataSession,
  prepareTeamDataRequest,
  setTeamDataSession,
  clearTeamDataSession,
  activateLocalPluginSession,
  adoptCloudSessionToLocal,
  api,
  deactivateLocalPluginSession,
  getAuthCloudBase,
  teamCloudApi,
  getToken,
  isPersonalEdition,
  setAccountEdition,
  setToken,
  setCloudAdminToken,
  setCloudAccountToken,
  type User,
} from "./api";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (
    username: string,
    password: string,
    inviteCode?: string,
  ) => Promise<void>;
  register: (
    username: string,
    password: string,
    displayName: string,
  ) => Promise<void>;
  logout: () => void;
  switchWorkspace: (teamId?: string) => Promise<void>;
  workspaceError: string;
};

const Ctx = createContext<AuthCtx | null>(null);

/** 标记：当前会话来自云端账号（禁止纯本机无账号态） */
const CLOUD_ACCOUNT_SESSION_KEY = "pm-design-cloud-account-session";

function markCloudAccountSession() {
  try {
    localStorage.setItem(CLOUD_ACCOUNT_SESSION_KEY, "1");
  } catch {
    /* ignore */
  }
}

function clearCloudAccountSession() {
  try {
    localStorage.removeItem(CLOUD_ACCOUNT_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function hasCloudAccountSession(): boolean {
  try {
    return localStorage.getItem(CLOUD_ACCOUNT_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

/** Login always starts in the personal workspace, including entitled team accounts. */
async function finishAuthSession(r: { token: string; user: User }) {
  const local = await adoptCloudSessionToLocal(r.token, getAuthCloudBase());
  clearTeamDataSession();
  setAccountEdition("personal");
  localStorage.setItem(WORKSPACE_MODE_KEY,"personal");
  setToken(local.token);
  setCloudAccountToken(r.token);
  setCloudAdminToken(r.user.accountRole === "admin" ? r.token : null);
  markCloudAccountSession();
  return workspaceUser(local.user,"personal");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [workspaceError,setWorkspaceError]=useState(()=>sessionStorage.getItem(WORKSPACE_ERROR_KEY)||"");
  useEffect(()=>{sessionStorage.removeItem(WORKSPACE_ERROR_KEY);},[]);

  useEffect(() => {
    // HARNESS_LOCAL_RESTORE: do not restore a previous remote team session.
    clearTeamDataSession();setAccountEdition('personal');localStorage.setItem(WORKSPACE_MODE_KEY,'personal');
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    // 无云端账号会话标记 → 视为无效（清掉旧的纯本机登录态）
    if (!hasCloudAccountSession()) {
      setToken(null);
      setAccountEdition("personal");
      setLoading(false);
      return;
    }
    let live=true;
    const restore=async()=>{
      if(workspaceMode(localStorage.getItem(WORKSPACE_MODE_KEY))==='team'){
        try{
          const list=await teamCloudApi<{activeTeamId:string}>("/api/teams");
          const result=await requestTeamWorkspace(list.activeTeamId,teamCloudApi);
          if(!live)return;
          const cloudToken=localStorage.getItem("pm-design-cloud-account-token");
          if(!cloudToken)throw new Error("请重新登录云端账号");
          setTeamDataSession(result.dataServer);setAccountEdition('team');
          await prepareTeamDataRequest();
          if(!live)return;
          setUser(workspaceUser(result.user,'team'));
          return;
        }catch(e){
          if(!live)return;
          setWorkspaceError(e instanceof Error?e.message:'团队版不可用，已返回个人版');
          clearTeamDataSession();setAccountEdition('personal');localStorage.setItem(WORKSPACE_MODE_KEY,'personal');
          const local=await api<{user:User}>('/api/auth/me');
          if(!live)return;
          setUser(workspaceUser(local.user,'personal'));
          return;
        }
      }
      setAccountEdition('personal');
      const result=await api<{user:User}>('/api/auth/me');
      if(live)setUser(workspaceUser(result.user,'personal'));
    };
    void restore().catch(()=>{
      if(!live)return;
      setToken(null);setAccountEdition(null);clearCloudAccountSession();
    }).finally(()=>{if(live)setLoading(false);});
    return()=>{live=false;};
  }, []);

  useEffect(() => {
    if (!user) return;
    const activate = () => {
      if (document.hidden) return;
      void activateLocalPluginSession().catch(() => {
        // Login remains usable if the optional local plugin handoff is offline.
      });
    };
    activate();
    const timer = window.setInterval(activate, 30 * 60 * 1000);
    window.addEventListener("focus",activate);
    document.addEventListener("visibilitychange",activate);
    return () => { window.clearInterval(timer); window.removeEventListener("focus",activate); document.removeEventListener("visibilitychange",activate); };
  }, [user]);

  useEffect(()=>{
    if(user?.edition!=='team')return;
    const renew=()=>{if(!document.hidden)void ensureTeamDataSession().catch(()=>{});};
    const timer=window.setInterval(renew,45000);document.addEventListener('visibilitychange',renew);
    return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',renew);};
  },[user?.edition]);

  const login = useCallback(
    async (username: string, password: string, inviteCode = "") => {
      setAccountEdition("personal");
      const r = await api<{ token: string; user: User }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username,
          password,
          inviteCode: inviteCode.trim() || undefined,
        }),
      });
      const nextUser = await finishAuthSession(r);
      setUser(nextUser);
    },
    [],
  );

  const register = useCallback(
    async (username: string, password: string, displayName: string) => {
      setAccountEdition("personal");
      const r = await api<{ token: string; user: User }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username,
          password,
          displayName,
          edition: "personal",
        }),
      });
      const nextUser = await finishAuthSession(r);
      setUser(nextUser);
    },
    [],
  );

  const switchWorkspace = useCallback(async (teamId?: string) => {
    if (!await allowProjectNavigation(null)) return;
    setWorkspaceError('');
    if (teamId) {
      const token=localStorage.getItem("pm-design-cloud-account-token");
      await transitionWorkspace(async()=>{
        if(!token)throw new Error('请重新登录云端账号');
        const result=await requestTeamWorkspace(teamId,teamCloudApi);
        if(localStorage.getItem("pm-design-cloud-account-token")!==token)throw new Error("登录状态已变化，请重新选择工作空间");
        // Stage API routing for the local trust check; do not publish team mode yet.
        setTeamDataSession(result.dataServer);setAccountEdition("team");
        await api('/api/message-channels/workspace',{method:'POST',body:'{}'});
        if(localStorage.getItem("pm-design-cloud-account-token")!==token)throw new Error("登录状态已变化，请重新选择工作空间");
        return result;
      },result=>{
        localStorage.setItem(WORKSPACE_MODE_KEY,"team");setUser(workspaceUser(result.user,"team"));
      },error=>{
        if(localStorage.getItem("pm-design-cloud-account-token")!==token)return;
        const message=error instanceof Error?error.message:'团队连接失败';
        clearTeamDataSession();setAccountEdition("personal");localStorage.setItem(WORKSPACE_MODE_KEY,"personal");
        setUser(current=>current?workspaceUser(current,"personal"):current);setWorkspaceError(message);
        sessionStorage.setItem(WORKSPACE_ERROR_KEY,message);
        clearAllOpenProjectTabs();window.location.assign("/");
      });
    } else {
      const token = localStorage.getItem("pm-design-cloud-account-token");
      if (!token) throw new Error("请重新登录");
      const local = await adoptCloudSessionToLocal(token, getAuthCloudBase());
      if(localStorage.getItem("pm-design-cloud-account-token")!==token)throw new Error("登录状态已变化，请重新选择工作空间");
      clearTeamDataSession();setToken(local.token);setAccountEdition("personal");localStorage.setItem(WORKSPACE_MODE_KEY,"personal");setUser(workspaceUser(local.user,"personal"));
    }
    if(!teamId)await api('/api/message-channels/workspace',{method:'POST',body:'{}'});
    clearAllOpenProjectTabs();
    window.location.assign("/");
  }, []);

  const logout = useCallback(() => {
    void deactivateLocalPluginSession().catch(() => {});
    setToken(null);
    localStorage.removeItem("pm-design-workspace-mode");
    setUser(null);
    clearCloudAccountSession();
    setAccountEdition("personal");
  }, []);

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, switchWorkspace, workspaceError }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth 必须在 AuthProvider 内使用");
  return v;
}

export { isPersonalEdition };
