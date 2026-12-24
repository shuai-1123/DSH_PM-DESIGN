import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FlowchartCanvas,
} from "./FlowchartCanvas";
import {
  appendLane,
  disableSwimlanes,
  enableSwimlanes,
  type FlowDoc,
  getLaneOrient,
  hasLanes,
  parseFlowDoc,
  removeLane,
  serializeFlowDoc,
  setLaneOrient,
} from "./model";

type Props = {
  open: boolean;
  source: string;
  canEdit: boolean;
  title?: string;
  saveLabel?: string;
  /** 嵌在页面右侧时不使用弹窗遮罩 */
  embedded?: boolean;
  autoSave?: boolean;
  onChange?: (source: string) => void;
  onClose: () => void;
  onSave: (nextSource: string) => void;
};

export function FlowchartEditorDialog({
  open,
  source,
  canEdit,
  title,
  saveLabel,
  embedded = false,
  autoSave = true,
  onChange,
  onClose,
  onSave,
}: Props) {
  const [doc, setDoc] = useState<FlowDoc>(() => parseFlowDoc(source));
  const [selectedId, setSelectedId] = useState("");
  const [linking, setLinking] = useState(false);
  /** 打开时快照，用于脏检查；打开期间忽略外部 source 变更，避免编辑被重置 */
  const openSnapshotRef = useRef("");
  const linkingRef = useRef(false);
  linkingRef.current = linking;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const wasOpenRef = useRef(false);
  /** 嵌在页面里时，已写入的内容和最新内容，用来自动保存、避免重复写 */
  const savedSourceRef = useRef("");
  const latestSourceRef = useRef("");

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const next = parseFlowDoc(source);
      openSnapshotRef.current = serializeFlowDoc(next);
      savedSourceRef.current = openSnapshotRef.current;
      setDoc(next);
      setSelectedId(next.nodes[0]?.id || next.lanes?.[0]?.id || "");
      setLinking(false);
    }
    if (!open) {
      setLinking(false);
    }
    wasOpenRef.current = open;
  }, [open, source]);

  latestSourceRef.current = serializeFlowDoc(doc);

  useEffect(() => { if (open) onChange?.(serializeFlowDoc(doc)); }, [open,doc,onChange]);

  useEffect(() => {
    if (!autoSave || !embedded || !open || !canEdit) return;
    const next = latestSourceRef.current;
    if (!next || next === savedSourceRef.current) return;
    const timer = window.setTimeout(() => {
      if (next === savedSourceRef.current) return;
      savedSourceRef.current = next;
      onSaveRef.current(next);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autoSave, embedded, open, canEdit, doc]);

  useEffect(() => {
    if (!autoSave || !embedded) return;
    return () => {
      const next = latestSourceRef.current;
      if (!next || next === savedSourceRef.current) return;
      savedSourceRef.current = next;
      onSaveRef.current(next);
    };
  }, [autoSave, embedded]);

  const dirty = useMemo(() => {
    if (!open || !canEdit) return false;
    return serializeFlowDoc(doc) !== openSnapshotRef.current;
  }, [open, canEdit, doc]);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  const requestClose = useCallback(() => {
    if (
      dirtyRef.current &&
      !confirm("关闭后未保存的修改会丢失，确定关闭？")
    ) {
      return;
    }
    onCloseRef.current();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || embedded) return;
      // 连线/选类型中：画布已拦截 Esc
      if (linkingRef.current) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      ) {
        e.preventDefault();
        e.stopPropagation();
        t.blur();
        return;
      }
      // 有工具栏选中：先取消选中，再关弹窗
      if (selectedId) {
        e.preventDefault();
        e.stopPropagation();
        setSelectedId("");
        return;
      }
      e.preventDefault();
      requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, requestClose, selectedId, embedded]);

  useEffect(() => {
    if (!open || embedded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, embedded]);

  const swimlaneOn = hasLanes(doc);
  const laneOrient = getLaneOrient(doc);


  if (!open) return null;

  const selectedIsLane = Boolean(doc.lanes?.some((l) => l.id === selectedId));

  const laneControls = canEdit ? (
          <div className="pm-flow-toolbar">
            {swimlaneOn ? (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setDoc((d) => appendLane(d))}
                >
                  + 泳道
                </button>
                <span className="pm-flow-orient-toggle" role="group" aria-label="泳道方向">
                  <button
                    type="button"
                    className={`btn btn-ghost${laneOrient === "h" ? " is-active" : ""}`}
                    title="横向泳道：上下排列"
                    onClick={() => setDoc((d) => setLaneOrient(d, "h"))}
                  >
                    横向
                  </button>
                  <button
                    type="button"
                    className={`btn btn-ghost${laneOrient === "v" ? " is-active" : ""}`}
                    title="竖向泳道：左右排列"
                    onClick={() => setDoc((d) => setLaneOrient(d, "v"))}
                  >
                    竖向
                  </button>
                </span>
                {selectedIsLane ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      if (!selectedId) return;
                      setDoc((d) => removeLane(d, selectedId));
                      setSelectedId("");
                    }}
                  >
                    删除泳道
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    if (
                      !confirm(
                        "关闭泳道后，节点会挪到普通画布，确定？",
                      )
                    ) {
                      return;
                    }
                    setDoc((d) => disableSwimlanes(d));
                  }}
                >
                  关闭泳道
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setDoc((d) => enableSwimlanes(d))}
                >
                  启用泳道
                </button>
              </>
            )}
          </div>

  ) : null;

  const dialog = (
      <div
        className={`share-dialog panel pm-flow-dialog${embedded ? " is-embedded" : ""}`}
        role={embedded ? "region" : "dialog"}
        aria-modal={embedded ? undefined : true}
        aria-labelledby={embedded ? undefined : "pm-flow-dialog-title"}
        aria-label={embedded ? (title || "流程图画布") : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {embedded ? null : <div className="share-dialog-head">
          <h2 id="pm-flow-dialog-title">
            {title || (canEdit ? "编辑流程图" : "查看流程图")}
          </h2>
          {embedded ? null : (
            <button type="button" className="btn btn-ghost" onClick={requestClose}>
              关闭
            </button>
          )}
        </div>}

        <div className="pm-flow-dialog-canvas-wrap">
          <FlowchartCanvas
            doc={doc}
            readable={canEdit}
            rememberViewport={canEdit}
            paletteFooter={laneControls}
            editable={canEdit}
            preview={!canEdit}
            onDocChange={setDoc}
            onLinkingChange={setLinking}
            onClearSelection={() => {
              setSelectedId("");
            }}
            onNodeSelect={(id) => {
              setSelectedId(id);
            }}
          />
        </div>

        {embedded ? null : (
          <div className="toolbar share-dialog-actions">
            {canEdit ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onSave(serializeFlowDoc(doc))}
              >
                {saveLabel || "保存到文档"}
              </button>
            ) : null}
            <button type="button" className="btn btn-ghost" onClick={requestClose}>
              {canEdit ? "取消" : "关闭"}
            </button>
          </div>
        )}
      </div>
  );
  if (embedded) return <div className="pm-flow-embedded">{dialog}</div>;
  return createPortal(
    <div
      className="share-dialog-backdrop pm-flow-dialog-backdrop"
      role="presentation"
      onClick={requestClose}
    >
      {dialog}
    </div>,
    document.body,
  );
}
