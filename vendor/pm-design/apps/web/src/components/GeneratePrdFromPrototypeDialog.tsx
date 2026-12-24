import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import { DialogTaskProgress } from "./DialogTaskProgress";
import { AgentLogicSteps } from "./AgentLogicSteps";
import { SkillTemplatePicker } from "./SkillTemplatePicker";
import type { LogicStep } from "../agentLogic";

export type PrdFromPrototypeMode = "brief" | "prototype";
/** 按原型生成时的范围：全部影响范围 / 仅当前页 */
export type PrdFromPrototypeScope = "all" | "current";

type Props = {
  selectedAgent?: string;
  open: boolean;
  projectId: string;
  busy?: boolean;
  /** 0–100，生成过程进度 */
  progressPercent?: number;
  /** 进度说明文案 */
  progressLabel?: string;
  logicSteps?: LogicStep[];
  logicTitle?: string;
  /** 服务端生成/校验失败；错误态下即使流尚在收尾也必须允许关闭。 */
  error?: string;
  /** 图片转原型已保存的需求描述，打开时自动带入 */
  initialBrief?: string;
  onClose: () => void;
  onConfirm: (input: {
    mode: PrdFromPrototypeMode;
    /** 按原型生成时有效；按需求描述时可忽略 */
    scope: PrdFromPrototypeScope;
    brief: string;
    /** 所选 PRD Skill 模版 */
    templateId: string;
  }) => void | Promise<void>;
};

/**
 * 根据原型生成 PRD：可选「按需求描述」或「按原型」，
 * 并始终可选生成类型（全部原型 / 当页原型）。
 */
export function GeneratePrdFromPrototypeDialog({
  selectedAgent,
  open,
  projectId,
  busy,
  progressPercent = 0,
  progressLabel = "",
  logicSteps = [],
  logicTitle = "生成 PRD",
  error = "",
  initialBrief = "",
  onClose,
  onConfirm,
}: Props) {
  const { user } = useAuth();
  const isAdmin = user?.accountRole === "admin";
  const [mode, setMode] = useState<PrdFromPrototypeMode>("prototype");
  const [scope, setScope] = useState<PrdFromPrototypeScope>("current");
  const [brief, setBrief] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [localError, setLocalError] = useState("");
  const [displayPercent, setDisplayPercent] = useState(0);

  useEffect(() => {
    if (!open) return;
    // 入口本身是“根据原型生成 PRD”，默认必须真正走原型摘要链路；
    // 用户需要时仍可主动切换到需求描述。
    setMode("prototype");
    setScope("current");
    setBrief(initialBrief || "");
    setTemplateId("");
    setLocalError("");
    setDisplayPercent(0);
  }, [open, initialBrief]);

  useEffect(() => {
    if (!busy) {
      setDisplayPercent(progressPercent > 0 ? progressPercent : 0);
      return;
    }
    const target = Math.max(0, Math.min(100, progressPercent));
    setDisplayPercent((prev) => Math.max(prev, target));
    const softCap = target >= 95 ? 99 : Math.min(target + 20, 82);
    const timer = window.setInterval(() => {
      setDisplayPercent((prev) => {
        if (prev >= softCap) return prev;
        return Math.min(softCap, prev + 0.6);
      });
    }, 700);
    return () => window.clearInterval(timer);
  }, [busy, progressPercent]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (!busy || Boolean(error))) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, error, onClose]);

  if (!open) return null;

  async function handleConfirm() {
    if (!templateId.trim()) {
      setLocalError(isAdmin ? "请选择 PRD 模版" : "默认生成配置暂未就绪，请稍后重试");
      return;
    }
    if (mode === "brief") {
      const text = brief.trim();
      if (!text) {
        setLocalError("请填写需求描述，或改选「按照原型生成」");
        return;
      }
      setLocalError("");
      await onConfirm({
        mode: "brief",
        scope,
        brief: text,
        templateId: templateId.trim(),
      });
      return;
    }
    setLocalError("");
    await onConfirm({
      mode: "prototype",
      scope,
      brief: "",
      templateId: templateId.trim(),
    });
  }

  return (
    <div
      className="share-dialog-backdrop"
      role="presentation"
      onClick={() => {
        if (!busy || error) onClose();
      }}
    >
      <div
        className="share-dialog panel generate-prd-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="generate-prd-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="generate-prd-title">根据原型生成 PRD</h2>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={Boolean(busy) && !error}
            onClick={onClose}
          >
            关闭
          </button>
        </div>
        <div className="share-dialog-body">
          <SkillTemplatePicker agent={selectedAgent}
            projectId={projectId}
            kind="prd"
            value={templateId}
            onChange={setTemplateId}
            disabled={busy}
            label="PRD Skill"
          />
          <label className="scope-binding-field">
            <span>选择类型</span>
            <select
              value={mode}
              disabled={busy}
              onChange={(e) =>
                setMode(e.target.value as PrdFromPrototypeMode)
              }
            >
              <option value="brief">按照需求描述生成</option>
              <option value="prototype">按照原型生成</option>
            </select>
          </label>
          <label className="scope-binding-field">
            <span>生成类型</span>
            <select
              value={scope}
              disabled={busy}
              onChange={(e) =>
                setScope(e.target.value as PrdFromPrototypeScope)
              }
            >
              <option value="all">全部原型</option>
              <option value="current">当页原型</option>
            </select>
          </label>
          {mode === "brief" ? (
            <label className="scope-binding-field">
              <span>需求描述</span>
              <textarea
                rows={6}
                value={brief}
                disabled={busy}
                placeholder="例如：在查询区增加 MSKU、产品型号；列表增加 MSKU 列；行操作增加绑定产品型号。"
                onChange={(e) => setBrief(e.target.value)}
              />
            </label>
          ) : null}
          {busy && logicSteps.length ? (
            <AgentLogicSteps steps={logicSteps} title={logicTitle} />
          ) : null}
          <DialogTaskProgress
            active={Boolean(busy)}
            percent={displayPercent}
            label={progressLabel || "正在生成 PRD…"}
          />
          {localError || error ? (
            <p className="error">{localError || error}</p>
          ) : null}
        </div>
        <div className="share-dialog-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={Boolean(busy) && !error}
            onClick={onClose}
          >
            取消
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || !templateId}
            onClick={() => void handleConfirm()}
          >
            {busy ? "生成中…" : "开始生成"}
          </button>
        </div>
      </div>
    </div>
  );
}
