import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import {
  QUESTION_TYPE_LABELS,
  newQuestion,
  type FlowForm,
  type FlowNode,
  type FormQuestion,
  type QuestionType,
} from "../flowTypes";

type Props = {
  /** 有项目时改该项目表单；无则改账号级表单模版 */
  projectId?: string;
  canEdit: boolean;
  onView: () => void;
};

const emptyDraft = (): Omit<FlowForm, "id" | "projectId"> => ({
  title: "新表单",
  description: "",
  attachNodeId: "discovery",
  position: "before",
  enabled: true,
  sortOrder: 0,
  questions: [newQuestion("radio")],
});

export function FlowFormsPanel({ projectId, canEdit, onView }: Props) {
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [forms, setForms] = useState<FlowForm[]>([]);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState(emptyDraft());
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const formsBase = projectId
    ? `/api/projects/${projectId}/flow`
    : "/api/flow";

  async function load() {
    const r = await api<{ forms: FlowForm[]; nodes?: FlowNode[] }>(
      `${formsBase}/forms`,
    );
    const n = await api<{ nodes: FlowNode[] }>(`${formsBase}/nodes`);
    setForms(r.forms);
    setNodes(n.nodes);
  }

  useEffect(() => {
    onView();
    load().catch((e) => setError(e.message));
  }, [projectId]);

  function startCreate() {
    setEditingId("new");
    setDraft(emptyDraft());
    setMsg("");
    setError("");
  }

  function startEdit(f: FlowForm) {
    setEditingId(f.id);
    setDraft({
      title: f.title,
      description: f.description,
      attachNodeId: f.attachNodeId,
      position: f.position,
      enabled: f.enabled,
      sortOrder: f.sortOrder,
      questions: structuredClone(f.questions),
    });
    setMsg("");
    setError("");
  }

  function updateQuestion(idx: number, patch: Partial<FormQuestion>) {
    setDraft((d) => {
      const questions = [...d.questions];
      questions[idx] = { ...questions[idx], ...patch };
      return { ...d, questions };
    });
  }

  function updateOptions(idx: number, text: string) {
    // 每行：标签|值  或仅标签
    const options = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, value] = line.split("|").map((s) => s.trim());
        return { label, value: value || label };
      });
    updateQuestion(idx, { options });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      if (editingId === "new") {
        await api(`${formsBase}/forms`, {
          method: "POST",
          body: JSON.stringify(draft),
        });
        setMsg("表单已创建");
      } else if (editingId) {
        await api(`${formsBase}/forms/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(draft),
        });
        setMsg("表单已保存");
      }
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    }
  }

  async function remove(id: string) {
    if (!confirm("确定删除此表单？")) return;
    try {
      await api(`${formsBase}/forms/${id}`, {
        method: "DELETE",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    }
  }

  const nodeLabel = (id: string) =>
    nodes.find((n) => n.id === id)?.label || id;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <section className="panel">
        <h2>流程节点一览</h2>
        <p className="meta">
          设计表单时，选择挂到哪个节点的「前」或「后」。运行流程时会按顺序弹出。
        </p>
        <div className="flow-rail">
          {nodes.map((n, i) => (
            <div key={n.id} className="flow-rail-item">
              <div className="flow-rail-index">{i + 1}</div>
              <div>
                <strong>{n.label}</strong>
                <div className="meta">{n.description}</div>
                <div className="meta">
                  已挂表单：
                  {forms.filter((f) => f.attachNodeId === n.id).length || "无"}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>自定义表单</h2>
          {canEdit ? (
            <button className="btn btn-primary" onClick={startCreate}>
              新建表单
            </button>
          ) : null}
        </div>
        {error ? <div className="error">{error}</div> : null}
        {msg ? <div className="ok">{msg}</div> : null}

        <div className="list" style={{ marginTop: 12 }}>
          {forms.map((f) => (
            <div className="list-item" key={f.id}>
              <div>
                <strong>{f.title}</strong>
                <div className="meta">
                  {nodeLabel(f.attachNodeId)} ·{" "}
                  {f.position === "before" ? "节点前" : "节点后"} ·{" "}
                  {f.enabled ? "启用" : "停用"} · {f.questions.length} 题
                </div>
                <div className="meta">{f.description || "无说明"}</div>
              </div>
              {canEdit ? (
                <div className="toolbar">
                  <button className="btn" onClick={() => startEdit(f)}>
                    编辑
                  </button>
                  <button className="btn btn-danger" onClick={() => remove(f.id)}>
                    删除
                  </button>
                </div>
              ) : null}
            </div>
          ))}
          {!forms.length ? <p className="meta">还没有表单</p> : null}
        </div>
      </section>

      {editingId && canEdit ? (
        <form className="panel" onSubmit={save}>
          <h2>{editingId === "new" ? "新建表单" : "编辑表单"}</h2>

          <div className="field">
            <label>标题</label>
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>说明</label>
            <textarea
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />
          </div>

          <div className="split" style={{ minHeight: "auto" }}>
            <div className="field">
              <label>挂载节点（关键）</label>
              <select
                value={draft.attachNodeId}
                onChange={(e) =>
                  setDraft({ ...draft, attachNodeId: e.target.value })
                }
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>挂在节点的</label>
              <select
                value={draft.position}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    position: e.target.value as "before" | "after",
                  })
                }
              >
                <option value="before">前面（执行前先填）</option>
                <option value="after">后面（执行完再填）</option>
              </select>
            </div>
          </div>

          <label className="meta">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
            />{" "}
            启用此表单
          </label>

          <h3 style={{ marginTop: 16 }}>问题列表</h3>
          {draft.questions.map((q, idx) => (
            <div className="panel" key={q.id} style={{ background: "#fff" }}>
              <div className="toolbar" style={{ justifyContent: "space-between" }}>
                <strong>问题 {idx + 1}</strong>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={draft.questions.length <= 1}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      questions: draft.questions.filter((_, i) => i !== idx),
                    })
                  }
                >
                  删除题
                </button>
              </div>
              <div className="field">
                <label>题干</label>
                <input
                  value={q.label}
                  onChange={(e) => updateQuestion(idx, { label: e.target.value })}
                  required
                />
              </div>
              <div className="split" style={{ minHeight: "auto" }}>
                <div className="field">
                  <label>类型</label>
                  <select
                    value={q.type}
                    onChange={(e) => {
                      const type = e.target.value as QuestionType;
                      const fresh = newQuestion(type);
                      updateQuestion(idx, {
                        type,
                        options: fresh.options,
                        defaultValue: fresh.defaultValue,
                      });
                    }}
                  >
                    {Object.entries(QUESTION_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>必填</label>
                  <select
                    value={q.required ? "1" : "0"}
                    onChange={(e) =>
                      updateQuestion(idx, { required: e.target.value === "1" })
                    }
                  >
                    <option value="0">否</option>
                    <option value="1">是</option>
                  </select>
                </div>
              </div>
              {(q.type === "radio" ||
                q.type === "checkbox" ||
                q.type === "select") && (
                <div className="field">
                  <label>选项（每行一个，可用 标签|值）</label>
                  <textarea
                    value={(q.options || [])
                      .map((o) =>
                        o.label === o.value ? o.label : `${o.label}|${o.value}`,
                      )
                      .join("\n")}
                    onChange={(e) => updateOptions(idx, e.target.value)}
                  />
                </div>
              )}
              {(q.type === "text" || q.type === "textarea") && (
                <div className="field">
                  <label>占位提示</label>
                  <input
                    value={q.placeholder || ""}
                    onChange={(e) =>
                      updateQuestion(idx, { placeholder: e.target.value })
                    }
                  />
                </div>
              )}
            </div>
          ))}

          <div className="toolbar">
            <button
              type="button"
              className="btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  questions: [...draft.questions, newQuestion("text")],
                })
              }
            >
              加一题
            </button>
            <button className="btn btn-primary" type="submit">
              保存表单
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setEditingId(null)}
            >
              取消
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
