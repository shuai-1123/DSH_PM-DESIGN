import { useMemo } from "react";
import { forEachNonFenceLine } from "../mdFences";

export type HeadingItem = {
  level: number;
  text: string;
  /** 在文档中标题的序号（用于 DOM 定位） */
  index: number;
};

export function parseHeadings(md: string): HeadingItem[] {
  const items: HeadingItem[] = [];
  let index = 0;
  forEachNonFenceLine(md, (raw) => {
    const line = raw.trim();
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) return;
    const text = m[2]
      .replace(/!\[[^\]]*]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
      .replace(/[*_`~]/g, "")
      .trim();
    if (!text) return;
    items.push({ level: m[1].length, text, index });
    index += 1;
  });
  return items;
}

export function useHeadingOutline(md: string, enabled: boolean) {
  return useMemo(
    () => (enabled ? parseHeadings(md || "") : []),
    [enabled, md],
  );
}

export function scrollToHeadingIn(container: HTMLElement | null, headingIndex: number) {
  if (!container) return;
  const headings = Array.from(
    container.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6"),
  );
  const target = headings[headingIndex];
  if (!target) return;
  const scroller =
    container.scrollHeight > container.clientHeight
      ? container
      : ((container.closest(".markdown-view-wrap") as HTMLElement | null) ??
        container);
  const top =
    target.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top +
    scroller.scrollTop -
    8;
  scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

type Props = {
  headings: HeadingItem[];
  onJump: (index: number) => void;
};

/** 右侧悬浮目录：默认只露「目录」热区，悬停展开（滚轮只滚目录，不带动正文） */
export function HoverOutlineRail({ headings, onJump }: Props) {
  return (
    <div className="editor-outline-rail" aria-label="文档目录">
      <div className="editor-outline-hotzone" title="目录">
        <span className="editor-outline-hotzone-label">目录</span>
      </div>
      <nav className="editor-outline-panel">
        <div className="editor-outline-panel-title">目录</div>
        {headings.length ? (
          <ul className="editor-outline-list">
            {headings.map((h) => (
              <li key={`${h.index}-${h.text}`} data-level={h.level}>
                <button
                  type="button"
                  className="editor-outline-item"
                  onClick={() => onJump(h.index)}
                  title={h.text}
                >
                  {h.text}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="editor-outline-empty">暂无标题</p>
        )}
      </nav>
    </div>
  );
}
