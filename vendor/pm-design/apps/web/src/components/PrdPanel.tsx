import {useDocumentAutosave} from '../useDocumentAutosave';
import { useEffect, useRef, useState } from "react";
import { api, streamGenerate, type AgentId } from "../api";
import { insertKbCiteAtOffset, removeAllPmKbCiteFences, countPmKbCiteFences, toPmKbCiteFence } from "../kbCite";
import {
  DocVersionSelect,
  fetchVersionView,
  type VersionView,
} from "./DocVersionSelect";
import {
  KnowledgeCiteModal,
  type KnowledgeCiteResult,
} from "./KnowledgeCiteModal";
import { MarkdownView } from "./MarkdownView";
import { SkillTemplatePicker } from "./SkillTemplatePicker";
import { AgentLogicSteps } from "./AgentLogicSteps";
import { TyporaEditor, type TyporaEditorHandle } from "./TyporaEditor";
import { parseLogicEvent, type LogicStep } from "../agentLogic";

type Props = {
  projectId: string;
  canEdit: boolean;
  onView: () => void;
};

export function PrdPanel({ projectId, canEdit, onView }: Props) {
  const [content, setContent] = useState("");
  const [savedContent,setSavedContent]=useState("");
  const [revision, setRevision] = useState(1);
  const currentProjectRef=useRef(projectId);currentProjectRef.current=projectId;
  const revisionsRef=useRef(new Map<string,number>());
  const [loaded,setLoaded]=useState(false);
  const [brief, setBrief] = useState("");
  const [agent, setAgent] = useState<AgentId>("demo");
  const [templateId, setTemplateId] = useState("");
  const [mode, setMode] = useState<"edit" | "preview">("preview");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [stream, setStream] = useState("");
  const [logicSteps, setLogicSteps] = useState<LogicStep[]>([]);
  const [logicTitle, setLogicTitle] = useState("生成 PRD");
  const [versionId, setVersionId] = useState("");
  const [versionRefresh, setVersionRefresh] = useState(0);
  const [kbCiteOpen, setKbCiteOpen] = useState(false);
  const editorRef = useRef<TyporaEditorHandle | null>(null);
  const caretOffsetRef = useRef<number | null>(null);
  const [versionView, setVersionView] = useState<VersionView | null>(null);
  const viewingHistory = Boolean(versionId);

  useEffect(() => {
    onView();
    setLoaded(false);
    api<{
      document: { content: string; revision: number };
    }>(`/api/projects/${projectId}/documents/prd`)
      .then((r) => {
        if(currentProjectRef.current!==projectId)return;
        revisionsRef.current.set(projectId,r.document.revision);setContent(r.document.content);setSavedContent(r.document.content);
        setRevision(r.document.revision);setLoaded(true);
      })
      .catch((e) => setError(e.message));
  }, [projectId]);

  useEffect(() => {
    let cancelled = false;
    setVersionView(null);
    // Current content is already local. Fetch snapshots only when viewing history;
    // editor input must not issue a comparison request for every keystroke.
    if(!versionId)return;
    fetchVersionView(projectId, versionId, {
      requirements: "",
      prd: "",
      prototype: "",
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
  ]);

  const viewReady =
    versionView != null &&
    (viewingHistory
      ? versionView.versionId === versionId
      : versionView.isLatest);

  const displayContent = viewingHistory
    ? viewReady
      ? versionView!.prd
      : ""
    : content;

  const autosave=useDocumentAutosave({identity:'prd-panel:'+projectId,content:savedContent,enabled:loaded&&canEdit&&!viewingHistory&&mode==='edit'&&!busy,flushKey:mode+':'+versionId,restore:setContent,read:()=>mode==='edit'?editorRef.current?.getMarkdown():undefined,save:persistDraft});
  async function save(nextContent=editorRef.current?.getMarkdown()??content){return autosave.save(nextContent);}
  async function persistDraft(nextContent:string):Promise<boolean> {
    setError("");
    setMsg("");
    try {
      const r = await api<{
        document: { content: string; revision: number };
      }>(`/api/projects/${projectId}/documents/prd`, {
        method: "PUT",
        body: JSON.stringify({ content: nextContent, revision:revisionsRef.current.get(projectId)??revision }),
      });
      revisionsRef.current.set(projectId,r.document.revision);
      if(currentProjectRef.current!==projectId)return true;
      setContent(current=>current===nextContent?r.document.content:current);
      setSavedContent(r.document.content);
      setRevision(r.document.revision);
      // The shared queue confirms the latest draft, including edits made during this request.
      setVersionId("");
      setVersionRefresh((n) => n + 1);
      return true;
    } catch (err) {
      if(currentProjectRef.current!==projectId)return false;
      const e = err as Error & {
        status?: number;
        data?: { document?: { content: string; revision: number } };
      };
      if (e.status === 409 && e.data?.document) {
        setError("PRD 已被其他操作更新，草稿已保留；请核对最新版本后保存");
      } else {
        setError(e.message);
      }
      return false;
    }
  }

  async function insertKnowledgeCite(result: KnowledgeCiteResult) {
    if (!canEdit || viewingHistory) return;
    const fence = toPmKbCiteFence(result);
    const base = editorRef.current?.getMarkdown() || content;
    const next = insertKbCiteAtOffset(base, fence, caretOffsetRef.current);
    caretOffsetRef.current = null;
    setContent(next);
    setMode("edit");
    setError("");
    setMsg("已在光标处插入知识库引用，请点「保存」写入");
  }

  function openKnowledgeCite() {
    if (!canEdit || viewingHistory || busy) return;
    if (mode !== "edit") {
      setMode("edit");
      setMsg("已切换到编辑：请先点击要插入的位置，再点「知识库」");
      caretOffsetRef.current = null;
      return;
    }
    editorRef.current?.rememberCaret();
    caretOffsetRef.current = editorRef.current?.getCaretOffset() ?? null;
    setKbCiteOpen(true);
  }

  function clearAllKnowledgeCites() {
    if (!canEdit || viewingHistory || busy) return;
    const base = editorRef.current?.getMarkdown() || content;
    const n = countPmKbCiteFences(base);
    if (n <= 0) {
      setMsg("当前没有知识库引用");
      return;
    }
    if (
      !window.confirm(
        `确定清除全文中的 ${n} 处知识库引用？保存前仍可继续编辑或放弃。`,
      )
    ) {
      return;
    }
    setContent(removeAllPmKbCiteFences(base));
    setMode("edit");
    setMsg(`已清除 ${n} 处知识库引用，请点「保存」写入`);
  }

  async function generate() {
    if(mode==='edit'&&!(await autosave.flush()))return;
    let generatedSaved=false;
    setBusy(true);
    setError("");
    setMsg("");
    setStream("");
    setLogicSteps([]);
    try {
      await streamGenerate(
        projectId,
        {
          kind: "prd",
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
            generatedSaved=true;
            revisionsRef.current.set(projectId,Number(ev.revision));
            setRevision(Number(ev.revision));
            setVersionId("");
            setVersionRefresh((n) => n + 1);
          }
          if (ev.type === "error") setError(String(ev.message || "生成失败"));
        },
      );
      if(generatedSaved){
        const confirmed=await api<{document:{content:string;revision:number}}>(`/api/projects/${projectId}/documents/prd`);
        if(currentProjectRef.current!==projectId)return;
        revisionsRef.current.set(projectId,confirmed.document.revision);
        setContent(confirmed.document.content);setSavedContent(confirmed.document.content);
        setRevision(confirmed.document.revision);setMsg("AI 已生成并保存");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`doc-page${mode === "edit" ? " is-editing" : ""}`}>
      <section className="panel">
        <div className="side-preview-toolbar" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>PRD</h2>
          <DocVersionSelect
            projectId={projectId}
            value={versionId}
            refreshKey={versionRefresh}
            onChange={async (id) => {
              if(mode==='edit'&&!(await autosave.flush()))return;
              setVersionId(id);
              setMode("preview");
              if (id) setMsg("正在查看历史版本（只读）。");
              else setMsg("");
            }}
          />
        </div>
        {canEdit && !viewingHistory ? (
          <>
            <div className="field">
              <label>Brief（告诉 AI 你要做什么）</label>
              <textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="例如：做一个校园二手交易 App，重点是发布和聊天"
              />
            </div>
            <SkillTemplatePicker agent={agent}
              projectId={projectId}
              kind="prd"
              value={templateId}
              onChange={setTemplateId}
              disabled={busy}
            />
            {busy && logicSteps.length ? (
              <AgentLogicSteps steps={logicSteps} title={logicTitle} />
            ) : null}
            <div className="toolbar prd-action-toolbar">
              <select value={agent} onChange={(e) => setAgent(e.target.value as AgentId)}>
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
                onClick={async () => {if(await autosave.flush())setMode("preview");}}
              >
                预览
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                title="先把光标放到插入位置，再检索知识库"
                onMouseDown={(e) => {
                  if (mode === "edit") e.preventDefault();
                }}
                onClick={openKnowledgeCite}
              >
                知识库
              </button>
              {mode === "edit" ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  title="一键删除全文中的知识库引用"
                  onClick={clearAllKnowledgeCites}
                >
                  清除引用
                </button>
              ) : null}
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
        ) : viewingHistory ? (
          <p className="meta">历史版本 · 只读</p>
        ) : (
          <p className="meta">只读：你当前是 viewer</p>
        )}
        {autosave.label?<span className="meta" role="status">{autosave.label}{autosave.status==='failed'?<button type="button" className="btn" onClick={()=>void autosave.flush()}>重试</button>:null}</span>:null}
        {error ? <div className="error">{error}</div> : null}
        {msg ? <div className="ok">{msg}</div> : null}
        {stream ? <div className="stream-box">{stream.slice(-2000)}</div> : null}
        {mode === "edit" && canEdit && !viewingHistory ? (
          <TyporaEditor
            ref={editorRef}
            value={content}
            onDirty={()=>{setMsg("");autosave.touch();}}
            onChange={value=>{autosave.change(value);setContent(value);}}
            minHeight={480}
            disabled={!canEdit||!loaded||busy}
            projectId={projectId}
          />
        ) : (
          <div className="doc-page-preview">
            {viewingHistory && !viewReady ? (
              <p className="meta">正在加载历史快照…</p>
            ) : (
              <MarkdownView
                documentMarkdown={content}
                onMarkdownChange={
                  canEdit && !viewingHistory
                    ? (next) => {
                        setContent(next);
                        setMsg("流程图已更新，请点「保存」写入");
                      }
                    : undefined
                }
                onCitationRemove={
                  canEdit && !viewingHistory && !busy
                    ? (next) => {
                        setContent(next);
                        void save(next);
                      }
                    : undefined
                }
              >
                {displayContent || "（空）"}
              </MarkdownView>
            )}
          </div>
        )}
      </section>

      <KnowledgeCiteModal
        open={kbCiteOpen}
        projectId={projectId}
        purpose="prd"
        disabled={busy || !canEdit || viewingHistory}
        onClose={() => setKbCiteOpen(false)}
        onCite={(result) => {
          insertKnowledgeCite(result);
        }}
      />
    </div>
  );
}
