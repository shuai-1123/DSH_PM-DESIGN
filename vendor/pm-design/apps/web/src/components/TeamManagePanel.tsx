import { FormEvent, useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import type { TeamInfo } from "../teamEvents";

export type TeamMember = {
  userId: string;
  username: string;
  displayName: string;
  role: "owner" | "admin" | "member";
  joinedAt?: string;
};

type TeamInvite = {
  token: string;
  teamId: string;
  role: "admin" | "member";
  createdAt: string;
  expiresAt: string | null;
  useCount: number;
  targetUsername?: string | null;
};

type Props = {
  teamId: string;
  request?: typeof api;
  inviteBase?: string;
  /** 打开时是否把焦点放到邀请输入框 */
  focusInvite?: boolean;
  onTeamUpdated?: (team: TeamInfo) => void;
  onClose?: () => void;
};

function inviteUrl(token: string, base = window.location.origin) {
  const origin = base.replace(/\/+$/, "");
  const publicBase = origin === "https://work.pmhub.fun" ? "https://pmhub.fun" : origin;
  return `${publicBase}/invite/team/${encodeURIComponent(token)}`;
}

/**
 * 当前团队的成员与设置（个人空间只读；组织团队可邀请/改角色）。
 * 供顶栏下拉浮层与 /teams 页共用。
 */
export function TeamManagePanel({
  teamId,
  request = api,
  inviteBase,
  focusInvite,
  onTeamUpdated,
  onClose,
}: Props) {
  const { user } = useAuth();
  const [team, setTeam] = useState<TeamInfo | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invite, setInvite] = useState<TeamInvite | null>(null);
  const [inviteName, setInviteName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!teamId) return;
    const [tRes, mRes] = await Promise.all([
      request<{ team: TeamInfo }>(`/api/teams/${teamId}`),
      request<{ members: TeamMember[] }>(`/api/teams/${teamId}/members`),
    ]);
    setTeam(tRes.team);
    setMembers(mRes.members || []);
    onTeamUpdated?.(tRes.team);

  }, [teamId, onTeamUpdated, request]);

  useEffect(() => {
    setError("");
    setMsg("");
    setCopied(false);
    setInvite(null);
    load().catch((e) =>
      setError(e instanceof Error ? e.message : "加载失败"),
    );
  }, [load]);

  useEffect(() => {
    if (!focusInvite) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById("team-manage-invite");
      el?.focus();
    }, 80);
    return () => window.clearTimeout(t);
  }, [focusInvite, teamId]);

  const isPersonal = team?.kind === "personal";
  const canManage = team?.role === "owner" || team?.role === "admin";


  async function inviteByUsername(e: FormEvent) {
    e.preventDefault();
    if (!teamId || isPersonal || busy) return;
    const phone=inviteName.trim();
    if(!/^1[3-9]\d{9}$/.test(phone)){setError('请输入正确的 11 位手机号');return;}
    setBusy(true);setError('');setMsg('');setInvite(null);setCopied(false);
    try {
      const result=await request<{invite:TeamInvite}>(`/api/teams/${teamId}/invites`,{method:'POST',body:JSON.stringify({username:phone,role:'member',regenerate:false})});
      if(result.invite.targetUsername!==phone)throw new Error('平台尚未支持手机号邀请，请更新平台服务端');
      setInvite(result.invite);
      setMsg('邀请链接已生成，请复制并发送给对方。');
    } catch(err){setError(err instanceof Error?err.message:'生成邀请链接失败');}
    finally{setBusy(false);}
  }

  async function copyInviteLink(){
    if(!invite)return;
    setError('');
    try{await navigator.clipboard.writeText(inviteUrl(invite.token,inviteBase));setCopied(true);}
    catch{setError('复制失败，请选中链接手动复制');}
  }

  async function changeRole(userId: string, role: "admin" | "member") {
    if (!teamId || isPersonal) return;
    setBusy(true);
    setError("");
    try {
      await request(`/api/teams/${teamId}/members/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新角色失败");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(userId: string) {
    if (!teamId || isPersonal) return;
    if (!window.confirm("确定移出该成员？")) return;
    setBusy(true);
    setError("");
    try {
      await request(`/api/teams/${teamId}/members/${userId}`, {
        method: "DELETE",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "移除失败");
    } finally {
      setBusy(false);
    }
  }

  if (!team) {
    return (
      <div className="team-manage-panel">
        {error ? <p className="form-error">{error}</p> : null}
        <p className="meta">加载中…</p>
      </div>
    );
  }

  const linkText = invite ? inviteUrl(invite.token, inviteBase) : "";

  return (
    <div className="team-manage-panel">
      {onClose?<div className="team-manage-head"><button type="button" className="btn btn-ghost" onClick={onClose}>关闭</button></div>:null}

      {error ? <p className="form-error">{error}</p> : null}
      {msg ? <p className="meta">{msg}</p> : null}

      <h3 className="team-members-heading">成员</h3>

      {!isPersonal && canManage ? (
        <form className="inline-form" onSubmit={inviteByUsername}>
          <input
            id="team-manage-invite"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="输入对方手机号"
            aria-label="受邀人手机号"
            maxLength={11}
            disabled={busy}
            inputMode="numeric"
          />
          <button
            type="submit"
            className="btn"
            disabled={busy || !inviteName.trim()}
          >
            按手机号邀请
          </button>
        </form>
      ) : null}

      {!isPersonal&&canManage&&invite?<div className="team-invite-result" role="status">
        <p className="meta">受邀手机号：{invite.targetUsername}</p>
        <div className="inline-form"><input className="team-invite-link-input" readOnly value={linkText} aria-label="团队邀请链接" onFocus={e=>e.currentTarget.select()}/><button type="button" className="btn" onClick={()=>void copyInviteLink()}>{copied?'已复制':'复制邀请链接'}</button></div>
      </div>:null}

      <table className="teams-members">
        <thead>
          <tr>
            <th>姓名</th>
            <th>手机号</th>
            <th>角色</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.userId}>
              <td>{m.displayName}</td>
              <td>{m.username}</td>
              <td>
                {!isPersonal &&
                canManage &&
                m.role !== "owner" &&
                m.userId !== user?.id ? (
                  <select
                    className="team-member-role-select"
                    aria-label={`调整${m.displayName}的角色`}
                    value={m.role}
                    disabled={busy}
                    onChange={(e) =>
                      changeRole(
                        m.userId,
                        e.target.value as "admin" | "member",
                      )
                    }
                  >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                  </select>
                ) : (
                  <span className="team-member-role-text">{m.role}</span>
                )}
              </td>
              <td>
                {!isPersonal &&
                canManage &&
                m.role !== "owner" &&
                m.userId !== user?.id ? (
                  <button
                    type="button"
                    className="btn btn-ghost team-member-remove"
                    disabled={busy}
                    onClick={() => removeMember(m.userId)}
                  >
                    移出
                  </button>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
