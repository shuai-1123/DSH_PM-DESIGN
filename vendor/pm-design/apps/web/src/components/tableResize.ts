import type Vditor from "vditor";
import { applyTableLayout, layoutFromMarker, setMarkdownTableLayout, type TableLayout } from "../tableLayout";

/** Isolate the Vditor 3.x internal undo adapter in one place. */
export function checkpointTableEdit(editor: Vditor) {
  type UndoEditor = { wysiwyg: { afterRenderTimeoutId: number }; undo: { addToUndoStack: (state: UndoEditor) => void } };
  const internal = (editor as unknown as { vditor: UndoEditor }).vditor;
  clearTimeout(internal.wysiwyg.afterRenderTimeoutId);
  internal.undo.addToUndoStack(internal);
}

export function removeTableWithLayout(table: HTMLTableElement) {
  const previous = table.previousElementSibling;
  if (layoutFromMarker(previous?.querySelector("code")?.textContent || previous?.textContent || "")) previous?.remove();
  table.remove();
}

/** UI lives outside contenteditable so handles never enter the saved Markdown. */
export function wireTableResize(host: HTMLElement, editor: Vditor, emit: () => void) {
  const pre = host.querySelector<HTMLElement>(".vditor-wysiwyg pre.vditor-reset");
  if (!pre) return () => {};
  const overlay = document.createElement("div");
  overlay.className = "pm-table-resize-overlay";
  host.appendChild(overlay);
  let active: HTMLTableElement | null = null;
  let frame = 0;
  let dragging: { table: HTMLTableElement; before: TableLayout | null; layout: TableLayout; initial: TableLayout; x: number; column: number } | null = null;
  let disposed = false;
  const tables = () => Array.from(pre.querySelectorAll<HTMLTableElement>("table")).filter(t => !t.closest('[data-type="html-block"], .vditor-wysiwyg__preview'));
  const editable = () => pre.getAttribute("contenteditable") !== "false";
  const layoutOf = (table: HTMLTableElement) => {
    const previous = table.previousElementSibling;
    const code = previous?.querySelector("code");
    return layoutFromMarker(code?.textContent || previous?.textContent || "");
  };
  const measure = (table: HTMLTableElement): TableLayout => ({
    width: Math.round(table.getBoundingClientRect().width),
    columns: Array.from(table.rows[0]?.cells || []).map(c => Math.max(40, Math.round(c.getBoundingClientRect().width))),
  });
  const scale = (layout: TableLayout, width: number): TableLayout => {
    const total = layout.columns.reduce((a, b) => a + b, 0);
    const nextWidth = Math.max(layout.columns.length * 40, 120, Math.min(10000, width));
    // Allocate remaining width proportionally after reserving each column's minimum.
    const extra = Math.max(0, total - layout.columns.length * 40);
    return { width: nextWidth, columns: layout.columns.map(c => Math.round(40 +
      (nextWidth - layout.columns.length * 40) * (extra ? (c - 40) / extra : 1 / layout.columns.length))) };
  };
  const checkpoint = () => {
    checkpointTableEdit(editor);
  };
  const commit = (table: HTMLTableElement, layout: TableLayout | null) => {
    if (!editable()) return;
    const index = tables().indexOf(table);
    const markdown = editor.getValue();
    const next = setMarkdownTableLayout(markdown, index, layout);
    if (next === markdown) return;
    const selected = window.getSelection()?.anchorNode;
    const cell = (selected instanceof Element ? selected : selected?.parentElement)?.closest("td,th") as HTMLTableCellElement | null;
    const rowIndex = cell && table.contains(cell) ? (cell.parentElement as HTMLTableRowElement).rowIndex : 0;
    const colIndex = cell && table.contains(cell) ? cell.cellIndex : 0;
    const scroller = pre.closest(".vditor-wysiwyg")!;
    const scrollTop = scroller.scrollTop;
    const scrollLeft = scroller.scrollLeft;
    applyTableLayout(table, layoutOf(table));
    checkpoint();
    editor.setValue(next);
    active = tables()[index] || null;
    restore();
    const target = active?.rows[rowIndex]?.cells[colIndex];
    if (target) {
      const range = document.createRange();
      range.selectNodeContents(target);
      range.collapse(false);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
    checkpoint();
    scroller.scrollTop = scrollTop;
    scroller.scrollLeft = scrollLeft;
    emit();
    schedule();
  };
  function restore() {
    pre!.querySelectorAll<HTMLElement>('[data-type="html-block"]').forEach(block => {
      const hidden = Boolean(layoutFromMarker(block.querySelector("code")?.textContent || block.textContent || ""));
      block.classList.toggle("pm-table-layout-meta", hidden);
    });
    tables().forEach(table => { if (dragging?.table !== table) applyTableLayout(table, layoutOf(table)); });
  }
  function draw() {
    frame = 0;
    if (disposed) return;
    restore();
    overlay.replaceChildren();
    if (!active?.isConnected || !editable()) return;
    // Keep nested Markdown intact; only top-level tables support resizing.
    const supported = active.parentElement === pre;
    if (!supported) return;
    const hostRect = host.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    const clip = pre!.parentElement!.getBoundingClientRect();
    const top = Math.max(rect.top, clip.top, hostRect.top);
    const bottom = Math.min(rect.bottom, clip.bottom, hostRect.bottom);
    if (bottom <= top) return;
    Array.from(active.rows[0]?.cells || []).forEach((cell, i, cells) => {
      const x = i === cells.length - 1 ? rect.right : cell.getBoundingClientRect().right;
      if (x < clip.left || x > clip.right) return;
      const handle = document.createElement("div");
      const whole = i === cells.length - 1;
      handle.className = `pm-table-resize-handle${whole ? " is-table-edge" : ""}`;
      handle.style.cssText = `left:${x - hostRect.left - 4}px;top:${top - hostRect.top}px;height:${bottom - top}px`;
      handle.title = whole ? "拖动调整整表宽度" : `拖动调整第 ${i + 1} 列宽度`;
      handle.onpointerdown = event => {
        if (!active || event.button !== 0 || !editable()) return;
        event.preventDefault(); event.stopPropagation();
        const initial = measure(active);
        dragging = { table: active, before: layoutOf(active), layout: initial, initial, x: event.clientX, column: whole ? -1 : i };
        host.classList.add("is-resizing-table");
      };
      overlay.appendChild(handle);
    });
  }
  function schedule() { if (!frame && !disposed) frame = requestAnimationFrame(draw); }
  const select = () => {
    const node = window.getSelection()?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    const table = element?.closest("table");
    if (table && tables().includes(table)) active = table;
    else if (!dragging) active = null;
    schedule();
  };
  const move = (event: PointerEvent) => {
    if (!dragging) return;
    if (!editable()) { finish(true); return; }
    event.preventDefault();
    const { initial, column, x } = dragging;
    const delta = event.clientX - x;
    if (column < 0) dragging.layout = scale(initial, Math.round(initial.width + delta));
    else {
      const columns = [...initial.columns];
      const shift = Math.max(40 - columns[column], Math.min(columns[column + 1] - 40, Math.round(delta)));
      columns[column] += shift;
      columns[column + 1] -= shift;
      dragging.layout = { width: initial.width, columns };
    }
    applyTableLayout(dragging.table, dragging.layout);
    schedule();
  };
  function finish(cancel: boolean) {
    if (!dragging) return;
    const current = dragging;
    dragging = null;
    host.classList.remove("is-resizing-table");
    applyTableLayout(current.table, current.before);
    if (!cancel && JSON.stringify(current.initial) !== JSON.stringify(current.layout)) commit(current.table, current.layout);
    schedule();
  }
  const up = () => finish(false);
  const cancel = () => finish(true);
  const key = (event: KeyboardEvent) => { if (event.key === "Escape" && dragging) { event.preventDefault(); event.stopPropagation(); cancel(); } };
  document.addEventListener("selectionchange", select);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener("keydown", key, true);
  host.addEventListener("scroll", schedule, true);
  const observer = new MutationObserver(schedule);
  observer.observe(pre, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["contenteditable"] });
  const resize = new ResizeObserver(schedule);
  resize.observe(host);
  schedule();
  return () => {
    disposed = true;
    cancel();
    cancelAnimationFrame(frame);
    observer.disconnect(); resize.disconnect();
    document.removeEventListener("selectionchange", select);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("blur", cancel);
    document.removeEventListener("keydown", key, true);
    host.removeEventListener("scroll", schedule, true);
    overlay.remove();
  };
}
