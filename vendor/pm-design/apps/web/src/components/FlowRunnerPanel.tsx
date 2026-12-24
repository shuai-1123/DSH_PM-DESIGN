import { FormEvent, useEffect, useState } from "react";
import { api, streamGenerate, type AgentId } from "../api";
import type { FlowRunState, FormAnswersMap } from "../flowTypes";
import { QuestionFormView } from "./QuestionFormView";
import { SkillTemplatePicker } from "./SkillTemplatePicker";

type Props = {
  projectId: string;
  canEdit: boolean;
  onView: () => void;
};

export function FlowRunnerPanel({ projectId, canEdit, onView }: Props) {
  const [state, setState] = useState<FlowRunState | null>(null);
  const [brief, setBrief] = useState("");
  const [agent, setAgent] = useState<AgentId>("demo");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [stream, setStream] = useState("");
  const [templateIds, setTemplateIds] = useState({ prd: "", prototype: "" });

  async function loadActive() {
    const r = await api<FlowRunState & { run: FlowRunState["run"] | null }>(
      `/api/projects/${projectId}/flow/run/active`,
    );
    if (r.run) setState(r as FlowRunState);
    else setState(null);
  }

  useEffect(() => {
    onView();
    loadActive().catch((e) => setError(e.message));
  }, [projectId]);

  async function startRun(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    setBusy(true);
    try {
      const r = await api<FlowRunState>(`/api/projects/${projectId}/flow/run`, {
        method: "POST",
        body: JSON.stringify({ brief, agent }),
      });
      setState(r);
      setMsg("流程已开始");
    } catch (err) {
      setError(err instanceof Error ? err.message : "启动失败");
    } finally {
      setBusy(false);
    }
  }

  async function submitForm(formId: string, answers: FormAnswersMap, skipped = false) {
    if (!state?.run) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<FlowRunState>(
        `/api/projects/${projectId}/flow/run/${state.run.id}/answer`,
        {
          method: "POST",
          body: JSON.stringify({ formId, answers, skipped }),
        },
      );
      setState(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败");
    } finally {
      setBusy(false);
    }
  }

  async function continueNode() {
    if (!state?.run) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<FlowRunState>(
        `/api/projects/${projectId}/flow/run/${state.run.id}/continue`,
        { method: "POST", body: "{}" },
      );
      setState(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "继续失败");
    } finally {
      setBusy(false);
    }
  }

  async function actionDone() {
    if (!state?.run) return;
    const r = await api<FlowRunState>(
      `/api/projects/${projectId}/flow/run/${state.run.id}/action-done`,
      { method: "POST", body: "{}" },
    );
    setState(r);
  }

  async function runNodeAction() {
    if (!state?.run) return;
    const action = state.node.action;
    if (action === "none") {
      await continueNode();
      return;
    }
    if (action === "snapshot_hint") {
      setMsg("可先到「版本历史」打快照；此处直接继续流程");
      await continueNode();
      return;
    }

    const kind = action === "generate_prd" ? "prd" : "prototype";
    setBusy(true);
    setError("");
    setStream("");
    setMsg(`正在生成${kind === "prd" ? " PRD" : " 原型"}…`);
    try {
      await streamGenerate(
        projectId,
        {
          kind,
          brief: state.run.brief,
          agent: state.run.agent as AgentId,
          useExisting: kind === "prd",
          formAnswersText: state.run.answersText,
          templateId: templateIds[kind] || undefined,
        },
        (ev) => {
          if (ev.type === "delta") setStream((s) => s + String(ev.text || ""));
          if (ev.type === "error") setError(String(ev.message || "生成失败"));
          if (ev.type === "saved") setMsg("生成完成并已保存");
        },
      );
      await actionDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setBusy(false);
    }
  }

  async function abort() {
    if (!state?.run) return;
    await api(`/api/projects/${projectId}/flow/run/${state.run.id}/abort`, {
      method: "POST",
      body: "{}",
    });
    setState(null);
    setMsg("已中止流程");
  }

  const pending = state?.pendingForms?.[0];
  const needsAction =
    state?.run?.status === "active" &&
    !pending &&
    state.node.action !== "none" &&
    state.run.currentPhase === "before";
  const needsContinue =
    state?.run?.status === "active" &&
    !pending &&
    (state.node.action === "none" ||
      state.run.currentPhase === "after" ||
      state.node.action === "snapshot_hint");

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {!state?.run || state.run.status !== "active" ? (
        <form className="panel" onSubmit={startRun}>
          <h2>跑一遍设计流程</h2>
          <p className="meta">
            会按节点顺序弹出你挂载的表单（节点前/后），答案会注入后续 AI
            生成。先澄清，再建造。
          </p>
          <div className="field">
            <label>Brief</label>
            <textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="用一句话描述你要做的产品…"
              required
              disabled={!canEdit}
            />
          </div>
          <div className="field">
            <label>Agent</label>
            <select
              value={agent}
              onChange={(e) => setAgent(e.target.value as AgentId)}
              disabled={!canEdit}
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
          </div>
          {error ? <div className="error">{error}</div> : null}
          {msg ? <div className="ok">{msg}</div> : null}
          <button className="btn btn-primary" disabled={!canEdit || busy} type="submit">
            {busy ? "启动中…" : "开始流程"}
          </button>
        </form>
      ) : (
        <>
          <section className="panel">
            <div className="toolbar" style={{ justifyContent: "space-between" }}>
              <div>
                <h2 style={{ margin: 0 }}>流程进行中</h2>
                <div className="meta">
                  当前：{state.node.label} ·{" "}
                  {state.run.currentPhase === "before" ? "节点前" : "节点后"}
                </div>
              </div>
              <button className="btn btn-danger" onClick={abort} disabled={busy}>
                中止
              </button>
            </div>

            <div className="flow-rail" style={{ marginTop: 12 }}>
              {state.nodes.map((n) => {
                const active = n.id === state.run.currentNodeId;
                const doneIdx = state.nodes.findIndex(
                  (x) => x.id === state.run.currentNodeId,
                );
                const idx = state.nodes.findIndex((x) => x.id === n.id);
                const done = idx < doneIdx;
                return (
                  <div
                    key={n.id}
                    className={`flow-rail-item ${active ? "active" : ""} ${done ? "done" : ""}`}
                  >
                    <div className="flow-rail-index">{idx + 1}</div>
                    <div>
                      <strong>{n.label}</strong>
                      <div className="meta">{n.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {error ? <div className="error">{error}</div> : null}
          {msg ? <div className="ok">{msg}</div> : null}
          {stream ? <div className="stream-box">{stream.slice(-2000)}</div> : null}

          {pending ? (
            <QuestionFormView
              form={pending}
              canEdit={canEdit}
              busy={busy}
              onSubmit={(answers) => submitForm(pending.id, answers, false)}
              onSkip={() => submitForm(pending.id, {}, true)}
            />
          ) : null}

          {needsAction && canEdit ? (
            <section className="panel">
              <h2>执行节点动作</h2>
              <p className="meta">
                {state.node.action === "generate_prd" && "将用 Brief + 表单答案生成 PRD"}
                {state.node.action === "generate_prototype" &&
                  "将用 Brief + 表单答案生成 HTML 原型"}
                {state.node.action === "snapshot_hint" &&
                  "建议去版本页打快照，然后点继续"}
              </p>
              {state.node.action === "generate_prd" || state.node.action === "generate_prototype" ? <SkillTemplatePicker agent={agent} projectId={projectId} kind={state.node.action === "generate_prd" ? "prd" : "prototype"} value={templateIds[state.node.action === "generate_prd" ? "prd" : "prototype"]} onChange={(id) => setTemplateIds((all) => ({...all,[state.node.action === "generate_prd" ? "prd" : "prototype"]:id}))} disabled={busy} /> : null}
              <button className="btn btn-primary" disabled={busy || Boolean((state.node.action === "generate_prd" || state.node.action === "generate_prototype") && !templateIds[state.node.action === "generate_prd" ? "prd" : "prototype"])} onClick={runNodeAction}>
                {busy
                  ? "执行中…"
                  : state.node.action === "generate_prd"
                    ? "生成 PRD"
                    : state.node.action === "generate_prototype"
                      ? "生成原型"
                      : "我知道了"}
              </button>
            </section>
          ) : null}

          {needsContinue && canEdit && state.node.action !== "snapshot_hint" ? (
            <section className="panel">
              <h2>无待填表单</h2>
              <p className="meta">当前相位没有挂表单，可直接进入下一步。</p>
              <button className="btn btn-primary" disabled={busy} onClick={continueNode}>
                继续下一节点
              </button>
            </section>
          ) : null}

          {needsContinue && canEdit && state.node.action === "snapshot_hint" ? (
            <section className="panel">
              <button className="btn btn-primary" disabled={busy} onClick={continueNode}>
                已打版本 / 跳过，继续
              </button>
            </section>
          ) : null}

          {state.run.answersText ? (
            <section className="panel">
              <h2>已收集的表单答案</h2>
              <pre className="stream-box" style={{ maxHeight: 240 }}>
                {state.run.answersText}
              </pre>
            </section>
          ) : null}
        </>
      )}

      {state?.run?.status === "completed" ? (
        <div className="panel ok">流程已完成。可在 PRD / 原型页查看结果，或重新开始。</div>
      ) : null}
    </div>
  );
}
