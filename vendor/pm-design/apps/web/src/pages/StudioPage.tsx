import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import { api, getTeamDataSession, isPersonalEdition, type Role } from "../api";
import { ShareDialog } from "../components/ShareDialog";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { appNavItems, rememberLastProjectId } from "../appNav";
import { updateOpenProjectTabName } from "../openProjectTabs";
import { useAuth } from "../auth";
import { KnowledgeCiteLiveProvider } from "../components/KnowledgeCiteLiveContext";

const RequirementsPanel = lazy(() => import("../components/RequirementsPanel").then((m) => ({ default: m.RequirementsPanel })));
const PrdPanel = lazy(() => import("../components/PrdPanel").then((m) => ({ default: m.PrdPanel })));
const PrototypePanel = lazy(() => import("../components/PrototypePanel").then((m) => ({ default: m.PrototypePanel })));
const PrototypeStudioPage = lazy(() => import("../components/PrototypeStudioPage").then((m) => ({ default: m.PrototypeStudioPage })));
const KnowledgePanel = lazy(() => import("../components/KnowledgePanel").then((m) => ({ default: m.KnowledgePanel })));
const SettingsPanel = lazy(() => import("../components/SettingsPanel").then((m) => ({ default: m.SettingsPanel })));
const AgentSettingsPanel = lazy(() => import("../components/AgentSettingsPanel").then((m) => ({ default: m.AgentSettingsPanel })));
const UsagePanel = lazy(() => import("../components/UsagePanel").then((m) => ({ default: m.UsagePanel })));
const FlowFormsPanel = lazy(() => import("../components/FlowFormsPanel").then((m) => ({ default: m.FlowFormsPanel })));
const SkillTemplatesPanel = lazy(() => import("../components/SkillTemplatesPanel").then((m) => ({ default: m.SkillTemplatesPanel })));
const StylesPanel = lazy(() => import("../components/StylesPanel").then((m) => ({ default: m.StylesPanel })));
const ChatPanel = lazy(() => import("../components/ChatPanel").then((m) => ({ default: m.ChatPanel })));

/** 表单 / skill / 样式 / 知识库 / 设置：顶栏显示菜单标题，不显示项目名 */
const FEATURE_VIEW_TITLES: Record<string, string> = {
  forms: "表单",
  "skill-templates": "skill",
  styles: "样式",
  knowledge: "知识库",
  agents: "agent",
  settings: "设置",
};

export function StudioPage() {
  const [chatHeaderActions,setChatHeaderActions]=useState<HTMLSpanElement|null>(null);
  const [studioHeaderActions, setStudioHeaderActions] = useState<HTMLSpanElement | null>(null);
  const { user } = useAuth();
  const { projectId = "" } = useParams();
  const location = useLocation();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [hasPrototype, setHasPrototype] = useState<boolean | null>(null);
  const [projectKind, setProjectKind] = useState<"project" | "mini">("project");
  const [error, setError] = useState("");
  const [view, setView] = useState("chat");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameBusy, setNameBusy] = useState(false);
  const [nameMsg, setNameMsg] = useState("");
  const [nameError, setNameError] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [librarySaveOpen,setLibrarySaveOpen]=useState(false);
  const [librarySaveBusy,setLibrarySaveBusy]=useState(false);
  const [librarySaveMessage,setLibrarySaveMessage]=useState('');
  async function saveToLibrary(){
    setLibrarySaveBusy(true);setLibrarySaveMessage('');
    try{
      const result=await api<{count:number}>('/api/prototype-library/sync-share',{method:'POST',body:JSON.stringify({projectId})});
      if(!result.count)throw new Error('当前需求没有可保存的原型，请先保存原型内容');
      setLibrarySaveOpen(false);setLibrarySaveMessage(`已保存 ${result.count} 个原型至原型库`);
    }catch(error){setLibrarySaveMessage(error instanceof Error?error.message:'保存失败');}
    finally{setLibrarySaveBusy(false);}
  }
  const nameInputRef = useRef<HTMLInputElement>(null);
  const savingNameRef = useRef(false);
  const skipNameBlurSaveRef = useRef(false);

  const teamBrowserUrl = user?.edition === "team" ? getTeamDataSession()?.baseUrl : undefined;
  const canEdit = role === "owner" || role === "editor";
  const canEditSkill = canEdit && (isPersonalEdition() || user?.accountRole === "admin");
  const pathTail = location.pathname.split("/").pop() || "";
  const enteredChatFromHome = Boolean(
    (location.state as { autoCollapseMenu?: boolean } | null)
      ?.autoCollapseMenu,
  );
  const featureTitle =
    FEATURE_VIEW_TITLES[pathTail] || FEATURE_VIEW_TITLES[view] || null;
  const isFeatureView = Boolean(featureTitle);

  useEffect(() => {
    if (projectId) rememberLastProjectId(projectId);
  }, [projectId]);

  useEffect(() => {
    api<{
      project: { name: string; projectKind?: string };
      role: Role;
      hasPrototype?: boolean;
      projectKind?: string;
    }>(`/api/projects/${projectId}`)
      .then((r) => {
        setName(r.project.name);
        setRole(r.role);
        setHasPrototype(Boolean(r.hasPrototype));
        const kind =
          r.projectKind === "mini" || r.project?.projectKind === "mini"
            ? "mini"
            : "project";
        setProjectKind(kind);
        if (r.project.name) updateOpenProjectTabName(projectId, r.project.name);
      })
      .catch((e) => setError(e.message));
  }, [projectId]);

  useEffect(() => {
    if (editingName) {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    }
  }, [editingName]);

  useEffect(() => {
    let stop = false;
    async function beat() {
      if (stop) return;
      try {
        await api(`/api/projects/${projectId}/presence/heartbeat`, {
          method: "POST",
          body: JSON.stringify({ currentView: view }),
        });
      } catch {
        /* ignore */
      }
    }
    beat();
    const t = setInterval(beat, 20000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [projectId, view]);

  function startEditName() {
    if (!canEdit || !name || nameBusy) return;
    setNameDraft(name);
    setNameError("");
    setNameMsg("");
    setEditingName(true);
  }

  function cancelEditName() {
    skipNameBlurSaveRef.current = true;
    setEditingName(false);
    setNameDraft(name);
    setNameError("");
  }

  async function saveProjectName() {
    if (skipNameBlurSaveRef.current) {
      skipNameBlurSaveRef.current = false;
      return;
    }
    if (savingNameRef.current) return;
    const next = nameDraft.trim();
    if (!next) {
      setNameError("名称不能为空");
      nameInputRef.current?.focus();
      return;
    }
    if (next === name) {
      setEditingName(false);
      return;
    }

    savingNameRef.current = true;
    setNameBusy(true);
    setNameError("");
    setNameMsg("");
    try {
      const r = await api<{ project: { name: string } }>(
        `/api/projects/${projectId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ name: next }),
        },
      );
      setName(r.project.name);
      setEditingName(false);
      setNameMsg("已保存");
      window.setTimeout(() => setNameMsg(""), 2000);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : "保存失败");
      nameInputRef.current?.focus();
    } finally {
      savingNameRef.current = false;
      setNameBusy(false);
    }
  }

  if (error) {
    return (
      <div className="center-screen">
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <KnowledgeCiteLiveProvider projectId={projectId} queryHint={name}>
    <WorkspaceShell
      collapseMenuKey={
        pathTail === "prototype-studio" ||
        (pathTail === "chat" && enteredChatFromHome)
          ? location.pathname
          : undefined
      }
      items={appNavItems(projectId)}
      activeProjectId={projectId}
      activeProjectName={name || undefined}
    >
      <div className="od-main">
        <header className="od-topbar">
          <div className="od-topbar-left">
            {featureTitle ? (
              <span className="od-page-title">{featureTitle}</span>
            ) : editingName ? (
              <input
                ref={nameInputRef}
                className="od-project-name-input"
                value={nameDraft}
                disabled={nameBusy}
                maxLength={120}
                aria-label="编辑项目名称"
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={() => {
                  void saveProjectName();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    (e.target as HTMLInputElement).blur();
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    cancelEditName();
                  }
                }}
              />
            ) : (
              <span
                className={`od-project-name ${canEdit ? "is-editable" : ""}`}
                title={canEdit ? "双击编辑项目名称" : undefined}
                onDoubleClick={startEditName}
              >
                {name || "加载中…"}
              </span>
            )}
            {pathTail === "prototype-studio" ? <span className="studio-header-actions" ref={setStudioHeaderActions} /> : null}
            {!featureTitle && !canEdit ? (
              <span className="meta">只读</span>
            ) : null}
            {nameMsg ? <span className="ok od-project-name-msg">{nameMsg}</span> : null}
            {nameError ? (
              <span className="error od-project-name-msg">{nameError}</span>
            ) : null}
          </div>
          <div className="od-topbar-right">
            {pathTail === "chat" ? <span ref={setChatHeaderActions} /> : null}
            {!librarySaveOpen&&librarySaveMessage&&<span role="status" className="meta">{librarySaveMessage}</span>}
            {!isFeatureView && user?.edition === "team" && teamBrowserUrl ? <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer" href={`${teamBrowserUrl}/?project=${encodeURIComponent(projectId)}`}>浏览器查看</a> : null}
            {!isFeatureView && pathTail !== "chat" && user?.edition !== "team" ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShareOpen(true)}
              >
                分享
              </button>
            ) : null}
          </div>
        </header>

        {librarySaveOpen && (
          <div className="share-dialog-backdrop" onClick={() => { if (!librarySaveBusy) setLibrarySaveOpen(false); }}>
            <section className="share-dialog panel prototype-library-save-dialog" role="dialog" aria-modal="true" aria-labelledby="save-library-title" aria-describedby="save-library-description" aria-busy={librarySaveBusy}
              onClick={event => event.stopPropagation()}>
              <header className="prototype-library-save-head">
                <span className="prototype-library-save-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.6"/><path d="M3 9h18M9 9v11" stroke="currentColor" strokeWidth="1.6"/></svg></span>
                <h3 id="save-library-title">保存至原型库</h3>
              </header>
              <div className="prototype-library-save-body">
                <p id="save-library-description">确认将当前需求已保存的原型加入原型库？</p>
                <p className="meta">已有条目将更新。{!isPersonalEdition() && "保存后团队成员可共享使用。"}</p>
                {librarySaveMessage && <p role="alert" className="error">{librarySaveMessage}</p>}
              </div>
              <footer className="prototype-library-save-actions">
                <button type="button" className="btn" disabled={librarySaveBusy} onClick={() => setLibrarySaveOpen(false)}>取消</button>
                <button type="button" className="btn btn-primary" disabled={librarySaveBusy} onClick={() => void saveToLibrary()}>{librarySaveBusy ? '保存中…' : '确认保存'}</button>
              </footer>
            </section>
          </div>
        )}
        <ShareDialog
          projectId={projectId}
          canManage={canEdit}
          open={shareOpen}
          onClose={() => setShareOpen(false)}
        />

        <div
          className={`od-content ${
            view === "chat" || view === "prototype-studio"
              ? "od-content-chat"
              : pathTail === "skill-templates" ||
                  view === "skill-templates" ||
                  pathTail === "styles" ||
                  view === "styles"
                ? "od-content-skill"
                : ""
          }`}
        >
          <Suspense fallback={<div className="feature-panel-loading">正在加载…</div>}>
          <Routes>
            <Route
              index
              element={
                hasPrototype === null ? null : (
                  <Navigate
                    to={
                      projectKind === "mini" && !hasPrototype
                        ? "prototype-studio"
                        : "chat"
                    }
                    replace
                  />
                )
              }
            />
            <Route
              path="chat"
              element={
                <ChatPanel
                  headerActionsTarget={chatHeaderActions}
                  projectId={projectId}
                  canEdit={canEdit}
                  onView={() => setView("chat")}
                />
              }
            />
            <Route
              path="requirements"
              element={
                <RequirementsPanel
                  projectId={projectId}
                  canEdit={canEdit}
                  onView={() => setView("requirements")}
                />
              }
            />
            <Route
              path="prd"
              element={
                <PrdPanel projectId={projectId} canEdit={canEdit} onView={() => setView("prd")} />
              }
            />
            <Route
              path="prototype-studio"
              element={
                <PrototypeStudioPage
                  headerActionsTarget={studioHeaderActions}
                  onSaveToLibrary={() => { setLibrarySaveMessage(''); setLibrarySaveOpen(true); }}
                  projectId={projectId}
                  projectName={name}
                  projectKind={projectKind}
                  canEdit={canEdit}
                  onView={() => setView("prototype-studio")}
                />
              }
            />
            <Route
              path="prototype"
              element={
                <PrototypePanel
                  projectId={projectId}
                  canEdit={canEdit}
                  onView={() => setView("prototype")}
                />
              }
            />
            <Route
              path="forms"
              element={
                <FlowFormsPanel
                  projectId={projectId}
                  canEdit={canEdit}
                  onView={() => setView("forms")}
                />
              }
            />
            <Route
              path="skill-templates"
              element={
                user?.accountRole === "admin" ? <SkillTemplatesPanel
                  projectId={projectId}
                  canEdit={canEditSkill}
                  onView={() => setView("skill-templates")}
                /> : <Navigate to={`/projects/${projectId}`} replace />
              }
            />
            <Route
              path="styles"
              element={
                <Navigate to="/skills" replace />
              }
            />
            <Route
              path="knowledge"
              element={
                <KnowledgePanel
                  projectId={projectId}
                  canEdit={canEdit}
                  onView={() => setView("knowledge")}
                />
              }
            />
            <Route
              path="agents"
              element={<AgentSettingsPanel onView={() => setView("agents")} />}
            />
            <Route
              path="settings"
              element={<SettingsPanel onView={() => setView("settings")} />}
            />
            <Route path="usage" element={<UsagePanel onView={() => setView("usage")} />} />
            <Route path="members" element={<Navigate to="/teams" replace />} />
            <Route path="flow" element={<Navigate to="chat" replace />} />
            <Route path="versions" element={<Navigate to="chat" replace />} />
          </Routes>
          </Suspense>
        </div>
      </div>
    </WorkspaceShell>
    </KnowledgeCiteLiveProvider>
  );
}
