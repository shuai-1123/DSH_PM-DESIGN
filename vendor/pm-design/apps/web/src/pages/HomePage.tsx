import {HomeAgentMenu} from '../components/HomeAgentMenu';
import {MoreActionsIcon} from '../components/MoreActionsIcon';
import {shouldSubmitHomeBrief,recentHomeProjects} from "../homeInteractions";
import "./HomeRefresh.css";
import {EmptyState} from "../components/EmptyState";
import {ADDITIONAL_API_PROVIDERS,isApiProvider,type AdditionalApiProvider} from '../../../shared/apiProviders';
import {ComposerModelPicker} from "../components/ComposerModelPicker";
import { HomeQuickLinks } from "../components/HomeQuickLinks";
import {
  lazy,
  Suspense,
  FormEvent,
  KeyboardEvent,
  DragEvent,
  type ClipboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, type AgentId } from "../api";
import { appNavItems, readLastProjectId } from "../appNav";
import { collectClipboardImageFiles } from "../clipboardImages";
import { AgentIcon } from "../components/AgentIcon";
import { HomeUpdateCard } from "../components/HomeUpdateCard";
import { WorkspaceShell } from "../components/WorkspaceShell";
import {
  KnowledgeCiteModal,
  type KnowledgeCiteResult,
} from "../components/KnowledgeCiteModal";
import type { AttachmentPick } from "../components/ChatContextBar";
import {
  COVER_BG,
  formatRelativeTime,
  projectEntryPath,
  type ProjectListItem,
} from "./RequirementsListPage";
import {
  removeOpenProjectTab,
  upsertOpenProjectTab,
} from "../openProjectTabs";
import { subscribeTeamChanged } from "../teamEvents";
import {ProjectCoverWireframe,coverSeedFromId} from "../components/ProjectCoverWireframe";
const FlowchartEditorDialog = lazy(() => import("../flowchart/FlowchartEditorDialog").then(m => ({default:m.FlowchartEditorDialog})));
import {
  createDefaultSwimlaneDoc,
  parseFlowDoc,
  serializeFlowDoc,
  toPmFlowFence,
} from "../flowchart/model";
const MindmapEditorDialog = lazy(() => import("../mindmap/MindmapEditorDialog").then(m => ({default:m.MindmapEditorDialog})));
import { mindmapNodeCount, toReferencedMindmapFence } from "../mindmap/model";

type AgentStatus = {
  id: AgentId;
  label: string;
  available: boolean;
  currentModel: string | null;
  provider: string | null;
  models: Array<{ id: string; label: string; provider?: string }>;
  authOk: boolean | null;
  authHint: string;
};

type AgentSettings = {
  hermes: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  deepseek: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  codex: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  codebuddy: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  harness: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  cursor: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  openclaw: { command: string; args: string[]; promptViaStdin: boolean; model?: string };
  defaultAgent: AgentId;
  lastError: string;
};

type PendingImage = {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
};



const IMAGE_ACCEPT = "image/png,image/jpeg,image/jpg,image/webp,image/gif";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const EMPTY_SWIMLANE_SOURCE = serializeFlowDoc(createDefaultSwimlaneDoc());

/** 首页输入框空态提示：打字机式轮换 */


function isImageFile(file: File) {
  if (/^image\//i.test(file.type)) return true;
  return /\.(png|jpe?g|webp|gif)$/i.test(file.name);
}

async function fileToAttachmentBody(file: File) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return {
    filename: file.name,
    mime: file.type || "application/octet-stream",
    content: btoa(binary),
    binaryBase64: true,
  };
}


export function HomePage() {
  const nav = useNavigate();
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [agentProbeDone,setAgentProbeDone]=useState(false);
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [conversationModel,setConversationModel]=useState("");
  const [settings, setSettings] = useState<AgentSettings | null>(null);
  const [showAgent, setShowAgent] = useState(false);
  const agentTriggerRef=useRef<HTMLButtonElement>(null);
  const [projectsLoading,setProjectsLoading]=useState(true);
  const [projectsError,setProjectsError]=useState("");
  const [createStage,setCreateStage]=useState("");
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState("");
  const [kbOpen, setKbOpen] = useState(false);
  const [cited, setCited] = useState<KnowledgeCiteResult | null>(null);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [flowOpen, setFlowOpen] = useState(false);
  const [pendingFlowSource, setPendingFlowSource] = useState("");
  const [mindmapOpen, setMindmapOpen] = useState(false);
  const [pendingMindmapSource, setPendingMindmapSource] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const attRef = useRef<HTMLInputElement>(null);
  const briefInputRef = useRef<HTMLTextAreaElement>(null);
  const dragDepth = useRef(0);


  async function refreshSelectedModel(force=false){
    const id=settings?.defaultAgent||"hermes";
    if(id==="xiaop")return;
    const result=await api<{agents:AgentStatus[]}>(`/api/agents/status?agent=${encodeURIComponent(id)}${force?'&force=1':''}`);
    setAgents(previous=>[...previous.filter(item=>!result.agents.some(next=>next.id===item.id)),...result.agents]);
  }
  useEffect(()=>{
    if(!settings?.defaultAgent)return;
    let cancelled=false;setAgentProbeDone(false);
    void refreshSelectedModel().catch(()=>undefined).finally(()=>{if(!cancelled)setAgentProbeDone(true);});
    return()=>{cancelled=true;};
  },[settings?.defaultAgent]);
  async function loadAgents() {
    // Paint the selected configuration before probing its CLI/model. The home
    // page must not wait for every unrelated provider's login/network timeout.
    const configuration = await api<{settings:AgentSettings}>("/api/agents/configuration");
    setSettings(configuration.settings);
    // The selected-agent effect probes once; inspect other providers only on demand.
  }
  async function loadAllAgentStatuses(){
    try {const result=await api<{agents:AgentStatus[]}>("/api/agents/status");setAgents(result.agents);}catch{/* Keep the selected agent usable. */}
  }

  async function refreshProjects(){
    setProjectsLoading(true);setProjectsError("");
    try{const r=await api<{projects:ProjectListItem[]}>("/api/projects?page=1&pageSize=12");setProjects(r.projects);}
    catch(err){setProjectsError(err instanceof Error?err.message:"最近需求加载失败");}
    finally{setProjectsLoading(false);}
  }
  useEffect(() => {
    loadAgents().catch(() => {
      setAgents([]);
      setSettings(null);
    });
    refreshProjects();
    return subscribeTeamChanged(() => {
      refreshProjects();
    });
  }, []);

  useEffect(() => {
    function onDocClick() {
      setMenuId(null);
    }
    if (menuId) {
      document.addEventListener("click", onDocClick);
      return () => document.removeEventListener("click", onDocClick);
    }
  }, [menuId]);

  const hermes = agents.find((a) => a.id === "hermes");
  const deepseek = agents.find((a) => a.id === "deepseek");
  const codex = agents.find((a) => a.id === "codex");
  const codebuddy = agents.find((a) => a.id === "codebuddy");
  const harness = agents.find((a) => a.id === "harness");
  const cursor = agents.find((a) => a.id === "cursor");
  const openclaw = agents.find((a) => a.id === "openclaw");
  const defaultAgent = settings?.defaultAgent || "hermes";
  const hiddenHomeAgent=defaultAgent==="xiaop";
  const activeAgent = hiddenHomeAgent?null:agents.find((a) => a.id === defaultAgent) || null;
  const configuredAgentLabel = hiddenHomeAgent?'选择 Agent':({hermes:'Hermes',deepseek:'DeepSeek',codex:'Codex',codebuddy:'CodeBuddy',cursor:'Cursor',harness:'Harness',openclaw:'OpenClaw',kimi:'Kimi',glm:'GLM',qwen:'Qwen'} as Record<string,string>)[defaultAgent] || defaultAgent;

  const recentWeek = useMemo(
    () => projects.filter(p=>{const time=Date.parse(p.updatedAt);return Number.isFinite(time)&&Date.now()-time<=7*24*60*60*1000;}).slice(0,8),
    [projects],
  );

  const continueProject=projects.find(p=>p.id===readLastProjectId())||recentHomeProjects(projects)[0];

  const pendingFlowMeta = useMemo(() => {
    if (!pendingFlowSource) return null;
    const doc = parseFlowDoc(pendingFlowSource);
    return {
      lanes: doc.lanes?.length || 0,
      nodes: doc.nodes.length,
    };
  }, [pendingFlowSource]);

  /** 查询知识库用：最近打开的项目，否则取列表第一个 */
  const kbProjectId = useMemo(() => {
    const last = readLastProjectId();
    if (last && projects.some((p) => p.id === last)) return last;
    return projects[0]?.id || last || null;
  }, [projects]);

  const chatReady = useMemo(() => {
    if (!activeAgent) return false;
    if (activeAgent.id === "demo") {
      return Boolean(
        hermes?.available ||
          (deepseek?.available && deepseek.authOk) ||
          (codex?.available && codex.authOk) ||
          (cursor?.available && cursor.authOk),
      );
    }
    if (!activeAgent.available) return false;
    if (
      (isApiProvider(activeAgent.id) ||
        activeAgent.id === "codebuddy" ||
        activeAgent.id === "codex" ||
        activeAgent.id === "cursor" ||
        activeAgent.id === "openclaw") &&
      activeAgent.authOk === false
    ) {
      return false;
    }
    return true;
  }, [activeAgent, hermes, deepseek, codex, cursor, openclaw]);

  async function selectAgent(
    id: "hermes" | "deepseek" | "kimi" | "glm" | "qwen" | "codex" | "codebuddy" | "harness" | "cursor" | "openclaw",
  ) {
    setShowAgent(false);
    setError("");
    setConversationModel("");
    // 先改本地高亮，避免等后端扫 CLI 才跳选中态
    setSettings((prev) =>
      prev ? { ...prev, defaultAgent: id } : prev,
    );
    try {
      const r = await api<{
        settings: AgentSettings;
        agents: AgentStatus[];
      }>("/api/agents/selection", {
        method: "PUT",
        body: JSON.stringify({ defaultAgent: id }),
      });
      setSettings(r.settings);
      if (r.agents?.length) setAgents(r.agents);
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换失败");
      // 失败时重新拉状态，避免界面与服务器不一致
      try {
        const st = await api<{
          agents: AgentStatus[];
          settings: AgentSettings;
        }>("/api/agents/status");
        setAgents(st.agents || []);
        setSettings(st.settings);
      } catch {
        /* ignore */
      }
    }
  }

  useEffect(() => {
    return () => {
      for (const img of pendingImages) {
        URL.revokeObjectURL(img.previewUrl);
      }
    };
    // 仅卸载时清理；单张移除时在 removePendingImage 里 revoke
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addPendingImages(files: FileList | File[] | null) {
    if (!files?.length || busy) return;
    const list = Array.from(files);
    const next: PendingImage[] = [];
    const errors: string[] = [];
    for (const file of list) {
      if (!isImageFile(file)) {
        errors.push(`「${file.name}」不是图片`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        errors.push(`「${file.name}」超过 8MB`);
        continue;
      }
      next.push({
        id: `img-${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
      });
    }
    if (next.length) {
      setPendingImages((prev) => [...prev, ...next].slice(0, 12));
      setHint(`已添加 ${next.length} 张图片，发送后会作为附件带入对话`);
      window.setTimeout(() => setHint(""), 3000);
    }
    if (errors.length) {
      setError(errors.slice(0, 2).join("；"));
    } else {
      setError("");
    }
    if (attRef.current) attRef.current.value = "";
  }

  function removePendingImage(id: string) {
    setPendingImages((prev) => {
      const hit = prev.find((x) => x.id === id);
      if (hit) URL.revokeObjectURL(hit.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
  }

  function onComposerPaste(e: ClipboardEvent) {
    if (busy) return;
    const files = collectClipboardImageFiles(e);
    if (!files.length) return;
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    if (text) {
      const input = e.target instanceof HTMLTextAreaElement ? e.target : null;
      const start = input?.selectionStart ?? brief.length;
      const end = input?.selectionEnd ?? brief.length;
      setBrief(value => value.slice(0, start) + text + value.slice(end));
    }
    addPendingImages(files);
  }

  async function onSend(e?: FormEvent) {
    e?.preventDefault();
    const text = brief.trim();
    if (!text || busy) return;
    const contextSections = [
      pendingMindmapSource ? `### 需求思维导图\n\n${toReferencedMindmapFence(pendingMindmapSource)}` : "",
      pendingFlowSource ? `### 业务流程图\n\n${toPmFlowFence(parseFlowDoc(pendingFlowSource))}` : "",
    ].filter(Boolean);
    const message = contextSections.length ? `${text}\n\n${contextSections.join("\n\n")}` : text;
    setError("");
    setBusy(true);setCreateStage("正在创建需求…");
    try {
      if (!chatReady) {
        throw new Error(
          "当前智能体不可用，请检查登录和连接，或选择其他智能体。",
        );
      }
      const name = text.split("\n")[0].slice(0, 32) || "未命名设计";
      const project = await api<{ id: string }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name,
          description: text.slice(0, 200),
          projectKind: "project",
        }),
      });

      const uploaded: AttachmentPick[] = [];
      if(pendingImages.length)setCreateStage("正在上传附件…");
      for (const img of pendingImages) {
        const body = await fileToAttachmentBody(img.file);
        const r = await api<{
          attachment: {
            id: string;
            filename: string;
            size: number;
            hasText: boolean;
          };
        }>(`/api/projects/${project.id}/attachments`, {
          method: "POST",
          body: JSON.stringify(body),
        });
        uploaded.push({
          id: r.attachment.id,
          filename: r.attachment.filename,
          size: r.attachment.size,
          hasText: r.attachment.hasText,
        });
      }

      setCreateStage("正在进入设计工作台…");
      nav(`/projects/${project.id}/chat`, {
        state: {
          autoMessage: message,
          initialModel:conversationModel||activeAgent?.currentModel||undefined,
          autoCollapseMenu: true,
          ...(cited
            ? { citedContext: cited.answer, citedQuery: cited.query }
            : {}),
          ...(uploaded.length ? { initialAttachments: uploaded } : {}),
        },
      });
      upsertOpenProjectTab({
        id: project.id,
        name,
        path: `/projects/${project.id}/chat`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "发送失败");
      setBusy(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (shouldSubmitHomeBrief(e)) {
      e.preventDefault();
      void onSend();
    }
  }

  async function deleteProject(p: ProjectListItem) {
    if (p.role !== "owner") {
      setError("只有项目所有者可以删除项目");
      return;
    }
    const ok = window.confirm(
      `确定删除「${p.name}」？\n删除后需求清单、PRD、原型等都无法恢复。`,
    );
    if (!ok) return;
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

  function onComposerDragEnter(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current += 1;
    if (e.dataTransfer?.types?.includes("Files")) setDragOver(true);
  }

  function onComposerDragLeave(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragOver(false);
  }

  function onComposerDragOver(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  }

  function onComposerDrop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = 0;
    setDragOver(false);
    addPendingImages(e.dataTransfer?.files || null);
  }

  return (
    <WorkspaceShell items={appNavItems()}>
      <div className="od-main od-home home-refresh">
        <div className="home-page-quick-links"><HomeQuickLinks /></div>
        <main className="od-home-hero">
          <HomeUpdateCard />
          <header className="home-brand-intro">
            <h1><span>PM</span>{' '}<span className="home-brand-design">Design</span></h1>
            <h2>AI产品工作台</h2>
            <p>为产品经理工作而生的AI产品设计工具</p>
          </header>

          <form
            className={`od-composer${dragOver ? " is-drag-over" : ""}`}
            onSubmit={onSend}
            onDragEnter={onComposerDragEnter}
            onDragLeave={onComposerDragLeave}
            onDragOver={onComposerDragOver}
            onDrop={onComposerDrop}
            onPaste={onComposerPaste}
          >
            {dragOver ? (
              <div className="od-composer-drop-hint" aria-hidden>
                松开鼠标，添加图片附件
              </div>
            ) : null}
            <textarea
              ref={briefInputRef}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              onKeyDown={onKeyDown}
              onFocus={() => setShowAgent(false)}
              placeholder="例如：设计一个订单管理页面，支持搜索、筛选和查看详情"
              disabled={busy}
              rows={3}
              aria-label="请输入你的需求"
            />
            {pendingImages.length ? (
              <ul className="od-composer-images" aria-label="待发送图片">
                {pendingImages.map((img) => (
                  <li key={img.id} className="od-composer-image">
                    <img src={img.previewUrl} alt={img.name} />
                    <button
                      type="button"
                      className="od-composer-image-x"
                      aria-label={`移除 ${img.name}`}
                      disabled={busy}
                      onClick={() => removePendingImage(img.id)}
                    >
                      ×
                    </button>
                    <span className="od-composer-image-name" title={img.name}>
                      {img.name}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="od-composer-bar">
              <div className="od-composer-left">
                <button
                  type="button"
                  className={`od-chip-btn ${cited ? "is-cited" : ""}`}
                  onClick={() => setKbOpen(true)}
                >
                  知识库{cited ? " · 已引用" : ""}
                </button>
                <button
                  type="button"
                  className={`od-chip-btn od-chip-icon${
                    pendingImages.length ? " is-cited" : ""
                  }`}
                  title="上传图片附件（可拖拽或 Ctrl/⌘+V 粘贴截图）"
                  disabled={busy}
                  onClick={() => attRef.current?.click()}
                >
                  附件
                  {pendingImages.length ? ` · ${pendingImages.length}` : ""}
                </button>
                <input
                  ref={attRef}
                  type="file"
                  accept={IMAGE_ACCEPT}
                  multiple
                  hidden
                  onChange={(e) => addPendingImages(e.target.files)}
                />
                <button
                  type="button"
                  className={`od-chip-btn od-chip-icon${pendingMindmapSource ? " is-cited" : ""}`}
                  title="创建或引用需求思维导图"
                  disabled={busy}
                  onClick={() => setMindmapOpen(true)}
                >
                  思维导图
                </button>
                <button
                  type="button"
                  className={`od-chip-btn od-chip-icon${
                    pendingFlowSource ? " is-cited" : ""
                  }`}
                  title="设计流程图或泳道图"
                  disabled={busy}
                  onClick={() => setFlowOpen(true)}
                >
                  流程图
                  {pendingFlowMeta ? ` · ${pendingFlowMeta.nodes}` : ""}
                </button>
              </div>
              <div className="od-composer-right">
                <div className="od-agent-wrap">
                  <button
                    type="button"
                    className="od-agent-btn"
                    ref={agentTriggerRef} aria-expanded={showAgent} aria-controls={showAgent?"home-agent-menu":undefined}
                    onClick={() => {setShowAgent((v) => !v);if(!showAgent)void loadAllAgentStatuses();}}
                  >
                    <span className="landing-agent-avatar">
                      <AgentIcon
                        agent={hiddenHomeAgent?"":activeAgent?.id || defaultAgent}
                        size={16}
                      />
                    </span>
                    <span>{activeAgent?.label || (settings?configuredAgentLabel:"选择 Agent")}</span>
                    <span className="landing-agent-caret">▾</span>
                  </button>
                  {showAgent ? (
                    <HomeAgentMenu anchor={agentTriggerRef} onClose={()=>setShowAgent(false)}>
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "hermes" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("hermes")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="hermes" size={18} />
                          Hermes
                        </span>
                        <span className="meta">
                          {hermes?.available
                            ? hermes.currentModel || "已安装"
                            : "未检测到"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "openclaw" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("openclaw")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="openclaw" size={18} />
                          OpenClaw
                        </span>
                        <span className="meta">
                          {!openclaw?.available
                            ? "未检测到"
                            : openclaw.authOk === false
                              ? "连接不可用"
                              : openclaw.currentModel || "已安装"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "deepseek" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("deepseek")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="deepseek" size={18} />
                          DeepSeek
                        </span>
                        <span className="meta">
                          {!deepseek?.available
                            ? "未配置密钥"
                            : deepseek.authOk === false
                              ? "鉴权不可用"
                              : deepseek.currentModel || "已配置"}
                        </span>
                      </button>
                      {(Object.keys(ADDITIONAL_API_PROVIDERS) as AdditionalApiProvider[]).map(id=>{
                        const info=agents.find(a=>a.id===id);
                        return <button type="button" key={id} className={`od-agent-option ${defaultAgent===id?'active':''}`} onClick={()=>void selectAgent(id)}><span className="od-agent-option-main"><AgentIcon agent={id} size={18}/>{ADDITIONAL_API_PROVIDERS[id].label}</span><span className="meta">{!info?.available?'未配置密钥':info.authOk===false?'鉴权不可用':info.currentModel||'已配置'}</span></button>;
                      })}
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "codex" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("codex")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="codex" size={18} />
                          Codex
                        </span>
                        <span className="meta">
                          {!codex?.available
                            ? "未检测到"
                            : codex.authOk === false
                              ? "未登录"
                              : codex.currentModel || "已安装"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "cursor" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("cursor")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="cursor" size={18} />
                          Cursor
                        </span>
                        <span className="meta">
                          {!cursor?.available
                            ? "未检测到"
                            : cursor.authOk === false
                              ? "未登录"
                              : cursor.currentModel || "已安装"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "harness" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("harness")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="harness" size={18} />
                          DeepSeek Harness
                        </span>
                        <span className="meta">
                          {!harness?.available
                            ? "未检测到"
                            : harness.authOk === false
                              ? "未登录"
                              : harness.currentModel || "已安装"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`od-agent-option ${
                          defaultAgent === "codebuddy" ? "active" : ""
                        }`}
                        onClick={() => void selectAgent("codebuddy")}
                      >
                        <span className="od-agent-option-main">
                          <AgentIcon agent="codebuddy" size={18} />
                          CodeBuddy
                        </span>
                        <span className="meta">
                          {!codebuddy?.available
                            ? "未检测到"
                            : codebuddy.authOk === false
                              ? "未登录"
                              : codebuddy.currentModel || "已安装"}
                        </span>
                      </button>

                      <p className="meta" style={{ margin: "8px 0 0", fontSize: 12 }}>
                        密钥、模型和命令请到{" "}
                        <Link to={readLastProjectId() ? `/projects/${readLastProjectId()}/agents` : "/agents"}>
                          Agent 配置
                        </Link>
                        统一管理。
                      </p>
                    </HomeAgentMenu>
                  ) : null}
                </div>
                <ComposerModelPicker key={activeAgent?.id} models={activeAgent?.models||[]} defaultModel={activeAgent?.currentModel} value={conversationModel} onChange={setConversationModel} disabled={busy} onRefresh={refreshSelectedModel}/>
                <button
                  className="landing-send landing-send--icon"
                  type="submit"
                  disabled={busy || !brief.trim()}
                  aria-label={busy ? createStage : "开始设计"}
                  title={busy ? createStage : "开始设计"}
                >
                  <span>{busy?"创建中…":"开始设计"}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                    <path
                      fill="currentColor"
                      d="M3.4 20.4 21 12 3.4 3.6 3 10l11 2-11 2z"
                    />
                  </svg>
                </button>
              </div>
            </div>
            {cited ? (
              <div className="od-cite-chip">
                <span>
                  已引用知识库
                  {cited.query ? ` · ${cited.query.slice(0, 28)}` : ""}
                </span>
                <button
                  type="button"
                  aria-label="清除引用"
                  onClick={() => setCited(null)}
                >
                  ×
                </button>
              </div>
            ) : null}
            {pendingFlowMeta ? (
              <div className="od-flow-draft-chip">
                <button
                  type="button"
                  className="od-flow-draft-open"
                  onClick={() => setFlowOpen(true)}
                  disabled={busy}
                >
                  <span className="od-flow-draft-icon" aria-hidden>
                    ◫
                  </span>
                  <span>
                    <strong>泳道流程图</strong>
                    <small>
                      {pendingFlowMeta.lanes} 条泳道 · {pendingFlowMeta.nodes} 个节点 · 点击继续编辑
                    </small>
                  </span>
                </button>
                <button
                  type="button"
                  className="od-flow-draft-remove"
                  aria-label="移除流程图"
                  title="移除流程图"
                  disabled={busy}
                  onClick={() => setPendingFlowSource("")}
                >
                  ×
                </button>
              </div>
            ) : null}
            {pendingMindmapSource ? (
              <div className="od-flow-draft-chip">
                <button type="button" className="od-flow-draft-open" onClick={() => setMindmapOpen(true)} disabled={busy}>
                  <span className="od-flow-draft-icon" aria-hidden>⌘</span>
                  <span><strong>需求思维导图</strong><small>{mindmapNodeCount(pendingMindmapSource)} 个节点 · 点击继续编辑</small></span>
                </button>
                <button type="button" className="od-flow-draft-remove" aria-label="移除思维导图" disabled={busy} onClick={() => setPendingMindmapSource("")}>×</button>
              </div>
            ) : null}
          </form>

          <div className="home-refresh-composer-meta"><span className={'home-agent-health '+(chatReady?'is-ready':'is-pending')} role="status"><i/>{chatReady?'智能体已就绪':!agentProbeDone?'正在检测智能体…':'当前智能体未连接'}{(activeAgent||agentProbeDone)&&!chatReady&&<Link to="/agents">连接设置</Link>}</span><span className="home-refresh-keyhint">Enter 发送 <span>·</span> Shift+Enter 换行</span></div>
          {error ? <div role="alert" className="error landing-error">{error}</div> : null}
          {hint ? <div className="ok landing-error">{hint}</div> : null}

          {busy&&<p className="home-refresh-creation" role="status">{createStage}</p>}
          {continueProject&&!projectsLoading&&!projectsError&&<section className="home-continue" aria-label="继续上次工作"><div className="home-continue-icon" aria-hidden><svg viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg></div><div><span>{continueProject.id===readLastProjectId()?"继续上次工作":"继续最近需求"}</span><h2>{continueProject.name}</h2><p>{formatRelativeTime(continueProject.updatedAt)}</p></div><button type="button" onClick={()=>openProject(continueProject)}>继续设计 <span aria-hidden>↗</span></button></section>}
          <section className="od-recent" id="recent" aria-busy={projectsLoading}>
            <div className="od-recent-head">
              <div>
                <h2>最近需求</h2>
                <p className="meta od-recent-sub">展示最近一周的需求</p>
              </div>
              <Link to="/requirements" className="meta od-recent-all">
                查看全部 →
              </Link>
            </div>
            {projectsLoading?<div className="home-project-skeletons" role="status" aria-label="正在加载最近需求">{[1,2,3].map(n=><div key={n}><i/><span/><span/></div>)}</div>:projectsError?<div className="home-project-error" role="alert"><strong>最近需求加载失败</strong><p>{projectsError}</p><button type="button" onClick={()=>void refreshProjects()}>重新加载</button></div>:recentWeek.length ? (
              <div className="od-proj-grid">
                {recentWeek.map((p) => (
                  <article
                    key={p.id}
                    className={`od-proj-card${menuId === p.id ? " is-menu-open" : ""}`}
                  >
                    <button
                      type="button"
                      className="od-proj-cover"
                      style={{background:COVER_BG}}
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
            ) : (
              <EmptyState title="最近一周还没有需求" description="在上方输入你的想法，开始新的需求设计。"/>
            )}
          </section>
        </main>
      </div>

      <KnowledgeCiteModal
        open={kbOpen}
        projectId={kbProjectId}
        disabled={busy}
        onClose={() => setKbOpen(false)}
        onCite={(r) => {
          setCited(r);
          setHint("已引用知识库结论，发送 Brief 后会一并带入设计流程。");
          window.setTimeout(() => setHint(""), 4000);
        }}
      />
      {flowOpen ? <Suspense fallback={<div role="status">正在加载流程图编辑器…</div>}><FlowchartEditorDialog
        open={flowOpen}
        source={pendingFlowSource || EMPTY_SWIMLANE_SOURCE}
        canEdit
        title="设计业务流程图"
        saveLabel="添加到需求"
        onClose={() => setFlowOpen(false)}
        onSave={(source) => {
          setPendingFlowSource(source);
          setFlowOpen(false);
          const doc = parseFlowDoc(source);
          setHint(
            `已添加泳道流程图：${doc.lanes?.length || 0} 条泳道，${doc.nodes.length} 个节点`,
          );
          window.setTimeout(() => setHint(""), 4000);
        }}
      />
      </Suspense> : null}
      {mindmapOpen ? <Suspense fallback={<div role="status">正在加载思维导图编辑器…</div>}><MindmapEditorDialog
        open={mindmapOpen}
        source={pendingMindmapSource}
        onClose={() => setMindmapOpen(false)}
        onSave={(source) => {
          setPendingMindmapSource(source);
          setMindmapOpen(false);
          setHint(`已引用需求思维导图：${mindmapNodeCount(source)} 个节点`);
          window.setTimeout(() => setHint(""), 4000);
        }}
      />
      </Suspense> : null}
    </WorkspaceShell>
  );
}
