import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";

export type TableLayout = { width: number; columns: number[] };
type MdNode = {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: { hProperties?: Record<string, unknown> };
  position?: { start: { offset?: number }; end: { offset?: number } };
};
const parser = unified().use(remarkParse).use(remarkGfm);
const marker = /^<!-- pm-table-layout:(.*?) -->$/;

/** Only numeric, bounded layout data is accepted; never arbitrary CSS. */
export function parseTableLayout(value: string): TableLayout | null {
  try {
    const data = JSON.parse(value);
    if (!Number.isFinite(data.width) || data.width < 120 || data.width > 10000 ||
        !Array.isArray(data.columns) || !data.columns.length || data.columns.length > 200 ||
        !data.columns.every((n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 40 && n <= 10000)) return null;
    return { width: Math.round(data.width), columns: data.columns.map(Math.round) };
  } catch { return null; }
}

export function layoutFromMarker(value: string): TableLayout | null {
  const match = marker.exec(value.trim());
  return match ? parseTableLayout(match[1]) : null;
}

export function markdownTables(markdown: string) {
  const result: { start: number; end: number; markerStart?: number; layout: TableLayout | null; topLevel: boolean }[] = [];
  function walk(parent: MdNode) {
    parent.children?.forEach((node, i, siblings) => {
      if (node.type === "table") {
        const previous = siblings[i - 1];
        const layout = previous?.type === "html" ? layoutFromMarker(previous.value || "") : null;
        result.push({ start: node.position!.start.offset!, end: node.position!.end.offset!,
          markerStart: layout ? previous.position!.start.offset : undefined,
          layout, topLevel: parent.type === "root" });
      } else walk(node);
    });
  }
  walk(parser.parse(markdown) as MdNode);
  return result;
}

export function setMarkdownTableLayout(markdown: string, index: number, layout: TableLayout | null): string {
  const table = markdownTables(markdown)[index];
  // Nested list/quote indentation needs a separate block transformation.
  if (!table?.topLevel || (layout && !parseTableLayout(JSON.stringify(layout)))) return markdown;
  const prefix = layout ? `<!-- pm-table-layout:${JSON.stringify(layout)} -->\n\n` : "";
  return markdown.slice(0, table.markerStart ?? table.start) + prefix + markdown.slice(table.start);
}

/** Attach layout before rehype-raw drops HTML comments. */
export function remarkTableLayout() {
  return (tree: MdNode) => {
    function walk(parent: MdNode) {
      parent.children?.forEach((node, i, siblings) => {
        if (node.type === "table") {
          const previous = siblings[i - 1];
          const layout = previous?.type === "html" ? layoutFromMarker(previous.value || "") : null;
          if (layout) {
            const count = node.children?.[0]?.children?.length || layout.columns.length;
            if (layout.columns.length !== count) layout.columns = Array(count).fill(Math.max(40, Math.round(layout.width / count)));
            node.data = { ...node.data, hProperties: { ...node.data?.hProperties,
              "data-pm-table-layout": JSON.stringify(layout) } };
          }
        } else walk(node);
      });
    }
    walk(tree);
  };
}

export function applyTableLayout(table: HTMLTableElement, layout: TableLayout | null) {
  const columns = table.rows[0]?.cells;
  if (!columns) return;
  table.style.width = layout ? `${layout.width}px` : "";
  table.style.tableLayout = layout ? "fixed" : "";
  table.style.maxWidth = layout ? "none" : "";
  Array.from(columns).forEach((cell, i) => {
    cell.style.width = layout?.columns.length === columns.length ? `${100 * layout.columns[i] / layout.columns.reduce((a, b) => a + b, 0)}%` : "";
  });
}
