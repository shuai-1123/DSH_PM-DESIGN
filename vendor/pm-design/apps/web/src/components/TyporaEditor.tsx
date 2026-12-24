import {createEditorMarkdownReader,skipUnusedEditorOutline} from '../editorPerformance';
import {captureEditorSelection,editorVisibleMarkdown} from "../editorSelection";
import {repairListWrappedTables} from '../../../shared/markdownTables';
import { decorateEditorCallouts } from "../notionCallouts";
import "../notionCallouts.css";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import Vditor from "vditor";
import { clipboardTableHtml } from "../clipboardTables";
import { tableWhitespaceAround } from "./tableWhitespace";
import { collectClipboardImageFiles } from "../clipboardImages";
import { checkpointTableEdit, removeTableWithLayout, wireTableResize } from "./tableResize";
import "vditor/dist/index.css";
import { uploadAttachmentFiles } from "./ChatContextBar";
import { isScopeIdMarkerText } from "../scopeIdMarker";
import {
  HoverOutlineRail,
  parseHeadings,
  scrollToHeadingIn,
  useHeadingOutline,
} from "./HoverOutlineRail";
import { FlowchartEditorDialog } from "../flowchart/FlowchartEditorDialog";
import {
  createDefaultFlowDoc,
  parseFlowDoc,
  serializeFlowDoc,
  toPmFlowFence,
} from "../flowchart/model";
import { MindmapEditorDialog } from "../mindmap/MindmapEditorDialog";
import { renderEditorMindmaps } from "../mindmap/editorPreview";
import { parseMindmapDoc, replacePmMindmapBlockMatching } from "../mindmap/model";
import {
  authifyDomImages,
  restoreEditorImageSrcBeforeExport,
  rewriteBlobUrlsInMarkdown,
} from "../authImages";

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Native edits arrive before Vditor exports Markdown; invalidate save receipts immediately. */
  onDirty?: () => void;
  placeholder?: string;
  minHeight?: number;
  /** 铺满父容器高度（对话右侧 / 原型页编辑 PRD） */
  fillHeight?: boolean;
  disabled?: boolean;
  className?: string;
  /** 是否显示顶部富文本快捷栏，默认开启 */
  showToolbar?: boolean;
  /** 右侧悬浮目录：鼠标移到右缘展开，点击标题跳转 */
  hoverOutline?: boolean;
  /**
   * 有项目 id 时：工具栏可上传图片，粘贴/拖入也会上传到项目附件，
   * 写入 `![](/api/projects/.../attachments/.../file)`，预览与分享可加载。
   */
  projectId?: string;
  uploadImages?: (files: File[]) => Promise<Array<{ url: string; filename: string }>>;
  importImageUrls?: (urls: string[]) => Promise<string[]>;
  onUploadError?: (message: string) => void;
};

/** 供外部（如知识库引用）在光标处插入 Markdown */
export type TyporaEditorHandle = {
  /** 打开弹窗前调用：记下当前光标在 Markdown 中的偏移 */
  rememberCaret: () => void;
  /** 最近一次记住的偏移（可能为 null） */
  getCaretOffset: () => number | null;
  /** 读取当前 Markdown */
  getMarkdown: () => string;
  /**
   * 滚动并定位到与 title 匹配的标题（用于从影响范围进入编辑全文）。
   * 返回是否找到并尝试跳转；编辑器未就绪时可稍后重试。
   */
  jumpToHeadingTitle: (title: string) => boolean;
};

/** 本地静态资源：apps/web/public/vditor（由 scripts/sync-vditor.mjs 同步） */
const VDITOR_CDN = "/vditor";


/**
 * 工具栏：含表格。
 * tipPosition 必须用 "s"（朝下）：父级有 overflow:hidden，朝上的提示会被裁掉看不见。
 * 编辑器用 wysiwyg，才能正确渲染表格。
 */
type ToolbarItem =
  | string
  | { name: string; tipPosition: "s" }
  | {
      name: string;
      tip: string;
      tipPosition: "s";
      className?: string;
      icon: string;
      click: () => void;
    };

const FLOW_TOOLBAR_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="8" y="2" width="8" height="5" rx="2"/><rect x="7" y="10" width="10" height="5" rx="1"/><path d="M12 7v3M12 15v3"/><path d="M8 20h8" stroke-linecap="round"/></svg>`;

function buildTyporaToolbar(
  onInsertFlow: () => void,
  opts?: { withUpload?: boolean },
): ToolbarItem[] {
  const media: ToolbarItem[] = [
    { name: "link", tipPosition: "s" },
    ...(opts?.withUpload ? [{ name: "upload", tipPosition: "s" as const }] : []),
    { name: "table", tipPosition: "s" },
    {
      name: "pm-flow",
      tip: "插入流程图",
      tipPosition: "s",
      className: "vditor-menu__pm-flow",
      icon: FLOW_TOOLBAR_ICON,
      click: onInsertFlow,
    },
  ];
  return [
    { name: "headings", tipPosition: "s" },
    { name: "bold", tipPosition: "s" },
    { name: "italic", tipPosition: "s" },
    { name: "strike", tipPosition: "s" },
    "|",
    { name: "list", tipPosition: "s" },
    { name: "ordered-list", tipPosition: "s" },
    { name: "check", tipPosition: "s" },
    "|",
    { name: "quote", tipPosition: "s" },
    { name: "line", tipPosition: "s" },
    { name: "code", tipPosition: "s" },
    { name: "inline-code", tipPosition: "s" },
    "|",
    ...media,
    "|",
    { name: "undo", tipPosition: "s" },
    { name: "redo", tipPosition: "s" },
    "|",
    { name: "outline", tipPosition: "s" },
    { name: "fullscreen", tipPosition: "s" },
  ];
}

/** 编辑器里给附件图补登录态（blob），否则 img 401 只显示 image.png */
function cleanEditorHasMindmap(host:HTMLElement,markdown:string){return markdown.includes("```pm-mindmap")||Boolean(host.querySelector(".pm-editor-mindmap-preview"));}

function authifyEditorImages(root: HTMLElement | null) {
  void authifyDomImages(root);
}

/**
 * scope-id 是系统绑定元数据，不是 PRD 正文。保留在 Vditor 内部 Markdown，
 * 只把对应的独立 DOM 块隐藏，避免用户误删或改写后破坏联动。
 */
function concealEditorScopeIdMarkers(root: HTMLElement | null) {
  if (!root) return;
  const selector='[data-type="html-block"], [data-block], p';
  const candidates = [...(root.matches(selector)?[root]:[]),...root.querySelectorAll<HTMLElement>(selector)];
  for (const element of candidates) {
    const marker = isScopeIdMarkerText(element.textContent || "");
    if(element.classList.contains("pm-hidden-scope-id-marker")!==marker)element.classList.toggle("pm-hidden-scope-id-marker", marker);
    if (marker) {
      if(element.getAttribute("aria-hidden")!=="true")element.setAttribute("aria-hidden", "true");
      if(element.getAttribute("data-pm-system-meta")!=="scope-id")element.setAttribute("data-pm-system-meta", "scope-id");
    } else if (element.getAttribute("data-pm-system-meta") === "scope-id") {
      element.removeAttribute("aria-hidden");
      element.removeAttribute("data-pm-system-meta");
    }
  }
}

function readEditorMarkdown(editor: Vditor, host: HTMLElement | null): string {
  restoreEditorImageSrcBeforeExport(host);
  return cleanEditorMarkdown(editor.getValue() || "");
}

/** Vditor input already includes the exported Markdown; do not export the DOM twice. */
function cleanEditorMarkdown(markdown: string): string {
  let md = markdown;
  // Vditor 有时仍从内部状态吐出 blob:，再按映射/DOM 纠正
  md = rewriteBlobUrlsInMarkdown(md);
  md = sanitizeMdImageUrls(md);
  // 无法映射的 blob 刷新后必挂，不能写进文档
  if (/blob:/i.test(md)) {
    console.warn(
      "[TyporaEditor] 检测到无法持久化的 blob 图片，已从 Markdown 中移除；请重新上传/粘贴图片",
    );
    md = md
      .replace(/!\[[^\]]*\]\(blob:[^)]+\)/gi, "")
      .replace(/<img\b[^>]*\bsrc=["']blob:[^"']+["'][^>]*>/gi, "");
  }
  return md;
}

function attachmentMarkdownUrl(projectId: string, attachmentId: string) {
  return `/api/projects/${projectId}/attachments/${attachmentId}/file`;
}

/** 防止编辑器 DOM 上的 ?token= / 云端绝对地址 / 失效 blob 写回 Markdown */
function sanitizeMdImageUrls(md: string): string {
  return md
    .replace(
      /https?:\/\/[^\s)"']+(\/api\/projects\/[^\s)"']+\/attachments\/[^\s)"']+\/file)(?:\?[^\s)"']*)?/gi,
      "$1",
    )
    .replace(
      /(\/api\/projects\/[^\s)"']+\/attachments\/[^\s)"']+\/file)\?[^\s)"']*/gi,
      "$1",
    );
}

function escapeAttr(s: string) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** 上传失败或不支持时：和旧行为一样，粘贴成 data URL，保证光标处能出图 */
function insertImagesAsDataUrls(files: File[]): Promise<null> {
  return new Promise((resolve) => {
    const images = files.filter(
      (f) =>
        /^image\//i.test(f.type || "") ||
        /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f.name),
    );
    if (!images.length) {
      resolve(null);
      return;
    }
    let left = images.length;
    let html = "";
    for (const file of images) {
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result || "");
        if (src) {
          html += `<img alt="${escapeAttr(file.name || "image")}" src="${src}">`;
        }
        left -= 1;
        if (left <= 0) {
          if (html) document.execCommand("insertHTML", false, html);
          resolve(null);
        }
      };
      reader.onerror = () => {
        left -= 1;
        if (left <= 0) {
          if (html) document.execCommand("insertHTML", false, html);
          resolve(null);
        }
      };
      reader.readAsDataURL(file);
    }
  });
}

type TableAction =
  | "clearWhitespaceBefore"
  | "insertRowAbove"
  | "insertRowBelow"
  | "insertColLeft"
  | "insertColRight"
  | "deleteRow"
  | "deleteCol"
  | "deleteTable"
  | "copyTable"
  | "cutTable"
  | "alignLeft"
  | "alignCenter"
  | "alignRight";

type TableAlign = "left" | "center" | "right";

function normalizeTableAlign(raw: string | null | undefined): TableAlign {
  const a = String(raw || "")
    .trim()
    .toLowerCase();
  if (a === "center" || a === "middle") return "center";
  if (a === "right") return "right";
  return "left";
}

function cellAlign(cell: HTMLTableCellElement): TableAlign {
  return normalizeTableAlign(
    cell.getAttribute("align") || cell.style.textAlign || "",
  );
}

function setCellAlign(cell: HTMLTableCellElement, align: TableAlign) {
  cell.setAttribute("align", align);
  cell.style.textAlign = align;
}

function setColumnAlign(
  table: HTMLTableElement,
  colIndex: number,
  align: TableAlign,
) {
  for (let i = 0; i < table.rows.length; i++) {
    const cell = table.rows[i].cells[colIndex];
    if (cell) setCellAlign(cell, align);
  }
}

function alignToMarkdownSep(align: TableAlign): string {
  if (align === "center") return ":---:";
  if (align === "right") return "---:";
  return ":---";
}

function markdownSepToAlign(sep: string): TableAlign {
  const t = String(sep || "").trim();
  if (/^:-+:$/.test(t)) return "center";
  if (/^-+:$/.test(t)) return "right";
  if (/^:-+$/.test(t)) return "left";
  return "left";
}

function toolbarWithoutOutline(items: ToolbarItem[]): ToolbarItem[] {
  return items.filter((item) =>
    typeof item === "string" ? item !== "outline" : item.name !== "outline",
  );
}

function cellFromNode(
  node: Node | null,
  root: HTMLElement,
): HTMLTableCellElement | null {
  let cur: Node | null = node;
  while (cur && cur !== root) {
    if (cur instanceof HTMLTableCellElement) return cur;
    cur = cur.parentNode;
  }
  return null;
}

/** 从当前选区推断所在单元格（兼容空单元格、点到 table/tr 上） */
function findTableCellFromSelection(
  root: HTMLElement,
): HTMLTableCellElement | null {
  const sel = window.getSelection();
  if (!sel) return null;

  const tryNode = (node: Node | null) => {
    if (!node) return null;
    const cell = cellFromNode(node, root);
    if (cell && root.contains(cell)) return cell;
    const el = node instanceof Element ? node : node.parentElement;
    const table = el?.closest?.("table");
    if (table && root.contains(table)) {
      return table.querySelector("td, th") as HTMLTableCellElement | null;
    }
    return null;
  };

  if (sel.rangeCount > 0) {
    const range = sel.getRangeAt(0);
    const hit =
      tryNode(range.startContainer) ||
      tryNode(range.endContainer) ||
      tryNode(range.commonAncestorContainer);
    if (hit) return hit;
  }
  return tryNode(sel.anchorNode) || tryNode(sel.focusNode);
}

function findTableFromEventTarget(
  target: EventTarget | null,
  root: HTMLElement,
): { cell: HTMLTableCellElement | null; table: HTMLTableElement | null } {
  // click/pointer 目标有时是文本节点，需回退到 parentElement
  const el =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;
  if (!el || !root.contains(el)) return { cell: null, table: null };
  const cell = el.closest("td, th") as HTMLTableCellElement | null;
  if (cell && root.contains(cell)) {
    return { cell, table: cell.closest("table") };
  }
  const table = el.closest("table");
  if (table instanceof HTMLTableElement && root.contains(table)) {
    return {
      cell: table.querySelector("td, th") as HTMLTableCellElement | null,
      table,
    };
  }
  return { cell: null, table: null };
}

/** 表格 HTML → GFM Markdown，便于粘贴到文档其它位置 */
function tableElementToMarkdown(table: HTMLTableElement): string {
  const rows = Array.from(table.rows);
  if (!rows.length) return "";
  const cellText = (cell: HTMLTableCellElement) => {
    const raw = String(cell.innerText || cell.textContent || "")
      .replace(/\u00a0/g, " ")
      .trim()
      .replace(/\|/g, "\\|")
      .replace(/\r?\n+/g, "<br>");
    return raw || " ";
  };
  const rowCells = (row: HTMLTableRowElement) =>
    Array.from(row.cells).map(cellText);
  const header = rowCells(rows[0]);
  const width = Math.max(1, header.length);
  const pad = (cells: string[]) => {
    const next = cells.slice(0, width);
    while (next.length < width) next.push(" ");
    return next;
  };
  const aligns: TableAlign[] = [];
  for (let c = 0; c < width; c++) {
    const sample =
      rows[0]?.cells[c] ||
      rows.find((r) => r.cells[c])?.cells[c] ||
      null;
    aligns.push(sample ? cellAlign(sample) : "left");
  }
  const lines = [
    `| ${pad(header).join(" | ")} |`,
    `| ${aligns.map(alignToMarkdownSep).join(" | ")} |`,
    ...rows.slice(1).map((row) => `| ${pad(rowCells(row)).join(" | ")} |`),
  ];
  return lines.join("\n");
}

async function writeTableClipboard(
  table: HTMLTableElement,
): Promise<{ ok: boolean; markdown: string }> {
  const markdown = tableElementToMarkdown(table);
  const plain = `${markdown}\n`;
  const html = table.outerHTML;
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([plain], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" }),
        }),
      ]);
      return { ok: true, markdown };
    }
  } catch {
    /* fall through */
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(plain);
      return { ok: true, markdown };
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = plain;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return { ok, markdown };
  } catch {
    return { ok: false, markdown };
  }
}

/** 识别剪贴板里的 GFM 表格文本 */
function extractGfmTableMarkdown(text: string): string | null {
  const lines = String(text || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length - 1; i++) {
    const a = lines[i].trim();
    const b = lines[i + 1].trim();
    if (
      /^\|.+\|$/.test(a) &&
      /^\|?\s*:?-{3,}.*\|/.test(b) &&
      b.includes("-")
    ) {
      start = i;
      break;
    }
  }
  if (start < 0) return null;
  const block: string[] = [];
  for (let i = start; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) break;
    if (!/^\|.*\|$/.test(line)) break;
    block.push(line);
  }
  return block.length >= 2 ? block.join("\n") : null;
}

function splitMarkdownTableRow(line: string): string[] {
  const raw = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return raw.split("|").map((c) => c.trim());
}

function markdownTableToHtml(md: string): string {
  const lines = md
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return "";
  const header = splitMarkdownTableRow(lines[0]);
  const sepAligns = splitMarkdownTableRow(lines[1]).map(markdownSepToAlign);
  while (sepAligns.length < header.length) sepAligns.push("left");
  const bodyLines = lines.slice(2);
  const esc = (s: string) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  // 单元格里原有的 <br> 转义后再还原成真正换行标签
  const cellHtml = (s: string) =>
    esc(s).replace(/&lt;br\s*\/?&gt;/gi, "<br>");
  const th = header
    .map((c, i) => {
      const align = sepAligns[i] || "left";
      return `<th align="${align}" style="text-align:${align}">${cellHtml(c)}</th>`;
    })
    .join("");
  const body = bodyLines
    .map((line) => {
      const cells = splitMarkdownTableRow(line);
      while (cells.length < header.length) cells.push("");
      return `<tr>${cells
        .slice(0, header.length)
        .map((c, i) => {
          const align = sepAligns[i] || "left";
          return `<td align="${align}" style="text-align:${align}">${cellHtml(c)}</td>`;
        })
        .join("")}</tr>`;
    })
    .join("");
  const emptyRow = `<tr>${header
    .map((_, i) => {
      const align = sepAligns[i] || "left";
      return `<td align="${align}" style="text-align:${align}"> </td>`;
    })
    .join("")}</tr>`;
  return `<table><thead><tr>${th}</tr></thead><tbody>${body || emptyRow}</tbody></table>`;
}

/** 粘贴纯文本 Markdown 表格时，转成真正的 HTML 表格插入 */
function wireMarkdownTablePaste(
  pre: HTMLElement,
  emitMarkdown: () => void,
  getVditor: () => Vditor | null,
) {
  const onPaste = (event: ClipboardEvent) => {
    const html = event.clipboardData?.getData("text/html") || "";
    const text = event.clipboardData?.getData("text/plain") || "";
    const tableMd = extractGfmTableMarkdown(text);
    const tableHtml = clipboardTableHtml(html, text) || (tableMd ? markdownTableToHtml(tableMd) : null);
    if (!tableHtml) return;
    const vd = getVditor();
    if (!vd) return;
    const markdown = vd.html2md(tableHtml);
    if (!markdown.trim()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    try {
      checkpointTableEdit(vd);
      vd.insertMD(markdown);
      emitMarkdown();
      checkpointTableEdit(vd);
    } catch {
      return;
    }
  };
  pre.addEventListener("paste", onPaste, true);
  return () => pre.removeEventListener("paste", onPaste, true);
}

/** 直接改表格 DOM */
function runTableAction(
  action: TableAction,
  cell: HTMLTableCellElement,
): HTMLTableCellElement | null {
  const table = cell.closest("table");
  const row = cell.parentElement;
  if (!table || !row) return null;

  const aligns = Array.from(row.children).map(
    (c) => (c as HTMLElement).getAttribute("align") || "left",
  );

  if (action === "insertRowAbove" || action === "insertRowBelow") {
    const before = action === "insertRowAbove";
    // 空行没有内容撑高，Vditor 会把它压成很窄的一条。沿用当前行的实际
    // 高度，让新增行先与相邻内容行保持一致，录入更多文字后仍可自然增高。
    const inheritedRowHeight = Math.max(
      44,
      Math.ceil(row.getBoundingClientRect().height || row.offsetHeight || 0),
    );
    const rowStyle = ` style="height:${inheritedRowHeight}px"`;
    const thHtml = aligns
      .map((a) => `<th align="${a}" style="text-align:${a}"> </th>`)
      .join("");
    const tdHtml = aligns
      .map((a) => `<td align="${a}" style="text-align:${a}"> </td>`)
      .join("");
    if (cell.tagName === "TH") {
      if (before) {
        row.insertAdjacentHTML("beforebegin", `<tr${rowStyle}>${thHtml}</tr>`);
      } else {
        const thead = row.parentElement;
        if (thead?.tagName === "THEAD") {
          let tbody = thead.nextElementSibling;
          if (!tbody || tbody.tagName !== "TBODY") {
            thead.insertAdjacentHTML(
              "afterend",
              `<tbody><tr${rowStyle}>${tdHtml}</tr></tbody>`,
            );
          } else {
            tbody.insertAdjacentHTML("afterbegin", `<tr${rowStyle}>${tdHtml}</tr>`);
          }
        } else {
          row.insertAdjacentHTML("afterend", `<tr${rowStyle}>${tdHtml}</tr>`);
        }
      }
    } else if (before) {
      row.insertAdjacentHTML("beforebegin", `<tr${rowStyle}>${tdHtml}</tr>`);
    } else {
      row.insertAdjacentHTML("afterend", `<tr${rowStyle}>${tdHtml}</tr>`);
    }
    return cell.isConnected ? cell : table.querySelector("td, th");
  }

  if (action === "insertColLeft" || action === "insertColRight") {
    const where = action === "insertColLeft" ? "beforebegin" : "afterend";
    const index = Array.from(row.children).indexOf(cell);
    if (index < 0) return cell;
    for (let i = 0; i < table.rows.length; i++) {
      const ref = table.rows[i].cells[index];
      if (!ref) continue;
      const tag = i === 0 ? "th" : "td";
      ref.insertAdjacentHTML(
        where,
        `<${tag} align="left" style="text-align:left"> </${tag}>`,
      );
    }
    return cell.isConnected ? cell : table.querySelector("td, th");
  }

  if (
    action === "alignLeft" ||
    action === "alignCenter" ||
    action === "alignRight"
  ) {
    const index = Array.from(row.children).indexOf(cell);
    if (index < 0) return cell;
    const align: TableAlign =
      action === "alignCenter"
        ? "center"
        : action === "alignRight"
          ? "right"
          : "left";
    setColumnAlign(table, index, align);
    return cell;
  }

  if (action === "deleteRow") {
    if (cell.tagName === "TH") return cell;
    const tbody = row.parentElement;
    if (!tbody) return cell;
    const focus =
      (row.previousElementSibling?.lastElementChild as HTMLTableCellElement) ||
      (tbody.previousElementSibling?.querySelector(
        "th:last-child, td:last-child",
      ) as HTMLTableCellElement | null);
    if (tbody.childElementCount === 1) tbody.remove();
    else row.remove();
    return focus?.isConnected ? focus : table.querySelector("td, th");
  }

  if (action === "deleteCol") {
    const index = Array.from(row.children).indexOf(cell);
    if (index < 0) return cell;
    if (row.childElementCount <= 1) {
      removeTableWithLayout(table);
      return null;
    }
    const focus =
      (cell.previousElementSibling as HTMLTableCellElement) ||
      (cell.nextElementSibling as HTMLTableCellElement);
    for (let i = 0; i < table.rows.length; i++) {
      table.rows[i].cells[index]?.remove();
    }
    return focus?.isConnected ? focus : table.querySelector("td, th");
  }

  if (action === "deleteTable") {
    removeTableWithLayout(table);
    return null;
  }

  return cell;
}

/**
 * 在顶部格式栏下方插入「表格工具条」（中文按钮，始终可见）。
 * 点进表格格子时显示，不依赖 Vditor 自带浮动条（常被裁切看不见）。
 * 支持复制/剪切整表到剪贴板，再到文档其它位置粘贴。
 */
function wireVisibleTableBar(
  host: HTMLElement,
  emitMarkdown: () => void,
  getVditor: () => Vditor | null,
) {
  // Vditor 会把 class="vditor" 加在 host 自己身上，不能用 querySelector(".vditor")
  const vditorRoot = (
    host.classList.contains("vditor")
      ? host
      : host.querySelector(".vditor")
  ) as HTMLElement | null;
  const toolbar = host.querySelector(".vditor-toolbar") as HTMLElement | null;
  const pre = host.querySelector(
    ".vditor-wysiwyg pre.vditor-reset",
  ) as HTMLElement | null;
  if (!vditorRoot || !pre) {
    console.warn("[TyporaEditor] 表格工具条未挂载：找不到编辑器根节点", {
      hasVditorClass: host.classList.contains("vditor"),
      hasToolbar: Boolean(toolbar),
      hasPre: Boolean(pre),
    });
    return () => {};
  }

  // 隐藏 Vditor 自带表格浮动条（常被裁切看不见）
  const styleEl = document.createElement("style");
  styleEl.setAttribute("data-typora-table-bar", "1");
  styleEl.textContent = `
    .typora-editor .vditor-wysiwyg > .vditor-panel.vditor-panel--none:has([data-type="deleteRow"]) {
      display: none !important;
    }
    .typora-editor .vditor-wysiwyg table th[align="left"],
    .typora-editor .vditor-wysiwyg table td[align="left"] { text-align: left !important; }
    .typora-editor .vditor-wysiwyg table th[align="center"],
    .typora-editor .vditor-wysiwyg table td[align="center"] { text-align: center !important; }
    .typora-editor .vditor-wysiwyg table th[align="right"],
    .typora-editor .vditor-wysiwyg table td[align="right"] { text-align: right !important; }
  `;
  host.appendChild(styleEl);

  const bar = document.createElement("div");
  bar.className = "typora-table-bar";
  bar.hidden = true;
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "表格编辑");
  bar.innerHTML = `
    <span class="typora-table-bar-label">表格</span>
    <button type="button" data-table-action="insertRowAbove">上方加行</button>
    <button type="button" data-table-action="insertRowBelow">下方加行</button>
    <button type="button" data-table-action="insertColLeft">左侧加列</button>
    <button type="button" data-table-action="insertColRight">右侧加列</button>
    <button type="button" data-table-action="deleteRow">删行</button>
    <button type="button" data-table-action="deleteCol">删列</button>
    <span class="typora-table-bar-sep" aria-hidden="true"></span>
    <button type="button" data-table-action="alignLeft" title="本列左对齐">左对齐</button>
    <button type="button" data-table-action="alignCenter" title="本列居中">居中</button>
    <button type="button" data-table-action="alignRight" title="本列右对齐">右对齐</button>
    <span class="typora-table-bar-sep" aria-hidden="true"></span>
    <button type="button" data-table-action="copyTable">复制整表</button>
    <button type="button" data-table-action="cutTable">剪切整表</button>
    <button type="button" data-table-action="clearWhitespaceBefore" title="删除表格前后的空段落和残留空白，可撤销">清除表格前后空白</button>
    <button type="button" data-table-action="deleteTable" class="is-danger">删整表</button>
    <span class="typora-table-bar-hint" hidden></span>
  `;
  const hint = bar.querySelector(
    ".typora-table-bar-hint",
  ) as HTMLElement | null;
  let hintTimer: number | null = null;
  const showHint = (text: string) => {
    if (!hint) return;
    hint.textContent = text;
    hint.hidden = !text;
    if (hintTimer != null) window.clearTimeout(hintTimer);
    if (!text) return;
    hintTimer = window.setTimeout(() => {
      hint.hidden = true;
      hint.textContent = "";
      hintTimer = null;
    }, 2400);
  };

  const syncAlignButtons = (cell: HTMLTableCellElement | null) => {
    const align = cell?.isConnected ? cellAlign(cell) : null;
    for (const btn of bar.querySelectorAll<HTMLButtonElement>(
      "button[data-table-action^='align']",
    )) {
      const action = btn.getAttribute("data-table-action");
      const active =
        (action === "alignLeft" && align === "left") ||
        (action === "alignCenter" && align === "center") ||
        (action === "alignRight" && align === "right");
      btn.classList.toggle("is-active", Boolean(active));
    }
  };

  if (toolbar) {
    toolbar.insertAdjacentElement("afterend", bar);
  } else {
    vditorRoot.insertAdjacentElement("afterbegin", bar);
  }

  let lastCell: HTMLTableCellElement | null = null;
  /** 刚点进表格后，短暂禁止 syncBar 误收起（选区尚未落到单元格时） */
  let suppressHideUntil = 0;

  const focusCell = (cell: HTMLTableCellElement | null) => {
    if (!cell?.isConnected) return;
    try {
      pre.focus();
      const range = document.createRange();
      range.selectNodeContents(cell);
      range.collapse(true);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      lastCell = cell;
    } catch {
      /* ignore */
    }
  };

  const showBar = (cell?: HTMLTableCellElement | null) => {
    if (cell?.isConnected) lastCell = cell;
    if (lastCell?.isConnected) {
      bar.hidden = false;
      syncAlignButtons(lastCell);
    }
  };

  const hideBar = () => {
    bar.hidden = true;
    lastCell = null;
    syncAlignButtons(null);
  };

  const syncBar = () => {
    const cell = findTableCellFromSelection(pre);
    const ae = document.activeElement;
    const focusInBar = Boolean(ae && bar.contains(ae));

    if (cell) {
      showBar(cell);
      return;
    }
    if (focusInBar && lastCell?.isConnected) {
      bar.hidden = false;
      return;
    }
    // 点击后选区尚未进入单元格：保留工具条，避免闪一下又消失
    if (Date.now() < suppressHideUntil && lastCell?.isConnected) {
      bar.hidden = false;
      return;
    }
    // 选区仍在某张表里（点到边框/空隙）
    const sel = window.getSelection();
    if (sel?.rangeCount) {
      const node = sel.getRangeAt(0).commonAncestorContainer;
      const el = node instanceof Element ? node : node.parentElement;
      const table = el?.closest?.("table");
      if (table && pre.contains(table)) {
        const prefer =
          lastCell && table.contains(lastCell)
            ? lastCell
            : (table.querySelector("td, th") as HTMLTableCellElement | null);
        showBar(prefer);
        return;
      }
    }

    // 只有明确不在表格里时才收起
    if (ae && (ae === pre || pre.contains(ae))) {
      hideBar();
      return;
    }
    if (!ae || !host.contains(ae)) {
      bar.hidden = true;
    }
  };

  let syncRaf = 0;
  const scheduleSyncBar = () => {
    if (syncRaf) cancelAnimationFrame(syncRaf);
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
      syncBar();
    });
  };

  const onPrePointerDown = (event: Event) => {
    const { cell, table } = findTableFromEventTarget(event.target, pre);
    if (cell) {
      suppressHideUntil = Date.now() + 400;
      showBar(cell);
      return;
    }
    if (table) {
      const first = table.querySelector("td, th") as HTMLTableCellElement | null;
      suppressHideUntil = Date.now() + 400;
      showBar(first);
    }
  };

  const onPreClick = (event: MouseEvent) => {
    const { cell, table } = findTableFromEventTarget(event.target, pre);
    if (cell) {
      suppressHideUntil = Date.now() + 400;
      showBar(cell);
      return;
    }
    if (table) {
      const first = table.querySelector("td, th") as HTMLTableCellElement | null;
      suppressHideUntil = Date.now() + 400;
      showBar(first);
      return;
    }
    scheduleSyncBar();
  };

  const onBarMouseDown = (event: MouseEvent) => {
    const btn = (event.target as HTMLElement)?.closest("button");
    if (!btn || !bar.contains(btn)) return;
    event.preventDefault();
    focusCell(lastCell);
  };

  const onBarClick = (event: MouseEvent) => {
    if (pre.getAttribute("contenteditable") === "false") return;
    const btn = (event.target as HTMLElement)?.closest(
      "button[data-table-action]",
    ) as HTMLElement | null;
    if (!btn || !bar.contains(btn)) return;
    const action = btn.getAttribute("data-table-action") as TableAction | null;
    if (!action || !lastCell?.isConnected) return;

    event.preventDefault();
    event.stopPropagation();
    suppressHideUntil = Date.now() + 400;

    const table = lastCell.closest("table");
    if (action === "clearWhitespaceBefore" && table) {
      const blanks = tableWhitespaceAround(table, pre);
      if (!blanks.length) {
        showHint("表格前后没有可清除的空段落");
        return;
      }
      const editor = getVditor();
      if (editor) checkpointTableEdit(editor);
      blanks.forEach(node => node.parentNode?.removeChild(node));
      focusCell(lastCell);
      emitMarkdown();
      if (editor) checkpointTableEdit(editor);
      scheduleSyncBar();
      showHint("已清除表格前后空白，可用 ⌘Z / Ctrl+Z 撤销");
      return;
    }
    if (
      (action === "copyTable" || action === "cutTable") &&
      table instanceof HTMLTableElement
    ) {
      void (async () => {
        const { ok } = await writeTableClipboard(table);
        if (!ok) {
          showHint("复制失败，请检查浏览器剪贴板权限");
          return;
        }
        if (action === "cutTable") {
          if (pre.getAttribute("contenteditable") === "false" || !table.isConnected) return;
          const editor = getVditor();
          if (editor) checkpointTableEdit(editor);
          const anchor =
            (table.previousSibling as Node | null) ||
            (table.nextSibling as Node | null) ||
            table.parentNode;
          removeTableWithLayout(table);
          hideBar();
          try {
            if (anchor && pre.contains(anchor)) {
              const range = document.createRange();
              if (anchor.nodeType === Node.TEXT_NODE) {
                range.setStart(anchor, 0);
              } else {
                range.setStartAfter(anchor);
              }
              range.collapse(true);
              const sel = window.getSelection();
              sel?.removeAllRanges();
              sel?.addRange(range);
            } else {
              pre.focus();
            }
          } catch {
            pre.focus();
          }
          const vd = getVditor();
          if (vd) {
            try {
              emitMarkdown();
              checkpointTableEdit(vd);
            } catch {
              /* ignore */
            }
          }
          showHint("已剪切，到目标位置粘贴（⌘V / Ctrl+V）");
          return;
        }
        showHint("已复制整表，可粘贴到其它位置");
      })();
      return;
    }

    const editor = getVditor();
    if (editor) checkpointTableEdit(editor);
    const next = runTableAction(action, lastCell);
    focusCell(next);
    if (!next) hideBar();
    else syncAlignButtons(next);

    const vd = getVditor();
    if (!vd) return;
    try {
      emitMarkdown();
      checkpointTableEdit(vd);
    } catch {
      /* ignore */
    }
    scheduleSyncBar();
  };

  const onDocSelectionOrFocus = () => {
    scheduleSyncBar();
  };

  // 插入表格后 Vditor 会改 DOM，用 MutationObserver 及时弹出工具条
  const mo = new MutationObserver(() => {
    requestAnimationFrame(() => {
      const cell = findTableCellFromSelection(pre);
      if (cell) {
        suppressHideUntil = Date.now() + 400;
        showBar(cell);
      }
    });
  });
  mo.observe(pre, { childList: true, subtree: true });

  // pointerdown 比 click 更早，减少被 selectionchange 抢先收起
  pre.addEventListener("pointerdown", onPrePointerDown, true);
  pre.addEventListener("click", onPreClick);
  pre.addEventListener("keyup", onDocSelectionOrFocus);
  pre.addEventListener("mouseup", onDocSelectionOrFocus);
  pre.addEventListener("focusin", onDocSelectionOrFocus);
  document.addEventListener("selectionchange", onDocSelectionOrFocus);
  bar.addEventListener("mousedown", onBarMouseDown);
  bar.addEventListener("click", onBarClick);
  const unwirePaste = wireMarkdownTablePaste(pre, emitMarkdown, getVditor);

  syncBar();

  return () => {
    mo.disconnect();
    if (syncRaf) cancelAnimationFrame(syncRaf);
    if (hintTimer != null) window.clearTimeout(hintTimer);
    unwirePaste();
    pre.removeEventListener("pointerdown", onPrePointerDown, true);
    pre.removeEventListener("click", onPreClick);
    pre.removeEventListener("keyup", onDocSelectionOrFocus);
    pre.removeEventListener("mouseup", onDocSelectionOrFocus);
    pre.removeEventListener("focusin", onDocSelectionOrFocus);
    document.removeEventListener("selectionchange", onDocSelectionOrFocus);
    bar.removeEventListener("mousedown", onBarMouseDown);
    bar.removeEventListener("click", onBarClick);
    bar.remove();
    styleEl.remove();
  };
}

async function writeEditorImageClipboard(image: HTMLImageElement) {
  const persistentSrc = image.getAttribute("data-pm-src") || image.getAttribute("src") || "";
  const alt = image.getAttribute("alt") || "图片";
  const markdown = `![${alt.replace(/]/g, "\\]")}](${persistentSrc})`;
  const clone = image.cloneNode(true) as HTMLImageElement;
  clone.setAttribute("src", persistentSrc);
  clone.removeAttribute("data-pm-authified");
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([markdown], { type: "text/plain" }),
          "text/html": new Blob([clone.outerHTML], { type: "text/html" }),
        }),
      ]);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    await navigator.clipboard.writeText(markdown);
    return true;
  } catch {
    return false;
  }
}

/** 点击图片后提供稳定的节点选中态及复制、剪切操作。 */
function wireImageClipboardBar(
  host: HTMLElement,
  emitMarkdown: () => void,
) {
  const toolbar = host.querySelector(".vditor-toolbar") as HTMLElement | null;
  const pre = host.querySelector(".vditor-wysiwyg pre.vditor-reset") as HTMLElement | null;
  if (!pre) return () => {};
  const bar = document.createElement("div");
  bar.className = "typora-table-bar typora-image-bar";
  bar.hidden = true;
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "图片编辑");
  bar.innerHTML = `<span class="typora-table-bar-label">图片</span>
    <button type="button" data-image-action="copy">复制图片</button>
    <button type="button" data-image-action="cut">剪切图片</button>
    <span class="typora-table-bar-hint" hidden></span>`;
  (toolbar || host).insertAdjacentElement(toolbar ? "afterend" : "afterbegin", bar);
  const hint = bar.querySelector(".typora-table-bar-hint") as HTMLElement | null;
  let selected: HTMLImageElement | null = null;
  const clear = () => {
    selected?.classList.remove("is-pm-image-selected");
    selected = null;
    bar.hidden = true;
  };
  const select = (image: HTMLImageElement) => {
    if (selected !== image) selected?.classList.remove("is-pm-image-selected");
    selected = image;
    image.classList.add("is-pm-image-selected");
    bar.hidden = false;
  };
  const onPointerDown = (event: Event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && pre.contains(target)) select(target);
    else clear();
  };
  const onBarMouseDown = (event: MouseEvent) => event.preventDefault();
  const onBarClick = (event: MouseEvent) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "button[data-image-action]",
    );
    if (!button || !selected?.isConnected) return;
    event.preventDefault();
    event.stopPropagation();
    const image = selected;
    void writeEditorImageClipboard(image).then((ok) => {
      if (!ok) {
        if (hint) { hint.hidden = false; hint.textContent = "复制失败，请检查剪贴板权限"; }
        return;
      }
      if (button.dataset.imageAction === "cut") {
        image.remove();
        clear();
        emitMarkdown();
      } else if (hint) {
        hint.hidden = false;
        hint.textContent = "已复制，可在文档中粘贴";
      }
    });
  };
  pre.addEventListener("pointerdown", onPointerDown, true);
  bar.addEventListener("mousedown", onBarMouseDown);
  bar.addEventListener("click", onBarClick);
  return () => {
    clear();
    pre.removeEventListener("pointerdown", onPointerDown, true);
    bar.removeEventListener("mousedown", onBarMouseDown);
    bar.removeEventListener("click", onBarClick);
    bar.remove();
  };
}

function applyFillHeight(host: HTMLElement) {
  const h = host.clientHeight;
  if (h <= 0) return;
  const root = host.querySelector(".vditor") as HTMLElement | null;
  if (!root) return;
  root.style.height = `${h}px`;
  root.style.minHeight = `${h}px`;
}

function findEditorHeadingRoot(host: HTMLElement): HTMLElement | null {
  return (
    (host.querySelector(
      ".vditor-wysiwyg pre.vditor-reset",
    ) as HTMLElement | null) ||
    (host.querySelector(".vditor-wysiwyg") as HTMLElement | null) ||
    (host.querySelector(".vditor-ir pre.vditor-reset") as HTMLElement | null) ||
    (host.querySelector(".vditor-ir") as HTMLElement | null)
  );
}

function scrollToEditorHeading(host: HTMLElement, headingIndex: number) {
  const root = findEditorHeadingRoot(host);
  if (!root) return;
  const direct = Array.from(root.children).filter((el): el is HTMLElement =>
    /^H[1-6]$/.test(el.tagName),
  );
  const target =
    direct[headingIndex] ||
    root.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")[headingIndex];
  if (!target) return;
  target.scrollIntoView({ block: "start", behavior: "smooth" });
  try {
    const range = document.createRange();
    range.selectNodeContents(target);
    range.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  } catch {
    /* ignore */
  }
}

/** 与影响范围标题做宽松匹配（去序号、符号、空白） */
function normalizeHeadingTitle(s: string): string {
  return String(s || "")
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function findHeadingIndexByTitle(md: string, title: string): number {
  const want = normalizeHeadingTitle(title);
  if (!want) return -1;
  const headings = parseHeadings(md || "");
  if (!headings.length) return -1;
  const exact = headings.find((h) => normalizeHeadingTitle(h.text) === want);
  if (exact) return exact.index;
  // 优先同级感更强的 ## / ###
  const fuzzy = headings.find((h) => {
    const t = normalizeHeadingTitle(h.text);
    return t.includes(want) || want.includes(t);
  });
  return fuzzy ? fuzzy.index : -1;
}

/** Typora 风格编辑：wysiwyg + 可见的表格工具条 */
export const TyporaEditor = forwardRef<TyporaEditorHandle, Props>(
  function TyporaEditor(
    {
      value: rawValue,
      onChange,
      onDirty,
      placeholder = "在此输入 Markdown…",
      minHeight = 360,
      fillHeight = false,
      disabled = false,
      className,
      showToolbar = true,
      hoverOutline = false,
      projectId,
      uploadImages,
      importImageUrls,
      onUploadError,
    },
    ref,
  ) {
  const value=useMemo(()=>repairListWrappedTables(rawValue||""),[rawValue]);
  const hostRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const vditorRef = useRef<Vditor | null>(null);
  const markdownReaderRef=useRef<{editor:Vditor;reader:ReturnType<typeof createEditorMarkdownReader>}|null>(null);
  const readCurrentMarkdown=(editor:Vditor)=>markdownReaderRef.current?.editor===editor?markdownReaderRef.current.reader.read():readEditorMarkdown(editor,hostRef.current);
  const onDirtyRef=useRef(onDirty);onDirtyRef.current=onDirty;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const uploadImagesRef = useRef(uploadImages);
  const importImageUrlsRef = useRef(importImageUrls);
  importImageUrlsRef.current = importImageUrls;
  uploadImagesRef.current = uploadImages;
  const onUploadErrorRef = useRef(onUploadError);
  onUploadErrorRef.current = onUploadError;
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;
  /** 避免 React value 回写冲掉工具栏刚插入的表格等操作 */
  const lastEmittedRef = useRef(value || "");
  /** 知识库等外部插入用的光标偏移（Markdown 字符下标） */
  const caretOffsetRef = useRef<number | null>(null);
  const [fallback, setFallback] = useState(false);
  const [editorReady,setEditorReady]=useState(false);
  const [flowDialogOpen, setFlowDialogOpen] = useState(false);
  const [flowDialogSource, setFlowDialogSource] = useState(() =>
    serializeFlowDoc(createDefaultFlowDoc()),
  );
  const [mindmapDialogSource, setMindmapDialogSource] = useState<string | null>(null);
  const openFlowDialogRef = useRef(() => {
    setFlowDialogSource(serializeFlowDoc(createDefaultFlowDoc()));
    setFlowDialogOpen(true);
  });
  openFlowDialogRef.current = () => {
    setFlowDialogSource(serializeFlowDoc(createDefaultFlowDoc()));
    setFlowDialogOpen(true);
  };
  const headings = useHeadingOutline(value || "", hoverOutline);

  useImperativeHandle(ref, () => ({
    rememberCaret: () => {
      if (fallback) {
        const ta = textareaRef.current;
        if (ta) {
          caretOffsetRef.current = ta.selectionStart ?? ta.value.length;
        }
        return;
      }
      const vd = vditorRef.current;
      if (!vd || !editorReady) {
        caretOffsetRef.current = (lastEmittedRef.current || value || "").length;
        return;
      }
      const before = vd.getValue() || lastEmittedRef.current || value || "";
      const marker = `⟦PMKB${Date.now().toString(36)}⟧`;
      try {
        vd.focus();
        vd.insertValue(marker);
        const withMarker = vd.getValue() || "";
        const idx = withMarker.indexOf(marker);
        caretOffsetRef.current = idx >= 0 ? idx : before.length;
        // 立刻还原正文，只保留偏移；避免弹窗打开后内容里残留标记
        vd.setValue(before);
        lastEmittedRef.current = before;
      } catch {
        caretOffsetRef.current = before.length;
        try {
          vd.setValue(before);
          lastEmittedRef.current = before;
        } catch {
          /* ignore */
        }
      }
    },
    getCaretOffset: () => caretOffsetRef.current,
    getMarkdown: () => {
      if (fallback) {
        return textareaRef.current
          ? textareaRef.current.value
          : lastEmittedRef.current || value || "";
      }
      if(!editorReady)return lastEmittedRef.current||value||"";
      try {
        const editor = vditorRef.current;
        return editor
          ? readCurrentMarkdown(editor)
          : lastEmittedRef.current || value || "";
      } catch {
        return lastEmittedRef.current || value || "";
      }
    },
    jumpToHeadingTitle: (title: string) => {
      if(!fallback&&!editorReady)return false;
      const md =
        (fallback
          ? textareaRef.current?.value
          : vditorRef.current?readCurrentMarkdown(vditorRef.current):undefined) ||
        lastEmittedRef.current ||
        value ||
        "";
      const index = findHeadingIndexByTitle(md, title);
      if (index < 0) return false;
      const host = hostRef.current;
      if (!host) return false;
      if (fallback) {
        const ta = textareaRef.current;
        if (!ta) return false;
        // 纯文本：滚到对应标题行
        const lines = md.split(/\r?\n/);
        let headingCount = -1;
        let lineStart = 0;
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/^#{1,6}\s+/.test(line.trim())) {
            // 与 parseHeadings 一致需跳过围栏：简化为只数非空标题行（fallback 少用）
            headingCount += 1;
            if (headingCount === index) {
              ta.focus();
              ta.setSelectionRange(lineStart, lineStart);
              const lineHeight = 20;
              ta.scrollTop = Math.max(0, i * lineHeight - 40);
              return true;
            }
          }
          lineStart += line.length + 1;
        }
        return false;
      }
      // 编辑器刚挂载时 DOM 标题可能尚未生成
      if (!findEditorHeadingRoot(host)) return false;
      scrollToEditorHeading(host, index);
      return true;
    },
  }));

  function insertFlowFence(rawJson: string) {
    // 标题作为正文块放在图前，保证首块就是流程图时也有可编辑的文字入口。
    const fence = `\n\n## 流程图\n\n${toPmFlowFence(parseFlowDoc(rawJson))}\n\n`;
    const vd = vditorRef.current as Vditor | null;
    try {
      if (vd && !fallback) {
        // 用 setValue 整段写入，避免 wysiwyg 的 insertValue 丢自定义 pm-flow 代码块
        const current = vd.getValue() || lastEmittedRef.current || value || "";
        const next = `${current.replace(/\s*$/, "")}${fence}`;
        vd.setValue(next);
        lastEmittedRef.current = next;
        onChangeRef.current(next);
        return;
      }
    } catch {
      /* fall through */
    }
    const next = `${(lastEmittedRef.current || value || "").replace(/\s*$/, "")}${fence}`;
    lastEmittedRef.current = next;
    onChangeRef.current(next);
  }

  useEffect(() => {
    if (!hostRef.current || fallback) return;
    let disposed = false;
    let disposeInstance:(()=>void)|undefined;
    setEditorReady(false);
    const initialize=()=>{
    if(disposed||!hostRef.current)return;
    const host = hostRef.current;
    const startHeight = fillHeight
      ? Math.max(host.clientHeight || minHeight, minHeight)
      : minHeight;

    try {
      lastEmittedRef.current = value || "";
      let tableBarCleanup: (() => void) | null = null;
      let imageBarCleanup: (() => void) | null = null;
      let tableResizeCleanup: (() => void) | null = null;
      let tableBarPre: HTMLElement | null = null;
      let tableBarGuardRaf = 0;
      let restoreOutline=()=>{};

      const openFlowDialog = () => openFlowDialogRef.current();
      const withUpload = Boolean(projectIdRef.current || uploadImagesRef.current);

      const toolbar = showToolbar
        ? hoverOutline
          ? toolbarWithoutOutline(
              buildTyporaToolbar(openFlowDialog, { withUpload }),
            )
          : buildTyporaToolbar(openFlowDialog, { withUpload })
        : [];

      const uploadOpts = withUpload
        ? {
            accept: "image/*",
            multiple: true,
            max: 8 * 1024 * 1024,
            handler: async (files: File[]) => {
              const pid = projectIdRef.current;
              const editor = vditorRef.current;
              if ((!pid && !uploadImagesRef.current) || !editor) {
                // 未就绪时仍允许本地粘贴，避免「完全贴不上」
                await insertImagesAsDataUrls(files);
                return null;
              }
              const imageFiles = files.filter(
                (f) =>
                  /^image\//i.test(f.type || "") ||
                  /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f.name),
              );
              if (!imageFiles.length) {
                await insertImagesAsDataUrls(files);
                return null;
              }
              const selection = window.getSelection();
              const insertionRange = selection?.rangeCount && host.contains(selection.anchorNode)
                ? selection.getRangeAt(0).cloneRange() : null;
              try {
                const uploaded = uploadImagesRef.current
                  ? await uploadImagesRef.current(imageFiles)
                  : (await uploadAttachmentFiles(pid!, imageFiles, [])).map(att => ({filename: att.filename, url: attachmentMarkdownUrl(pid!, att.id)}));
                if (disposed || vditorRef.current !== editor) return null;
                // 必须在光标处插入（旧行为）；不要 setValue 整篇，否则图会跑到文末
                let html = "";
                for (const att of uploaded) {
                  // 必须写可持久化的相对路径；不要写带 token 的绝对址或 blob
                  const path = att.url;
                  html += `<img alt="${escapeAttr(att.filename)}" src="${escapeAttr(path)}" data-pm-src="${escapeAttr(path)}">`;
                }
                if (html) {
                  if (insertionRange && host.contains(insertionRange.startContainer)) {
                    const selection = window.getSelection();
                    selection?.removeAllRanges();
                    selection?.addRange(insertionRange);
                  }
                  checkpointTableEdit(editor);
                  editor.insertMD(editor.html2md(html));
                  checkpointTableEdit(editor);
                  requestAnimationFrame(() => {
                    try {
                      const cleaned = readCurrentMarkdown(editor);
                      lastEmittedRef.current = cleaned;
                      onChangeRef.current(cleaned);
                      authifyEditorImages(host);
                      decorateEditorCallouts(host);
                    } catch (err) {
                      console.warn("[TyporaEditor] 粘贴图片同步失败", err);
                    }
                  });
                }
                return null;
              } catch (err) {
                if (uploadImagesRef.current) {
                  onUploadErrorRef.current?.(err instanceof Error ? err.message : "图片上传失败，请重试");
                  return "图片上传失败，请重试";
                }
                console.warn(
                  "[TyporaEditor] 图片上传失败，改用本地粘贴",
                  err,
                );
                await insertImagesAsDataUrls(imageFiles);
                requestAnimationFrame(() => {
                  try {
                    const cleaned = readCurrentMarkdown(editor);
                    lastEmittedRef.current = cleaned;
                    onChangeRef.current(cleaned);
                  } catch {
                    /* ignore */
                  }
                });
                return null;
              }
            },
          }
        : undefined;

      const vd = new Vditor(host, {
        height: startHeight,
        mode: "wysiwyg",
        lang: "zh_CN",
        placeholder,
        value: value || "",
        cache: { enable: false },
        toolbar,
        toolbarConfig: {
          hide: !showToolbar,
          pin: false,
        },
        counter: { enable: false },
        resize: { enable: !fillHeight },
        outline: { enable: false, position: "left" },
        // Vditor 3.11 calls this optional hook without checking it exists.
        customWysiwygToolbar:()=>{},
        cdn: VDITOR_CDN,
        ...(uploadOpts ? { upload: uploadOpts } : {}),
        input: (markdown: string) => {
          try {
            const cleaned = cleanEditorMarkdown(markdown);
            markdownReaderRef.current?.reader.accept(cleaned);
            lastEmittedRef.current = cleaned;
            onChangeRef.current(cleaned);
          } catch {
            /* ignore */
          }
          if(cleanEditorHasMindmap(host,lastEmittedRef.current))requestAnimationFrame(() => renderEditorMindmaps(host, lastEmittedRef.current, setMindmapDialogSource));
        },
        after: () => {
          if (disposed) return;
          vditorRef.current = vd;
          setEditorReady(true);
          restoreOutline=skipUnusedEditorOutline(vd);
          markdownReaderRef.current?.reader.dispose();
          markdownReaderRef.current={editor:vd,reader:createEditorMarkdownReader(()=>host.querySelector<HTMLElement>(".vditor-wysiwyg pre.vditor-reset"),()=>readEditorMarkdown(vd,host))};
          if (disabled) vd.disabled();
          if (fillHeight) applyFillHeight(host);
          authifyEditorImages(host);
          decorateEditorCallouts(host);
          concealEditorScopeIdMarkers(host);
          renderEditorMindmaps(host, lastEmittedRef.current, setMindmapDialogSource);

          const pendingDecorations=new Set<HTMLElement>();
          const mo = new MutationObserver(records => {
            if (disposed) return;
            const body=host.querySelector<HTMLElement>(".vditor-wysiwyg pre.vditor-reset");
            for(const record of records){
              const nodes=record.type==='childList'&&record.addedNodes.length?[...record.addedNodes]:[record.target];
              for(const node of nodes){
                const element=node instanceof HTMLElement?node:node.parentElement;
                if(!element||!body?.contains(element))continue;
                pendingDecorations.add(element.closest<HTMLElement>('blockquote, [data-type="html-block"], p')||element);
              }
            }
            // Vditor 的 setValue / 表格输入可能替换 wysiwyg pre 或清掉未知兄弟节点。
            // 这正是工具条“偶尔消失”的来源：旧监听仍绑在已脱离 DOM 的 pre 上。
            if(tableBarGuardRaf)return;
            tableBarGuardRaf = requestAnimationFrame(() => {
              tableBarGuardRaf = 0;
              if (disposed) return;
              for(const element of pendingDecorations){
                if(!element.isConnected)continue;
                authifyEditorImages(element);decorateEditorCallouts(element);concealEditorScopeIdMarkers(element);
              }
              pendingDecorations.clear();
              const currentPre = host.querySelector(
                ".vditor-wysiwyg pre.vditor-reset",
              ) as HTMLElement | null;
              const barConnected = Boolean(
                host.querySelector(".typora-table-bar"),
              );
              if (currentPre && (currentPre !== tableBarPre || !barConnected)) {
                mountTableBar();
              }
              if(cleanEditorHasMindmap(host,lastEmittedRef.current))renderEditorMindmaps(host, lastEmittedRef.current, setMindmapDialogSource);
            });
          });
          mo.observe(host, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["src"],
          });
          (host as HTMLElement & { __pmImgMo?: MutationObserver }).__pmImgMo =
            mo;

          // after 时 wysiwyg 的 pre 偶发尚未就绪，短时重试挂载表格工具条
          const emitForTableBar = () => {
            try {
              const cleaned = readCurrentMarkdown(vd);
              lastEmittedRef.current = cleaned;
              onChangeRef.current(cleaned);
              authifyEditorImages(host);
              decorateEditorCallouts(host);
            } catch {
              /* ignore */
            }
          };
          const mountTableBar = (attempt = 0) => {
            if (disposed) return;
            tableBarCleanup?.();
            imageBarCleanup?.();
            tableResizeCleanup?.();
            tableBarPre = null;
            const cleanup = wireVisibleTableBar(
              host,
              emitForTableBar,
              () => vditorRef.current,
            );
            // 未找到 pre 时返回空 cleanup；稍后重试
            const preReady = Boolean(
              host.querySelector(".vditor-wysiwyg pre.vditor-reset"),
            );
            if (!preReady && attempt < 8) {
              window.setTimeout(
                () => mountTableBar(attempt + 1),
                50 * (attempt + 1),
              );
              return;
            }
            tableBarCleanup = cleanup;
            imageBarCleanup = wireImageClipboardBar(host, emitForTableBar);
            tableResizeCleanup = wireTableResize(host, vd, emitForTableBar);
            tableBarPre = host.querySelector(
              ".vditor-wysiwyg pre.vditor-reset",
            ) as HTMLElement | null;
          };
          mountTableBar();
        },
      });
      const nativeEdit=()=>onDirtyRef.current?.();
      host.addEventListener('input',nativeEdit,true);
      host.addEventListener('compositionstart',nativeEdit,true);
      // upload.handler 可能在 after 前触发（极少），先挂上实例
      vditorRef.current = vd;
      // Browser image copies can include both HTML and a file. Prefer the file
      // so Vditor does not insert the original URL before running our uploader.
      const pasteImages = (event: ClipboardEvent) => {
        if (!uploadImagesRef.current || !uploadOpts) return;
        const html = event.clipboardData?.getData("text/html") || "";
        // Notion block copies may contain only HTML image URLs, with no file item.
        const imageDocument = html && importImageUrlsRef.current
          ? new DOMParser().parseFromString(html, "text/html") : null;
        const remoteImages = Array.from(imageDocument?.querySelectorAll<HTMLImageElement>('img[src]') || [])
          .filter(image => /^https:\/\//i.test(image.getAttribute('src') || ''));
        const clipboardFiles = collectClipboardImageFiles(event);
        if (remoteImages.length && !clipboardFiles.length && imageDocument) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const selection = window.getSelection();
          const range = selection?.rangeCount && host.contains(selection.anchorNode)
            ? selection.getRangeAt(0).cloneRange() : null;
          const urls = [...new Set(remoteImages.map(image => image.getAttribute('src')!))];
          void (async () => {
            try {
              if (!range) throw new Error('请先点击正文中的粘贴位置');
              if (urls.length > 20) throw new Error('一次最多粘贴 20 张图片');
              const uploaded = await importImageUrlsRef.current!(urls);
              if (disposed || vditorRef.current !== vd) return;
              if (!host.contains(range.startContainer)) throw new Error('粘贴位置已改变，请重新粘贴');
              if (uploaded.length !== urls.length) throw new Error('部分图片导入失败，请重试');
              remoteImages.forEach(image => {
                image.setAttribute('src', uploaded[urls.indexOf(image.getAttribute('src')!)]);
                image.removeAttribute('srcset');
              });
              const nextHtml = imageDocument.body.innerHTML;
              const markdown = vd.html2md(clipboardTableHtml(nextHtml, '') || nextHtml);
              const currentSelection = window.getSelection();
              currentSelection?.removeAllRanges();
              currentSelection?.addRange(range);
              checkpointTableEdit(vd);
              vd.insertMD(markdown);
              const cleaned = readCurrentMarkdown(vd);
              lastEmittedRef.current = cleaned;
              onChangeRef.current(cleaned);
              checkpointTableEdit(vd);
              authifyEditorImages(host);
            } catch (error) {
              if (!disposed) onUploadErrorRef.current?.(error instanceof Error ? error.message : '图片导入失败，请重试');
            }
          })();
          return;
        }
        if (clipboardTableHtml(html, "")) return;
        const files = clipboardFiles;
        if (!files.length) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        void uploadOpts.handler(files);
      };
      host.addEventListener("paste", pasteImages, true);

      let ro: ResizeObserver | null = null;
      if (fillHeight) {
        const target = wrapRef.current || host.parentElement || host;
        ro = new ResizeObserver(() => {
          if (!disposed) applyFillHeight(host);
        });
        ro.observe(target);
        requestAnimationFrame(() => applyFillHeight(host));
      }

      return () => {
        disposed = true;
        restoreOutline();
        if(markdownReaderRef.current?.editor===vd){markdownReaderRef.current.reader.dispose();markdownReaderRef.current=null;}
        host.removeEventListener('input',nativeEdit,true);
        host.removeEventListener('compositionstart',nativeEdit,true);
        host.removeEventListener("paste", pasteImages, true);
        tableBarCleanup?.();
        imageBarCleanup?.();
        tableResizeCleanup?.();
        if (tableBarGuardRaf) cancelAnimationFrame(tableBarGuardRaf);
        const mo = (host as HTMLElement & { __pmImgMo?: MutationObserver })
          .__pmImgMo;
        mo?.disconnect();
        ro?.disconnect();
        try {
          vd.destroy();
        } catch {
          /* ignore */
        }
        vditorRef.current = null;
      };
    } catch {
      setFallback(true);
      return undefined;
    }
    };
    // StrictMode mounts/cleans up effects twice. Do not start an async Vditor
    // constructor for a discarded effect: its late initialization can overwrite
    // the next instance sharing the same host.
    const initializeTimer=window.setTimeout(()=>{disposeInstance=initialize();},0);
    return ()=>{disposed=true;window.clearTimeout(initializeTimer);disposeInstance?.();};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallback, showToolbar, fillHeight, hoverOutline, projectId]);

  useEffect(() => {
    const vd = vditorRef.current;
    if (!vd || fallback || !editorReady) return;
    if ((value || "") === lastEmittedRef.current) return;
    try {
      const current = readCurrentMarkdown(vd);
      if (current !== (value || "")) {
        // Saving re-stamps hidden scope IDs. Replacing the whole Vditor DOM for
        // this metadata-only acknowledgement resets Enter/caret to the first title.
        if (editorVisibleMarkdown(current) === editorVisibleMarkdown(value || "")) {
          lastEmittedRef.current = value || "";
          return;
        }
        const restoreSelection = captureEditorSelection(hostRef.current ? findEditorHeadingRoot(hostRef.current) : null);
        vd.setValue(value || "");
        restoreSelection?.();
        lastEmittedRef.current = value || "";
        authifyEditorImages(hostRef.current);
        requestAnimationFrame(() =>
          concealEditorScopeIdMarkers(hostRef.current),
        );
      }
    } catch {
      setFallback(true);
    }
  }, [value, fallback,editorReady]);

  useEffect(() => {
    const vd = vditorRef.current;
    if (!vd || fallback || !editorReady) return;
    try {
      if (disabled) vd.disabled();
      else vd.enable();
    } catch {
      /* ignore */
    }
  }, [disabled, fallback,editorReady]);

  function jumpToHeading(index: number) {
    const host = hostRef.current;
    if (!host) return;
    if (fallback) {
      scrollToHeadingIn(host, index);
      return;
    }
    scrollToEditorHeading(host, index);
  }

  const rootClass = [
    "typora-editor",
    showToolbar ? "has-toolbar" : "",
    fillHeight ? "fill-height" : "",
    hoverOutline ? "has-hover-outline" : "",
    className || "",
  ]
    .filter(Boolean)
    .join(" ");

  const wrapClass = [
    fillHeight || hoverOutline ? "typora-editor-wrap" : "",
    fillHeight ? "fill-height" : "",
    hoverOutline ? "has-hover-outline" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const flowDialog = (
    <FlowchartEditorDialog
      open={flowDialogOpen}
      source={flowDialogSource}
      canEdit={!disabled}
      title="新建流程图"
      saveLabel="插入到文档"
      onClose={() => setFlowDialogOpen(false)}
      onSave={(nextSource) => {
        insertFlowFence(nextSource);
        setFlowDialogOpen(false);
      }}
    />
  );
  const mindmapDialog = (
    <MindmapEditorDialog
      open={Boolean(mindmapDialogSource)}
      source={mindmapDialogSource || ""}
      canEdit={!disabled}
      onClose={() => setMindmapDialogSource(null)}
      onSave={(nextSource) => {
        if (!mindmapDialogSource) return;
        const current = vditorRef.current?.getValue?.() || lastEmittedRef.current || value || "";
        const next = replacePmMindmapBlockMatching(current, mindmapDialogSource, parseMindmapDoc(nextSource));
        vditorRef.current?.setValue(next); lastEmittedRef.current = next; onChangeRef.current(next); setMindmapDialogSource(null);
        requestAnimationFrame(() => hostRef.current && renderEditorMindmaps(hostRef.current, next, setMindmapDialogSource));
      }}
    />
  );

  if (fallback) {
    return (
      <>
        <div ref={wrapRef} className={wrapClass || undefined}>
          {showToolbar && !disabled ? (
            <div className="typora-fallback-flow-bar">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => openFlowDialogRef.current()}
              >
                插入流程图
              </button>
            </div>
          ) : null}
          <textarea
            ref={textareaRef}
            className={
              className
                ? `typora-editor-fallback ${className}`
                : "typora-editor-fallback"
            }
            style={
              fillHeight
                ? { height: "100%", minHeight: 0, resize: "none" }
                : { minHeight }
            }
            value={value}
            onChange={(e) => {onDirtyRef.current?.();onChange(e.target.value);}}
            placeholder={placeholder}
            disabled={disabled}
            spellCheck={false}
          />
          {hoverOutline ? (
            <HoverOutlineRail headings={headings} onJump={jumpToHeading} />
          ) : null}
        </div>
        {flowDialog}{mindmapDialog}
      </>
    );
  }

  if (fillHeight || hoverOutline) {
    return (
      <>
        <div ref={wrapRef} className={wrapClass}>
          {!editorReady?<div className="meta" role="status">正在加载编辑器…</div>:null}
          <div className={rootClass} ref={hostRef} data-editor-ready={editorReady?"true":"false"} aria-busy={!editorReady} style={editorReady?undefined:{visibility:"hidden"}} />
          {hoverOutline ? (
            <HoverOutlineRail headings={headings} onJump={jumpToHeading} />
          ) : null}
        </div>
        {flowDialog}{mindmapDialog}
      </>
    );
  }

  return (
    <>
      <div className={rootClass} ref={hostRef} data-editor-ready={editorReady?"true":"false"} aria-busy={!editorReady} style={editorReady?undefined:{visibility:"hidden"}} />
      {flowDialog}{mindmapDialog}
    </>
  );
  },
);
