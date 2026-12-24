import { useEffect, useState } from "react";

export type ProjectKind = "project" | "mini";

export type CreateRequirementInput = {
  name: string;
  projectKind: ProjectKind;
  description: string;
};

type Props = {
  open: boolean;
  initialName?: string;
  initialDescription?: string;
  busy?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (input: CreateRequirementInput) => void | Promise<void>;
};

/** 创建新的设计：名称 + 类型（项目需求需描述 → AI 聊天；小需求 → 左原型右 PRD） */
export function CreateRequirementDialog({
  open,
  initialName = "",
  initialDescription = "",
  busy,
  error,
  onClose,
  onConfirm,
}: Props) {
  const [name, setName] = useState("");
  const [projectKind, setProjectKind] = useState<ProjectKind>("project");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setProjectKind("project");
    setDescription(initialDescription);
  }, [open, initialName, initialDescription]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const nameOk = Boolean(name.trim());
  const descOk =
    projectKind !== "project" || Boolean(description.trim());
  const canSubmit = !busy && nameOk && descOk;

  return (
    <div className="share-dialog-backdrop" role="presentation">
      <div
        className="share-dialog panel create-req-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-req-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="create-req-title">创建新的设计</h2>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={onClose}
          >
            关闭
          </button>
        </div>
        <div className="share-dialog-body">
          <label className="scope-binding-field">
            <span>设计名称</span>
            <input
              type="text"
              value={name}
              disabled={busy}
              placeholder="例如：订单导出优化"
              autoFocus
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <fieldset className="create-req-kind" disabled={busy}>
            <legend>设计方式</legend>
            <label className="create-req-kind-option">
              <input
                type="radio"
                name="projectKind"
                checked={projectKind === "project"}
                onChange={() => setProjectKind("project")}
              />
              <span>
                <strong>填写描述后进入 AI 聊天</strong>
              </span>
            </label>
            <label className="create-req-kind-option">
              <input
                type="radio"
                name="projectKind"
                checked={projectKind === "mini"}
                onChange={() => setProjectKind("mini")}
              />
              <span>
                <strong>提交后进入左原型右 PRD，自动创建同名影响范围</strong>
              </span>
            </label>
          </fieldset>

          {projectKind === "project" ? (
            <label className="scope-binding-field">
              <span>需求描述</span>
              <textarea
                rows={5}
                value={description}
                disabled={busy}
                placeholder="简要说明背景、目标与期望结果…"
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
          ) : null}

          {error ? <div className="error">{error}</div> : null}
        </div>
        <div className="toolbar share-dialog-actions is-end">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={onClose}
          >
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canSubmit}
            onClick={() =>
              void onConfirm({
                name: name.trim(),
                projectKind,
                description:
                  projectKind === "project" ? description.trim() : "",
              })
            }
          >
            {busy ? "创建中…" : "创建"}
          </button>
        </div>
      </div>
    </div>
  );
}
