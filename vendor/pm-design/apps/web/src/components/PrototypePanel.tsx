import { useEffect, useState } from "react";
import { api, streamGenerate, type AgentId } from "../api";
import {
  DocVersionSelect,
  fetchVersionView,
  type VersionView,
} from "./DocVersionSelect";
import { SkillTemplatePicker } from "./SkillTemplatePicker";
import { AgentLogicSteps } from "./AgentLogicSteps";
import {
  DEFAULT_PROTOTYPE_GENERATION_MODE,
  PROTOTYPE_GENERATION_MODE_OPTIONS,
  formatGenerationModeBlock,
  type PrototypeGenerationMode,
} from "../prototypeGenerationMode";
import { parseLogicEvent, type LogicStep } from "../agentLogic";

type Props = {
  projectId: string;
  canEdit: boolean;
  onView: () => void;
};

export function PrototypePanel({ projectId, canEdit, onView }: Props) {
  const [html, setHtml] = useState("");
  const [revision, setRevision] = useState(1);
  const [pageScopes,setPageScopes]=useState('');
  const [brief, setBrief] = useState("");
  const [generationMode, setGenerationMode] =
    useState<PrototypeGenerationMode>(DEFAULT_PROTOTYPE_GENERATION_MODE);
  const [templateId, setTemplateId] = useState("");
  const [modelPolicy,setModelPolicy]=useState<'configured'|'auto'>('configured');
  const [agent, setAgent] = useState<AgentId>("demo");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [stream, setStream] = useState("");
  const [logicSteps, setLogicSteps] = useState<LogicStep[]>([]);
  const [logicTitle, setLogicTitle] = useState("生成原型");
  const [versionId, setVersionId] = useState("");
  const [versionRefresh, setVersionRefresh] = useState(0);
  const [versionView, setVersionView] = useState<VersionView | null>(null);
  const viewingHistory = Boolean(versionId);

  useEffect(() => {
    onView();
    api<{
      document: { content: string; revision: number };
    }>(`/api/projects/${projectId}/documents/prototype`)
      .then((r) => {
        setHtml(r.document.content);
        setRevision(r.document.revision);
      })
      .catch((e) => setError(e.message));
  }, [projectId]);

  useEffect(() => {
    let cancelled = false;
    setVersionView(null);
    fetchVersionView(projectId, versionId || null, {
      requirements: "",
      prd: "",
      prototype: html,
    })
      .then((v) => {
        if (!cancelled) setVersionView(v);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [
    projectId,
    versionId,
    versionRefresh,
    viewingHistory ? "" : html,
  ]);

  const viewReady =
    versionView != null &&
    (viewingHistory
      ? versionView.versionId === versionId
      : versionView.isLatest);

  const displayHtml = viewingHistory
    ? viewReady
      ? versionView!.prototype
      : ""
    : html;

  async function save() {
    setError("");
    setMsg("");
    try {
      const r = await api<{
        document: { revision: number };
      }>(`/api/projects/${projectId}/documents/prototype`, {
        method: "PUT",
        body: JSON.stringify({ content: html, revision }),
      });
      setRevision(r.document.revision);
      setMsg("原型已保存");
      setVersionId("");
      setVersionRefresh((n) => n + 1);
    } catch (err) {
      const e = err as Error & {
        status?: number;
        data?: { document?: { content: string; revision: number } };
      };
      if (e.status === 409 && e.data?.document) {
        setHtml(e.data.document.content);
        setRevision(e.data.document.revision);
        setError("他人已更新，已刷新为最新原型");
      } else {
        setError(e.message);
      }
    }
  }

  async function generate() {
    setBusy(true);
    setError("");
    setMsg("");
    setStream("");
    setLogicSteps([]);
    const styledBrief = `${brief.trim()}\n\n${formatGenerationModeBlock(generationMode)}`;
    try {
      await streamGenerate(
        projectId,
        {
          kind: "prototype",
          modelPolicy,
          scopeTitles:pageScopes.split(/\n/).map(s=>s.trim()).filter(Boolean),
          brief: styledBrief,
          agent,
          useExisting: false,
          templateId: templateId || undefined,
        },
        (ev) => {
          if (ev.type === "logic") {
            const parsed = parseLogicEvent(ev);
            if (parsed) {
              setLogicTitle(parsed.title);
              setLogicSteps(parsed.steps);
            }
          }
          if (ev.type === "delta") setStream((s) => s + String(ev.text || ""));
          if (ev.type === "artifact") setHtml(String(ev.content || ""));
          if (ev.type === "saved") {
            setRevision(Number(ev.revision));
            setMsg("AI 原型已生成并保存");
            setVersionId("");
            setVersionRefresh((n) => n + 1);
          }
          if (ev.type === "error") setError(String(ev.message || "生成失败"));
        },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="split">
      <section className="panel">
        <div className="side-preview-toolbar" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Brief → HTML 原型</h2>
          <DocVersionSelect
            projectId={projectId}
            value={versionId}
            refreshKey={versionRefresh}
            onChange={(id) => {
              setVersionId(id);
              if (id) setMsg("正在查看历史版本原型（只读）");
              else setMsg("");
            }}
          />
        </div>
        {canEdit && !viewingHistory ? (
          <>
            <div className="field">
              <label>生成模式</label>
              <div className="option-list">
                {PROTOTYPE_GENERATION_MODE_OPTIONS.map((opt) => (
                  <label key={opt.value} className="option-chip">
                    <input
                      type="radio"
                      name="panel-generation-mode"
                      checked={generationMode === opt.value}
                      disabled={busy}
                      onChange={() => setGenerationMode(opt.value)}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              <div className="meta">
                选系统组件但没有对应组件时，会自动按 AI 自由生成
              </div>
            </div>
            <SkillTemplatePicker label="原型 Skill" agent={agent}
              projectId={projectId}
              kind="prototype"
              value={templateId}
              onChange={setTemplateId}
              disabled={busy}
            />
            {busy && logicSteps.length ? (
              <AgentLogicSteps steps={logicSteps} title={logicTitle} />
            ) : null}
            <div className="toolbar">
              <select aria-label="模型策略" value={modelPolicy} disabled={busy} onChange={event=>setModelPolicy(event.target.value as 'configured'|'auto')}><option value="configured">使用当前配置模型</option><option value="auto">按任务复杂度自动分级（同服务商）</option></select>
              <select
                value={agent}
                onChange={(e) => setAgent(e.target.value as AgentId)}
              >
                <option value="demo">演示模式</option>
                <option value="hermes">Hermes</option>
                <option value="deepseek">DeepSeek</option>
                <option value="codex">Codex</option>
                <option value="harness">DeepSeek Harness</option>
                <option value="codebuddy">CodeBuddy</option>
                <option value="cursor">Cursor</option>
                <option value="openclaw">OpenClaw</option>
              </select>
              <button
                className="btn btn-primary"
                disabled={busy || !brief.trim()}
                onClick={generate}
              >
                {busy ? "生成中…" : error&&['demo','deepseek','kimi','qwen','glm'].includes(agent)&&generationMode==='components'&&pageScopes.trim()?"重试未完成页面":"生成原型"}
              </button>
              <button className="btn" onClick={save} disabled={!html}>
                保存
              </button>
            </div>
          </>
        ) : viewingHistory ? (
          <p className="meta">历史版本 · 只读</p>
        ) : (
          <p className="meta">只读：你当前是 viewer</p>
        )}
        {error ? <div className="error">{error}</div> : null}
        {msg ? <div className="ok">{msg}</div> : null}
        {stream ? <div className="stream-box">{stream.slice(-2000)}</div> : null}
        <textarea
          className="editor"
          value={displayHtml}
          onChange={(e) => {
            if (!viewingHistory) setHtml(e.target.value);
          }}
          readOnly={!canEdit || viewingHistory}
          placeholder="生成后会显示 HTML 源码"
        />
      </section>
      <section className="panel">
        <h2>沙箱预览{viewingHistory ? " · 历史版本" : ""}</h2>
        <div className="preview iframe-wrap">
          {displayHtml ? (
            <iframe
              title="prototype"
              sandbox="allow-scripts"
              srcDoc={displayHtml}
            />
          ) : (
            <div className="center-screen" style={{ minHeight: 420 }}>
              还没有原型，先写 Brief 再生成
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
