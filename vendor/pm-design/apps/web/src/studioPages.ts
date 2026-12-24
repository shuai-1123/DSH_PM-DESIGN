import { isPlaceholderDocContent } from "./docPlaceholder";
import {
  isFenceClose,
  matchFenceOpen,
  type FenceOpen,
} from "./mdFences";
import {
  parseFlowDoc,
  serializeFlowDoc,
  toPmFlowFence,
  type FlowDoc,
  type FlowNodeType,
} from "./flowchart/model";
import {
  parseMindmapDoc,
  serializeMindmapDoc,
  toReferencedMindmapFence,
} from "./mindmap/model";

/** 左图右 PRD 左侧「页面」里，除影响范围以外的三种页面 */
export type StudioPageKind = "background" | "flowchart" | "mindmap" | "board";

export type StudioPageBinding = {
  scopeId: string;
  title?: string | null;
  pageKind?: StudioPageKind | null;
  pageContent?: string | null;
  assetKey?: string | null;
  manual?: boolean;
  source?: "requirements" | "manual";
};

const KIND_SET = new Set<StudioPageKind>(["background", "flowchart", "mindmap", "board"]);

export function isStudioPageKind(value: unknown): value is StudioPageKind {
  return KIND_SET.has(value as StudioPageKind);
}

export function isStudioDocumentPage(
  binding: { pageKind?: string | null } | null | undefined,
): boolean {
  return isStudioPageKind(binding?.pageKind);
}

type FenceHit = {
  info: string;
  body: string;
  heading: string;
};

function listFences(markdown: string): FenceHit[] {
  const lines = String(markdown || "").split(/\r?\n/);
  const hits: FenceHit[] = [];
  let open: FenceOpen | null = null;
  let body: string[] = [];
  let heading = "";
  for (const line of lines) {
    if (!open) {
      const next = matchFenceOpen(line);
      if (next) {
        open = next;
        body = [];
        continue;
      }
      const headingMatch = line.match(/^#{1,4}\s+(.+?)\s*$/);
      if (headingMatch) heading = headingMatch[1].trim();
      continue;
    }
    if (isFenceClose(line, open)) {
      hits.push({ info: open.info, body: body.join("\n").trim(), heading });
      open = null;
      body = [];
      continue;
    }
    body.push(line);
  }
  return hits;
}

function cleanHeading(raw: string): string {
  return String(raw || "")
    .replace(/\*\*/g, "")
    .replace(/^\d+[、.．]\s*/, "")
    .trim();
}

function uniqueTitle(base: string, used: Set<string>): string {
  const name = base.trim() || "未命名页面";
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  let n = 2;
  while (used.has(`${name} ${n}`)) n += 1;
  const next = `${name} ${n}`;
  used.add(next);
  return next;
}

type ExtractedDiagram = {
  kind: "flowchart" | "mindmap";
  title: string;
  content: string;
  assetKey: string;
};

function parseNodeToken(raw: string): {
  id: string;
  label?: string;
  shape?: "box" | "round" | "diamond";
} | null {
  const text = raw.trim().replace(/;$/, "");
  const matched = text.match(
    /^([A-Za-z][\w-]*)\s*(?:\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\})?$/,
  );
  if (!matched) return null;
  if (matched[2] != null && text.includes("[")) {
    return { id: matched[1], label: matched[2], shape: "box" };
  }
  if (matched[3] != null && text.includes("(")) {
    return { id: matched[1], label: matched[3], shape: "round" };
  }
  if (matched[4] != null && text.includes("{")) {
    return { id: matched[1], label: matched[4], shape: "diamond" };
  }
  return { id: matched[1] };
}

/** 拆开一行 mermaid 连线：支持 A --> B、A -->|是| B、A -- 文本 --> B */
function parseMermaidEdgeLine(
  line: string,
): { left: string; right: string; label?: string } | null {
  const pipe = line.match(
    /^(.+?)\s*(?:-->|---|-\.->|==>)\s*\|([^|]*)\|\s*(.+)$/,
  );
  if (pipe) {
    return {
      left: pipe[1]!.trim(),
      right: pipe[3]!.trim(),
      label: pipe[2]!.trim() || undefined,
    };
  }
  const dashed = line.match(/^(.+?)\s*--\s+([^-].*?)\s*-->\s*(.+)$/);
  if (dashed) {
    return {
      left: dashed[1]!.trim(),
      right: dashed[3]!.trim(),
      label: dashed[2]!.trim() || undefined,
    };
  }
  const plain = line.match(/^(.+?)\s*(?:-->|---|-\.->|==>)\s*(.+)$/);
  if (!plain) return null;
  return { left: plain[1]!.trim(), right: plain[2]!.trim() };
}

/** 按连线分层摆放，避免只按出现顺序硬排成网格导致交叉、断线难读 */
function layoutMermaidFlowNodes(
  ids: string[],
  edges: Array<{ s: string; t: string }>,
  direction: string,
): Map<string, { x: number; y: number }> {
  const outs = new Map<string, string[]>();
  const indeg = new Map<string, number>();
  for (const id of ids) {
    outs.set(id, []);
    indeg.set(id, 0);
  }
  for (const edge of edges) {
    if (!indeg.has(edge.s) || !indeg.has(edge.t)) continue;
    outs.get(edge.s)!.push(edge.t);
    indeg.set(edge.t, (indeg.get(edge.t) || 0) + 1);
  }
  const layer = new Map<string, number>();
  const queue = ids.filter((id) => (indeg.get(id) || 0) === 0);
  if (!queue.length && ids.length) queue.push(ids[0]!);
  for (const id of queue) layer.set(id, 0);
  for (let i = 0; i < queue.length; i += 1) {
    const cur = queue[i]!;
    const depth = layer.get(cur) || 0;
    for (const next of outs.get(cur) || []) {
      const prev = layer.get(next);
      if (prev == null || depth + 1 > prev) layer.set(next, depth + 1);
      if (!queue.includes(next)) queue.push(next);
    }
  }
  for (const id of ids) if (!layer.has(id)) layer.set(id, 0);
  const byLayer = new Map<number, string[]>();
  for (const id of ids) {
    const depth = layer.get(id) || 0;
    const row = byLayer.get(depth) || [];
    row.push(id);
    byLayer.set(depth, row);
  }
  const positions = new Map<string, { x: number; y: number }>();
  const colGap = 220;
  const rowGap = 120;
  for (const [depth, row] of [...byLayer.entries()].sort((a, b) => a[0] - b[0])) {
    row.forEach((id, index) => {
      positions.set(id, {
        x: 80 + (direction === 'LR' || direction === 'RL' ? depth * colGap * (direction === 'RL' ? -1 : 1) : index * colGap),
        y: 48 + (direction === 'LR' || direction === 'RL' ? index * rowGap : depth * 160 * (direction === 'BT' ? -1 : 1)),
      });
    });
  }
  return positions;
}

/** 把需求分析里常见的 mermaid flowchart 转成可编辑的流程图 */
export function mermaidFlowToSource(body: string): string | null {
  const nodes = new Map<
    string,
    { label: string; shape: "box" | "round" | "diamond" | "plain" }
  >();
  const edges: Array<{ s: string; t: string; l?: string }> = [];
  const ensure = (
    id: string,
    label?: string,
    shape?: "box" | "round" | "diamond" | "plain",
  ) => {
    const prev = nodes.get(id);
    nodes.set(id, {
      label: String(label || prev?.label || id).trim() || id,
      shape: shape && shape !== "plain" ? shape : prev?.shape || shape || "plain",
    });
  };
  for (const rawLine of body.split(/\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("%%") || /^(flowchart|graph)\b/i.test(line)) {
      continue;
    }
    const edge = parseMermaidEdgeLine(line);
    if (!edge) {
      const only = parseNodeToken(line);
      if (only) ensure(only.id, only.label, only.shape);
      continue;
    }
    const left = parseNodeToken(edge.left);
    const right = parseNodeToken(edge.right);
    if (!left || !right) continue;
    ensure(left.id, left.label, left.shape);
    ensure(right.id, right.label, right.shape);
    edges.push({
      s: left.id,
      t: right.id,
      ...(edge.label ? { l: edge.label } : {}),
    });
  }
  if (!nodes.size) return null;
  const ids = [...nodes.keys()];
  const direction = body.match(/(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i)?.[1]?.toUpperCase() || "TD";
  const positions = layoutMermaidFlowNodes(ids, edges, direction);
  const flowNodes = ids.map((id, index) => {
    const node = nodes.get(id)!;
    const label = node.label;
    let t: FlowNodeType = "process";
    if (node.shape === "diamond") t = "decision";
    else if (/开始|start/i.test(label)) t = "start";
    else if (/结束|end/i.test(label)) t = "end";
    else if (index === 0 && node.shape === "round") t = "start";
    const pos = positions.get(id) || {
      x: 80 + (index % 4) * 200,
      y: 48 + Math.floor(index / 4) * 120,
    };
    return {
      id,
      t,
      l: label,
      x: pos.x,
      y: pos.y,
    };
  });
  const doc: FlowDoc = {
    v: 1,
    nodes: flowNodes,
    edges: edges.map((edge, index) => ({
      id: `e${index + 1}`,
      s: edge.s,
      t: edge.t,
      sh: direction === 'LR' ? 'right' : direction === 'RL' ? 'left' : direction === 'BT' ? 'top' : 'bottom',
      th: direction === 'LR' ? 'left' : direction === 'RL' ? 'right' : direction === 'BT' ? 'bottom' : 'top',
      ...(edge.l ? { l: edge.l } : {}),
    })),
  };
  return serializeFlowDoc(doc);
}

function mermaidMindmapToSource(body: string): string | null {
  const lines = body
    .split(/\n/)
    .filter((line) => line.trim() && !/^mindmap\b/i.test(line.trim()));
  if (!lines.length) return null;
  const nodes: Array<{ id: string; label: string; parentId?: string }> = [];
  const stack: Array<{ indent: number; id: string }> = [];
  lines.forEach((line, index) => {
    const indent = line.match(/^\s*/)?.[0].length || 0;
    let label = line.trim();
    label = label
      .replace(/^\(\((.*)\)\)$/, "$1")
      .replace(/^\[(.*)\]$/, "$1")
      .replace(/^\((.*)\)$/, "$1")
      .replace(/^[A-Za-z][\w-]*\[(.*)\]$/, "$1")
      .trim();
    const id = nodes.length === 0 ? "root" : `n${index + 1}`;
    while (stack.length && stack[stack.length - 1]!.indent >= indent) stack.pop();
    const parentId = stack.at(-1)?.id;
    nodes.push({
      id,
      label: label || "主题",
      ...(parentId ? { parentId } : {}),
    });
    stack.push({ indent, id });
  });
  if (!nodes.length) return null;
  return serializeMindmapDoc({ v: 1, rootId: nodes[0]!.id, nodes });
}

export function extractRequirementDiagrams(markdown: string): ExtractedDiagram[] {
  const used = new Set<string>();
  const diagrams: ExtractedDiagram[] = [];
  let flowCount = 0;
  let mermaidFlowCount = 0;
  let mindmapCount = 0;
  let mermaidMindmapCount = 0;
  for (const fence of listFences(markdown)) {
    const info = fence.info.toLowerCase();
    if (info.startsWith("pm-flow")) {
      const doc = parseFlowDoc(fence.body);
      const heading = cleanHeading(fence.heading);
      const generic = /^(业务流程图|功能流程|流程说明|流程图|需求流程)$/.test(heading);
      diagrams.push({
        kind: "flowchart",
        title: uniqueTitle(!heading || generic ? "流程图" : heading, used),
        content: serializeFlowDoc(doc),
        assetKey: `flow:${flowCount}`,
      });
      flowCount += 1;
      continue;
    }
    if (info.startsWith("pm-mindmap")) {
      const heading = cleanHeading(fence.heading);
      const generic = /^(需求思维导图|思维导图|脑图)$/.test(heading);
      diagrams.push({
        kind: "mindmap",
        title: uniqueTitle(!heading || generic ? "思维导图" : heading, used),
        content: serializeMindmapDoc(parseMindmapDoc(fence.body)),
        assetKey: `pm-mindmap:${mindmapCount}`,
      });
      mindmapCount += 1;
      continue;
    }
    if (/^mermaid\b/.test(info) && /^\s*(flowchart|graph)\b/im.test(fence.body)) {
      const source = mermaidFlowToSource(fence.body);
      if (!source) continue;
      const heading = cleanHeading(fence.heading);
      const generic = /^(业务流程图|功能流程|流程说明|流程图|需求流程)$/.test(heading);
      diagrams.push({
        kind: "flowchart",
        title: uniqueTitle(!heading || generic ? "流程图" : heading, used),
        content: source,
        assetKey: `mermaid-flow:${mermaidFlowCount}`,
      });
      mermaidFlowCount += 1;
      continue;
    }
    if (/^mermaid\b/.test(info) && /^\s*mindmap\b/im.test(fence.body)) {
      const source = mermaidMindmapToSource(fence.body);
      if (!source) continue;
      diagrams.push({
        kind: "mindmap",
        title: uniqueTitle("思维导图", used),
        content: source,
        assetKey: `mermaid-mindmap:${mermaidMindmapCount}`,
      });
      mermaidMindmapCount += 1;
    }
  }
  return diagrams;
}

function pageScopeId(assetKey: string): string {
  return `page-${assetKey.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "")}`;
}

function makeDocumentBinding(
  assetKey: string,
  kind: StudioPageKind,
  title: string,
  content: string | null,
): StudioPageBinding {
  return {
    scopeId: pageScopeId(assetKey),
    title,
    manual: true,
    source: "manual",
    pageKind: kind,
    pageContent: content,
    assetKey,
  };
}

const AUTO_DIAGRAM_KEY =
  /^(flow|mermaid-flow|pm-mindmap|mermaid-mindmap):\d+$/;

function isAutoDiagramAssetKey(assetKey: string): boolean {
  return AUTO_DIAGRAM_KEY.test(String(assetKey || "").trim());
}

/**
 * 走过需求分析再生成原型时，补上需求背景页；
 * 需求分析里已有的流程图、思维导图各补一页。
 * 围栏从 mermaid 改写成 pm-flow 后，会删掉已失效的旧图页，避免左侧出现两个「流程图」。
 */
export function ensureStudioDocumentPages<T extends StudioPageBinding>(
  requirements: string,
  doc: { bindings: T[]; navOrder: string[] },
  options: { requirementsInDocumentTab?: boolean } = {},
): { bindings: T[]; navOrder: string[]; changed: boolean } {
  if (isPlaceholderDocContent("requirements", requirements || "")) {
    return { bindings: doc.bindings, navOrder: doc.navOrder, changed: false };
  }
  const diagrams = extractRequirementDiagrams(requirements);
  const diagramKeys = new Set(diagrams.map((item) => item.assetKey));
  const kept = doc.bindings.filter((binding) => {
    if(options.requirementsInDocumentTab&&binding.assetKey==='requirements'&&binding.pageKind==='background'&&!binding.pageContent?.trim())return false;
    const key = String(binding.assetKey || "").trim();
    if (!isAutoDiagramAssetKey(key)) return true;
    return diagramKeys.has(key);
  });
  const existingKeys = new Set(
    kept.map((binding) => String(binding.assetKey || "").trim()).filter(Boolean),
  );
  const additions: T[] = [];
  if (!options.requirementsInDocumentTab && !existingKeys.has("requirements")) {
    additions.push(
      makeDocumentBinding("requirements", "background", "需求背景", null) as T,
    );
  }
  for (const diagram of diagrams) {
    if (existingKeys.has(diagram.assetKey)) continue;
    // mermaid 写回成 pm-flow 后：沿用旧页 scopeId，避免正在打开的流程图被删掉又新建。
    let migrated: T | null = null;
    if (diagram.assetKey.startsWith("flow:")) {
      const oldKey = `mermaid-flow:${diagram.assetKey.slice("flow:".length)}`;
      const old = doc.bindings.find(
        (binding) => String(binding.assetKey || "").trim() === oldKey,
      );
      if (old) {
        migrated = {
          ...old,
          assetKey: diagram.assetKey,
          title: diagram.title,
          pageKind: "flowchart",
          pageContent: old.pageContent || diagram.content,
        };
      }
    }
    additions.push(
      migrated ||
        (makeDocumentBinding(
          diagram.assetKey,
          diagram.kind,
          diagram.title,
          diagram.content,
        ) as T),
    );
    existingKeys.add(diagram.assetKey);
  }
  const removed = kept.length !== doc.bindings.length;
  if (!additions.length && !removed) {
    return { bindings: doc.bindings, navOrder: doc.navOrder, changed: false };
  }
  const nextBindings = [...additions, ...kept];
  const idSet = new Set(nextBindings.map((binding) => binding.scopeId));
  const prev = doc.navOrder.filter((id) => idSet.has(id));
  let lastLeadingDoc = -1;
  for (let index = 0; index < prev.length; index += 1) {
    const binding = nextBindings.find((item) => item.scopeId === prev[index]);
    if (!isStudioDocumentPage(binding)) break;
    lastLeadingDoc = index;
  }
  const addIds = additions.map((binding) => binding.scopeId);
  const nextNav = [
    ...prev.slice(0, lastLeadingDoc + 1),
    ...addIds,
    ...prev.slice(lastLeadingDoc + 1),
  ];
  const seen = new Set(nextNav);
  for (const binding of nextBindings) {
    if (seen.has(binding.scopeId)) continue;
    seen.add(binding.scopeId);
    nextNav.push(binding.scopeId);
  }
  return { bindings: nextBindings, navOrder: nextNav, changed: true };
}

function replaceNthFence(
  markdown: string,
  predicate: (info: string, body: string) => boolean,
  index: number,
  replacement: string,
): string {
  const lines = String(markdown || "").split(/\r?\n/);
  let open: FenceOpen | null = null;
  let start = -1;
  let seen = 0;
  for (let lineNo = 0; lineNo < lines.length; lineNo += 1) {
    const line = lines[lineNo]!;
    if (!open) {
      const next = matchFenceOpen(line);
      if (!next) continue;
      open = next;
      start = lineNo;
      continue;
    }
    if (!isFenceClose(line, open)) continue;
    const body = lines.slice(start + 1, lineNo).join("\n").trim();
    if (predicate(open.info, body)) {
      if (seen === index) {
        const nextLines = [
          ...lines.slice(0, start),
          ...replacement.replace(/\s+$/, "").split(/\r?\n/),
          ...lines.slice(lineNo + 1),
        ];
        return nextLines.join("\n");
      }
      seen += 1;
    }
    open = null;
    start = -1;
  }
  return markdown;
}

/** 把页面里改过的流程图 / 思维导图写回需求分析对应围栏 */
export function writeDiagramBackToRequirements(
  markdown: string,
  assetKey: string,
  nextSource: string,
): string {
  const key = String(assetKey || "");
  const index = Number(key.split(":")[1]);
  if (!Number.isInteger(index) || index < 0) return markdown;
  if (key.startsWith("flow:")) {
    return replaceNthFence(
      markdown,
      (info) => info.toLowerCase().startsWith("pm-flow"),
      index,
      toPmFlowFence(parseFlowDoc(nextSource)),
    );
  }
  if (key.startsWith("mermaid-flow:")) {
    return replaceNthFence(
      markdown,
      (info, body) =>
        /^mermaid\b/i.test(info) && /^\s*(flowchart|graph)\b/im.test(body),
      index,
      toPmFlowFence(parseFlowDoc(nextSource)),
    );
  }
  if (key.startsWith("pm-mindmap:")) {
    return replaceNthFence(
      markdown,
      (info) => info.toLowerCase().startsWith("pm-mindmap"),
      index,
      toReferencedMindmapFence(nextSource),
    );
  }
  if (key.startsWith("mermaid-mindmap:")) {
    return replaceNthFence(
      markdown,
      (info, body) => /^mermaid\b/i.test(info) && /^\s*mindmap\b/im.test(body),
      index,
      toReferencedMindmapFence(nextSource),
    );
  }
  return markdown;
}
