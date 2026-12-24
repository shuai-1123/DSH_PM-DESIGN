import { useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Portal keeps labels above prototype frames and clipped toolbars, including disabled actions. */
export function StudioActionTooltip({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const show = () => {
    const rect = anchor.current?.getBoundingClientRect();
    if (rect) setPosition({ left: Math.max(90, Math.min(window.innerWidth - 90, rect.x + rect.width / 2)), top: rect.bottom + 8 });
  };
  return <span ref={anchor} className="studio-action-tooltip-anchor" onMouseEnter={show} onMouseLeave={() => setPosition(null)} onFocus={show} onBlur={() => setPosition(null)} onClick={() => setPosition(null)} onKeyDown={event => { if (event.key === "Escape") setPosition(null); }} aria-describedby={position ? id : undefined}>
    {children}
    {position && createPortal(<span id={id} role="tooltip" className="studio-action-tooltip" style={position}>{label}</span>, document.body)}
  </span>;
}
