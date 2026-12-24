import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {getAuthCloudBase, teamCloudApi} from "../api";
import { useAuth } from "../auth";
import { BrandMark } from "../components/BrandMark";

type InviteInfo = {
  teamId: string;
  teamName: string;
  role: "admin" | "member";
  expiresAt?: string | null;
};

/**
 * 团队邀请落地页（公开路由，路径 /invite/team/:token）。
 * 与文档分享 /share/:token 分离，避免混用。
 * 已登录可直接加入；未登录先去注册/登录，再回到本页加入。
 */
export function TeamInvitePage() {
  const { token = "" } = useParams();
  const [search] = useSearchParams();
  const { user, loading: authLoading, switchWorkspace } = useAuth();
  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [joinedTeamId,setJoinedTeamId]=useState("");
  const desktop = Boolean(window.pmDesignDesktop);
  const autoJoin = desktop && search.get("join") === "1";
  const autoTried = useRef(false);

  useEffect(() => {
    if (!token) {
      setError("邀请链接无效");
      return;
    }
    setError("");
    fetch(`${getAuthCloudBase()}/api/team-invites/${encodeURIComponent(token)}`).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"邀请链接无效");return data as InviteInfo;})
      .then(setInfo)
      .catch((e) =>
        setError(e instanceof Error ? e.message : "邀请链接无效"),
      );
  }, [token]);

  async function join() {
    if (!desktop || !token || !user) return;
    setBusy(true);
    setError("");
    try {
      const r = await teamCloudApi<{
        alreadyMember: boolean;
        team: { id: string; name: string; kind: "personal" | "org" };
        activeTeamId: string;
      }>(`/api/team-invites/${encodeURIComponent(token)}/accept`, {
        method: "POST",
        body: "{}",
      });
      setJoinedTeamId(r.team.id);
      setDone(r.alreadyMember?`你已在「${r.team.name}」中`:`已加入「${r.team.name}」，已获得团队账号资格`);
      await switchWorkspace(r.team.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加入失败");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!autoJoin || !user || !info || done || busy || autoTried.current) return;
    autoTried.current = true;
    void join();
  }, [autoJoin, user, info, done, busy]);

  const loginNext = `/invite/team/${encodeURIComponent(token)}?join=1`;
  const loginHref = `/login?next=${encodeURIComponent(loginNext)}`;

  if (!desktop) return (
    <div className="team-invite-page"><div className="team-invite-card">
      <BrandMark variant="rail" />
      <p className="meta team-invite-kicker">团队邀请</p>
      <h1>在桌面端加入团队</h1>
      {error ? <p className="form-error">{error}</p> : <>
        {info ? <p className="team-invite-name">{info.teamName}</p> : <p className="meta">正在检查邀请链接…</p>}
        <p className="meta">请打开 PM Design 桌面端，登录后确认加入此团队。</p>
        {info && <a className="btn btn-primary" href={`pm-design://invite/team/${encodeURIComponent(token)}`}>打开 PM Design</a>}
        <p className="meta">未能打开？请先安装或更新支持团队邀请的桌面版本，再点击上方按钮。</p>
        <a className="btn btn-ghost" href="https://pmhub.fun/download.html">下载桌面端</a>
      </>}
    </div></div>
  );
  return (
    <div className="team-invite-page">
      <div className="team-invite-card">
        <BrandMark variant="rail" />
        <p className="meta team-invite-kicker">团队邀请</p>
        <h1>加入团队</h1>

        {authLoading ? <p className="meta">加载中…</p> : null}

        {error ? <p className="form-error">{error}</p> : null}
        {done ? <p className="meta">{done}</p> : null}
        {joinedTeamId ? <button className="btn btn-primary" disabled={busy} onClick={()=>{setBusy(true);setError("");void switchWorkspace(joinedTeamId).catch(e=>setError(e instanceof Error?e.message:"进入失败")).finally(()=>setBusy(false));}}>重新检测并进入团队版</button> : null}

        {info && !done ? (
          <>
            <p className="team-invite-name">{info.teamName}</p>
            <p className="meta">
              邀请你以成员身份加入。此链接与文档分享链接不同，仅用于加入团队。
            </p>

            {user ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void join()}
              >
                {busy ? "加入中…" : "加入团队"}
              </button>
            ) : (
              <div className="team-invite-actions">
                <Link className="btn btn-primary" to={loginHref}>
                  登录后加入
                </Link>
              </div>
            )}
          </>
        ) : null}

        {!info && !error && !authLoading ? (
          <p className="meta">正在检查邀请链接…</p>
        ) : null}

        <p className="meta team-invite-foot">
          <Link to="/">返回工作台</Link>
        </p>
      </div>
    </div>
  );
}
