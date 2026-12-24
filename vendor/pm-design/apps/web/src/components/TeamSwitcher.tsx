import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { clearAllOpenProjectTabs } from "../openProjectTabs";
import { emitTeamChanged, type TeamInfo } from "../teamEvents";
import { TeamManagePanel } from "./TeamManagePanel";

export type { TeamInfo };

type Props = {
  onSwitched?: (team: TeamInfo) => void;
};

/**
 * 蓝湖式：顶栏右上角当前团队按钮 + 下拉（切换 / 创建 / 成员与设置）。
 * 切换后清项目 Tab、回首页并发事件，不整页刷新。
 */
export function TeamSwitcher({ onSwitched }: Props) {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const [teams, setTeams] = useState<TeamInfo[]>([]);
  const [activeTeamId, setActiveTeamId] = useState("");
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [manageOpen, setManageOpen] = useState(false);
  const [manageTeamId, setManageTeamId] = useState("");
  const [focusInvite, setFocusInvite] = useState(false);

  const load = useCallback(async () => {
    const r = await api<{ teams: TeamInfo[]; activeTeamId: string }>(
      "/api/teams",
    );
    setTeams(r.teams || []);
    setActiveTeamId(r.activeTeamId || "");
  }, []);

  useEffect(() => {
    load().catch((e) =>
      setError(e instanceof Error ? e.message : "加载团队失败"),
    );
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setCreating(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setCreating(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const active = teams.find((t) => t.id === activeTeamId);

  async function applySwitch(team: TeamInfo, opts?: { openManage?: boolean; focusInvite?: boolean }) {
    clearAllOpenProjectTabs();
    setActiveTeamId(team.id);
    onSwitched?.(team);
    emitTeamChanged({
      teamId: team.id,
      teamName: team.name,
      kind: team.kind,
    });
    setToast(
      `已切换到「${team.name}」（需求/知识库按此团队隔离）`,
    );
    setOpen(false);
    setCreating(false);
    navigate("/", { replace: true });
    if (opts?.openManage) {
      setManageTeamId(team.id);
      setFocusInvite(Boolean(opts.focusInvite));
      setManageOpen(true);
    }
  }

  async function switchTeam(teamId: string) {
    if (!teamId || teamId === activeTeamId || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<{ team: TeamInfo; activeTeamId: string }>(
        "/api/me/active-team",
        {
          method: "PUT",
          body: JSON.stringify({ teamId }),
        },
      );
      await applySwitch(r.team);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "切换失败");
    } finally {
      setBusy(false);
    }
  }

  async function createTeam(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const created = await api<{ team: TeamInfo }>("/api/teams", {
        method: "POST",
        body: JSON.stringify({ name: newName.trim() }),
      });
      const switched = await api<{ team: TeamInfo; activeTeamId: string }>(
        "/api/me/active-team",
        {
          method: "PUT",
          body: JSON.stringify({ teamId: created.team.id }),
        },
      );
      setNewName("");
      await load();
      await applySwitch(switched.team, {
        openManage: true,
        focusInvite: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建失败");
    } finally {
      setBusy(false);
    }
  }

  function openManage() {
    const id = activeTeamId || teams[0]?.id || "";
    if (!id) return;
    setManageTeamId(id);
    setFocusInvite(false);
    setManageOpen(true);
    setOpen(false);
  }

  return (
    <div className="team-switcher team-switcher-lanhu" ref={rootRef}>
      <button
        type="button"
        className="team-switcher-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={busy || teams.length === 0}
        onClick={() => {
          setOpen((v) => !v);
          setCreating(false);
          setError("");
        }}
      >
        <span className="team-switcher-trigger-name">
          {active?.name || "选择团队"}
        </span>
        {active?.kind === "personal" ? (
          <span className="team-switcher-badge">个人</span>
        ) : null}
        <span className="team-switcher-caret" aria-hidden>
          ▾
        </span>
      </button>

      {open ? (
        <div className="team-switcher-menu" role="listbox">
          <div className="team-switcher-menu-title">切换团队</div>
          <ul className="team-switcher-list">
            {teams.map((t) => {
              const selected = t.id === activeTeamId;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    className={
                      selected
                        ? "team-switcher-item is-active"
                        : "team-switcher-item"
                    }
                    role="option"
                    aria-selected={selected}
                    disabled={busy}
                    onClick={() => void switchTeam(t.id)}
                  >
                    <span className="team-switcher-item-main">
                      <span className="team-switcher-item-name">{t.name}</span>
                      {t.kind === "personal" ? (
                        <span className="meta">个人空间</span>
                      ) : null}
                    </span>
                    {selected ? (
                      <span className="team-switcher-check" aria-hidden>
                        ✓
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="team-switcher-divider" />
          {creating ? (
            <form className="team-switcher-create" onSubmit={createTeam}>
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="团队名称"
                disabled={busy}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || !newName.trim()}
              >
                创建
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => {
                  setCreating(false);
                  setNewName("");
                }}
              >
                取消
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="team-switcher-action"
              disabled={busy}
              onClick={() => setCreating(true)}
            >
              创建团队…
            </button>
          )}
          {active?.kind !== "personal" ? (
            <button
              type="button"
              className="team-switcher-action"
              disabled={busy || !activeTeamId}
              onClick={openManage}
            >
              成员与设置
            </button>
          ) : null}
          {error ? (
            <p className="meta team-switcher-error">{error}</p>
          ) : null}
        </div>
      ) : null}

      {toast
        ? createPortal(
            <div className="team-switcher-toast" role="status">
              {toast}
            </div>,
            document.body,
          )
        : null}

      {manageOpen && manageTeamId
        ? createPortal(
            <div
              className="team-manage-overlay"
              role="dialog"
              aria-modal="true"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                  setManageOpen(false);
                  setFocusInvite(false);
                }
              }}
            >
              <div className="team-manage-sheet">
                <TeamManagePanel
                  teamId={manageTeamId}
                  focusInvite={focusInvite}
                  onTeamUpdated={(t) => {
                    setTeams((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, ...t } : x)),
                    );
                    if (t.id === activeTeamId) {
                      /* name may have changed */
                    }
                  }}
                  onClose={() => {
                    setManageOpen(false);
                    setFocusInvite(false);
                    void load();
                  }}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
