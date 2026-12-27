import { useEffect, useMemo, useRef, useState } from "react";
import { listPrototypeBindingCandidates } from "../impactScope";
import type { ScopePlatform } from "../scopeBuilder";

type ScopeFormInput = {
  title: string;
  kind: "screen" | "modal";
  parentScreenId?: string;
  /** 端类型：决定底层原型壳 */
  platform: ScopePlatform;
};

type Props = {
  open: boolean;
  prototypeHtml: string;
  busy?: boolean;
  /** 编辑时传入初始值；不传则为新增 */
  initial?: ScopeFormInput | null;
  /** 编辑时锁定类型（整页/弹窗不可切换） */
  lockKind?: boolean;
  onClose: () => void;
  onConfirm: (input: ScopeFormInput) => void | Promise<void>;
};

/** 新增 / 编辑影响范围弹窗（不写需求清单/PRD） */
export function AddScopeDialog({
  open,
  prototypeHtml,
  busy,
  initial,
  lockKind,
  onClose,
  onConfirm,
}: Props) {
  const isEdit = Boolean(initial);
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"screen" | "modal">("screen");
  const [parentScreenId, setParentScreenId] = useState("");
  const [platform, setPlatform] = useState<ScopePlatform>("web");

  const screens = useMemo(()=>open?listPrototypeBindingCandidates(prototypeHtml).filter(s=>s.kind==='screen'):[],[open,prototypeHtml]);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setTitle(initial.title);
      setKind(initial.kind);
      setParentScreenId(initial.parentScreenId || screens[0]?.id || "");
      setPlatform(initial.platform === "mobile" ? "mobile" : "web");
    } else {
      setTitle("");
      setKind("screen");
      setParentScreenId(screens[0]?.id || "");
      setPlatform("web");
    }
    // 仅在打开瞬间灌入，避免编辑过程中被父组件重渲染冲掉
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  if (!open) return null;

  return (
    <div
      className="share-dialog-backdrop"
      role="presentation"
      onClick={isEdit || busy ? undefined : onClose}
    >
      <div
        className="share-dialog panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-scope-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="add-scope-title">
            {isEdit ? "编辑影响范围" : "新增影响范围"}
          </h2>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={onClose}>
            关闭
          </button>
        </div>
        <p className="meta share-dialog-desc">
          {isEdit
            ? "只改左侧名称与原型标记，不会自动改需求清单或 PRD。"
            : "只增加左侧影响范围，不会创建空白原型，也不会修改需求清单或 PRD。创建后原型模式默认为 AI 绘制。"}
        </p>
        <div className="share-dialog-body">
          <label className="scope-binding-field">
            <span>名称</span>
            <input
              type="text"
              value={title}
              disabled={busy}
              placeholder="例如：费用明细列表"
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </label>
          <label className="scope-binding-field">
            <span>端类型</span>
            <select
              value={platform}
              disabled={busy}
              onChange={(e) =>
                setPlatform(e.target.value === "mobile" ? "mobile" : "web")
              }
            >
              <option value="web">Web端</option>
              <option value="mobile">移动端</option>
            </select>
          </label>
          <label className="scope-binding-field">
            <span>类型</span>
            <select
              value={kind}
              disabled={busy || lockKind || isEdit}
              onChange={(e) =>
                setKind(e.target.value === "modal" ? "modal" : "screen")
              }
            >
              <option value="screen">整页</option>
              <option value="modal">弹窗</option>
            </select>
          </label>
          {kind === "modal" ? (
            <label className="scope-binding-field">
              <span>宿主页</span>
              <select
                value={parentScreenId}
                disabled={busy || !screens.length}
                onChange={(e) => setParentScreenId(e.target.value)}
              >
                {!screens.length ? (
                  <option value="">（暂无整页，可先建整页）</option>
                ) : (
                  screens.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title || s.id}
                    </option>
                  ))
                )}
              </select>
            </label>
          ) : null}
        </div>
        <div className="toolbar share-dialog-actions is-end">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              busy ||
              !title.trim() ||
              (kind === "modal" && screens.length > 0 && !parentScreenId)
            }
            onClick={() =>
              onConfirm({
                title: title.trim(),
                kind,
                platform,
                parentScreenId:
                  kind === "modal" ? parentScreenId || undefined : undefined,
              })
            }
          >
            {busy ? "保存中…" : isEdit ? "保存" : "创建"}
          </button>
        </div>
      </div>
    </div>
  );
}

export type StudioAddPageKind = "background" | "flowchart" | "mindmap" | "board" | "scope";

type AddPageProps = {
  open: boolean;
  busy?: boolean;
  prototypeHtml: string;
  onClose: () => void;
  onCreate: (input: { kind: Exclude<StudioAddPageKind, "scope">; title: string }) => void;
  onCreateScope: (input: ScopeFormInput) => void | Promise<void>;
};

const PAGE_TYPES: Array<{ id: StudioAddPageKind; label: string }> = [
  { id: "background", label: "需求背景" },
  { id: "mindmap", label: "思维导图" },
  { id: "flowchart", label: "流程图" },
  { id: "scope", label: "影响范围" },
];

/** 新增页面。选影响范围时，端类型和整页/弹窗就在本窗口填写。 */
export function AddPageDialog({ open, busy, prototypeHtml, onClose, onCreate, onCreateScope }: AddPageProps) {
  const [kind, setKind] = useState<StudioAddPageKind>("scope");
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<ScopePlatform>("web");
  const [scopeKind, setScopeKind] = useState<"screen" | "modal">("screen");
  const [parentScreenId, setParentScreenId] = useState("");
  const screens = useMemo(()=>open&&kind==='scope'&&scopeKind==='modal'?listPrototypeBindingCandidates(prototypeHtml).filter(item=>item.kind==='screen'):[],[open,kind,scopeKind,prototypeHtml]);

  useEffect(() => {
    if (!open) return;
    setKind("scope");
    setTitle("");
    setPlatform("web");
    setScopeKind("screen");
    setParentScreenId(screens[0]?.id || "");
    // 只在打开时重置，避免填写过程中被原型刷新冲掉
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="share-dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="share-dialog panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-page-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="add-page-title">新增影响范围</h2>
          <button type="button" className="share-dialog-close" aria-label="关闭" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="share-dialog-body">
          <label className="scope-binding-field"><span>内容类型</span><select aria-label="内容类型" value={kind} disabled={busy} onChange={event=>{const value=event.target.value as StudioAddPageKind;setKind(value);setTitle(value==='scope'?'':PAGE_TYPES.find(item=>item.id===value)?.label||'');}}>{PAGE_TYPES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
          <label className="scope-binding-field">
            <span>名称</span>
            <input
              type="text"
              value={title}
              disabled={busy}
              autoFocus
              placeholder={kind === "scope" ? "例如：费用明细列表" : undefined}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          {kind === "scope" ? (
            <>
              <label className="scope-binding-field">
                <span>端口</span>
                <select
                  className="add-page-select"
                  value={platform}
                  disabled={busy}
                  onChange={(event) => setPlatform(event.target.value === "mobile" ? "mobile" : "web")}
                >
                  <option value="web">Web端</option>
                  <option value="mobile">移动端</option>
                </select>
              </label>
              <label className="scope-binding-field">
                <span>交互类型</span>
                <select
                  className="add-page-select"
                  value={scopeKind}
                  disabled={busy}
                  onChange={(event) => setScopeKind(event.target.value === "modal" ? "modal" : "screen")}
                >
                  <option value="screen">整页</option>
                  <option value="modal">弹窗</option>
                </select>
              </label>
              {scopeKind === "modal" ? (
                <label className="scope-binding-field">
                  <span>宿主页</span>
                  <select
                    className="add-page-select"
                    value={parentScreenId}
                    disabled={busy || !screens.length}
                    onChange={(event) => setParentScreenId(event.target.value)}
                  >
                    {!screens.length ? (
                      <option value="">（暂无整页，可先建整页）</option>
                    ) : (
                      screens.map((item) => (
                        <option key={item.id} value={item.id}>{item.title || item.id}</option>
                      ))
                    )}
                  </select>
                </label>
              ) : null}
            </>
          ) : null}
        </div>
        <div className="toolbar share-dialog-actions is-end">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>取消</button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !title.trim() || (kind === "scope" && scopeKind === "modal" && screens.length > 0 && !parentScreenId)}
            onClick={() => {
              if (kind === "scope") {
                void onCreateScope({
                  title: title.trim(),
                  kind: scopeKind,
                  platform,
                  parentScreenId: scopeKind === "modal" ? parentScreenId || undefined : undefined,
                });
                return;
              }
              onCreate({ kind, title: title.trim() });
            }}
          >
            {busy ? "保存中…" : "创建"}
          </button>
        </div>
      </div>
    </div>
  );
}
