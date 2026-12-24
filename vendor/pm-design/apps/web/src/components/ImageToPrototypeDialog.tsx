import { useEffect, useRef, useState } from "react";
import { DialogTaskProgress } from "./DialogTaskProgress";
import type { LogicStep } from "../agentLogic";

type Props = {
  open: boolean;
  busy?: boolean;
  /** 0–100，识别过程进度 */
  progressPercent?: number;
  /** 进度说明文案 */
  progressLabel?: string;
  /** AI 编排逻辑步骤（展示在进度条内，不另开区域） */
  logicSteps?: LogicStep[];
  /** @deprecated 步骤已并入进度条，保留参数以免调用方报错 */
  logicTitle?: string;
  /** 再次打开时带出上次填写的需求描述 */
  initialBrief?: string;
  onClose: () => void;
  onCancel?: () => void;
  onConfirm: (input: {
    brief: string;
    imageDataUrl: string;
    imageName: string;
  }) => void | Promise<void>;
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

/** 图片转原型：上传截图 + 必填需求描述 */
export function ImageToPrototypeDialog({
  open,
  busy,
  progressPercent = 0,
  progressLabel = "",
  logicSteps = [],
  initialBrief = "",
  onClose,
  onCancel,
  onConfirm,
}: Props) {
  const [brief, setBrief] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [localError, setLocalError] = useState("");
  const [displayPercent, setDisplayPercent] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setBrief(initialBrief || "");
    setImageDataUrl("");
    setImageName("");
    setLocalError("");
    setDisplayPercent(0);
    if (fileRef.current) fileRef.current.value = "";
  }, [open, initialBrief]);

  // 服务端阶段之间缓慢爬升：识图常需 1～3 分钟，勿再硬封顶 54% 造成「卡住」错觉
  useEffect(() => {
    if (!busy) {
      setDisplayPercent(progressPercent > 0 ? progressPercent : 0);
      return;
    }
    const target = Math.max(0, Math.min(100, progressPercent));
    setDisplayPercent((prev) => Math.max(prev, target));
    // 按当前阶段放宽爬升上限：识图→约 55、合并→约 86、收尾→99
    const softCap =
      target >= 95
        ? 99
        : target >= 58
          ? Math.min(target + 22, 86)
          : target >= 12
            ? Math.min(target + 36, 55)
            : Math.min(target + 18, 28);
    const timer = window.setInterval(() => {
      setDisplayPercent((prev) => {
        if (prev >= softCap) return prev;
        const step = prev < 30 ? 0.55 : prev < 50 ? 0.35 : 0.22;
        return Math.min(softCap, prev + step);
      });
    }, 800);
    return () => window.clearInterval(timer);
  }, [busy, progressPercent]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  async function onPickFile(file: File | null) {
    setLocalError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLocalError("请选择图片文件（PNG / JPG / WebP）");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setLocalError("图片不能超过 8MB，请压缩后重试");
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setImageDataUrl(dataUrl);
    setImageName(file.name || "screenshot.png");
  }

  async function handleConfirm() {
    const text = brief.trim();
    if (!text) {
      setLocalError("请填写需求描述（生成 PRD 时会用到）");
      return;
    }
    if (!imageDataUrl) {
      setLocalError("请先上传界面截图");
      return;
    }
    setLocalError("");
    await onConfirm({
      brief: text,
      imageDataUrl,
      imageName: imageName || "screenshot.png",
    });
  }

  return (
    <div
      className="share-dialog-backdrop"
      role="presentation"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="share-dialog panel image-to-proto-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-to-proto-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="image-to-proto-title">图片转原型</h2>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={onClose}
          >
            关闭
          </button>
        </div>
        <p className="meta share-dialog-desc image-to-proto-desc">
          {busy
            ? "正在识图并写入原型，请稍候（每个 AI 阶段最多约 15 分钟）。"
            : "上传截图并填写需求描述。优先映射系统组件，没有对应组件再用自由 HTML，再叠加需求里的明确新增项。"}
        </p>
        <div className="image-to-proto-scroll">
          <div className="share-dialog-body">
            <label className="scope-binding-field">
              <span>界面截图</span>
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPT}
                disabled={busy}
                onChange={(e) => void onPickFile(e.target.files?.[0] || null)}
              />
            </label>
            {imageDataUrl ? (
              <div className="image-to-proto-preview">
                <img src={imageDataUrl} alt={imageName || "预览"} />
                <span className="meta">{imageName}</span>
              </div>
            ) : null}
            <label className="scope-binding-field">
              <span>需求描述（必填）</span>
              <textarea
                rows={busy ? 3 : 5}
                value={brief}
                disabled={busy}
                placeholder="例如：费用明细列表页，支持按单号/状态筛选，列表含编号、金额、状态，可新增与导出，行内可编辑、删除。"
                onChange={(e) => setBrief(e.target.value)}
              />
            </label>
            {localError ? <p className="error">{localError}</p> : null}
          </div>
        </div>
        <div className="image-to-proto-footer">
          <DialogTaskProgress
            active={Boolean(busy)}
            percent={displayPercent}
            label={progressLabel || "正在识别…"}
            steps={logicSteps}
          />
          <div className="share-dialog-actions">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy&&!onCancel}
              onClick={busy?onCancel:onClose}
            >
              {busy?"停止生成":"取消"}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => void handleConfirm()}
            >
              {busy ? "识别中…" : "开始转换"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });
}
