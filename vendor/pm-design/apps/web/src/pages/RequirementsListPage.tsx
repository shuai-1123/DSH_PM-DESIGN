import {MoreActionsIcon} from '../components/MoreActionsIcon';
import {EmptyState} from "../components/EmptyState";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, isPersonalEdition } from "../api";
import { CreateRequirementDialog } from "../components/CreateRequirementDialog";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { appNavItems } from "../appNav";
import {
  removeOpenProjectTab,
  upsertOpenProjectTab,
} from "../openProjectTabs";
import { subscribeTeamChanged } from "../teamEvents";
import {
  ProjectCoverWireframe,
  coverSeedFromId,
} from "../components/ProjectCoverWireframe";

export type ProjectKind = "project" | "mini";

export type ProjectListItem = {
  id: string;
  name: string;
  description: string;
  role: string;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
  createdByName?: string;
  hasPrototype?: boolean;
  /** project=项目需求 mini=小需求 */
  projectKind?: ProjectKind;
  members?: Array<{ id: string; displayName: string }>;
};

/** 封面与品牌蓝色及加载页保持一致 */
export const COVER_BG =
  "linear-gradient(145deg, #fcfdff 0%, #f6f8fc 55%, #edf2f9 100%)";
const PAGE_SIZE = 12;

/** 已有原型默认进入左侧聊天、右侧原型；空白小需求保留工作室入口。 */
export function projectEntryPath(p: {
  id: string;
  projectKind?: string;
  hasPrototype?: boolean;
}) {
  if (p.projectKind === "mini" && !p.hasPrototype) {
    return `/projects/${p.id}/prototype-studio`;
  }
  return `/projects/${p.id}/chat`;
}

export function formatRelativeTime(iso: string) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  const diff = Date.now() - t;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "刚刚更新";
  if (m < 60) return `${m} 分钟前更新`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时前更新`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} 天前更新`;
  const date = new Date(t);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")} 更新`;
}

/** 需求菜单：参考蓝湖 / MasterGo 的项目卡片列表 */
export function RequirementsListPage() {
  const nav = useNavigate();
  const teamMode=!isPersonalEdition();
  const [serverPage,setServerPage]=useState<{total:number}|null>(null);
  const [serverStats,setServerStats]=useState<{total:number;active:number;prototypes:number;mini:number}|null>(null);
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    let live=true;const controller=new AbortController();
    function refresh() {
      const url=teamMode?`/api/projects?page=${page}&pageSize=${PAGE_SIZE}&q=${encodeURIComponent(query.trim())}`:'/api/projects';
      api<{projects:ProjectListItem[];pagination?:{total:number};stats?:{total:number;active:number;prototypes:number;mini:number}}>(url,{signal:controller.signal})
        .then(result=>{if(live){setProjects(result.projects);setServerPage(result.pagination||null);setServerStats(result.stats||null);setError('');}})
        .catch(error=>{if(live&&!controller.signal.aborted)setError(error.message);});
    }
    const timer=setTimeout(refresh,query.trim()?250:0),unsubscribe=subscribeTeamChanged(refresh);
    return()=>{live=false;clearTimeout(timer);controller.abort();unsubscribe();};
  }, [teamMode,page,query]);

  useEffect(() => {
    function onDocClick() {
      setMenuId(null);
    }
    if (menuId) {
      document.addEventListener("click", onDocClick);
      return () => document.removeEventListener("click", onDocClick);
    }
  }, [menuId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (serverPage||!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.createdByName || "").toLowerCase().includes(q),
    );
  }, [projects, query,serverPage]);

  const totalPages = Math.max(1, Math.ceil((serverPage?.total??filtered.length) / PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [query]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return serverPage?filtered:filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page,serverPage]);


  async function deleteProject(p: ProjectListItem) {
    if (p.role !== "owner") {
      setError("只有项目所有者可以删除");
      return;
    }
    if (!window.confirm(`确定删除「${p.name}」？删除后无法恢复。`)) return;
    setBusyId(p.id);
    setError("");
    setMenuId(null);
    try {
      await api(`/api/projects/${p.id}`, { method: "DELETE" });
      removeOpenProjectTab(p.id);
      setProjects((list) => list.filter((x) => x.id !== p.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    } finally {
      setBusyId("");
    }
  }

  function openProject(p: ProjectListItem) {
    const path = projectEntryPath(p);
    upsertOpenProjectTab({ id: p.id, name: p.name, path });
    nav(path);
  }

  async function createRequirement(input: {
    name: string;
    projectKind: ProjectKind;
    description: string;
  }) {
    setCreateBusy(true);
    setCreateError("");
    try {
      const project = await api<{
        id: string;
        projectKind: ProjectKind;
      }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name: input.name,
          description: input.description,
          projectKind: input.projectKind,
        }),
      });
      setCreateOpen(false);
      if (input.projectKind === "mini") {
        const path = `/projects/${project.id}/prototype-studio`;
        upsertOpenProjectTab({ id: project.id, name: input.name, path });
        nav(path);
      } else {
        const path = `/projects/${project.id}/chat`;
        upsertOpenProjectTab({ id: project.id, name: input.name, path });
        nav(path, {
          state: { autoMessage: input.description },
        });
      }
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "创建失败");
      setCreateBusy(false);
    }
  }

  return (
    <WorkspaceShell items={appNavItems()}>
      <div className="od-main od-proj-page">
        <WorkspacePageHeader title="全部设计" eyebrow="DESIGNS" meta={`${serverStats?.total??projects.length} 个设计`} actions={<>
          <label className="workspace-page-header-search"><span aria-hidden>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索设计名称、描述…" aria-label="搜索设计" /></label>
          <button type="button" className="btn btn-primary" onClick={()=>{setCreateError("");setCreateOpen(true);}}>创建新的设计</button>
        </>} />

        <main className="od-proj-body">
          {error ? <div className="error">{error}</div> : null}




          <div className="od-proj-section-head">
            <div>
              {query.trim() ? <h2>搜索结果</h2> : null}
              {query.trim() ? <p>找到 {serverPage?.total??filtered.length} 个匹配设计</p> : null}
            </div>
          </div>

          {filtered.length ? (
            <>
              <div className="od-proj-grid">
                {pageItems.map((p) => (
                  <article
                    key={p.id}
                    className={`od-proj-card${menuId === p.id ? " is-menu-open" : ""}`}
                  >
                    <button
                      type="button"
                      className="od-proj-cover"
                      style={{ background: COVER_BG }}
                      onClick={() => openProject(p)}
                      aria-label={`打开 ${p.name}`}
                    >
                      <ProjectCoverWireframe seed={coverSeedFromId(p.id)} />
                    </button>

                    <div className="od-proj-info">
                      <div className="od-proj-info-row">
                        <button
                          type="button"
                          className="od-proj-name"
                          title={p.name}
                          onClick={() => openProject(p)}
                        >
                          {p.name}
                        </button>
                        {p.role === "owner" ? (
                          <div className="od-proj-more-wrap">
                            <button
                              type="button"
                              className="od-proj-more"
                              aria-label="更多操作"
                              disabled={busyId === p.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setMenuId((id) => (id === p.id ? null : p.id));
                              }}
                            >
                              <MoreActionsIcon/>
                            </button>
                            {menuId === p.id ? (
                              <div
                                className="od-proj-menu"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="od-proj-menu-item"
                                  onClick={() => openProject(p)}
                                >
                                  打开
                                </button>
                                <button
                                  type="button"
                                  className="od-proj-menu-item is-danger"
                                  disabled={busyId === p.id}
                                  onClick={() => void deleteProject(p)}
                                >
                                  删除项目
                                </button>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="od-proj-meta">
                        <span className="od-proj-time">
                          {formatRelativeTime(p.updatedAt)}
                        </span>
                        <div className="od-proj-people">
                          {(p.members?.length
                            ? p.members
                            : p.createdByName
                              ? [{ id: "c", displayName: p.createdByName }]
                              : []
                          )
                            .slice(0, 4)
                            .map((m) => (
                              <span
                                key={m.id}
                                className="od-proj-avatar"
                                title={m.displayName}
                              >
                                {(m.displayName || "?").slice(0, 1)}
                              </span>
                            ))}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 ? (
                <nav className="od-proj-pager" aria-label="分页">
                  <button
                    type="button"
                    className="od-proj-pager-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    上一页
                  </button>
                  <span className="od-proj-pager-info">
                    第 {page} / {totalPages} 页
                    <span className="meta">
                      {" "}
                      · 共 {filtered.length} 个
                    </span>
                  </span>
                  <button
                    type="button"
                    className="od-proj-pager-btn"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    下一页
                  </button>
                </nav>
              ) : null}
            </>
          ) : (
            <EmptyState title={query.trim()?"未找到相关设计":"还没有设计"} description={query.trim()?"换个关键词试试，或清空搜索查看全部设计。":"点击右上角「创建新的设计」，开始第一个设计。"}/>
          )}
        </main>

      </div>

      <CreateRequirementDialog
        open={createOpen}
        busy={createBusy}
        error={createError}
        onClose={() => {
          if (createBusy) return;
          setCreateOpen(false);
          setCreateError("");
        }}
        onConfirm={createRequirement}
      />
    </WorkspaceShell>
  );
}
