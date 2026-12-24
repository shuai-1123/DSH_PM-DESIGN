import { useEffect, useState } from "react";
import { api, streamGenerate, type AgentId } from "../api";
import { DOC_DISPLAY_LABELS } from "../docLabels";
import { MarkdownView } from "./MarkdownView";
import { SkillTemplatePicker } from "./SkillTemplatePicker";
import { AgentLogicSteps } from "./AgentLogicSteps";
import { TyporaEditor } from "./TyporaEditor";
import { parseLogicEvent, type LogicStep } from "../agentLogic";

type Props = {
  projectId: string;
  canEdit: boolean;
  onView: () => void;
};

export function RequirementsPanel({ projectId, canEdit, onView }: Props) {
  const [content, setContent] = useState("");
  const [revision, setRevision] = useState(1);
  const [brief, setBrief] = useState("");
  const [agent, setAgent] = useState<AgentId>("demo");
  const [templateId, setTemplateId] = useState("");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [stream, setStream] = useState("");
  const [logicSteps, setLogicSteps] = useState<LogicStep[]>([]);
  const [logicTitle, setLogicTitle] = useState(`整理${DOC_DISPLAY_LABELS.requirements}`);

  useEffect(() => {
    onView();
    api<{
      document: { content: string; revision: number };
    }>(`/api/projects/${projectId}/documents/requirements`)
      .then((r) => {
        setContent(r.document.content);
        setRevision(r.document.revision);
      })
      .catch((e) => setError(e.message));
  }, [projectId]);

  async function save(nextContent = content) {
    setError("");
    setMsg("");
    try {
      const r = await api<{
        document: { content: string; revision: number };
      }>(`/api/projects/${projectId}/documents/requirements`, {
        method: "PUT",
        body: JSON.stringify({ content: nextContent, revision }),
      });
      setContent(r.document.content);
      setRevision(r.document.revision);
      setMsg("已保存");
    } catch (err) {
      const e = err as Error & {
        status?: number;
        data?: { document?: { content: string; revision: number } };
      };
      if (e.status === 409 && e.data?.document) {
        setContent(e.data.document.content);
        setRevision(e.data.document.revision);
        setError("他人已更新，已帮你刷新为最新内容，请再次编辑后保存");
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
    try {
      await streamGenerate(
        projectId,
        {
          kind: "requirements",
          brief,
          agent,
          useExisting: true,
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
          if (ev.type === "artifact") {
            setContent(String(ev.content || ""));
          }
          if (ev.type === "saved") {
            setRevision(Number(ev.revision));
            setMsg("AI 已生成并保存");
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
    <div className="doc-page">
      <section className="panel">
        <h2>{DOC_DISPLAY_LABELS.requirements}</h2>
        {canEdit ? (
          <>
            <div className="field">
              <label>Brief（告诉 AI 你要做什么）</label>
              <textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="例如：做一个校园二手交易 App，先列需求清单"
              />
            </div>
            <SkillTemplatePicker agent={agent}
              projectId={projectId}
              kind="requirements"
              value={templateId}
              onChange={setTemplateId}
              disabled={busy}
            />
            {busy && logicSteps.length ? (
              <AgentLogicSteps steps={logicSteps} title={logicTitle} />
            ) : null}
            <div className="toolbar">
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
                type="button"
                className={`btn btn-ghost ${mode === "edit" ? "is-active" : ""}`}
                onClick={() => setMode("edit")}
              >
                编辑
              </button>
              <button
                type="button"
                className={`btn btn-ghost ${mode === "preview" ? "is-active" : ""}`}
                onClick={() => setMode("preview")}
              >
                预览
              </button>
              <button
                className="btn btn-primary"
                disabled={busy || !brief.trim()}
                onClick={generate}
              >
                {busy ? "生成中…" : "按模版生成"}
              </button>
              <button type="button" className="btn" onClick={() => void save()}>
                保存
              </button>
            </div>
          </>
        ) : (
          <p className="meta">只读：你当前是 viewer</p>
        )}
        {error ? <div className="error">{error}</div> : null}
        {msg ? <div className="ok">{msg}</div> : null}
        {stream ? <div className="stream-box">{stream.slice(-2000)}</div> : null}
        {mode === "edit" && canEdit ? (
          <TyporaEditor
            value={content}
            onChange={setContent}
            minHeight={480}
            disabled={!canEdit}
            projectId={projectId}
          />
        ) : (
          <div className="doc-page-preview">
            <MarkdownView
              onMarkdownChange={
                canEdit
                  ? (next) => {
                      setContent(next);
                      setMsg("流程图已更新，请点「保存」写入");
                    }
                  : undefined
              }
              documentMarkdown={content}
              onCitationRemove={
                canEdit && !busy
                  ? (next) => {
                      setContent(next);
                      void save(next);
                    }
                  : undefined
              }
            >
              {content}
            </MarkdownView>
          </div>
        )}
      </section>
    </div>
  );
}
