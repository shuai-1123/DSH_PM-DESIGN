import { useCallback, useEffect, useRef } from "react";

type Props = {
  /** 拖动时回调水平位移（px，向右为正） */
  onDrag: (deltaX: number) => void;
  /** 双击恢复默认 */
  onReset?: () => void;
  label?: string;
};

/**
 * 纵向分隔条：拖动调整左右栏宽度。
 */
export function PanelSplitHandle({
  onDrag,
  onReset,
  label = "拖动调整宽度",
}: Props) {
  const dragging = useRef(false);
  const lastX = useRef(0);
  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;

  const stop = useCallback(() => {
    if (!dragging.current) return;
    dragging.current = false;
    document.body.classList.remove("is-col-resizing");
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - lastX.current;
      lastX.current = e.clientX;
      if (dx !== 0) onDragRef.current(dx);
    };
    const onUp = () => stop();
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.classList.remove("is-col-resizing");
    };
  }, [stop]);

  return (
    <div
      className="panel-split-handle"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      title={`${label}（双击恢复默认）`}
      onMouseDown={(e) => {
        e.preventDefault();
        dragging.current = true;
        lastX.current = e.clientX;
        document.body.classList.add("is-col-resizing");
      }}
      onDoubleClick={() => onReset?.()}
    />
  );
}
